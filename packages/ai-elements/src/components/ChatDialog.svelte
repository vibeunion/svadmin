<script module lang="ts">
  export type {
    GeneratedComponentDefinition,
    GeneratedComponentProps,
    GeneratedComponentRegistry,
  } from '../generated-components.js';
  export type {
    ChatPersistenceOperation,
    ChatPersistenceErrorDetail,
    ChatDialogSurfaceCanvasContext,
  } from './chat-dialog-persistence.js';
</script>

<script lang="ts">
  import { definedOptions } from '@svadmin/core/options';
  import { captureAdminContext, useParsed } from '@svadmin/core';
  import { Bot, Maximize2, MessageCircle, Minus, Trash2, X } from '@lucide/svelte';
  import { onDestroy, tick, untrack } from 'svelte';
  import { SvelteMap } from 'svelte/reactivity';
  import type {
    AgentProvider,
    ChatAttachment,
    ChatContext,
    ChatMessage,
    ChatProvider,
  } from '../contracts.js';
  import Conversation from './Conversation.svelte';
  import ConversationContent from './ConversationContent.svelte';
  import ConversationEmptyState from './ConversationEmptyState.svelte';
  import Message from './Message.svelte';
  import MessageContent from './MessageContent.svelte';
  import MessageToolbar from './MessageToolbar.svelte';
  import ChatDialogThreadBar from './ChatDialogThreadBar.svelte';
  import PromptSlotBar from './PromptSlotBar.svelte';
  import PromptInput from './prompt-input/PromptInput.svelte';
  import Reasoning from './Reasoning.svelte';
  import Response from './Response.svelte';
  import { splitInlineSurfaceDslSegments } from '../inline-surface-dsl.js';
  import { compilePromptFromSlots, type PromptSlotValues } from '../prompt-slots.js';
  import Sources from './Sources.svelte';
  import Tool from './Tool.svelte';
  import { formatToolValue } from './tool/status.js';
  import { cn, safeResourceUrl } from '../utils.js';
  import {
    buildHistoryScopeToken,
    createPersistScheduler,
    flushPersistSnapshot,
    getChatStorage,
    parseStoredMessages,
    readStoredChatMessages,
    stripPendingApprovals,
    type AskAIEventDetail,
    type ChatDialogProps as Props,
    type ChatPersistenceOperation as PersistOperation,
  } from './chat-dialog-persistence.js';
  import {
    DEFAULT_CHAT_SUGGESTIONS as suggestions,
    ownsGlobalChatShortcut,
    resolveGeneratedComponentFromRegistry,
    runChatApprovalResponse,
    runChatSendMessage,
    scrollChatToBottomAfterUpdate,
    shouldStickChatToBottom,
    type ApprovalDecision,
    type ApprovalEntry,
    type ChatRunHost,
    type PendingApprovalEntry,
  } from './chat-dialog-stream.js';

  let {
    docked = false,
    defaultOpen = false,
    session,
    promptSlots = [],
    promptSlotValues,
    onPromptSlotChange,
    surfaceCanvas,
    persistKey,
    onPersist,
    onRestore,
    onPersistenceError,
    scope,
    ownerScope,
    componentRegistry = {},
    class: className = '',
  }: Props = $props();

  const generatedId = $props.id();
  const componentScope = $derived(scope ?? `svadmin-ai-chat-${generatedId}`);
  const panelId = `${generatedId}-panel`;
  const adminContext = captureAdminContext();
  const parsed = useParsed();
  const provider = $derived(adminContext.chatProvider);
  const agent = $derived(adminContext.agentProvider);
  const chatContext = $derived.by((): ChatContext => (definedOptions({
    currentResource: parsed.resource,
    selectedRecordId: parsed.id,
    currentView: parsed.action as ChatContext['currentView'],
    pathname: adminContext.currentPath(),
  })));

  let open = $state(untrack(() => defaultOpen));
  let minimized = $state(false);
  let inputValue = $state('');
  let localSlotValues = $state<PromptSlotValues>(untrack(() => promptSlotValues ?? {}));
  const activeSlotValues = $derived(promptSlotValues ?? localSlotValues);
  let inputAttachments = $state<ChatAttachment[]>([]);
  let messages = $state<ChatMessage[]>([]);
  let isStreaming = $state(false);
  const activeMessages = $derived(session ? session.messages : messages);
  const activeStreaming = $derived(session ? session.streaming : isStreaming);
  let chatRoot = $state<HTMLElement | null>(null);
  let launcherButton = $state<HTMLButtonElement | null>(null);
  let abortController: AbortController | null = null;
  let runEpoch = 0;
  let idCounter = 0;

  const approvalEntries = new Map<string, ApprovalEntry>();
  const approvalIds = new Set<string>();
  const approvalErrors = new SvelteMap<string, string>();
  const pendingApprovalEntries = new SvelteMap<string, PendingApprovalEntry>();

  let restoredHistoryScope = $state<string | null>(null);
  let restoredPersistKey = $state<string | null>(null);
  let restoredCallback: Props['onRestore'];
  let previousPersistCallback: Props['onPersist'];
  let hasPersistCallbackSnapshot = false;
  let persistBlockedScope: string | null = null;
  let persistenceError = $state<string | null>(null);
  let statusAnnouncement = $state('');

  const historyScopeToken = $derived.by(() =>
    buildHistoryScopeToken(
      () => adminContext.getDataProvider().getApiUrl(),
      adminContext.tenantCacheKey?.__svadminTenant,
      persistKey,
    ));
  const resolvedPersistKey = $derived(persistKey ? historyScopeToken : '');

  let previousRunScope: {
    tenantIdentity: string | number | undefined;
    chatProvider: ChatProvider | null;
    agentProvider: AgentProvider | null;
  } | undefined;

  function createId(prefix: string): string {
    idCounter += 1;
    return `${prefix}-${Date.now()}-${generatedId}-${idCounter}`;
  }

  function resolveGeneratedComponent(name: string, props: Record<string, unknown>) {
    return resolveGeneratedComponentFromRegistry(componentRegistry, name, props);
  }

  function reportPersistenceError(
    operation: PersistOperation,
    error: unknown,
    errorHandler = onPersistenceError,
  ): void {
    persistenceError = operation === 'restore'
      ? 'Conversation history could not be restored. New messages will not be saved until restoration succeeds.'
      : 'Conversation history could not be saved.';
    statusAnnouncement = persistenceError;
    errorHandler?.({ operation, error });
  }

  const persistScheduler = createPersistScheduler({
    isBlocked: () => persistBlockedScope === historyScopeToken,
    getPersistCallback: () => onPersist,
    getErrorHandler: () => onPersistenceError,
    getRestoredPersistKey: () => restoredPersistKey,
    getResolvedPersistKey: () => resolvedPersistKey,
    onPersistError: (operation, error, handler) => reportPersistenceError(operation, error, handler),
  });

  function replaceMessages(nextMessages: ChatMessage[], persist = true): void {
    const shouldScroll = shouldStickChatToBottom(chatRoot);
    messages = nextMessages;
    if (persist) persistScheduler.schedule(nextMessages);
    scrollChatToBottomAfterUpdate(() => chatRoot, shouldScroll);
  }

  function updateMessageById(
    messageId: string,
    update: (message: ChatMessage) => ChatMessage,
  ): boolean {
    const index = messages.findIndex((message) => message.id === messageId);
    if (index < 0) return false;
    const message = messages[index];
    if (!message) return false;
    const nextMessages = [...messages];
    nextMessages[index] = update(message);
    replaceMessages(nextMessages);
    return true;
  }

  function finishRestore(
    scopeToken: string,
    key: string,
    restoredMessages: ChatMessage[],
    persistRestoredMessages = false,
  ): void {
    if (historyScopeToken !== scopeToken || resolvedPersistKey !== key) return;
    replaceMessages(restoredMessages, false);
    restoredHistoryScope = scopeToken;
    restoredPersistKey = key;
    if (persistRestoredMessages) persistScheduler.schedule(restoredMessages);
  }

  function invalidateRunApprovals(epoch: number, controller: AbortController): void {
    for (const [approvalId, entry] of approvalEntries) {
      if (entry.epoch !== epoch || entry.controller !== controller) continue;
      approvalEntries.delete(approvalId);
      approvalErrors.delete(approvalId);
      const pending = pendingApprovalEntries.get(approvalId);
      if (pending?.entry === entry) {
        pending.controller.abort();
        pendingApprovalEntries.delete(approvalId);
      }
    }
  }

  function invalidateActiveRun({ persist = true }: { persist?: boolean } = {}): void {
    runEpoch += 1;
    const controller = abortController;
    abortController = null;
    isStreaming = false;
    controller?.abort();
    for (const entry of approvalEntries.values()) entry.controller.abort();
    for (const pending of pendingApprovalEntries.values()) pending.controller.abort();
    approvalEntries.clear();
    approvalIds.clear();
    approvalErrors.clear();
    pendingApprovalEntries.clear();

    const nextMessages = stripPendingApprovals(messages);
    const changed = nextMessages.some((message, index) => message !== messages[index]);
    if (changed) replaceMessages(nextMessages, persist);
    if (persist) persistScheduler.flushPending();
  }

  function isCurrentRun(epoch: number, controller: AbortController): boolean {
    return runEpoch === epoch
      && abortController === controller
      && !controller.signal.aborted;
  }

  $effect(() => {
    if (typeof window === 'undefined') return;
    const handler = (event: Event) => {
      const detail = (event as CustomEvent<string | AskAIEventDetail>).detail;
      if (!detail || typeof detail === 'string') return;
      const target = detail.scope ?? detail.target;
      const query = detail.query?.trim();
      if (!query || target !== componentScope) return;
      open = true;
      minimized = false;
      inputValue = query;
      void sendMessage(query, []);
    };
    window.addEventListener('svadmin:ask-ai', handler);
    return () => window.removeEventListener('svadmin:ask-ai', handler);
  });

  // 延迟持久化快照必须使用创建时捕获的回调，避免重渲染后写入旧作用域的回调。
  $effect.pre(() => {
    const callback = onPersist;
    untrack(() => {
      if (!hasPersistCallbackSnapshot) {
        previousPersistCallback = callback;
        hasPersistCallbackSnapshot = true;
        return;
      }
      if (previousPersistCallback === callback) return;
      persistScheduler.flushPending();
      previousPersistCallback = callback;
    });
  });

  // 按 API、类型化租户和 persistKey 隔离会话历史和运行时作用域。
  $effect.pre(() => {
    const scopeToken = historyScopeToken;
    const key = resolvedPersistKey;
    const restore = onRestore;
    untrack(() => {
      if (
        restoredHistoryScope === scopeToken
        && restoredPersistKey === key
        && restoredCallback === restore
      ) return;
      if (restoredHistoryScope !== null) persistScheduler.flushPending();
      invalidateActiveRun({ persist: false });
      restoredHistoryScope = null;
      restoredPersistKey = null;
      restoredCallback = restore;
      persistBlockedScope = null;
      persistenceError = null;

      if (restore) {
        try {
          finishRestore(scopeToken, key, parseStoredMessages(restore()), true);
        } catch (error) {
          persistBlockedScope = scopeToken;
          finishRestore(scopeToken, key, []);
          reportPersistenceError('restore', error);
        }
      } else {
        const restored = readStoredChatMessages(key);
        if (!restored.ok) {
          persistBlockedScope = scopeToken;
          finishRestore(scopeToken, key, []);
          reportPersistenceError('restore', restored.error);
        } else {
          finishRestore(scopeToken, key, restored.messages);
        }
      }
    });
  });

  // 即使持久化键不变，切换租户或 Provider 也必须作废在途请求。
  $effect.pre(() => {
    const nextRunScope = {
      tenantIdentity: adminContext.tenantCacheKey?.__svadminTenant,
      chatProvider: provider,
      agentProvider: agent,
    };
    untrack(() => {
      const previous = previousRunScope;
      previousRunScope = nextRunScope;
      if (!previous) return;
      if (
        Object.is(previous.tenantIdentity, nextRunScope.tenantIdentity)
        && previous.chatProvider === nextRunScope.chatProvider
        && previous.agentProvider === nextRunScope.agentProvider
      ) return;
      invalidateActiveRun();
    });
  });

  onDestroy(() => {
    invalidateActiveRun();
    persistScheduler.flushPending();
  });

  function replaceMessage(message: ChatMessage): void {
    updateMessageById(message.id, () => message);
  }

  function isActiveApproval(approvalId: string, entry: ApprovalEntry): boolean {
    return approvalEntries.get(approvalId) === entry
      && entry.epoch === runEpoch
      && !entry.controller.signal.aborted;
  }

  const runHost: ChatRunHost = {
    createId,
    getMessages: () => messages,
    getChatContext: () => chatContext,
    getAgent: () => agent,
    getProvider: () => provider,
    getIsStreaming: () => isStreaming,
    hasAbortController: () => Boolean(abortController),
    beginRun: (controller) => {
      abortController = controller;
      isStreaming = true;
      return ++runEpoch;
    },
    endRun: (epoch, controller, outcome) => {
      if (!isCurrentRun(epoch, controller)) return;
      abortController = null;
      isStreaming = false;
      statusAnnouncement = outcome === 'failed'
        ? 'Assistant response failed.'
        : outcome === 'aborted'
          ? 'Assistant response stopped.'
          : 'Assistant response complete.';
      persistScheduler.flushPending();
    },
    isCurrentRun,
    isActiveApproval,
    invalidateActiveRun,
    invalidateRunApprovals,
    clearComposerInputs: () => {
      inputValue = '';
      inputAttachments = [];
    },
    setStatusAnnouncement: (text) => {
      statusAnnouncement = text;
    },
    replaceMessages,
    replaceMessage,
    approvalEntries,
    approvalIds,
    approvalErrors,
    pendingApprovalEntries,
  };

  async function sendMessage(
    rawValue = inputValue,
    attachments = inputAttachments,
  ): Promise<void> {
    const finalPrompt = promptSlots.length > 0
      ? compilePromptFromSlots(promptSlots, activeSlotValues, rawValue).prompt
      : rawValue;
    if (session) {
      if (!finalPrompt.trim()) return;
      inputValue = '';
      inputAttachments = [];
      await session.send(finalPrompt, chatContext);
      return;
    }
    return runChatSendMessage(runHost, finalPrompt, attachments);
  }

  function respondToApproval(
    approvalId: string,
    partId: string | undefined,
    decision: ApprovalDecision,
  ): Promise<void> {
    return runChatApprovalResponse(runHost, approvalId, partId, decision);
  }

  function stopStreaming(): void {
    if (session) {
      session.abort();
      statusAnnouncement = 'Assistant response stopped.';
      return;
    }
    if (!abortController && !isStreaming) return;
    invalidateActiveRun();
    statusAnnouncement = 'Assistant response stopped.';
    persistScheduler.flushPending();
  }

  function clearChat(): void {
    invalidateActiveRun({ persist: false });
    persistScheduler.cancelPending();
    persistBlockedScope = null;
    persistenceError = null;
    replaceMessages([], false);
    statusAnnouncement = 'Conversation cleared.';
    const key = restoredPersistKey ?? resolvedPersistKey;
    const callback = onPersist;
    if (callback) {
      flushPersistSnapshot(
        { sink: 'callback', key, messages: [], callback },
        (op, err, handler) => reportPersistenceError(op, err, handler),
      );
    } else if (key) {
      try {
        getChatStorage()?.removeItem(key);
      } catch (error) {
        reportPersistenceError('persist', error);
      }
    }
  }

  function openDialog(): void {
    open = true;
    minimized = false;
    void tick().then(() => chatRoot?.querySelector<HTMLTextAreaElement>('textarea')?.focus());
  }

  function closeDialog(): void {
    open = false;
    void tick().then(() => launcherButton?.focus());
  }

  function handleGlobalKeydown(event: KeyboardEvent): void {
    if ((!provider && !agent && !session) || !ownsGlobalChatShortcut(event, ownerScope, componentScope)) return;
    event.preventDefault();
    if (open && !minimized) {
      closeDialog();
    } else {
      openDialog();
    }
  }
</script>

<svelte:window onkeydown={handleGlobalKeydown} />

{#if provider || agent || session}
  <div
    bind:this={chatRoot}
    class={cn('svadmin-ai contents', className)}
    data-svadmin-chat-scope={componentScope}
    data-svadmin-chat-visible={open ? 'true' : 'false'}
  >
    {#if !open}
      <button
        bind:this={launcherButton}
        type="button"
        class={cn(
          'svadmin-ai__button z-[9998] shadow-lg',
          docked
            ? 'relative size-9 p-0'
            : 'fixed bottom-4 right-4 size-12 rounded-full p-0 sm:bottom-6 sm:right-6',
        )}
        aria-label="Open AI assistant"
        aria-controls={panelId}
        aria-expanded="false"
        onclick={openDialog}
      >
        <MessageCircle size={20} aria-hidden="true" />
        {#if activeMessages.some((message) => message.role === 'assistant')}
          <span class="svadmin-ai__sr-only">Conversation has replies</span>
        {/if}
      </button>
    {/if}

    {#if open}
      <section
        id={panelId}
        class={cn(
          'svadmin-ai__surface fixed bottom-3 right-3 z-[9998] flex max-w-[calc(100vw-1.5rem)] flex-col overflow-hidden shadow-xl sm:bottom-6 sm:right-6',
          minimized
            ? 'h-auto w-[min(18rem,calc(100vw-1.5rem))]'
            : 'h-[min(42rem,calc(100dvh-1.5rem))] w-[min(42rem,calc(100vw-1.5rem))]',
        )}
        aria-label="AI assistant"
        aria-busy={activeStreaming}
      >
        <header class="flex shrink-0 items-center justify-between gap-3 border-b border-border/70 bg-card px-4 py-3 text-card-foreground">
          <div class="flex min-w-0 items-center gap-2">
            <span class="flex size-8 shrink-0 items-center justify-center rounded-md bg-muted text-muted-foreground" aria-hidden="true">
              <Bot size={16} />
            </span>
            <div class="min-w-0">
              <h2 class="truncate text-sm font-semibold">AI assistant</h2>
              <p class="svadmin-ai__muted truncate text-xs" aria-live="polite">
                {activeStreaming ? 'Generating response' : (chatContext.currentResource ?? 'Workspace')}
              </p>
            </div>
          </div>
          <div class="flex shrink-0 items-center" role="toolbar" aria-label="AI assistant controls">
            <div class="flex items-center gap-0.5">
              {#if !session && activeMessages.length > 0}
                <button
                  type="button"
                  class="svadmin-ai__icon-button"
                  aria-label="Clear conversation"
                  title="Clear conversation"
                  onclick={clearChat}
                >
                  <Trash2 size={14} strokeWidth={1.75} aria-hidden="true" />
                </button>
              {/if}
              <button
                type="button"
                class="svadmin-ai__icon-button"
                aria-label={minimized ? 'Expand AI assistant' : 'Minimize AI assistant'}
                title={minimized ? 'Expand AI assistant' : 'Minimize AI assistant'}
                aria-expanded={!minimized}
                onclick={() => { minimized = !minimized; }}
              >
                {#if minimized}
                  <Maximize2 size={14} strokeWidth={1.75} aria-hidden="true" />
                {:else}
                  <Minus size={14} strokeWidth={1.75} aria-hidden="true" />
                {/if}
              </button>
            </div>
            <span class="mx-1.5 h-4 w-px bg-border/70" aria-hidden="true"></span>
            <button
              type="button"
              class="svadmin-ai__icon-button svadmin-ai__icon-button--close"
              aria-label="Close AI assistant"
              title="Close AI assistant"
              onclick={closeDialog}
            >
              <X size={14} strokeWidth={1.75} aria-hidden="true" />
            </button>
          </div>
        </header>

        {#if !minimized}
          {#if session}
            <ChatDialogThreadBar {session} disabled={activeStreaming} />
          {/if}
          {#if persistenceError}
            <div class="border-b border-destructive/25 bg-destructive/10 px-4 py-2 text-xs text-destructive" role="alert">
              {persistenceError}
            </div>
          {/if}
          <Conversation messages={[...activeMessages]} isStreaming={activeStreaming} class="min-h-0 flex-1 rounded-none border-0">
            <ConversationContent class="gap-2">
              {#if activeMessages.length === 0}
                <ConversationEmptyState>
                  <div class="space-y-1">
                    <h3 class="text-sm font-medium">How can I help?</h3>
                    <p class="svadmin-ai__muted text-sm">Ask about the current resource, record, or workflow.</p>
                  </div>
                  <div class="mt-3 flex w-full max-w-72 flex-col gap-2">
                    {#each suggestions as suggestion (suggestion)}
                      <button
                        type="button"
                        class="svadmin-ai__button svadmin-ai__button--ghost min-h-9 justify-start px-3 text-left text-xs"
                        onclick={() => { inputValue = suggestion; }}
                      >
                        {suggestion}
                      </button>
                    {/each}
                  </div>
                </ConversationEmptyState>
              {/if}

              {#each activeMessages as message (message.id)}
                <Message from={message.role} id={message.id}>
                  <MessageContent class={message.role === 'user' ? 'bg-primary text-primary-foreground' : ''}>
                    {#if message.parts.length === 0 && message.status === 'streaming'}
                      <p class="svadmin-ai__muted text-sm">Thinking…</p>
                    {/if}
                    {#each message.parts as part, partIndex (part.id ?? `${message.id}-part-${partIndex}`)}
                      {#if part.type === 'text'}
                        {@const partStreaming = message.status === 'streaming' && partIndex === message.parts.length - 1}
                        {#if surfaceCanvas && message.role === 'assistant' && part.text.includes('```surface-dsl')}
                          {#each splitInlineSurfaceDslSegments(part.text) as segment, segIdx (`${message.id}-${partIndex}-seg-${segIdx}`)}
                            {#if segment.kind === 'markdown'}
                              <Response text={segment.text} streaming={partStreaming && segIdx === splitInlineSurfaceDslSegments(part.text).length - 1} />
                            {:else}
                              <div class="my-2" data-testid="chat-inline-surface-canvas" data-surface-complete={segment.complete ? 'true' : 'false'}>
                                {@render surfaceCanvas({ dsl: segment.dsl, complete: segment.complete, streaming: partStreaming && !segment.complete })}
                              </div>
                            {/if}
                          {/each}
                        {:else}
                          <Response text={part.text} streaming={partStreaming} />
                        {/if}
                      {:else if part.type === 'reasoning'}
                        <Reasoning
                          text={part.text}
                          streaming={message.status === 'streaming' && part.streaming !== false}
                          open={message.status === 'streaming' && part.streaming !== false}
                        />
                      {:else if part.type === 'tool-call'}
                        <Tool part={part} />
                      {:else if part.type === 'tool-result'}
                        <Tool
                          name={part.tool}
                          output={part.output ?? part.error}
                          state={part.error ? 'output-error' : 'output-available'}
                          open={Boolean(part.error)}
                        />
                      {:else if part.type === 'source'}
                        <Sources sources={[part.source]} />
                      {:else if part.type === 'image'}
                        {@const imageUrl = safeResourceUrl(part.src)}
                        {#if imageUrl}
                          <img
                            src={imageUrl}
                            alt={part.alt ?? 'Generated image'}
                            class="max-h-80 max-w-full rounded border border-border object-contain"
                            width={part.width}
                            height={part.height}
                            loading="lazy"
                          />
                        {:else}
                          <span class="svadmin-ai__muted text-xs">Image unavailable</span>
                        {/if}
                      {:else if part.type === 'file'}
                        {@const fileUrl = safeResourceUrl(part.file.url)}
                        {#if fileUrl}
                          <a
                            href={fileUrl}
                            class="inline-flex min-h-8 items-center text-primary underline underline-offset-4"
                            download={part.file.name}
                            rel="external"
                          >
                            {part.file.name}
                          </a>
                        {:else}
                          <span class="inline-flex min-h-8 items-center text-sm">{part.file.name}</span>
                        {/if}
                      {:else if part.type === 'approval'}
                        {#if part.approved === undefined}
                          {@const approvalError = approvalErrors.get(part.approvalId)}
                          {@const approvalPending = pendingApprovalEntries.has(part.approvalId)}
                          <div class="svadmin-ai__surface my-2 space-y-3 p-3" role="group" aria-label={part.description}>
                            <div>
                              <p class="text-sm font-medium">Approval required</p>
                              <p class="svadmin-ai__muted mt-1 text-xs">{part.description}</p>
                              <p class="mt-2 text-xs font-medium">Tool: {part.tool}</p>
                              <pre
                                class="mt-2 max-h-48 overflow-auto rounded bg-muted p-2 text-xs"
                                aria-label={`Arguments for ${part.tool}`}
                              >{formatToolValue(part.input)}</pre>
                            </div>
                            <div class="flex flex-wrap gap-2">
                              <button
                                type="button"
                                class="svadmin-ai__button min-h-8 px-3 text-xs"
                                aria-label={`Approve: ${part.description}`}
                                disabled={approvalPending}
                                onclick={() => void respondToApproval(part.approvalId, part.id, 'approved')}
                              >
                                {approvalPending ? 'Submitting…' : 'Approve'}
                              </button>
                              <button
                                type="button"
                                class="svadmin-ai__button svadmin-ai__button--danger min-h-8 px-3 text-xs"
                                aria-label={`Reject: ${part.description}`}
                                disabled={approvalPending}
                                onclick={() => void respondToApproval(part.approvalId, part.id, 'rejected')}
                              >
                                Reject
                              </button>
                            </div>
                            {#if approvalError}
                              <p class="text-xs text-destructive" role="alert">{approvalError}</p>
                            {/if}
                          </div>
                        {:else}
                          <Tool
                            name={part.tool}
                            input={part.input}
                            state={part.approved ? 'approval-responded' : 'output-denied'}
                            output={part.approved ? 'Approved' : 'Rejected'}
                            open={true}
                          />
                        {/if}
                      {:else if part.type === 'component'}
                        {@const generated = resolveGeneratedComponent(part.name, part.props)}
                        {#if 'error' in generated && generated.error === 'unavailable'}
                          <div class="rounded border border-border bg-muted p-3 text-xs" role="status">
                            Component unavailable: {part.name}
                          </div>
                        {:else if 'error' in generated}
                          <div class="rounded border border-border bg-muted p-3 text-xs" role="status">
                            Component invalid: {part.name}
                          </div>
                        {:else}
                          <svelte:boundary>
                            <generated.component {...generated.props} />
                            {#snippet failed()}
                              <div class="rounded border border-border bg-muted p-3 text-xs" role="status">
                                Component failed: {part.name}
                              </div>
                            {/snippet}
                          </svelte:boundary>
                        {/if}
                      {/if}
                    {/each}
                  </MessageContent>
                  <MessageToolbar>
                    <span>{message.status ?? 'complete'}</span>
                  </MessageToolbar>
                </Message>
              {/each}
            </ConversationContent>
          </Conversation>

          <footer class="shrink-0 border-t border-border/70 bg-card p-3">
            {#if promptSlots.length > 0}
              <PromptSlotBar
                slots={promptSlots}
                values={activeSlotValues}
                disabled={activeStreaming}
                onchange={(nextVals) => {
                  localSlotValues = nextVals;
                  onPromptSlotChange?.(nextVals);
                }}
              />
            {/if}
            <PromptInput
              bind:value={inputValue}
              bind:attachments={inputAttachments}
              disabled={activeStreaming}
              loading={activeStreaming}
              placeholder="Type a message…"
              ariaLabel="Message AI assistant"
              onsubmit={(detail) => { void sendMessage(detail.value, detail.attachments); }}
              onstop={stopStreaming}
            />
          </footer>
        {/if}
      </section>
    {/if}
    <p class="svadmin-ai__sr-only" aria-live="polite">{statusAnnouncement}</p>
  </div>
{/if}
