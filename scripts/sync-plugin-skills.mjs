import fs from 'node:fs';
import path from 'node:path';
import { discoverSkills, source } from './plugin-skills.mjs';

// Validate every source before replacing either generated tree.
const names = discoverSkills();
for (const plugin of ['agent-plugin', 'claude-code-plugin']) {
  const target = path.resolve(import.meta.dirname, '../plugins', plugin, 'skills');
  fs.rmSync(target, { recursive: true, force: true });
  for (const name of names) {
    fs.cpSync(path.join(source, name), path.join(target, name), { recursive: true });
  }
  console.log('Synced ' + plugin + ' skills: ' + names.join(', '));
}
