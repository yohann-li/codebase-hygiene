import { execFile } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { promisify } from 'node:util';
import { describe, expect, it } from 'vitest';
import { DEFAULT_HYGIENE_CONFIG } from '@hygiene/core';
import { createGoAdapter } from '@hygiene/adapter-go';
import { createPythonAdapter } from '@hygiene/adapter-python';
import { createTypeScriptAdapter } from '@hygiene/adapter-ts';
import {
  AcpxAgentRunner,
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

  it.each([
    ['', []],
    ['ordinary prose', []],
    ['{"approvedIds":[]}', []],
    ['{"approvedIds":["one"]}\n{"error":"failed"}', []],
    ['{"type":"error","approvedIds":["one"]}', []],
    ['{"approvedIds":["one","unknown"]}', ['one']],
  ] as const)('never falls back to all Tier A for %s', async (stdout, expected) => {
    const runner = new AcpxAgentRunner(async () => stdout);
    const audit = await runner.runReadOnlyAudit({
      cwd: process.cwd(), agent: 'codex', pack: 'control-flow',
      config: TEST_CONFIG,
      findings: ['one', 'two'].map((id) => ({
        id, language: 'typescript', pack: 'control-flow', scope: 'file', ruleId: 'test',
        targets: [{ filePath: 'a.ts' }], evidence: { staticSignals: [] },
        tier: 'A', confidence: 'high', autofixable: false,
      })),
    });
    expect(audit.approvedCandidateIds).toEqual(expected);
  });

  it('assembles ACP agent messages, ignoring tool output and thoughts', () => {
    const update = (sessionUpdate: string, text: string, messageId: string) => JSON.stringify({
      jsonrpc: '2.0', method: 'session/update',
      params: { update: { sessionUpdate, messageId, content: { type: 'text', text } } },
    });
    const stream = [
      update('agent_message_chunk', 'Reviewing', 'first'),
      update('agent_thought_chunk', '{"approvedIds":["thought"]}', 'thought'),
      update('agent_message_chunk', '{"text":"OK",', 'final'),
      update('agent_message_chunk', '"approvedIds":["one"]}', 'final'),
      JSON.stringify({ jsonrpc: '2.0', id: 2, result: { stopReason: 'end_turn' } }),
    ].join('\n');
    expect(parseAcpxNdjson(stream)).toEqual({ summaryText: 'OK', approvedIds: ['one'], errors: [] });
    expect(parseAcpxNdjson(stream.replace('end_turn', 'cancelled')).errors).not.toEqual([]);
  });

  it('passes the Antigravity model to both stages and reports only the ACP error', async () => {
    const calls: string[] = [];
    const runner = new AcpxAgentRunner(async (_cwd, agent, mode, _prompt, _timeout, model) => {
      calls.push([agent, mode, model].join('/'));
      throw Object.assign(new Error('raw process output'), {
        stdout: '{"jsonrpc":"2.0","error":{"code":-32603,"message":"Model unavailable"}}',
      });
    });
    const request = {
      agent: 'antigravity' as const, model: 'gemini-4-neon', config: TEST_CONFIG,
      pack: 'control-flow' as const,
    };
    await expect(runner.runReadOnlyAudit({ ...request, cwd: '.', findings: [] }))
      .rejects.toThrow('acpx antigravity audit failed: Model unavailable');
    await expect(runner.runRefactorInSandbox({ ...request, worktreeCwd: '.', approvedFindings: [] }))
      .rejects.toThrow('acpx antigravity refactor failed: Model unavailable');
    expect(calls).toEqual(['antigravity/audit/gemini-4-neon', 'antigravity/refactor/gemini-4-neon']);
  });

  it('keeps orchestration instructions out of the audit and surfaces permission denials', async () => {
    let received = '';
    const runner = new AcpxAgentRunner(async (_cwd, _agent, _mode, prompt) => {
      received = prompt;
      throw Object.assign(new Error('process failed'), { code: 5, stdout: '' });
    });
    await expect(runner.runReadOnlyAudit({
      cwd: '.', agent: 'antigravity', config: TEST_CONFIG, pack: 'control-flow',
      findings: [{
        id: 'audit-id', language: 'typescript', pack: 'control-flow', scope: 'file', ruleId: 'test',
        targets: [{ filePath: 'a.ts' }], evidence: { staticSignals: [] },
        confidence: 'high', autofixable: false,
      }],
    })).rejects.toThrow(/permission denied/i);
    expect(received).toContain('audit-id');
    expect(received).toContain('OBSERVE_FIRST');
    expect(received).toContain('## Decision tree');
    expect(received).toContain('approvedIds');
    expect(received).toContain('Do not access files');
    expect(received).toContain('whether to collaborate');
    expect(received).not.toMatch(/Trigger Conditions|hygiene_scan_|Refactoring Examples|SPLIT_BY_COHESION/);
  });

  it('scopes refactoring to approved work and supplies configuration and relevant examples', async () => {
    let received = '';
    const runner = new AcpxAgentRunner(async (_cwd, _agent, _mode, prompt) => {
      received = prompt;
      throw new Error('stop after capturing prompt');
    });
    await expect(runner.runRefactorInSandbox({
      worktreeCwd: '.', agent: 'codex', config: TEST_CONFIG, pack: 'structure',
      approvedFindings: [{
        id: 'structure-id', language: 'go', pack: 'structure', scope: 'file', ruleId: 'test',
        targets: [{ filePath: 'a.go' }], evidence: { staticSignals: [] },
        confidence: 'high', autofixable: false,
      }],
    })).rejects.toThrow('stop after capturing prompt');
    expect(received).toContain('structure-id');
    expect(received).toContain('SPLIT_BY_COHESION');
    expect(received).toContain('Multi-Language Structure');
    expect(received).toContain(JSON.stringify(TEST_CONFIG, null, 2));
    expect(received).toContain('assigned worktree');
    expect(received).toContain('same permissions and scope');
    expect(received).toContain('whether to collaborate');
    expect(received).not.toMatch(/Trigger Conditions|hygiene_scan_|approvedIds|OBSERVE_FIRST/);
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
        selectApprovedIds: async (report) => report.findings.map((f) => f.id),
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
        selectApprovedIds: async (report) => report.findings.map((f) => f.id),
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
        selectApprovedIds: async (report) => report.findings.map((f) => f.id),
        runner,
      });

      expect(res.verification?.status).toBe('REJECT');
      expect(res.verification?.metricDelta?.findingsDelta).toBeGreaterThan(0);
      expect(res.lockRulePatches).toEqual([]);
    } finally {
      fs.rmSync(repoDir, { recursive: true, force: true });
    }
  });

  it('returns candidates for review and respects explicit empty approval', async () => {
    const rootDir = await initTempGitRepo();
    try {
      const options = {
        rootDir, pack: 'control-flow' as const, config: TEST_CONFIG,
        adapters: [createTypeScriptAdapter({ rootDir, enableExternalClis: false })],
        runner: {
          async runReadOnlyAudit(req) {
            return {
              rawOutput: '', summaryMarkdown: 'review',
              approvedCandidateIds: [req.findings[0]!.id, 'unknown'],
            };
          },
          async runRefactorInSandbox() { throw new Error('unapproved'); },
        } satisfies AgentRunner,
      };
      const report = await runAutomatedPipeline(options);
      expect(report.candidateIds).toEqual([report.scanReport.findings[0]!.id]);
      expect(report.approvedIds).toEqual([]);
      for (const approval of [{ approvedFindingIds: [] }, { selectApprovedIds: async () => [] }]) {
        expect((await runAutomatedPipeline({ ...options, ...approval })).approvedIds).toEqual([]);
      }
      expect(fs.existsSync(path.join(rootDir, '.hygiene-worktrees'))).toBe(false);
    } finally {
      fs.rmSync(rootDir, { recursive: true, force: true });
    }
  });

  it.each(['other.ts', 'service.ts', 'new.ts'])('rechecks test command writes to %s', async (file) => {
    const rootDir = await initTempGitRepo();
    try {
      const result = await runAutomatedPipeline({
        rootDir, pack: 'control-flow', paths: ['src'],
        config: {
          ...TEST_CONFIG,
          verification: {
            typecheckCmd: '',
            testCmd: `node -e "require('fs').writeFileSync('src/${file}', 'try {} catch {}\\ntry {} catch {}')"`,
          },
        },
        adapters: [createTypeScriptAdapter({ rootDir, enableExternalClis: false })],
        selectApprovedIds: async (r) => r.findings.map((f) => f.id),
        runner: {
          async runReadOnlyAudit() { throw new Error('already approved'); },
          async runRefactorInSandbox({ worktreeCwd }) {
            fs.writeFileSync(path.join(worktreeCwd, 'src/service.ts'), 'export const a = 1;');
            return { rawOutput: '', changedFiles: ['src/service.ts'] };
          },
        },
      });
      expect(result.verification?.status).toBe('REJECT');
      expect(result.verification?.metricDelta?.findingsDelta).toBeGreaterThan(0);
      if (file !== 'service.ts') expect(result.verification?.reasons.join()).toContain(file);
      expect(result.diffPatch).toBeUndefined();
      expect(result.lockRulePatches).toEqual([]);
    } finally {
      fs.rmSync(rootDir, { recursive: true, force: true });
    }
  });

  it.each([true, false])('rejects a skipped edit even with other changes (%s)', async (mixed) => {
    const rootDir = await initTempGitRepo();
    try {
      const adapter = createTypeScriptAdapter({ rootDir, enableExternalClis: false });
      adapter.scanControlFlow = async () => [{
        id: 'missing', language: 'typescript', pack: 'control-flow', scope: 'ast-node',
        ruleId: '@typescript-eslint/no-unnecessary-condition', targets: [{ filePath: 'src/service.ts' }],
        evidence: { staticSignals: [] }, proposedAction: 'DELETE', confidence: 'high', autofixable: true,
      }];
      if (mixed) {
        const scan = adapter.scanControlFlow;
        adapter.scanControlFlow = async () => [...await scan(rootDir, []), {
          id: 'manual', language: 'typescript', pack: 'control-flow', scope: 'ast-node',
          ruleId: 'manual', targets: [{ filePath: 'src/service.ts', startLine: 2 }],
          evidence: { staticSignals: [] }, confidence: 'high', autofixable: false,
        }];
      }
      const result = await runAutomatedPipeline({
        rootDir, pack: 'control-flow', config: TEST_CONFIG, adapters: [adapter],
        approvedFindingIds: ['missing', 'manual'],
        runner: {
          async runReadOnlyAudit() { throw new Error('already approved'); },
          async runRefactorInSandbox({ worktreeCwd }) {
            fs.writeFileSync(path.join(worktreeCwd, 'src/service.ts'), 'export const a = 1;');
            return { rawOutput: '', changedFiles: ['src/service.ts'] };
          },
        },
      });
      expect(result.deterministicApply?.skippedIds).toEqual(['missing']);
      expect(result.verification?.reasons.join()).toContain('missing');
      if (mixed) expect(result.verification?.changedFiles).toContain('src/service.ts');
      expect(result.verification?.status).toBe('REJECT');
      expect(result.lockRulePatches).toEqual([]);
      expect(result.diffPatch).toBeUndefined();
    } finally {
      fs.rmSync(rootDir, { recursive: true, force: true });
    }
  });

  it('exports a single merged ls-lint patch for a verified polyglot change', async () => {
    const rootDir = await initTempGitRepo();
    try {
      const options = { rootDir, enableExternalClis: false };
      const adapters = [createTypeScriptAdapter(options), createPythonAdapter(options), createGoAdapter(options)];
      for (const adapter of adapters) adapter.scanStructure = async () => [];
      adapters[0]!.scanStructure = async (dir) =>
        fs.readFileSync(path.join(dir, 'src/service.ts'), 'utf8').includes('loadValue') ? [{
          id: 'structure', language: 'generic', pack: 'structure', scope: 'file',
          ruleId: 'structure', targets: [{ filePath: 'src/service.ts' }],
          evidence: { staticSignals: [] }, confidence: 'high', autofixable: false,
        }] : [];
      const result = await runAutomatedPipeline({
        rootDir, pack: 'structure', config: TEST_CONFIG, adapters,
        approvedFindingIds: ['structure'],
        runner: {
          async runReadOnlyAudit() { throw new Error('already approved'); },
          async runRefactorInSandbox({ worktreeCwd }) {
            fs.writeFileSync(path.join(worktreeCwd, 'src/service.ts'), 'export const a = 1;');
            return { rawOutput: '', changedFiles: ['src/service.ts'] };
          },
        },
      });
      expect(result.verification?.status).toBe('PASS');
      const lsLint = result.lockRulePatches.filter((p) => p.targetFile === '.ls-lint.yml');
      expect(lsLint).toHaveLength(1);
      for (const value of ['.ts:', '.py:', '.go:', 'node_modules', '__pycache__', 'vendor']) {
        expect(lsLint[0]!.content).toContain(value);
      }
    } finally {
      fs.rmSync(rootDir, { recursive: true, force: true });
    }
  });
});
