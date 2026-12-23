/**
 * Multi-vendor streaming ChatProvider protocol adapter + turn inference telemetry.
 * Zero external dependencies: normalizes OpenAI (Chat + Responses), Anthropic, Gemini,
 * DeepSeek reasoning and AG-UI streams into one canonical event union.
 */

export type VendorProtocol =
  | 'openai-chat'
  | 'openai-responses'
  | 'anthropic'
  | 'gemini'
  | 'deepseek'
  | 'ag-ui';

export interface NormalizedVendorUsage {
  readonly inputTokens?: number | undefined;
  readonly outputTokens?: number | undefined;
  readonly reasoningTokens?: number | undefined;
  readonly cachedInputTokens?: number | undefined;
}

export type NormalizedVendorEventType =
  | 'text_delta'
  | 'reasoning_delta'
  | 'tool_call_delta'
  | 'usage'
  | 'done'
  | 'error';

export interface NormalizedVendorStreamEvent {
  readonly type: NormalizedVendorEventType;
  readonly delta?: string | undefined;
  readonly text?: string | undefined;
  readonly toolCallId?: string | undefined;
  readonly toolName?: string | undefined;
  readonly argumentsDelta?: string | undefined;
  readonly usage?: NormalizedVendorUsage | undefined;
  readonly finishReason?: string | undefined;
  readonly error?: string | undefined;
  readonly vendor?: VendorProtocol | undefined;
  readonly model?: string | undefined;
}

type JsonRecord = Record<string, unknown>;

function asRecord(value: unknown): JsonRecord | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as JsonRecord)
    : null;
}

function num(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

function str(value: unknown): string | undefined {
  return typeof value === 'string' ? value : undefined;
}

/** Auto-detects which vendor protocol produced a parsed stream chunk object. */
export function detectVendorChunkFormat(rawObj: unknown): VendorProtocol {
  const obj = asRecord(typeof rawObj === 'string' ? safeJson(rawObj) : rawObj);
  if (!obj) return 'openai-chat';
  const type = str(obj['type']) ?? '';
  if (/^(?:TEXT_MESSAGE_CONTENT|TEXT_MESSAGE_START|TOOL_CALL_ARGS|TOOL_CALL_START|RUN_FINISHED|RUN_STARTED|RUN_ERROR)$/u.test(type)) {
    return 'ag-ui';
  }
  if (type.startsWith('response.')) return 'openai-responses';
  if (/^(?:message_start|message_delta|message_stop|content_block_start|content_block_delta|content_block_stop)$/u.test(type)) {
    return 'anthropic';
  }
  if (Array.isArray(obj['candidates']) || obj['usageMetadata'] !== undefined || obj['promptFeedback'] !== undefined) {
    return 'gemini';
  }
  if (Array.isArray(obj['choices']) || obj['choices'] !== undefined) {
    const choices = Array.isArray(obj['choices']) ? obj['choices'] : [];
    const first = asRecord(choices[0]);
    const delta = asRecord(first?.['delta']);
    const usage = asRecord(obj['usage']);
    if (delta?.['reasoning_content'] !== undefined || usage?.['prompt_cache_hit_tokens'] !== undefined) {
      return 'deepseek';
    }
    return 'openai-chat';
  }
  if (obj['delta'] !== undefined && obj['role']) return 'openai-chat';
  return 'openai-chat';
}

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

export interface UnifiedVendorStreamParser {
  readonly vendor: VendorProtocol | 'auto';
  parseEvent(raw: unknown): NormalizedVendorStreamEvent[];
  push(raw: unknown): NormalizedVendorStreamEvent[];
  feed(chunk: string): NormalizedVendorStreamEvent[];
  flush(): NormalizedVendorStreamEvent[];
}

interface AnthropicBlockState {
  readonly id?: string;
  readonly name?: string;
}

/** Creates an incremental streaming parser that normalizes one or many vendor protocols. */
export function createUnifiedVendorStreamParser(
  vendor: VendorProtocol | 'auto' = 'auto',
): UnifiedVendorStreamParser {
  let buffer = '';
  let dataLines: string[] = [];
  let doneEmitted = false;
  let model: string | undefined;
  let detected: VendorProtocol | undefined;
  const anthropicBlocks = new Map<number, AnthropicBlockState>();
  const toolNamesById = new Map<string, string>();

  const make = (
    type: NormalizedVendorEventType,
    patch: Omit<NormalizedVendorStreamEvent, 'type' | 'vendor' | 'model'> = {},
  ): NormalizedVendorStreamEvent => ({
    type,
    ...patch,
    ...(detected ? { vendor: detected } : {}),
    ...(model ? { model } : {}),
  });

  const usageEvent = (usage: NormalizedVendorUsage | undefined): NormalizedVendorStreamEvent[] => {
    if (!usage) return [];
    const hasValue = Object.values(usage).some((v) => typeof v === 'number');
    return hasValue ? [make('usage', { usage })] : [];
  };

  const emitDone = (finishReason?: string): NormalizedVendorStreamEvent[] => {
    if (doneEmitted) return [];
    doneEmitted = true;
    return [make('done', finishReason ? { finishReason } : {})];
  };

  function parseObject(raw: unknown): NormalizedVendorStreamEvent[] {
    const obj = asRecord(raw);
    if (!obj) return [make('error', { error: 'Invalid vendor stream chunk' })];
    const autoDetected = detectVendorChunkFormat(obj);
    const isOpenAiFamily = (value: VendorProtocol | undefined): boolean =>
      value === 'openai-chat' || value === 'deepseek';
    const sticky = detected && isOpenAiFamily(detected) && isOpenAiFamily(autoDetected) ? detected : undefined;
    const resolved = vendor === 'auto' ? (sticky ?? autoDetected) : vendor;
    detected = resolved;
    if (typeof obj['model'] === 'string') model = obj['model'];
    if (typeof obj['modelVersion'] === 'string') model = obj['modelVersion'];

    if (resolved === 'ag-ui') return parseAgUi(obj);
    if (resolved === 'openai-responses') return parseOpenAiResponses(obj);
    if (resolved === 'anthropic') return parseAnthropic(obj);
    if (resolved === 'gemini') return parseGemini(obj);
    return parseOpenAiChat(obj);
  }

  function parseOpenAiChat(obj: JsonRecord): NormalizedVendorStreamEvent[] {
    const events: NormalizedVendorStreamEvent[] = [];
    const err = asRecord(obj['error']);
    if (err) return [make('error', { error: str(err['message']) ?? 'OpenAI compatible stream error' })];
    if (typeof obj['model'] === 'string') model = obj['model'];
    const choices = Array.isArray(obj['choices']) ? obj['choices'] : [];
    for (const choiceRaw of choices) {
      const choice = asRecord(choiceRaw);
      if (!choice) continue;
      const delta = asRecord(choice['delta']);
      if (delta) {
        const reasoning = str(delta['reasoning_content']) ?? str(delta['reasoning']);
        if (reasoning) events.push(make('reasoning_delta', { delta: reasoning, text: reasoning }));
        const content = str(delta['content']);
        if (content) events.push(make('text_delta', { delta: content, text: content }));
        const toolCalls = Array.isArray(delta['tool_calls']) ? delta['tool_calls'] : [];
        for (const tcRaw of toolCalls) {
          const tc = asRecord(tcRaw);
          if (!tc) continue;
          const fn = asRecord(tc['function']);
          const toolCallId = str(tc['id']) ?? (tc['index'] !== undefined ? `call_${String(tc['index'])}` : undefined);
          const toolName = str(fn?.['name']);
          const argumentsDelta = str(fn?.['arguments']);
          if (toolCallId && toolName) toolNamesById.set(toolCallId, toolName);
          events.push(make('tool_call_delta', {
            ...(toolCallId ? { toolCallId } : {}),
            ...(toolName ? { toolName } : {}),
            ...(argumentsDelta !== undefined ? { argumentsDelta, delta: argumentsDelta } : {}),
          }));
        }
      }
      const finishReason = str(choice['finish_reason']);
      if (finishReason) events.push(...emitDone(finishReason));
    }
    const usage = asRecord(obj['usage']);
    if (usage) {
      const details = asRecord(usage['prompt_tokens_details']);
      const completionDetails = asRecord(usage['completion_tokens_details']);
      events.push(...usageEvent({
        inputTokens: num(usage['prompt_tokens']) ?? num(usage['input_tokens']),
        outputTokens: num(usage['completion_tokens']) ?? num(usage['output_tokens']),
        reasoningTokens: num(completionDetails?.['reasoning_tokens']),
        cachedInputTokens: num(details?.['cached_tokens']) ?? num(usage['prompt_cache_hit_tokens']),
      }));
    }
    return events;
  }

  function parseOpenAiResponses(obj: JsonRecord): NormalizedVendorStreamEvent[] {
    const events: NormalizedVendorStreamEvent[] = [];
    const type = str(obj['type']) ?? '';
    if (typeof obj['model'] === 'string') model = obj['model'];
    if (type === 'response.output_text.delta') {
      const delta = str(obj['delta']) ?? str(obj['text']);
      if (delta) events.push(make('text_delta', { delta, text: delta }));
      return events;
    }
    if (type === 'response.reasoning_summary_text.delta' || type === 'response.reasoning_text.delta') {
      const delta = str(obj['delta']) ?? str(obj['text']);
      if (delta) events.push(make('reasoning_delta', { delta, text: delta }));
      return events;
    }
    if (type === 'response.output_item.added') {
      const item = asRecord(obj['item']);
      const callId = str(item?.['call_id']) ?? str(item?.['id']);
      const name = str(item?.['name']);
      if (callId && name) {
        toolNamesById.set(callId, name);
        events.push(make('tool_call_delta', { toolCallId: callId, toolName: name, argumentsDelta: '', delta: '' }));
      }
      return events;
    }
    if (type === 'response.function_call_arguments.delta') {
      const callId = str(obj['call_id']) ?? str(obj['item_id']);
      const delta = str(obj['delta']) ?? '';
      events.push(make('tool_call_delta', {
        ...(callId ? { toolCallId: callId } : {}),
        ...(callId && toolNamesById.has(callId) ? { toolName: toolNamesById.get(callId) } : {}),
        argumentsDelta: delta,
        delta,
      }));
      return events;
    }
    if (type === 'response.failed' || type === 'error' || obj['error'] !== undefined) {
      const err = asRecord(obj['error']) ?? asRecord(asRecord(obj['response'])?.['error']);
      events.push(make('error', { error: str(err?.['message']) ?? str(obj['message']) ?? 'Responses stream error' }));
      return events;
    }
    if (type === 'response.completed' || type === 'response.done') {
      const response = asRecord(obj['response']) ?? obj;
      if (typeof response['model'] === 'string') model = response['model'];
      const usage = asRecord(response['usage']);
      if (usage) {
        const inputDetails = asRecord(usage['input_tokens_details']);
        const outputDetails = asRecord(usage['output_tokens_details']);
        events.push(...usageEvent({
          inputTokens: num(usage['input_tokens']),
          outputTokens: num(usage['output_tokens']),
          reasoningTokens: num(outputDetails?.['reasoning_tokens']),
          cachedInputTokens: num(inputDetails?.['cached_tokens']),
        }));
      }
      events.push(...emitDone('completed'));
    }
    return events;
  }

  function parseAnthropic(obj: JsonRecord): NormalizedVendorStreamEvent[] {
    const events: NormalizedVendorStreamEvent[] = [];
    const type = str(obj['type']) ?? '';
    if (type === 'error') {
      const err = asRecord(obj['error']);
      return [make('error', { error: str(err?.['message']) ?? 'Anthropic stream error' })];
    }
    if (type === 'message_start') {
      const message = asRecord(obj['message']);
      if (typeof message?.['model'] === 'string') model = message['model'];
      const usage = asRecord(message?.['usage']);
      if (usage) {
        events.push(...usageEvent({
          inputTokens: num(usage['input_tokens']),
          outputTokens: num(usage['output_tokens']),
          cachedInputTokens: num(usage['cache_read_input_tokens']),
        }));
      }
      return events;
    }
    if (type === 'content_block_start') {
      const index = num(obj['index']) ?? 0;
      const block = asRecord(obj['content_block']);
      if (block?.['type'] === 'tool_use') {
        const id = str(block['id']);
        const name = str(block['name']);
        anthropicBlocks.set(index, { ...(id ? { id } : {}), ...(name ? { name } : {}) });
        events.push(make('tool_call_delta', {
          ...(id ? { toolCallId: id } : {}),
          ...(name ? { toolName: name } : {}),
          argumentsDelta: '',
          delta: '',
        }));
      }
      return events;
    }
    if (type === 'content_block_delta') {
      const index = num(obj['index']) ?? 0;
      const delta = asRecord(obj['delta']);
      const deltaType = str(delta?.['type']) ?? '';
      if (deltaType === 'text_delta') {
        const text = str(delta?.['text']) ?? '';
        if (text) events.push(make('text_delta', { delta: text, text }));
      } else if (deltaType === 'thinking_delta') {
        const thinking = str(delta?.['thinking']) ?? '';
        if (thinking) events.push(make('reasoning_delta', { delta: thinking, text: thinking }));
      } else if (deltaType === 'input_json_delta') {
        const partial = str(delta?.['partial_json']) ?? '';
        const state = anthropicBlocks.get(index);
        events.push(make('tool_call_delta', {
          ...(state?.id ? { toolCallId: state.id } : {}),
          ...(state?.name ? { toolName: state.name } : {}),
          argumentsDelta: partial,
          delta: partial,
        }));
      }
      return events;
    }
    if (type === 'message_delta') {
      const usage = asRecord(obj['usage']);
      if (usage) {
        events.push(...usageEvent({
          inputTokens: num(usage['input_tokens']),
          outputTokens: num(usage['output_tokens']),
          cachedInputTokens: num(usage['cache_read_input_tokens']),
        }));
      }
      const delta = asRecord(obj['delta']);
      const stopReason = str(delta?.['stop_reason']);
      if (stopReason) events.push(...emitDone(stopReason));
      return events;
    }
    if (type === 'message_stop') {
      events.push(...emitDone());
    }
    return events;
  }

  function parseGemini(obj: JsonRecord): NormalizedVendorStreamEvent[] {
    const events: NormalizedVendorStreamEvent[] = [];
    if (obj['error'] !== undefined) {
      const err = asRecord(obj['error']);
      return [make('error', { error: str(err?.['message']) ?? 'Gemini stream error' })];
    }
    if (typeof obj['modelVersion'] === 'string') model = obj['modelVersion'];
    const candidates = Array.isArray(obj['candidates']) ? obj['candidates'] : [];
    let finishReason: string | undefined;
    for (const candidateRaw of candidates) {
      const candidate = asRecord(candidateRaw);
      if (!candidate) continue;
      const content = asRecord(candidate['content']);
      const parts = Array.isArray(content?.['parts']) ? content['parts'] : [];
      for (const partRaw of parts) {
        const part = asRecord(partRaw);
        if (!part) continue;
        if (part['functionCall']) {
          const fc = asRecord(part['functionCall']);
          const name = str(fc?.['name']);
          const args = fc?.['args'] !== undefined ? JSON.stringify(fc['args']) : '';
          events.push(make('tool_call_delta', {
            ...(name ? { toolName: name } : {}),
            ...(name ? { toolCallId: `gemini_${name}` } : {}),
            argumentsDelta: args,
            delta: args,
          }));
          continue;
        }
        const text = str(part['text']);
        if (!text) continue;
        if (part['thought'] === true) events.push(make('reasoning_delta', { delta: text, text }));
        else events.push(make('text_delta', { delta: text, text }));
      }
      const candidateFinish = str(candidate['finishReason']);
      if (candidateFinish) finishReason = candidateFinish;
    }
    const usage = asRecord(obj['usageMetadata']);
    if (usage) {
      events.push(...usageEvent({
        inputTokens: num(usage['promptTokenCount']),
        outputTokens: num(usage['candidatesTokenCount']),
        reasoningTokens: num(usage['thoughtsTokenCount']),
        cachedInputTokens: num(usage['cachedContentTokenCount']),
      }));
    }
    if (finishReason) events.push(...emitDone(finishReason));
    return events;
  }

  function parseAgUi(obj: JsonRecord): NormalizedVendorStreamEvent[] {
    const type = str(obj['type']) ?? '';
    if (type === 'TEXT_MESSAGE_CONTENT') {
      const delta = str(obj['delta']) ?? str(obj['content']) ?? '';
      return delta ? [make('text_delta', { delta, text: delta })] : [];
    }
    if (type === 'THINKING_TEXT_MESSAGE_CONTENT' || type === 'REASONING_MESSAGE_CONTENT') {
      const delta = str(obj['delta']) ?? str(obj['content']) ?? '';
      return delta ? [make('reasoning_delta', { delta, text: delta })] : [];
    }
    if (type === 'TOOL_CALL_START') {
      const id = str(obj['toolCallId']) ?? str(obj['tool_call_id']);
      const name = str(obj['toolCallName']) ?? str(obj['tool_call_name']);
      if (id && name) toolNamesById.set(id, name);
      return [make('tool_call_delta', {
        ...(id ? { toolCallId: id } : {}),
        ...(name ? { toolName: name } : {}),
        argumentsDelta: '',
        delta: '',
      })];
    }
    if (type === 'TOOL_CALL_ARGS') {
      const id = str(obj['toolCallId']) ?? str(obj['tool_call_id']);
      const delta = str(obj['delta']) ?? str(obj['args']) ?? '';
      return [make('tool_call_delta', {
        ...(id ? { toolCallId: id } : {}),
        ...(id && toolNamesById.has(id) ? { toolName: toolNamesById.get(id) } : {}),
        argumentsDelta: delta,
        delta,
      })];
    }
    if (type === 'RUN_ERROR') {
      return [make('error', { error: str(obj['message']) ?? 'AG-UI run error' })];
    }
    if (type === 'RUN_FINISHED') {
      const events: NormalizedVendorStreamEvent[] = [];
      const usage = asRecord(obj['usage']);
      if (usage) {
        events.push(...usageEvent({
          inputTokens: num(usage['inputTokens']) ?? num(usage['prompt_tokens']),
          outputTokens: num(usage['outputTokens']) ?? num(usage['completion_tokens']),
          reasoningTokens: num(usage['reasoningTokens']),
          cachedInputTokens: num(usage['cachedInputTokens']),
        }));
      }
      events.push(...emitDone(str(obj['result']) ?? 'finished'));
      return events;
    }
    return [];
  }

  function dispatchPayload(payload: unknown): NormalizedVendorStreamEvent[] {
    if (payload === '[DONE]') return emitDone();
    if (typeof payload === 'string') {
      const parsed = safeJson(payload);
      if (parsed === null) return [make('error', { error: 'Invalid vendor stream JSON chunk' })];
      return parseObject(parsed);
    }
    return parseObject(payload);
  }

  function flushFrame(): NormalizedVendorStreamEvent[] {
    if (dataLines.length === 0) return [];
    const joined = dataLines.join('\n').trim();
    dataLines = [];
    if (!joined) return [];
    return dispatchPayload(joined);
  }

  return {
    vendor,
    parseEvent(raw) {
      if (typeof raw === 'string') return dispatchPayload(raw.trim());
      return parseObject(raw);
    },
    push(raw) {
      return this.parseEvent(raw);
    },
    feed(chunk) {
      const events: NormalizedVendorStreamEvent[] = [];
      buffer += chunk;
      let nl = buffer.indexOf('\n');
      while (nl !== -1) {
        const line = buffer.slice(0, nl).replace(/\r$/u, '');
        buffer = buffer.slice(nl + 1);
        if (line === '') events.push(...flushFrame());
        else if (line.startsWith('data:')) dataLines.push(line.slice(5).replace(/^ /u, ''));
        else if (line.startsWith('{') && dataLines.length === 0) {
          const inline = safeJson(line);
          if (inline !== null) events.push(...dispatchPayload(inline));
        }
        nl = buffer.indexOf('\n');
      }
      return events;
    },
    flush() {
      const events: NormalizedVendorStreamEvent[] = [];
      if (buffer.trim()) {
        const line = buffer.replace(/\r$/u, '');
        if (line.startsWith('data:')) dataLines.push(line.slice(5).replace(/^ /u, ''));
        else if (line.startsWith('{')) {
          const inline = safeJson(line);
          if (inline !== null) events.push(...dispatchPayload(inline));
        }
        buffer = '';
      }
      events.push(...flushFrame());
      return events;
    },
  };
}

export interface AdaptVendorChatStreamOptions {
  readonly vendor?: VendorProtocol | 'auto';
  readonly signal?: AbortSignal;
  readonly onEvent?: (event: NormalizedVendorStreamEvent) => void;
}

async function* streamTextChunks(
  input: AsyncIterable<string | Uint8Array | unknown> | ReadableStream<Uint8Array | string>,
  signal?: AbortSignal,
): AsyncGenerator<string | unknown, void, unknown> {
  const decoder = new TextDecoder();
  const normalize = (value: unknown): string | unknown => {
    if (typeof value === 'string') return value;
    if (value instanceof Uint8Array) return decoder.decode(value, { stream: true });
    return value;
  };
  if (Symbol.asyncIterator in (input as object)) {
    for await (const chunk of input as AsyncIterable<unknown>) {
      if (signal?.aborted) return;
      yield normalize(chunk);
    }
    const tail = decoder.decode();
    if (tail) yield tail;
    return;
  }
  const reader = (input as ReadableStream<Uint8Array | string>).getReader();
  try {
    for (;;) {
      if (signal?.aborted) return;
      const { done, value } = await reader.read();
      if (done) break;
      if (value !== undefined) yield normalize(value);
    }
    const tail = decoder.decode();
    if (tail) yield tail;
  } finally {
    reader.releaseLock();
  }
}

/** Normalizes any supported vendor SSE byte/text stream or object stream into canonical events. */
export async function* adaptVendorChatStream(
  stream: AsyncIterable<string | Uint8Array | unknown> | ReadableStream<Uint8Array | string>,
  options: AdaptVendorChatStreamOptions = {},
): AsyncGenerator<NormalizedVendorStreamEvent, void, unknown> {
  const parser = createUnifiedVendorStreamParser(options.vendor ?? 'auto');
  const emit = function* (events: readonly NormalizedVendorStreamEvent[]) {
    for (const event of events) {
      if (options.signal?.aborted) return;
      options.onEvent?.(event);
      yield event;
    }
  };
  for await (const chunk of streamTextChunks(stream, options.signal)) {
    if (options.signal?.aborted) return;
    if (typeof chunk === 'string') {
      yield* emit(parser.feed(chunk));
    } else if (chunk instanceof Uint8Array) {
      yield* emit(parser.feed(new TextDecoder().decode(chunk)));
    } else if (chunk !== undefined && chunk !== null) {
      yield* emit(parser.parseEvent(chunk));
    }
  }
  yield* emit(parser.flush());
}
