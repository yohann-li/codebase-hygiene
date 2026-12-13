import fs from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';
import type { Finding, RulePatch } from '@hygiene/core';

const MARKER_START = '# hygiene:managed:start';
const MARKER_END = '# hygiene:managed:end';
const MANAGED_BLOCK_RE = /[ \t]*# hygiene:managed:start[\s\S]*?# hygiene:managed:end/;

function isPlainObject(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}

function deepFillMissing(
  existing: Record<string, unknown>,
  defaults: Record<string, unknown>,
): Record<string, unknown> {
  const out: Record<string, unknown> = { ...existing };
  for (const [key, defaultVal] of Object.entries(defaults)) {
    const curVal = out[key];
    if (curVal === undefined) {
      out[key] = defaultVal;
    } else if (isPlainObject(curVal) && isPlainObject(defaultVal)) {
      out[key] = deepFillMissing(curVal, defaultVal);
    }
  }
  return out;
}

function buildRuffTomlBlock(includeSilentExcept: boolean): string {
  const codes = ['"F401"', '"F841"', '"B006"', '"C901"', '"SIM"', ...(includeSilentExcept ? ['"E722"', '"BLE001"'] : [])];
  return [
    MARKER_START,
    '[tool.ruff.lint]',
    `select = [${codes.join(', ')}]`,
    '',
    '[tool.ruff.lint.mccabe]',
    'max-complexity = 12',
    MARKER_END,
  ].join('\n');
}

function buildStandaloneRuffSidecar(includeSilentExcept: boolean): string {
  const codes = ['"F401"', '"F841"', '"B006"', '"C901"', '"SIM"', ...(includeSilentExcept ? ['"E722"', '"BLE001"'] : [])];
  return [
    MARKER_START,
    '[lint]',
    `select = [${codes.join(', ')}]`,
    '',
    '[lint.mccabe]',
    'max-complexity = 12',
    MARKER_END,
    '',
  ].join('\n');
}

function mergePyprojectPatch(
  acceptedFindings: Finding[],
  rootDir?: string,
): RulePatch {
  const includeSilentExcept = acceptedFindings.some(
    (f) => f.proposedAction === 'PROPAGATE_ERROR' || f.ruleId === 'py-silent-except',
  );
  const managedBlock = buildRuffTomlBlock(includeSilentExcept);
  const baseDescription =
    'Lock Python control-flow hygiene: enforce ruff unused/except/mutable-default/complexity rules.';

  if (rootDir) {
    const pyprojectPath = path.resolve(rootDir, 'pyproject.toml');
    if (fs.existsSync(pyprojectPath)) {
      const existing = fs.readFileSync(pyprojectPath, 'utf8');
      if (existing.includes(MARKER_START) && existing.includes(MARKER_END)) {
        return {
          tool: 'ruff',
          targetFile: 'pyproject.toml',
          format: 'text',
          mode: 'merge',
          description: `${baseDescription} (updated existing hygiene-managed block)`,
          content: existing.replace(MANAGED_BLOCK_RE, managedBlock),
        };
      }
      if (/\[tool\.ruff\.lint\]/.test(existing)) {
        return {
          tool: 'ruff',
          targetFile: 'ruff.hygiene.toml',
          format: 'text',
          mode: 'create',
          description: `${baseDescription} (existing [tool.ruff.lint] preserved; emitted sidecar ruff.hygiene.toml)`,
          content: buildStandaloneRuffSidecar(includeSilentExcept),
        };
      }
      const sep = existing.endsWith('\n') ? '\n' : '\n\n';
      return {
        tool: 'ruff',
        targetFile: 'pyproject.toml',
        format: 'text',
        mode: 'merge',
        description: `${baseDescription} (appended to existing pyproject.toml)`,
        content: `${existing}${sep}${managedBlock}\n`,
      };
    }
  }

  return {
    tool: 'ruff',
    targetFile: 'pyproject.toml',
    format: 'text',
    mode: 'create',
    description: baseDescription,
    content: `${managedBlock}\n`,
  };
}

function mergeTachPatch(rootDir?: string): RulePatch {
  const managedBlock = [
    MARKER_START,
    'forbid_circular_dependencies = true',
    'exact = true',
    MARKER_END,
  ].join('\n');
  const baseDescription =
    'Lock Python module boundaries and forbid circular dependencies with tach.';

  if (rootDir) {
    const tachPath = path.resolve(rootDir, 'tach.toml');
    if (fs.existsSync(tachPath)) {
      const existing = fs.readFileSync(tachPath, 'utf8');
      if (existing.includes(MARKER_START) && existing.includes(MARKER_END)) {
        return {
          tool: 'tach',
          targetFile: 'tach.toml',
          format: 'text',
          mode: 'merge',
          description: `${baseDescription} (updated existing hygiene-managed block)`,
          content: existing.replace(MANAGED_BLOCK_RE, managedBlock),
        };
      }
      if (/forbid_circular_dependencies/.test(existing)) {
        return {
          tool: 'tach',
          targetFile: 'tach.toml',
          format: 'text',
          mode: 'merge',
          description: `${baseDescription} (preserved existing tach settings)`,
          content: `${existing.trimEnd()}\n`,
        };
      }
      const sep = existing.endsWith('\n') ? '\n' : '\n\n';
      return {
        tool: 'tach',
        targetFile: 'tach.toml',
        format: 'text',
        mode: 'merge',
        description: `${baseDescription} (merged into existing tach.toml)`,
        content: `${existing}${sep}${managedBlock}\n`,
      };
    }
  }

  return {
    tool: 'tach',
    targetFile: 'tach.toml',
    format: 'text',
    mode: 'create',
    description: baseDescription,
    content: `${managedBlock}\n`,
  };
}

function mergePythonLsLintPatch(rootDir?: string): RulePatch {
  const defaultLs = {
    src: {
      '.dir': 'snake_case',
      '.py': 'snake_case',
    },
  };
  const defaultIgnore = ['__pycache__', '.venv', '.git'];

  if (rootDir) {
    const targetPath = path.resolve(rootDir, '.ls-lint.yml');
    if (fs.existsSync(targetPath)) {
      const raw = fs.readFileSync(targetPath, 'utf8');
      const parsed = (YAML.parse(raw) as unknown) ?? {};
      const doc: Record<string, unknown> = isPlainObject(parsed)
        ? { ...parsed }
        : {};

      const existingLs = isPlainObject(doc.ls) ? doc.ls : {};
      doc.ls = deepFillMissing(existingLs, defaultLs);

      const existingIgnore = Array.isArray(doc.ignore)
        ? doc.ignore.filter((v): v is string => typeof v === 'string')
        : [];
      const mergedIgnore = [...existingIgnore];
      for (const entry of defaultIgnore) {
        if (!mergedIgnore.includes(entry)) mergedIgnore.push(entry);
      }
      doc.ignore = mergedIgnore;

      return {
        tool: 'ls-lint',
        targetFile: '.ls-lint.yml',
        format: 'yaml',
        mode: 'merge',
        description: 'Lock Python directory and filename conventions (merged with existing .ls-lint.yml).',
        content: YAML.stringify(doc),
      };
    }
  }

  return {
    tool: 'ls-lint',
    targetFile: '.ls-lint.yml',
    format: 'yaml',
    mode: 'create',
    description: 'Lock Python directory and filename conventions.',
    content: YAML.stringify({ ls: defaultLs, ignore: defaultIgnore }),
  };
}

export function generatePythonLockRulesPatch(
  acceptedFindings: Finding[],
  rootDir?: string,
): RulePatch[] {
  const patches: RulePatch[] = [];
  const relevant = acceptedFindings.filter(
    (f) => f.language === 'python' || f.language === 'generic',
  );
  const hasControlFlow = relevant.some((f) => f.pack === 'control-flow');
  const hasStructure = relevant.some((f) => f.pack === 'structure');

  if (hasControlFlow || acceptedFindings.length === 0) {
    patches.push(mergePyprojectPatch(relevant, rootDir));
  }
  if (hasStructure || acceptedFindings.length === 0) {
    patches.push(mergeTachPatch(rootDir));
    patches.push(mergePythonLsLintPatch(rootDir));
  }

  return patches;
}
