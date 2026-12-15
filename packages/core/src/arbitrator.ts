import type { HygieneConfig } from './config.js';
import type { AuditTier, Confidence, Finding } from './ir.js';

const TIER_RANK: Record<AuditTier, number> = {
  A: 0,
  B: 1,
  C: 2,
};

const CONFIDENCE_RANK: Record<Confidence, number> = {
  high: 0,
  medium: 1,
  low: 2,
};

const ACTION_PRIORITY: Record<string, number> = {
  DELETE: 0,
  PROPAGATE_ERROR: 1,
  HOIST_TO_BOUNDARY: 2,
  MODEL_AS_DATA: 3,
  CONSOLIDATE_POLY: 4,
  QUARANTINE_ACL: 5,
  EXPLICIT_DEGRADE: 6,
  OBSERVE_FIRST: 7,
  FLATTEN_ONLY: 8,
  ENCAPSULATE_BOUNDARY: 0,
  DISSOLVE_DUMPING_GROUND: 1,
  CO_LOCATE_BY_CHANGE: 2,
  SPLIT_BY_COHESION: 3,
  MERGE_SHALLOW_FILES: 4,
  RENAME_TO_DOMAIN: 5,
};

function getSpanKey(finding: Finding): string {
  const primary = finding.targets[0];
  if (!primary) {
    return `${finding.pack}:${finding.id}`;
  }
  const linePart = primary.startLine !== undefined ? `:${primary.startLine}` : '';
  const symbolPart = primary.symbol ? `:${primary.symbol}` : '';
  return `${finding.pack}:${primary.filePath}${linePart}${symbolPart}`;
}

function getPriorityScore(finding: Finding): number {
  if (finding.autofixable && finding.proposedAction === 'DELETE') {
    return -100;
  }
  const autofixBonus = finding.autofixable ? -20 : 0;
  const actionRank = finding.proposedAction
    ? (ACTION_PRIORITY[finding.proposedAction] ?? 50)
    : 50;
  return autofixBonus + actionRank;
}

function hasRuleOfThreeEvidence(finding: Finding): boolean {
  for (const signal of finding.evidence.staticSignals) {
    const match = signal.match(/axis-occurrences\s*[:=]\s*(\d+)/i);
    if (match?.[1] && Number.parseInt(match[1], 10) >= 3) {
      return true;
    }
  }
  return finding.targets.length >= 3;
}

function hasCohesionSplitEvidence(finding: Finding): boolean {
  return finding.evidence.staticSignals.some((signal) => {
    if (/co-change-split/i.test(signal)) return true;
    const match = signal.match(/(?:disconnected|symbol)-components\s*[:=]\s*(\d+)\b/i);
    return match !== null && Number(match[1]) >= 2;
  });
}

export interface ArbitrationResult {
  findings: Finding[];
  droppedCount: number;
  droppedReasons: string[];
}

export function arbitrateFindings(
  findings: Finding[],
  config: HygieneConfig,
): ArbitrationResult {
  const droppedReasons: string[] = [];
  const filtered: Finding[] = [];

  for (const finding of findings) {
    // Guardrail 6: Rule of Three enforced deterministically for CONSOLIDATE_POLY
    if (
      config.guardrails.ruleOfThree &&
      finding.proposedAction === 'CONSOLIDATE_POLY' &&
      !hasRuleOfThreeEvidence(finding)
    ) {
      droppedReasons.push(
        `Filtered CONSOLIDATE_POLY finding ${finding.id} (< 3 cross-file occurrences).`,
      );
      continue;
    }

    // Guardrail 8: Anti-file-itis - forbid line-count-only split
    if (
      config.guardrails.forbidLineCountOnlySplit &&
      finding.proposedAction === 'SPLIT_BY_COHESION' &&
      !hasCohesionSplitEvidence(finding)
    ) {
      droppedReasons.push(
        `Rejected SPLIT_BY_COHESION finding ${finding.id} (missing disconnected-components or co-change separation evidence).`,
      );
      continue;
    }

    filtered.push(finding);
  }

  // Deduplicate overlapping findings on the same pack + primary target span
  const bySpan = new Map<string, Finding>();
  let droppedCount = findings.length - filtered.length;

  for (const finding of filtered) {
    const key = getSpanKey(finding);
    const existing = bySpan.get(key);
    if (!existing) {
      bySpan.set(key, finding);
      continue;
    }

    // Multiple lint diagnostics can have independent edits on the same line.
    if (existing.fix && finding.fix && existing.id !== finding.id) {
      bySpan.set(`${key}:${finding.id}`, finding);
      continue;
    }

    droppedCount += 1;
    if (getPriorityScore(finding) < getPriorityScore(existing)) {
      droppedReasons.push(
        `Deduplicated ${existing.id} (${existing.ruleId}) in favor of ${finding.id} (${finding.ruleId}) at ${key}.`,
      );
      bySpan.set(key, finding);
    } else {
      droppedReasons.push(
        `Deduplicated ${finding.id} (${finding.ruleId}) in favor of ${existing.id} (${existing.ruleId}) at ${key}.`,
      );
    }
  }

  const sorted = Array.from(bySpan.values()).sort((a, b) => {
    const tierA = a.tier ? TIER_RANK[a.tier] : 3;
    const tierB = b.tier ? TIER_RANK[b.tier] : 3;
    if (tierA !== tierB) return tierA - tierB;

    // Zero runtime hits is highest cleanup priority
    const aZeroHits = a.evidence.runtimeHits30d === 0 ? 0 : 1;
    const bZeroHits = b.evidence.runtimeHits30d === 0 ? 0 : 1;
    if (aZeroHits !== bZeroHits) return aZeroHits - bZeroHits;

    const confA = CONFIDENCE_RANK[a.confidence];
    const confB = CONFIDENCE_RANK[b.confidence];
    if (confA !== confB) return confA - confB;

    const fileA = a.targets[0]?.filePath ?? '';
    const fileB = b.targets[0]?.filePath ?? '';
    if (fileA !== fileB) return fileA.localeCompare(fileB);

    return (a.targets[0]?.startLine ?? 0) - (b.targets[0]?.startLine ?? 0);
  });

  return {
    findings: sorted,
    droppedCount,
    droppedReasons,
  };
}
