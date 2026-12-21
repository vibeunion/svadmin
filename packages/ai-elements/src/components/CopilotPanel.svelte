<script module lang="ts">
  import type {
    CopilotFeedbackRating as TurnFeedbackRating,
    CopilotTurnAttachment,
  } from './CopilotTurnItem.svelte';

  export type CopilotAttachmentItem = CopilotTurnAttachment;
  export type CopilotFeedbackRating = TurnFeedbackRating;
  export type { CopilotPanelSlot, CopilotSemanticResolver } from '../copilot-panel-helpers.js';
</script>

<script lang="ts">
  import { definedOptions } from '@svadmin/core/options';
  import { captureAdminContext, useParsed, type ResourceDefinition } from '@svadmin/core';
  import { Paperclip, RefreshCcw, Send, Sparkles, Square, Trash2, X } from '@lucide/svelte';
  import { tick, untrack, type Snippet } from 'svelte';
  import { slide } from 'svelte/transition';
  import type { PendingGenerativeApproval } from '../chat-session.svelte.js';
  import {
    createFallbackChatProvider,
    createQueuedChatController,
    type QueuedChatController,
  } from '../chat-provider-queue.js';
  import type { ChatContext, ChatMessagePart, ChatProvider } from '../contracts.js';
  import {
    activeBranchOfTurn,
    buildCopilotLeafUserMessage,
    createLiveHistoryChatProvider,
    extractApprovalDiffEntries,
    resolveSemanticAnatomy,
    type CopilotSemanticResolver as PanelSemanticResolver,
  } from '../copilot-panel-helpers.js';
  import {
    applyComposerSuggestion,
    buildCopilotSuggestionItems,
    detectComposerTrigger,
    extractClipboardFiles,
    finalizeRunningThoughtNodes,
    foldChatPartIntoThoughtNodes,
    readMultimodalCopilotFiles,
    type CopilotSuggestionItem,
  } from '../copilot-rich-ux.js';
  import {
    expandInlineSlotTokens,
    extractInlineSlotChips,
    insertInlineSlotToken,
    stopWebSpeech,
    updateInlineSlotTokenValue,
  } from '../inline-prompt-slots.js';
  import type { LiveOpenUIFenceSnapshot } from '../live-openui-fence.js';
  import {
    resolveCumulativeOpenUIMarkdown,
    wrapAssistantOpenUIStateEnvelope,
    type PersistedOpenUIEnvelopeState,
  } from '../openui-chat-loop.js';
  import {
    compilePromptFromSlots,
    deriveResourcePromptSlots,
    type PromptSlotValues,
  } from '../prompt-slots.js';
  import CopilotSuggestionMenu from './CopilotSuggestionMenu.svelte';
  import CopilotTurnItem, {
    type CopilotBranchedTurn,
    type CopilotTurnBranchVersion,
  } from './CopilotTurnItem.svelte';
  import PromptSlotBar from './PromptSlotBar.svelte';
  import VoiceInput from './VoiceInput.svelte';
  import { cn } from '../utils.js';

  const COPILOT_SLOTS = ['root', 'header', 'contextBar', 'thread', 'composer'] as const;

  type Props = {
    open?: boolean;
    class?: string;
    style?: string;
    classNames?: PanelSemanticResolver;
    styles?: PanelSemanticResolver;
    resources?: readonly ResourceDefinition[];
    enablePromptSlots?: boolean;
    enableVoiceInput?: boolean;
    enableOpenUIMultiTurn?: boolean;
    activeOpenUIState?: PersistedOpenUIEnvelopeState | null;
    autoAnalyzeOnOpen?: boolean;
    fallbackProviders?: readonly ChatProvider[];
    suggestions?: readonly string[];
    pendingApprovals?: readonly PendingGenerativeApproval[];
    onResolveApproval?: (approvalId: string, approved: boolean) => void;
    onFeedback?: (turnId: string, rating: CopilotFeedbackRating, prompt: string, responseText: string) => void;
    liveSurfaceSnippet?: Snippet<[LiveOpenUIFenceSnapshot]>;
  };

  let {
    open = $bindable(false),
    class: className = '',
    style: rootStyle,
    classNames,
    styles,
    resources,
    enablePromptSlots = true,
    enableVoiceInput = true,
    enableOpenUIMultiTurn = true,
    activeOpenUIState = null,
    autoAnalyzeOnOpen = true,
    fallbackProviders = [],
    suggestions,
    pendingApprovals = [],
    onResolveApproval,
    onFeedback,
    liveSurfaceSnippet,
  }: Props = $props();

  const adminContext = captureAdminContext();
  const parsed = useParsed();
  const baseProvider = $derived(adminContext.chatProvider);
  const provider = $derived.by<ChatProvider | null>(() => {
    if (!baseProvider) return null;
    if (!fallbackProviders || fallbackProviders.length === 0) return baseProvider;
    return createFallbackChatProvider([baseProvider, ...fallbackProviders]);
  });

  const effectiveResources = $derived<readonly ResourceDefinition[]>(
    resources ?? adminContext.resources ?? [],
  );
  const chatContext = $derived<ChatContext>(definedOptions({
    currentResource: parsed.resource,
    selectedRecordId: parsed.id,
    currentView: parsed.action,
    pathname: adminContext.currentPath(),
  }));

  const slotPack = $derived(
    enablePromptSlots ? deriveResourcePromptSlots(effectiveResources, chatContext.currentResource) : { slots: [], initialValues: {} },
  );
  let slotValues = $derived<PromptSlotValues>({ ...slotPack.initialValues });

  const effectiveSuggestions = $derived.by<readonly string[]>(() => {
    if (suggestions && suggestions.length > 0) return suggestions;
    const res = chatContext.currentResource;
    return res
      ? [`Summarize anomalies in ${res}`, `Suggest filters for high-priority ${res}`, `Draft an operational dashboard for ${res}`]
      : ['Summarize workspace health & key risks', 'Highlight top bottlenecks across resources'];
  });

  let followUpDraft = $state('');
  let composerInputEl = $state<HTMLInputElement | null>(null);
  let caretPos = $state(0);
  let suggestionActiveIdx = $state(0);
  let suggestionDismissed = $state(false);
  let dragActive = $state(false);
  let draftAttachments = $state<CopilotAttachmentItem[]>([]);
  let turns = $state<CopilotBranchedTurn[]>([]);
  let turnSeq = 0;
  let branchSeq = 0;
  let attachSeq = 0;

  const slotMap = $derived(
    resolveSemanticAnatomy({
      component: 'CopilotPanel',
      slots: COPILOT_SLOTS,
      props: { open, dragActive, turnCount: turns.length },
      baseStyle: rootStyle,
      classNames,
      styles,
    }),
  );

  const inlineChips = $derived(extractInlineSlotChips(followUpDraft, slotPack.slots, slotValues));
  const activeTrigger = $derived(
    suggestionDismissed ? null : detectComposerTrigger(followUpDraft, caretPos || followUpDraft.length),
  );
  const suggestionItems = $derived(
    buildCopilotSuggestionItems({
      trigger: activeTrigger,
      resources: effectiveResources,
      ...(chatContext.currentResource ? { currentResource: chatContext.currentResource } : {}),
      ...(chatContext.selectedRecordId !== undefined ? { selectedRecordId: chatContext.selectedRecordId } : {}),
    }),
  );

  let activeController: QueuedChatController | null = null;
  let controllerProviderRef: ChatProvider | null = null;

  function latestOpenUIProgramBeforeRequest(requestId: string): string | null {
    if (!enableOpenUIMultiTurn) return null;
    let latest: string | null = activeOpenUIState?.program ?? null;
    for (const t of turns) {
      if (t.branches.some((b) => b.requestId === requestId)) break;
      const b = activeBranchOfTurn(t);
      if (b?.openUIProgram) latest = b.openUIProgram;
    }
    return latest;
  }

  function updateBranchByRequest(
    requestId: string,
    updater: (b: CopilotTurnBranchVersion) => CopilotTurnBranchVersion,
  ): void {
    turns = turns.map((turn) => {
      if (!turn.branches.some((b) => b.requestId === requestId)) return turn;
      return { ...turn, branches: turn.branches.map((b) => (b.requestId === requestId ? updater(b) : b)) };
    });
  }

  function ensureController(currentProvider: ChatProvider): QueuedChatController {
    if (activeController && controllerProviderRef === currentProvider) return activeController;
    activeController?.clearQueue();
    activeController?.cancelActive();
    controllerProviderRef = currentProvider;
    const liveHistoryProvider = createLiveHistoryChatProvider({
      baseProvider: currentProvider,
      getTurns: () => turns,
      getEnableMultiTurn: () => enableOpenUIMultiTurn,
      getActiveOpenUIState: () => activeOpenUIState,
    });
    activeController = createQueuedChatController({
      provider: liveHistoryProvider,
      onSnapshotChange: (snap) => {
        const queuedSet = new Set(snap.queuedRequestIds);
        turns = turns.map((turn) => ({
          ...turn,
          branches: turn.branches.map((b) => {
            if (b.requestId === snap.activeRequestId && b.status === 'queued') return { ...b, status: 'streaming' };
            if (b.status === 'queued' && !queuedSet.has(b.requestId) && b.requestId !== snap.activeRequestId) {
              return { ...b, status: 'cancelled' };
            }
            return b;
          }),
        }));
      },
      onChunk: (requestId, part) => {
        if (part.type === 'text' && typeof part.text === 'string') {
          const priorProgram = latestOpenUIProgramBeforeRequest(requestId);
          updateBranchByRequest(requestId, (b) => {
            const nextRaw = `${b.text}${part.text}`;
            const cumulative = enableOpenUIMultiTurn
              ? resolveCumulativeOpenUIMarkdown(priorProgram, nextRaw)
              : { displayMarkdown: nextRaw, latestProgram: null };
            return {
              ...b,
              status: 'streaming',
              text: nextRaw,
              displayMarkdown: cumulative.displayMarkdown,
              openUIProgram: cumulative.latestProgram,
            };
          });
          return;
        }
        updateBranchByRequest(requestId, (b) => {
          const folded = foldChatPartIntoThoughtNodes(b.thoughtNodes ?? [], b.thoughtClocks ?? {}, part);
          return { ...b, status: 'streaming', thoughtNodes: folded.nodes, thoughtClocks: folded.clocks };
        });
      },
    });
    return activeController;
  }

  const hasActiveStream = $derived(turns.some((t) => t.branches.some((b) => b.status === 'streaming')));
  const queuedCount = $derived(turns.reduce((acc, t) => acc + t.branches.filter((b) => b.status === 'queued').length, 0));

  function cancelAllRequests(): void {
    stopWebSpeech();
    activeController?.clearQueue();
    activeController?.cancelActive();
  }

  function clearScope(): void {
    cancelAllRequests();
    turns = [];
    draftAttachments = [];
  }

  function close(): void {
    open = false;
    clearScope();
  }

  function attachRequestCompletionHandlers(
    requestId: string,
    resultPromise: Promise<readonly ChatMessagePart[]>,
  ): void {
    void resultPromise
      .then((parts) => {
        updateBranchByRequest(requestId, (b) => {
          if (b.status === 'cancelled') return b;
          const settledThoughts = finalizeRunningThoughtNodes(b.thoughtNodes ?? [], 'success');
          if (parts.length === 0 && !b.text && settledThoughts.length === 0) return { ...b, status: 'cancelled' };
          const persistedText =
            enableOpenUIMultiTurn && b.openUIProgram
              ? wrapAssistantOpenUIStateEnvelope(b.displayMarkdown ?? b.text, {
                  surfaceId: activeOpenUIState?.surfaceId ?? 'copilot_surface',
                  paramValues: activeOpenUIState?.paramValues ?? {},
                  program: b.openUIProgram,
                })
              : b.text;
          return { ...b, text: persistedText, thoughtNodes: settledThoughts, status: 'complete' };
        });
      })
      .catch(() => {
        updateBranchByRequest(requestId, (b) => ({
          ...b,
          status: 'error',
          thoughtNodes: finalizeRunningThoughtNodes(b.thoughtNodes ?? [], 'error'),
          text: b.text || 'Failed to generate insights for this context.',
          displayMarkdown: b.displayMarkdown || b.text || 'Failed to generate insights for this context.',
        }));
      });
  }

  function enqueuePrompt(
    scopedProvider: ChatProvider,
    scopedContext: ChatContext,
    prompt: string,
    displayPrompt?: string,
    attachments: readonly CopilotAttachmentItem[] = [],
    forkExistingTurnId?: string,
  ): void {
    const ctrl = ensureController(scopedProvider);
    branchSeq += 1;
    const branchId = `branch-${branchSeq}`;
    const history = buildCopilotLeafUserMessage(branchId, prompt, attachments);
    const initialStatus: CopilotTurnBranchVersion['status'] =
      ctrl.getSnapshot().activeRequestId !== null ? 'queued' : 'streaming';
    const handle = ctrl.enqueue(history, { context: scopedContext });
    const branchEntry: CopilotTurnBranchVersion = {
      branchId,
      requestId: handle.requestId,
      prompt: displayPrompt ?? prompt,
      text: '',
      status: initialStatus,
    };

    if (forkExistingTurnId) {
      turns = turns.map((t) => {
        if (t.id !== forkExistingTurnId) return t;
        const nextBranches = [...t.branches, branchEntry];
        return { ...t, activeBranchIndex: nextBranches.length - 1, branches: nextBranches };
      });
    } else {
      turnSeq += 1;
      turns = [...turns, { id: `turn-${turnSeq}`, attachments: [...attachments], activeBranchIndex: 0, branches: [branchEntry] }];
    }
    attachRequestCompletionHandlers(handle.requestId, handle.result);
  }

  function requestInsights(scopedProvider: ChatProvider, scopedContext: ChatContext): void {
    const prompt = `Analyze the current admin context and provide three concise operational insights or suggestions.\nResource: ${scopedContext.currentResource ?? 'Dashboard'}\nView: ${scopedContext.currentView ?? 'List'}\nRecord ID: ${scopedContext.selectedRecordId ?? 'None'}\nUse bullet points and do not include introductory text.`;
    enqueuePrompt(scopedProvider, scopedContext, prompt, `Initial insights · ${scopedContext.currentResource ?? 'Dashboard'}`);
  }

  function refresh(): void {
    if (!provider) return;
    clearScope();
    requestInsights(provider, definedOptions({
      currentResource: chatContext.currentResource,
      selectedRecordId: chatContext.selectedRecordId,
      currentView: chatContext.currentView,
      pathname: chatContext.pathname,
    }));
  }

  function submitDraft(rawText?: string): void {
    if (!provider) return;
    const candidate = expandInlineSlotTokens(rawText ?? followUpDraft, slotValues);
    const compiled = compilePromptFromSlots(slotPack.slots, slotValues, candidate);
    if (!compiled.prompt && draftAttachments.length === 0) return;
    const finalPrompt = compiled.prompt || 'Inspect attached files';
    const capturedAttachments = [...draftAttachments];
    if (rawText === undefined) {
      followUpDraft = '';
      caretPos = 0;
      draftAttachments = [];
    }
    enqueuePrompt(
      provider,
      definedOptions({
        currentResource: compiled.activeSlots['resource'] ?? chatContext.currentResource,
        selectedRecordId: chatContext.selectedRecordId,
        currentView: chatContext.currentView,
        pathname: chatContext.pathname,
      }),
      finalPrompt,
      candidate.trim() || finalPrompt,
      capturedAttachments,
    );
  }

  function selectSuggestion(item: CopilotSuggestionItem): void {
    if (!activeTrigger) return;
    const applied = applyComposerSuggestion(followUpDraft, activeTrigger, item);
    followUpDraft = applied.nextDraft;
    caretPos = applied.nextCaret;
    suggestionActiveIdx = 0;
    void tick().then(() => {
      composerInputEl?.focus();
      composerInputEl?.setSelectionRange(applied.nextCaret, applied.nextCaret);
    });
  }

  function handleComposerKeydown(event: KeyboardEvent): void {
    if (suggestionItems.length === 0 || !activeTrigger) return;
    if (event.key === 'ArrowDown') {
      event.preventDefault();
      suggestionActiveIdx = (suggestionActiveIdx + 1) % suggestionItems.length;
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      suggestionActiveIdx = (suggestionActiveIdx - 1 + suggestionItems.length) % suggestionItems.length;
    } else if (event.key === 'Tab' || event.key === 'Enter') {
      const picked = suggestionItems[suggestionActiveIdx] ?? suggestionItems[0];
      if (picked) {
        event.preventDefault();
        selectSuggestion(picked);
      }
    } else if (event.key === 'Escape') {
      event.preventDefault();
      suggestionDismissed = true;
    }
  }

  async function ingestFiles(files: Iterable<File>): Promise<void> {
    const read = await readMultimodalCopilotFiles(files, () => {
      attachSeq += 1;
      return `att-${attachSeq}`;
    });
    if (read.length > 0) draftAttachments = [...draftAttachments, ...read];
  }

  async function handleFileSelect(event: Event): Promise<void> {
    const input = event.currentTarget as HTMLInputElement;
    await ingestFiles(Array.from(input.files ?? []));
    input.value = '';
  }

  async function handleClipboardPaste(event: ClipboardEvent): Promise<void> {
    const files = extractClipboardFiles(event.clipboardData);
    if (files.length === 0) return;
    event.preventDefault();
    await ingestFiles(files);
  }

  async function handlePanelDrop(event: DragEvent): Promise<void> {
    event.preventDefault();
    dragActive = false;
    const files = Array.from(event.dataTransfer?.files ?? []);
    if (files.length > 0) await ingestFiles(files);
  }

  function handleEditTurnAndBranch(turnId: string, editedPrompt: string): void {
    if (!provider) return;
    const target = turns.find((t) => t.id === turnId);
    if (!target) return;
    const expanded = expandInlineSlotTokens(editedPrompt, slotValues);
    enqueuePrompt(provider, chatContext, expanded, expanded, target.attachments, turnId);
  }

  function handleRegenerateTurn(turnId: string): void {
    if (!provider) return;
    const target = turns.find((t) => t.id === turnId);
    const branch = target ? activeBranchOfTurn(target) : undefined;
    if (!target || !branch) return;
    enqueuePrompt(provider, chatContext, branch.prompt, branch.prompt, target.attachments, turnId);
  }

  function handleFeedbackChange(turnId: string, rating: CopilotFeedbackRating): void {
    let promptText = '';
    let answerText = '';
    turns = turns.map((t) => {
      if (t.id !== turnId) return t;
      return {
        ...t,
        branches: t.branches.map((b, idx) => {
          if (idx !== t.activeBranchIndex) return b;
          promptText = b.prompt;
          answerText = b.displayMarkdown ?? b.text;
          return { ...b, feedback: rating };
        }),
      };
    });
    onFeedback?.(turnId, rating, promptText, answerText);
  }

  $effect(() => {
    const scopedProvider = provider;
    const scopedContext: ChatContext = definedOptions({
      currentResource: chatContext.currentResource,
      selectedRecordId: chatContext.selectedRecordId,
      currentView: chatContext.currentView,
      pathname: chatContext.pathname,
    });
    const tenant = adminContext.tenantCacheKey?.__svadminTenant;
    const shouldFetch = open;
    void tenant;
    untrack(() => {
      clearScope();
      if (shouldFetch && scopedProvider && autoAnalyzeOnOpen) requestInsights(scopedProvider, scopedContext);
    });
    return cancelAllRequests;
  });
</script>

{#if open}
  <aside
    class={cn('svadmin-ai svadmin-ai__surface fixed inset-y-0 right-0 z-40 flex w-full max-w-sm flex-col rounded-none border-y-0 border-r-0 shadow-xl', dragActive && 'ring-2 ring-primary', slotMap.classes.root, className)}
    style={slotMap.styles.root}
    aria-label="Copilot panel"
    data-slot="copilot-panel-root"
    data-drag-active={dragActive ? 'true' : undefined}
    ondragover={(e) => { e.preventDefault(); dragActive = true; }}
    ondragleave={() => { dragActive = false; }}
    ondrop={(e) => void handlePanelDrop(e)}
    transition:slide={{ axis: 'x', duration: 240 }}
  >
    <header class={cn('flex min-h-14 items-center justify-between border-b border-border bg-muted/20 px-4', slotMap.classes.header)} style={slotMap.styles.header} data-slot="copilot-panel-header">
      <div class="flex items-center gap-2">
        <h2 class="flex items-center gap-2 font-semibold"><Sparkles class="size-4 text-primary" aria-hidden="true" />Copilot</h2>
        {#if queuedCount > 0}
          <span class="rounded-full bg-primary/15 px-2 py-0.5 text-[11px] font-medium text-primary" data-testid="copilot-queue-badge">+{queuedCount} queued</span>
        {/if}
      </div>
      <div class="flex items-center gap-1">
        {#if turns.length > 0}
          <button type="button" class="svadmin-ai__icon-button" aria-label="Clear conversation" title="Clear conversation" onclick={clearScope}><Trash2 size={13} strokeWidth={1.75} aria-hidden="true" /></button>
        {/if}
        <button type="button" class="svadmin-ai__icon-button svadmin-ai__icon-button--close" aria-label="Close copilot" title="Close copilot" onclick={close}><X size={14} strokeWidth={1.75} aria-hidden="true" /></button>
      </div>
    </header>

    <dl class={cn('grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 border-b border-border bg-muted/10 px-4 py-3 text-xs', slotMap.classes.contextBar)} style={slotMap.styles.contextBar} data-slot="copilot-panel-context-bar">
      <dt class="text-muted-foreground">Resource</dt><dd class="truncate font-mono text-foreground">{chatContext.currentResource ?? 'Dashboard'}</dd>
      <dt class="text-muted-foreground">View</dt><dd class="truncate font-mono capitalize text-foreground">{chatContext.currentView ?? 'List'}</dd>
      {#if chatContext.selectedRecordId !== undefined}
        <dt class="text-muted-foreground">Record ID</dt><dd class="truncate font-mono text-foreground">{chatContext.selectedRecordId}</dd>
      {/if}
    </dl>

    <div class={cn('min-h-0 flex-1 overflow-y-auto p-4', slotMap.classes.thread)} style={slotMap.styles.thread} aria-live="polite" aria-busy={hasActiveStream} data-slot="copilot-panel-thread">
      {#if pendingApprovals.length > 0}
        <div class="svadmin-copilot-approvals" role="region" aria-label="Pending mutation approvals">
          {#each pendingApprovals as item (item.id)}
            {@const diffRows = extractApprovalDiffEntries(item.operation)}
            <div class="svadmin-copilot-approval-card" data-testid="copilot-approval-{item.id}">
              <div class="svadmin-copilot-approval-title">Confirm <code>{item.operation.kind}</code> on <code>{item.operation.resource}</code></div>
              {#if diffRows.length > 0}
                <dl class="svadmin-copilot-diff-list" data-testid="copilot-approval-diff-{item.id}">
                  {#each diffRows as row (row.key)}<div class="svadmin-copilot-diff-row"><dt>{row.key}</dt><dd>{row.nextVal}</dd></div>{/each}
                </dl>
              {/if}
              <div class="svadmin-copilot-approval-actions">
                <button type="button" class="svadmin-copilot-btn svadmin-copilot-btn--primary" onclick={() => onResolveApproval?.(item.id, true)}>Approve</button>
                <button type="button" class="svadmin-copilot-btn" onclick={() => onResolveApproval?.(item.id, false)}>Reject</button>
              </div>
            </div>
          {/each}
        </div>
      {/if}

      <div class="mb-3 flex items-center justify-between">
        <h3 class="text-xs font-semibold uppercase text-muted-foreground">Smart insights & Thread</h3>
        <button type="button" class="svadmin-ai__button svadmin-ai__button--ghost min-h-8 px-2" aria-label="Refresh insights" disabled={!provider} onclick={refresh}>
          <RefreshCcw class={cn('size-3.5', hasActiveStream && 'animate-spin')} aria-hidden="true" />
        </button>
      </div>

      {#if provider && effectiveSuggestions.length > 0}
        <div class="mb-3 flex flex-wrap gap-1.5" role="group" aria-label="Suggested prompts" data-testid="copilot-suggestions">
          {#each effectiveSuggestions as suggestion (suggestion)}
            <button type="button" class="svadmin-copilot-chip" data-copilot-suggestion={suggestion} onclick={() => submitDraft(suggestion)}>{suggestion}</button>
          {/each}
        </div>
      {/if}

      {#if !provider}
        <p class="svadmin-ai__muted py-4 text-center text-sm">ChatProvider is not configured.</p>
      {:else if turns.length === 0}
        <p class="svadmin-ai__muted py-4 text-center text-sm">Ask a question, type / or @, or paste a file.</p>
      {:else}
        <div class="space-y-3" data-testid="copilot-turn-list">
          {#each turns as turn (turn.id)}
            <CopilotTurnItem
              {turn}
              {...(liveSurfaceSnippet ? { liveSurfaceSnippet } : {})}
              onCancelQueued={(reqId) => { activeController?.cancelQueued(reqId); updateBranchByRequest(reqId, (b) => ({ ...b, status: 'cancelled' })); }}
              onEditSubmit={handleEditTurnAndBranch}
              onRegenerate={handleRegenerateTurn}
              onBranchSelect={(tid, idx) => { turns = turns.map((t) => (t.id === tid ? { ...t, activeBranchIndex: idx } : t)); }}
              onFeedbackChange={handleFeedbackChange}
            />
          {/each}
        </div>
      {/if}
    </div>

    {#if provider}
      <form class={cn('svadmin-copilot-composer border-t border-border p-4', slotMap.classes.composer)} style={slotMap.styles.composer} data-slot="copilot-panel-composer" onsubmit={(e) => { e.preventDefault(); submitDraft(); }}>
        {#if enablePromptSlots && slotPack.slots.length > 0}
          <PromptSlotBar slots={slotPack.slots} bind:values={slotValues} disabled={false} />
          <div class="flex flex-wrap gap-1" data-testid="copilot-inline-slot-inserters">
            {#each slotPack.slots as slotDef (slotDef.key)}
              <button type="button" class="svadmin-copilot-slot-pill" data-insert-inline-slot={slotDef.key} onclick={() => { followUpDraft = insertInlineSlotToken(followUpDraft, slotDef.key, slotValues[slotDef.key]); caretPos = followUpDraft.length; }}>+[{slotDef.key}]</button>
            {/each}
          </div>
        {/if}
        {#if inlineChips.length > 0}
          <div class="flex flex-wrap gap-1.5" data-testid="copilot-inline-slot-chips">
            {#each inlineChips as chip (chip.key)}
              <label class="svadmin-copilot-inline-fill">
                <span>{chip.label}:</span>
                <input type="text" aria-label="Fill inline token {chip.key}" value={chip.resolvedValue} oninput={(e) => { followUpDraft = updateInlineSlotTokenValue(followUpDraft, chip.key, (e.currentTarget as HTMLInputElement).value); }} />
              </label>
            {/each}
          </div>
        {/if}
        {#if suggestionItems.length > 0}
          <CopilotSuggestionMenu items={suggestionItems} activeIndex={suggestionActiveIdx} onSelect={selectSuggestion} />
        {/if}
        {#if draftAttachments.length > 0}
          <div class="flex flex-wrap items-center gap-1.5" data-testid="copilot-attachments-bar">
            {#each draftAttachments as att (att.id)}
              <span class="svadmin-copilot-att-chip" data-copilot-attachment={att.name}>
                {#if att.imageDataUrl}<img src={att.imageDataUrl} alt={att.name} class="svadmin-copilot-att-mini-thumb" />{/if}
                <span class="truncate max-w-[8rem]">{att.name}</span>
                <button type="button" aria-label="Remove {att.name}" onclick={() => { draftAttachments = draftAttachments.filter((i) => i.id !== att.id); }}>×</button>
              </span>
            {/each}
          </div>
        {/if}
        <div class="svadmin-copilot-input-row">
          <label class="svadmin-copilot-btn px-2" title="Attach context file">
            <input type="file" multiple class="sr-only" aria-label="Attach file" data-testid="copilot-attach-input" onchange={(e) => void handleFileSelect(e)} />
            <Paperclip size={13} aria-hidden="true" />
          </label>
          <input
            bind:this={composerInputEl}
            type="text"
            class="svadmin-copilot-input"
            aria-label="Ask Copilot"
            placeholder={hasActiveStream ? 'Type to queue next follow-up…' : 'Ask, type / or @, or paste screenshot…'}
            bind:value={followUpDraft}
            oninput={(e) => { caretPos = (e.currentTarget as HTMLInputElement).selectionStart ?? followUpDraft.length; suggestionDismissed = false; suggestionActiveIdx = 0; }}
            onclick={(e) => { caretPos = (e.currentTarget as HTMLInputElement).selectionStart ?? followUpDraft.length; }}
            onkeydown={handleComposerKeydown}
            onpaste={(e) => void handleClipboardPaste(e)}
          />
          {#if enableVoiceInput}
            <VoiceInput class="h-8 px-2 text-xs" onresult={(tr) => { const t = tr.trim(); if (t) followUpDraft = followUpDraft.trim() ? `${followUpDraft.trim()} ${t}` : t; }} />
          {/if}
          {#if hasActiveStream}
            <button type="button" class="svadmin-copilot-btn" aria-label="Stop active stream" data-testid="copilot-stop-active" onclick={() => activeController?.cancelActive()}><Square size={12} aria-hidden="true" /></button>
          {/if}
          <button type="submit" class="svadmin-copilot-btn svadmin-copilot-btn--primary" aria-label="Send copilot query"><Send size={14} aria-hidden="true" /></button>
        </div>
      </form>
    {/if}
  </aside>
{/if}

<style>
  .svadmin-copilot-approvals { display: flex; flex-direction: column; gap: 0.5rem; margin-bottom: 0.75rem; }
  .svadmin-copilot-approval-card { padding: 0.625rem 0.75rem; border: 1px solid var(--border); border-radius: 0.25rem; background: var(--card); font-size: 0.75rem; }
  .svadmin-copilot-approval-title { margin-bottom: 0.375rem; color: var(--foreground); font-weight: 500; }
  .svadmin-copilot-diff-list { margin: 0 0 0.5rem; padding: 0.375rem 0.5rem; border-radius: 0.25rem; background: var(--muted); display: grid; gap: 0.1875rem; font-family: ui-monospace, monospace; font-size: 0.6875rem; }
  .svadmin-copilot-diff-row { display: flex; justify-content: space-between; gap: 0.5rem; }
  .svadmin-copilot-diff-row dt { color: var(--muted-foreground); }
  .svadmin-copilot-diff-row dd { margin: 0; color: var(--foreground); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
  .svadmin-copilot-approval-actions { display: flex; gap: 0.5rem; }
  .svadmin-copilot-chip { padding: 0.25rem 0.5rem; border: 1px solid var(--border); border-radius: 999px; background: var(--card); color: var(--muted-foreground); font-size: 0.6875rem; cursor: pointer; text-align: start; }
  .svadmin-copilot-chip:hover { border-color: var(--primary); color: var(--primary); }
  .svadmin-copilot-slot-pill { padding: 0.125rem 0.375rem; border: 1px dashed var(--border); border-radius: 0.25rem; background: transparent; color: var(--muted-foreground); font-family: ui-monospace, monospace; font-size: 0.625rem; cursor: pointer; }
  .svadmin-copilot-slot-pill:hover { border-color: var(--primary); color: var(--primary); }
  .svadmin-copilot-inline-fill { display: inline-flex; align-items: center; gap: 0.25rem; padding: 0.125rem 0.375rem; border: 1px solid var(--border); border-radius: 0.25rem; background: var(--muted); font-size: 0.6875rem; color: var(--foreground); }
  .svadmin-copilot-inline-fill input { width: 5.5rem; border: 0; background: transparent; color: var(--primary); font-family: ui-monospace, monospace; font-size: 0.6875rem; outline: none; }
  .svadmin-copilot-att-chip { display: inline-flex; align-items: center; gap: 0.3125rem; padding: 0.125rem 0.5rem; border: 1px solid var(--border); border-radius: 999px; background: var(--muted); font-size: 0.6875rem; color: var(--foreground); }
  .svadmin-copilot-att-mini-thumb { width: 1.125rem; height: 1.125rem; object-fit: cover; border-radius: 0.1875rem; }
  .svadmin-copilot-composer { display: flex; flex-direction: column; gap: 0.375rem; background: var(--card); }
  .svadmin-copilot-input-row { display: flex; align-items: center; gap: 0.375rem; }
  .svadmin-copilot-input { flex: 1; min-width: 0; height: 2rem; padding: 0 0.625rem; border: 1px solid var(--border); border-radius: 0.25rem; background: var(--background, transparent); color: var(--foreground); font-size: 0.8125rem; outline: none; }
  .svadmin-copilot-input:focus { border-color: var(--primary); }
  .svadmin-copilot-btn { display: inline-flex; align-items: center; justify-content: center; height: 2rem; padding: 0 0.625rem; border: 1px solid var(--border); border-radius: 0.25rem; background: var(--card); color: var(--foreground); font-size: 0.75rem; font-weight: 500; cursor: pointer; }
  .svadmin-copilot-btn--primary { border-color: var(--primary); background: var(--primary); color: var(--primary-foreground, #ffffff); }
  .svadmin-copilot-btn:disabled { opacity: 0.5; cursor: not-allowed; }
</style>
