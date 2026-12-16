#!/usr/bin/env node
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import {
  AdapterRegistry,
  applyRulePatches,
  generateLockRulePatches,
  FindingSchema,
  loadHygieneConfig,
  type PackType,
} from '@hygiene/core';
import { createGoAdapter } from '@hygiene/adapter-go';
import { createPythonAdapter } from '@hygiene/adapter-python';
import { createTypeScriptAdapter } from '@hygiene/adapter-ts';
import { scanControlFlowPack } from '@hygiene/pack-control-flow';
import { scanStructurePack } from '@hygiene/pack-structure';
import { measureScan, verifyChanges } from '@hygiene/verifier';
import { approvedFindings, digest, reviewFor, reviewSchema } from './review.js';
import { checkFiles, projectPath, workspaceRoot } from './workspace.js';

const version: string = createRequire(import.meta.url)('../package.json').version;
const rootDir = z.string().min(1).describe('Absolute path of the trusted, user-selected project.');
const paths = z.array(z.string().min(1));
const scope = paths.min(1).describe('Exact project-relative files explicitly approved by the user.');

export const REGISTERED_MCP_TOOLS = [
  'hygiene_scan_control_flow',
  'hygiene_scan_structure',
  'hygiene_apply_deterministic',
  'hygiene_verify',
  'hygiene_lock_rules',
] as const;

function json(value: unknown) {
  return { content: [{ type: 'text' as const, text: JSON.stringify(value) }] };
}

export function createHygieneMcpServer(allowedRoot?: string) {
  const server = new McpServer({ name: 'hygiene', version });

  async function context(requested: string) {
    const root = await workspaceRoot(server, requested, allowedRoot);
    const { config } = await loadHygieneConfig(root);
    const options = { rootDir: root, entryBoundaries: config.architecture.entryBoundaries };
    const registry = new AdapterRegistry()
      .register(createTypeScriptAdapter(options))
      .register(createPythonAdapter(options))
      .register(createGoAdapter(options));
    const { active, missing } = registry.resolveForLanguages(config.languages);
    if (missing.length) throw new Error(`Missing adapters: ${missing.join(', ')}`);
    return { rootDir: root, config, adapters: active };
  }

  async function scan(
    ctx: Awaited<ReturnType<typeof context>>, pack: PackType, requested: string[], stats?: string,
  ) {
    const paths = requested.map((p) => projectPath(ctx.rootDir, p, true));
    const runtimeStatsPath = stats === undefined ? undefined : projectPath(ctx.rootDir, stats, true);
    const report = pack === 'control-flow'
      ? await scanControlFlowPack({ ...ctx, paths, runtimeStatsPath })
      : await scanStructurePack({ ...ctx, paths });
    return {
      ...report,
      languages: ctx.config.languages,
      review: reviewFor(report, ctx.config, version, runtimeStatsPath),
      baselineMetrics: { pack, paths, findingsCount: report.findings.length },
    };
  }

  server.registerTool('hygiene_scan_control_flow', {
    description: 'Audit a trusted project for conditional bloat, silent defaults and swallowed errors. Keep review for approval.',
    inputSchema: { rootDir, paths: paths.default([]), runtimeStatsPath: z.string().optional() },
  }, async (args) =>
    json(await scan(await context(args.rootDir), 'control-flow', args.paths, args.runtimeStatsPath)),
  );

  server.registerTool('hygiene_scan_structure', {
    description: 'Audit a trusted project for coupling, boundaries and cohesion. Keep review for approval.',
    inputSchema: { rootDir, paths: paths.default([]) },
  }, async (args) => json(await scan(await context(args.rootDir), 'structure', args.paths)));

  server.registerTool('hygiene_apply_deterministic', {
    description: 'Recheck the original review and apply only explicitly approved IDs within scope.',
    inputSchema: {
      rootDir, scope, review: reviewSchema,
      findingIds: z.array(z.string().min(1)).min(1),
    },
  }, async (args) => {
    const ctx = await context(args.rootDir);
    const files = checkFiles(ctx.rootDir, args.scope, ctx.config.guardrails.maxFilesPerPr);
    const { review, findingIds } = args;
    const current = await scan(ctx, review.pack, review.paths, review.runtimeStatsPath);
    if (current.review.digest !== review.digest || review.version !== version) {
      throw new Error(`Stale review for ${findingIds.join(', ')}. Scan again and renew approval.`);
    }
    const selected = approvedFindings(current, findingIds, files);
    // Only captured edits have an exact, checkable write set. Moves can rewrite other imports.
    const fixes = selected.filter((f) => f.autofixable && f.fix && f.targets.length === 1);
    const appliedIds = new Set<string>();
    const notes: string[] = [];
    const modifiedFiles = new Set<string>();
    for (const adapter of ctx.adapters) {
      const group = fixes.filter((f) => f.language === adapter.language);
      if (!group.length) continue;
      const result = await adapter.applyDeterministicFix(group);
      result.appliedIds.forEach((id) => appliedIds.add(id));
      result.modifiedFiles.forEach((file) => modifiedFiles.add(file));
      notes.push(...result.notes);
    }
    const skipped = selected.filter((f) => !appliedIds.has(f.id)).map((f) => ({
      id: f.id,
      reason: fixes.includes(f) ? 'Adapter skipped the edit. Review notes.' : 'Manual change required.',
    }));
    return json({ appliedIds: [...appliedIds], skipped, modifiedFiles: [...modifiedFiles], notes });
  });

  server.registerTool('hygiene_verify', {
    description: 'Run trusted project verification commands and compare approved scope and scan metrics.',
    inputSchema: {
      rootDir, scope,
      baselineMetrics: z.object({
        pack: z.enum(['control-flow', 'structure']).optional(),
        paths: paths.optional(),
        findingsCount: z.number().int().nonnegative(),
        dependencyViolations: z.number().int().nonnegative().optional(),
        avgComplexity: z.number().optional(),
      }).optional(),
    },
  }, async (args) => {
    const ctx = await context(args.rootDir);
    const approved = [...checkFiles(ctx.rootDir, args.scope, ctx.config.guardrails.maxFilesPerPr)];
    const baseline = args.baselineMetrics;
    baseline?.paths?.forEach((p) => projectPath(ctx.rootDir, p));
    const result = await verifyChanges({
      rootDir: ctx.rootDir, config: ctx.config, scope: approved, approvedFiles: approved,
      autoDetectChangedFiles: true, requireGit: true, baselineMetrics: baseline,
      collectCurrentMetrics: (metrics) => measureScan(metrics, approved, {
        'control-flow': (paths) => scanControlFlowPack({ ...ctx, paths }),
        structure: (paths) => scanStructurePack({ ...ctx, paths }),
      }),
    });
    for (const name of ['typecheck', 'test']) {
      if (!result.checks.some((check) => check.name === name)) {
        result.reasons.push(`Missing verification command: ${name}`);
        result.status = 'REJECT';
      }
    }
    return json(result);
  });

  server.registerTool('hygiene_lock_rules', {
    description: 'Preview CI rules. Write only after separate approval of the preview digest and exact files.',
    inputSchema: {
      rootDir, acceptedFindings: z.array(FindingSchema).default([]),
      approval: z.object({ digest: z.string(), scope }).optional(),
    },
  }, async (args) => {
    const ctx = await context(args.rootDir);
    const patches = await generateLockRulePatches(ctx.adapters, args.acceptedFindings, ctx.rootDir);
    const targets = patches.map((patch) => projectPath(ctx.rootDir, patch.targetFile));
    const preview = digest({ rootDir: ctx.rootDir, patches });
    if (args.approval) {
      const files = checkFiles(ctx.rootDir, args.approval.scope, ctx.config.guardrails.maxFilesPerPr);
      if (preview !== args.approval.digest || targets.some((file) => !files.has(file))) {
        throw new Error('Rule preview or scope changed. Preview again and renew approval.');
      }
    }
    const appliedFiles = args.approval ? applyRulePatches(ctx.rootDir, patches) : [];
    return json({ applied: Boolean(args.approval), appliedFiles, patches, digest: preview });
  });

  return { server, toolNames: REGISTERED_MCP_TOOLS };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const { server } = createHygieneMcpServer(process.env.HYGIENE_ROOT);
  server.connect(new StdioServerTransport()).catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
