import fs from 'node:fs';
import path from 'node:path';
import { normalizeToPosixPath } from '@hygiene/core';

export function contains(root: string, target: string): boolean {
  const relative = path.relative(root, target);
  return !path.isAbsolute(relative) && relative.split(path.sep)[0] !== '..';
}

export function directory(value: string): string {
  if (!path.isAbsolute(value)) throw new Error('rootDir must be an absolute workspace path.');
  const resolved = fs.realpathSync(value);
  if (!fs.statSync(resolved).isDirectory() || resolved === path.parse(resolved).root) {
    throw new Error('Choose a project directory as rootDir.');
  }
  return resolved;
}

// Check every component, including links to missing destinations on write paths.
export function projectPath(root: string, input: string, mustExist = false): string {
  const value = normalizeToPosixPath(input);
  if (!input.trim() || /[\x00-\x1f:]/.test(input)
      || path.posix.isAbsolute(value) || path.win32.parse(value).root || value.split('/').includes('..')) {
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
