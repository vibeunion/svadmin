/**
 * Horizon-34: Zero-Eval OpenUI Risk Severity Band, Cron Cadence Summary, Certificate Expiry Posture,
 * Checksum Prefix Shortener, Streak Run-Length Counter, Prototype-Safe Group Mean, Normalized Entropy & Range Clamping Stdlib
 * (`@RiskBand`, `@FormatCron`, `@CertStatus`, `@ChecksumShort`, `@StreakCount`, `@GroupAvg`, `@NormalizedEntropy`, `@ClampRange`)
 * — reaching 141 built-in extended zero-eval stdlib functions!
 */

import { defineOpenUIFunction, type CustomOpenUIFunctionSpec } from './openui-lang-v1.js';
import type { JsonObject, JsonValue } from './types.js';

const FORBIDDEN_KEYS = new Set(['__proto__', 'prototype', 'constructor']);

export function riskBandOpenUI(likelihoodRaw: unknown, impactRaw: unknown): string {
  const likelihood =
    typeof likelihoodRaw === 'number' && Number.isFinite(likelihoodRaw)
      ? likelihoodRaw
      : Number(likelihoodRaw);
  const impact =
    typeof impactRaw === 'number' && Number.isFinite(impactRaw) ? impactRaw : Number(impactRaw);
  if (!Number.isFinite(likelihood) || !Number.isFinite(impact)) return 'low';
  const clampedL = Math.max(1, Math.min(5, Math.trunc(likelihood)));
  const clampedI = Math.max(1, Math.min(5, Math.trunc(impact)));
  const score = clampedL * clampedI;
  if (score >= 16) return 'critical';
  if (score >= 10) return 'high';
  if (score >= 5) return 'medium';
  return 'low';
}

export function formatCronOpenUI(exprRaw: unknown): string {
  const expr = String(exprRaw ?? '').trim();
  if (!expr) return 'invalid';
  const parts = expr.split(/\s+/u);
  if (parts.length !== 5) return 'custom';
  const [min, hour, dom, mon, dow] = parts;
  if (min === '*' && hour === '*' && dom === '*' && mon === '*' && dow === '*') {
    return 'every-minute';
  }
  const stepMin = /^\*\/(\d+)$/u.exec(min ?? '');
  if (stepMin?.[1] && hour === '*' && dom === '*' && mon === '*' && dow === '*') {
    return `every-${stepMin[1]}m`;
  }
  if (/^\d+$/u.test(min ?? '') && hour === '*' && dom === '*' && mon === '*' && dow === '*') {
    return 'hourly';
  }
  if (
    /^\d+$/u.test(min ?? '') &&
    /^\d+$/u.test(hour ?? '') &&
    dom === '*' &&
    mon === '*' &&
    dow === '*'
  ) {
    return `daily-${String(hour).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
  }
  if (
    /^\d+$/u.test(min ?? '') &&
    /^\d+$/u.test(hour ?? '') &&
    dom === '*' &&
    mon === '*' &&
    dow !== '*'
  ) {
    return 'weekly';
  }
  if (
    /^\d+$/u.test(min ?? '') &&
    /^\d+$/u.test(hour ?? '') &&
    /^\d+$/u.test(dom ?? '') &&
    mon === '*' &&
    dow === '*'
  ) {
    return 'monthly';
  }
  return 'custom';
}

export function certStatusOpenUI(daysRemainingRaw: unknown, warnThresholdDaysRaw?: unknown): string {
  const days =
    typeof daysRemainingRaw === 'number' && Number.isFinite(daysRemainingRaw)
      ? daysRemainingRaw
      : Number(daysRemainingRaw);
  if (!Number.isFinite(days)) return 'unknown';
  const warnDays =
    typeof warnThresholdDaysRaw === 'number' && Number.isFinite(warnThresholdDaysRaw)
      ? Math.max(1, Math.trunc(warnThresholdDaysRaw))
      : 14;
  if (days <= 0) return 'expired';
  if (days <= warnDays) return 'expiring-soon';
  return 'valid';
}

export function checksumShortOpenUI(digestRaw: unknown, lenRaw?: unknown): string {
  const raw = String(digestRaw ?? '').trim();
  if (!raw) return '';
  const len =
    typeof lenRaw === 'number' && Number.isFinite(lenRaw)
      ? Math.max(4, Math.min(32, Math.trunc(lenRaw)))
      : 8;
  const colonIdx = raw.indexOf(':');
  if (colonIdx > 0 && colonIdx < raw.length - 1) {
    const algo = raw.slice(0, colonIdx);
    const hex = raw.slice(colonIdx + 1);
    return `${algo}:${hex.slice(0, len)}`;
  }
  return raw.slice(0, len);
}

export function streakCountOpenUI(
  rowsInput: JsonValue | undefined,
  targetValRaw: unknown,
  fieldRaw?: unknown,
): number {
  if (!Array.isArray(rowsInput) || rowsInput.length === 0) return 0;
  const field = typeof fieldRaw === 'string' && fieldRaw.trim() ? fieldRaw.trim() : '';
  if (field && FORBIDDEN_KEYS.has(field)) return 0;

  let streak = 0;
  for (let idx = rowsInput.length - 1; idx >= 0; idx -= 1) {
    const item = rowsInput[idx];
    const candidate =
      field && item && typeof item === 'object' && !Array.isArray(item)
        ? (item as Record<string, JsonValue>)[field]
        : item;
    if (candidate === targetValRaw || String(candidate) === String(targetValRaw)) {
      streak += 1;
    } else {
      break;
    }
  }
  return streak;
}

export function groupAvgOpenUI(
  rowsInput: JsonValue | undefined,
  groupFieldRaw: unknown,
  valueFieldRaw: unknown,
  decimalsRaw?: unknown,
): JsonObject {
  if (!Array.isArray(rowsInput) || rowsInput.length === 0) return {};
  const groupField = typeof groupFieldRaw === 'string' ? groupFieldRaw.trim() : '';
  const valueField = typeof valueFieldRaw === 'string' ? valueFieldRaw.trim() : '';
  if (!groupField || !valueField) return {};
  if (FORBIDDEN_KEYS.has(groupField) || FORBIDDEN_KEYS.has(valueField)) return {};

  const dec =
    typeof decimalsRaw === 'number' && Number.isFinite(decimalsRaw)
      ? Math.max(0, Math.min(6, Math.trunc(decimalsRaw)))
      : 2;

  const sums = new Map<string, { total: number; count: number }>();
  for (const row of rowsInput) {
    if (!row || typeof row !== 'object' || Array.isArray(row)) continue;
    const rec = row as Record<string, JsonValue>;
    const groupKey = String(rec[groupField] ?? '').trim();
    if (!groupKey || FORBIDDEN_KEYS.has(groupKey)) continue;
    const rawVal = rec[valueField];
    const num = typeof rawVal === 'number' && Number.isFinite(rawVal) ? rawVal : Number(rawVal);
    if (!Number.isFinite(num)) continue;
    const prev = sums.get(groupKey);
    if (prev) {
      prev.total += num;
      prev.count += 1;
    } else {
      sums.set(groupKey, { total: num, count: 1 });
    }
  }

  const out: Record<string, JsonValue> = {};
  for (const [k, { total, count }] of sums.entries()) {
    out[k] = Number((total / count).toFixed(dec));
  }
  return out;
}

export function normalizedEntropyOpenUI(
  rowsInput: JsonValue | undefined,
  fieldRaw?: unknown,
  decimalsRaw?: unknown,
): number {
  if (!Array.isArray(rowsInput) || rowsInput.length === 0) return 0;
  const field = typeof fieldRaw === 'string' && fieldRaw.trim() ? fieldRaw.trim() : '';
  if (field && FORBIDDEN_KEYS.has(field)) return 0;
  const dec =
    typeof decimalsRaw === 'number' && Number.isFinite(decimalsRaw)
      ? Math.max(0, Math.min(6, Math.trunc(decimalsRaw)))
      : 3;

  const values: number[] = [];
  let total = 0;
  for (const item of rowsInput) {
    const raw =
      field && item && typeof item === 'object' && !Array.isArray(item)
        ? (item as Record<string, JsonValue>)[field]
        : item;
    const num = typeof raw === 'number' && Number.isFinite(raw) ? raw : Number(raw);
    if (!Number.isFinite(num) || num <= 0) continue;
    values.push(num);
    total += num;
  }

  if (values.length <= 1 || total <= 0) return 0;
  let entropy = 0;
  for (const v of values) {
    const p = v / total;
    entropy -= p * Math.log(p);
  }
  const normalized = entropy / Math.log(values.length);
  return Number(Math.max(0, Math.min(1, normalized)).toFixed(dec));
}

export function clampRangeOpenUI(
  rowsInput: JsonValue | undefined,
  minRaw: unknown,
  maxRaw: unknown,
  fieldRaw?: unknown,
): number[] {
  if (!Array.isArray(rowsInput) || rowsInput.length === 0) return [];
  const minVal = typeof minRaw === 'number' && Number.isFinite(minRaw) ? minRaw : Number(minRaw);
  const maxVal = typeof maxRaw === 'number' && Number.isFinite(maxRaw) ? maxRaw : Number(maxRaw);
  if (!Number.isFinite(minVal) || !Number.isFinite(maxVal)) return [];
  const lo = Math.min(minVal, maxVal);
  const hi = Math.max(minVal, maxVal);
  const field = typeof fieldRaw === 'string' && fieldRaw.trim() ? fieldRaw.trim() : '';
  if (field && FORBIDDEN_KEYS.has(field)) return [];

  const out: number[] = [];
  for (const item of rowsInput) {
    const raw =
      field && item && typeof item === 'object' && !Array.isArray(item)
        ? (item as Record<string, JsonValue>)[field]
        : item;
    const num = typeof raw === 'number' && Number.isFinite(raw) ? raw : Number(raw);
    if (!Number.isFinite(num)) continue;
    out.push(Math.min(hi, Math.max(lo, num)));
  }
  return out;
}

export const BUILTIN_CERT_CRON_RISK_STDLIB_FUNCTIONS: readonly CustomOpenUIFunctionSpec[] = [
  defineOpenUIFunction({
    name: '@RiskBand',
    description:
      'Classifies 5x5 risk likelihood and impact (1..5) into low | medium | high | critical: @RiskBand(likelihood, impact).',
    fn: (args) => riskBandOpenUI(args[0], args[1]),
  }),
  defineOpenUIFunction({
    name: '@FormatCron',
    description:
      'Summarizes 5-field cron schedule into compact cadence label (every-minute | every-Nm | hourly | daily-HH:MM | weekly | monthly | custom): @FormatCron(expr).',
    fn: (args) => formatCronOpenUI(args[0]),
  }),
  defineOpenUIFunction({
    name: '@CertStatus',
    description:
      'Classifies remaining certificate validity days into valid | expiring-soon | expired: @CertStatus(daysRemaining, warnThresholdDays?).',
    fn: (args) => certStatusOpenUI(args[0], args[1]),
  }),
  defineOpenUIFunction({
    name: '@ChecksumShort',
    description:
      'Formats cryptographic digest preserving optional algorithm prefix (e.g. sha256:9f84c2e1): @ChecksumShort(digest, hexLen?).',
    fn: (args) => checksumShortOpenUI(args[0], args[1]),
  }),
  defineOpenUIFunction({
    name: '@StreakCount',
    description:
      'Counts trailing consecutive occurrences matching target value across array or object field: @StreakCount(rows, targetValue, field?).',
    fn: (args) => streakCountOpenUI(args[0], args[1], args[2]),
  }),
  defineOpenUIFunction({
    name: '@GroupAvg',
    description:
      'Computes prototype-safe arithmetic mean per group key: @GroupAvg(rows, groupField, valueField, decimals?).',
    fn: (args) => groupAvgOpenUI(args[0], args[1], args[2], args[3]),
  }),
  defineOpenUIFunction({
    name: '@NormalizedEntropy',
    description:
      'Computes normalized [0, 1] Shannon evenness across positive numeric shares or object field rows: @NormalizedEntropy(rows, field?, decimals?).',
    fn: (args) => normalizedEntropyOpenUI(args[0], args[1], args[2]),
  }),
  defineOpenUIFunction({
    name: '@ClampRange',
    description:
      'Clamps numeric series or object field values into [min, max] bounds: @ClampRange(rows, min, max, field?).',
    fn: (args) => clampRangeOpenUI(args[0], args[1], args[2], args[3]),
  }),
];
