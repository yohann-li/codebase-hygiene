import { execFile } from 'node:child_process';
import os from 'node:os';
import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

export interface WorktreeSandbox {
  rootDir: string;
  worktreePath: string;
  commit: string;
}

export async function createWorktreeSandbox(
  rootDir: string,
): Promise<WorktreeSandbox> {
  const resolvedRoot = path.resolve(rootDir);
  const worktreePath = path.join(os.tmpdir(), 'hygiene-' + randomUUID());
  const git = async (flag: string) =>
    (await execFileAsync('git', ['rev-parse', flag], { cwd: resolvedRoot })).stdout.trim();
  if (await git('--show-prefix')) throw new Error('Expected the Git repository root.');
  const commit = await git('HEAD');
  await execFileAsync(
    'git',
    ['worktree', 'add', '--detach', worktreePath, commit],
    { cwd: resolvedRoot, timeout: 15000 },
  );

  return {
    rootDir: resolvedRoot,
    worktreePath,
    commit,
  };
}

export async function exportWorktreeDiff(
  sandbox: WorktreeSandbox,
): Promise<string> {
  const { stdout: head } = await execFileAsync('git', ['rev-parse', 'HEAD'], {
    cwd: sandbox.worktreePath,
    timeout: 10000,
  });

  if (head.trim() !== sandbox.commit) throw new Error('Worktree HEAD changed.');
  const { stdout } = await execFileAsync('git', ['diff', '--binary', '--no-ext-diff', sandbox.commit], {
    cwd: sandbox.worktreePath,
    timeout: 15000,
    maxBuffer: 8 * 1024 * 1024,
  });
  return stdout;
}

export async function cleanupWorktreeSandbox(
  sandbox: WorktreeSandbox,
): Promise<void> {
  await execFileAsync(
    'git', ['worktree', 'remove', '--force', sandbox.worktreePath],
    { cwd: sandbox.rootDir, timeout: 30000 },
  );
}
