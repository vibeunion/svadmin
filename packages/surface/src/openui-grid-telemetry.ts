/**
 * 12-Column Trailing Orphan Auto-Span Packer, Per-Prop `pendingProps` Streaming Shimmer,
 * Span-Offset Bidirectional Code/Canvas Patcher (Preserving `Query`/`Mutation`/Comments) &
 * Browser-Safe OpenTelemetry / W3C `traceparent` Telemetry Bridge
 * (`@svadmin/surface/openui` — Horizon-9 `h9-4`).
 */

import { createCompactOpenUISignatureManifest } from './openui-compact.js';
import { createIncrementalOpenUIDeltaLexer } from './openui-delta-lexer.js';
import type { SurfaceCatalog, SurfaceGridSpan, SurfaceWidget } from './types.js';

export interface OrphanPackableWidget {
  readonly id: string;
  readonly span: SurfaceGridSpan;
  /** Explicit flag preventing automatic expansion when fixed width is desired. */
  readonly fixedSpan?: boolean;
}
/**
 * Balances trailing partial-row orphan widgets on a 12-column grid so a 3-column row
 * followed by 1 lone 4-col card expands cleanly to `12` (or 2 trailing 4-col cards expand to `6 + 6`),
 * avoiding dead right-side whitespace in both chat-bubble and full-bleed canvas layouts.
 */
export function packSurfaceGridOrphanSpans(
  widgets: readonly SurfaceWidget[],
  options?: { readonly gridColumns?: 12; readonly pinnedWidgetIds?: ReadonlySet<string> },
): readonly SurfaceWidget[] {
  if (widgets.length === 0) return widgets;
  const cols = options?.gridColumns ?? 12;
  const pinned = options?.pinnedWidgetIds;

  const rows: Array<Array<{ index: number; span: number; pinned: boolean }>> = [];
  let currentRow: Array<{ index: number; span: number; pinned: boolean }> = [];
  let usedCols = 0;

  widgets.forEach((w, index) => {
    const rawSpan = w.placement?.columnSpan ?? 12;
    const span = Math.max(1, Math.min(cols, rawSpan));
    const isPinned = Boolean(pinned?.has(w.id));
    if (usedCols + span > cols && currentRow.length > 0) {
      rows.push(currentRow);
      currentRow = [];
      usedCols = 0;
    }
    currentRow.push({ index, span, pinned: isPinned });
    usedCols += span;
    if (usedCols === cols) {
      rows.push(currentRow);
      currentRow = [];
      usedCols = 0;
    }
  });

  if (currentRow.length > 0) {
    rows.push(currentRow);
  }

  // Only balance trailing partial row when there is at least 1 full preceding row OR >= 2 widgets
  const lastRow = rows[rows.length - 1];
  if (!lastRow || lastRow.length === 0) return widgets;
  const rowSum = lastRow.reduce((acc, item) => acc + item.span, 0);
  if (rowSum >= cols || lastRow.some((item) => item.pinned)) {
    return widgets;
  }
  if (rows.length === 1 && lastRow.length === 1) {
    // A single standalone widget on the entire surface expands to 12
    const only = widgets[0];
    if (!only || (only.placement?.columnSpan ?? 12) === 12) return widgets;
    return [{ ...only, placement: { ...only.placement, columnSpan: 12 } }];
  }

  const count = lastRow.length;
  const baseShare = Math.floor(cols / count);
  let remainder = cols - baseShare * count;
  const overrides = new Map<number, SurfaceGridSpan>();

  for (const entry of lastRow) {
    const extra = remainder > 0 ? 1 : 0;
    if (remainder > 0) remainder -= 1;
    const nextSpan = Math.max(entry.span, Math.min(12, baseShare + extra)) as SurfaceGridSpan;
    overrides.set(entry.index, nextSpan);
  }

  return widgets.map((w, idx) => {
    const nextSpan = overrides.get(idx);
    if (!nextSpan || (w.placement?.columnSpan ?? 12) === nextSpan) return w;
    return {
      ...w,
      placement: {
        ...w.placement,
        columnSpan: nextSpan,
      },
    };
  });
}
export interface PendingWidgetPropSlotsSnapshot {
  readonly lhs: string;
  readonly openUiName: string;
  readonly widgetType: string;
  readonly widgetId: string | null;
  readonly filledProps: readonly string[];
  readonly pendingProps: readonly string[];
}
/**
 * Computes per-prop readiness (`filledProps` vs `pendingProps`) for the currently
 * streaming trailing OpenUI widget call so UI renderers can display targeted per-slot
 * shimmers while already-received arguments render live.
 */
export function extractPendingWidgetPropSlots(
  pendingBuffer: string,
  catalog: SurfaceCatalog,
): PendingWidgetPropSlotsSnapshot | null {
  const trimmed = pendingBuffer.trim();
  if (!trimmed) return null;
  const headMatch = /^([A-Za-z_][A-Za-z0-9_]{0,63})\s*=\s*([A-Z][A-Za-z0-9]*)\s*\(([\s\S]*)$/u.exec(trimmed);
  if (!headMatch?.[1] || !headMatch[2]) return null;

  const lhs = headMatch[1];
  const openUiName = headMatch[2];
  const argsTail = headMatch[3] ?? '';
  const signatures = createCompactOpenUISignatureManifest(catalog);
  const sig = signatures.find((s) => s.openUiName === openUiName);
  if (!sig) return null;

  // Count top-level commas inside the unclosed argument list
  let inStr = false;
  let esc = false;
  let depth = 0;
  let completedArgCount = 0;

  for (let i = 0; i < argsTail.length; i += 1) {
    const ch = argsTail.charAt(i);
    if (inStr) {
      if (esc) esc = false;
      else if (ch === '\\') esc = true;
      else if (ch === '"') inStr = false;
      continue;
    }
    if (ch === '"') {
      inStr = true;
      continue;
    }
    if (ch === '(' || ch === '[' || ch === '{') depth += 1;
    else if (ch === ')' || ch === ']' || ch === '}') depth = Math.max(0, depth - 1);
    else if (ch === ',' && depth === 0) {
      completedArgCount += 1;
    }
  }

  const idMatch = /^\s*"([^"\\]{1,64})"/u.exec(argsTail);
  const widgetId = idMatch?.[1] ?? null;
  // Argument 0 is `id`; positionalProps start at argument index 1
  const completedPropCount = Math.max(0, completedArgCount - 1);
  const allPropNames = sig.positionalProps.map((p) => p.name);

  return {
    lhs,
    openUiName,
    widgetType: sig.widgetType,
    widgetId,
    filledProps: allPropNames.slice(0, completedPropCount),
    pendingProps: allPropNames.slice(completedPropCount),
  };
}
export interface InPlaceOpenUIPatchResult {
  readonly ok: boolean;
  readonly updatedSource: string;
  readonly patchedLhs: string | null;
}
/**
 * Surgically replaces a single statement by `lhs` identifier using exact lexer byte offsets,
 * leaving all surrounding `Query(...)`, `Mutation(...)`, `$param`, blank lines, and `//` comments
 * 100% untouched (solving the round-trip AST serialization loss problem).
 */
export function patchOpenUIStatementInPlace(
  programSource: string,
  targetLhs: string,
  newStatementText: string,
): InPlaceOpenUIPatchResult {
  const lexer = createIncrementalOpenUIDeltaLexer();
  lexer.push(programSource);
  const snap = lexer.finish();
  const targetSpan = snap.spans.find((s) => s.lhs === targetLhs);
  if (!targetSpan) {
    return {
      ok: false,
      updatedSource: programSource,
      patchedLhs: null,
    };
  }
  const prefix = programSource.slice(0, targetSpan.startOffset);
  const suffix = programSource.slice(targetSpan.endOffset);
  return {
    ok: true,
    updatedSource: `${prefix}${newStatementText}${suffix}`,
    patchedLhs: targetLhs,
  };
}
export type SurfaceTelemetrySpanKind = 'surface.parse' | 'surface.query' | 'surface.mutation' | 'surface.action';
export interface SurfaceTelemetrySpanEvent {
  readonly kind: SurfaceTelemetrySpanKind;
  readonly traceId: string;
  readonly spanId: string;
  readonly parentSpanId?: string;
  readonly traceparent: string;
  readonly startTimeMs: number;
  readonly durationMs: number;
  readonly status: 'ok' | 'error';
  readonly attributes: Readonly<Record<string, string | number | boolean>>;
  readonly errorMessage?: string;
}
export interface MinimalOpenTelemetrySpanLike {
  setAttribute(key: string, value: string | number | boolean): unknown;
  setStatus(status: { readonly code: 1 | 2; readonly message?: string }): unknown;
  end(endTime?: number): void;
}
export interface MinimalOpenTelemetryTracerLike {
  startSpan(
    name: string,
    options?: {
      readonly startTime?: number;
      readonly attributes?: Readonly<Record<string, string | number | boolean>>;
    },
  ): MinimalOpenTelemetrySpanLike;
}
export interface SurfaceTelemetryBus {
  emitSpan(event: SurfaceTelemetrySpanEvent): void;
  startTimedSpan(
    kind: SurfaceTelemetrySpanKind,
    initialAttributes?: Readonly<Record<string, string | number | boolean>>,
    traceContext?: { readonly traceId?: string; readonly parentSpanId?: string },
  ): {
    readonly traceId: string;
    readonly spanId: string;
    readonly traceparent: string;
    finish(outcome?: {
      readonly status?: 'ok' | 'error';
      readonly attributes?: Readonly<Record<string, string | number | boolean>>;
      readonly errorMessage?: string;
    }): SurfaceTelemetrySpanEvent;
  };
  subscribe(listener: (event: SurfaceTelemetrySpanEvent) => void): () => void;
  getRecentSpans(): readonly SurfaceTelemetrySpanEvent[];
  clear(): void;
}
export const TELEMETRY_GLOBAL_KEY = Symbol.for('svadmin.surface.telemetry');
export function randomHex(byteLength: number): string {
  const bytes = new Uint8Array(byteLength);
  if (typeof globalThis.crypto?.getRandomValues === 'function') {
    globalThis.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < byteLength; i += 1) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }
  let hex = '';
  for (const b of bytes) {
    hex += b.toString(16).padStart(2, '0');
  }
  // Ensure non-zero per W3C Trace Context spec
  if (/^0+$/u.test(hex)) {
    hex = `${hex.slice(0, -1)}1`;
  }
  return hex;
}
export function formatW3CTraceparent(traceId?: string, spanId?: string, sampled = true): {
  readonly traceId: string;
  readonly spanId: string;
  readonly traceparent: string;
} {
  const cleanTrace = traceId && /^[0-9a-f]{32}$/iu.test(traceId) && !/^0+$/u.test(traceId)
    ? traceId.toLowerCase()
    : randomHex(16);
  const cleanSpan = spanId && /^[0-9a-f]{16}$/iu.test(spanId) && !/^0+$/u.test(spanId)
    ? spanId.toLowerCase()
    : randomHex(8);
  const flags = sampled ? '01' : '00';
  return {
    traceId: cleanTrace,
    spanId: cleanSpan,
    traceparent: `00-${cleanTrace}-${cleanSpan}-${flags}`,
  };
}
export function createSurfaceTelemetryBus(maxRecentSpans = 120): SurfaceTelemetryBus {
  const listeners = new Set<(event: SurfaceTelemetrySpanEvent) => void>();
  const recent: SurfaceTelemetrySpanEvent[] = [];
  const nowFn = () => (typeof performance !== 'undefined' && typeof performance.now === 'function' ? performance.now() : Date.now());

  function emitSpan(event: SurfaceTelemetrySpanEvent): void {
    recent.push(event);
    if (recent.length > maxRecentSpans) {
      recent.splice(0, recent.length - maxRecentSpans);
    }
    for (const listener of listeners) {
      try {
        listener(event);
      } catch {
        // Sinks must never crash the Surface emitter
      }
    }
  }

  return {
    emitSpan,
    startTimedSpan(kind, initialAttributes = {}, traceContext) {
      const ctx = formatW3CTraceparent(traceContext?.traceId);
      const started = nowFn();
      const wallStart = Date.now();
      return {
        traceId: ctx.traceId,
        spanId: ctx.spanId,
        traceparent: ctx.traceparent,
        finish(outcome) {
          const durationMs = Number(Math.max(0, nowFn() - started).toFixed(3));
          const ev: SurfaceTelemetrySpanEvent = {
            kind,
            traceId: ctx.traceId,
            spanId: ctx.spanId,
            ...(traceContext?.parentSpanId ? { parentSpanId: traceContext.parentSpanId } : {}),
            traceparent: ctx.traceparent,
            startTimeMs: wallStart,
            durationMs,
            status: outcome?.status ?? 'ok',
            attributes: { ...initialAttributes, ...(outcome?.attributes ?? {}) },
            ...(outcome?.errorMessage ? { errorMessage: outcome.errorMessage } : {}),
          };
          emitSpan(ev);
          return ev;
        },
      };
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    getRecentSpans: () => [...recent],
    clear(): void {
      recent.length = 0;
    },
  };
}
export function getSurfaceTelemetryBus(): SurfaceTelemetryBus {
  const g = globalThis as unknown as Record<symbol, SurfaceTelemetryBus | undefined>;
  const existing = g[TELEMETRY_GLOBAL_KEY];
  if (existing) return existing;
  const created = createSurfaceTelemetryBus();
  g[TELEMETRY_GLOBAL_KEY] = created;
  return created;
}
/**
 * Bridges every Surface telemetry span (`surface.parse`, `surface.query`, `surface.mutation`,
 * `surface.action`) directly to an OpenTelemetry-compatible `Tracer` without bundling `@opentelemetry/api`.
 */
export function attachOpenTelemetrySurfaceBridge(
  tracer: MinimalOpenTelemetryTracerLike,
  bus: SurfaceTelemetryBus = getSurfaceTelemetryBus(),
): () => void {
  return bus.subscribe((ev) => {
    const span = tracer.startSpan(ev.kind, {
      startTime: ev.startTimeMs,
      attributes: {
        'w3c.traceparent': ev.traceparent,
        ...ev.attributes,
      },
    });
    for (const [k, v] of Object.entries(ev.attributes)) {
      span.setAttribute(k, v);
    }
    span.setStatus(
      ev.status === 'error'
        ? { code: 2, ...(ev.errorMessage ? { message: ev.errorMessage } : {}) }
        : { code: 1 },
    );
    span.end(ev.startTimeMs + ev.durationMs);
  });
}
