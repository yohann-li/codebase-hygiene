import fs from 'node:fs';
import path from 'node:path';
import { z } from 'zod';
import { AcpxAgentRunner, BACKENDS, type AgentRunner, type AgentRefactorResponse } from '@hygiene/agent-runtime';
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
  agent: z.enum(BACKENDS).default('claude'),
  model: z.string().min(1).optional(),
  autoRefactor: z.strictObject({
    maxFiles: z.number().int().positive().default(15),
    allowModel: z.boolean().default(false),
    setupCmd: command.optional(),
    typecheckCmd: command,
    testCmd: command,
  }).optional(),
});
type Policy = z.infer<typeof policySchema>;

export async function audit(
  root: string, pack: PackType, paths: string[], stats: string | undefined,
  policy: Policy, review: boolean, runner: AgentRunner = new AcpxAgentRunner(),
) {
  const ctx = await project(root);
  const report = await scan(ctx, pack, paths, stats);
  if (!review || !report.findings.length) return report;
  const response = await runner.runReadOnlyAudit({
    cwd: root, pack, config: ctx.config, findings: report.findings, agent: policy.agent, model: policy.model,
  });
  if (response.errors.length) throw new Error(response.errors.join('\n'));
  const candidateIds = report.findings.filter((f) => response.approvedCandidateIds.includes(f.id)).map((f) => f.id);
  return { ...report, review: { candidateIds, summary: response.summaryMarkdown } };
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

function modelPatches(
  root: string, report: Report, allowed: Set<string>, changes: AgentRefactorResponse['changes'],
) {
  const groups = new Map<string, typeof changes>();
  for (const change of changes) {
    if (!allowed.has(change.file)) throw new Error('Outside model scope: ' + change.file);
    const group = groups.get(change.file) ?? [];
    group.push(change);
    groups.set(change.file, group);
  }
  return [...groups].map(([file, group]) => {
    const version = report.versions[file]!;
    if (fileVersion(root, file) !== version) throw new Error('Stale source: ' + file);
    const source = fs.readFileSync(path.join(root, file), 'utf8');
    const edits = group.map(({ before, after }) => {
      const start = source.indexOf(before);
      if (!before || start < 0 || start !== source.lastIndexOf(before) || before === after) {
        throw new Error('Missing, ambiguous or ineffective model edit: ' + file);
      }
      return { start, end: start + before.length, after };
    }).sort((a, b) => b.start - a.start);
    let limit = source.length;
    let content = source;
    for (const { start, end, after } of edits) {
      if (end > limit) throw new Error('Overlapping model edits: ' + file);
      content = content.slice(0, start) + after + content.slice(end);
      limit = start;
    }
    return { file, version, content };
  });
}

export async function autoRefactor(
  root: string, saved: Report, ids: string[], scope: string[], policy: Policy,
  runner: AgentRunner = new AcpxAgentRunner(),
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
      if (!commands.allowModel) throw new Error('Model refactoring requires explicit authorization.');
      const allowed = new Set(manual.flatMap((f) => f.targets.map((t) => t.filePath)));
      if (patches.some((p) => allowed.has(p.file))) throw new Error('Conflicting model and deterministic targets.');
      const response = await runner.runRefactorInSandbox({
        worktreeCwd: cwd, pack: report.pack, config: ctx.config, approvedFindings: manual,
        agent: policy.agent, model: policy.model,
      });
      patches.push(...modelPatches(cwd, report, allowed, response.changes));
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
