<script lang="ts">
  import type { Snippet } from 'svelte';
  import { ChevronLeft, ChevronRight, ChevronUp, ChevronDown } from '@lucide/svelte';
  import { isRtlDirection, useComponentConfig } from './component-config.js';
  import {
    provideSplitterContext,
    type SplitterPanelRegistration,
    type SplitterSemanticSlot,
  } from './splitter-context.js';
  import {
    resolveSemanticAnatomy,
    type SemanticSlotResolver,
    type SemanticSlotsFor,
  } from '../semantic-anatomy.js';
  import { cn } from '../utils.js';

  interface Props {
    layout?: 'horizontal' | 'vertical';
    lazy?: boolean;
    /** Snap collapsible panels closed when dragged past min - snapThreshold (default true). */
    snapCollapse?: boolean;
    /** Percentage past `min` required to snap a collapsible panel to 0% (default 4). */
    snapThreshold?: number;
    /** Optional localStorage key to persist and restore split panel percentages across sessions. */
    storageKey?: string;
    onResize?: ((sizes: number[]) => void) | undefined;
    onResizeEnd?: ((sizes: number[]) => void) | undefined;
    onCollapse?: ((collapsed: boolean[], sizes: number[]) => void) | undefined;
    classNames?: SemanticSlotResolver<SemanticSlotsFor<'Splitter'>>;
    styles?: SemanticSlotResolver<SemanticSlotsFor<'Splitter'>>;
    children?: Snippet;
    class?: string;
    style?: string;
  }

  let {
    layout = 'horizontal',
    lazy = false,
    snapCollapse = true,
    snapThreshold = 4,
    storageKey,
    onResize,
    onResizeEnd,
    onCollapse,
    classNames,
    styles,
    children,
    class: className = '',
    style,
  }: Props = $props();

  const config = useComponentConfig();
  let containerEl = $state<HTMLDivElement | undefined>();
  let registrations = $state<SplitterPanelRegistration[]>([]);
  let sizes = $state<number[]>([]);
  let collapsedBefore = $state<Record<number, number>>({});
  let lazyPreview = $state<{ gutterIndex: number; targetLeftPercent: number } | null>(null);

  const anatomy = $derived(
    resolveSemanticAnatomy({
      component: 'Splitter',
      props: { layout, lazy, storageKey },
      baseStyles: { root: style },
      configClassNames: config.semanticClassNames,
      configStyles: config.semanticStyles,
      classNames,
      styles,
    }),
  );

  function readPersistedSizes(expectedCount: number): number[] | null {
    if (!storageKey || typeof localStorage === 'undefined' || expectedCount <= 0) return null;
    try {
      const raw = localStorage.getItem(storageKey);
      if (!raw) return null;
      const parsed: unknown = JSON.parse(raw);
      if (!Array.isArray(parsed) || parsed.length !== expectedCount) return null;
      const nums = parsed.map((n) => (typeof n === 'number' && Number.isFinite(n) && n >= 0 ? n : NaN));
      if (nums.some((n) => Number.isNaN(n))) return null;
      const total = nums.reduce((a, b) => a + b, 0);
      if (total <= 0) return null;
      return nums.map((v) => Number(((v / total) * 100).toFixed(2)));
    } catch {
      return null;
    }
  }

  function persistSizes(nextSizes: readonly number[]): void {
    if (!storageKey || typeof localStorage === 'undefined' || nextSizes.length === 0) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(nextSizes));
    } catch {
      // ignore storage quota errors
    }
  }

  function computeDefaultSizes(nextRegs: SplitterPanelRegistration[], ignoreStorage = false): number[] {
    if (nextRegs.length === 0) return [];
    const hasControlledSize = nextRegs.some((p) => typeof p.size === 'number');
    if (!hasControlledSize && !ignoreStorage) {
      const persisted = readPersistedSizes(nextRegs.length);
      if (persisted) return persisted;
    }
    const specified = nextRegs.map((p) => p.size ?? p.defaultSize);
    const fixedSum = specified.reduce<number>((sum, s) => sum + (typeof s === 'number' ? s : 0), 0);
    const unspecifiedCount = specified.filter((s) => typeof s !== 'number').length;
    const share = unspecifiedCount > 0 ? Math.max(5, (100 - fixedSum) / unspecifiedCount) : 0;
    const raw = specified.map((s) => (typeof s === 'number' ? s : share));
    const total = raw.reduce((a, b) => a + b, 0) || 100;
    return raw.map((v) => Number(((v / total) * 100).toFixed(2)));
  }

  function emitCollapseIfChanged(prevSizes: readonly number[], nextSizes: number[]): void {
    if (!onCollapse) return;
    const prevFlags = prevSizes.map((s) => s <= 0.1);
    const nextFlags = nextSizes.map((s) => s <= 0.1);
    if (prevFlags.length !== nextFlags.length || prevFlags.some((f, i) => f !== nextFlags[i])) {
      onCollapse(nextFlags, nextSizes);
    }
  }

  function getPanelIndex(id: string): number {
    return registrations.findIndex((p) => p.id === id);
  }

  function isGutterResizable(gutterIndex: number): boolean {
    const left = registrations[gutterIndex];
    const right = registrations[gutterIndex + 1];
    return Boolean(left?.resizable !== false && right?.resizable !== false);
  }

  function setPanelSize(id: string, nextSize: number): void {
    const idx = getPanelIndex(id);
    if (idx === -1 || !Number.isFinite(nextSize)) return;
    if (idx + 1 < registrations.length) {
      clampPair(idx, nextSize);
    } else if (idx > 0) {
      const pairTotal = (sizes[idx - 1] ?? 50) + (sizes[idx] ?? 50);
      clampPair(idx - 1, Math.max(0, pairTotal - nextSize));
    }
  }

  function registerPanel(panel: SplitterPanelRegistration): number {
    const existingIdx = registrations.findIndex((p) => p.id === panel.id);
    if (existingIdx !== -1) return existingIdx;
    const next = [...registrations, panel];
    registrations = next;
    sizes = computeDefaultSizes(next);
    return next.length - 1;
  }

  function unregisterPanel(id: string): void {
    const next = registrations.filter((p) => p.id !== id);
    if (next.length === registrations.length) return;
    registrations = next;
    sizes = computeDefaultSizes(next);
  }

  function computeClampedPair(
    idx: number,
    nextLeft: number,
    allowSnap = false,
  ): { clampedLeft: number; clampedRight: number } | null {
    const leftReg = registrations[idx];
    const rightReg = registrations[idx + 1];
    const curLeft = sizes[idx] ?? 50;
    const curRight = sizes[idx + 1] ?? 50;
    const pairTotal = curLeft + curRight;
    if (!leftReg || !rightReg || pairTotal <= 0) return null;
    const minL = Math.max(0, leftReg.min);
    const minR = Math.max(0, rightReg.min);
    const maxL = Math.min(pairTotal - minR, leftReg.max);

    if (allowSnap && snapCollapse) {
      if (leftReg.collapsible && nextLeft <= minL - snapThreshold) {
        return { clampedLeft: 0, clampedRight: pairTotal };
      }
      const nextRight = pairTotal - nextLeft;
      if (rightReg.collapsible && nextRight <= minR - snapThreshold) {
        return { clampedLeft: pairTotal, clampedRight: 0 };
      }
    }

    const clampedLeft = Math.max(minL, Math.min(maxL, nextLeft));
    const clampedRight = Math.max(0, pairTotal - clampedLeft);
    return { clampedLeft, clampedRight };
  }

  function clampPair(idx: number, nextLeft: number, allowSnap = false): void {
    const pair = computeClampedPair(idx, nextLeft, allowSnap);
    if (!pair) return;
    const prev = sizes;
    const updated = [...sizes];
    updated[idx] = Number(pair.clampedLeft.toFixed(2));
    updated[idx + 1] = Number(pair.clampedRight.toFixed(2));
    sizes = updated;
    onResize?.(updated);
    emitCollapseIfChanged(prev, updated);
  }

  function stepResize(gutterIndex: number, deltaPercent: number): void {
    if (!isGutterResizable(gutterIndex)) return;
    const curLeft = sizes[gutterIndex] ?? 50;
    clampPair(gutterIndex, curLeft + deltaPercent);
    persistSizes(sizes);
    onResizeEnd?.(sizes);
  }

  export function resetSizes(): number[] {
    if (storageKey && typeof localStorage !== 'undefined') {
      try {
        localStorage.removeItem(storageKey);
      } catch {
        // ignore
      }
    }
    const prev = sizes;
    collapsedBefore = {};
    const defaults = computeDefaultSizes(registrations, true);
    sizes = defaults;
    onResize?.(defaults);
    onResizeEnd?.(defaults);
    emitCollapseIfChanged(prev, defaults);
    return defaults;
  }

  function resetGutterPair(gutterIndex: number): void {
    const leftReg = registrations[gutterIndex];
    const rightReg = registrations[gutterIndex + 1];
    if (!leftReg || !rightReg) return;
    const pairTotal = (sizes[gutterIndex] ?? 50) + (sizes[gutterIndex + 1] ?? 50);
    if (pairTotal <= 0) return;

    const defaults = computeDefaultSizes(registrations, true);
    const defL = defaults[gutterIndex] ?? 50;
    const defR = defaults[gutterIndex + 1] ?? 50;
    const defSum = defL + defR;
    const targetLeft = defSum > 0 ? (defL / defSum) * pairTotal : pairTotal / 2;

    const nextCollapsed = { ...collapsedBefore };
    Reflect.deleteProperty(nextCollapsed, gutterIndex);
    Reflect.deleteProperty(nextCollapsed, gutterIndex + 1);
    collapsedBefore = nextCollapsed;

    clampPair(gutterIndex, targetLeft, false);
    persistSizes(sizes);
    onResizeEnd?.(sizes);
  }

  function toggleCollapse(panelIndex: number, neighborIndex?: number): void {
    const fallbackNeighbor = panelIndex + 1 < registrations.length ? panelIndex + 1 : panelIndex - 1;
    const neighbor = neighborIndex !== undefined && registrations[neighborIndex] ? neighborIndex : fallbackNeighbor;
    if (neighbor < 0 || neighbor >= registrations.length) return;

    const prev = sizes;
    const saved = collapsedBefore[panelIndex];
    if (saved !== undefined) {
      const nextCollapsed = Object.fromEntries(
        Object.entries(collapsedBefore).filter(([k]) => Number(k) !== panelIndex),
      );
      collapsedBefore = nextCollapsed;
      if (neighbor === panelIndex + 1) {
        clampPair(panelIndex, saved);
      } else {
        const pairTotal = (sizes[neighbor] ?? 0) + (sizes[panelIndex] ?? 0);
        clampPair(neighbor, Math.max(0, pairTotal - saved));
      }
      persistSizes(sizes);
      return;
    }

    const curSize = sizes[panelIndex] ?? 50;
    const neighborSize = sizes[neighbor] ?? 50;
    collapsedBefore = { ...collapsedBefore, [panelIndex]: curSize };
    const updated = [...sizes];
    updated[panelIndex] = 0;
    updated[neighbor] = Number((curSize + neighborSize).toFixed(2));
    sizes = updated;
    persistSizes(updated);
    onResize?.(updated);
    emitCollapseIfChanged(prev, updated);
  }

  function startDrag(gutterIndex: number, event: PointerEvent): void {
    if (!containerEl || !isGutterResizable(gutterIndex)) return;
    const startPos = layout === 'horizontal' ? event.clientX : event.clientY;
    const totalSize = layout === 'horizontal' ? containerEl.clientWidth : containerEl.clientHeight;
    if (!totalSize) return;
    const startLeft = sizes[gutterIndex] ?? 50;
    const rtlSign = layout === 'horizontal' && isRtlDirection(containerEl, config.direction) ? -1 : 1;

    function onMove(moveEvent: PointerEvent): void {
      const pos = layout === 'horizontal' ? moveEvent.clientX : moveEvent.clientY;
      const deltaPercent = (((pos - startPos) * rtlSign) / totalSize) * 100;
      const nextLeft = startLeft + deltaPercent;
      if (lazy) {
        const pair = computeClampedPair(gutterIndex, nextLeft, true);
        if (pair) {
          lazyPreview = { gutterIndex, targetLeftPercent: Number(pair.clampedLeft.toFixed(2)) };
        }
      } else {
        clampPair(gutterIndex, nextLeft, true);
      }
    }

    function onUp(): void {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      if (lazy && lazyPreview && lazyPreview.gutterIndex === gutterIndex) {
        const targetLeft = lazyPreview.targetLeftPercent;
        lazyPreview = null;
        clampPair(gutterIndex, targetLeft, true);
      } else {
        lazyPreview = null;
      }
      persistSizes(sizes);
      onResizeEnd?.(sizes);
    }

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  }

  const previewOffsetPercent = $derived.by(() => {
    if (!lazyPreview) return null;
    const before = sizes.slice(0, lazyPreview.gutterIndex).reduce((sum, val) => sum + val, 0);
    return Math.max(0, Math.min(100, before + lazyPreview.targetLeftPercent));
  });

  provideSplitterContext({
    get layout() { return layout; },
    get lazy() { return lazy; },
    registerPanel,
    unregisterPanel,
    getPanelIndex,
    getPanelSizePercent: (idx: number) => sizes[idx] ?? 50,
    setPanelSize,
    isPanelCollapsed: (idx: number) => (sizes[idx] ?? 50) <= 0.1,
    isPanelCollapsible: (idx: number) => Boolean(registrations[idx]?.collapsible),
    getPanelShowCollapsibleIcon: (idx: number) => registrations[idx]?.showCollapsibleIcon ?? true,
    isGutterResizable,
    panelCount: () => registrations.length,
    startDrag,
    stepResize,
    toggleCollapse,
    resetGutterPair,
    getSlotClass: (slot: SplitterSemanticSlot) => anatomy.classes[slot],
    getSlotStyle: (slot: SplitterSemanticSlot) => anatomy.styles[slot],
  });

  export function renderGutterProps() {
    return {
      isHorizontal: layout === 'horizontal',
      ChevronLeft,
      ChevronRight,
      ChevronUp,
      ChevronDown,
    };
  }
</script>

<div
  bind:this={containerEl}
  class={cn(
    'svadmin-splitter relative flex h-full w-full min-h-32 overflow-hidden rounded-md border border-border bg-card',
    layout === 'vertical' ? 'flex-col' : 'flex-row',
    anatomy.classes.root,
    className,
  )}
  style={anatomy.styles.root}
  data-svadmin-component="Splitter"
  data-slot="splitter-root"
  data-layout={layout}
  data-lazy={lazy ? 'true' : undefined}
  data-storage-key={storageKey ?? undefined}
>
  {#if children}
    {@render children()}
  {/if}
  {#if previewOffsetPercent !== null}
    <div
      data-svadmin-splitter-preview="true"
      aria-hidden="true"
      class={cn(
        'pointer-events-none absolute z-20 bg-primary/70',
        layout === 'horizontal' ? 'inset-y-0 w-1 -translate-x-1/2 rtl:translate-x-1/2' : 'inset-x-0 h-1 -translate-y-1/2',
      )}
      style={layout === 'horizontal' ? `inset-inline-start: ${previewOffsetPercent}%;` : `top: ${previewOffsetPercent}%;`}
    ></div>
  {/if}
</div>
