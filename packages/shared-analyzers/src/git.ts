import { execFile } from 'node:child_process';
import path from 'node:path';
import { promisify } from 'node:util';
import { normalizeToPosixPath, type GitContext } from '@hygiene/core';

const execFileAsync = promisify(execFile);

export interface CoChangePair {
  fileA: string;
  fileB: string;
  sharedCommits: number;
  totalCommitsA: number;
  totalCommitsB: number;
  coChangeScore: number;
  sameDirectory: boolean;
}

export interface CoChangeOptions {
  maxCommits?: number;
  minSharedCommits?: number;
  minScore?: number;
  maxFilesPerCommit?: number;
}

export async function getGitBlameContext(
  rootDir: string,
  relativeFilePath: string,
  line = 1,
): Promise<GitContext | undefined> {
  const posixPath = normalizeToPosixPath(relativeFilePath);
  const safeLine = Math.max(1, Math.floor(line));

  try {
    const { stdout } = await execFileAsync(
      'git',
      [
        'log',
        '-n',
        '1',
        '--format=%cI%x09%s',
        '-L',
        `${safeLine},${safeLine}:${posixPath}`,
      ],
      { cwd: rootDir, timeout: 5000, maxBuffer: 1024 * 1024 },
    );

    const firstLine = stdout.split(/\r?\n/)[0]?.trim();
    if (!firstLine) return undefined;
    const [lastModifiedAt, ...msgParts] = firstLine.split('\t');
    if (!lastModifiedAt) return undefined;
    return {
      lastModifiedAt,
      originCommitMsg: msgParts.join('\t').trim() || undefined,
    };
  } catch {
    // Fallback to latest commit touching the file (e.g., if -L fails on new/uncommitted line)
    try {
      const { stdout } = await execFileAsync(
        'git',
        ['log', '-n', '1', '--format=%cI%x09%s', '--', posixPath],
        { cwd: rootDir, timeout: 5000, maxBuffer: 1024 * 1024 },
      );
      const lineOut = stdout.trim();
      if (!lineOut) return undefined;
      const [lastModifiedAt, ...msgParts] = lineOut.split('\t');
      if (!lastModifiedAt) return undefined;
      return {
        lastModifiedAt,
        originCommitMsg: msgParts.join('\t').trim() || undefined,
      };
    } catch {
      return undefined;
    }
  }
}

export function parseCoChangeLog(
  logOutput: string,
  options: CoChangeOptions = {},
): CoChangePair[] {
  const minSharedCommits = options.minSharedCommits ?? 3;
  const minScore = options.minScore ?? 0.5;
  const maxFilesPerCommit = options.maxFilesPerCommit ?? 25;

  const commitBlocks = logOutput
    .split(/^---COMMIT---$/m)
    .map((block) =>
      block
        .split(/\r?\n/)
        .map((line) => normalizeToPosixPath(line.trim()))
        .filter((line) => line.length > 0),
    )
    .filter((files) => files.length > 0 && files.length <= maxFilesPerCommit);

  const fileCommitCounts = new Map<string, number>();
  const pairCounts = new Map<string, number>();

  for (const files of commitBlocks) {
    const uniqueFiles = Array.from(new Set(files)).sort();
    for (const file of uniqueFiles) {
      fileCommitCounts.set(file, (fileCommitCounts.get(file) ?? 0) + 1);
    }
    for (let i = 0; i < uniqueFiles.length; i++) {
      for (let j = i + 1; j < uniqueFiles.length; j++) {
        const fileA = uniqueFiles[i]!;
        const fileB = uniqueFiles[j]!;
        const key = `${fileA}\0${fileB}`;
        pairCounts.set(key, (pairCounts.get(key) ?? 0) + 1);
      }
    }
  }

  const pairs: CoChangePair[] = [];
  for (const [key, sharedCommits] of pairCounts.entries()) {
    if (sharedCommits < minSharedCommits) continue;
    const [fileA, fileB] = key.split('\0') as [string, string];
    const totalA = fileCommitCounts.get(fileA) ?? sharedCommits;
    const totalB = fileCommitCounts.get(fileB) ?? sharedCommits;
    const denom = Math.max(1, Math.min(totalA, totalB));
    const coChangeScore = Number((sharedCommits / denom).toFixed(3));
    if (coChangeScore < minScore) continue;

    const dirA = path.posix.dirname(fileA);
    const dirB = path.posix.dirname(fileB);
    pairs.push({
      fileA,
      fileB,
      sharedCommits,
      totalCommitsA: totalA,
      totalCommitsB: totalB,
      coChangeScore,
      sameDirectory: dirA === dirB,
    });
  }

  return pairs.sort((a, b) => {
    if (b.coChangeScore !== a.coChangeScore) {
      return b.coChangeScore - a.coChangeScore;
    }
    return b.sharedCommits - a.sharedCommits;
  });
}

export async function analyzeGitCoChange(
  rootDir: string,
  options: CoChangeOptions = {},
): Promise<{ pairs: CoChangePair[]; warnings: string[] }> {
  const maxCommits = options.maxCommits ?? 300;
  try {
    const { stdout: shallow } = await execFileAsync('git', ['rev-parse', '--is-shallow-repository'], {
      cwd: rootDir, timeout: 5000,
    });
    const { stdout } = await execFileAsync(
      'git',
      ['-c', 'core.quotePath=false', 'log', '-n', String(maxCommits), '--name-only', '--format=format:---COMMIT---'],
      { cwd: rootDir, timeout: 10000, maxBuffer: 8 * 1024 * 1024 },
    );
    return {
      pairs: parseCoChangeLog(stdout, options),
      warnings: shallow.trim() === 'true' ? ['Shallow Git history limits co-change evidence.'] : [],
    };
  } catch (error) {
    return {
      pairs: [],
      warnings: [`Git co-change analysis skipped: ${error instanceof Error ? error.message : String(error)}`],
    };
  }
}
