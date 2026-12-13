import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type {
  ApplyResult,
  CallerSlice,
  Finding,
  LanguageAdapter,
  RulePatch,
} from '@hygiene/core';
import { runAstGrepRules } from '@hygiene/shared-analyzers';
import {
  runDependencyCruiserCheck,
  runKnipCheck,
  runTypescriptEslintCheck,
} from './external-tools.js';
import { generateTsLockRulesPatch } from './lock-rules.js';
import {
  analyzeTsStructureSignals,
  applyTsDeterministicFix,
  getTsSymbolCallers,
} from './ts-morph-analyzer.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_RULES_DIR = path.resolve(__dirname, '..', 'rules');

export interface TypeScriptAdapterOptions {
  rootDir?: string;
  entryBoundaries?: string[];
  enableExternalClis?: boolean;
}

export class TypeScriptAdapter implements LanguageAdapter {
  readonly language = 'typescript' as const;
  readonly fileExtensions = ['.ts', '.tsx', '.mts', '.cts', '.js', '.jsx', '.mjs', '.cjs'];

  private readonly defaultRootDir: string;
  private readonly entryBoundaries: string[];
  private readonly enableExternalClis: boolean;
  private lastWarnings: string[] = [];

  constructor(options: TypeScriptAdapterOptions = {}) {
    this.defaultRootDir = options.rootDir ?? process.cwd();
    this.entryBoundaries = options.entryBoundaries ?? [
      'src/api/**',
      'src/db/**',
      'src/env.ts',
    ];
    this.enableExternalClis = options.enableExternalClis ?? true;
  }

  getAstGrepRulesDir(): string {
    return DEFAULT_RULES_DIR;
  }

  consumeWarnings(): string[] {
    const out = [...this.lastWarnings];
    this.lastWarnings = [];
    return out;
  }

  async scanControlFlow(rootDir: string, paths: string[]): Promise<Finding[]> {
    const warnings: string[] = [];
    const astGrepRes = runAstGrepRules({
      rootDir,
      paths,
      rulesDir: path.join(this.getAstGrepRulesDir(), 'control-flow'),
      pack: 'control-flow',
      extensions: this.fileExtensions,
      languageName: this.language,
    });
    warnings.push(...astGrepRes.warnings);

    const findings: Finding[] = [...astGrepRes.findings];

    if (this.enableExternalClis) {
      const eslintRes = await runTypescriptEslintCheck(rootDir, paths);
      findings.push(...eslintRes.findings);
      warnings.push(...eslintRes.warnings);
    }

    this.lastWarnings.push(...warnings);
    return findings;
  }

  async scanStructure(rootDir: string, paths: string[]): Promise<Finding[]> {
    const warnings: string[] = [];
    const astGrepRes = runAstGrepRules({
      rootDir,
      paths,
      rulesDir: path.join(this.getAstGrepRulesDir(), 'structure'),
      pack: 'structure',
      extensions: this.fileExtensions,
      languageName: this.language,
    });
    warnings.push(...astGrepRes.warnings);

    const tsMorphRes = await analyzeTsStructureSignals(rootDir, paths);
    warnings.push(...tsMorphRes.warnings);

    const findings: Finding[] = [...astGrepRes.findings, ...tsMorphRes.findings];

    if (this.enableExternalClis) {
      const [knipRes, depcruiseRes] = await Promise.all([
        runKnipCheck(rootDir),
        runDependencyCruiserCheck(rootDir, paths),
      ]);
      findings.push(...knipRes.findings, ...depcruiseRes.findings);
      warnings.push(...knipRes.warnings, ...depcruiseRes.warnings);
    }

    this.lastWarnings.push(...warnings);
    return findings;
  }

  async getSymbolCallers(filePath: string, symbol: string): Promise<CallerSlice[]> {
    return getTsSymbolCallers(
      this.defaultRootDir,
      filePath,
      symbol,
      this.entryBoundaries,
    );
  }

  async applyDeterministicFix(
    findings: Finding[],
    rootDir?: string,
  ): Promise<ApplyResult> {
    return applyTsDeterministicFix(rootDir ?? this.defaultRootDir, findings);
  }

  async generateLockRulesPatch(
    acceptedFindings: Finding[],
    rootDir?: string,
  ): Promise<RulePatch[]> {
    return generateTsLockRulesPatch(acceptedFindings, rootDir ?? this.defaultRootDir);
  }
}

export function createTypeScriptAdapter(
  options: TypeScriptAdapterOptions = {},
): TypeScriptAdapter {
  return new TypeScriptAdapter(options);
}

export * from './ts-morph-analyzer.js';
export * from './external-tools.js';
export * from './lock-rules.js';
