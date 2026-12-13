import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  applyTsDeterministicFix,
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
});
