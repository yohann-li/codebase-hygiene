import { execFile } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { describe, expect, it } from 'vitest';
import { DEFAULT_HYGIENE_CONFIG } from '@hygiene/core';
import { detectGitChangedFiles, verifyChanges } from '../index.js';

const execFileAsync = promisify(execFile);

describe('@hygiene/verifier', () => {
  it('runs node verification when a desktop host omits Node from PATH', async () => {
    const original = process.env.PATH;
    try {
      process.env.PATH = os.tmpdir();
      const result = await verifyChanges({
        rootDir: os.tmpdir(),
        config: {
          ...DEFAULT_HYGIENE_CONFIG,
          verification: { typecheckCmd: 'node --version', testCmd: 'node --version' },
        },
      });
      expect(result.checks.map((c) => c.output)).toEqual([process.version, process.version]);
    } finally {
      process.env.PATH = original;
    }
  });

  it.each([undefined, { findingsCount: 0 }])('rejects incomplete current metrics %j', async (currentMetrics) => {
    const result = await verifyChanges({
      rootDir: process.cwd(), config: DEFAULT_HYGIENE_CONFIG, skipCommands: true,
      baselineMetrics: { findingsCount: 0, avgComplexity: 1 }, currentMetrics,
    });
    expect(result.status).toBe('REJECT');
    expect(result.reasons.join()).toContain('metrics');
  });

  it('passes when scope and metric deltas are valid', async () => {
    const res = await verifyChanges({
      rootDir: process.cwd(),
      config: DEFAULT_HYGIENE_CONFIG,
      changedFiles: ['src/a.ts'],
      approvedFiles: ['src/a.ts'],
      baselineMetrics: { findingsCount: 10, dependencyViolations: 2 },
      currentMetrics: { findingsCount: 7, dependencyViolations: 1 },
      skipCommands: true,
    });

    expect(res.status).toBe('PASS');
    expect(res.metricDelta?.findingsDelta).toBe(-3);
  });

  it('rejects unapproved file edits, maxFilesPerPr overflow, and metric regressions', async () => {
    const config = {
      ...DEFAULT_HYGIENE_CONFIG,
      guardrails: {
        ...DEFAULT_HYGIENE_CONFIG.guardrails,
        maxFilesPerPr: 2,
      },
    };

    const res = await verifyChanges({
      rootDir: process.cwd(),
      config,
      changedFiles: ['src/a.ts', 'src/b.ts', 'src/unapproved.ts'],
      approvedFiles: ['src/a.ts', 'src/b.ts'],
      baselineMetrics: { findingsCount: 5 },
      currentMetrics: { findingsCount: 8 },
      skipCommands: true,
    });

    expect(res.status).toBe('REJECT');
    expect(res.reasons).toHaveLength(3);
  });

  it('executes verification commands cleanly', async () => {
    const config = {
      ...DEFAULT_HYGIENE_CONFIG,
      verification: {
        typecheckCmd: 'node -e "process.exit(0)"',
        testCmd: 'node -e "process.exit(0)"',
      },
    };

    const res = await verifyChanges({
      rootDir: process.cwd(),
      config,
    });

    expect(res.status).toBe('PASS');
    expect(res.checks).toHaveLength(2);
    expect(res.checks.every((c) => c.passed)).toBe(true);
  });

  it('handles non-git dirs safely and auto-detects unapproved git changes', async () => {
    const nonGitDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hygiene-nongit-'));
    const gitDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hygiene-git-'));
    try {
      expect(await detectGitChangedFiles(nonGitDir)).toEqual([]);

      await execFileAsync('git', ['init', '-b', 'main'], { cwd: gitDir });
      await execFileAsync('git', ['config', 'user.email', 'test@example.com'], { cwd: gitDir });
      await execFileAsync('git', ['config', 'user.name', 'Test'], { cwd: gitDir });

      fs.mkdirSync(path.join(gitDir, 'src'), { recursive: true });
      fs.writeFileSync(path.join(gitDir, 'src', 'a.ts'), 'export const a = 1;\n', 'utf8');
      fs.writeFileSync(path.join(gitDir, 'src', 'b.ts'), 'export const b = 1;\n', 'utf8');
      await execFileAsync('git', ['add', '-A'], { cwd: gitDir });
      await execFileAsync('git', ['commit', '-m', 'init'], { cwd: gitDir });

      fs.writeFileSync(path.join(gitDir, 'src', 'b.ts'), 'export const b = 2;\n', 'utf8');

      const res = await verifyChanges({
        rootDir: gitDir,
        config: DEFAULT_HYGIENE_CONFIG,
        approvedFiles: ['src/a.ts'],
        autoDetectChangedFiles: true,
        skipCommands: true,
      });

      expect(res.status).toBe('REJECT');
      expect(res.reasons.some((r) => r.includes('src/b.ts'))).toBe(true);
    } finally {
      fs.rmSync(nonGitDir, { recursive: true, force: true });
      fs.rmSync(gitDir, { recursive: true, force: true });
    }
  });
});
