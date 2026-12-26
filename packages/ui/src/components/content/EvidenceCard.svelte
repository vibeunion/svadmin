<script lang="ts">
  import type { Snippet } from 'svelte';
  import { cn } from '../../utils.js';
  import StatusPill, { type StatusPillTone } from './StatusPill.svelte';

  interface Props {
    title: string;
    status: string;
    statusTone?: StatusPillTone;
    description?: string;
    source?: string;
    children?: Snippet;
    class?: string;
  }

  let {
    title,
    status,
    statusTone = 'neutral',
    description,
    source,
    children,
    class: className = '',
  }: Props = $props();
</script>

<article
  aria-label={title}
  class={cn('svadmin-evidence-card min-w-0 [.layout-clean-flat_&]:relative [.layout-clean-flat_&]:border [.layout-clean-flat_&]:border-[var(--svadmin-border,var(--border))] [.layout-clean-flat_&]:bg-[var(--svadmin-surface,var(--card))] [.layout-clean-flat_&]:py-4 [.layout-clean-flat_&]:pe-4 [.layout-clean-flat_&]:ps-5 [.layout-clean-flat_&]:before:absolute [.layout-clean-flat_&]:before:inset-y-0 [.layout-clean-flat_&]:before:start-0 [.layout-clean-flat_&]:before:w-1 [.layout-clean-flat_&]:before:bg-[var(--svadmin-accent-color,var(--primary))] [.layout-clean-flat_&]:before:content-[\'\'] data-[accent=info]:[--svadmin-accent-color:var(--info)] data-[accent=success]:[--svadmin-accent-color:var(--success)] data-[accent=warning]:[--svadmin-accent-color:var(--warning)] data-[accent=danger]:[--svadmin-accent-color:var(--destructive)] data-[accent=neutral]:[--svadmin-accent-color:var(--muted-foreground)]', className)}
  data-svadmin-evidence-card
  data-accent={statusTone}
>
  <div class="svadmin-evidence-card__header flex flex-wrap items-start justify-between gap-4 [overflow-wrap:anywhere]">
    <h3 class="m-0 text-sv-section font-medium leading-normal text-foreground break-words">{title}</h3>
    <StatusPill label={status} tone={statusTone} />
  </div>
  {#if description}
    <p class="svadmin-evidence-card__description mt-1 mb-0 text-xs leading-[1.45] text-muted-foreground [overflow-wrap:anywhere]">
      {description}
    </p>
  {/if}
  {#if children}
    <div class="svadmin-evidence-card__body mt-3 text-sv-body leading-sv-body text-foreground">
      {@render children()}
    </div>
  {/if}
  {#if source}
    <p class="svadmin-evidence-card__source mt-4 mb-0 text-xs font-semibold leading-[1.45] text-primary [overflow-wrap:anywhere]">
      {source}
    </p>
  {/if}
</article>
