import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, expect, it } from 'vitest';
import {
  attachRuntimeStats,
  collectTargetFiles,
  parseCoChangeLog,
  parseRuntimeStats,
  runAstGrepRules,
  scanLegacySunsetTags,
} from '../index.js';

describe('@hygiene/shared-analyzers', () => {
  it('skips linked directories during recursive workspace scans', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'hygiene-links-'));
    try {
      const src = path.join(dir, 'src');
      fs.mkdirSync(src);
      fs.writeFileSync(path.join(src, 'inside.ts'), '');
      fs.writeFileSync(path.join(dir, 'outside.ts'), '');
      fs.symlinkSync(dir, path.join(src, 'loop'), 'junction');
      expect(collectTargetFiles(dir, ['src'], ['.ts'])).toEqual([path.join(src, 'inside.ts')]);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });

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

  it('parses V8 coverage JSON and extracts line and symbol zero hits', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hygiene-v8-'));
    try {
      const srcDir = path.join(tmpDir, 'src');
      fs.mkdirSync(srcDir, { recursive: true });
      const filePath = path.join(srcDir, 'calc.ts');
      const code = [
        'export function deadCompat() {',
        '  return 1;',
        '}',
        'export function liveFn() {',
        '  return 2;',
        '}',
        '',
      ].join('\n');
      fs.writeFileSync(filePath, code, 'utf8');

      const line4Offset = code.indexOf('export function liveFn');
      const v8Json = {
        result: [
          {
            url: 'node:internal/bootstrap/realm',
            functions: [{ functionName: 'ignored', ranges: [{ startOffset: 0, endOffset: 10, count: 1 }] }],
          },
          {
            url: pathToFileURL(filePath).href,
            functions: [
              {
                functionName: 'deadCompat',
                ranges: [{ startOffset: 0, endOffset: line4Offset - 1, count: 0 }],
              },
              {
                functionName: 'liveFn',
                ranges: [{ startOffset: line4Offset, endOffset: code.length, count: 12 }],
              },
            ],
          },
        ],
      };

      const stats = parseRuntimeStats(v8Json, tmpDir);
      expect(stats['src/calc.ts#deadCompat']).toBe(0);
      expect(stats['src/calc.ts:1']).toBe(0);
      expect(stats['src/calc.ts#liveFn']).toBe(12);
      expect(stats['src/calc.ts:4']).toBe(12);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('parses Istanbul/Vitest coverage JSON and retains positive evidence on a mixed branch line', () => {
    const tmpDir = path.resolve('/repo');
    const istanbulJson = {
      [path.join(tmpDir, 'src', 'auth.ts')]: {
        path: path.join(tmpDir, 'src', 'auth.ts'),
        statementMap: {
          '0': { start: { line: 10 } },
        },
        s: { '0': 5 },
        branchMap: {
          '0': {
            loc: { start: { line: 10 } },
            locations: [{ start: { line: 10 } }, { start: { line: 10 } }],
          },
        },
        b: { '0': [5, 0] },
        fnMap: {
          '0': { name: 'verifyLegacyToken', decl: { start: { line: 8 } } },
        },
        f: { '0': 5 },
      },
    };

    const stats = parseRuntimeStats(istanbulJson, tmpDir);
    expect(stats['src/auth.ts#verifyLegacyToken']).toBe(5);
    expect(stats['src/auth.ts:8']).toBe(5);
    expect(stats['src/auth.ts:10']).toBe(5);
  });

  it('distinguishes missing APM counters from explicit zero', () => {
    const stats = parseRuntimeStats([
      { filePath: 'a.ts', line: 1 },
      { filePath: 'a.ts', line: 2, count: 0 },
    ]);
    expect(stats).toEqual({ 'a.ts:2': 0 });
    const findings = attachRuntimeStats([1, 2].map((line) => ({
      id: String(line), language: 'typescript', pack: 'control-flow', scope: 'ast-node',
      ruleId: 'legacy', targets: [{ filePath: 'a.ts', startLine: line }],
      evidence: { staticSignals: [] }, tier: 'B', proposedAction: 'OBSERVE_FIRST',
      confidence: 'medium', autofixable: false,
    })), stats);
    expect(findings[0]).toMatchObject({ tier: 'B', proposedAction: 'OBSERVE_FIRST' });
    expect(findings[1]).toMatchObject({ tier: 'A', proposedAction: 'DELETE' });
  });

  it('counts independent commits in coupling denominators', () => {
    const log = '---COMMIT---\na\nb\n'.repeat(3) + '---COMMIT---\na\n---COMMIT---\nb\n'.repeat(7);
    expect(parseCoChangeLog(log, { minScore: 0 })[0]).toMatchObject({
      totalCommitsA: 10, totalCommitsB: 10, coChangeScore: 0.3,
    });
    expect(parseCoChangeLog(log)).toEqual([]);
  });

  it('promotes QUARANTINE_ACL with 0 APM hits to Tier A DELETE and protects active overdue tags', () => {
    const apmStats = parseRuntimeStats({
      entries: [
        { filePath: 'src/adapters/legacy/v1.ts', line: 15, hits30d: 0 },
        { filePath: 'src/adapters/legacy/v2.ts', line: 22, count: 42 },
      ],
    });

    const updated = attachRuntimeStats(
      [
        {
          id: 'acl-1',
          language: 'typescript',
          pack: 'control-flow',
          scope: 'ast-node',
          ruleId: 'ts-legacy-compat-branch',
          targets: [{ filePath: 'src/adapters/legacy/v1.ts', startLine: 15 }],
          evidence: { staticSignals: ['quarantined'] },
          tier: 'B',
          proposedAction: 'QUARANTINE_ACL',
          confidence: 'medium',
          autofixable: false,
        },
        {
          id: 'sunset-overdue-live',
          language: 'typescript',
          pack: 'control-flow',
          scope: 'ast-node',
          ruleId: 'legacy-sunset-expired',
          targets: [{ filePath: 'src/adapters/legacy/v2.ts', startLine: 22 }],
          evidence: { staticSignals: ['legacy-sunset-expired', 'legacy-sunset-overdue'] },
          tier: 'A',
          proposedAction: 'DELETE',
          confidence: 'high',
          autofixable: false,
        },
      ],
      apmStats,
    );

    expect(updated[0]).toMatchObject({
      tier: 'A',
      proposedAction: 'DELETE',
      confidence: 'high',
    });
    expect(updated[0]?.evidence.staticSignals).toContain(
      'runtime-zero-hits-promoted-to-delete',
    );

    expect(updated[1]).toMatchObject({
      tier: 'B',
      proposedAction: 'QUARANTINE_ACL',
    });
    expect(updated[1]?.evidence.staticSignals).toContain('runtime-still-active');
    expect(updated[1]?.evidence.staticSignals).toContain('runtime-30d-hits:42');
  });

  it('scans @legacy-until sunset tags across future, grace, overdue, and untagged ACL files', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hygiene-acl-'));
    try {
      const aclDir = path.join(tmpDir, 'src', 'adapters', 'legacy');
      const coreDir = path.join(tmpDir, 'src', 'orders');
      fs.mkdirSync(aclDir, { recursive: true });
      fs.mkdirSync(coreDir, { recursive: true });

      fs.writeFileSync(
        path.join(aclDir, 'future.ts'),
        `// @legacy-until 2026-12-31 PAY-100\nexport const a = 1;\n`,
        'utf8',
      );
      fs.writeFileSync(
        path.join(aclDir, 'grace.ts'),
        `// @legacy-until 2026-06-01 (PAY-101)\nexport const b = 2;\n`,
        'utf8',
      );
      fs.writeFileSync(
        path.join(aclDir, 'overdue.ts'),
        `// @legacy-until 2026-01-15 #PAY-102\nexport const c = 3;\n`,
        'utf8',
      );
      fs.writeFileSync(
        path.join(aclDir, 'untagged.ts'),
        `export function normalizeLegacyPayload() { return {}; }\n`,
        'utf8',
      );
      fs.writeFileSync(
        path.join(aclDir, 'index.ts'),
        `export * from './future.js';\n`,
        'utf8',
      );
      fs.writeFileSync(
        path.join(coreDir, 'calc.ts'),
        `export const ok = true;\n`,
        'utf8',
      );

      const findings = scanLegacySunsetTags({
        rootDir: tmpDir,
        legacyAclDir: 'src/adapters/legacy',
        sunsetGraceDays: 30,
        extensions: ['.ts'],
        languageName: 'typescript',
        now: new Date('2026-06-15T00:00:00Z'),
      });

      expect(findings).toHaveLength(3);

      const grace = findings.find((f) => f.targets[0]?.filePath.endsWith('grace.ts'));
      expect(grace).toMatchObject({
        ruleId: 'legacy-sunset-expired',
        tier: 'B',
        proposedAction: 'OBSERVE_FIRST',
      });
      expect(grace?.evidence.staticSignals).toContain('ticket:PAY-101');

      const overdue = findings.find((f) => f.targets[0]?.filePath.endsWith('overdue.ts'));
      expect(overdue).toMatchObject({
        ruleId: 'legacy-sunset-expired',
        tier: 'A',
        proposedAction: 'DELETE',
        confidence: 'high',
      });
      expect(overdue?.evidence.staticSignals).toContain('legacy-sunset-overdue');
      expect(overdue?.evidence.staticSignals).toContain('ticket:PAY-102');

      const untagged = findings.find((f) => f.targets[0]?.filePath.endsWith('untagged.ts'));
      expect(untagged).toMatchObject({
        ruleId: 'legacy-acl-missing-sunset',
        scope: 'file',
        tier: 'B',
        proposedAction: 'QUARANTINE_ACL',
      });
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('runs ast-grep YAML rules on Python and Go files via @ast-grep/cli', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hygiene-sg-multilang-'));
    try {
      const pyRulesDir = path.join(tmpDir, 'rules-py');
      const goRulesDir = path.join(tmpDir, 'rules-go');
      const srcDir = path.join(tmpDir, 'src');
      fs.mkdirSync(pyRulesDir, { recursive: true });
      fs.mkdirSync(goRulesDir, { recursive: true });
      fs.mkdirSync(srcDir, { recursive: true });

      fs.writeFileSync(
        path.join(pyRulesDir, 'or-fallback.yml'),
        `id: py-or-fallback
language: python
severity: warning
message: Truthiness fallback
metadata:
  pack: control-flow
  proposedAction: OBSERVE_FIRST
  tier: B
rule:
  pattern: "$A or []"
`,
        'utf8',
      );

      fs.writeFileSync(
        path.join(goRulesDir, 'env-probe.yml'),
        `id: go-env
language: go
severity: info
message: Env probe
metadata:
  pack: control-flow
  proposedAction: HOIST_TO_BOUNDARY
  tier: B
rule:
  kind: call_expression
  regex: "^os\\\\.Getenv\\\\("
`,
        'utf8',
      );

      fs.writeFileSync(
        path.join(srcDir, 'service.py'),
        `def load_items(items):\n    return items or []\n`,
        'utf8',
      );
      fs.writeFileSync(
        path.join(srcDir, 'service.go'),
        `package service\nimport "os"\nfunc Mode() string {\n\treturn os.Getenv("MODE")\n}\n`,
        'utf8',
      );

      const pyRes = runAstGrepRules({
        rootDir: tmpDir,
        paths: ['src'],
        rulesDir: pyRulesDir,
        pack: 'control-flow',
        extensions: ['.py'],
        languageName: 'python',
      });
      expect(pyRes.warnings).toEqual([]);
      expect(pyRes.findings).toHaveLength(1);
      expect(pyRes.findings[0]).toMatchObject({
        language: 'python',
        ruleId: 'py-or-fallback',
        targets: [{ filePath: 'src/service.py', startLine: 2, symbol: 'load_items' }],
      });

      const goRes = runAstGrepRules({
        rootDir: tmpDir,
        paths: ['src'],
        rulesDir: goRulesDir,
        pack: 'control-flow',
        extensions: ['.go'],
        languageName: 'go',
      });
      expect(goRes.warnings).toEqual([]);
      expect(goRes.findings).toHaveLength(1);
      expect(goRes.findings[0]).toMatchObject({
        language: 'go',
        ruleId: 'go-env',
        targets: [{ filePath: 'src/service.go', startLine: 4, symbol: 'Mode' }],
      });
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
