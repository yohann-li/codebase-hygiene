#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { Command, Option } from 'commander';
import {
  callers, coChange, cohesion, compare, directory, project, renderMarkdownReport,
  reportSchema, rulePatches, scan, select, suggest, type PackType,
} from '@hygiene/tools';

const program = new Command().name('hygiene').description('Read-only code hygiene tools')
  .option('--cwd <dir>', 'Trusted project root', process.cwd());
const root = () => directory(path.resolve(program.opts().cwd));
const read = (file: string) => reportSchema.parse(JSON.parse(fs.readFileSync(path.resolve(root(), file), 'utf8')));
const ids = (value: string) => value.split(',').map((id) => id.trim());
const print = (value: unknown) => console.log(JSON.stringify(value, null, 2));

program.command('scan')
  .addOption(new Option('--pack <pack>').choices(['control-flow', 'structure']).default('control-flow'))
  .addOption(new Option('--format <format>').choices(['json', 'markdown']).default('markdown'))
  .option('--paths <paths...>', 'Project-relative files or directories', [])
  .option('--runtime-stats <path>', 'Control-flow hit counts or coverage')
  .action(async (opts: { pack: PackType; paths: string[]; runtimeStats?: string; format: string }) => {
    const report = await scan(await project(root()), opts.pack, opts.paths, opts.runtimeStats);
    if (opts.format === 'json') print(report);
    else console.log(renderMarkdownReport(report));
  });

program.command('callers <file> <symbol>').action(async (file, symbol) =>
  print(await callers(await project(root()), file, symbol)));
program.command('cohesion <file>').action(async (file) =>
  print(cohesion(await project(root()), file)));
program.command('co-change').option('--paths <paths...>').action(async (opts) =>
  print(await coChange(root(), opts.paths)));
program.command('compare <base> <head>').action((base, head) => print(compare(read(base), read(head))));
program.command('suggest <report>').requiredOption('--ids <ids>', 'Comma-separated finding IDs')
  .action(async (file, opts) => {
    const { patches, manual, report } = await suggest(await project(root()), read(file), ids(opts.ids));
    print({ patches, manual, warnings: report.warnings });
  });
program.command('rule-patches <report>').requiredOption('--ids <ids>', 'Comma-separated finding IDs')
  .action(async (file, opts) =>
    print(await rulePatches(await project(root()), select(read(file), ids(opts.ids)))));

program.parseAsync().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
