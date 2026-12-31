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
  import { Paperclip, Send, Square } from '@lucide/svelte';
  import { tick, untrack, type Snippet } from 'svelte';
  import { slide } from 'svelte/transition';
  import type { PendingGenerativeApproval } from '../chat-session.svelte.js';
  import { createFallbackChatProvider } from '../chat-provider-queue.js';
  import type { ChatContext, ChatProvider } from '../contracts.js';
  import {
    DEFAULT_COPILOT_SKILLS,
    computeVirtualizedTurnWindow,
    deriveCopilotSessionTitle,
    loadPersistedCopilotSessions,
    matchCopilotSessionShortcut,
    renameCopilotSession,
    savePersistedCopilotSessions,
    togglePinCopilotSession,
    shouldStickCopilotThreadToBottom,
    type CopilotConversationSession,
    type CopilotSkillMode,
    type CopilotSwitchOption,
  } from '../copilot-conversations.js';
  import { useAIProviderContext } from '../ai-provider-context.js';
  import {
    buildCopilotSubmissionRequest,
    exportCopilotSessionDocument,
    handleComposerSubmitShortcut,
    observeTurnRowHeight,
    resolveAIProviderDefaults,
    resolveComposerSuggestionKey,
    resolveDefaultCopilotSuggestions,
  } from './copilot-provider-defaults.js';
  import {
    activeBranchOfTurn,
    buildCopilotLeafUserMessage,
    resolveSemanticAnatomy,
    type CopilotSemanticResolver as PanelSemanticResolver,
  } from '../copilot-panel-helpers.js';
  import { extractStreamedArtifactsFromTurns } from '../copilot-artifact-extractor.js';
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
    deriveResourcePromptSlots,
    type PromptSlotValues,
  } from '../prompt-slots.js';
  import CopilotConversationsDrawer from './CopilotConversationsDrawer.svelte';
  import type { CopilotPromptGroup as PromptGroup } from './CopilotPromptPlaybook.svelte';
  import CopilotReferenceDrawer, { type CopilotReferenceItem as ReferenceItem } from './CopilotReferenceDrawer.svelte';
  import CopilotSkillBar from './CopilotSkillBar.svelte';
  import CopilotSuggestionMenu from './CopilotSuggestionMenu.svelte';
  import type { CopilotSpeechConfig } from '../structured-slot-composer.js';
  import CopilotTurnItem, {
    type CopilotBranchedTurn,
    type CopilotTurnBranchVersion,
  } from './CopilotTurnItem.svelte';
  import CopilotPanelApprovals from './CopilotPanelApprovals.svelte';
  import CopilotPanelArtifactDock from './CopilotPanelArtifactDock.svelte';
  import CopilotPanelContextBar from './CopilotPanelContextBar.svelte';
  import CopilotPanelHeader from './CopilotPanelHeader.svelte';
  import CopilotPanelStyles from './CopilotPanelStyles.svelte';
  import CopilotPanelThreadPrompts from './CopilotPanelThreadPrompts.svelte';
  import type { WorkspaceArtifactVersion } from './ArtifactWorkspace.svelte';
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
    enableTurnBranching?: boolean;
    enableArtifactStudio?: boolean;
    onEditTurn?: (turnId: string, editedPrompt: string) => void;
    onOpenArtifactStudio?: (payload: {
      readonly turnId: string;
      readonly artifacts: readonly WorkspaceArtifactVersion[];
      readonly selectedArtifactId: string;
    }) => void;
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
    enableTurnBranching = true,
    enableArtifactStudio = true,
    onEditTurn,
    onOpenArtifactStudio,
    onArtifactAutoOpen,
    onSurfaceTurnStateChange,
    onResolveApproval,
    onFeedback,
    liveSurfaceSnippet,
  }: Props = $props();

  const aiProviderCtx = useAIProviderContext();
  const providerDefaults = $derived(resolveAIProviderDefaults(aiProviderCtx));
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
  const effectiveSuggestions = $derived(
    suggestions && suggestions.length > 0 ? suggestions : resolveDefaultCopilotSuggestions(chatContext.currentResource),
  );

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
  let artifactStudioOpen = $state(false);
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

  const extractedArtifacts = $derived(enableArtifactStudio ? extractStreamedArtifactsFromTurns(turns) : []);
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
  function toggleSessionPin(sessionId: string): void {
    sessions = togglePinCopilotSession(sessions, sessionId);
    savePersistedCopilotSessions(effectiveScopeKey, sessions);
  }
  function renameSession(sessionId: string, nextTitle: string): void {
    sessions = renameCopilotSession(sessions, sessionId, nextTitle);
    savePersistedCopilotSessions(effectiveScopeKey, sessions);
  }
  function exportSession(sessionId: string, format: 'markdown' | 'json'): void {
    const target = sessions.find((s) => s.id === sessionId);
    if (target) exportCopilotSessionDocument(target, format);
  }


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
    const req = buildCopilotSubmissionRequest({
      rawText,
      draftText: followUpDraft,
      slots: slotPack.slots,
      slotValues,
      references,
      activeSkill: skills.find((s) => s.id === activeSkillId) ?? null,
      switches,
      switchValues,
      hasAttachments: draftAttachments.length > 0,
      currentResource: chatContext.currentResource,
    });
    if (!req) return;
    const capturedAttachments = [...draftAttachments];
    if (rawText === undefined) {
      followUpDraft = '';
      caretPos = 0;
      draftAttachments = [];
    }
    enqueuePrompt(
      provider,
      definedOptions({
        currentResource: req.resource,
        selectedRecordId: chatContext.selectedRecordId,
        currentView: chatContext.currentView,
        pathname: chatContext.pathname,
      }),
      req.decoratedPrompt,
      req.displayPrompt,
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
    if (suggestionItems.length > 0 && activeTrigger) {
      const keyAction = resolveComposerSuggestionKey(event, suggestionActiveIdx, suggestionItems.length);
      if (keyAction) {
        event.preventDefault();
        if (keyAction.nextIndex !== undefined) suggestionActiveIdx = keyAction.nextIndex;
        else if (keyAction.pickedIndex !== undefined) { const picked = suggestionItems[keyAction.pickedIndex]; if (picked) selectSuggestion(picked); }
        else if (keyAction.dismiss) suggestionDismissed = true;
        return;
      }
    }
    handleComposerSubmitShortcut(event, providerDefaults.shortcuts.submit, () => submitDraft());
  }

  async function ingestFiles(files: Iterable<File>): Promise<void> {
    if (!providerDefaults.allowAttachments) return;
    const read = await readMultimodalCopilotFiles(files, () => `att-${++attachSeq}`);
    if (read.length > 0) draftAttachments = [...draftAttachments, ...read];
  }

  function measureTurnRow(node: HTMLElement, turnId: string) {
    return observeTurnRowHeight(node, () => {
      const h = node.offsetHeight;
      if (h > 0 && measuredTurnHeights[turnId] !== h) measuredTurnHeights = { ...measuredTurnHeights, [turnId]: h };
    });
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
    providerDefaults.telemetry.onFeedback?.({ component: 'CopilotPanel', value: String(rating ?? 'clear'), targetId: turnId });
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
    dir={providerDefaults.direction}
    data-locale={providerDefaults.locale}
    class={cn('svadmin-ai min-w-0 fixed inset-y-0 right-0 z-40 flex w-full max-w-sm flex-col rounded-none border border-y-0 border-r-0 border-border bg-card text-card-foreground shadow-xl', dragActive && 'ring-2 ring-primary', slotMap.classes.root, className)}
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
    <CopilotPanelHeader {queuedCount} {persistSessions} {sessionsDrawerOpen} hasTurns={turns.length > 0} headerClass={cn('flex min-h-14 items-center justify-between border-b border-border bg-muted/20 px-4', slotMap.classes.header)} headerStyle={slotMap.styles.header} onCreateSession={createNewSession} onToggleSessions={() => { sessionsDrawerOpen = !sessionsDrawerOpen; }} onClear={clearScope} onClose={close} />

    {#if persistSessions && sessionsDrawerOpen}
      <CopilotConversationsDrawer
        {sessions}
        {activeSessionId}
        onSelectSession={selectSession}
        onNewSession={createNewSession}
        onDeleteSession={deleteSession}
        onTogglePinSession={toggleSessionPin}
        onRenameSession={renameSession}
        onExportSession={exportSession}
      />
    {/if}

    <CopilotPanelContextBar
      resource={chatContext.currentResource}
      view={chatContext.currentView}
      selectedRecordId={chatContext.selectedRecordId}
      barClass={cn('grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 border-b border-border bg-muted/10 px-4 py-3 text-xs', slotMap.classes.contextBar)}
      barStyle={slotMap.styles.contextBar}
    />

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
      <CopilotPanelStyles />
      <CopilotPanelApprovals {pendingApprovals} {onResolveApproval} />
      <CopilotPanelThreadPrompts
        provider={Boolean(provider)}
        {hasActiveStream}
        {promptGroups}
        suggestions={effectiveSuggestions}
        onSelectPrompt={(prompt) => submitDraft(prompt)}
        onRefresh={refresh}
      />

      {#if !provider}
        <p class="text-muted-foreground py-4 text-center text-sm">ChatProvider is not configured.</p>
      {:else if turns.length === 0}
        <p class="text-muted-foreground py-4 text-center text-sm">Ask a question, type / or @, or paste a file.</p>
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
                editable={enableTurnBranching}
                {enableTurnBranching}
                {enableArtifactStudio}
                artifacts={extractedArtifacts}
                onOpenArtifactStudio={(payload) => {
                  if (!enableArtifactStudio) return;

                  artifactStudioOpen = true;
                  onOpenArtifactStudio?.(payload);
                }}
                {...(liveSurfaceSnippet ? { liveSurfaceSnippet } : {})}
                onCancelQueued={(reqId) => { if (provider) controllerPool.ensure(provider, activeSessionId).cancelQueued(reqId); turns = turns.map((t) => ({ ...t, branches: t.branches.map((b) => (b.requestId === reqId ? { ...b, status: 'cancelled' } : b)) })); }}
                onPromoteQueued={(reqId) => { if (provider) controllerPool.ensure(provider, activeSessionId).promoteQueued(reqId, { interruptActive: true }); }}
                onEditSubmit={(tid, editedPrompt) => {
                  if (!enableTurnBranching) return;
                  if (onEditTurn) { onEditTurn(tid, editedPrompt); return; }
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

    <CopilotPanelArtifactDock open={enableArtifactStudio && artifactStudioOpen} artifacts={extractedArtifacts} onClose={() => { artifactStudioOpen = false; }} />

    {#if provider}
      <form class={cn('svadmin-copilot-composer flex flex-col gap-1.5 border-t border-border bg-card p-4', slotMap.classes.composer)} style={slotMap.styles.composer} data-slot="copilot-panel-composer" onsubmit={(e) => { e.preventDefault(); submitDraft(); }}>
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
              <button type="button" class="svadmin-copilot-slot-pill cursor-pointer rounded border border-dashed border-border bg-transparent px-1.5 py-0.5 font-mono text-[0.625rem] text-muted-foreground transition-colors hover:border-primary hover:text-primary" data-insert-inline-slot={slotDef.key} onclick={() => { followUpDraft = insertInlineSlotToken(followUpDraft, slotDef.key, slotValues[slotDef.key]); caretPos = followUpDraft.length; }}>+[{slotDef.key}]</button>
            {/each}
          </div>
        {/if}
        {#if inlineChips.length > 0}
          <div class="flex flex-wrap gap-1.5" data-testid="copilot-inline-slot-chips">
            {#each inlineChips as chip (chip.key)}
              <label class="svadmin-copilot-inline-fill inline-flex items-center gap-1 rounded border border-border bg-muted px-1.5 py-0.5 text-[0.6875rem] text-foreground">
                <span>{chip.label}:</span>
                <input type="text" class="w-[5.5rem] border-0 bg-transparent font-mono text-[0.6875rem] text-primary outline-none" aria-label="Fill inline token {chip.key}" value={chip.resolvedValue} oninput={(e) => { followUpDraft = updateInlineSlotTokenValue(followUpDraft, chip.key, (e.currentTarget as HTMLInputElement).value); }} />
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
              <span class="svadmin-copilot-att-chip inline-flex items-center gap-1.5 rounded-full border border-border bg-muted px-2 py-0.5 text-[0.6875rem] text-foreground" data-copilot-attachment={att.name}>
                {#if att.imageDataUrl}<img src={att.imageDataUrl} alt={att.name} class="svadmin-copilot-att-mini-thumb size-[1.125rem] rounded-[3px] object-cover" />{/if}
                <span class="truncate max-w-[8rem]">{att.name}</span>
                <button type="button" aria-label="Remove {att.name}" onclick={() => { draftAttachments = draftAttachments.filter((i) => i.id !== att.id); }}>×</button>
              </span>
            {/each}
          </div>
        {/if}
        <div class="svadmin-copilot-input-row flex items-center gap-1.5">
          {#if providerDefaults.allowAttachments}
            <label class="svadmin-copilot-btn inline-flex h-8 cursor-pointer items-center justify-center rounded border border-border bg-card px-2 text-xs font-medium text-foreground transition-colors hover:bg-[var(--fill-2,var(--muted))]" title="Attach context file">
              <input type="file" multiple class="sr-only" aria-label="Attach file" data-testid="copilot-attach-input" onchange={(e) => { const inp = e.currentTarget as HTMLInputElement; void ingestFiles(Array.from(inp.files ?? [])).then(() => { inp.value = ''; }); }} />
              <Paperclip size={13} aria-hidden="true" />
            </label>
          {/if}
          <input
            bind:this={composerInputEl}
            type="text"
            class="svadmin-copilot-input h-8 min-w-0 flex-1 rounded border border-[var(--fill-2,var(--border))] bg-[var(--fill-2,var(--muted))] px-2.5 text-[0.8125rem] text-foreground outline-none transition-colors focus:border-primary focus:bg-card"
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
              class="svadmin-copilot-budget inline-flex h-6 items-center rounded-full border border-border px-1.5 font-mono text-[0.6875rem] text-muted-foreground tabular-nums data-[budget-status=critical]:border-destructive data-[budget-status=critical]:text-destructive data-[budget-status=warning]:border-warning data-[budget-status=warning]:text-warning"
              data-testid="copilot-token-budget"
              data-budget-status={budget.status}
              title={`${budget.usedTokens.toLocaleString()} / ${budget.maxTokens.toLocaleString()} tokens (${budget.percent}%)`}
            >{budget.percent}%</span>
          {/if}
          {#if hasActiveStream}
            <button type="button" class="svadmin-copilot-btn inline-flex h-8 cursor-pointer items-center justify-center rounded border border-border bg-card px-2.5 text-xs font-medium text-foreground transition-colors hover:bg-[var(--fill-2,var(--muted))] disabled:cursor-not-allowed disabled:opacity-50" aria-label="Stop active stream" data-testid="copilot-stop-active" onclick={() => controllerPool.cancelSession(activeSessionId)}><Square size={12} aria-hidden="true" /></button>
          {/if}
          <button type="submit" class="svadmin-copilot-btn svadmin-copilot-btn--primary inline-flex h-8 cursor-pointer items-center justify-center rounded border border-primary bg-primary px-2.5 text-xs font-medium text-primary-foreground transition-colors hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50" aria-label="Send copilot query"><Send size={14} aria-hidden="true" /></button>
        </div>
      </form>
    {/if}
  </aside>
{/if}
