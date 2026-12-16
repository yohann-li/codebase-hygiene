import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { parse } from 'yaml';

export const source = path.resolve(import.meta.dirname, '../packages/skills');

export function discoverSkills(root = source) {
  const names = [];
  for (const entry of fs.readdirSync(root, { withFileTypes: true })) {
    const name = entry.name;
    const dir = path.join(root, name);
    const file = path.join(dir, 'SKILL.md');
    if (!entry.isDirectory() || !fs.existsSync(file)) continue;
    const files = fs.readdirSync(dir, { recursive: true });
    for (const item of files) {
      assert.ok(!fs.lstatSync(path.join(dir, item)).isSymbolicLink(), 'Unexpected skill link: ' + item);
    }
    const markdown = fs.readFileSync(file, 'utf8').replaceAll('\r\n', '\n');
    const header = /^---\n([\s\S]*?)\n---\n/.exec(markdown);
    assert.ok(header && markdown.slice(header[0].length).trim(), 'Missing frontmatter or instructions: ' + file);
    const metadata = parse(header[1]);
    assert.match(name, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    assert.ok(name.length <= 64 && metadata?.name === name, 'Invalid skill name: ' + file);
    const description = metadata.description;
    assert.ok(typeof description === 'string' && description.trim() && description.length <= 1024,
      'Invalid skill description: ' + file);
    for (const [, ref] of markdown.matchAll(/\]\((references\/[^)#]+)(?:#[^)]*)?\)/g)) {
      const relative = ref.split('/').join(path.sep);
      assert.ok(files.includes(relative) && fs.statSync(path.join(dir, relative)).isFile(),
        'Missing reference in ' + file + ': ' + ref);
    }
    names.push(name);
  }
  assert.ok(names.length, 'No skills found in ' + root);
  return names.sort();
}

export function verifySkills(target) {
  const names = discoverSkills();
  assert.deepEqual(fs.readdirSync(target).sort(), names, 'Unexpected skill inventory in ' + target);
  for (const name of names) {
    const from = path.join(source, name);
    const to = path.join(target, name);
    const files = fs.readdirSync(from, { recursive: true }).sort();
    assert.deepEqual(fs.readdirSync(to, { recursive: true }).sort(), files, 'Unexpected files in ' + to);
    for (const file of files) {
      const original = path.join(from, file);
      if (!fs.statSync(original).isFile()) continue;
      const copy = path.join(to, file);
      assert.ok(fs.readFileSync(original).equals(fs.readFileSync(copy)), 'Outdated skill file: ' + copy);
    }
  }
}
