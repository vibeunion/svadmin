<script module lang="ts">
  import type { Snippet } from 'svelte';
  import type { SemanticSlotResolver, SemanticSlotsFor } from '../semantic-anatomy.js';
  import type { SplitGroupPaneSpec as SplitGroupPaneSpecModel } from './split-group-math.js';

  export type SplitGroupPaneSpec = SplitGroupPaneSpecModel;

  export interface SplitGroupCollapsibleOptions {
    readonly start?: boolean | undefined;
    readonly end?: boolean | undefined;
  }

  export interface SplitGroupProps {
    direction?: 'horizontal' | 'vertical' | undefined;
    panes?: readonly SplitGroupPaneSpecModel[] | undefined;
    /** 受控或双向绑定的归一化比例数组（恒满足 sum === 1.0） */
    ratios?: number[] | undefined;
    defaultRatios?: readonly number[] | undefined;
    cascade?: boolean | undefined;
    /** 开启幽灵参考线延迟布局提交模式：拖拽期间仅移动幽灵线，松手时一次性提交布局重排 */
    lazy?: boolean | undefined;
    /** 在分隔条上渲染一键收起/展开微按钮 */
    collapsible?: boolean | SplitGroupCollapsibleOptions | undefined;
    disabled?: boolean | undefined;
    storageKey?: string | undefined;
    persistenceType?: 'localStorage' | 'sessionStorage' | undefined;
    classNames?: SemanticSlotResolver<SemanticSlotsFor<'SplitGroup'>> | undefined;
    styles?: SemanticSlotResolver<SemanticSlotsFor<'SplitGroup'>> | undefined;
    class?: string | undefined;
    style?: string | undefined;
    pane?: Snippet<[{ pane: SplitGroupPaneSpecModel; index: number; ratio: number }]> | undefined;
    first?: Snippet<[{ ratio: number }]> | undefined;
    second?: Snippet<[{ ratio: number }]> | undefined;
    third?: Snippet<[{ ratio: number }]> | undefined;
    onchange?: ((ratios: number[]) => void) | undefined;
    onChange?: ((ratios: number[]) => void) | undefined;
    onResizeEnd?: ((ratios: number[]) => void) | undefined;
  }
</script>

<script lang="ts">
  import { joinInlineStyles, resolveSemanticAnatomy } from '../semantic-anatomy.js';
  import { ChevronDown, ChevronLeft, ChevronRight, ChevronUp } from '@lucide/svelte';
  import { untrack } from 'svelte';
  import { isRtlDirection, useComponentConfig } from './component-config.js';
  import {
    dragSplitSeparator,
    normalizeSplitRatios,
    resolveEffectiveMaxRatios,
    resolveEffectiveMinRatios,
  } from './split-group-math.js';
  import { cn } from '../utils.js';

  let {
    direction = 'horizontal',
    panes: panesProp,
    ratios = $bindable<number[] | undefined>(undefined),
    defaultRatios,
    cascade = false,
    lazy = false,
    collapsible = false,
    disabled = false,
    storageKey,
    persistenceType = 'localStorage',
    classNames,
    styles,
    class: className = '',
    style,
    pane: paneSnippet,
    first,
    second,
    third,
    onchange,
    onChange,
    onResizeEnd,
  }: SplitGroupProps = $props();

  const config = useComponentConfig();
  const sgAnatomy = $derived(
    resolveSemanticAnatomy({
      component: 'SplitGroup',
      props: { direction, lazy, disabled },
      baseStyles: { root: style },
      configClassNames: config.semanticClassNames,
      configStyles: config.semanticStyles,
      classNames,
      styles,
    }),
  );
  let rootEl = $state<HTMLDivElement | null>(null);
  let containerPx = $state(0);
  let activeDragGutter = $state<number | null>(null);
  let lazyGhostPercent = $state<number | null>(null);
  let lazyPendingRatios: number[] | null = null;
  let preCollapseSnapshot = $state<Record<string, number[]>>({});

  const canCollapseStart = $derived(
    collapsible === true || (typeof collapsible === 'object' && Boolean(collapsible.start)),
  );
  const canCollapseEnd = $derived(
    collapsible === true || (typeof collapsible === 'object' && Boolean(collapsible.end)),
  );

  const effectivePanes = $derived.by<readonly SplitGroupPaneSpecModel[]>(() => {
    if (panesProp && panesProp.length > 0) return panesProp;
    const inferred: SplitGroupPaneSpecModel[] = [];
    if (first) inferred.push({ id: 'pane-0' });
    if (second) inferred.push({ id: 'pane-1' });
    if (third) inferred.push({ id: 'pane-2' });
    return inferred.length >= 2 ? inferred : [{ id: 'pane-0' }, { id: 'pane-1' }];
  });

  const minRatios = $derived(resolveEffectiveMinRatios(effectivePanes, containerPx));
  const maxRatios = $derived(resolveEffectiveMaxRatios(effectivePanes, minRatios));

  const initialSeedRatios = $derived.by(() => {
    const count = effectivePanes.length;
    const seed =
      defaultRatios && defaultRatios.length === count
        ? defaultRatios
        : effectivePanes.map((p) => p.defaultRatio ?? 1 / Math.max(1, count));
    return normalizeSplitRatios(seed, count, minRatios, maxRatios);
  });

  let internalRatios = $state<number[]>(untrack(() => [...initialSeedRatios]));
  const activeRatios = $derived(
    ratios && ratios.length === effectivePanes.length
      ? normalizeSplitRatios(ratios, effectivePanes.length, minRatios, maxRatios)
      : internalRatios.length === effectivePanes.length
        ? internalRatios
        : initialSeedRatios,
  );

  function resolveStorage(): Storage | undefined {
    if (typeof window === 'undefined') return undefined;
    try {
      return persistenceType === 'sessionStorage' ? window.sessionStorage : window.localStorage;
    } catch {
      return undefined;
    }
  }

  let hydrated = false;
  $effect(() => {
    if (hydrated || !storageKey || ratios !== undefined) return;
    const store = resolveStorage();
    if (!store) return;
    hydrated = true;
    try {
      const raw = store.getItem(storageKey);
      if (!raw) return;
      const parsed: unknown = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length === effectivePanes.length) {
        const nums = parsed.map((n) => (typeof n === 'number' && Number.isFinite(n) ? n : NaN));
        if (!nums.some((n) => Number.isNaN(n))) {
          internalRatios = normalizeSplitRatios(nums, effectivePanes.length, minRatios, maxRatios);
        }
      }
    } catch {
      // Ignore invalid persisted JSON
    }
  });

  $effect(() => {
    const target = rootEl;
    if (!target || typeof ResizeObserver === 'undefined') return;
    const updateSize = () => {
      const nextSize = direction === 'horizontal' ? target.clientWidth : target.clientHeight;
      if (nextSize > 0 && nextSize !== containerPx) {
        containerPx = nextSize;
        const clamped = normalizeSplitRatios(
          untrack(() => activeRatios),
          effectivePanes.length,
          resolveEffectiveMinRatios(effectivePanes, nextSize),
          maxRatios,
        );
        commitRatios(clamped, false);
      }
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(target);
    return () => ro.disconnect();
  });

  function persist(next: readonly number[]): void {
    if (!storageKey) return;
    const store = resolveStorage();
    try {
      store?.setItem(storageKey, JSON.stringify(next));
    } catch {
      // Ignore quota failure
    }
  }

  function commitRatios(next: number[], notify = true): void {
    if (ratios !== undefined) {
      ratios = next;
    } else {
      internalRatios = next;
    }
    if (notify) {
      onchange?.(next);
      onChange?.(next);
    }
  }

  function applyDelta(gutterIndex: number, deltaRatio: number, isFinal = false): void {
    if (disabled) return;
    const next = dragSplitSeparator({
      ratios: activeRatios,
      gutterIndex,
      deltaRatio,
      minRatios,
      maxRatios,
      cascade,
    });
    commitRatios(next, true);
    if (isFinal) {
      persist(next);
      onResizeEnd?.(next);
    }
  }

  function toggleCollapsePane(gutterIndex: number, side: 'start' | 'end', event: MouseEvent): void {
    event.stopPropagation();
    if (disabled) return;
    const targetPaneIdx = side === 'start' ? gutterIndex : gutterIndex + 1;
    const snapKey = `${gutterIndex}:${side}`;
    const currentRatio = activeRatios[targetPaneIdx] ?? 0;
    const floorRatio = minRatios[targetPaneIdx] ?? 0;
    const isCollapsed = currentRatio <= floorRatio + 1e-4;

    if (isCollapsed && preCollapseSnapshot[snapKey]) {
      const restored = normalizeSplitRatios(
        preCollapseSnapshot[snapKey],
        effectivePanes.length,
        minRatios,
        maxRatios,
      );
      preCollapseSnapshot = Object.fromEntries(
        Object.entries(preCollapseSnapshot).filter(([k]) => k !== snapKey),
      );
      commitRatios(restored, true);
      persist(restored);
      onResizeEnd?.(restored);
      return;
    }

    preCollapseSnapshot = { ...preCollapseSnapshot, [snapKey]: [...activeRatios] };
    const delta = side === 'start' ? -(currentRatio - floorRatio) : currentRatio - floorRatio;
    applyDelta(gutterIndex, delta, true);
  }

  function resetToDefaults(): void {
    if (disabled) return;
    preCollapseSnapshot = {};
    const reset = [...initialSeedRatios];
    commitRatios(reset, true);
    persist(reset);
    onResizeEnd?.(reset);
  }

  function cumulativePercentBeforeGutter(ratioList: readonly number[], gutterIndex: number): number {
    let sum = 0;
    for (let i = 0; i <= gutterIndex; i += 1) {
      sum += ratioList[i] ?? 0;
    }
    return Math.max(0, Math.min(100, sum * 100));
  }

  function handlePointerDown(gutterIndex: number, event: PointerEvent): void {
    if (disabled || event.button !== 0 || !rootEl) return;
    if ((event.target as HTMLElement | null)?.closest('[data-split-collapse]')) return;
    event.preventDefault();
    const totalPx =
      (direction === 'horizontal' ? rootEl.clientWidth : rootEl.clientHeight) || containerPx || 1;
    const startCoord = direction === 'horizontal' ? event.clientX : event.clientY;
    const startRatios = [...activeRatios];
    const rtlSign =
      direction === 'horizontal' && isRtlDirection(rootEl, config.direction) ? -1 : 1;
    activeDragGutter = gutterIndex;
    lazyPendingRatios = null;
    if (lazy) {
      lazyGhostPercent = cumulativePercentBeforeGutter(startRatios, gutterIndex);
    }

    const onMove = (moveEvent: PointerEvent) => {
      const currentCoord = direction === 'horizontal' ? moveEvent.clientX : moveEvent.clientY;
      const deltaRatio = ((currentCoord - startCoord) * rtlSign) / totalPx;
      const next = dragSplitSeparator({
        ratios: startRatios,
        gutterIndex,
        deltaRatio,
        minRatios,
        maxRatios,
        cascade,
      });
      if (lazy) {
        lazyPendingRatios = next;
        lazyGhostPercent = cumulativePercentBeforeGutter(next, gutterIndex);
      } else {
        commitRatios(next, true);
      }
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      activeDragGutter = null;
      if (lazy && lazyPendingRatios) {
        commitRatios(lazyPendingRatios, true);
      }
      lazyPendingRatios = null;
      lazyGhostPercent = null;
      persist(activeRatios);
      onResizeEnd?.([...activeRatios]);
    };

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  }

  function handleSeparatorKeydown(gutterIndex: number, event: KeyboardEvent): void {
    if (disabled) return;
    const step = event.shiftKey ? 0.05 : 0.01;
    const rtlSign =
      direction === 'horizontal' && rootEl && isRtlDirection(rootEl, config.direction) ? -1 : 1;
    if (direction === 'horizontal') {
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        applyDelta(gutterIndex, -step * rtlSign, true);
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        applyDelta(gutterIndex, step * rtlSign, true);
      }
    } else {
      if (event.key === 'ArrowUp') {
        event.preventDefault();
        applyDelta(gutterIndex, -step, true);
      } else if (event.key === 'ArrowDown') {
        event.preventDefault();
        applyDelta(gutterIndex, step, true);
      }
    }
    if (event.key === 'Home') {
      event.preventDefault();
      applyDelta(gutterIndex, -1, true);
    } else if (event.key === 'End') {
      event.preventDefault();
      applyDelta(gutterIndex, 1, true);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      resetToDefaults();
    }
  }
</script>

<div
  bind:this={rootEl}
  class={cn(
    'svadmin-split-group relative flex h-full w-full min-h-24 overflow-hidden rounded-md border border-border bg-card',
    direction === 'vertical' ? 'flex-col' : 'flex-row',
    sgAnatomy.classes.root,
    className,
  )}
  style={sgAnatomy.styles.root}
  data-svadmin-component="SplitGroup"
  data-direction={direction}
  data-lazy={lazy ? 'true' : undefined}
  data-pane-count={effectivePanes.length}
  data-ratio-sum={activeRatios.reduce((a, b) => a + b, 0).toFixed(4)}
>
  {#if lazy && lazyGhostPercent !== null}
    <div
      aria-hidden="true"
      data-split-ghost-divider
      data-ghost-percent={lazyGhostPercent.toFixed(2)}
      class={cn(
        'pointer-events-none absolute z-30 bg-primary/80 shadow-sm',
        direction === 'horizontal' ? 'top-0 bottom-0 w-0.5' : 'left-0 right-0 h-0.5',
      )}
      style={direction === 'horizontal' ? `inset-inline-start: ${lazyGhostPercent}%;` : `top: ${lazyGhostPercent}%;`}
    ></div>
  {/if}

  {#each effectivePanes as paneItem, idx (paneItem.id)}
    {@const ratio = activeRatios[idx] ?? 1 / effectivePanes.length}
    <div
      class={cn('svadmin-split-group__pane min-w-0 min-h-0 overflow-auto', sgAnatomy.classes.pane)}
      data-split-pane={paneItem.id}
      data-pane-index={idx}
      data-pane-ratio={ratio.toFixed(6)}
      style={joinInlineStyles(`flex: ${ratio} ${ratio} 0%;`, sgAnatomy.styles.pane)}
    >
      {#if paneSnippet}
        {@render paneSnippet({ pane: paneItem, index: idx, ratio })}
      {:else if idx === 0 && first}
        {@render first({ ratio })}
      {:else if idx === 1 && second}
        {@render second({ ratio })}
      {:else if idx === 2 && third}
        {@render third({ ratio })}
      {/if}
    </div>

    {#if idx < effectivePanes.length - 1}
      <!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
      <div
        role="separator"
        tabindex={disabled ? -1 : 0}
        aria-orientation={direction === 'horizontal' ? 'vertical' : 'horizontal'}
        aria-label={paneItem.label ? `Resize ${paneItem.label}` : `Resize split pane ${idx + 1}`}
        aria-valuemin={Math.round((minRatios[idx] ?? 0) * 100)}
        aria-valuemax={Math.round((maxRatios[idx] ?? 1) * 100)}
        aria-valuenow={Math.round(ratio * 100)}
        aria-disabled={disabled ? 'true' : undefined}
        data-split-gutter={idx}
        data-dragging={activeDragGutter === idx ? 'true' : undefined}
        onpointerdown={(e) => handlePointerDown(idx, e)}
        ondblclick={resetToDefaults}
        onkeydown={(e) => handleSeparatorKeydown(idx, e)}
        class={cn(
          'svadmin-split-group__gutter relative z-10 flex shrink-0 items-center justify-center bg-border/60 transition-colors select-none touch-none outline-none focus-visible:bg-primary focus-visible:ring-2 focus-visible:ring-ring',
          direction === 'horizontal'
            ? (canCollapseStart || canCollapseEnd ? 'w-3 flex-col gap-1 cursor-col-resize' : 'w-1.5 cursor-col-resize')
            : (canCollapseStart || canCollapseEnd ? 'h-3 flex-row gap-1 cursor-row-resize' : 'h-1.5 cursor-row-resize'),
          !disabled && 'hover:bg-primary/60',
          activeDragGutter === idx && 'bg-primary',
          disabled && 'cursor-not-allowed opacity-50',
          sgAnatomy.classes.resizer,
        )}
        style={sgAnatomy.styles.resizer}
      >
        {#if canCollapseStart}
          <button
            type="button"
            tabindex={-1}
            {disabled}
            aria-label="Toggle collapse start pane"
            data-split-collapse="start"
            onclick={(ev) => toggleCollapsePane(idx, 'start', ev)}
            class="inline-flex size-3.5 items-center justify-center rounded-full border border-border bg-card text-muted-foreground hover:bg-primary hover:text-primary-foreground cursor-pointer"
          >
            {#if direction === 'horizontal'}
              <ChevronLeft size={10} class="rtl:rotate-180" aria-hidden="true" />
            {:else}
              <ChevronUp size={10} aria-hidden="true" />
            {/if}
          </button>
        {/if}

        <span
          aria-hidden="true"
          class={cn(
            'rounded-full bg-muted-foreground/50',
            direction === 'horizontal' ? 'h-6 w-0.5' : 'h-0.5 w-6',
            sgAnatomy.classes.handle,
          )}
          style={sgAnatomy.styles.handle}
        ></span>

        {#if canCollapseEnd}
          <button
            type="button"
            tabindex={-1}
            {disabled}
            aria-label="Toggle collapse end pane"
            data-split-collapse="end"
            onclick={(ev) => toggleCollapsePane(idx, 'end', ev)}
            class="inline-flex size-3.5 items-center justify-center rounded-full border border-border bg-card text-muted-foreground hover:bg-primary hover:text-primary-foreground cursor-pointer"
          >
            {#if direction === 'horizontal'}
              <ChevronRight size={10} class="rtl:rotate-180" aria-hidden="true" />
            {:else}
              <ChevronDown size={10} aria-hidden="true" />
            {/if}
          </button>
        {/if}
      </div>
    {/if}
  {/each}
</div>
