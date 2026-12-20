<script lang="ts">
  import { definedOptions } from '@svadmin/core/options';
  import { captureAdminContext, useParsed, type ResourceDefinition } from '@svadmin/core';
  import { LoaderCircle, RefreshCcw, Send, Sparkles, X } from '@lucide/svelte';
  import { slide } from 'svelte/transition';
  import type { PendingGenerativeApproval } from '../chat-session.svelte.js';
  import { consumeTextResponse } from '../contracts.js';
  import type { ChatContext, ChatMessage, ChatProvider } from '../contracts.js';
  import {
    compilePromptFromSlots,
    deriveResourcePromptSlots,
    type PromptSlotValues,
  } from '../prompt-slots.js';
  import PromptSlotBar from './PromptSlotBar.svelte';
  import Response from './Response.svelte';
  import { cn } from '../utils.js';

  type Props = {
    open?: boolean;
    class?: string;
    resources?: readonly ResourceDefinition[];
    enablePromptSlots?: boolean;
    pendingApprovals?: readonly PendingGenerativeApproval[];
    onResolveApproval?: (approvalId: string, approved: boolean) => void;
  };

  let {
    open = $bindable(false),
    class: className = '',
    resources,
    enablePromptSlots = true,
    pendingApprovals = [],
    onResolveApproval,
  }: Props = $props();

  const adminContext = captureAdminContext();
  const parsed = useParsed();
  const generatedId = $props.id();
  const provider = $derived(adminContext.chatProvider);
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
  let followUpDraft = $state('');

  let text = $state('');
  let loading = $state(false);
  let abortController: AbortController | null = null;
  let requestEpoch = 0;

  function cancelRequest(): void {
    requestEpoch += 1;
    abortController?.abort();
    abortController = null;
  }

  function clearScope(): void {
    cancelRequest();
    loading = false;
    text = '';
  }

  function close(): void {
    open = false;
    clearScope();
  }

  function isCurrentRequest(epoch: number, controller: AbortController): boolean {
    return epoch === requestEpoch && abortController === controller && !controller.signal.aborted;
  }

  async function executePrompt(
    scopedProvider: ChatProvider,
    scopedContext: ChatContext,
    prompt: string,
  ): Promise<void> {
    cancelRequest();
    const epoch = requestEpoch;
    const controller = new AbortController();
    abortController = controller;
    loading = true;
    text = '';

    const request: ChatMessage = {
      id: `copilot-${generatedId}-${epoch}`,
      role: 'user',
      parts: [{ type: 'text', text: prompt }],
      createdAt: Date.now(),
      status: 'complete',
    };

    try {
      await consumeTextResponse(
        scopedProvider.sendMessage([request], { signal: controller.signal, context: scopedContext }),
        (nextText) => { text = nextText; },
        { signal: controller.signal, isCurrent: () => isCurrentRequest(epoch, controller) },
      );
    } catch (error) {
      if (isCurrentRequest(epoch, controller) && !(error instanceof Error && error.name === 'AbortError')) {
        text = 'Failed to generate insights for this context.';
      }
    } finally {
      if (isCurrentRequest(epoch, controller)) {
        loading = false;
        abortController = null;
      }
    }
  }

  async function requestInsights(scopedProvider: ChatProvider, scopedContext: ChatContext): Promise<void> {
    const prompt = `Analyze the current admin context and provide three concise operational insights or suggestions.
Resource: ${scopedContext.currentResource ?? 'Dashboard'}
View: ${scopedContext.currentView ?? 'List'}
Record ID: ${scopedContext.selectedRecordId ?? 'None'}
Use bullet points and do not include introductory text.`;
    await executePrompt(scopedProvider, scopedContext, prompt);
  }

  async function refresh(): Promise<void> {
    const scopedProvider: ChatProvider | null = provider;
    if (!scopedProvider) return;
    await requestInsights(scopedProvider, definedOptions({
      currentResource: chatContext.currentResource,
      selectedRecordId: chatContext.selectedRecordId,
      currentView: chatContext.currentView,
      pathname: chatContext.pathname,
    }));
  }

  async function submitFollowUp(event: SubmitEvent): Promise<void> {
    event.preventDefault();
    const scopedProvider: ChatProvider | null = provider;
    if (!scopedProvider || loading) return;
    const compiled = compilePromptFromSlots(slotPack.slots, slotValues, followUpDraft);
    if (!compiled.prompt) return;
    followUpDraft = '';
    await executePrompt(scopedProvider, definedOptions({
      currentResource: compiled.activeSlots['resource'] ?? chatContext.currentResource,
      selectedRecordId: chatContext.selectedRecordId,
      currentView: chatContext.currentView,
      pathname: chatContext.pathname,
    }), compiled.prompt);
  }

  $effect(() => {
    const scopedProvider: ChatProvider | null = provider;
    const scopedContext: ChatContext = definedOptions({
      currentResource: chatContext.currentResource,
      selectedRecordId: chatContext.selectedRecordId,
      currentView: chatContext.currentView,
      pathname: chatContext.pathname,
    });
    const tenant = adminContext.tenantCacheKey?.__svadminTenant;
    const shouldFetch = open;
    void tenant;

    clearScope();
    if (shouldFetch && scopedProvider) void requestInsights(scopedProvider, scopedContext);
    return cancelRequest;
  });
</script>

{#if open}
  <aside
    class={cn('svadmin-ai svadmin-ai__surface fixed inset-y-0 right-0 z-40 flex w-full max-w-sm flex-col rounded-none border-y-0 border-r-0 shadow-xl', className)}
    aria-label="Copilot panel"
    transition:slide={{ axis: 'x', duration: 240 }}
  >
    <header class="flex min-h-14 items-center justify-between border-b border-border bg-muted/20 px-4">
      <h2 class="flex items-center gap-2 font-semibold">
        <Sparkles class="size-4 text-primary" aria-hidden="true" />
        Copilot
      </h2>
      <button type="button" class="svadmin-ai__icon-button svadmin-ai__icon-button--close" aria-label="Close copilot" title="Close copilot" onclick={close}>
        <X size={14} strokeWidth={1.75} aria-hidden="true" />
      </button>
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

    <div class="min-h-0 flex-1 overflow-y-auto p-4" aria-live="polite" aria-busy={loading}>
      {#if pendingApprovals.length > 0}
        <div class="svadmin-copilot-approvals" role="region" aria-label="Pending mutation approvals">
          {#each pendingApprovals as item (item.id)}
            <div class="svadmin-copilot-approval-card" data-testid="copilot-approval-{item.id}">
              <div class="svadmin-copilot-approval-title">
                Confirm <code>{item.operation.kind}</code> on <code>{item.operation.resource}</code>
              </div>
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
        <h3 class="text-xs font-semibold uppercase text-muted-foreground">Smart insights</h3>
        <button
          type="button"
          class="svadmin-ai__button svadmin-ai__button--ghost min-h-8 px-2"
          aria-label="Refresh insights"
          disabled={loading || !provider}
          onclick={refresh}
        >
          <RefreshCcw class={cn('size-3.5', loading && 'animate-spin')} aria-hidden="true" />
        </button>
      </div>

      {#if !provider}
        <p class="svadmin-ai__muted py-4 text-center text-sm">ChatProvider is not configured.</p>
      {:else if loading && !text}
        <p class="svadmin-ai__muted flex items-center justify-center gap-2 py-4 text-sm">
          <LoaderCircle class="size-4 animate-spin" aria-hidden="true" />
          Analyzing…
        </p>
      {:else if text}
        <div class="rounded border border-primary/10 bg-primary/5 p-3 text-sm">
          <Response text={text} streaming={loading} />
        </div>
      {:else}
        <p class="svadmin-ai__muted py-4 text-center text-sm">No insights available.</p>
      {/if}
    </div>

    {#if provider}
      <form class="svadmin-copilot-composer border-t border-border p-4" onsubmit={submitFollowUp}>
        {#if enablePromptSlots && slotPack.slots.length > 0}
          <PromptSlotBar slots={slotPack.slots} bind:values={slotValues} disabled={loading} />
        {/if}
        <div class="svadmin-copilot-input-row">
          <input
            type="text"
            class="svadmin-copilot-input"
            aria-label="Ask Copilot"
            placeholder="Ask or refine with structured slots…"
            bind:value={followUpDraft}
            disabled={loading}
          />
          <button
            type="submit"
            class="svadmin-copilot-btn svadmin-copilot-btn--primary"
            aria-label="Send copilot query"
            disabled={loading}
          >
            <Send size={14} aria-hidden="true" />
          </button>
        </div>
      </form>
    {/if}
  </aside>
{/if}

<style>
  .svadmin-copilot-approvals {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    margin-bottom: 0.75rem;
  }
  .svadmin-copilot-approval-card {
    padding: 0.625rem 0.75rem;
    border: 1px solid var(--border);
    border-radius: 0.25rem;
    background: var(--card);
    font-size: 0.75rem;
  }
  .svadmin-copilot-approval-title {
    margin-bottom: 0.5rem;
    color: var(--foreground);
    font-weight: 500;
  }
  .svadmin-copilot-approval-actions {
    display: flex;
    gap: 0.5rem;
  }
  .svadmin-copilot-composer {
    display: flex;
    flex-direction: column;
    gap: 0.375rem;
    background: var(--card);
  }
  .svadmin-copilot-input-row {
    display: flex;
    align-items: center;
    gap: 0.375rem;
  }
  .svadmin-copilot-input {
    flex: 1;
    min-width: 0;
    height: 2rem;
    padding: 0 0.625rem;
    border: 1px solid var(--border);
    border-radius: 0.25rem;
    background: var(--background, transparent);
    color: var(--foreground);
    font-size: 0.8125rem;
    outline: none;
  }
  .svadmin-copilot-input:focus {
    border-color: var(--primary);
  }
  .svadmin-copilot-btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    height: 2rem;
    padding: 0 0.625rem;
    border: 1px solid var(--border);
    border-radius: 0.25rem;
    background: var(--card);
    color: var(--foreground);
    font-size: 0.75rem;
    font-weight: 500;
    cursor: pointer;
  }
  .svadmin-copilot-btn--primary {
    border-color: var(--primary);
    background: var(--primary);
    color: var(--primary-foreground, #ffffff);
  }
  .svadmin-copilot-btn:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
</style>
