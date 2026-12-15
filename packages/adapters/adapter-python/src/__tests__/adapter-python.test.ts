import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, expect, it } from 'vitest';
import { arbitrateFindings, applyRulePatches, DEFAULT_HYGIENE_CONFIG } from '@hygiene/core';
import { scanControlFlowPack } from '@hygiene/pack-control-flow';
import { scanStructurePack } from '@hygiene/pack-structure';
import type { LspClient, LspDocumentSymbol, LspLocation } from '@hygiene/shared-analyzers';
import {
  analyzePythonStructureSignals,
  applyPythonDeterministicFix,
  createPythonAdapter,
  generatePythonLockRulesPatch,
  getPythonSymbolCallers,
  parseMypyOutput,
  parsePyrightJson,
  parseRuffJson,
  parseTachOutput,
  parseVultureOutput,
} from '../index.js';

function createMockPythonLsp(options?: {
  callerFile?: string;
  renameMap?: { callerFile: string; lineTextReplacement: string; oldLen: number };
}): LspClient {
  return {
    async initialize() {},
    openDocument() {},
    closeDocument() {},
    async references(): Promise<LspLocation[]> {
      if (!options?.callerFile) return [];
      return [
        {
          uri: pathToFileURL(options.callerFile).href,
          range: { start: { line: 1, character: 4 }, end: { line: 1, character: 12 } },
        },
      ];
    },
    async documentSymbols(): Promise<LspDocumentSymbol[]> {
      return [];
    },
    async willRenameFiles(renames) {
      if (!options?.renameMap || !renames[0]) return null;
      return {
        documentChanges: [
          {
            textDocument: {
              uri: pathToFileURL(options.renameMap.callerFile).href,
              version: 1,
            },
            edits: [
              {
                range: {
                  start: { line: 0, character: 5 },
                  end: { line: 0, character: 5 + options.renameMap.oldLen },
                },
                newText: options.renameMap.lineTextReplacement,
              },
            ],
          },
        ],
      };
    },
    async shutdown() {},
  };
}

describe('@hygiene/adapter-python', () => {
  it('parses ruff, pyright, mypy, vulture, and tach outputs cleanly', () => {
    const rootDir = path.resolve('/repo');

    const ruffFindings = parseRuffJson(
      rootDir,
      JSON.stringify([
        {
          code: 'F401',
          message: '`os` imported but unused',
          filename: path.join(rootDir, 'src', 'svc.py'),
          location: { row: 1, column: 8 },
          end_location: { row: 1, column: 10 },
          fix: { applicability: 'safe' },
        },
        {
          code: 'BLE001',
          message: 'Do not catch blind exception: `Exception`',
          filename: path.join(rootDir, 'src', 'svc.py'),
          location: { row: 9, column: 1 },
        },
      ]),
    );
    expect(ruffFindings).toHaveLength(2);
    expect(ruffFindings[0]).toMatchObject({
      ruleId: 'ruff:F401',
      tier: 'A',
      proposedAction: 'DELETE',
      autofixable: false,
    });
    expect(ruffFindings[1]).toMatchObject({
      ruleId: 'ruff:BLE001',
      tier: 'A',
      proposedAction: 'PROPAGATE_ERROR',
    });

    const pyrightFindings = parsePyrightJson(
      rootDir,
      JSON.stringify({
        generalDiagnostics: [
          {
            file: path.join(rootDir, 'src', 'calc.py'),
            rule: 'reportUnnecessaryIsInstance',
            message: 'Unnecessary isinstance call',
            range: { start: { line: 4 }, end: { line: 4 } },
          },
        ],
      }),
    );
    expect(pyrightFindings).toHaveLength(1);
    expect(pyrightFindings[0]).toMatchObject({
      ruleId: 'pyright:reportUnnecessaryIsInstance',
      tier: 'A',
      proposedAction: 'DELETE',
      targets: [{ filePath: 'src/calc.py', startLine: 5, endLine: 5 }],
    });

    const mypyFindings = parseMypyOutput(
      rootDir,
      `src/calc.py:12: error: Statement is unreachable  [unreachable]\n`,
    );
    expect(mypyFindings).toHaveLength(1);
    expect(mypyFindings[0]).toMatchObject({
      ruleId: 'mypy:unreachable',
      tier: 'A',
      proposedAction: 'DELETE',
      targets: [{ filePath: 'src/calc.py', startLine: 12 }],
    });

    const vultureFindings = parseVultureOutput(
      rootDir,
      `src/legacy.py:8: unused function 'old_calc' (90% confidence)\n`,
    );
    expect(vultureFindings).toHaveLength(1);
    expect(vultureFindings[0]).toMatchObject({
      ruleId: 'vulture-unused-symbol',
      proposedAction: 'ENCAPSULATE_BOUNDARY',
      confidence: 'high',
    });

    const tachFindings = parseTachOutput(
      rootDir,
      `Forbidden import from src/orders/svc.py to src.billing.internal\n`,
    );
    expect(tachFindings).toHaveLength(1);
    expect(tachFindings[0]).toMatchObject({
      ruleId: 'tach-boundary-violation',
      proposedAction: 'ENCAPSULATE_BOUNDARY',
    });
  });

  it('scans Python control-flow & cross-file rules via ast-grep + pack-control-flow', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hygiene-py-cf-'));
    try {
      const srcDir = path.join(tmpDir, 'src');
      const apiDir = path.join(srcDir, 'api');
      const coreDir = path.join(srcDir, 'orders');
      fs.mkdirSync(apiDir, { recursive: true });
      fs.mkdirSync(coreDir, { recursive: true });

      fs.writeFileSync(
        path.join(apiDir, 'handler.py'),
        `from src.orders.pricing import compute_price

def handle_checkout(req):
    return compute_price(req.items)
`,
        'utf8',
      );

      fs.writeFileSync(
        path.join(coreDir, 'pricing.py'),
        `import os

def compute_price(items, opts={}):
    mode = os.getenv("PRICING_MODE")
    if is_legacy and has_promo and can_stack:
        return items or []
    try:
        return len(items)
    except Exception:
        pass
`,
        'utf8',
      );

      // 3 distinct files branching on order.channel -> CONSOLIDATE_POLY
      for (const name of ['a.py', 'b.py', 'c.py']) {
        fs.writeFileSync(
          path.join(coreDir, name),
          `def route(order):\n    if order.channel == "web":\n        return 1\n    elif order.channel == "ios":\n        return 2\n    return 0\n`,
          'utf8',
        );
      }

      const adapter = createPythonAdapter({
        rootDir: tmpDir,
        enableExternalClis: false,
        createLspClient: () =>
          createMockPythonLsp({
            callerFile: path.join(apiDir, 'handler.py'),
          }),
      });

      const report = await scanControlFlowPack({
        rootDir: tmpDir,
        paths: ['src'],
        config: DEFAULT_HYGIENE_CONFIG,
        adapters: [adapter],
        enrichGitBlame: false,
      });

      const ruleIds = report.findings.map((f) => f.ruleId);
      expect(ruleIds).toContain('py-silent-except');
      expect(ruleIds).toContain('py-fallback-or-default');
      expect(ruleIds).toContain('py-mutable-default-param');
      expect(ruleIds).toContain('py-env-probe');
      expect(ruleIds).toContain('boolean-flag-cluster');
      expect(ruleIds).toContain('cross-file-discriminant-axis');

      const fallbackFinding = report.findings.find(
        (f) => f.ruleId === 'py-fallback-or-default',
      );
      expect(fallbackFinding?.evidence.staticSignals).toContain(
        'upstream-caller-is-entry-boundary',
      );
      expect(fallbackFinding?.proposedAction).toBe('HOIST_TO_BOUNDARY');
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('detects Python structure signals and applies lossless LSP renames & incremental lock-rules', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hygiene-py-str-'));
    try {
      const srcDir = path.join(tmpDir, 'src');
      fs.mkdirSync(srcDir, { recursive: true });

      fs.writeFileSync(
        path.join(srcDir, 'utils.py'),
        `def a1():\n    return 1\ndef a2():\n    return 2\ndef b1():\n    return 3\ndef b2():\n    return 4\ndef c1():\n    return 5\ndef c2():\n    return 6\n`,
        'utf8',
      );
      fs.writeFileSync(
        path.join(srcDir, 'god.py'),
        `def alpha_one():\n    return alpha_two()\ndef alpha_two():\n    return 1\ndef beta_one():\n    return beta_two()\ndef beta_two():\n    return 2\ndef gamma_one():\n    return gamma_two()\ndef gamma_two():\n    return 3\n`,
        'utf8',
      );
      fs.writeFileSync(
        path.join(srcDir, 'tiny_wrapper.py'),
        `def wrap_id(v):\n    return str(v)\n`,
        'utf8',
      );
      fs.writeFileSync(
        path.join(srcDir, 'caller.py'),
        `from misc_helper import do_work\nfrom tiny_wrapper import wrap_id\nwrap_id(1)\ndo_work()\n`,
        'utf8',
      );
      fs.writeFileSync(
        path.join(srcDir, 'misc_helper.py'),
        `def do_work():\n    return 42\n`,
        'utf8',
      );

      const structRes = await analyzePythonStructureSignals(tmpDir, ['src']);
      expect(
        structRes.findings.some((f) => f.proposedAction === 'DISSOLVE_DUMPING_GROUND'),
      ).toBe(true);
      const splitFinding = structRes.findings.find(
        (f) => f.proposedAction === 'SPLIT_BY_COHESION',
      );
      expect(splitFinding).toBeDefined();
      expect(splitFinding?.evidence.staticSignals).toContain(
        'component-groups:alpha_one+alpha_two|beta_one+beta_two|gamma_one+gamma_two',
      );
      expect(
        structRes.findings.some((f) => f.proposedAction === 'MERGE_SHALLOW_FILES'),
      ).toBe(true);

      const adapter = createPythonAdapter({
        rootDir: tmpDir,
        enableExternalClis: false,
        createLspClient: () =>
          createMockPythonLsp({
            renameMap: {
              callerFile: path.join(srcDir, 'caller.py'),
              oldLen: 'misc_helper'.length,
              lineTextReplacement: 'invoice_formatter',
            },
          }),
      });

      const callers = await getPythonSymbolCallers(
        tmpDir,
        'src/misc_helper.py',
        'do_work',
        ['src/api/**'],
      );
      expect(callers.length).toBeGreaterThanOrEqual(1);

      const packReport = await scanStructurePack({
        rootDir: tmpDir,
        paths: ['src'],
        config: { ...DEFAULT_HYGIENE_CONFIG, languages: ['python'] },
        adapters: [adapter],
      });
      expect(packReport.findings.length).toBeGreaterThanOrEqual(3);

      const applyRes = await applyPythonDeterministicFix(
        tmpDir,
        [
          {
            id: 'py-ren-1',
            language: 'python',
            pack: 'structure',
            scope: 'file',
            ruleId: 'ls-lint-naming',
            targets: [
              { filePath: 'src/misc_helper.py' },
              { filePath: 'src/invoice_formatter.py' },
            ],
            evidence: { staticSignals: ['ls-lint'] },
            tier: 'A',
            proposedAction: 'RENAME_TO_DOMAIN',
            confidence: 'high',
            autofixable: true,
          },
        ],
        () =>
          createMockPythonLsp({
            renameMap: {
              callerFile: path.join(srcDir, 'caller.py'),
              oldLen: 'misc_helper'.length,
              lineTextReplacement: 'invoice_formatter',
            },
          }),
      );
      expect(applyRes.appliedIds).toEqual(['py-ren-1']);
      expect(fs.existsSync(path.join(srcDir, 'misc_helper.py'))).toBe(false);
      expect(fs.existsSync(path.join(srcDir, 'invoice_formatter.py'))).toBe(true);
      expect(fs.readFileSync(path.join(srcDir, 'caller.py'), 'utf8')).toContain(
        'from invoice_formatter import do_work',
      );

      // Incremental + idempotent lock-rules merge
      fs.writeFileSync(
        path.join(tmpDir, 'pyproject.toml'),
        `[project]\nname = "demo"\n`,
        'utf8',
      );
      const patches1 = generatePythonLockRulesPatch(
        [
          {
            id: 'cf-1',
            language: 'python',
            pack: 'control-flow',
            scope: 'ast-node',
            ruleId: 'py-silent-except',
            targets: [{ filePath: 'src/a.py', startLine: 1 }],
            evidence: { staticSignals: [] },
            proposedAction: 'PROPAGATE_ERROR',
            confidence: 'high',
            autofixable: false,
          },
          ...packReport.findings.slice(0, 1),
        ],
        tmpDir,
      );
      expect(patches1.map((p) => p.targetFile).sort()).toEqual([
        '.ls-lint.yml',
        'pyproject.toml',
        'tach.toml',
      ]);
      applyRulePatches(tmpDir, patches1);
      const pyproj1 = fs.readFileSync(path.join(tmpDir, 'pyproject.toml'), 'utf8');
      expect(pyproj1).toContain('[project]');
      expect(pyproj1).toContain('[tool.ruff.lint]');
      expect(pyproj1).toContain('"E722"');

      // Idempotent second run
      const patches2 = generatePythonLockRulesPatch(
        [
          {
            id: 'cf-1',
            language: 'python',
            pack: 'control-flow',
            scope: 'ast-node',
            ruleId: 'py-silent-except',
            targets: [{ filePath: 'src/a.py', startLine: 1 }],
            evidence: { staticSignals: [] },
            proposedAction: 'PROPAGATE_ERROR',
            confidence: 'high',
            autofixable: false,
          },
        ],
        tmpDir,
      );
      applyRulePatches(tmpDir, patches2);
      expect(fs.readFileSync(path.join(tmpDir, 'pyproject.toml'), 'utf8')).toBe(pyproj1);

      // Sidecar fallback when pyproject.toml has unmanaged [tool.ruff.lint]
      fs.writeFileSync(
        path.join(tmpDir, 'pyproject.toml'),
        `[tool.ruff.lint]\nselect = ["E501"]\n`,
        'utf8',
      );
      const sidecar = generatePythonLockRulesPatch(
        [
          {
            id: 'cf-1',
            language: 'python',
            pack: 'control-flow',
            scope: 'ast-node',
            ruleId: 'py-silent-except',
            targets: [{ filePath: 'src/a.py', startLine: 1 }],
            evidence: { staticSignals: [] },
            proposedAction: 'PROPAGATE_ERROR',
            confidence: 'high',
            autofixable: false,
          },
        ],
        tmpDir,
      );
      expect(sidecar[0]).toMatchObject({
        targetFile: 'ruff.hygiene.toml',
        mode: 'create',
      });
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true });
    }
  });

  it('opens potential importers before asking a language server for edits and references', async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'lsp-import-'));
    try {
      const caller = path.join(root, 'caller.py');
      fs.writeFileSync(caller, 'from source import hello\nhello()\n');
      fs.writeFileSync(path.join(root, 'source.py'), 'def hello(): pass\n');
      const opened = new Set<string>();
      const factory = () => ({
        ...createMockPythonLsp(),
        openDocument(file: string) { opened.add(file); },
        async willRenameFiles() {
          if (!opened.has(caller)) return null;
          return { changes: { [pathToFileURL(caller).href]: [{
            range: { start: { line: 0, character: 5 }, end: { line: 0, character: 11 } },
            newText: 'dest',
          }] } };
        },
      });
      await getPythonSymbolCallers(root, 'source.py', 'hello', [], factory);
      expect(opened.has(caller)).toBe(true);
      opened.clear();
      await applyPythonDeterministicFix(root, [{
        id: 'r', ruleId: 'rename', language: 'python', pack: 'structure', scope: 'file',
        proposedAction: 'RENAME_TO_DOMAIN', confidence: 'high', autofixable: true,
        evidence: { staticSignals: [] }, targets: [{ filePath: 'source.py' }, { filePath: 'dest.py' }],
      }], factory);
      expect(fs.readFileSync(caller, 'utf8')).toContain('from dest import hello');
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });

  it('preserves both files when a rename target exists and LSP returns null', async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'rename-'));
    try {
      const targets = ['source.py', 'dest.py'].map((filePath) => ({ filePath }));
      for (const { filePath } of targets) fs.writeFileSync(path.join(root, filePath), filePath);
      const result = await applyPythonDeterministicFix(root, [{
        id: 'rename', language: 'python', pack: 'structure', scope: 'file', ruleId: 'rename',
        targets, evidence: { staticSignals: [] }, confidence: 'high',
        proposedAction: 'RENAME_TO_DOMAIN', autofixable: true,
      }], () => createMockPythonLsp());
      expect(result).toMatchObject({ skippedIds: ['rename'], appliedIds: [], modifiedFiles: [] });
      for (const { filePath } of targets) {
        expect(fs.readFileSync(path.join(root, filePath), 'utf8')).toBe(filePath);
      }
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });

  it('applies only the approved Ruff edit and skips stale or missing edits', async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'fix-'));
    const file = path.join(root, 'a.py');
    try {
      const source = 'import os\nimport sys\n';
      fs.writeFileSync(file, source);
      const findings = parseRuffJson(root, JSON.stringify([1, 2].map((row) => ({
        filename: file, code: 'F401', location: { row, column: 8 },
        fix: { applicability: 'safe', edits: [{
          location: { row, column: 1 }, end_location: { row: row + 1, column: 1 }, content: '',
        }] },
      }))));
      expect(findings[0]!.id).not.toBe(findings[1]!.id);
      const result = await applyPythonDeterministicFix(root, [findings[1]!]);
      expect(result).toMatchObject({ appliedIds: [findings[1]!.id], modifiedFiles: ['a.py'] });
      expect(fs.readFileSync(file, 'utf8')).toBe('import os\n');
      const stale = await applyPythonDeterministicFix(root, [
        findings[0]!, { ...findings[1]!, fix: undefined },
      ]);
      expect(stale.appliedIds).toEqual([]);
      expect(stale.skippedIds).toHaveLength(2);
      expect(stale.modifiedFiles).toEqual([]);
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });

  it('requires approval for every diagnostic sharing a Ruff import rewrite', async () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ruff-'));
    try {
      const file = path.join(root, 'a.py');
      const source = 'import os, sys\n';
      fs.writeFileSync(file, source);
      const findings = parseRuffJson(root, JSON.stringify([8, 12].map((column) => ({
        filename: file, code: 'F401', location: { row: 1, column },
        fix: { applicability: 'safe', edits: [{
          location: { row: 1, column: 1 }, end_location: { row: 2, column: 1 }, content: '',
        }] },
      }))));
      expect(arbitrateFindings(findings, DEFAULT_HYGIENE_CONFIG).findings).toHaveLength(2);
      const partial = await applyPythonDeterministicFix(root, [findings[0]!]);
      expect(partial.skippedIds).toEqual([findings[0]!.id]);
      expect(fs.readFileSync(file, 'utf8')).toBe(source);
      const all = await applyPythonDeterministicFix(root, findings);
      expect(all.appliedIds).toEqual(findings.map((f) => f.id));
      expect(fs.readFileSync(file, 'utf8')).toBe('');
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });
  it.each([['\n', '\r\n'], ['\r\n', '\n']])('maps Ruff ranges across Git line endings %j to %j', async (a, b) => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ruff-eol-'));
    try {
      const file = path.join(root, 'a.py');
      const lines = ['import os', 'import sys', 'print(os.name)', ''];
      fs.writeFileSync(file, lines.join(a));
      const findings = parseRuffJson(root, JSON.stringify([{
        filename: file, code: 'F401', location: { row: 2, column: 8 },
        fix: { applicability: 'safe', edits: [{
          location: { row: 2, column: 1 }, end_location: { row: 3, column: 1 }, content: '',
        }] },
      }]));
      fs.writeFileSync(file, lines.join(b));
      const result = await applyPythonDeterministicFix(root, findings);
      expect(result.appliedIds).toEqual([findings[0]!.id]);
      expect(fs.readFileSync(file, 'utf8')).toBe(['import os', 'print(os.name)', ''].join(b));
    } finally {
      fs.rmSync(root, { recursive: true, force: true });
    }
  });
});
