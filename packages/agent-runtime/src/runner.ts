import { exec } from 'node:child_process';
import { promisify } from 'node:util';
import type { Finding, HygieneConfig, PackType } from '@hygiene/core';
import { loadSkillReferences } from '@hygiene/skills';
import { detectGitChangedFiles } from '@hygiene/verifier';

const execAsync = promisify(exec);

export const BACKENDS = ['claude', 'codex', 'antigravity'] as const;
export type AgentBackend = typeof BACKENDS[number];

export interface AgentAuditRequest {
  cwd: string;
  agent: AgentBackend;
  model?: string;
  pack: PackType;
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
  model?: string;
  pack: PackType;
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
  const messages = new Map<string, string>();

  for (const rawLine of stdout.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || !line.startsWith('{')) continue;
    try {
      const event = JSON.parse(line) as Record<string, unknown>;
      parsedAnyJson = true;

      if (event.method === 'session/update') {
        const update = (event.params as { update?: {
          sessionUpdate?: string; messageId?: string; content?: { text?: string };
        } } | undefined)?.update;
        if (update?.sessionUpdate === 'agent_message_chunk' && typeof update.content?.text === 'string') {
          const id = update.messageId ?? '';
          messages.set(id, (messages.get(id) ?? '') + update.content.text);
        }
        continue;
      }
      const stop = (event.result as { stopReason?: string } | undefined)?.stopReason;
      if (stop && stop !== 'end_turn') errors.push(`Agent stopped: ${stop}`);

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
      } else if (event.error || event.type === 'error') {
        errors.push('acpx audit failed');
      }
    } catch {
      // Ignore non-JSON lines mixed into stdout
    }
  }

  // Only the final assistant message may nominate candidates. Tool output and
  // intermediate commentary are also carried by the JSON-RPC event stream.
  const answer = [...messages.values()].at(-1);
  if (answer !== undefined) {
    let summaryText = answer;
    const ids = new Set<string>();
    try {
      const data = JSON.parse(answer);
      if (typeof data?.text === 'string') summaryText = data.text;
      if (Array.isArray(data?.approvedIds)) {
        for (const id of data.approvedIds) if (typeof id === 'string' && id) ids.add(id);
      }
    } catch {
      // Plain Markdown is a valid summary, with no candidate IDs.
    }
    return { summaryText, approvedIds: [...ids], errors };
  }

  return {
    summaryText: parsedAnyJson ? chunks.join('') : stdout.trim(),
    approvedIds: Array.from(new Set(approvedIds)),
    errors,
  };
}

async function runAcpxCli(
  cwd: string,
  agent: AgentBackend,
  mode: 'audit' | 'refactor',
  prompt: string,
  timeoutMs: number,
  model?: string,
): Promise<string> {
  if (!BACKENDS.includes(agent)) throw new Error('Unsupported agent.');
  if (model !== undefined && !/^[a-zA-Z0-9][a-zA-Z0-9._:/-]*$/.test(model)) {
    throw new Error('Invalid acpx model ID.');
  }
  const permission = mode === 'audit' ? '--approve-reads' : '--approve-all';
  const seconds = Math.max(1, Math.ceil(timeoutMs / 1000));
  const command = [
    'npx --no-install acpx', permission, '--non-interactive-permissions deny',
    '--format json', '--timeout', seconds,
    ...(model ? ['--model', model] : []),
    agent, 'exec -f -',
  ].join(' ');
  const execution = execAsync(command, {
    cwd,
    timeout: timeoutMs + 5000,
    maxBuffer: 16 * 1024 * 1024,
  });
  // Keep prompts out of the shell and avoid command-line length limits.
  const input = execution.child.stdin;
  input?.on('error', () => execution.child.kill());
  input?.end(prompt);
  const { stdout } = await execution;
  return stdout;
}

function stageContext(
  request: AgentAuditRequest | AgentRefactorRequest,
): string {
  const refactor = 'approvedFindings' in request;
  const findings = refactor ? request.approvedFindings : request.findings;
  const languages = refactor ? findings.map((finding) => finding.language) : [];
  return [
    'Choose your own plan, execution order, and whether to collaborate or use multiple sessions.',
    'Use available native capabilities within this stage. All participants inherit the same permissions and scope.',
    'Integrate all contributions and finish any delegated work before returning.',
    loadSkillReferences(`hygiene-${request.pack}`, languages),
    '## Repository configuration',
    JSON.stringify(request.config, null, 2),
    refactor ? '## Approved findings' : '## Findings for read-only review',
    JSON.stringify(findings, null, 2),
  ].join('\n\n');
}

export class AcpxAgentRunner implements AgentRunner {
  constructor(private readonly execute = runAcpxCli) {}

  private async invoke(...args: Parameters<typeof runAcpxCli>): Promise<string> {
    try {
      return await this.execute(...args);
    } catch (error) {
      // exec rejects on nonzero exit, even when the actionable error is on stdout.
      const { stdout, code } = error as { stdout?: string; code?: string | number };
      const reason = stdout && parseAcpxNdjson(stdout).errors.at(-1);
      const detail = reason || (code === 5
        ? 'Permission denied or cancelled by acpx.'
        : error instanceof Error ? error.message : String(error));
      throw new Error(`acpx ${args[1]} ${args[2]} failed: ${detail.trim() || code || 'unknown error'}`);
    }
  }

  async runReadOnlyAudit(
    request: AgentAuditRequest,
  ): Promise<AgentAuditResponse> {
    const prompt = [
      'The pipeline has already scanned the repository. Perform only the read-only audit step.',
      'Evaluate only the supplied evidence. Do not access files, edit code, run commands, or request permissions.',
      'Exclude unsupported candidates. If evidence is insufficient, return an empty candidate list.',
      stageContext(request),
      'Review only the supplied findings in read-only mode. Your final answer must be a single JSON object, without code fences, with text (Markdown summary) and approvedIds (candidate IDs for human review only).',
    ].join('\n');

    const stdout = await this.invoke(
      request.cwd,
      request.agent,
      'audit',
      prompt,
      request.timeoutMs ?? 180_000,
      request.model,
    );

    const parsed = parseAcpxNdjson(stdout);
    const known = new Set(request.findings.map((finding) => finding.id));

    return {
      rawOutput: stdout,
      approvedCandidateIds: parsed.errors.length
        ? []
        : parsed.approvedIds.filter((id) => known.has(id)),
      summaryMarkdown: parsed.summaryText || stdout,
    };
  }

  async runRefactorInSandbox(
    request: AgentRefactorRequest,
  ): Promise<AgentRefactorResponse> {
    const prompt = [
      'Resolve the approved findings in the assigned worktree. Preserve existing deterministic fixes.',
      'Hygiene owns verification and rule generation. Do not invoke Hygiene, install tools, commit, or write reports to disk.',
      stageContext(request),
      'Report completed IDs, unresolved issues and checks performed. Flag changes needing wider scope without making them.',
      `Apply ONLY these approved findings. Never modify files outside approved targets (maxFilesPerPr=${request.config.guardrails.maxFilesPerPr}).`,
    ].join('\n');

    const stdout = await this.invoke(
      request.worktreeCwd,
      request.agent,
      'refactor',
      prompt,
      request.timeoutMs ?? 300_000,
      request.model,
    );

    const errors = parseAcpxNdjson(stdout).errors;
    if (errors.length) throw new Error(errors.join('\n'));
    const changedFiles = await detectGitChangedFiles(request.worktreeCwd);

    return {
      rawOutput: stdout,
      changedFiles,
    };
  }
}
