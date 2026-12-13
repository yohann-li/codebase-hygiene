import { describe, expect, it } from 'vitest';
import { DEFAULT_HYGIENE_CONFIG } from '@hygiene/core';
import { verifyChanges } from '../index.js';

describe('@hygiene/verifier', () => {
  it('passes when scope and metric deltas are valid', async () => {
    const res = await verifyChanges({
      rootDir: process.cwd(),
      config: DEFAULT_HYGIENE_CONFIG,
      changedFiles: ['src/a.ts'],
      approvedFiles: ['src/a.ts'],
      baselineMetrics: { findingsCount: 10, dependencyViolations: 2 },
      currentMetrics: { findingsCount: 7, dependencyViolations: 1 },
      skipCommands: true,
    });

    expect(res.status).toBe('PASS');
    expect(res.metricDelta?.findingsDelta).toBe(-3);
  });

  it('rejects unapproved file edits, maxFilesPerPr overflow, and metric regressions', async () => {
    const config = {
      ...DEFAULT_HYGIENE_CONFIG,
      guardrails: {
        ...DEFAULT_HYGIENE_CONFIG.guardrails,
        maxFilesPerPr: 2,
      },
    };

    const res = await verifyChanges({
      rootDir: process.cwd(),
      config,
      changedFiles: ['src/a.ts', 'src/b.ts', 'src/unapproved.ts'],
      approvedFiles: ['src/a.ts', 'src/b.ts'],
      baselineMetrics: { findingsCount: 5 },
      currentMetrics: { findingsCount: 8 },
      skipCommands: true,
    });

    expect(res.status).toBe('REJECT');
    expect(res.reasons).toHaveLength(3);
  });

  it('executes verification commands cleanly', async () => {
    const config = {
      ...DEFAULT_HYGIENE_CONFIG,
      verification: {
        typecheckCmd: 'node -e "process.exit(0)"',
        testCmd: 'node -e "process.exit(0)"',
      },
    };

    const res = await verifyChanges({
      rootDir: process.cwd(),
      config,
    });

    expect(res.status).toBe('PASS');
    expect(res.checks).toHaveLength(2);
    expect(res.checks.every((c) => c.passed)).toBe(true);
  });
});
