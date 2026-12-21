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
  import {
    joinInlineStyles,
    resolveSemanticAnatomy,
    type SemanticSlotResolver,
    type SemanticSlotsFor,
  } from '../semantic-anatomy.js';
  import { cn } from '../utils.js';
  import { useComponentConfig } from './component-config.js';

  interface Props {
    items: readonly T[];
    columns?: number | MasonryBreakpoints;
    gutter?: number | [number, number];
    itemKey?: (item: T, index: number) => string | number;
    estimateHeight?: (item: T, index: number) => number;
    item: Snippet<[T, number]>;
    classNames?: SemanticSlotResolver<SemanticSlotsFor<'Masonry'>>;
    styles?: SemanticSlotResolver<SemanticSlotsFor<'Masonry'>>;
    style?: string;
    class?: string;
  }

  let {
    items,
    columns = { xs: 1, sm: 2, md: 3, lg: 4 },
    gutter = 16,
    itemKey,
    estimateHeight,
    item: itemSnippet,
    classNames,
    styles,
    style,
    class: className = '',
  }: Props = $props();

  const config = useComponentConfig();
  let containerEl = $state<HTMLDivElement | null>(null);
  let containerWidth = $state(0);
  let windowWidth = $state(typeof window !== 'undefined' ? window.innerWidth : 1024);
  let measuredHeights = $state<Record<string, number>>({});
  let containerObserver: ResizeObserver | null = null;

  const gutterX = $derived(Array.isArray(gutter) ? gutter[0] : gutter);
  const gutterY = $derived(Array.isArray(gutter) ? gutter[1] : gutter);

  function resolveItemKey(entry: T, index: number): string {
    if (itemKey) return String(itemKey(entry, index));
    if (entry && typeof entry === 'object') {
      const rec = entry as Record<string, unknown>;
      if (typeof rec['id'] === 'string' || typeof rec['id'] === 'number') return String(rec['id']);
      if (typeof rec['key'] === 'string' || typeof rec['key'] === 'number') return String(rec['key']);
    }
    return String(index);
  }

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
    if (containerEl && containerEl.clientWidth > 0) {
      containerWidth = containerEl.clientWidth;
    }
  }

  onMount(() => {
    if (typeof window === 'undefined') return;
    window.addEventListener('resize', handleResize);
    if (containerEl && typeof ResizeObserver !== 'undefined') {
      containerObserver = new ResizeObserver((entries) => {
        const w = entries[0]?.contentRect.width ?? containerEl?.clientWidth ?? 0;
        if (w > 0) containerWidth = w;
      });
      containerObserver.observe(containerEl);
    }
  });

  onDestroy(() => {
    containerObserver?.disconnect();
    if (typeof window === 'undefined') return;
    window.removeEventListener('resize', handleResize);
  });

  function measureItem(node: HTMLElement, key: string) {
    let currentKey = key;
    const record = () => {
      const next = Math.round(node.getBoundingClientRect().height || node.offsetHeight);
      if (next > 0 && Math.abs((measuredHeights[currentKey] ?? 0) - next) >= 1) {
        measuredHeights = { ...measuredHeights, [currentKey]: next };
      }
    };
    record();
    let observer: ResizeObserver | null = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(record);
      observer.observe(node);
    }
    return {
      update(nextKey: string) {
        currentKey = nextKey;
        record();
      },
      destroy() {
        observer?.disconnect();
      },
    };
  }

  const effectiveWidth = $derived(containerWidth > 0 ? containerWidth : windowWidth);
  const colCount = $derived(resolveColumns(effectiveWidth, columns));
  const slotMap = $derived(
    resolveSemanticAnatomy({
      component: 'Masonry',
      props: { columns: colCount, gutterX, gutterY },
      baseStyles: { root: style },
      configClassNames: config.semanticClassNames,
      configStyles: config.semanticStyles,
      classNames,
      styles,
    }),
  );

  const distributedColumns = $derived.by(() => {
    const buckets: Array<Array<{ entry: T; index: number; key: string }>> = Array.from({ length: colCount }, () => []);
    const heights = Array.from({ length: colCount }, () => 0);
    items.forEach((entry, index) => {
      const key = resolveItemKey(entry, index);
      let targetCol = 0;
      for (let col = 1; col < colCount; col++) {
        if ((heights[col] ?? 0) < (heights[targetCol] ?? 0)) {
          targetCol = col;
        }
      }
      const itemHeight = measuredHeights[key] ?? estimateHeight?.(entry, index) ?? 1;
      buckets[targetCol]?.push({ entry, index, key });
      heights[targetCol] = (heights[targetCol] ?? 0) + itemHeight + gutterY;
    });
    return buckets;
  });
</script>

<div
  bind:this={containerEl}
  class={cn('svadmin-masonry grid items-start', slotMap.classes.root, className)}
  data-svadmin-component="Masonry"
  data-slot="masonry-root"
  data-columns={colCount}
  style={joinInlineStyles(`grid-template-columns: repeat(${colCount}, minmax(0, 1fr)); column-gap: ${gutterX}px; row-gap: ${gutterY}px`, slotMap.styles.root)}
>
  {#each distributedColumns as bucket, colIndex (colIndex)}
    <div
      class={cn('svadmin-masonry__column flex flex-col min-w-0', slotMap.classes.column)}
      data-slot="masonry-column"
      style={joinInlineStyles(`gap: ${gutterY}px`, slotMap.styles.column)}
    >
      {#each bucket as entry (entry.key)}
        <div
          class={cn('svadmin-masonry__item', slotMap.classes.item)}
          data-slot="masonry-item"
          data-masonry-index={entry.index}
          data-masonry-key={entry.key}
          style={slotMap.styles.item}
          use:measureItem={entry.key}
        >
          {@render itemSnippet(entry.entry, entry.index)}
        </div>
      {/each}
    </div>
  {/each}
</div>
