import fs from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';
import type { Finding, RulePatch } from '@hygiene/core';

const MARKER_START = '// hygiene:managed:start';
const MARKER_END = '// hygiene:managed:end';
const MANAGED_BLOCK_RE = /[ \t]*\/\/ hygiene:managed:start[\s\S]*?\/\/ hygiene:managed:end/;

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

function buildEslintManagedBlock(includeNoEmpty: boolean): string {
  const lines = [
    `  ${MARKER_START}`,
    '  {',
    '    rules: {',
    "      '@typescript-eslint/no-unnecessary-condition': 'error',",
    "      complexity: ['warn', { max: 12 }],",
    "      'max-depth': ['warn', 3],",
    ...(includeNoEmpty ? ["      'no-empty': 'error',"] : []),
    '    },',
    '  },',
    `  ${MARKER_END}`,
  ];
  return lines.join('\n');
}

function buildDepcruiseManagedBlock(includeNoDumpingGround: boolean): string {
  const lines = [
    `    ${MARKER_START}`,
    '    {',
    "      name: 'no-circular',",
    "      severity: 'error',",
    '      from: {},',
    '      to: { circular: true },',
    '    },',
    '    {',
    "      name: 'no-internal-penetration',",
    "      severity: 'error',",
    "      from: { path: '^src/([^/]+)/' },",
    '      to: {',
    "        path: '^src/([^/]+)/internal/',",
    "        pathNot: '^src/$1/',",
    '      },',
    '    },',
  ];

  if (includeNoDumpingGround) {
    lines.push(
      '    {',
      "      name: 'no-dumping-ground-files',",
      "      severity: 'warn',",
      '      from: {},',
      "      to: { path: '(^|/)(utils|helpers|common)\\\\.[cm]?[jt]sx?$' },",
      '    },',
    );
  }

  lines.push(`    ${MARKER_END}`);
  return lines.join('\n');
}

function mergeEslintPatch(
  acceptedFindings: Finding[],
  rootDir?: string,
): RulePatch {
  const includeNoEmpty = acceptedFindings.some(
    (f) => f.proposedAction === 'PROPAGATE_ERROR' || f.ruleId === 'ts-silent-catch',
  );
  const managedBlock = buildEslintManagedBlock(includeNoEmpty);
  const baseDescription =
    'Lock control-flow hygiene: disallow unnecessary conditions, cap cyclomatic complexity and nesting depth.';

  const createContent = `import tseslint from 'typescript-eslint';

export default tseslint.config(
${managedBlock}
);
`;

  if (rootDir) {
    const targetPath = path.resolve(rootDir, 'eslint.config.mjs');
    if (fs.existsSync(targetPath)) {
      const existing = fs.readFileSync(targetPath, 'utf8');
      if (existing.includes(MARKER_START) && existing.includes(MARKER_END)) {
        return {
          tool: 'typescript-eslint',
          targetFile: 'eslint.config.mjs',
          format: 'js',
          mode: 'merge',
          description: `${baseDescription} (updated existing hygiene-managed block)`,
          content: existing.replace(MANAGED_BLOCK_RE, managedBlock),
        };
      }
      if (/export\s+default\s*\[/.test(existing)) {
        return {
          tool: 'typescript-eslint',
          targetFile: 'eslint.config.mjs',
          format: 'js',
          mode: 'merge',
          description: `${baseDescription} (merged into existing flat config)`,
          content: existing.replace(/export\s+default\s*\[/, `$&\n${managedBlock}`),
        };
      }
      return {
        tool: 'typescript-eslint',
        targetFile: 'eslint.hygiene.config.mjs',
        format: 'js',
        mode: 'create',
        description: `${baseDescription} (existing eslint.config.mjs preserved; emitted sidecar config)`,
        content: createContent,
      };
    }
  }

  return {
    tool: 'typescript-eslint',
    targetFile: 'eslint.config.mjs',
    format: 'js',
    mode: 'create',
    description: baseDescription,
    content: createContent,
  };
}

function mergeDepcruisePatch(
  acceptedFindings: Finding[],
  rootDir?: string,
): RulePatch {
  const includeNoDumpingGround = acceptedFindings.some(
    (f) => f.proposedAction === 'DISSOLVE_DUMPING_GROUND',
  );
  const managedBlock = buildDepcruiseManagedBlock(includeNoDumpingGround);
  const baseDescription =
    'Lock module boundaries: forbid circular dependencies and cross-module internal penetration.';

  const createContent = `/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
${managedBlock}
  ],
};
`;

  if (rootDir) {
    const targetPath = path.resolve(rootDir, '.dependency-cruiser.cjs');
    if (fs.existsSync(targetPath)) {
      const existing = fs.readFileSync(targetPath, 'utf8');
      if (existing.includes(MARKER_START) && existing.includes(MARKER_END)) {
        return {
          tool: 'dependency-cruiser',
          targetFile: '.dependency-cruiser.cjs',
          format: 'cjs',
          mode: 'merge',
          description: `${baseDescription} (updated existing hygiene-managed block)`,
          content: existing.replace(MANAGED_BLOCK_RE, managedBlock),
        };
      }
      if (/forbidden\s*:\s*\[/.test(existing)) {
        return {
          tool: 'dependency-cruiser',
          targetFile: '.dependency-cruiser.cjs',
          format: 'cjs',
          mode: 'merge',
          description: `${baseDescription} (merged into existing forbidden rules)`,
          content: existing.replace(/forbidden\s*:\s*\[/, `$&\n${managedBlock}`),
        };
      }
      return {
        tool: 'dependency-cruiser',
        targetFile: '.dependency-cruiser.hygiene.cjs',
        format: 'cjs',
        mode: 'create',
        description: `${baseDescription} (existing .dependency-cruiser.cjs preserved; emitted sidecar config)`,
        content: createContent,
      };
    }
  }

  return {
    tool: 'dependency-cruiser',
    targetFile: '.dependency-cruiser.cjs',
    format: 'cjs',
    mode: 'create',
    description: baseDescription,
    content: createContent,
  };
}

function mergeLsLintPatch(rootDir?: string): RulePatch {
  const defaultLs = {
    src: {
      '.dir': 'kebab-case',
      '.ts': 'kebab-case',
      '.tsx': 'kebab-case',
    },
  };
  const defaultIgnore = ['node_modules', 'dist', '.git'];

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
        if (!mergedIgnore.includes(entry)) {
          mergedIgnore.push(entry);
        }
      }
      doc.ignore = mergedIgnore;

      return {
        tool: 'ls-lint',
        targetFile: '.ls-lint.yml',
        format: 'yaml',
        mode: 'merge',
        description: 'Lock directory and filename conventions (merged with existing .ls-lint.yml).',
        content: YAML.stringify(doc),
      };
    }
  }

  return {
    tool: 'ls-lint',
    targetFile: '.ls-lint.yml',
    format: 'yaml',
    mode: 'create',
    description: 'Lock directory and filename conventions.',
    content: YAML.stringify({ ls: defaultLs, ignore: defaultIgnore }),
  };
}

export function generateTsLockRulesPatch(
  acceptedFindings: Finding[],
  rootDir?: string,
): RulePatch[] {
  const patches: RulePatch[] = [];
  const hasControlFlow = acceptedFindings.some((f) => f.pack === 'control-flow');
  const hasStructure = acceptedFindings.some((f) => f.pack === 'structure');

  if (hasControlFlow || acceptedFindings.length === 0) {
    patches.push(mergeEslintPatch(acceptedFindings, rootDir));
  }

  if (hasStructure || acceptedFindings.length === 0) {
    patches.push(mergeDepcruisePatch(acceptedFindings, rootDir));
    patches.push(mergeLsLintPatch(rootDir));
  }

  return patches;
}
