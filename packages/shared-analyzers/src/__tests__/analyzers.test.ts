import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  attachRuntimeStats,
  parseCoChangeLog,
  runAstGrepRules,
} from '../index.js';

describe('@hygiene/shared-analyzers', () => {
  it('runs ast-grep YAML rules on TypeScript source files', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hygiene-sg-'));
    try {
      const rulesDir = path.join(tmpDir, 'rules');
      const srcDir = path.join(tmpDir, 'src');
      fs.mkdirSync(rulesDir, { recursive: true });
      fs.mkdirSync(srcDir, { recursive: true });

      fs.writeFileSync(
        path.join(rulesDir, 'nullish.yml'),
        `id: test-nullish
language: typescript
message: Nullish fallback detected
metadata:
  pack: control-flow
  proposedAction: OBSERVE_FIRST
  tier: B
rule:
  pattern: "$A ?? $B"
`,
        'utf8',
      );

      fs.writeFileSync(
        path.join(srcDir, 'sample.ts'),
        `export function getPort(env?: { PORT?: number }) {
  return env?.PORT ?? 3000;
}
`,
        'utf8',
      );

      const res = runAstGrepRules({
        rootDir: tmpDir,
        paths: ['src'],
        rulesDir,
        pack: 'control-flow',
        extensions: ['.ts'],
        languageName: 'typescript',
      });

      expect(res.warnings).toEqual([]);
      expect(res.findings).toHaveLength(1);
      expect(res.findings[0]?.targets[0]?.filePath).toBe('src/sample.ts');
      expect(res.findings[0]?.targets[0]?.startLine).toBe(2);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('computes temporal co-change scores from git log output', () => {
    const log = [
      '---COMMIT---',
      'src/orders/calc.ts',
      'src/billing/invoice.ts',
      '---COMMIT---',
      'src/orders/calc.ts',
      'src/billing/invoice.ts',
      '---COMMIT---',
      'src/orders/calc.ts',
      'src/billing/invoice.ts',
      '---COMMIT---',
      'src/orders/calc.ts',
      'src/other/unrelated.ts',
    ].join('\n');

    const pairs = parseCoChangeLog(log, { minSharedCommits: 3, minScore: 0.5 });
    expect(pairs).toHaveLength(1);
    expect(pairs[0]).toMatchObject({
      fileA: 'src/billing/invoice.ts',
      fileB: 'src/orders/calc.ts',
      sharedCommits: 3,
      coChangeScore: 1,
      sameDirectory: false,
    });
  });

  it('upgrades OBSERVE_FIRST with 0 runtime hits to Tier A DELETE', () => {
    const updated = attachRuntimeStats(
      [
        {
          id: 'f1',
          language: 'typescript',
          pack: 'control-flow',
          scope: 'ast-node',
          ruleId: 'legacy-branch',
          targets: [{ filePath: 'src/legacy.ts', startLine: 12 }],
          evidence: { staticSignals: ['legacy'] },
          tier: 'B',
          proposedAction: 'OBSERVE_FIRST',
          confidence: 'medium',
          autofixable: false,
        },
      ],
      { 'src/legacy.ts:12': 0 },
    );

    expect(updated[0]?.evidence.runtimeHits30d).toBe(0);
    expect(updated[0]?.tier).toBe('A');
    expect(updated[0]?.proposedAction).toBe('DELETE');
  });
});
