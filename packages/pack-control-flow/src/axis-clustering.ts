import fs from 'node:fs';
import path from 'node:path';
import {
  createFindingId,
  normalizeToPosixPath,
  type ControlFlowAction,
  type Finding,
  type FindingTarget,
} from '@hygiene/core';

export interface AxisOccurrence {
  axis: string;
  filePath: string;
  line: number;
  kind: 'switch' | 'equality-chain';
}

export interface AxisCluster {
  axis: string;
  occurrences: AxisOccurrence[];
  distinctFileCount: number;
}

function normalizeAxisExpression(raw: string): string | undefined {
  const cleaned = raw.trim().replace(/\s+/g, '');
  if (!cleaned || cleaned.length > 64) return undefined;
  // Normalize expressions like `order.channel`, `user.role`, `paymentType`
  const parts = cleaned.split('.');
  const last = parts.slice(-2).join('.');
  if (!/^[a-zA-Z_$][a-zA-Z0-9_$.]*$/.test(last)) return undefined;
  return last;
}

export function extractAxisOccurrencesFromSource(
  relFilePath: string,
  source: string,
): AxisOccurrence[] {
  const results: AxisOccurrence[] = [];
  const lines = source.split(/\r?\n/);

  for (let idx = 0; idx < lines.length; idx++) {
    const lineText = lines[idx]!;
    const lineNum = idx + 1;

    // Match switch (expr)
    const switchMatch = lineText.match(/\bswitch\s*\(\s*([^)]+)\s*\)/);
    if (switchMatch?.[1]) {
      const axis = normalizeAxisExpression(switchMatch[1]);
      if (axis) {
        results.push({ axis, filePath: relFilePath, line: lineNum, kind: 'switch' });
      }
    }

    // Match if (expr === 'CONST' || expr === 'CONST2') or else if (expr === 'CONST')
    const eqChainMatch = lineText.match(
      /\b(?:else\s+)?if\s*\(\s*([a-zA-Z_$][a-zA-Z0-9_$.]*)\s*===\s*['"`][^'"`]+['"`]/,
    );
    if (eqChainMatch?.[1]) {
      const axis = normalizeAxisExpression(eqChainMatch[1]);
      if (axis) {
        results.push({
          axis,
          filePath: relFilePath,
          line: lineNum,
          kind: 'equality-chain',
        });
      }
    }
  }

  return results;
}

export function clusterDiscriminantAxes(
  rootDir: string,
  absFiles: string[],
  minDistinctFiles = 3,
  language = 'generic',
): { clusters: AxisCluster[]; findings: Finding<ControlFlowAction>[] } {
  const resolvedRoot = path.resolve(rootDir);
  const byAxis = new Map<string, AxisOccurrence[]>();

  for (const absFile of absFiles) {
    let source: string;
    try {
      source = fs.readFileSync(absFile, 'utf8');
    } catch {
      continue;
    }
    const relPath = normalizeToPosixPath(path.relative(resolvedRoot, absFile));
    const occurrences = extractAxisOccurrencesFromSource(relPath, source);
    for (const occ of occurrences) {
      const list = byAxis.get(occ.axis) ?? [];
      list.push(occ);
      byAxis.set(occ.axis, list);
    }
  }

  const clusters: AxisCluster[] = [];
  const findings: Finding<ControlFlowAction>[] = [];

  for (const [axis, occurrences] of byAxis.entries()) {
    const distinctFiles = new Set(occurrences.map((o) => o.filePath));
    const cluster: AxisCluster = {
      axis,
      occurrences,
      distinctFileCount: distinctFiles.size,
    };
    clusters.push(cluster);

    if (distinctFiles.size < minDistinctFiles) {
      continue;
    }

    const targets: FindingTarget[] = Array.from(distinctFiles)
      .sort()
      .map((filePath) => {
        const first = occurrences.find((o) => o.filePath === filePath)!;
        return {
          filePath,
          startLine: first.line,
          symbol: axis,
        };
      });

    findings.push({
      id: createFindingId(['control-flow', 'axis-cluster', axis]),
      language,
      pack: 'control-flow',
      scope: 'ast-node',
      ruleId: 'cross-file-discriminant-axis',
      targets,
      evidence: {
        staticSignals: [
          `discriminant-axis:${axis}`,
          `axis-occurrences:${distinctFiles.size}`,
          `total-branch-sites:${occurrences.length}`,
        ],
      },
      tier: 'B',
      proposedAction: 'CONSOLIDATE_POLY',
      confidence: distinctFiles.size >= 4 ? 'high' : 'medium',
      rationale: `Discriminant axis "${axis}" branches independently across ${distinctFiles.size} files (${occurrences.length} sites). Consider table-driven lookup or strategy dispatch.`,
      autofixable: false,
    });
  }

  return { clusters, findings };
}
