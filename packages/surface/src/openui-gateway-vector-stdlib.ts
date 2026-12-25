/**
 * Horizon-38: Zero-Eval OpenUI API Gateway Error Rate %, Vector Recall Gap %,
 * WORM Audit Retention Compliance Classifier, Storage Compression Ratio,
 * Request Throughput RPS, Service Mesh STRICT mTLS Coverage %,
 * Prototype-Safe Group Min/Max Aggregator & Moving Delta % Stdlib
 * (`@ErrorRatePct`, `@RecallGapPct`, `@RetentionCompliant`, `@CompressionRatio`, `@ThroughputRps`, `@MtlsStrictPct`, `@GroupMinMax`, `@MovingDeltaPct`)
 * — reaching 173 built-in extended zero-eval stdlib functions!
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

export function errorRatePctOpenUI(
  errorsRaw: unknown,
  totalRequestsRaw: unknown,
  decimalsRaw?: unknown,
): number {
  const errors = toFiniteNumber(errorsRaw);
  const total = toFiniteNumber(totalRequestsRaw);
  if (!Number.isFinite(errors) || !Number.isFinite(total) || total <= 0 || errors <= 0) return 0;
  const dec = clampDecimals(decimalsRaw, 2);
  const pct = Math.min(100, Math.max(0, (errors / total) * 100));
  return Number(pct.toFixed(dec));
}

export function recallGapPctOpenUI(
  actualRecallRaw: unknown,
  targetRecallRaw: unknown,
  decimalsRaw?: unknown,
): number {
  const actual = toFiniteNumber(actualRecallRaw);
  const target = toFiniteNumber(targetRecallRaw);
  if (!Number.isFinite(actual) || !Number.isFinite(target) || target <= 0) return 0;
  const dec = clampDecimals(decimalsRaw, 2);
  const gap = Math.max(0, Math.min(100, target - Math.max(0, actual)));
  return Number(gap.toFixed(dec));
}

export function retentionCompliantOpenUI(
  retentionDaysRaw: unknown,
  requiredMinDaysRaw: unknown,
  wormLockedRaw?: unknown,
): string {
  const retentionDays = toFiniteNumber(retentionDaysRaw);
  const requiredMinDays = toFiniteNumber(requiredMinDaysRaw);
  if (
    !Number.isFinite(retentionDays) ||
    !Number.isFinite(requiredMinDays) ||
    retentionDays < 0 ||
    requiredMinDays <= 0
  ) {
    return 'invalid';
  }
  if (retentionDays < requiredMinDays) return 'shortfall';
  if (wormLockedRaw === false) return 'worm-unlocked';
  return 'compliant';
}

export function compressionRatioOpenUI(
  rawSizeInput: unknown,
  compressedSizeInput: unknown,
  decimalsRaw?: unknown,
): number {
  const rawSize = toFiniteNumber(rawSizeInput);
  const compressedSize = toFiniteNumber(compressedSizeInput);
  if (
    !Number.isFinite(rawSize) ||
    !Number.isFinite(compressedSize) ||
    rawSize <= 0 ||
    compressedSize <= 0
  ) {
    return 0;
  }
  const dec = clampDecimals(decimalsRaw, 2);
  return Number((rawSize / compressedSize).toFixed(dec));
}

export function throughputRpsOpenUI(
  totalRequestsRaw: unknown,
  windowSecondsRaw: unknown,
  decimalsRaw?: unknown,
): number {
  const totalRequests = toFiniteNumber(totalRequestsRaw);
  const windowSeconds = toFiniteNumber(windowSecondsRaw);
  if (
    !Number.isFinite(totalRequests) ||
    !Number.isFinite(windowSeconds) ||
    totalRequests <= 0 ||
    windowSeconds <= 0
  ) {
    return 0;
  }
  const dec = clampDecimals(decimalsRaw, 2);
  return Number((totalRequests / windowSeconds).toFixed(dec));
}

export function mtlsStrictPctOpenUI(
  strictEdgesRaw: unknown,
  totalEdgesRaw: unknown,
  decimalsRaw?: unknown,
): number {
  const strict = toFiniteNumber(strictEdgesRaw);
  const total = toFiniteNumber(totalEdgesRaw);
  if (!Number.isFinite(strict) || !Number.isFinite(total) || total <= 0 || strict <= 0) return 0;
  const dec = clampDecimals(decimalsRaw, 1);
  const pct = Math.min(100, Math.max(0, (strict / total) * 100));
  return Number(pct.toFixed(dec));
}

export function groupMinMaxOpenUI(
  rowsInput: JsonValue | undefined,
  groupFieldRaw: unknown,
  valueFieldRaw: unknown,
): JsonObject {
  const result: Record<string, JsonValue> = {};
  if (!Array.isArray(rowsInput) || rowsInput.length === 0) return result;
  const groupField = typeof groupFieldRaw === 'string' ? groupFieldRaw.trim() : '';
  const valueField = typeof valueFieldRaw === 'string' ? valueFieldRaw.trim() : '';
  if (
    !groupField ||
    !valueField ||
    FORBIDDEN_KEYS.has(groupField) ||
    FORBIDDEN_KEYS.has(valueField)
  ) {
    return result;
  }

  const buckets = new Map<string, { min: number; max: number }>();
  for (const row of rowsInput) {
    if (!row || typeof row !== 'object' || Array.isArray(row)) continue;
    const rec = row as Record<string, JsonValue>;
    const rawGroup = rec[groupField];
    if (rawGroup === undefined || rawGroup === null) continue;
    const key = String(rawGroup);
    if (!key || FORBIDDEN_KEYS.has(key)) continue;
    const val = toFiniteNumber(rec[valueField]);
    if (!Number.isFinite(val)) continue;
    const existing = buckets.get(key);
    if (!existing) {
      buckets.set(key, { min: val, max: val });
    } else {
      if (val < existing.min) existing.min = val;
      if (val > existing.max) existing.max = val;
    }
  }

  for (const [key, stats] of buckets) {
    result[key] = {
      min: stats.min,
      max: stats.max,
      spread: Number((stats.max - stats.min).toFixed(4)),
    };
  }
  return result;
}

export function movingDeltaPctOpenUI(
  rowsInput: JsonValue | undefined,
  fieldRaw?: unknown,
  decimalsRaw?: unknown,
): JsonValue[] {
  if (!Array.isArray(rowsInput) || rowsInput.length < 2) return [];
  const field = typeof fieldRaw === 'string' ? fieldRaw.trim() : '';
  if (field && FORBIDDEN_KEYS.has(field)) return [];
  const dec = clampDecimals(decimalsRaw, 2);

  const values: number[] = [];
  for (const item of rowsInput) {
    const raw =
      field && item && typeof item === 'object' && !Array.isArray(item)
        ? (item as Record<string, JsonValue>)[field]
        : item;
    const num = toFiniteNumber(raw);
    if (Number.isFinite(num)) values.push(num);
  }
  if (values.length < 2) return [];

  const deltas: number[] = [];
  for (let i = 1; i < values.length; i += 1) {
    const prev = values[i - 1] ?? 0;
    const cur = values[i] ?? 0;
    if (prev === 0) {
      deltas.push(cur === 0 ? 0 : 100);
    } else {
      deltas.push(Number((((cur - prev) / Math.abs(prev)) * 100).toFixed(dec)));
    }
  }
  return deltas;
}

export const BUILTIN_GATEWAY_VECTOR_STDLIB_FUNCTIONS: readonly CustomOpenUIFunctionSpec[] = [
  defineOpenUIFunction({
    name: '@ErrorRatePct',
    description:
      'Computes bounded API/service error rate percentage [0..100]: @ErrorRatePct(errors, totalRequests, decimals?).',
    fn: (args) => errorRatePctOpenUI(args[0], args[1], args[2]),
  }),
  defineOpenUIFunction({
    name: '@RecallGapPct',
    description:
      'Computes non-negative vector search recall@K shortfall percentage vs target SLA: @RecallGapPct(actualPct, targetPct, decimals?).',
    fn: (args) => recallGapPctOpenUI(args[0], args[1], args[2]),
  }),
  defineOpenUIFunction({
    name: '@RetentionCompliant',
    description:
      'Classifies audit log retention & WORM posture into compliant | worm-unlocked | shortfall | invalid: @RetentionCompliant(retentionDays, requiredMinDays, wormLocked?).',
    fn: (args) => retentionCompliantOpenUI(args[0], args[1], args[2]),
  }),
  defineOpenUIFunction({
    name: '@CompressionRatio',
    description:
      'Computes storage or vector quantization compression factor (raw / compressed): @CompressionRatio(rawSize, compressedSize, decimals?).',
    fn: (args) => compressionRatioOpenUI(args[0], args[1], args[2]),
  }),
  defineOpenUIFunction({
    name: '@ThroughputRps',
    description:
      'Computes sustained request throughput in requests/sec over a time window: @ThroughputRps(totalRequests, windowSeconds, decimals?).',
    fn: (args) => throughputRpsOpenUI(args[0], args[1], args[2]),
  }),
  defineOpenUIFunction({
    name: '@MtlsStrictPct',
    description:
      'Computes zero-trust STRICT mTLS mesh edge coverage percentage [0..100]: @MtlsStrictPct(strictEdges, totalEdges, decimals?).',
    fn: (args) => mtlsStrictPctOpenUI(args[0], args[1], args[2]),
  }),
  defineOpenUIFunction({
    name: '@GroupMinMax',
    description:
      'Computes prototype-safe per-group { min, max, spread } summary map: @GroupMinMax(rows, groupField, valueField).',
    fn: (args) => groupMinMaxOpenUI(args[0], args[1], args[2]),
  }),
  defineOpenUIFunction({
    name: '@MovingDeltaPct',
    description:
      'Computes step-over-step percentage change series over an array or object field: @MovingDeltaPct(rows, field?, decimals?).',
    fn: (args) => movingDeltaPctOpenUI(args[0], args[1], args[2]),
  }),
];
