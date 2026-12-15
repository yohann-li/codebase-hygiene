#!/usr/bin/env node
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import {
  AdapterRegistry,
  applyRulePatches,
  generateLockRulePatches,
  FindingSchema,
  loadHygieneConfig,
  type Finding,
} from '@hygiene/core';
import { createGoAdapter } from '@hygiene/adapter-go';
import { createPythonAdapter } from '@hygiene/adapter-python';
import { createTypeScriptAdapter } from '@hygiene/adapter-ts';
import { scanControlFlowPack } from '@hygiene/pack-control-flow';
import { scanStructurePack } from '@hygiene/pack-structure';
import { measureScan, verifyChanges } from '@hygiene/verifier';

export const REGISTERED_MCP_TOOLS = [
  'hygiene_scan_control_flow',
  'hygiene_scan_structure',
  'hygiene_apply_deterministic',
  'hygiene_verify',
  'hygiene_lock_rules',
] as const;

export function createHygieneMcpServer(defaultRootDir = process.cwd()): {
  server: McpServer;
  toolNames: readonly string[];
} {
  const server = new McpServer({
    name: 'hygiene',
    version: '0.1.0',
  });

  const findingsCache = new Map<string, Map<string, Finding>>();

  async function resolveContext(rootDir?: string) {
    const resolvedRoot = path.resolve(rootDir ?? defaultRootDir);
    let cache = findingsCache.get(resolvedRoot);
    if (!cache) {
      cache = new Map<string, Finding>();
      findingsCache.set(resolvedRoot, cache);
    }
    const loaded = await loadHygieneConfig(resolvedRoot);
    const registry = new AdapterRegistry();
    registry.register(
      createTypeScriptAdapter({
        rootDir: resolvedRoot,
        entryBoundaries: loaded.config.architecture.entryBoundaries,
      }),
    );
    registry.register(
      createPythonAdapter({
        rootDir: resolvedRoot,
        entryBoundaries: loaded.config.architecture.entryBoundaries,
      }),
    );
    registry.register(
      createGoAdapter({
        rootDir: resolvedRoot,
        entryBoundaries: loaded.config.architecture.entryBoundaries,
      }),
    );
    const { active, missing } = registry.resolveForLanguages(loaded.config.languages);
    return { resolvedRoot, cache, config: loaded.config, adapters: active, missing, registry };
  }

  server.registerTool(
    'hygiene_scan_control_flow',
    {
      description:
        'Scan repository paths for conditional branch bloat, silent fallbacks, and swallowed exceptions with arbitrated findings.',
      inputSchema: {
        paths: z.array(z.string()).default([]),
        rootDir: z.string().optional(),
        includeRuntimeStats: z.boolean().optional(),
        runtimeStatsPath: z.string().optional(),
      },
    },
    async ({ paths, rootDir, includeRuntimeStats, runtimeStatsPath }) => {
      const ctx = await resolveContext(rootDir);
      const report = await scanControlFlowPack({
        rootDir: ctx.resolvedRoot,
        paths,
        config: ctx.config,
        adapters: ctx.adapters,
        runtimeStatsPath: includeRuntimeStats ? runtimeStatsPath : undefined,
      });
      for (const f of report.findings) ctx.cache.set(f.id, f);
      return {
        content: [{ type: 'text', text: JSON.stringify(report, null, 2) }],
      };
    },
  );

  server.registerTool(
    'hygiene_scan_structure',
    {
      description:
        'Scan repository paths for naming violations, git co-change temporal coupling, dumping grounds, boundary leaks, and cohesion splits.',
      inputSchema: {
        paths: z.array(z.string()).default([]),
        rootDir: z.string().optional(),
      },
    },
    async ({ paths, rootDir }) => {
      const ctx = await resolveContext(rootDir);
      const report = await scanStructurePack({
        rootDir: ctx.resolvedRoot,
        paths,
        config: ctx.config,
        adapters: ctx.adapters,
      });
      for (const f of report.findings) ctx.cache.set(f.id, f);
      return {
        content: [{ type: 'text', text: JSON.stringify(report, null, 2) }],
      };
    },
  );

  server.registerTool(
    'hygiene_apply_deterministic',
    {
      description:
        'Apply deterministic lossless fixes or file moves/import rewrites for approved finding IDs.',
      inputSchema: {
        findingIds: z.array(z.string().min(1)),
        rootDir: z.string().optional(),
      },
    },
    async ({ findingIds, rootDir }) => {
      const ctx = await resolveContext(rootDir);
      const selected = findingIds
        .map((id) => ctx.cache.get(id))
        .filter((f): f is Finding => f !== undefined);

      const results = [];
      for (const adapter of ctx.adapters) {
        const langFindings = selected.filter((f) => f.language === adapter.language);
        if (langFindings.length > 0) {
          results.push(await adapter.applyDeterministicFix(langFindings));
        }
      }
      return {
        content: [{ type: 'text', text: JSON.stringify(results, null, 2) }],
      };
    },
  );

  server.registerTool(
    'hygiene_verify',
    {
      description:
        'Verify repository state against scope limits, typecheck, tests, and baseline hygiene metrics.',
      inputSchema: {
        scope: z.array(z.string()).default([]),
        rootDir: z.string().optional(),
        baselineMetrics: z
          .object({
            pack: z.enum(['control-flow', 'structure']).optional(),
            paths: z.array(z.string()).optional(),
            findingsCount: z.number().int().nonnegative(),
            dependencyViolations: z.number().int().nonnegative().optional(),
            avgComplexity: z.number().optional(),
          })
          .optional(),
      },
    },
    async ({ scope, rootDir, baselineMetrics }) => {
      const ctx = await resolveContext(rootDir);
      const result = await verifyChanges({
        rootDir: ctx.resolvedRoot,
        config: ctx.config,
        scope,
        approvedFiles: scope.length > 0 ? scope : undefined,
        autoDetectChangedFiles: true,
        baselineMetrics,
        async collectCurrentMetrics(baseline) {
          if (ctx.missing.length) throw new Error(`Missing adapters: ${ctx.missing.join(', ')}`);
          const options = { rootDir: ctx.resolvedRoot, config: ctx.config, adapters: ctx.adapters };
          return measureScan(baseline, scope, {
            'control-flow': (paths) => scanControlFlowPack({ ...options, paths }),
            structure: (paths) => scanStructurePack({ ...options, paths }),
          });
        },
      });
      return {
        content: [{ type: 'text', text: JSON.stringify(result, null, 2) }],
      };
    },
  );

  server.registerTool(
    'hygiene_lock_rules',
    {
      description:
        'Generate deterministic CI fitness gate patches (eslint, dependency-cruiser, ls-lint) from accepted findings.',
      inputSchema: {
        acceptedFindings: z.array(FindingSchema).default([]),
        apply: z.boolean().default(false),
        rootDir: z.string().optional(),
      },
    },
    async ({ acceptedFindings, apply, rootDir }) => {
      const ctx = await resolveContext(rootDir);
      const patches = await generateLockRulePatches(ctx.adapters, acceptedFindings, ctx.resolvedRoot);
      const appliedFiles = apply
        ? applyRulePatches(ctx.resolvedRoot, patches)
        : [];
      return {
        content: [
          {
            type: 'text',
            text: JSON.stringify({ applied: apply, appliedFiles, patches }, null, 2),
          },
        ],
      };
    },
  );

  return { server, toolNames: REGISTERED_MCP_TOOLS };
}

async function main(): Promise<void> {
  const { server } = createHygieneMcpServer(process.cwd());
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

const isEntrypoint =
  process.argv[1] !== undefined &&
  import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href;

if (isEntrypoint) {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
