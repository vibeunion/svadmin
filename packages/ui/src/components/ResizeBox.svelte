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
  class={cn('svadmin-resize-box', slotMap.classes.root, className)}
  data-slot="resize-box-root"
  data-dragging={dragging ? 'true' : 'false'}
  data-direction={resolvedDirection}
  style={joinInlineStyles(width !== undefined ? `width:${width}px` : undefined, height !== undefined ? `height:${height}px` : undefined, slotMap.styles.root)}
>
  <div class={cn('svadmin-resize-box__content', slotMap.classes.content)} style={slotMap.styles.content} data-slot="resize-box-content">{@render children?.()}</div>
  {#if !disabled}
    {#each activeEdges as edge (edge)}
      {@const isVerticalEdge = edge === 'top' || edge === 'bottom'}
      <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
      <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
      <div
        class="svadmin-resize-box__edge"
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
        class="svadmin-resize-box__handle"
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

<style>
  .svadmin-resize-box {
    position: relative;
    min-width: 0;
    overflow: auto;
    border: 1px solid var(--border);
    border-radius: var(--radius-md);
    background: var(--card);
  }
  .svadmin-resize-box__content { min-width: 0; padding: var(--svadmin-space-3); }
  .svadmin-resize-box[data-dragging='true'] { user-select: none; }
  .svadmin-resize-box__edge { position: absolute; z-index: 2; touch-action: none; }
  .svadmin-resize-box__edge[data-resize-edge='right'] { inset-block: 0; inset-inline-end: 0; width: 6px; cursor: ew-resize; }
  .svadmin-resize-box__edge[data-resize-edge='left'] { inset-block: 0; inset-inline-start: 0; width: 6px; cursor: ew-resize; }
  .svadmin-resize-box__edge[data-resize-edge='bottom'] { inset-inline: 0; inset-block-end: 0; height: 6px; cursor: ns-resize; }
  .svadmin-resize-box__edge[data-resize-edge='top'] { inset-inline: 0; inset-block-start: 0; height: 6px; cursor: ns-resize; }
  .svadmin-resize-box__handle {
    position: absolute;
    inset-inline-end: 0;
    inset-block-end: 0;
    width: 1rem;
    height: 1rem;
    padding: 0;
    border: 0;
    background: linear-gradient(135deg, transparent 45%, var(--border) 45%, var(--border) 55%, transparent 55%);
    cursor: nwse-resize;
    touch-action: none;
  }
  .svadmin-resize-box[data-direction='horizontal'] .svadmin-resize-box__handle { cursor: ew-resize; }
  .svadmin-resize-box[data-direction='vertical'] .svadmin-resize-box__handle { cursor: ns-resize; }
  .svadmin-resize-box__handle:focus-visible { outline: var(--svadmin-focus-width) solid var(--ring); outline-offset: var(--svadmin-focus-offset); }
</style>
