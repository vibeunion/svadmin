import type { Snippet } from 'svelte';
import { definedOptions } from '@svadmin/core/options';
import type { ChatSessionController } from '../chat-session.svelte.js';
import type { PromptSlotSchema, PromptSlotValues } from '../prompt-slots.js';
import type {
  ChatAttachment,
  ChatMessage,
  ChatMessagePart,
  ChatSource,
  ToolState,
} from '../contracts.js';
import type { GeneratedComponentRegistry as ComponentRegistry } from '../generated-components.js';
import { safeResourceUrl } from '../utils.js';

import type {
  ChatMentionEntityItem,
  ChatSlashCommandItem,
  ChatUsageTelemetry,
} from '../chat-input-triggers.js';
import type { ThoughtChainNode } from '../thought-chain.js';

export type ChatPersistenceOperation = 'restore' | 'persist';

export interface ChatPersistenceErrorDetail {
  operation: ChatPersistenceOperation;
  error: unknown;
}

export type ChatDialogSurfaceCanvasContext = {
  readonly dsl: string;
  readonly complete: boolean;
  readonly streaming: boolean;
};

export type ChatDialogProps = {
  /** Renders a compact launcher button in the layout toolbar. */
  docked?: boolean;
  /** Opens the assistant panel immediately on mount. */
  defaultOpen?: boolean;
  /** Optional multi-conversation session controller (`createChatSession`). */
  session?: ChatSessionController;
  /** Optional structured prompt slot bar schemas rendered above the composer. */
  promptSlots?: readonly PromptSlotSchema[];
  /** Controlled or initial structured prompt slot values. */
  promptSlotValues?: PromptSlotValues;
  onPromptSlotChange?: (values: PromptSlotValues) => void;
  /** Optional `/` slash command definitions for the rich sender menu. */
  slashCommands?: readonly ChatSlashCommandItem[];
  /** Optional static `@` business entity items for the rich sender mention menu. */
  mentionItems?: readonly ChatMentionEntityItem[];
  /** Optional async or sync `@` entity search callback for live business resource lookup. */
  onSearchMentions?: (
    query: string,
  ) => readonly ChatMentionEntityItem[] | Promise<readonly ChatMentionEntityItem[]>;
  /** Enables inline Edit-before-Approve parameter editing on tool approval cards (defaults to true). */
  allowApprovalEdit?: boolean;
  /** Optional callback notified with operator-edited tool arguments upon approval. */
  onApproveAction?: (approvalId: string, editedArgs: Record<string, unknown>) => void | Promise<void>;
  /** Optional lightweight token & latency telemetry readout displayed in the chat footer. */
  usageTelemetry?: ChatUsageTelemetry;
  /** Optional structured multi-step execution & reasoning ThoughtChain timeline displayed inside the assistant stream. */
  thoughtChainItems?: readonly ThoughtChainNode[];
  /** Optional inline progressive renderer for fenced ```surface-dsl blocks inside assistant messages. */
  surfaceCanvas?: Snippet<[ChatDialogSurfaceCanvasContext]>;
  /** Optional one-click callback to merge/pin an inline assistant `surface-dsl` card into the active workspace canvas. */
  onMergeInlineSurface?: ((payload: { readonly dsl: string; readonly messageId: string }) => void) | undefined;
  /** Enables an isolated localStorage key; persistence requires a stable user identity. */
  persistKey?: string;
  onPersist?: (messages: ChatMessage[]) => void;
  onRestore?: () => ChatMessage[];
  onPersistenceError?: (detail: ChatPersistenceErrorDetail) => void;
  /** Stable scope for targeted `svadmin:ask-ai` events. */
  scope?: string;
  /** Owning Layout scope used to arbitrate global shortcuts. */
  ownerScope?: string;
  /** Controlled component registry available to Agent rendering; unregistered names are never loaded dynamically. */
  componentRegistry?: ComponentRegistry;
  class?: string;
};

export type AskAIEventDetail = {
  query: string;
  scope?: string;
  target?: string;
  /** When false, opens ChatDialog and prefills the composer without immediately submitting. */
  autoSend?: boolean;
};

export type PersistSnapshot = {
  key: string;
  messages: ChatMessage[];
  errorHandler?: (detail: ChatPersistenceErrorDetail) => void;
} & (
  | { sink: 'callback'; callback: (messages: ChatMessage[]) => void }
  | { sink: 'storage'; storage: Storage | null }
);

export type RestoreResult =
  | { ok: true; messages: ChatMessage[] }
  | { ok: false; error: unknown };

export function buildHistoryScopeToken(
  getApiUrl: () => string,
  tenantIdentity: string | number | undefined,
  persistKey: string | undefined,
): string {
  let apiUrl = 'unconfigured';
  try {
    apiUrl = getApiUrl();
  } catch {
    // Allow standalone usage with only an AI provider configured.
  }
  const typedTenant = tenantIdentity === undefined
    ? null
    : [typeof tenantIdentity, String(tenantIdentity)];
  const baseKey = `svadmin-chat:${encodeURIComponent(JSON.stringify([apiUrl, typedTenant]))}`;
  return `${baseKey}:${encodeURIComponent(JSON.stringify(persistKey ?? 'session'))}`;
}

export function cloneMessagesForPersistence(nextMessages: ChatMessage[]): ChatMessage[] {
  return nextMessages.map((message) => ({
    ...message,
    parts: message.parts.map((part) => {
      if (part.type !== 'file') return { ...part } as ChatMessagePart;
      const { file: _rawFile, ...persistedFile } = part.file;
      return { ...part, file: persistedFile };
    }),
    ...(message.attachments
      ? {
          attachments: message.attachments.map((attachment) => {
            const { file: _rawFile, ...persistedAttachment } = attachment;
            return persistedAttachment;
          }),
        }
      : {}),
  }));
}

export function getChatStorage(): Storage | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage;
}

export function flushPersistSnapshot(
  snapshot: PersistSnapshot,
  onPersistError: (operation: ChatPersistenceOperation, error: unknown, handler?: (detail: ChatPersistenceErrorDetail) => void) => void,
): void {
  try {
    if (snapshot.sink === 'callback') {
      snapshot.callback(snapshot.messages);
    } else if (snapshot.key) {
      snapshot.storage?.setItem(snapshot.key, JSON.stringify(snapshot.messages));
    }
  } catch (error) {
    onPersistError('persist', error, snapshot.errorHandler);
  }
}

export interface PersistSchedulerOptions {
  isBlocked: () => boolean;
  getPersistCallback: () => ((messages: ChatMessage[]) => void) | undefined;
  getErrorHandler: () => ((detail: ChatPersistenceErrorDetail) => void) | undefined;
  getRestoredPersistKey: () => string | null;
  getResolvedPersistKey: () => string;
  onPersistError: (
    operation: ChatPersistenceOperation,
    error: unknown,
    handler?: (detail: ChatPersistenceErrorDetail) => void,
  ) => void;
}

/** 延迟持久化调度器：保留快照创建时捕获的回调与键，避免重渲染竞态。 */
export function createPersistScheduler(options: PersistSchedulerOptions) {
  let persistTimer: ReturnType<typeof setTimeout> | null = null;
  let lastPersistSnapshot: PersistSnapshot | null = null;

  function flushPending(): void {
    if (persistTimer) {
      clearTimeout(persistTimer);
      persistTimer = null;
    }
    if (!lastPersistSnapshot) return;
    const snapshot = lastPersistSnapshot;
    lastPersistSnapshot = null;
    flushPersistSnapshot(snapshot, options.onPersistError);
  }

  function cancelPending(): void {
    if (persistTimer) {
      clearTimeout(persistTimer);
      persistTimer = null;
    }
    lastPersistSnapshot = null;
  }

  function schedule(nextMessages: ChatMessage[]): void {
    if (options.isBlocked()) return;
    const persistedMessages = cloneMessagesForPersistence(nextMessages);
    const callback = options.getPersistCallback();
    const errorHandler = options.getErrorHandler();
    let snapshot: PersistSnapshot;

    if (callback) {
      snapshot = definedOptions({
        sink: 'callback',
        key: options.getRestoredPersistKey() ?? options.getResolvedPersistKey(),
        messages: persistedMessages,
        callback,
        errorHandler,
      });
    } else {
      const key = options.getRestoredPersistKey();
      const resolvedKey = options.getResolvedPersistKey();
      if (key === null || !key || key !== resolvedKey) return;
      let storage: Storage | null;
      try {
        storage = getChatStorage();
      } catch (error) {
        options.onPersistError('persist', error, errorHandler);
        return;
      }
      snapshot = definedOptions({
        sink: 'storage',
        key,
        messages: persistedMessages,
        storage,
        errorHandler,
      });
    }

    if (persistTimer) clearTimeout(persistTimer);
    lastPersistSnapshot = snapshot;
    persistTimer = setTimeout(() => {
      persistTimer = null;
      if (!lastPersistSnapshot) return;
      const pending = lastPersistSnapshot;
      lastPersistSnapshot = null;
      flushPersistSnapshot(pending, options.onPersistError);
    }, 300);
  }

  return { schedule, flushPending, cancelPending };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value));
}

function isToolState(value: unknown): value is ToolState {
  switch (value) {
    case 'input-streaming':
    case 'input-available':
    case 'approval-requested':
    case 'approval-responded':
    case 'output-available':
    case 'output-denied':
    case 'output-error':
      return true;
    default:
      return false;
  }
}

function parseStoredSource(value: unknown): ChatSource | null {
  if (!isRecord(value) || typeof value['title'] !== 'string') return null;
  const url = typeof value['url'] === 'string' ? safeResourceUrl(value['url']) : undefined;
  return {
    ...(typeof value['id'] === 'string' ? { id: value['id'] } : {}),
    title: value['title'],
    ...(url ? { url } : {}),
    ...(typeof value['quote'] === 'string' ? { quote: value['quote'] } : {}),
    ...(typeof value['description'] === 'string' ? { description: value['description'] } : {}),
  };
}

function parseStoredAttachment(value: unknown): ChatAttachment | null {
  if (!isRecord(value) || typeof value['id'] !== 'string' || typeof value['name'] !== 'string') return null;
  const url = typeof value['url'] === 'string' ? safeResourceUrl(value['url']) : undefined;
  return {
    id: value['id'],
    name: value['name'],
    ...(typeof value['mediaType'] === 'string' ? { mediaType: value['mediaType'] } : {}),
    ...(url ? { url } : {}),
    ...(typeof value['size'] === 'number' && Number.isFinite(value['size']) ? { size: value['size'] } : {}),
  };
}

function parseStoredPart(value: unknown, fallbackId: string): ChatMessagePart | null {
  if (!isRecord(value) || typeof value['type'] !== 'string') return null;
  const id = typeof value['id'] === 'string' && value['id'] ? value['id'] : fallbackId;
  switch (value['type']) {
    case 'text':
      return typeof value['text'] === 'string' ? { id, type: 'text', text: value['text'] } : null;
    case 'reasoning':
      return typeof value['text'] === 'string'
        ? { id, type: 'reasoning', text: value['text'], streaming: false }
        : null;
    case 'tool-call':
      return typeof value['tool'] === 'string' && isToolState(value['state'])
        ? {
            id,
            type: 'tool-call',
            tool: value['tool'],
            input: value['input'],
            state: value['state'],
            ...(typeof value['callId'] === 'string' ? { callId: value['callId'] } : {}),
          }
        : null;
    case 'tool-result':
      return typeof value['tool'] === 'string'
        ? {
            id,
            type: 'tool-result',
            tool: value['tool'],
            output: value['output'],
            ...(typeof value['error'] === 'string' ? { error: value['error'] } : {}),
            ...(typeof value['callId'] === 'string' ? { callId: value['callId'] } : {}),
          }
        : null;
    case 'source': {
      const source = parseStoredSource(value['source']);
      return source ? { id, type: 'source', source } : null;
    }
    case 'image': {
      const src = typeof value['src'] === 'string' ? safeResourceUrl(value['src']) : undefined;
      return src
        ? {
            id,
            type: 'image',
            src,
            ...(typeof value['alt'] === 'string' ? { alt: value['alt'] } : {}),
            ...(typeof value['width'] === 'number' && Number.isFinite(value['width']) ? { width: value['width'] } : {}),
            ...(typeof value['height'] === 'number' && Number.isFinite(value['height']) ? { height: value['height'] } : {}),
          }
        : null;
    }
    case 'file': {
      const file = parseStoredAttachment(value['file']);
      return file ? { id, type: 'file', file } : null;
    }
    case 'approval':
    case 'component':
      // 审批状态与生成组件依赖运行时能力边界，不能从离线持久化恢复。
      return null;
    default:
      return null;
  }
}

function parseStoredMessage(value: unknown): ChatMessage | null {
  if (!isRecord(value)) return null;
  if (
    typeof value['id'] !== 'string'
    || (value['role'] !== 'user' && value['role'] !== 'assistant')
    || !Array.isArray(value['parts'])
    || typeof value['createdAt'] !== 'number'
    || !Number.isFinite(value['createdAt'])
  ) return null;

  const parts = value['parts']
    .map((part, index) => parseStoredPart(part, `${value['id']}-part-${index}`))
    .filter((part): part is ChatMessagePart => part !== null);
  if (parts.length === 0) return null;

  const attachments = Array.isArray(value['attachments'])
    ? value['attachments']
        .map(parseStoredAttachment)
        .filter((attachment): attachment is ChatAttachment => attachment !== null)
    : [];
  return {
    id: value['id'],
    role: value['role'],
    parts,
    status: value['status'] === 'error' || value['status'] === 'aborted' ? value['status'] : 'complete',
    createdAt: value['createdAt'],
    ...(attachments.length > 0 ? { attachments } : {}),
  };
}

export function parseStoredMessages(value: unknown): ChatMessage[] {
  if (!Array.isArray(value)) return [];
  const restored: ChatMessage[] = [];
  const seenIds = new Set<string>();
  for (const candidate of value) {
    const message = parseStoredMessage(candidate);
    if (!message || seenIds.has(message.id)) continue;
    seenIds.add(message.id);
    restored.push(message);
  }
  return restored;
}

export function readStoredChatMessages(key: string): RestoreResult {
  if (!key) return { ok: true, messages: [] };
  try {
    const storage = getChatStorage();
    if (!storage) return { ok: true, messages: [] };
    const stored = storage.getItem(key);
    return {
      ok: true,
      messages: stored === null ? [] : parseStoredMessages(JSON.parse(stored) as unknown),
    };
  } catch (error) {
    return { ok: false, error };
  }
}

export function stripPendingApprovals(nextMessages: ChatMessage[]): ChatMessage[] {
  return nextMessages.map((message) => {
    let changed = false;
    const parts: ChatMessagePart[] = [];
    for (const part of message.parts) {
      if (part.type === 'approval' && part.approved === undefined) {
        changed = true;
        continue;
      }
      if (part.type === 'reasoning' && part.streaming) {
        changed = true;
        parts.push({ ...part, streaming: false });
        continue;
      }
      parts.push(part);
    }
    const status = message.status === 'streaming' || message.status === 'submitted'
      ? 'aborted' as const
      : message.status;
    if (status !== message.status) changed = true;
    return changed ? definedOptions({ ...message, parts, status }) : message;
  });
}
