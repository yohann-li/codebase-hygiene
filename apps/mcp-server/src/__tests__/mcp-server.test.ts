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
          apply: false,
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

      const verifyRes = await client.callTool({
        name: 'hygiene_verify',
        arguments: { scope: [], rootDir: tmpDir },
      });
      const verifyText = (verifyRes.content as Array<{ type: string; text: string }>)[0]!.text;
      const verifyPayload = JSON.parse(verifyText) as { status: string };
      expect(verifyPayload.status).toBe('PASS');
    } finally {
      await client.close();
      await server.close();
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
