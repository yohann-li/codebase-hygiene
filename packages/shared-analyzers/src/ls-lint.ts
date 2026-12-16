import { exec } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { promisify } from 'node:util';
import {
  createFindingId,
  normalizeToPosixPath,
  type Finding,
  type StructureAction,
} from '@hygiene/core';

const execAsync = promisify(exec);

function resolveLocalLsLintBin(rootDir: string): string | undefined {
  const candidates =
    process.platform === 'win32' ? ['ls-lint.cmd', 'ls-lint'] : ['ls-lint'];
  let current = path.resolve(rootDir);
  for (let depth = 0; depth < 6; depth++) {
    for (const candidate of candidates) {
      const fullPath = path.join(current, 'node_modules', '.bin', candidate);
      if (fs.existsSync(fullPath)) return fullPath;
    }
    const parent = path.dirname(current);
    if (parent === current) break;
    current = parent;
  }
  return undefined;
}

export interface LsLintResult {
  findings: Finding<StructureAction>[];
  warnings: string[];
}

export function parseLsLintOutput(
  output: string,
): Array<{ filePath: string; rule: string }> {
  const violations: Array<{ filePath: string; rule: string }> = [];
  for (const rawLine of output.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line) continue;
    // Standard ls-lint output lines look like: "path/to/File.ts failed for rules: kebab-case"
    const match = line.match(/^(.+?)\s+failed for rules?:\s*(.+)$/i);
    if (match?.[1] && match[2]) {
      violations.push({
        filePath: normalizeToPosixPath(match[1].trim()),
        rule: match[2].trim(),
      });
    }
  }
  return violations;
}

export async function runLsLint(rootDir: string): Promise<LsLintResult> {
  const resolvedRoot = path.resolve(rootDir);
  const configExists =
    fs.existsSync(path.join(resolvedRoot, '.ls-lint.yml')) ||
    fs.existsSync(path.join(resolvedRoot, '.ls-lint.yaml'));

  if (!configExists) {
    return {
      findings: [],
      warnings: ['[unconfigured] No .ls-lint.yml found; directory naming check skipped.'],
    };
  }

  const binPath = resolveLocalLsLintBin(resolvedRoot);
  if (!binPath) {
    return {
      findings: [],
      warnings: ['ls-lint binary not installed in target repo; directory naming check skipped.'],
    };
  }

  try {
    await execAsync(`"${binPath.replace(/"/g, '\\"')}"`, {
      cwd: resolvedRoot,
      timeout: 15000,
    });
    return { findings: [], warnings: [] };
  } catch (error) {
    const err = error as { stdout?: string; stderr?: string; message?: string };
    const combined = `${err.stdout ?? ''}\n${err.stderr ?? ''}`;
    const parsed = parseLsLintOutput(combined);
    if (parsed.length === 0) {
      return {
        findings: [],
        warnings: [`ls-lint did not produce parseable violations (${err.message ?? 'not installed'}).`],
      };
    }

    const findings: Finding<StructureAction>[] = parsed.map((v) => ({
      id: createFindingId(['structure', 'ls-lint', v.filePath, v.rule]),
      language: 'generic',
      pack: 'structure',
      scope: 'file',
      ruleId: 'ls-lint-naming',
      targets: [{ filePath: v.filePath }],
      evidence: {
        staticSignals: [`ls-lint rule mismatch: ${v.rule}`],
      },
      tier: 'B',
      proposedAction: 'RENAME_TO_DOMAIN',
      confidence: 'high',
      rationale: `File path violates repository ls-lint naming convention (${v.rule}).`,
      autofixable: false,
    }));

    return { findings, warnings: [] };
  }
}
