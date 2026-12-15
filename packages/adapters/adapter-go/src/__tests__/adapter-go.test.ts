import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, expect, it } from 'vitest';
import { applyRulePatches, DEFAULT_HYGIENE_CONFIG } from '@hygiene/core';
import { scanControlFlowPack } from '@hygiene/pack-control-flow';
import { scanStructurePack } from '@hygiene/pack-structure';
import type { LspClient, LspDocumentSymbol } from '@hygiene/shared-analyzers';
import {
  analyzeGoStructureSignals,
  applyGoDeterministicFix,
  createGoAdapter,
  generateGoLockRulesPatch,
  getGoSymbolCallers,
  parseDeadcodeJson,
  parseGolangciLintJson,
  parseGoVetOutput,
} from '../index.js';

function createMockGoLsp(renameMap?: {
  callerFile: string;
  oldImport: string;
  newImport: string;
}): LspClient {
  return {
    async initialize() {},
    openDocument() {},
    closeDocument() {},
    async references() {
      return [];
    },
    async documentSymbols(): Promise<LspDocumentSymbol[]> {
      return [];
    },
    async willRenameFiles(renames) {
      if (!renameMap || !renames[0]) return null;
      return {
        documentChanges: [
          {
            textDocument: {
              uri: pathToFileURL(renameMap.callerFile).href,
              version: 1,
            },
            edits: [
              {
                range: {
                  start: { line: 1, character: 8 },
                  end: { line: 1, character: 8 + renameMap.oldImport.length },
                },
                newText: renameMap.newImport,
              },
            ],
          },
        ],
      };
    },
    async shutdown() {},
  };
}

describe('@hygiene/adapter-go', () => {
  it('parses golangci-lint, deadcode, and go vet outputs cleanly', () => {
    const rootDir = path.resolve('/repo');

    const lintRes = parseGolangciLintJson(
      rootDir,
      JSON.stringify({
        Issues: [
          {
            FromLinter: 'errcheck',
            Text: 'Error return value is not checked',
            Pos: { Filename: path.join(rootDir, 'internal', 'svc.go'), Line: 14 },
          },
          {
            FromLinter: 'staticcheck',
            Text: 'SA4006: this value of err is never used',
            Pos: { Filename: path.join(rootDir, 'internal', 'svc.go'), Line: 20 },
          },
          {
            FromLinter: 'depguard',
            Text: 'import is denied by depguard',
            Pos: { Filename: path.join(rootDir, 'internal', 'svc.go'), Line: 4 },
          },
        ],
      }),
    );

    expect(lintRes.controlFlow).toHaveLength(2);
    expect(lintRes.controlFlow[0]).toMatchObject({
      ruleId: 'golangci:errcheck',
      tier: 'A',
      proposedAction: 'PROPAGATE_ERROR',
    });
    expect(lintRes.controlFlow[1]).toMatchObject({
      ruleId: 'golangci:staticcheck',
      tier: 'A',
      proposedAction: 'DELETE',
    });
    expect(lintRes.structure).toHaveLength(1);
    expect(lintRes.structure[0]).toMatchObject({
      ruleId: 'golangci:depguard',
      proposedAction: 'ENCAPSULATE_BOUNDARY',
    });

    const deadcodeFindings = parseDeadcodeJson(
      rootDir,
      JSON.stringify([
        {
          Name: 'billing',
          Path: 'example.com/app/internal/billing',
          Funcs: [
            {
              Name: 'legacyPrice',
              Position: { Filename: path.join(rootDir, 'internal', 'billing', 'legacy.go'), Line: 18 },
            },
          ],
        },
      ]),
    );
    expect(deadcodeFindings).toHaveLength(1);
    expect(deadcodeFindings[0]).toMatchObject({
      ruleId: 'go-deadcode-unreachable-func',
      proposedAction: 'ENCAPSULATE_BOUNDARY',
      targets: [{ filePath: 'internal/billing/legacy.go', startLine: 18, symbol: 'legacyPrice' }],
    });

    const vetFindings = parseGoVetOutput(
      rootDir,
      `internal/calc.go:9:2: unreachable code\n`,
    );
    expect(vetFindings).toHaveLength(1);
    expect(vetFindings[0]).toMatchObject({
      ruleId: 'go:vet-unreachable',
      tier: 'A',
      proposedAction: 'DELETE',
    });
  });

  it('scans Go control-flow, table-driven switches, and cross-file axes via ast-grep + pack-control-flow', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hygiene-go-cf-'));
    try {
      const apiDir = path.join(tmpDir, 'src', 'api');
      const billingDir = path.join(tmpDir, 'src', 'billing');
      fs.mkdirSync(apiDir, { recursive: true });
      fs.mkdirSync(billingDir, { recursive: true });

      fs.writeFileSync(
        path.join(apiDir, 'handler.go'),
        `package api\nfunc Handle() {\n\t_ = CalcTier(nil)\n}\n`,
        'utf8',
      );

      fs.writeFileSync(
        path.join(billingDir, 'tier.go'),
        `package billing

import "os"

func CalcTier(tier *string) string {
	_ = os.Getenv("IGNORED_UNUSED")
	mode := os.Getenv("LEGACY_TIER")
	_ = mode
	if tier == nil {
		fallback := "free"
		tier = &fallback
	}
	err := validate()
	if err != nil {}
	_ = auditLog()
	if isLegacyUser {
		return "old"
	}
	switch *tier {
	case "free":
		return "F"
	case "pro":
		return "P"
	case "team":
		return "T"
	case "ent":
		return "E"
	}
	return ""
}
`,
        'utf8',
      );

      for (const name of ['a.go', 'b.go', 'c.go']) {
        fs.writeFileSync(
          path.join(billingDir, name),
          `package billing\nfunc route(orderChannel string) int {\n\tswitch orderChannel {\n\tcase "web":\n\t\treturn 1\n\t}\n\treturn 0\n}\n`,
          'utf8',
        );
      }

      const adapter = createGoAdapter({
        rootDir: tmpDir,
        enableExternalClis: false,
      });

      const report = await scanControlFlowPack({
        rootDir: tmpDir,
        paths: ['src'],
        config: { ...DEFAULT_HYGIENE_CONFIG, languages: ['go'] },
        adapters: [adapter],
        enrichGitBlame: false,
      });

      const ruleIds = report.findings.map((f) => f.ruleId);
      expect(ruleIds).toContain('go-empty-err-check');
      expect(ruleIds).toContain('go-ignored-error-assign');
      expect(ruleIds).toContain('go-env-probe');
      expect(ruleIds).toContain('go-legacy-compat-branch');
      expect(ruleIds).toContain('table-driven-switch-candidate');
      expect(ruleIds).toContain('cross-file-discriminant-axis');
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('detects Go structure signals, applies LSP renames, and merges lock-rules cleanly', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hygiene-go-str-'));
    try {
      const srcDir = path.join(tmpDir, 'src');
      fs.mkdirSync(srcDir, { recursive: true });

      fs.writeFileSync(
        path.join(srcDir, 'helpers.go'),
        `package src\nfunc A1() int { return 1 }\nfunc A2() int { return 2 }\nfunc B1() int { return 3 }\nfunc B2() int { return 4 }\nfunc C1() int { return 5 }\nfunc C2() int { return 6 }\n`,
        'utf8',
      );
      fs.writeFileSync(
        path.join(srcDir, 'god.go'),
        `package src
import "app/internal/utils"
func AlphaOne() int { return AlphaTwo() }
func AlphaTwo() int { return 1 }
func BetaOne() int { return BetaTwo() }
func BetaTwo() int { return 2 }
func GammaOne() int { return GammaTwo() }
func GammaTwo() int { return 3 }
`,
        'utf8',
      );
      fs.writeFileSync(
        path.join(srcDir, 'misc_file.go'),
        `package src\nfunc DoMisc() int { return 1 }\n`,
        'utf8',
      );
      fs.writeFileSync(
        path.join(srcDir, 'caller.go'),
        `package src
import "./misc_file.go"
func Run() int { return DoMisc() }
`,
        'utf8',
      );

      const structRes = await analyzeGoStructureSignals(tmpDir, ['src']);
      expect(
        structRes.findings.some((f) => f.proposedAction === 'DISSOLVE_DUMPING_GROUND'),
      ).toBe(true);
      const splitFinding = structRes.findings.find(
        (f) => f.proposedAction === 'SPLIT_BY_COHESION',
      );
      expect(splitFinding).toBeDefined();
      expect(splitFinding?.evidence.staticSignals).toContain(
        'component-groups:AlphaOne+AlphaTwo|BetaOne+BetaTwo|GammaOne+GammaTwo',
      );
      expect(
        structRes.findings.some((f) => f.proposedAction === 'MERGE_SHALLOW_FILES'),
      ).toBe(true);

      const callers = await getGoSymbolCallers(
        tmpDir,
        'src/misc_file.go',
        'DoMisc',
        ['src/api/**'],
      );
      expect(callers.length).toBeGreaterThanOrEqual(1);

      const adapter = createGoAdapter({
        rootDir: tmpDir,
        enableExternalClis: false,
      });
      const packReport = await scanStructurePack({
        rootDir: tmpDir,
        paths: ['src'],
        config: { ...DEFAULT_HYGIENE_CONFIG, languages: ['go'] },
        adapters: [adapter],
      });
      expect(
        packReport.findings.some((f) => f.ruleId === 'go-internal-or-util-import'),
      ).toBe(true);

      const applyRes = await applyGoDeterministicFix(
        tmpDir,
        [
          {
            id: 'go-ren-1',
            language: 'go',
            pack: 'structure',
            scope: 'file',
            ruleId: 'ls-lint-naming',
            targets: [
              { filePath: 'src/misc_file.go' },
              { filePath: 'src/invoice_calc.go' },
            ],
            evidence: { staticSignals: ['ls-lint'] },
            tier: 'A',
            proposedAction: 'RENAME_TO_DOMAIN',
            confidence: 'high',
            autofixable: true,
          },
        ],
        () =>
          createMockGoLsp({
            callerFile: path.join(srcDir, 'caller.go'),
            oldImport: './misc_file.go',
            newImport: './invoice_calc.go',
          }),
      );
      expect(applyRes.appliedIds).toEqual(['go-ren-1']);
      expect(fs.existsSync(path.join(srcDir, 'misc_file.go'))).toBe(false);
      expect(fs.existsSync(path.join(srcDir, 'invoice_calc.go'))).toBe(true);
      expect(fs.readFileSync(path.join(srcDir, 'caller.go'), 'utf8')).toContain(
        './invoice_calc.go',
      );

      // Incremental lock-rules merge
      fs.writeFileSync(
        path.join(tmpDir, '.golangci.yml'),
        `linters:\n  enable:\n    - govet\n`,
        'utf8',
      );
      const patches = generateGoLockRulesPatch(
        [
          {
            id: 'go-cf-1',
            language: 'go',
            pack: 'control-flow',
            scope: 'ast-node',
            ruleId: 'go-empty-err-check',
            targets: [{ filePath: 'src/god.go', startLine: 1 }],
            evidence: { staticSignals: [] },
            proposedAction: 'PROPAGATE_ERROR',
            confidence: 'high',
            autofixable: false,
          },
          ...packReport.findings.slice(0, 1),
        ],
        tmpDir,
      );
      expect(patches.map((p) => p.targetFile).sort()).toEqual([
        '.golangci.yml',
        '.ls-lint.yml',
      ]);
      applyRulePatches(tmpDir, patches);
      const golangci = fs.readFileSync(path.join(tmpDir, '.golangci.yml'), 'utf8');
      expect(golangci).toContain('- govet');
      expect(golangci).toContain('- errcheck');
      expect(golangci).toContain('- depguard');
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('preserves both files when a rename target exists and LSP returns null', async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'rename-'));
    try {
      const targets = ['source.go', 'dest.go'].map((filePath) => ({ filePath }));
      for (const { filePath } of targets) fs.writeFileSync(path.join(root, filePath), filePath);
      const result = await applyGoDeterministicFix(root, [{
        id: 'rename', language: 'go', pack: 'structure', scope: 'file', ruleId: 'rename',
        targets, evidence: { staticSignals: [] }, confidence: 'high',
        proposedAction: 'RENAME_TO_DOMAIN', autofixable: true,
      }], () => createMockGoLsp());
      expect(result).toMatchObject({ skippedIds: ['rename'], appliedIds: [], modifiedFiles: [] });
      for (const { filePath } of targets) {
        expect(fs.readFileSync(path.join(root, filePath), 'utf8')).toBe(filePath);
      }
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });
  it('handles unsupported gopls file operations only for simple same-package moves', async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'go-rename-'));
    try {
      fs.writeFileSync(path.join(root, 'source.go'), 'package demo\n');
      for (const filePath of ['other/dest.go', 'dest_test.go', 'dest.go']) {
        const result = await applyGoDeterministicFix(root, [{
          id: 'r', language: 'go', pack: 'structure', scope: 'file', ruleId: 'rename',
          targets: [{ filePath: 'source.go' }, { filePath }], evidence: { staticSignals: [] },
          proposedAction: 'RENAME_TO_DOMAIN', confidence: 'high', autofixable: true,
        }], () => ({
          ...createMockGoLsp(),
          async willRenameFiles() {
            throw new Error('JSON RPC method not found: "WillRenameFiles" not yet implemented');
          },
        }));
        expect(result.appliedIds).toEqual(filePath === 'dest.go' ? ['r'] : []);
      }
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });
});
