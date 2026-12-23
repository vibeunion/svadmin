/**
 * Horizon-16 `h16-8`: Batched, PII-Safe OpenUI Observability Sink (`createOpenUITelemetryReporter`).
 *
 * Aggregates `OpenUIQualityTelemetrySnapshot` metrics, `SurfaceTelemetrySpanEvent` spans, and
 * custom structural telemetry into bounded batches with deterministic sampling and tag redaction.
 */

import type { OpenUIQualityTelemetrySnapshot } from './openui-quality-telemetry.js';
import type { SurfaceTelemetryBus, SurfaceTelemetrySpanEvent } from './openui-grid-telemetry.js';

export type OpenUITelemetryPrimitive = string | number | boolean;

export type OpenUITelemetryEventKind = 'quality_snapshot' | 'surface_span' | 'custom_metric';

export interface OpenUITelemetryReportEvent {
  readonly kind: OpenUITelemetryEventKind;
  readonly name: string;
  readonly timestampMs: number;
  readonly metrics: Readonly<Record<string, number>>;
  readonly tags: Readonly<Record<string, OpenUITelemetryPrimitive>>;
}

export interface OpenUITelemetryReporterStats {
  readonly recorded: number;
  readonly sampledOut: number;
  readonly flushed: number;
  readonly failedBatches: number;
  readonly pending: number;
}

export interface OpenUITelemetryReporterOptions {
  readonly sink: (batch: readonly OpenUITelemetryReportEvent[]) => void | Promise<void>;
  readonly maxBatchSize?: number;
  readonly flushIntervalMs?: number;
  readonly sampleRate?: number;
  readonly staticTags?: Readonly<Record<string, OpenUITelemetryPrimitive>>;
  readonly onError?: (error: unknown) => void;
  readonly now?: () => number;
  readonly random?: () => number;
}

export interface OpenUITelemetryReporter {
  recordQualitySnapshot(
    snapshot: OpenUIQualityTelemetrySnapshot,
    tags?: Readonly<Record<string, OpenUITelemetryPrimitive>>,
  ): boolean;
  recordSpan(
    span: SurfaceTelemetrySpanEvent,
    tags?: Readonly<Record<string, OpenUITelemetryPrimitive>>,
  ): boolean;
  recordCustom(
    name: string,
    metrics: Readonly<Record<string, number>>,
    tags?: Readonly<Record<string, OpenUITelemetryPrimitive>>,
  ): boolean;
  attachTelemetryBus(bus: SurfaceTelemetryBus): () => void;
  flush(): Promise<number>;
  getPendingEvents(): readonly OpenUITelemetryReportEvent[];
  getStats(): OpenUITelemetryReporterStats;
  dispose(): Promise<void>;
}

const SENSITIVE_TAG_KEY_RE = /(?:prompt|dsl|program|content|token|secret|password|email|body)/iu;

function sanitizeTags(
  baseTags: Readonly<Record<string, OpenUITelemetryPrimitive>> | undefined,
  extraTags: Readonly<Record<string, OpenUITelemetryPrimitive>> | undefined,
): Readonly<Record<string, OpenUITelemetryPrimitive>> {
  const merged: Record<string, OpenUITelemetryPrimitive> = {};
  for (const source of [baseTags, extraTags]) {
    if (!source) continue;
    for (const [key, val] of Object.entries(source)) {
      if (key === '__proto__' || key === 'prototype' || key === 'constructor') continue;
      if (SENSITIVE_TAG_KEY_RE.test(key)) {
        merged[key] = '[REDACTED]';
      } else if (typeof val === 'string') {
        merged[key] = val.length > 96 || val.includes('\n') || val.includes('root =') ? '[REDACTED]' : val;
      } else if (typeof val === 'number' && Number.isFinite(val)) {
        merged[key] = val;
      } else if (typeof val === 'boolean') {
        merged[key] = val;
      }
    }
  }
  return Object.freeze(merged);
}

export function createOpenUITelemetryReporter(
  options: OpenUITelemetryReporterOptions,
): OpenUITelemetryReporter {
  const maxBatchSize = Math.max(1, Math.floor(options.maxBatchSize ?? 20));
  const sampleRate = Math.max(0, Math.min(1, options.sampleRate ?? 1));
  const now = options.now ?? (() => Date.now());
  const random = options.random ?? (() => Math.random());

  const queue: OpenUITelemetryReportEvent[] = [];
  const detachCallbacks: Array<() => void> = [];
  let recorded = 0;
  let sampledOut = 0;
  let flushed = 0;
  let failedBatches = 0;
  let disposed = false;
  let activeFlush: Promise<number> | null = null;
  let intervalHandle: ReturnType<typeof setInterval> | null = null;

  async function flush(): Promise<number> {
    if (queue.length === 0) return activeFlush ?? 0;
    const batch = queue.splice(0, queue.length);
    const run = (async (): Promise<number> => {
      try {
        await options.sink(Object.freeze(batch));
        flushed += batch.length;
        return batch.length;
      } catch (err) {
        failedBatches += 1;
        options.onError?.(err);
        return 0;
      } finally {
        activeFlush = null;
      }
    })();
    activeFlush = run;
    return run;
  }

  function enqueue(event: OpenUITelemetryReportEvent): boolean {
    if (disposed) return false;
    if (sampleRate < 1 && random() >= sampleRate) {
      sampledOut += 1;
      return false;
    }
    recorded += 1;
    queue.push(event);
    if (queue.length >= maxBatchSize) {
      void flush();
    }
    return true;
  }

  function recordSpan(
    span: SurfaceTelemetrySpanEvent,
    tags?: Readonly<Record<string, OpenUITelemetryPrimitive>>,
  ): boolean {
    return enqueue({
      kind: 'surface_span',
      name: span.kind,
      timestampMs: now(),
      metrics: Object.freeze({ durationMs: span.durationMs }),
      tags: sanitizeTags(options.staticTags, {
        status: span.status,
        traceId: span.traceId,
        ...tags,
      }),
    });
  }

  if (options.flushIntervalMs && options.flushIntervalMs > 0) {
    intervalHandle = setInterval(() => {
      if (queue.length > 0) void flush();
    }, Math.max(50, Math.floor(options.flushIntervalMs)));
    if (typeof intervalHandle === 'object' && intervalHandle !== null && 'unref' in intervalHandle) {
      (intervalHandle as { unref: () => void }).unref();
    }
  }

  return {
    recordQualitySnapshot(snapshot, tags): boolean {
      const metrics: Record<string, number> = {
        dslCharCount: snapshot.dslCharCount,
        estimatedDslTokens: snapshot.estimatedDslTokens,
        estimatedEquivalentJsonTokens: snapshot.estimatedEquivalentJsonTokens,
        tokenCompressionRatio: snapshot.tokenCompressionRatio,
        sanitizerRepairCount: snapshot.sanitizerRepairCount,
        unknownWidgetCount: snapshot.unknownWidgetCount,
        renderedWidgetCount: snapshot.renderedWidgetCount,
        actionClickCount: snapshot.actionClickCount,
        actionConversionRate: snapshot.actionConversionRate,
        ...(snapshot.firstWidgetMountMs !== null ? { firstWidgetMountMs: snapshot.firstWidgetMountMs } : {}),
        ...(snapshot.totalStreamDurationMs !== null ? { totalStreamDurationMs: snapshot.totalStreamDurationMs } : {}),
      };
      return enqueue({
        kind: 'quality_snapshot',
        name: 'openui.quality',
        timestampMs: now(),
        metrics: Object.freeze(metrics),
        tags: sanitizeTags(options.staticTags, { streamId: snapshot.streamId, ...tags }),
      });
    },

    recordSpan,

    recordCustom(name, metrics, tags): boolean {
      const cleanMetrics: Record<string, number> = {};
      for (const [k, v] of Object.entries(metrics)) {
        if (typeof v === 'number' && Number.isFinite(v)) cleanMetrics[k] = v;
      }
      return enqueue({
        kind: 'custom_metric',
        name,
        timestampMs: now(),
        metrics: Object.freeze(cleanMetrics),
        tags: sanitizeTags(options.staticTags, tags),
      });
    },

    attachTelemetryBus(bus): () => void {
      const unsubscribe = bus.subscribe((spanEvent) => {
        recordSpan(spanEvent);
      });
      detachCallbacks.push(unsubscribe);
      return unsubscribe;
    },

    flush,

    getPendingEvents: () => Object.freeze([...queue]),

    getStats: (): OpenUITelemetryReporterStats => ({
      recorded,
      sampledOut,
      flushed,
      failedBatches,
      pending: queue.length,
    }),

    async dispose(): Promise<void> {
      disposed = true;
      if (intervalHandle !== null) {
        clearInterval(intervalHandle);
        intervalHandle = null;
      }
      while (detachCallbacks.length > 0) {
        detachCallbacks.pop()?.();
      }
      await flush();
    },
  };
}
