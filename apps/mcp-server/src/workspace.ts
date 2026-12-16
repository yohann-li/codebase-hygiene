import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { normalizeToPosixPath } from '@hygiene/core';

function contains(root: string, target: string): boolean {
  const relative = path.relative(root, target);
  return !path.isAbsolute(relative) && relative.split(path.sep)[0] !== '..';
}

function directory(value: string): string {
  if (!path.isAbsolute(value)) throw new Error('rootDir must be an absolute workspace path.');
  const resolved = fs.realpathSync(value);
  if (!fs.statSync(resolved).isDirectory() || resolved === path.parse(resolved).root) {
    throw new Error('Choose a project directory as rootDir.');
  }
  return resolved;
}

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

// Check every component, including links to missing destinations on write paths.
export function projectPath(root: string, input: string, mustExist = false): string {
  const value = normalizeToPosixPath(input);
  if (!input.trim() || path.posix.isAbsolute(value) || path.win32.parse(value).root ||
      value.split('/').includes('..')) {
    throw new Error(`Expected a project-relative path: ${input}`);
  }
  const resolved = path.resolve(root, value);
  if (!contains(root, resolved)) throw new Error(`Outside workspace: ${input}`);
  const relative = path.relative(root, resolved);
  let current = root;
  for (const part of relative.split(path.sep)) {
    current = path.join(current, part);
    const stat = fs.lstatSync(current, { throwIfNoEntry: false });
    if (stat?.isSymbolicLink()) throw new Error(`Linked path is outside the approved scope: ${input}`);
    if (!stat && mustExist) throw new Error(`Path does not exist: ${input}`);
  }
  return normalizeToPosixPath(relative) || '.';
}

export function checkFiles(root: string, files: string[], max: number) {
  const scope = new Set(files.map((file) => projectPath(root, file)));
  if (scope.size > max) throw new Error(`Approval exceeds the ${max} file limit.`);
  for (const file of scope) {
    const stat = fs.lstatSync(path.join(root, file), { throwIfNoEntry: false });
    if (stat && !stat.isFile()) throw new Error(`Expected a file in scope: ${file}`);
  }
  return scope;
}
