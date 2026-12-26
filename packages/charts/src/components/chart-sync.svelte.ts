/**
 * Cross-Chart Reactive Synchronization Bus (`ChartSyncGroup`) & Null-Gap Line Path Builder
 * (`@svadmin/charts` — Horizon-9 `h9-2`).
 *
 * Synchronizes hover crosshairs (`activeIndex` / `activeLabel`) and interactive Brush/Zoom
 * selection ranges (`[startIndex, endIndex]` -> `[startLabel, endLabel]`) across sibling
 * time-series or categorical charts keyed by `syncId`, using `$state.raw` + `requestAnimationFrame`
 * frame coalescing with zero SSR DOM dependencies.
 */

import { getContext, setContext } from 'svelte';
import { smoothLinePath } from './chart-utils.js';

export interface ChartSyncHoverPayload {
  readonly sourceId: string;
  readonly activeIndex: number;
  readonly activeLabel?: string;
}

export interface ChartSyncBrushPayload {
  readonly sourceId: string;
  readonly range: readonly [number, number] | null;
  readonly startLabel?: string | null;
  readonly endLabel?: string | null;
}

export interface ChartSyncGroupSnapshot {
  readonly syncId: string;
  readonly hover: ChartSyncHoverPayload | null;
  readonly brush: ChartSyncBrushPayload | null;
}

export interface ChartSyncGroupController {
  readonly syncId: string;
  readonly current: ChartSyncGroupSnapshot;
  publishHover(payload: ChartSyncHoverPayload): void;
  clearHover(sourceId?: string): void;
  publishBrush(payload: ChartSyncBrushPayload): void;
  resetBrush(sourceId?: string): void;
  subscribe(listener: (snapshot: ChartSyncGroupSnapshot) => void): () => void;
}

export interface ChartSyncRegistry {
  getGroup(syncId: string): ChartSyncGroupController;
  resetAll(): void;
}

export const CHART_SYNC_REGISTRY_CONTEXT_KEY = Symbol.for('svadmin.charts.syncRegistry');

class ReactiveChartSyncGroup implements ChartSyncGroupController {
  readonly syncId: string;
  #state = $state.raw<ChartSyncGroupSnapshot>({
    syncId: '',
    hover: null,
    brush: null,
  });
  #listeners = new Set<(snapshot: ChartSyncGroupSnapshot) => void>();
  #pendingHover: ChartSyncHoverPayload | null | undefined = undefined;
  #rafId: number | null = null;
  readonly #useRaf: boolean;

  constructor(syncId: string, options?: { readonly immediate?: boolean }) {
    this.syncId = syncId;
    this.#state = { syncId, hover: null, brush: null };
    this.#useRaf = options?.immediate !== true && typeof requestAnimationFrame === 'function';
  }

  get current(): ChartSyncGroupSnapshot {
    return this.#state;
  }

  #notify(): void {
    const snap = this.#state;
    for (const fn of this.#listeners) {
      try {
        fn(snap);
      } catch {
        // Isolated listener errors never break sibling charts
      }
    }
  }

  #commitHover(nextHover: ChartSyncHoverPayload | null): void {
    const cur = this.#state.hover;
    if (
      cur === nextHover ||
      (cur !== null &&
        nextHover !== null &&
        cur.sourceId === nextHover.sourceId &&
        cur.activeIndex === nextHover.activeIndex &&
        cur.activeLabel === nextHover.activeLabel)
    ) {
      return;
    }
    this.#state = {
      ...this.#state,
      hover: nextHover,
    };
    this.#notify();
  }

  publishHover(payload: ChartSyncHoverPayload): void {
    if (!Number.isInteger(payload.activeIndex) || payload.activeIndex < 0) return;
    if (!this.#useRaf) {
      this.#commitHover(payload);
      return;
    }
    this.#pendingHover = payload;
    if (this.#rafId === null) {
      this.#rafId = requestAnimationFrame(() => {
        this.#rafId = null;
        if (this.#pendingHover !== undefined) {
          const next = this.#pendingHover;
          this.#pendingHover = undefined;
          this.#commitHover(next);
        }
      });
    }
  }

  clearHover(sourceId?: string): void {
    if (this.#rafId !== null && typeof cancelAnimationFrame === 'function') {
      cancelAnimationFrame(this.#rafId);
      this.#rafId = null;
    }
    this.#pendingHover = undefined;
    if (sourceId && this.#state.hover && this.#state.hover.sourceId !== sourceId) {
      return;
    }
    this.#commitHover(null);
  }

  publishBrush(payload: ChartSyncBrushPayload): void {
    if (payload.range !== null) {
      const [lo, hi] = payload.range;
      // Enforce minRangePoints >= 2 (at least 2 distinct indices: hi - lo >= 1)
      if (!Number.isFinite(lo) || !Number.isFinite(hi) || Math.abs(hi - lo) < 1) {
        return;
      }
      const normalized: readonly [number, number] = lo <= hi ? [lo, hi] : [hi, lo];
      this.#state = {
        ...this.#state,
        brush: {
          ...payload,
          range: normalized,
        },
      };
    } else {
      this.#state = {
        ...this.#state,
        brush: null,
      };
    }
    this.#notify();
  }

  resetBrush(sourceId = 'reset'): void {
    if (this.#state.brush === null) return;
    this.#state = {
      ...this.#state,
      brush: {
        sourceId,
        range: null,
        startLabel: null,
        endLabel: null,
      },
    };
    this.#notify();
  }

  subscribe(listener: (snapshot: ChartSyncGroupSnapshot) => void): () => void {
    this.#listeners.add(listener);
    return () => {
      this.#listeners.delete(listener);
    };
  }
}

export function createChartSyncRegistry(options?: { readonly immediate?: boolean }): ChartSyncRegistry {
  const groups = new Map<string, ReactiveChartSyncGroup>();
  return {
    getGroup(syncId: string): ChartSyncGroupController {
      const key = syncId.trim() || 'default';
      let existing = groups.get(key);
      if (!existing) {
        existing = new ReactiveChartSyncGroup(key, options);
        groups.set(key, existing);
      }
      return existing;
    },
    resetAll(): void {
      for (const grp of groups.values()) {
        grp.clearHover();
        grp.resetBrush();
      }
      groups.clear();
    },
  };
}

const fallbackModuleRegistry = createChartSyncRegistry();

export function setChartSyncRegistryContext(registry: ChartSyncRegistry = createChartSyncRegistry()): ChartSyncRegistry {
  setContext(CHART_SYNC_REGISTRY_CONTEXT_KEY, registry);
  return registry;
}

export function getChartSyncGroup(syncId: string | undefined): ChartSyncGroupController | null {
  if (!syncId || !syncId.trim()) return null;
  try {
    const ctxRegistry = getContext<ChartSyncRegistry | undefined>(CHART_SYNC_REGISTRY_CONTEXT_KEY);
    return (ctxRegistry ?? fallbackModuleRegistry).getGroup(syncId);
  } catch {
    return fallbackModuleRegistry.getGroup(syncId);
  }
}

export function publishSyncBrush(
  group: ChartSyncGroupController | null,
  sourceId: string,
  range: readonly [number, number] | null,
  labels?: readonly string[],
): void {
  if (!group) return;
  if (range === null) {
    group.publishBrush({ sourceId, range: null, startLabel: null, endLabel: null });
    return;
  }
  const [first, second] = range;
  const lo = Math.min(first, second);
  const hi = Math.max(first, second);
  group.publishBrush({
    sourceId,
    range: [lo, hi],
    startLabel: labels?.[lo] ?? null,
    endLabel: labels?.[hi] ?? null,
  });
}

export function resolveSyncedBrushRange(
  group: ChartSyncGroupController | null,
  sourceId: string,
  length: number,
): [number, number] | null {
  if (!group || length < 2) return null;
  const brush = group.current.brush;
  if (!brush?.range || brush.sourceId === sourceId) return null;
  const maxIndex = length - 1;
  const lo = Math.max(0, Math.min(maxIndex, Math.round(Math.min(brush.range[0], brush.range[1]))));
  const hi = Math.max(0, Math.min(maxIndex, Math.round(Math.max(brush.range[0], brush.range[1]))));
  return hi > lo ? [lo, hi] : null;
}

export interface GappedPlotPoint {
  readonly x: number;
  readonly y: number;
  readonly valid: boolean;
}

/**
 * Builds an SVG `d` path across contiguous valid runs while breaking cleanly across
 * `null` / `NaN` missing telemetry slots (never coercing `null` gaps to `0`).
 */
export function buildGappedLinePath(
  points: readonly GappedPlotPoint[],
  smooth = false,
): {
  readonly linePath: string;
  readonly areaPaths: readonly { readonly path: string; readonly firstX: number; readonly lastX: number }[];
} {
  const segments: Array<Array<{ x: number; y: number }>> = [];
  let current: Array<{ x: number; y: number }> = [];

  for (const pt of points) {
    if (!pt.valid || !Number.isFinite(pt.x) || !Number.isFinite(pt.y)) {
      if (current.length > 0) {
        segments.push(current);
        current = [];
      }
      continue;
    }
    current.push({ x: pt.x, y: pt.y });
  }
  if (current.length > 0) {
    segments.push(current);
  }

  const lineFragments: string[] = [];
  const areaPaths: Array<{ path: string; firstX: number; lastX: number }> = [];

  for (const seg of segments) {
    if (seg.length === 0) continue;
    if (seg.length === 1) {
      const only = seg[0];
      if (!only) continue;
      lineFragments.push(`M ${only.x} ${only.y}`);
      continue;
    }
    const segPath = smooth
      ? smoothLinePath(seg)
      : seg.map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
    lineFragments.push(segPath);
    areaPaths.push({
      path: segPath,
      firstX: seg[0]?.x ?? 0,
      lastX: seg[seg.length - 1]?.x ?? 0,
    });
  }

  return {
    linePath: lineFragments.join(' '),
    areaPaths,
  };
}
