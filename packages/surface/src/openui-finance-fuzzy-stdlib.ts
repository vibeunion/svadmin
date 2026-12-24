/**
 * Horizon-28: Zero-Eval OpenUI Financial Valuation, Histogram/Pareto Distribution, Dense Ranking & Fuzzy Text Stdlib
 * (`@Npv`, `@Pmt`, `@Histogram`, `@Pareto`, `@RankBy`, `@EditDistance`, `@FuzzyRatio`, `@FormatSla`).
 */

import { defineOpenUIFunction, type CustomOpenUIFunctionSpec } from './openui-lang-v1.js';
import type { JsonObject, JsonValue } from './types.js';

const FORBIDDEN_KEYS = new Set(['__proto__', 'prototype', 'constructor']);
const MAX_FUZZY_LEN = 256;

function readSafeField(record: unknown, field: string): JsonValue | undefined {
  if (!field || FORBIDDEN_KEYS.has(field)) return undefined;
  if (!record || typeof record !== 'object' || Array.isArray(record)) return undefined;
  if (!Object.hasOwn(record, field)) return undefined;
  return (record as Record<string, JsonValue>)[field];
}

function toFiniteNumber(raw: unknown): number | null {
  if (typeof raw === 'number' && Number.isFinite(raw)) return raw;
  if (typeof raw === 'string' && raw.trim() !== '') {
    const parsed = Number(raw.trim().replace(/,/gu, ''));
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function clampDecimals(raw: unknown, fallback: number): number {
  const n = toFiniteNumber(raw);
  if (n === null) return fallback;
  return Math.max(0, Math.min(8, Math.trunc(n)));
}

export function npvOpenUICashflows(
  rateRaw: unknown,
  cashflowsInput: JsonValue | undefined,
  decimalsRaw?: unknown,
): number {
  const rate = toFiniteNumber(rateRaw) ?? 0;
  if (!Array.isArray(cashflowsInput) || cashflowsInput.length === 0) return 0;
  if (rate <= -1) return 0;
  let total = 0;
  for (let t = 0; t < cashflowsInput.length; t += 1) {
    const cf = toFiniteNumber(cashflowsInput[t]) ?? 0;
    total += cf / (1 + rate) ** t;
  }
  const rounded = Number(total.toFixed(clampDecimals(decimalsRaw, 2)));
  return Object.is(rounded, -0) ? 0 : rounded;
}

export function pmtOpenUIAmortization(
  periodRateRaw: unknown,
  periodsRaw: unknown,
  presentValueRaw: unknown,
  decimalsRaw?: unknown,
): number {
  const rate = toFiniteNumber(periodRateRaw) ?? 0;
  const nper = Math.trunc(toFiniteNumber(periodsRaw) ?? 0);
  const pv = toFiniteNumber(presentValueRaw) ?? 0;
  if (nper <= 0 || pv === 0) return 0;
  const dec = clampDecimals(decimalsRaw, 2);
  if (Math.abs(rate) < 1e-12) {
    return Number((pv / nper).toFixed(dec));
  }
  const factor = (1 + rate) ** nper;
  const denom = factor - 1;
  if (Math.abs(denom) < 1e-12) return 0;
  return Number(((pv * rate * factor) / denom).toFixed(dec));
}

export function histogramOpenUISeries(
  rowsInput: JsonValue | undefined,
  binsRaw?: unknown,
  field?: string,
): JsonObject[] {
  if (!Array.isArray(rowsInput) || rowsInput.length === 0) return [];
  if (field && FORBIDDEN_KEYS.has(field)) return [];
  const nums: number[] = [];
  for (const item of rowsInput) {
    const raw = field ? readSafeField(item, field) : item;
    const n = toFiniteNumber(raw);
    if (n !== null) nums.push(n);
  }
  if (nums.length === 0) return [];
  const binCount = Math.max(1, Math.min(20, Math.trunc(toFiniteNumber(binsRaw) ?? 5)));
  const minVal = Math.min(...nums);
  const maxVal = Math.max(...nums);
  if (minVal === maxVal) {
    return [{ min: minVal, max: maxVal, count: nums.length, percent: 100 }];
  }
  const width = (maxVal - minVal) / binCount;
  const counts = Array.from({ length: binCount }, () => 0);
  for (const n of nums) {
    const rawIdx = Math.floor((n - minVal) / width);
    const idx = Math.max(0, Math.min(binCount - 1, rawIdx));
    counts[idx] = (counts[idx] ?? 0) + 1;
  }
  return counts.map((count, idx) => ({
    min: Number((minVal + idx * width).toFixed(2)),
    max: Number((idx === binCount - 1 ? maxVal : minVal + (idx + 1) * width).toFixed(2)),
    count,
    percent: Number(((count / nums.length) * 100).toFixed(1)),
  }));
}

export function paretoOpenUIRows(
  rowsInput: JsonValue | undefined,
  labelField: string,
  valueField: string,
  decimalsRaw?: unknown,
): JsonObject[] {
  if (!Array.isArray(rowsInput) || rowsInput.length === 0 || !labelField || !valueField) return [];
  if (FORBIDDEN_KEYS.has(labelField) || FORBIDDEN_KEYS.has(valueField)) return [];
  const entries: Array<{ readonly label: string; readonly value: number }> = [];
  let sum = 0;
  for (const row of rowsInput) {
    const rawLbl = readSafeField(row, labelField);
    const val = toFiniteNumber(readSafeField(row, valueField));
    if (rawLbl === undefined || rawLbl === null || val === null || val < 0) continue;
    entries.push({ label: String(rawLbl), value: val });
    sum += val;
  }
  if (entries.length === 0 || sum <= 0) return [];
  const dec = clampDecimals(decimalsRaw, 1);
  entries.sort((a, b) => b.value - a.value);
  let cumulative = 0;
  return entries.map((entry) => {
    cumulative += entry.value;
    return {
      label: entry.label,
      value: entry.value,
      sharePct: Number(((entry.value / sum) * 100).toFixed(dec)),
      cumulativePct: Number(((cumulative / sum) * 100).toFixed(dec)),
    };
  });
}

export function rankByOpenUIRows(
  rowsInput: JsonValue | undefined,
  field: string,
  directionRaw?: unknown,
): JsonObject[] {
  if (!Array.isArray(rowsInput) || rowsInput.length === 0 || !field || FORBIDDEN_KEYS.has(field)) {
    return [];
  }
  const asc = typeof directionRaw === 'string' && directionRaw.trim().toLowerCase() === 'asc';
  const pairs: Array<{ readonly rec: JsonObject; readonly val: number }> = [];
  for (const item of rowsInput) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) continue;
    const val = toFiniteNumber(readSafeField(item, field));
    if (val === null) continue;
    const cleanCopy: Record<string, JsonValue> = {};
    for (const [k, v] of Object.entries(item as Record<string, JsonValue>)) {
      if (!FORBIDDEN_KEYS.has(k)) cleanCopy[k] = v;
    }
    pairs.push({ rec: cleanCopy, val });
  }
  pairs.sort((a, b) => (asc ? a.val - b.val : b.val - a.val));
  let currentRank = 1;
  return pairs.map((entry, idx) => {
    if (idx > 0 && entry.val !== pairs[idx - 1]?.val) {
      currentRank = idx + 1;
    }
    return { ...entry.rec, rank: currentRank };
  });
}

export function editDistanceOpenUIStrings(aRaw: unknown, bRaw: unknown): number {
  const a = String(aRaw ?? '').slice(0, MAX_FUZZY_LEN);
  const b = String(bRaw ?? '').slice(0, MAX_FUZZY_LEN);
  if (a === b) return 0;
  if (a.length === 0) return b.length;
  if (b.length === 0) return a.length;

  let prev = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i += 1) {
    const curr = [i];
    for (let j = 1; j <= b.length; j += 1) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      const ins = (curr[j - 1] ?? 0) + 1;
      const del = (prev[j] ?? 0) + 1;
      const sub = (prev[j - 1] ?? 0) + cost;
      curr[j] = Math.min(ins, del, sub);
    }
    prev = curr;
  }
  return prev[b.length] ?? 0;
}

export function fuzzyRatioOpenUIStrings(
  aRaw: unknown,
  bRaw: unknown,
  decimalsRaw?: unknown,
): number {
  const a = String(aRaw ?? '').trim().toLowerCase().slice(0, MAX_FUZZY_LEN);
  const b = String(bRaw ?? '').trim().toLowerCase().slice(0, MAX_FUZZY_LEN);
  if (a.length === 0 && b.length === 0) return 1;
  const maxLen = Math.max(a.length, b.length);
  if (maxLen === 0) return 1;
  const dist = editDistanceOpenUIStrings(a, b);
  return Number(Math.max(0, 1 - dist / maxLen).toFixed(clampDecimals(decimalsRaw, 4)));
}

export function formatSlaOpenUIMinutes(input: unknown): string {
  const n = toFiniteNumber(input);
  if (n === null) return '';
  const m = Math.trunc(n);
  const abs = Math.abs(m);
  const days = Math.floor(abs / 1440);
  const hours = Math.floor((abs % 1440) / 60);
  const mins = abs % 60;
  const parts: string[] = [];
  if (days > 0) parts.push(`${days}d`);
  if (hours > 0) parts.push(`${hours}h`);
  if (mins > 0 || parts.length === 0) parts.push(`${mins}m`);
  return m < 0 ? `-${parts.join(' ')} overdue` : parts.join(' ');
}

export const BUILTIN_FINANCE_FUZZY_STDLIB_FUNCTIONS: readonly CustomOpenUIFunctionSpec[] = [
  defineOpenUIFunction({
    name: '@Npv',
    description: 'Computes net present value of periodic cashflows at discount rate: @Npv(rate, cashflows, decimals?).',
    fn: (args) => npvOpenUICashflows(args[0], args[1], args[2]),
  }),
  defineOpenUIFunction({
    name: '@Pmt',
    description: 'Computes fixed periodic amortization payment: @Pmt(periodRate, periods, presentValue, decimals?).',
    fn: (args) => pmtOpenUIAmortization(args[0], args[1], args[2], args[3]),
  }),
  defineOpenUIFunction({
    name: '@Histogram',
    description: 'Buckets numeric values or record field into equal-width [{ min, max, count, percent }] bins: @Histogram(rows, bins?, field?).',
    fn: (args) =>
      histogramOpenUISeries(
        args[0],
        args[1],
        typeof args[2] === 'string' && args[2] ? args[2] : undefined,
      ),
  }),
  defineOpenUIFunction({
    name: '@Pareto',
    description: 'Computes sorted descending Pareto 80/20 [{ label, value, sharePct, cumulativePct }] breakdown: @Pareto(rows, labelField, valueField, decimals?).',
    fn: (args) =>
      paretoOpenUIRows(
        args[0],
        typeof args[1] === 'string' ? args[1] : '',
        typeof args[2] === 'string' ? args[2] : '',
        args[3],
      ),
  }),
  defineOpenUIFunction({
    name: '@RankBy',
    description: 'Sorts records by numeric field and attaches 1-based competition rank: @RankBy(rows, field, "desc"|"asc").',
    fn: (args) =>
      rankByOpenUIRows(
        args[0],
        typeof args[1] === 'string' ? args[1] : '',
        args[2],
      ),
  }),
  defineOpenUIFunction({
    name: '@EditDistance',
    description: 'Computes bounded Levenshtein edit distance between two strings: @EditDistance(a, b).',
    fn: (args) => editDistanceOpenUIStrings(args[0], args[1]),
  }),
  defineOpenUIFunction({
    name: '@FuzzyRatio',
    description: 'Computes normalized [0..1] case-insensitive Levenshtein similarity score: @FuzzyRatio(a, b, decimals?).',
    fn: (args) => fuzzyRatioOpenUIStrings(args[0], args[1], args[2]),
  }),
  defineOpenUIFunction({
    name: '@FormatSla',
    description: 'Formats remaining/overdue minutes into compact SLA window string (e.g. "2h 15m", "-18m overdue"): @FormatSla(minutes).',
    fn: (args) => formatSlaOpenUIMinutes(args[0]),
  }),
];
