<script lang="ts" generics="T">
  import { onDestroy, onMount, type Snippet } from 'svelte';
  import * as Popover from './ui/popover/index.js';
  import { cn } from '../utils.js';

  interface Props {
    items: readonly T[];
    maxVisible?: number | undefined;
    collapseFrom?: 'end' | 'start';
    item: Snippet<[T, number]>;
    overflow?: Snippet<[T[]]>;
    overflowLabel?: string;
    class?: string;
  }

  let {
    items,
    maxVisible,
    collapseFrom = 'end',
    item: itemSnippet,
    overflow: overflowSnippet,
    overflowLabel,
    class: className = '',
  }: Props = $props();

  let containerEl: HTMLDivElement | undefined = $state();
  let measuredCount = $state<number | null>(null);
  let open = $state(false);
  let observer: ResizeObserver | undefined;

  function recomputeVisible() {
    if (maxVisible !== undefined || !containerEl) {
      measuredCount = null;
      return;
    }
    const available = containerEl.clientWidth;
    if (!available || available <= 0) return;
    const itemEls = Array.from(containerEl.querySelectorAll<HTMLElement>('[data-svadmin-overflow-item]'));
    if (itemEls.length === 0) return;
    const reservedOverflowWidth = 64;
    let used = 0;
    let fit = 0;
    for (const el of itemEls) {
      const w = el.offsetWidth || 80;
      if (used + w > available - reservedOverflowWidth && fit > 0) break;
      used += w + 4;
      fit += 1;
    }
    measuredCount = fit >= items.length ? null : Math.max(1, fit);
  }

  onMount(() => {
    if (typeof ResizeObserver === 'undefined' || !containerEl) return;
    observer = new ResizeObserver(() => recomputeVisible());
    observer.observe(containerEl);
    recomputeVisible();
  });

  onDestroy(() => {
    observer?.disconnect();
  });

  const visibleLimit = $derived.by(() => {
    if (maxVisible !== undefined) return Math.max(0, maxVisible);
    if (measuredCount !== null) return measuredCount;
    return items.length;
  });

  const split = $derived.by(() => {
    if (items.length <= visibleLimit) {
      return { visible: items as readonly T[], hidden: [] as T[], offset: 0 };
    }
    if (collapseFrom === 'start') {
      const hiddenCount = items.length - visibleLimit;
      return {
        visible: items.slice(hiddenCount),
        hidden: items.slice(0, hiddenCount),
        offset: hiddenCount,
      };
    }
    return {
      visible: items.slice(0, visibleLimit),
      hidden: items.slice(visibleLimit),
      offset: 0,
    };
  });
</script>

<div
  bind:this={containerEl}
  class={cn('svadmin-overflow-list flex items-center gap-1 min-w-0', className)}
  data-svadmin-component="OverflowList"
>
  {#if collapseFrom === 'start' && split.hidden.length > 0}
    <Popover.Root bind:open>
      <Popover.Trigger>
        {#snippet child({ props })}
          <button
            type="button"
            class="inline-flex h-7 items-center rounded border border-border bg-muted/50 px-2 text-xs font-medium text-foreground hover:bg-muted"
            data-svadmin-overflow-trigger
            {...props}
          >
            {overflowLabel ?? `+${split.hidden.length}`}
          </button>
        {/snippet}
      </Popover.Trigger>
      <Popover.Content align="start" class="w-auto min-w-44 p-2 space-y-1">
        {#if overflowSnippet}
          {@render overflowSnippet(split.hidden)}
        {:else}
          <div class="flex flex-col gap-1">
            {#each split.hidden as hiddenItem, idx (idx)}
              {@render itemSnippet(hiddenItem, idx)}
            {/each}
          </div>
        {/if}
      </Popover.Content>
    </Popover.Root>
  {/if}

  {#each split.visible as entry, idx (split.offset + idx)}
    <div data-svadmin-overflow-item class="shrink-0">
      {@render itemSnippet(entry, split.offset + idx)}
    </div>
  {/each}

  {#if collapseFrom === 'end' && split.hidden.length > 0}
    <Popover.Root bind:open>
      <Popover.Trigger>
        {#snippet child({ props })}
          <button
            type="button"
            class="inline-flex h-7 items-center rounded border border-border bg-muted/50 px-2 text-xs font-medium text-foreground hover:bg-muted"
            data-svadmin-overflow-trigger
            {...props}
          >
            {overflowLabel ?? `+${split.hidden.length}`}
          </button>
        {/snippet}
      </Popover.Trigger>
      <Popover.Content align="end" class="w-auto min-w-44 p-2 space-y-1">
        {#if overflowSnippet}
          {@render overflowSnippet(split.hidden)}
        {:else}
          <div class="flex flex-col gap-1">
            {#each split.hidden as hiddenItem, idx (visibleLimit + idx)}
              {@render itemSnippet(hiddenItem, visibleLimit + idx)}
            {/each}
          </div>
        {/if}
      </Popover.Content>
    </Popover.Root>
  {/if}
</div>
