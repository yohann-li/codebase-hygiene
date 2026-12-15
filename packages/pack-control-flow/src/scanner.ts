import path from 'node:path';
import {
  arbitrateFindings,
  normalizeToPosixPath,
  summarizeFindings,
  type Finding,
  type HygieneConfig,
  type LanguageAdapter,
  type ScanReport,
} from '@hygiene/core';
import {
  attachRuntimeStats,
  collectTargetFiles,
  getGitBlameContext,
  loadRuntimeStats,
  scanLegacySunsetTags,
} from '@hygiene/shared-analyzers';
import {
  clusterDiscriminantAxes,
  detectModelAsDataCandidates,
} from './axis-clustering.js';

export interface ScanControlFlowOptions {
  rootDir: string;
  paths?: string[];
  config: HygieneConfig;
  adapters: LanguageAdapter[];
  runtimeStatsPath?: string;
  enrichGitBlame?: boolean;
  enrichCallers?: boolean;
}

function isInEntryBoundary(filePath: string, boundaries: string[]): boolean {
  const norm = normalizeToPosixPath(filePath);
  return boundaries.some((pattern) => {
    const clean = normalizeToPosixPath(pattern).replace(/\/\*\*$/, '');
    return norm === clean || norm.startsWith(`${clean}/`);
  });
}

export async function scanControlFlowPack(
  options: ScanControlFlowOptions,
): Promise<ScanReport> {
  const resolvedRoot = path.resolve(options.rootDir);
  const paths = options.paths ?? [];
  const warnings: string[] = [];
  const rawFindings: Finding[] = [];

  for (const adapter of options.adapters) {
    const adapterFindings = await adapter.scanControlFlow(resolvedRoot, paths);
    rawFindings.push(...adapterFindings);
    const maybeAdapter = adapter as LanguageAdapter & {
      consumeWarnings?: () => string[];
    };
    if (typeof maybeAdapter.consumeWarnings === 'function') {
      warnings.push(...maybeAdapter.consumeWarnings());
    }

    const files = collectTargetFiles(resolvedRoot, paths, adapter.fileExtensions);
    const minDistinct = options.config.guardrails.ruleOfThree ? 3 : 2;
    const clustered = clusterDiscriminantAxes(
      resolvedRoot,
      files,
      minDistinct,
      adapter.language,
    );
    rawFindings.push(...clustered.findings);

    const modelCandidates = detectModelAsDataCandidates(
      resolvedRoot,
      files,
      adapter.language,
    );
    rawFindings.push(...modelCandidates);

    const legacySunsetFindings = scanLegacySunsetTags({
      rootDir: resolvedRoot,
      paths,
      legacyAclDir: options.config.architecture.legacyAclDir,
      sunsetGraceDays: options.config.baseline.sunsetGraceDays,
      extensions: adapter.fileExtensions,
      languageName: adapter.language,
    });
    rawFindings.push(...legacySunsetFindings);
  }

  // Boundary classification tagger (Parse at entry shell, Fail Fast inside core)
  let enriched = rawFindings.map((finding) => {
    const primary = finding.targets[0];
    if (!primary) return finding;
    const inBoundary = isInEntryBoundary(
      primary.filePath,
      options.config.architecture.entryBoundaries,
    );
    if (
      inBoundary &&
      (finding.ruleId === 'ts-env-version-probe' ||
        finding.evidence.staticSignals.includes('env-or-runtime-probe'))
    ) {
      return {
        ...finding,
        tier: 'C' as const,
        proposedAction: 'FLATTEN_ONLY',
        evidence: {
          ...finding.evidence,
          staticSignals: [...finding.evidence.staticSignals, 'inside-entry-boundary'],
        },
      };
    }
    if (
      !inBoundary &&
      (finding.ruleId === 'ts-nullish-fallback-default' ||
        finding.ruleId === 'ts-default-object-param' ||
        finding.evidence.staticSignals.includes('fallback-default') ||
        finding.evidence.staticSignals.includes('default-mutable-or-object-param'))
    ) {
      return {
        ...finding,
        evidence: {
          ...finding.evidence,
          staticSignals: [
            ...finding.evidence.staticSignals,
            'outside-entry-boundary:trace-callers',
          ],
        },
      };
    }
    return finding;
  });

  if (options.enrichCallers !== false) {
    const adapterByLang = new Map(
      options.adapters.map((a) => [a.language, a]),
    );
    const callerCache = new Map<string, Awaited<ReturnType<LanguageAdapter['getSymbolCallers']>>>();
    let lookups = 0;

    for (const finding of enriched) {
      if (lookups >= 20) break;
      const primary = finding.targets[0];
      if (!primary?.symbol) continue;
      if (
        finding.ruleId !== 'ts-nullish-fallback-default' &&
        finding.ruleId !== 'ts-default-object-param' &&
        !finding.evidence.staticSignals.includes('fallback-default') &&
        !finding.evidence.staticSignals.includes('default-mutable-or-object-param')
      ) {
        continue;
      }
      if (
        isInEntryBoundary(
          primary.filePath,
          options.config.architecture.entryBoundaries,
        )
      ) {
        continue;
      }

      const adapter = adapterByLang.get(finding.language as LanguageAdapter['language']);
      if (!adapter) continue;

      const cacheKey = `${finding.language}:${primary.filePath}:${primary.symbol}`;
      let callers = callerCache.get(cacheKey);
      if (!callers) {
        lookups += 1;
        try {
          callers = await adapter.getSymbolCallers(primary.filePath, primary.symbol);
        } catch {
          callers = [];
        }
        callerCache.set(cacheKey, callers);
      }

      if (callers.some((c) => c.isEntryBoundary)) {
        finding.evidence.staticSignals.push('upstream-caller-is-entry-boundary');
        finding.proposedAction = 'HOIST_TO_BOUNDARY';
      } else if (callers.length > 0) {
        finding.evidence.staticSignals.push(
          `upstream-callers-internal:${callers.length}`,
        );
      }
    }
  }

  if (options.runtimeStatsPath) {
    try {
      const stats = loadRuntimeStats(
        path.isAbsolute(options.runtimeStatsPath)
          ? options.runtimeStatsPath
          : path.resolve(resolvedRoot, options.runtimeStatsPath),
        resolvedRoot,
      );
      enriched = attachRuntimeStats(enriched, stats);
    } catch (error) {
      warnings.push(
        `Runtime stats skipped: ${error instanceof Error ? error.message : String(error)}`,
      );
    }
  }

  const arbitrated = arbitrateFindings(enriched, options.config);

  if (options.enrichGitBlame !== false) {
    const blameLimit = Math.min(arbitrated.findings.length, 40);
    await Promise.all(
      arbitrated.findings.slice(0, blameLimit).map(async (finding) => {
        const primary = finding.targets[0];
        if (!primary || finding.evidence.gitContext) return;
        const gitCtx = await getGitBlameContext(
          resolvedRoot,
          primary.filePath,
          primary.startLine ?? 1,
        );
        if (gitCtx) {
          finding.evidence.gitContext = gitCtx;
        }
      }),
    );
  }

  return {
    pack: 'control-flow',
    paths,
    rootDir: resolvedRoot,
    generatedAt: new Date().toISOString(),
    findings: arbitrated.findings,
    summary: summarizeFindings(arbitrated.findings),
    warnings,
  };
}
