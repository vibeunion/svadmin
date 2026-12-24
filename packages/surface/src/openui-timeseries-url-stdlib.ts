/**
 * Horizon-27: Zero-Eval OpenUI Timeseries Smoothing, Statistical Correlation, Vector Similarity & URL/Title Stdlib
 * (`@Ema`, `@Outliers`, `@Correlation`, `@CosineSim`, `@GroupCountPct`, `@ExtractDomain`, `@FormatOrdinal`, `@TitleCase`).
 */

import { defineOpenUIFunction, type CustomOpenUIFunctionSpec } from './openui-lang-v1.js';
import type { JsonObject, JsonValue } from './types.js';

const FORBIDDEN_KEYS = new Set(['__proto__', 'prototype', 'constructor']);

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

export function emaOpenUISeries(
  rows: JsonValue | undefined,
  alphaRaw?: unknown,
  field?: string,
): number[] {
  if (!Array.isArray(rows) || rows.length === 0) return [];
  const rawAlpha = toFiniteNumber(alphaRaw);
  const alpha = rawAlpha === null ? 0.3 : Math.max(0.01, Math.min(1, rawAlpha));
  const nums: number[] = [];
  for (const item of rows) {
    const raw = field ? readSafeField(item, field) : item;
    const n = toFiniteNumber(raw);
    if (n !== null) nums.push(n);
  }
  if (nums.length === 0) return [];
  const out: number[] = [];
  let prev = nums[0] ?? 0;
  out.push(Number(prev.toFixed(4)));
  for (let i = 1; i < nums.length; i += 1) {
    const cur = nums[i] ?? prev;
    prev = alpha * cur + (1 - alpha) * prev;
    out.push(Number(prev.toFixed(4)));
  }
  return out;
}

export function outliersOpenUIRows(
  rows: JsonValue | undefined,
  fieldOrThreshold?: unknown,
  thresholdRaw?: unknown,
): JsonValue[] {
  if (!Array.isArray(rows) || rows.length <= 1) return [];
  const hasField = typeof fieldOrThreshold === 'string' && fieldOrThreshold.trim().length > 0;
  const field = hasField ? fieldOrThreshold.trim() : undefined;
  if (field && FORBIDDEN_KEYS.has(field)) return [];
  const zCut = Math.max(
    0.1,
    toFiniteNumber(hasField ? thresholdRaw : fieldOrThreshold) ?? 2,
  );

  const pairs: Array<{ readonly item: JsonValue; readonly num: number }> = [];
  for (const item of rows) {
    const raw = field ? readSafeField(item, field) : item;
    const num = toFiniteNumber(raw);
    if (num !== null) pairs.push({ item, num });
  }
  if (pairs.length <= 1) return [];
  const mean = pairs.reduce((acc, p) => acc + p.num, 0) / pairs.length;
  const variance = pairs.reduce((acc, p) => acc + (p.num - mean) ** 2, 0) / pairs.length;
  const sd = Math.sqrt(variance);
  if (sd <= 0) return [];
  return pairs
    .filter((p) => Math.abs((p.num - mean) / sd) >= zCut)
    .map((p) => p.item);
}

export function correlationOpenUIRows(
  rows: JsonValue | undefined,
  xField: string,
  yField: string,
  decimalsRaw?: unknown,
): number {
  if (!Array.isArray(rows) || !xField || !yField) return 0;
  if (FORBIDDEN_KEYS.has(xField) || FORBIDDEN_KEYS.has(yField)) return 0;
  const xs: number[] = [];
  const ys: number[] = [];
  for (const row of rows) {
    const x = toFiniteNumber(readSafeField(row, xField));
    const y = toFiniteNumber(readSafeField(row, yField));
    if (x !== null && y !== null) {
      xs.push(x);
      ys.push(y);
    }
  }
  if (xs.length <= 1) return 0;
  const meanX = xs.reduce((a, b) => a + b, 0) / xs.length;
  const meanY = ys.reduce((a, b) => a + b, 0) / ys.length;
  let num = 0;
  let denX = 0;
  let denY = 0;
  for (let i = 0; i < xs.length; i += 1) {
    const dx = (xs[i] ?? 0) - meanX;
    const dy = (ys[i] ?? 0) - meanY;
    num += dx * dy;
    denX += dx * dx;
    denY += dy * dy;
  }
  const denom = Math.sqrt(denX * denY);
  if (denom <= 0) return 0;
  return Number((num / denom).toFixed(clampDecimals(decimalsRaw, 4)));
}

export function cosineSimOpenUIVectors(
  vecAInput: JsonValue | undefined,
  vecBInput: JsonValue | undefined,
  decimalsRaw?: unknown,
): number {
  if (!Array.isArray(vecAInput) || !Array.isArray(vecBInput)) return 0;
  const len = Math.min(vecAInput.length, vecBInput.length);
  if (len === 0) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < len; i += 1) {
    const a = toFiniteNumber(vecAInput[i]) ?? 0;
    const b = toFiniteNumber(vecBInput[i]) ?? 0;
    dot += a * b;
    normA += a * a;
    normB += b * b;
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  if (denom <= 0) return 0;
  return Number((dot / denom).toFixed(clampDecimals(decimalsRaw, 4)));
}

export function groupCountPctOpenUIRows(
  rows: JsonValue | undefined,
  field: string,
  decimalsRaw?: unknown,
): JsonObject[] {
  if (!Array.isArray(rows) || rows.length === 0 || !field || FORBIDDEN_KEYS.has(field)) return [];
  const counts = new Map<string, number>();
  let validTotal = 0;
  for (const row of rows) {
    const v = readSafeField(row, field);
    if (v === undefined || v === null) continue;
    const key = String(v);
    counts.set(key, (counts.get(key) ?? 0) + 1);
    validTotal += 1;
  }
  if (validTotal === 0) return [];
  const dec = clampDecimals(decimalsRaw, 1);
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([key, count]) => ({
      key,
      count,
      percent: Number(((count / validTotal) * 100).toFixed(dec)),
    }));
}

export function extractDomainOpenUIUrl(input: unknown): string {
  if (input === null || input === undefined) return '';
  const raw = String(input).trim();
  if (!raw) return '';
  try {
    const candidate = /^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//u.test(raw) ? raw : `https://${raw}`;
    const parsed = new URL(candidate);
    return parsed.hostname.toLowerCase();
  } catch {
    return '';
  }
}

export function formatOrdinalOpenUINumber(input: unknown): string {
  const num = toFiniteNumber(input);
  if (num === null) return '';
  const n = Math.trunc(num);
  const abs = Math.abs(n);
  const mod100 = abs % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  switch (abs % 10) {
    case 1:
      return `${n}st`;
    case 2:
      return `${n}nd`;
    case 3:
      return `${n}rd`;
    default:
      return `${n}th`;
  }
}

export function titleCaseOpenUIText(input: unknown): string {
  if (input === null || input === undefined) return '';
  const cleaned = String(input).trim();
  if (!cleaned) return '';
  return cleaned
    .split(/[\s_-]+/u)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

export const BUILTIN_TIMESERIES_URL_STDLIB_FUNCTIONS: readonly CustomOpenUIFunctionSpec[] = [
  defineOpenUIFunction({
    name: '@Ema',
    description: 'Computes exponential moving average series with smoothing alpha in [0.01..1]: @Ema(rows, alpha?, field?).',
    fn: (args) =>
      emaOpenUISeries(
        args[0],
        args[1],
        typeof args[2] === 'string' && args[2] ? args[2] : undefined,
      ),
  }),
  defineOpenUIFunction({
    name: '@Outliers',
    description: 'Filters elements or records whose z-score magnitude >= threshold (default 2): @Outliers(rows, field?, zThreshold?).',
    fn: (args) => outliersOpenUIRows(args[0], args[1], args[2]),
  }),
  defineOpenUIFunction({
    name: '@Correlation',
    description: 'Computes Pearson correlation coefficient r in [-1..1] across two record fields: @Correlation(rows, xField, yField, decimals?).',
    fn: (args) =>
      correlationOpenUIRows(
        args[0],
        typeof args[1] === 'string' ? args[1] : '',
        typeof args[2] === 'string' ? args[2] : '',
        args[3],
      ),
  }),
  defineOpenUIFunction({
    name: '@CosineSim',
    description: 'Computes cosine similarity in [-1..1] between two numeric vectors: @CosineSim(vecA, vecB, decimals?).',
    fn: (args) => cosineSimOpenUIVectors(args[0], args[1], args[2]),
  }),
  defineOpenUIFunction({
    name: '@GroupCountPct',
    description: 'Groups records by field into sorted [{ key, count, percent }] breakdown rows: @GroupCountPct(rows, field, decimals?).',
    fn: (args) =>
      groupCountPctOpenUIRows(
        args[0],
        typeof args[1] === 'string' ? args[1] : '',
        args[2],
      ),
  }),
  defineOpenUIFunction({
    name: '@ExtractDomain',
    description: 'Safely extracts lowercase hostname from a URL or host/path string: @ExtractDomain(url).',
    fn: (args) => extractDomainOpenUIUrl(args[0]),
  }),
  defineOpenUIFunction({
    name: '@FormatOrdinal',
    description: 'Formats an integer with English ordinal suffix (1st, 2nd, 3rd, 11th): @FormatOrdinal(n).',
    fn: (args) => formatOrdinalOpenUINumber(args[0]),
  }),
  defineOpenUIFunction({
    name: '@TitleCase',
    description: 'Formats snake_case, kebab-case, or whitespace words into Title Case: @TitleCase(text).',
    fn: (args) => titleCaseOpenUIText(args[0]),
  }),
];
