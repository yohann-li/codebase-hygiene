import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { normalizeToPosixPath } from '@hygiene/core';

export interface LspPosition {
  line: number;
  character: number;
}

export interface LspRange {
  start: LspPosition;
  end: LspPosition;
}

export interface LspLocation {
  uri: string;
  range: LspRange;
}

export interface LspDocumentSymbol {
  name: string;
  kind: number;
  range: LspRange;
  selectionRange?: LspRange;
  children?: LspDocumentSymbol[];
}

export interface LspCallHierarchyItem {
  name: string;
  kind: number;
  uri: string;
  range: LspRange;
  selectionRange: LspRange;
  detail?: string;
  data?: unknown;
}

export interface LspCallHierarchyIncomingCall {
  from: LspCallHierarchyItem;
  fromRanges: LspRange[];
}

export interface LspTextEdit {
  range: LspRange;
  newText: string;
}

export interface LspTextDocumentEdit {
  textDocument: {
    uri: string;
    version?: number | null;
  };
  edits: LspTextEdit[];
}

export interface LspRenameFile {
  kind: 'rename';
  oldUri: string;
  newUri: string;
  options?: {
    overwrite?: boolean;
    ignoreIfExists?: boolean;
  };
}

export interface LspWorkspaceEdit {
  changes?: Record<string, LspTextEdit[]>;
  documentChanges?: Array<LspTextDocumentEdit | LspRenameFile | Record<string, unknown>>;
}

export interface StdioLspClientOptions {
  requestTimeoutMs?: number;
  env?: NodeJS.ProcessEnv;
}

export interface LspClient {
  initialize(rootDir: string): Promise<void>;
  openDocument?(filePath: string, languageId: string, text?: string): void;
  closeDocument?(filePath: string): void;
  references(filePath: string, line: number, character: number): Promise<LspLocation[]>;
  documentSymbols(filePath: string): Promise<LspDocumentSymbol[]>;
  prepareCallHierarchy?(
    filePath: string,
    line: number,
    character: number,
  ): Promise<LspCallHierarchyItem[]>;
  incomingCalls?(item: LspCallHierarchyItem): Promise<LspCallHierarchyIncomingCall[]>;
  willRenameFiles(
    renames: Array<{ oldUri: string; newUri: string }>,
  ): Promise<LspWorkspaceEdit | null>;
  rename?(
    filePath: string,
    line: number,
    character: number,
    newName: string,
  ): Promise<LspWorkspaceEdit | null>;
  shutdown(): Promise<void>;
}

interface PendingRequest {
  resolve: (value: unknown) => void;
  reject: (reason: unknown) => void;
  timer: ReturnType<typeof setTimeout>;
}

export class StdioLspClient implements LspClient {
  private proc: ChildProcessWithoutNullStreams | undefined;
  private nextId = 1;
  private buffer = Buffer.alloc(0);
  private readonly pending = new Map<number, PendingRequest>();
  private readonly openedUris = new Map<string, number>();
  private readonly requestTimeoutMs: number;
  private readonly env: NodeJS.ProcessEnv | undefined;
  private spawnError: Error | undefined;

  constructor(
    private readonly command: string,
    private readonly args: string[] = [],
    options: StdioLspClientOptions = {},
  ) {
    this.requestTimeoutMs = options.requestTimeoutMs ?? 15000;
    this.env = options.env;
  }

  async initialize(rootDir: string): Promise<void> {
    const resolvedRoot = path.resolve(rootDir);
    this.spawnError = undefined;
    this.buffer = Buffer.alloc(0);
    this.openedUris.clear();

    const child = spawn(this.command, this.args, {
      cwd: resolvedRoot,
      stdio: ['pipe', 'pipe', 'pipe'],
      env: this.env ? { ...process.env, ...this.env } : process.env,
    });
    this.proc = child;

    child.on('error', (err: Error) => {
      this.spawnError = err;
      this.rejectAllPending(err);
      this.proc = undefined;
    });

    child.stdout.on('data', (chunk: Buffer) => {
      this.handleStdoutChunk(chunk);
    });

    // Drain stderr so child processes never block on full pipes
    child.stderr.on('data', () => {
      // intentionally drained
    });

    child.on('exit', (code) => {
      this.rejectAllPending(
        this.spawnError ?? new Error(`LSP server exited unexpectedly (code ${code ?? 'null'})`),
      );
      this.proc = undefined;
    });

    await this.sendRequest('initialize', {
      processId: process.pid,
      rootUri: pathToFileURL(resolvedRoot).href,
      workspaceFolders: [
        {
          uri: pathToFileURL(resolvedRoot).href,
          name: path.basename(resolvedRoot),
        },
      ],
      capabilities: {
        workspace: {
          applyEdit: true,
          fileOperations: { willRename: true },
        },
        textDocument: {
          references: {},
          rename: { prepareSupport: true },
          callHierarchy: {},
          documentSymbol: { hierarchicalDocumentSymbolSupport: true },
        },
      },
    });
    this.sendNotification('initialized', {});
  }

  openDocument(filePath: string, languageId: string, text?: string): void {
    const absPath = path.resolve(filePath);
    const uri = pathToFileURL(absPath).href;
    if (this.openedUris.has(uri)) return;
    const content = text ?? fs.readFileSync(absPath, 'utf8');
    const version = 1;
    this.openedUris.set(uri, version);
    this.sendNotification('textDocument/didOpen', {
      textDocument: {
        uri,
        languageId,
        version,
        text: content,
      },
    });
  }

  closeDocument(filePath: string): void {
    const uri = pathToFileURL(path.resolve(filePath)).href;
    if (!this.openedUris.has(uri)) return;
    this.openedUris.delete(uri);
    this.sendNotification('textDocument/didClose', {
      textDocument: { uri },
    });
  }

  async references(
    filePath: string,
    line: number,
    character: number,
  ): Promise<LspLocation[]> {
    const result = await this.sendRequest('textDocument/references', {
      textDocument: { uri: pathToFileURL(path.resolve(filePath)).href },
      position: { line, character },
      context: { includeDeclaration: false },
    });
    return Array.isArray(result) ? (result as LspLocation[]) : [];
  }

  async documentSymbols(filePath: string): Promise<LspDocumentSymbol[]> {
    const result = await this.sendRequest('textDocument/documentSymbol', {
      textDocument: { uri: pathToFileURL(path.resolve(filePath)).href },
    });
    return Array.isArray(result) ? (result as LspDocumentSymbol[]) : [];
  }

  async prepareCallHierarchy(
    filePath: string,
    line: number,
    character: number,
  ): Promise<LspCallHierarchyItem[]> {
    const result = await this.sendRequest('textDocument/prepareCallHierarchy', {
      textDocument: { uri: pathToFileURL(path.resolve(filePath)).href },
      position: { line, character },
    });
    return Array.isArray(result) ? (result as LspCallHierarchyItem[]) : [];
  }

  async incomingCalls(
    item: LspCallHierarchyItem,
  ): Promise<LspCallHierarchyIncomingCall[]> {
    const result = await this.sendRequest('callHierarchy/incomingCalls', {
      item,
    });
    return Array.isArray(result) ? (result as LspCallHierarchyIncomingCall[]) : [];
  }

  async willRenameFiles(
    renames: Array<{ oldUri: string; newUri: string }>,
  ): Promise<LspWorkspaceEdit | null> {
    const result = await this.sendRequest('workspace/willRenameFiles', {
      files: renames,
    });
    return (result as LspWorkspaceEdit | null | undefined) ?? null;
  }

  async rename(
    filePath: string,
    line: number,
    character: number,
    newName: string,
  ): Promise<LspWorkspaceEdit | null> {
    const result = await this.sendRequest('textDocument/rename', {
      textDocument: { uri: pathToFileURL(path.resolve(filePath)).href },
      position: { line, character },
      newName,
    });
    return (result as LspWorkspaceEdit | null | undefined) ?? null;
  }

  async shutdown(): Promise<void> {
    const proc = this.proc;
    if (!proc) return;
    const exitPromise =
      proc.exitCode !== null || proc.killed
        ? Promise.resolve()
        : new Promise<void>((resolve) => {
            const finish = () => resolve();
            proc.once('exit', finish);
            proc.once('close', finish);
            setTimeout(finish, 1000);
          });
    try {
      await Promise.race([
        this.sendRequest('shutdown', null),
        new Promise<void>((resolve) => setTimeout(resolve, 2000)),
      ]);
      try {
        this.sendNotification('exit', null);
      } catch {
        // ignore write errors if process already exiting
      }
    } catch {
      // ignore errors during shutdown
    } finally {
      this.rejectAllPending(new Error('LSP client shut down'));
      this.openedUris.clear();
      try {
        if (proc.exitCode === null) {
          proc.kill();
        }
      } catch {
        // ignore kill errors
      }
      await exitPromise;
      this.proc = undefined;
    }
  }

  private rejectAllPending(err: Error): void {
    for (const req of this.pending.values()) {
      clearTimeout(req.timer);
      req.reject(err);
    }
    this.pending.clear();
  }

  private sendNotification(method: string, params: unknown): void {
    this.writeMessage({ jsonrpc: '2.0', method, params });
  }

  private sendRequest(method: string, params: unknown): Promise<unknown> {
    if (this.spawnError) {
      return Promise.reject(this.spawnError);
    }
    if (!this.proc) {
      return Promise.reject(new Error('LSP client is not initialized'));
    }

    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        if (this.pending.delete(id)) {
          reject(new Error(`LSP request "${method}" timed out after ${this.requestTimeoutMs}ms`));
        }
      }, this.requestTimeoutMs);

      this.pending.set(id, { resolve, reject, timer });
      try {
        this.writeMessage({ jsonrpc: '2.0', id, method, params });
      } catch (err) {
        clearTimeout(timer);
        this.pending.delete(id);
        reject(err);
      }
    });
  }

  private writeMessage(payload: unknown): void {
    if (!this.proc || this.proc.stdin.destroyed) {
      throw this.spawnError ?? new Error('LSP client is not initialized');
    }
    const body = Buffer.from(JSON.stringify(payload), 'utf8');
    const header = Buffer.from(`Content-Length: ${body.length}\r\n\r\n`, 'ascii');
    this.proc.stdin.write(Buffer.concat([header, body]));
  }

  private handleStdoutChunk(chunk: Buffer): void {
    this.buffer = Buffer.concat([this.buffer, chunk]);
    while (true) {
      const headerEnd = this.buffer.indexOf('\r\n\r\n');
      if (headerEnd === -1) return;

      const headerStr = this.buffer.subarray(0, headerEnd).toString('ascii');
      const lenMatch = headerStr.match(/Content-Length:\s*(\d+)/i);
      if (!lenMatch?.[1]) {
        this.buffer = this.buffer.subarray(headerEnd + 4);
        continue;
      }

      const contentLength = Number.parseInt(lenMatch[1], 10);
      const totalLen = headerEnd + 4 + contentLength;
      if (this.buffer.length < totalLen) return;

      const bodyStr = this.buffer.subarray(headerEnd + 4, totalLen).toString('utf8');
      this.buffer = this.buffer.subarray(totalLen);

      let message: {
        id?: number;
        method?: string;
        params?: unknown;
        result?: unknown;
        error?: { message?: string };
      };
      try {
        message = JSON.parse(bodyStr) as typeof message;
      } catch {
        continue;
      }

      // Server-to-client request (e.g., workspace/configuration, window/workDoneProgress/create)
      if (message.id !== undefined && typeof message.method === 'string') {
        try {
          this.writeMessage({ jsonrpc: '2.0', id: message.id, result: null });
        } catch {
          // ignore if shutting down
        }
        continue;
      }

      // Response to a pending client request
      if (message.id !== undefined) {
        const pending = this.pending.get(message.id);
        if (pending) {
          clearTimeout(pending.timer);
          this.pending.delete(message.id);
          if (message.error) {
            pending.reject(new Error(message.error.message ?? 'LSP error'));
          } else {
            pending.resolve(message.result);
          }
        }
      }
    }
  }
}

function positionToOffset(source: string, pos: LspPosition): number {
  const lines = source.split('\n');
  let offset = 0;
  const targetLine = Math.max(0, Math.min(pos.line, lines.length - 1));
  for (let i = 0; i < targetLine; i++) {
    offset += (lines[i]?.length ?? 0) + 1;
  }
  const lineText = lines[targetLine] ?? '';
  return offset + Math.max(0, Math.min(pos.character, lineText.length));
}

function applyTextEditsToString(source: string, edits: LspTextEdit[]): string {
  const sorted = [...edits].sort((a, b) => {
    if (b.range.start.line !== a.range.start.line) {
      return b.range.start.line - a.range.start.line;
    }
    return b.range.start.character - a.range.start.character;
  });

  let updated = source;
  for (const edit of sorted) {
    const startOffset = positionToOffset(updated, edit.range.start);
    const endOffset = positionToOffset(updated, edit.range.end);
    updated =
      updated.slice(0, startOffset) + edit.newText + updated.slice(endOffset);
  }
  return updated;
}

function uriToFsPath(uri: string): string {
  return uri.startsWith('file://') ? fileURLToPath(uri) : path.resolve(uri);
}

export function applyWorkspaceEdit(
  edit: LspWorkspaceEdit | null | undefined,
  rootDir?: string,
): string[] {
  if (!edit) return [];
  const resolvedRoot = rootDir ? path.resolve(rootDir) : undefined;
  const modified = new Set<string>();

  const recordModified = (absPath: string) => {
    const value = resolvedRoot
      ? normalizeToPosixPath(path.relative(resolvedRoot, absPath))
      : normalizeToPosixPath(absPath);
    modified.add(value);
  };

  const applyForUri = (uri: string, edits: LspTextEdit[]) => {
    if (edits.length === 0) return;
    const absPath = uriToFsPath(uri);
    if (!fs.existsSync(absPath)) return;
    const original = fs.readFileSync(absPath, 'utf8');
    const updated = applyTextEditsToString(original, edits);
    if (updated !== original) {
      fs.writeFileSync(absPath, updated, 'utf8');
      recordModified(absPath);
    }
  };

  if (edit.changes) {
    for (const [uri, edits] of Object.entries(edit.changes)) {
      applyForUri(uri, edits);
    }
  }

  if (Array.isArray(edit.documentChanges)) {
    for (const change of edit.documentChanges) {
      if (
        change &&
        typeof change === 'object' &&
        'kind' in change &&
        change.kind === 'rename' &&
        'oldUri' in change &&
        'newUri' in change
      ) {
        const renameOp = change as LspRenameFile;
        const oldPath = uriToFsPath(renameOp.oldUri);
        const newPath = uriToFsPath(renameOp.newUri);
        if (fs.existsSync(oldPath)) {
          fs.mkdirSync(path.dirname(newPath), { recursive: true });
          fs.renameSync(oldPath, newPath);
          recordModified(oldPath);
          recordModified(newPath);
        }
      } else if (
        change &&
        typeof change === 'object' &&
        'textDocument' in change &&
        'edits' in change
      ) {
        const docEdit = change as LspTextDocumentEdit;
        applyForUri(docEdit.textDocument.uri, docEdit.edits);
      }
    }
  }

  return Array.from(modified).sort();
}

// LSP SymbolKind values for Class (5), Method (6), Function (12), Struct (23)
const COHESION_SYMBOL_KINDS = new Set([5, 6, 12, 23]);

export function computeDisconnectedSymbolComponents(
  symbols: LspDocumentSymbol[],
  source: string,
): string[][] {
  const candidates = symbols.filter(
    (s) => s.name && (COHESION_SYMBOL_KINDS.has(s.kind) || symbols.length > 0),
  );
  const filtered = symbols.filter((s) => s.name && COHESION_SYMBOL_KINDS.has(s.kind));
  const items = filtered.length > 0 ? filtered : candidates;
  if (items.length <= 1) {
    return items.map((i) => [i.name]);
  }

  const lines = source.split(/\r?\n/);
  const bodyByName = new Map<string, string>();
  const adjacency = new Map<string, Set<string>>();

  for (const item of items) {
    const start = Math.max(0, item.range.start.line);
    const end = Math.min(lines.length - 1, item.range.end.line);
    bodyByName.set(item.name, lines.slice(start, end + 1).join('\n'));
    adjacency.set(item.name, new Set());
  }

  const names = Array.from(bodyByName.keys());
  for (let i = 0; i < names.length; i++) {
    const nameA = names[i]!;
    const bodyA = bodyByName.get(nameA)!;
    for (let j = i + 1; j < names.length; j++) {
      const nameB = names[j]!;
      const bodyB = bodyByName.get(nameB)!;
      const escapedB = nameB.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const escapedA = nameA.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      const aCallsB = new RegExp(`\\b${escapedB}\\b`).test(bodyA);
      const bCallsA = new RegExp(`\\b${escapedA}\\b`).test(bodyB);
      if (aCallsB || bCallsA) {
        adjacency.get(nameA)!.add(nameB);
        adjacency.get(nameB)!.add(nameA);
      }
    }
  }

  const visited = new Set<string>();
  const components: string[][] = [];
  for (const name of names) {
    if (visited.has(name)) continue;
    const group: string[] = [];
    const stack = [name];
    visited.add(name);
    while (stack.length > 0) {
      const curr = stack.pop()!;
      group.push(curr);
      for (const next of adjacency.get(curr) ?? []) {
        if (!visited.has(next)) {
          visited.add(next);
          stack.push(next);
        }
      }
    }
    components.push(group.sort());
  }

  return components;
}
