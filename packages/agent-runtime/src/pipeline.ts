import path from 'node:path';
import { generateLockRulePatches, normalizeToPosixPath } from '@hygiene/core';
import type {
  ApplyResult,
  Finding,
  HygieneConfig,
  LanguageAdapter,
  PackType,
  RulePatch,
  ScanReport,
} from '@hygiene/core';
import { scanControlFlowPack } from '@hygiene/pack-control-flow';
import { scanStructurePack } from '@hygiene/pack-structure';
import { loadSkillMarkdown } from '@hygiene/skills';
import {
  cleanupWorktreeSandbox,
  createWorktreeSandbox,
  exportWorktreeDiff,
  verifyChanges,
  type VerificationResult,
} from '@hygiene/verifier';
import { AcpxAgentRunner, type AgentBackend, type AgentRunner } from './runner.js';

export interface PipelineOptions {
  rootDir: string;
  pack: PackType;
  paths?: string[];
  config: HygieneConfig;
  adapters: LanguageAdapter[];
  agent?: AgentBackend;
  model?: string;
  dryRun?: boolean;
  approvedFindingIds?: string[];
  selectApprovedIds?: (report: ScanReport) => Promise<string[]>;
  runner?: AgentRunner;
  runtimeStatsPath?: string;
}

export interface PipelineResult {
  pack: PackType;
  dryRun: boolean;
  scanReport: ScanReport;
  postScanReport?: ScanReport;
  candidateIds?: string[];
  auditSummary?: string;
  approvedIds: string[];
  deterministicApply?: ApplyResult;
  verification?: VerificationResult;
  diffPatch?: string;
  lockRulePatches: RulePatch[];
  notes: string[];
}

async function runPackScan(
  rootDir: string,
  options: Pick<
    PipelineOptions,
    'pack' | 'paths' | 'config' | 'adapters' | 'runtimeStatsPath'
  >,
  enrichGitBlame: boolean,
): Promise<ScanReport> {
  if (options.pack === 'control-flow') {
    return scanControlFlowPack({
      rootDir,
      paths: options.paths,
      config: options.config,
      adapters: options.adapters,
      runtimeStatsPath: options.runtimeStatsPath,
      enrichGitBlame,
    });
  }
  return scanStructurePack({
    rootDir,
    paths: options.paths,
    config: options.config,
    adapters: options.adapters,
  });
}

export async function runAutomatedPipeline(
  options: PipelineOptions,
): Promise<PipelineResult> {
  const resolvedRoot = path.resolve(options.rootDir);
  // Keep absolute input paths relative to the checkout when scanning the worktree.
  options = {
    ...options,
    paths: options.paths?.map((p) => path.isAbsolute(p) ? path.relative(resolvedRoot, p) || '.' : p),
  };
  const runner = options.runner ?? new AcpxAgentRunner();
  const agent = options.agent ?? 'claude';
  const notes: string[] = [];

  // Stage 1 & 2: Deterministic Collection + Conflict Arbitration
  const scanReport = await runPackScan(resolvedRoot, options, true);

  const skillName =
    options.pack === 'control-flow' ? 'hygiene-control-flow' : 'hygiene-structure';
  const skillMarkdown = loadSkillMarkdown(skillName);

  // Stage 3: Read-only audit (skipped in dry-run)
  if (options.dryRun) {
    notes.push('Dry-run mode: skipped acpx execution and worktree mutation.');
    return {
      pack: options.pack,
      dryRun: true,
      scanReport,
      approvedIds: [],
      lockRulePatches: [],
      notes,
    };
  }

  if (
    scanReport.findings.length > 0 &&
    !options.approvedFindingIds &&
    !options.selectApprovedIds
  ) {
    const audit = await runner.runReadOnlyAudit({
      cwd: resolvedRoot,
      agent,
      model: options.model,
      pack: options.pack,
      skillMarkdown,
      config: options.config,
      findings: scanReport.findings,
    });
    const candidates = new Set(audit.approvedCandidateIds);
    return {
      pack: options.pack,
      dryRun: false,
      scanReport,
      candidateIds: scanReport.findings.filter((f) => candidates.has(f.id)).map((f) => f.id),
      auditSummary: audit.summaryMarkdown,
      approvedIds: [],
      lockRulePatches: [],
      notes: ['Read-only audit complete. Explicit approval required before execution.'],
    };
  }

  // Stage 4: Approval Gate
  const approvedSet = new Set(
    options.approvedFindingIds ?? await options.selectApprovedIds?.(scanReport) ?? [],
  );
  const approvedFindings = scanReport.findings.filter((f) => approvedSet.has(f.id));

  const approvedIds = approvedFindings.map((f) => f.id);
  if (approvedFindings.length === 0) {
    notes.push('No findings approved for execution.');
    return {
      pack: options.pack,
      dryRun: false,
      scanReport,
      approvedIds: [],
      lockRulePatches: [],
      notes,
    };
  }

  // Stage 5: Isolated Worktree Execution
  const sandbox = await createWorktreeSandbox(resolvedRoot, `hygiene-${options.pack}`);
  const deterministicApply: ApplyResult = {
    appliedIds: [],
    skippedIds: [],
    modifiedFiles: [],
    notes: [],
  };

  try {
    const autofixable = approvedFindings.filter((f) => f.autofixable);
    const remaining: Finding[] = approvedFindings.filter((f) => !f.autofixable);

    if (autofixable.length > 0) {
      for (const adapter of options.adapters) {
        const langFindings = autofixable.filter((f) => f.language === adapter.language);
        if (langFindings.length === 0) continue;
        const res = await adapter.applyDeterministicFix(
          langFindings,
          sandbox.worktreePath,
        );
        deterministicApply.appliedIds.push(...res.appliedIds);
        deterministicApply.skippedIds.push(...res.skippedIds);
        deterministicApply.modifiedFiles.push(...res.modifiedFiles);
        deterministicApply.notes.push(...res.notes);
      }
    }

    if (remaining.length > 0) {
      await runner.runRefactorInSandbox({
        worktreeCwd: sandbox.worktreePath,
        agent,
        model: options.model,
        pack: options.pack,
        skillMarkdown,
        config: options.config,
        approvedFindings: remaining,
      });
    }

    const initialDiff = await exportWorktreeDiff(sandbox);
    const approvedFiles = Array.from(
      new Set(approvedFindings.flatMap((f) => f.targets.map((t) => t.filePath))),
    );

    // Stage 6: Deterministic Verification + Post-Scan Metric Delta in sandbox
    let postScanReport: ScanReport | undefined;

    const verification = await verifyChanges({
      rootDir: sandbox.worktreePath,
      config: options.config,
      autoDetectChangedFiles: true,
      requireGit: true,
      approvedFiles,
      baselineMetrics: { findingsCount: scanReport.findings.length },
      async collectCurrentMetrics() {
        postScanReport = await runPackScan(sandbox.worktreePath, options, false);
        return { findingsCount: postScanReport.findings.length };
      },
    });

    const finalDiff = await exportWorktreeDiff(sandbox);
    if (!finalDiff) verification.reasons.push('No changes to export.');
    if (initialDiff !== finalDiff) verification.reasons.push('Patch changed during verification.');
    const changed = new Set(verification.changedFiles);
    const applied = new Set(deterministicApply.appliedIds);
    const skipped = new Set(deterministicApply.skippedIds);
    const incomplete = approvedFindings.filter((finding) => {
      if (finding.autofixable && (!applied.has(finding.id) || skipped.has(finding.id))) return true;
      return !finding.targets.some((target) => changed.has(normalizeToPosixPath(target.filePath)));
    });
    if (incomplete.length) {
      verification.reasons.push(`Approved changes not applied: ${incomplete.map((f) => f.id).join(', ')}.`);
    }
    if (verification.reasons.length) verification.status = 'REJECT';

    // Stage 7: Export verified patch & lock CI Fitness Rules
    let diffPatch: string | undefined;
    let lockRulePatches: RulePatch[] = [];
    if (verification.status === 'PASS') {
      diffPatch = finalDiff;
      lockRulePatches = await generateLockRulePatches(
        options.adapters, approvedFindings, sandbox.worktreePath,
      );
    } else {
      notes.push('Verification rejected changes; CI rule patches withheld.');
    }

    return {
      pack: options.pack,
      dryRun: false,
      scanReport,
      postScanReport,
      approvedIds,
      deterministicApply,
      verification,
      diffPatch,
      lockRulePatches,
      notes,
    };
  } finally {
    await cleanupWorktreeSandbox(sandbox);
  }
}
