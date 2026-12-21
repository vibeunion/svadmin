<script lang="ts">
  import { definedOptions } from '@svadmin/core/options';
  import { captureAdminContext, useParsed, type ResourceDefinition } from '@svadmin/core';
  import { LoaderCircle, Paperclip, RefreshCcw, Send, Sparkles, Square, Trash2, X } from '@lucide/svelte';
  import { untrack } from 'svelte';
  import { slide } from 'svelte/transition';
  import type { PendingGenerativeApproval } from '../chat-session.svelte.js';
  import {
    createFallbackChatProvider,
    createQueuedChatController,
    type QueuedChatController,
  } from '../chat-provider-queue.js';
  import type { ChatContext, ChatMessage, ChatMessagePart, ChatProvider } from '../contracts.js';
  import {
    compilePromptFromSlots,
    deriveResourcePromptSlots,
    type PromptSlotValues,
  } from '../prompt-slots.js';
  import PromptSlotBar from './PromptSlotBar.svelte';
  import Response from './Response.svelte';
  import { cn } from '../utils.js';

  export interface CopilotAttachmentItem {
    readonly id: string;
    readonly name: string;
    readonly mimeType: string;
    readonly sizeBytes: number;
    readonly contentPreview?: string;
  }

  export interface CopilotTurnEntry {
    readonly id: string;
    readonly requestId: string;
    readonly prompt: string;
    readonly attachments: readonly CopilotAttachmentItem[];
    text: string;
    status: 'queued' | 'streaming' | 'complete' | 'error' | 'cancelled';
  }

  type Props = {
    open?: boolean;
    class?: string;
    resources?: readonly ResourceDefinition[];
    enablePromptSlots?: boolean;
    autoAnalyzeOnOpen?: boolean;
    fallbackProviders?: readonly ChatProvider[];
    suggestions?: readonly string[];
    pendingApprovals?: readonly PendingGenerativeApproval[];
    onResolveApproval?: (approvalId: string, approved: boolean) => void;
  };

  let {
    open = $bindable(false),
    class: className = '',
    resources,
    enablePromptSlots = true,
    autoAnalyzeOnOpen = true,
    fallbackProviders = [],
    suggestions,
    pendingApprovals = [],
    onResolveApproval,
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
  let turns = $state<CopilotTurnEntry[]>([]);
  let turnSeq = 0;
  let attachSeq = 0;

  let activeController: QueuedChatController | null = null;
  let controllerProviderRef: ChatProvider | null = null;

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
          if (leaf && `${prev.id}-leaf` === leaf.id) continue;
          if (prev.text.trim() && prev.status !== 'cancelled' && prev.status !== 'queued') {
            priorCompleted.push({
              id: `${prev.id}-u`,
              role: 'user',
              parts: [{ type: 'text', text: prev.prompt }],
              createdAt: Date.now(),
              status: 'complete',
            });
            priorCompleted.push({
              id: `${prev.id}-a`,
              role: 'assistant',
              parts: [{ type: 'text', text: prev.text }],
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
        turns = turns.map((turn) => {
          if (turn.requestId === snap.activeRequestId && turn.status === 'queued') {
            return { ...turn, status: 'streaming' };
          }
          if (turn.status === 'queued' && !queuedSet.has(turn.requestId) && turn.requestId !== snap.activeRequestId) {
            return { ...turn, status: 'cancelled' };
          }
          return turn;
        });
      },
      onChunk: (requestId, part) => {
        if (part.type !== 'text' || typeof part.text !== 'string') return;
        const delta = part.text;
        turns = turns.map((turn) =>
          turn.requestId === requestId
            ? { ...turn, status: 'streaming', text: `${turn.text}${delta}` }
            : turn,
        );
      },
    });
    return activeController;
  }

  const hasActiveStream = $derived(turns.some((t) => t.status === 'streaming'));
  const queuedCount = $derived(turns.filter((t) => t.status === 'queued').length);

  function cancelAllRequests(): void {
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

  function buildLeafUserMessage(turnId: string, nextPrompt: string, attachments: readonly CopilotAttachmentItem[]): ChatMessage[] {
    const parts: ChatMessagePart[] = [{ type: 'text', text: nextPrompt }];
    for (const att of attachments) {
      const attSummary = att.contentPreview
        ? `[Attachment: ${att.name} (${att.mimeType})]\n${att.contentPreview}`
        : `[Attachment: ${att.name} (${att.mimeType}, ${att.sizeBytes}B)]`;
      parts.push({ type: 'text', text: attSummary });
    }
    return [
      {
        id: `${turnId}-leaf`,
        role: 'user',
        parts,
        createdAt: Date.now(),
        status: 'complete',
      },
    ];
  }

  function enqueuePrompt(
    scopedProvider: ChatProvider,
    scopedContext: ChatContext,
    prompt: string,
    displayPrompt?: string,
    attachments: readonly CopilotAttachmentItem[] = [],
  ): void {
    const ctrl = ensureController(scopedProvider);
    turnSeq += 1;
    const turnId = `turn-${turnSeq}`;
    const history = buildLeafUserMessage(turnId, prompt, attachments);
    const snapBefore = ctrl.getSnapshot();
    const initialStatus: CopilotTurnEntry['status'] =
      snapBefore.activeRequestId !== null ? 'queued' : 'streaming';

    const handle = ctrl.enqueue(history, { context: scopedContext });
    const entry: CopilotTurnEntry = {
      id: turnId,
      requestId: handle.requestId,
      prompt: displayPrompt ?? prompt,
      attachments: [...attachments],
      text: '',
      status: initialStatus,
    };
    turns = [...turns, entry];

    void handle.result
      .then((parts) => {
        turns = turns.map((item) => {
          if (item.requestId !== handle.requestId) return item;
          if (item.status === 'cancelled') return item;
          if (parts.length === 0 && !item.text) {
            return { ...item, status: 'cancelled' };
          }
          return { ...item, status: 'complete' };
        });
      })
      .catch(() => {
        turns = turns.map((item) =>
          item.requestId === handle.requestId
            ? { ...item, status: 'error', text: item.text || 'Failed to generate insights for this context.' }
            : item,
        );
      });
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
    const candidate = rawText ?? followUpDraft;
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
    turns = turns.map((t) => (t.requestId === requestId ? { ...t, status: 'cancelled' } : t));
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
    transition:slide={{ axis: 'x', duration: 240 }}
  >
    <header class="flex min-h-14 items-center justify-between border-b border-border bg-muted/20 px-4">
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

    <div class="min-h-0 flex-1 overflow-y-auto p-4" aria-live="polite" aria-busy={hasActiveStream}>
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
            <article class="svadmin-copilot-turn" data-testid="copilot-turn" data-copilot-turn-status={turn.status}>
              <div class="svadmin-copilot-user-bubble">
                <span>{turn.prompt}</span>
                {#if turn.attachments.length > 0}
                  <div class="mt-1 flex flex-wrap gap-1">
                    {#each turn.attachments as att (att.id)}
                      <span class="rounded bg-background/70 px-1.5 py-0.5 font-mono text-[10px]">{att.name}</span>
                    {/each}
                  </div>
                {/if}
              </div>
              {#if turn.status === 'queued'}
                <div class="svadmin-copilot-queued-row">
                  <span class="text-xs text-muted-foreground">Queued next in stream…</span>
                  <button
                    type="button"
                    class="svadmin-copilot-btn"
                    data-testid="copilot-cancel-queued"
                    onclick={() => cancelQueuedTurn(turn.requestId)}
                  >
                    Cancel
                  </button>
                </div>
              {:else if turn.status === 'streaming' && !turn.text}
                <p class="svadmin-ai__muted flex items-center gap-2 py-2 text-xs">
                  <LoaderCircle class="size-3.5 animate-spin" aria-hidden="true" />
                  Analyzing…
                </p>
              {:else if turn.text}
                <div class="rounded border border-primary/10 bg-primary/5 p-3 text-sm">
                  <Response text={turn.text} streaming={turn.status === 'streaming'} />
                </div>
              {/if}
            </article>
          {/each}
        </div>
      {/if}
    </div>

    {#if provider}
      <form class="svadmin-copilot-composer border-t border-border p-4" onsubmit={handleFormSubmit}>
        {#if enablePromptSlots && slotPack.slots.length > 0}
          <PromptSlotBar slots={slotPack.slots} bind:values={slotValues} disabled={false} />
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
            placeholder={hasActiveStream ? 'Type to queue next follow-up…' : 'Ask or refine with structured slots…'}
            bind:value={followUpDraft}
          />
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
  .svadmin-copilot-turn { display: flex; flex-direction: column; gap: 0.375rem; }
  .svadmin-copilot-user-bubble { align-self: flex-end; max-width: 90%; padding: 0.375rem 0.625rem; border-radius: 0.5rem; background: var(--muted); color: var(--foreground); font-size: 0.75rem; }
  .svadmin-copilot-queued-row { display: flex; align-items: center; justify-content: space-between; gap: 0.5rem; padding: 0.375rem 0.5rem; border: 1px dashed var(--border); border-radius: 0.375rem; }
  .svadmin-copilot-att-chip { display: inline-flex; align-items: center; gap: 0.25rem; padding: 0.125rem 0.5rem; border: 1px solid var(--border); border-radius: 999px; background: var(--muted); font-size: 0.6875rem; color: var(--foreground); }
  .svadmin-copilot-composer { display: flex; flex-direction: column; gap: 0.375rem; background: var(--card); }
  .svadmin-copilot-input-row { display: flex; align-items: center; gap: 0.375rem; }
  .svadmin-copilot-input { flex: 1; min-width: 0; height: 2rem; padding: 0 0.625rem; border: 1px solid var(--border); border-radius: 0.25rem; background: var(--background, transparent); color: var(--foreground); font-size: 0.8125rem; outline: none; }
  .svadmin-copilot-input:focus { border-color: var(--primary); }
  .svadmin-copilot-btn { display: inline-flex; align-items: center; justify-content: center; height: 2rem; padding: 0 0.625rem; border: 1px solid var(--border); border-radius: 0.25rem; background: var(--card); color: var(--foreground); font-size: 0.75rem; font-weight: 500; cursor: pointer; }
  .svadmin-copilot-btn--primary { border-color: var(--primary); background: var(--primary); color: var(--primary-foreground, #ffffff); }
  .svadmin-copilot-btn:disabled { opacity: 0.5; cursor: not-allowed; }
</style>
