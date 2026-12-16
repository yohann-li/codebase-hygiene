import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  getSkillDir,
  getSkillsRootDir,
  listAvailableSkills,
  loadSkillMarkdown,
  loadSkillReferences,
} from '../index.js';

describe('@hygiene/skills', () => {
  it('discovers both packs', () => {
    expect(listAvailableSkills()).toEqual(['hygiene-control-flow', 'hygiene-structure']);
  });

  it.each(listAvailableSkills())('keeps %s links and plugin copies complete', (name) => {
    const dir = getSkillDir(name);
    const md = loadSkillMarkdown(name);
    const references = fs.readdirSync(path.join(dir, 'references')).sort();
    const links = [...md.matchAll(/\(references\/([^)]+)\)/g)].map((match) => match[1]);
    expect(links.sort()).toEqual(references);
    expect(md).toContain('explicit approval');
    expect(md).toContain('hygiene_verify');
    expect(md).toContain('rootDir');
    expect(md).toContain('review');
    expect(md).toContain('baselineMetrics');
    expect(md).not.toContain('npx');
    expect(md).toContain('whether to collaborate');
    expect(md).not.toContain('## Audit Tiers');
    const criteria = loadSkillReferences(name);
    expect(criteria).toContain('## Audit Tiers');
    expect(criteria).toContain('## Decision tree');
    expect(criteria).toContain('Mutually Exclusive Action Tags');
    expect(criteria).not.toContain('Examples');
    const all = loadSkillReferences(name, ['go', 'python', 'typescript']);
    const root = path.resolve(getSkillsRootDir(), '../../plugins');
    for (const file of ['SKILL.md', ...references.map((ref) => 'references/' + ref)]) {
      const source = fs.readFileSync(path.join(dir, file), 'utf8');
      if (file !== 'SKILL.md') expect(all).toContain(source.trim());
      for (const plugin of ['agent-plugin', 'claude-code-plugin']) {
        expect(fs.readFileSync(path.join(root, plugin, 'skills', name, file), 'utf8')).toBe(source);
      }
    }
  });

  it('includes only applicable examples once and always keeps pack criteria', () => {
    const control = loadSkillReferences('hygiene-control-flow', ['python', 'python', 'go']);
    expect(control.match(/# Python Control-Flow/g)).toHaveLength(1);
    expect(control).toContain('# Go Control-Flow');
    expect(control).not.toContain('# TypeScript Control-Flow');
    const structure = loadSkillReferences('hygiene-structure', ['go', 'python']);
    expect(structure.match(/# Multi-Language Structure/g)).toHaveLength(1);
    expect(loadSkillReferences('hygiene-structure', ['typescript', 'unknown']))
      .toEqual(loadSkillReferences('hygiene-structure'));
  });
});
