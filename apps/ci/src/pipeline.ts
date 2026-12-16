import fs from 'node:fs';
import path from 'node:path';
import { z } from 'zod';
import { inScope, type PackType } from '@hygiene/core';
import {
  compare, fileVersion, project, projectPath, reportSchema, scan, select, suggest, type Report,
} from '@hygiene/tools';
import {
  createWorktreeSandbox, cleanupWorktreeSandbox, detectGitChangedFiles, exportWorktreeDiff,
  runVerificationCommand, verifyChanges,
} from '@hygiene/verifier';

const command = z.string().trim().min(1);
export const policySchema = z.strictObject({
  maxAdded: z.number().int().nonnegative().default(0),
  requireAllChecks: z.boolean().default(false),
  autoRefactor: z.strictObject({
    maxFiles: z.number().int().positive().default(15),
    setupCmd: command.optional(),
    typecheckCmd: command,
    testCmd: command,
  }).optional(),
});
type Policy = z.infer<typeof policySchema>;

export async function audit(
  root: string, pack: PackType, paths: string[], stats: string | undefined,
) {
  return scan(await project(root), pack, paths, stats);
}

function missingEvidence(report: Report, policy: Policy) {
  const reasons = report.warnings.filter((w) => policy.requireAllChecks || !w.startsWith('[unconfigured] '));
  if (report.findings.some((f) => f.language !== 'generic' &&
      !f.targets.some((t) => report.versions[t.filePath]))) reasons.push('Missing source versions.');
  if (!report.filesScanned) reasons.push('Missing source coverage.');
  if (report.runtimeStatsPath && report.findings.some((f) => f.evidence.runtimeHits30d == null)) {
    reasons.push('Missing requested runtime evidence.');
  }
  return reasons;
}

export function qualityGate(base: Report, head: Report, policy: Policy) {
  base = reportSchema.parse(base);
  head = reportSchema.parse(head);
  const diff = compare(base, head);
  const reasons = [
    ...missingEvidence(base, policy).map((reason) => 'base: ' + reason),
    ...missingEvidence(head, policy).map((reason) => 'head: ' + reason),
  ];
  if (JSON.stringify([...base.warnings].sort()) !== JSON.stringify([...head.warnings].sort())) {
    reasons.push('Analysis availability changed.');
  }
  if (diff.added.length > policy.maxAdded) reasons.push('New findings exceed ' + policy.maxAdded);
  return { status: reasons.length ? 'REJECT' : 'PASS', reasons, diff };
}

export async function autoRefactor(
  root: string, saved: Report, ids: string[], scope: string[], policy: Policy,
) {
  saved = reportSchema.parse(saved);
  const commands = policySchema.parse(policy).autoRefactor;
  if (!commands) throw new Error('Missing autoRefactor policy.');
  const approved = new Set(scope.map((p) => projectPath(root, p, true)));
  const selected = select(saved, ids);
  const files = new Set(selected.flatMap((f) => f.targets.map((t) => t.filePath)));
  if (approved.size > commands.maxFiles || files.size !== approved.size) throw new Error('Invalid approval scope.');
  for (const file of files) {
    if (!approved.has(file) || !inScope(file, saved.paths)) throw new Error('Outside authorized scope: ' + file);
    if (fileVersion(root, file) !== saved.versions[file]) throw new Error('Stale source: ' + file);
  }

  const sandbox = await createWorktreeSandbox(root);
  const cwd = sandbox.worktreePath;
  try {
    if (commands.setupCmd) {
      const setup = await runVerificationCommand('setup', commands.setupCmd, cwd);
      if (!setup.passed) throw new Error('Setup failed: ' + setup.output);
    }
    const ctx = await project(cwd);
    const { report, manual, patches } = await suggest(ctx, saved, ids);
    const missing = missingEvidence(report, policy);
    if (missing.length) throw new Error(missing.join('\n'));
    if (manual.length) {
      throw new Error('No automatic rule fix for: ' + manual.map((f) => f.id).join(', '));
    }
    if ((await detectGitChangedFiles(cwd)).length || await exportWorktreeDiff(sandbox)) {
      throw new Error('Worktree modified before authorized edits.');
    }
    for (const { file, version, content } of patches) {
      if (!approved.has(file) || fileVersion(cwd, file) !== version) throw new Error('Stale or unauthorized: ' + file);
      fs.writeFileSync(path.join(cwd, file), content);
    }
    const initial = await exportWorktreeDiff(sandbox);
    const verification = await verifyChanges(cwd, approved, commands);
    const post = await scan(await project(cwd), report.pack, report.paths, report.runtimeStatsPath);
    const gate = qualityGate(report, post, policy);
    const finalFiles = await detectGitChangedFiles(cwd);
    const reasons = [...verification.reasons, ...gate.reasons];
    const final = await exportWorktreeDiff(sandbox);
    if (JSON.stringify(finalFiles) !== JSON.stringify(verification.changedFiles)) {
      reasons.push('Changed file list drifted during analysis.');
    }
    if (!initial || initial !== final) reasons.push('Empty or unstable patch.');
    for (const f of selected) {
      if (!gate.diff.removed.includes(f.id) || !f.targets.some((t) => verification.changedFiles.includes(t.filePath))) {
        reasons.push('Unresolved finding: ' + f.id);
      }
    }
    for (const file of files) {
      if (fileVersion(root, file) !== saved.versions[file]) reasons.push('Source changed: ' + file);
    }
    return {
      status: reasons.length ? 'REJECT' : 'PASS', reasons, verification, diff: gate.diff,
      commit: sandbox.commit, post, diffPatch: reasons.length ? undefined : final,
    };
  } finally {
    await cleanupWorktreeSandbox(sandbox);
  }
}
