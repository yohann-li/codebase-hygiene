import { createHash } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { SourceFixSchema, type ApplyResult, type Finding, type SourceFix } from '@hygiene/core';

type Edit = SourceFix['edits'][number];

function digest(source: string): string {
  return createHash('sha256').update(source).digest('hex');
}

// Git can check out a different line ending in a detached worktree.
// Keep mixed endings verbatim and store offsets in the same text we hash.
function canonical(source: string): string {
  return /(^|[^\r])\n/.test(source) ? source : source.replace(/\r\n/g, '\n');
}

export function captureFix(source: string, edits: Edit[]): SourceFix | undefined {
  const normalized = canonical(source);
  const parsed = SourceFixSchema.safeParse({ sourceHash: digest(normalized), edits });
  if (!parsed.success || edits.some((e) => e.start > e.end || e.end > source.length)) {
    return undefined;
  }
  if (normalized !== source) {
    const offset = (i: number) => source.slice(0, i).replace(/\r\n/g, '\n').length;
    parsed.data.edits = edits.map(({ start, end, text }) => ({
      start: offset(start), end: offset(end), text: canonical(text),
    }));
  }
  return parsed.data;
}

function render(source: string, edits: Edit[]): string {
  let limit = source.length + 1;
  let result = source;
  for (const { start, end, text } of [...edits].sort((a, b) => b.start - a.start)) {
    if (start > end || end > source.length || end > limit || start === limit) {
      throw new Error('Invalid or overlapping edits.');
    }
    limit = start;
    result = result.slice(0, start) + text + result.slice(end);
  }
  return result;
}

export function applySourceFixes(root: string, findings: Finding[]): ApplyResult {
  const appliedIds: string[] = [];
  const modifiedFiles: string[] = [];
  const notes: string[] = [];
  const groups = new Map<string, Finding[]>();
  for (const finding of findings) {
    const file = finding.targets[0]?.filePath;
    if (!file || !finding.autofixable) continue;
    const list = groups.get(file) ?? [];
    list.push(finding);
    groups.set(file, list);
  }
  for (const [file, group] of groups) {
    try {
      const abs = path.resolve(root, file);
      const rel = path.relative(fs.realpathSync(root), fs.realpathSync(abs));
      if (path.isAbsolute(rel) || rel.split(path.sep)[0] === '..') {
        throw new Error('Fix outside repository.');
      }
      const original = fs.readFileSync(abs, 'utf8');
      const source = canonical(original);
      const sourceHash = digest(source);
      const pending: string[] = [];
      const edits = new Map<string, Edit[]>();
      const approved = new Set(group.map((f) => f.id));
      for (const finding of group) {
        const fix = SourceFixSchema.safeParse(finding.fix);
        if (
          !fix.success || fix.data.sourceHash !== sourceHash ||
          fix.data.sharedWith?.some((id) => !approved.has(id)) ||
          render(source, fix.data.edits) === source
        ) {
          notes.push(`Skipped ${finding.id}: missing, stale, partially approved or ineffective edit.`);
          continue;
        }
        edits.set(JSON.stringify(fix.data.edits), fix.data.edits);
        pending.push(finding.id);
      }
      const updated = render(source, [...edits.values()].flat());
      if (updated === source) continue;
      fs.writeFileSync(abs, original === source ? updated : updated.replace(/\r?\n/g, '\r\n'));
      appliedIds.push(...pending);
      modifiedFiles.push(file);
    } catch (error) {
      notes.push(`Skipped fixes in ${file}: ${String(error)}`);
    }
  }
  const skippedIds = findings.map((f) => f.id).filter((id) => !appliedIds.includes(id));
  return { appliedIds, skippedIds, modifiedFiles, notes };
}
