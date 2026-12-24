<script module lang="ts">
  export type QueueItemStatus = 'queued' | 'running' | 'complete' | 'failed' | 'cancelled';
  export interface QueueDataItem {
    id: string;
    title: string;
    description?: string;
    status?: QueueItemStatus;
    progress?: number;
    createdAt?: number | Date;
  }
</script>

<script lang="ts">
  import type { Snippet } from 'svelte';
  import { Check, CircleAlert, Clock3, LoaderCircle, ListTodo, RotateCcw, X } from '@lucide/svelte';
  import { cn } from '../../utils.js';

  interface Props {
    items?: QueueDataItem[];
    title?: string;
    selectedId?: string | null;
    emptyLabel?: string;
    class?: string;
    children?: Snippet;
    onselect?: (item: QueueDataItem) => void;
    oncancel?: (item: QueueDataItem) => void | Promise<void>;
    onretry?: (item: QueueDataItem) => void | Promise<void>;
    onclear?: () => void | Promise<void>;
  }

  let {
    items = [],
    title = 'Queue',
    selectedId = $bindable<string | null>(null),
    emptyLabel = 'Nothing in the queue.',
    class: className = '',
    children,
    onselect,
    oncancel,
    onretry,
    onclear,
  }: Props = $props();

  const componentId = $props.id();
  let busyId = $state<string | null>(null);
  const activeCount = $derived(items.filter((item) => item.status === 'running' || item.status === 'queued').length);

  function statusOf(item: QueueDataItem): QueueItemStatus {
    return item.status ?? 'queued';
  }

  async function run(item: QueueDataItem, action?: (value: QueueDataItem) => void | Promise<void>) {
    if (!action || busyId) return;
    busyId = item.id;
    try {
      await action(item);
    } finally {
      busyId = null;
    }
  }
</script>

<section class={cn('svadmin-ai-queue grid gap-3 rounded-lg border border-border bg-card p-4 text-card-foreground', className)} aria-labelledby={`${componentId}-title`}>
  {#if children && items.length === 0}
    {@render children()}
  {:else}
  <header class="svadmin-ai-queue__header flex items-center justify-between gap-3">
    <div class="svadmin-ai-queue__title flex items-center gap-2"><ListTodo size={16} aria-hidden="true" /><h3 id={`${componentId}-title`} class="m-0 text-[0.9rem] font-semibold">{title}</h3><span class="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-muted px-1 text-[0.7rem] tabular-nums text-muted-foreground">{activeCount}</span></div>
    {#if onclear && items.length > 0}<button class="svadmin-ai-queue__clear cursor-pointer border-0 bg-transparent p-0 text-[0.73rem] text-primary [font:inherit] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring" type="button" onclick={onclear}>Clear completed</button>{/if}
  </header>

  {#if items.length === 0}
    <p class="svadmin-ai-queue__empty m-0 py-4 text-center text-[0.8rem] text-muted-foreground">{emptyLabel}</p>
  {:else}
    <ul class="svadmin-ai-queue__list m-0 grid list-none gap-1 p-0">
      {#each items as item (item.id)}
        {@const status = statusOf(item)}
        <li class={cn('svadmin-ai-queue__item flex min-w-0 items-center gap-1.5 rounded-lg border', `svadmin-ai-queue__item--${status}`, selectedId === item.id ? 'svadmin-ai-queue__item--selected border-ring bg-primary/10' : 'border-transparent')}>
          <button class="svadmin-ai-queue__item-main flex min-w-0 flex-1 cursor-pointer items-start gap-2 border-0 bg-transparent p-2 text-left text-inherit [font:inherit] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring" type="button" aria-pressed={selectedId === item.id} onclick={() => { selectedId = item.id; onselect?.(item); }}>
            <span class={cn('svadmin-ai-queue__marker inline-flex size-6 flex-none items-center justify-center rounded-full bg-muted', status === 'running' ? 'text-primary' : status === 'complete' ? 'text-success' : status === 'failed' ? 'text-destructive' : 'text-muted-foreground')} aria-hidden="true">
              {#if status === 'running'}<LoaderCircle class="svadmin-ai-queue__spin animate-spin motion-reduce:animate-none" size={14} />{:else if status === 'complete'}<Check size={14} />{:else if status === 'failed'}<CircleAlert size={14} />{:else if status === 'cancelled'}<X size={14} />{:else}<Clock3 size={14} />{/if}
            </span>
            <span class="svadmin-ai-queue__copy grid min-w-0 flex-1 gap-0.5"><strong class="truncate text-[0.8rem] font-medium" title={item.title}>{item.title}</strong>{#if item.description}<small class="truncate text-[0.72rem] text-muted-foreground" title={item.description}>{item.description}</small>{/if}{#if typeof item.progress === 'number'}{@const normalizedProgress = Math.max(0, Math.min(100, item.progress))}<span class="svadmin-ai-queue__progress mt-1 block h-1 overflow-hidden rounded-full bg-muted" aria-label={`${normalizedProgress}% complete`}><span class="block h-full rounded-full bg-primary" style={`width: ${normalizedProgress}%`}></span></span>{/if}</span>
          </button>
          <div class="svadmin-ai-queue__actions flex flex-none gap-1 pr-1.5">
            {#if status === 'running' && oncancel}<button type="button" class="svadmin-ai-queue__icon-button inline-flex size-[1.9rem] cursor-pointer items-center justify-center rounded-lg border border-border bg-transparent text-foreground enabled:hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50" aria-label={`Cancel ${item.title}`} title={`Cancel ${item.title}`} disabled={busyId !== null} onclick={() => run(item, oncancel)}><X size={14} aria-hidden="true" /></button>{/if}
            {#if status === 'failed' && onretry}<button type="button" class="svadmin-ai-queue__icon-button inline-flex size-[1.9rem] cursor-pointer items-center justify-center rounded-lg border border-border bg-transparent text-foreground enabled:hover:bg-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50" aria-label={`Retry ${item.title}`} title={`Retry ${item.title}`} disabled={busyId !== null} onclick={() => run(item, onretry)}><RotateCcw size={14} aria-hidden="true" /></button>{/if}
          </div>
        </li>
      {/each}
    </ul>
  {/if}
  {#if children}<div class="svadmin-ai-queue__footer border-t border-border pt-3">{@render children()}</div>{/if}
  {/if}
</section>
