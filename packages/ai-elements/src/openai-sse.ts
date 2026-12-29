import type {
  AdminTool,
  AgentEvent,
  AgentProvider,
  ApprovalResponseOptions,
  ChatContext,
  ChatMessage,
} from '@svadmin/core';
import { createParser, type ParseError } from 'eventsource-parser';
import type { ChatUsageTelemetry } from './chat-input-triggers.js';

/**
 * 标准 OpenAI Chat Completions / 兼容推理网关（vLLM / LiteLLM / DeepSeek / 企业私有网关）
 * SSE（`text/event-stream`）流式解析与 `AgentProvider` 适配器。
 *
 * 原生支持：
 * - `choices[0].delta.content` 增量文本流
 * - `choices[0].delta.reasoning_content` / `delta.reasoning` 深度思考流与自动收尾
 * - 多并发 `choices[0].delta.tool_calls[index]` 分片 JSON 参数重组与深层原型污染净化
 * - `usage`（Token 消耗）+ 首字延迟（TTFT）遥测上报
 * - 可配置 `429 / 502 / 503 / 504` 首字节前指数退避重试与 `AbortSignal` 取消
 */

export interface OpenAiToolCallDelta {
  readonly index?: number;
  readonly id?: string;
  readonly type?: 'function';
  readonly function?: {
    readonly name?: string;
    readonly arguments?: string;
  };
}

export interface OpenAiChoiceDelta {
  readonly role?: 'assistant' | 'system' | 'user' | 'tool';
  readonly content?: string | null;
  readonly reasoning_content?: string | null;
  readonly reasoning?: string | null;
  readonly tool_calls?: readonly OpenAiToolCallDelta[];
}

export interface OpenAiChatCompletionChunk {
  readonly id?: string;
  readonly model?: string;
  readonly choices?: readonly {
    readonly index?: number;
    readonly delta?: OpenAiChoiceDelta;
    readonly finish_reason?: string | null;
  }[];
  readonly usage?: {
    readonly prompt_tokens?: number;
    readonly completion_tokens?: number;
    readonly total_tokens?: number;
  } | null;
  readonly error?: {
    readonly message?: string;
    readonly code?: string | number;
  };
}

const MAX_OPENAI_SSE_BUFFER_CHARS = 262_144;
const MAX_OPENAI_TOOL_ARGS_CHARS = 131_072;
const MAX_SANITIZE_JSON_DEPTH = 64;
const UNSAFE_KEYS = new Set(['__proto__', 'prototype', 'constructor']);
const RETRYABLE_HTTP_STATUSES = new Set([429, 502, 503, 504]);

function sanitizeJsonValueDeep(value: unknown, depth: number): unknown {
  if (depth > MAX_SANITIZE_JSON_DEPTH) {
    throw new Error('OpenAI tool_calls arguments exceeded maximum JSON nesting depth');
  }
  if (value === null || typeof value !== 'object') {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((entry) => sanitizeJsonValueDeep(entry, depth + 1));
  }
  const clean: Record<string, unknown> = {};
  for (const [key, entry] of Object.entries(value as Record<string, unknown>)) {
    if (!UNSAFE_KEYS.has(key)) {
      clean[key] = sanitizeJsonValueDeep(entry, depth + 1);
    }
  }
  return clean;
}

/**
 * 递归剥离任意嵌套层级中的 `__proto__`、`constructor`、`prototype` 危险键，防止深层工具参数原型污染。
 */
export function sanitizeJsonRecord(raw: unknown): Record<string, unknown> {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new Error('OpenAI tool_calls arguments must decode to a JSON object');
  }
  return sanitizeJsonValueDeep(raw, 0) as Record<string, unknown>;
}

async function* normalizeByteOrTextStream(
  stream: AsyncIterable<string | Uint8Array> | ReadableStream<Uint8Array | string>,
  signal?: AbortSignal,
): AsyncGenerator<string, void, unknown> {
  const decoder = new TextDecoder();
  if (Symbol.asyncIterator in stream) {
    for await (const chunk of stream as AsyncIterable<string | Uint8Array>) {
      if (signal?.aborted) return;
      yield typeof chunk === 'string' ? chunk : decoder.decode(chunk, { stream: true });
    }
    const tail = decoder.decode();
    if (tail) yield tail;
    return;
  }
  const reader = (stream as ReadableStream<Uint8Array | string>).getReader();
  try {
    for (;;) {
      if (signal?.aborted) return;
      const { done, value } = await reader.read();
      if (done) break;
      if (value !== undefined) {
        yield typeof value === 'string' ? value : decoder.decode(value, { stream: true });
      }
    }
    const tail = decoder.decode();
    if (tail) yield tail;
  } finally {
    reader.releaseLock();
  }
}

/**
 * 使用标准 WHATWG `eventsource-parser` 解析 OpenAI `data: {...}` / `data: [DONE]` SSE 流，
 * 完整兼容 `\n`、`\r` 及跨分片 `\r\n` 边界。
 */
export async function* parseOpenAiSseStream(
  stream: AsyncIterable<string | Uint8Array> | ReadableStream<Uint8Array | string>,
  options: { readonly signal?: AbortSignal } = {},
): AsyncGenerator<OpenAiChatCompletionChunk, void, unknown> {
  const pendingChunks: OpenAiChatCompletionChunk[] = [];
  let doneMarker = false;
  let fatalError: Error | null = null;

  const parser = createParser({
    maxBufferSize: MAX_OPENAI_SSE_BUFFER_CHARS,
    onEvent(event) {
      if (doneMarker || fatalError) return;
      const payload = event.data.trim();
      if (!payload) return;
      if (payload === '[DONE]') {
        doneMarker = true;
        return;
      }
      try {
        const parsed: unknown = JSON.parse(payload);
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          fatalError = new Error('Invalid OpenAI SSE JSON chunk');
          return;
        }
        pendingChunks.push(parsed as OpenAiChatCompletionChunk);
      } catch (err) {
        fatalError = err instanceof Error ? err : new Error(String(err));
      }
    },
    onError(err: ParseError) {
      if (err.type === 'max-buffer-size-exceeded') {
        fatalError = new Error('OpenAI SSE frame exceeded maximum buffer limit');
      }
    },
  });

  for await (const textPart of normalizeByteOrTextStream(stream, options.signal)) {
    if (options.signal?.aborted) return;
    parser.feed(textPart);
    if (fatalError) throw fatalError;
    while (pendingChunks.length > 0) {
      const next = pendingChunks.shift();
      if (next) yield next;
    }
    if (doneMarker) return;
  }

  if (!doneMarker && !options.signal?.aborted) {
    // 冲刷流末尾未附带结尾空行的最后一帧 data: 事件
    parser.feed('\n\n');
    if (fatalError) throw fatalError;
    while (pendingChunks.length > 0) {
      const next = pendingChunks.shift();
      if (next) yield next;
    }
  }
}

export interface OpenAiStreamConversionOptions {
  readonly signal?: AbortSignal;
  readonly startedAtMs?: number;
  readonly now?: () => number;
  readonly onUsage?: (telemetry: ChatUsageTelemetry) => void;
}

/**
 * 将 OpenAI Chat Completion 分片流转换为 `@svadmin/core` 的 `AgentEvent` 序列，
 * 自动完成多索引 `delta.tool_calls` 分片拼接、思考流收尾与首字延迟（TTFT）/Token 统计。
 */
export async function* openAiChunksToAgentEvents(
  chunks: AsyncIterable<OpenAiChatCompletionChunk> | Iterable<OpenAiChatCompletionChunk>,
  options: OpenAiStreamConversionOptions = {},
): AsyncGenerator<AgentEvent, void, unknown> {
  const nowFn = options.now ?? (() => Date.now());
  const startedAt = options.startedAtMs ?? nowFn();
  let firstTokenAt: number | undefined;
  let activeModel: string | undefined;
  let reasoningOpen = false;
  const toolBuffers = new Map<number, { id: string; name: string; argsText: string }>();

  function recordFirstToken(): void {
    if (firstTokenAt === undefined) {
      firstTokenAt = Math.max(0, nowFn() - startedAt);
    }
  }

  function* flushCompletedToolCalls(): Generator<AgentEvent, void, unknown> {
    const sortedIndices = [...toolBuffers.keys()].sort((a, b) => a - b);
    toolBuffers.clear();
    for (const idx of sortedIndices) {
      const entry = sortedIndices.length > 0 ? pendingLookup.get(idx) : undefined;
      if (!entry) continue;
      pendingLookup.delete(idx);
      const rawArgs = entry.argsText.trim();
      const parsedArgs = rawArgs.length === 0 ? {} : sanitizeJsonRecord(JSON.parse(rawArgs));
      yield {
        type: 'tool_call',
        tool: entry.name || `tool_${idx}`,
        args: parsedArgs,
        callId: entry.id || `call_${idx}`,
      };
    }
  }

  const pendingLookup = new Map<number, { id: string; name: string; argsText: string }>();

  for await (const chunk of chunks) {
    if (options.signal?.aborted) return;

    if (chunk.error?.message) {
      const codePrefix = chunk.error.code !== undefined ? `[${String(chunk.error.code)}] ` : '';
      throw new Error(`${codePrefix}${chunk.error.message}`);
    }
    if (chunk.model) activeModel = chunk.model;

    for (const choice of chunk.choices ?? []) {
      const delta = choice.delta;
      if (delta) {
        const reasoningDelta = delta.reasoning_content ?? delta.reasoning;
        if (typeof reasoningDelta === 'string' && reasoningDelta.length > 0) {
          recordFirstToken();
          reasoningOpen = true;
          yield { type: 'reasoning', content: reasoningDelta, streaming: true };
        }

        if (typeof delta.content === 'string' && delta.content.length > 0) {
          recordFirstToken();
          if (reasoningOpen) {
            reasoningOpen = false;
            yield { type: 'reasoning', content: '', streaming: false };
          }
          yield { type: 'text', content: delta.content };
        }

        if (Array.isArray(delta.tool_calls)) {
          recordFirstToken();
          if (reasoningOpen) {
            reasoningOpen = false;
            yield { type: 'reasoning', content: '', streaming: false };
          }
          for (const tc of delta.tool_calls) {
            const idx = tc.index ?? 0;
            let buf = pendingLookup.get(idx);
            if (!buf) {
              buf = { id: tc.id ?? `call_${idx}`, name: tc.function?.name ?? '', argsText: '' };
              pendingLookup.set(idx, buf);
              toolBuffers.set(idx, buf);
            } else {
              if (tc.id) buf.id = tc.id;
              if (tc.function?.name) buf.name += tc.function.name;
            }
            if (tc.function?.arguments) {
              if (buf.argsText.length + tc.function.arguments.length > MAX_OPENAI_TOOL_ARGS_CHARS) {
                throw new Error(`OpenAI tool_calls arguments exceeded limit for "${buf.name}"`);
              }
              buf.argsText += tc.function.arguments;
            }
          }
        }
      }

      if (choice.finish_reason === 'tool_calls' && toolBuffers.size > 0) {
        yield* flushCompletedToolCalls();
      }
    }

    if (chunk.usage && options.onUsage) {
      const telemetry: ChatUsageTelemetry = {
        ...(chunk.usage.prompt_tokens !== undefined ? { promptTokens: chunk.usage.prompt_tokens } : {}),
        ...(chunk.usage.completion_tokens !== undefined ? { completionTokens: chunk.usage.completion_tokens } : {}),
        ...(chunk.usage.total_tokens !== undefined ? { totalTokens: chunk.usage.total_tokens } : {}),
        ...(firstTokenAt !== undefined ? { latencyMs: firstTokenAt } : {}),
        ...(activeModel !== undefined ? { model: activeModel } : {}),
      };
      options.onUsage(telemetry);
    }
  }

  if (reasoningOpen) {
    yield { type: 'reasoning', content: '', streaming: false };
  }
  if (toolBuffers.size > 0) {
    yield* flushCompletedToolCalls();
  }
  if (!options.signal?.aborted) {
    yield { type: 'done' };
  }
}

export interface CreateOpenAiAgentProviderOptions {
  /** 标准 `/v1/chat/completions` 兼容端点（提供 `openStream` 时可省略）。 */
  readonly endpoint?: string;
  readonly model?: string;
  readonly apiKey?: string | (() => string | Promise<string>);
  readonly headers?: Readonly<Record<string, string>>;
  readonly fetchImpl?: typeof fetch;
  /** 首字节到达前对 `429 / 502 / 503 / 504` 的最大重试次数（默认 `2`）。 */
  readonly maxRetries?: number;
  readonly initialRetryDelayMs?: number;
  /** 可选自定义流打开器（用于服务端代理、WebWorker 或单元测试）。 */
  readonly openStream?: (params: {
    readonly messages: readonly ChatMessage[];
    readonly context?: ChatContext;
    readonly signal?: AbortSignal;
  }) =>
    | AsyncIterable<string | Uint8Array>
    | ReadableStream<Uint8Array | string>
    | Promise<AsyncIterable<string | Uint8Array> | ReadableStream<Uint8Array | string>>;
  readonly tools?: AdminTool[];
  readonly onUsage?: (telemetry: ChatUsageTelemetry) => void;
  readonly onApproveToolCall?: (
    id: string,
    approved: boolean,
    options: ApprovalResponseOptions,
  ) => void | Promise<void>;
}

function serializeChatMessagesForOpenAi(
  messages: readonly ChatMessage[],
): readonly Record<string, unknown>[] {
  return messages.map((msg) => {
    const fallbackContent: unknown = Reflect.get(msg, 'content');
    const textContent = Array.isArray(msg.parts)
      ? msg.parts
          .filter((p): p is Extract<typeof p, { type: 'text' }> => p.type === 'text')
          .map((p) => p.text)
          .join('\n')
      : typeof fallbackContent === 'string'
        ? fallbackContent
        : '';
    return {
      role: msg.role,
      content: textContent,
    };
  });
}

async function sleepWithAbort(ms: number, signal?: AbortSignal): Promise<void> {
  if (ms <= 0 || signal?.aborted) return;
  await new Promise<void>((resolve, reject) => {
    const timer = setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(new DOMException('Aborted', 'AbortError'));
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

/**
 * 构建开箱即用的 OpenAI 兼容流式 `AgentProvider`。
 */
export function createOpenAiAgentProvider(options: CreateOpenAiAgentProviderOptions): AgentProvider {
  const fetchFn = options.fetchImpl ?? globalThis.fetch;
  const maxRetries = Math.max(0, Math.min(5, Math.trunc(options.maxRetries ?? 2)));
  const baseDelay = Math.max(20, Math.trunc(options.initialRetryDelayMs ?? 250));

  async function openHttpSseStream(
    messages: readonly ChatMessage[],
    signal?: AbortSignal,
  ): Promise<ReadableStream<Uint8Array>> {
    if (!options.endpoint) {
      throw new Error('createOpenAiAgentProvider requires either `endpoint` or `openStream`');
    }
    const resolvedKey =
      typeof options.apiKey === 'function' ? await options.apiKey() : options.apiKey;
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      Accept: 'text/event-stream',
      ...(options.headers ?? {}),
      ...(resolvedKey ? { Authorization: `Bearer ${resolvedKey}` } : {}),
    };
    const toolDefs = options.tools?.map((tool) => ({
      type: 'function',
      function: {
        name: tool.name,
        description: tool.description,
        parameters: tool.parameters,
      },
    }));
    const body = JSON.stringify({
      ...(options.model ? { model: options.model } : {}),
      stream: true,
      stream_options: { include_usage: true },
      messages: serializeChatMessagesForOpenAi(messages),
      ...(toolDefs && toolDefs.length > 0 ? { tools: toolDefs } : {}),
    });

    let attempt = 0;
    for (;;) {
      const response = await fetchFn(options.endpoint, {
        method: 'POST',
        headers,
        body,
        ...(signal ? { signal } : {}),
      });
      if (response.ok && response.body) {
        return response.body;
      }
      if (!response.ok && attempt < maxRetries && RETRYABLE_HTTP_STATUSES.has(response.status)) {
        attempt += 1;
        await sleepWithAbort(baseDelay * 2 ** (attempt - 1), signal);
        continue;
      }
      throw new Error(`OpenAI SSE endpoint responded with HTTP ${response.status}`);
    }
  }

  return {
    ...(options.tools ? { tools: options.tools } : {}),
    async *chat(messages, chatOptions) {
      const startedAtMs = Date.now();
      const rawStream = options.openStream
        ? await options.openStream({
            messages,
            ...(chatOptions?.context !== undefined ? { context: chatOptions.context } : {}),
            ...(chatOptions?.signal !== undefined ? { signal: chatOptions.signal } : {}),
          })
        : await openHttpSseStream(messages, chatOptions?.signal);
      const chunks = parseOpenAiSseStream(rawStream, {
        ...(chatOptions?.signal !== undefined ? { signal: chatOptions.signal } : {}),
      });
      yield* openAiChunksToAgentEvents(chunks, {
        startedAtMs,
        ...(chatOptions?.signal !== undefined ? { signal: chatOptions.signal } : {}),
        ...(options.onUsage !== undefined ? { onUsage: options.onUsage } : {}),
      });
    },
    ...(options.onApproveToolCall
      ? (() => {
          const handler = options.onApproveToolCall;
          return {
            approveToolCall(id: string, approved: boolean, approvalOpts: ApprovalResponseOptions) {
              return handler(id, approved, approvalOpts);
            },
          };
        })()
      : {}),
  };
}
