import path from 'node:path';
import {
  arbitrateFindings,
  createFindingId,
  summarizeFindings,
  type Finding,
  type HygieneConfig,
  type LanguageAdapter,
  type ScanReport,
  type StructureAction,
} from '@hygiene/core';
import { analyzeGitCoChange, runLsLint } from '@hygiene/shared-analyzers';

export interface ScanStructureOptions {
  rootDir: string;
  paths?: string[];
  config: HygieneConfig;
  adapters: LanguageAdapter[];
  gitHistoryLimit?: number;
}

export async function scanStructurePack(
  options: ScanStructureOptions,
): Promise<ScanReport> {
  const resolvedRoot = path.resolve(options.rootDir);
  const paths = options.paths ?? [];
  const warnings: string[] = [];
  const rawFindings: Finding[] = [];

  const lsLintRes = await runLsLint(resolvedRoot);
  rawFindings.push(...lsLintRes.findings);
  warnings.push(...lsLintRes.warnings);

  const coChangeRes = await analyzeGitCoChange(resolvedRoot, {
    maxCommits: options.gitHistoryLimit ?? 300,
    minSharedCommits: 3,
    minScore: 0.5,
  });
  warnings.push(...coChangeRes.warnings);

  for (const pair of coChangeRes.pairs) {
    if (pair.sameDirectory) continue;
    const finding: Finding<StructureAction> = {
      id: createFindingId(['structure', 'co-change', pair.fileA, pair.fileB]),
      language: 'generic',
      pack: 'structure',
      scope: 'directory',
      ruleId: 'git-temporal-coupling',
      targets: [{ filePath: pair.fileA }, { filePath: pair.fileB }],
      evidence: {
        staticSignals: [
          `co-change-score:${pair.coChangeScore}`,
          `shared-commits:${pair.sharedCommits}`,
          `architecture-style:${options.config.architecture.style}`,
        ],
        gitContext: {
          lastModifiedAt: new Date().toISOString(),
          coChangeScore: pair.coChangeScore,
        },
      },
      tier: 'B',
      proposedAction: 'CO_LOCATE_BY_CHANGE',
      confidence: pair.coChangeScore >= 0.75 ? 'high' : 'medium',
      rationale: `Files co-change in ${pair.sharedCommits} commits (score ${pair.coChangeScore}) across separate directories; consider vertical co-location.`,
      autofixable: false,
    };
    rawFindings.push(finding);
  }

  for (const adapter of options.adapters) {
    const adapterFindings = await adapter.scanStructure(resolvedRoot, paths);
    rawFindings.push(...adapterFindings);
    const maybeAdapter = adapter as LanguageAdapter & {
      consumeWarnings?: () => string[];
    };
    if (typeof maybeAdapter.consumeWarnings === 'function') {
      warnings.push(...maybeAdapter.consumeWarnings());
    }
  }

  const arbitrated = arbitrateFindings(rawFindings, options.config);

  return {
    pack: 'structure',
    paths,
    rootDir: resolvedRoot,
    generatedAt: new Date().toISOString(),
    findings: arbitrated.findings,
    summary: summarizeFindings(arbitrated.findings),
    warnings,
  };
}
