<script module lang="ts">
  import type {
    CopilotFeedbackRating as TurnFeedbackRating,
    CopilotTurnAttachment,
  } from './CopilotTurnItem.svelte';

  export type CopilotAttachmentItem = CopilotTurnAttachment;
  export type CopilotFeedbackRating = TurnFeedbackRating;
  export type { CopilotPanelSlot, CopilotSemanticResolver } from '../copilot-panel-helpers.js';
  import type { CopilotPromptGroup as _CopilotPromptGroup, CopilotPromptPlaybookItem as _CopilotPromptPlaybookItem } from './CopilotPromptPlaybook.svelte';
  import type { CopilotReferenceItem as _CopilotReferenceItem } from './CopilotReferenceDrawer.svelte';
  export type CopilotPromptGroup = _CopilotPromptGroup;
  export type CopilotPromptPlaybookItem = _CopilotPromptPlaybookItem;
  export type CopilotReferenceItem = _CopilotReferenceItem;
</script>

<script lang="ts">
  import { definedOptions } from '@svadmin/core/options';
  import { captureAdminContext, useParsed, type ResourceDefinition } from '@svadmin/core';
  import { History, Paperclip, Plus, RefreshCcw, Send, Sparkles, Square, Trash2, X } from '@lucide/svelte';
  import { tick, untrack, type Snippet } from 'svelte';
  import { slide } from 'svelte/transition';
  import type { PendingGenerativeApproval } from '../chat-session.svelte.js';
  import { createFallbackChatProvider } from '../chat-provider-queue.js';
  import type { ChatContext, ChatProvider } from '../contracts.js';
  import {
    DEFAULT_COPILOT_SKILLS,
    computeVirtualizedTurnWindow,
    decoratePromptWithSkillAndSwitches,
    deriveCopilotSessionTitle,
    loadPersistedCopilotSessions,
    matchCopilotSessionShortcut,
    savePersistedCopilotSessions,
    shouldStickCopilotThreadToBottom,
    type CopilotConversationSession,
    type CopilotSkillMode,
    type CopilotSwitchOption,
  } from '../copilot-conversations.js';
  import {
    activeBranchOfTurn,
    buildCopilotLeafUserMessage,
    extractApprovalDiffEntries,
    resolveSemanticAnatomy,
    type CopilotSemanticResolver as PanelSemanticResolver,
  } from '../copilot-panel-helpers.js';
  import {
    applyComposerSuggestion,
    buildCopilotSuggestionItems,
    detectComposerTrigger,
    extractClipboardFiles,
    readMultimodalCopilotFiles,
    type CopilotSuggestionItem,
  } from '../copilot-rich-ux.js';
  import { estimateContextTokenBudget } from '../conversation-virtual-budget.js';
  import { createCopilotSessionControllerPool } from '../copilot-session-runtime.js';
  import type { ThoughtToolRendererRegistry } from '../copilot-tool-cards.js';
  import {
    expandInlineSlotTokens,
    extractInlineSlotChips,
    insertInlineSlotToken,
    stopWebSpeech,
    updateInlineSlotTokenValue,
  } from '../inline-prompt-slots.js';
  import type { LiveOpenUIFenceSnapshot } from '../live-openui-fence.js';
  import type { PersistedOpenUIEnvelopeState } from '../openui-chat-loop.js';
  import type { StreamedSurfaceTurnState } from '../openui-tool-stream-state.js';
  import {
    compilePromptFromSlots,
    deriveResourcePromptSlots,
    type PromptSlotValues,
  } from '../prompt-slots.js';
  import CopilotConversationsDrawer from './CopilotConversationsDrawer.svelte';
  import CopilotPromptPlaybook, { type CopilotPromptGroup as PromptGroup } from './CopilotPromptPlaybook.svelte';
  import CopilotReferenceDrawer, { type CopilotReferenceItem as ReferenceItem } from './CopilotReferenceDrawer.svelte';
  import CopilotSkillBar from './CopilotSkillBar.svelte';
  import CopilotSuggestionMenu from './CopilotSuggestionMenu.svelte';
  import type { CopilotSpeechConfig } from '../structured-slot-composer.js';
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
    speechConfig?: CopilotSpeechConfig;
    enableOpenUIMultiTurn?: boolean;
    activeOpenUIState?: PersistedOpenUIEnvelopeState | null;
    autoAnalyzeOnOpen?: boolean;
    persistSessions?: boolean;
    storageScopeKey?: string;
    initialTurns?: readonly CopilotBranchedTurn[];
    skills?: readonly CopilotSkillMode[];
    switches?: readonly CopilotSwitchOption[];
    toolRenderers?: ThoughtToolRendererRegistry;
    enableStructuredToolCards?: boolean;
    virtualizeThreshold?: number;
    maxContextTokens?: number;
    fallbackProviders?: readonly ChatProvider[];
    suggestions?: readonly string[];
    /** 层级化业务场景 Prompts 剧本组 */
    promptGroups?: readonly PromptGroup[];
    /** 输入器顶部可折叠上下文引用抽屉项 */
    references?: readonly ReferenceItem[];
    referenceDrawerOpen?: boolean;
    onRemoveReference?: (id: string) => void;
    pendingApprovals?: readonly PendingGenerativeApproval[];
    onResolveApproval?: (approvalId: string, approved: boolean) => void;
    artifactAutoOpen?: boolean;
    onArtifactAutoOpen?: (state: StreamedSurfaceTurnState) => void;
    onSurfaceTurnStateChange?: (state: StreamedSurfaceTurnState) => void;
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
    speechConfig,
    enableOpenUIMultiTurn = true,
    activeOpenUIState = null,
    autoAnalyzeOnOpen = true,
    persistSessions = false,
    storageScopeKey,
    initialTurns = [],
    skills = DEFAULT_COPILOT_SKILLS,
    switches = [],
    toolRenderers,
    enableStructuredToolCards = true,
    virtualizeThreshold = 40,
    maxContextTokens = 128_000,
    fallbackProviders = [],
    suggestions,
    promptGroups = [],
    references = [],
    referenceDrawerOpen = $bindable(true),
    onRemoveReference,
    pendingApprovals = [],
    artifactAutoOpen = true,
    onArtifactAutoOpen,
    onSurfaceTurnStateChange,
    onResolveApproval,
    onFeedback,
    liveSurfaceSnippet,
  }: Props = $props();

  const adminContext = captureAdminContext();
  const parsed = useParsed();
  const baseProvider = $derived(adminContext.chatProvider);
  const provider = $derived.by<ChatProvider | null>(() => {
    if (!baseProvider) return null;
    return fallbackProviders.length > 0 ? createFallbackChatProvider([baseProvider, ...fallbackProviders]) : baseProvider;
  });

  const effectiveResources = $derived<readonly ResourceDefinition[]>(resources ?? adminContext.resources ?? []);
  const chatContext = $derived<ChatContext>(definedOptions({
    currentResource: parsed.resource,
    selectedRecordId: parsed.id,
    currentView: parsed.action,
    pathname: adminContext.currentPath(),
  }));
  const effectiveScopeKey = $derived(storageScopeKey ?? String(adminContext.tenantCacheKey?.__svadminTenant ?? 'default'));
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
  let threadViewportEl = $state<HTMLDivElement | null>(null);
  let threadScrollTop = $state(0);
  let threadViewportHeight = $state(480);
  let stickToBottom = $state(true);
  let measuredTurnHeights = $state<Record<string, number>>({});
  let caretPos = $state(0);
  let suggestionActiveIdx = $state(0);
  let suggestionDismissed = $state(false);
  let dragActive = $state(false);
  let draftAttachments = $state<CopilotAttachmentItem[]>([]);
  let sessionsDrawerOpen = $state(false);
  let sessions = $state<CopilotConversationSession[]>([]);
  let activeSessionId = $state('session-1');
  let activeSkillId = $state<string | null>(null);
  let switchValues = $state<Record<string, boolean>>({});
  let turns = $state<CopilotBranchedTurn[]>(untrack(() => [...initialTurns]));
  let turnSeq = 0;
  let branchSeq = 0;
  let attachSeq = 0;
  let sessionSeq = 1;

  const slotMap = $derived(resolveSemanticAnatomy({
    component: 'CopilotPanel',
    slots: COPILOT_SLOTS,
    props: { open, dragActive, turnCount: turns.length },
    baseStyle: rootStyle,
    classNames,
    styles,
  }));

  const virtualWindow = $derived(computeVirtualizedTurnWindow({
    turns,
    measuredHeights: measuredTurnHeights,
    scrollTop: threadScrollTop,
    viewportHeight: threadViewportHeight,
    virtualizeThreshold,
  }));

  const inlineChips = $derived(extractInlineSlotChips(followUpDraft, slotPack.slots, slotValues));
  const activeTrigger = $derived(suggestionDismissed ? null : detectComposerTrigger(followUpDraft, caretPos || followUpDraft.length));
  const suggestionItems = $derived(buildCopilotSuggestionItems({
    trigger: activeTrigger,
    resources: effectiveResources,
    ...(chatContext.currentResource ? { currentResource: chatContext.currentResource } : {}),
    ...(chatContext.selectedRecordId !== undefined ? { selectedRecordId: chatContext.selectedRecordId } : {}),
  }));

  function syncActiveSessionRecord(nextTurns: readonly CopilotBranchedTurn[] = turns): void {
    if (!persistSessions) return;
    const now = Date.now();
    const updated: CopilotConversationSession = {
      id: activeSessionId,
      title: deriveCopilotSessionTitle(nextTurns, chatContext.currentResource),
      ...(chatContext.currentResource ? { resource: chatContext.currentResource } : {}),
      createdAt: sessions.find((s) => s.id === activeSessionId)?.createdAt ?? now,
      updatedAt: now,
      turns: nextTurns,
      activeSkillId,
      switchValues: { ...switchValues },
    };
    sessions = sessions.some((s) => s.id === activeSessionId)
      ? sessions.map((s) => (s.id === activeSessionId ? updated : s))
      : [updated, ...sessions];
    savePersistedCopilotSessions(effectiveScopeKey, sessions);
  }

  const controllerPool = createCopilotSessionControllerPool({
    getEnableMultiTurn: () => enableOpenUIMultiTurn,
    getActiveOpenUIState: () => activeOpenUIState,
    getArtifactTurnOptions: () => ({ artifactAutoOpen }),
    onSurfaceTurnStateChange: (sid, st, autoOpenedNow) => {
      if (sid !== activeSessionId) return;
      onSurfaceTurnStateChange?.(st);
      if (autoOpenedNow) onArtifactAutoOpen?.(st);
    },
    getTurnsForSession: (sid) => (sid === activeSessionId ? turns : (sessions.find((s) => s.id === sid)?.turns ?? [])),
    setTurnsForSession: (sid, updater) => {
      if (sid === activeSessionId) {
        turns = updater(turns);
        syncActiveSessionRecord(turns);
        if (stickToBottom && threadViewportEl) {
          void tick().then(() => { if (threadViewportEl) threadViewportEl.scrollTop = threadViewportEl.scrollHeight; });
        }
      } else if (persistSessions) {
        sessions = sessions.map((s) => (s.id === sid ? { ...s, turns: updater(s.turns), updatedAt: Date.now() } : s));
        savePersistedCopilotSessions(effectiveScopeKey, sessions);
      }
    },
  });

  const hasActiveStream = $derived(turns.some((t) => t.branches.some((b) => b.status === 'streaming')));
  const queuedCount = $derived(turns.reduce((acc, t) => acc + t.branches.filter((b) => b.status === 'queued').length, 0));

  function clearScope(): void {
    stopWebSpeech();
    controllerPool.cancelSession(activeSessionId);
    turns = [];
    draftAttachments = [];
    syncActiveSessionRecord([]);
  }

  function createNewSession(): void {
    syncActiveSessionRecord(turns);
    sessionSeq += 1;
    activeSessionId = `session-${Date.now()}-${sessionSeq}`;
    turns = [];
    draftAttachments = [];
    syncActiveSessionRecord([]);
  }

  function selectSession(sessionId: string): void {
    if (sessionId === activeSessionId) return;
    syncActiveSessionRecord(turns);
    const target = sessions.find((s) => s.id === sessionId);
    if (!target) return;
    activeSessionId = target.id;
    turns = [...target.turns];
    activeSkillId = target.activeSkillId ?? null;
    switchValues = { ...(target.switchValues ?? {}) };
  }

  function deleteSession(sessionId: string): void {
    controllerPool.deleteSession(sessionId);
    const remaining = sessions.filter((s) => s.id !== sessionId);
    if (remaining.length === 0) {
      sessionSeq += 1;
      activeSessionId = `session-${Date.now()}-${sessionSeq}`;
      turns = [];
      sessions = [];
      syncActiveSessionRecord([]);
      return;
    }
    sessions = remaining;
    const firstRemaining = remaining[0];
    if (activeSessionId === sessionId && firstRemaining) {
      activeSessionId = firstRemaining.id;
      turns = [...firstRemaining.turns];
    }
    savePersistedCopilotSessions(effectiveScopeKey, sessions);
  }

  export function dismissArtifactAutoOpen(): StreamedSurfaceTurnState { return controllerPool.dismissArtifactPanel(activeSessionId); }

  function close(): void {
    open = false;
    if (!persistSessions) clearScope();
    else syncActiveSessionRecord(turns);
  }

  function enqueuePrompt(
    scopedProvider: ChatProvider,
    scopedContext: ChatContext,
    prompt: string,
    displayPrompt?: string,
    attachments: readonly CopilotAttachmentItem[] = [],
    forkExistingTurnId?: string,
  ): void {
    const targetSessionId = activeSessionId;
    const ctrl = controllerPool.ensure(scopedProvider, targetSessionId);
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
      turns = turns.map((t) =>
        t.id === forkExistingTurnId
          ? { ...t, activeBranchIndex: t.branches.length, branches: [...t.branches, branchEntry] }
          : t,
      );
    } else {
      turnSeq += 1;
      turns = [...turns, { id: `turn-${turnSeq}`, attachments: [...attachments], activeBranchIndex: 0, branches: [branchEntry] }];
    }
    syncActiveSessionRecord(turns);
    controllerPool.attachCompletion(targetSessionId, handle.requestId, handle.result);
  }

  function requestInsights(scopedProvider: ChatProvider, scopedContext: ChatContext): void {
    const prompt = `Analyze the current admin context and provide three concise operational insights or suggestions.\nResource: ${scopedContext.currentResource ?? 'Dashboard'}\nView: ${scopedContext.currentView ?? 'List'}\nRecord ID: ${scopedContext.selectedRecordId ?? 'None'}\nUse bullet points and do not include introductory text.`;
    enqueuePrompt(scopedProvider, scopedContext, prompt, `Initial insights · ${scopedContext.currentResource ?? 'Dashboard'}`);
  }

  function refresh(): void {
    if (!provider) return;
    clearScope();
    requestInsights(provider, chatContext);
  }

  function submitDraft(rawText?: string): void {
    if (!provider) return;
    const candidate = expandInlineSlotTokens(rawText ?? followUpDraft, slotValues);
    const compiled = compilePromptFromSlots(slotPack.slots, slotValues, candidate);
    if (!compiled.prompt && draftAttachments.length === 0) return;
    const basePrompt = compiled.prompt || 'Inspect attached files';
    const refContextBlock =
      references.length > 0
        ? `\n[Referenced Context]\n${references.map((r) => `- ${r.title}${r.snippet ? `: ${r.snippet}` : ''}`).join('\n')}\n`
        : '';
    const decoratedPrompt = decoratePromptWithSkillAndSwitches(`${basePrompt}${refContextBlock}`, {
      activeSkill: skills.find((s) => s.id === activeSkillId) ?? null,
      switches,
      switchValues,
    });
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
      decoratedPrompt,
      candidate.trim() || basePrompt,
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

  function handlePanelKeydown(event: KeyboardEvent): void {
    if (!persistSessions) return;
    const shortcut = matchCopilotSessionShortcut(event, sessions);
    if (!shortcut) return;
    event.preventDefault();
    if (shortcut.type === 'toggle_drawer') sessionsDrawerOpen = !sessionsDrawerOpen;
    else if (shortcut.type === 'new_session') createNewSession();
    else selectSession(shortcut.sessionId);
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
      if (picked) { event.preventDefault(); selectSuggestion(picked); }
    } else if (event.key === 'Escape') {
      event.preventDefault();
      suggestionDismissed = true;
    }
  }

  async function ingestFiles(files: Iterable<File>): Promise<void> {
    const read = await readMultimodalCopilotFiles(files, () => `att-${++attachSeq}`);
    if (read.length > 0) draftAttachments = [...draftAttachments, ...read];
  }

  function measureTurnRow(node: HTMLElement, turnId: string) {
    const update = () => {
      const h = node.offsetHeight;
      if (h > 0 && measuredTurnHeights[turnId] !== h) measuredTurnHeights = { ...measuredTurnHeights, [turnId]: h };
    };
    update();
    const ro = typeof globalThis.ResizeObserver !== 'undefined' ? new globalThis.ResizeObserver(update) : null;
    ro?.observe(node);
    return { destroy() { ro?.disconnect(); } };
  }

  function handleFeedbackChange(turnId: string, rating: CopilotFeedbackRating): void {
    let promptText = '';
    let answerText = '';
    turns = turns.map((t) =>
      t.id !== turnId
        ? t
        : {
            ...t,
            branches: t.branches.map((b, idx) => {
              if (idx !== t.activeBranchIndex) return b;
              promptText = b.prompt;
              answerText = b.displayMarkdown ?? b.text;
              return { ...b, feedback: rating };
            }),
          },
    );
    syncActiveSessionRecord(turns);
    onFeedback?.(turnId, rating, promptText, answerText);
  }

  $effect(() => {
    const scopedProvider = provider;
    const scopedContext = chatContext;
    const scopeKey = effectiveScopeKey;
    const shouldFetch = open;
    untrack(() => {
      if (persistSessions) {
        const loaded = loadPersistedCopilotSessions(scopeKey);
        const firstLoaded = loaded[0];
        if (firstLoaded) {
          sessions = [...loaded];
          activeSessionId = firstLoaded.id;
          turns = [...firstLoaded.turns];
          activeSkillId = firstLoaded.activeSkillId ?? null;
          switchValues = { ...(firstLoaded.switchValues ?? {}) };
          return;
        }
        turns = initialTurns.length > 0 ? [...initialTurns] : [];
        syncActiveSessionRecord(turns);
        if (shouldFetch && scopedProvider && autoAnalyzeOnOpen && turns.length === 0) requestInsights(scopedProvider, scopedContext);
        return;
      }
      if (initialTurns.length > 0) { turns = [...initialTurns]; return; }
      clearScope();
      if (shouldFetch && scopedProvider && autoAnalyzeOnOpen) requestInsights(scopedProvider, scopedContext);
    });
    return () => { stopWebSpeech(); controllerPool.cancelAll(); };
  });
</script>

{#if open}
  <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
  <aside
    class={cn('svadmin-ai svadmin-ai__surface fixed inset-y-0 right-0 z-40 flex w-full max-w-sm flex-col rounded-none border-y-0 border-r-0 shadow-xl', dragActive && 'ring-2 ring-primary', slotMap.classes.root, className)}
    style={slotMap.styles.root}
    aria-label="Copilot panel"
    data-slot="copilot-panel-root"
    data-drag-active={dragActive ? 'true' : undefined}
    onkeydown={handlePanelKeydown}
    ondragover={(e) => { e.preventDefault(); dragActive = true; }}
    ondragleave={() => { dragActive = false; }}
    ondrop={(e) => { e.preventDefault(); dragActive = false; const files = Array.from(e.dataTransfer?.files ?? []); if (files.length > 0) void ingestFiles(files); }}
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
        {#if persistSessions}
          <button type="button" class="svadmin-ai__icon-button" aria-label="New conversation" title="New conversation (Alt+N)" data-testid="copilot-header-new-session" onclick={createNewSession}><Plus size={13} strokeWidth={1.75} aria-hidden="true" /></button>
          <button type="button" class="svadmin-ai__icon-button" aria-label="Toggle conversations" aria-expanded={sessionsDrawerOpen} title="Conversations (Cmd/Ctrl+K)" data-testid="copilot-header-sessions-toggle" onclick={() => { sessionsDrawerOpen = !sessionsDrawerOpen; }}><History size={13} strokeWidth={1.75} aria-hidden="true" /></button>
        {/if}
        {#if turns.length > 0}
          <button type="button" class="svadmin-ai__icon-button" aria-label="Clear conversation" title="Clear conversation" onclick={clearScope}><Trash2 size={13} strokeWidth={1.75} aria-hidden="true" /></button>
        {/if}
        <button type="button" class="svadmin-ai__icon-button svadmin-ai__icon-button--close" aria-label="Close copilot" title="Close copilot" onclick={close}><X size={14} strokeWidth={1.75} aria-hidden="true" /></button>
      </div>
    </header>

    {#if persistSessions && sessionsDrawerOpen}
      <CopilotConversationsDrawer
        {sessions}
        {activeSessionId}
        onSelectSession={selectSession}
        onNewSession={createNewSession}
        onDeleteSession={deleteSession}
      />
    {/if}

    <dl class={cn('grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 border-b border-border bg-muted/10 px-4 py-3 text-xs', slotMap.classes.contextBar)} style={slotMap.styles.contextBar} data-slot="copilot-panel-context-bar">
      <dt class="text-muted-foreground">Resource</dt><dd class="truncate font-mono text-foreground">{chatContext.currentResource ?? 'Dashboard'}</dd>
      <dt class="text-muted-foreground">View</dt><dd class="truncate font-mono capitalize text-foreground">{chatContext.currentView ?? 'List'}</dd>
      {#if chatContext.selectedRecordId !== undefined}
        <dt class="text-muted-foreground">Record ID</dt><dd class="truncate font-mono text-foreground">{chatContext.selectedRecordId}</dd>
      {/if}
    </dl>

    <div
      bind:this={threadViewportEl}
      class={cn('min-h-0 flex-1 overflow-y-auto p-4', slotMap.classes.thread)}
      style={slotMap.styles.thread}
      aria-live="polite"
      aria-busy={hasActiveStream}
      data-slot="copilot-panel-thread"
      data-virtualized={virtualWindow.virtualized ? 'true' : 'false'}
      onscroll={(e) => {
        const el = e.currentTarget as HTMLDivElement;
        threadScrollTop = el.scrollTop;
        threadViewportHeight = el.clientHeight || 480;
        stickToBottom = shouldStickCopilotThreadToBottom(el.scrollTop, el.scrollHeight, el.clientHeight);
      }}
    >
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

      {#if provider && promptGroups.length > 0}
        <CopilotPromptPlaybook groups={promptGroups} onSelectPrompt={(item) => submitDraft(item.prompt)} />
      {:else if provider && effectiveSuggestions.length > 0}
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
          {#if virtualWindow.topSpacerPx > 0}
            <div aria-hidden="true" style="height: {virtualWindow.topSpacerPx}px;" data-testid="copilot-virtual-top-spacer"></div>
          {/if}
          {#each virtualWindow.visibleTurns as turn (turn.id)}
            <div use:measureTurnRow={turn.id}>
              <CopilotTurnItem
                {turn}
                {...(toolRenderers ? { toolRenderers } : {})}
                {enableStructuredToolCards}
                {...(liveSurfaceSnippet ? { liveSurfaceSnippet } : {})}
                onCancelQueued={(reqId) => { if (provider) controllerPool.ensure(provider, activeSessionId).cancelQueued(reqId); turns = turns.map((t) => ({ ...t, branches: t.branches.map((b) => (b.requestId === reqId ? { ...b, status: 'cancelled' } : b)) })); }}
                onPromoteQueued={(reqId) => { if (provider) controllerPool.ensure(provider, activeSessionId).promoteQueued(reqId, { interruptActive: true }); }}
                onEditSubmit={(tid, editedPrompt) => {
                  if (!provider) return;
                  const target = turns.find((t) => t.id === tid);
                  if (target) enqueuePrompt(provider, chatContext, expandInlineSlotTokens(editedPrompt, slotValues), editedPrompt, target.attachments, tid);
                }}
                onRegenerate={(tid) => {
                  if (!provider) return;
                  const target = turns.find((t) => t.id === tid);
                  const branch = target ? activeBranchOfTurn(target) : undefined;
                  if (target && branch) enqueuePrompt(provider, chatContext, branch.prompt, branch.prompt, target.attachments, tid);
                }}
                onBranchSelect={(tid, idx) => { turns = turns.map((t) => (t.id === tid ? { ...t, activeBranchIndex: idx } : t)); syncActiveSessionRecord(turns); }}
                onFeedbackChange={handleFeedbackChange}
              />
            </div>
          {/each}
          {#if virtualWindow.bottomSpacerPx > 0}
            <div aria-hidden="true" style="height: {virtualWindow.bottomSpacerPx}px;" data-testid="copilot-virtual-bottom-spacer"></div>
          {/if}
        </div>
      {/if}
    </div>

    {#if provider}
      <form class={cn('svadmin-copilot-composer border-t border-border p-4', slotMap.classes.composer)} style={slotMap.styles.composer} data-slot="copilot-panel-composer" onsubmit={(e) => { e.preventDefault(); submitDraft(); }}>
        <CopilotReferenceDrawer
          bind:open={referenceDrawerOpen}
          {references}
          attachments={draftAttachments}
          currentResource={chatContext.currentResource}
          selectedRecordId={chatContext.selectedRecordId}
          {onRemoveReference}
          onRemoveAttachment={(attId) => { draftAttachments = draftAttachments.filter((i) => i.id !== attId); }}
          onIngestFiles={(files) => { void ingestFiles(files); }}
        />
        <CopilotSkillBar
          {skills}
          {activeSkillId}
          {switches}
          {switchValues}
          onSelectSkill={(nextId) => { activeSkillId = nextId; syncActiveSessionRecord(turns); }}
          onToggleSwitch={(swId, checked) => { switchValues = { ...switchValues, [swId]: checked }; syncActiveSessionRecord(turns); }}
        />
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
            <input type="file" multiple class="sr-only" aria-label="Attach file" data-testid="copilot-attach-input" onchange={(e) => { const inp = e.currentTarget as HTMLInputElement; void ingestFiles(Array.from(inp.files ?? [])).then(() => { inp.value = ''; }); }} />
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
            onpaste={(e) => { const files = extractClipboardFiles(e.clipboardData); if (files.length > 0) { e.preventDefault(); void ingestFiles(files); } }}
          />
          {#if enableVoiceInput || speechConfig}
            <VoiceInput class="h-8 px-2 text-xs" {...(speechConfig ? { speechConfig } : {})} onresult={(tr) => { const t = tr.trim(); if (t) followUpDraft = followUpDraft.trim() ? `${followUpDraft.trim()} ${t}` : t; }} />
          {/if}
          {#if maxContextTokens > 0}
            {@const budget = estimateContextTokenBudget({ draftText: followUpDraft, historyTexts: turns.map((t) => { const br = activeBranchOfTurn(t); return br ? `${br.prompt}\n${br.text}` : ''; }), attachmentCount: draftAttachments.length, maxTokens: maxContextTokens })}
            <span
              class="svadmin-copilot-budget"
              data-testid="copilot-token-budget"
              data-budget-status={budget.status}
              title={`${budget.usedTokens.toLocaleString()} / ${budget.maxTokens.toLocaleString()} tokens (${budget.percent}%)`}
            >{budget.percent}%</span>
          {/if}
          {#if hasActiveStream}
            <button type="button" class="svadmin-copilot-btn" aria-label="Stop active stream" data-testid="copilot-stop-active" onclick={() => controllerPool.cancelSession(activeSessionId)}><Square size={12} aria-hidden="true" /></button>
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
  .svadmin-copilot-budget { display: inline-flex; align-items: center; height: 1.5rem; padding: 0 0.375rem; border: 1px solid var(--border); border-radius: 999px; font-family: ui-monospace, monospace; font-size: 0.6875rem; color: var(--muted-foreground); }
  .svadmin-copilot-budget[data-budget-status='warning'] { border-color: var(--warning); color: var(--warning); }
  .svadmin-copilot-budget[data-budget-status='critical'] { border-color: var(--destructive); color: var(--destructive); }
  .svadmin-copilot-btn { display: inline-flex; align-items: center; justify-content: center; height: 2rem; padding: 0 0.625rem; border: 1px solid var(--border); border-radius: 0.25rem; background: var(--card); color: var(--foreground); font-size: 0.75rem; font-weight: 500; cursor: pointer; }
  .svadmin-copilot-btn--primary { border-color: var(--primary); background: var(--primary); color: var(--primary-foreground, #ffffff); }
  .svadmin-copilot-btn:disabled { opacity: 0.5; cursor: not-allowed; }
</style>
