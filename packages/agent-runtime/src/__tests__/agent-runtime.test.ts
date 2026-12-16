import { describe, expect, it } from 'vitest';
import { DEFAULT_HYGIENE_CONFIG } from '@hygiene/core';
import {
  AcpxAgentRunner,
  parseAcpxNdjson,
} from '../index.js';

const TEST_CONFIG = DEFAULT_HYGIENE_CONFIG;

describe('@hygiene/agent-runtime', () => {
  it('parses acpx NDJSON output and falls back cleanly for plain text', () => {
    const ndjson = [
      JSON.stringify({ text: 'Auditing findings...\n' }),
      JSON.stringify({ content: 'Done.', approvedIds: ['id-1', 'id-2'] }),
      JSON.stringify({ error: { message: 'minor warning' } }),
    ].join('\n');

    const parsed = parseAcpxNdjson(ndjson);
    expect(parsed.summaryText).toBe('Auditing findings...\nDone.');
    expect(parsed.approvedIds).toEqual(['id-1', 'id-2']);
    expect(parsed.errors).toEqual(['minor warning']);

    const plain = parseAcpxNdjson('Plain markdown summary');
    expect(plain.summaryText).toBe('Plain markdown summary');
    expect(plain.approvedIds).toEqual([]);
  });

  it.each([
    ['', []],
    ['ordinary prose', []],
    ['{"approvedIds":[]}', []],
    ['{"approvedIds":["one"]}\n{"error":"failed"}', []],
    ['{"type":"error","approvedIds":["one"]}', []],
    ['{"approvedIds":["one","unknown"]}', ['one']],
  ] as const)('never falls back to all Tier A for %s', async (stdout, expected) => {
    const runner = new AcpxAgentRunner(async () => stdout);
    const audit = await runner.runReadOnlyAudit({
      cwd: process.cwd(), agent: 'codex', pack: 'control-flow',
      config: TEST_CONFIG,
      findings: ['one', 'two'].map((id) => ({
        id, language: 'typescript', pack: 'control-flow', scope: 'file', ruleId: 'test',
        targets: [{ filePath: 'a.ts' }], evidence: { staticSignals: [] },
        tier: 'A', confidence: 'high', autofixable: false,
      })),
    });
    expect(audit.approvedCandidateIds).toEqual(expected);
  });

  it('assembles ACP agent messages, ignoring tool output and thoughts', () => {
    const update = (sessionUpdate: string, text: string, messageId: string) => JSON.stringify({
      jsonrpc: '2.0', method: 'session/update',
      params: { update: { sessionUpdate, messageId, content: { type: 'text', text } } },
    });
    const stream = [
      update('agent_message_chunk', 'Reviewing', 'first'),
      update('agent_thought_chunk', '{"approvedIds":["thought"]}', 'thought'),
      update('agent_message_chunk', '{"text":"OK",', 'final'),
      update('agent_message_chunk', '"approvedIds":["one"]}', 'final'),
      JSON.stringify({ jsonrpc: '2.0', id: 2, result: { stopReason: 'end_turn' } }),
    ].join('\n');
    expect(parseAcpxNdjson(stream)).toEqual({ summaryText: 'OK', approvedIds: ['one'], errors: [] });
    expect(parseAcpxNdjson(stream.replace('end_turn', 'cancelled')).errors).not.toEqual([]);
  });

  it('passes the Antigravity model to both stages and reports only the ACP error', async () => {
    const calls: string[] = [];
    const runner = new AcpxAgentRunner(async (_cwd, agent, mode, _prompt, _timeout, model) => {
      calls.push([agent, mode, model].join('/'));
      throw Object.assign(new Error('raw process output'), {
        stdout: '{"jsonrpc":"2.0","error":{"code":-32603,"message":"Model unavailable"}}',
      });
    });
    const request = {
      agent: 'antigravity' as const, model: 'gemini-4-neon', config: TEST_CONFIG,
      pack: 'control-flow' as const,
    };
    await expect(runner.runReadOnlyAudit({ ...request, cwd: '.', findings: [] }))
      .rejects.toThrow('acpx antigravity audit failed: Model unavailable');
    await expect(runner.runRefactorInSandbox({ ...request, worktreeCwd: '.', approvedFindings: [] }))
      .rejects.toThrow('acpx antigravity refactor failed: Model unavailable');
    expect(calls).toEqual(['antigravity/audit/gemini-4-neon', 'antigravity/refactor/gemini-4-neon']);
  });

  it('keeps orchestration instructions out of the audit and surfaces permission denials', async () => {
    let received = '';
    const runner = new AcpxAgentRunner(async (_cwd, _agent, _mode, prompt) => {
      received = prompt;
      throw Object.assign(new Error('process failed'), { code: 5, stdout: '' });
    });
    await expect(runner.runReadOnlyAudit({
      cwd: '.', agent: 'antigravity', config: TEST_CONFIG, pack: 'control-flow',
      findings: [{
        id: 'audit-id', language: 'typescript', pack: 'control-flow', scope: 'file', ruleId: 'test',
        targets: [{ filePath: 'a.ts' }], evidence: { staticSignals: [] },
        confidence: 'high', autofixable: false,
      }],
    })).rejects.toThrow(/permission denied/i);
    expect(received).toContain('audit-id');
    expect(received).toContain('OBSERVE_FIRST');
    expect(received).toContain('## Decision tree');
    expect(received).toContain('approvedIds');
    expect(received).toContain('Do not access files');
    expect(received).toContain('whether to collaborate');
    expect(received).not.toMatch(/Trigger Conditions|hygiene_scan_|Refactoring Examples|SPLIT_BY_COHESION/);
  });

  it('scopes refactoring to approved work and supplies configuration and relevant examples', async () => {
    let received = '';
    const runner = new AcpxAgentRunner(async (_cwd, _agent, _mode, prompt) => {
      received = prompt;
      throw new Error('stop after capturing prompt');
    });
    await expect(runner.runRefactorInSandbox({
      worktreeCwd: '.', agent: 'codex', config: TEST_CONFIG, pack: 'structure',
      approvedFindings: [{
        id: 'structure-id', language: 'go', pack: 'structure', scope: 'file', ruleId: 'test',
        targets: [{ filePath: 'a.go' }], evidence: { staticSignals: [] },
        confidence: 'high', autofixable: false,
      }],
    })).rejects.toThrow('stop after capturing prompt');
    expect(received).toContain('structure-id');
    expect(received).toContain('SPLIT_BY_COHESION');
    expect(received).toContain('Multi-Language Structure');
    expect(received).toContain(JSON.stringify(TEST_CONFIG, null, 2));
    expect(received).toContain('assigned worktree');
    expect(received).toContain('same permissions and scope');
    expect(received).toContain('whether to collaborate');
    expect(received).not.toMatch(/Trigger Conditions|hygiene_scan_|approvedIds|OBSERVE_FIRST/);
  });

});
