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

  const unique = new Map<string, Finding>();
  for (const finding of filtered) {
    const key = JSON.stringify(finding);
    if (unique.has(key)) droppedReasons.push(`Duplicate diagnostic ${finding.id}.`);
    else unique.set(key, finding);
  }

  const sorted = Array.from(unique.values()).sort((a, b) => {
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

    return (a.targets[0]?.startLine ?? 0) - (b.targets[0]?.startLine ?? 0)
      || a.id.localeCompare(b.id);
  });

  return {
    findings: sorted,
    droppedCount: findings.length - sorted.length,
    droppedReasons,
  };
}
