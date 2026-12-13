import { execFile } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { promisify } from 'node:util';
import {
  createFindingId,
  normalizeToPosixPath,
  type ApplyResult,
  type CallerSlice,
  type Finding,
  type StructureAction,
} from '@hygiene/core';
import {
  applyWorkspaceEdit,
  collectTargetFiles,
  computeDisconnectedSymbolComponents,
  StdioLspClient,
  type LspClient,
  type LspDocumentSymbol,
} from '@hygiene/shared-analyzers';

const execFileAsync = promisify(execFile);

const PYTHON_DUMPING_GROUND_NAMES = new Set(['utils', 'helpers', 'common', 'misc']);

export type LspClientFactory = () => LspClient;

const DEFAULT_PYTHON_LSP_FACTORY: LspClientFactory = () =>
  new StdioLspClient('basedpyright-langserver', ['--stdio']);

function matchesBoundary(relPath: string, boundaries: string[]): boolean {
  const norm = normalizeToPosixPath(relPath);
  return boundaries.some((pattern) => {
    const clean = normalizeToPosixPath(pattern).replace(/\/\*\*$/, '');
    return norm === clean || norm.startsWith(`${clean}/`);
  });
}

function findPythonSymbolDefPos(
  lines: string[],
  symbol: string,
): { line: number; character: number } | undefined {
  const escaped = symbol.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const defRe = new RegExp(`^\\s*(?:async\\s+)?(?:def|class)\\s+(${escaped})\\b`);
  for (let i = 0; i < lines.length; i++) {
    const lineText = lines[i] ?? '';
    const match = lineText.match(defRe);
    if (match) {
      return { line: i, character: lineText.indexOf(symbol) };
    }
  }
  return undefined;
}

export function extractPythonTopLevelSymbols(source: string): LspDocumentSymbol[] {
  const lines = source.split(/\r?\n/);
  const headers: Array<{ name: string; kind: number; startLine: number }> = [];

  for (let i = 0; i < lines.length; i++) {
    const lineText = lines[i] ?? '';
    const defMatch = lineText.match(/^(?:async\s+)?def\s+([A-Za-z_][A-Za-z0-9_]*)\s*\(/);
    if (defMatch?.[1]) {
      headers.push({ name: defMatch[1], kind: 12, startLine: i });
      continue;
    }
    const classMatch = lineText.match(/^class\s+([A-Za-z_][A-Za-z0-9_]*)\b/);
    if (classMatch?.[1]) {
      headers.push({ name: classMatch[1], kind: 5, startLine: i });
    }
  }

  return headers.map((header, idx) => {
    const nextStart = headers[idx + 1]?.startLine ?? lines.length;
    const endLine = Math.max(header.startLine, nextStart - 1);
    return {
      name: header.name,
      kind: header.kind,
      range: {
        start: { line: header.startLine, character: 0 },
        end: { line: endLine, character: lines[endLine]?.length ?? 0 },
      },
    };
  });
}

function scanPythonCallersFallback(
  resolvedRoot: string,
  absTargetFile: string,
  symbol: string,
  defLineOneBased: number,
  entryBoundaries: string[],
): CallerSlice[] {
  const pyFiles = collectTargetFiles(resolvedRoot, [], ['.py']);
  const escaped = symbol.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const callRe = new RegExp(`\\b${escaped}\\b`);
  const slices: CallerSlice[] = [];

  for (const absFile of pyFiles) {
    const relPath = normalizeToPosixPath(path.relative(resolvedRoot, absFile));
    let lines: string[];
    try {
      lines = fs.readFileSync(absFile, 'utf8').split(/\r?\n/);
    } catch {
      continue;
    }
    for (let i = 0; i < lines.length; i++) {
      const lineNum = i + 1;
      if (path.resolve(absFile) === absTargetFile && lineNum === defLineOneBased) {
        continue;
      }
      const lineText = lines[i] ?? '';
      if (!callRe.test(lineText)) continue;
      slices.push({
        filePath: relPath,
        line: lineNum,
        snippet: lineText.trim().slice(0, 140),
        isEntryBoundary: matchesBoundary(relPath, entryBoundaries),
      });
      if (slices.length >= 25) return slices;
    }
  }

  return slices;
}

export async function getPythonSymbolCallers(
  rootDir: string,
  filePath: string,
  symbol: string,
  entryBoundaries: string[],
  createLspClient: LspClientFactory = DEFAULT_PYTHON_LSP_FACTORY,
): Promise<CallerSlice[]> {
  const resolvedRoot = path.resolve(rootDir);
  const absTarget = path.isAbsolute(filePath)
    ? path.resolve(filePath)
    : path.resolve(resolvedRoot, filePath);

  if (!fs.existsSync(absTarget)) return [];
  const source = fs.readFileSync(absTarget, 'utf8');
  const lines = source.split(/\r?\n/);
  const defPos = findPythonSymbolDefPos(lines, symbol) ?? { line: 0, character: 0 };

  const lsp = createLspClient();
  try {
    await lsp.initialize(resolvedRoot);
    lsp.openDocument?.(absTarget, 'python', source);
    const locs = await lsp.references(absTarget, defPos.line, defPos.character);
    const slices: CallerSlice[] = [];
    const lineCache = new Map<string, string[]>();

    for (const loc of locs) {
      const refAbs = loc.uri.startsWith('file://')
        ? path.resolve(fileURLToPath(loc.uri))
        : path.resolve(loc.uri);
      const lineNum = loc.range.start.line + 1;
      if (refAbs === absTarget && lineNum === defPos.line + 1) continue;

      let refLines = lineCache.get(refAbs);
      if (!refLines) {
        refLines = fs.existsSync(refAbs)
          ? fs.readFileSync(refAbs, 'utf8').split(/\r?\n/)
          : [];
        lineCache.set(refAbs, refLines);
      }

      const relPath = normalizeToPosixPath(path.relative(resolvedRoot, refAbs));
      const snippet = (refLines[lineNum - 1] ?? '').trim().slice(0, 140);
      slices.push({
        filePath: relPath,
        line: lineNum,
        snippet,
        isEntryBoundary: matchesBoundary(relPath, entryBoundaries),
      });
      if (slices.length >= 25) break;
    }
    return slices;
  } catch {
    return scanPythonCallersFallback(
      resolvedRoot,
      absTarget,
      symbol,
      defPos.line + 1,
      entryBoundaries,
    );
  } finally {
    await lsp.shutdown().catch(() => undefined);
  }
}

function isIgnoredPythonStructureFile(relPath: string): boolean {
  const base = path.basename(relPath);
  return (
    base === '__init__.py' ||
    base.startsWith('test_') ||
    base.endsWith('_test.py')
  );
}

export async function analyzePythonStructureSignals(
  rootDir: string,
  paths: string[],
  createLspClient?: LspClientFactory,
): Promise<{ findings: Finding<StructureAction>[]; warnings: string[] }> {
  const resolvedRoot = path.resolve(rootDir);
  const absFiles = collectTargetFiles(resolvedRoot, paths, ['.py']);
  const allPyFiles = collectTargetFiles(resolvedRoot, [], ['.py']);
  const findings: Finding<StructureAction>[] = [];
  const warnings: string[] = [];

  const fileContents = new Map<string, string>();
  for (const file of allPyFiles) {
    try {
      fileContents.set(path.resolve(file), fs.readFileSync(file, 'utf8'));
    } catch {
      // ignore unreadable files
    }
  }

  let lsp: LspClient | undefined;
  if (createLspClient) {
    try {
      lsp = createLspClient();
      await lsp.initialize(resolvedRoot);
    } catch (err) {
      warnings.push(
        `Python LSP initialization skipped: ${err instanceof Error ? err.message : String(err)}`,
      );
      lsp = undefined;
    }
  }

  try {
    for (const absFile of absFiles) {
      const normAbs = path.resolve(absFile);
      const relPath = normalizeToPosixPath(path.relative(resolvedRoot, normAbs));
      if (isIgnoredPythonStructureFile(relPath)) continue;

      const source = fileContents.get(normAbs);
      if (!source) continue;

      let symbols: LspDocumentSymbol[] = [];
      if (lsp) {
        try {
          lsp.openDocument?.(normAbs, 'python', source);
          symbols = await lsp.documentSymbols(normAbs);
        } catch {
          symbols = [];
        }
      }
      if (symbols.length === 0) {
        symbols = extractPythonTopLevelSymbols(source);
      }

      const components = computeDisconnectedSymbolComponents(symbols, source);
      const baseNoExt = path.basename(relPath, '.py').toLowerCase();

      // 1. Dumping ground file detector
      if (
        PYTHON_DUMPING_GROUND_NAMES.has(baseNoExt) &&
        symbols.length >= 6 &&
        components.length >= 2
      ) {
        findings.push({
          id: createFindingId(['structure', 'py-dumping-ground', relPath]),
          language: 'python',
          pack: 'structure',
          scope: 'file',
          ruleId: 'py-dumping-ground-file',
          targets: [{ filePath: relPath }],
          evidence: {
            staticSignals: [
              `dumping-ground-name:${baseNoExt}`,
              `exported-symbols:${symbols.length}`,
              `disconnected-components:${components.length}`,
            ],
          },
          tier: 'B',
          proposedAction: 'DISSOLVE_DUMPING_GROUND',
          confidence: 'high',
          rationale: `Dumping-ground file "${relPath}" defines ${symbols.length} symbols across ${components.length} disconnected components; move each symbol into its caller domain.`,
          autofixable: false,
        });
        continue;
      }

      // 2. Cohesion split detector (Guardrail 8: requires disconnected components)
      if (symbols.length >= 6 && components.length >= 2) {
        const componentGroups = components.map((g) => g.join('+')).join('|');
        findings.push({
          id: createFindingId(['structure', 'py-cohesion-split', relPath]),
          language: 'python',
          pack: 'structure',
          scope: 'file',
          ruleId: 'py-disconnected-cohesion-god-file',
          targets: [{ filePath: relPath }],
          evidence: {
            staticSignals: [
              `disconnected-components:${components.length}`,
              `exported-symbols:${symbols.length}`,
              `component-groups:${componentGroups}`,
            ],
          },
          tier: 'B',
          proposedAction: 'SPLIT_BY_COHESION',
          confidence: components.length >= 3 ? 'high' : 'medium',
          rationale: `Python module splits into ${components.length} disconnected symbol subgraphs (${componentGroups}); consider splitting along responsibility boundaries.`,
          autofixable: false,
        });
      }

      // 3. Shallow wrapper detector (<= 25 non-empty lines, 1 symbol, 1 external caller file)
      const nonEmptyLines = source
        .split(/\r?\n/)
        .filter((l) => l.trim().length > 0 && !l.trim().startsWith('#')).length;
      if (symbols.length === 1 && nonEmptyLines <= 25) {
        const symName = symbols[0]!.name;
        const escaped = symName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        const refRe = new RegExp(`\\b${escaped}\\b`);
        const referencingFiles: string[] = [];
        for (const [otherAbs, otherSource] of fileContents.entries()) {
          if (otherAbs === normAbs) continue;
          if (refRe.test(otherSource)) {
            referencingFiles.push(normalizeToPosixPath(path.relative(resolvedRoot, otherAbs)));
          }
        }
        if (referencingFiles.length === 1) {
          findings.push({
            id: createFindingId(['structure', 'py-shallow-file', relPath]),
            language: 'python',
            pack: 'structure',
            scope: 'file',
            ruleId: 'py-shallow-wrapper-file',
            targets: [{ filePath: relPath, symbol: symName }],
            evidence: {
              staticSignals: [
                `non-empty-lines:${nonEmptyLines}`,
                'single-symbol-export:1',
                `single-external-caller:${referencingFiles[0]}`,
              ],
            },
            tier: 'B',
            proposedAction: 'MERGE_SHALLOW_FILES',
            confidence: 'medium',
            rationale: `Shallow wrapper "${relPath}" (${nonEmptyLines} lines, symbol "${symName}") has a single caller (${referencingFiles[0]}); consider merging into caller module.`,
            autofixable: false,
          });
        }
      }
    }
  } finally {
    if (lsp) {
      await lsp.shutdown().catch(() => undefined);
    }
  }

  return { findings, warnings };
}

export async function applyPythonDeterministicFix(
  rootDir: string,
  findings: Finding[],
  createLspClient: LspClientFactory = DEFAULT_PYTHON_LSP_FACTORY,
): Promise<ApplyResult> {
  const resolvedRoot = path.resolve(rootDir);
  const appliedIds: string[] = [];
  const skippedIds: string[] = [];
  const modifiedFiles = new Set<string>();
  const notes: string[] = [];

  const renameFindings = findings.filter(
    (f) => f.proposedAction === 'RENAME_TO_DOMAIN' && f.targets.length >= 2,
  );
  const ruffAutofixFindings = findings.filter(
    (f) => f.autofixable && f.ruleId.startsWith('ruff:'),
  );
  const unhandledFindings = findings.filter(
    (f) =>
      !(f.proposedAction === 'RENAME_TO_DOMAIN' && f.targets.length >= 2) &&
      !(f.autofixable && f.ruleId.startsWith('ruff:')),
  );

  for (const f of unhandledFindings) {
    skippedIds.push(f.id);
    notes.push(`Skipped ${f.id} (${f.ruleId}): requires semantic or manual refactor.`);
  }

  if (renameFindings.length > 0) {
    const lsp = createLspClient();
    let lspReady = false;
    try {
      await lsp.initialize(resolvedRoot);
      lspReady = true;
    } catch (err) {
      notes.push(
        `Python LSP unavailable for lossless rename (${err instanceof Error ? err.message : String(err)}); skipped rename findings.`,
      );
    }

    try {
      for (const finding of renameFindings) {
        if (!lspReady) {
          skippedIds.push(finding.id);
          continue;
        }
        const fromRel = finding.targets[0]!.filePath;
        const toRel = finding.targets[1]!.filePath;
        const fromAbs = path.resolve(resolvedRoot, fromRel);
        const toAbs = path.resolve(resolvedRoot, toRel);

        if (!fs.existsSync(fromAbs)) {
          skippedIds.push(finding.id);
          notes.push(`Skipped ${finding.id}: source file ${fromRel} does not exist.`);
          continue;
        }

        try {
          lsp.openDocument?.(fromAbs, 'python');
          const edit = await lsp.willRenameFiles([
            {
              oldUri: pathToFileURL(fromAbs).href,
              newUri: pathToFileURL(toAbs).href,
            },
          ]);
          for (const changed of applyWorkspaceEdit(edit, resolvedRoot)) {
            modifiedFiles.add(changed);
          }
          if (fs.existsSync(fromAbs)) {
            fs.mkdirSync(path.dirname(toAbs), { recursive: true });
            fs.renameSync(fromAbs, toAbs);
            modifiedFiles.add(normalizeToPosixPath(fromRel));
            modifiedFiles.add(normalizeToPosixPath(toRel));
          }
          appliedIds.push(finding.id);
          notes.push(`Renamed ${fromRel} -> ${toRel} via Python LSP.`);
        } catch (err) {
          skippedIds.push(finding.id);
          notes.push(
            `Skipped rename ${finding.id}: ${err instanceof Error ? err.message : String(err)}`,
          );
        }
      }
    } finally {
      await lsp.shutdown().catch(() => undefined);
    }
  }

  if (ruffAutofixFindings.length > 0) {
    const filesToFix = Array.from(
      new Set(ruffAutofixFindings.flatMap((f) => f.targets.map((t) => t.filePath))),
    );
    const codes = Array.from(
      new Set(
        ruffAutofixFindings.map((f) => f.ruleId.replace(/^ruff:/, '')).filter(Boolean),
      ),
    );
    try {
      await execFileAsync(
        'ruff',
        ['check', '--fix', '--select', codes.join(','), ...filesToFix],
        { cwd: resolvedRoot, timeout: 25000, encoding: 'utf8' },
      );
      for (const f of ruffAutofixFindings) appliedIds.push(f.id);
      for (const file of filesToFix) modifiedFiles.add(normalizeToPosixPath(file));
      notes.push(`Applied ruff --fix for ${codes.join(', ')}.`);
    } catch (err) {
      for (const f of ruffAutofixFindings) skippedIds.push(f.id);
      notes.push(
        `ruff --fix skipped (${err instanceof Error ? err.message : String(err)}).`,
      );
    }
  }

  return {
    appliedIds,
    skippedIds,
    modifiedFiles: Array.from(modifiedFiles).sort(),
    notes,
  };
}
