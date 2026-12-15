import fs from 'node:fs';
import path from 'node:path';
import YAML from 'yaml';
import type { LanguageAdapter, RulePatch } from './adapter.js';
import type { Finding } from './ir.js';

const targetFile = '.ls-lint.yml';

function fillMissing(doc: YAML.Document, keys: string[], defaults: Record<string, unknown>) {
  for (const [name, value] of Object.entries(defaults)) {
    const key = [...keys, name];
    if (!doc.hasIn(key)) {
      doc.setIn(key, doc.createNode(value));
    } else if (YAML.isMap(doc.getIn(key)) && value && typeof value === 'object' && !Array.isArray(value)) {
      fillMissing(doc, key, value as Record<string, unknown>);
    }
  }
}

function extendConfig(doc: YAML.Document, rules: Record<string, unknown>, ignore: string[]) {
  if (doc.errors.length) throw doc.errors[0];
  if (!doc.has('ls')) doc.set('ls', doc.createNode({}));
  if (!doc.has('ignore')) doc.set('ignore', doc.createNode([]));
  if (!YAML.isMap(doc.get('ls')) || !YAML.isSeq(doc.get('ignore'))) {
    throw new Error('Expected ls-lint rules and an ignore list.');
  }
  // Existing values win. For competing defaults use the configured adapter order.
  fillMissing(doc, ['ls'], rules);
  const entries = new Set(doc.toJS().ignore);
  for (const value of ignore) {
    if (!entries.has(value)) doc.addIn(['ignore'], value);
    entries.add(value);
  }
}

export function lsLintPatch(
  rootDir: string | undefined,
  rules: Record<string, unknown>,
  ignore: string[],
): RulePatch {
  const file = rootDir && path.resolve(rootDir, targetFile);
  const exists = Boolean(file && fs.existsSync(file));
  const doc: YAML.Document = file && exists
    ? YAML.parseDocument(fs.readFileSync(file, 'utf8'))
    : new YAML.Document({});
  if (!doc.contents) doc.contents = doc.createNode({});
  extendConfig(doc, rules, ignore);
  return {
    tool: 'ls-lint', targetFile, format: 'yaml', mode: exists ? 'merge' : 'create',
    description: 'Lock directory and filename conventions.',
    content: doc.toString(),
  };
}

export function mergeRulePatches(patches: RulePatch[]): RulePatch[] {
  const byFile = new Map<string, RulePatch>();
  for (const patch of patches) {
    const previous = byFile.get(patch.targetFile);
    if (!previous) {
      byFile.set(patch.targetFile, patch);
    } else if (patch.tool === 'ls-lint' && previous.tool === 'ls-lint') {
      const doc = YAML.parseDocument(previous.content);
      const { ls, ignore } = YAML.parse(patch.content);
      extendConfig(doc, ls, ignore);
      byFile.set(patch.targetFile, { ...previous, content: doc.toString() });
    } else if (patch.content !== previous.content) {
      throw new Error(`Conflicting rule patches for ${patch.targetFile}.`);
    }
  }
  return [...byFile.values()];
}

export async function generateLockRulePatches(
  adapters: LanguageAdapter[],
  findings: Finding[],
  rootDir: string,
): Promise<RulePatch[]> {
  const patches = await Promise.all(adapters.map((adapter) =>
    adapter.generateLockRulesPatch(findings, rootDir),
  ));
  return mergeRulePatches(patches.flat());
}
