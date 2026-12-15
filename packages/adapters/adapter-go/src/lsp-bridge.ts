import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import {
  createFindingId,
  normalizeToPosixPath,
  type ApplyResult,
  type CallerSlice,
  type Finding,
  type StructureAction,
} from '@hygiene/core';
import {
  applyLspFileRename,
  applyWorkspaceEdit,
  collectTargetFiles,
  computeDisconnectedSymbolComponents,
  StdioLspClient,
  type LspClient,
  type LspDocumentSymbol,
} from '@hygiene/shared-analyzers';

const GO_DUMPING_GROUND_NAMES = new Set(['utils', 'helpers', 'common', 'misc']);

export type LspClientFactory = () => LspClient;

const DEFAULT_GO_LSP_FACTORY: LspClientFactory = () =>
  new StdioLspClient('gopls', ['serve']);

function matchesBoundary(relPath: string, boundaries: string[]): boolean {
  const norm = normalizeToPosixPath(relPath);
  return boundaries.some((pattern) => {
    const clean = normalizeToPosixPath(pattern).replace(/\/\*\*$/, '');
    return norm === clean || norm.startsWith(`${clean}/`);
  });
}

function findGoSymbolDefPos(
  lines: string[],
  symbol: string,
): { line: number; character: number } | undefined {
  const escaped = symbol.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const funcRe = new RegExp(`^\\s*func\\s+(?:\\([^)]*\\)\\s*)?(${escaped})\\b`);
  const typeRe = new RegExp(`^\\s*type\\s+(${escaped})\\b`);

  for (let i = 0; i < lines.length; i++) {
    const lineText = lines[i] ?? '';
    if (funcRe.test(lineText) || typeRe.test(lineText)) {
      return { line: i, character: lineText.indexOf(symbol) };
    }
  }
  return undefined;
}

export function extractGoTopLevelSymbols(source: string): LspDocumentSymbol[] {
  const lines = source.split(/\r?\n/);
  const headers: Array<{ name: string; kind: number; startLine: number }> = [];

  for (let i = 0; i < lines.length; i++) {
    const lineText = lines[i] ?? '';
    const funcMatch = lineText.match(
      /^func\s+(?:\([^)]*\)\s*)?([A-Za-z_][A-Za-z0-9_]*)\s*\(/,
    );
    if (funcMatch?.[1]) {
      headers.push({ name: funcMatch[1], kind: 12, startLine: i });
      continue;
    }
    const typeMatch = lineText.match(/^type\s+([A-Za-z_][A-Za-z0-9_]*)\b/);
    if (typeMatch?.[1]) {
      headers.push({ name: typeMatch[1], kind: 23, startLine: i });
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

function scanGoCallersFallback(
  resolvedRoot: string,
  absTargetFile: string,
  symbol: string,
  defLineOneBased: number,
  entryBoundaries: string[],
): CallerSlice[] {
  const goFiles = collectTargetFiles(resolvedRoot, [], ['.go']);
  const escaped = symbol.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const callRe = new RegExp(`\\b${escaped}\\b`);
  const slices: CallerSlice[] = [];

  for (const absFile of goFiles) {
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

export async function getGoSymbolCallers(
  rootDir: string,
  filePath: string,
  symbol: string,
  entryBoundaries: string[],
  createLspClient: LspClientFactory = DEFAULT_GO_LSP_FACTORY,
): Promise<CallerSlice[]> {
  const resolvedRoot = path.resolve(rootDir);
  const absTarget = path.isAbsolute(filePath)
    ? path.resolve(filePath)
    : path.resolve(resolvedRoot, filePath);

  if (!fs.existsSync(absTarget)) return [];
  const source = fs.readFileSync(absTarget, 'utf8');
  const lines = source.split(/\r?\n/);
  const defPos = findGoSymbolDefPos(lines, symbol) ?? { line: 0, character: 0 };

  const lsp = createLspClient();
  try {
    await lsp.initialize(resolvedRoot);
    lsp.openDocument?.(absTarget, 'go', source);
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
    return scanGoCallersFallback(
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

export async function analyzeGoStructureSignals(
  rootDir: string,
  paths: string[],
  createLspClient?: LspClientFactory,
): Promise<{ findings: Finding<StructureAction>[]; warnings: string[] }> {
  const resolvedRoot = path.resolve(rootDir);
  const absFiles = collectTargetFiles(resolvedRoot, paths, ['.go']);
  const allGoFiles = collectTargetFiles(resolvedRoot, [], ['.go']);
  const findings: Finding<StructureAction>[] = [];
  const warnings: string[] = [];

  const fileContents = new Map<string, string>();
  for (const file of allGoFiles) {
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
        `Go LSP initialization skipped: ${err instanceof Error ? err.message : String(err)}`,
      );
      lsp = undefined;
    }
  }

  try {
    for (const absFile of absFiles) {
      const normAbs = path.resolve(absFile);
      const relPath = normalizeToPosixPath(path.relative(resolvedRoot, normAbs));
      if (relPath.endsWith('_test.go')) continue;

      const source = fileContents.get(normAbs);
      if (!source) continue;

      let symbols: LspDocumentSymbol[] = [];
      if (lsp) {
        try {
          lsp.openDocument?.(normAbs, 'go', source);
          symbols = await lsp.documentSymbols(normAbs);
        } catch {
          symbols = [];
        }
      }
      if (symbols.length === 0) {
        symbols = extractGoTopLevelSymbols(source);
      }

      const components = computeDisconnectedSymbolComponents(symbols, source);
      const baseNoExt = path.basename(relPath, '.go').toLowerCase();

      // 1. Dumping ground file detector
      if (
        GO_DUMPING_GROUND_NAMES.has(baseNoExt) &&
        symbols.length >= 6 &&
        components.length >= 2
      ) {
        findings.push({
          id: createFindingId(['structure', 'go-dumping-ground', relPath]),
          language: 'go',
          pack: 'structure',
          scope: 'file',
          ruleId: 'go-dumping-ground-file',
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
          rationale: `Dumping-ground file "${relPath}" defines ${symbols.length} symbols across ${components.length} disconnected components; split functions into domain packages.`,
          autofixable: false,
        });
        continue;
      }

      // 2. Cohesion split detector (Guardrail 8)
      if (symbols.length >= 6 && components.length >= 2) {
        const componentGroups = components.map((g) => g.join('+')).join('|');
        findings.push({
          id: createFindingId(['structure', 'go-cohesion-split', relPath]),
          language: 'go',
          pack: 'structure',
          scope: 'file',
          ruleId: 'go-disconnected-cohesion-god-file',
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
          rationale: `Go file splits into ${components.length} disconnected symbol subgraphs (${componentGroups}); consider splitting by cohesive responsibility.`,
          autofixable: false,
        });
      }

      // 3. Shallow wrapper detector (<= 25 non-empty non-comment lines, 1 symbol, 1 caller)
      const nonEmptyLines = source
        .split(/\r?\n/)
        .filter((l) => l.trim().length > 0 && !l.trim().startsWith('//')).length;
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
            id: createFindingId(['structure', 'go-shallow-file', relPath]),
            language: 'go',
            pack: 'structure',
            scope: 'file',
            ruleId: 'go-shallow-wrapper-file',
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
            rationale: `Shallow Go wrapper "${relPath}" (${nonEmptyLines} lines, symbol "${symName}") has a single caller (${referencingFiles[0]}); consider merging into caller file.`,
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

async function renameGoFile(client: LspClient, root: string, from: string, to: string) {
  try {
    return await applyLspFileRename(client, root, 'go', from, to);
  } catch (error) {
    // gopls v0.25 reports method-not-found for willRenameFiles. A simple
    // file rename inside a Go package needs no import edits. Exclude hidden
    // files and suffixes that might select a build target or a test file.
    const plain = (file: string) => /^[a-zA-Z0-9]+\.go$/.test(path.basename(file));
    if (!(error instanceof Error) || !/method not found.*WillRenameFiles/i.test(error.message) ||
        path.dirname(from) !== path.dirname(to) || !plain(from) || !plain(to)) {
      throw error;
    }
    return applyWorkspaceEdit({ documentChanges: [{
      kind: 'rename', oldUri: pathToFileURL(from).href, newUri: pathToFileURL(to).href,
    }] }, root);
  }
}

export async function applyGoDeterministicFix(
  rootDir: string,
  findings: Finding[],
  createLspClient: LspClientFactory = DEFAULT_GO_LSP_FACTORY,
): Promise<ApplyResult> {
  const resolvedRoot = path.resolve(rootDir);
  const appliedIds: string[] = [];
  const skippedIds: string[] = [];
  const modifiedFiles = new Set<string>();
  const notes: string[] = [];

  const renameFindings = findings.filter(
    (f) => f.proposedAction === 'RENAME_TO_DOMAIN' && f.targets.length >= 2,
  );
  const unhandledFindings = findings.filter(
    (f) => !(f.proposedAction === 'RENAME_TO_DOMAIN' && f.targets.length >= 2),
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
        `gopls LSP unavailable for lossless rename (${err instanceof Error ? err.message : String(err)}); skipped rename findings.`,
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
          const changed = await renameGoFile(lsp, resolvedRoot, fromAbs, toAbs);
          for (const file of changed) modifiedFiles.add(file);
          appliedIds.push(finding.id);
          notes.push(`Renamed ${fromRel} -> ${toRel} in Go workspace.`);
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

  return {
    appliedIds,
    skippedIds,
    modifiedFiles: Array.from(modifiedFiles).sort(),
    notes,
  };
}
