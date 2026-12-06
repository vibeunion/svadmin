<script lang="ts">
  import type { Snippet } from 'svelte';
  import { ChevronLeft, ChevronRight, ChevronUp, ChevronDown } from '@lucide/svelte';
  import { provideSplitterContext, type SplitterPanelRegistration } from './splitter-context.js';
  import { cn } from '../utils.js';

  interface Props {
    layout?: 'horizontal' | 'vertical';
    onResize?: ((sizes: number[]) => void) | undefined;
    children?: Snippet;
    class?: string;
  }

  let {
    layout = 'horizontal',
    onResize,
    children,
    class: className = '',
  }: Props = $props();

  let containerEl = $state<HTMLDivElement | undefined>();
  let registrations = $state<SplitterPanelRegistration[]>([]);
  let sizes = $state<number[]>([]);
  let collapsedBefore = $state<Record<number, number>>({});

  function rebalance(nextRegs: SplitterPanelRegistration[]): number[] {
    if (nextRegs.length === 0) return [];
    const specified = nextRegs.map((p) => p.defaultSize);
    const fixedSum = specified.reduce<number>((sum, s) => sum + (typeof s === 'number' ? s : 0), 0);
    const unspecifiedCount = specified.filter((s) => typeof s !== 'number').length;
    const share = unspecifiedCount > 0 ? Math.max(5, (100 - fixedSum) / unspecifiedCount) : 0;
    const raw = specified.map((s) => (typeof s === 'number' ? s : share));
    const total = raw.reduce((a, b) => a + b, 0) || 100;
    return raw.map((v) => Number(((v / total) * 100).toFixed(2)));
  }

  function registerPanel(panel: SplitterPanelRegistration): number {
    const existingIdx = registrations.findIndex((p) => p.id === panel.id);
    if (existingIdx !== -1) return existingIdx;
    const next = [...registrations, panel];
    registrations = next;
    sizes = rebalance(next);
    return next.length - 1;
  }

  function unregisterPanel(id: string): void {
    const next = registrations.filter((p) => p.id !== id);
    if (next.length === registrations.length) return;
    registrations = next;
    sizes = rebalance(next);
  }

  function clampPair(idx: number, nextLeft: number): void {
    const leftReg = registrations[idx];
    const rightReg = registrations[idx + 1];
    const curLeft = sizes[idx] ?? 50;
    const curRight = sizes[idx + 1] ?? 50;
    const pairTotal = curLeft + curRight;
    if (!leftReg || !rightReg || pairTotal <= 0) return;
    const minL = Math.max(0, leftReg.min);
    const maxL = Math.min(pairTotal - Math.max(0, rightReg.min), leftReg.max);
    const clampedLeft = Math.max(minL, Math.min(maxL, nextLeft));
    const clampedRight = Math.max(0, pairTotal - clampedLeft);
    const updated = [...sizes];
    updated[idx] = Number(clampedLeft.toFixed(2));
    updated[idx + 1] = Number(clampedRight.toFixed(2));
    sizes = updated;
    onResize?.(updated);
  }

  function stepResize(gutterIndex: number, deltaPercent: number): void {
    const curLeft = sizes[gutterIndex] ?? 50;
    clampPair(gutterIndex, curLeft + deltaPercent);
  }

  function toggleCollapse(gutterIndex: number): void {
    const saved = collapsedBefore[gutterIndex];
    if (saved !== undefined) {
      const nextCollapsed = Object.fromEntries(
        Object.entries(collapsedBefore).filter(([k]) => Number(k) !== gutterIndex),
      );
      collapsedBefore = nextCollapsed;
      clampPair(gutterIndex, saved);
      return;
    }
    const curLeft = sizes[gutterIndex] ?? 50;
    collapsedBefore = { ...collapsedBefore, [gutterIndex]: curLeft };
    const updated = [...sizes];
    const curRight = updated[gutterIndex + 1] ?? 50;
    updated[gutterIndex] = 0;
    updated[gutterIndex + 1] = Number((curLeft + curRight).toFixed(2));
    sizes = updated;
    onResize?.(updated);
  }

  function startDrag(gutterIndex: number, event: PointerEvent): void {
    if (!containerEl) return;
    const startPos = layout === 'horizontal' ? event.clientX : event.clientY;
    const totalSize = layout === 'horizontal' ? containerEl.clientWidth : containerEl.clientHeight;
    if (!totalSize) return;
    const startLeft = sizes[gutterIndex] ?? 50;

    function onMove(moveEvent: PointerEvent): void {
      const pos = layout === 'horizontal' ? moveEvent.clientX : moveEvent.clientY;
      const deltaPercent = ((pos - startPos) / totalSize) * 100;
      clampPair(gutterIndex, startLeft + deltaPercent);
    }

    function onUp(): void {
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
    }

    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
  }

  provideSplitterContext({
    get layout() { return layout; },
    registerPanel,
    unregisterPanel,
    getPanelSizePercent: (idx: number) => sizes[idx] ?? 50,
    isPanelCollapsed: (idx: number) => (sizes[idx] ?? 50) <= 0.1,
    panelCount: () => registrations.length,
    startDrag,
    stepResize,
    toggleCollapse,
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
    'svadmin-splitter flex h-full w-full min-h-32 overflow-hidden rounded-md border border-border bg-card',
    layout === 'vertical' ? 'flex-col' : 'flex-row',
    className,
  )}
  data-svadmin-component="Splitter"
  data-layout={layout}
>
  {#if children}
    {@render children()}
  {/if}
</div>
