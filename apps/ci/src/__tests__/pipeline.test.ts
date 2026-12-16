import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync, spawnSync } from 'node:child_process';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { reportSchema } from '@hygiene/tools';
import { audit, autoRefactor, policySchema, qualityGate } from '../pipeline.js';

let root: string;
const file = 'a.ts';
const source = 'try { doWork(); } catch {}\n';
const git = (...args: string[]) => execFileSync('git', args, { cwd: root, encoding: 'utf8' });
const write = (name: string, text: string) => fs.writeFileSync(path.join(root, name), text);
const policy = policySchema.parse({
  autoRefactor: { typecheckCmd: 'node -v', testCmd: 'node -v' },
});
const collect = () => audit(root, 'control-flow', [], undefined);
const fixable = 'export function f(a: {x: number}) { return a?.x; }\n';

function commitFixableFixture() {
  write(file, fixable);
  write('eslint.config.mjs', 'export default [];');
  write('lint.cjs', `
    const source = require('node:fs').readFileSync('a.ts', 'utf8');
    const start = source.indexOf('?.');
    const messages = start < 0 ? [] : [{
      ruleId: '@typescript-eslint/no-unnecessary-condition', message: 'Remove redundant optional chain',
      line: 1, column: start + 1, fix: { range: [start, start + 2], text: '.' }
    }];
    console.log(JSON.stringify([{filePath: 'a.ts', source, messages}]));
  `);
  const win = process.platform === 'win32';
  const bin = win ? 'node_modules/.bin/eslint.cmd' : 'node_modules/.bin/eslint';
  fs.mkdirSync(path.join(root, 'node_modules/.bin'), { recursive: true });
  write(bin, win ? '@node lint.cjs\r\n' : '#!/bin/sh\nnode lint.cjs\n');
  git('add', '-f', file, 'eslint.config.mjs', 'lint.cjs', bin);
  git('update-index', '--chmod=+x', bin);
  git('-c', 'user.name=Test', '-c', 'user.email=test@example.com', 'commit', '-qm', 'fixable');
}

beforeEach(() => {
  root = fs.mkdtempSync(path.join(os.tmpdir(), 'hygiene-ci-'));
  git('init', '-q', '-b', 'main');
  git('config', 'core.autocrlf', 'false');
  write(file, source);
  write('other.ts', 'export const other = 1;');
  git('add', '.');
  git('-c', 'user.name=Test', '-c', 'user.email=test@example.com', 'commit', '-qm', 'fixture');
});

afterEach(() => {
  expect(git('worktree', 'list', '--porcelain').match(/^worktree /gm)).toHaveLength(1);
  fs.rmSync(root, { recursive: true, force: true });
});

it('audits without changing the project and rejects unsupported policy keys', async () => {
  expect((await collect()).findings).toHaveLength(1);
  expect(() => policySchema.parse({ agent: 'claude' })).toThrow();
  expect(() => policySchema.parse({ model: 'custom' })).toThrow();
  expect(() => policySchema.parse({ autoRefactor: { ...policy.autoRefactor, allowModel: true } })).toThrow();
  for (const args of [['--review'], ['--policy', 'unused.json']]) {
    const result = spawnSync(process.execPath, [
      path.resolve('apps/ci/dist/index.js'), 'audit', '--cwd', root, ...args,
    ], { encoding: 'utf8' });
    expect(result.status).toBe(2);
    expect(result.stderr).toContain('unknown option');
  }
  expect(git('status', '--porcelain')).toBe('');
});

it('rejects an equal-count replacement, incompatible scope, missing checks and incomplete reports', async () => {
  const base = await collect();
  expect(qualityGate(base, base, policy).status).toBe('PASS');
  write(file, 'doWork();');
  write('other.ts', source);
  const head = await collect();
  expect(qualityGate(base, { ...head, versions: {} }, { ...policy, maxAdded: 1 }).status).toBe('REJECT');
  const incomplete = { ...base, runtimeStatsPath: 'hits.json' };
  expect(qualityGate(incomplete, incomplete, policy).status).toBe('REJECT');
  const failed = { ...base, warnings: ['Analyzer failed'] };
  expect(qualityGate(failed, failed, policy).status).toBe('REJECT');
  expect(qualityGate(base, head, policy)).toMatchObject({ status: 'REJECT', diff: { delta: 0 } });
  expect(qualityGate(base, head, { ...policy, maxAdded: 1 }).status).toBe('PASS');
  expect(qualityGate(base, base, { ...policy, requireAllChecks: true }).status).toBe('REJECT');
  expect(() => qualityGate(base, { ...head, paths: ['other.ts'] }, policy)).toThrow('Incomparable');
  expect(() => reportSchema.parse({ ...base, findings: [] })).toThrow();
  expect(qualityGate(base, { ...head, filesScanned: 0 }, policy).status).toBe('REJECT');
  write('base.json', JSON.stringify(base));
  write('head.json', JSON.stringify(head));
  const gate = () => spawnSync(process.execPath, [path.resolve('apps/ci/dist/index.js'), 'quality-gate',
    '--base', 'base.json', '--head', 'head.json', '--cwd', root], { encoding: 'utf8' });
  expect(gate().status).toBe(1);
  write('head.json', JSON.stringify(base));
  expect(gate().status).toBe(0);
  const missing = spawnSync(process.execPath, [path.resolve('apps/ci/dist/index.js'), 'auto-refactor']);
  expect(missing.status).toBe(2);
  write('head.json', '{}');
  expect(gate().status).toBe(2);
});

it('rejects absent, stale, ambiguous or out-of-scope authorization', async () => {
  const base = await collect();
  const id = base.findings[0]!.id;
  for (const [ids, scope] of [[[], [file]], [[id], []], [[id], ['other.ts']], [[id], ['../a.ts']],
    [['unknown'], [file]], [[id, id], [file]]]) {
    await expect(autoRefactor(root, base, ids!, scope!, policy)).rejects.toThrow();
  }
  await expect(autoRefactor(root, base, [id], [file], policySchema.parse({}))).rejects.toThrow('policy');
  await expect(autoRefactor(root, base, [id], [file], policy)).rejects.toThrow('No automatic rule fix');
  write(file, source + '// changed');
  await expect(autoRefactor(root, base, [id], [file], policy)).rejects.toThrow('Stale');
});

it('only exports verified edits to HEAD and leaves unrelated dirty files alone', async () => {
  commitFixableFixture();
  const saved = await collect();
  const ids = [saved.findings[0]!.id];
  write('other.ts', 'try {} catch {}');
  const result = await autoRefactor(root, saved, ids, [file], policy);
  expect(result.status).toBe('PASS');
  expect(result.diffPatch).toContain('return a.x;');
  expect(result.diff.delta).toBe(-1);
  execFileSync('git', ['apply', '--check', '-'], { cwd: root, input: result.diffPatch });
  expect(git('status', '--porcelain').trim()).toBe('M other.ts');
  expect(fs.readFileSync(path.join(root, file), 'utf8')).toBe(fixable);
});

it('withholds patches on command failure or changes made by verification', async () => {
  commitFixableFixture();
  const saved = await collect();
  const ids = [saved.findings[0]!.id];
  const regression = await autoRefactor(root, saved, ids, [file], {
    ...policy, autoRefactor: { ...policy.autoRefactor!, testCmd: 'node -e "process.exit(1)"' },
  });
  expect(regression.status).toBe('REJECT');
  expect(regression.diffPatch).toBeUndefined();
  const altered = await autoRefactor(root, saved, ids, [file], {
    ...policy, autoRefactor: { ...policy.autoRefactor!, testCmd: 'node -e "require(\'fs\').writeFileSync(\'extra.ts\',\'\')"' },
  });
  expect(altered.status).toBe('REJECT');
  expect(altered.reasons.join()).toContain('extra.ts');
  expect(altered.diffPatch).toBeUndefined();
  expect(git('status', '--porcelain')).toBe('');
});
