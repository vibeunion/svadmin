/**
 * Horizon-14 `h14-5`: OpenUI Generation Quality Telemetry.
 *
 * Headless tracker measuring time-to-first-component (TTFC), DSL vs equivalent JSON token
 * compression, sanitizer repairs, unknown widget count, and action click conversion.
 */

import type { SurfaceSpec } from './types.js';

const CHARS_PER_TOKEN = 4;

function estimateTokens(chars: number): number {
  return chars <= 0 ? 0 : Math.max(1, Math.ceil(chars / CHARS_PER_TOKEN));
}

function round4(value: number): number {
  return Math.round(value * 10_000) / 10_000;
}

export interface OpenUIQualityTelemetrySnapshot {
  readonly streamId: string;
  readonly startedAtMs: number;
  readonly firstWidgetMountMs: number | null;
  readonly totalStreamDurationMs: number | null;
  readonly dslCharCount: number;
  readonly estimatedDslTokens: number;
  readonly estimatedEquivalentJsonTokens: number;
  readonly tokenCompressionRatio: number;
  readonly sanitizerRepairCount: number;
  readonly unknownWidgetCount: number;
  readonly renderedWidgetCount: number;
  readonly actionClickCount: number;
  readonly actionConversionRate: number;
}

export interface OpenUIQualityTelemetryOptions {
  /** Optional deterministic stream identifier; defaults to `openui_<timestamp>`. */
  readonly streamId?: string;
  /** Injectable clock for deterministic tests; defaults to `Date.now`. */
  readonly now?: () => number;
}

export interface OpenUIQualityTelemetry {
  markStreamStart(): void;
  markChunk(
    dslText: string,
    spec: SurfaceSpec | null,
    repairCount?: number,
    unknownCount?: number,
  ): void;
  markFirstWidgetMounted(): void;
  markStreamComplete(): void;
  recordActionInvocation(actionTag: string): void;
  getSnapshot(): OpenUIQualityTelemetrySnapshot;
}

export function createOpenUIQualityTelemetry(
  options: OpenUIQualityTelemetryOptions = {},
): OpenUIQualityTelemetry {
  const now = options.now ?? (() => Date.now());
  let streamId = options.streamId ?? '';
  let startedAtMs: number | null = null;
  let firstWidgetMountMs: number | null = null;
  let totalStreamDurationMs: number | null = null;
  let dslCharCount = 0;
  let estimatedEquivalentJsonTokens = 0;
  let sanitizerRepairCount = 0;
  let unknownWidgetCount = 0;
  let renderedWidgetCount = 0;
  let actionClickCount = 0;

  function ensureStarted(): number {
    if (startedAtMs === null) {
      startedAtMs = now();
      if (!streamId) streamId = `openui_${startedAtMs}`;
    }
    return startedAtMs;
  }

  function snapshot(): OpenUIQualityTelemetrySnapshot {
    const start = startedAtMs ?? now();
    const dslTokens = estimateTokens(dslCharCount);
    const jsonTokens = Math.max(
      estimatedEquivalentJsonTokens,
      dslTokens > 0 ? dslTokens : 0,
    );
    const tokenCompressionRatio =
      dslTokens > 0 ? round4(jsonTokens / dslTokens) : 1;
    const actionConversionRate =
      renderedWidgetCount > 0 ? round4(actionClickCount / renderedWidgetCount) : 0;
    return {
      streamId,
      startedAtMs: start,
      firstWidgetMountMs,
      totalStreamDurationMs,
      dslCharCount,
      estimatedDslTokens: dslTokens,
      estimatedEquivalentJsonTokens: jsonTokens,
      tokenCompressionRatio,
      sanitizerRepairCount,
      unknownWidgetCount,
      renderedWidgetCount,
      actionClickCount,
      actionConversionRate,
    };
  }

  return {
    markStreamStart(): void {
      const t = now();
      startedAtMs = t;
      if (!streamId) streamId = `openui_${t}`;
      firstWidgetMountMs = null;
      totalStreamDurationMs = null;
    },

    markChunk(dslText, spec, repairCount = 0, unknownCount = 0): void {
      ensureStarted();
      if (typeof dslText === 'string') {
        dslCharCount = dslText.length;
      }
      if (spec) {
        renderedWidgetCount = spec.widgets.length;
        let jsonChars: number;
        try {
          jsonChars = JSON.stringify(spec).length;
        } catch {
          jsonChars = dslCharCount * 2;
        }
        estimatedEquivalentJsonTokens = estimateTokens(jsonChars);
      } else if (dslCharCount > 0) {
        // Conservative fallback: declarative JSON envelope is roughly 2.2x the DSL text.
        estimatedEquivalentJsonTokens = estimateTokens(Math.ceil(dslCharCount * 2.2));
      }
      if (Number.isFinite(repairCount) && repairCount >= 0) {
        sanitizerRepairCount = Math.max(sanitizerRepairCount, Math.floor(repairCount));
      }
      if (Number.isFinite(unknownCount) && unknownCount >= 0) {
        unknownWidgetCount = Math.max(unknownWidgetCount, Math.floor(unknownCount));
      }
    },

    markFirstWidgetMounted(): void {
      const start = ensureStarted();
      if (firstWidgetMountMs === null) {
        firstWidgetMountMs = Math.max(0, now() - start);
      }
    },

    markStreamComplete(): void {
      const start = ensureStarted();
      if (totalStreamDurationMs === null) {
        totalStreamDurationMs = Math.max(0, now() - start);
      }
    },

    recordActionInvocation(_actionTag: string): void {
      ensureStarted();
      actionClickCount += 1;
    },

    getSnapshot(): OpenUIQualityTelemetrySnapshot {
      return snapshot();
    },
  };
}
