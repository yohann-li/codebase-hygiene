import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import os from 'node:os';
import path from 'node:path';
import { Lang, parse, type NapiConfig, type SgNode } from '@ast-grep/napi';
import { parse as parseYaml, stringify as stringifyYaml } from 'yaml';
import {
  createFindingId,
  normalizeToPosixPath,
  type AuditTier,
  type Confidence,
  type Finding,
  type PackType,
  type TargetScope,
} from '@hygiene/core';

const require = createRequire(import.meta.url);

export interface AstGrepRuleFile {
  id: string;
  language: string;
  severity?: string;
  message: string;
  metadata?: {
    pack?: PackType;
    scope?: TargetScope;
    proposedAction?: string;
    tier?: AuditTier;
    confidence?: Confidence;
    autofixable?: boolean;
    staticSignals?: string[];
  };
  rule: Record<string, unknown>;
}

const IGNORED_DIRS = new Set([
  'node_modules',
  'dist',
  '.git',
  'coverage',
  '.turbo',
  '.next',
  '__pycache__',
  '.venv',
  'venv',
  '.mypy_cache',
  '.ruff_cache',
  '.pytest_cache',
  'vendor',
]);

const NAPI_BUILTIN_LANGS = new Set([
  'typescript',
  'ts',
  'tsx',
  'javascript',
  'js',
  'jsx',
  'mjs',
  'cjs',
  'html',
  'css',
]);

function isBuiltinNapiLanguage(languageName?: string, extensions?: string[]): boolean {
  if (languageName && NAPI_BUILTIN_LANGS.has(languageName.toLowerCase())) {
    return true;
  }
  if (!languageName && extensions && extensions.length > 0) {
    return extensions.every((ext) =>
      ['.ts', '.tsx', '.mts', '.cts', '.js', '.jsx', '.mjs', '.cjs', '.html', '.css'].includes(
        ext.toLowerCase(),
      ),
    );
  }
  return false;
}

function mapLang(language: string, filePath: string): Lang {
  const lower = language.toLowerCase();
  const ext = path.extname(filePath).toLowerCase();
  if (ext === '.tsx' || lower === 'tsx') return Lang.Tsx;
  if (ext === '.ts' || ext === '.mts' || ext === '.cts' || lower === 'typescript' || lower === 'ts') {
    return Lang.TypeScript;
  }
  if (ext === '.js' || ext === '.mjs' || ext === '.cjs' || ext === '.jsx' || lower === 'javascript' || lower === 'js') {
    return Lang.JavaScript;
  }
  return Lang.TypeScript;
}

function findEnclosingSymbol(node: SgNode): string | undefined {
  let current: SgNode | null = node.parent();
  while (current) {
    const kind = String(current.kind());
    if (kind === 'function_declaration' || kind === 'method_definition') {
      const nameNode = current
        .children()
        .find((c) => c.kind() === 'identifier' || c.kind() === 'property_identifier');
      const text = nameNode?.text().trim();
      if (text) return text;
    }
    if (kind === 'arrow_function' || kind === 'function_expression') {
      const parent = current.parent();
      if (parent && String(parent.kind()) === 'variable_declarator') {
        const nameNode = parent
          .children()
          .find((c) => c.kind() === 'identifier' || c.kind() === 'property_identifier');
        const text = nameNode?.text().trim();
        if (text) return text;
      }
    }
    current = current.parent();
  }
  return undefined;
}

function findEnclosingSymbolFromLines(
  lines: string[],
  startLineOneBased: number,
  languageName: string,
): string | undefined {
  const lower = languageName.toLowerCase();
  const startIdx = Math.max(0, Math.min(lines.length - 1, startLineOneBased - 1));
  for (let i = startIdx; i >= 0; i--) {
    const line = lines[i] ?? '';
    if (lower === 'python') {
      const match = line.match(/^\s*(?:async\s+)?(?:def|class)\s+([A-Za-z_][A-Za-z0-9_]*)\b/);
      if (match?.[1]) return match[1];
    } else if (lower === 'go') {
      const match = line.match(
        /^\s*func\s+(?:\([^)]*\)\s*)?([A-Za-z_][A-Za-z0-9_]*)\s*\(/,
      );
      if (match?.[1]) return match[1];
    } else {
      const match = line.match(
        /^\s*(?:export\s+)?(?:async\s+)?function\s+([A-Za-z_$][A-Za-z0-9_$]*)\s*\(/,
      );
      if (match?.[1]) return match[1];
    }
  }
  return undefined;
}

interface AstGrepCliMatch {
  ruleId: string;
  file: string;
  text: string;
  range: {
    start: { line: number; column: number };
    end: { line: number; column: number };
  };
}

function resolveAstGrepCli():
  | { command: string; prefixArgs: string[] }
  | undefined {
  try {
    const postinstallPath = require.resolve('@ast-grep/cli/postinstall.js');
    const postinstall = require(postinstallPath) as {
      resolveBinaryPath?: () => string | null;
    };
    const nativeBin = postinstall.resolveBinaryPath?.();
    if (nativeBin && fs.existsSync(nativeBin)) {
      return { command: nativeBin, prefixArgs: [] };
    }
  } catch {
    // Fall through to shim / PATH lookup
  }

  try {
    const cliPkgDir = path.dirname(require.resolve('@ast-grep/cli/package.json'));
    const shimPath = path.join(cliPkgDir, 'ast-grep');
    if (fs.existsSync(shimPath)) {
      return { command: process.execPath, prefixArgs: [shimPath] };
    }
  } catch {
    // Fall through to PATH lookup
  }

  return { command: 'ast-grep', prefixArgs: [] };
}

function isIgnoredRelPath(relPosix: string): boolean {
  const segments = relPosix.split('/');
  return segments.some((seg) => IGNORED_DIRS.has(seg));
}

function runAstGrepCliRules(
  options: RunAstGrepOptions,
  rules: AstGrepRuleFile[],
): { findings: Finding[]; warnings: string[] } {
  const warnings: string[] = [];
  const resolvedRoot = path.resolve(options.rootDir);
  const cli = resolveAstGrepCli();
  if (!cli) {
    warnings.push('ast-grep CLI is not available; skipped non-TS AST scan.');
    return { findings: [], warnings };
  }

  const targetFiles = collectTargetFiles(
    resolvedRoot,
    options.paths,
    options.extensions,
  );
  if (targetFiles.length === 0) {
    return { findings: [], warnings };
  }

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hygiene-sg-cli-'));
  try {
    const tmpRulesDir = path.join(tmpDir, 'rules');
    fs.mkdirSync(tmpRulesDir, { recursive: true });
    fs.writeFileSync(
      path.join(tmpDir, 'sgconfig.yml'),
      'ruleDirs:\n  - rules\n',
      'utf8',
    );

    const ruleById = new Map<string, AstGrepRuleFile>();
    rules.forEach((ruleDef, index) => {
      ruleById.set(ruleDef.id, ruleDef);
      const sanitized = {
        id: ruleDef.id,
        language: ruleDef.language,
        severity: ruleDef.severity ?? 'warning',
        message: ruleDef.message,
        rule: ruleDef.rule,
      };
      fs.writeFileSync(
        path.join(tmpRulesDir, `rule-${index}.yml`),
        stringifyYaml(sanitized),
        'utf8',
      );
    });

    const targetArgs =
      options.paths.length > 0 ? options.paths : ['.'];
    const args = [
      ...cli.prefixArgs,
      'scan',
      '--config',
      path.join(tmpDir, 'sgconfig.yml'),
      '--json=compact',
      ...targetArgs,
    ];

    let stdout = '';
    try {
      stdout = execFileSync(cli.command, args, {
        cwd: resolvedRoot,
        encoding: 'utf8',
        maxBuffer: 16 * 1024 * 1024,
        stdio: ['ignore', 'pipe', 'pipe'],
      });
    } catch (error) {
      const err = error as { stdout?: string; stderr?: string; message?: string };
      if (err.stdout && err.stdout.trim().startsWith('[')) {
        stdout = err.stdout;
      } else {
        warnings.push(
          `ast-grep CLI scan failed: ${err.stderr?.trim() || err.message || String(error)}`,
        );
        return { findings: [], warnings };
      }
    }

    const trimmed = stdout.trim();
    if (!trimmed) {
      return { findings: [], warnings };
    }

    let matches: AstGrepCliMatch[] = [];
    try {
      const parsed = JSON.parse(trimmed) as unknown;
      if (Array.isArray(parsed)) {
        matches = parsed as AstGrepCliMatch[];
      } else {
        warnings.push('Invalid ast-grep result.');
      }
    } catch (error) {
      warnings.push(`ast-grep CLI JSON parse failed: ${String(error)}`);
      return { findings: [], warnings };
    }

    const extSet = new Set(options.extensions.map((e) => e.toLowerCase()));
    const fileLinesCache = new Map<string, string[]>();
    const findings: Finding[] = [];

    for (const match of matches) {
      const ruleDef = ruleById.get(match.ruleId);
      if (!ruleDef) continue;

      const absFile = path.isAbsolute(match.file)
        ? path.resolve(match.file)
        : path.resolve(resolvedRoot, match.file);
      if (!extSet.has(path.extname(absFile).toLowerCase())) continue;

      const relPath = normalizeToPosixPath(path.relative(resolvedRoot, absFile));
      if (isIgnoredRelPath(relPath)) continue;

      const startLine = (match.range?.start?.line ?? 0) + 1;
      const endLine = (match.range?.end?.line ?? 0) + 1;

      let lines = fileLinesCache.get(absFile);
      if (!lines) {
        try {
          lines = fs.readFileSync(absFile, 'utf8').split(/\r?\n/);
        } catch {
          lines = [];
        }
        fileLinesCache.set(absFile, lines);
      }

      const languageName = options.languageName ?? ruleDef.language ?? 'generic';
      const symbol = findEnclosingSymbolFromLines(lines, startLine, languageName);
      const snippet = match.text?.split(/\r?\n/)[0]?.trim().slice(0, 140) ?? '';
      const id = createFindingId([
        options.pack,
        ruleDef.id,
        relPath,
        startLine,
        endLine,
        match.range?.start?.column,
        match.range?.end?.column,
      ]);

      findings.push({
        id,
        language: languageName,
        pack: options.pack,
        scope: ruleDef.metadata?.scope ?? 'ast-node',
        ruleId: ruleDef.id,
        targets: [
          {
            filePath: relPath,
            startLine,
            endLine,
            ...(symbol ? { symbol } : {}),
          },
        ],
        evidence: {
          staticSignals: [
            ...(ruleDef.metadata?.staticSignals ?? []),
            `${ruleDef.message}${snippet ? `: ${snippet}` : ''}`,
          ],
        },
        tier: ruleDef.metadata?.tier ?? 'B',
        proposedAction: ruleDef.metadata?.proposedAction,
        confidence: ruleDef.metadata?.confidence ?? 'medium',
        rationale: ruleDef.message,
        autofixable: ruleDef.metadata?.autofixable ?? false,
      });
    }

    return { findings, warnings };
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

export function loadAstGrepRules(rulesDir: string): AstGrepRuleFile[] {
  if (!fs.existsSync(rulesDir)) {
    return [];
  }
  const entries = fs.readdirSync(rulesDir, { withFileTypes: true });
  const rules: AstGrepRuleFile[] = [];

  for (const entry of entries) {
    const fullPath = path.join(rulesDir, entry.name);
    if (entry.isDirectory()) {
      rules.push(...loadAstGrepRules(fullPath));
    } else if (entry.isFile() && /\.(ya?ml)$/i.test(entry.name)) {
      const content = fs.readFileSync(fullPath, 'utf8');
      const parsed = parseYaml(content) as AstGrepRuleFile | null;
      if (parsed && parsed.id && parsed.rule) {
        rules.push(parsed);
      }
    }
  }
  return rules;
}

export function collectTargetFiles(
  rootDir: string,
  targetPaths: string[],
  extensions: string[],
): string[] {
  const extSet = new Set(extensions.map((e) => e.toLowerCase()));
  const roots =
    targetPaths.length > 0
      ? targetPaths.map((p) => (path.isAbsolute(p) ? p : path.resolve(rootDir, p)))
      : [path.resolve(rootDir)];

  const result: string[] = [];
  const seen = new Set<string>();

  function walk(currentPath: string): void {
    if (!fs.existsSync(currentPath)) return;
    const stat = fs.lstatSync(currentPath);
    if (stat.isSymbolicLink()) return;
    if (stat.isFile()) {
      if (extSet.has(path.extname(currentPath).toLowerCase())) {
        const norm = path.resolve(currentPath);
        if (!seen.has(norm)) {
          seen.add(norm);
          result.push(norm);
        }
      }
      return;
    }
    if (!stat.isDirectory()) return;

    const dirName = path.basename(currentPath);
    if (IGNORED_DIRS.has(dirName)) return;

    for (const entry of fs.readdirSync(currentPath, { withFileTypes: true })) {
      if (entry.isDirectory() && IGNORED_DIRS.has(entry.name)) continue;
      walk(path.join(currentPath, entry.name));
    }
  }

  for (const root of roots) {
    walk(root);
  }
  return result.sort();
}

export interface RunAstGrepOptions {
  rootDir: string;
  paths: string[];
  rulesDir: string;
  pack: PackType;
  extensions: string[];
  languageName?: string;
}

export function runAstGrepRules(options: RunAstGrepOptions): {
  findings: Finding[];
  warnings: string[];
} {
  const warnings: string[] = [];
  const rules = loadAstGrepRules(options.rulesDir).filter(
    (r) => !r.metadata?.pack || r.metadata.pack === options.pack,
  );
  if (rules.length === 0) {
    return { findings: [], warnings: ['Missing AST rules for ' + options.languageName] };
  }

  if (!isBuiltinNapiLanguage(options.languageName, options.extensions)) {
    return runAstGrepCliRules(options, rules);
  }

  const files = collectTargetFiles(options.rootDir, options.paths, options.extensions);
  const findings: Finding[] = [];
  const resolvedRoot = path.resolve(options.rootDir);

  for (const absFile of files) {
    let source: string;
    try {
      source = fs.readFileSync(absFile, 'utf8');
    } catch (error) {
      warnings.push(`Failed to read ${absFile}: ${String(error)}`);
      continue;
    }

    const relPath = normalizeToPosixPath(path.relative(resolvedRoot, absFile));
    const lang = mapLang(options.languageName ?? 'typescript', absFile);

    let rootNode;
    try {
      rootNode = parse(lang, source).root();
    } catch (error) {
      warnings.push(`ast-grep parse failed on ${relPath}: ${String(error)}`);
      continue;
    }

    for (const ruleDef of rules) {
      try {
        const matches = rootNode.findAll({ rule: ruleDef.rule } as NapiConfig);
        for (const match of matches) {
          const range = match.range();
          const startLine = range.start.line + 1;
          const endLine = range.end.line + 1;
          const symbol = findEnclosingSymbol(match);
          const snippet = match.text().split(/\r?\n/)[0]?.trim().slice(0, 140) ?? '';
          const id = createFindingId([
            options.pack,
            ruleDef.id,
            relPath,
            startLine,
            endLine,
            range.start.column,
            range.end.column,
          ]);

          findings.push({
            id,
            language: options.languageName ?? ruleDef.language ?? 'typescript',
            pack: options.pack,
            scope: ruleDef.metadata?.scope ?? 'ast-node',
            ruleId: ruleDef.id,
            targets: [
              {
                filePath: relPath,
                startLine,
                endLine,
                ...(symbol ? { symbol } : {}),
              },
            ],
            evidence: {
              staticSignals: [
                ...(ruleDef.metadata?.staticSignals ?? []),
                `${ruleDef.message}${snippet ? `: ${snippet}` : ''}`,
              ],
            },
            tier: ruleDef.metadata?.tier ?? 'B',
            proposedAction: ruleDef.metadata?.proposedAction,
            confidence: ruleDef.metadata?.confidence ?? 'medium',
            rationale: ruleDef.message,
            autofixable: ruleDef.metadata?.autofixable ?? false,
          });
        }
      } catch (error) {
        warnings.push(`ast-grep rule "${ruleDef.id}" failed on ${relPath}: ${String(error)}`);
      }
    }
  }

  return { findings, warnings };
}
