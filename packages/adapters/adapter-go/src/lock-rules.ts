import fs from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';
import type { Finding, RulePatch } from '@hygiene/core';

function isPlainObject(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}

function deepFillMissing(
  existing: Record<string, unknown>,
  defaults: Record<string, unknown>,
): Record<string, unknown> {
  const out: Record<string, unknown> = { ...existing };
  for (const [key, defaultVal] of Object.entries(defaults)) {
    const curVal = out[key];
    if (curVal === undefined) {
      out[key] = defaultVal;
    } else if (isPlainObject(curVal) && isPlainObject(defaultVal)) {
      out[key] = deepFillMissing(curVal, defaultVal);
    }
  }
  return out;
}

function mergeGolangciPatch(
  acceptedFindings: Finding[],
  rootDir?: string,
): RulePatch {
  const hasStructure = acceptedFindings.some((f) => f.pack === 'structure');
  const desiredLinters = [
    'errcheck',
    'staticcheck',
    'gocyclo',
    'nestif',
    'unused',
    ...(hasStructure ? ['depguard'] : []),
  ];
  const defaultSettings: Record<string, unknown> = {
    gocyclo: { 'min-complexity': 12 },
    nestif: { 'min-complexity': 4 },
  };
  if (hasStructure) {
    defaultSettings.depguard = {
      rules: {
        main: {
          deny: [
            {
              pkg: '.*/(utils|helpers|common)$',
              desc: 'Avoid dumping-ground packages; place helpers in owning domain packages.',
            },
          ],
        },
      },
    };
  }

  if (rootDir) {
    const targetPath = path.resolve(rootDir, '.golangci.yml');
    if (fs.existsSync(targetPath)) {
      const raw = fs.readFileSync(targetPath, 'utf8');
      const parsed = (YAML.parse(raw) as unknown) ?? {};
      const doc: Record<string, unknown> = isPlainObject(parsed)
        ? { ...parsed }
        : {};

      const existingLinters = isPlainObject(doc.linters) ? { ...doc.linters } : {};
      const existingEnabled = Array.isArray(existingLinters.enable)
        ? existingLinters.enable.filter((v): v is string => typeof v === 'string')
        : [];
      const mergedEnabled = [...existingEnabled];
      for (const linter of desiredLinters) {
        if (!mergedEnabled.includes(linter)) {
          mergedEnabled.push(linter);
        }
      }
      existingLinters.enable = mergedEnabled;
      doc.linters = existingLinters;

      const existingSettings = isPlainObject(doc['linters-settings'])
        ? doc['linters-settings']
        : {};
      doc['linters-settings'] = deepFillMissing(existingSettings, defaultSettings);

      return {
        tool: 'golangci-lint',
        targetFile: '.golangci.yml',
        format: 'yaml',
        mode: 'merge',
        description: 'Lock Go control-flow and boundary rules (merged into existing .golangci.yml).',
        content: YAML.stringify(doc),
      };
    }
  }

  return {
    tool: 'golangci-lint',
    targetFile: '.golangci.yml',
    format: 'yaml',
    mode: 'create',
    description: 'Lock Go control-flow and boundary rules with golangci-lint.',
    content: YAML.stringify({
      linters: { enable: desiredLinters },
      'linters-settings': defaultSettings,
    }),
  };
}

function mergeGoLsLintPatch(rootDir?: string): RulePatch {
  const defaultLs = {
    '.dir': 'kebab-case',
    '.go': 'snake_case',
  };
  const defaultIgnore = ['vendor', '.git'];

  if (rootDir) {
    const targetPath = path.resolve(rootDir, '.ls-lint.yml');
    if (fs.existsSync(targetPath)) {
      const raw = fs.readFileSync(targetPath, 'utf8');
      const parsed = (YAML.parse(raw) as unknown) ?? {};
      const doc: Record<string, unknown> = isPlainObject(parsed)
        ? { ...parsed }
        : {};

      const existingLs = isPlainObject(doc.ls) ? doc.ls : {};
      doc.ls = deepFillMissing(existingLs, defaultLs);

      const existingIgnore = Array.isArray(doc.ignore)
        ? doc.ignore.filter((v): v is string => typeof v === 'string')
        : [];
      const mergedIgnore = [...existingIgnore];
      for (const entry of defaultIgnore) {
        if (!mergedIgnore.includes(entry)) mergedIgnore.push(entry);
      }
      doc.ignore = mergedIgnore;

      return {
        tool: 'ls-lint',
        targetFile: '.ls-lint.yml',
        format: 'yaml',
        mode: 'merge',
        description: 'Lock Go directory and filename conventions (merged with existing .ls-lint.yml).',
        content: YAML.stringify(doc),
      };
    }
  }

  return {
    tool: 'ls-lint',
    targetFile: '.ls-lint.yml',
    format: 'yaml',
    mode: 'create',
    description: 'Lock Go directory and filename conventions.',
    content: YAML.stringify({ ls: defaultLs, ignore: defaultIgnore }),
  };
}

export function generateGoLockRulesPatch(
  acceptedFindings: Finding[],
  rootDir?: string,
): RulePatch[] {
  const patches: RulePatch[] = [];
  const relevant = acceptedFindings.filter(
    (f) => f.language === 'go' || f.language === 'generic',
  );
  const hasControlFlow = relevant.some((f) => f.pack === 'control-flow');
  const hasStructure = relevant.some((f) => f.pack === 'structure');

  if (hasControlFlow || hasStructure || acceptedFindings.length === 0) {
    patches.push(mergeGolangciPatch(relevant, rootDir));
  }
  if (hasStructure || acceptedFindings.length === 0) {
    patches.push(mergeGoLsLintPatch(rootDir));
  }

  return patches;
}
