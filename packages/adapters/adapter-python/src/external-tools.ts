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
import { captureFix } from '@hygiene/shared-analyzers';

import { pyrightCommand } from './pyright-command.js';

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

interface RuffPosition {
  row: number;
  column: number;
}

// Ruff reports one-based Unicode character positions, JS slices use UTF-16 offsets.
function ruffOffset(source: string, position?: RuffPosition): number {
  if (!position || !Number.isInteger(position.row)) return -1;
  const lines = source.split('\n');
  const line = lines[position.row - 1];
  if (line === undefined || !Number.isInteger(position.column) || position.column < 1) return -1;
  const chars = [...line.replace(/\r$/, '')];
  if (position.column > chars.length + 1) return -1;
  return lines.slice(0, position.row - 1).reduce((n, s) => n + s.length + 1, 0) +
    chars.slice(0, position.column - 1).join('').length;
}

export function parseRuffJson(
  rootDir: string,
  jsonText: string,
): Finding<ControlFlowAction>[] {
  const trimmed = jsonText.trim();
  if (!trimmed.startsWith('[')) return [];

  const items = JSON.parse(trimmed) as Array<{
    code?: string | null;
    message?: string;
    filename?: string;
    location?: { row?: number; column?: number };
    end_location?: { row?: number; column?: number };
    fix?: {
      applicability?: string;
      edits?: Array<{ location: RuffPosition; end_location: RuffPosition; content: string }>;
    };
  }>;

  const findings: Finding<ControlFlowAction>[] = [];
  const sharedEdits = new Map<string, Finding[]>();
  const sources = new Map<string, string>();
  for (const item of items) {
    const code = item.code ?? '';
    if (!code || !item.filename) continue;
    const relPath = normalizeRelPath(rootDir, item.filename);
    const startLine = item.location?.row ?? 1;
    const endLine = item.end_location?.row ?? startLine;
    const msg = item.message ?? `ruff violation ${code}`;

    let tier: 'A' | 'B' = 'B';
    let proposedAction: ControlFlowAction | undefined;
    let confidence: 'high' | 'medium' = 'medium';
    let fix;

    if (code === 'F401' || code === 'F841') {
      tier = 'A';
      proposedAction = 'DELETE';
      confidence = 'high';
      const file = path.resolve(rootDir, relPath);
      if (item.fix?.applicability === 'safe' && Array.isArray(item.fix.edits) && fs.existsSync(file)) {
        const source = sources.get(file) ?? fs.readFileSync(file, 'utf8');
        sources.set(file, source);
        fix = captureFix(source, item.fix.edits.map((edit) => ({
          start: ruffOffset(source, edit.location),
          end: ruffOffset(source, edit.end_location),
          text: edit.content,
        })));
      }
    } else if (code === 'E722' || code === 'BLE001' || code === 'S110' || code === 'S112') {
      tier = 'A';
      proposedAction = 'PROPAGATE_ERROR';
      confidence = 'high';
    } else if (code === 'B006') {
      tier = 'B';
      proposedAction = 'OBSERVE_FIRST';
      confidence = 'medium';
    } else if (code === 'C901' || code === 'SIM102' || code === 'PLR0912') {
      tier = 'B';
      proposedAction = 'FLATTEN_ONLY';
      confidence = 'medium';
    } else {
      continue;
    }

    findings.push({
      id: createFindingId([
        'control-flow', 'ruff', code, relPath, startLine, item.location?.column,
        JSON.stringify(fix?.edits),
      ]),
      language: 'python',
      pack: 'control-flow',
      scope: 'ast-node',
      ruleId: `ruff:${code}`,
      targets: [{ filePath: relPath, startLine, endLine }],
      evidence: {
        staticSignals: [`ruff-rule:${code}`, msg],
      },
      tier,
      proposedAction,
      confidence,
      rationale: msg,
      autofixable: Boolean(fix),
      fix,
    });
    if (fix) {
      const key = JSON.stringify([relPath, fix.edits]);
      const group = sharedEdits.get(key) ?? [];
      group.push(findings.at(-1)!);
      sharedEdits.set(key, group);
    }
  }

  // Ruff can offer one import rewrite for multiple diagnostics.
  for (const group of sharedEdits.values()) {
    if (group.length < 2) continue;
    const ids = group.map((f) => f.id);
    for (const finding of group) finding.fix!.sharedWith = ids;
  }
  return findings;
}

export async function runRuffCheck(
  rootDir: string,
  paths: string[],
): Promise<ExternalToolResult<ControlFlowAction>> {
  const resolvedRoot = path.resolve(rootDir);
  const targets = paths.length > 0 ? paths : ['.'];
  const res = await execCliCapture(
    'ruff',
    [
      'check',
      '--no-fix',
      '--no-cache',
      '--output-format',
      'json',
      '--select',
      'F401,F841,E722,BLE001,S110,S112,B006,C901,SIM102,PLR0912',
      ...targets,
    ],
    resolvedRoot,
  );

  if (res.missing) {
    return {
      findings: [],
      warnings: ['ruff CLI not installed on PATH; Python lint/dead-symbol check skipped.'],
    };
  }
  if (res.stdout.trim().startsWith('[')) {
    return {
      findings: parseRuffJson(resolvedRoot, res.stdout),
      warnings: [],
    };
  }
  return {
    findings: [],
    warnings: res.ok
      ? []
      : [`ruff check skipped or failed: ${res.errorMsg ?? res.stderr}`],
  };
}

const PYRIGHT_REDUNDANCY_RULES = new Set([
  'reportUnnecessaryIsInstance',
  'reportUnnecessaryComparison',
  'reportUnnecessaryContains',
  'reportUnreachable',
  'reportUnnecessaryTypeIgnoreComment',
]);

export function parsePyrightJson(
  rootDir: string,
  jsonText: string,
): Finding<ControlFlowAction>[] {
  const trimmed = jsonText.trim();
  if (!trimmed.startsWith('{')) return [];

  const parsed = JSON.parse(trimmed) as {
    generalDiagnostics?: Array<{
      file?: string;
      severity?: string;
      message?: string;
      rule?: string;
      range?: {
        start?: { line?: number };
        end?: { line?: number };
      };
    }>;
  };

  const findings: Finding<ControlFlowAction>[] = [];
  for (const diag of parsed.generalDiagnostics ?? []) {
    if (!diag.file || !diag.rule || !PYRIGHT_REDUNDANCY_RULES.has(diag.rule)) {
      continue;
    }
    const relPath = normalizeRelPath(rootDir, diag.file);
    // Pyright JSON lines are 0-based
    const startLine = (diag.range?.start?.line ?? 0) + 1;
    const endLine = (diag.range?.end?.line ?? diag.range?.start?.line ?? 0) + 1;
    const message = diag.message ?? diag.rule;

    findings.push({
      id: createFindingId(['control-flow', 'pyright', diag.rule, relPath, startLine]),
      language: 'python',
      pack: 'control-flow',
      scope: 'ast-node',
      ruleId: `pyright:${diag.rule}`,
      targets: [{ filePath: relPath, startLine, endLine }],
      evidence: {
        staticSignals: ['python-type-narrowing-redundant', message],
      },
      tier: 'A',
      proposedAction: 'DELETE',
      confidence: 'high',
      rationale: message,
      autofixable: false,
    });
  }

  return findings;
}

export function parseMypyOutput(
  rootDir: string,
  text: string,
): Finding<ControlFlowAction>[] {
  const findings: Finding<ControlFlowAction>[] = [];
  const lineRe = /^(.+?):(\d+)(?::\d+)?:\s*(?:error|warning|note):\s*(.+?)(?:\s+\[([^\]]+)\])?\s*$/;

  for (const rawLine of text.split(/\r?\n/)) {
    const match = rawLine.trim().match(lineRe);
    if (!match) continue;
    const [, file, lineStr, msg, code] = match;
    if (!file || !lineStr || !msg) continue;
    if (code !== 'redundant-expr' && code !== 'unreachable' && code !== 'truthy-bool') {
      continue;
    }

    const relPath = normalizeRelPath(rootDir, file);
    const startLine = Number.parseInt(lineStr, 10);
    findings.push({
      id: createFindingId(['control-flow', 'mypy', code, relPath, startLine]),
      language: 'python',
      pack: 'control-flow',
      scope: 'ast-node',
      ruleId: `mypy:${code}`,
      targets: [{ filePath: relPath, startLine, endLine: startLine }],
      evidence: {
        staticSignals: ['python-type-narrowing-redundant', msg],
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

export async function runPyrightCheck(
  rootDir: string,
  paths: string[],
): Promise<ExternalToolResult<ControlFlowAction>> {
  const resolvedRoot = path.resolve(rootDir);
  const targets = paths.length > 0 ? paths : ['.'];

  for (const cmd of ['basedpyright', 'pyright']) {
    const [command, args] = pyrightCommand(cmd, ['--outputjson', ...targets]);
    const res = await execCliCapture(command, args, resolvedRoot);
    if (res.missing) continue;
    if (res.stdout.trim().startsWith('{')) {
      return {
        findings: parsePyrightJson(resolvedRoot, res.stdout),
        warnings: [],
      };
    }
    return {
      findings: [],
      warnings: res.ok ? [] : [`${cmd} check skipped or failed: ${res.errorMsg ?? res.stderr}`],
    };
  }

  const mypyRes = await execCliCapture(
    'mypy',
    ['--show-error-codes', '--no-error-summary', '--enable-error-code', 'redundant-expr', ...targets],
    resolvedRoot,
  );
  if (!mypyRes.missing) {
    return {
      findings: parseMypyOutput(resolvedRoot, mypyRes.stdout),
      warnings: !mypyRes.ok && !mypyRes.stdout.trim() ? ['mypy failed without diagnostics.'] : [],
    };
  }

  return {
    findings: [],
    warnings: ['Neither basedpyright, pyright, nor mypy found on PATH; Python type-redundancy check skipped.'],
  };
}

export function parseVultureOutput(
  rootDir: string,
  text: string,
): Finding<StructureAction>[] {
  const findings: Finding<StructureAction>[] = [];
  const lineRe = /^(.+?):(\d+):\s*unused\s+(\w+)\s+'([^']+)'\s*\((\d+)%\s*confidence\)/;

  for (const rawLine of text.split(/\r?\n/)) {
    const match = rawLine.trim().match(lineRe);
    if (!match) continue;
    const [, file, lineStr, kind, symbol, confidenceStr] = match;
    if (!file || !lineStr || !symbol) continue;
    const relPath = normalizeRelPath(rootDir, file);
    const startLine = Number.parseInt(lineStr, 10);

    findings.push({
      id: createFindingId(['structure', 'vulture', relPath, startLine, symbol]),
      language: 'python',
      pack: 'structure',
      scope: 'file',
      ruleId: 'vulture-unused-symbol',
      targets: [{ filePath: relPath, startLine, symbol }],
      evidence: {
        staticSignals: [
          `vulture-unused-${kind}`,
          `vulture-confidence:${confidenceStr ?? '80'}`,
        ],
      },
      tier: 'B',
      proposedAction: 'ENCAPSULATE_BOUNDARY',
      confidence: Number.parseInt(confidenceStr ?? '80', 10) >= 90 ? 'high' : 'medium',
      rationale: `Unused Python ${kind} "${symbol}" reported by vulture (${confidenceStr}% confidence); verify before removal.`,
      autofixable: false,
    });
  }

  return findings;
}

export async function runVultureCheck(
  rootDir: string,
  paths: string[],
): Promise<ExternalToolResult<StructureAction>> {
  const resolvedRoot = path.resolve(rootDir);
  const targets = paths.length > 0 ? paths : ['.'];
  const res = await execCliCapture(
    'vulture',
    ['--min-confidence', '80', ...targets],
    resolvedRoot,
  );

  if (res.missing) {
    return {
      findings: [],
      warnings: ['vulture CLI not installed on PATH; Python dead-code scan skipped.'],
    };
  }
  return {
    findings: parseVultureOutput(resolvedRoot, res.stdout),
    warnings: !res.ok && !res.stdout.trim() ? ['vulture failed without diagnostics.'] : [],
  };
}

export function parseTachOutput(
  rootDir: string,
  text: string,
): Finding<StructureAction>[] {
  const findings: Finding<StructureAction>[] = [];
  // Handles common tach diagnostic lines containing file path and violation message
  const lineRe = /^([^\s:]+\.py)(?::(\d+))?\s*[-:]\s*(.+)$/;
  const arrowRe = /from\s+([^\s]+\.py)\s+to\s+([^\s]+)/i;

  for (const rawLine of text.split(/\r?\n/)) {
    const trimmed = rawLine.trim();
    if (!trimmed) continue;

    const arrow = trimmed.match(arrowRe);
    if (arrow?.[1] && arrow[2]) {
      const fromPath = normalizeRelPath(rootDir, arrow[1]);
      findings.push({
        id: createFindingId(['structure', 'tach', fromPath, arrow[2]]),
        language: 'python',
        pack: 'structure',
        scope: 'file',
        ruleId: 'tach-boundary-violation',
        targets: [{ filePath: fromPath }],
        evidence: {
          staticSignals: ['tach-boundary-violation', trimmed],
        },
        tier: 'B',
        proposedAction: 'ENCAPSULATE_BOUNDARY',
        confidence: 'high',
        rationale: `Python module boundary violation reported by tach: ${trimmed}`,
        autofixable: false,
      });
      continue;
    }

    const lineMatch = trimmed.match(lineRe);
    if (lineMatch?.[1] && lineMatch[3]) {
      const relPath = normalizeRelPath(rootDir, lineMatch[1]);
      const startLine = lineMatch[2] ? Number.parseInt(lineMatch[2], 10) : undefined;
      findings.push({
        id: createFindingId(['structure', 'tach', relPath, startLine ?? 0]),
        language: 'python',
        pack: 'structure',
        scope: 'file',
        ruleId: 'tach-boundary-violation',
        targets: [{ filePath: relPath, ...(startLine ? { startLine } : {}) }],
        evidence: {
          staticSignals: ['tach-boundary-violation', lineMatch[3]],
        },
        tier: 'B',
        proposedAction: 'ENCAPSULATE_BOUNDARY',
        confidence: 'high',
        rationale: `Python module boundary violation reported by tach: ${lineMatch[3]}`,
        autofixable: false,
      });
    }
  }

  return findings;
}

export async function runTachCheck(
  rootDir: string,
): Promise<ExternalToolResult<StructureAction>> {
  const resolvedRoot = path.resolve(rootDir);
  if (!fs.existsSync(path.join(resolvedRoot, 'tach.toml'))) {
    return {
      findings: [],
      warnings: ['[unconfigured] No tach.toml found in target repo; Python boundary check skipped.'],
    };
  }

  const res = await execCliCapture('tach', ['check'], resolvedRoot);
  if (res.missing) {
    return {
      findings: [],
      warnings: ['tach CLI not installed on PATH; Python boundary check skipped.'],
    };
  }

  const combined = `${res.stdout}\n${res.stderr}`.trim();
  const findings = res.ok ? [] : parseTachOutput(resolvedRoot, combined);
  return {
    findings,
    warnings: !res.ok && !findings.length ? ['tach failed without usable diagnostics.'] : [],
  };
}
