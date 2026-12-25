/**
 * Horizon-40: Zero-Eval OpenUI DORA Four-Key Performance Tier Classifier, GPU HBM VRAM Headroom %,
 * Edge WAF Block Rate %, GPU Compute-vs-Memory Efficiency Score, Release Change-Failure Gate Status,
 * Compact Duration Hours Formatter, Prototype-Safe Group Ratio % & Population Z-Score Series Normalizer
 * (`@DoraTier`, `@VramHeadroomPct`, `@WafBlockRatePct`, `@GpuEfficiencyScore`, `@ChangeFailureStatus`,
 * `@FormatDurationHours`, `@GroupRatio`, `@ZScoreNormalize`).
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

export function doraTierOpenUI(
  deployPerDayRaw: unknown,
  leadHoursRaw: unknown,
  cfrPctRaw: unknown,
  mttrHoursRaw: unknown,
): string {
  const deploy = toFiniteNumber(deployPerDayRaw);
  const lead = toFiniteNumber(leadHoursRaw);
  const cfr = toFiniteNumber(cfrPctRaw);
  const mttr = toFiniteNumber(mttrHoursRaw);
  if (
    !Number.isFinite(deploy) ||
    !Number.isFinite(lead) ||
    !Number.isFinite(cfr) ||
    !Number.isFinite(mttr)
  ) {
    return 'LOW';
  }
  if (deploy >= 1.0 && lead <= 24 && cfr <= 5 && mttr <= 1) return 'ELITE';
  if (deploy >= 0.14 && lead <= 168 && cfr <= 15 && mttr <= 24) return 'HIGH';
  if (deploy >= 0.03 && lead <= 720 && cfr <= 30 && mttr <= 168) return 'MEDIUM';
  return 'LOW';
}

export function vramHeadroomPctOpenUI(
  usedGbRaw: unknown,
  totalGbRaw: unknown,
  decimalsRaw?: unknown,
): number {
  const used = toFiniteNumber(usedGbRaw);
  const total = toFiniteNumber(totalGbRaw);
  if (!Number.isFinite(used) || !Number.isFinite(total) || total <= 0) return 0;
  const dec = clampDecimals(decimalsRaw, 1);
  const clampedUsed = Math.min(total, Math.max(0, used));
  return Number((((total - clampedUsed) / total) * 100).toFixed(dec));
}

export function wafBlockRatePctOpenUI(
  blockedRaw: unknown,
  totalMatchedRaw: unknown,
  decimalsRaw?: unknown,
): number {
  const blocked = toFiniteNumber(blockedRaw);
  const total = toFiniteNumber(totalMatchedRaw);
  if (!Number.isFinite(blocked) || !Number.isFinite(total) || total <= 0 || blocked <= 0) return 0;
  const dec = clampDecimals(decimalsRaw, 2);
  return Number((Math.min(100, (blocked / total) * 100)).toFixed(dec));
}

export function gpuEfficiencyScoreOpenUI(
  smUtilPctRaw: unknown,
  vramUtilPctRaw: unknown,
  decimalsRaw?: unknown,
): number {
  const sm = Math.min(100, Math.max(0, toFiniteNumber(smUtilPctRaw)));
  const vram = Math.min(100, Math.max(0, toFiniteNumber(vramUtilPctRaw)));
  if (!Number.isFinite(sm) || !Number.isFinite(vram) || (sm <= 0 && vram <= 0)) return 0;
  const dec = clampDecimals(decimalsRaw, 1);
  const weighted = sm * 0.65 + vram * 0.35;
  return Number(Math.min(100, Math.max(0, weighted)).toFixed(dec));
}

export function changeFailureStatusOpenUI(cfrPctRaw: unknown, maxThresholdRaw?: unknown): string {
  const cfr = toFiniteNumber(cfrPctRaw);
  const threshold = maxThresholdRaw === undefined ? 10 : toFiniteNumber(maxThresholdRaw);
  if (!Number.isFinite(cfr) || cfr < 0 || !Number.isFinite(threshold) || threshold <= 0) {
    return 'FREEZE';
  }
  if (cfr > threshold) return 'FREEZE';
  if (cfr > threshold * 0.5) return 'WATCH';
  return 'HEALTHY';
}

export function formatDurationHoursOpenUI(hoursRaw: unknown, decimalsRaw?: unknown): string {
  const hours = toFiniteNumber(hoursRaw);
  if (!Number.isFinite(hours) || hours <= 0) return '0m';
  if (hours < 1) {
    return `${Math.max(1, Math.round(hours * 60))}m`;
  }
  if (hours < 24) {
    const dec = clampDecimals(decimalsRaw, 1);
    return `${Number(hours.toFixed(dec))}h`;
  }
  const days = Math.floor(hours / 24);
  const remHours = Math.round(hours - days * 24);
  return remHours > 0 ? `${days}d ${remHours}h` : `${days}d`;
}

export function groupRatioOpenUI(
  rowsInput: JsonValue | undefined,
  groupFieldRaw: unknown,
  numeratorFieldRaw: unknown,
  denominatorFieldRaw: unknown,
  decimalsRaw?: unknown,
): JsonObject {
  const numMap: Record<string, number> = Object.create(null) as Record<string, number>;
  const denMap: Record<string, number> = Object.create(null) as Record<string, number>;
  const output: Record<string, JsonValue> = {};
  if (!Array.isArray(rowsInput) || rowsInput.length === 0) return output;

  const groupField = typeof groupFieldRaw === 'string' ? groupFieldRaw.trim() : '';
  const numField = typeof numeratorFieldRaw === 'string' ? numeratorFieldRaw.trim() : '';
  const denField = typeof denominatorFieldRaw === 'string' ? denominatorFieldRaw.trim() : '';
  if (
    !groupField ||
    !numField ||
    !denField ||
    FORBIDDEN_KEYS.has(groupField) ||
    FORBIDDEN_KEYS.has(numField) ||
    FORBIDDEN_KEYS.has(denField)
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
    const numVal = toFiniteNumber(rec[numField]);
    const denVal = toFiniteNumber(rec[denField]);
    if (!Number.isFinite(numVal) || !Number.isFinite(denVal) || denVal < 0) continue;
    numMap[key] = (numMap[key] ?? 0) + Math.max(0, numVal);
    denMap[key] = (denMap[key] ?? 0) + denVal;
  }

  for (const key of Object.keys(denMap)) {
    const den = denMap[key] ?? 0;
    const num = numMap[key] ?? 0;
    output[key] = den > 0 ? Number(((num / den) * 100).toFixed(dec)) : 0;
  }
  return output;
}

export function zScoreNormalizeOpenUI(
  rowsInput: JsonValue | undefined,
  fieldRaw?: unknown,
  decimalsRaw?: unknown,
): JsonValue[] {
  if (!Array.isArray(rowsInput) || rowsInput.length === 0) return [];
  const field = typeof fieldRaw === 'string' ? fieldRaw.trim() : '';
  if (field && FORBIDDEN_KEYS.has(field)) return [];
  const dec = clampDecimals(decimalsRaw, 3);

  const values: number[] = [];
  for (const item of rowsInput) {
    const raw =
      field && item && typeof item === 'object' && !Array.isArray(item)
        ? (item as Record<string, JsonValue>)[field]
        : item;
    const num = toFiniteNumber(raw);
    if (Number.isFinite(num)) values.push(num);
  }
  if (values.length === 0) return [];

  const mean = values.reduce((acc, v) => acc + v, 0) / values.length;
  const variance = values.reduce((acc, v) => acc + (v - mean) ** 2, 0) / values.length;
  const std = Math.sqrt(variance);
  if (std <= 1e-12) {
    return values.map(() => 0);
  }
  return values.map((v) => Number(((v - mean) / std).toFixed(dec)));
}

export const BUILTIN_DORA_GPU_WAF_STDLIB_FUNCTIONS: readonly CustomOpenUIFunctionSpec[] = [
  defineOpenUIFunction({
    name: '@DoraTier',
    description:
      'Classifies DORA four-key delivery metrics into ELITE | HIGH | MEDIUM | LOW: @DoraTier(deployPerDay, leadHours, cfrPct, mttrHours).',
    fn: (args) => doraTierOpenUI(args[0], args[1], args[2], args[3]),
  }),
  defineOpenUIFunction({
    name: '@VramHeadroomPct',
    description:
      'Computes remaining GPU HBM VRAM headroom percentage [0..100]: @VramHeadroomPct(usedGb, totalGb, decimals?).',
    fn: (args) => vramHeadroomPctOpenUI(args[0], args[1], args[2]),
  }),
  defineOpenUIFunction({
    name: '@WafBlockRatePct',
    description:
      'Computes edge WAF / L7 threat mitigation block rate percentage [0..100]: @WafBlockRatePct(blocked, totalMatched, decimals?).',
    fn: (args) => wafBlockRatePctOpenUI(args[0], args[1], args[2]),
  }),
  defineOpenUIFunction({
    name: '@GpuEfficiencyScore',
    description:
      'Computes weighted GPU SM compute & HBM memory utilization efficiency score [0..100]: @GpuEfficiencyScore(smUtilPct, vramUtilPct, decimals?).',
    fn: (args) => gpuEfficiencyScoreOpenUI(args[0], args[1], args[2]),
  }),
  defineOpenUIFunction({
    name: '@ChangeFailureStatus',
    description:
      'Classifies deployment change-failure rate posture into HEALTHY | WATCH | FREEZE: @ChangeFailureStatus(cfrPct, maxThresholdPct?).',
    fn: (args) => changeFailureStatusOpenUI(args[0], args[1]),
  }),
  defineOpenUIFunction({
    name: '@FormatDurationHours',
    description:
      'Humanizes fractional hours into compact duration labels (45m, 6.5h, 3d 12h): @FormatDurationHours(hours, decimals?).',
    fn: (args) => formatDurationHoursOpenUI(args[0], args[1]),
  }),
  defineOpenUIFunction({
    name: '@GroupRatio',
    description:
      'Computes prototype-safe per-group percentage ratio (sum(numerator)/sum(denominator)*100) across object rows: @GroupRatio(rows, groupField, numeratorField, denominatorField, decimals?).',
    fn: (args) => groupRatioOpenUI(args[0], args[1], args[2], args[3], args[4]),
  }),
  defineOpenUIFunction({
    name: '@ZScoreNormalize',
    description:
      'Computes zero-eval population z-score standardized series [(x - mean)/std]: @ZScoreNormalize(rows, field?, decimals?).',
    fn: (args) => zScoreNormalizeOpenUI(args[0], args[1], args[2]),
  }),
];
