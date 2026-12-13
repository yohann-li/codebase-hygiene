import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { z } from 'zod';

export const ArchitectureStyleSchema = z.enum(['feature-sliced', 'layered', 'ddd']);
export type ArchitectureStyle = z.infer<typeof ArchitectureStyleSchema>;

export const HygieneConfigSchema = z.object({
  languages: z.array(z.string().min(1)).min(1).default(['typescript']),
  architecture: z
    .object({
      style: ArchitectureStyleSchema.default('feature-sliced'),
      sharedThreshold: z.number().int().min(2).default(3),
      legacyAclDir: z.string().default('src/adapters/legacy'),
      entryBoundaries: z
        .array(z.string())
        .default(['src/api/**', 'src/db/**', 'src/env.ts']),
    })
    .default({
      style: 'feature-sliced',
      sharedThreshold: 3,
      legacyAclDir: 'src/adapters/legacy',
      entryBoundaries: ['src/api/**', 'src/db/**', 'src/env.ts'],
    }),
  baseline: z
    .object({
      browserslistOrEngines: z.string().default('node >= 20'),
      minAppVersion: z.string().default('1.0.0'),
      sunsetGraceDays: z.number().int().positive().default(30),
    })
    .default({
      browserslistOrEngines: 'node >= 20',
      minAppVersion: '1.0.0',
      sunsetGraceDays: 30,
    }),
  guardrails: z
    .object({
      ruleOfThree: z.boolean().default(true),
      forbidLineCountOnlySplit: z.boolean().default(true),
      maxFilesPerPr: z.number().int().positive().default(15),
      strictScopeOnly: z.boolean().default(true),
    })
    .default({
      ruleOfThree: true,
      forbidLineCountOnlySplit: true,
      maxFilesPerPr: 15,
      strictScopeOnly: true,
    }),
  verification: z
    .object({
      typecheckCmd: z.string().default('pnpm typecheck'),
      testCmd: z.string().default('pnpm test'),
    })
    .default({
      typecheckCmd: 'pnpm typecheck',
      testCmd: 'pnpm test',
    }),
});

export type HygieneConfig = z.infer<typeof HygieneConfigSchema>;

export type HygieneConfigInput = {
  languages?: string[];
  architecture?: Partial<HygieneConfig['architecture']>;
  baseline?: Partial<HygieneConfig['baseline']>;
  guardrails?: Partial<HygieneConfig['guardrails']>;
  verification?: Partial<HygieneConfig['verification']>;
};

export const DEFAULT_HYGIENE_CONFIG: HygieneConfig = HygieneConfigSchema.parse({});

export function defineConfig(config: HygieneConfigInput): HygieneConfig {
  return HygieneConfigSchema.parse(config);
}

export interface LoadedHygieneConfig {
  config: HygieneConfig;
  configPath?: string;
  isDefault: boolean;
}

const CONFIG_CANDIDATES = [
  'hygiene.config.json',
  'hygiene.config.mjs',
  'hygiene.config.js',
  'hygiene.config.ts',
] as const;

export async function loadHygieneConfig(rootDir: string): Promise<LoadedHygieneConfig> {
  const resolvedRoot = path.resolve(rootDir);

  for (const filename of CONFIG_CANDIDATES) {
    const candidatePath = path.join(resolvedRoot, filename);
    if (!fs.existsSync(candidatePath)) {
      continue;
    }

    if (filename.endsWith('.json')) {
      const raw = JSON.parse(fs.readFileSync(candidatePath, 'utf8')) as unknown;
      return {
        config: HygieneConfigSchema.parse(raw),
        configPath: candidatePath,
        isDefault: false,
      };
    }

    try {
      const mod = (await import(pathToFileURL(candidatePath).href)) as {
        default?: unknown;
      };
      const raw = mod.default ?? mod;
      return {
        config: HygieneConfigSchema.parse(raw),
        configPath: candidatePath,
        isDefault: false,
      };
    } catch {
      if (filename.endsWith('.ts')) {
        // Fallback for standalone TS config files without workspace package resolution
        const parsed = tryParseDefineConfigText(fs.readFileSync(candidatePath, 'utf8'));
        if (parsed !== undefined) {
          return {
            config: HygieneConfigSchema.parse(parsed),
            configPath: candidatePath,
            isDefault: false,
          };
        }
      }
      throw new Error(`Failed to load hygiene config at ${candidatePath}`);
    }
  }

  return {
    config: DEFAULT_HYGIENE_CONFIG,
    isDefault: true,
  };
}

function tryParseDefineConfigText(content: string): unknown {
  const withoutComments = content
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/^\s*\/\/.*$/gm, '');
  const match = withoutComments.match(
    /export\s+default\s+(?:defineConfig\s*\(\s*)?(\{[\s\S]*\})\s*\)?\s*;?\s*$/,
  );
  if (!match?.[1]) {
    return undefined;
  }
  try {
    const fn = new Function(`return (${match[1]});`) as () => unknown;
    return fn();
  } catch {
    return undefined;
  }
}
