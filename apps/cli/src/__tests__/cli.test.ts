import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';

const cli = fileURLToPath(new URL('../../dist/index.js', import.meta.url));
let root: string;

function run(...args: string[]) {
  const result = spawnSync(process.execPath, [cli, ...args, '--cwd', root], { encoding: 'utf8' });
  expect(result.stderr).toBe('');
  return { status: result.status, output: JSON.parse(result.stdout) };
}

function configure(languages = ['typescript'], testCmd = '') {
  fs.writeFileSync(path.join(root, 'hygiene.config.json'), JSON.stringify({
    languages, verification: { typecheckCmd: '', testCmd },
  }));
}

describe('built hygiene CLI', () => {
  beforeEach(() => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), 'hygiene-cli-'));
    configure();
  });

  afterEach(() => fs.rmSync(root, { recursive: true, force: true }));

  it('accepts Antigravity and rejects the removed Gemini CLI backend before scanning', () => {
    expect(run('run', '--dry-run', '--agent', 'antigravity').status).toBe(0);
    const result = spawnSync(process.execPath, [cli, 'run', '--dry-run', '--agent', 'gemini'], {
      cwd: root, encoding: 'utf8',
    });
    expect(result.status).toBe(1);
    expect(result.stderr).toContain('antigravity');
  });

  it('rejects a regression and compares the same paths as a saved scan', () => {
    fs.writeFileSync(path.join(root, 'a.ts'), 'try {} catch {}');
    fs.writeFileSync(path.join(root, 'b.ts'), 'export const b = 1;');
    const file = path.join(root, 'baseline.json');
    fs.writeFileSync(file, '{"findingsCount":0}');
    expect(run('verify', '--baseline', file)).toMatchObject({
      status: 1, output: { status: 'REJECT', metricDelta: { findingsDelta: 1 } },
    });
    const baseline = run('scan', '--format', 'json', '--paths', 'b.ts').output;
    fs.writeFileSync(file, JSON.stringify(baseline));
    expect(run('verify', '--baseline', file)).toMatchObject({
      status: 0, output: { status: 'PASS', metricDelta: { findingsDelta: 0 } },
    });
    fs.writeFileSync(file, '{"findingsCount":1,"avgComplexity":0}');
    expect(run('verify', '--baseline', file).output.status).toBe('REJECT');
  });

  it('applies one idempotent ls-lint config across three languages', () => {
    configure(['typescript', 'python', 'go']);
    fs.writeFileSync(path.join(root, 'accepted.json'), '[]');
    const lock = () => run('lock-rules', '--findings', 'accepted.json', '--apply').output;
    const file = path.join(root, '.ls-lint.yml');
    const result = lock();
    expect(result.appliedFiles.filter((f: string) => f === '.ls-lint.yml')).toHaveLength(1);
    const first = fs.readFileSync(file, 'utf8');
    for (const value of ['.ts:', '.py:', '.go:', 'node_modules', '__pycache__', 'vendor']) {
      expect(first).toContain(value);
    }
    lock();
    expect(fs.readFileSync(file, 'utf8')).toBe(first);
  });

  it('runs an approved ESLint edit and exits nonzero on verification rejection', () => {
    const bin = path.join(root, 'node_modules/.bin');
    fs.mkdirSync(bin, { recursive: true });
    fs.writeFileSync(path.join(root, '.gitignore'), 'node_modules/\n.hygiene-worktrees/\n');
    fs.writeFileSync(path.join(root, 'a.ts'), 'a?.x;');
    fs.writeFileSync(path.join(root, 'eslint.config.js'), 'module.exports = [];');
    fs.writeFileSync(path.join(root, 'eslint.cjs'), `
      const filePath = require('path').resolve('a.ts');
      const messages = require('fs').readFileSync(filePath, 'utf8').includes('?') ? [{
        ruleId: '@typescript-eslint/no-unnecessary-condition', message: 'redundant',
        line: 1, fix: { range: [1, 2], text: '' },
      }] : [];
      console.log(JSON.stringify([{ filePath, messages }]));
    `);
    if (process.platform === 'win32') {
      fs.writeFileSync(path.join(bin, 'eslint.cmd'), '@node eslint.cjs\r\n');
    } else {
      fs.writeFileSync(path.join(bin, 'eslint'), '#!/bin/sh\nnode eslint.cjs\n', { mode: 0o755 });
    }
    const git = (...args: string[]) => execFileSync('git', args, { cwd: root, stdio: 'pipe' });
    git('init', '-b', 'main');
    git('add', '.');
    git('-c', 'user.email=test@example.org', '-c', 'user.name=Test', 'commit', '-m', 'init');
    const approved = run('run', '--approve-tier-a');
    expect(approved.status).toBe(0);
    expect(approved.output.verification.status).toBe('PASS');
    expect(approved.output.diffPatch).toContain('+a.x;');
    expect(approved.output.lockRulePatches).toHaveLength(1);
    expect(fs.readFileSync(path.join(root, 'a.ts'), 'utf8')).toBe('a?.x;');
    configure(['typescript'], 'node -e "process.exit(1)"');
    const rejected = run('run', '--approve-ids', approved.output.approvedIds[0]);
    expect(rejected.status).toBe(1);
    expect(rejected.output.verification.status).toBe('REJECT');
    expect(rejected.output.lockRulePatches).toEqual([]);
    expect(rejected.output.diffPatch).toBeUndefined();
  });
});
