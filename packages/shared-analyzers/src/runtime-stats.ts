import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { normalizeToPosixPath, type Finding } from '@hygiene/core';
import { z } from 'zod';

export const RuntimeStatsSchema = z.record(
  z.string(),
  z.number().int().nonnegative(),
);
export type RuntimeStatsMap = z.infer<typeof RuntimeStatsSchema>;

const V8RangeSchema = z.object({
  startOffset: z.number().int().nonnegative(),
  endOffset: z.number().int().nonnegative(),
  count: z.number().int().nonnegative(),
});

const V8FunctionSchema = z.object({
  functionName: z.string().optional(),
  ranges: z.array(V8RangeSchema),
});

const V8CoverageSchema = z.object({
  result: z.array(
    z.object({
      url: z.string(),
      functions: z.array(V8FunctionSchema),
    }),
  ),
});

const IstanbulLocSchema = z.object({
  start: z.object({ line: z.number().int().positive() }),
});

const IstanbulFileSchema = z.object({
  path: z.string().optional(),
  statementMap: z.record(z.string(), IstanbulLocSchema).optional(),
  s: z.record(z.string(), z.number().int().nonnegative()).optional(),
  branchMap: z
    .record(
      z.string(),
      z.object({
        loc: IstanbulLocSchema.optional(),
        locations: z.array(IstanbulLocSchema).optional(),
      }),
    )
    .optional(),
  b: z.record(z.string(), z.array(z.number().int().nonnegative())).optional(),
  fnMap: z
    .record(
      z.string(),
      z.object({
        name: z.string().optional(),
        decl: IstanbulLocSchema.optional(),
        loc: IstanbulLocSchema.optional(),
      }),
    )
    .optional(),
  f: z.record(z.string(), z.number().int().nonnegative()).optional(),
});

const IstanbulCoverageSchema = z.record(z.string(), IstanbulFileSchema);

const ApmEntrySchema = z.object({
  filePath: z.string().min(1),
  line: z.number().int().positive().optional(),
  symbol: z.string().min(1).optional(),
  hits30d: z.number().int().nonnegative().optional(),
  count: z.number().int().nonnegative().optional(),
});

const ApmExportSchema = z.union([
  z.object({ entries: z.array(ApmEntrySchema) }),
  z.array(ApmEntrySchema),
]);

function toRelativePosixPath(fileOrUrl: string, resolvedRoot: string): string | undefined {
  let fsPath = fileOrUrl;
  if (fileOrUrl.startsWith('file://')) {
    try {
      fsPath = fileURLToPath(fileOrUrl);
    } catch {
      try {
        fsPath = decodeURIComponent(new URL(fileOrUrl).pathname);
      } catch {
        return undefined;
      }
    }
  } else if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(fileOrUrl) && !path.isAbsolute(fileOrUrl)) {
    // Non-file scheme such as node:internal/...
    return undefined;
  }

  if (path.isAbsolute(fsPath)) {
    const rel = normalizeToPosixPath(path.relative(resolvedRoot, fsPath));
    // Handle cross-platform URL pathname like /tmp/foo when running tests on Windows
    if (rel.startsWith('../') && fileOrUrl.startsWith('file:///') && !/^file:\/\/\/[a-zA-Z]:/.test(fileOrUrl)) {
      const urlPath = decodeURIComponent(new URL(fileOrUrl).pathname).replace(/^\/+/, '');
      return normalizeToPosixPath(urlPath);
    }
    return rel;
  }

  return normalizeToPosixPath(fsPath);
}

function resolveDiskPath(fileOrUrl: string, resolvedRoot: string): string | undefined {
  let fsPath = fileOrUrl;
  if (fileOrUrl.startsWith('file://')) {
    try {
      fsPath = fileURLToPath(fileOrUrl);
    } catch {
      return undefined;
    }
  }
  const abs = path.isAbsolute(fsPath)
    ? fsPath
    : path.resolve(resolvedRoot, fsPath);
  return fs.existsSync(abs) ? abs : undefined;
}

function buildLineStarts(content: string): number[] {
  const starts = [0];
  for (let i = 0; i < content.length; i++) {
    if (content.charCodeAt(i) === 10) {
      starts.push(i + 1);
    }
  }
  return starts;
}

function offsetToLine(lineStarts: number[], offset: number): number {
  let low = 0;
  let high = lineStarts.length - 1;
  while (low <= high) {
    const mid = (low + high) >> 1;
    if (lineStarts[mid]! <= offset) {
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }
  return Math.max(1, high + 1);
}

function mergeMax(target: RuntimeStatsMap, key: string, value: number): void {
  const prev = target[key];
  target[key] = prev === undefined ? value : Math.max(prev, value);
}

function appendUniqueSignals(existing: string[], additions: string[]): string[] {
  const out = [...existing];
  for (const sig of additions) {
    if (!out.includes(sig)) {
      out.push(sig);
    }
  }
  return out;
}

function isRecord(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}

function parseV8Coverage(raw: unknown, resolvedRoot: string): RuntimeStatsMap | undefined {
  const parsed = V8CoverageSchema.safeParse(raw);
  if (!parsed.success) return undefined;

  const map: RuntimeStatsMap = {};
  const lineStartsCache = new Map<string, number[] | null>();

  for (const script of parsed.data.result) {
    if (!script.url.startsWith('file://')) continue;
    const relPath = toRelativePosixPath(script.url, resolvedRoot);
    if (!relPath) continue;

    const diskPath = resolveDiskPath(script.url, resolvedRoot);
    let lineStarts = diskPath ? lineStartsCache.get(diskPath) : null;
    if (diskPath && lineStarts === undefined) {
      try {
        lineStarts = buildLineStarts(fs.readFileSync(diskPath, 'utf8'));
      } catch {
        lineStarts = null;
      }
      lineStartsCache.set(diskPath, lineStarts);
    }

    for (const fn of script.functions) {
      if (fn.ranges.length === 0) continue;
      const fnHits = fn.ranges.reduce((max, r) => Math.max(max, r.count), 0);
      if (fn.functionName && fn.functionName.trim().length > 0) {
        mergeMax(map, `${relPath}#${fn.functionName}`, fnHits);
      }
      if (lineStarts) {
        for (const range of fn.ranges) {
          const line = offsetToLine(lineStarts, range.startOffset);
          mergeMax(map, `${relPath}:${line}`, range.count);
        }
      }
    }
  }

  return map;
}

function looksLikeIstanbulCoverage(raw: unknown): boolean {
  if (!isRecord(raw)) return false;
  const values = Object.values(raw);
  if (values.length === 0) return false;
  return values.some(
    (v) =>
      isRecord(v) &&
      (('statementMap' in v && 's' in v) ||
        ('branchMap' in v && 'b' in v) ||
        ('fnMap' in v && 'f' in v)),
  );
}

function parseIstanbulCoverage(
  raw: unknown,
  resolvedRoot: string,
): RuntimeStatsMap | undefined {
  if (!looksLikeIstanbulCoverage(raw)) return undefined;
  const parsed = IstanbulCoverageSchema.safeParse(raw);
  if (!parsed.success) return undefined;

  const map: RuntimeStatsMap = {};
  const zeroBranchLines = new Set<string>();

  for (const [keyPath, fileCov] of Object.entries(parsed.data)) {
    const relPath =
      toRelativePosixPath(fileCov.path ?? keyPath, resolvedRoot) ??
      normalizeToPosixPath(keyPath);

    if (fileCov.fnMap && fileCov.f) {
      for (const [id, fnMeta] of Object.entries(fileCov.fnMap)) {
        const count = fileCov.f[id];
        if (count === undefined) continue;
        if (fnMeta.name && fnMeta.name.trim().length > 0 && !fnMeta.name.startsWith('(anonymous')) {
          mergeMax(map, `${relPath}#${fnMeta.name}`, count);
        }
        const declLine = fnMeta.decl?.start.line ?? fnMeta.loc?.start.line;
        if (declLine !== undefined) {
          mergeMax(map, `${relPath}:${declLine}`, count);
        }
      }
    }

    if (fileCov.statementMap && fileCov.s) {
      for (const [id, loc] of Object.entries(fileCov.statementMap)) {
        const count = fileCov.s[id];
        if (count === undefined) continue;
        const lineKey = `${relPath}:${loc.start.line}`;
        if (!zeroBranchLines.has(lineKey)) {
          mergeMax(map, lineKey, count);
        }
      }
    }

    if (fileCov.branchMap && fileCov.b) {
      for (const [id, branchMeta] of Object.entries(fileCov.branchMap)) {
        const counts = fileCov.b[id];
        if (!counts) continue;
        for (let i = 0; i < counts.length; i++) {
          const armCount = counts[i]!;
          const armLine =
            branchMeta.locations?.[i]?.start.line ?? branchMeta.loc?.start.line;
          if (armLine === undefined) continue;
          const lineKey = `${relPath}:${armLine}`;
          if (armCount === 0) {
            zeroBranchLines.add(lineKey);
            map[lineKey] = 0;
          } else if (!zeroBranchLines.has(lineKey)) {
            mergeMax(map, lineKey, armCount);
          }
        }
      }
    }
  }

  return map;
}

function parseApmExport(
  raw: unknown,
  resolvedRoot: string,
): RuntimeStatsMap | undefined {
  const parsed = ApmExportSchema.safeParse(raw);
  if (!parsed.success) return undefined;
  const entries = Array.isArray(parsed.data)
    ? parsed.data
    : parsed.data.entries;

  const map: RuntimeStatsMap = {};
  for (const entry of entries) {
    const relPath =
      toRelativePosixPath(entry.filePath, resolvedRoot) ??
      normalizeToPosixPath(entry.filePath);
    const hits = entry.hits30d ?? entry.count ?? 0;

    if (entry.line !== undefined) {
      mergeMax(map, `${relPath}:${entry.line}`, hits);
    } else if (entry.symbol) {
      mergeMax(map, `${relPath}#${entry.symbol}`, hits);
    } else {
      mergeMax(map, relPath, hits);
    }
  }

  return map;
}

export function parseRuntimeStats(
  raw: unknown,
  rootDir = process.cwd(),
): RuntimeStatsMap {
  const resolvedRoot = path.resolve(rootDir);

  // 1. Flat map (existing contract)
  const flatParsed = RuntimeStatsSchema.safeParse(raw);
  if (flatParsed.success) {
    const normalized: RuntimeStatsMap = {};
    for (const [key, hits] of Object.entries(flatParsed.data)) {
      normalized[normalizeToPosixPath(key)] = hits;
    }
    return normalized;
  }

  // 2. Node / V8 Coverage JSON
  const v8Map = parseV8Coverage(raw, resolvedRoot);
  if (v8Map) return v8Map;

  // 3. Istanbul / NYC / Vitest Coverage JSON
  const istanbulMap = parseIstanbulCoverage(raw, resolvedRoot);
  if (istanbulMap) return istanbulMap;

  // 4. Sentry / APM / Event Counter Export JSON
  const apmMap = parseApmExport(raw, resolvedRoot);
  if (apmMap) return apmMap;

  throw new Error(
    'Unrecognized runtime stats JSON format. Expected flat map, V8 coverage ({ result }), Istanbul coverage, or APM entries.',
  );
}

export function loadRuntimeStats(
  statsPath: string,
  rootDir = process.cwd(),
): RuntimeStatsMap {
  if (!fs.existsSync(statsPath)) {
    throw new Error(`Runtime stats file not found: ${statsPath}`);
  }
  const raw = JSON.parse(fs.readFileSync(statsPath, 'utf8')) as unknown;
  return parseRuntimeStats(raw, rootDir);
}

export function attachRuntimeStats(
  findings: Finding[],
  stats: RuntimeStatsMap,
): Finding[] {
  return findings.map((finding) => {
    const primary = finding.targets[0];
    if (!primary) return finding;

    const lineKey =
      primary.startLine !== undefined
        ? `${primary.filePath}:${primary.startLine}`
        : undefined;
    const symbolKey = primary.symbol
      ? `${primary.filePath}#${primary.symbol}`
      : undefined;

    const hits =
      (lineKey !== undefined ? stats[lineKey] : undefined) ??
      (symbolKey !== undefined ? stats[symbolKey] : undefined) ??
      stats[primary.filePath];

    if (hits === undefined) {
      return finding;
    }

    if (hits === 0) {
      const canPromote =
        finding.proposedAction === 'OBSERVE_FIRST' ||
        finding.proposedAction === 'QUARANTINE_ACL';
      const newSignals = appendUniqueSignals(finding.evidence.staticSignals, [
        'runtime-30d-zero-hits',
        ...(canPromote ? ['runtime-zero-hits-promoted-to-delete'] : []),
      ]);

      return {
        ...finding,
        evidence: {
          ...finding.evidence,
          staticSignals: newSignals,
          runtimeHits30d: 0,
        },
        tier: canPromote ? 'A' : finding.tier,
        proposedAction: canPromote ? 'DELETE' : finding.proposedAction,
        confidence: canPromote ? 'high' : finding.confidence,
      };
    }

    const shouldDowngradeExpired =
      finding.ruleId === 'legacy-sunset-expired' &&
      finding.proposedAction === 'DELETE';

    const newSignals = appendUniqueSignals(finding.evidence.staticSignals, [
      `runtime-30d-hits:${hits}`,
      ...(shouldDowngradeExpired ? ['runtime-still-active'] : []),
    ]);

    return {
      ...finding,
      evidence: {
        ...finding.evidence,
        staticSignals: newSignals,
        runtimeHits30d: hits,
      },
      tier: shouldDowngradeExpired ? 'B' : finding.tier,
      proposedAction: shouldDowngradeExpired
        ? 'QUARANTINE_ACL'
        : finding.proposedAction,
    };
  });
}
