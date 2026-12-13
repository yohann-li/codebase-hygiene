import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import type { Finding, HygieneConfig, PackType } from '@hygiene/core';

const execFileAsync = promisify(execFile);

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

    const { stdout } = await execFileAsync(
      'npx',
      ['--no-install', 'acpx', request.agent, '--approve-reads', '--format', 'json', prompt],
      {
        cwd: request.cwd,
        timeout: request.timeoutMs ?? 180_000,
        maxBuffer: 16 * 1024 * 1024,
        shell: process.platform === 'win32',
      },
    );

    const approvedCandidateIds = request.findings
      .filter((f) => f.tier === 'A')
      .map((f) => f.id);

    return {
      rawOutput: stdout,
      approvedCandidateIds,
      summaryMarkdown: stdout,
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

    const { stdout } = await execFileAsync(
      'npx',
      ['--no-install', 'acpx', request.agent, '--approve-all', '--format', 'json', prompt],
      {
        cwd: request.worktreeCwd,
        timeout: request.timeoutMs ?? 300_000,
        maxBuffer: 16 * 1024 * 1024,
        shell: process.platform === 'win32',
      },
    );

    const changedFiles = Array.from(
      new Set(
        request.approvedFindings.flatMap((f) => f.targets.map((t) => t.filePath)),
      ),
    );

    return {
      rawOutput: stdout,
      changedFiles,
    };
  }
}
