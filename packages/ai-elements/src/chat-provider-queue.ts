/**
 * Multi-Provider Failover & FIFO Queued Chat Request Orchestrator (`queueRequest`).
 *
 * Wraps `@svadmin/core` `ChatProvider` implementations with:
 * 1. Deterministic FIFO `enqueue` / `queueRequest` scheduling during active streaming;
 * 2. Granular `cancelActive`, `cancelQueued` (withdraw), `promoteQueued` (send-immediately),
 *    and `clearQueue` lifecycle controls;
 * 3. Pre-first-chunk multi-provider failover (`createFallbackChatProvider`) across primary
 *    and backup LLM gateways without duplicating partially streamed tokens.
 */

import type { ChatContext, ChatMessage, ChatMessagePart, ChatProvider } from '@svadmin/core';

export type ChatSendOptions = {
  readonly signal?: AbortSignal | undefined;
  readonly context?: ChatContext | undefined;
  readonly label?: string | undefined;
};

type ChatProviderStream = AsyncGenerator<ChatMessagePart | string, void, unknown>;

function isAsyncStream(
  response: ReturnType<ChatProvider['sendMessage']>,
): response is ChatProviderStream {
  return typeof Reflect.get(Object(response), Symbol.asyncIterator) === 'function';
}

function toNormalizedParts(parts: ChatMessagePart[] | string): ChatMessagePart[] {
  return typeof parts === 'string'
    ? [{ type: 'text', text: parts }]
    : parts.map((p) => (typeof p === 'string' ? { type: 'text', text: p } : p));
}

function deriveQueuePreviewLabel(messages: readonly ChatMessage[], explicit?: string): string {
  if (explicit && explicit.trim()) return explicit.trim();
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    const msg = messages[i];
    if (!msg) continue;
    const raw = (msg as unknown as { content?: unknown }).content;
    if (typeof raw === 'string' && raw.trim()) return raw.trim().slice(0, 80);
    if (Array.isArray(raw)) {
      const textPart = raw.find(
        (p) => p && typeof p === 'object' && typeof (p as { text?: unknown }).text === 'string',
      ) as { text: string } | undefined;
      if (textPart?.text.trim()) return textPart.text.trim().slice(0, 80);
    }
  }
  return 'Queued request';
}

export type QueuedChatStatus = 'idle' | 'streaming' | 'draining';

export interface QueuedChatPendingItem {
  readonly requestId: string;
  readonly label: string;
}

export interface QueuedChatSnapshot {
  readonly status: QueuedChatStatus;
  readonly activeRequestId: string | null;
  readonly queuedRequestIds: readonly string[];
  readonly queuedItems: readonly QueuedChatPendingItem[];
}

export interface PromoteQueuedOptions {
  /** When true (default), aborts the active streaming request so the promoted item starts immediately. */
  readonly interruptActive?: boolean;
}

export interface QueuedChatRequestHandle {
  readonly requestId: string;
  readonly result: Promise<readonly ChatMessagePart[]>;
  cancel(): void;
  promote(options?: PromoteQueuedOptions): boolean;
}

export interface CreateQueuedChatControllerOptions {
  readonly provider: ChatProvider;
  readonly maxQueueSize?: number;
  readonly onSnapshotChange?: (snapshot: QueuedChatSnapshot) => void;
  readonly onChunk?: (requestId: string, part: ChatMessagePart) => void;
}

export interface QueuedChatController {
  enqueue(messages: ChatMessage[], sendOptions?: ChatSendOptions): QueuedChatRequestHandle;
  /** Official `queueRequest` alias for queueing follow-up messages during active streaming. */
  queueRequest(messages: ChatMessage[], sendOptions?: ChatSendOptions): QueuedChatRequestHandle;
  getSnapshot(): QueuedChatSnapshot;
  cancelActive(): boolean;
  cancelQueued(requestId: string): boolean;
  /** Promotes a pending queued message to the head of the queue and optionally interrupts the active stream. */
  promoteQueued(requestId: string, options?: PromoteQueuedOptions): boolean;
  clearQueue(): number;
}

interface PendingQueueEntry {
  readonly requestId: string;
  readonly label: string;
  readonly messages: ChatMessage[];
  readonly context: ChatContext | undefined;
  readonly controller: AbortController;
  readonly resolve: (parts: readonly ChatMessagePart[]) => void;
  readonly reject: (err: unknown) => void;
}

export function createQueuedChatController(
  options: CreateQueuedChatControllerOptions,
): QueuedChatController {
  const maxQueueSize = Math.max(1, options.maxQueueSize ?? 16);
  const queue: PendingQueueEntry[] = [];
  let active: PendingQueueEntry | null = null;
  let seq = 0;

  const snapshot = (): QueuedChatSnapshot => ({
    status: active ? (queue.length > 0 ? 'draining' : 'streaming') : 'idle',
    activeRequestId: active?.requestId ?? null,
    queuedRequestIds: queue.map((q) => q.requestId),
    queuedItems: queue.map((q) => ({ requestId: q.requestId, label: q.label })),
  });

  const notify = (): void => {
    options.onSnapshotChange?.(snapshot());
  };

  const pump = async (): Promise<void> => {
    if (active || queue.length === 0) return;
    const next = queue.shift();
    if (!next) return;
    active = next;
    notify();

    try {
      const response = options.provider.sendMessage(next.messages, {
        signal: next.controller.signal,
        ...(next.context !== undefined ? { context: next.context } : {}),
      });
      const collected: ChatMessagePart[] = [];
      if (isAsyncStream(response)) {
        for await (const raw of response) {
          if (next.controller.signal.aborted) break;
          const part = typeof raw === 'string' ? ({ type: 'text', text: raw } as ChatMessagePart) : raw;
          collected.push(part);
          options.onChunk?.(next.requestId, part);
        }
      } else {
        const awaited = await response;
        if (!next.controller.signal.aborted) {
          const parts = toNormalizedParts(awaited);
          for (const part of parts) {
            collected.push(part);
            options.onChunk?.(next.requestId, part);
          }
        }
      }
      next.resolve(collected);
    } catch (err) {
      if (next.controller.signal.aborted) {
        next.resolve([]);
      } else {
        next.reject(err);
      }
    } finally {
      active = null;
      notify();
      if (queue.length > 0) {
        void pump();
      }
    }
  };

  function promoteQueued(requestId: string, promoteOptions?: PromoteQueuedOptions): boolean {
    const idx = queue.findIndex((q) => q.requestId === requestId);
    if (idx < 0) return false;
    if (idx > 0) {
      const [picked] = queue.splice(idx, 1);
      if (picked) queue.unshift(picked);
    }
    notify();
    if ((promoteOptions?.interruptActive ?? true) && active) {
      active.controller.abort();
    } else if (!active) {
      void pump();
    }
    return true;
  }

  function enqueue(messages: ChatMessage[], sendOptions?: ChatSendOptions): QueuedChatRequestHandle {
    if (queue.length >= maxQueueSize) {
      throw new Error(`Chat request queue limit (${maxQueueSize}) exceeded`);
    }
    seq += 1;
    const requestId = `chat-req-${seq}`;
    const controller = new AbortController();
    if (sendOptions?.signal) {
      if (sendOptions.signal.aborted) controller.abort();
      else sendOptions.signal.addEventListener('abort', () => controller.abort(), { once: true });
    }
    let resolveFn!: (parts: readonly ChatMessagePart[]) => void;
    let rejectFn!: (err: unknown) => void;
    const result = new Promise<readonly ChatMessagePart[]>((res, rej) => {
      resolveFn = res;
      rejectFn = rej;
    });
    const entry: PendingQueueEntry = {
      requestId,
      label: deriveQueuePreviewLabel(messages, sendOptions?.label),
      messages,
      context: sendOptions?.context,
      controller,
      resolve: resolveFn,
      reject: rejectFn,
    };
    queue.push(entry);
    notify();
    void pump();
    return {
      requestId,
      result,
      cancel() {
        if (active?.requestId === requestId) {
          controller.abort();
          return;
        }
        const idx = queue.findIndex((q) => q.requestId === requestId);
        if (idx >= 0) {
          const [removed] = queue.splice(idx, 1);
          removed?.controller.abort();
          removed?.resolve([]);
          notify();
        }
      },
      promote(promoteOpts?: PromoteQueuedOptions): boolean {
        return promoteQueued(requestId, promoteOpts);
      },
    };
  }

  return {
    enqueue,
    queueRequest: enqueue,
    getSnapshot: snapshot,
    cancelActive(): boolean {
      if (!active) return false;
      active.controller.abort();
      return true;
    },
    cancelQueued(requestId: string): boolean {
      const idx = queue.findIndex((q) => q.requestId === requestId);
      if (idx < 0) return false;
      const [removed] = queue.splice(idx, 1);
      removed?.controller.abort();
      removed?.resolve([]);
      notify();
      return true;
    },
    promoteQueued,
    clearQueue(): number {
      const count = queue.length;
      while (queue.length > 0) {
        const entry = queue.shift();
        entry?.controller.abort();
        entry?.resolve([]);
      }
      if (count > 0) notify();
      return count;
    },
  };
}

/**
 * Composes primary + backup `ChatProvider`s with safe pre-first-chunk failover:
 * if an upstream gateway fails before emitting any chunk (and before caller abort),
 * automatically retries on the next provider without duplicating partial output.
 */
export function createFallbackChatProvider(
  providers: readonly ChatProvider[],
  onFailover?: (failedIndex: number, error: unknown) => void,
): ChatProvider {
  if (providers.length === 0) {
    throw new Error('createFallbackChatProvider requires at least one ChatProvider');
  }
  return {
    sendMessage(messages: ChatMessage[], sendOptions?: ChatSendOptions): ChatProviderStream {
      async function* streamWithFailover(): ChatProviderStream {
        let lastError: unknown;
        const callOptions: { signal?: AbortSignal; context?: ChatContext } | undefined =
          sendOptions === undefined
            ? undefined
            : {
                ...(sendOptions.signal !== undefined ? { signal: sendOptions.signal } : {}),
                ...(sendOptions.context !== undefined ? { context: sendOptions.context } : {}),
              };
        for (let i = 0; i < providers.length; i += 1) {
          if (sendOptions?.signal?.aborted) return;
          const current = providers[i];
          if (!current) continue;
          let emittedAny = false;
          try {
            const res = current.sendMessage(messages, callOptions);
            if (isAsyncStream(res)) {
              for await (const chunk of res) {
                emittedAny = true;
                yield chunk;
              }
            } else {
              const awaited = await res;
              const parts = toNormalizedParts(awaited);
              for (const part of parts) {
                emittedAny = true;
                yield part;
              }
            }
            return;
          } catch (err) {
            lastError = err;
            if (emittedAny || sendOptions?.signal?.aborted || i === providers.length - 1) {
              throw err;
            }
            onFailover?.(i, err);
          }
        }
        throw lastError ?? new Error('All ChatProviders failed');
      }
      return streamWithFailover();
    },
  };
}
