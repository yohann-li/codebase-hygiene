import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { DEFAULT_HYGIENE_CONFIG } from '@hygiene/core';
import { createTypeScriptAdapter } from '@hygiene/adapter-ts';
import { scanControlFlowPack } from '../index.js';

describe('@hygiene/pack-control-flow', () => {
  it('scans TS fixtures for legacy branches, nested ternary, silent catch, fallback, and 3-file axis clustering', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hygiene-cf-'));
    try {
      const srcDir = path.join(tmpDir, 'src');
      fs.mkdirSync(srcDir, { recursive: true });

      fs.writeFileSync(
        path.join(srcDir, 'a.ts'),
        `export function price(channel: string, opts?: { discount?: number }) {
  if (channel === 'legacy_v1') {
    return 0;
  }
  const counts = new Map<string, number>();
  const hits = counts.get('k') ?? 0;
  const rate = opts?.discount ?? 0.1;
  switch (channel) {
    case 'web':
      return rate + hits;
    default:
      return 0;
  }
}
`,
        'utf8',
      );

      fs.writeFileSync(
        path.join(srcDir, 'b.ts'),
        `export function badge(channel: string, a: boolean, b: boolean) {
  const label = a ? 'A' : (b ? 'B' : 'C');
  try {
    return label;
  } catch (err) {}
  switch (channel) {
    case 'web':
      return 'W';
    default:
      return 'D';
  }
}
`,
        'utf8',
      );

      fs.writeFileSync(
        path.join(srcDir, 'c.ts'),
        `export function route(channel: string) {
  switch (channel) {
    case 'web':
      return '/web';
    default:
      return '/';
  }
}
`,
        'utf8',
      );

      const adapter = createTypeScriptAdapter({
        rootDir: tmpDir,
        enableExternalClis: false,
      });

      const report = await scanControlFlowPack({
        rootDir: tmpDir,
        paths: ['src'],
        config: DEFAULT_HYGIENE_CONFIG,
        adapters: [adapter],
        enrichGitBlame: false,
      });

      const ruleIds = new Set(report.findings.map((f) => f.ruleId));
      expect(ruleIds.has('ts-legacy-compat-branch')).toBe(true);
      expect(ruleIds.has('ts-nullish-fallback-default')).toBe(true);
      expect(ruleIds.has('ts-nested-ternary')).toBe(true);
      expect(ruleIds.has('ts-silent-catch')).toBe(true);
      expect(ruleIds.has('cross-file-discriminant-axis')).toBe(true);

      // Idiomatic map.get('k') ?? 0 must NOT be flagged as nullish fallback noise
      const fallbackFindings = report.findings.filter(
        (f) => f.ruleId === 'ts-nullish-fallback-default',
      );
      expect(fallbackFindings).toHaveLength(1);
      expect(fallbackFindings[0]?.targets[0]?.symbol).toBe('price');

      const poly = report.findings.find(
        (f) => f.ruleId === 'cross-file-discriminant-axis',
      );
      expect(poly?.proposedAction).toBe('CONSOLIDATE_POLY');
      expect(poly?.targets).toHaveLength(3);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('traces upstream callers and marks entry-boundary fallbacks as HOIST_TO_BOUNDARY', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hygiene-cf-caller-'));
    try {
      const apiDir = path.join(tmpDir, 'src', 'api');
      const billingDir = path.join(tmpDir, 'src', 'billing');
      fs.mkdirSync(apiDir, { recursive: true });
      fs.mkdirSync(billingDir, { recursive: true });

      fs.writeFileSync(
        path.join(billingDir, 'price.ts'),
        `export function calculatePrice(user?: { tier?: string }) {
  const tier = user?.tier ?? 'free';
  return tier === 'pro' ? 100 : 0;
}
`,
        'utf8',
      );

      fs.writeFileSync(
        path.join(apiDir, 'checkout.ts'),
        `import { calculatePrice } from '../billing/price.js';

export function handleCheckout(body: { user?: { tier?: string } }) {
  return calculatePrice(body.user);
}
`,
        'utf8',
      );

      const adapter = createTypeScriptAdapter({
        rootDir: tmpDir,
        enableExternalClis: false,
      });

      const report = await scanControlFlowPack({
        rootDir: tmpDir,
        paths: ['src'],
        config: DEFAULT_HYGIENE_CONFIG,
        adapters: [adapter],
        enrichGitBlame: false,
      });

      const fallbackFinding = report.findings.find(
        (f) => f.ruleId === 'ts-nullish-fallback-default',
      );
      expect(fallbackFinding).toBeDefined();
      expect(fallbackFinding?.targets[0]?.symbol).toBe('calculatePrice');
      expect(fallbackFinding?.proposedAction).toBe('HOIST_TO_BOUNDARY');
      expect(fallbackFinding?.evidence.staticSignals).toContain(
        'upstream-caller-is-entry-boundary',
      );
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });
});
