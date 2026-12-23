import type {
  NormalizedVendorStreamEvent,
} from './chat-vendor-stream.js';

function asRecord(value: unknown): Record<string, unknown> | null {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : null;
}

export interface InferencePricingEntry {
  readonly inputPerMillion?: number;
  readonly outputPerMillion?: number;
  readonly cachedInputPerMillion?: number;
}

export type InferencePricingConfig =
  | InferencePricingEntry
  | Readonly<Record<string, InferencePricingEntry>>;

export interface TurnInferenceTelemetry {
  readonly ttftMs: number | null;
  readonly totalDurationMs: number;
  readonly tokensPerSecond: number;
  readonly inputTokens: number;
  readonly outputTokens: number;
  readonly reasoningTokens: number;
  readonly cachedInputTokens: number;
  readonly cacheHitRate: number;
  readonly estimatedCostUsd: number | null;
  readonly vendor?: string;
  readonly model?: string;
}

export interface InferenceTelemetryTrackerOptions {
  readonly now?: () => number;
  readonly startedAtMs?: number;
}

export interface InferenceTelemetryTracker {
  readonly startedAtMs: number;
  recordEvent(event: NormalizedVendorStreamEvent): void;
  ingest(event: NormalizedVendorStreamEvent): void;
  snapshot(nowMs?: number): TurnInferenceTelemetry;
  finish(finishedAtMs?: number): TurnInferenceTelemetry;
  reset(): void;
}

function isPricingEntry(value: unknown): value is InferencePricingEntry {
  const rec = asRecord(value);
  return Boolean(rec && (typeof rec['inputPerMillion'] === 'number' || typeof rec['outputPerMillion'] === 'number'));
}

function resolvePricing(
  config: InferencePricingConfig | undefined,
  model?: string,
): InferencePricingEntry | undefined {
  if (!config) return undefined;
  if (isPricingEntry(config)) return config;
  const map = config as Readonly<Record<string, InferencePricingEntry>>;
  if (model && isPricingEntry(map[model])) return map[model];
  if (isPricingEntry(map['*'])) return map['*'];
  if (isPricingEntry(map['default'])) return map['default'];
  return undefined;
}

/** 根据 token 用量与定价配置估算单轮成本（未配置定价时返回 null）。 */
export function estimateInferenceCostUsd(
  usage: {
    readonly inputTokens: number;
    readonly outputTokens: number;
    readonly cachedInputTokens?: number | undefined;
    readonly model?: string | undefined;
  },
  pricingConfig?: InferencePricingConfig,
): number | null {
  const pricing = resolvePricing(pricingConfig, usage.model);
  if (!pricing) return null;
  const inputRate = pricing.inputPerMillion;
  const outputRate = pricing.outputPerMillion;
  if (inputRate === undefined && outputRate === undefined) return null;
  const cachedInputTokens = Math.max(0, usage.cachedInputTokens ?? 0);
  const cachedRate = pricing.cachedInputPerMillion ?? inputRate ?? 0;
  const uncached = Math.max(0, usage.inputTokens - cachedInputTokens);
  const effectiveOutput = Math.max(0, usage.outputTokens);
  const cost =
    (uncached * (inputRate ?? 0) +
      cachedInputTokens * cachedRate +
      effectiveOutput * (outputRate ?? 0)) /
    1_000_000;
  return Number(cost.toFixed(8));
}

/** Tracks TTFT, throughput, token/cache usage and estimated cost for a single assistant turn. */
export function createInferenceTelemetryTracker(
  pricingConfig?: InferencePricingConfig,
  options: InferenceTelemetryTrackerOptions = {},
): InferenceTelemetryTracker {
  const nowFn = options.now ?? (() => Date.now());
  const startedAt = options.startedAtMs ?? nowFn();
  let firstTokenAt: number | null = null;
  let inputTokens = 0;
  let outputTokens = 0;
  let reasoningTokens = 0;
  let cachedInputTokens = 0;
  let vendor: string | undefined;
  let model: string | undefined;
  let streamedChars = 0;
  let sawUsage = false;

  function compute(finishedAtMs?: number): TurnInferenceTelemetry {
    const end = finishedAtMs ?? nowFn();
    const totalDurationMs = Math.max(0, end - startedAt);
    const ttftMs = firstTokenAt === null ? null : Math.max(0, firstTokenAt - startedAt);
    const effectiveOutput = sawUsage ? outputTokens : Math.max(outputTokens, Math.ceil(streamedChars / 4));
    const tokensPerSecond = totalDurationMs > 0 ? (effectiveOutput / totalDurationMs) * 1000 : 0;
    const cacheHitRate = inputTokens > 0 ? cachedInputTokens / inputTokens : 0;
    let estimatedCostUsd: number | null = null;
    const pricing = resolvePricing(pricingConfig, model);
    if (pricing) {
      const inputRate = pricing.inputPerMillion;
      const outputRate = pricing.outputPerMillion;
      if (inputRate !== undefined || outputRate !== undefined) {
        const cachedRate = pricing.cachedInputPerMillion ?? inputRate ?? 0;
        const uncached = Math.max(0, inputTokens - cachedInputTokens);
        const cost =
          (uncached * (inputRate ?? 0) +
            cachedInputTokens * cachedRate +
            effectiveOutput * (outputRate ?? 0)) /
          1_000_000;
        estimatedCostUsd = Number(cost.toFixed(8));
      }
    }
    return {
      ttftMs,
      totalDurationMs,
      tokensPerSecond: Number(tokensPerSecond.toFixed(3)),
      inputTokens,
      outputTokens: effectiveOutput,
      reasoningTokens,
      cachedInputTokens,
      cacheHitRate,
      estimatedCostUsd,
      ...(vendor ? { vendor } : {}),
      ...(model ? { model } : {}),
    };
  }

  function recordEvent(event: NormalizedVendorStreamEvent): void {
    if (event.vendor) vendor = event.vendor;
    if (event.model) model = event.model;
    const isDelta = event.type === 'text_delta' || event.type === 'reasoning_delta' || event.type === 'tool_call_delta';
    if (isDelta && firstTokenAt === null) firstTokenAt = nowFn();
    if (event.type === 'text_delta') streamedChars += (event.delta ?? event.text ?? '').length;
    if (event.type === 'reasoning_delta') {
      streamedChars += (event.delta ?? event.text ?? '').length;
      if (event.usage?.reasoningTokens === undefined) {
        // Reasoning token usage may arrive only in final usage payload; counted via usage when present.
      }
    }
    if (event.type === 'usage' && event.usage) {
      sawUsage = true;
      if (event.usage.inputTokens !== undefined) inputTokens = event.usage.inputTokens;
      if (event.usage.outputTokens !== undefined) outputTokens = event.usage.outputTokens;
      if (event.usage.reasoningTokens !== undefined) reasoningTokens = event.usage.reasoningTokens;
      if (event.usage.cachedInputTokens !== undefined) cachedInputTokens = event.usage.cachedInputTokens;
    }
  }

  return {
    startedAtMs: startedAt,
    recordEvent,
    ingest: recordEvent,
    snapshot: (nowMs) => compute(nowMs),
    finish: (finishedAtMs) => compute(finishedAtMs),
    reset() {
      firstTokenAt = null;
      inputTokens = 0;
      outputTokens = 0;
      reasoningTokens = 0;
      cachedInputTokens = 0;
      vendor = undefined;
      model = undefined;
      streamedChars = 0;
      sawUsage = false;
    },
  };
}
