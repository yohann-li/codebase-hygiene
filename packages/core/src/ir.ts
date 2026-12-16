import { createHash } from 'node:crypto';
import { z } from 'zod';

export const TargetScopeSchema = z.enum(['ast-node', 'file', 'directory']);
export type TargetScope = z.infer<typeof TargetScopeSchema>;

export const AuditTierSchema = z.enum(['A', 'B', 'C']);
export type AuditTier = z.infer<typeof AuditTierSchema>;

export const ConfidenceSchema = z.enum(['high', 'medium', 'low']);
export type Confidence = z.infer<typeof ConfidenceSchema>;

export const PackTypeSchema = z.enum(['control-flow', 'structure']);
export type PackType = z.infer<typeof PackTypeSchema>;

export const CONTROL_FLOW_ACTIONS = [
  'DELETE',
  'PROPAGATE_ERROR',
  'HOIST_TO_BOUNDARY',
  'MODEL_AS_DATA',
  'CONSOLIDATE_POLY',
  'QUARANTINE_ACL',
  'EXPLICIT_DEGRADE',
  'OBSERVE_FIRST',
  'FLATTEN_ONLY',
] as const;

export const ControlFlowActionSchema = z.enum(CONTROL_FLOW_ACTIONS);
export type ControlFlowAction = z.infer<typeof ControlFlowActionSchema>;

export const STRUCTURE_ACTIONS = [
  'CO_LOCATE_BY_CHANGE',
  'DISSOLVE_DUMPING_GROUND',
  'SPLIT_BY_COHESION',
  'MERGE_SHALLOW_FILES',
  'ENCAPSULATE_BOUNDARY',
  'RENAME_TO_DOMAIN',
] as const;

export const StructureActionSchema = z.enum(STRUCTURE_ACTIONS);
export type StructureAction = z.infer<typeof StructureActionSchema>;

export const FindingTargetSchema = z.object({
  filePath: z.string().min(1),
  startLine: z.number().int().positive().optional(),
  endLine: z.number().int().positive().optional(),
  symbol: z.string().min(1).optional(),
});
export type FindingTarget = z.infer<typeof FindingTargetSchema>;

export const GitContextSchema = z.object({
  lastModifiedAt: z.string().optional(),
  coChangeScore: z.number().min(0).max(1).optional(),
  originCommitMsg: z.string().optional(),
});
export type GitContext = z.infer<typeof GitContextSchema>;

export const FindingEvidenceSchema = z.object({
  staticSignals: z.array(z.string()),
  gitContext: GitContextSchema.optional(),
  runtimeHits30d: z.number().int().nonnegative().nullable().optional(),
});
export type FindingEvidence = z.infer<typeof FindingEvidenceSchema>;

export const SourceFixSchema = z.object({
  sourceHash: z.string().min(1),
  sharedWith: z.array(z.string()).optional(),
  edits: z.array(z.object({
    start: z.number().int().nonnegative(),
    end: z.number().int().nonnegative(),
    text: z.string(),
  })).min(1),
});
export type SourceFix = z.infer<typeof SourceFixSchema>;

export const FindingSchema = z.object({
  id: z.string().min(1),
  language: z.string().min(1),
  pack: PackTypeSchema,
  scope: TargetScopeSchema,
  ruleId: z.string().min(1),
  targets: z.array(FindingTargetSchema).min(1),
  evidence: FindingEvidenceSchema,
  tier: AuditTierSchema.optional(),
  proposedAction: z.string().optional(),
  confidence: ConfidenceSchema,
  rationale: z.string().optional(),
  autofixable: z.boolean(),
  fix: SourceFixSchema.optional(),
});

export interface Finding<TAction extends string = string> {
  id: string;
  language: string;
  pack: PackType;
  scope: TargetScope;
  ruleId: string;
  targets: FindingTarget[];
  evidence: FindingEvidence;
  tier?: AuditTier;
  proposedAction?: TAction;
  confidence: Confidence;
  rationale?: string;
  autofixable: boolean;
  fix?: SourceFix;
}

export function normalizeToPosixPath(filePath: string): string {
  return filePath.replace(/\\/g, '/').replace(/^\.\//, '');
}

export function createFindingId(parts: Array<string | number | undefined>): string {
  const normalized = parts
    .filter((p): p is string | number => p !== undefined && p !== '')
    .map((p) => String(p))
    .join(':');
  return createHash('sha256').update(normalized).digest('hex').slice(0, 12);
}

export function inScope(file: string, paths: string[]): boolean {
  const name = normalizeToPosixPath(file);
  return !paths.length || paths.some((p) => p === '.' || name === p || name.startsWith(p + '/'));
}
