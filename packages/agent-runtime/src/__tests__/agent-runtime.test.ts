import { execFile } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { describe, expect, it } from 'vitest';
import { DEFAULT_HYGIENE_CONFIG } from '@hygiene/core';
import { createTypeScriptAdapter } from '@hygiene/adapter-ts';
import {
  parseAcpxNdjson,
  runAutomatedPipeline,
  type AgentRunner,
} from '../index.js';

const execFileAsync = promisify(execFile);

async function initTempGitRepo(): Promise<string> {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hygiene-pipeline-'));
  await execFileAsync('git', ['init', '-b', 'main'], { cwd: dir });
  await execFileAsync('git', ['config', 'user.email', 'test@example.com'], {
    cwd: dir,
  });
  await execFileAsync('git', ['config', 'user.name', 'Test'], { cwd: dir });
  fs.mkdirSync(path.join(dir, 'src'), { recursive: true });
  fs.writeFileSync(
    path.join(dir, 'src', 'service.ts'),
    `export function loadValue(): number {
  try {
    return 42;
  } catch (err) {}
  return 0;
}
`,
    'utf8',
  );
  fs.writeFileSync(
    path.join(dir, 'src', 'other.ts'),
    `export const OTHER = 1;\n`,
    'utf8',
  );
  await execFileAsync('git', ['add', '-A'], { cwd: dir });
  await execFileAsync('git', ['commit', '-m', 'init'], { cwd: dir });
  return dir;
}

const TEST_CONFIG = {
  ...DEFAULT_HYGIENE_CONFIG,
  verification: {
    typecheckCmd: 'node -e "process.exit(0)"',
    testCmd: 'node -e "process.exit(0)"',
  },
};

describe('@hygiene/agent-runtime', () => {
  it('parses acpx NDJSON output and falls back cleanly for plain text', () => {
    const ndjson = [
      JSON.stringify({ text: 'Auditing findings...\n' }),
      JSON.stringify({ content: 'Done.', approvedIds: ['id-1', 'id-2'] }),
      JSON.stringify({ error: { message: 'minor warning' } }),
    ].join('\n');

    const parsed = parseAcpxNdjson(ndjson);
    expect(parsed.summaryText).toBe('Auditing findings...\nDone.');
    expect(parsed.approvedIds).toEqual(['id-1', 'id-2']);
    expect(parsed.errors).toEqual(['minor warning']);

    const plain = parseAcpxNdjson('Plain markdown summary');
    expect(plain.summaryText).toBe('Plain markdown summary');
    expect(plain.approvedIds).toEqual([]);
  });

  it('supports dryRun without invoking runner or mutating worktrees', async () => {
    const repoDir = await initTempGitRepo();
    try {
      let runnerCalled = false;
      const runner: AgentRunner = {
        async runReadOnlyAudit() {
          runnerCalled = true;
          return { rawOutput: '', approvedCandidateIds: [], summaryMarkdown: '' };
        },
        async runRefactorInSandbox() {
          runnerCalled = true;
          return { rawOutput: '', changedFiles: [] };
        },
      };

      const adapter = createTypeScriptAdapter({
        rootDir: repoDir,
        enableExternalClis: false,
      });

      const res = await runAutomatedPipeline({
        rootDir: repoDir,
        pack: 'control-flow',
        paths: ['src'],
        config: TEST_CONFIG,
        adapters: [adapter],
        dryRun: true,
        runner,
      });

      expect(res.dryRun).toBe(true);
      expect(runnerCalled).toBe(false);
      expect(res.scanReport.findings.some((f) => f.ruleId === 'ts-silent-catch')).toBe(
        true,
      );
      expect(fs.existsSync(path.join(repoDir, '.hygiene-worktrees'))).toBe(false);
    } finally {
      fs.rmSync(repoDir, { recursive: true, force: true });
    }
  });

  it('runs full 7-stage PASS pipeline in isolated worktree without mutating main repo', async () => {
    const repoDir = await initTempGitRepo();
    try {
      const originalService = fs.readFileSync(
        path.join(repoDir, 'src', 'service.ts'),
        'utf8',
      );

      const runner: AgentRunner = {
        async runReadOnlyAudit(req) {
          return {
            rawOutput: 'ok',
            approvedCandidateIds: req.findings
              .filter((f) => f.ruleId === 'ts-silent-catch')
              .map((f) => f.id),
            summaryMarkdown: 'ok',
          };
        },
        async runRefactorInSandbox(req) {
          fs.writeFileSync(
            path.join(req.worktreeCwd, 'src', 'service.ts'),
            `export function loadValue(): number {
  try {
    return 42;
  } catch (err) {
    throw err;
  }
}
`,
            'utf8',
          );
          return { rawOutput: 'fixed', changedFiles: ['src/service.ts'] };
        },
      };

      const adapter = createTypeScriptAdapter({
        rootDir: repoDir,
        enableExternalClis: false,
      });

      const res = await runAutomatedPipeline({
        rootDir: repoDir,
        pack: 'control-flow',
        paths: ['src'],
        config: TEST_CONFIG,
        adapters: [adapter],
        runner,
      });

      expect(res.verification?.status).toBe('PASS');
      expect(res.verification?.metricDelta?.findingsDelta).toBeLessThan(0);
      expect(res.diffPatch).toContain('throw err;');
      expect(res.lockRulePatches.length).toBeGreaterThan(0);
      expect(fs.readdirSync(path.join(repoDir, '.hygiene-worktrees'))).toEqual([]);
      expect(
        fs.readFileSync(path.join(repoDir, 'src', 'service.ts'), 'utf8'),
      ).toBe(originalService);
    } finally {
      fs.rmSync(repoDir, { recursive: true, force: true });
    }
  });

  it('rejects strict scope violations in sandbox verification', async () => {
    const repoDir = await initTempGitRepo();
    try {
      const runner: AgentRunner = {
        async runReadOnlyAudit(req) {
          return {
            rawOutput: '',
            approvedCandidateIds: req.findings.map((f) => f.id),
            summaryMarkdown: '',
          };
        },
        async runRefactorInSandbox(req) {
          // Mutate an unapproved file!
          fs.writeFileSync(
            path.join(req.worktreeCwd, 'src', 'other.ts'),
            `export const OTHER = 999;\n`,
            'utf8',
          );
          return { rawOutput: '', changedFiles: ['src/other.ts'] };
        },
      };

      const adapter = createTypeScriptAdapter({
        rootDir: repoDir,
        enableExternalClis: false,
      });

      const res = await runAutomatedPipeline({
        rootDir: repoDir,
        pack: 'control-flow',
        paths: ['src'],
        config: TEST_CONFIG,
        adapters: [adapter],
        runner,
      });

      expect(res.verification?.status).toBe('REJECT');
      expect(
        res.verification?.reasons.some((r) => r.includes('src/other.ts')),
      ).toBe(true);
      expect(res.lockRulePatches).toEqual([]);
    } finally {
      fs.rmSync(repoDir, { recursive: true, force: true });
    }
  });

  it('rejects metric regressions in sandbox verification', async () => {
    const repoDir = await initTempGitRepo();
    try {
      const runner: AgentRunner = {
        async runReadOnlyAudit(req) {
          return {
            rawOutput: '',
            approvedCandidateIds: req.findings.map((f) => f.id),
            summaryMarkdown: '',
          };
        },
        async runRefactorInSandbox(req) {
          // Introduce an extra silent catch regression
          fs.writeFileSync(
            path.join(req.worktreeCwd, 'src', 'service.ts'),
            `export function loadValue(): number {
  try {
    return 42;
  } catch (err) {}
  try {
    return 1;
  } catch (err2) {}
  return 0;
}
`,
            'utf8',
          );
          return { rawOutput: '', changedFiles: ['src/service.ts'] };
        },
      };

      const adapter = createTypeScriptAdapter({
        rootDir: repoDir,
        enableExternalClis: false,
      });

      const res = await runAutomatedPipeline({
        rootDir: repoDir,
        pack: 'control-flow',
        paths: ['src'],
        config: TEST_CONFIG,
        adapters: [adapter],
        runner,
      });

      expect(res.verification?.status).toBe('REJECT');
      expect(res.verification?.metricDelta?.findingsDelta).toBeGreaterThan(0);
      expect(res.lockRulePatches).toEqual([]);
    } finally {
      fs.rmSync(repoDir, { recursive: true, force: true });
    }
  });
});
