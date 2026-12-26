<script lang="ts">
  import type { Snippet } from 'svelte';
  import { cn } from '../../utils.js';
  import AuditContent from './AuditContent.svelte';
  import type { AuditDataState } from './audit-state.js';

  export type AuditAccent = 'primary' | 'info' | 'success' | 'warning' | 'danger' | 'neutral';

  interface Props {
    title: string;
    description?: string | undefined;
    eyebrow?: string;
    accent?: AuditAccent;
    actions?: Snippet | undefined;
    children?: Snippet;
    class?: string;
    state?: AuditDataState;
    message?: string | undefined;
    retry?: (() => void) | undefined;
  }

  let {
    title,
    description,
    eyebrow,
    accent = 'primary',
    actions,
    children,
    class: className = '',
    state = 'ready',
    message,
    retry,
  }: Props = $props();
</script>

<section aria-label={title} class={cn('svadmin-audit-section min-w-0 [.layout-clean-flat_&]:relative [.layout-clean-flat_&]:border-y [.layout-clean-flat_&]:border-[var(--svadmin-border,var(--border))] [.layout-clean-flat_&]:bg-[var(--svadmin-surface,var(--card))] [.layout-clean-flat_&]:before:absolute [.layout-clean-flat_&]:before:inset-y-0 [.layout-clean-flat_&]:before:start-0 [.layout-clean-flat_&]:before:w-1 [.layout-clean-flat_&]:before:bg-[var(--svadmin-accent-color,var(--primary))] [.layout-clean-flat_&]:before:content-[\'\'] data-[accent=info]:[--svadmin-accent-color:var(--info)] data-[accent=success]:[--svadmin-accent-color:var(--success)] data-[accent=warning]:[--svadmin-accent-color:var(--warning)] data-[accent=danger]:[--svadmin-accent-color:var(--destructive)] data-[accent=neutral]:[--svadmin-accent-color:var(--muted-foreground)]', className)} data-svadmin-audit-section data-accent={accent} data-state={state}>
  <header class="flex flex-wrap items-start justify-between gap-x-4 gap-y-3 border-b border-[var(--svadmin-border,var(--border))] px-5 py-4">
    <div class="min-w-0 flex-[1_1_11rem] break-words">
      {#if eyebrow}<p class="svadmin-audit-section__eyebrow m-0 mb-1 text-[length:var(--svadmin-text-caption)] font-semibold tracking-normal text-muted-foreground">{eyebrow}</p>{/if}
      <h2 class="m-0 text-[length:var(--svadmin-text-section)] leading-6 font-medium break-words text-foreground">{title}</h2>
      {#if description}<p class="svadmin-audit-section__description m-0 mt-1 text-xs leading-[1.45] text-muted-foreground">{description}</p>{/if}
    </div>
    {#if actions && state !== 'forbidden'}<div class="svadmin-audit-section__actions flex max-w-full flex-initial flex-wrap items-center gap-2 max-md:[&_a]:inline-flex max-md:[&_a]:min-h-11 max-md:[&_a]:items-center">{@render actions()}</div>{/if}
  </header>
  <div class="svadmin-audit-section__body min-w-0 [overflow-wrap:anywhere]"><AuditContent {state} {message} {retry} {children} /></div>
</section>
