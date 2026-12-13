import { exec, execFile } from 'node:child_process';
import { promisify } from 'node:util';
import {
  normalizeToPosixPath,
  type HygieneConfig,
} from '@hygiene/core';

const execAsync = promisify(exec);
const execFileAsync = promisify(execFile);

export interface HygieneMetrics {
  findingsCount: number;
  dependencyViolations?: number;
  avgComplexity?: number;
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
  baselineMetrics?: HygieneMetrics;
  currentMetrics?: HygieneMetrics;
  changedFiles?: string[];
  approvedFiles?: string[];
  autoDetectChangedFiles?: boolean;
  skipCommands?: boolean;
}

export async function detectGitChangedFiles(rootDir: string): Promise<string[]> {
  const files = new Set<string>();
  try {
    const { stdout: diffOut } = await execFileAsync(
      'git',
      ['diff', '--name-only', 'HEAD'],
      { cwd: rootDir, timeout: 5000, maxBuffer: 4 * 1024 * 1024 },
    );
    for (const line of diffOut.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (trimmed) files.add(normalizeToPosixPath(trimmed));
    }
  } catch {
    return [];
  }

  try {
    const { stdout: untrackedOut } = await execFileAsync(
      'git',
      ['ls-files', '--others', '--exclude-standard'],
      { cwd: rootDir, timeout: 5000, maxBuffer: 4 * 1024 * 1024 },
    );
    for (const line of untrackedOut.split(/\r?\n/)) {
      const trimmed = line.trim();
      if (trimmed) files.add(normalizeToPosixPath(trimmed));
    }
  } catch {
    // Ignore untracked check failure if HEAD diff succeeded
  }

  return Array.from(files).sort();
}

export interface VerificationResult {
  status: 'PASS' | 'REJECT';
  checks: CheckResult[];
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

  const rawChanged =
    options.changedFiles !== undefined
      ? options.changedFiles
      : options.autoDetectChangedFiles
        ? await detectGitChangedFiles(options.rootDir)
        : [];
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
  if (options.baselineMetrics && options.currentMetrics) {
    const findingsDelta =
      options.currentMetrics.findingsCount - options.baselineMetrics.findingsCount;
    metricDelta = { findingsDelta };

    if (findingsDelta > 0) {
      reasons.push(
        `Hygiene findings regressed by +${findingsDelta} (baseline ${options.baselineMetrics.findingsCount} -> current ${options.currentMetrics.findingsCount}).`,
      );
    }

    if (
      options.baselineMetrics.dependencyViolations !== undefined &&
      options.currentMetrics.dependencyViolations !== undefined
    ) {
      const depDelta =
        options.currentMetrics.dependencyViolations -
        options.baselineMetrics.dependencyViolations;
      metricDelta.dependencyViolationsDelta = depDelta;
      if (depDelta > 0) {
        reasons.push(`Dependency violations regressed by +${depDelta}.`);
      }
    }

    if (
      options.baselineMetrics.avgComplexity !== undefined &&
      options.currentMetrics.avgComplexity !== undefined
    ) {
      const compDelta = Number(
        (
          options.currentMetrics.avgComplexity -
          options.baselineMetrics.avgComplexity
        ).toFixed(2),
      );
      metricDelta.avgComplexityDelta = compDelta;
      if (compDelta > 0) {
        reasons.push(`Average complexity regressed by +${compDelta}.`);
      }
    }
  }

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

  return {
    status: reasons.length === 0 ? 'PASS' : 'REJECT',
    checks,
    metricDelta,
    reasons,
  };
}
