import type { Finding, RulePatch } from '@hygiene/core';

export function generateTsLockRulesPatch(acceptedFindings: Finding[]): RulePatch[] {
  const patches: RulePatch[] = [];
  const hasControlFlow = acceptedFindings.some((f) => f.pack === 'control-flow');
  const hasStructure = acceptedFindings.some((f) => f.pack === 'structure');

  if (hasControlFlow || acceptedFindings.length === 0) {
    patches.push({
      tool: 'typescript-eslint',
      targetFile: 'eslint.config.mjs',
      format: 'js',
      description:
        'Lock control-flow hygiene: disallow unnecessary conditions, cap cyclomatic complexity and nesting depth.',
      content: `import tseslint from 'typescript-eslint';

export default tseslint.config({
  rules: {
    '@typescript-eslint/no-unnecessary-condition': 'error',
    complexity: ['warn', { max: 12 }],
    'max-depth': ['warn', 3],
  },
});
`,
    });
  }

  if (hasStructure || acceptedFindings.length === 0) {
    patches.push({
      tool: 'dependency-cruiser',
      targetFile: '.dependency-cruiser.cjs',
      format: 'cjs',
      description:
        'Lock module boundaries: forbid circular dependencies and cross-module internal penetration.',
      content: `/** @type {import('dependency-cruiser').IConfiguration} */
module.exports = {
  forbidden: [
    {
      name: 'no-circular',
      severity: 'error',
      from: {},
      to: { circular: true },
    },
    {
      name: 'no-internal-penetration',
      severity: 'error',
      from: { path: '^src/([^/]+)/' },
      to: {
        path: '^src/([^/]+)/internal/',
        pathNot: '^src/$1/',
      },
    },
  ],
};
`,
    });

    patches.push({
      tool: 'ls-lint',
      targetFile: '.ls-lint.yml',
      format: 'yaml',
      description: 'Lock directory and filename conventions.',
      content: `ls:
  src:
    .dir: kebab-case
    .ts: kebab-case
    .tsx: kebab-case

ignore:
  - node_modules
  - dist
  - .git
`,
    });
  }

  return patches;
}
