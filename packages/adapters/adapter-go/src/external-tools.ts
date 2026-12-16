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

function normalizeRelPath(rootDir: string, rawFile: string): string {
  const abs = path.isAbsolute(rawFile)
    ? rawFile
    : path.resolve(rootDir, rawFile);
  return normalizeToPosixPath(path.relative(rootDir, abs));
}

function isMissingBinaryError(error: unknown): boolean {
  const err = error as { code?: string };
  return err?.code === 'ENOENT';
}

async function execCliCapture(
  cmd: string,
  args: string[],
  cwd: string,
): Promise<{ ok: boolean; stdout: string; stderr: string; missing?: boolean; errorMsg?: string }> {
  try {
    const { stdout, stderr } = await execFileAsync(cmd, args, {
      cwd,
      timeout: 25000,
      maxBuffer: 8 * 1024 * 1024,
      encoding: 'utf8',
    });
    return { ok: true, stdout, stderr };
  } catch (error) {
    if (isMissingBinaryError(error)) {
      return { ok: false, stdout: '', stderr: '', missing: true };
    }
    const err = error as { stdout?: string; stderr?: string; message?: string };
    return {
      ok: false,
      stdout: err.stdout ?? '',
      stderr: err.stderr ?? '',
      errorMsg: err.message ?? String(error),
    };
  }
}

export function parseGolangciLintJson(
  rootDir: string,
  jsonText: string,
): {
  controlFlow: Finding<ControlFlowAction>[];
  structure: Finding<StructureAction>[];
} {
  const trimmed = jsonText.trim();
  if (!trimmed.startsWith('{')) {
    return { controlFlow: [], structure: [] };
  }

  const parsed = JSON.parse(trimmed) as {
    Issues?: Array<{
      FromLinter?: string;
      Text?: string;
      Pos?: { Filename?: string; Line?: number; Column?: number };
    }>;
  };

  const controlFlow: Finding<ControlFlowAction>[] = [];
  const structure: Finding<StructureAction>[] = [];

  for (const issue of parsed.Issues ?? []) {
    const linter = issue.FromLinter ?? '';
    const file = issue.Pos?.Filename;
    if (!linter || !file) continue;

    const relPath = normalizeRelPath(rootDir, file);
    const startLine = issue.Pos?.Line ?? 1;
    const msg = issue.Text ?? linter;

    if (linter === 'depguard') {
      structure.push({
        id: createFindingId(['structure', 'golangci', linter, relPath, startLine, issue.Pos?.Column, msg]),
        language: 'go',
        pack: 'structure',
        scope: 'file',
        ruleId: `golangci:${linter}`,
        targets: [{ filePath: relPath, startLine }],
        evidence: {
          staticSignals: ['golangci-depguard-boundary', msg],
        },
        tier: 'B',
        proposedAction: 'ENCAPSULATE_BOUNDARY',
        confidence: 'high',
        rationale: msg,
        autofixable: false,
      });
      continue;
    }

    if (linter === 'errcheck') {
      controlFlow.push({
        id: createFindingId(['control-flow', 'golangci', linter, relPath, startLine, issue.Pos?.Column, msg]),
        language: 'go',
        pack: 'control-flow',
        scope: 'ast-node',
        ruleId: 'golangci:errcheck',
        targets: [{ filePath: relPath, startLine, endLine: startLine }],
        evidence: {
          staticSignals: ['golangci-errcheck', msg],
        },
        tier: 'A',
        proposedAction: 'PROPAGATE_ERROR',
        confidence: 'high',
        rationale: msg,
        autofixable: false,
      });
      continue;
    }

    if (linter === 'staticcheck') {
      const isSilentEmpty = /\bSA9003\b/.test(msg);
      const isRedundant = /\b(?:SA4000|SA4006|SA4017|S1002|S1008)\b/.test(msg);
      if (!isSilentEmpty && !isRedundant) continue;
      controlFlow.push({
        id: createFindingId(['control-flow', 'golangci', linter, relPath, startLine, issue.Pos?.Column, msg]),
        language: 'go',
        pack: 'control-flow',
        scope: 'ast-node',
        ruleId: 'golangci:staticcheck',
        targets: [{ filePath: relPath, startLine, endLine: startLine }],
        evidence: {
          staticSignals: ['golangci-staticcheck', msg],
        },
        tier: 'A',
        proposedAction: isSilentEmpty ? 'PROPAGATE_ERROR' : 'DELETE',
        confidence: 'high',
        rationale: msg,
        autofixable: false,
      });
      continue;
    }

    if (linter === 'gocyclo' || linter === 'nestif') {
      controlFlow.push({
        id: createFindingId(['control-flow', 'golangci', linter, relPath, startLine, issue.Pos?.Column, msg]),
        language: 'go',
        pack: 'control-flow',
        scope: 'ast-node',
        ruleId: `golangci:${linter}`,
        targets: [{ filePath: relPath, startLine, endLine: startLine }],
        evidence: {
          staticSignals: [`golangci-${linter}`, msg],
        },
        tier: 'B',
        proposedAction: 'FLATTEN_ONLY',
        confidence: 'medium',
        rationale: msg,
        autofixable: false,
      });
      continue;
    }

    if (linter === 'unused') {
      controlFlow.push({
        id: createFindingId(['control-flow', 'golangci', linter, relPath, startLine, issue.Pos?.Column, msg]),
        language: 'go',
        pack: 'control-flow',
        scope: 'ast-node',
        ruleId: 'golangci:unused',
        targets: [{ filePath: relPath, startLine, endLine: startLine }],
        evidence: {
          staticSignals: ['golangci-unused', msg],
        },
        tier: 'B',
        proposedAction: 'DELETE',
        confidence: 'high',
        rationale: msg,
        autofixable: false,
      });
    }
  }

  return { controlFlow, structure };
}

export async function runGolangciLintCheck(
  rootDir: string,
  paths: string[],
): Promise<{
  controlFlow: Finding<ControlFlowAction>[];
  structure: Finding<StructureAction>[];
  warnings: string[];
}> {
  const resolvedRoot = path.resolve(rootDir);
  if (!fs.existsSync(path.join(resolvedRoot, 'go.mod'))) {
    return {
      controlFlow: [],
      structure: [],
      warnings: ['[unconfigured] No go.mod found in target repo; golangci-lint check skipped.'],
    };
  }

  const targets = paths.length > 0 ? paths : ['./...'];
  const res = await execCliCapture(
    'golangci-lint',
    ['run', '--out-format', 'json', ...targets],
    resolvedRoot,
  );

  if (res.missing) {
    return {
      controlFlow: [],
      structure: [],
      warnings: ['golangci-lint CLI not installed on PATH; Go lint/depguard check skipped.'],
    };
  }
  if (res.stdout.trim().startsWith('{')) {
    const parsed = parseGolangciLintJson(resolvedRoot, res.stdout);
    return { ...parsed, warnings: [] };
  }
  return {
    controlFlow: [],
    structure: [],
    warnings: res.ok
      ? []
      : [`golangci-lint check skipped or failed: ${res.errorMsg ?? res.stderr}`],
  };
}

export function parseDeadcodeJson(
  rootDir: string,
  jsonText: string,
): Finding<StructureAction>[] {
  const trimmed = jsonText.trim();
  if (!trimmed.startsWith('[')) return [];

  const pkgs = JSON.parse(trimmed) as Array<{
    Name?: string;
    Path?: string;
    Funcs?: Array<{
      Name?: string;
      Position?: { Filename?: string; Line?: number };
    }>;
  }>;

  const findings: Finding<StructureAction>[] = [];
  for (const pkg of pkgs) {
    for (const fn of pkg.Funcs ?? []) {
      const file = fn.Position?.Filename;
      const fnName = fn.Name;
      if (!file || !fnName) continue;
      const relPath = normalizeRelPath(rootDir, file);
      const startLine = fn.Position?.Line ?? 1;

      findings.push({
        id: createFindingId(['structure', 'deadcode', relPath, startLine, fnName]),
        language: 'go',
        pack: 'structure',
        scope: 'file',
        ruleId: 'go-deadcode-unreachable-func',
        targets: [{ filePath: relPath, startLine, symbol: fnName }],
        evidence: {
          staticSignals: ['go-deadcode-unreachable', ...(pkg.Path ? [`pkg:${pkg.Path}`] : [])],
        },
        tier: 'B',
        proposedAction: 'ENCAPSULATE_BOUNDARY',
        confidence: 'high',
        rationale: `Unreachable Go function "${fnName}" reported by deadcode; verify before deletion.`,
        autofixable: false,
      });
    }
  }

  return findings;
}

export async function runDeadcodeCheck(
  rootDir: string,
  paths: string[],
): Promise<ExternalToolResult<StructureAction>> {
  const resolvedRoot = path.resolve(rootDir);
  if (!fs.existsSync(path.join(resolvedRoot, 'go.mod'))) {
    return {
      findings: [],
      warnings: ['[unconfigured] No go.mod found; Go deadcode check skipped.'],
    };
  }

  const targets = paths.length > 0 ? paths : ['./...'];
  const res = await execCliCapture('deadcode', ['-json', ...targets], resolvedRoot);
  if (res.missing) {
    return {
      findings: [],
      warnings: ['deadcode CLI not installed on PATH; Go unreachable-symbol scan skipped.'],
    };
  }
  if (res.stdout.trim().startsWith('[')) {
    return {
      findings: parseDeadcodeJson(resolvedRoot, res.stdout),
      warnings: [],
    };
  }
  return {
    findings: [],
    warnings: res.ok
      ? []
      : [`deadcode check skipped or failed: ${res.errorMsg ?? res.stderr}`],
  };
}

export function parseGoVetOutput(
  rootDir: string,
  text: string,
): Finding<ControlFlowAction>[] {
  const findings: Finding<ControlFlowAction>[] = [];
  const lineRe = /^(.+?\.go):(\d+)(?::\d+)?:\s*(.+)$/;

  for (const rawLine of text.split(/\r?\n/)) {
    const match = rawLine.trim().match(lineRe);
    if (!match) continue;
    const [, file, lineStr, msg] = match;
    if (!file || !lineStr || !msg) continue;
    if (!/(unreachable|always|redundant)/i.test(msg)) continue;

    const relPath = normalizeRelPath(rootDir, file);
    const startLine = Number.parseInt(lineStr, 10);
    findings.push({
      id: createFindingId(['control-flow', 'go-vet', relPath, startLine]),
      language: 'go',
      pack: 'control-flow',
      scope: 'ast-node',
      ruleId: 'go:vet-unreachable',
      targets: [{ filePath: relPath, startLine, endLine: startLine }],
      evidence: {
        staticSignals: ['go-vet-static', msg],
      },
      tier: 'A',
      proposedAction: 'DELETE',
      confidence: 'high',
      rationale: msg,
      autofixable: false,
    });
  }

  return findings;
}

export async function runGoVetCheck(
  rootDir: string,
  paths: string[],
): Promise<ExternalToolResult<ControlFlowAction>> {
  const resolvedRoot = path.resolve(rootDir);
  if (!fs.existsSync(path.join(resolvedRoot, 'go.mod'))) {
    return { findings: [], warnings: [] };
  }
  const targets = paths.length > 0 ? paths : ['./...'];
  const res = await execCliCapture('go', ['vet', ...targets], resolvedRoot);
  if (res.missing) {
    return {
      findings: [],
      warnings: ['go CLI not installed on PATH; go vet check skipped.'],
    };
  }
  const combined = `${res.stdout}\n${res.stderr}`.trim();
  const findings = parseGoVetOutput(resolvedRoot, combined);
  return {
    findings,
    warnings: !res.ok && !findings.length ? ['go vet failed without usable diagnostics.'] : [],
  };
}
