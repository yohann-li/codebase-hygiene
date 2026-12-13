import { defineConfig } from '@hygiene/core';

export default defineConfig({
  languages: ['typescript'],
  architecture: {
    style: 'feature-sliced',
    sharedThreshold: 3,
    legacyAclDir: 'src/adapters/legacy',
    entryBoundaries: ['src/api/**', 'src/db/**', 'src/env.ts'],
  },
  baseline: {
    browserslistOrEngines: 'node >= 20',
    minAppVersion: '4.2.0',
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
