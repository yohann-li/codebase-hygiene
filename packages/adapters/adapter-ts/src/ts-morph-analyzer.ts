import { applySourceFixes } from '@hygiene/shared-analyzers';
import fs from 'node:fs';
import path from 'node:path';
import {
  Node,
  Project,
  SyntaxKind,
  type SourceFile,
} from 'ts-morph';
import {
  createFindingId,
  normalizeToPosixPath,
  type ApplyResult,
  type CallerSlice,
  type Finding,
  type HygieneConfig,
  type StructureAction,
} from '@hygiene/core';
import { collectTargetFiles } from '@hygiene/shared-analyzers';

const TS_EXTENSIONS = ['.ts', '.tsx', '.mts', '.cts'];

function createTsProject(rootDir: string, targetFiles: string[]): Project {
  const tsconfigPath = path.join(rootDir, 'tsconfig.json');
  const project = fs.existsSync(tsconfigPath)
    ? new Project({
        tsConfigFilePath: tsconfigPath,
        skipAddingFilesFromTsConfig: true,
      })
    : new Project({
        compilerOptions: {
          allowJs: true,
          target: 99,
          module: 199,
        },
      });

  for (const file of targetFiles) {
    if (!project.getSourceFile(file)) {
      project.addSourceFileAtPath(file);
    }
  }
  return project;
}

function matchesGlobPrefix(filePath: string, patterns: string[]): boolean {
  const norm = normalizeToPosixPath(filePath);
  return patterns.some((pattern) => {
    const clean = normalizeToPosixPath(pattern).replace(/\/\*\*$/, '');
    return norm === clean || norm.startsWith(`${clean}/`);
  });
}

export async function getTsSymbolCallers(
  rootDir: string,
  filePath: string,
  symbol: string,
  entryBoundaries: string[] = ['src/api/**', 'src/db/**', 'src/env.ts'],
): Promise<CallerSlice[]> {
  const resolvedRoot = path.resolve(rootDir);
  const absTarget = path.isAbsolute(filePath)
    ? path.resolve(filePath)
    : path.resolve(resolvedRoot, filePath);

  if (!fs.existsSync(absTarget)) {
    return [];
  }

  const allFiles = collectTargetFiles(resolvedRoot, [], TS_EXTENSIONS);
  const project = createTsProject(resolvedRoot, allFiles);
  const sourceFile = project.getSourceFile(absTarget);
  if (!sourceFile) {
    return [];
  }

  const targetNode = findNamedDeclarationNode(sourceFile, symbol);
  if (!targetNode || !Node.isReferenceFindable(targetNode)) {
    return [];
  }

  const slices: CallerSlice[] = [];
  const seen = new Set<string>();
  const refGroups = targetNode.findReferences();

  for (const group of refGroups) {
    for (const ref of group.getReferences()) {
      if (ref.isDefinition()) continue;
      const refNode = ref.getNode();
      const refFile = ref.getSourceFile();
      const relPath = normalizeToPosixPath(
        path.relative(resolvedRoot, refFile.getFilePath()),
      );
      const line = refNode.getStartLineNumber();
      const key = `${relPath}:${line}`;
      if (seen.has(key)) continue;
      seen.add(key);

      const enclosingFn =
        refNode.getFirstAncestorByKind(SyntaxKind.FunctionDeclaration)?.getName() ??
        refNode.getFirstAncestorByKind(SyntaxKind.MethodDeclaration)?.getName() ??
        refNode.getFirstAncestorByKind(SyntaxKind.VariableDeclaration)?.getName();

      const lineText =
        refFile.getFullText().split(/\r?\n/)[line - 1]?.trim() ?? refNode.getText();

      slices.push({
        filePath: relPath,
        line,
        callerSymbol: enclosingFn,
        snippet: lineText.slice(0, 160),
        isEntryBoundary: matchesGlobPrefix(relPath, entryBoundaries),
      });
    }
  }

  return slices;
}

function findNamedDeclarationNode(sourceFile: SourceFile, symbol: string): Node | undefined {
  const fn = sourceFile.getFunction(symbol);
  if (fn) return fn;

  const cls = sourceFile.getClass(symbol);
  if (cls) return cls;

  const iface = sourceFile.getInterface(symbol);
  if (iface) return iface;

  const typeAlias = sourceFile.getTypeAlias(symbol);
  if (typeAlias) return typeAlias;

  const varDecl = sourceFile.getVariableDeclaration(symbol);
  if (varDecl) return varDecl;

  const enumDecl = sourceFile.getEnum(symbol);
  if (enumDecl) return enumDecl;

  return undefined;
}

function getTopLevelSymbolNames(sourceFile: SourceFile): Array<{ name: string; node: Node }> {
  const items: Array<{ name: string; node: Node }> = [];

  for (const fn of sourceFile.getFunctions()) {
    const name = fn.getName();
    if (name) items.push({ name, node: fn });
  }
  for (const cls of sourceFile.getClasses()) {
    const name = cls.getName();
    if (name) items.push({ name, node: cls });
  }
  for (const stmt of sourceFile.getVariableStatements()) {
    for (const decl of stmt.getDeclarations()) {
      const init = decl.getInitializer();
      if (
        init &&
        (Node.isArrowFunction(init) || Node.isFunctionExpression(init))
      ) {
        items.push({ name: decl.getName(), node: decl });
      }
    }
  }
  return items;
}

function partitionConnectedComponents(
  items: Array<{ name: string; node: Node }>,
): string[][] {
  if (items.length === 0) return [];
  if (items.length === 1) return [[items[0]!.name]];
  const names = items.map((i) => i.name);
  const adj = new Map<string, Set<string>>();
  for (const name of names) {
    adj.set(name, new Set());
  }

  for (const item of items) {
    const identifiers = item.node
      .getDescendantsOfKind(SyntaxKind.Identifier)
      .map((id) => id.getText());
    for (const id of identifiers) {
      if (id !== item.name && adj.has(id)) {
        adj.get(item.name)!.add(id);
        adj.get(id)!.add(item.name);
      }
    }
  }

  const visited = new Set<string>();
  const groups: string[][] = [];
  for (const name of names) {
    if (visited.has(name)) continue;
    const group: string[] = [];
    const queue = [name];
    visited.add(name);
    while (queue.length > 0) {
      const cur = queue.shift()!;
      group.push(cur);
      for (const neighbor of adj.get(cur) ?? []) {
        if (!visited.has(neighbor)) {
          visited.add(neighbor);
          queue.push(neighbor);
        }
      }
    }
    groups.push(group.sort());
  }

  return groups;
}

export async function analyzeTsStructureSignals(
  rootDir: string,
  paths: string[],
  _config?: HygieneConfig,
): Promise<{ findings: Finding<StructureAction>[]; warnings: string[] }> {
  const resolvedRoot = path.resolve(rootDir);
  const files = collectTargetFiles(resolvedRoot, paths, TS_EXTENSIONS).filter(
    (f) => !f.endsWith('.d.ts') && !/\.(test|spec)\.[cm]?tsx?$/i.test(f),
  );
  if (files.length === 0) {
    return { findings: [], warnings: [] };
  }

  const project = createTsProject(resolvedRoot, files);
  const findings: Finding<StructureAction>[] = [];
  const warnings: string[] = [];

  for (const absFile of files) {
    const sourceFile = project.getSourceFile(absFile);
    if (!sourceFile) continue;

    const relPath = normalizeToPosixPath(path.relative(resolvedRoot, absFile));
    const baseName = path.posix.basename(relPath);
    const exportedDecls = sourceFile.getExportedDeclarations();
    const exportedCount = exportedDecls.size;
    const topLevelItems = getTopLevelSymbolNames(sourceFile);
    const componentGroups = partitionConnectedComponents(topLevelItems);
    const components = componentGroups.length;

    // 1. Dumping ground detection (utils / helpers / common with >= 5 exports)
    if (/^(utils|helpers|common)(\.[a-z0-9_-]+)?\.[cm]?tsx?$/i.test(baseName) && exportedCount >= 5) {
      findings.push({
        id: createFindingId(['structure', 'dumping-ground', relPath]),
        language: 'typescript',
        pack: 'structure',
        scope: 'file',
        ruleId: 'ts-dumping-ground-file',
        targets: [{ filePath: relPath }],
        evidence: {
          staticSignals: [
            `dumping-ground-filename:${baseName}`,
            `exported-symbols:${exportedCount}`,
            `disconnected-components:${components}`,
          ],
        },
        tier: 'B',
        proposedAction: 'DISSOLVE_DUMPING_GROUND',
        confidence: 'high',
        rationale: `Dumping-ground file "${baseName}" exports ${exportedCount} symbols across ${components} disconnected symbol groups; dissolve functions back into caller domains.`,
        autofixable: false,
      });
      continue;
    }

    // 2. Cohesion split detection (only when disconnected components >= 2 and >= 6 symbols)
    if (topLevelItems.length >= 6 && components >= 2) {
      const groupSummary = componentGroups.map((g) => g.join('+')).join('|');
      findings.push({
        id: createFindingId(['structure', 'cohesion-split', relPath]),
        language: 'typescript',
        pack: 'structure',
        scope: 'file',
        ruleId: 'ts-disconnected-cohesion-god-file',
        targets: [{ filePath: relPath }],
        evidence: {
          staticSignals: [
            `disconnected-components:${components}`,
            `top-level-symbols:${topLevelItems.length}`,
            `component-groups:${groupSummary}`,
          ],
        },
        tier: 'B',
        proposedAction: 'SPLIT_BY_COHESION',
        confidence: components >= 3 ? 'high' : 'medium',
        rationale: `File has ${topLevelItems.length} top-level symbols partitioned into ${components} disconnected symbol subgraphs (${groupSummary}).`,
        autofixable: false,
      });
    }

    // 3. Shallow single-export wrapper file detection
    const nonEmptyLines = sourceFile
      .getFullText()
      .split(/\r?\n/)
      .filter((l) => l.trim().length > 0).length;

    if (exportedCount === 1 && nonEmptyLines > 0 && nonEmptyLines <= 25 && baseName !== 'index.ts') {
      const [exportedName, decls] = Array.from(exportedDecls.entries())[0]!;
      const primaryDecl = decls[0];
      if (primaryDecl && Node.isReferenceFindable(primaryDecl)) {
        const externalFiles = new Set<string>();
        for (const group of primaryDecl.findReferences()) {
          for (const ref of group.getReferences()) {
            if (ref.isDefinition()) continue;
            const refPath = normalizeToPosixPath(
              path.relative(resolvedRoot, ref.getSourceFile().getFilePath()),
            );
            if (refPath !== relPath) {
              externalFiles.add(refPath);
            }
          }
        }

        if (externalFiles.size === 1) {
          const singleCaller = Array.from(externalFiles)[0]!;
          findings.push({
            id: createFindingId(['structure', 'shallow-file', relPath, exportedName]),
            language: 'typescript',
            pack: 'structure',
            scope: 'file',
            ruleId: 'ts-shallow-single-caller-file',
            targets: [
              { filePath: relPath, symbol: exportedName },
              { filePath: singleCaller },
            ],
            evidence: {
              staticSignals: [
                `non-empty-lines:${nonEmptyLines}`,
                `single-external-caller:${singleCaller}`,
              ],
            },
            tier: 'B',
            proposedAction: 'MERGE_SHALLOW_FILES',
            confidence: 'medium',
            rationale: `Shallow module (${nonEmptyLines} lines, 1 export "${exportedName}") is only referenced by ${singleCaller}.`,
            autofixable: false,
          });
        }
      }
    }
  }

  return { findings, warnings };
}

export async function applyTsDeterministicFix(
  rootDir: string,
  findings: Finding[],
): Promise<ApplyResult> {
  const resolvedRoot = path.resolve(rootDir);
  const { appliedIds, skippedIds, modifiedFiles: edited, notes } = applySourceFixes(
    resolvedRoot,
    findings.filter((f) => f.ruleId === '@typescript-eslint/no-unnecessary-condition'),
  );
  const modifiedFiles = new Set(edited);

  const renameCandidates = findings.filter(
    (f) => f.autofixable && f.proposedAction === 'RENAME_TO_DOMAIN' && f.targets.length >= 2,
  );
  const deleteCandidates = findings.filter(
    (f) => f.autofixable && f.ruleId !== '@typescript-eslint/no-unnecessary-condition' &&
      f.proposedAction === 'DELETE' && Boolean(f.targets[0]?.symbol),
  );

  if (renameCandidates.length > 0 || deleteCandidates.length > 0) {
    const allFiles = collectTargetFiles(resolvedRoot, [], TS_EXTENSIONS);
    const project = createTsProject(resolvedRoot, allFiles);

    for (const finding of renameCandidates) {
      const fromTarget = finding.targets[0];
      const toTarget = finding.targets[1];
      if (!fromTarget || !toTarget) {
        skippedIds.push(finding.id);
        continue;
      }

      const absFrom = path.resolve(resolvedRoot, fromTarget.filePath);
      const absTo = path.resolve(resolvedRoot, toTarget.filePath);
      const sf = project.getSourceFile(absFrom);
      if (!sf) {
        skippedIds.push(finding.id);
        notes.push(`Source file not found for ${finding.id}: ${fromTarget.filePath}`);
        continue;
      }

      sf.move(absTo, { overwrite: false });
      appliedIds.push(finding.id);
      modifiedFiles.add(fromTarget.filePath);
      modifiedFiles.add(toTarget.filePath);
    }

    for (const finding of deleteCandidates) {
      const target = finding.targets[0];
      if (!target?.symbol) {
        skippedIds.push(finding.id);
        continue;
      }

      const absFile = path.resolve(resolvedRoot, target.filePath);
      const sf = project.getSourceFile(absFile);
      if (!sf) {
        skippedIds.push(finding.id);
        notes.push(`Source file not found for ${finding.id}: ${target.filePath}`);
        continue;
      }

      const decl = findNamedDeclarationNode(sf, target.symbol);
      if (!decl) {
        skippedIds.push(finding.id);
        notes.push(`Symbol "${target.symbol}" not found in ${target.filePath} for ${finding.id}`);
        continue;
      }

      if (
        Node.isFunctionDeclaration(decl) ||
        Node.isClassDeclaration(decl) ||
        Node.isInterfaceDeclaration(decl) ||
        Node.isTypeAliasDeclaration(decl) ||
        Node.isEnumDeclaration(decl)
      ) {
        decl.remove();
      } else if (Node.isVariableDeclaration(decl)) {
        const stmt = decl.getVariableStatement();
        if (stmt && stmt.getDeclarations().length === 1) {
          stmt.remove();
        } else {
          decl.remove();
        }
      } else {
        skippedIds.push(finding.id);
        notes.push(`Unsupported declaration kind for deterministic DELETE on ${target.symbol}`);
        continue;
      }

      sf.fixUnusedIdentifiers();
      appliedIds.push(finding.id);
      modifiedFiles.add(target.filePath);
    }

    if (appliedIds.length > 0) {
      await project.save();
    }
  }

  for (const finding of findings) {
    if (!appliedIds.includes(finding.id) && !skippedIds.includes(finding.id)) {
      skippedIds.push(finding.id);
      notes.push(
        `Skipped ${finding.id} (${finding.proposedAction ?? 'UNASSIGNED'}): requires agent/manual semantic transformation or external fixer.`,
      );
    }
  }

  return {
    appliedIds,
    skippedIds,
    modifiedFiles: Array.from(modifiedFiles),
    notes,
  };
}
