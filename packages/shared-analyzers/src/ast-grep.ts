import fs from 'node:fs';
import path from 'node:path';
import { Lang, parse, type NapiConfig, type SgNode } from '@ast-grep/napi';
import { parse as parseYaml } from 'yaml';
import {
  createFindingId,
  normalizeToPosixPath,
  type AuditTier,
  type Confidence,
  type Finding,
  type PackType,
  type TargetScope,
} from '@hygiene/core';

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
  '.hygiene-worktrees',
  'coverage',
  '.turbo',
  '.next',
]);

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
    const stat = fs.statSync(currentPath);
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
    return { findings: [], warnings };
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
