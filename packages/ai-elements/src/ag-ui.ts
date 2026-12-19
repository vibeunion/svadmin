import type {
  AdminTool,
  AgentEvent,
  AgentProvider,
  ApprovalResponseOptions,
  ChatContext,
  ChatMessage,
  ChatSource,
  ToolResult,
} from '@svadmin/core';

/**
 * 标准 AG-UI（Agent-User Interaction Protocol）事件流双向适配器。
 *
 * 将行业通用的 AG-UI 事件帧（SSE / JSON Lines / AsyncIterable）与 `@svadmin/core`
 * 的 `AgentEvent` / `AgentProvider` 互转，零第三方运行时依赖，且绝不直接发起不受控 fetch。
 */
export type AgUiEventType =
  | 'RUN_STARTED'
  | 'RUN_FINISHED'
  | 'RUN_ERROR'
  | 'STEP_STARTED'
  | 'STEP_FINISHED'
  | 'TEXT_MESSAGE_START'
  | 'TEXT_MESSAGE_CONTENT'
  | 'TEXT_MESSAGE_END'
  | 'REASONING_MESSAGE_START'
  | 'REASONING_MESSAGE_CONTENT'
  | 'REASONING_MESSAGE_END'
  | 'TOOL_CALL_START'
  | 'TOOL_CALL_ARGS'
  | 'TOOL_CALL_END'
  | 'TOOL_CALL_RESULT'
  | 'STATE_SNAPSHOT'
  | 'STATE_DELTA'
  | 'CUSTOM';

export type AgUiEvent =
  | { readonly type: 'RUN_STARTED'; readonly threadId?: string; readonly runId?: string }
  | { readonly type: 'RUN_FINISHED'; readonly threadId?: string; readonly runId?: string }
  | { readonly type: 'RUN_ERROR'; readonly message: string; readonly code?: string }
  | { readonly type: 'STEP_STARTED'; readonly stepName: string; readonly stepId?: string }
  | { readonly type: 'STEP_FINISHED'; readonly stepName: string; readonly stepId?: string; readonly error?: string }
  | { readonly type: 'TEXT_MESSAGE_START'; readonly messageId: string; readonly role?: 'assistant' }
  | { readonly type: 'TEXT_MESSAGE_CONTENT'; readonly messageId?: string; readonly delta: string }
  | { readonly type: 'TEXT_MESSAGE_END'; readonly messageId: string }
  | { readonly type: 'REASONING_MESSAGE_START'; readonly messageId?: string }
  | { readonly type: 'REASONING_MESSAGE_CONTENT'; readonly messageId?: string; readonly delta: string }
  | { readonly type: 'REASONING_MESSAGE_END'; readonly messageId?: string }
  | {
    readonly type: 'TOOL_CALL_START';
    readonly toolCallId: string;
    readonly toolCallName: string;
    readonly parentMessageId?: string;
  }
  | { readonly type: 'TOOL_CALL_ARGS'; readonly toolCallId: string; readonly delta: string }
  | { readonly type: 'TOOL_CALL_END'; readonly toolCallId: string }
  | {
    readonly type: 'TOOL_CALL_RESULT';
    readonly toolCallId: string;
    readonly toolCallName?: string;
    readonly content: string | Record<string, unknown>;
    readonly isError?: boolean;
  }
  | { readonly type: 'STATE_SNAPSHOT'; readonly snapshot: Record<string, unknown> }
  | { readonly type: 'STATE_DELTA'; readonly delta: readonly Record<string, unknown>[] }
  | { readonly type: 'CUSTOM'; readonly name: string; readonly value: unknown };

export interface AgUiStreamObserver {
  readonly onStepStarted?: (step: { readonly stepName: string; readonly stepId?: string }) => void;
  readonly onStepFinished?: (step: { readonly stepName: string; readonly stepId?: string; readonly error?: string }) => void;
  readonly onStateSnapshot?: (snapshot: Record<string, unknown>) => void;
  readonly onStateDelta?: (delta: readonly Record<string, unknown>[]) => void;
  readonly onRunError?: (error: { readonly message: string; readonly code?: string }) => void;
  readonly onCustomEvent?: (name: string, value: unknown) => void;
}

const MAX_TOOL_ARGS_CHARS = 131_072;
const MAX_SSE_LINE_CHARS = 262_144;
const UNSAFE_OBJECT_KEYS = new Set(['__proto__', 'prototype', 'constructor']);

function sanitizeRecord(input: unknown): Record<string, unknown> {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new Error('AG-UI payload must decode to a plain JSON object');
  }
  const copy: Record<string, unknown> = {};
  for (const [key, val] of Object.entries(input as Record<string, unknown>)) {
    if (UNSAFE_OBJECT_KEYS.has(key)) continue;
    copy[key] = val;
  }
  return copy;
}

/**
 * 解析标准 Server-Sent Events (`data: {...}\n\n`) 字节流或文本流为强类型 `AgUiEvent` 异步序列。
 */
export async function* parseAgUiSseStream(
  stream: AsyncIterable<string | Uint8Array> | ReadableStream<Uint8Array | string>,
  options: { readonly signal?: AbortSignal } = {},
): AsyncGenerator<AgUiEvent, void, unknown> {
  const decoder = new TextDecoder();
  let buffer = '';
  let dataLines: string[] = [];

  async function* toAsyncIterable(): AsyncGenerator<string, void, unknown> {
    if (Symbol.asyncIterator in stream) {
      for await (const chunk of stream as AsyncIterable<string | Uint8Array>) {
        if (options.signal?.aborted) return;
        yield typeof chunk === 'string' ? chunk : decoder.decode(chunk, { stream: true });
      }
      const tail = decoder.decode();
      if (tail) yield tail;
      return;
    }
    const reader = (stream as ReadableStream<Uint8Array | string>).getReader();
    try {
      for (;;) {
        if (options.signal?.aborted) return;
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

  function flushFrame(): AgUiEvent | null {
    if (dataLines.length === 0) return null;
    const joined = dataLines.join('\n').trim();
    dataLines = [];
    if (!joined || joined === '[DONE]') return null;
    const parsed: unknown = JSON.parse(joined);
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed) || typeof (parsed as { type?: unknown }).type !== 'string') {
      throw new Error('Invalid AG-UI SSE event payload');
    }
    return parsed as AgUiEvent;
  }

  for await (const textChunk of toAsyncIterable()) {
    if (options.signal?.aborted) return;
    buffer += textChunk;
    if (buffer.length > MAX_SSE_LINE_CHARS) {
      throw new Error('AG-UI SSE buffer exceeded maximum frame length');
    }
    let newlineIndex = buffer.indexOf('\n');
    while (newlineIndex !== -1) {
      const rawLine = buffer.slice(0, newlineIndex).replace(/\r$/u, '');
      buffer = buffer.slice(newlineIndex + 1);
      if (rawLine === '') {
        const event = flushFrame();
        if (event) yield event;
      } else if (rawLine.startsWith('data:')) {
        dataLines.push(rawLine.slice(5).replace(/^ /u, ''));
      }
      newlineIndex = buffer.indexOf('\n');
    }
  }

  if (buffer.trim().length > 0) {
    const trailing = buffer.replace(/\r$/u, '');
    if (trailing.startsWith('data:')) {
      dataLines.push(trailing.slice(5).replace(/^ /u, ''));
    }
  }
  const finalEvent = flushFrame();
  if (finalEvent) yield finalEvent;
}

/**
 * 将 `AgUiEvent` 流式帧聚合并转换为 `@svadmin/core` 的标准 `AgentEvent` 序列。
 */
export async function* agUiEventsToAgentEvents(
  events: AsyncIterable<AgUiEvent> | Iterable<AgUiEvent>,
  options: { readonly signal?: AbortSignal; readonly observer?: AgUiStreamObserver } = {},
): AsyncGenerator<AgentEvent, void, unknown> {
  const pendingTools = new Map<string, { name: string; argsText: string }>();
  const toolNamesById = new Map<string, string>();
  let finished = false;

  for await (const event of events) {
    if (options.signal?.aborted) return;

    switch (event.type) {
      case 'TEXT_MESSAGE_CONTENT': {
        if (event.delta) {
          yield { type: 'text', content: event.delta };
        }
        break;
      }
      case 'REASONING_MESSAGE_CONTENT': {
        if (event.delta) {
          yield { type: 'reasoning', content: event.delta, streaming: true };
        }
        break;
      }
      case 'REASONING_MESSAGE_END': {
        yield { type: 'reasoning', content: '', streaming: false };
        break;
      }
      case 'TOOL_CALL_START': {
        pendingTools.set(event.toolCallId, { name: event.toolCallName, argsText: '' });
        toolNamesById.set(event.toolCallId, event.toolCallName);
        break;
      }
      case 'TOOL_CALL_ARGS': {
        const active = pendingTools.get(event.toolCallId);
        if (!active) {
          throw new Error(`Received TOOL_CALL_ARGS for unknown toolCallId "${event.toolCallId}"`);
        }
        if (active.argsText.length + event.delta.length > MAX_TOOL_ARGS_CHARS) {
          throw new Error(`Tool call arguments exceeded maximum size for "${active.name}"`);
        }
        active.argsText += event.delta;
        break;
      }
      case 'TOOL_CALL_END': {
        const active = pendingTools.get(event.toolCallId);
        if (!active) {
          throw new Error(`Received TOOL_CALL_END for unknown toolCallId "${event.toolCallId}"`);
        }
        pendingTools.delete(event.toolCallId);
        const trimmed = active.argsText.trim();
        const parsedArgs = trimmed.length === 0 ? {} : sanitizeRecord(JSON.parse(trimmed));
        yield {
          type: 'tool_call',
          tool: active.name,
          args: parsedArgs,
          callId: event.toolCallId,
        };
        break;
      }
      case 'TOOL_CALL_RESULT': {
        const toolName = event.toolCallName ?? toolNamesById.get(event.toolCallId) ?? 'unknown_tool';
        let data: unknown = event.content;
        if (typeof event.content === 'string') {
          try {
            data = JSON.parse(event.content);
          } catch {
            data = event.content;
          }
        }
        const toolResult: ToolResult = event.isError
          ? { success: false, error: typeof event.content === 'string' ? event.content : JSON.stringify(event.content) }
          : { success: true, data };
        yield {
          type: 'tool_result',
          tool: toolName,
          result: toolResult,
          callId: event.toolCallId,
        };
        break;
      }
      case 'STEP_STARTED': {
        options.observer?.onStepStarted?.({
          stepName: event.stepName,
          ...(event.stepId === undefined ? {} : { stepId: event.stepId }),
        });
        break;
      }
      case 'STEP_FINISHED': {
        options.observer?.onStepFinished?.({
          stepName: event.stepName,
          ...(event.stepId === undefined ? {} : { stepId: event.stepId }),
          ...(event.error === undefined ? {} : { error: event.error }),
        });
        break;
      }
      case 'STATE_SNAPSHOT': {
        options.observer?.onStateSnapshot?.(sanitizeRecord(event.snapshot));
        break;
      }
      case 'STATE_DELTA': {
        options.observer?.onStateDelta?.(event.delta);
        break;
      }
      case 'CUSTOM': {
        options.observer?.onCustomEvent?.(event.name, event.value);
        if (event.name === 'svadmin:component' && event.value && typeof event.value === 'object') {
          const payload = event.value as { name?: unknown; props?: unknown };
          if (typeof payload.name === 'string') {
            yield {
              type: 'component',
              name: payload.name,
              props: payload.props ? sanitizeRecord(payload.props) : {},
            };
          }
        } else if (event.name === 'svadmin:approval_request' && event.value && typeof event.value === 'object') {
          const payload = event.value as { id?: unknown; tool?: unknown; args?: unknown; description?: unknown };
          if (typeof payload.id === 'string' && typeof payload.tool === 'string') {
            yield {
              type: 'approval_request',
              id: payload.id,
              tool: payload.tool,
              args: payload.args ? sanitizeRecord(payload.args) : {},
              description: typeof payload.description === 'string' ? payload.description : payload.tool,
            };
          }
        } else if (event.name === 'svadmin:source' && event.value && typeof event.value === 'object') {
          const payload = event.value as { title?: unknown; url?: unknown; id?: unknown; quote?: unknown; description?: unknown };
          if (typeof payload.title === 'string') {
            const source: ChatSource = {
              title: payload.title,
              ...(typeof payload.id === 'string' ? { id: payload.id } : {}),
              ...(typeof payload.url === 'string' ? { url: payload.url } : {}),
              ...(typeof payload.quote === 'string' ? { quote: payload.quote } : {}),
              ...(typeof payload.description === 'string' ? { description: payload.description } : {}),
            };
            yield { type: 'source', source };
          }
        }
        break;
      }
      case 'RUN_ERROR': {
        options.observer?.onRunError?.({
          message: event.message,
          ...(event.code === undefined ? {} : { code: event.code }),
        });
        throw new Error(event.code ? `[${event.code}] ${event.message}` : event.message);
      }
      case 'RUN_FINISHED': {
        finished = true;
        yield { type: 'done' };
        break;
      }
      default:
        break;
    }
  }

  if (pendingTools.size > 0) {
    throw new Error('AG-UI stream ended with incomplete tool call arguments');
  }
  if (!finished && !options.signal?.aborted) {
    yield { type: 'done' };
  }
}

/**
 * 将单个 `@svadmin/core` `AgentEvent` 序列化为对应的标准 `AgUiEvent[]` 帧，便于服务端输出 AG-UI 流。
 */
export function agentEventToAgUiEvents(
  event: AgentEvent,
  options: { readonly messageId?: string; readonly runId?: string; readonly threadId?: string } = {},
): readonly AgUiEvent[] {
  const messageId = options.messageId ?? 'msg-1';
  switch (event.type) {
    case 'text':
      return [{ type: 'TEXT_MESSAGE_CONTENT', messageId, delta: event.content }];
    case 'reasoning':
      return event.streaming === false
        ? [{ type: 'REASONING_MESSAGE_END', messageId }]
        : [{ type: 'REASONING_MESSAGE_CONTENT', messageId, delta: event.content }];
    case 'tool_call': {
      const toolCallId = event.callId ?? `call-${event.tool}`;
      return [
        { type: 'TOOL_CALL_START', toolCallId, toolCallName: event.tool, parentMessageId: messageId },
        { type: 'TOOL_CALL_ARGS', toolCallId, delta: JSON.stringify(event.args) },
        { type: 'TOOL_CALL_END', toolCallId },
      ];
    }
    case 'tool_result': {
      const toolCallId = event.callId ?? `call-${event.tool}`;
      return [
        {
          type: 'TOOL_CALL_RESULT',
          toolCallId,
          toolCallName: event.tool,
          content: event.result.success
            ? JSON.stringify(event.result.data ?? null)
            : (event.result.error ?? 'Tool execution failed'),
          isError: !event.result.success,
        },
      ];
    }
    case 'approval_request':
      return [{
        type: 'CUSTOM',
        name: 'svadmin:approval_request',
        value: {
          id: event.id,
          tool: event.tool,
          args: event.args,
          description: event.description,
        },
      }];
    case 'component':
      return [{
        type: 'CUSTOM',
        name: 'svadmin:component',
        value: { name: event.name, props: event.props },
      }];
    case 'source':
      return [{
        type: 'CUSTOM',
        name: 'svadmin:source',
        value: event.source,
      }];
    case 'done':
      return [{
        type: 'RUN_FINISHED',
        ...(options.threadId === undefined ? {} : { threadId: options.threadId }),
        ...(options.runId === undefined ? {} : { runId: options.runId }),
      }];
  }
}

export interface CreateAgUiAgentProviderOptions {
  /** 由宿主注入的 AG-UI 事件传输函数（可对接 SSE 客户端、WebSocket 或进程内 Agent）。 */
  readonly openStream: (params: {
    readonly messages: readonly ChatMessage[];
    readonly context?: ChatContext;
    readonly signal?: AbortSignal;
  }) => AsyncIterable<AgUiEvent> | Promise<AsyncIterable<AgUiEvent>>;
  readonly tools?: AdminTool[];
  readonly observer?: AgUiStreamObserver;
  readonly onApproveToolCall?: (
    id: string,
    approved: boolean,
    options: ApprovalResponseOptions,
  ) => void | Promise<void>;
}

/**
 * 将任意 AG-UI 传输源包装为符合 `@svadmin/core` 契约的 `AgentProvider`。
 */
export function createAgUiAgentProvider(options: CreateAgUiAgentProviderOptions): AgentProvider {
  return {
    ...(options.tools ? { tools: options.tools } : {}),
    async *chat(messages, chatOptions) {
      const source = await options.openStream({
        messages,
        ...(chatOptions?.context === undefined ? {} : { context: chatOptions.context }),
        ...(chatOptions?.signal === undefined ? {} : { signal: chatOptions.signal }),
      });
      yield* agUiEventsToAgentEvents(source, {
        ...(chatOptions?.signal === undefined ? {} : { signal: chatOptions.signal }),
        ...(options.observer === undefined ? {} : { observer: options.observer }),
      });
    },
    ...(options.onApproveToolCall
      ? (() => {
        const approveHandler = options.onApproveToolCall;
        return {
          approveToolCall(id: string, approved: boolean, approvalOptions: ApprovalResponseOptions) {
            return approveHandler(id, approved, approvalOptions);
          },
        };
      })()
      : {}),
  };
}
