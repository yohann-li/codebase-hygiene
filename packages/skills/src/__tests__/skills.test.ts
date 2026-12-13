import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  getSkillDir,
  getSkillsRootDir,
  listAvailableSkills,
  loadSkillMarkdown,
} from '../index.js';

describe('@hygiene/skills', () => {
  it('provides concise 100-150 line SKILL.md files and synced plugin copies', () => {
    const skills = listAvailableSkills();
    expect(skills).toEqual(['hygiene-control-flow', 'hygiene-structure']);

    const repoRoot = path.resolve(getSkillsRootDir(), '..', '..');
    const pluginTargets = [
      path.join(repoRoot, 'plugins', 'agent-plugin', 'skills'),
      path.join(repoRoot, 'plugins', 'claude-code-plugin', 'skills'),
    ];

    for (const skillName of skills) {
      const md = loadSkillMarkdown(skillName);
      const lineCount = md.split(/\r?\n/).length;
      expect(lineCount).toBeGreaterThanOrEqual(100);
      expect(lineCount).toBeLessThanOrEqual(150);

      const srcSkillMd = fs.readFileSync(
        path.join(getSkillDir(skillName), 'SKILL.md'),
        'utf8',
      );
      for (const targetRoot of pluginTargets) {
        const syncedPath = path.join(targetRoot, skillName, 'SKILL.md');
        expect(fs.existsSync(syncedPath)).toBe(true);
        expect(fs.readFileSync(syncedPath, 'utf8')).toBe(srcSkillMd);
      }
    }
  });
});
