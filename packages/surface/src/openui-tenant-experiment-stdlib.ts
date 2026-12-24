/**
 * Horizon-35: Zero-Eval OpenUI A/B Relative Lift, Statistical Confidence Band, RPO Recovery Posture,
 * DNS TTL Humanizer, Storage Footprint Formatter, Prototype-Safe Group Median, Rolling Step Delta & Quantile Winsorizer Stdlib
 * (`@LiftPercent`, `@ConfidenceBand`, `@RpoStatus`, `@TtlHumanize`, `@FormatStorageGb`, `@GroupMedian`, `@RollingDelta`, `@Winsorize`)
 * — reaching 149 built-in extended zero-eval stdlib functions!
 */

import { defineOpenUIFunction, type CustomOpenUIFunctionSpec } from './openui-lang-v1.js';
import type { JsonObject, JsonValue } from './types.js';

const FORBIDDEN_KEYS = new Set(['__proto__', 'prototype', 'constructor']);

export function liftPercentOpenUI(
  treatmentRaw: unknown,
  controlRaw: unknown,
  decimalsRaw?: unknown,
): number {
  const treatment =
    typeof treatmentRaw === 'number' && Number.isFinite(treatmentRaw)
      ? treatmentRaw
      : Number(treatmentRaw);
  const control =
    typeof controlRaw === 'number' && Number.isFinite(controlRaw) ? controlRaw : Number(controlRaw);
  if (!Number.isFinite(treatment) || !Number.isFinite(control) || control === 0) return 0;
  const dec =
    typeof decimalsRaw === 'number' && Number.isFinite(decimalsRaw)
      ? Math.max(0, Math.min(6, Math.trunc(decimalsRaw)))
      : 2;
  return Number((((treatment - control) / Math.abs(control)) * 100).toFixed(dec));
}

export function confidenceBandOpenUI(pValueRaw: unknown): string {
  const p =
    typeof pValueRaw === 'number' && Number.isFinite(pValueRaw) ? pValueRaw : Number(pValueRaw);
  if (!Number.isFinite(p) || p < 0 || p > 1) return 'unknown';
  if (p < 0.01) return 'p99-strong';
  if (p < 0.05) return 'p95-significant';
  if (p < 0.1) return 'p90-directional';
  return 'inconclusive';
}

export function rpoStatusOpenUI(rpoMinutesRaw: unknown, targetMinutesRaw?: unknown): string {
  const rpo =
    typeof rpoMinutesRaw === 'number' && Number.isFinite(rpoMinutesRaw)
      ? rpoMinutesRaw
      : Number(rpoMinutesRaw);
  if (!Number.isFinite(rpo) || rpo < 0) return 'unknown';
  const target =
    typeof targetMinutesRaw === 'number' && Number.isFinite(targetMinutesRaw)
      ? Math.max(1, targetMinutesRaw)
      : 15;
  if (rpo <= target) return 'within-sla';
  if (rpo <= target * 2) return 'at-risk';
  return 'breached';
}

export function ttlHumanizeOpenUI(secondsRaw: unknown): string {
  const sec =
    typeof secondsRaw === 'number' && Number.isFinite(secondsRaw)
      ? Math.trunc(secondsRaw)
      : Math.trunc(Number(secondsRaw));
  if (!Number.isFinite(sec) || sec <= 0) return '0s';
  if (sec % 86400 === 0) return `${sec / 86400}d`;
  if (sec % 3600 === 0) return `${sec / 3600}h`;
  if (sec % 60 === 0) return `${sec / 60}m`;
  if (sec >= 86400) return `${(sec / 86400).toFixed(1)}d`;
  if (sec >= 3600) return `${(sec / 3600).toFixed(1)}h`;
  if (sec >= 60) return `${Math.floor(sec / 60)}m${sec % 60}s`;
  return `${sec}s`;
}

export function formatStorageGbOpenUI(gbRaw: unknown, decimalsRaw?: unknown): string {
  const gb = typeof gbRaw === 'number' && Number.isFinite(gbRaw) ? gbRaw : Number(gbRaw);
  if (!Number.isFinite(gb) || gb < 0) return '0 GB';
  const dec =
    typeof decimalsRaw === 'number' && Number.isFinite(decimalsRaw)
      ? Math.max(0, Math.min(4, Math.trunc(decimalsRaw)))
      : 2;
  if (gb >= 1024) {
    return `${(gb / 1024).toFixed(dec)} TB`;
  }
  if (gb > 0 && gb < 1) {
    return `${Math.round(gb * 1024)} MB`;
  }
  return `${gb.toFixed(dec)} GB`;
}

export function groupMedianOpenUI(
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

  const buckets = new Map<string, number[]>();
  for (const row of rowsInput) {
    if (!row || typeof row !== 'object' || Array.isArray(row)) continue;
    const rec = row as Record<string, JsonValue>;
    const groupKey = String(rec[groupField] ?? '').trim();
    if (!groupKey || FORBIDDEN_KEYS.has(groupKey)) continue;
    const rawVal = rec[valueField];
    const num = typeof rawVal === 'number' && Number.isFinite(rawVal) ? rawVal : Number(rawVal);
    if (!Number.isFinite(num)) continue;
    const existing = buckets.get(groupKey);
    if (existing) existing.push(num);
    else buckets.set(groupKey, [num]);
  }

  const out: Record<string, JsonValue> = {};
  for (const [k, vals] of buckets.entries()) {
    const sorted = [...vals].sort((a, b) => a - b);
    const mid = Math.floor(sorted.length / 2);
    const med =
      sorted.length % 2 === 1
        ? (sorted[mid] ?? 0)
        : ((sorted[mid - 1] ?? 0) + (sorted[mid] ?? 0)) / 2;
    out[k] = Number(med.toFixed(dec));
  }
  return out;
}

export function rollingDeltaOpenUI(
  rowsInput: JsonValue | undefined,
  fieldRaw?: unknown,
  decimalsRaw?: unknown,
): number[] {
  if (!Array.isArray(rowsInput) || rowsInput.length <= 1) return [];
  const field = typeof fieldRaw === 'string' && fieldRaw.trim() ? fieldRaw.trim() : '';
  if (field && FORBIDDEN_KEYS.has(field)) return [];
  const dec =
    typeof decimalsRaw === 'number' && Number.isFinite(decimalsRaw)
      ? Math.max(0, Math.min(6, Math.trunc(decimalsRaw)))
      : 2;

  const nums: number[] = [];
  for (const item of rowsInput) {
    const raw =
      field && item && typeof item === 'object' && !Array.isArray(item)
        ? (item as Record<string, JsonValue>)[field]
        : item;
    const num = typeof raw === 'number' && Number.isFinite(raw) ? raw : Number(raw);
    if (Number.isFinite(num)) nums.push(num);
  }
  if (nums.length <= 1) return [];
  const deltas: number[] = [];
  for (let i = 1; i < nums.length; i += 1) {
    deltas.push(Number(((nums[i] ?? 0) - (nums[i - 1] ?? 0)).toFixed(dec)));
  }
  return deltas;
}

export function winsorizeOpenUI(
  rowsInput: JsonValue | undefined,
  lowerQuantileRaw?: unknown,
  upperQuantileRaw?: unknown,
  fieldRaw?: unknown,
): number[] {
  if (!Array.isArray(rowsInput) || rowsInput.length === 0) return [];
  const field = typeof fieldRaw === 'string' && fieldRaw.trim() ? fieldRaw.trim() : '';
  if (field && FORBIDDEN_KEYS.has(field)) return [];

  const qLow =
    typeof lowerQuantileRaw === 'number' && Number.isFinite(lowerQuantileRaw)
      ? Math.max(0, Math.min(0.49, lowerQuantileRaw))
      : 0.05;
  const qHigh =
    typeof upperQuantileRaw === 'number' && Number.isFinite(upperQuantileRaw)
      ? Math.max(0.51, Math.min(1, upperQuantileRaw))
      : 0.95;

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
  const sorted = [...nums].sort((a, b) => a - b);
  const rawLowIdx = Math.min(sorted.length - 1, Math.max(0, Math.ceil(qLow * (sorted.length - 1))));
  const rawHighIdx = Math.min(
    sorted.length - 1,
    Math.max(0, Math.floor(qHigh * (sorted.length - 1))),
  );
  const lowIdx = Math.min(rawLowIdx, rawHighIdx);
  const highIdx = Math.max(rawLowIdx, rawHighIdx);
  const lo = sorted[lowIdx] ?? sorted[0] ?? 0;
  const hi = sorted[highIdx] ?? sorted[sorted.length - 1] ?? 0;
  return nums.map((v) => Math.min(hi, Math.max(lo, v)));
}

export const BUILTIN_TENANT_EXPERIMENT_STDLIB_FUNCTIONS: readonly CustomOpenUIFunctionSpec[] = [
  defineOpenUIFunction({
    name: '@LiftPercent',
    description:
      'Computes relative percentage lift between treatment and control metrics: @LiftPercent(treatment, control, decimals?).',
    fn: (args) => liftPercentOpenUI(args[0], args[1], args[2]),
  }),
  defineOpenUIFunction({
    name: '@ConfidenceBand',
    description:
      'Classifies statistical p-value [0, 1] into p99-strong | p95-significant | p90-directional | inconclusive: @ConfidenceBand(pValue).',
    fn: (args) => confidenceBandOpenUI(args[0]),
  }),
  defineOpenUIFunction({
    name: '@RpoStatus',
    description:
      'Evaluates backup RPO lag minutes against target SLA into within-sla | at-risk | breached: @RpoStatus(rpoMinutes, targetMinutes?).',
    fn: (args) => rpoStatusOpenUI(args[0], args[1]),
  }),
  defineOpenUIFunction({
    name: '@TtlHumanize',
    description:
      'Formats DNS or cache TTL seconds into compact human duration (e.g. 300 -> 5m, 86400 -> 1d): @TtlHumanize(seconds).',
    fn: (args) => ttlHumanizeOpenUI(args[0]),
  }),
  defineOpenUIFunction({
    name: '@FormatStorageGb',
    description:
      'Formats storage volume in GB with automatic MB / GB / TB scaling: @FormatStorageGb(gb, decimals?).',
    fn: (args) => formatStorageGbOpenUI(args[0], args[1]),
  }),
  defineOpenUIFunction({
    name: '@GroupMedian',
    description:
      'Computes prototype-safe statistical median per group key: @GroupMedian(rows, groupField, valueField, decimals?).',
    fn: (args) => groupMedianOpenUI(args[0], args[1], args[2], args[3]),
  }),
  defineOpenUIFunction({
    name: '@RollingDelta',
    description:
      'Computes step-by-step first differences (x[i] - x[i-1]) across numeric array or object field series: @RollingDelta(rows, field?, decimals?).',
    fn: (args) => rollingDeltaOpenUI(args[0], args[1], args[2]),
  }),
  defineOpenUIFunction({
    name: '@Winsorize',
    description:
      'Clips extreme tails of numeric array or object field series to empirical lower/upper quantiles: @Winsorize(rows, lowerQ?, upperQ?, field?).',
    fn: (args) => winsorizeOpenUI(args[0], args[1], args[2], args[3]),
  }),
];
