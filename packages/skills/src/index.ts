import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const SKILLS_ROOT_DIR = path.resolve(__dirname, '..');

export const SKILL_NAMES = ['hygiene-control-flow', 'hygiene-structure'] as const;
export type HygieneSkillName = (typeof SKILL_NAMES)[number];

export function getSkillsRootDir(): string {
  return SKILLS_ROOT_DIR;
}

export function listAvailableSkills(): HygieneSkillName[] {
  return SKILL_NAMES.filter((name) =>
    fs.existsSync(path.join(SKILLS_ROOT_DIR, name, 'SKILL.md')),
  );
}

export function getSkillDir(skillName: HygieneSkillName): string {
  return path.join(SKILLS_ROOT_DIR, skillName);
}

export function loadSkillMarkdown(skillName: HygieneSkillName): string {
  const skillPath = path.join(SKILLS_ROOT_DIR, skillName, 'SKILL.md');
  if (!fs.existsSync(skillPath)) {
    throw new Error(`Skill markdown not found: ${skillPath}`);
  }
  return fs.readFileSync(skillPath, 'utf8');
}
