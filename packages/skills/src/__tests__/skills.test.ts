import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const root = path.resolve(import.meta.dirname, '../..');
const domains = ['hygiene-control-flow', 'hygiene-structure'];
const workflows = ['hygiene-audit', 'hygiene-review', 'hygiene-refactor'];
const read = (name: string, file = 'SKILL.md') => fs.readFileSync(path.join(root, name, file), 'utf8');

describe('portable skills', () => {
  it.each([...domains, ...workflows])('ships %s and its references unchanged', (name) => {
    const md = read(name);
    expect(md.split(/\r?\n/).slice(0, 4)).toEqual([
      '---', `name: ${name}`, expect.stringMatching(/^description: \S/), '---',
    ]);
    const refs = path.join(root, name, 'references');
    const files = fs.existsSync(refs) ? fs.readdirSync(refs).sort() : [];
    const links = [...md.matchAll(/\(references\/([^)]+)\)/g)].map((match) => match[1]);
    expect(links.sort()).toEqual(files);
    for (const file of ['SKILL.md', ...files.map((ref) => 'references/' + ref)]) {
      const source = read(name, file);
      expect(source.trim()).not.toBe('');
      for (const plugin of ['agent-plugin', 'claude-code-plugin']) {
        const target = path.resolve(root, '../../plugins', plugin, 'skills', name, file);
        expect(fs.readFileSync(target, 'utf8')).toBe(source);
      }
    }
  });

  it.each(domains)('provides decision criteria and counterexamples for %s', (name) => {
    const md = read(name);
    expect(md).toContain('explicit approval');
    expect(md).toContain('Counterexample');
    expect(md).toContain('Optional evidence');
    const criteria = read(name, 'references/directions-and-actions.md');
    expect(criteria).toContain('## Audit Tiers');
    expect(criteria).toContain('## Decision tree');
    expect(criteria).toContain('Mutually Exclusive Action Tags');
  });
});

describe('workflow instructions', () => {
  const server = fs.readFileSync(path.resolve(root, '../../apps/mcp-server/src/index.ts'), 'utf8');
  const registered = new Set([...server.matchAll(/registerTool\('([^']+)'/g)].map((m) => m[1]));

  it.each(workflows)('references registered tools and documents limitations in %s', (name) => {
    const md = read(name);
    const tools = [...md.matchAll(/`(hygiene_\w+)`/g)].map((m) => m[1]);
    expect(tools).toEqual(expect.arrayContaining(['hygiene_scan_control_flow', 'hygiene_scan_structure']));
    for (const tool of tools) expect(registered.has(tool), tool).toBe(true);
    for (const domain of domains) expect(md).toContain(domain);
    expect(md).toContain('rootDir');
    expect(md).toContain('unavailable');
    expect(md).toContain('warnings');
  });

  it.each(['hygiene-audit', 'hygiene-review'])('keeps %s read-only', (name) => {
    expect(read(name)).toMatch(/read-only\. Do not edit files/);
  });

  it('distinguishes an incomplete review from a measured delta', () => {
    expect(read('hygiene-review')).toMatch(/hygiene_compare.*added and removed IDs/s);
    expect(read('hygiene-review')).toContain('Never claim a scan delta from a head-only report');
  });

  it('gates host edits on authorization and follows them with checks', () => {
    const phases = read('hygiene-refactor').split(/^\d+\. /m).slice(1);
    expect(phases).toEqual([
      expect.stringContaining('baseline'),
      expect.stringContaining('hygiene_suggest'),
      expect.stringMatching(/preview-only.*explicit approval.*stop and request/s),
      expect.stringContaining('host editing tools'),
      expect.stringMatching(/focused tests.*rescan.*hygiene_compare.*verification incomplete/s),
    ]);
  });
});
