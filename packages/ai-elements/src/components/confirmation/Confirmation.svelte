<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import { Check, CircleAlert, Clock3, X } from '@lucide/svelte';
  import { cn } from '../../utils.js';
  import {
    provideConfirmationContext,
    type ConfirmationApproval,
    type ConfirmationState,
    type ConfirmationStatus,
  } from './context.svelte.js';

  interface Props extends Omit<HTMLAttributes<HTMLElement>, 'children' | 'class' | 'title'> {
    title?: string;
    description?: string;
    status?: ConfirmationStatus;
    state?: ConfirmationState;
    approval?: ConfirmationApproval;
    confirmLabel?: string;
    cancelLabel?: string;
    disabled?: boolean;
    class?: string;
    children?: Snippet;
    onconfirm?: () => void | Promise<void>;
    oncancel?: () => void | Promise<void>;
  }

  let {
    title = 'Confirmation required',
    description,
    status = 'pending',
    state: stateProp,
    approval,
    confirmLabel = 'Confirm',
    cancelLabel = 'Cancel',
    disabled = false,
    class: className = '',
    children,
    onconfirm,
    oncancel,
    ...rest
  }: Props = $props();

  const componentId = $props.id();
  let busy = $state(false);
  const officialMode = $derived(stateProp !== undefined || approval !== undefined);
  const resolvedState = $derived<ConfirmationState>(stateProp ?? (
    status === 'pending' ? 'approval-requested'
      : status === 'approved' ? 'output-available'
        : 'output-denied'
  ));
  const resolvedApproval = $derived<ConfirmationApproval | undefined>(approval ?? (
    status === 'approved' ? { approved: true }
      : status === 'rejected' || status === 'expired' ? { approved: false }
        : undefined
  ));
  const visible = $derived(!officialMode || (
    resolvedApproval !== undefined
    && resolvedState !== 'input-streaming'
    && resolvedState !== 'input-available'
  ));
  const actionable = $derived(status === 'pending' && !disabled && !busy);
  const statusLabel = $derived.by(() => {
    switch (status) {
      case 'approved': return 'Approved';
      case 'rejected': return 'Rejected';
      case 'expired': return 'Expired';
      default: return 'Awaiting confirmation';
    }
  });

  async function run(action?: () => void | Promise<void>) {
    if (!actionable || !action) return;
    busy = true;
    try {
      await action();
    } finally {
      busy = false;
    }
  }

  provideConfirmationContext({
    get approval() { return resolvedApproval; },
    get state() { return resolvedState; },
    get status() { return status; },
  });
</script>

{#if visible}
<section {...rest} class={cn('svadmin-ai-confirmation grid gap-4 rounded-lg border border-border bg-card p-4 text-card-foreground', `svadmin-ai-confirmation--${status}`, className)} aria-labelledby={`${componentId}-title`} data-slot="confirmation">
  {#if children}
    {@render children()}
  {:else}
  <div class="svadmin-ai-confirmation__heading flex items-start justify-between gap-4 max-[36rem]:flex-col">
    <div>
      <h3 id={`${componentId}-title`} class="m-0 text-[0.95rem] font-semibold">{title}</h3>
      {#if description}<p class="mt-1 mb-0 text-[0.82rem] leading-[1.45] text-muted-foreground">{description}</p>{/if}
    </div>
    <span
      class={cn(
        'svadmin-ai-confirmation__status inline-flex flex-none items-center gap-1.5 rounded-full border px-2 py-1 text-[0.72rem] whitespace-nowrap',
        status === 'approved'
          ? 'border-success/40 text-success'
          : status === 'rejected' || status === 'expired'
            ? 'border-destructive/40 text-destructive'
            : 'border-border text-muted-foreground',
      )}
      data-status={status}
    >
      {#if status === 'approved'}<Check size={14} aria-hidden="true" />
      {:else if status === 'rejected' || status === 'expired'}<CircleAlert size={14} aria-hidden="true" />
      {:else}<Clock3 size={14} aria-hidden="true" />{/if}
      {statusLabel}
    </span>
  </div>
  {#if status === 'pending'}
    <div class="svadmin-ai-confirmation__actions flex justify-end gap-2">
      {#if oncancel}<button class="svadmin-ai-confirmation__button svadmin-ai-confirmation__button--ghost inline-flex min-h-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-border bg-transparent px-3 py-2 text-[0.82rem] text-foreground [font:inherit] enabled:hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50" type="button" disabled={!actionable} onclick={() => run(oncancel)}><X size={15} aria-hidden="true" />{cancelLabel}</button>{/if}
      {#if onconfirm}<button class="svadmin-ai-confirmation__button inline-flex min-h-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg border border-transparent bg-primary px-3 py-2 text-[0.82rem] text-primary-foreground [font:inherit] enabled:hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50" type="button" disabled={!actionable} aria-busy={busy} onclick={() => run(onconfirm)}><Check size={15} aria-hidden="true" />{busy ? 'Working…' : confirmLabel}</button>{/if}
    </div>
  {/if}
  {/if}
</section>
{/if}
