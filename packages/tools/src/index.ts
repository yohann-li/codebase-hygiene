import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { z } from 'zod';
import {
  AdapterRegistry, FindingSchema, PackTypeSchema, generateLockRulePatches,
  inScope, loadHygieneConfig, type Finding, type PackType,
} from '@hygiene/core';
import { createGoAdapter, extractGoTopLevelSymbols } from '@hygiene/adapter-go';
import { createPythonAdapter, extractPythonTopLevelSymbols } from '@hygiene/adapter-python';
import { createTypeScriptAdapter, tsCohesion } from '@hygiene/adapter-ts';
import { scanControlFlowPack } from '@hygiene/pack-control-flow';
import { scanStructurePack } from '@hygiene/pack-structure';
import {
  analyzeGitCoChange, collectTargetFiles, computeDisconnectedSymbolComponents,
  previewSourceFixes,
} from '@hygiene/shared-analyzers';
import { directory, projectPath } from './workspace.js';

export { directory, projectPath, contains } from './workspace.js';
export { renderMarkdownReport, type PackType } from '@hygiene/core';

export async function project(root: string) {
  const rootDir = directory(root);
  const { config } = await loadHygieneConfig(rootDir);
  const options = { rootDir, entryBoundaries: config.architecture.entryBoundaries };
  const { active: adapters, missing } = new AdapterRegistry()
    .register(createTypeScriptAdapter(options))
    .register(createGoAdapter(options))
    .register(createPythonAdapter(options))
    .resolveForLanguages(config.languages);
  if (missing.length) throw new Error('Missing adapters: ' + missing.join(', '));
  return { rootDir, config, adapters };
}

type Project = Awaited<ReturnType<typeof project>>;

function digest(value: string | Buffer) {
  return createHash('sha256').update(value).digest('hex');
}

function scope(root: string, paths: string[]) {
  const normalized = new Set(paths.map((p) => projectPath(root, p, true)));
  return normalized.has('.') ? [] : [...normalized].sort();
}

export const reportSchema = z.object({
  pack: PackTypeSchema,
  paths: z.array(z.string().min(1)),
  runtimeStatsPath: z.string().min(1).optional(),
  languages: z.array(z.string().min(1)).min(1),
  configHash: z.string().regex(/^[0-9a-f]{64}$/),
  filesScanned: z.number().int().nonnegative(),
  rootDir: z.string().min(1),
  generatedAt: z.iso.datetime(),
  findings: z.array(FindingSchema),
  summary: z.object({ total: z.number().int().nonnegative() }),
  warnings: z.array(z.string()),
  versions: z.record(z.string(), z.string().regex(/^[0-9a-f]{64}$/)),
}).refine((r) => r.findings.length === r.summary.total &&
  r.findings.every((f) => f.pack === r.pack && f.targets.some((t) => inScope(t.filePath, r.paths))) &&
  new Set(r.findings.map((f) => f.id)).size === r.findings.length, 'Inconsistent scan evidence');

export type Report = z.infer<typeof reportSchema>;

export function fileVersion(root: string, file: string) {
  const absolute = path.join(root, projectPath(root, file, true));
  const stat = fs.lstatSync(absolute);
  if (!stat.isFile() || stat.nlink !== 1) throw new Error('Expected an unlinked file: ' + file);
  return digest(fs.readFileSync(absolute));
}

export async function scan(ctx: Project, pack: PackType, requested: string[] = [], stats?: string) {
  const { rootDir, config, adapters } = ctx;
  const paths = scope(rootDir, requested);
  if (paths.some((p) => p.startsWith('-') || /["%\x60$]/.test(p))) {
    throw new Error('Unsupported analyzer argument in scan paths.');
  }
  const extensions = adapters.flatMap((a) => a.fileExtensions);
  if (stats && pack !== 'control-flow') throw new Error('Runtime stats require control-flow.');
  const runtimeStatsPath = stats === undefined ? undefined : projectPath(rootDir, stats, true);
  const files = collectTargetFiles(rootDir, paths, extensions);
  const report = pack === 'control-flow'
    ? await scanControlFlowPack({ ...ctx, paths, runtimeStatsPath })
    : await scanStructurePack({ ...ctx, paths });
  const versions = new Map<string, string>();
  for (const finding of report.findings) {
    for (const { filePath } of finding.targets) {
      if (versions.has(filePath)) continue;
      const file = projectPath(rootDir, filePath);
      // Historical pairs and directory findings need not have editable source.
      const absolute = path.join(rootDir, file);
      // pnpm deploy may temporarily hard-link sources. Enforce link counts only for writes.
      if (fs.lstatSync(absolute, { throwIfNoEntry: false })?.isFile()) {
        versions.set(filePath, digest(fs.readFileSync(absolute)));
      }
    }
  }
  for (const p of paths.length ? paths : ['.']) {
    if (!files.some((abs) => inScope(path.relative(rootDir, abs), [p]))) {
      report.warnings.push('No supported source files in scope: ' + p);
    }
  }
  const result = {
    ...report, paths, runtimeStatsPath, filesScanned: files.length, languages: config.languages,
    configHash: digest(JSON.stringify(config)), versions: Object.fromEntries(versions),
  };
  reportSchema.parse(result);
  return result;
}

export function compare(base: Report, head: Report) {
  const identity = (r: Report) => JSON.stringify([r.pack, r.paths, r.languages, r.configHash, r.runtimeStatsPath]);
  if (identity(base) !== identity(head)) throw new Error('Incomparable scan scopes or configuration.');
  const ids = (r: Report) => new Set(r.findings.map((f) => f.id));
  const before = ids(base);
  const after = ids(head);
  return {
    added: [...after].filter((id) => !before.has(id)),
    removed: [...before].filter((id) => !after.has(id)),
    delta: after.size - before.size,
    warnings: { base: base.warnings, head: head.warnings },
  };
}

function source(ctx: Project, input: string) {
  const file = projectPath(ctx.rootDir, input, true);
  const absolute = path.join(ctx.rootDir, file);
  const adapter = ctx.adapters.find((a) => a.fileExtensions.includes(path.extname(file)));
  if (!adapter || !fs.statSync(absolute).isFile()) throw new Error('Unsupported source file: ' + file);
  return { file, absolute, adapter };
}

export async function callers(ctx: Project, input: string, symbol: string) {
  const { file, adapter } = source(ctx, input);
  if (!symbol.trim()) throw new Error('Missing symbol.');
  const matches = await adapter.getSymbolCallers(file, symbol);
  for (const match of matches) projectPath(ctx.rootDir, match.filePath, true);
  const warnings = adapter.language === 'typescript' ? [] :
    ['Python and Go may use textual references when LSP is unavailable. Results capped at 25.'];
  if (!matches.length) warnings.push('No references found. Dynamic or unresolved callers may be missing.');
  return { language: adapter.language, callers: matches, warnings };
}

export function cohesion(ctx: Project, input: string) {
  const { file, absolute, adapter: { language } } = source(ctx, input);
  function heuristicGroups() {
    const text = fs.readFileSync(absolute, 'utf8');
    const symbols = language === 'go' ? extractGoTopLevelSymbols(text) : extractPythonTopLevelSymbols(text);
    return computeDisconnectedSymbolComponents(symbols, text);
  }
  const components = language === 'typescript' ? tsCohesion(ctx.rootDir, absolute) : heuristicGroups();
  const warnings = language === 'typescript' ? [] : ['Heuristic top-level symbol graph.'];
  if (!components.length) warnings.push('No supported top-level symbols found.');
  return { file, language, components, warnings };
}

export async function coChange(root: string, requested: string[] = []) {
  const paths = scope(root, requested);
  const { pairs, warnings } = await analyzeGitCoChange(root);
  return { pairs: pairs.filter((p) => inScope(p.fileA, paths) || inScope(p.fileB, paths)), warnings };
}

export async function rulePatches(ctx: Project, accepted: Finding[]) {
  return { patches: await generateLockRulePatches(ctx.adapters, accepted, ctx.rootDir) };
}

export function select(report: Report, ids: string[]) {
  const selected = new Set(ids);
  if (!selected.size || selected.size !== ids.length) throw new Error('Expected unique finding IDs.');
  return ids.map((id) => {
    const matches = report.findings.filter((f) => f.id === id);
    if (matches.length !== 1) throw new Error('Unknown or ambiguous ID: ' + id);
    return matches[0]!;
  });
}

// The saved report identifies a request. Only fresh diagnostics supply edits.
export async function suggest(ctx: Project, saved: Report, ids: string[]) {
  const previous = select(saved, ids);
  const identity = (item: Finding) => {
    const { ruleId, language, targets, fix, proposedAction } = FindingSchema.parse(item);
    return JSON.stringify([ruleId, language, targets, fix, proposedAction]);
  };
  const report = await scan(ctx, saved.pack, saved.paths, saved.runtimeStatsPath);
  if (report.configHash !== saved.configHash) throw new Error('Stale analysis configuration.');
  const findings = select(report, ids);
  const groups = new Map<string, Finding[]>();
  const manual: Finding[] = [];
  for (const [i, f] of findings.entries()) {
    if (identity(f) !== identity(previous[i]!)) throw new Error('Stale diagnostic: ' + f.id);
    for (const { filePath } of f.targets) {
      if (!inScope(filePath, report.paths)) throw new Error('Outside scan paths: ' + filePath);
      if (!saved.versions[filePath] || saved.versions[filePath] !== report.versions[filePath]) {
        throw new Error('Stale or missing source: ' + filePath);
      }
    }
    if (!f.fix || !f.autofixable || f.targets.length !== 1) {
      manual.push(f);
      continue;
    }
    const file = f.targets[0]!.filePath;
    const group = groups.get(file) ?? [];
    group.push(f);
    groups.set(file, group);
  }
  const patches = [...groups].map(([file, group]) => {
    const edits = group.flatMap((f) => f.fix!.edits);
    const overlaps = (other: typeof edits[number]) => edits.some((edit) =>
      edit.start === other.start || (edit.start < other.end && other.start < edit.end),
    );
    for (const f of report.findings) {
      if (f.targets[0]?.filePath === file && !ids.includes(f.id) &&
          f.fix?.edits.some(overlaps)) {
        throw new Error('Partial shared or conflicting edit: ' + f.id);
      }
    }
    const content = previewSourceFixes(fs.readFileSync(path.join(ctx.rootDir, file), 'utf8'), group);
    return { file, version: report.versions[file]!, content };
  });
  return { report, patches, manual };
}
