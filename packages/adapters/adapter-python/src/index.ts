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
  runPyrightCheck,
  runRuffCheck,
  runTachCheck,
  runVultureCheck,
} from './external-tools.js';
import { generatePythonLockRulesPatch } from './lock-rules.js';
import {
  analyzePythonStructureSignals,
  applyPythonDeterministicFix,
  getPythonSymbolCallers,
  type LspClientFactory,
} from './lsp-bridge.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_RULES_DIR = path.resolve(__dirname, '..', 'rules');

export interface PythonAdapterOptions {
  rootDir?: string;
  entryBoundaries?: string[];
  enableExternalClis?: boolean;
  createLspClient?: LspClientFactory;
}

export class PythonAdapter implements LanguageAdapter {
  readonly language = 'python' as const;
  readonly fileExtensions = ['.py'];

  private readonly defaultRootDir: string;
  private readonly entryBoundaries: string[];
  private readonly enableExternalClis: boolean;
  private readonly createLspClient?: LspClientFactory;
  private lastWarnings: string[] = [];

  constructor(options: PythonAdapterOptions = {}) {
    this.defaultRootDir = options.rootDir ?? process.cwd();
    this.entryBoundaries = options.entryBoundaries ?? [
      'src/api/**',
      'src/db/**',
      'src/env.py',
    ];
    this.enableExternalClis = options.enableExternalClis ?? true;
    this.createLspClient = options.createLspClient;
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
      const [ruffRes, pyrightRes] = await Promise.all([
        runRuffCheck(rootDir, paths),
        runPyrightCheck(rootDir, paths),
      ]);
      findings.push(...ruffRes.findings, ...pyrightRes.findings);
      warnings.push(...ruffRes.warnings, ...pyrightRes.warnings);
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

    const lspStructRes = await analyzePythonStructureSignals(
      rootDir,
      paths,
      this.createLspClient,
    );
    warnings.push(...lspStructRes.warnings);

    const findings: Finding[] = [...astGrepRes.findings, ...lspStructRes.findings];

    if (this.enableExternalClis) {
      const [vultureRes, tachRes] = await Promise.all([
        runVultureCheck(rootDir, paths),
        runTachCheck(rootDir),
      ]);
      findings.push(...vultureRes.findings, ...tachRes.findings);
      warnings.push(...vultureRes.warnings, ...tachRes.warnings);
    }

    this.lastWarnings.push(...warnings);
    return findings;
  }

  async getSymbolCallers(filePath: string, symbol: string): Promise<CallerSlice[]> {
    return getPythonSymbolCallers(
      this.defaultRootDir,
      filePath,
      symbol,
      this.entryBoundaries,
      this.createLspClient,
    );
  }

  async applyDeterministicFix(
    findings: Finding[],
    rootDir?: string,
  ): Promise<ApplyResult> {
    return applyPythonDeterministicFix(
      rootDir ?? this.defaultRootDir,
      findings,
      this.createLspClient,
    );
  }

  async generateLockRulesPatch(
    acceptedFindings: Finding[],
    rootDir?: string,
  ): Promise<RulePatch[]> {
    return generatePythonLockRulesPatch(
      acceptedFindings,
      rootDir ?? this.defaultRootDir,
    );
  }
}

export function createPythonAdapter(
  options: PythonAdapterOptions = {},
): PythonAdapter {
  return new PythonAdapter(options);
}

export * from './external-tools.js';
export * from './lsp-bridge.js';
export * from './lock-rules.js';
