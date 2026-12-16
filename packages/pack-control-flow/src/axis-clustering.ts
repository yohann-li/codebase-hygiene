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
  const cleaned = raw.trim().replace(/^\*+/, '').replace(/\s+/g, '');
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

    // Match TS switch (expr), Go switch expr {, Python match expr:
    const switchMatch = lineText.match(
      /\bswitch\s*(?:\(\s*([^)]+)\s*\)|(\*?[a-zA-Z_][a-zA-Z0-9_.]*)\s*\{)|\bmatch\s+([a-zA-Z_][a-zA-Z0-9_.]*)\s*:/,
    );
    const rawSwitchExpr = switchMatch?.[1] ?? switchMatch?.[2] ?? switchMatch?.[3];
    if (rawSwitchExpr) {
      const axis = normalizeAxisExpression(rawSwitchExpr);
      if (axis) {
        results.push({ axis, filePath: relFilePath, line: lineNum, kind: 'switch' });
      }
    }

    // Match TS if/else if (expr === '...'), Go if expr == "...", Python if/elif expr == '...'
    const eqChainMatch = lineText.match(
      /\b(?:else\s+if|elif|if)\s*\(?\s*([a-zA-Z_$][a-zA-Z0-9_$.]*)\s*={2,3}\s*['"`][^'"`]+['"`]/,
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
      id: createFindingId(['control-flow', 'axis-cluster', language, axis, JSON.stringify(targets)]),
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

function findMatchingDelimiter(
  source: string,
  openIndex: number,
  openChar: string,
  closeChar: string,
): number {
  let depth = 0;
  let inSingle = false;
  let inDouble = false;
  let inTemplate = false;
  let inLineComment = false;
  let inBlockComment = false;

  for (let i = openIndex; i < source.length; i++) {
    const ch = source[i]!;
    const next = source[i + 1];

    if (inLineComment) {
      if (ch === '\n') inLineComment = false;
      continue;
    }
    if (inBlockComment) {
      if (ch === '*' && next === '/') {
        inBlockComment = false;
        i += 1;
      }
      continue;
    }
    if (inSingle) {
      if (ch === '\\') {
        i += 1;
      } else if (ch === '\'') {
        inSingle = false;
      }
      continue;
    }
    if (inDouble) {
      if (ch === '\\') {
        i += 1;
      } else if (ch === '"') {
        inDouble = false;
      }
      continue;
    }
    if (inTemplate) {
      if (ch === '\\') {
        i += 1;
      } else if (ch === '`') {
        inTemplate = false;
      }
      continue;
    }

    if (ch === '/' && next === '/') {
      inLineComment = true;
      i += 1;
      continue;
    }
    if (ch === '/' && next === '*') {
      inBlockComment = true;
      i += 1;
      continue;
    }
    if (ch === '\'') {
      inSingle = true;
      continue;
    }
    if (ch === '"') {
      inDouble = true;
      continue;
    }
    if (ch === '`') {
      inTemplate = true;
      continue;
    }

    if (ch === openChar) {
      depth += 1;
    } else if (ch === closeChar) {
      depth -= 1;
      if (depth === 0) return i;
    }
  }

  return -1;
}

function stripComments(text: string): string {
  return text
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/.*$/gm, '');
}

function isPureLookupSwitchBody(body: string): { isPure: boolean; caseCount: number } {
  const cleaned = stripComments(body);
  const lines = cleaned.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  let caseCount = 0;

  for (const line of lines) {
    let rest = line;
    let matchedLabel = false;

    while (true) {
      const labelMatch = rest.match(
        /^(?:case\s+(?:'[^']*'|"[^"]*"|`[^`]*`|[^:]+)|default)\s*:\s*/,
      );
      if (!labelMatch) break;
      if (/^case\b/.test(labelMatch[0])) {
        caseCount += 1;
      }
      matchedLabel = true;
      rest = rest.slice(labelMatch[0].length).trim();
    }

    if (rest.length === 0) {
      if (!matchedLabel) return { isPure: false, caseCount: 0 };
      continue;
    }

    if (rest === 'break;' || rest === 'break') {
      continue;
    }

    if (/^return\b/.test(rest)) {
      if (/\b(?:if|else|for|while|switch|try|catch|const|let|var)\b/.test(rest)) {
        return { isPure: false, caseCount: 0 };
      }
      // Reject assignments (= not part of ==, ===, !=, !==, <=, >=, =>)
      if (/(?<![=!<>])=(?![=>])/.test(rest)) {
        return { isPure: false, caseCount: 0 };
      }
      continue;
    }

    return { isPure: false, caseCount: 0 };
  }

  return { isPure: caseCount >= 4, caseCount };
}

function countLineNumber(source: string, index: number): number {
  let line = 1;
  for (let i = 0; i < index; i++) {
    if (source.charCodeAt(i) === 10) line += 1;
  }
  return line;
}

export function detectModelAsDataCandidates(
  rootDir: string,
  absFiles: string[],
  language = 'generic',
): Finding<ControlFlowAction>[] {
  const resolvedRoot = path.resolve(rootDir);
  const findings: Finding<ControlFlowAction>[] = [];
  const switchHeaderRe = /\bswitch\s*(?:\(|(\*?[a-zA-Z_][a-zA-Z0-9_.]*)\s*\{)/g;
  const ifHeaderRe = /\b(?:else\s+if|elif|if)\s*(?:\(([^)]+)\)|([^:\n]+):|\s*([^{\n]+)\s*\{)/g;
  const boolFlagRe = /\b(?:is|has|can|should)(?:[A-Z][A-Za-z0-9_]*|_[a-z0-9_]+)\b/g;

  for (const absFile of absFiles) {
    let source: string;
    try {
      source = fs.readFileSync(absFile, 'utf8');
    } catch {
      continue;
    }
    const relPath = normalizeToPosixPath(path.relative(resolvedRoot, absFile));

    // 1. Pure lookup switch detector (>= 4 cases, only labels / return / break)
    switchHeaderRe.lastIndex = 0;
    let swMatch: RegExpExecArray | null;
    while ((swMatch = switchHeaderRe.exec(source)) !== null) {
      let rawAxis: string;
      let braceStart: number;

      if (swMatch[1]) {
        // Go `switch expr {`
        rawAxis = swMatch[1];
        braceStart = source.indexOf('{', swMatch.index);
      } else {
        // TS/JS `switch (expr) {`
        const openParen = source.indexOf('(', swMatch.index);
        const closeParen = findMatchingDelimiter(source, openParen, '(', ')');
        if (closeParen === -1) continue;

        rawAxis = source.slice(openParen + 1, closeParen);
        braceStart = closeParen + 1;
        while (braceStart < source.length && /\s/.test(source[braceStart]!)) {
          braceStart += 1;
        }
        if (source[braceStart] !== '{') continue;
      }

      const axis = normalizeAxisExpression(rawAxis);
      if (!axis) continue;

      const braceEnd = findMatchingDelimiter(source, braceStart, '{', '}');
      if (braceEnd === -1) continue;

      const body = source.slice(braceStart + 1, braceEnd);
      const { isPure, caseCount } = isPureLookupSwitchBody(body);
      if (!isPure) continue;

      const lineNum = countLineNumber(source, swMatch.index);
      findings.push({
        id: createFindingId([
          'control-flow',
          'table-driven-switch',
          relPath,
          swMatch.index - source.lastIndexOf('\n', swMatch.index),
          String(lineNum),
        ]),
        language,
        pack: 'control-flow',
        scope: 'ast-node',
        ruleId: 'table-driven-switch-candidate',
        targets: [{ filePath: relPath, startLine: lineNum, symbol: axis }],
        evidence: {
          staticSignals: [
            'model-as-data:table-driven-switch',
            `case-count:${caseCount}`,
            `discriminant-axis:${axis}`,
          ],
        },
        tier: 'B',
        proposedAction: 'MODEL_AS_DATA',
        confidence: 'medium',
        rationale: `Pure lookup switch on "${axis}" with ${caseCount} case arms can be replaced by a Record/Map lookup table.`,
        autofixable: false,
      });
    }

    // 2. Boolean flag cluster detector (>= 3 distinct is/has/can/should flags in one condition)
    ifHeaderRe.lastIndex = 0;
    let ifMatch: RegExpExecArray | null;
    while ((ifMatch = ifHeaderRe.exec(source)) !== null) {
      let cond: string;
      const openParenIdx = source.indexOf('(', ifMatch.index);
      if (
        openParenIdx !== -1 &&
        source.slice(ifMatch.index, openParenIdx).match(/^(?:else\s+if|elif|if)\s*$/)
      ) {
        const closeParen = findMatchingDelimiter(source, openParenIdx, '(', ')');
        if (closeParen === -1) continue;
        cond = source.slice(openParenIdx + 1, closeParen);
      } else {
        cond = (ifMatch[1] ?? ifMatch[2] ?? ifMatch[3] ?? '').trim();
      }
      if (!/\b(?:and|or)\b|&&|\|\|/.test(cond)) continue;

      const matchedFlags = Array.from(new Set(cond.match(boolFlagRe) ?? []));
      if (matchedFlags.length < 3) continue;

      const lineNum = countLineNumber(source, ifMatch.index);
      findings.push({
        id: createFindingId([
          'control-flow',
          'boolean-flag-cluster',
          relPath,
          ifMatch.index - source.lastIndexOf('\n', ifMatch.index),
          String(lineNum),
        ]),
        language,
        pack: 'control-flow',
        scope: 'ast-node',
        ruleId: 'boolean-flag-cluster',
        targets: [{ filePath: relPath, startLine: lineNum }],
        evidence: {
          staticSignals: [
            'model-as-data:boolean-flag-cluster',
            `boolean-flags:${matchedFlags.join(',')}`,
          ],
        },
        tier: 'B',
        proposedAction: 'MODEL_AS_DATA',
        confidence: 'medium',
        rationale: `Condition combines ${matchedFlags.length} boolean flags (${matchedFlags.join(', ')}); consider modeling as a discriminated union or explicit state machine.`,
        autofixable: false,
      });
    }
  }

  return findings;
}
