import { execFile } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';

const execFileAsync = promisify(execFile);

export interface WorktreeSandbox {
  rootDir: string;
  worktreePath: string;
  label: string;
}

export async function createWorktreeSandbox(
  rootDir: string,
  labelPrefix = 'hygiene',
): Promise<WorktreeSandbox> {
  const resolvedRoot = path.resolve(rootDir);
  const worktreesBase = path.join(resolvedRoot, '.hygiene-worktrees');
  fs.mkdirSync(worktreesBase, { recursive: true });
  const uniqueSuffix = `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
  const label = `${labelPrefix}-${uniqueSuffix}`;
  const worktreePath = path.join(worktreesBase, label);

  await execFileAsync(
    'git',
    ['worktree', 'add', '--detach', worktreePath, 'HEAD'],
    { cwd: resolvedRoot, timeout: 15000 },
  );

  return {
    rootDir: resolvedRoot,
    worktreePath,
    label,
  };
}

export async function exportWorktreeDiff(
  sandbox: WorktreeSandbox,
): Promise<string> {
  try {
    await execFileAsync('git', ['add', '-N', '.'], {
      cwd: sandbox.worktreePath,
      timeout: 10000,
    });
  } catch {
    // Ignore if nothing to intent-to-add
  }

  const { stdout } = await execFileAsync('git', ['diff', 'HEAD'], {
    cwd: sandbox.worktreePath,
    timeout: 15000,
    maxBuffer: 8 * 1024 * 1024,
  });
  return stdout;
}

export async function cleanupWorktreeSandbox(
  sandbox: WorktreeSandbox,
): Promise<void> {
  try {
    await execFileAsync(
      'git',
      ['worktree', 'remove', '--force', sandbox.worktreePath],
      { cwd: sandbox.rootDir, timeout: 15000 },
    );
  } catch {
    fs.rmSync(sandbox.worktreePath, { recursive: true, force: true });
    try {
      await execFileAsync('git', ['worktree', 'prune'], {
        cwd: sandbox.rootDir,
        timeout: 10000,
      });
    } catch {
      // Ignore prune error
    }
  }
}
