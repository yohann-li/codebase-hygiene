import { exec, execFile } from 'node:child_process';
import path from 'node:path';
import { promisify } from 'node:util';
import { normalizeToPosixPath } from '@hygiene/core';

const execAsync = promisify(exec);
const execFileAsync = promisify(execFile);

export interface CheckResult {
  name: string;
  command: string;
  passed: boolean;
  output: string;
}

export async function detectGitChangedFiles(rootDir: string): Promise<string[]> {
  const files = new Set<string>();
  const commands = [
    ['diff', '--name-only', '--no-renames', '-z', 'HEAD'],
    ['ls-files', '--others', '--exclude-standard', '-z'],
  ];
  for (const args of commands) {
    const { stdout } = await execFileAsync('git', args, {
      cwd: rootDir, timeout: 5000, maxBuffer: 4 * 1024 * 1024,
    });
    for (const name of stdout.split('\0')) {
      if (name) files.add(normalizeToPosixPath(name));
    }
  }
  return Array.from(files).sort();
}

export interface VerificationResult {
  status: 'PASS' | 'REJECT';
  checks: CheckResult[];
  changedFiles: string[];
  reasons: string[];
}

export async function runVerificationCommand(
  name: string,
  command: string,
  cwd: string,
): Promise<CheckResult> {
  try {
    const { stdout, stderr } = await execAsync(command, {
      cwd,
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
  root: string, approved: Set<string>, commands: { typecheckCmd: string; testCmd: string },
): Promise<VerificationResult> {
  const reasons: string[] = [];
  const checks: CheckResult[] = [];
  for (const name of ['typecheck', 'test'] as const) {
    const command = commands[`${name}Cmd`].trim();
    if (!command) throw new Error('Missing verification command: ' + name);
    const check = await runVerificationCommand(name, command, root);
    checks.push(check);
    if (!check.passed) reasons.push(name + ' failed.');
  }
  const changedFiles = await detectGitChangedFiles(root);
  for (const file of changedFiles) {
    if (!approved.has(file)) reasons.push('Outside authorized scope: ' + file);
  }
  return { checks, reasons, changedFiles, status: reasons.length ? 'REJECT' : 'PASS' };
}
