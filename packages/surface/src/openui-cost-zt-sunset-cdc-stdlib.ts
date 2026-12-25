/**
 * Horizon-44: Zero-Eval OpenUI PostgreSQL CDC WAL Slot Risk Verdict, RFC 8594 API Sunset Urgency Band,
 * Zero-Trust Endpoint Compliance Score %, FinOps Cost Spike Z-Score Sigma, IPv4 CIDR Usable Host Capacity,
 * Canonical Millisecond Duration Humanizer, Prototype-Safe Grouped Interquartile Range (IQR), and
 * Prototype-Safe Pareto 80% Vital-Few Driver Count (`@WalSlotRiskVerdict`, `@SunsetUrgencyBand`,
 * `@ZeroTrustScorePct`, `@CostSpikeSigma`, `@CidrHostCapacity`, `@DurationHumanize`, `@GroupIqr`, `@Pareto80Count`).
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

function linearQuantile(sorted: readonly number[], q: number): number {
  if (sorted.length === 0) return 0;
  if (sorted.length === 1) return sorted[0] ?? 0;
  const pos = (sorted.length - 1) * q;
  const lo = Math.floor(pos);
  const hi = Math.ceil(pos);
  const weight = pos - lo;
  const loVal = sorted[lo] ?? 0;
  const hiVal = sorted[hi] ?? loVal;
  return loVal + (hiVal - loVal) * weight;
}

export function walSlotRiskVerdictOpenUI(
  retainedWalMbRaw: unknown,
  maxSafeWalMbRaw: unknown,
  activeRaw?: unknown,
  warnRatioRaw?: unknown,
): string {
  const retained = Math.max(0, toFiniteNumber(retainedWalMbRaw) || 0);
  const maxSafe = toFiniteNumber(maxSafeWalMbRaw);
  const active = activeRaw === undefined ? true : Boolean(activeRaw);
  const warnRatio =
    typeof warnRatioRaw === 'number' && Number.isFinite(warnRatioRaw) && warnRatioRaw > 0 && warnRatioRaw < 1
      ? warnRatioRaw
      : 0.6;
  if (!Number.isFinite(maxSafe) || maxSafe <= 0) return 'DISK_EXHAUSTION_RISK';
  const ratio = retained / maxSafe;
  if (ratio >= 0.85) return 'DISK_EXHAUSTION_RISK';
  if (!active && retained > 0) return 'INACTIVE_RETAINING';
  if (ratio >= warnRatio) return 'WAL_WATCH';
  return 'HEALTHY';
}

export function sunsetUrgencyBandOpenUI(
  daysUntilSunsetRaw: unknown,
  activeCallersRaw?: unknown,
  imminentDaysRaw?: unknown,
): string {
  const days = toFiniteNumber(daysUntilSunsetRaw);
  const callers = activeCallersRaw === undefined ? 1 : Math.max(0, Math.trunc(toFiniteNumber(activeCallersRaw) || 0));
  const imminentDays =
    typeof imminentDaysRaw === 'number' && Number.isFinite(imminentDaysRaw) && imminentDaysRaw > 0
      ? imminentDaysRaw
      : 14;
  if (!Number.isFinite(days)) return 'OVERDUE';
  if (callers === 0 && days > 0) return 'MIGRATED_READY';
  if (days <= 0) return 'OVERDUE';
  if (days <= imminentDays) return 'IMMINENT';
  return 'PLANNED';
}

export function zeroTrustScorePctOpenUI(
  mtlsBoundRaw: unknown,
  diskEncryptedRaw: unknown,
  edrHealthyRaw: unknown,
  totalEndpointsRaw: unknown,
  decimalsRaw?: unknown,
): number {
  const total = toFiniteNumber(totalEndpointsRaw);
  if (!Number.isFinite(total) || total <= 0) return 0;
  const mtls = Math.min(total, Math.max(0, toFiniteNumber(mtlsBoundRaw) || 0));
  const fde = Math.min(total, Math.max(0, toFiniteNumber(diskEncryptedRaw) || 0));
  const edr = Math.min(total, Math.max(0, toFiniteNumber(edrHealthyRaw) || 0));
  const weighted = (mtls * 0.4 + fde * 0.3 + edr * 0.3) / total;
  const dec = clampDecimals(decimalsRaw, 1);
  return Number(Math.min(100, Math.max(0, weighted * 100)).toFixed(dec));
}

export function costSpikeSigmaOpenUI(
  observedUsdRaw: unknown,
  baselineUsdRaw: unknown,
  stdDevUsdRaw?: unknown,
  decimalsRaw?: unknown,
): number {
  const observed = toFiniteNumber(observedUsdRaw);
  const baseline = toFiniteNumber(baselineUsdRaw);
  if (!Number.isFinite(observed) || !Number.isFinite(baseline) || observed <= baseline) return 0;
  const fallbackStd = Math.max(1, Math.abs(baseline) * 0.15);
  const rawStd = stdDevUsdRaw === undefined ? fallbackStd : toFiniteNumber(stdDevUsdRaw);
  const safeStd = Number.isFinite(rawStd) && rawStd > 0 ? rawStd : fallbackStd;
  const dec = clampDecimals(decimalsRaw, 2);
  return Number(((observed - baseline) / safeStd).toFixed(dec));
}

export function cidrHostCapacityOpenUI(cidrOrPrefixRaw: unknown): number {
  let prefix: number | null = null;
  if (typeof cidrOrPrefixRaw === 'number' && Number.isFinite(cidrOrPrefixRaw)) {
    prefix = Math.trunc(cidrOrPrefixRaw);
  } else if (typeof cidrOrPrefixRaw === 'string') {
    const trimmed = cidrOrPrefixRaw.trim();
    const slashIdx = trimmed.indexOf('/');
    const prefixText = slashIdx >= 0 ? trimmed.slice(slashIdx + 1) : trimmed;
    if (/^\d{1,2}$/u.test(prefixText)) {
      prefix = Number(prefixText);
    }
  }
  if (prefix === null || prefix < 0 || prefix > 32) return 0;
  if (prefix === 32) return 1;
  if (prefix === 31) return 2;
  return Math.max(0, 2 ** (32 - prefix) - 2);
}

export function durationHumanizeOpenUI(msRaw: unknown): string {
  const num = toFiniteNumber(msRaw);
  if (!Number.isFinite(num) || num <= 0) return '0ms';
  const rounded = Math.round(num);
  if (rounded < 1000) return `${rounded}ms`;
  const units: ReadonlyArray<readonly [string, number]> = [
    ['d', 86_400_000],
    ['h', 3_600_000],
    ['m', 60_000],
    ['s', 1_000],
  ];
  let rem = rounded;
  const parts: string[] = [];
  for (const [label, size] of units) {
    if (rem >= size) {
      const q = Math.floor(rem / size);
      rem -= q * size;
      parts.push(`${q}${label}`);
    }
  }
  if (rem > 0 && parts.length < 2) {
    parts.push(`${rem}ms`);
  }
  return parts.join(' ');
}

export function groupIqrOpenUI(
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
    const vals = (buckets[key] ?? []).slice().sort((a, b) => a - b);
    if (vals.length <= 1) {
      output[key] = 0;
      continue;
    }
    const q1 = linearQuantile(vals, 0.25);
    const q3 = linearQuantile(vals, 0.75);
    output[key] = Number(Math.max(0, q3 - q1).toFixed(dec));
  }
  return output;
}

export function pareto80CountOpenUI(
  rowsInput: JsonValue | undefined,
  valueFieldRaw?: unknown,
  ratioThresholdRaw?: unknown,
): number {
  if (!Array.isArray(rowsInput) || rowsInput.length === 0) return 0;
  const field = typeof valueFieldRaw === 'string' ? valueFieldRaw.trim() : '';
  if (field && FORBIDDEN_KEYS.has(field)) return 0;
  const rawThresh = ratioThresholdRaw === undefined ? 0.8 : toFiniteNumber(ratioThresholdRaw);
  const ratioThreshold =
    Number.isFinite(rawThresh) && rawThresh > 0 && rawThresh <= 1 ? rawThresh : 0.8;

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
  const target = total * ratioThreshold;
  let running = 0;
  let count = 0;
  for (const v of values) {
    running += v;
    count += 1;
    if (running + 1e-9 >= target) break;
  }
  return count;
}

export const BUILTIN_COST_ZT_SUNSET_CDC_STDLIB_FUNCTIONS: readonly CustomOpenUIFunctionSpec[] = [
  defineOpenUIFunction({
    name: '@WalSlotRiskVerdict',
    description:
      'Classifies PostgreSQL CDC logical replication slot WAL retention into HEALTHY | WAL_WATCH | INACTIVE_RETAINING | DISK_EXHAUSTION_RISK: @WalSlotRiskVerdict(retainedWalMb, maxSafeWalMb, active?, warnRatio?).',
    fn: (args) => walSlotRiskVerdictOpenUI(args[0], args[1], args[2], args[3]),
  }),
  defineOpenUIFunction({
    name: '@SunsetUrgencyBand',
    description:
      'Classifies RFC 8594 API deprecation countdown & caller load into MIGRATED_READY | PLANNED | IMMINENT | OVERDUE: @SunsetUrgencyBand(daysUntilSunset, activeCallers?, imminentDays?).',
    fn: (args) => sunsetUrgencyBandOpenUI(args[0], args[1], args[2]),
  }),
  defineOpenUIFunction({
    name: '@ZeroTrustScorePct',
    description:
      'Computes weighted Zero-Trust endpoint posture score percentage [0..100] across mTLS, full-disk encryption, and EDR health: @ZeroTrustScorePct(mtlsBound, diskEncrypted, edrHealthy, totalEndpoints, decimals?).',
    fn: (args) => zeroTrustScorePctOpenUI(args[0], args[1], args[2], args[3], args[4]),
  }),
  defineOpenUIFunction({
    name: '@CostSpikeSigma',
    description:
      'Computes positive Z-score sigma deviation for FinOps daily spend anomalies: @CostSpikeSigma(observedUsd, baselineUsd, stdDevUsd?, decimals?).',
    fn: (args) => costSpikeSigmaOpenUI(args[0], args[1], args[2], args[3]),
  }),
  defineOpenUIFunction({
    name: '@CidrHostCapacity',
    description:
      'Computes usable IPv4 host address count for an IPv4 CIDR block or /0..32 prefix length (RFC 3021 /31=2, /32=1): @CidrHostCapacity(cidrOrPrefix).',
    fn: (args) => cidrHostCapacityOpenUI(args[0]),
  }),
  defineOpenUIFunction({
    name: '@DurationHumanize',
    description:
      'Formats milliseconds into canonical compact compound duration strings (e.g. 90000 -> "1m 30s"): @DurationHumanize(ms).',
    fn: (args) => durationHumanizeOpenUI(args[0]),
  }),
  defineOpenUIFunction({
    name: '@GroupIqr',
    description:
      'Computes prototype-safe grouped interquartile range (Q3 - Q1) across records: @GroupIqr(rows, groupField, valueField, decimals?).',
    fn: (args) => groupIqrOpenUI(args[0], args[1], args[2], args[3]),
  }),
  defineOpenUIFunction({
    name: '@Pareto80Count',
    description:
      'Computes prototype-safe minimum count of top contributors accounting for >= 80% (or custom threshold) of positive volume: @Pareto80Count(rows, valueField?, ratioThreshold?).',
    fn: (args) => pareto80CountOpenUI(args[0], args[1], args[2]),
  }),
];
