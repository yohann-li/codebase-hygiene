import { exec } from 'node:child_process';
import { promisify } from 'node:util';
import type { Finding, HygieneConfig, PackType } from '@hygiene/core';
import { detectGitChangedFiles } from '@hygiene/verifier';

const execAsync = promisify(exec);

export type AgentBackend = 'claude' | 'codex' | 'gemini';

export interface AgentAuditRequest {
  cwd: string;
  agent: AgentBackend;
  pack: PackType;
  skillMarkdown: string;
  config: HygieneConfig;
  findings: Finding[];
  timeoutMs?: number;
}

export interface AgentAuditResponse {
  rawOutput: string;
  approvedCandidateIds: string[];
  summaryMarkdown: string;
}

export interface AgentRefactorRequest {
  worktreeCwd: string;
  agent: AgentBackend;
  pack: PackType;
  skillMarkdown: string;
  config: HygieneConfig;
  approvedFindings: Finding[];
  timeoutMs?: number;
}

export interface AgentRefactorResponse {
  rawOutput: string;
  changedFiles: string[];
}

export interface AgentRunner {
  runReadOnlyAudit(request: AgentAuditRequest): Promise<AgentAuditResponse>;
  runRefactorInSandbox(request: AgentRefactorRequest): Promise<AgentRefactorResponse>;
}

export interface ParsedAcpxOutput {
  summaryText: string;
  approvedIds: string[];
  errors: string[];
}

export function parseAcpxNdjson(stdout: string): ParsedAcpxOutput {
  const chunks: string[] = [];
  const approvedIds: string[] = [];
  const errors: string[] = [];
  let parsedAnyJson = false;

  for (const rawLine of stdout.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || !line.startsWith('{')) continue;
    try {
      const event = JSON.parse(line) as Record<string, unknown>;
      parsedAnyJson = true;

      for (const field of ['text', 'content', 'delta', 'message'] as const) {
        const val = event[field];
        if (typeof val === 'string' && val.length > 0) {
          chunks.push(val);
        }
      }

      if (Array.isArray(event.approvedIds)) {
        for (const id of event.approvedIds) {
          if (typeof id === 'string' && id.length > 0) {
            approvedIds.push(id);
          }
        }
      }

      if (typeof event.error === 'string' && event.error.length > 0) {
        errors.push(event.error);
      } else if (
        event.error &&
        typeof event.error === 'object' &&
        typeof (event.error as { message?: unknown }).message === 'string'
      ) {
        errors.push((event.error as { message: string }).message);
      }
    } catch {
      // Ignore non-JSON lines mixed into stdout
    }
  }

  return {
    summaryText: parsedAnyJson ? chunks.join('') : stdout.trim(),
    approvedIds: Array.from(new Set(approvedIds)),
    errors,
  };
}

function quoteShellArg(arg: string): string {
  return `"${arg.replace(/"/g, '\\"')}"`;
}

async function runAcpxCli(
  cwd: string,
  args: string[],
  timeoutMs: number,
): Promise<string> {
  const command = ['npx', '--no-install', 'acpx', ...args]
    .map(quoteShellArg)
    .join(' ');
  const { stdout } = await execAsync(command, {
    cwd,
    timeout: timeoutMs,
    maxBuffer: 16 * 1024 * 1024,
  });
  return stdout;
}

export class AcpxAgentRunner implements AgentRunner {
  async runReadOnlyAudit(
    request: AgentAuditRequest,
  ): Promise<AgentAuditResponse> {
    const prompt = [
      request.skillMarkdown,
      '',
      '## Repository Baseline Config',
      '```json',
      JSON.stringify(request.config, null, 2),
      '```',
      '',
      '## Deterministic Findings to Audit (Read-Only)',
      '```json',
      JSON.stringify(request.findings, null, 2),
      '```',
      '',
      'Review these findings strictly in read-only mode and output a concise Markdown audit report.',
    ].join('\n');

    const stdout = await runAcpxCli(
      request.cwd,
      [request.agent, '--approve-reads', '--format', 'json', prompt],
      request.timeoutMs ?? 180_000,
    );

    const parsed = parseAcpxNdjson(stdout);
    const tierAIds = request.findings
      .filter((f) => f.tier === 'A')
      .map((f) => f.id);

    return {
      rawOutput: stdout,
      approvedCandidateIds:
        parsed.approvedIds.length > 0 ? parsed.approvedIds : tierAIds,
      summaryMarkdown: parsed.summaryText || stdout,
    };
  }

  async runRefactorInSandbox(
    request: AgentRefactorRequest,
  ): Promise<AgentRefactorResponse> {
    const prompt = [
      request.skillMarkdown,
      '',
      '## Approved Findings (Strict Scope Only)',
      '```json',
      JSON.stringify(request.approvedFindings, null, 2),
      '```',
      '',
      `Apply ONLY these approved findings. Never modify files outside approved targets (maxFilesPerPr=${request.config.guardrails.maxFilesPerPr}).`,
    ].join('\n');

    const stdout = await runAcpxCli(
      request.worktreeCwd,
      [request.agent, '--approve-all', '--format', 'json', prompt],
      request.timeoutMs ?? 300_000,
    );

    const changedFiles = await detectGitChangedFiles(request.worktreeCwd);

    return {
      rawOutput: stdout,
      changedFiles,
    };
  }
}
