import fs from 'node:fs';
import { normalizeToPosixPath, type Finding } from '@hygiene/core';
import { z } from 'zod';

export const RuntimeStatsSchema = z.record(z.string(), z.number().int().nonnegative());
export type RuntimeStatsMap = z.infer<typeof RuntimeStatsSchema>;

export function loadRuntimeStats(statsPath: string): RuntimeStatsMap {
  if (!fs.existsSync(statsPath)) {
    throw new Error(`Runtime stats file not found: ${statsPath}`);
  }
  const raw = JSON.parse(fs.readFileSync(statsPath, 'utf8')) as unknown;
  const parsed = RuntimeStatsSchema.parse(raw);
  const normalized: RuntimeStatsMap = {};
  for (const [key, hits] of Object.entries(parsed)) {
    normalized[normalizeToPosixPath(key)] = hits;
  }
  return normalized;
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
    const symbolKey = primary.symbol ? `${primary.filePath}#${primary.symbol}` : undefined;

    const hits =
      (lineKey !== undefined ? stats[lineKey] : undefined) ??
      (symbolKey !== undefined ? stats[symbolKey] : undefined) ??
      stats[primary.filePath];

    if (hits === undefined) {
      return finding;
    }

    const updatedSignals =
      hits === 0
        ? [...finding.evidence.staticSignals, 'runtime-30d-zero-hits']
        : finding.evidence.staticSignals;

    return {
      ...finding,
      evidence: {
        ...finding.evidence,
        staticSignals: updatedSignals,
        runtimeHits30d: hits,
      },
      tier: hits === 0 && finding.proposedAction === 'OBSERVE_FIRST' ? 'A' : finding.tier,
      proposedAction:
        hits === 0 && finding.proposedAction === 'OBSERVE_FIRST'
          ? 'DELETE'
          : finding.proposedAction,
    };
  });
}
