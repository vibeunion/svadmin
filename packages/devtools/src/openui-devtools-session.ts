/**
 * Headless OpenUI Stream Replay, AST/Autofix Line Diff & Mock Tool Sandbox Controller.
 *
 * Powers `<OpenUIDevtools>` and automated streaming replay diagnostics without adding
 * any DOM or Svelte runtime dependency to `@svadmin/devtools`.
 */

export type OpenUIStreamChunkMode = 'line' | 'char';

export interface SplitOpenUIStreamOptions {
  mode?: OpenUIStreamChunkMode | undefined;
  /** Characters per chunk when `mode === 'char'` (default `24`). */
  chunkSize?: number | undefined;
}

export interface OpenUIDiffLine {
  readonly kind: 'unchanged' | 'added' | 'removed';
  readonly oldLineNumber?: number | undefined;
  readonly newLineNumber?: number | undefined;
  readonly text: string;
}

export interface OpenUIDevtoolsMutationLogEntry {
  readonly id: string;
  readonly timestamp: string;
  readonly widgetId: string;
  readonly resource: string;
  readonly action: 'create' | 'update';
  readonly payload: Readonly<Record<string, unknown>>;
  readonly status: 'approved' | 'rejected' | 'executed';
}

export type OpenUIDevtoolsPrimitive = string | number | boolean | null;

export interface OpenUIDevtoolsSnapshot {
  readonly fullProgram: string;
  readonly repairedProgram: string;
  readonly chunkMode: OpenUIStreamChunkMode;
  readonly chunks: readonly string[];
  readonly currentChunk: number;
  readonly totalChunks: number;
  readonly activePrefix: string;
  readonly isStreaming: boolean;
  readonly lineDiff: readonly OpenUIDiffLine[];
  readonly changedLineCount: number;
  readonly paramOverrides: Readonly<Record<string, OpenUIDevtoolsPrimitive>>;
  readonly mockQueries: Readonly<Record<string, readonly Record<string, unknown>[]>>;
  readonly mutationLog: readonly OpenUIDevtoolsMutationLogEntry[];
}

export interface OpenUIDevtoolsSessionOptions {
  program?: string | undefined;
  repairedProgram?: string | undefined;
  chunkMode?: OpenUIStreamChunkMode | undefined;
  chunkSize?: number | undefined;
  initialMockQueries?: Readonly<Record<string, readonly Record<string, unknown>[]>> | undefined;
  initialParams?: Readonly<Record<string, OpenUIDevtoolsPrimitive>> | undefined;
}

export interface OpenUIDevtoolsSession {
  setProgram(program: string, repairedProgram?: string): void;
  setRepairedProgram(repairedProgram: string): void;
  setChunkMode(mode: OpenUIStreamChunkMode, chunkSize?: number): void;
  stepTo(chunkIndex: number): void;
  stepNext(): void;
  stepPrev(): void;
  jumpToEnd(): void;
  resetReplay(): void;
  setParamOverride(name: string, value: OpenUIDevtoolsPrimitive): void;
  clearParamOverrides(): void;
  setMockQueryRows(resourceOrSourceId: string, rows: readonly Record<string, unknown>[]): void;
  recordMockMutationCall(
    entry: Omit<OpenUIDevtoolsMutationLogEntry, 'id' | 'timestamp'> & { id?: string; timestamp?: string },
  ): void;
  clearMutationLog(): void;
  snapshot(): OpenUIDevtoolsSnapshot;
  subscribe(listener: (snapshot: OpenUIDevtoolsSnapshot) => void): () => void;
}

/** 将完整 OpenUI Lang 程序确定性切分为流式回放分片（按语句行或定长字符块）。 */
export function splitOpenUIStreamChunks(program: string, options?: SplitOpenUIStreamOptions): string[] {
  if (!program) return [];
  const mode = options?.mode ?? 'line';
  if (mode === 'char') {
    const size = Math.max(4, Math.floor(options?.chunkSize ?? 24));
    const chunks: string[] = [];
    for (let i = 0; i < program.length; i += size) {
      chunks.push(program.slice(i, i + size));
    }
    return chunks;
  }
  const rawLines = program.split('\n');
  return rawLines.map((line, idx) => (idx < rawLines.length - 1 ? `${line}\n` : line)).filter((s) => s.length > 0);
}

/** 基于 LCS 动态规划计算原始 LLM 输出与 Autofix 修复后 OpenUI 程序的逐行差异。 */
export function computeOpenUILineDiff(rawProgram: string, repairedProgram: string): OpenUIDiffLine[] {
  const a = rawProgram ? rawProgram.replace(/\r\n/g, '\n').split('\n') : [];
  const b = repairedProgram ? repairedProgram.replace(/\r\n/g, '\n').split('\n') : [];
  const m = a.length;
  const n = b.length;

  // 保护极端大文本回退为线性对比
  if (m * n > 250_000) {
    const maxLen = Math.max(m, n);
    const fallback: OpenUIDiffLine[] = [];
    for (let i = 0; i < maxLen; i += 1) {
      const left = a[i];
      const right = b[i];
      if (left === right && left !== undefined) {
        fallback.push({ kind: 'unchanged', oldLineNumber: i + 1, newLineNumber: i + 1, text: left });
      } else {
        if (left !== undefined) fallback.push({ kind: 'removed', oldLineNumber: i + 1, text: left });
        if (right !== undefined) fallback.push({ kind: 'added', newLineNumber: i + 1, text: right });
      }
    }
    return fallback;
  }

  const dp: Uint32Array[] = Array.from({ length: m + 1 }, () => new Uint32Array(n + 1));
  for (let i = m - 1; i >= 0; i -= 1) {
    const row = dp[i];
    if (!row) continue;
    for (let j = n - 1; j >= 0; j -= 1) {
      if (a[i] === b[j]) {
        row[j] = (dp[i + 1]?.[j + 1] ?? 0) + 1;
      } else {
        const down = dp[i + 1]?.[j] ?? 0;
        const right = row[j + 1] ?? 0;
        row[j] = down >= right ? down : right;
      }
    }
  }

  const out: OpenUIDiffLine[] = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    const ai = a[i] ?? '';
    const bj = b[j] ?? '';
    if (ai === bj) {
      out.push({ kind: 'unchanged', oldLineNumber: i + 1, newLineNumber: j + 1, text: ai });
      i += 1;
      j += 1;
    } else if ((dp[i + 1]?.[j] ?? 0) >= (dp[i]?.[j + 1] ?? 0)) {
      out.push({ kind: 'removed', oldLineNumber: i + 1, text: ai });
      i += 1;
    } else {
      out.push({ kind: 'added', newLineNumber: j + 1, text: bj });
      j += 1;
    }
  }
  while (i < m) {
    out.push({ kind: 'removed', oldLineNumber: i + 1, text: a[i] ?? '' });
    i += 1;
  }
  while (j < n) {
    out.push({ kind: 'added', newLineNumber: j + 1, text: b[j] ?? '' });
    j += 1;
  }
  return out;
}

export function createOpenUIDevtoolsSession(
  options: OpenUIDevtoolsSessionOptions = {},
): OpenUIDevtoolsSession {
  let fullProgram = options.program ?? '';
  let repairedProgram = options.repairedProgram ?? fullProgram;
  let chunkMode: OpenUIStreamChunkMode = options.chunkMode ?? 'line';
  let chunkSize = options.chunkSize ?? 24;
  let chunks = splitOpenUIStreamChunks(fullProgram, { mode: chunkMode, chunkSize });
  let currentChunk = chunks.length;
  let paramOverrides: Record<string, OpenUIDevtoolsPrimitive> = { ...(options.initialParams ?? {}) };
  let mockQueries: Record<string, readonly Record<string, unknown>[]> = {
    ...(options.initialMockQueries ?? {}),
  };
  let mutationLog: OpenUIDevtoolsMutationLogEntry[] = [];
  let seq = 0;
  const listeners = new Set<(snapshot: OpenUIDevtoolsSnapshot) => void>();

  function buildSnapshot(): OpenUIDevtoolsSnapshot {
    const clamped = Math.max(0, Math.min(currentChunk, chunks.length));
    const activePrefix = chunks.slice(0, clamped).join('');
    const lineDiff = computeOpenUILineDiff(fullProgram, repairedProgram);
    const changedLineCount = lineDiff.filter((d) => d.kind !== 'unchanged').length;
    return {
      fullProgram,
      repairedProgram,
      chunkMode,
      chunks,
      currentChunk: clamped,
      totalChunks: chunks.length,
      activePrefix,
      isStreaming: clamped < chunks.length,
      lineDiff,
      changedLineCount,
      paramOverrides: { ...paramOverrides },
      mockQueries: { ...mockQueries },
      mutationLog: [...mutationLog],
    };
  }

  function notify(): void {
    const snap = buildSnapshot();
    for (const fn of listeners) fn(snap);
  }

  return {
    setProgram(nextProgram, nextRepaired) {
      fullProgram = nextProgram;
      repairedProgram = nextRepaired ?? nextProgram;
      chunks = splitOpenUIStreamChunks(fullProgram, { mode: chunkMode, chunkSize });
      currentChunk = Math.min(currentChunk, chunks.length);
      notify();
    },
    setRepairedProgram(nextRepaired) {
      repairedProgram = nextRepaired;
      notify();
    },
    setChunkMode(mode, nextSize) {
      const wasAtEnd = currentChunk >= chunks.length;
      chunkMode = mode;
      if (nextSize !== undefined) chunkSize = nextSize;
      chunks = splitOpenUIStreamChunks(fullProgram, { mode: chunkMode, chunkSize });
      currentChunk = wasAtEnd ? chunks.length : Math.min(currentChunk, chunks.length);
      notify();
    },
    stepTo(idx) {
      currentChunk = Math.max(0, Math.min(Math.floor(idx), chunks.length));
      notify();
    },
    stepNext() {
      if (currentChunk < chunks.length) {
        currentChunk += 1;
        notify();
      }
    },
    stepPrev() {
      if (currentChunk > 0) {
        currentChunk -= 1;
        notify();
      }
    },
    jumpToEnd() {
      currentChunk = chunks.length;
      notify();
    },
    resetReplay() {
      currentChunk = 0;
      notify();
    },
    setParamOverride(name, value) {
      paramOverrides = { ...paramOverrides, [name]: value };
      notify();
    },
    clearParamOverrides() {
      paramOverrides = {};
      notify();
    },
    setMockQueryRows(resourceOrSourceId, rows) {
      mockQueries = { ...mockQueries, [resourceOrSourceId]: [...rows] };
      notify();
    },
    recordMockMutationCall(entry) {
      seq += 1;
      const item: OpenUIDevtoolsMutationLogEntry = {
        id: entry.id ?? `mut_${seq}`,
        timestamp: entry.timestamp ?? new Date().toISOString(),
        widgetId: entry.widgetId,
        resource: entry.resource,
        action: entry.action,
        payload: { ...entry.payload },
        status: entry.status,
      };
      mutationLog = [...mutationLog, item].slice(-100);
      notify();
    },
    clearMutationLog() {
      mutationLog = [];
      notify();
    },
    snapshot() {
      return buildSnapshot();
    },
    subscribe(listener) {
      listeners.add(listener);
      listener(buildSnapshot());
      return () => listeners.delete(listener);
    },
  };
}
