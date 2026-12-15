#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { Command, Option } from 'commander';
import {
  AdapterRegistry,
  applyRulePatches,
  generateLockRulePatches,
  loadHygieneConfig,
  renderJsonReport,
  renderMarkdownReport,
  type Finding,
  type PackType,
  type ScanReport,
} from '@hygiene/core';
import { createGoAdapter } from '@hygiene/adapter-go';
import { createPythonAdapter } from '@hygiene/adapter-python';
import { createTypeScriptAdapter } from '@hygiene/adapter-ts';
import { scanControlFlowPack } from '@hygiene/pack-control-flow';
import { scanStructurePack } from '@hygiene/pack-structure';
import { measureScan, verifyChanges, type ScanBaseline } from '@hygiene/verifier';
import { BACKENDS, runAutomatedPipeline, type AgentBackend } from '@hygiene/agent-runtime';

const CONFIG_TEMPLATE = `import { defineConfig } from '@hygiene/core';

export default defineConfig({
  languages: ['typescript'],
  architecture: {
    style: 'feature-sliced',
    sharedThreshold: 3,
    legacyAclDir: 'src/adapters/legacy',
    entryBoundaries: ['src/api/**', 'src/db/**', 'src/env.ts'],
  },
  baseline: {
    browserslistOrEngines: 'node >= 20',
    minAppVersion: '4.2.0',
    sunsetGraceDays: 30,
  },
  guardrails: {
    ruleOfThree: true,
    forbidLineCountOnlySplit: true,
    maxFilesPerPr: 15,
    strictScopeOnly: true,
  },
  verification: {
    typecheckCmd: 'pnpm typecheck',
    testCmd: 'pnpm test',
  },
});
`;

function buildRegistry(
  rootDir: string,
  entryBoundaries: string[],
): AdapterRegistry {
  const registry = new AdapterRegistry();
  registry.register(
    createTypeScriptAdapter({
      rootDir,
      entryBoundaries,
    }),
  );
  registry.register(
    createPythonAdapter({
      rootDir,
      entryBoundaries,
    }),
  );
  registry.register(
    createGoAdapter({
      rootDir,
      entryBoundaries,
    }),
  );
  return registry;
}

function loadFindingsFile(findingsPath: string): Finding[] {
  const raw = JSON.parse(fs.readFileSync(findingsPath, 'utf8')) as
    | Finding[]
    | ScanReport;
  if (Array.isArray(raw)) {
    return raw;
  }
  return raw.findings ?? [];
}

const program = new Command();

program
  .name('hygiene')
  .description('Codebase Hygiene Engine CLI — entropy reduction for control flow and structure')
  .version('0.1.0');

program
  .command('init')
  .description('Write a starter hygiene.config.ts into the target directory')
  .option('--dir <path>', 'Target repository directory', process.cwd())
  .action((opts: { dir: string }) => {
    const targetDir = path.resolve(opts.dir);
    const outPath = path.join(targetDir, 'hygiene.config.ts');
    if (fs.existsSync(outPath)) {
      console.error(`Config already exists at ${outPath}`);
      process.exitCode = 1;
      return;
    }
    fs.mkdirSync(targetDir, { recursive: true });
    fs.writeFileSync(outPath, CONFIG_TEMPLATE, 'utf8');
    console.log(`Created ${outPath}`);
  });

program
  .command('scan')
  .description('Run deterministic control-flow or structure scan')
  .option('--pack <pack>', 'Pack to run: control-flow | structure', 'control-flow')
  .option('--paths <paths...>', 'Target paths relative to cwd', [])
  .option('--runtime-stats <path>', 'Optional runtime hits JSON map')
  .option('--format <format>', 'Output format: json | markdown', 'markdown')
  .option('--cwd <dir>', 'Target repository root directory', process.cwd())
  .action(
    async (opts: {
      pack: string;
      paths: string[];
      runtimeStats?: string;
      format: string;
      cwd: string;
    }) => {
      const rootDir = path.resolve(opts.cwd);
      const pack = opts.pack as PackType;
      if (pack !== 'control-flow' && pack !== 'structure') {
        console.error(`Invalid pack "${opts.pack}". Use control-flow or structure.`);
        process.exitCode = 1;
        return;
      }

      const loaded = await loadHygieneConfig(rootDir);
      const registry = buildRegistry(
        rootDir,
        loaded.config.architecture.entryBoundaries,
      );
      const { active, missing } = registry.resolveForLanguages(
        loaded.config.languages,
      );

      const report =
        pack === 'control-flow'
          ? await scanControlFlowPack({
              rootDir,
              paths: opts.paths,
              config: loaded.config,
              adapters: active,
              runtimeStatsPath: opts.runtimeStats,
            })
          : await scanStructurePack({
              rootDir,
              paths: opts.paths,
              config: loaded.config,
              adapters: active,
            });

      if (missing.length > 0) {
        report.warnings.push(
          `No LanguageAdapter registered for: ${missing.join(', ')}`,
        );
      }

      console.log(
        opts.format === 'json'
          ? renderJsonReport(report)
          : renderMarkdownReport(report),
      );
    },
  );

program
  .command('apply-deterministic')
  .description('Apply deterministic fixes (e.g., lossless moves/renames) for approved finding IDs')
  .requiredOption('--findings <path>', 'Path to JSON findings array or ScanReport')
  .requiredOption('--ids <ids>', 'Comma-separated finding IDs to apply')
  .option('--cwd <dir>', 'Target repository root directory', process.cwd())
  .action(async (opts: { findings: string; ids: string; cwd: string }) => {
    const rootDir = path.resolve(opts.cwd);
    const loaded = await loadHygieneConfig(rootDir);
    const registry = buildRegistry(
      rootDir,
      loaded.config.architecture.entryBoundaries,
    );
    const allFindings = loadFindingsFile(path.resolve(rootDir, opts.findings));
    const selectedIds = new Set(opts.ids.split(',').map((s) => s.trim()).filter(Boolean));
    const targetFindings = allFindings.filter((f) => selectedIds.has(f.id));

    const results = [];
    for (const adapter of registry.list()) {
      const langFindings = targetFindings.filter(
        (f) => f.language === adapter.language,
      );
      if (langFindings.length === 0) continue;
      results.push(await adapter.applyDeterministicFix(langFindings));
    }

    console.log(JSON.stringify(results, null, 2));
  });

program
  .command('verify')
  .description('Run deterministic verification gates (scope, typecheck, tests, metrics)')
  .option('--scope <paths...>', 'Approved file scope', [])
  .option('--baseline <path>', 'Path to baseline metrics JSON or ScanReport')
  .option('--format <format>', 'Output format: json | markdown', 'json')
  .option('--cwd <dir>', 'Target repository root directory', process.cwd())
  .action(
    async (opts: {
      scope: string[];
      baseline?: string;
      format: string;
      cwd: string;
    }) => {
      const rootDir = path.resolve(opts.cwd);
      const loaded = await loadHygieneConfig(rootDir);

      let baselineMetrics: ScanBaseline | undefined;
      if (opts.baseline) {
        const raw = JSON.parse(
          fs.readFileSync(path.resolve(rootDir, opts.baseline), 'utf8'),
        ) as ScanBaseline | ScanReport;
        if (!raw || typeof raw !== 'object') throw new Error('Invalid metrics baseline.');
        baselineMetrics =
          'findings' in raw
            ? { findingsCount: raw.findings.length, pack: raw.pack, paths: raw.paths }
            : raw;
      }

      const { config } = loaded;
      const registry = buildRegistry(rootDir, config.architecture.entryBoundaries);
      const { active: adapters, missing } = registry.resolveForLanguages(config.languages);
      const result = await verifyChanges({
        rootDir,
        config: loaded.config,
        scope: opts.scope,
        approvedFiles: opts.scope.length > 0 ? opts.scope : undefined,
        autoDetectChangedFiles: true,
        baselineMetrics,
        async collectCurrentMetrics(baseline) {
          if (missing.length) throw new Error(`Missing adapters: ${missing.join(', ')}`);
          return measureScan(baseline, opts.scope, {
            'control-flow': (paths) => scanControlFlowPack({ rootDir, paths, config, adapters }),
            structure: (paths) => scanStructurePack({ rootDir, paths, config, adapters }),
          });
        },
      });

      if (opts.format === 'json') {
        console.log(JSON.stringify(result, null, 2));
      } else {
        console.log(`Verification Status: ${result.status}`);
        for (const check of result.checks) {
          console.log(`- [${check.passed ? 'PASS' : 'FAIL'}] ${check.name}: ${check.command}`);
        }
        for (const reason of result.reasons) {
          console.log(`- Reason: ${reason}`);
        }
      }

      if (result.status === 'REJECT') {
        process.exitCode = 1;
      }
    },
  );

program
  .command('lock-rules')
  .description('Generate or apply CI fitness gate patches from accepted findings')
  .requiredOption('--findings <path>', 'Path to accepted findings JSON or ScanReport')
  .option('--apply', 'Write generated config patches to disk', false)
  .option('--cwd <dir>', 'Target repository root directory', process.cwd())
  .action(async (opts: { findings: string; apply: boolean; cwd: string }) => {
    const rootDir = path.resolve(opts.cwd);
    const loaded = await loadHygieneConfig(rootDir);
    const registry = buildRegistry(
      rootDir,
      loaded.config.architecture.entryBoundaries,
    );
    const { active } = registry.resolveForLanguages(loaded.config.languages);
    const findings = loadFindingsFile(path.resolve(rootDir, opts.findings));
    const patches = await generateLockRulePatches(active, findings, rootDir);
    const appliedFiles = opts.apply ? applyRulePatches(rootDir, patches) : [];

    console.log(JSON.stringify({ applied: opts.apply, appliedFiles, patches }, null, 2));
  });

program
  .command('run')
  .description('Run Mode A 7-stage acpx automated governance pipeline')
  .option('--pack <pack>', 'Pack to run: control-flow | structure', 'control-flow')
  .option('--paths <paths...>', 'Target paths relative to cwd', [])
  .option('--dry-run', 'Run scan and arbitration only without invoking acpx', false)
  .addOption(new Option('--agent <agent>', 'acpx backend').choices([...BACKENDS]).default('claude'))
  .option('--model <id>', 'Model ID advertised by the ACP backend')
  .option('--approve-ids <ids>', 'Comma-separated finding IDs approved for execution')
  .option('--approve-tier-a', 'Automatically approve all Tier A findings without read-only LLM audit', false)
  .option('--runtime-stats <path>', 'Optional runtime hits or coverage JSON file')
  .option('--cwd <dir>', 'Target repository root directory', process.cwd())
  .action(
    async (opts: {
      pack: string;
      paths: string[];
      dryRun: boolean;
      agent: AgentBackend;
      model?: string;
      approveIds?: string;
      approveTierA: boolean;
      runtimeStats?: string;
      cwd: string;
    }) => {
      const rootDir = path.resolve(opts.cwd);
      const pack = opts.pack as PackType;
      if (pack !== 'control-flow' && pack !== 'structure') {
        console.error(`Invalid pack "${opts.pack}".`);
        process.exitCode = 1;
        return;
      }

      const loaded = await loadHygieneConfig(rootDir);
      const registry = buildRegistry(
        rootDir,
        loaded.config.architecture.entryBoundaries,
      );
      const { active } = registry.resolveForLanguages(loaded.config.languages);

      const approvedFindingIds = opts.approveIds !== undefined
        ? opts.approveIds
            .split(',')
            .map((s) => s.trim())
            .filter(Boolean)
        : undefined;

      const selectApprovedIds =
        !approvedFindingIds && opts.approveTierA
          ? async (report: ScanReport) =>
              report.findings.filter((f) => f.tier === 'A').map((f) => f.id)
          : undefined;

      const result = await runAutomatedPipeline({
        rootDir,
        pack,
        paths: opts.paths,
        config: loaded.config,
        adapters: active,
        agent: opts.agent,
        model: opts.model,
        dryRun: opts.dryRun,
        approvedFindingIds,
        selectApprovedIds,
        runtimeStatsPath: opts.runtimeStats,
      });

      console.log(JSON.stringify(result, null, 2));
      if (result.verification?.status === 'REJECT') process.exitCode = 1;
    },
  );

program.parseAsync(process.argv).catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
