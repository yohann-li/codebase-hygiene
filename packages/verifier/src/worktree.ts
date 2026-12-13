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
  label = `hygiene-${Date.now()}`,
): Promise<WorktreeSandbox> {
  const resolvedRoot = path.resolve(rootDir);
  const worktreesBase = path.join(resolvedRoot, '.hygiene-worktrees');
  fs.mkdirSync(worktreesBase, { recursive: true });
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
  }
}
