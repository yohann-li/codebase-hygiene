import { contains, directory } from '@hygiene/tools';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';

export async function workspaceRoot(server: McpServer, rootDir: string, allowedRoot?: string) {
  const root = directory(rootDir);
  if (allowedRoot && !contains(directory(allowedRoot), root)) {
    throw new Error('rootDir is outside the configured workspace.');
  }
  if (server.server.getClientCapabilities()?.roots) {
    const { roots } = await server.server.listRoots();
    const allowed = roots.some(({ uri }) =>
      uri.startsWith('file:') && contains(fs.realpathSync(fileURLToPath(uri)), root),
    );
    if (!allowed) throw new Error('rootDir is outside the client workspace roots.');
  }
  return root;
}
