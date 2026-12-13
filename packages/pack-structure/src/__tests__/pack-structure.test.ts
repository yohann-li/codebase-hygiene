import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { DEFAULT_HYGIENE_CONFIG } from '@hygiene/core';
import { createTypeScriptAdapter } from '@hygiene/adapter-ts';
import { scanStructurePack } from '../index.js';

describe('@hygiene/pack-structure', () => {
  it('detects dumping-ground utils, disconnected cohesion god files, and deep relative imports', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hygiene-str-'));
    try {
      const nestedDir = path.join(tmpDir, 'src', 'orders', 'internal');
      const billingDir = path.join(tmpDir, 'src', 'billing');
      fs.mkdirSync(nestedDir, { recursive: true });
      fs.mkdirSync(billingDir, { recursive: true });

      fs.writeFileSync(
        path.join(tmpDir, 'src', 'utils.ts'),
        `export function fnA() { return 1; }
export function fnB() { return 2; }
export function fnC() { return 3; }
export function fnD() { return 4; }
export function fnE() { return 5; }
`,
        'utf8',
      );

      fs.writeFileSync(
        path.join(billingDir, 'god.ts'),
        `export function taxA() { return 1; }
export function taxB() { return 2; }
export function taxC() { return 3; }
export function mailA() { return 'a'; }
export function mailB() { return 'b'; }
export function mailC() { return 'c'; }
`,
        'utf8',
      );

      fs.writeFileSync(
        path.join(nestedDir, 'tax.ts'),
        `export const TAX_RATE = 0.08;\n`,
        'utf8',
      );

      fs.writeFileSync(
        path.join(billingDir, 'invoice.ts'),
        `import { TAX_RATE } from '../../orders/internal/tax';
export function compute(amount: number) { return amount * TAX_RATE; }
`,
        'utf8',
      );

      const adapter = createTypeScriptAdapter({
        rootDir: tmpDir,
        enableExternalClis: false,
      });

      const report = await scanStructurePack({
        rootDir: tmpDir,
        paths: ['src'],
        config: DEFAULT_HYGIENE_CONFIG,
        adapters: [adapter],
      });

      const actions = new Set(report.findings.map((f) => f.proposedAction));
      expect(actions.has('DISSOLVE_DUMPING_GROUND')).toBe(true);
      expect(actions.has('SPLIT_BY_COHESION')).toBe(true);
      expect(actions.has('ENCAPSULATE_BOUNDARY')).toBe(true);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
