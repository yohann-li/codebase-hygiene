import fs from 'node:fs';
import path from 'node:path';

// Node's shell-free spawn/execFile cannot start npm .cmd launchers on Windows.
// Resolve only known Pyright launchers, preserving native executables on PATH.
export function pyrightCommand(name: string, args: string[]): [string, string[]] {
  if (process.platform === 'win32') {
    for (const dir of (process.env.PATH ?? '').split(path.delimiter)) {
      if (!dir) continue;
      if (fs.existsSync(path.join(dir, name + '.exe'))) break;
      if (!fs.existsSync(path.join(dir, name + '.cmd'))) continue;
      const pkg = name.replace(/-langserver$/, '');
      const server = name.endsWith('-langserver');
      const file = server ? 'langserver.index.js' : 'index.js';
      const modules = path.basename(dir) === '.bin' ? path.dirname(dir) : path.join(dir, 'node_modules');
      const entry = path.join(modules, pkg, file);
      if (fs.existsSync(entry)) return [process.execPath, [entry, ...args]];
      break;
    }
  }
  return [name, args];
}
