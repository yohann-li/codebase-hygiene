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
  runDeadcodeCheck,
  runGolangciLintCheck,
  runGoVetCheck,
} from './external-tools.js';
import { generateGoLockRulesPatch } from './lock-rules.js';
import {
  analyzeGoStructureSignals,
  applyGoDeterministicFix,
  getGoSymbolCallers,
  type LspClientFactory,
} from './lsp-bridge.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const DEFAULT_RULES_DIR = path.resolve(__dirname, '..', 'rules');

export interface GoAdapterOptions {
  rootDir?: string;
  entryBoundaries?: string[];
  enableExternalClis?: boolean;
  createLspClient?: LspClientFactory;
}

export class GoAdapter implements LanguageAdapter {
  readonly language = 'go' as const;
  readonly fileExtensions = ['.go'];

  private readonly defaultRootDir: string;
  private readonly entryBoundaries: string[];
  private readonly enableExternalClis: boolean;
  private readonly createLspClient?: LspClientFactory;
  private lastWarnings: string[] = [];

  constructor(options: GoAdapterOptions = {}) {
    this.defaultRootDir = options.rootDir ?? process.cwd();
    this.entryBoundaries = options.entryBoundaries ?? [
      'internal/api/**',
      'cmd/**',
      'src/api/**',
      'src/db/**',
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
      const [golangciRes, vetRes] = await Promise.all([
        runGolangciLintCheck(rootDir, paths),
        runGoVetCheck(rootDir, paths),
      ]);
      findings.push(...golangciRes.controlFlow, ...vetRes.findings);
      warnings.push(...golangciRes.warnings, ...vetRes.warnings);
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

    const lspStructRes = await analyzeGoStructureSignals(
      rootDir,
      paths,
      this.createLspClient,
    );
    warnings.push(...lspStructRes.warnings);

    const findings: Finding[] = [...astGrepRes.findings, ...lspStructRes.findings];

    if (this.enableExternalClis) {
      const [golangciRes, deadcodeRes] = await Promise.all([
        runGolangciLintCheck(rootDir, paths),
        runDeadcodeCheck(rootDir, paths),
      ]);
      findings.push(...golangciRes.structure, ...deadcodeRes.findings);
      warnings.push(...golangciRes.warnings, ...deadcodeRes.warnings);
    }

    this.lastWarnings.push(...warnings);
    return findings;
  }

  async getSymbolCallers(filePath: string, symbol: string): Promise<CallerSlice[]> {
    return getGoSymbolCallers(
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
    return applyGoDeterministicFix(
      rootDir ?? this.defaultRootDir,
      findings,
      this.createLspClient,
    );
  }

  async generateLockRulesPatch(
    acceptedFindings: Finding[],
    rootDir?: string,
  ): Promise<RulePatch[]> {
    return generateGoLockRulesPatch(
      acceptedFindings,
      rootDir ?? this.defaultRootDir,
    );
  }
}

export function createGoAdapter(options: GoAdapterOptions = {}): GoAdapter {
  return new GoAdapter(options);
}

export * from './external-tools.js';
export * from './lsp-bridge.js';
export * from './lock-rules.js';
