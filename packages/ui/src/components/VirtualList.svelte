<script lang="ts" generics="T">
  import { untrack, type Snippet } from 'svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import { cn } from '../utils.js';

  export interface VirtualListProps<T = unknown> {
    items: T[];
    itemHeight?: number;
    estimatedItemHeight?: number;
    variableHeight?: boolean;
    getEstimatedHeight?: ((item: T, index: number) => number) | undefined;
    columns?: number;
    gridGap?: number | [number, number];
    height?: number | string;
    overscan?: number;
    endReachedThreshold?: number;
    class?: string;
    keyField?: string | keyof T | ((item: T, index: number) => string | number);
    onendreached?: () => void;
    children?: Snippet<[T, number]>;
    empty?: Snippet;
  }

  let {
    items = [],
    itemHeight = 48,
    estimatedItemHeight,
    variableHeight = true,
    getEstimatedHeight,
    columns = 1,
    gridGap = 12,
    height = 400,
    overscan = 5,
    endReachedThreshold = 50,
    class: className = '',
    keyField,
    onendreached,
    children,
    empty,
  }: VirtualListProps<T> = $props();

  const i18n = useTranslation();

  let containerElement = $state<HTMLDivElement | null>(null);
  let scrollTop = $state(0);
  let measuredViewportHeight = $state<number | null>(null);
  let measuredRowHeights = $state<Record<number, number>>({});

  const safeCols = $derived(Math.max(1, Math.round(columns)));
  const gapX = $derived(Array.isArray(gridGap) ? gridGap[0] : gridGap);
  const gapY = $derived(Array.isArray(gridGap) ? gridGap[1] : gridGap);
  const baseEstHeight = $derived(Math.max(24, estimatedItemHeight ?? itemHeight));
  const fallbackHeight = $derived(typeof height === 'number' ? height : 400);
  const viewportHeight = $derived(measuredViewportHeight ?? fallbackHeight);

  const totalCount = $derived(items.length);
  const rowCount = $derived(Math.ceil(totalCount / safeCols));

  function estimateRowHeight(rowIdx: number): number {
    const measured = variableHeight ? measuredRowHeights[rowIdx] : undefined;
    if (measured !== undefined && measured > 0) return measured;
    const startItemIdx = rowIdx * safeCols;
    let maxH = baseEstHeight;
    if (getEstimatedHeight) {
      for (let c = 0; c < safeCols; c += 1) {
        const idx = startItemIdx + c;
        const item = items[idx];
        if (item !== undefined) {
          maxH = Math.max(maxH, getEstimatedHeight(item, idx));
        }
      }
    }
    return safeCols > 1 ? maxH + gapY : maxH;
  }

  const rowOffsets = $derived.by(() => {
    const offsets = new Array<number>(rowCount + 1);
    offsets[0] = 0;
    for (let r = 0; r < rowCount; r += 1) {
      offsets[r + 1] = (offsets[r] ?? 0) + estimateRowHeight(r);
    }
    return offsets;
  });

  const totalHeight = $derived(rowOffsets[rowCount] ?? 0);

  const visibleRange = $derived.by(() => {
    if (rowCount === 0) return { startRow: 0, endRow: 0 };
    let visStart = 0;
    while (visStart < rowCount - 1 && (rowOffsets[visStart + 1] ?? 0) <= scrollTop) {
      visStart += 1;
    }
    const startRow = Math.max(0, visStart - overscan);
    const viewBottom = scrollTop + Math.max(100, viewportHeight);
    let visEnd = visStart;
    while (visEnd < rowCount && (rowOffsets[visEnd] ?? 0) < viewBottom) {
      visEnd += 1;
    }
    const endRow = Math.min(rowCount, visEnd + overscan);
    return { startRow, endRow };
  });

  const visibleRows = $derived.by(() => {
    const list: Array<{ rowIdx: number; entries: Array<{ item: T; index: number }> }> = [];
    for (let r = visibleRange.startRow; r < visibleRange.endRow; r += 1) {
      const entries: Array<{ item: T; index: number }> = [];
      for (let c = 0; c < safeCols; c += 1) {
        const idx = r * safeCols + c;
        const currentItem = items[idx];
        if (currentItem !== undefined) {
          entries.push({ item: currentItem as T, index: idx });
        }
      }
      list.push({ rowIdx: r, entries });
    }
    return list;
  });

  const offsetY = $derived(rowOffsets[visibleRange.startRow] ?? 0);

  $effect(() => {
    if (!variableHeight || !containerElement) return;
    void visibleRows;
    const rowEls = containerElement.querySelectorAll<HTMLElement>('[data-virtual-row-index]');
    untrack(() => {
      let changed = false;
      const next = { ...measuredRowHeights };
      for (const el of rowEls) {
        const idxStr = el.dataset['virtualRowIndex'];
        if (idxStr === undefined) continue;
        const rowIdx = Number(idxStr);
        const rectH = el.getBoundingClientRect().height;
        const measuredH = rectH > 0 ? Math.round(rectH + (safeCols > 1 ? gapY : 0)) : 0;
        if (measuredH > 0 && Math.abs((next[rowIdx] ?? 0) - measuredH) >= 1) {
          next[rowIdx] = measuredH;
          changed = true;
        }
      }
      if (changed) measuredRowHeights = next;
    });
  });

  function getItemKey(item: T, index: number): string | number {
    if (typeof keyField === 'function') return keyField(item, index);
    if (typeof keyField === 'string' && item && typeof item === 'object') {
      const record = item as Record<string, unknown>;
      if (record[keyField] !== undefined) return String(record[keyField]);
    }
    return index;
  }

  function handleScroll(e: Event) {
    const target = e.currentTarget as HTMLDivElement;
    scrollTop = target.scrollTop;
    measuredViewportHeight = target.clientHeight;
    if (onendreached && totalCount > 0) {
      const distanceToBottom = target.scrollHeight - (target.scrollTop + target.clientHeight);
      if (distanceToBottom <= endReachedThreshold) onendreached();
    }
  }

  export function scrollToIndex(index: number, behavior: 'auto' | 'smooth' = 'smooth') {
    if (!containerElement) return;
    const clampedIndex = Math.max(0, Math.min(index, totalCount - 1));
    const rowIdx = Math.floor(clampedIndex / safeCols);
    containerElement.scrollTo({
      top: rowOffsets[rowIdx] ?? rowIdx * baseEstHeight,
      behavior,
    });
  }

  export function scrollToTop(behavior: 'auto' | 'smooth' = 'smooth') {
    if (!containerElement) return;
    containerElement.scrollTo({ top: 0, behavior });
  }

  const containerHeightStyle = $derived(typeof height === 'number' ? `${height}px` : height);
</script>

<div
  bind:this={containerElement}
  data-svadmin-component="VirtualList"
  data-virtual-columns={safeCols > 1 ? String(safeCols) : undefined}
  class={cn(
    'relative w-full overflow-y-auto rounded-lg border border-border bg-background shadow-xs',
    className
  )}
  style="height: {containerHeightStyle};"
  onscroll={handleScroll}
>
  {#if totalCount === 0}
    {#if empty}
      {@render empty()}
    {:else}
      <div class="flex h-full min-h-32 items-center justify-center p-6 text-sm text-muted-foreground">
        {i18n.t('common.noData')}
      </div>
    {/if}
  {:else}
    <div class="relative w-full" style="height: {totalHeight}px;">
      <div
        class={cn('absolute start-0 top-0 w-full', safeCols > 1 && 'p-3')}
        style="transform: translateY({offsetY}px);"
      >
        {#each visibleRows as rowGroup (rowGroup.rowIdx)}
          <div
            data-virtual-row-index={rowGroup.rowIdx}
            class="w-full"
            style={safeCols > 1
              ? `display: grid; grid-template-columns: repeat(${safeCols}, minmax(0, 1fr)); column-gap: ${gapX}px; margin-bottom: ${gapY}px;`
              : undefined}
          >
            {#each rowGroup.entries as { item, index } (getItemKey(item, index))}
              <div
                class={cn('w-full', safeCols === 1 && 'flex items-stretch')}
                style={!variableHeight ? `height: ${itemHeight}px;` : `min-height: ${baseEstHeight}px;`}
                data-index={index}
              >
                {#if children}
                  <div class="w-full">{@render children(item, index)}</div>
                {:else}
                  <div class="flex h-full min-h-[inherit] w-full items-center border-b border-border/40 px-4 text-xs text-foreground">
                    {#if typeof item === 'object' && item !== null && 'title' in item}
                      {(item as Record<string, unknown>)['title']}
                    {:else if typeof item === 'object' && item !== null && 'name' in item}
                      {(item as Record<string, unknown>)['name']}
                    {:else if typeof item === 'object' && item !== null && 'label' in item}
                      {(item as Record<string, unknown>)['label']}
                    {:else}
                      Item {index + 1}: {String(item)}
                    {/if}
                  </div>
                {/if}
              </div>
            {/each}
          </div>
        {/each}
      </div>
    </div>
  {/if}
</div>
