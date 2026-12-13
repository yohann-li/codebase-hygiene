import { spawn, type ChildProcessWithoutNullStreams } from 'node:child_process';
import { pathToFileURL } from 'node:url';

export interface LspLocation {
  uri: string;
  range: {
    start: { line: number; character: number };
    end: { line: number; character: number };
  };
}

export interface LspDocumentSymbol {
  name: string;
  kind: number;
  range: {
    start: { line: number; character: number };
    end: { line: number; character: number };
  };
  children?: LspDocumentSymbol[];
}

export interface LspClient {
  initialize(rootDir: string): Promise<void>;
  references(filePath: string, line: number, character: number): Promise<LspLocation[]>;
  documentSymbols(filePath: string): Promise<LspDocumentSymbol[]>;
  willRenameFiles(
    renames: Array<{ oldUri: string; newUri: string }>,
  ): Promise<unknown>;
  shutdown(): Promise<void>;
}

interface PendingRequest {
  resolve: (value: unknown) => void;
  reject: (reason: unknown) => void;
}

export class StdioLspClient implements LspClient {
  private proc: ChildProcessWithoutNullStreams | undefined;
  private nextId = 1;
  private buffer = Buffer.alloc(0);
  private readonly pending = new Map<number, PendingRequest>();

  constructor(
    private readonly command: string,
    private readonly args: string[] = [],
  ) {}

  async initialize(rootDir: string): Promise<void> {
    this.proc = spawn(this.command, this.args, {
      cwd: rootDir,
      stdio: ['pipe', 'pipe', 'pipe'],
    });

    this.proc.stdout.on('data', (chunk: Buffer) => {
      this.handleStdoutChunk(chunk);
    });

    this.proc.on('exit', () => {
      for (const req of this.pending.values()) {
        req.reject(new Error('LSP server exited unexpectedly'));
      }
      this.pending.clear();
    });

    await this.sendRequest('initialize', {
      processId: process.pid,
      rootUri: pathToFileURL(rootDir).href,
      capabilities: {
        workspace: { fileOperations: { willRename: true } },
        textDocument: {
          references: {},
          documentSymbol: { hierarchicalDocumentSymbolSupport: true },
        },
      },
    });
    this.sendNotification('initialized', {});
  }

  async references(
    filePath: string,
    line: number,
    character: number,
  ): Promise<LspLocation[]> {
    const result = await this.sendRequest('textDocument/references', {
      textDocument: { uri: pathToFileURL(filePath).href },
      position: { line, character },
      context: { includeDeclaration: false },
    });
    return Array.isArray(result) ? (result as LspLocation[]) : [];
  }

  async documentSymbols(filePath: string): Promise<LspDocumentSymbol[]> {
    const result = await this.sendRequest('textDocument/documentSymbol', {
      textDocument: { uri: pathToFileURL(filePath).href },
    });
    return Array.isArray(result) ? (result as LspDocumentSymbol[]) : [];
  }

  async willRenameFiles(
    renames: Array<{ oldUri: string; newUri: string }>,
  ): Promise<unknown> {
    return this.sendRequest('workspace/willRenameFiles', { files: renames });
  }

  async shutdown(): Promise<void> {
    if (!this.proc) return;
    try {
      await this.sendRequest('shutdown', null);
      this.sendNotification('exit', null);
    } finally {
      this.proc.kill();
      this.proc = undefined;
    }
  }

  private sendNotification(method: string, params: unknown): void {
    this.writeMessage({ jsonrpc: '2.0', method, params });
  }

  private sendRequest(method: string, params: unknown): Promise<unknown> {
    const id = this.nextId++;
    return new Promise((resolve, reject) => {
      this.pending.set(id, { resolve, reject });
      this.writeMessage({ jsonrpc: '2.0', id, method, params });
    });
  }

  private writeMessage(payload: unknown): void {
    if (!this.proc) {
      throw new Error('LSP client is not initialized');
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

      const message = JSON.parse(bodyStr) as {
        id?: number;
        result?: unknown;
        error?: { message?: string };
      };
      if (message.id !== undefined) {
        const pending = this.pending.get(message.id);
        if (pending) {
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
