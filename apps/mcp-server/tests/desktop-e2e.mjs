import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';
import { ListRootsRequestSchema } from '@modelcontextprotocol/sdk/types.js';

const lab = fs.mkdtempSync(path.join(os.tmpdir(), 'hygiene app '));

function install(root, name) {
  // Use isolated, short homes for host plugin caches, including on Windows.
  const home = path.join(lab, 'home');
  const env = {
    ...process.env, HOME: home, USERPROFILE: home,
    CODEX_HOME: path.join(home, '.codex'), CLAUDE_CONFIG_DIR: path.join(home, '.claude'),
    CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC: '1',
  };
  for (const folder of [env.CODEX_HOME, env.CLAUDE_CONFIG_DIR]) {
    fs.mkdirSync(folder, { recursive: true });
  }
  const run = (cmd, ...args) => execFileSync(cmd, args, {
    cwd: root, env, encoding: 'utf8', timeout: 90_000,
    shell: process.platform === 'win32' && cmd === 'codex',
  });
  const id = 'hygiene@codebase-hygiene';
  if (name === 'agent-plugin') {
    run('codex', 'plugin', 'marketplace', 'add', '.');
    const { installedPath } = JSON.parse(run('codex', 'plugin', 'add', id, '--json'));
    const mcp = JSON.parse(run('codex', 'mcp', 'list', '--json')).find((m) => m.name === 'hygiene');
    assert.ok(mcp.enabled && fs.existsSync(mcp.transport.args[0]));
    return {
      plugin: installedPath,
      uninstall() {
        run('codex', 'plugin', 'remove', id);
        assert.ok(!JSON.parse(run('codex', 'mcp', 'list', '--json')).some((m) => m.name === 'hygiene'));
      },
    };
  }
  if (name === 'claude-code-plugin') {
    run('claude', 'plugin', 'validate', '--strict', '.');
    run('claude', 'plugin', 'validate', '--strict', './plugins/claude-code-plugin');
    run('claude', 'plugin', 'marketplace', 'add', './');
    run('claude', 'plugin', 'install', id);
    const item = JSON.parse(run('claude', 'plugin', 'list', '--json')).find((p) => p.id === id);
    assert.ok(item.enabled && item.mcpServers.hygiene);
    assert.match(run('claude', 'mcp', 'list'), /plugin:hygiene:hygiene.*Connected/);
    return {
      plugin: item.installPath,
      uninstall() {
        run('claude', 'plugin', 'uninstall', id, '-y');
        assert.ok(!JSON.parse(run('claude', 'plugin', 'list', '--json')).some((p) => p.id === id));
      },
    };
  }
  run('agy', 'plugin', 'validate', '--strict', './plugins/antigravity-plugin');
  run('agy', 'plugin', 'install', './plugins/antigravity-plugin');
  const item = JSON.parse(run('agy', 'plugin', 'list', '--json')).find((p) => p.name === 'hygiene');
  assert.ok(item.enabled && item.skills.length === 2 && item.mcpServers.includes('hygiene'));
  return {
    plugin: item.path,
    uninstall() {
      run('agy', 'plugin', 'uninstall', 'hygiene');
      const installed = JSON.parse(run('agy', 'plugin', 'list', '--json')) ?? [];
      assert.ok(!installed.some((p) => p.name === 'hygiene'));
    },
  };
}

function fixture(dir) {
  const write = (file, text) => fs.writeFileSync(path.join(dir, file), text);
  fs.mkdirSync(path.join(dir, 'src'), { recursive: true });
  fs.mkdirSync(path.join(dir, 'node_modules/.bin'), { recursive: true });
  write('src/sample.ts', 'export function f(a: {x: number}) { return a?.x; }\n');
  write('src/problem.ts', 'export function g() { try { return 1; } catch (err) {} }\n');
  write('src/ok.ts', 'export function h() { try { return 1; } catch (err) { throw err; } }\n');
  write('src/demo.py', 'def f():\n    try:\n        run()\n    except Exception:\n        pass\n');
  write('src/demo.go', 'package demo\nfunc run(err error) { if err != nil {} }\n');
  write('hygiene.config.json', JSON.stringify({
    languages: ['typescript'],
    verification: {
      typecheckCmd: `node "${path.resolve('node_modules/typescript/bin/tsc')}" --noEmit --strict --skipLibCheck src/sample.ts`,
      testCmd: 'node check.cjs',
    },
  }));
  write('check.cjs', "require('node:assert').match(require('node:fs').readFileSync('src/sample.ts','utf8'), /return a\\.x/);");
  // Provide a deterministic ESLint response. The scanner, fix engine and verifier run for real.
  write('eslint.config.mjs', 'export default [];');
  write('lint.cjs', `
    const filePath = 'src/sample.ts';
    const source = require('node:fs').readFileSync(filePath, 'utf8');
    const start = source.indexOf('?.');
    const messages = start < 0 ? [] : [{
      ruleId: '@typescript-eslint/no-unnecessary-condition', message: 'Remove redundant optional chain',
      line: 1, column: start + 1, fix: { range: [start, start + 2], text: '.' }
    }];
    console.log(JSON.stringify([{filePath, source, messages}]));
  `);
  const win = process.platform === 'win32';
  const bin = path.join(dir, 'node_modules/.bin', win ? 'eslint.cmd' : 'eslint');
  fs.writeFileSync(bin, win ? '@node lint.cjs\r\n' : '#!/bin/sh\nnode lint.cjs\n', { mode: 0o755 });
  const git = (...args) => execFileSync('git', args, { cwd: dir, encoding: 'utf8' });
  git('init', '-q', '-b', 'codex/fixture');
  git('config', 'core.autocrlf', 'false');
  git('add', '.');
  git('-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.invalid', 'commit', '-qm', 'fixture');
  return () => git('status', '--porcelain').trim();
}

async function exercise(plugin, name) {
  const claude = name === 'claude-code-plugin';
  const manifest = name === 'antigravity-plugin' ? 'mcp_config.json' : claude ? '.mcp.json' : 'mcp.json';
  const config = JSON.parse(fs.readFileSync(path.join(plugin, manifest)));
  const launch = config.mcpServers.hygiene;
  const variable = claude ? '${CLAUDE_PLUGIN_ROOT}' : '${PLUGIN_ROOT}';
  const args = launch.args.map((arg) => arg.replace(variable, plugin));
  assert.equal(launch.command, 'node');
  assert.ok(fs.existsSync(args[0]), args[0]);
  for (const skill of ['hygiene-control-flow', 'hygiene-structure']) {
    assert.ok(fs.existsSync(path.join(plugin, 'skills', skill, 'references/directions-and-actions.md')));
  }
  const rootDir = path.join(lab, name + ' project');
  const status = fixture(rootDir);
  const options = { cwd: plugin, command: launch.command, args, env: { ...process.env, NODE_PATH: '' } };
  async function connect() {
    const client = new Client({ name: 'hygiene-e2e', version: '1' }, { capabilities: { roots: {} } });
    client.setRequestHandler(ListRootsRequestSchema, () => ({ roots: [{ uri: pathToFileURL(rootDir).href }] }));
    await client.connect(new StdioClientTransport(options));
    return client;
  }
  let client = await connect();
  async function call(tool, input, error) {
    const res = await client.callTool({ name: 'hygiene_' + tool, arguments: { rootDir, ...input } });
    const text = res.content[0].text;
    if (error) {
      assert.ok(res.isError, text);
      assert.match(text, error);
      return;
    }
    assert.ok(!res.isError, text);
    return JSON.parse(text);
  }
  try {
    assert.equal((await client.listTools()).tools.length, 5);
    await call('scan_control_flow', { rootDir: undefined }, /rootDir/);
    await call('scan_control_flow', { rootDir: plugin }, /outside the client workspace/);
    await call('scan_structure', { paths: ['../'] }, /relative path/);
    const scan = await call('scan_control_flow', { paths: ['src'] });
    assert.equal(scan.rootDir, fs.realpathSync(rootDir));
    const fix = scan.findings.find((f) => f.autofixable && f.fix);
    const manual = scan.findings.find((f) => f.ruleId === 'ts-silent-catch');
    assert.ok(fix && manual, JSON.stringify(scan));
    assert.ok(!scan.findings.some((f) => f.targets[0].filePath === 'src/ok.ts'));
    assert.equal((await call('scan_structure', { paths: ['src'] })).pack, 'structure');
    const cli = path.join(plugin, 'runtime/node_modules/@hygiene/cli/dist/index.js');
    const report = JSON.parse(execFileSync(process.execPath, [
      cli, 'scan', '--cwd', rootDir, '--pack', 'control-flow', '--paths', 'src', '--format', 'json',
    ], { cwd: plugin, encoding: 'utf8' }));
    assert.deepEqual(report.findings.map((f) => f.id), scan.findings.map((f) => f.id));
    assert.equal(status(), '');
    await client.close();
    client = await connect();
    const scope = ['src/sample.ts'];
    const approval = { review: scan.review, findingIds: [fix.id], scope };
    await call('apply_deterministic', { ...approval, findingIds: [fix.id, 'unknown'] }, /unknown/);
    await call('apply_deterministic', { ...approval, scope: ['src/ok.ts'] }, /not approved/);
    const skipped = await call('apply_deterministic', {
      ...approval, findingIds: [manual.id], scope: ['src/problem.ts'],
    });
    assert.equal(skipped.skipped[0].id, manual.id);
    assert.equal(status(), '');
    const file = path.join(rootDir, 'src/sample.ts');
    const original = fs.readFileSync(file, 'utf8');
    fs.appendFileSync(file, '// user edit');
    await call('apply_deterministic', approval, /Stale review/);
    assert.equal(fs.readFileSync(file, 'utf8'), original + '// user edit');
    fs.writeFileSync(file, original);
    const applied = await call('apply_deterministic', approval);
    assert.deepEqual(applied.appliedIds, [fix.id]);
    assert.equal(status(), 'M src/sample.ts');
    await call('apply_deterministic', approval, /Stale review/);
    const check = await call('verify', { scope, baselineMetrics: scan.baselineMetrics });
    assert.equal(check.status, 'PASS', JSON.stringify(check));
    assert.equal(check.checks.length, 2);
    assert.equal(check.metricDelta.findingsDelta, -1);
    fs.writeFileSync(path.join(rootDir, 'other.txt'), 'unrelated change');
    const rejected = await call('verify', { scope, baselineMetrics: scan.baselineMetrics });
    assert.equal(rejected.status, 'REJECT');
    assert.match(rejected.reasons.join(' '), /other\.txt/);
    fs.unlinkSync(path.join(rootDir, 'other.txt'));
    const acceptedFindings = [fix];
    const preview = await call('lock_rules', { acceptedFindings });
    const files = preview.patches.map((patch) => patch.targetFile);
    assert.ok(files.length);
    await call('lock_rules', { acceptedFindings, approval: { digest: 'old', scope: files } }, /preview/);
    assert.equal(status(), 'M src/sample.ts');
    const locked = await call('lock_rules', {
      acceptedFindings, approval: { digest: preview.digest, scope: files },
    });
    assert.deepEqual(locked.appliedFiles, files);
    fs.writeFileSync(path.join(rootDir, 'hygiene.config.json'), JSON.stringify({ languages: ['go', 'python'] }));
    const polyglot = await call('scan_control_flow', { paths: ['src'] });
    for (const rule of ['py-silent-except', 'go-empty-err-check']) {
      assert.ok(polyglot.findings.some((f) => f.ruleId === rule), JSON.stringify(polyglot));
    }
    console.log(`PASS ${name}: discovery, roots, CLI, audit, reconnect, approvals, fix, verify, rules, Python and Go`);
  } finally {
    await client.close();
  }
}

try {
  const sums = fs.readFileSync('dist/SHA256SUMS', 'utf8').trim().split('\n');
  assert.equal(sums.length, 3);
  for (const line of sums) {
    const [hash, name] = line.split('  ');
    const input = path.resolve('dist', name);
    assert.equal(createHash('sha256').update(fs.readFileSync(input)).digest('hex'), hash);
    const root = fs.mkdtempSync(path.join(lab, 'local market '));
    execFileSync('tar', ['-xf', input, '-C', root]);
    const [folder] = fs.readdirSync(path.join(root, 'plugins'));
    const { plugin, uninstall } = process.argv.includes('--hosts')
      ? install(root, folder)
      : { plugin: path.join(root, 'plugins', folder) };
    const relative = path.relative(fs.realpathSync(lab), fs.realpathSync(plugin));
    assert.ok(!path.isAbsolute(relative) && relative.split(path.sep)[0] !== '..');
    await exercise(plugin, folder);
    if (uninstall) {
      uninstall();
      console.log(`PASS ${folder} uninstall`);
    }
  }
} finally {
  fs.rmSync(lab, { recursive: true, force: true });
}
