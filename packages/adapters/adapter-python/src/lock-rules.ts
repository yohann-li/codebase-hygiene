import fs from 'node:fs';
import path from 'node:path';
import { lsLintPatch, type Finding, type RulePatch } from '@hygiene/core';

const MARKER_START = '# hygiene:managed:start';
const MARKER_END = '# hygiene:managed:end';
const MANAGED_BLOCK_RE = /[ \t]*# hygiene:managed:start[\s\S]*?# hygiene:managed:end/;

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
  return lsLintPatch(rootDir, defaultLs, defaultIgnore);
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
