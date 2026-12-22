import { definedOptions } from '@svadmin/core/options';
import type { Component } from 'svelte';
import type { SvelteMap } from 'svelte/reactivity';
import type {
  AgentEvent,
  AgentProvider,
  ChatAttachment,
  ChatContext,
  ChatMessage,
  ChatMessagePart,
  ChatProvider,
} from '../contracts.js';
import {
  decodeGeneratedComponentProps,
  type GeneratedComponentProps as GeneratedProps,
  type GeneratedComponentRegistry as ComponentRegistry,
} from '../generated-components.js';
import {
  createInitialStreamedSurfaceTurnState,
  reduceStreamedSurfaceTurn,
  type StreamedSurfaceTurnState,
} from '../openui-tool-stream-state.js';
import { stripPendingApprovals } from './chat-dialog-persistence.js';

export type ResolvedGeneratedComponent = {
  component: Component<GeneratedProps>;
  props: GeneratedProps;
};

export type ApprovalEntry = {
  agent: AgentProvider;
  controller: AbortController;
  epoch: number;
  messageId: string;
  partId: string;
  tool: string;
};

export type PendingApprovalEntry = {
  entry: ApprovalEntry;
  controller: AbortController;
};

export type ApprovalDecision = 'approved' | 'rejected';

export const DEFAULT_CHAT_SUGGESTIONS = [
  'How do I create a new resource?',
  'Explain the current data model',
  'Help me write a filter query',
];

export function ensurePartId(part: ChatMessagePart, createId: (prefix: string) => string): ChatMessagePart {
  return part.id ? part : { ...part, id: createId('part') } as ChatMessagePart;
}

export function createTextPart(text: string, createId: (prefix: string) => string): ChatMessagePart {
  return { id: createId('part'), type: 'text', text };
}

export function appendPart(
  message: ChatMessage,
  incoming: ChatMessagePart,
  createId: (prefix: string) => string,
): ChatMessage {
  const part = ensurePartId(incoming, createId);
  const parts = [...message.parts];
  const previous = parts.at(-1);

  if (part.type === 'text' && previous?.type === 'text') {
    parts[parts.length - 1] = { ...previous, text: previous.text + part.text };
  } else if (part.type === 'reasoning' && previous?.type === 'reasoning') {
    parts[parts.length - 1] = definedOptions({
      ...previous,
      text: previous.text + part.text,
      streaming: part.streaming ?? previous.streaming,
    });
  } else {
    parts.push(part);
  }
  return { ...message, parts };
}

export function resolveGeneratedComponentFromRegistry(
  componentRegistry: ComponentRegistry,
  name: string,
  props: Record<string, unknown>,
): ResolvedGeneratedComponent | { error: 'unavailable' | 'invalid' } {
  if (!Object.prototype.hasOwnProperty.call(componentRegistry, name)) return { error: 'unavailable' };
  const definition = componentRegistry[name];
  if (!definition) return { error: 'unavailable' };
  try {
    const parsedProps = decodeGeneratedComponentProps(definition, props);
    return {
      component: definition.component as unknown as Component<GeneratedProps>,
      props: parsedProps,
    };
  } catch {
    return { error: 'invalid' };
  }
}

export function getConversationLog(chatRoot: HTMLElement | null): HTMLElement | null {
  return chatRoot?.querySelector<HTMLElement>('[role="log"]') ?? null;
}

export function shouldStickChatToBottom(chatRoot: HTMLElement | null): boolean {
  const log = getConversationLog(chatRoot);
  if (!log) return true;
  return log.scrollHeight - log.scrollTop - log.clientHeight <= 64;
}

export function scrollChatToBottomAfterUpdate(chatRoot: () => HTMLElement | null, shouldScroll: boolean): void {
  if (!shouldScroll || typeof window === 'undefined') return;
  window.requestAnimationFrame(() => {
    const log = getConversationLog(chatRoot());
    log?.scrollTo({ top: log.scrollHeight, behavior: 'smooth' });
  });
}

export function isAsyncIterable(value: unknown): value is AsyncIterable<ChatMessagePart | string> {
  return Boolean(
    value
    && (typeof value === 'object' || typeof value === 'function')
    && Symbol.asyncIterator in value
    && typeof (value as AsyncIterable<unknown>)[Symbol.asyncIterator] === 'function',
  );
}

export function mapNonApprovalAgentEvent(
  event: Exclude<AgentEvent, { type: 'done' } | { type: 'approval_request' }>,
  createId: (prefix: string) => string,
): ChatMessagePart {
  switch (event.type) {
    case 'text':
      return createTextPart(event.content, createId);
    case 'reasoning':
      return definedOptions({
        id: createId('part'),
        type: 'reasoning',
        text: event.content,
        streaming: event.streaming,
      });
    case 'tool_call':
      return {
        id: createId('part'),
        type: 'tool-call',
        tool: event.tool,
        input: event.args,
        state: 'input-available',
        ...('callId' in event && typeof event.callId === 'string' ? { callId: event.callId } : {}),
      };
    case 'tool_result':
      return {
        id: createId('part'),
        type: 'tool-result',
        tool: event.tool,
        output: event.result.data ?? event.result.error,
        ...(event.result.error ? { error: event.result.error } : {}),
        ...('callId' in event && typeof event.callId === 'string' ? { callId: event.callId } : {}),
      };
    case 'source':
      return {
        id: createId('part'),
        type: 'source',
        source: event.source,
      };
    case 'component':
      return {
        id: createId('part'),
        type: 'component',
        name: event.name,
        props: event.props,
      };
  }
}

export function createSubmittedTurnMessages(
  value: string,
  attachments: ChatAttachment[],
  createId: (prefix: string) => string,
): { userMessage: ChatMessage; assistantMessage: ChatMessage } {
  const submittedAttachments = attachments.map((attachment) => ({ ...attachment }));
  const userParts: ChatMessagePart[] = [
    ...(value ? [createTextPart(value, createId)] : []),
    ...submittedAttachments.map((file): ChatMessagePart => ({
      id: createId('part'),
      type: 'file',
      file,
    })),
  ];
  return {
    userMessage: {
      id: createId('user'),
      role: 'user',
      parts: userParts,
      status: 'complete',
      createdAt: Date.now(),
      ...(submittedAttachments.length > 0 ? { attachments: submittedAttachments } : {}),
    },
    assistantMessage: {
      id: createId('assistant'),
      role: 'assistant',
      parts: [],
      status: 'streaming',
      createdAt: Date.now(),
    },
  };
}

export function buildTerminalAssistantMessage(
  current: ChatMessage,
  kind: 'aborted' | 'error',
  createId: (prefix: string) => string,
): ChatMessage {
  const cleaned = stripPendingApprovals([{ ...current, status: kind }])[0]
    ?? { ...current, parts: [], status: kind };
  if (kind === 'aborted') return cleaned;
  return appendPart(
    cleaned,
    createTextPart(`${cleaned.parts.length > 0 ? '\n\n' : ''}Sorry, something went wrong. Please try again.`, createId),
    createId,
  );
}

export function approvalErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message.trim()) return `Approval failed: ${error.message}`;
  return 'Approval failed. Please try again.';
}

export function buildApprovalDecisionMessages(
  messages: ChatMessage[],
  approvalId: string,
  entry: ApprovalEntry,
  decision: ApprovalDecision,
  createId: (prefix: string) => string,
  editedArgs?: Record<string, unknown>,
): ChatMessage[] {
  const approved = decision === 'approved';
  const updatedMessages = messages.map((message) => (
    message.id === entry.messageId
      ? {
          ...message,
          parts: message.parts.map((part) => (
            part.type === 'approval' && part.id === entry.partId && part.approvalId === approvalId
              ? { ...part, ...(editedArgs ? { input: editedArgs } : {}), approved }
              : part
          )),
        }
      : message
  ));
  const confirmation: ChatMessage = {
    id: createId('user'),
    role: 'user',
    parts: [createTextPart(`User ${decision} execution of tool '${entry.tool}'`, createId)],
    status: 'complete',
    createdAt: Date.now(),
  };
  return [...updatedMessages, confirmation];
}

export function ownsGlobalChatShortcut(
  event: KeyboardEvent,
  ownerScope: string | undefined,
  componentScope: string,
): boolean {
  if (!((event.ctrlKey || event.metaKey) && event.shiftKey && event.key.toLowerCase() === 'l')) return false;
  const eventTarget = event.target instanceof HTMLElement
    ? event.target
    : document.activeElement instanceof HTMLElement
      ? document.activeElement
      : null;
  const eventLayoutScope = eventTarget
    ?.closest<HTMLElement>('[data-svadmin-layout-scope]')
    ?.dataset['svadminLayoutScope'];
  const eventChatScope = eventTarget
    ?.closest<HTMLElement>('[data-svadmin-chat-scope]')
    ?.dataset['svadminChatScope'];
  const layoutCount = document.querySelectorAll('[data-svadmin-layout-scope]').length;
  const chatCount = document.querySelectorAll('[data-svadmin-chat-scope]').length;
  return ownerScope
    ? (eventLayoutScope ? eventLayoutScope === ownerScope : layoutCount === 1)
    : (eventChatScope ? eventChatScope === componentScope : chatCount === 1);
}

export interface ChatRunHost {
  createId: (prefix: string) => string;
  getMessages: () => ChatMessage[];
  getChatContext: () => ChatContext;
  getAgent: () => AgentProvider | null;
  getProvider: () => ChatProvider | null;
  getIsStreaming: () => boolean;
  hasAbortController: () => boolean;
  beginRun: (controller: AbortController) => number;
  endRun: (epoch: number, controller: AbortController, outcome: 'complete' | 'aborted' | 'failed') => void;
  isCurrentRun: (epoch: number, controller: AbortController) => boolean;
  isActiveApproval: (approvalId: string, entry: ApprovalEntry) => boolean;
  invalidateActiveRun: () => void;
  invalidateRunApprovals: (epoch: number, controller: AbortController) => void;
  clearComposerInputs: () => void;
  setStatusAnnouncement: (text: string) => void;
  replaceMessages: (nextMessages: ChatMessage[], persist?: boolean) => void;
  replaceMessage: (message: ChatMessage) => void;
  approvalEntries: Map<string, ApprovalEntry>;
  approvalIds: Set<string>;
  approvalErrors: SvelteMap<string, string>;
  pendingApprovalEntries: SvelteMap<string, PendingApprovalEntry>;
  getOnApproveAction?: () => ((approvalId: string, editedArgs: Record<string, unknown>) => void | Promise<void>) | undefined;
  onSurfaceTurnStateChange?: (state: StreamedSurfaceTurnState) => void;
}

function applyAgentEventWithHost(
  host: ChatRunHost,
  message: ChatMessage,
  event: Exclude<AgentEvent, { type: 'done' }>,
  activeAgent: AgentProvider,
  controller: AbortController,
  epoch: number,
): ChatMessage {
  if (event.type !== 'approval_request') {
    return appendPart(message, mapNonApprovalAgentEvent(event, host.createId), host.createId);
  }
  if (host.approvalIds.has(event.id)) {
    throw new Error(`Duplicate approval id received: ${event.id}`);
  }
  host.approvalIds.add(event.id);
  const approvalPartId = host.createId('part');
  host.approvalErrors.delete(event.id);
  host.pendingApprovalEntries.delete(event.id);
  host.approvalEntries.set(event.id, {
    agent: activeAgent,
    controller,
    epoch,
    messageId: message.id,
    partId: approvalPartId,
    tool: event.tool,
  });
  return appendPart(
    message,
    {
      id: approvalPartId,
      type: 'approval',
      approvalId: event.id,
      tool: event.tool,
      input: event.args,
      description: event.description,
    },
    host.createId,
  );
}

async function consumeAgentEventsWithHost(
  host: ChatRunHost,
  activeAgent: AgentProvider,
  sentMessages: ChatMessage[],
  assistant: ChatMessage,
  controller: AbortController,
  epoch: number,
): Promise<ChatMessage> {
  let current = assistant;
  let turnState = reduceStreamedSurfaceTurn(createInitialStreamedSurfaceTurnState(), { type: 'TURN_START', turnId: assistant.id });
  host.onSurfaceTurnStateChange?.(turnState);
  try {
    for await (const event of activeAgent.chat(sentMessages, {
      signal: controller.signal,
      context: host.getChatContext(),
    })) {
      if (!host.isCurrentRun(epoch, controller)) break;
      if (event.type === 'done') break;
      if (event.type === 'tool_call') {
        const callId = ('callId' in event && typeof event.callId === 'string' ? event.callId : undefined) ?? `${event.tool}:${assistant.id}`;
        turnState = reduceStreamedSurfaceTurn(turnState, {
          type: 'TOOL_CALL_CHUNK',
          toolCallId: callId,
          toolName: event.tool,
          argsDelta: event.args ? JSON.stringify(event.args) : '',
        });
        host.onSurfaceTurnStateChange?.(turnState);
      } else if (event.type === 'tool_result') {
        const callId = ('callId' in event && typeof event.callId === 'string' ? event.callId : undefined) ?? `${event.tool}:${assistant.id}`;
        turnState = reduceStreamedSurfaceTurn(turnState, {
          type: 'TOOL_CALL_RESULT',
          toolCallId: callId,
          result: event.result.data ?? event.result.error,
        });
        host.onSurfaceTurnStateChange?.(turnState);
      }
      const latest = host.getMessages().find((message) => message.id === assistant.id) ?? current;
      current = applyAgentEventWithHost(host, latest, event, activeAgent, controller, epoch);
      host.replaceMessage(current);
    }
    turnState = reduceStreamedSurfaceTurn(turnState, { type: 'TURN_END' });
    host.onSurfaceTurnStateChange?.(turnState);
    return current;
  } catch (err) {
    turnState = reduceStreamedSurfaceTurn(turnState, {
      type: 'RUN_ERROR',
      message: err instanceof Error ? err.message : 'Agent stream failed',
    });
    host.onSurfaceTurnStateChange?.(turnState);
    throw err;
  }
}

async function consumeChatResultWithHost(
  host: ChatRunHost,
  activeProvider: ChatProvider,
  sentMessages: ChatMessage[],
  assistant: ChatMessage,
  controller: AbortController,
  epoch: number,
): Promise<ChatMessage> {
  let current = assistant;
  const response = activeProvider.sendMessage(sentMessages, {
    signal: controller.signal,
    context: host.getChatContext(),
  });
  if (isAsyncIterable(response)) {
    for await (const chunk of response) {
      if (!host.isCurrentRun(epoch, controller)) break;
      const latest = host.getMessages().find((message) => message.id === assistant.id) ?? current;
      current = appendPart(
        latest,
        typeof chunk === 'string' ? createTextPart(chunk, host.createId) : chunk,
        host.createId,
      );
      host.replaceMessage(current);
    }
    return current;
  }

  const resolved = await response;
  if (!host.isCurrentRun(epoch, controller)) return current;
  const parts = typeof resolved === 'string'
    ? (resolved ? [createTextPart(resolved, host.createId)] : [])
    : resolved.map((part) => ensurePartId(part, host.createId));
  current = { ...current, parts };
  host.replaceMessage(current);
  return current;
}

export async function runChatSendMessage(
  host: ChatRunHost,
  rawValue: string,
  attachments: ChatAttachment[],
): Promise<void> {
  const value = rawValue.trim();
  const activeAgent = host.getAgent();
  const activeProvider = host.getProvider();
  if ((value.length === 0 && attachments.length === 0) || host.getIsStreaming() || (!activeAgent && !activeProvider)) return;

  // 发起新一轮对话时作废上一轮尚未处理的审批请求。
  if (host.approvalEntries.size > 0 || host.hasAbortController()) host.invalidateActiveRun();
  host.approvalIds.clear();

  const { userMessage, assistantMessage } = createSubmittedTurnMessages(value, attachments, host.createId);
  const nextMessages = [...host.getMessages(), userMessage, assistantMessage];
  const sentMessages = nextMessages.filter((message) => message.parts.length > 0);

  host.clearComposerInputs();
  host.replaceMessages(nextMessages);

  const controller = new AbortController();
  const epoch = host.beginRun(controller);
  host.setStatusAnnouncement('Assistant response started.');

  let outcome: 'complete' | 'aborted' | 'failed' = 'complete';
  try {
    const completed = activeAgent
      ? await consumeAgentEventsWithHost(host, activeAgent, sentMessages, assistantMessage, controller, epoch)
      : activeProvider
        ? await consumeChatResultWithHost(host, activeProvider, sentMessages, assistantMessage, controller, epoch)
        : assistantMessage;
    if (!host.isCurrentRun(epoch, controller)) return;
    host.replaceMessage({
      ...completed,
      parts: completed.parts.map((part) => (
        part.type === 'reasoning' ? { ...part, streaming: false } : part
      )),
      status: 'complete',
    });
  } catch (error) {
    if (!host.isCurrentRun(epoch, controller)) return;
    const current = host.getMessages().find((message) => message.id === assistantMessage.id) ?? assistantMessage;
    host.invalidateRunApprovals(epoch, controller);
    if (error instanceof Error && error.name === 'AbortError') {
      outcome = 'aborted';
      host.replaceMessage(buildTerminalAssistantMessage(current, 'aborted', host.createId));
      return;
    }
    outcome = 'failed';
    host.replaceMessage(buildTerminalAssistantMessage(current, 'error', host.createId));
  } finally {
    host.endRun(epoch, controller, outcome);
  }
}

export async function runChatApprovalResponse(
  host: ChatRunHost,
  approvalId: string,
  partId: string | undefined,
  decision: ApprovalDecision,
  editedArgs?: Record<string, unknown>,
): Promise<void> {
  const entry = host.approvalEntries.get(approvalId);
  if (
    !entry
    || entry.partId !== partId
    || host.pendingApprovalEntries.has(approvalId)
    || !host.isActiveApproval(approvalId, entry)
  ) return;

  const respond = entry.agent.approveToolCall;
  if (!respond) {
    host.approvalErrors.set(approvalId, 'Approval failed: the agent does not provide an approval handler.');
    host.setStatusAnnouncement('Approval response failed.');
    return;
  }

  const pending = { entry, controller: new AbortController() };
  host.pendingApprovalEntries.set(approvalId, pending);
  host.approvalErrors.delete(approvalId);

  try {
    await respond.call(entry.agent, approvalId, decision === 'approved', {
      signal: pending.controller.signal,
      ...(editedArgs ? { editedArgs } : {}),
    });
    const approveCallback = host.getOnApproveAction?.();
    if (decision === 'approved' && editedArgs && approveCallback) {
      await approveCallback(approvalId, editedArgs);
    }
  } catch (error) {
    if (!pending.controller.signal.aborted && host.isActiveApproval(approvalId, entry)) {
      host.approvalErrors.set(approvalId, approvalErrorMessage(error));
      host.setStatusAnnouncement('Approval response failed.');
    }
    return;
  } finally {
    if (host.pendingApprovalEntries.get(approvalId) === pending) {
      host.pendingApprovalEntries.delete(approvalId);
    }
  }

  if (pending.controller.signal.aborted || !host.isActiveApproval(approvalId, entry)) return;
  host.approvalEntries.delete(approvalId);
  host.approvalErrors.delete(approvalId);
  host.replaceMessages(
    buildApprovalDecisionMessages(host.getMessages(), approvalId, entry, decision, host.createId, editedArgs),
  );
  host.setStatusAnnouncement(decision === 'approved'
    ? 'Tool execution approved.'
    : 'Tool execution rejected.');
}
