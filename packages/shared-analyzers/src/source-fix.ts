import { createHash } from 'node:crypto';
import { SourceFixSchema, type Finding, type SourceFix } from '@hygiene/core';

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


export function previewSourceFixes(original: string, findings: Finding[]): string {
  const source = canonical(original);
  const hash = digest(source);
  const approved = new Set(findings.map((f) => f.id));
  const edits = new Map<string, Edit[]>();
  for (const finding of findings) {
    const fix = SourceFixSchema.parse(finding.fix);
    if (!finding.autofixable || fix.sourceHash !== hash) throw new Error('Stale source fix.');
    if (fix.sharedWith?.some((id) => !approved.has(id))) throw new Error('Partial shared edit.');
    if (render(source, fix.edits) === source) throw new Error('Ineffective edit.');
    edits.set(JSON.stringify(fix.edits), fix.edits);
  }
  const updated = render(source, [...edits.values()].flat());
  if (updated === source) throw new Error('No effective changes.');
  return original === source ? updated : updated.replace(/\r?\n/g, '\r\n');
}
