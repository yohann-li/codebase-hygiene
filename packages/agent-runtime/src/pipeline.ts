import path from 'node:path';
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
  approvedIds: string[];
  deterministicApply?: ApplyResult;
  verification?: VerificationResult;
  lockRulePatches: RulePatch[];
  notes: string[];
}

export async function runAutomatedPipeline(
  options: PipelineOptions,
): Promise<PipelineResult> {
  const resolvedRoot = path.resolve(options.rootDir);
  const runner = options.runner ?? new AcpxAgentRunner();
  const agent = options.agent ?? 'claude';
  const notes: string[] = [];

  // Stage 1 & 2: Deterministic Collection + Conflict Arbitration
  const scanReport =
    options.pack === 'control-flow'
      ? await scanControlFlowPack({
          rootDir: resolvedRoot,
          paths: options.paths,
          config: options.config,
          adapters: options.adapters,
          runtimeStatsPath: options.runtimeStatsPath,
        })
      : await scanStructurePack({
          rootDir: resolvedRoot,
          paths: options.paths,
          config: options.config,
          adapters: options.adapters,
        });

  const skillName =
    options.pack === 'control-flow' ? 'hygiene-control-flow' : 'hygiene-structure';
  const skillMarkdown = loadSkillMarkdown(skillName);

  // Stage 3: Read-only audit (skipped in dry-run if no findings or explicit dry-run)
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

  let candidateIds = scanReport.findings
    .filter((f) => f.tier === 'A')
    .map((f) => f.id);

  if (scanReport.findings.length > 0 && !options.approvedFindingIds) {
    const audit = await runner.runReadOnlyAudit({
      cwd: resolvedRoot,
      agent,
      pack: options.pack,
      skillMarkdown,
      config: options.config,
      findings: scanReport.findings,
    });
    candidateIds = audit.approvedCandidateIds;
  }

  // Stage 4: Approval Gate
  const approvedIds = options.approvedFindingIds
    ? options.approvedFindingIds
    : options.selectApprovedIds
      ? await options.selectApprovedIds(scanReport)
      : candidateIds;

  const approvedSet = new Set(approvedIds);
  const approvedFindings = scanReport.findings.filter((f) => approvedSet.has(f.id));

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
  let deterministicApply: ApplyResult = {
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
        const res = await adapter.applyDeterministicFix(langFindings);
        deterministicApply.appliedIds.push(...res.appliedIds);
        deterministicApply.skippedIds.push(...res.skippedIds);
        deterministicApply.modifiedFiles.push(...res.modifiedFiles);
        deterministicApply.notes.push(...res.notes);
      }
    }

    let changedFiles = [...deterministicApply.modifiedFiles];

    if (remaining.length > 0) {
      const refactorRes = await runner.runRefactorInSandbox({
        worktreeCwd: sandbox.worktreePath,
        agent,
        pack: options.pack,
        skillMarkdown,
        config: options.config,
        approvedFindings: remaining,
      });
      changedFiles.push(...refactorRes.changedFiles);
    }

    changedFiles = Array.from(new Set(changedFiles));
    const approvedFiles = Array.from(
      new Set(approvedFindings.flatMap((f) => f.targets.map((t) => t.filePath))),
    );

    // Stage 6: Deterministic Verification in sandbox
    const verification = await verifyChanges({
      rootDir: sandbox.worktreePath,
      config: options.config,
      changedFiles,
      approvedFiles,
      baselineMetrics: { findingsCount: scanReport.findings.length },
    });

    // Stage 7: Lock CI Fitness Rules
    const lockRulePatches: RulePatch[] = [];
    if (verification.status === 'PASS') {
      for (const adapter of options.adapters) {
        const patches = await adapter.generateLockRulesPatch(approvedFindings);
        lockRulePatches.push(...patches);
      }
    } else {
      notes.push('Verification rejected changes; CI rule patches withheld.');
    }

    return {
      pack: options.pack,
      dryRun: false,
      scanReport,
      approvedIds,
      deterministicApply,
      verification,
      lockRulePatches,
      notes,
    };
  } finally {
    await cleanupWorktreeSandbox(sandbox);
  }
}
