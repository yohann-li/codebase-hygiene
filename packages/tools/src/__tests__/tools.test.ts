import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { execFileSync } from 'node:child_process';
import { expect, it } from 'vitest';
import { callers, coChange, cohesion, fileVersion, project, reportSchema, scan } from '../index.js';

it('isolates the entire desktop production graph from automation', () => {
  const seen = new Set<string>();
  function visit(name: string) {
    if (seen.has(name)) return;
    seen.add(name);
    const dir = ['cli', 'mcp-server', 'desktop', 'ci'].includes(name) ? 'apps'
      : name.startsWith('adapter-') ? 'packages/adapters' : 'packages';
    const pkg = JSON.parse(fs.readFileSync(path.join(dir, name, 'package.json'), 'utf8'));
    for (const dep of Object.keys({ ...pkg.dependencies, ...pkg.optionalDependencies, ...pkg.peerDependencies })) {
      if (dep.startsWith('@hygiene/')) visit(dep.slice('@hygiene/'.length));
    }
  }
  visit('desktop');
  expect(seen.has('tools')).toBe(true);
  for (const name of ['ci', 'agent-runtime', 'verifier', 'skills']) expect(seen.has(name)).toBe(false);
});

it('queries callers and cohesion independently, filters global pairs and preserves related targets', async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'tools-'));
  try {
    const git = (...args: string[]) => execFileSync('git', args, { cwd: root });
    git('init', '-q', '-b', 'main');
    for (const name of ['a', 'b', 'c']) fs.mkdirSync(path.join(root, name));
    for (let i = 0; i < 3; i++) {
      fs.writeFileSync(path.join(root, 'a/f.ts'), 'export function f() { return ' + i + '; }');
      for (const name of ['b', 'c']) {
        fs.writeFileSync(path.join(root, name, 'use.ts'), "import { f } from '../a/f'; f(); //" + i);
      }
      git('add', '.');
      git('-c', 'user.name=Test', '-c', 'user.email=test@example.com', 'commit', '-qm', 'change');
    }
    const ctx = await project(root);
    expect((await callers(ctx, 'a/f.ts', 'f')).callers).toHaveLength(2);
    expect(cohesion(ctx, 'a/f.ts').components).toEqual([['f']]);
    expect(() => cohesion(ctx, '../a/f.ts')).toThrow();
    expect((await coChange(root)).pairs).toHaveLength(3);
    expect((await coChange(root, ['a'])).pairs).toHaveLength(2);
    const report = await scan(ctx, 'structure', ['a']);
    const pairs = report.findings.filter((f) => f.ruleId === 'git-temporal-coupling');
    expect(pairs.map((p) => p.targets[1]!.filePath).sort()).toEqual(['b/use.ts', 'c/use.ts']);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

it('rejects directory links, missing adapters and unsupported languages for file queries', async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'paths-'));
  const outside = fs.mkdtempSync(path.join(os.tmpdir(), 'linked-'));
  try {
    fs.writeFileSync(path.join(outside, 'x.ts'), 'try {} catch {}');
    fs.symlinkSync(outside, path.join(root, 'linked'), 'junction');
    const ctx = await project(root);
    await expect(scan(ctx, 'control-flow', ['linked/x.ts'])).rejects.toThrow('Linked');
    fs.writeFileSync(path.join(root, 'x.py'), 'pass');
    expect(() => cohesion(ctx, 'x.py')).toThrow('Unsupported');
    fs.writeFileSync(path.join(root, 'hygiene.config.json'), '{"languages":["java"]}');
    await expect(project(root)).rejects.toThrow('Missing adapters');
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
    fs.rmSync(outside, { recursive: true, force: true });
  }
});

it('keeps nested diagnostics starting at the same column individually addressable', async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'nested-'));
  try {
    fs.writeFileSync(path.join(root, 'a.ts'), 'export const value = a?.x ?? b ?? 0;');
    fs.linkSync(path.join(root, 'a.ts'), path.join(root, 'copy.txt'));
    const report = reportSchema.parse(await scan(await project(root), 'control-flow'));
    expect(report.versions['a.ts']).toHaveLength(64);
    expect(() => fileVersion(root, 'a.ts')).toThrow('unlinked');
    const ids = report.findings.filter((f) => f.ruleId === 'ts-nullish-fallback-default').map((f) => f.id);
    expect(new Set(ids).size).toBe(2);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
