import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { applyRulePatches } from '@hygiene/core';
import {
  analyzeTsStructureSignals,
  applyTsDeterministicFix,
  generateTsLockRulesPatch,
  parseDepcruiseJson,
  parseEslintJson,
  parseKnipJson,
} from '../index.js';

describe('@hygiene/adapter-ts', () => {
  it('parses ESLint no-unnecessary-condition findings and ignores unrelated rules', () => {
    const rootDir = path.resolve('/repo');
    const json = JSON.stringify([
      {
        filePath: path.join(rootDir, 'src', 'billing.ts'),
        source: 'a'.repeat(30),
        messages: [
          {
            ruleId: '@typescript-eslint/no-unnecessary-condition',
            message: 'Unnecessary conditional, value is always truthy.',
            line: 14,
            endLine: 14,
            fix: { range: [10, 20], text: '' },
          },
          {
            ruleId: 'no-console',
            message: 'Unexpected console statement.',
            line: 20,
          },
        ],
      },
    ]);

    const findings = parseEslintJson(rootDir, json);
    expect(findings).toHaveLength(1);
    expect(findings[0]).toMatchObject({
      tier: 'A',
      proposedAction: 'DELETE',
      autofixable: true,
      targets: [{ filePath: 'src/billing.ts', startLine: 14, endLine: 14 }],
    });
  });

  it('accepts only an unambiguous optional-chain suggestion from typescript-eslint', () => {
    const root = path.resolve('/repo');
    const suggestion = { messageId: 'suggestRemoveOptionalChain', fix: { range: [1, 3], text: '.' } };
    const findings = parseEslintJson(root, JSON.stringify([{
      filePath: path.join(root, 'a.ts'), source: 's?.trim()',
      messages: [[suggestion], [suggestion, suggestion], [{ ...suggestion, messageId: 'other' }]]
        .map((suggestions) => ({
          message: 'redundant', ruleId: '@typescript-eslint/no-unnecessary-condition',
          messageId: 'neverOptionalChain', suggestions,
        })),
    }]));
    expect(findings.map((f) => f.autofixable)).toEqual([true, false, false]);
    expect(findings[0]?.fix?.edits).toEqual([{ start: 1, end: 3, text: '.' }]);
  });

  it('parses knip unused files and dependency-cruiser boundary/cycle violations', () => {
    const knipFindings = parseKnipJson(
      JSON.stringify({ files: ['src/legacy/unused-helper.ts'] }),
    );
    expect(knipFindings).toHaveLength(1);
    expect(knipFindings[0]?.ruleId).toBe('knip-unused-file');
    expect(knipFindings[0]?.targets[0]?.filePath).toBe('src/legacy/unused-helper.ts');

    const depFindings = parseDepcruiseJson(
      JSON.stringify({
        summary: {
          violations: [
            {
              from: 'src/orders/a.ts',
              to: 'src/billing/b.ts',
              rule: { name: 'no-circular' },
              cycle: [{ name: 'src/orders/a.ts' }, { name: 'src/billing/b.ts' }],
            },
          ],
        },
      }),
    );
    expect(depFindings).toHaveLength(1);
    expect(depFindings[0]?.proposedAction).toBe('ENCAPSULATE_BOUNDARY');
    expect(depFindings[0]?.evidence.staticSignals).toContain(
      'circular-dependency-length:2',
    );
  });

  it('applies deterministic RENAME_TO_DOMAIN moves and rewrites sibling imports losslessly', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hygiene-rename-'));
    try {
      const srcDir = path.join(tmpDir, 'src');
      fs.mkdirSync(srcDir, { recursive: true });
      fs.writeFileSync(
        path.join(tmpDir, 'tsconfig.json'),
        JSON.stringify({
          compilerOptions: {
            target: 'ES2022',
            module: 'NodeNext',
            moduleResolution: 'NodeNext',
          },
        }),
        'utf8',
      );
      fs.writeFileSync(
        path.join(srcDir, 'misc.ts'),
        `export function formatInvoice() { return 'INV-1'; }\n`,
        'utf8',
      );
      fs.writeFileSync(
        path.join(srcDir, 'consumer.ts'),
        `import { formatInvoice } from './misc.js';\nexport const out = formatInvoice();\n`,
        'utf8',
      );

      const res = await applyTsDeterministicFix(tmpDir, [
        {
          id: 'rename-1',
          language: 'typescript',
          pack: 'structure',
          scope: 'file',
          ruleId: 'ls-lint-naming',
          targets: [
            { filePath: 'src/misc.ts' },
            { filePath: 'src/invoice-formatter.ts' },
          ],
          evidence: { staticSignals: ['ls-lint'] },
          tier: 'A',
          proposedAction: 'RENAME_TO_DOMAIN',
          confidence: 'high',
          autofixable: true,
        },
      ]);

      expect(res.appliedIds).toEqual(['rename-1']);
      expect(fs.existsSync(path.join(srcDir, 'misc.ts'))).toBe(false);
      expect(fs.existsSync(path.join(srcDir, 'invoice-formatter.ts'))).toBe(true);
      const consumerText = fs.readFileSync(path.join(srcDir, 'consumer.ts'), 'utf8');
      expect(consumerText).not.toContain('./misc');
      expect(consumerText).toMatch(/['"]\.\/invoice-formatter(\.js)?['"]/);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('applies deterministic DELETE on dead symbols and removes unused imports', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hygiene-delete-'));
    try {
      const srcDir = path.join(tmpDir, 'src');
      fs.mkdirSync(srcDir, { recursive: true });
      fs.writeFileSync(
        path.join(srcDir, 'dep.ts'),
        `export const LEGACY_FLAG = true;\nexport const ACTIVE_FLAG = true;\n`,
        'utf8',
      );
      fs.writeFileSync(
        path.join(srcDir, 'service.ts'),
        `import { LEGACY_FLAG, ACTIVE_FLAG } from './dep.js';

export function deadLegacyFn() {
  return LEGACY_FLAG;
}

export function activeFn() {
  return ACTIVE_FLAG;
}
`,
        'utf8',
      );

      const res = await applyTsDeterministicFix(tmpDir, [
        {
          id: 'del-1',
          language: 'typescript',
          pack: 'control-flow',
          scope: 'ast-node',
          ruleId: 'dead-symbol',
          targets: [{ filePath: 'src/service.ts', symbol: 'deadLegacyFn' }],
          evidence: { staticSignals: ['knip-unused-export'] },
          tier: 'A',
          proposedAction: 'DELETE',
          confidence: 'high',
          autofixable: true,
        },
      ]);

      expect(res.appliedIds).toEqual(['del-1']);
      const updated = fs.readFileSync(path.join(srcDir, 'service.ts'), 'utf8');
      expect(updated).not.toContain('deadLegacyFn');
      expect(updated).not.toContain('LEGACY_FLAG');
      expect(updated).toContain('activeFn');
      expect(updated).toContain('ACTIVE_FLAG');
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('includes actionable component-groups in SPLIT_BY_COHESION findings', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hygiene-groups-'));
    try {
      const srcDir = path.join(tmpDir, 'src');
      fs.mkdirSync(srcDir, { recursive: true });
      fs.writeFileSync(
        path.join(srcDir, 'god.ts'),
        `export function alphaOne() { return alphaTwo(); }
export function alphaTwo() { return 1; }
export function betaOne() { return betaTwo(); }
export function betaTwo() { return 2; }
export function gammaOne() { return gammaTwo(); }
export function gammaTwo() { return 3; }
`,
        'utf8',
      );

      const res = await analyzeTsStructureSignals(tmpDir, ['src']);
      expect(res.findings).toHaveLength(1);
      expect(res.findings[0]?.proposedAction).toBe('SPLIT_BY_COHESION');
      expect(res.findings[0]?.evidence.staticSignals).toContain(
        'component-groups:alphaOne+alphaTwo|betaOne+betaTwo|gammaOne+gammaTwo',
      );
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('incrementally merges lock-rules configs idempotently and falls back to sidecar on custom syntax', () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hygiene-lock-merge-'));
    try {
      fs.writeFileSync(
        path.join(tmpDir, '.ls-lint.yml'),
        `ls:
  src:
    .dir: camelCase
ignore:
  - build
`,
        'utf8',
      );
      fs.writeFileSync(
        path.join(tmpDir, 'eslint.config.mjs'),
        `export default [
  { rules: { 'no-console': 'warn' } },
];
`,
        'utf8',
      );
      fs.writeFileSync(
        path.join(tmpDir, '.dependency-cruiser.cjs'),
        `module.exports = {
  forbidden: [
    { name: 'custom-existing', from: {}, to: {} },
  ],
};
`,
        'utf8',
      );

      const findings = [
        {
          id: 'cf-1',
          language: 'typescript',
          pack: 'control-flow' as const,
          scope: 'ast-node' as const,
          ruleId: 'ts-silent-catch',
          targets: [{ filePath: 'src/a.ts', startLine: 5 }],
          evidence: { staticSignals: ['empty-catch'] },
          proposedAction: 'PROPAGATE_ERROR',
          confidence: 'high' as const,
          autofixable: false,
        },
        {
          id: 'st-1',
          language: 'typescript',
          pack: 'structure' as const,
          scope: 'file' as const,
          ruleId: 'ts-dumping-ground-file',
          targets: [{ filePath: 'src/utils.ts' }],
          evidence: { staticSignals: ['dumping-ground'] },
          proposedAction: 'DISSOLVE_DUMPING_GROUND',
          confidence: 'high' as const,
          autofixable: false,
        },
      ];

      // First pass: merge into existing files
      const patches1 = generateTsLockRulesPatch(findings, tmpDir);
      expect(patches1.every((p) => p.mode === 'merge')).toBe(true);
      applyRulePatches(tmpDir, patches1);

      const lsLint1 = fs.readFileSync(path.join(tmpDir, '.ls-lint.yml'), 'utf8');
      expect(lsLint1).toContain('.dir: camelCase'); // user value preserved
      expect(lsLint1).toContain('.ts: kebab-case'); // missing default filled
      expect(lsLint1).toContain('- build'); // existing ignore preserved
      expect(lsLint1).toContain('- node_modules');

      const eslint1 = fs.readFileSync(path.join(tmpDir, 'eslint.config.mjs'), 'utf8');
      expect(eslint1).toContain("'no-console': 'warn'");
      expect(eslint1).toContain("'no-empty': 'error'");
      expect(eslint1).toContain('// hygiene:managed:start');

      const dep1 = fs.readFileSync(path.join(tmpDir, '.dependency-cruiser.cjs'), 'utf8');
      expect(dep1).toContain("name: 'custom-existing'");
      expect(dep1).toContain("name: 'no-dumping-ground-files'");

      // Second pass: idempotent replacement without duplicating blocks
      const patches2 = generateTsLockRulesPatch(findings, tmpDir);
      applyRulePatches(tmpDir, patches2);
      const eslint2 = fs.readFileSync(path.join(tmpDir, 'eslint.config.mjs'), 'utf8');
      expect(eslint2).toBe(eslint1);
      const dep2 = fs.readFileSync(path.join(tmpDir, '.dependency-cruiser.cjs'), 'utf8');
      expect(dep2).toBe(dep1);

      // Sidecar fallback when eslint.config.mjs uses custom non-array export
      fs.writeFileSync(
        path.join(tmpDir, 'eslint.config.mjs'),
        `export default defineCustomConfig({});\n`,
        'utf8',
      );
      const sidecarPatches = generateTsLockRulesPatch([findings[0]!], tmpDir);
      expect(sidecarPatches).toHaveLength(1);
      expect(sidecarPatches[0]).toMatchObject({
        targetFile: 'eslint.hygiene.config.mjs',
        mode: 'create',
      });
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('applies only the approved ESLint edit and skips stale or missing edits', async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'fix-'));
    const file = path.join(root, 'a.ts');
    try {
      const source = 'a?.x; b?.x;';
      fs.writeFileSync(file, source);
      const findings = parseEslintJson(root, JSON.stringify([{
        filePath: file,
        messages: [1, 7].map((offset) => ({
          ruleId: '@typescript-eslint/no-unnecessary-condition', line: 1, message: 'redundant',
          fix: { range: [offset, offset + 1], text: '' },
        })),
      }]));
      expect(findings[0]!.id).not.toBe(findings[1]!.id);
      const result = await applyTsDeterministicFix(root, [findings[1]!]);
      expect(result).toMatchObject({ appliedIds: [findings[1]!.id], modifiedFiles: ['a.ts'] });
      expect(fs.readFileSync(file, 'utf8')).toBe('a?.x; b.x;');
      const stale = await applyTsDeterministicFix(root, [
        findings[0]!, { ...findings[1]!, fix: undefined },
      ]);
      expect(stale.appliedIds).toEqual([]);
      expect(stale.skippedIds).toHaveLength(2);
      expect(stale.modifiedFiles).toEqual([]);
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });
});
