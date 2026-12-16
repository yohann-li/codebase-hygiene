import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  arbitrateFindings,
  CONTROL_FLOW_ACTIONS,
  ControlFlowActionSchema,
  DEFAULT_HYGIENE_CONFIG,
  FindingSchema,
  loadHygieneConfig,
  renderJsonReport,
  renderMarkdownReport,
  STRUCTURE_ACTIONS,
  StructureActionSchema,
  summarizeFindings,
  type Finding,
} from '../index.js';

describe('@hygiene/core', () => {
  it('validates all 9 control-flow actions and 6 structure actions', () => {
    expect(CONTROL_FLOW_ACTIONS).toHaveLength(9);
    expect(STRUCTURE_ACTIONS).toHaveLength(6);

    for (const action of CONTROL_FLOW_ACTIONS) {
      expect(ControlFlowActionSchema.parse(action)).toBe(action);
    }
    for (const action of STRUCTURE_ACTIONS) {
      expect(StructureActionSchema.parse(action)).toBe(action);
    }

    const sample = FindingSchema.parse({
      id: 'abc123',
      language: 'typescript',
      pack: 'control-flow',
      scope: 'ast-node',
      ruleId: 'test-rule',
      targets: [{ filePath: 'src/a.ts', startLine: 10 }],
      evidence: { staticSignals: ['signal-1'], runtimeHits30d: 0 },
      tier: 'A',
      proposedAction: 'DELETE',
      confidence: 'high',
      autofixable: true,
    });
    expect(sample.proposedAction).toBe('DELETE');
  });

  it('loads default config when none exists and loads JSON config when present', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hygiene-cfg-'));
    try {
      const def = await loadHygieneConfig(tmpDir);
      expect(def.isDefault).toBe(true);
      expect(def.config.guardrails.ruleOfThree).toBe(true);

      fs.writeFileSync(
        path.join(tmpDir, 'hygiene.config.json'),
        JSON.stringify({
          languages: ['typescript'],
          guardrails: { ruleOfThree: false },
        }),
        'utf8',
      );
      const loaded = await loadHygieneConfig(tmpDir);
      expect(loaded.isDefault).toBe(false);
      expect(loaded.config.guardrails.ruleOfThree).toBe(false);
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('enforces Rule of Three, anti-file-itis, and independent diagnostics in arbitrator', () => {
    const findings: Finding[] = [
      // Should be filtered: CONSOLIDATE_POLY with < 3 occurrences
      {
        id: 'poly-too-small',
        language: 'typescript',
        pack: 'control-flow',
        scope: 'ast-node',
        ruleId: 'cluster',
        targets: [{ filePath: 'src/a.ts', startLine: 1 }],
        evidence: { staticSignals: ['axis-occurrences:2'] },
        tier: 'B',
        proposedAction: 'CONSOLIDATE_POLY',
        confidence: 'medium',
        autofixable: false,
      },
      // Should be rejected: SPLIT_BY_COHESION without disconnected components
      {
        id: 'split-lines-only',
        language: 'typescript',
        pack: 'structure',
        scope: 'file',
        ruleId: 'lines',
        targets: [{ filePath: 'src/big.ts' }],
        evidence: { staticSignals: ['line-count:800'] },
        tier: 'B',
        proposedAction: 'SPLIT_BY_COHESION',
        confidence: 'low',
        autofixable: false,
      },
      // Duplicate span: heuristic OBSERVE_FIRST vs deterministic DELETE
      {
        id: 'heuristic-fallback',
        language: 'typescript',
        pack: 'control-flow',
        scope: 'ast-node',
        ruleId: 'nullish',
        targets: [{ filePath: 'src/billing.ts', startLine: 42 }],
        evidence: { staticSignals: ['nullish-fallback'] },
        tier: 'B',
        proposedAction: 'OBSERVE_FIRST',
        confidence: 'medium',
        autofixable: false,
      },
      {
        id: 'det-delete',
        language: 'typescript',
        pack: 'control-flow',
        scope: 'ast-node',
        ruleId: 'no-unnecessary-condition',
        targets: [{ filePath: 'src/billing.ts', startLine: 42 }],
        evidence: { staticSignals: ['type-narrowing-dead'] },
        tier: 'A',
        proposedAction: 'DELETE',
        confidence: 'high',
        autofixable: true,
      },
    ];

    const result = arbitrateFindings(findings, DEFAULT_HYGIENE_CONFIG);
    expect(result.findings).toHaveLength(2);
    expect(result.findings[0]?.id).toBe('det-delete');
    expect(result.droppedCount).toBe(2);

    const report = {
      pack: 'control-flow' as const,
      rootDir: '/repo',
      generatedAt: '2026-12-13T00:00:00.000Z',
      findings: result.findings,
      summary: summarizeFindings(result.findings),
      warnings: [],
    };
    expect(renderMarkdownReport(report)).toContain('det-delete');
    expect(JSON.parse(renderJsonReport(report)).summary.total).toBe(2);
  });

  it('preserves A-B and A-C regardless of order and merges only duplicates', () => {
    const pair = (id: string): Finding => ({
      id, pack: 'structure', language: 'generic', ruleId: 'git-temporal-coupling',
      scope: 'directory', targets: [{ filePath: 'A' }, { filePath: id }],
      evidence: { staticSignals: ['shared-commits:3'] }, confidence: 'high', autofixable: false,
    });
    for (const input of [['B', 'C', 'B'], ['C', 'B', 'C']]) {
      const result = arbitrateFindings(input.map(pair), DEFAULT_HYGIENE_CONFIG);
      expect(result.findings.map((f) => f.id)).toEqual(['B', 'C']);
      expect(result.droppedCount).toBe(1);
    }
  });

  it.each([0, 1, 2, 9, 10, 19, 100])('compares the full component count %i', (n) => {
    for (const key of ['disconnected-components', 'symbol-components']) {
      const result = arbitrateFindings([{
        id: 'split', pack: 'structure', language: 'go', scope: 'file', ruleId: 'split',
        targets: [{ filePath: 'a.go' }], evidence: { staticSignals: [key + ':' + n] },
        proposedAction: 'SPLIT_BY_COHESION', confidence: 'high', autofixable: false,
      }], DEFAULT_HYGIENE_CONFIG);
      expect(result.findings).toHaveLength(n >= 2 ? 1 : 0);
    }
  });
});
