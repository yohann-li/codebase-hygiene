import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { describe, expect, it } from 'vitest';
import { createHygieneMcpServer } from '../index.js';

describe('@hygiene/mcp-server', () => {
  it('serves end-to-end MCP tool calls over InMemoryTransport', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hygiene-mcp-e2e-'));
    const srcDir = path.join(tmpDir, 'src');
    fs.mkdirSync(srcDir, { recursive: true });

    fs.writeFileSync(
      path.join(tmpDir, 'hygiene.config.json'),
      JSON.stringify({
        languages: ['typescript'],
      }),
      'utf8',
    );

    fs.writeFileSync(
      path.join(srcDir, 'utils.ts'),
      `export function a() { try { return 1; } catch (e) {} }
export function b() { return 2; }
export function c() { return 3; }
export function d() { return 4; }
export function e() { return 5; }
`,
      'utf8',
    );

    const git = (...args: string[]) => execFileSync('git', args, { cwd: tmpDir });
    git('init', '-q', '-b', 'codex/fixture');
    git('config', 'core.autocrlf', 'false');
    git('add', '.');
    git('-c', 'user.name=Fixture', '-c', 'user.email=fixture@example.invalid', 'commit', '-qm', 'fixture');

    const { server } = createHygieneMcpServer(tmpDir);
    const client = new Client({ name: 'test-client', version: '0.1.0' });
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();

    try {
      await Promise.all([
        server.connect(serverTransport),
        client.connect(clientTransport),
      ]);

      const listed = await client.listTools();
      const listedNames = listed.tools.map((t) => t.name).sort();
      expect(listedNames).toEqual(['hygiene_callers', 'hygiene_co_change', 'hygiene_cohesion',
        'hygiene_compare', 'hygiene_rule_patches', 'hygiene_scan_control_flow', 'hygiene_scan_structure',
        'hygiene_suggest']);
      expect(listed.tools.every((t) => t.annotations?.readOnlyHint)).toBe(true);

      const cfRes = await client.callTool({
        name: 'hygiene_scan_control_flow',
        arguments: { paths: ['src'], rootDir: tmpDir },
      });
      const cfText = (cfRes.content as Array<{ type: string; text: string }>)[0]!.text;
      const cfReport = JSON.parse(cfText) as {
        pack: string;
        findings: Array<{ ruleId: string; proposedAction?: string }>;
      };
      expect(cfReport.pack).toBe('control-flow');
      expect(cfReport.findings.some((f) => f.ruleId === 'ts-silent-catch')).toBe(true);
      for (const args of [
        {}, { rootDir: '.' }, { rootDir: tmpDir, paths: ['../other'] },
        { rootDir: tmpDir, runtimeStatsPath: '../stats.json' },
        { rootDir: tmpDir, paths: ['missing'] },
      ]) {
        const invalid = await client.callTool({ name: 'hygiene_scan_control_flow', arguments: args });
        expect(invalid.isError).toBe(true);
      }
      const { generatedAt, ...evidence } = JSON.parse(cfText);
      for (const [app, ...args] of [['cli', 'scan', '--format', 'json'], ['ci', 'audit']]) {
        const entry = path.resolve('apps', app!, 'dist/index.js');
        const output = execFileSync(process.execPath, [entry, ...args, '--cwd', tmpDir, '--paths', 'src']);
        const { generatedAt: time, ...other } = JSON.parse(output.toString());
        expect(other).toEqual(evidence);
      }
      const call = async (name: string, input: Record<string, unknown>) => {
        const result = await client.callTool({ name: 'hygiene_' + name, arguments: { rootDir: tmpDir, ...input } });
        const text = (result.content as Array<{ text: string }>)[0]!.text;
        expect(result.isError, text).toBeFalsy();
        return JSON.parse(text);
      };
      const selection = { report: cfReport, findingIds: [evidence.findings[0].id] };
      expect((await call('suggest', selection)).manual).toHaveLength(1);
      expect((await call('rule_patches', selection)).patches.length).toBeGreaterThan(0);
      const diff = await call('compare', { base: cfReport, head: cfReport });
      expect(diff.added).toEqual([]);
      expect(diff.status).toBeUndefined();
      expect((await call('cohesion', { file: 'src/utils.ts' })).components.length).toBe(5);
      expect((await call('co_change', {})).pairs).toEqual([]);
      expect(execFileSync('git', ['status', '--porcelain'], { cwd: tmpDir }).length).toBe(0);
    } finally {
      await client.close();
      await server.close();
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
