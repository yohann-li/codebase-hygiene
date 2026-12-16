import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync, spawnSync } from 'node:child_process';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { AcpxAgentRunner } from '@hygiene/agent-runtime';
import { reportSchema } from '@hygiene/tools';
import { audit, autoRefactor, policySchema, qualityGate } from '../pipeline.js';

let root: string;
const file = 'a.ts';
const source = 'try { doWork(); } catch {}\n';
const git = (...args: string[]) => execFileSync('git', args, { cwd: root, encoding: 'utf8' });
const write = (name: string, text: string) => fs.writeFileSync(path.join(root, name), text);
const policy = policySchema.parse({
  autoRefactor: { allowModel: true, typecheckCmd: 'node -v', testCmd: 'node -v' },
});
const collect = () => audit(root, 'control-flow', [], undefined, policy, false);
const runner = (target = file, after = 'doWork();') => new AcpxAgentRunner(async () =>
  JSON.stringify({ changes: [{ file: target, before: source.trim(), after }] }));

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

it('keeps audit optional and suggestions separate from authorization', async () => {
  const execute = vi.fn(async () => '{"text":"review","approvedIds":["unknown"]}');
  const agent = new AcpxAgentRunner(execute);
  await audit(root, 'control-flow', [], undefined, policy, false, agent);
  expect(execute).not.toHaveBeenCalled();
  const result = await audit(root, 'control-flow', [], undefined, policy, true, agent);
  expect(result).toMatchObject({ review: { candidateIds: [], summary: 'review' } });
  expect(execute).toHaveBeenCalledOnce();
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

it('rejects absent, stale, ambiguous or out-of-scope authorization before invoking a runner', async () => {
  const base = await collect();
  const id = base.findings[0]!.id;
  const execute = vi.fn(async () => '');
  const agent = new AcpxAgentRunner(execute);
  for (const [ids, scope] of [[[], [file]], [[id], []], [[id], ['other.ts']], [[id], ['../a.ts']],
    [['unknown'], [file]], [[id, id], [file]]]) {
    await expect(autoRefactor(root, base, ids!, scope!, policy, agent)).rejects.toThrow();
  }
  await expect(autoRefactor(root, base, [id], [file], policySchema.parse({}), agent)).rejects.toThrow('policy');
  await expect(autoRefactor(root, base, [id], [file], {
    ...policy, autoRefactor: { ...policy.autoRefactor!, allowModel: false },
  }, agent)).rejects.toThrow('authorization');
  write(file, source + '// changed');
  await expect(autoRefactor(root, base, [id], [file], policy, agent)).rejects.toThrow('Stale');
  expect(execute).not.toHaveBeenCalled();
});

it('only exports verified edits to HEAD and leaves unrelated dirty files alone', async () => {
  const saved = await collect();
  const ids = [saved.findings[0]!.id];
  write('other.ts', 'try {} catch {}');
  await expect(autoRefactor(root, saved, ids, [file], policy, runner('other.ts'))).rejects.toThrow('scope');
  const duplicate = { file, before: source.trim(), after: 'doWork();' };
  const conflicting = new AcpxAgentRunner(async () => JSON.stringify({ changes: [duplicate, duplicate] }));
  await expect(autoRefactor(root, saved, ids, [file], policy, conflicting)).rejects.toThrow('Overlapping');
  const result = await autoRefactor(root, saved, ids, [file], policy, runner());
  expect(result.status).toBe('PASS');
  expect(result.diffPatch).toContain('+doWork();');
  expect(result.diff.delta).toBe(-1);
  execFileSync('git', ['apply', '--check', '-'], { cwd: root, input: result.diffPatch });
  expect(git('status', '--porcelain').trim()).toBe('M other.ts');
  expect(fs.readFileSync(path.join(root, file), 'utf8')).toBe(source);
});

it('withholds patches on regression or changes made by verification', async () => {
  const saved = await collect();
  const ids = [saved.findings[0]!.id];
  const regression = await autoRefactor(root, saved, ids, [file], policy, runner(file, 'try {} catch {}\ntry {} catch {}'));
  expect(regression.status).toBe('REJECT');
  expect(regression.diffPatch).toBeUndefined();
  const altered = await autoRefactor(root, saved, ids, [file], {
    ...policy, autoRefactor: { ...policy.autoRefactor!, testCmd: 'node -e "require(\'fs\').writeFileSync(\'extra.ts\',\'\')"' },
  }, runner());
  expect(altered.status).toBe('REJECT');
  expect(altered.reasons.join()).toContain('extra.ts');
  expect(altered.diffPatch).toBeUndefined();
  expect(git('status', '--porcelain')).toBe('');
});
