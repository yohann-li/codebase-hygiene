import { execFile } from 'node:child_process';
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

const execFileAsync = promisify(execFile);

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
      warnings: ['No ESLint config found in target repo; skipped @typescript-eslint/no-unnecessary-condition check.'],
    };
  }

  const targetArgs = paths.length > 0 ? paths : ['.'];
  try {
    const { stdout } = await execFileAsync(
      'npx',
      ['--no-install', 'eslint', '--format', 'json', ...targetArgs],
      { cwd: resolvedRoot, timeout: 25000, shell: process.platform === 'win32', maxBuffer: 8 * 1024 * 1024 },
    );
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

export function parseEslintJson(
  rootDir: string,
  jsonText: string,
): Finding<ControlFlowAction>[] {
  const findings: Finding<ControlFlowAction>[] = [];
  const files = JSON.parse(jsonText) as Array<{
    filePath: string;
    messages: Array<{
      ruleId: string | null;
      message: string;
      line?: number;
      endLine?: number;
      fix?: unknown;
    }>;
  }>;

  for (const file of files) {
    const relPath = normalizeToPosixPath(path.relative(rootDir, file.filePath));
    for (const msg of file.messages) {
      if (msg.ruleId !== '@typescript-eslint/no-unnecessary-condition') {
        continue;
      }
      const startLine = msg.line ?? 1;
      const endLine = msg.endLine ?? startLine;
      findings.push({
        id: createFindingId(['control-flow', 'ts-eslint-unnecessary', relPath, startLine]),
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
        autofixable: Boolean(msg.fix),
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
    return { findings: [], warnings: ['No package.json found; knip skipped.'] };
  }

  try {
    const { stdout } = await execFileAsync(
      'npx',
      ['--no-install', 'knip', '--reporter', 'json'],
      { cwd: resolvedRoot, timeout: 25000, shell: process.platform === 'win32', maxBuffer: 8 * 1024 * 1024 },
    );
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
      warnings: ['No .dependency-cruiser config found; boundary/cycle check skipped.'],
    };
  }

  const targetArgs = paths.length > 0 ? paths : ['src'];
  try {
    const { stdout } = await execFileAsync(
      'npx',
      ['--no-install', 'depcruise', '--config', configFile, '--output-type', 'json', ...targetArgs],
      { cwd: resolvedRoot, timeout: 25000, shell: process.platform === 'win32', maxBuffer: 8 * 1024 * 1024 },
    );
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
