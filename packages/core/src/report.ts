import type { AuditTier, Finding, PackType } from './ir.js';

export interface ScanSummary {
  total: number;
  byTier: Record<AuditTier | 'unassigned', number>;
  byAction: Record<string, number>;
  autofixableCount: number;
  zeroRuntimeHitCount: number;
}

export interface ScanReport {
  pack: PackType;
  paths?: string[];
  rootDir: string;
  generatedAt: string;
  findings: Finding[];
  summary: ScanSummary;
  warnings: string[];
}

export function summarizeFindings(findings: Finding[]): ScanSummary {
  const byTier: Record<AuditTier | 'unassigned', number> = {
    A: 0,
    B: 0,
    C: 0,
    unassigned: 0,
  };
  const byAction: Record<string, number> = {};
  let autofixableCount = 0;
  let zeroRuntimeHitCount = 0;

  for (const finding of findings) {
    if (finding.tier) {
      byTier[finding.tier] += 1;
    } else {
      byTier.unassigned += 1;
    }

    const actionKey = finding.proposedAction ?? 'UNASSIGNED';
    byAction[actionKey] = (byAction[actionKey] ?? 0) + 1;

    if (finding.autofixable) {
      autofixableCount += 1;
    }
    if (finding.evidence.runtimeHits30d === 0) {
      zeroRuntimeHitCount += 1;
    }
  }

  return {
    total: findings.length,
    byTier,
    byAction,
    autofixableCount,
    zeroRuntimeHitCount,
  };
}

export function renderJsonReport(report: ScanReport): string {
  return JSON.stringify(report, null, 2);
}

export function renderMarkdownReport(report: ScanReport): string {
  const lines: string[] = [];
  lines.push(`# Hygiene Audit Report (${report.pack})`);
  lines.push('');
  lines.push(`- **Root**: \`${report.rootDir}\``);
  lines.push(`- **Generated**: ${report.generatedAt}`);
  lines.push(`- **Total Findings**: ${report.summary.total}`);
  lines.push(
    `- **Tiers**: A=${report.summary.byTier.A}, B=${report.summary.byTier.B}, C=${report.summary.byTier.C}, Unassigned=${report.summary.byTier.unassigned}`,
  );
  lines.push(`- **Autofixable**: ${report.summary.autofixableCount}`);
  if (report.summary.zeroRuntimeHitCount > 0) {
    lines.push(`- **Zero Runtime Hits (30d)**: ${report.summary.zeroRuntimeHitCount}`);
  }

  if (report.warnings.length > 0) {
    lines.push('');
    lines.push('## Warnings');
    for (const warning of report.warnings) {
      lines.push(`- ${warning}`);
    }
  }

  lines.push('');
  lines.push('## Findings');
  if (report.findings.length === 0) {
    lines.push('No findings detected.');
    return lines.join('\n');
  }

  lines.push('| ID | Tier | Action | Confidence | Autofix | Target | Signals |');
  lines.push('| --- | --- | --- | --- | --- | --- | --- |');
  for (const finding of report.findings) {
    const primary = finding.targets[0];
    const location = primary
      ? `${primary.filePath}${primary.startLine ? `:${primary.startLine}` : ''}${primary.symbol ? ` (${primary.symbol})` : ''}`
      : 'n/a';
    const signals = finding.evidence.staticSignals.slice(0, 2).join('; ');
    lines.push(
      `| \`${finding.id}\` | ${finding.tier ?? '-'} | \`${finding.proposedAction ?? '-'}\` | ${finding.confidence} | ${finding.autofixable ? 'yes' : 'no'} | \`${location}\` | ${signals.replace(/\|/g, '\\|')} |`,
    );
  }

  return lines.join('\n');
}
