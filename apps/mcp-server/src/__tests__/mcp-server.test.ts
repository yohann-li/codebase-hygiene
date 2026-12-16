import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { describe, expect, it } from 'vitest';
import { createHygieneMcpServer, REGISTERED_MCP_TOOLS } from '../index.js';

describe('@hygiene/mcp-server', () => {
  it('registers all 5 coarse-grained hygiene MCP tools', () => {
    const { server, toolNames } = createHygieneMcpServer(process.cwd());
    expect(server).toBeDefined();
    expect(toolNames).toEqual([
      'hygiene_scan_control_flow',
      'hygiene_scan_structure',
      'hygiene_apply_deterministic',
      'hygiene_verify',
      'hygiene_lock_rules',
    ]);
    expect(REGISTERED_MCP_TOOLS).toHaveLength(5);
  });

  it('serves end-to-end MCP tool calls over InMemoryTransport', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hygiene-mcp-e2e-'));
    const srcDir = path.join(tmpDir, 'src');
    fs.mkdirSync(srcDir, { recursive: true });

    fs.writeFileSync(
      path.join(tmpDir, 'hygiene.config.json'),
      JSON.stringify({
        languages: ['typescript'],
        verification: {
          typecheckCmd: 'node -e "process.exit(0)"',
          testCmd: 'node -e "process.exit(0)"',
        },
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
      expect(listedNames).toEqual([...REGISTERED_MCP_TOOLS].sort());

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
      const { review, baselineMetrics, findings } = JSON.parse(cfText);
      expect(baselineMetrics).toEqual({
        pack: 'control-flow', paths: ['src'], findingsCount: findings.length,
      });
      for (const args of [
        {}, { rootDir: '.' }, { rootDir: tmpDir, paths: ['../other'] },
        { rootDir: tmpDir, runtimeStatsPath: '../stats.json' },
        { rootDir: tmpDir, paths: ['missing'] },
      ]) {
        const invalid = await client.callTool({ name: 'hygiene_scan_control_flow', arguments: args });
        expect(invalid.isError).toBe(true);
      }
      const apply = (changes: Record<string, unknown>) => client.callTool({
        name: 'hygiene_apply_deterministic',
        arguments: {
          rootDir: tmpDir, scope: ['src/utils.ts'], findingIds: [findings[0].id], review, ...changes,
        },
      });
      expect((await apply({ scope: ['src'] })).isError).toBe(true);
      expect((await apply({ findingIds: ['unknown'] })).isError).toBe(true);
      expect((await apply({ review: { ...review, paths: [] } })).isError).toBe(true);
      expect((await apply({ review: { ...review, version: 'old' } })).isError).toBe(true);
      expect((await apply({})).isError).toBeFalsy();

      const strRes = await client.callTool({
        name: 'hygiene_scan_structure',
        arguments: { paths: ['src'], rootDir: tmpDir },
      });
      const strText = (strRes.content as Array<{ type: string; text: string }>)[0]!.text;
      const strReport = JSON.parse(strText) as {
        pack: string;
        findings: Array<{ proposedAction?: string }>;
      };
      expect(strReport.pack).toBe('structure');
      expect(
        strReport.findings.some((f) => f.proposedAction === 'DISSOLVE_DUMPING_GROUND'),
      ).toBe(true);

      const lockRes = await client.callTool({
        name: 'hygiene_lock_rules',
        arguments: {
          acceptedFindings: cfReport.findings,
          rootDir: tmpDir,
        },
      });
      const lockText = (lockRes.content as Array<{ type: string; text: string }>)[0]!.text;
      const lockPayload = JSON.parse(lockText) as {
        applied: boolean;
        patches: Array<{ tool: string }>;
      };
      expect(lockPayload.applied).toBe(false);
      expect(lockPayload.patches.some((p) => p.tool === 'typescript-eslint')).toBe(true);
      const incomplete = await client.callTool({
        name: 'hygiene_lock_rules',
        arguments: {
          rootDir: tmpDir, acceptedFindings: findings,
          approval: { scope: ['.ls-lint.yml'], digest: JSON.parse(lockText).digest },
        },
      });
      expect(incomplete.isError).toBe(true);
      expect(fs.existsSync(path.join(tmpDir, '.ls-lint.yml'))).toBe(false);

      const verifyRes = await client.callTool({
        name: 'hygiene_verify',
        arguments: { scope: ['src/utils.ts'], rootDir: tmpDir },
      });
      const verifyText = (verifyRes.content as Array<{ type: string; text: string }>)[0]!.text;
      const verifyPayload = JSON.parse(verifyText) as { status: string };
      expect(verifyPayload.status).toBe('PASS');
      for (const findingsCount of [0, cfReport.findings.length]) {
        const response = await client.callTool({
          name: 'hygiene_verify',
          arguments: { rootDir: tmpDir, scope: ['src/utils.ts'], baselineMetrics: { findingsCount } },
        });
        const payload = JSON.parse((response.content as { text: string }[])[0]!.text);
        expect(payload.status).toBe(findingsCount ? 'PASS' : 'REJECT');
        expect(payload.metricDelta.findingsDelta).toBe(cfReport.findings.length - findingsCount);
      }

      const other = fs.mkdtempSync(path.join(os.tmpdir(), 'hygiene-other-'));
      try {
        const response = await client.callTool({
          name: 'hygiene_apply_deterministic',
          arguments: {
            rootDir: other, findingIds: [JSON.parse(cfText).findings[0].id],
            scope: ['src/utils.ts'], review: JSON.parse(cfText).review,
          },
        });
        expect(response.isError).toBe(true);
        expect(JSON.stringify(response.content)).toContain('outside the configured workspace');
      } finally {
        fs.rmSync(other, { recursive: true, force: true });
      }
    } finally {
      await client.close();
      await server.close();
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('routes multi-language Python and Go scans and lock-rules over InMemoryTransport', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hygiene-mcp-polyglot-'));
    const srcDir = path.join(tmpDir, 'src');
    fs.mkdirSync(srcDir, { recursive: true });

    fs.writeFileSync(
      path.join(tmpDir, 'hygiene.config.json'),
      JSON.stringify({
        languages: ['typescript', 'python', 'go'],
        verification: {
          typecheckCmd: 'node -e "process.exit(0)"',
          testCmd: 'node -e "process.exit(0)"',
        },
      }),
      'utf8',
    );

    fs.writeFileSync(
      path.join(srcDir, 'billing.py'),
      `def run_job(items):\n    try:\n        return items or []\n    except Exception:\n        pass\n`,
      'utf8',
    );
    fs.writeFileSync(
      path.join(srcDir, 'utils.py'),
      `def a1():\n    return 1\ndef a2():\n    return 2\ndef b1():\n    return 3\ndef b2():\n    return 4\ndef c1():\n    return 5\ndef c2():\n    return 6\n`,
      'utf8',
    );
    fs.writeFileSync(
      path.join(srcDir, 'svc.go'),
      `package src\nfunc Run(err error) {\n\tif err != nil {}\n}\n`,
      'utf8',
    );

    const { server } = createHygieneMcpServer(tmpDir);
    const client = new Client({ name: 'test-polyglot-client', version: '0.1.0' });
    const [clientTransport, serverTransport] = InMemoryTransport.createLinkedPair();

    try {
      await Promise.all([
        server.connect(serverTransport),
        client.connect(clientTransport),
      ]);

      const cfRes = await client.callTool({
        name: 'hygiene_scan_control_flow',
        arguments: { paths: ['src'], rootDir: tmpDir },
      });
      const cfText = (cfRes.content as Array<{ type: string; text: string }>)[0]!.text;
      const cfReport = JSON.parse(cfText) as {
        findings: Array<{ language: string; ruleId: string }>;
      };
      expect(cfReport.findings.some((f) => f.language === 'python' && f.ruleId === 'py-silent-except')).toBe(true);
      expect(cfReport.findings.some((f) => f.language === 'go' && f.ruleId === 'go-empty-err-check')).toBe(true);

      const strRes = await client.callTool({
        name: 'hygiene_scan_structure',
        arguments: { paths: ['src'], rootDir: tmpDir },
      });
      const strText = (strRes.content as Array<{ type: string; text: string }>)[0]!.text;
      const strReport = JSON.parse(strText) as {
        findings: Array<{ language: string; proposedAction?: string }>;
      };
      expect(
        strReport.findings.some(
          (f) => f.language === 'python' && f.proposedAction === 'DISSOLVE_DUMPING_GROUND',
        ),
      ).toBe(true);

      const lockRes = await client.callTool({
        name: 'hygiene_lock_rules',
        arguments: {
          acceptedFindings: cfReport.findings,
          rootDir: tmpDir,
        },
      });
      const lockText = (lockRes.content as Array<{ type: string; text: string }>)[0]!.text;
      const lockPayload = JSON.parse(lockText) as {
        patches: Array<{ tool: string; targetFile: string }>;
      };
      expect(lockPayload.patches.some((p) => p.tool === 'ruff')).toBe(true);
      expect(lockPayload.patches.some((p) => p.tool === 'golangci-lint')).toBe(true);
      const file = path.join(tmpDir, '.ls-lint.yml');
      fs.writeFileSync(file, 'ls:\n  src:\n    .dir: custom\nignore: [local]\n');
      let first = '';
      for (const apply of [false, true, true]) {
        const args = { rootDir: tmpDir };
        const preview = await client.callTool({ name: 'hygiene_lock_rules', arguments: args });
        const { digest, patches: proposed } = JSON.parse((preview.content as { text: string }[])[0]!.text);
        const approval = apply ? { digest, scope: proposed.map((p: { targetFile: string }) => p.targetFile) } : undefined;
        const response = await client.callTool({
          name: 'hygiene_lock_rules', arguments: { ...args, approval },
        });
        const payload = JSON.parse((response.content as { text: string }[])[0]!.text);
        const patches = payload.patches.filter((p: { tool: string }) => p.tool === 'ls-lint');
        expect(patches).toHaveLength(1);
        for (const value of ['custom', 'local', '.py:', '.go:', '.ts:', 'vendor', '.venv', 'dist']) {
          expect(patches[0].content).toContain(value);
        }
        first ||= patches[0].content;
        if (apply) expect(fs.readFileSync(file, 'utf8')).toBe(first);
      }
    } finally {
      await client.close();
      await server.close();
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
