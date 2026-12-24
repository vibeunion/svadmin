/**
 * Horizon-36: Zero-Eval OpenUI Connection Pool Saturation, Replication Lag Severity,
 * FinOps Spend Variance %, WAL Backlog Formatter, Apdex Satisfaction Score,
 * Prototype-Safe Group Count, Per-Minute Throughput Rate & Bounded Min-Max Normalizer Stdlib
 * (`@PoolSaturation`, `@LagSeverity`, `@SpendVariancePct`, `@FormatWalLag`, `@ApdexScore`, `@GroupCount`, `@RatePerMinute`, `@MinMaxNormalize`)
 * — reaching 157 built-in extended zero-eval stdlib functions!
 */

import { defineOpenUIFunction, type CustomOpenUIFunctionSpec } from './openui-lang-v1.js';
import type { JsonObject, JsonValue } from './types.js';

const FORBIDDEN_KEYS = new Set(['__proto__', 'prototype', 'constructor']);

export function poolSaturationOpenUI(
  activeRaw: unknown,
  maxRaw: unknown,
  waitingRaw?: unknown,
): string {
  const active =
    typeof activeRaw === 'number' && Number.isFinite(activeRaw) ? activeRaw : Number(activeRaw);
  const max = typeof maxRaw === 'number' && Number.isFinite(maxRaw) ? maxRaw : Number(maxRaw);
  const waiting =
    typeof waitingRaw === 'number' && Number.isFinite(waitingRaw)
      ? waitingRaw
      : waitingRaw === undefined
        ? 0
        : Number(waitingRaw);
  if (!Number.isFinite(active) || !Number.isFinite(max) || max <= 0 || active < 0) {
    return 'unknown';
  }
  const pct = (active / max) * 100;
  if (pct >= 95 || (Number.isFinite(waiting) && waiting > 5)) return 'exhausted';
  if (pct >= 85 || (Number.isFinite(waiting) && waiting > 0)) return 'saturated';
  if (pct >= 70) return 'elevated';
  return 'nominal';
}

export function lagSeverityOpenUI(
  lagMsRaw: unknown,
  warnMsRaw?: unknown,
  critMsRaw?: unknown,
): string {
  const lag =
    typeof lagMsRaw === 'number' && Number.isFinite(lagMsRaw) ? lagMsRaw : Number(lagMsRaw);
  if (!Number.isFinite(lag) || lag < 0) return 'unknown';
  const warnMs =
    typeof warnMsRaw === 'number' && Number.isFinite(warnMsRaw) ? Math.max(1, warnMsRaw) : 250;
  const critMs =
    typeof critMsRaw === 'number' && Number.isFinite(critMsRaw)
      ? Math.max(warnMs, critMsRaw)
      : 1000;
  if (lag >= critMs) return 'critical';
  if (lag >= warnMs) return 'warning';
  return 'healthy';
}

export function spendVariancePctOpenUI(
  actualRaw: unknown,
  expectedRaw: unknown,
  decimalsRaw?: unknown,
): number {
  const actual =
    typeof actualRaw === 'number' && Number.isFinite(actualRaw) ? actualRaw : Number(actualRaw);
  const expected =
    typeof expectedRaw === 'number' && Number.isFinite(expectedRaw)
      ? expectedRaw
      : Number(expectedRaw);
  if (!Number.isFinite(actual) || !Number.isFinite(expected) || expected <= 0) return 0;
  const dec =
    typeof decimalsRaw === 'number' && Number.isFinite(decimalsRaw)
      ? Math.max(0, Math.min(6, Math.trunc(decimalsRaw)))
      : 2;
  return Number((((actual - expected) / expected) * 100).toFixed(dec));
}

export function formatWalLagOpenUI(bytesRaw: unknown, decimalsRaw?: unknown): string {
  const bytes =
    typeof bytesRaw === 'number' && Number.isFinite(bytesRaw) ? bytesRaw : Number(bytesRaw);
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 B';
  const dec =
    typeof decimalsRaw === 'number' && Number.isFinite(decimalsRaw)
      ? Math.max(0, Math.min(4, Math.trunc(decimalsRaw)))
      : 1;
  if (bytes >= 1073741824) return `${(bytes / 1073741824).toFixed(dec)} GB`;
  if (bytes >= 1048576) return `${(bytes / 1048576).toFixed(dec)} MB`;
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(dec)} KB`;
  return `${Math.round(bytes)} B`;
}

export function apdexScoreOpenUI(
  satisfiedRaw: unknown,
  toleratingRaw: unknown,
  totalRaw: unknown,
  decimalsRaw?: unknown,
): number {
  const sat =
    typeof satisfiedRaw === 'number' && Number.isFinite(satisfiedRaw)
      ? Math.max(0, satisfiedRaw)
      : Math.max(0, Number(satisfiedRaw));
  const tol =
    typeof toleratingRaw === 'number' && Number.isFinite(toleratingRaw)
      ? Math.max(0, toleratingRaw)
      : Math.max(0, Number(toleratingRaw));
  const tot =
    typeof totalRaw === 'number' && Number.isFinite(totalRaw) ? totalRaw : Number(totalRaw);
  if (!Number.isFinite(sat) || !Number.isFinite(tol) || !Number.isFinite(tot) || tot <= 0) {
    return 0;
  }
  const dec =
    typeof decimalsRaw === 'number' && Number.isFinite(decimalsRaw)
      ? Math.max(0, Math.min(4, Math.trunc(decimalsRaw)))
      : 3;
  const raw = Math.min(1, Math.max(0, (sat + tol / 2) / tot));
  return Number(raw.toFixed(dec));
}

export function groupCountOpenUI(
  rowsInput: JsonValue | undefined,
  groupFieldRaw: unknown,
): JsonObject {
  if (!Array.isArray(rowsInput) || rowsInput.length === 0) return {};
  const groupField = typeof groupFieldRaw === 'string' ? groupFieldRaw.trim() : '';
  if (!groupField || FORBIDDEN_KEYS.has(groupField)) return {};

  const counts = new Map<string, number>();
  for (const row of rowsInput) {
    if (!row || typeof row !== 'object' || Array.isArray(row)) continue;
    const rec = row as Record<string, JsonValue>;
    const key = String(rec[groupField] ?? '').trim();
    if (!key || FORBIDDEN_KEYS.has(key)) continue;
    counts.set(key, (counts.get(key) ?? 0) + 1);
  }

  const out: Record<string, JsonValue> = {};
  for (const [k, v] of counts.entries()) {
    out[k] = v;
  }
  return out;
}

export function ratePerMinuteOpenUI(
  countRaw: unknown,
  elapsedSecondsRaw: unknown,
  decimalsRaw?: unknown,
): number {
  const count =
    typeof countRaw === 'number' && Number.isFinite(countRaw) ? countRaw : Number(countRaw);
  const sec =
    typeof elapsedSecondsRaw === 'number' && Number.isFinite(elapsedSecondsRaw)
      ? elapsedSecondsRaw
      : Number(elapsedSecondsRaw);
  if (!Number.isFinite(count) || !Number.isFinite(sec) || sec <= 0 || count < 0) return 0;
  const dec =
    typeof decimalsRaw === 'number' && Number.isFinite(decimalsRaw)
      ? Math.max(0, Math.min(6, Math.trunc(decimalsRaw)))
      : 2;
  return Number(((count / sec) * 60).toFixed(dec));
}

export function minMaxNormalizeOpenUI(
  rowsInput: JsonValue | undefined,
  fieldRaw?: unknown,
  decimalsRaw?: unknown,
): number[] {
  if (!Array.isArray(rowsInput) || rowsInput.length === 0) return [];
  const field = typeof fieldRaw === 'string' && fieldRaw.trim() ? fieldRaw.trim() : '';
  if (field && FORBIDDEN_KEYS.has(field)) return [];
  const dec =
    typeof decimalsRaw === 'number' && Number.isFinite(decimalsRaw)
      ? Math.max(0, Math.min(6, Math.trunc(decimalsRaw)))
      : 4;

  const nums: number[] = [];
  for (const item of rowsInput) {
    const raw =
      field && item && typeof item === 'object' && !Array.isArray(item)
        ? (item as Record<string, JsonValue>)[field]
        : item;
    const num = typeof raw === 'number' && Number.isFinite(raw) ? raw : Number(raw);
    if (Number.isFinite(num)) nums.push(num);
  }
  if (nums.length === 0) return [];
  let minVal = nums[0] ?? 0;
  let maxVal = nums[0] ?? 0;
  for (const n of nums) {
    if (n < minVal) minVal = n;
    if (n > maxVal) maxVal = n;
  }
  const span = maxVal - minVal;
  if (span === 0) return nums.map(() => 0);
  return nums.map((n) => Number(((n - minVal) / span).toFixed(dec)));
}

export const BUILTIN_POOL_REPLICA_FINOPS_STDLIB_FUNCTIONS: readonly CustomOpenUIFunctionSpec[] = [
  defineOpenUIFunction({
    name: '@PoolSaturation',
    description:
      'Classifies DB/cache connection pool pressure into nominal | elevated | saturated | exhausted: @PoolSaturation(active, max, waiting?).',
    fn: (args) => poolSaturationOpenUI(args[0], args[1], args[2]),
  }),
  defineOpenUIFunction({
    name: '@LagSeverity',
    description:
      'Classifies database or stream replication lag (ms) into healthy | warning | critical: @LagSeverity(lagMs, warnMs?, critMs?).',
    fn: (args) => lagSeverityOpenUI(args[0], args[1], args[2]),
  }),
  defineOpenUIFunction({
    name: '@SpendVariancePct',
    description:
      'Computes signed FinOps spend variance percentage vs expected baseline: @SpendVariancePct(actual, expected, decimals?).',
    fn: (args) => spendVariancePctOpenUI(args[0], args[1], args[2]),
  }),
  defineOpenUIFunction({
    name: '@FormatWalLag',
    description:
      'Formats WAL byte backlog into compact B / KB / MB / GB units: @FormatWalLag(bytes, decimals?).',
    fn: (args) => formatWalLagOpenUI(args[0], args[1]),
  }),
  defineOpenUIFunction({
    name: '@ApdexScore',
    description:
      'Computes industry-standard Apdex score [0..1] from satisfied, tolerating, and total sample counts: @ApdexScore(satisfied, tolerating, total, decimals?).',
    fn: (args) => apdexScoreOpenUI(args[0], args[1], args[2], args[3]),
  }),
  defineOpenUIFunction({
    name: '@GroupCount',
    description:
      'Computes prototype-safe frequency map of row counts per group key: @GroupCount(rows, groupField).',
    fn: (args) => groupCountOpenUI(args[0], args[1]),
  }),
  defineOpenUIFunction({
    name: '@RatePerMinute',
    description:
      'Normalizes raw event count and elapsed seconds into requests/events per minute (RPM): @RatePerMinute(count, elapsedSeconds, decimals?).',
    fn: (args) => ratePerMinuteOpenUI(args[0], args[1], args[2]),
  }),
  defineOpenUIFunction({
    name: '@MinMaxNormalize',
    description:
      'Normalizes numeric array or object field series into [0..1] unit range: @MinMaxNormalize(rows, field?, decimals?).',
    fn: (args) => minMaxNormalizeOpenUI(args[0], args[1], args[2]),
  }),
];
