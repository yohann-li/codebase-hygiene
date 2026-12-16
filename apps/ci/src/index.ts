#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { Command, Option } from 'commander';
import { directory, reportSchema } from '@hygiene/tools';
import { audit, autoRefactor, policySchema, qualityGate } from './pipeline.js';

const cli = new Command().name('hygiene-ci').exitOverride()
  .option('--cwd <dir>', 'Trusted project root', process.cwd())
  .option('--policy <file>', 'Trusted CI policy JSON, relative to cwd');
const root = () => directory(path.resolve(cli.opts().cwd));
const read = (file: string) => JSON.parse(fs.readFileSync(path.resolve(root(), file), 'utf8'));
const report = (file: string) => reportSchema.parse(read(file));
const policy = () => policySchema.parse(cli.opts().policy ? read(cli.opts().policy) : {});
function output(value: { status: string }) {
  console.log(JSON.stringify(value, null, 2));
  if (value.status !== 'PASS') process.exitCode = 1;
}

cli.command('audit')
  .addOption(new Option('--pack <pack>').choices(['control-flow', 'structure']).default('control-flow'))
  .option('--paths <paths...>', 'Analysis scope', [])
  .option('--runtime-stats <file>')
  .option('--review', 'Request read-only acpx review', false)
  .action(async (opts) => {
    const result = await audit(root(), opts.pack, opts.paths, opts.runtimeStats, policy(), opts.review);
    console.log(JSON.stringify(result, null, 2));
  });

cli.command('quality-gate').requiredOption('--base <report>').requiredOption('--head <report>')
  .action((opts) => output(qualityGate(report(opts.base), report(opts.head), policy())));

cli.command('auto-refactor').requiredOption('--report <file>')
  .requiredOption('--ids <ids>', 'Explicitly approved comma-separated finding IDs')
  .requiredOption('--scope <files...>', 'Exact approved project-relative files')
  .action(async (opts) => output(await autoRefactor(
    root(), report(opts.report), opts.ids.split(',').map((id: string) => id.trim()), opts.scope, policy(),
  )));

cli.parseAsync().catch((error) => {
  if (error.exitCode === 0) return;
  console.error(JSON.stringify({ status: 'ERROR', message: error.message }));
  process.exitCode = 2;
});
