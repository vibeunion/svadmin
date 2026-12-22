<script module lang="ts">
  import type { Snippet } from 'svelte';
  import type { SplitGroupPaneSpec as SplitGroupPaneSpecModel } from './split-group-math.js';

  export type SplitGroupPaneSpec = SplitGroupPaneSpecModel;

  export interface SplitGroupProps {
    direction?: 'horizontal' | 'vertical' | undefined;
    panes?: readonly SplitGroupPaneSpecModel[] | undefined;
    /** 受控或双向绑定的归一化比例数组（恒满足 sum === 1.0） */
    ratios?: number[] | undefined;
    defaultRatios?: readonly number[] | undefined;
    cascade?: boolean | undefined;
    disabled?: boolean | undefined;
    storageKey?: string | undefined;
    persistenceType?: 'localStorage' | 'sessionStorage' | undefined;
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
    disabled = false,
    storageKey,
    persistenceType = 'localStorage',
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
  let rootEl = $state<HTMLDivElement | null>(null);
  let containerPx = $state(0);
  let activeDragGutter = $state<number | null>(null);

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
        // 容器缩放时按最新 minPx 约束自动重新归一化，绝不溢出视口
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

  function resetToDefaults(): void {
    if (disabled) return;
    const reset = [...initialSeedRatios];
    commitRatios(reset, true);
    persist(reset);
    onResizeEnd?.(reset);
  }

  function handlePointerDown(gutterIndex: number, event: PointerEvent): void {
    if (disabled || event.button !== 0 || !rootEl) return;
    event.preventDefault();
    const totalPx =
      (direction === 'horizontal' ? rootEl.clientWidth : rootEl.clientHeight) || containerPx || 1;
    const startCoord = direction === 'horizontal' ? event.clientX : event.clientY;
    const startRatios = [...activeRatios];
    const rtlSign =
      direction === 'horizontal' && isRtlDirection(rootEl, config.direction) ? -1 : 1;
    activeDragGutter = gutterIndex;

    const onMove = (moveEvent: PointerEvent) => {
      const currentCoord = direction === 'horizontal' ? moveEvent.clientX : moveEvent.clientY;
      const deltaRatio = (((currentCoord - startCoord) * rtlSign) / totalPx);
      const next = dragSplitSeparator({
        ratios: startRatios,
        gutterIndex,
        deltaRatio,
        minRatios,
        maxRatios,
        cascade,
      });
      commitRatios(next, true);
    };

    const onUp = () => {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      activeDragGutter = null;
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
    'svadmin-split-group flex h-full w-full min-h-24 overflow-hidden rounded-md border border-border bg-card',
    direction === 'vertical' ? 'flex-col' : 'flex-row',
    className,
  )}
  {style}
  data-svadmin-component="SplitGroup"
  data-direction={direction}
  data-pane-count={effectivePanes.length}
  data-ratio-sum={activeRatios.reduce((a, b) => a + b, 0).toFixed(4)}
>
  {#each effectivePanes as paneItem, idx (paneItem.id)}
    {@const ratio = activeRatios[idx] ?? 1 / effectivePanes.length}
    <div
      class="svadmin-split-group__pane min-w-0 min-h-0 overflow-auto"
      data-split-pane={paneItem.id}
      data-pane-index={idx}
      data-pane-ratio={ratio.toFixed(6)}
      style={`flex: ${ratio} ${ratio} 0%;`}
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
          direction === 'horizontal' ? 'w-1.5 cursor-col-resize' : 'h-1.5 cursor-row-resize',
          !disabled && 'hover:bg-primary/60',
          activeDragGutter === idx && 'bg-primary',
          disabled && 'cursor-not-allowed opacity-50',
        )}
      >
        <span
          aria-hidden="true"
          class={cn(
            'rounded-full bg-muted-foreground/50',
            direction === 'horizontal' ? 'h-6 w-0.5' : 'h-0.5 w-6',
          )}
        ></span>
      </div>
    {/if}
  {/each}
</div>
