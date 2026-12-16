import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { z } from 'zod';
import type { Finding, HygieneConfig, ScanReport } from '@hygiene/core';
import { projectPath } from './workspace.js';

export const reviewSchema = z.object({
  version: z.string(),
  pack: z.enum(['control-flow', 'structure']),
  paths: z.array(z.string()),
  runtimeStatsPath: z.string().optional(),
  digest: z.string().regex(/^[0-9a-f]{64}$/),
});

export function digest(value: unknown): string {
  return createHash('sha256').update(JSON.stringify(value)).digest('hex');
}

// The host carries this small receipt between turns. Never accept edits from it.
export function reviewFor(report: ScanReport, config: HygieneConfig, version: string, runtimeStatsPath?: string) {
  const { rootDir, pack, paths = [] } = report;
  const request = { version, pack, paths, runtimeStatsPath };
  const files = new Map<string, string | null>();
  for (const finding of report.findings) {
    for (const target of finding.targets) {
      const file = projectPath(rootDir, target.filePath);
      if (files.has(file)) continue;
      const absolute = path.join(rootDir, file);
      const hash = fs.statSync(absolute, { throwIfNoEntry: false })?.isFile()
        ? createHash('sha256').update(fs.readFileSync(absolute)).digest('hex')
        : null;
      files.set(file, hash);
    }
  }
  const findings = report.findings.map((finding) => {
    // Co-change reports timestamp the scan itself, not the last edit.
    if (finding.ruleId !== 'git-temporal-coupling') return finding;
    const { gitContext, ...evidence } = finding.evidence;
    return { ...finding, evidence: { ...evidence, coChangeScore: gitContext?.coChangeScore } };
  });
  return { ...request, digest: digest({ rootDir, request, config, files: [...files], findings }) };
}

export function approvedFindings(
  report: ScanReport, ids: string[], scope: Set<string>,
): Finding[] {
  const selected = new Set(ids);
  const matches = report.findings.filter((finding) => selected.has(finding.id));
  const errors: string[] = [];
  for (const id of selected) {
    const found = matches.filter((finding) => finding.id === id);
    if (found.length !== 1) {
      errors.push(`${id}: unknown or ambiguous ID`);
      continue;
    }
    for (const target of found[0]!.targets) {
      const file = projectPath(report.rootDir, target.filePath);
      if (!scope.has(file)) errors.push(`${id}: ${file} is not approved`);
      if (report.paths?.length && !report.paths.some((p) =>
        p === '.' || file === p || file.startsWith(p + '/'))) {
        errors.push(`${id}: ${file} is outside the scan paths`);
      }
    }
  }
  if (errors.length) throw new Error(errors.join('\n'));
  return matches;
}
