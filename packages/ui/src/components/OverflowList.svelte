<script lang="ts" generics="T">
  import { onDestroy, onMount, tick, type Snippet } from 'svelte';
  import * as Popover from './ui/popover/index.js';
  import { cn } from '../utils.js';

  interface Props {
    items: readonly T[];
    maxVisible?: number | undefined;
    collapseFrom?: 'end' | 'start';
    from?: 'end' | 'start' | undefined;
    margin?: number | undefined;
    min?: number | undefined;
    item: Snippet<[T, number]>;
    overflow?: Snippet<[T[]]>;
    overflowLabel?: string;
    class?: string;
  }

  let {
    items,
    maxVisible,
    collapseFrom: collapseFromProp = 'end',
    from,
    margin = 4,
    min: minVisible = 1,
    item: itemSnippet,
    overflow: overflowSnippet,
    overflowLabel,
    class: className = '',
  }: Props = $props();

  const effectiveCollapseFrom = $derived(from ?? collapseFromProp);
  const effectiveMargin = $derived(Math.max(0, margin));
  const effectiveMin = $derived(Math.max(0, minVisible));

  let containerEl: HTMLDivElement | undefined = $state();
  let measuredCount = $state<number | null>(null);
  let open = $state(false);
  let observer: ResizeObserver | undefined;
  let cachedWidths: number[] = [];
  let lastItemsRef: readonly T[] | undefined;

  function measureElementWidth(el: HTMLElement): number {
    const rectWidth = typeof el.getBoundingClientRect === 'function' ? el.getBoundingClientRect().width : 0;
    return Math.max(el.offsetWidth, el.scrollWidth, Math.ceil(rectWidth)) || 80;
  }

  function recomputeVisible(observedWidth?: number) {
    if (maxVisible !== undefined || !containerEl) {
      measuredCount = null;
      return;
    }
    const available = containerEl.clientWidth > 0 ? containerEl.clientWidth : (observedWidth ?? 0);
    if (!available || available <= 0) return;

    const itemEls = Array.from(containerEl.querySelectorAll<HTMLElement>('[data-svadmin-overflow-item]'));
    // 更新当前已挂载项的真实未截断宽度缓存
    for (let i = 0; i < itemEls.length; i += 1) {
      const el = itemEls[i];
      if (!el) continue;
      const itemIndex = split.offset + i;
      if (itemIndex >= 0 && itemIndex < items.length) {
        cachedWidths[itemIndex] = measureElementWidth(el);
      }
    }

    // 若尚有未测量项（例如 items 变更时），先临时全部展开以获取完整宽度
    if (items.length > 0 && cachedWidths.filter((w) => typeof w === 'number' && w > 0).length < items.length) {
      if (measuredCount !== null) {
        measuredCount = null;
        void tick().then(() => recomputeVisible(observedWidth));
        return;
      }
    }

    if (items.length === 0) {
      measuredCount = null;
      return;
    }

    const widths = items.map((_, idx) => cachedWidths[idx] ?? 80);
    const totalAllWidth = widths.reduce((sum, w) => sum + w, 0) + Math.max(0, widths.length - 1) * effectiveMargin;
    if (totalAllWidth <= available) {
      measuredCount = null;
      return;
    }

    const triggerEl = containerEl.querySelector<HTMLElement>('[data-svadmin-overflow-trigger]');
    const reservedOverflowWidth = (triggerEl && triggerEl.offsetWidth > 0 ? triggerEl.offsetWidth : 64) + effectiveMargin;
    const budget = Math.max(0, available - reservedOverflowWidth);
    let used = 0;
    let fit = 0;
    if (effectiveCollapseFrom === 'start') {
      for (let idx = widths.length - 1; idx >= 0; idx -= 1) {
        const w = widths[idx] ?? 80;
        if (used + w > budget && fit >= effectiveMin) break;
        used += w + effectiveMargin;
        fit += 1;
      }
    } else {
      for (let idx = 0; idx < widths.length; idx += 1) {
        const w = widths[idx] ?? 80;
        if (used + w > budget && fit >= effectiveMin) break;
        used += w + effectiveMargin;
        fit += 1;
      }
    }
    const clampedFit = Math.min(items.length, Math.max(effectiveMin, fit));
    measuredCount = clampedFit >= items.length ? null : clampedFit;
  }

  $effect(() => {
    if (items !== lastItemsRef) {
      lastItemsRef = items;
      cachedWidths = [];
      if (maxVisible === undefined) {
        measuredCount = null;
        void tick().then(() => recomputeVisible());
      }
    }
  });

  onMount(() => {
    if (typeof ResizeObserver === 'undefined' || !containerEl) return;
    observer = new ResizeObserver((entries) => {
      const entryWidth = entries[0]?.contentRect?.width;
      recomputeVisible(entryWidth);
    });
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
    if (effectiveCollapseFrom === 'start') {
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
  {#if effectiveCollapseFrom === 'start' && split.hidden.length > 0}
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

  {#if effectiveCollapseFrom === 'end' && split.hidden.length > 0}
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
