import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, '..');
const skillsSourceDir = path.join(repoRoot, 'packages', 'skills');

const skillNames = ['hygiene-control-flow', 'hygiene-structure'];
const targetRoots = [
  path.join(repoRoot, 'plugins', 'agent-plugin', 'skills'),
  path.join(repoRoot, 'plugins', 'claude-code-plugin', 'skills'),
];

for (const targetRoot of targetRoots) {
  fs.mkdirSync(targetRoot, { recursive: true });
  for (const skillName of skillNames) {
    const src = path.join(skillsSourceDir, skillName);
    const dest = path.join(targetRoot, skillName);
    if (!fs.existsSync(src)) {
      throw new Error(`Missing SSOT skill directory: ${src}`);
    }
    fs.rmSync(dest, { recursive: true, force: true });
    fs.cpSync(src, dest, { recursive: true });
  }
}

console.log(`Synced skills (${skillNames.join(', ')}) to ${targetRoots.length} plugin targets.`);
