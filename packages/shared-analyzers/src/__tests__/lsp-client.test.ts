import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { describe, expect, it, vi } from 'vitest';
import {
  applyWorkspaceEdit,
  computeDisconnectedSymbolComponents,
  StdioLspClient,
  type LspDocumentSymbol,
} from '../index.js';

function createMockLspServerScript(dir: string): string {
  const scriptPath = path.join(dir, 'mock-lsp.mjs');
  const script = `
import { pathToFileURL } from 'node:url';
import path from 'node:path';

let buffer = Buffer.alloc(0);

function send(msg) {
  const body = Buffer.from(JSON.stringify(msg), 'utf8');
  const header = Buffer.from('Content-Length: ' + body.length + '\\r\\n\\r\\n', 'ascii');
  process.stdout.write(Buffer.concat([header, body]));
}

process.stdin.on('data', (chunk) => {
  buffer = Buffer.concat([buffer, chunk]);
  while (true) {
    const headerEnd = buffer.indexOf('\\r\\n\\r\\n');
    if (headerEnd === -1) return;
    const header = buffer.subarray(0, headerEnd).toString('ascii');
    const m = header.match(/Content-Length:\\s*(\\d+)/i);
    if (!m) { buffer = buffer.subarray(headerEnd + 4); continue; }
    const len = parseInt(m[1], 10);
    const total = headerEnd + 4 + len;
    if (buffer.length < total) return;
    const body = buffer.subarray(headerEnd + 4, total).toString('utf8');
    buffer = buffer.subarray(total);
    const msg = JSON.parse(body);

    if (msg.method === 'initialize') {
      // Test server-to-client request handling before replying to initialize
      send({ jsonrpc: '2.0', id: 9001, method: 'workspace/configuration', params: { items: [] } });
      send({ jsonrpc: '2.0', id: msg.id, result: { capabilities: { referencesProvider: true } } });
    } else if (msg.method === 'textDocument/references') {
      const uri = msg.params.textDocument.uri;
      send({
        jsonrpc: '2.0',
        id: msg.id,
        result: [{ uri, range: { start: { line: 4, character: 2 }, end: { line: 4, character: 10 } } }],
      });
    } else if (msg.method === 'textDocument/documentSymbol') {
      send({
        jsonrpc: '2.0',
        id: msg.id,
        result: [
          {
            name: 'compute_alpha',
            kind: 12,
            range: { start: { line: 0, character: 0 }, end: { line: 1, character: 10 } },
          },
          {
            name: 'compute_beta',
            kind: 12,
            range: { start: { line: 2, character: 0 }, end: { line: 3, character: 10 } },
          },
        ],
      });
    } else if (msg.method === 'textDocument/prepareCallHierarchy') {
      send({
        jsonrpc: '2.0',
        id: msg.id,
        result: [
          {
            name: 'compute_alpha',
            kind: 12,
            uri: msg.params.textDocument.uri,
            range: { start: { line: 0, character: 0 }, end: { line: 1, character: 10 } },
            selectionRange: { start: { line: 0, character: 4 }, end: { line: 0, character: 17 } },
          },
        ],
      });
    } else if (msg.method === 'callHierarchy/incomingCalls') {
      send({
        jsonrpc: '2.0',
        id: msg.id,
        result: [
          {
            from: msg.params.item,
            fromRanges: [{ start: { line: 8, character: 4 }, end: { line: 8, character: 17 } }],
          },
        ],
      });
    } else if (msg.method === 'workspace/willRenameFiles') {
      const oldUri = msg.params.files[0].oldUri;
      const callerUri = oldUri.replace('old_mod.py', 'caller.py');
      send({
        jsonrpc: '2.0',
        id: msg.id,
        result: {
          documentChanges: [
            {
              textDocument: { uri: callerUri, version: 1 },
              edits: [
                {
                  range: { start: { line: 0, character: 5 }, end: { line: 0, character: 12 } },
                  newText: 'new_mod',
                },
              ],
            },
          ],
        },
      });
    } else if (msg.method === 'textDocument/rename') {
      send({
        jsonrpc: '2.0',
        id: msg.id,
        result: {
          changes: {
            [msg.params.textDocument.uri]: [
              {
                range: { start: { line: 0, character: 4 }, end: { line: 0, character: 10 } },
                newText: msg.params.newName,
              },
            ],
          },
        },
      });
    } else if (msg.method === 'shutdown') {
      send({ jsonrpc: '2.0', id: msg.id, result: null });
    } else if (msg.method === 'exit') {
      process.exit(0);
    }
  }
});
`;
  fs.writeFileSync(scriptPath, script, 'utf8');
  return scriptPath;
}

describe('@hygiene/shared-analyzers StdioLspClient', () => {
  it('supports JSON-RPC lifecycle, references, symbols, callHierarchy, willRenameFiles, rename, and applyWorkspaceEdit', async () => {
    const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'hygiene-lsp-test-'));
    try {
      const scriptPath = createMockLspServerScript(tmpDir);
      const oldMod = path.join(tmpDir, 'old_mod.py');
      const caller = path.join(tmpDir, 'caller.py');
      fs.writeFileSync(oldMod, 'def helper():\n  return 1\n', 'utf8');
      fs.writeFileSync(caller, 'from old_mod import helper\n', 'utf8');

      const client = new StdioLspClient(process.execPath, [scriptPath]);
      await client.initialize(tmpDir);
      client.openDocument(oldMod, 'python');

      const syms = await client.documentSymbols(oldMod);
      expect(syms).toHaveLength(2);
      expect(syms[0]?.name).toBe('compute_alpha');

      const refs = await client.references(oldMod, 0, 4);
      expect(refs).toHaveLength(1);
      expect(refs[0]?.range.start.line).toBe(4);

      const items = await client.prepareCallHierarchy(oldMod, 0, 4);
      expect(items).toHaveLength(1);
      const incoming = await client.incomingCalls(items[0]!);
      expect(incoming).toHaveLength(1);

      const renameFileEdit = await client.willRenameFiles([
        {
          oldUri: pathToFileURL(oldMod).href,
          newUri: pathToFileURL(path.join(tmpDir, 'new_mod.py')).href,
        },
      ]);
      const touchedByMove = applyWorkspaceEdit(renameFileEdit, tmpDir);
      expect(touchedByMove).toEqual(['caller.py']);
      expect(fs.readFileSync(caller, 'utf8')).toBe('from new_mod import helper\n');

      const symRenameEdit = await client.rename(oldMod, 0, 4, 'target');
      const touchedByRename = applyWorkspaceEdit(symRenameEdit, tmpDir);
      expect(touchedByRename).toEqual(['old_mod.py']);
      expect(fs.readFileSync(oldMod, 'utf8')).toBe('def target():\n  return 1\n');

      client.closeDocument(oldMod);
      await client.shutdown();
    } finally {
      fs.rmSync(tmpDir, { recursive: true, force: true, maxRetries: 10, retryDelay: 50 });
    }
  });

  it('rejects cleanly on ENOENT when LSP binary does not exist', async () => {
    const client = new StdioLspClient('nonexistent-hygiene-lsp-binary-xyz');
    await expect(client.initialize(process.cwd())).rejects.toThrow();
  });

  it('computes disconnected symbol components accurately', () => {
    const source = [
      'def a_one():',
      '    return a_two()',
      'def a_two():',
      '    return 1',
      'def b_one():',
      '    return b_two()',
      'def b_two():',
      '    return 2',
    ].join('\n');

    const symbols: LspDocumentSymbol[] = [
      { name: 'a_one', kind: 12, range: { start: { line: 0, character: 0 }, end: { line: 1, character: 18 } } },
      { name: 'a_two', kind: 12, range: { start: { line: 2, character: 0 }, end: { line: 3, character: 12 } } },
      { name: 'b_one', kind: 12, range: { start: { line: 4, character: 0 }, end: { line: 5, character: 18 } } },
      { name: 'b_two', kind: 12, range: { start: { line: 6, character: 0 }, end: { line: 7, character: 12 } } },
    ];

    const components = computeDisconnectedSymbolComponents(symbols, source);
    expect(components).toEqual([
      ['a_one', 'a_two'],
      ['b_one', 'b_two'],
    ]);
  });

  it('preflights rename options and rolls back preceding edits on write failure', () => {
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'lsp-'));
    const [a, b, c] = ['a', 'b', 'c'].map((name) => path.join(root, name)) as [string, string, string];
    try {
      for (const file of [a, b, c]) fs.writeFileSync(file, file);
      const rename = { kind: 'rename' as const, oldUri: a, newUri: b };
      const start = { line: 0, character: 0 };
      const changes = { [c]: [{ range: { start, end: start }, newText: 'edit' }] };
      expect(() => applyWorkspaceEdit({ changes, documentChanges: [rename] }, root)).toThrow();
      expect(fs.readFileSync(c, 'utf8')).toBe(c);
      expect(applyWorkspaceEdit({ documentChanges: [
        { ...rename, options: { ignoreIfExists: true } },
      ] }, root)).toEqual([]);
      const overwrite = { ...rename, options: { overwrite: true, ignoreIfExists: true } };
      vi.spyOn(fs, 'renameSync').mockImplementationOnce(() => { throw new Error('busy'); });
      expect(() => applyWorkspaceEdit({ changes, documentChanges: [overwrite] }, root)).toThrow('busy');
      expect(fs.readFileSync(c, 'utf8')).toBe(c);
      expect(fs.readFileSync(b, 'utf8')).toBe(b);
      const destination = path.join(root, 'subdir', 'd');
      vi.spyOn(fs, 'writeFileSync').mockImplementationOnce(() => { throw new Error('full'); });
      expect(() => applyWorkspaceEdit({ documentChanges: [
        overwrite,
        { kind: 'rename', oldUri: b, newUri: destination },
        { textDocument: { uri: c }, edits: changes[c]! },
      ] }, root)).toThrow('full');
      for (const file of [a, b, c]) expect(fs.readFileSync(file, 'utf8')).toBe(file);
      expect(fs.existsSync(path.dirname(destination))).toBe(false);
      applyWorkspaceEdit({ documentChanges: [overwrite] }, root);
      expect(fs.readFileSync(b, 'utf8')).toBe(a);
    } finally {
      vi.restoreAllMocks();
      fs.rmSync(root, { recursive: true, force: true });
    }
  });
});
