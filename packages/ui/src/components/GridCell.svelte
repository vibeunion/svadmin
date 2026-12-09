<script lang="ts">
  import { getContext, onDestroy, type Snippet } from 'svelte';
  import { cn } from '../utils.js';
  import {
    GRID_CONTEXT_KEY,
    pickResponsiveGridNumber,
    type GridContextValue,
    type ResponsiveGridNumber,
  } from './grid-context.js';

  interface Props {
    span?: ResponsiveGridNumber;
    rowSpan?: number;
    offset?: ResponsiveGridNumber;
    suffix?: boolean;
    class?: string;
    children?: Snippet;
  }

  let { span = 1, rowSpan = 1, offset = 0, suffix = false, class: className = '', children }: Props = $props();

  const cellId = $props.id();
  const gridContext = getContext<GridContextValue | undefined>(GRID_CONTEXT_KEY);

  const resolvedSpan = $derived(
    gridContext ? gridContext.resolveNumber(span, 1) : pickResponsiveGridNumber(span, 'lg', 1),
  );
  const resolvedOffset = $derived(
    gridContext ? gridContext.resolveNumber(offset, 0) : pickResponsiveGridNumber(offset, 'lg', 0),
  );

  if (gridContext) {
    gridContext.registerCell(cellId, () => ({
      span: Math.max(1, resolvedSpan),
      offset: Math.max(0, resolvedOffset),
      suffix,
    }));
    onDestroy(() => {
      gridContext.unregisterCell(cellId);
    });
  }

  const layout = $derived(gridContext?.getLayout(cellId));
  const isVisible = $derived(layout ? layout.visible : true);
  const gridColumnStyle = $derived.by(() => {
    if (suffix) return `-1 / span ${Math.max(1, resolvedSpan)}`;
    if (layout) {
      return `${layout.startCol} / span ${Math.max(1, layout.span)}`;
    }
    if (resolvedOffset > 0) {
      return `${resolvedOffset + 1} / span ${Math.max(1, resolvedSpan)}`;
    }
    return `span ${Math.max(1, resolvedSpan)}`;
  });
</script>

<div
  class={cn('svadmin-grid-item', className)}
  data-svadmin-component="GridCell"
  data-grid-suffix={suffix ? 'true' : undefined}
  data-grid-hidden={!isVisible ? 'true' : undefined}
  data-offset={resolvedOffset > 0 ? resolvedOffset : undefined}
  style:display={!isVisible ? 'none' : undefined}
  style:grid-column={gridColumnStyle}
  style:grid-row={`span ${Math.max(1, rowSpan)}`}
>
  {@render children?.()}
</div>

<style>
  .svadmin-grid-item {
    min-width: 0;
  }
</style>
