<script lang="ts">
  import type { Snippet } from 'svelte';
  import { onDestroy } from 'svelte';
  import { observeBatchedResize } from '../raf-resize-batcher.js';
  import {
    joinInlineStyles,
    resolveSemanticAnatomy,
    type SemanticSlotResolver,
    type SemanticSlotsFor,
  } from '../semantic-anatomy.js';
  import { cn } from '../utils.js';
  import { useComponentConfig } from './component-config.js';

  interface Props {
    width?: number;
    height?: number;
    minWidth?: number;
    minHeight?: number;
    maxWidth?: number;
    maxHeight?: number;
    min?: number | [number, number];
    max?: number | [number, number];
    direction?: 'both' | 'horizontal' | 'vertical';
    directions?: Array<'left' | 'right' | 'top' | 'bottom'>;
    disabled?: boolean;
    label?: string;
    onMovingStart?: () => void;
    onMoving?: (size: { width: number; height: number }) => void;
    onMovingEnd?: () => void;
    onResizeObserved?: (size: { width: number; height: number }) => void;
    resizeIcons?: Snippet<[{ direction: 'left' | 'right' | 'top' | 'bottom' | 'corner' }]>;
    resizeTriggers?: Snippet<[{ direction: 'left' | 'right' | 'top' | 'bottom' | 'corner' }]>;
    classNames?: SemanticSlotResolver<SemanticSlotsFor<'ResizeBox'>>;
    styles?: SemanticSlotResolver<SemanticSlotsFor<'ResizeBox'>>;
    style?: string;
    class?: string;
    children?: Snippet;
  }

  let {
    width = $bindable(),
    height = $bindable(),
    minWidth,
    minHeight,
    maxWidth,
    maxHeight,
    min,
    max,
    direction = 'both',
    directions,
    disabled = false,
    label = 'Resize panel',
    onMovingStart,
    onMoving,
    onMovingEnd,
    onResizeObserved,
    resizeIcons,
    resizeTriggers,
    classNames,
    styles,
    style,
    class: className = '',
    children,
  }: Props = $props();

  const config = useComponentConfig();

  const resolvedMinWidth = $derived(
    minWidth ?? (Array.isArray(min) ? min[0] : typeof min === 'number' ? min : 120)
  );
  const resolvedMinHeight = $derived(
    minHeight ?? (Array.isArray(min) ? min[1] : typeof min === 'number' ? min : 80)
  );
  const resolvedMaxWidth = $derived(
    maxWidth ?? (Array.isArray(max) ? max[0] : typeof max === 'number' ? max : undefined)
  );
  const resolvedMaxHeight = $derived(
    maxHeight ?? (Array.isArray(max) ? max[1] : typeof max === 'number' ? max : undefined)
  );

  const resolvedDirection = $derived.by(() => {
    if (directions && directions.length > 0) {
      const hasHorizontal = directions.includes('left') || directions.includes('right');
      const hasVertical = directions.includes('top') || directions.includes('bottom');
      if (hasHorizontal && hasVertical) return 'both';
      if (hasHorizontal) return 'horizontal';
      if (hasVertical) return 'vertical';
    }
    return direction;
  });

  const activeEdges = $derived.by((): Array<'left' | 'right' | 'top' | 'bottom'> => {
    if (directions && directions.length > 0) return directions;
    if (direction === 'horizontal') return ['right'];
    if (direction === 'vertical') return ['bottom'];
    return [];
  });

  const showCornerHandle = $derived(resolvedDirection === 'both');

  let element = $state<HTMLDivElement | null>(null);
  const initialWidth = width;
  const initialHeight = height;
  let dragging = $state(false);
  type ResizeEdge = 'right' | 'left' | 'bottom' | 'top' | 'corner';
  let start: { x: number; y: number; width: number; height: number; edge: ResizeEdge } | null = null;

  const clamp = (value: number, min: number, max?: number): number => Math.min(max ?? value, Math.max(min, value));

  function resize(nextWidth: number, nextHeight: number): void {
    const clampedW = resolvedDirection !== 'vertical' ? clamp(nextWidth, resolvedMinWidth, resolvedMaxWidth) : (width ?? nextWidth);
    const clampedH = resolvedDirection !== 'horizontal' ? clamp(nextHeight, resolvedMinHeight, resolvedMaxHeight) : (height ?? nextHeight);
    if (resolvedDirection !== 'vertical') width = clampedW;
    if (resolvedDirection !== 'horizontal') height = clampedH;
    onMoving?.({ width: clampedW, height: clampedH });
  }

  function onPointerMove(event: PointerEvent): void {
    if (!start) return;
    const dx = event.clientX - start.x;
    const dy = event.clientY - start.y;
    const nextWidth = start.edge === 'left'
      ? start.width - dx
      : start.edge === 'top' || start.edge === 'bottom'
        ? start.width
        : start.width + dx;
    const nextHeight = start.edge === 'top'
      ? start.height - dy
      : start.edge === 'left' || start.edge === 'right'
        ? start.height
        : start.height + dy;
    resize(nextWidth, nextHeight);
  }

  function stop(): void {
    const wasDragging = dragging;
    start = null;
    dragging = false;
    if (wasDragging) onMovingEnd?.();
    window.removeEventListener('pointermove', onPointerMove);
    window.removeEventListener('pointerup', stop);
    window.removeEventListener('pointercancel', stop);
  }

  function startResize(event: PointerEvent, edge: ResizeEdge = 'corner'): void {
    if (disabled || !element) return;
    event.preventDefault();
    start = { x: event.clientX, y: event.clientY, width: element.offsetWidth, height: element.offsetHeight, edge };
    dragging = true;
    onMovingStart?.();
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', stop);
    window.addEventListener('pointercancel', stop);
  }

  function onKeydown(event: KeyboardEvent): void {
    if (disabled || !element) return;
    const step = event.shiftKey ? 20 : 4;
    let nextWidth = element.offsetWidth;
    let nextHeight = element.offsetHeight;
    if (event.key === 'ArrowRight') nextWidth += step;
    else if (event.key === 'ArrowLeft') nextWidth -= step;
    else if (event.key === 'ArrowDown') nextHeight += step;
    else if (event.key === 'ArrowUp') nextHeight -= step;
    else return;
    event.preventDefault();
    resize(nextWidth, nextHeight);
  }

  function reset(): void {
    width = initialWidth;
    height = initialHeight;
  }

  const slotMap = $derived(
    resolveSemanticAnatomy({
      component: 'ResizeBox',
      props: { direction: resolvedDirection, disabled, dragging },
      baseStyles: { root: style },
      configClassNames: config.semanticClassNames,
      configStyles: config.semanticStyles,
      classNames,
      styles,
    }),
  );

  $effect(() => {
    if (!element || !onResizeObserved) return;
    return observeBatchedResize(element, (entry) => {
      const rect = entry?.contentRect;
      if (rect) onResizeObserved({ width: Math.round(rect.width), height: Math.round(rect.height) });
    });
  });

  onDestroy(stop);
</script>

<div
  bind:this={element}
  class={cn('svadmin-resize-box group/resize-box relative min-w-0 overflow-auto rounded-md border border-border bg-card data-[dragging=true]:select-none', slotMap.classes.root, className)}
  data-slot="resize-box-root"
  data-dragging={dragging ? 'true' : 'false'}
  data-direction={resolvedDirection}
  style={joinInlineStyles(width !== undefined ? `width:${width}px` : undefined, height !== undefined ? `height:${height}px` : undefined, slotMap.styles.root)}
>
  <div class={cn('svadmin-resize-box__content min-w-0 p-[var(--svadmin-space-3,0.75rem)]', slotMap.classes.content)} style={slotMap.styles.content} data-slot="resize-box-content">{@render children?.()}</div>
  {#if !disabled}
    {#each activeEdges as edge (edge)}
      {@const isVerticalEdge = edge === 'top' || edge === 'bottom'}
      <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
      <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
      <div
        class="svadmin-resize-box__edge absolute z-[2] touch-none data-[resize-edge=bottom]:inset-x-0 data-[resize-edge=bottom]:bottom-0 data-[resize-edge=bottom]:h-1.5 data-[resize-edge=bottom]:cursor-ns-resize data-[resize-edge=left]:inset-y-0 data-[resize-edge=left]:start-0 data-[resize-edge=left]:w-1.5 data-[resize-edge=left]:cursor-ew-resize data-[resize-edge=right]:inset-y-0 data-[resize-edge=right]:end-0 data-[resize-edge=right]:w-1.5 data-[resize-edge=right]:cursor-ew-resize data-[resize-edge=top]:inset-x-0 data-[resize-edge=top]:top-0 data-[resize-edge=top]:h-1.5 data-[resize-edge=top]:cursor-ns-resize"
        data-resize-edge={edge}
        role="separator"
        tabindex="0"
        aria-label={`${label} (${edge})`}
        aria-orientation={isVerticalEdge ? 'horizontal' : 'vertical'}
        aria-valuenow={isVerticalEdge ? (height ?? element?.offsetHeight ?? resolvedMinHeight) : (width ?? element?.offsetWidth ?? resolvedMinWidth)}
        aria-valuemin={isVerticalEdge ? resolvedMinHeight : resolvedMinWidth}
        aria-valuemax={isVerticalEdge ? (resolvedMaxHeight ?? undefined) : (resolvedMaxWidth ?? undefined)}
        onpointerdown={(e) => startResize(e, edge)}
        onkeydown={onKeydown}
        ondblclick={reset}
      >
        {#if resizeTriggers}
          {@render resizeTriggers({ direction: edge })}
        {:else if resizeIcons}
          {@render resizeIcons({ direction: edge })}
        {/if}
      </div>
    {/each}
    {#if showCornerHandle}
      <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
      <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
      <div
        class="svadmin-resize-box__handle absolute end-0 bottom-0 size-4 cursor-nwse-resize touch-none border-0 bg-[linear-gradient(135deg,transparent_45%,var(--border)_45%,var(--border)_55%,transparent_55%)] p-0 group-data-[direction=horizontal]/resize-box:cursor-ew-resize group-data-[direction=vertical]/resize-box:cursor-ns-resize focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
        role="separator"
        tabindex="0"
        aria-label={`${label}: use arrow keys to resize, double click to reset`}
        aria-orientation={resolvedDirection === 'vertical' ? 'horizontal' : 'vertical'}
        aria-valuenow={resolvedDirection === 'vertical' ? (height ?? element?.offsetHeight ?? resolvedMinHeight) : (width ?? element?.offsetWidth ?? resolvedMinWidth)}
        aria-valuemin={resolvedDirection === 'vertical' ? resolvedMinHeight : resolvedMinWidth}
        aria-valuemax={resolvedDirection === 'vertical' ? (resolvedMaxHeight ?? undefined) : (resolvedMaxWidth ?? undefined)}
        onpointerdown={(e) => startResize(e, 'corner')}
        onkeydown={onKeydown}
        ondblclick={reset}
      >
        {#if resizeTriggers}
          {@render resizeTriggers({ direction: 'corner' })}
        {:else if resizeIcons}
          {@render resizeIcons({ direction: 'corner' })}
        {/if}
      </div>
    {/if}
  {/if}
</div>
