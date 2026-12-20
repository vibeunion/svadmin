import type { ChatContext, ChatMessage, ChatProvider } from '@svadmin/core';
import type {
  ScopedDraftReadResult,
  ScopedDraftWriteResult,
  ScopedStorageIdentity,
} from '@svadmin/core/browser-storage';
import type { GenerativeActionOrigin, GenerativeActionOutcome, GenerativeAdminOperation } from './action-loop.js';
import { consumeTextResponse, createMessage, messageText } from './contracts.js';

/**
 * 面向 Svelte 5 Runes 的无头多会话与流式对话状态机（对标数据侧 `useRequest` 体验）。
 *
 * 统一收口：
 * - 多会话管理（新建、切换、重命名、删除与可插拔持久化，可直接桥接 `@svadmin/core/browser-storage` 的受控 IndexedDB）；
 * - 流式请求生命周期（`AbortController` 取消、并发请求纪元隔离、瞬态断线自动指数退避重连）；
 * - 生成式写操作挂起审批队列（`pendingApprovals` -> `approvePending` / `rejectPending`）。
 */

export type ChatSessionStatus = 'idle' | 'streaming' | 'awaiting_approval' | 'error';

export interface ConversationThread {
  readonly id: string;
  readonly title: string;
  readonly createdAt: number;
  readonly updatedAt: number;
  readonly messages: readonly ChatMessage[];
}

export interface ChatConversationStorage {
  load(): Promise<readonly ConversationThread[] | null>;
  save(threads: readonly ConversationThread[]): Promise<void>;
}

export interface ConversationDraftStoreLike {
  read(
    identity: ScopedStorageIdentity,
    serverRevision: string,
  ): Promise<ScopedDraftReadResult<{ readonly threads: readonly ConversationThread[] }>>;
  write(
    identity: ScopedStorageIdentity,
    revision: string,
    value: { readonly threads: readonly ConversationThread[] },
  ): Promise<ScopedDraftWriteResult>;
}

/**
 * 将 `@svadmin/core/browser-storage` 的 `ScopedDraftStore` 适配为受认证会话隔离的 IndexedDB 多会话持久化层。
 */
export function createDraftBackedConversationStorage(
  draftStore: ConversationDraftStoreLike,
  identity: ScopedStorageIdentity | (() => ScopedStorageIdentity),
  revision = 'v1',
): ChatConversationStorage {
  const resolveId = () => (typeof identity === 'function' ? identity() : identity);
  return {
    async load() {
      const result = await draftStore.read(resolveId(), revision);
      if ((result.status === 'restored' || result.status === 'conflict') && Array.isArray(result.value.threads)) {
        return result.value.threads;
      }
      return null;
    },
    async save(threads) {
      await draftStore.write(resolveId(), revision, { threads });
    },
  };
}

export interface PendingGenerativeApproval {
  readonly id: string;
  readonly operation: Extract<GenerativeAdminOperation, { kind: 'create' | 'update' | 'delete' }>;
  readonly origin: GenerativeActionOrigin;
  readonly createdAt: number;
}

export interface CreateChatSessionOptions {
  readonly provider: ChatProvider | (() => ChatProvider | null);
  readonly context?: ChatContext | (() => ChatContext);
  readonly storage?: ChatConversationStorage;
  /** 流式中断时的自动重连次数上限（默认 1，设为 0 关闭重连）。 */
  readonly maxStreamRetries?: number;
  readonly retryBaseDelayMs?: number;
  readonly initialConversations?: readonly ConversationThread[];
  readonly onError?: (error: Error) => void;
}

export interface ChatSessionController {
  readonly conversations: readonly ConversationThread[];
  readonly activeConversationId: string;
  readonly messages: readonly ChatMessage[];
  readonly status: ChatSessionStatus;
  readonly streaming: boolean;
  readonly error: string | null;
  readonly pendingApprovals: readonly PendingGenerativeApproval[];
  hydrate(): Promise<void>;
  createConversation(title?: string): string;
  switchConversation(conversationId: string): boolean;
  renameConversation(conversationId: string, title: string): void;
  deleteConversation(conversationId: string): void;
  send(prompt: string, contextOverride?: ChatContext): Promise<ChatMessage | null>;
  abort(): void;
  retryLast(): Promise<ChatMessage | null>;
  requestApproval(proposal: {
    readonly operation: Extract<GenerativeAdminOperation, { kind: 'create' | 'update' | 'delete' }>;
    readonly origin: GenerativeActionOrigin;
  }): Promise<boolean>;
  resolveApproval(approvalId: string, approved: boolean): boolean;
  recordActionOutcome(outcome: GenerativeActionOutcome, label?: string): void;
}

function makeId(prefix: string, seq: number): string {
  return `${prefix}-${Date.now().toString(36)}-${seq}`;
}

function deriveTitleFromPrompt(prompt: string): string {
  const oneLine = prompt.replace(/\s+/gu, ' ').trim();
  if (!oneLine) return 'New Conversation';
  return oneLine.length > 36 ? `${oneLine.slice(0, 36)}…` : oneLine;
}

function delay(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolvePromise, rejectPromise) => {
    if (signal.aborted) {
      rejectPromise(new DOMException('Aborted', 'AbortError'));
      return;
    }
    const timer = setTimeout(resolvePromise, ms);
    signal.addEventListener(
      'abort',
      () => {
        clearTimeout(timer);
        rejectPromise(new DOMException('Aborted', 'AbortError'));
      },
      { once: true },
    );
  });
}

export function createChatSession(options: CreateChatSessionOptions): ChatSessionController {
  let seq = 1;
  const maxRetries = Math.max(0, Math.min(5, Math.trunc(options.maxStreamRetries ?? 1)));
  const retryBaseMs = Math.max(10, Math.trunc(options.retryBaseDelayMs ?? 120));

  const initialThread: ConversationThread = options.initialConversations?.[0] ?? {
    id: makeId('conv', seq++),
    title: 'New Conversation',
    createdAt: Date.now(),
    updatedAt: Date.now(),
    messages: [],
  };

  let conversations = $state<ConversationThread[]>(
    options.initialConversations && options.initialConversations.length > 0
      ? [...options.initialConversations]
      : [initialThread],
  );
  let activeConversationId = $state<string>(initialThread.id);
  let status = $state<ChatSessionStatus>('idle');
  let error = $state<string | null>(null);
  let pendingApprovals = $state<PendingGenerativeApproval[]>([]);

  const approvalResolvers = new Map<string, (approved: boolean) => void>();
  let activeAbort: AbortController | null = null;
  let requestEpoch = 0;

  const activeThread = $derived(
    conversations.find((c) => c.id === activeConversationId) ?? conversations[0],
  );
  const messages = $derived<readonly ChatMessage[]>(activeThread?.messages ?? []);

  function resolveProvider(): ChatProvider | null {
    return typeof options.provider === 'function' ? options.provider() : options.provider;
  }

  function resolveContext(override?: ChatContext): ChatContext | undefined {
    const base = typeof options.context === 'function' ? options.context() : options.context;
    if (!base && !override) return undefined;
    return { ...(base ?? {}), ...(override ?? {}) };
  }

  async function persist(): Promise<void> {
    if (!options.storage) return;
    try {
      await options.storage.save(conversations);
    } catch {
      // 持久化异常不阻断前台交互流
    }
  }

  function updateThreadMessages(threadId: string, updater: (prev: readonly ChatMessage[], currentTitle: string) => { messages: readonly ChatMessage[]; title?: string }): void {
    conversations = conversations.map((thread) => {
      if (thread.id !== threadId) return thread;
      const next = updater(thread.messages, thread.title);
      return {
        ...thread,
        ...(next.title !== undefined ? { title: next.title } : {}),
        messages: next.messages,
        updatedAt: Date.now(),
      };
    });
  }

  function abort(): void {
    requestEpoch += 1;
    activeAbort?.abort();
    activeAbort = null;
    if (status === 'streaming') {
      status = pendingApprovals.length > 0 ? 'awaiting_approval' : 'idle';
    }
  }

  async function send(prompt: string, contextOverride?: ChatContext): Promise<ChatMessage | null> {
    const trimmed = prompt.trim();
    if (!trimmed) return null;
    const provider = resolveProvider();
    if (!provider) {
      error = 'ChatProvider is not configured';
      status = 'error';
      return null;
    }

    abort();
    const epoch = ++requestEpoch;
    const controller = new AbortController();
    activeAbort = controller;
    error = null;
    status = 'streaming';

    const targetThreadId = activeConversationId;
    const userMsg = createMessage('user', trimmed, makeId('msg-u', seq++));
    const assistantMsgId = makeId('msg-a', seq++);
    const placeholderAssistant: ChatMessage = {
      id: assistantMsgId,
      role: 'assistant',
      parts: [{ type: 'text', text: '' }],
      status: 'streaming',
      createdAt: Date.now(),
    };

    let historyForSend: ChatMessage[] = [];
    updateThreadMessages(targetThreadId, (prev, currentTitle) => {
      const autoTitle = prev.length === 0 && currentTitle === 'New Conversation'
        ? deriveTitleFromPrompt(trimmed)
        : undefined;
      historyForSend = [...prev, userMsg];
      return {
        messages: [...historyForSend, placeholderAssistant],
        ...(autoTitle !== undefined ? { title: autoTitle } : {}),
      };
    });

    const isCurrent = () => epoch === requestEpoch && activeAbort === controller && !controller.signal.aborted;
    const ctx = resolveContext(contextOverride);

    let attempt = 0;
    for (;;) {
      try {
        const finalText = await consumeTextResponse(
          provider.sendMessage(historyForSend, {
            signal: controller.signal,
            ...(ctx === undefined ? {} : { context: ctx }),
          }),
          (partialText) => {
            if (!isCurrent()) return;
            updateThreadMessages(targetThreadId, (prev) => ({
              messages: prev.map((m) =>
                m.id === assistantMsgId
                  ? { ...m, parts: [{ type: 'text', text: partialText }], status: 'streaming' }
                  : m,
              ),
            }));
          },
          { signal: controller.signal, isCurrent },
        );

        if (!isCurrent()) return null;
        const completedMsg: ChatMessage = {
          id: assistantMsgId,
          role: 'assistant',
          parts: [{ type: 'text', text: finalText }],
          status: 'complete',
          createdAt: Date.now(),
        };
        updateThreadMessages(targetThreadId, (prev) => ({
          messages: prev.map((m) => (m.id === assistantMsgId ? completedMsg : m)),
        }));
        activeAbort = null;
        status = pendingApprovals.length > 0 ? 'awaiting_approval' : 'idle';
        await persist();
        return completedMsg;
      } catch (err) {
        if (!isCurrent() || (err instanceof Error && err.name === 'AbortError')) {
          return null;
        }
        if (attempt < maxRetries) {
          attempt += 1;
          try {
            await delay(retryBaseMs * (2 ** (attempt - 1)), controller.signal);
            continue;
          } catch {
            return null;
          }
        }
        const errObj = err instanceof Error ? err : new Error(String(err));
        error = errObj.message;
        status = 'error';
        activeAbort = null;
        updateThreadMessages(targetThreadId, (prev) => ({
          messages: prev.map((m) =>
            m.id === assistantMsgId
              ? { ...m, status: 'error', parts: [{ type: 'text', text: m.parts[0]?.type === 'text' ? m.parts[0].text : '' }] }
              : m,
          ),
        }));
        options.onError?.(errObj);
        await persist();
        return null;
      }
    }
  }

  async function retryLast(): Promise<ChatMessage | null> {
    const currentMsgs = messages;
    for (let i = currentMsgs.length - 1; i >= 0; i -= 1) {
      const m = currentMsgs[i];
      if (m?.role === 'user') {
        const promptText = messageText(m);
        updateThreadMessages(activeConversationId, (prev) => ({
          messages: prev.slice(0, i),
        }));
        return send(promptText);
      }
    }
    return null;
  }

  function requestApproval(proposal: {
    readonly operation: Extract<GenerativeAdminOperation, { kind: 'create' | 'update' | 'delete' }>;
    readonly origin: GenerativeActionOrigin;
  }): Promise<boolean> {
    const approvalId = makeId('approval', seq++);
    const entry: PendingGenerativeApproval = {
      id: approvalId,
      operation: proposal.operation,
      origin: proposal.origin,
      createdAt: Date.now(),
    };
    pendingApprovals = [...pendingApprovals, entry];
    if (status !== 'streaming') {
      status = 'awaiting_approval';
    }
    return new Promise<boolean>((resolvePromise) => {
      approvalResolvers.set(approvalId, resolvePromise);
    });
  }

  function resolveApproval(approvalId: string, approved: boolean): boolean {
    const resolver = approvalResolvers.get(approvalId);
    if (!resolver) return false;
    approvalResolvers.delete(approvalId);
    pendingApprovals = pendingApprovals.filter((item) => item.id !== approvalId);
    if (pendingApprovals.length === 0 && status === 'awaiting_approval') {
      status = 'idle';
    }
    resolver(approved);
    return true;
  }

  return {
    get conversations() { return conversations; },
    get activeConversationId() { return activeConversationId; },
    get messages() { return messages; },
    get status() { return status; },
    get streaming() { return status === 'streaming'; },
    get error() { return error; },
    get pendingApprovals() { return pendingApprovals; },
    async hydrate() {
      if (!options.storage) return;
      const loaded = await options.storage.load();
      if (loaded && loaded.length > 0) {
        conversations = [...loaded];
        const first = loaded[0];
        if (first && !loaded.some((c) => c.id === activeConversationId)) {
          activeConversationId = first.id;
        }
      }
    },
    createConversation(title = 'New Conversation') {
      abort();
      const id = makeId('conv', seq++);
      const next: ConversationThread = {
        id,
        title,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        messages: [],
      };
      conversations = [next, ...conversations];
      activeConversationId = id;
      error = null;
      void persist();
      return id;
    },
    switchConversation(conversationId) {
      if (!conversations.some((c) => c.id === conversationId)) return false;
      if (conversationId !== activeConversationId) {
        abort();
        activeConversationId = conversationId;
        error = null;
      }
      return true;
    },
    renameConversation(conversationId, title) {
      const trimmed = title.trim();
      if (!trimmed) return;
      conversations = conversations.map((c) =>
        c.id === conversationId ? { ...c, title: trimmed, updatedAt: Date.now() } : c,
      );
      void persist();
    },
    deleteConversation(conversationId) {
      if (activeConversationId === conversationId) abort();
      const remaining = conversations.filter((c) => c.id !== conversationId);
      if (remaining.length === 0) {
        const replacement: ConversationThread = {
          id: makeId('conv', seq++),
          title: 'New Conversation',
          createdAt: Date.now(),
          updatedAt: Date.now(),
          messages: [],
        };
        conversations = [replacement];
        activeConversationId = replacement.id;
      } else {
        conversations = remaining;
        if (activeConversationId === conversationId && remaining[0]) {
          activeConversationId = remaining[0].id;
        }
      }
      void persist();
    },
    send,
    abort,
    retryLast,
    requestApproval,
    resolveApproval,
    recordActionOutcome(outcome, label = 'Generative operation') {
      const summary = outcome.ok
        ? `${label} executed.`
        : outcome.status === 'rejected_by_user'
          ? `${label} cancelled: ${outcome.reason}`
          : outcome.status === 'denied'
            ? `${label} denied: ${outcome.reason}`
            : `${label} failed: ${outcome.error}`;
      const sysMsg = createMessage('assistant', summary, makeId('msg-act', seq++));
      updateThreadMessages(activeConversationId, (prev) => ({
        messages: [...prev, sysMsg],
      }));
      void persist();
    },
  };
}
