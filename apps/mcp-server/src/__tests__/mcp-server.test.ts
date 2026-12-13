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
});
