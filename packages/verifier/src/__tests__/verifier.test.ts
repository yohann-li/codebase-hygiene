import { execFile } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { describe, expect, it } from 'vitest';
import { detectGitChangedFiles, verifyChanges } from '../index.js';

const execFileAsync = promisify(execFile);

describe('@hygiene/verifier', () => {
  it('handles non-git dirs safely and auto-detects unapproved git changes', async () => {
    const nonGitDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hygiene-nongit-'));
    const gitDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hygiene-git-'));
    try {
      await expect(detectGitChangedFiles(nonGitDir)).rejects.toThrow();

      await execFileAsync('git', ['init', '-b', 'main'], { cwd: gitDir });
      await execFileAsync('git', ['config', 'user.email', 'test@example.com'], { cwd: gitDir });
      await execFileAsync('git', ['config', 'user.name', 'Test'], { cwd: gitDir });

      fs.mkdirSync(path.join(gitDir, 'src'), { recursive: true });
      fs.writeFileSync(path.join(gitDir, 'src', 'a.ts'), 'export const a = 1;\n', 'utf8');
      fs.writeFileSync(path.join(gitDir, 'src', 'b.ts'), 'export const b = 1;\n', 'utf8');
      await execFileAsync('git', ['add', '-A'], { cwd: gitDir });
      await execFileAsync('git', ['commit', '-m', 'init'], { cwd: gitDir });

      fs.writeFileSync(path.join(gitDir, 'src', 'b.ts'), 'export const b = 2;\n', 'utf8');

      const res = await verifyChanges(gitDir, new Set(['src/a.ts']), {
        typecheckCmd: 'node --version', testCmd: 'node --version',
      });
      expect(res.checks.map((c) => c.output)).toEqual([process.version, process.version]);

      expect(res.status).toBe('REJECT');
      expect(res.reasons.some((r) => r.includes('src/b.ts'))).toBe(true);
    } finally {
      fs.rmSync(nonGitDir, { recursive: true, force: true });
      fs.rmSync(gitDir, { recursive: true, force: true });
    }
  });
});
