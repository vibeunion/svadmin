/**
 * Horizon-15 headless Runes SDK for AI chat and conversations.
 * Provides `createAIChatStore` (provider / multi-vendor SSE streaming, telemetry,
 * artifacts, branching) and `createAIConversationsStore` (multi-session CRUD,
 * pin / rename / export and scoped persistence).
 */

import { untrack } from 'svelte';
import type { ChatContext, ChatMessage, ChatMessagePart, ChatProvider } from '@svadmin/core';
import {
  adaptVendorChatStream,
  createInferenceTelemetryTracker,
  type InferencePricingConfig,
  type NormalizedVendorStreamEvent,
  type TurnInferenceTelemetry,
  type VendorProtocol,
} from './chat-vendor-adapters.js';
import {
  extractStreamedArtifactsFromTurns,
  createCopilotBranchArtifactController,
} from './copilot-branch-artifact-controller.js';
import { buildCopilotLeafUserMessage } from './copilot-panel-helpers.js';
import type {
  CopilotBranchedTurn,
  CopilotTurnAttachment,
  CopilotTurnBranchVersion,
} from './copilot-turn-types.js';
import type { WorkspaceArtifactVersion } from './components/ArtifactWorkspace.svelte';
import {
  exportCopilotSession,
  groupCopilotConversations,
  loadPersistedCopilotSessions,
  renameCopilotSession,
  savePersistedCopilotSessions,
  togglePinCopilotSession,
  type CopilotConversationGroup,
  type CopilotConversationSession,
} from './copilot-conversations.js';

export interface AIChatStreamInput {
  readonly prompt: string;
  readonly turns: readonly CopilotBranchedTurn[];
  readonly messages: readonly ChatMessage[];
  readonly signal: AbortSignal;
  readonly turnId: string;
  readonly branchId: string;
}

export type AIChatRawStream =
  | ReadableStream<Uint8Array | string>
  | AsyncIterable<string | Uint8Array | unknown>;

export type AIChatStreamFactory = (
  input: AIChatStreamInput,
) => AIChatRawStream | Promise<AIChatRawStream>;

export type AIChatStreamSource = AIChatRawStream | AIChatStreamFactory;

export type AIChatFetchTransport = (
  input: AIChatStreamInput & {
    readonly url?: string;
    readonly headers?: Readonly<Record<string, string>>;
    readonly body: unknown;
  },
) => Promise<Response | AIChatRawStream> | Response | AIChatRawStream;

export interface CreateAIChatStoreOptions {
  readonly provider?: ChatProvider | (() => ChatProvider | null);
  readonly stream?: AIChatStreamSource;
  readonly fetch?: AIChatFetchTransport;
  readonly url?: string;
  readonly headers?: Readonly<Record<string, string>>;
  readonly body?: (input: AIChatStreamInput) => unknown;
  readonly vendor?: VendorProtocol | 'auto';
  readonly pricingConfig?: InferencePricingConfig;
  readonly initialTurns?: readonly CopilotBranchedTurn[];
  readonly context?: ChatContext | (() => ChatContext);
  readonly now?: () => number;
  readonly onError?: (error: Error) => void;
}

export interface AIChatStore {
  readonly turns: readonly CopilotBranchedTurn[];
  readonly streaming: boolean;
  readonly error: string | null;
  readonly telemetry: TurnInferenceTelemetry | null;
  readonly artifacts: readonly WorkspaceArtifactVersion[];
  readonly activeTurnCount: number;
  send(prompt: string, attachments?: readonly CopilotTurnAttachment[]): Promise<CopilotBranchedTurn | null>;
  editAndBranch(turnId: string, editedPrompt: string): Promise<CopilotBranchedTurn | null>;
  switchBranch(turnId: string, branchIndex: number): boolean;
  regenerate(turnId: string): Promise<CopilotBranchedTurn | null>;
  abort(): void;
  reset(): void;
}

function isAsyncIterableValue(value: unknown): value is AsyncIterable<unknown> {
  return Boolean(value && typeof value === 'object' && Symbol.asyncIterator in value);
}

function isResponseValue(value: unknown): value is Response {
  return Boolean(
    value &&
      typeof value === 'object' &&
      'ok' in value &&
      'status' in value &&
      typeof (value as { text?: unknown }).text === 'function',
  );
}

function partToEvents(part: ChatMessagePart | string): NormalizedVendorStreamEvent[] {
  if (typeof part === 'string') {
    return part ? [{ type: 'text_delta', delta: part, text: part }] : [];
  }
  if (part.type === 'text') {
    return part.text ? [{ type: 'text_delta', delta: part.text, text: part.text }] : [];
  }
  if (part.type === 'reasoning') {
    return part.text ? [{ type: 'reasoning_delta', delta: part.text, text: part.text }] : [];
  }
  return [];
}

async function* eventsFromProvider(
  provider: ChatProvider,
  input: AIChatStreamInput,
  context: ChatContext | undefined,
): AsyncGenerator<NormalizedVendorStreamEvent, void, unknown> {
  const response = provider.sendMessage([...input.messages], {
    signal: input.signal,
    ...(context ? { context } : {}),
  });
  if (isAsyncIterableValue(response)) {
    for await (const chunk of response) {
      const part = chunk as ChatMessagePart | string;
      for (const event of partToEvents(part)) yield event;
    }
    yield { type: 'done', finishReason: 'completed' };
    return;
  }
  const resolved = await response;
  if (typeof resolved === 'string') {
    for (const event of partToEvents(resolved)) yield event;
  } else {
    for (const part of resolved) {
      for (const event of partToEvents(part)) yield event;
    }
  }
  yield { type: 'done', finishReason: 'completed' };
}

function buildMessagesForTurn(
  turns: readonly CopilotBranchedTurn[],
  targetTurnId: string,
  prompt: string,
  attachments: readonly CopilotTurnAttachment[],
): ChatMessage[] {
  const messages: ChatMessage[] = [];
  for (const turn of turns) {
    if (turn.id === targetTurnId) break;
    const branch =
      turn.branches[Math.max(0, Math.min(turn.activeBranchIndex, turn.branches.length - 1))] ??
      turn.branches[0];
    if (!branch) continue;
    messages.push({
      id: `${turn.id}-u`,
      role: 'user',
      parts: [{ type: 'text', text: branch.prompt }],
      createdAt: Date.now(),
      status: 'complete',
    });
    if (branch.text.trim()) {
      messages.push({
        id: `${turn.id}-a`,
        role: 'assistant',
        parts: [{ type: 'text', text: branch.text }],
        createdAt: Date.now(),
        status: 'complete',
      });
    }
  }
  messages.push(...buildCopilotLeafUserMessage(`leaf-${Date.now()}`, prompt, [...attachments]));
  return messages;
}

function normalizeFetchResult(result: Response | AIChatRawStream): AIChatRawStream {
  if (isResponseValue(result)) {
    if (result.body) return result.body;
    let textPromise: Promise<string> | null = null;
    const generator = async function* (): AsyncGenerator<string, void, unknown> {
      textPromise ??= result.text();
      const text = await textPromise;
      if (text) yield text;
    };
    return generator();
  }
  return result;
}

async function resolveRawStream(
  input: AIChatStreamInput,
  options: CreateAIChatStoreOptions,
): Promise<AIChatRawStream | null> {
  if (options.stream) {
    const source = options.stream;
    if (typeof source === 'function') {
      const produced = await source(input);
      return produced;
    }
    return source;
  }
  if (options.fetch) {
    const result = await options.fetch({
      ...input,
      ...(options.url !== undefined ? { url: options.url } : {}),
      ...(options.headers !== undefined ? { headers: options.headers } : {}),
      body: options.body
        ? options.body(input)
        : { prompt: input.prompt, messages: input.messages, turns: input.turns },
    });
    return normalizeFetchResult(result);
  }
  if (options.url && typeof globalThis.fetch === 'function') {
    const response = await globalThis.fetch(options.url, {
      method: 'POST',
      headers: { 'content-type': 'application/json', ...(options.headers ?? {}) },
      body: JSON.stringify(
        options.body
          ? options.body(input)
          : { prompt: input.prompt, messages: input.messages, turns: input.turns },
      ),
      signal: input.signal,
    });
    return normalizeFetchResult(response);
  }
  return null;
}

function resolveOptionsContext(
  context: ChatContext | (() => ChatContext) | undefined,
): ChatContext | undefined {
  return typeof context === 'function' ? context() : context;
}

function resolveProvider(
  provider: ChatProvider | (() => ChatProvider | null) | undefined,
): ChatProvider | null {
  if (!provider) return null;
  return typeof provider === 'function' ? provider() : provider;
}

export function createAIChatStore(options: CreateAIChatStoreOptions = {}): AIChatStore {
  const initial = untrack(() => [...(options.initialTurns ?? [])]);
  let turns = $state<CopilotBranchedTurn[]>(initial);
  let streaming = $state(false);
  let error = $state<string | null>(null);
  let telemetry = $state<TurnInferenceTelemetry | null>(null);
  let activeAbort: AbortController | null = null;
  let requestEpoch = 0;
  let turnSeq = initial.length;
  let branchSeq = initial.reduce((acc, turn) => acc + turn.branches.length, 0);

  const artifacts = $derived<readonly WorkspaceArtifactVersion[]>(
    extractStreamedArtifactsFromTurns(turns),
  );
  const activeTurnCount = $derived(turns.length);

  function updateBranch(
    turnId: string,
    branchId: string,
    updater: (branch: CopilotTurnBranchVersion) => CopilotTurnBranchVersion,
  ): void {
    turns = turns.map((turn) =>
      turn.id !== turnId
        ? turn
        : {
            ...turn,
            branches: turn.branches.map((branch) =>
              branch.branchId === branchId ? updater(branch) : branch,
            ),
          },
    );
  }

  function abort(): void {
    requestEpoch += 1;
    activeAbort?.abort();
    activeAbort = null;
    turns = turns.map((turn) => ({
      ...turn,
      branches: turn.branches.map((branch) =>
        branch.status === 'streaming' ? { ...branch, status: 'cancelled' } : branch,
      ),
    }));
    streaming = false;
  }

  async function runGeneration(
    turnId: string,
    branchId: string,
    prompt: string,
    attachments: readonly CopilotTurnAttachment[],
  ): Promise<void> {
    const epoch = ++requestEpoch;
    const controller = new AbortController();
    activeAbort = controller;
    streaming = true;
    error = null;
    const tracker = createInferenceTelemetryTracker(
      options.pricingConfig,
      options.now ? { now: options.now } : {},
    );
    let accumulatedText = '';
    let accumulatedReasoning = '';
    const input: AIChatStreamInput = {
      prompt,
      turns: [...turns],
      messages: buildMessagesForTurn(turns, turnId, prompt, attachments),
      signal: controller.signal,
      turnId,
      branchId,
    };

    try {
      const provider = resolveProvider(options.provider);
      const rawStream = provider ? null : await resolveRawStream(input, options);
      const eventStream = provider
        ? eventsFromProvider(provider, input, resolveOptionsContext(options.context))
        : rawStream
          ? adaptVendorChatStream(rawStream, {
              vendor: options.vendor ?? 'auto',
              signal: controller.signal,
            })
          : null;
      if (!eventStream) throw new Error('AI chat transport is not configured');

      for await (const event of eventStream) {
        if (epoch !== requestEpoch || controller.signal.aborted) break;
        tracker.recordEvent(event);
        if (event.type === 'error') {
          throw new Error(event.error ?? 'AI stream error');
        }
        if (event.type === 'reasoning_delta') {
          accumulatedReasoning += event.delta ?? event.text ?? '';
          const reasoningText = accumulatedReasoning;
          updateBranch(turnId, branchId, (branch) => ({
            ...branch,
            thoughtNodes: [
              {
                key: `${branchId}-reasoning`,
                title: 'Reasoning',
                description: reasoningText,
                status: 'running',
              },
            ],
          }));
        } else if (event.type === 'text_delta') {
          accumulatedText += event.delta ?? event.text ?? '';
          const text = accumulatedText;
          updateBranch(turnId, branchId, (branch) => ({
            ...branch,
            text,
            displayMarkdown: text,
          }));
        }
      }

      if (epoch !== requestEpoch || controller.signal.aborted) return;
      telemetry = tracker.finish();
      updateBranch(turnId, branchId, (branch) => ({
        ...branch,
        text: accumulatedText,
        displayMarkdown: accumulatedText,
        status: 'complete',
        ...(accumulatedReasoning
          ? {
              thoughtNodes: [
                {
                  key: `${branchId}-reasoning`,
                  title: 'Reasoning',
                  description: accumulatedReasoning,
                  status: 'success' as const,
                },
              ],
            }
          : {}),
      }));
    } catch (caught) {
      const aborted =
        controller.signal.aborted || (caught instanceof Error && caught.name === 'AbortError');
      telemetry = tracker.finish();
      if (aborted) {
        updateBranch(turnId, branchId, (branch) => ({
          ...branch,
          text: accumulatedText,
          status: 'cancelled',
        }));
      } else {
        const errorObj = caught instanceof Error ? caught : new Error(String(caught));
        error = errorObj.message;
        updateBranch(turnId, branchId, (branch) => ({
          ...branch,
          text: accumulatedText,
          status: 'error',
        }));
        options.onError?.(errorObj);
      }
    } finally {
      if (activeAbort === controller) activeAbort = null;
      if (epoch === requestEpoch) streaming = false;
    }
  }

  async function send(
    prompt: string,
    attachments: readonly CopilotTurnAttachment[] = [],
  ): Promise<CopilotBranchedTurn | null> {
    const trimmed = prompt.trim();
    if (!trimmed) return null;
    if (streaming) abort();
    turnSeq += 1;
    branchSeq += 1;
    const turnId = `turn-${turnSeq}`;
    const branchId = `branch-${branchSeq}`;
    const branch: CopilotTurnBranchVersion = {
      branchId,
      requestId: branchId,
      prompt: trimmed,
      text: '',
      status: 'streaming',
    };
    turns = [
      ...turns,
      {
        id: turnId,
        attachments: [...attachments],
        activeBranchIndex: 0,
        branches: [branch],
      },
    ];
    await runGeneration(turnId, branchId, trimmed, attachments);
    return turns.find((turn) => turn.id === turnId) ?? null;
  }

  async function forkTurnWithPrompt(
    turnId: string,
    prompt: string,
    attachments: readonly CopilotTurnAttachment[],
  ): Promise<CopilotBranchedTurn | null> {
    if (!prompt.trim()) return null;
    const existing = turns.find((turn) => turn.id === turnId);
    if (!existing) return null;
    if (streaming) abort();
    const controller = createCopilotBranchArtifactController({ turns });
    const fork = controller.forkTurnOnEdit(turnId, prompt.trim(), { status: 'streaming' });
    turns = [...fork.turns];
    const updatedTurn = turns.find((turn) => turn.id === turnId);
    const newBranch = updatedTurn?.branches[updatedTurn.branches.length - 1];
    if (!updatedTurn || !newBranch) return updatedTurn ?? null;
    await runGeneration(turnId, newBranch.branchId, prompt.trim(), attachments);
    return turns.find((turn) => turn.id === turnId) ?? null;
  }

  async function editAndBranch(
    turnId: string,
    editedPrompt: string,
  ): Promise<CopilotBranchedTurn | null> {
    const existing = turns.find((turn) => turn.id === turnId);
    if (!existing) return null;
    return forkTurnWithPrompt(turnId, editedPrompt, existing.attachments);
  }

  function switchBranch(turnId: string, branchIndex: number): boolean {
    const target = turns.find((turn) => turn.id === turnId);
    if (!target || target.branches.length === 0) return false;
    const clamped = Math.max(0, Math.min(Math.trunc(branchIndex), target.branches.length - 1));
    turns = turns.map((turn) =>
      turn.id === turnId ? { ...turn, activeBranchIndex: clamped } : turn,
    );
    return true;
  }

  async function regenerate(turnId: string): Promise<CopilotBranchedTurn | null> {
    const existing = turns.find((turn) => turn.id === turnId);
    if (!existing) return null;
    const active =
      existing.branches[Math.max(0, Math.min(existing.activeBranchIndex, existing.branches.length - 1))] ??
      existing.branches[0];
    if (!active) return null;
    return forkTurnWithPrompt(turnId, active.prompt, existing.attachments);
  }

  function reset(): void {
    abort();
    turns = [];
    error = null;
    telemetry = null;
    streaming = false;
  }

  return {
    get turns() {
      return turns;
    },
    get streaming() {
      return streaming;
    },
    get error() {
      return error;
    },
    get telemetry() {
      return telemetry;
    },
    get artifacts() {
      return artifacts;
    },
    get activeTurnCount() {
      return activeTurnCount;
    },
    send,
    editAndBranch,
    switchBranch,
    regenerate,
    abort,
    reset,
  };
}


export interface CreateAIConversationsStoreOptions {
  readonly initialSessions?: readonly CopilotConversationSession[];
  readonly initialActiveSessionId?: string;
  readonly scopeKey?: string;
  readonly storage?: Pick<Storage, 'getItem' | 'setItem'> | null;
  readonly now?: () => number;
  readonly generateId?: () => string;
}

export interface AIConversationsStore {
  readonly sessions: readonly CopilotConversationSession[];
  readonly activeSessionId: string;
  readonly activeSession: CopilotConversationSession | null;
  readonly groups: readonly CopilotConversationGroup[];
  createSession(title?: string, turns?: readonly CopilotBranchedTurn[]): string;
  selectSession(sessionId: string): boolean;
  deleteSession(sessionId: string): boolean;
  togglePin(sessionId: string): void;
  renameSession(sessionId: string, title: string): void;
  exportSession(sessionId: string, format: 'markdown' | 'json'): string;
}

export function createAIConversationsStore(
  options: CreateAIConversationsStoreOptions = {},
): AIConversationsStore {
  const nowFn = options.now ?? (() => Date.now());
  let idSeq = 0;
  const nextId = (): string => {
    if (options.generateId) return options.generateId();
    idSeq += 1;
    return `session-${nowFn().toString(36)}-${idSeq}`;
  };

  const loaded = options.scopeKey
    ? loadPersistedCopilotSessions(options.scopeKey, options.storage)
    : [];
  const initial =
    options.initialSessions && options.initialSessions.length > 0
      ? options.initialSessions
      : loaded;

  let sessions = $state<CopilotConversationSession[]>(untrack(() => [...initial]));
  let activeSessionId = $state<string>(
    untrack(() => {
      if (
        options.initialActiveSessionId &&
        initial.some((session) => session.id === options.initialActiveSessionId)
      ) {
        return options.initialActiveSessionId;
      }
      return initial[0]?.id ?? '';
    }),
  );

  const activeSession = $derived(
    sessions.find((session) => session.id === activeSessionId) ?? sessions[0] ?? null,
  );
  const groups = $derived(groupCopilotConversations(sessions));

  function persist(): void {
    if (!options.scopeKey) return;
    savePersistedCopilotSessions(options.scopeKey, sessions, options.storage);
  }

  function makeSession(
    title: string,
    turns: readonly CopilotBranchedTurn[] = [],
  ): CopilotConversationSession {
    const timestamp = nowFn();
    return {
      id: nextId(),
      title: title.trim() || 'New conversation',
      createdAt: timestamp,
      updatedAt: timestamp,
      turns: [...turns],
    };
  }

  function createSession(
    title = 'New conversation',
    turns: readonly CopilotBranchedTurn[] = [],
  ): string {
    const session = makeSession(title, turns);
    sessions = [session, ...sessions];
    activeSessionId = session.id;
    persist();
    return session.id;
  }

  function selectSession(sessionId: string): boolean {
    if (!sessions.some((session) => session.id === sessionId)) return false;
    activeSessionId = sessionId;
    return true;
  }

  function deleteSession(sessionId: string): boolean {
    if (!sessions.some((session) => session.id === sessionId)) return false;
    const remaining = sessions.filter((session) => session.id !== sessionId);
    if (remaining.length === 0) {
      const replacement = makeSession('New conversation');
      sessions = [replacement];
      activeSessionId = replacement.id;
    } else {
      sessions = remaining;
      if (activeSessionId === sessionId) {
        activeSessionId = remaining[0]?.id ?? '';
      }
    }
    persist();
    return true;
  }

  function togglePin(sessionId: string): void {
    sessions = togglePinCopilotSession(sessions, sessionId);
    persist();
  }

  function renameSession(sessionId: string, title: string): void {
    sessions = renameCopilotSession(sessions, sessionId, title);
    persist();
  }

  function exportSession(sessionId: string, format: 'markdown' | 'json'): string {
    const target = sessions.find((session) => session.id === sessionId);
    if (!target) return '';
    return exportCopilotSession(target, format);
  }

  const initialState = untrack(() => ({
    sessionCount: sessions.length,
    activeId: activeSessionId,
  }));
  if (initialState.sessionCount === 0) {
    const initialSession = makeSession('New conversation');
    sessions = [initialSession];
    activeSessionId = initialSession.id;
  } else if (!initialState.activeId) {
    activeSessionId = untrack(() => sessions[0]?.id ?? '');
  }

  return {
    get sessions() {
      return sessions;
    },
    get activeSessionId() {
      return activeSessionId;
    },
    get activeSession() {
      return activeSession;
    },
    get groups() {
      return groups;
    },
    createSession,
    selectSession,
    deleteSession,
    togglePin,
    renameSession,
    exportSession,
  };
}
