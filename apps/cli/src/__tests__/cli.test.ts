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

describe('built hygiene CLI', () => {
  beforeEach(() => {
    root = fs.mkdtempSync(path.join(os.tmpdir(), 'hygiene-cli-'));
  });

  afterEach(() => fs.rmSync(root, { recursive: true, force: true }));

  it.each(['run', 'verify', 'apply-deterministic', 'lock-rules'])('removes %s', (name) => {
    expect(spawnSync(process.execPath, [cli, name]).status).toBe(1);
  });

  it('rejects legacy CI policy in analysis configuration', () => {
    fs.writeFileSync(path.join(root, 'hygiene.config.json'), '{"verification":{}}');
    expect(spawnSync(process.execPath, [cli, 'scan', '--cwd', root]).status).toBe(1);
  });

  it('runs an approved ESLint edit and exits nonzero on verification rejection', () => {
    const bin = path.join(root, 'node_modules/.bin');
    fs.mkdirSync(bin, { recursive: true });
    fs.writeFileSync(path.join(root, '.gitignore'), 'report.json\npolicy.json\n');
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
    git('config', 'core.autocrlf', 'false');
    git('add', '-f', '.');
    git('-c', 'user.email=test@example.org', '-c', 'user.name=Test', 'commit', '-m', 'init');
    const ci = fileURLToPath(new URL('../../../ci/dist/index.js', import.meta.url));
    const scan = run('scan', '--format', 'json').output;
    const id = scan.findings[0].id;
    const save = () => fs.writeFileSync(path.join(root, 'report.json'), JSON.stringify(scan));
    save();
    const suggest = () => run('suggest', 'report.json', '--ids', id).output;
    expect(suggest().patches[0].content).toBe('a.x;');
    fs.writeFileSync(path.join(root, 'b.ts'), 'try {} catch {}');
    expect(suggest().patches[0].content).toBe('a.x;');
    const args = ['auto-refactor', '--cwd', root, '--report', 'report.json', '--ids', id,
      '--scope', 'a.ts', '--policy', 'policy.json'];
    for (const exit of [0, 1]) {
      fs.writeFileSync(path.join(root, 'policy.json'), JSON.stringify({
        autoRefactor: { typecheckCmd: 'node -v', testCmd: 'node -e "process.exit(' + exit + ')"' },
      }));
      const res = spawnSync(process.execPath, [ci, ...args], { encoding: 'utf8' });
      expect(res.status, res.stderr + res.stdout).toBe(exit);
      const output = JSON.parse(res.stdout);
      if (exit) expect(output.diffPatch).toBeUndefined();
      else expect(output.diffPatch).toContain('+a.x;');
    }
    scan.findings[0].fix.edits[0].text = 'untrusted';
    save();
    expect(spawnSync(process.execPath, [ci, ...args]).status).toBe(2);
    expect(fs.readFileSync(path.join(root, 'a.ts'), 'utf8')).toBe('a?.x;');
  });
});
