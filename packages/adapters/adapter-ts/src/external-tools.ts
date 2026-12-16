import { exec } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';
import {
  createFindingId,
  normalizeToPosixPath,
  type ControlFlowAction,
  type Finding,
  type StructureAction,
} from '@hygiene/core';
import { captureFix } from '@hygiene/shared-analyzers';

const execAsync = promisify(exec);

function resolveLocalBin(rootDir: string, binName: string): string | undefined {
  const candidates =
    process.platform === 'win32'
      ? [`${binName}.cmd`, binName]
      : [binName];
  let current = path.resolve(rootDir);
  for (let depth = 0; depth < 6; depth++) {
    for (const candidate of candidates) {
      const fullPath = path.join(current, 'node_modules', '.bin', candidate);
      if (fs.existsSync(fullPath)) {
        return fullPath;
      }
    }
    const parent = path.dirname(current);
    if (parent === current) break;
    current = parent;
  }
  return undefined;
}

function quoteArg(arg: string): string {
  return `"${arg.replace(/"/g, '\\"')}"`;
}

export interface ExternalToolResult<TAction extends string = string> {
  findings: Finding<TAction>[];
  warnings: string[];
}

export async function runTypescriptEslintCheck(
  rootDir: string,
  paths: string[],
): Promise<ExternalToolResult<ControlFlowAction>> {
  const resolvedRoot = path.resolve(rootDir);
  const hasConfig = [
    'eslint.config.js',
    'eslint.config.mjs',
    'eslint.config.cjs',
    'eslint.config.ts',
    '.eslintrc.json',
    '.eslintrc.js',
  ].some((f) => fs.existsSync(path.join(resolvedRoot, f)));

  if (!hasConfig) {
    return {
      findings: [],
      warnings: ['[unconfigured] No ESLint config found in target repo; skipped @typescript-eslint/no-unnecessary-condition check.'],
    };
  }

  const binPath = resolveLocalBin(resolvedRoot, 'eslint');
  if (!binPath) {
    return {
      findings: [],
      warnings: ['ESLint binary not installed in target repo; skipped @typescript-eslint/no-unnecessary-condition check.'],
    };
  }

  const targetArgs = paths.length > 0 ? paths : ['.'];
  try {
    const command = [binPath, '--format', 'json', ...targetArgs]
      .map(quoteArg)
      .join(' ');
    const { stdout } = await execAsync(command, {
      cwd: resolvedRoot,
      timeout: 25000,
      maxBuffer: 8 * 1024 * 1024,
    });
    return {
      findings: parseEslintJson(resolvedRoot, stdout),
      warnings: [],
    };
  } catch (error) {
    const err = error as { stdout?: string; message?: string };
    if (err.stdout && err.stdout.trim().startsWith('[')) {
      return {
        findings: parseEslintJson(resolvedRoot, err.stdout),
        warnings: [],
      };
    }
    return {
      findings: [],
      warnings: [`ESLint check skipped or failed: ${err.message ?? String(error)}`],
    };
  }
}

interface EslintFix {
  range: [number, number];
  text: string;
}

export function parseEslintJson(
  rootDir: string,
  jsonText: string,
): Finding<ControlFlowAction>[] {
  const findings: Finding<ControlFlowAction>[] = [];
  const files = JSON.parse(jsonText) as Array<{
    filePath: string;
    source?: string;
    messages: Array<{
      ruleId: string | null;
      fatal?: boolean;
      message: string;
      line?: number;
      endLine?: number;
      column?: number;
      messageId?: string;
      fix?: EslintFix;
      suggestions?: Array<{ messageId?: string; fix?: EslintFix }>;
    }>;
  }>;

  for (const file of files) {
    const abs = path.resolve(rootDir, file.filePath);
    const relPath = normalizeToPosixPath(path.relative(rootDir, abs));
    let source = file.source;
    for (const msg of file.messages) {
      if (msg.fatal) throw new Error('ESLint failed: ' + msg.message);
      if (msg.ruleId !== '@typescript-eslint/no-unnecessary-condition') {
        continue;
      }
      const startLine = msg.line ?? 1;
      const endLine = msg.endLine ?? startLine;
      const suggestion = msg.suggestions?.length === 1 ? msg.suggestions[0] : undefined;
      const suggested = msg.messageId === 'neverOptionalChain' &&
        suggestion?.messageId === 'suggestRemoveOptionalChain' ? suggestion.fix : undefined;
      const edit = msg.fix ?? suggested;
      if (edit && source === undefined && fs.existsSync(abs)) {
        source = fs.readFileSync(abs, 'utf8');
      }
      let fix;
      if (source !== undefined && edit?.range?.length === 2) {
        const [start, end] = edit.range;
        const token = source.slice(start, end);
        const replacement = ['[', '('].includes(source[end] ?? '') ? '' : '.';
        if (msg.fix || (token === '?.' && edit.text === replacement)) {
          fix = captureFix(source, [{ start, end, text: edit.text }]);
        }
      }
      findings.push({
        id: createFindingId([
          'control-flow', 'ts-eslint-unnecessary', relPath, startLine, msg.column,
          JSON.stringify(fix?.edits),
        ]),
        language: 'typescript',
        pack: 'control-flow',
        scope: 'ast-node',
        ruleId: '@typescript-eslint/no-unnecessary-condition',
        targets: [{ filePath: relPath, startLine, endLine }],
        evidence: {
          staticSignals: ['typescript-type-narrowing-redundant', msg.message],
        },
        tier: 'A',
        proposedAction: 'DELETE',
        confidence: 'high',
        rationale: msg.message,
        autofixable: Boolean(fix),
        fix,
      });
    }
  }

  return findings;
}

export async function runKnipCheck(
  rootDir: string,
): Promise<ExternalToolResult<StructureAction>> {
  const resolvedRoot = path.resolve(rootDir);
  if (!fs.existsSync(path.join(resolvedRoot, 'package.json'))) {
    return { findings: [], warnings: ['[unconfigured] No package.json found; knip skipped.'] };
  }

  const binPath = resolveLocalBin(resolvedRoot, 'knip');
  if (!binPath) {
    return {
      findings: [],
      warnings: ['knip binary not installed in target repo; knip check skipped.'],
    };
  }

  try {
    const command = [binPath, '--reporter', 'json'].map(quoteArg).join(' ');
    const { stdout } = await execAsync(command, {
      cwd: resolvedRoot,
      timeout: 25000,
      maxBuffer: 8 * 1024 * 1024,
    });
    return {
      findings: parseKnipJson(stdout),
      warnings: [],
    };
  } catch (error) {
    const err = error as { stdout?: string; message?: string };
    if (err.stdout && err.stdout.trim().startsWith('{')) {
      return {
        findings: parseKnipJson(err.stdout),
        warnings: [],
      };
    }
    return {
      findings: [],
      warnings: [`knip check skipped (${err.message ?? 'not installed in target repo'}).`],
    };
  }
}

export function parseKnipJson(jsonText: string): Finding<StructureAction>[] {
  const findings: Finding<StructureAction>[] = [];
  const parsed = JSON.parse(jsonText) as {
    files?: string[];
    issues?: Array<{
      file: string;
      exports?: Array<{ name: string; line?: number }>;
    }>;
  };

  for (const unusedFile of parsed.files ?? []) {
    const norm = normalizeToPosixPath(unusedFile);
    findings.push({
      id: createFindingId(['structure', 'knip-unused-file', norm]),
      language: 'typescript',
      pack: 'structure',
      scope: 'file',
      ruleId: 'knip-unused-file',
      targets: [{ filePath: norm }],
      evidence: {
        staticSignals: ['knip-orphan-file'],
      },
      tier: 'B',
      proposedAction: 'ENCAPSULATE_BOUNDARY',
      confidence: 'high',
      rationale: 'Unused orphan file reported by knip; verify before removal or boundary integration.',
      autofixable: false,
    });
  }

  return findings;
}

export async function runDependencyCruiserCheck(
  rootDir: string,
  paths: string[],
): Promise<ExternalToolResult<StructureAction>> {
  const resolvedRoot = path.resolve(rootDir);
  const configFile = [
    '.dependency-cruiser.cjs',
    '.dependency-cruiser.js',
    '.dependency-cruiser.json',
  ].find((f) => fs.existsSync(path.join(resolvedRoot, f)));

  if (!configFile) {
    return {
      findings: [],
      warnings: ['[unconfigured] No .dependency-cruiser config found; boundary/cycle check skipped.'],
    };
  }

  const binPath = resolveLocalBin(resolvedRoot, 'depcruise');
  if (!binPath) {
    return {
      findings: [],
      warnings: ['dependency-cruiser binary not installed in target repo; boundary/cycle check skipped.'],
    };
  }

  const targetArgs = paths.length > 0 ? paths : ['src'];
  try {
    const command = [
      binPath,
      '--config',
      configFile,
      '--output-type',
      'json',
      ...targetArgs,
    ]
      .map(quoteArg)
      .join(' ');
    const { stdout } = await execAsync(command, {
      cwd: resolvedRoot,
      timeout: 25000,
      maxBuffer: 8 * 1024 * 1024,
    });
    return {
      findings: parseDepcruiseJson(stdout),
      warnings: [],
    };
  } catch (error) {
    const err = error as { stdout?: string; message?: string };
    if (err.stdout && err.stdout.trim().startsWith('{')) {
      return {
        findings: parseDepcruiseJson(err.stdout),
        warnings: [],
      };
    }
    return {
      findings: [],
      warnings: [`dependency-cruiser skipped (${err.message ?? 'not installed in target repo'}).`],
    };
  }
}

export function parseDepcruiseJson(jsonText: string): Finding<StructureAction>[] {
  const findings: Finding<StructureAction>[] = [];
  const parsed = JSON.parse(jsonText) as {
    summary?: {
      violations?: Array<{
        from: string;
        to: string;
        rule: { name: string; severity?: string };
        cycle?: Array<{ name: string }>;
      }>;
    };
  };

  for (const v of parsed.summary?.violations ?? []) {
    const fromPath = normalizeToPosixPath(v.from);
    const toPath = normalizeToPosixPath(v.to);
    findings.push({
      id: createFindingId(['structure', 'depcruise', v.rule.name, fromPath, toPath]),
      language: 'typescript',
      pack: 'structure',
      scope: 'file',
      ruleId: `depcruise:${v.rule.name}`,
      targets: [{ filePath: fromPath }, { filePath: toPath }],
      evidence: {
        staticSignals: [
          `depcruise-rule:${v.rule.name}`,
          v.cycle ? `circular-dependency-length:${v.cycle.length}` : 'boundary-violation',
        ],
      },
      tier: 'B',
      proposedAction: 'ENCAPSULATE_BOUNDARY',
      confidence: 'high',
      rationale: `Dependency violation (${v.rule.name}) from ${fromPath} to ${toPath}.`,
      autofixable: false,
    });
  }

  return findings;
}
