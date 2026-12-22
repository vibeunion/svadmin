/**
 * Universal Enterprise Streaming Transport Controller (`createStreamRequest`)
 * (`@svadmin/ai-elements` — Horizon-7 `h7-9`).
 *
 * Hardens SSE / NDJSON / custom-transform LLM streaming against production edge failures:
 * 1. `connectTimeoutMs`: aborts stalled initial HTTP response handshakes;
 * 2. `streamIdleTimeoutMs`: per-chunk watchdog timer detecting silent mid-stream TCP stalls;
 * 3. `retryTimes` + `retryIntervalMs` exponential backoff with automatic `Last-Event-ID` header resume;
 * 4. Factory-only `createTransformStream: () => TransformStream` enforcement preventing locked
 *    `ReadableStream`/`WritableStream` crashes across reconnect attempts.
 */

export type StreamRequestTimeoutPhase = 'connect-timeout' | 'stream-idle-timeout';

export class StreamRequestTimeoutError extends Error {
  readonly phase: StreamRequestTimeoutPhase;
  readonly timeoutMs: number;

  constructor(phase: StreamRequestTimeoutPhase, timeoutMs: number) {
    super(`Stream request aborted due to ${phase} after ${timeoutMs}ms`);
    this.name = 'StreamRequestTimeoutError';
    this.phase = phase;
    this.timeoutMs = timeoutMs;
  }
}

export interface StreamSseFrame {
  readonly id?: string | undefined;
  readonly event?: string | undefined;
  readonly data: string;
}

export interface CreateStreamRequestOptions<TChunk = StreamSseFrame> {
  readonly url: string;
  readonly method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | undefined;
  readonly headers?: Readonly<Record<string, string>> | undefined;
  readonly body?: BodyInit | null | undefined;
  readonly fetchImpl?: typeof fetch | undefined;
  /** Maximum milliseconds allowed before HTTP response headers arrive (default `15_000`). */
  readonly connectTimeoutMs?: number | undefined;
  /** Maximum idle milliseconds allowed between consecutive stream chunks (default `30_000`). */
  readonly streamIdleTimeoutMs?: number | undefined;
  /** Maximum automatic reconnect attempts on transient network/idle failures (default `0`). */
  readonly retryTimes?: number | undefined;
  /** Base exponential backoff interval in milliseconds (`retryIntervalMs * 2^attempt`, default `300`). */
  readonly retryIntervalMs?: number | undefined;
  /** Initial `Last-Event-ID` cursor; automatically updated as SSE `id:` frames arrive. */
  readonly initialLastEventId?: string | undefined;
  /**
   * Factory creating a fresh `TransformStream<Uint8Array, TChunk>` per attempt.
   * Passing a fresh factory avoids reusing a locked `TransformStream` on retry.
   */
  readonly createTransformStream?: (() => TransformStream<Uint8Array, TChunk>) | undefined;
  readonly onChunk?: ((chunk: TChunk) => void) | undefined;
  readonly onRetry?: ((info: { readonly attempt: number; readonly error: unknown; readonly lastEventId?: string | undefined }) => void) | undefined;
  readonly signal?: AbortSignal | undefined;
}

export interface StreamRequestHandle<TChunk = StreamSseFrame> {
  readonly chunks: Promise<readonly TChunk[]>;
  abort(): void;
  getLastEventId(): string | undefined;
  getAttemptCount(): number;
}

/**
 * Default SSE (`text/event-stream`) frame `TransformStream` factory.
 */
export function createDefaultSseTransformStream(onEventId?: (id: string) => void): TransformStream<Uint8Array, StreamSseFrame> {
  const decoder = new TextDecoder();
  let buffer = '';

  const flushFrames = (rawBlock: string, controller: TransformStreamDefaultController<StreamSseFrame>): void => {
    const lines = rawBlock.split(/\r?\n/u);
    let id: string | undefined;
    let event: string | undefined;
    const dataLines: string[] = [];

    for (const line of lines) {
      if (!line || line.startsWith(':')) continue;
      if (line.startsWith('id:')) {
        id = line.slice(3).trim();
        if (id) onEventId?.(id);
      } else if (line.startsWith('event:')) {
        event = line.slice(6).trim();
      } else if (line.startsWith('data:')) {
        dataLines.push(line.slice(5).trimStart());
      } else {
        dataLines.push(line);
      }
    }

    if (dataLines.length === 0 && id === undefined && event === undefined) return;
    const joined = dataLines.join('\n');
    if (joined === '[DONE]') return;
    controller.enqueue({
      ...(id !== undefined ? { id } : {}),
      ...(event !== undefined ? { event } : {}),
      data: joined,
    });
  };

  return new TransformStream<Uint8Array, StreamSseFrame>({
    transform(chunk, controller) {
      buffer += decoder.decode(chunk, { stream: true });
      const parts = buffer.split(/\r?\n\r?\n/u);
      buffer = parts.pop() ?? '';
      for (const block of parts) {
        if (block.trim().length > 0) flushFrames(block, controller);
      }
    },
    flush(controller) {
      buffer += decoder.decode();
      if (buffer.trim().length > 0) flushFrames(buffer, controller);
      buffer = '';
    },
  });
}

export function createStreamRequest<TChunk = StreamSseFrame>(
  options: CreateStreamRequestOptions<TChunk>,
): StreamRequestHandle<TChunk> {
  const fetchFn = options.fetchImpl ?? globalThis.fetch;
  if (typeof fetchFn !== 'function') {
    throw new Error('No fetch implementation available for createStreamRequest');
  }
  if (options.createTransformStream !== undefined && typeof options.createTransformStream !== 'function') {
    throw new TypeError(
      'createTransformStream must be a factory function () => new TransformStream(), not a pre-instantiated TransformStream',
    );
  }

  const connectTimeoutMs = Math.max(10, options.connectTimeoutMs ?? 15_000);
  const streamIdleTimeoutMs = Math.max(10, options.streamIdleTimeoutMs ?? 30_000);
  const maxRetries = Math.max(0, options.retryTimes ?? 0);
  const retryIntervalMs = Math.max(1, options.retryIntervalMs ?? 300);

  let userAborted = false;
  let activeAttemptController: AbortController | null = null;
  let lastEventId = options.initialLastEventId;
  let attemptCount = 0;

  if (options.signal) {
    if (options.signal.aborted) userAborted = true;
    else {
      options.signal.addEventListener(
        'abort',
        () => {
          userAborted = true;
          activeAttemptController?.abort(options.signal?.reason);
        },
        { once: true },
      );
    }
  }

  const seenTransforms = new WeakSet<object>();

  async function executeSingleAttempt(): Promise<TChunk[]> {
    attemptCount += 1;
    const attemptAbort = new AbortController();
    activeAttemptController = attemptAbort;

    let timeoutReason: StreamRequestTimeoutError | null = null;
    let connectTimer: ReturnType<typeof setTimeout> | null = setTimeout(() => {
      timeoutReason = new StreamRequestTimeoutError('connect-timeout', connectTimeoutMs);
      attemptAbort.abort(timeoutReason);
    }, connectTimeoutMs);

    let idleTimer: ReturnType<typeof setTimeout> | null = null;
    const resetIdleWatchdog = (): void => {
      if (idleTimer !== null) clearTimeout(idleTimer);
      idleTimer = setTimeout(() => {
        timeoutReason = new StreamRequestTimeoutError('stream-idle-timeout', streamIdleTimeoutMs);
        attemptAbort.abort(timeoutReason);
      }, streamIdleTimeoutMs);
    };

    const clearAllTimers = (): void => {
      if (connectTimer !== null) {
        clearTimeout(connectTimer);
        connectTimer = null;
      }
      if (idleTimer !== null) {
        clearTimeout(idleTimer);
        idleTimer = null;
      }
    };

    try {
      const reqHeaders: Record<string, string> = {
        Accept: 'text/event-stream, application/x-ndjson, application/json',
        ...options.headers,
      };
      if (lastEventId) {
        reqHeaders['Last-Event-ID'] = lastEventId;
      }

      const response = await fetchFn(options.url, {
        method: options.method ?? (options.body ? 'POST' : 'GET'),
        headers: reqHeaders,
        ...(options.body !== undefined ? { body: options.body } : {}),
        signal: attemptAbort.signal,
      });

      if (connectTimer !== null) {
        clearTimeout(connectTimer);
        connectTimer = null;
      }

      if (!response.ok) {
        throw new Error(`Stream HTTP error ${response.status}`);
      }
      if (!response.body) {
        return [];
      }

      const transform = options.createTransformStream
        ? options.createTransformStream()
        : (createDefaultSseTransformStream((id) => {
            lastEventId = id;
          }) as unknown as TransformStream<Uint8Array, TChunk>);

      if (
        seenTransforms.has(transform) ||
        transform.readable.locked ||
        transform.writable.locked
      ) {
        throw new TypeError(
          'TransformStream instance is locked or reused across retries; createTransformStream must return a new TransformStream() on each call',
        );
      }
      seenTransforms.add(transform);

      const transformedStream = response.body.pipeThrough(transform, { signal: attemptAbort.signal });
      const reader = transformedStream.getReader();
      const attemptChunks: TChunk[] = [];
      resetIdleWatchdog();

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        resetIdleWatchdog();
        if (
          value &&
          typeof value === 'object' &&
          'id' in value &&
          typeof (value as { id?: unknown }).id === 'string' &&
          (value as { id: string }).id.length > 0
        ) {
          lastEventId = (value as { id: string }).id;
        }
        attemptChunks.push(value);
        options.onChunk?.(value);
      }

      return attemptChunks;
    } catch (err) {
      if (timeoutReason) throw timeoutReason;
      throw err;
    } finally {
      clearAllTimers();
      activeAttemptController = null;
    }
  }

  const chunksPromise = (async (): Promise<readonly TChunk[]> => {
    const allChunks: TChunk[] = [];
    let retriesUsed = 0;

    while (true) {
      if (userAborted) {
        throw new DOMException('Stream request aborted by caller', 'AbortError');
      }
      try {
        const batch = await executeSingleAttempt();
        allChunks.push(...batch);
        return allChunks;
      } catch (err) {
        if (userAborted || err instanceof TypeError) {
          throw err;
        }
        if (retriesUsed >= maxRetries) {
          throw err;
        }
        const delay = retryIntervalMs * 2 ** retriesUsed;
        retriesUsed += 1;
        options.onRetry?.({ attempt: retriesUsed, error: err, lastEventId });
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }
  })();

  return {
    chunks: chunksPromise,
    abort() {
      userAborted = true;
      activeAttemptController?.abort();
    },
    getLastEventId: () => lastEventId,
    getAttemptCount: () => attemptCount,
  };
}
