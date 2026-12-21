<script module lang="ts">
  import type {
    CopilotFeedbackRating as TurnFeedbackRating,
    CopilotTurnAttachment,
  } from './CopilotTurnItem.svelte';

  export type CopilotAttachmentItem = CopilotTurnAttachment;
  export type CopilotFeedbackRating = TurnFeedbackRating;
</script>

<script lang="ts">
  import { definedOptions } from '@svadmin/core/options';
  import { captureAdminContext, useParsed, type ResourceDefinition } from '@svadmin/core';
  import { Paperclip, RefreshCcw, Send, Sparkles, Square, Trash2, X } from '@lucide/svelte';
  import { untrack, type Snippet } from 'svelte';
  import { slide } from 'svelte/transition';
  import type { PendingGenerativeApproval } from '../chat-session.svelte.js';
  import {
    createFallbackChatProvider,
    createQueuedChatController,
    type QueuedChatController,
  } from '../chat-provider-queue.js';
  import type { ChatContext, ChatMessage, ChatMessagePart, ChatProvider } from '../contracts.js';
  import {
    expandInlineSlotTokens,
    extractInlineSlotChips,
    insertInlineSlotToken,
    stopWebSpeech,
    updateInlineSlotTokenValue,
  } from '../inline-prompt-slots.js';
  import type { LiveOpenUIFenceSnapshot } from '../live-openui-fence.js';
  import {
    compilePromptFromSlots,
    deriveResourcePromptSlots,
    type PromptSlotValues,
  } from '../prompt-slots.js';
  import CopilotTurnItem, {
    type CopilotBranchedTurn,
    type CopilotTurnBranchVersion,
  } from './CopilotTurnItem.svelte';
  import PromptSlotBar from './PromptSlotBar.svelte';
  import VoiceInput from './VoiceInput.svelte';
  import { cn } from '../utils.js';

  type Props = {
    open?: boolean;
    class?: string;
    resources?: readonly ResourceDefinition[];
    enablePromptSlots?: boolean;
    enableVoiceInput?: boolean;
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
    resources,
    enablePromptSlots = true,
    enableVoiceInput = true,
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
    if (res) {
      return [
        `Summarize anomalies in ${res}`,
        `Suggest filters for high-priority ${res}`,
        `Draft an operational dashboard for ${res}`,
      ];
    }
    return [
      'Summarize workspace health & key risks',
      'Highlight top bottlenecks across resources',
    ];
  });

  let followUpDraft = $state('');
  let draftAttachments = $state<CopilotAttachmentItem[]>([]);
  let turns = $state<CopilotBranchedTurn[]>([]);
  let turnSeq = 0;
  let branchSeq = 0;
  let attachSeq = 0;

  const inlineChips = $derived(
    extractInlineSlotChips(followUpDraft, slotPack.slots, slotValues),
  );

  let activeController: QueuedChatController | null = null;
  let controllerProviderRef: ChatProvider | null = null;

  function activeBranchOf(t: CopilotBranchedTurn): CopilotTurnBranchVersion | undefined {
    return t.branches[Math.max(0, Math.min(t.activeBranchIndex, Math.max(0, t.branches.length - 1)))];
  }

  function updateBranchByRequest(
    requestId: string,
    updater: (b: CopilotTurnBranchVersion) => CopilotTurnBranchVersion,
  ): void {
    turns = turns.map((turn) => {
      if (!turn.branches.some((b) => b.requestId === requestId)) return turn;
      return {
        ...turn,
        branches: turn.branches.map((b) => (b.requestId === requestId ? updater(b) : b)),
      };
    });
  }

  function ensureController(currentProvider: ChatProvider): QueuedChatController {
    if (activeController && controllerProviderRef === currentProvider) {
      return activeController;
    }
    activeController?.clearQueue();
    activeController?.cancelActive();
    controllerProviderRef = currentProvider;
    const liveHistoryProvider: ChatProvider = {
      sendMessage(queuedLeafMessages, sendOptions) {
        const leaf = queuedLeafMessages.at(-1);
        const priorCompleted: ChatMessage[] = [];
        for (const prev of turns) {
          const branch = activeBranchOf(prev);
          if (!branch) continue;
          if (leaf && `${branch.branchId}-leaf` === leaf.id) break;
          if (branch.text.trim() && branch.status !== 'cancelled' && branch.status !== 'queued') {
            priorCompleted.push({
              id: `${branch.branchId}-u`,
              role: 'user',
              parts: [{ type: 'text', text: branch.prompt }],
              createdAt: Date.now(),
              status: 'complete',
            });
            priorCompleted.push({
              id: `${branch.branchId}-a`,
              role: 'assistant',
              parts: [{ type: 'text', text: branch.text }],
              createdAt: Date.now(),
              status: 'complete',
            });
          }
        }
        return currentProvider.sendMessage(leaf ? [...priorCompleted, leaf] : queuedLeafMessages, sendOptions);
      },
    };
    activeController = createQueuedChatController({
      provider: liveHistoryProvider,
      onSnapshotChange: (snap) => {
        const queuedSet = new Set(snap.queuedRequestIds);
        turns = turns.map((turn) => ({
          ...turn,
          branches: turn.branches.map((b) => {
            if (b.requestId === snap.activeRequestId && b.status === 'queued') {
              return { ...b, status: 'streaming' };
            }
            if (b.status === 'queued' && !queuedSet.has(b.requestId) && b.requestId !== snap.activeRequestId) {
              return { ...b, status: 'cancelled' };
            }
            return b;
          }),
        }));
      },
      onChunk: (requestId, part) => {
        if (part.type !== 'text' || typeof part.text !== 'string') return;
        const delta = part.text;
        updateBranchByRequest(requestId, (b) => ({
          ...b,
          status: 'streaming',
          text: `${b.text}${delta}`,
        }));
      },
    });
    return activeController;
  }

  const hasActiveStream = $derived(
    turns.some((t) => t.branches.some((b) => b.status === 'streaming')),
  );
  const queuedCount = $derived(
    turns.reduce((acc, t) => acc + t.branches.filter((b) => b.status === 'queued').length, 0),
  );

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

  function buildLeafUserMessage(
    branchId: string,
    nextPrompt: string,
    attachments: readonly CopilotAttachmentItem[],
  ): ChatMessage[] {
    const parts: ChatMessagePart[] = [{ type: 'text', text: nextPrompt }];
    for (const att of attachments) {
      const attSummary = att.contentPreview
        ? `[Attachment: ${att.name} (${att.mimeType})]\n${att.contentPreview}`
        : `[Attachment: ${att.name} (${att.mimeType}, ${att.sizeBytes}B)]`;
      parts.push({ type: 'text', text: attSummary });
    }
    return [
      {
        id: `${branchId}-leaf`,
        role: 'user',
        parts,
        createdAt: Date.now(),
        status: 'complete',
      },
    ];
  }

  function attachRequestCompletionHandlers(
    requestId: string,
    resultPromise: Promise<readonly ChatMessagePart[]>,
  ): void {
    void resultPromise
      .then((parts) => {
        updateBranchByRequest(requestId, (b) => {
          if (b.status === 'cancelled') return b;
          if (parts.length === 0 && !b.text) return { ...b, status: 'cancelled' };
          return { ...b, status: 'complete' };
        });
      })
      .catch(() => {
        updateBranchByRequest(requestId, (b) => ({
          ...b,
          status: 'error',
          text: b.text || 'Failed to generate insights for this context.',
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
    const history = buildLeafUserMessage(branchId, prompt, attachments);
    const snapBefore = ctrl.getSnapshot();
    const initialStatus: CopilotTurnBranchVersion['status'] =
      snapBefore.activeRequestId !== null ? 'queued' : 'streaming';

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
        return {
          ...t,
          activeBranchIndex: nextBranches.length - 1,
          branches: nextBranches,
        };
      });
    } else {
      turnSeq += 1;
      turns = [
        ...turns,
        {
          id: `turn-${turnSeq}`,
          attachments: [...attachments],
          activeBranchIndex: 0,
          branches: [branchEntry],
        },
      ];
    }

    attachRequestCompletionHandlers(handle.requestId, handle.result);
  }

  function requestInsights(scopedProvider: ChatProvider, scopedContext: ChatContext): void {
    const prompt = `Analyze the current admin context and provide three concise operational insights or suggestions.
Resource: ${scopedContext.currentResource ?? 'Dashboard'}
View: ${scopedContext.currentView ?? 'List'}
Record ID: ${scopedContext.selectedRecordId ?? 'None'}
Use bullet points and do not include introductory text.`;
    enqueuePrompt(scopedProvider, scopedContext, prompt, `Initial insights · ${scopedContext.currentResource ?? 'Dashboard'}`);
  }

  function refresh(): void {
    const scopedProvider = provider;
    if (!scopedProvider) return;
    clearScope();
    requestInsights(scopedProvider, definedOptions({
      currentResource: chatContext.currentResource,
      selectedRecordId: chatContext.selectedRecordId,
      currentView: chatContext.currentView,
      pathname: chatContext.pathname,
    }));
  }

  function submitDraft(rawText?: string): void {
    const scopedProvider = provider;
    if (!scopedProvider) return;
    const candidate = expandInlineSlotTokens(rawText ?? followUpDraft, slotValues);
    const compiled = compilePromptFromSlots(slotPack.slots, slotValues, candidate);
    if (!compiled.prompt && draftAttachments.length === 0) return;
    const finalPrompt = compiled.prompt || 'Inspect attached files';
    const capturedAttachments = [...draftAttachments];
    if (rawText === undefined) {
      followUpDraft = '';
      draftAttachments = [];
    }
    enqueuePrompt(
      scopedProvider,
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

  function handleEditTurnAndBranch(turnId: string, editedPrompt: string): void {
    const scopedProvider = provider;
    if (!scopedProvider) return;
    const target = turns.find((t) => t.id === turnId);
    if (!target) return;
    const expanded = expandInlineSlotTokens(editedPrompt, slotValues);
    enqueuePrompt(scopedProvider, chatContext, expanded, expanded, target.attachments, turnId);
  }

  function handleRegenerateTurn(turnId: string): void {
    const scopedProvider = provider;
    if (!scopedProvider) return;
    const target = turns.find((t) => t.id === turnId);
    const branch = target ? activeBranchOf(target) : undefined;
    if (!target || !branch) return;
    enqueuePrompt(scopedProvider, chatContext, branch.prompt, branch.prompt, target.attachments, turnId);
  }

  function handleBranchSelect(turnId: string, branchIndex: number): void {
    turns = turns.map((t) => (t.id === turnId ? { ...t, activeBranchIndex: branchIndex } : t));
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
          answerText = b.text;
          return { ...b, feedback: rating };
        }),
      };
    });
    onFeedback?.(turnId, rating, promptText, answerText);
  }

  function handleFormSubmit(event: SubmitEvent): void {
    event.preventDefault();
    submitDraft();
  }

  async function handleFileSelect(event: Event): Promise<void> {
    const input = event.currentTarget as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    for (const file of files) {
      attachSeq += 1;
      let contentPreview: string | undefined;
      if (file.size <= 32_768 && (file.type.startsWith('text/') || /\.(?:csv|json|md|txt|tsv)$/iu.test(file.name))) {
        try {
          contentPreview = (await file.text()).slice(0, 2000);
        } catch {
          contentPreview = undefined;
        }
      }
      draftAttachments = [
        ...draftAttachments,
        {
          id: `att-${attachSeq}`,
          name: file.name,
          mimeType: file.type || 'application/octet-stream',
          sizeBytes: file.size,
          ...(contentPreview ? { contentPreview } : {}),
        },
      ];
    }
    input.value = '';
  }

  function removeAttachment(attId: string): void {
    draftAttachments = draftAttachments.filter((item) => item.id !== attId);
  }

  function cancelQueuedTurn(requestId: string): void {
    activeController?.cancelQueued(requestId);
    updateBranchByRequest(requestId, (b) => ({ ...b, status: 'cancelled' }));
  }

  function handleVoiceTranscript(transcript: string): void {
    const trimmed = transcript.trim();
    if (!trimmed) return;
    followUpDraft = followUpDraft.trim() ? `${followUpDraft.trim()} ${trimmed}` : trimmed;
  }

  function extractApprovalDiffEntries(op: PendingGenerativeApproval['operation']): Array<{ key: string; nextVal: string }> {
    const rec = op as unknown as Record<string, unknown>;
    const payload =
      (rec['values'] && typeof rec['values'] === 'object' ? rec['values'] : undefined) ??
      (rec['patch'] && typeof rec['patch'] === 'object' ? rec['patch'] : undefined) ??
      (rec['data'] && typeof rec['data'] === 'object' ? rec['data'] : undefined);
    if (!payload || Array.isArray(payload)) return [];
    return Object.entries(payload as Record<string, unknown>)
      .slice(0, 6)
      .map(([key, val]) => ({
        key,
        nextVal: typeof val === 'string' ? val : JSON.stringify(val),
      }));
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
      if (shouldFetch && scopedProvider && autoAnalyzeOnOpen) {
        requestInsights(scopedProvider, scopedContext);
      }
    });
    return cancelAllRequests;
  });
</script>

{#if open}
  <aside
    class={cn('svadmin-ai svadmin-ai__surface fixed inset-y-0 right-0 z-40 flex w-full max-w-sm flex-col rounded-none border-y-0 border-r-0 shadow-xl', className)}
    aria-label="Copilot panel"
    data-slot="copilot-panel-root"
    transition:slide={{ axis: 'x', duration: 240 }}
  >
    <header class="flex min-h-14 items-center justify-between border-b border-border bg-muted/20 px-4" data-slot="copilot-panel-header">
      <div class="flex items-center gap-2">
        <h2 class="flex items-center gap-2 font-semibold">
          <Sparkles class="size-4 text-primary" aria-hidden="true" />
          Copilot
        </h2>
        {#if queuedCount > 0}
          <span class="rounded-full bg-primary/15 px-2 py-0.5 text-[11px] font-medium text-primary" data-testid="copilot-queue-badge">
            +{queuedCount} queued
          </span>
        {/if}
      </div>
      <div class="flex items-center gap-1">
        {#if turns.length > 0}
          <button
            type="button"
            class="svadmin-ai__icon-button"
            aria-label="Clear conversation"
            title="Clear conversation"
            onclick={clearScope}
          >
            <Trash2 size={13} strokeWidth={1.75} aria-hidden="true" />
          </button>
        {/if}
        <button type="button" class="svadmin-ai__icon-button svadmin-ai__icon-button--close" aria-label="Close copilot" title="Close copilot" onclick={close}>
          <X size={14} strokeWidth={1.75} aria-hidden="true" />
        </button>
      </div>
    </header>

    <dl class="grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 border-b border-border bg-muted/10 px-4 py-3 text-xs">
      <dt class="text-muted-foreground">Resource</dt>
      <dd class="truncate font-mono text-foreground">{chatContext.currentResource ?? 'Dashboard'}</dd>
      <dt class="text-muted-foreground">View</dt>
      <dd class="truncate font-mono capitalize text-foreground">{chatContext.currentView ?? 'List'}</dd>
      {#if chatContext.selectedRecordId !== undefined}
        <dt class="text-muted-foreground">Record ID</dt>
        <dd class="truncate font-mono text-foreground">{chatContext.selectedRecordId}</dd>
      {/if}
    </dl>

    <div class="min-h-0 flex-1 overflow-y-auto p-4" aria-live="polite" aria-busy={hasActiveStream} data-slot="copilot-panel-thread">
      {#if pendingApprovals.length > 0}
        <div class="svadmin-copilot-approvals" role="region" aria-label="Pending mutation approvals">
          {#each pendingApprovals as item (item.id)}
            {@const diffRows = extractApprovalDiffEntries(item.operation)}
            <div class="svadmin-copilot-approval-card" data-testid="copilot-approval-{item.id}">
              <div class="svadmin-copilot-approval-title">
                Confirm <code>{item.operation.kind}</code> on <code>{item.operation.resource}</code>
              </div>
              {#if diffRows.length > 0}
                <dl class="svadmin-copilot-diff-list" data-testid="copilot-approval-diff-{item.id}">
                  {#each diffRows as row (row.key)}
                    <div class="svadmin-copilot-diff-row">
                      <dt>{row.key}</dt>
                      <dd>{row.nextVal}</dd>
                    </div>
                  {/each}
                </dl>
              {/if}
              <div class="svadmin-copilot-approval-actions">
                <button
                  type="button"
                  class="svadmin-copilot-btn svadmin-copilot-btn--primary"
                  onclick={() => onResolveApproval?.(item.id, true)}
                >
                  Approve
                </button>
                <button
                  type="button"
                  class="svadmin-copilot-btn"
                  onclick={() => onResolveApproval?.(item.id, false)}
                >
                  Reject
                </button>
              </div>
            </div>
          {/each}
        </div>
      {/if}

      <div class="mb-3 flex items-center justify-between">
        <h3 class="text-xs font-semibold uppercase text-muted-foreground">Smart insights & Thread</h3>
        <button
          type="button"
          class="svadmin-ai__button svadmin-ai__button--ghost min-h-8 px-2"
          aria-label="Refresh insights"
          disabled={!provider}
          onclick={refresh}
        >
          <RefreshCcw class={cn('size-3.5', hasActiveStream && 'animate-spin')} aria-hidden="true" />
        </button>
      </div>

      {#if provider && effectiveSuggestions.length > 0}
        <div class="mb-3 flex flex-wrap gap-1.5" role="group" aria-label="Suggested prompts" data-testid="copilot-suggestions">
          {#each effectiveSuggestions as suggestion (suggestion)}
            <button
              type="button"
              class="svadmin-copilot-chip"
              data-copilot-suggestion={suggestion}
              onclick={() => submitDraft(suggestion)}
            >
              {suggestion}
            </button>
          {/each}
        </div>
      {/if}

      {#if !provider}
        <p class="svadmin-ai__muted py-4 text-center text-sm">ChatProvider is not configured.</p>
      {:else if turns.length === 0}
        <p class="svadmin-ai__muted py-4 text-center text-sm">Ask a question or pick a suggestion above.</p>
      {:else}
        <div class="space-y-3" data-testid="copilot-turn-list">
          {#each turns as turn (turn.id)}
            <CopilotTurnItem
              {turn}
              {...(liveSurfaceSnippet ? { liveSurfaceSnippet } : {})}
              onCancelQueued={cancelQueuedTurn}
              onEditSubmit={handleEditTurnAndBranch}
              onRegenerate={handleRegenerateTurn}
              onBranchSelect={handleBranchSelect}
              onFeedbackChange={handleFeedbackChange}
            />
          {/each}
        </div>
      {/if}
    </div>

    {#if provider}
      <form class="svadmin-copilot-composer border-t border-border p-4" data-slot="copilot-panel-composer" onsubmit={handleFormSubmit}>
        {#if enablePromptSlots && slotPack.slots.length > 0}
          <PromptSlotBar slots={slotPack.slots} bind:values={slotValues} disabled={false} />
          <div class="flex flex-wrap gap-1" data-testid="copilot-inline-slot-inserters">
            {#each slotPack.slots as slotDef (slotDef.key)}
              <button
                type="button"
                class="svadmin-copilot-slot-pill"
                data-insert-inline-slot={slotDef.key}
                onclick={() => {
                  followUpDraft = insertInlineSlotToken(followUpDraft, slotDef.key, slotValues[slotDef.key]);
                }}
              >
                +[{slotDef.key}]
              </button>
            {/each}
          </div>
        {/if}
        {#if inlineChips.length > 0}
          <div class="flex flex-wrap gap-1.5" data-testid="copilot-inline-slot-chips">
            {#each inlineChips as chip (chip.key)}
              <label class="svadmin-copilot-inline-fill">
                <span>{chip.label}:</span>
                <input
                  type="text"
                  aria-label="Fill inline token {chip.key}"
                  value={chip.resolvedValue}
                  oninput={(e) => {
                    const val = (e.currentTarget as HTMLInputElement).value;
                    followUpDraft = updateInlineSlotTokenValue(followUpDraft, chip.key, val);
                  }}
                />
              </label>
            {/each}
          </div>
        {/if}
        {#if draftAttachments.length > 0}
          <div class="flex flex-wrap gap-1.5" data-testid="copilot-attachments-bar">
            {#each draftAttachments as att (att.id)}
              <span class="svadmin-copilot-att-chip" data-copilot-attachment={att.name}>
                <span class="truncate max-w-[9rem]">{att.name}</span>
                <button type="button" aria-label="Remove {att.name}" onclick={() => removeAttachment(att.id)}>×</button>
              </span>
            {/each}
          </div>
        {/if}
        <div class="svadmin-copilot-input-row">
          <label class="svadmin-copilot-btn px-2" title="Attach context file">
            <input
              type="file"
              multiple
              class="sr-only"
              aria-label="Attach file"
              data-testid="copilot-attach-input"
              onchange={(e) => void handleFileSelect(e)}
            />
            <Paperclip size={13} aria-hidden="true" />
          </label>
          <input
            type="text"
            class="svadmin-copilot-input"
            aria-label="Ask Copilot"
            placeholder={hasActiveStream ? 'Type to queue next follow-up…' : 'Ask or embed [field=value] tokens…'}
            bind:value={followUpDraft}
          />
          {#if enableVoiceInput}
            <VoiceInput class="h-8 px-2 text-xs" onresult={handleVoiceTranscript} />
          {/if}
          {#if hasActiveStream}
            <button
              type="button"
              class="svadmin-copilot-btn"
              aria-label="Stop active stream"
              data-testid="copilot-stop-active"
              onclick={() => activeController?.cancelActive()}
            >
              <Square size={12} aria-hidden="true" />
            </button>
          {/if}
          <button
            type="submit"
            class="svadmin-copilot-btn svadmin-copilot-btn--primary"
            aria-label="Send copilot query"
          >
            <Send size={14} aria-hidden="true" />
          </button>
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
  .svadmin-copilot-att-chip { display: inline-flex; align-items: center; gap: 0.25rem; padding: 0.125rem 0.5rem; border: 1px solid var(--border); border-radius: 999px; background: var(--muted); font-size: 0.6875rem; color: var(--foreground); }
  .svadmin-copilot-composer { display: flex; flex-direction: column; gap: 0.375rem; background: var(--card); }
  .svadmin-copilot-input-row { display: flex; align-items: center; gap: 0.375rem; }
  .svadmin-copilot-input { flex: 1; min-width: 0; height: 2rem; padding: 0 0.625rem; border: 1px solid var(--border); border-radius: 0.25rem; background: var(--background, transparent); color: var(--foreground); font-size: 0.8125rem; outline: none; }
  .svadmin-copilot-input:focus { border-color: var(--primary); }
  .svadmin-copilot-btn { display: inline-flex; align-items: center; justify-content: center; height: 2rem; padding: 0 0.625rem; border: 1px solid var(--border); border-radius: 0.25rem; background: var(--card); color: var(--foreground); font-size: 0.75rem; font-weight: 500; cursor: pointer; }
  .svadmin-copilot-btn--primary { border-color: var(--primary); background: var(--primary); color: var(--primary-foreground, #ffffff); }
  .svadmin-copilot-btn:disabled { opacity: 0.5; cursor: not-allowed; }
</style>
