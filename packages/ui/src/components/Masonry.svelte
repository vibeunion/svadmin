<script lang="ts" module>
  export interface MasonryBreakpoints {
    xs?: number;
    sm?: number;
    md?: number;
    lg?: number;
    xl?: number;
  }
</script>

<script lang="ts" generics="T">
  import { onDestroy, onMount, type Snippet } from 'svelte';
  import { cn } from '../utils.js';

  interface Props {
    items: readonly T[];
    columns?: number | MasonryBreakpoints;
    gutter?: number;
    estimateHeight?: (item: T, index: number) => number;
    item: Snippet<[T, number]>;
    class?: string;
  }

  let {
    items,
    columns = { xs: 1, sm: 2, md: 3, lg: 4 },
    gutter = 16,
    estimateHeight,
    item: itemSnippet,
    class: className = '',
  }: Props = $props();

  let windowWidth = $state(typeof window !== 'undefined' ? window.innerWidth : 1024);
  let measuredHeights = $state<Record<number, number>>({});

  function resolveColumns(width: number, spec: number | MasonryBreakpoints): number {
    if (typeof spec === 'number') return Math.max(1, spec);
    if (width >= 1280 && spec.xl) return spec.xl;
    if (width >= 1024 && spec.lg) return spec.lg;
    if (width >= 768 && spec.md) return spec.md;
    if (width >= 640 && spec.sm) return spec.sm;
    return Math.max(1, spec.xs ?? spec.sm ?? spec.md ?? 1);
  }

  function handleResize(): void {
    if (typeof window !== 'undefined') windowWidth = window.innerWidth;
  }

  onMount(() => {
    if (typeof window === 'undefined') return;
    window.addEventListener('resize', handleResize);
  });

  onDestroy(() => {
    if (typeof window === 'undefined') return;
    window.removeEventListener('resize', handleResize);
  });

  function measureItem(node: HTMLElement, index: number) {
    let currentIndex = index;
    const record = () => {
      const next = Math.round(node.getBoundingClientRect().height || node.offsetHeight);
      if (next > 0 && Math.abs((measuredHeights[currentIndex] ?? 0) - next) >= 1) {
        measuredHeights = { ...measuredHeights, [currentIndex]: next };
      }
    };
    record();
    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(record);
      observer.observe(node);
    }
    return {
      update(nextIndex: number) {
        currentIndex = nextIndex;
        record();
      },
      destroy() {
        observer?.disconnect();
      },
    };
  }

  const colCount = $derived(resolveColumns(windowWidth, columns));

  const distributedColumns = $derived.by(() => {
    const buckets: Array<Array<{ entry: T; index: number }>> = Array.from({ length: colCount }, () => []);
    const heights = Array.from({ length: colCount }, () => 0);
    items.forEach((entry, index) => {
      let targetCol = 0;
      for (let col = 1; col < colCount; col++) {
        if ((heights[col] ?? 0) < (heights[targetCol] ?? 0)) {
          targetCol = col;
        }
      }
      const itemHeight = measuredHeights[index] ?? estimateHeight?.(entry, index) ?? 1;
      buckets[targetCol]?.push({ entry, index });
      heights[targetCol] = (heights[targetCol] ?? 0) + itemHeight + gutter;
    });
    return buckets;
  });
</script>

<div
  class={cn('svadmin-masonry grid items-start', className)}
  data-svadmin-component="Masonry"
  data-columns={colCount}
  style={`grid-template-columns: repeat(${colCount}, minmax(0, 1fr)); gap: ${gutter}px;`}
>
  {#each distributedColumns as bucket, colIndex (colIndex)}
    <div class="svadmin-masonry__column flex flex-col min-w-0" style={`gap: ${gutter}px;`}>
      {#each bucket as entry (entry.index)}
        <div class="svadmin-masonry__item" data-masonry-index={entry.index} use:measureItem={entry.index}>
          {@render itemSnippet(entry.entry, entry.index)}
        </div>
      {/each}
    </div>
  {/each}
</div>
