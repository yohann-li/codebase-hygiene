#!/usr/bin/env node
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { createRequire } from 'node:module';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { z } from 'zod';
import {
  callers, coChange, cohesion, compare, project, reportSchema, rulePatches, scan, select, suggest,
} from '@hygiene/tools';
import { workspaceRoot } from './workspace.js';

const version: string = createRequire(import.meta.url)('../package.json').version;
const rootDir = z.string().min(1).describe('Absolute path of the trusted, user-selected project.');
const paths = z.array(z.string().min(1)).default([]);
const file = z.string().min(1);
const selection = { rootDir, report: reportSchema, findingIds: z.array(z.string().min(1)).min(1) };

function json(value: unknown) {
  return { content: [{ type: 'text' as const, text: JSON.stringify(value) }] };
}

export function createHygieneMcpServer(allowedRoot?: string) {
  const server = new McpServer({ name: 'hygiene', version });
  const root = (requested: string) => workspaceRoot(server, requested, allowedRoot);
  const context = async (requested: string) => project(await root(requested));
  const annotations = { readOnlyHint: true };

  server.registerTool('hygiene_scan_control_flow', {
    annotations, description: 'Collect control-flow evidence in a trusted project.',
    inputSchema: { rootDir, paths, runtimeStatsPath: file.optional() },
  }, async (a) => json(await scan(await context(a.rootDir), 'control-flow', a.paths, a.runtimeStatsPath)));

  server.registerTool('hygiene_scan_structure', {
    annotations, description: 'Collect structural evidence including cross-directory coupling.',
    inputSchema: { rootDir, paths },
  }, async (a) => json(await scan(await context(a.rootDir), 'structure', a.paths)));

  server.registerTool('hygiene_callers', {
    annotations, description: 'Find references to a TypeScript, Python or Go symbol.',
    inputSchema: { rootDir, file, symbol: z.string().min(1) },
  }, async (a) => json(await callers(await context(a.rootDir), a.file, a.symbol)));

  server.registerTool('hygiene_cohesion', {
    annotations, description: 'Inspect connected symbol groups in one TypeScript, Python or Go file.',
    inputSchema: { rootDir, file },
  }, async (a) => json(cohesion(await context(a.rootDir), a.file)));

  server.registerTool('hygiene_co_change', {
    annotations, description: 'Find frequently co-edited Git pairs touching the requested paths.',
    inputSchema: { rootDir, paths },
  }, async (a) => json(await coChange(await root(a.rootDir), a.paths)));

  server.registerTool('hygiene_compare', {
    annotations, description: 'Return diagnostic differences between comparable scan reports.',
    inputSchema: { base: reportSchema, head: reportSchema },
  }, async (a) => json(compare(a.base, a.head)));

  server.registerTool('hygiene_suggest', {
    annotations, description: 'Preview fresh ESLint or Ruff edits. Other findings require manual judgment.',
    inputSchema: selection,
  }, async (a) => {
    const { patches, manual, report } = await suggest(await context(a.rootDir), a.report, a.findingIds);
    return json({ patches, manual, warnings: report.warnings });
  });

  server.registerTool('hygiene_rule_patches', {
    annotations, description: 'Preview rule configuration for selected findings.',
    inputSchema: selection,
  }, async (a) => json(await rulePatches(await context(a.rootDir), select(a.report, a.findingIds))));

  return { server };
}

if (process.argv[1] && import.meta.url === pathToFileURL(path.resolve(process.argv[1])).href) {
  const { server } = createHygieneMcpServer(process.env.HYGIENE_ROOT);
  server.connect(new StdioServerTransport()).catch((err) => {
    console.error(err);
    process.exitCode = 1;
  });
}
