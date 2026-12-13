import fs from 'node:fs';
import path from 'node:path';
import {
  createFindingId,
  normalizeToPosixPath,
  type ControlFlowAction,
  type Finding,
} from '@hygiene/core';
import { collectTargetFiles } from './ast-grep.js';

export interface ScanLegacyAclOptions {
  rootDir: string;
  paths?: string[];
  legacyAclDir: string;
  sunsetGraceDays: number;
  extensions: string[];
  languageName: string;
  now?: Date;
}

const LEGACY_UNTIL_RE =
  /@legacy-until\s+(\d{4}-\d{2}-\d{2})(?:\s+(?:\(([^)]+)\)|#([A-Za-z0-9_-]+)|([A-Z][A-Z0-9]+-\d+)))?/i;

const MS_PER_DAY = 86_400_000;

function parseUtcDateMs(dateStr: string): number | undefined {
  const parts = dateStr.split('-').map((p) => Number.parseInt(p, 10));
  if (parts.length !== 3 || parts.some((n) => Number.isNaN(n))) {
    return undefined;
  }
  const [year, month, day] = parts as [number, number, number];
  const ms = Date.UTC(year, month - 1, day);
  const check = new Date(ms);
  if (
    check.getUTCFullYear() !== year ||
    check.getUTCMonth() !== month - 1 ||
    check.getUTCDate() !== day
  ) {
    return undefined;
  }
  return ms;
}

function isInsideLegacyAclDir(relPath: string, legacyAclDir: string): boolean {
  const cleanDir = normalizeToPosixPath(legacyAclDir).replace(/\/+$/, '');
  if (!cleanDir) return false;
  return relPath === cleanDir || relPath.startsWith(`${cleanDir}/`);
}

function isExcludedAclFile(relPath: string): boolean {
  const baseName = path.posix.basename(relPath);
  if (/^index\.[cm]?[jt]sx?$/i.test(baseName)) return true;
  if (/\.(test|spec)\.[cm]?[jt]sx?$/i.test(baseName)) return true;
  return false;
}

export function scanLegacySunsetTags(
  options: ScanLegacyAclOptions,
): Finding<ControlFlowAction>[] {
  const resolvedRoot = path.resolve(options.rootDir);
  const files = collectTargetFiles(
    resolvedRoot,
    options.paths ?? [],
    options.extensions,
  );
  const nowMs = (options.now ?? new Date()).getTime();
  const findings: Finding<ControlFlowAction>[] = [];

  for (const absFile of files) {
    let content: string;
    try {
      content = fs.readFileSync(absFile, 'utf8');
    } catch {
      continue;
    }

    const relPath = normalizeToPosixPath(path.relative(resolvedRoot, absFile));
    const lines = content.split(/\r?\n/);
    let hasAnySunsetTag = false;

    for (let idx = 0; idx < lines.length; idx++) {
      const lineText = lines[idx]!;
      const match = lineText.match(LEGACY_UNTIL_RE);
      if (!match?.[1]) continue;

      const dateStr = match[1];
      const sunsetMs = parseUtcDateMs(dateStr);
      if (sunsetMs === undefined) continue;

      hasAnySunsetTag = true;
      const daysPastSunset = Math.floor((nowMs - sunsetMs) / MS_PER_DAY);
      if (daysPastSunset < 0) {
        continue;
      }

      const ticket = (match[2] ?? match[3] ?? match[4])?.trim();
      const lineNum = idx + 1;
      const overdue = daysPastSunset >= options.sunsetGraceDays;

      const staticSignals = [
        'legacy-sunset-expired',
        `sunset-date:${dateStr}`,
        `days-past-sunset:${daysPastSunset}`,
        ...(overdue ? ['legacy-sunset-overdue'] : []),
        ...(ticket ? [`ticket:${ticket}`] : []),
      ];

      findings.push({
        id: createFindingId(['control-flow', 'legacy-sunset', relPath, String(lineNum)]),
        language: options.languageName,
        pack: 'control-flow',
        scope: 'ast-node',
        ruleId: 'legacy-sunset-expired',
        targets: [{ filePath: relPath, startLine: lineNum }],
        evidence: {
          staticSignals,
        },
        tier: overdue ? 'A' : 'B',
        proposedAction: overdue ? 'DELETE' : 'OBSERVE_FIRST',
        confidence: overdue ? 'high' : 'medium',
        rationale: overdue
          ? `Legacy sunset date ${dateStr} is ${daysPastSunset} days overdue (>= grace ${options.sunsetGraceDays}d); candidate for DELETE pending runtime zero-hit confirmation.`
          : `Legacy sunset date ${dateStr} expired ${daysPastSunset} days ago (within grace ${options.sunsetGraceDays}d); verify zero runtime hits before DELETE.`,
        autofixable: false,
      });
    }

    if (
      !hasAnySunsetTag &&
      isInsideLegacyAclDir(relPath, options.legacyAclDir) &&
      !isExcludedAclFile(relPath)
    ) {
      findings.push({
        id: createFindingId(['control-flow', 'legacy-acl-missing-sunset', relPath]),
        language: options.languageName,
        pack: 'control-flow',
        scope: 'file',
        ruleId: 'legacy-acl-missing-sunset',
        targets: [{ filePath: relPath }],
        evidence: {
          staticSignals: ['inside-legacy-acl-dir', 'missing-legacy-until-tag'],
        },
        tier: 'B',
        proposedAction: 'QUARANTINE_ACL',
        confidence: 'medium',
        rationale: `Legacy ACL file "${relPath}" is missing an explicit @legacy-until YYYY-MM-DD sunset annotation.`,
        autofixable: false,
      });
    }
  }

  return findings;
}
