import type { Finding } from './ir.js';

export type SupportedLanguage = 'typescript' | 'python' | 'go' | 'java';

export interface CallerSlice {
  filePath: string;
  line: number;
  callerSymbol?: string;
  snippet: string;
  isEntryBoundary: boolean;
}

export interface ApplyResult {
  appliedIds: string[];
  skippedIds: string[];
  modifiedFiles: string[];
  notes: string[];
}

export interface RulePatch {
  tool: string;
  targetFile: string;
  format: 'json' | 'yaml' | 'js' | 'cjs' | 'text';
  description: string;
  content: string;
}

export interface LanguageAdapter {
  readonly language: SupportedLanguage;
  readonly fileExtensions: string[];

  getAstGrepRulesDir(): string;

  scanControlFlow(rootDir: string, paths: string[]): Promise<Finding[]>;
  scanStructure(rootDir: string, paths: string[]): Promise<Finding[]>;

  getSymbolCallers(filePath: string, symbol: string): Promise<CallerSlice[]>;

  applyDeterministicFix(findings: Finding[], rootDir?: string): Promise<ApplyResult>;

  generateLockRulesPatch(acceptedFindings: Finding[]): Promise<RulePatch[]>;
}

export class AdapterRegistry {
  private readonly adapters = new Map<string, LanguageAdapter>();

  register(adapter: LanguageAdapter): this {
    this.adapters.set(adapter.language.toLowerCase(), adapter);
    return this;
  }

  get(language: string): LanguageAdapter | undefined {
    return this.adapters.get(language.toLowerCase());
  }

  list(): LanguageAdapter[] {
    return Array.from(this.adapters.values());
  }

  resolveForLanguages(languages: string[]): {
    active: LanguageAdapter[];
    missing: string[];
  } {
    const active: LanguageAdapter[] = [];
    const missing: string[] = [];

    for (const lang of languages) {
      const found = this.get(lang);
      if (found) {
        active.push(found);
      } else {
        missing.push(lang);
      }
    }

    return { active, missing };
  }
}
