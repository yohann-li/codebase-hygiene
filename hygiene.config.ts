import { defineConfig } from '@hygiene/core';

export default defineConfig({
  languages: ['typescript'],
  architecture: {
    style: 'feature-sliced',
    sharedThreshold: 3,
    legacyAclDir: 'packages/adapters/legacy',
    entryBoundaries: ['apps/cli/src/**', 'apps/mcp-server/src/**'],
  },
  baseline: {
    browserslistOrEngines: 'node >= 22',
    minAppVersion: '0.1.0',
    sunsetGraceDays: 30,
  },
  guardrails: {
    ruleOfThree: true,
    forbidLineCountOnlySplit: true,
    maxFilesPerPr: 15,
    strictScopeOnly: true,
  },
  verification: {
    typecheckCmd: 'pnpm typecheck',
    testCmd: 'pnpm test',
  },
});
