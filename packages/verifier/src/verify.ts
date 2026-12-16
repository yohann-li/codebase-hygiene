import { exec, execFile } from 'node:child_process';
import path from 'node:path';
import { promisify } from 'node:util';
import {
  normalizeToPosixPath,
  type HygieneConfig,
  type PackType,
  type ScanReport,
} from '@hygiene/core';

const execAsync = promisify(exec);
const execFileAsync = promisify(execFile);

export interface HygieneMetrics {
  findingsCount: number;
  dependencyViolations?: number;
  avgComplexity?: number;
}

export interface ScanBaseline extends HygieneMetrics {
  pack?: PackType;
  paths?: string[];
}

export async function measureScan(
  baseline: ScanBaseline,
  scope: string[],
  scans: Record<PackType, (paths: string[]) => Promise<ScanReport>>,
): Promise<HygieneMetrics> {
  const pack = baseline.pack ?? 'control-flow';
  const paths = baseline.paths ?? scope;
  if ((pack !== 'control-flow' && pack !== 'structure') ||
      !Array.isArray(paths) || paths.some((p) => typeof p !== 'string')) {
    throw new Error('Invalid baseline pack or paths.');
  }
  const report = await scans[pack](paths);
  // Pack reports have a finding count but no dependency or complexity metric.
  return { findingsCount: report.findings.length };
}

export interface MetricDelta {
  findingsDelta: number;
  dependencyViolationsDelta?: number;
  avgComplexityDelta?: number;
}

export interface CheckResult {
  name: string;
  command: string;
  passed: boolean;
  output: string;
}

export interface VerifyOptions {
  rootDir: string;
  config: HygieneConfig;
  scope?: string[];
  baselineMetrics?: ScanBaseline;
  currentMetrics?: HygieneMetrics;
  collectCurrentMetrics?: (baseline: ScanBaseline) => Promise<HygieneMetrics>;
  changedFiles?: string[];
  approvedFiles?: string[];
  autoDetectChangedFiles?: boolean;
  requireGit?: boolean;
  skipCommands?: boolean;
}

export async function detectGitChangedFiles(rootDir: string, strict = false): Promise<string[]> {
  const files = new Set<string>();
  const commands = [
    ['diff', '--name-only', '--no-renames', '-z', 'HEAD'],
    ['ls-files', '--others', '--exclude-standard', '-z'],
  ];
  for (const args of commands) {
    try {
      const { stdout } = await execFileAsync('git', args, {
        cwd: rootDir, timeout: 5000, maxBuffer: 4 * 1024 * 1024,
      });
      for (const name of stdout.split('\0')) {
        if (name) files.add(normalizeToPosixPath(name));
      }
    } catch (error) {
      if (strict) throw error;
    }
  }
  return Array.from(files).sort();
}

export interface VerificationResult {
  status: 'PASS' | 'REJECT';
  checks: CheckResult[];
  changedFiles: string[];
  metricDelta?: MetricDelta;
  reasons: string[];
}

async function runVerificationCommand(
  name: string,
  command: string,
  cwd: string,
): Promise<CheckResult> {
  try {
    const { stdout, stderr } = await execAsync(command, {
      cwd,
      // Desktop hosts can launch Node by absolute path without putting it on PATH.
      env: {
        ...process.env,
        PATH: [process.env.PATH, path.dirname(process.execPath)].filter(Boolean).join(path.delimiter),
      },
      timeout: 120_000,
      maxBuffer: 8 * 1024 * 1024,
    });
    return {
      name,
      command,
      passed: true,
      output: `${stdout}${stderr}`.trim().slice(0, 2000),
    };
  } catch (error) {
    const err = error as { stdout?: string; stderr?: string; message?: string };
    return {
      name,
      command,
      passed: false,
      output: `${err.stdout ?? ''}\n${err.stderr ?? ''}\n${err.message ?? ''}`
        .trim()
        .slice(0, 2000),
    };
  }
}

export async function verifyChanges(
  options: VerifyOptions,
): Promise<VerificationResult> {
  const reasons: string[] = [];
  const checks: CheckResult[] = [];

  if (!options.skipCommands) {
    const typecheckCmd = options.config.verification.typecheckCmd.trim();
    if (typecheckCmd) {
      const res = await runVerificationCommand(
        'typecheck',
        typecheckCmd,
        options.rootDir,
      );
      checks.push(res);
      if (!res.passed) {
        reasons.push(`Typecheck command failed: ${typecheckCmd}`);
      }
    }

    const testCmd = options.config.verification.testCmd.trim();
    if (testCmd) {
      const res = await runVerificationCommand('test', testCmd, options.rootDir);
      checks.push(res);
      if (!res.passed) {
        reasons.push(`Test command failed: ${testCmd}`);
      }
    }
  }

  let current = options.currentMetrics;
  const baseline = options.baselineMetrics;
  if (baseline && options.collectCurrentMetrics) {
    try {
      current = await options.collectCurrentMetrics(baseline);
    } catch (error) {
      reasons.push(`Could not collect current metrics: ${String(error)}`);
    }
  }

  let rawChanged = options.changedFiles ?? [];
  if (options.changedFiles === undefined && options.autoDetectChangedFiles) {
    try {
      rawChanged = await detectGitChangedFiles(options.rootDir, options.requireGit);
    } catch (error) {
      reasons.push(`Could not verify changed files: ${String(error)}`);
    }
  }
  const normalizedChanged = rawChanged.map(normalizeToPosixPath);
  const normalizedApproved = options.approvedFiles?.map(normalizeToPosixPath);

  if (normalizedChanged.length > options.config.guardrails.maxFilesPerPr) {
    reasons.push(
      `Changed files (${normalizedChanged.length}) exceed maxFilesPerPr (${options.config.guardrails.maxFilesPerPr}).`,
    );
  }

  if (
    options.config.guardrails.strictScopeOnly &&
    normalizedApproved &&
    normalizedChanged.length > 0
  ) {
    const approvedSet = new Set(normalizedApproved);
    const unapproved = normalizedChanged.filter((f) => !approvedSet.has(f));
    if (unapproved.length > 0) {
      reasons.push(
        `Strict scope violation: modified unapproved files [${unapproved.join(', ')}].`,
      );
    }
  }

  let metricDelta: MetricDelta | undefined;
  const keys = ['findingsCount', 'dependencyViolations', 'avgComplexity'] as const;
  if (baseline) {
    for (const key of keys) {
      if (key !== 'findingsCount' && baseline[key] === undefined) continue;
      if (![baseline[key], current?.[key]].every((n) =>
        typeof n === 'number' && Number.isFinite(n) && n >= 0 &&
        (key === 'avgComplexity' || Number.isInteger(n)))) {
        reasons.push(`Missing or invalid comparable metrics for ${key}.`);
      }
    }
  }
  if (baseline && current &&
      Number.isFinite(current.findingsCount) && Number.isFinite(baseline.findingsCount)) {
    const findingsDelta = current.findingsCount - baseline.findingsCount;
    metricDelta = { findingsDelta };

    if (findingsDelta > 0) {
      reasons.push(
        `Hygiene findings regressed by +${findingsDelta} (baseline ${baseline.findingsCount} -> current ${current.findingsCount}).`,
      );
    }

    if (
      baseline.dependencyViolations !== undefined &&
      current.dependencyViolations !== undefined
    ) {
      const depDelta = current.dependencyViolations - baseline.dependencyViolations;
      metricDelta.dependencyViolationsDelta = depDelta;
      if (depDelta > 0) {
        reasons.push(`Dependency violations regressed by +${depDelta}.`);
      }
    }

    if (
      baseline.avgComplexity !== undefined &&
      current.avgComplexity !== undefined
    ) {
      const compDelta = Number((current.avgComplexity - baseline.avgComplexity).toFixed(2));
      metricDelta.avgComplexityDelta = compDelta;
      if (compDelta > 0) {
        reasons.push(`Average complexity regressed by +${compDelta}.`);
      }
    }
  }

  return {
    status: reasons.length === 0 ? 'PASS' : 'REJECT',
    checks,
    changedFiles: normalizedChanged,
    metricDelta,
    reasons,
  };
}
