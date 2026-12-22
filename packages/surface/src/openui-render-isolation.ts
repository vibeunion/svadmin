/**
 * Per-Widget Render Isolation, Structural AST Memoization (`rendersSame`) &
 * Anti-CLS Intrinsic Height Reservation (`@svadmin/surface/openui` — Horizon-8 `h8-1`).
 *
 * Prevents unchanged sibling widgets (such as SVG/Canvas charts and tables) from
 * re-rendering on every streaming token when `partial` flips on downstream statements,
 * coerces mixed union-array elements `(number | null)[]` safely to `null` before chart
 * scale computation, and reserves deterministic intrinsic heights from token 0.
 */

import { gateStreamingInlineSvg } from './openui-streaming-a11y.js';
import type { JsonObject, SurfaceWidget } from './types.js';

export const MAX_RENDERS_SAME_DEPTH = 64;

/** Keys ignored during structural equivalence comparison so streaming cursor flags never bust sibling memoization. */
const TRANSIENT_STREAM_KEYS = new Set<string>([
  'partial',
  'isStreaming',
  '__streaming',
  '__partial',
]);

export const MIN_RESERVED_WIDGET_HEIGHT_PX: Readonly<Record<string, number>> = Object.freeze({
  'metric': 104,
  'callout': 88,
  'bar-chart': 280,
  'line-chart': 280,
  'area-chart': 280,
  'stacked-bar-chart': 280,
  'scatter-chart': 280,
  'pie-chart': 280,
  'funnel-chart': 260,
  'gauge-chart': 220,
  'radar-chart': 280,
  'dual-axes-chart': 280,
  'resource-table': 240,
  'inline-editable-table': 240,
  'comparison-matrix': 240,
  'kanban-board': 360,
  'calendar-schedule': 340,
  'sql-sandbox': 260,
  'sandbox-artifact': 260,
  'steps-progress': 120,
  'audit-timeline': 220,
  'surface-form': 200,
  'resource-form': 220,
  'resource-detail': 180,
});

export function resolveIntrinsicWidgetMinHeight(widgetType: string): number {
  return MIN_RESERVED_WIDGET_HEIGHT_PX[widgetType] ?? 88;
}

function normalizeComparableScalar(value: unknown): unknown {
  if (value instanceof Date) {
    const time = value.getTime();
    return Number.isNaN(time) ? '__INVALID_DATE__' : value.toISOString();
  }
  return value;
}

/**
 * Recursively checks structural equality of two widget/AST nodes up to `maxDepth` (default 64),
 * explicitly ignoring `partial` and transient streaming markers while normalizing `Date` values
 * and key ordering so unchanged sibling subtrees short-circuit reactive re-renders.
 */
export function rendersSameSurfaceNode(
  prev: unknown,
  next: unknown,
  maxDepth: number = MAX_RENDERS_SAME_DEPTH,
  depth = 0,
): boolean {
  const left = normalizeComparableScalar(prev);
  const right = normalizeComparableScalar(next);

  if (Object.is(left, right)) return true;
  if (depth > maxDepth) return false;
  if (left === null || right === null || typeof left !== 'object' || typeof right !== 'object') {
    return false;
  }

  if (Array.isArray(left) || Array.isArray(right)) {
    if (!Array.isArray(left) || !Array.isArray(right) || left.length !== right.length) {
      return false;
    }
    for (let idx = 0; idx < left.length; idx += 1) {
      if (!rendersSameSurfaceNode(left[idx], right[idx], maxDepth, depth + 1)) {
        return false;
      }
    }
    return true;
  }

  const leftRecord = left as Record<string, unknown>;
  const rightRecord = right as Record<string, unknown>;
  const leftKeys = Object.keys(leftRecord).filter((k) => !TRANSIENT_STREAM_KEYS.has(k)).sort();
  const rightKeys = Object.keys(rightRecord).filter((k) => !TRANSIENT_STREAM_KEYS.has(k)).sort();

  if (leftKeys.length !== rightKeys.length) return false;
  for (let i = 0; i < leftKeys.length; i += 1) {
    const key = leftKeys[i];
    if (key === undefined || key !== rightKeys[i]) return false;
    if (!rendersSameSurfaceNode(leftRecord[key], rightRecord[key], maxDepth, depth + 1)) {
      return false;
    }
  }
  return true;
}

/**
 * Maintains stable `SurfaceWidget` object references across incremental streaming parses:
 * if a newly parsed `SurfaceWidget` renders identically to the cached instance (ignoring `partial`),
 * returns the exact previous reference so downstream `$derived` / component props skip re-evaluation.
 */
export function createSurfaceWidgetMemoizer() {
  const cache = new Map<string, SurfaceWidget>();

  return {
    stabilize(widget: SurfaceWidget): SurfaceWidget {
      const prev = cache.get(widget.id);
      if (prev && rendersSameSurfaceNode(prev, widget)) {
        return prev;
      }
      cache.set(widget.id, widget);
      return widget;
    },
    stabilizeAll(widgets: readonly SurfaceWidget[]): readonly SurfaceWidget[] {
      const activeIds = new Set<string>();
      const out = widgets.map((w) => {
        activeIds.add(w.id);
        return this.stabilize(w);
      });
      for (const cachedId of cache.keys()) {
        if (!activeIds.has(cachedId)) cache.delete(cachedId);
      }
      return out;
    },
    clear(): void {
      cache.clear();
    },
  };
}

export interface SanitizedNumericSeriesResult {
  readonly sanitized: readonly (number | null)[];
  readonly coercedIndices: readonly number[];
}

/**
 * Client-side scalar guard for `(number | null)[]` union series arrays.
 * Coerces non-finite numbers, strings ( unless strict finite numeric strings when `coerceNumericStrings` is true),
 * booleans, and nested objects/components to `null` while recording index diagnostics so chart scales never crash.
 */
export function sanitizeUnionNumericSeries(
  values: readonly unknown[],
  options: { readonly coerceNumericStrings?: boolean } = {},
): SanitizedNumericSeriesResult {
  const sanitized: Array<number | null> = [];
  const coercedIndices: number[] = [];
  const allowNumericStrings = options.coerceNumericStrings ?? false;

  for (let i = 0; i < values.length; i += 1) {
    const item = values[i];
    if (item === null || item === undefined) {
      sanitized.push(null);
      if (item === undefined) coercedIndices.push(i);
      continue;
    }
    if (typeof item === 'number') {
      if (Number.isFinite(item)) {
        sanitized.push(item);
      } else {
        sanitized.push(null);
        coercedIndices.push(i);
      }
      continue;
    }
    if (allowNumericStrings && typeof item === 'string' && item.trim() !== '') {
      const parsed = Number(item);
      if (Number.isFinite(parsed)) {
        sanitized.push(parsed);
        continue;
      }
    }
    sanitized.push(null);
    coercedIndices.push(i);
  }

  return { sanitized, coercedIndices };
}

/**
 * Deeply sanitizes known numeric array series props on chart widget props objects
 * so malformed union-array items cannot crash SVG/Canvas chart renderers during streaming.
 */
export function sanitizeChartSeriesProps(props: JsonObject): {
  readonly props: JsonObject;
  readonly coercedCount: number;
} {
  let coercedCount = 0;
  let mutated = false;
  const next: Record<string, unknown> = { ...props };

  for (const key of ['values', 'data', 'points']) {
    const candidate = props[key];
    if (Array.isArray(candidate) && candidate.some((v) => typeof v === 'number' || v === null)) {
      const hasObjectSeries = candidate.every(
        (v) => v !== null && typeof v === 'object' && !Array.isArray(v),
      );
      if (!hasObjectSeries) {
        const res = sanitizeUnionNumericSeries(candidate);
        if (res.coercedIndices.length > 0) {
          next[key] = [...res.sanitized];
          coercedCount += res.coercedIndices.length;
          mutated = true;
        }
      }
    }
  }

  if (Array.isArray(props['series'])) {
    const nextSeries = (props['series'] as unknown[]).map((entry) => {
      if (!entry || typeof entry !== 'object' || Array.isArray(entry)) return entry;
      const rec = entry as Record<string, unknown>;
      if (!Array.isArray(rec['values'])) return entry;
      const res = sanitizeUnionNumericSeries(rec['values']);
      if (res.coercedIndices.length === 0) return entry;
      coercedCount += res.coercedIndices.length;
      mutated = true;
      return { ...rec, values: [...res.sanitized] };
    });
    if (mutated) next['series'] = nextSeries;
  }

  return {
    props: (mutated ? next : props) as JsonObject,
    coercedCount,
  };
}

function sanitizeInlineSvgInValue(value: unknown, isStreaming: boolean): { value: unknown; heldBack: number } {
  if (typeof value === 'string') {
    if (!value.includes('<svg')) return { value, heldBack: 0 };
    const gated = gateStreamingInlineSvg(value, isStreaming);
    return { value: gated.safeMarkup, heldBack: gated.heldBackSvgCount };
  }
  if (Array.isArray(value)) {
    let heldBack = 0;
    let changed = false;
    const mapped = value.map((item) => {
      const r = sanitizeInlineSvgInValue(item, isStreaming);
      if (r.heldBack > 0 || r.value !== item) changed = true;
      heldBack += r.heldBack;
      return r.value;
    });
    return { value: changed ? mapped : value, heldBack };
  }
  if (value && typeof value === 'object') {
    let heldBack = 0;
    let changed = false;
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      const r = sanitizeInlineSvgInValue(v, isStreaming);
      if (r.heldBack > 0 || r.value !== v) changed = true;
      heldBack += r.heldBack;
      out[k] = r.value;
    }
    return { value: changed ? out : value, heldBack };
  }
  return { value, heldBack: 0 };
}

/**
 * Combined streaming widget prop sanitizer (`@svadmin/surface` — Horizon-11 `h11-1`):
 * coerces union-array chart numeric series AND holds back incomplete or geometry-less
 * inline `<svg>` fragments until closing `</svg>` and valid `viewBox` / dimensions arrive.
 */
export function sanitizeWidgetPropsForStreaming(
  props: JsonObject,
  isStreaming: boolean,
): {
  readonly props: JsonObject;
  readonly coercedCount: number;
  readonly heldBackSvgCount: number;
} {
  const chartRes = sanitizeChartSeriesProps(props);
  if (!isStreaming) {
    return { props: chartRes.props, coercedCount: chartRes.coercedCount, heldBackSvgCount: 0 };
  }
  const svgRes = sanitizeInlineSvgInValue(chartRes.props, true);
  return {
    props: svgRes.value as JsonObject,
    coercedCount: chartRes.coercedCount,
    heldBackSvgCount: svgRes.heldBack,
  };
}
