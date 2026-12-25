/**
 * Horizon-43: Zero-Eval OpenUI SLSA Build Provenance Verdict Classifier, Dead-Letter Poison Rate %,
 * Multi-Tenant Noisy-Neighbor Pressure Score, Hybrid Search NDCG@10 Relevance Grade, Capped Exponential
 * Retry Backoff Delay (ms), LLM Token Turn Cost Calculator (USD), Prototype-Safe Grouped Coefficient of
 * Variation %, and Prototype-Safe Top-K Concentration Share % (`@SlsaProvenanceVerdict`, `@DlqPoisonRatePct`,
 * `@NoisyNeighborScore`, `@NdcgGrade`, `@ExponentialBackoffMs`, `@TokenCostUsd`, `@GroupCvPct`, `@TopKSharePct`).
 */

import { defineOpenUIFunction, type CustomOpenUIFunctionSpec } from './openui-lang-v1.js';
import type { JsonObject, JsonValue } from './types.js';

const FORBIDDEN_KEYS = new Set(['__proto__', 'prototype', 'constructor']);

function toFiniteNumber(raw: unknown): number {
  return typeof raw === 'number' && Number.isFinite(raw) ? raw : Number(raw);
}

function clampDecimals(raw: unknown, fallback = 2): number {
  return typeof raw === 'number' && Number.isFinite(raw)
    ? Math.max(0, Math.min(6, Math.trunc(raw)))
    : fallback;
}

function parseSlsaNumericLevel(raw: unknown): number {
  if (typeof raw === 'number' && Number.isFinite(raw)) return Math.trunc(raw);
  if (typeof raw === 'string') {
    const m = /^L?([0-4])$/iu.exec(raw.trim());
    if (m?.[1]) return Number(m[1]);
  }
  return 0;
}

export function slsaProvenanceVerdictOpenUI(
  slsaLevelRaw: unknown,
  signedRaw: unknown,
  hermeticBuildRaw?: unknown,
  minLevelRaw?: unknown,
): string {
  const level = parseSlsaNumericLevel(slsaLevelRaw);
  const signed = Boolean(signedRaw);
  const hermetic = hermeticBuildRaw === undefined ? true : Boolean(hermeticBuildRaw);
  const minLevel = minLevelRaw === undefined ? 3 : Math.max(1, parseSlsaNumericLevel(minLevelRaw) || 3);
  if (!signed) return 'UNSIGNED_BLOCKED';
  if (level < minLevel) return 'LEVEL_INSUFFICIENT';
  if (!hermetic && minLevel >= 3) return 'HERMETIC_REQUIRED';
  return 'SLSA_VERIFIED';
}

export function dlqPoisonRatePctOpenUI(
  dlqCountRaw: unknown,
  processedCountRaw: unknown,
  decimalsRaw?: unknown,
): number {
  const dlq = toFiniteNumber(dlqCountRaw);
  const processed = toFiniteNumber(processedCountRaw);
  if (!Number.isFinite(dlq) || dlq <= 0) return 0;
  const safeProc = Number.isFinite(processed) && processed > 0 ? processed : 0;
  const total = dlq + safeProc;
  if (total <= 0) return 0;
  const dec = clampDecimals(decimalsRaw, 3);
  return Number(Math.min(100, (dlq / total) * 100).toFixed(dec));
}

export function noisyNeighborScoreOpenUI(
  burstRpsRaw: unknown,
  baselineRpsRaw: unknown,
  throttlePctRaw?: unknown,
  decimalsRaw?: unknown,
): number {
  const burst = toFiniteNumber(burstRpsRaw);
  const base = toFiniteNumber(baselineRpsRaw);
  const throttle = throttlePctRaw === undefined ? 0 : toFiniteNumber(throttlePctRaw);
  if (!Number.isFinite(burst) || !Number.isFinite(base) || base <= 0 || burst <= 0) return 0;
  const multExcess = Math.max(0, burst / base - 1);
  const safeThrottle = Number.isFinite(throttle) ? Math.min(100, Math.max(0, throttle)) : 0;
  const rawScore = Math.min(100, multExcess * 20 + safeThrottle * 1.2);
  const dec = clampDecimals(decimalsRaw, 1);
  return Number(rawScore.toFixed(dec));
}

export function ndcgGradeOpenUI(
  ndcgAt10Raw: unknown,
  mrrAt10Raw?: unknown,
  zeroResultPctRaw?: unknown,
): string {
  const ndcg = toFiniteNumber(ndcgAt10Raw);
  const mrr = mrrAt10Raw === undefined ? ndcg : toFiniteNumber(mrrAt10Raw);
  const zeroPct = zeroResultPctRaw === undefined ? 0 : toFiniteNumber(zeroResultPctRaw);
  if (!Number.isFinite(ndcg) || ndcg < 0.7 || (Number.isFinite(zeroPct) && zeroPct > 5)) {
    return 'RELEVANCE_DRIFT';
  }
  if (ndcg >= 0.85 && (!Number.isFinite(mrr) || mrr >= 0.8) && (!Number.isFinite(zeroPct) || zeroPct <= 2)) {
    return 'EXCELLENT';
  }
  return 'ACCEPTABLE';
}

export function exponentialBackoffMsOpenUI(
  attemptRaw: unknown,
  baseMsRaw?: unknown,
  maxMsRaw?: unknown,
): number {
  const attempt = toFiniteNumber(attemptRaw);
  const baseMs = baseMsRaw === undefined ? 250 : toFiniteNumber(baseMsRaw);
  const maxMs = maxMsRaw === undefined ? 30000 : toFiniteNumber(maxMsRaw);
  if (!Number.isFinite(attempt) || attempt < 0) return 0;
  const safeBase = Number.isFinite(baseMs) && baseMs > 0 ? baseMs : 250;
  const safeMax = Number.isFinite(maxMs) && maxMs >= safeBase ? maxMs : 30000;
  const cappedExp = Math.min(20, Math.trunc(attempt));
  return Math.round(Math.min(safeMax, safeBase * 2 ** cappedExp));
}

export function tokenCostUsdOpenUI(
  inputTokensRaw: unknown,
  outputTokensRaw: unknown,
  inputPricePer1MRaw: unknown,
  outputPricePer1MRaw: unknown,
  cachedTokensRaw?: unknown,
  decimalsRaw?: unknown,
): number {
  const inTok = Math.max(0, toFiniteNumber(inputTokensRaw) || 0);
  const outTok = Math.max(0, toFiniteNumber(outputTokensRaw) || 0);
  const inPrice = Math.max(0, toFiniteNumber(inputPricePer1MRaw) || 0);
  const outPrice = Math.max(0, toFiniteNumber(outputPricePer1MRaw) || 0);
  const cachedTok = Math.min(inTok, Math.max(0, toFiniteNumber(cachedTokensRaw) || 0));
  const billableInput = (inTok - cachedTok) + cachedTok * 0.1;
  const usd = (billableInput / 1_000_000) * inPrice + (outTok / 1_000_000) * outPrice;
  const dec = clampDecimals(decimalsRaw, 4);
  return Number(usd.toFixed(dec));
}

export function groupCvPctOpenUI(
  rowsInput: JsonValue | undefined,
  groupFieldRaw: unknown,
  valueFieldRaw: unknown,
  decimalsRaw?: unknown,
): JsonObject {
  const buckets: Record<string, number[]> = Object.create(null) as Record<string, number[]>;
  const output: Record<string, JsonValue> = {};
  if (!Array.isArray(rowsInput) || rowsInput.length === 0) return output;

  const groupField = typeof groupFieldRaw === 'string' ? groupFieldRaw.trim() : '';
  const valueField = typeof valueFieldRaw === 'string' ? valueFieldRaw.trim() : '';
  if (
    !groupField ||
    !valueField ||
    FORBIDDEN_KEYS.has(groupField) ||
    FORBIDDEN_KEYS.has(valueField)
  ) {
    return output;
  }
  const dec = clampDecimals(decimalsRaw, 2);

  for (const row of rowsInput) {
    if (!row || typeof row !== 'object' || Array.isArray(row)) continue;
    const rec = row as Record<string, JsonValue>;
    const rawGroup = rec[groupField];
    if (rawGroup === undefined || rawGroup === null) continue;
    const key = String(rawGroup);
    if (!key || FORBIDDEN_KEYS.has(key)) continue;
    const val = toFiniteNumber(rec[valueField]);
    if (!Number.isFinite(val)) continue;
    const arr = buckets[key] ?? [];
    arr.push(val);
    buckets[key] = arr;
  }

  for (const key of Object.keys(buckets)) {
    const vals = buckets[key] ?? [];
    if (vals.length <= 1) {
      output[key] = 0;
      continue;
    }
    const mean = vals.reduce((acc, v) => acc + v, 0) / vals.length;
    if (Math.abs(mean) < 1e-12) {
      output[key] = 0;
      continue;
    }
    const variance = vals.reduce((acc, v) => acc + (v - mean) ** 2, 0) / vals.length;
    const cvPct = (Math.sqrt(variance) / Math.abs(mean)) * 100;
    output[key] = Number(cvPct.toFixed(dec));
  }
  return output;
}

export function topKSharePctOpenUI(
  rowsInput: JsonValue | undefined,
  kRaw: unknown,
  valueFieldRaw?: unknown,
  decimalsRaw?: unknown,
): number {
  if (!Array.isArray(rowsInput) || rowsInput.length === 0) return 0;
  const kNum = toFiniteNumber(kRaw);
  const k = Number.isFinite(kNum) ? Math.max(0, Math.trunc(kNum)) : 0;
  if (k <= 0) return 0;
  const field = typeof valueFieldRaw === 'string' ? valueFieldRaw.trim() : '';
  if (field && FORBIDDEN_KEYS.has(field)) return 0;
  const dec = clampDecimals(decimalsRaw, 2);

  const values: number[] = [];
  let total = 0;
  for (const item of rowsInput) {
    const raw =
      field && item && typeof item === 'object' && !Array.isArray(item)
        ? (item as Record<string, JsonValue>)[field]
        : item;
    const val = toFiniteNumber(raw);
    if (!Number.isFinite(val) || val <= 0) continue;
    values.push(val);
    total += val;
  }
  if (values.length === 0 || total <= 0) return 0;

  values.sort((a, b) => b - a);
  const topSum = values.slice(0, k).reduce((acc, v) => acc + v, 0);
  return Number(Math.min(100, (topSum / total) * 100).toFixed(dec));
}

export const BUILTIN_SLSA_DLQ_QUOTA_STDLIB_FUNCTIONS: readonly CustomOpenUIFunctionSpec[] = [
  defineOpenUIFunction({
    name: '@SlsaProvenanceVerdict',
    description:
      'Classifies artifact SLSA build provenance & signature status into SLSA_VERIFIED | HERMETIC_REQUIRED | LEVEL_INSUFFICIENT | UNSIGNED_BLOCKED: @SlsaProvenanceVerdict(slsaLevel, signed, hermeticBuild?, minLevel?).',
    fn: (args) => slsaProvenanceVerdictOpenUI(args[0], args[1], args[2], args[3]),
  }),
  defineOpenUIFunction({
    name: '@DlqPoisonRatePct',
    description:
      'Computes event-bus dead-letter poison message percentage [0..100]: @DlqPoisonRatePct(dlqCount, processedCount, decimals?).',
    fn: (args) => dlqPoisonRatePctOpenUI(args[0], args[1], args[2]),
  }),
  defineOpenUIFunction({
    name: '@NoisyNeighborScore',
    description:
      'Computes multi-tenant noisy-neighbor burst amplification & throttle pressure score [0..100]: @NoisyNeighborScore(burstRps, baselineRps, throttlePct?, decimals?).',
    fn: (args) => noisyNeighborScoreOpenUI(args[0], args[1], args[2], args[3]),
  }),
  defineOpenUIFunction({
    name: '@NdcgGrade',
    description:
      'Classifies hybrid search / RAG retrieval NDCG@10 & zero-result rate into EXCELLENT | ACCEPTABLE | RELEVANCE_DRIFT: @NdcgGrade(ndcgAt10, mrrAt10?, zeroResultPct?).',
    fn: (args) => ndcgGradeOpenUI(args[0], args[1], args[2]),
  }),
  defineOpenUIFunction({
    name: '@ExponentialBackoffMs',
    description:
      'Computes capped deterministic exponential retry delay in milliseconds: @ExponentialBackoffMs(attempt, baseMs?, maxMs?).',
    fn: (args) => exponentialBackoffMsOpenUI(args[0], args[1], args[2]),
  }),
  defineOpenUIFunction({
    name: '@TokenCostUsd',
    description:
      'Computes LLM turn cost in USD with 90% prompt-cache discount support: @TokenCostUsd(inputTokens, outputTokens, inputPricePer1M, outputPricePer1M, cachedTokens?, decimals?).',
    fn: (args) => tokenCostUsdOpenUI(args[0], args[1], args[2], args[3], args[4], args[5]),
  }),
  defineOpenUIFunction({
    name: '@GroupCvPct',
    description:
      'Computes prototype-safe grouped coefficient of variation percentage across records: @GroupCvPct(rows, groupField, valueField, decimals?).',
    fn: (args) => groupCvPctOpenUI(args[0], args[1], args[2], args[3]),
  }),
  defineOpenUIFunction({
    name: '@TopKSharePct',
    description:
      'Computes prototype-safe concentration percentage [0..100] held by the top-K values: @TopKSharePct(rows, k, valueField?, decimals?).',
    fn: (args) => topKSharePctOpenUI(args[0], args[1], args[2], args[3]),
  }),
];
