/**
 * Horizon-25: Zero-Eval OpenUI Set Algebra, Statistical Anomaly Window & Slug Stdlib
 * (`@Partition`, `@Difference`, `@Intersect`, `@StdDev`, `@ZScore`, `@WindowDelta`, `@Slugify`, `@PadEnd`).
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

function extractNumericSeries(input: JsonValue | undefined, field?: string): number[] {
  if (!Array.isArray(input)) return [];
  const out: number[] = [];
  for (const item of input) {
    const raw = field ? readSafeField(item, field) : item;
    const num = toFiniteNumber(raw);
    if (num !== null) out.push(num);
  }
  return out;
}

export function partitionOpenUIRows(
  rows: JsonValue | undefined,
  field: string,
  expected: JsonValue | undefined,
): { readonly matched: JsonValue[]; readonly rest: JsonValue[] } {
  const list = Array.isArray(rows) ? rows : [];
  const matched: JsonValue[] = [];
  const rest: JsonValue[] = [];
  if (!field || FORBIDDEN_KEYS.has(field)) {
    return { matched, rest: [...list] };
  }
  for (const row of list) {
    const val = readSafeField(row, field);
    if (val === expected) matched.push(row);
    else rest.push(row);
  }
  return { matched, rest };
}

function scalarToken(val: JsonValue): string | null {
  if (val === null || typeof val === 'string' || typeof val === 'number' || typeof val === 'boolean') {
    return `${typeof val}:${String(val)}`;
  }
  return null;
}

export function differenceOpenUIValues(
  source: JsonValue | undefined,
  excluded: JsonValue | undefined,
): JsonValue[] {
  const left = Array.isArray(source) ? source : [];
  const right = Array.isArray(excluded) ? excluded : [];
  const excludeTokens = new Set<string>();
  for (const item of right) {
    const tok = scalarToken(item);
    if (tok) excludeTokens.add(tok);
  }
  const seen = new Set<string>();
  const out: JsonValue[] = [];
  for (const item of left) {
    const tok = scalarToken(item);
    if (!tok || excludeTokens.has(tok) || seen.has(tok)) continue;
    seen.add(tok);
    out.push(item);
  }
  return out;
}

export function intersectOpenUIValues(
  leftInput: JsonValue | undefined,
  rightInput: JsonValue | undefined,
): JsonValue[] {
  const left = Array.isArray(leftInput) ? leftInput : [];
  const right = Array.isArray(rightInput) ? rightInput : [];
  const rightTokens = new Set<string>();
  for (const item of right) {
    const tok = scalarToken(item);
    if (tok) rightTokens.add(tok);
  }
  const seen = new Set<string>();
  const out: JsonValue[] = [];
  for (const item of left) {
    const tok = scalarToken(item);
    if (!tok || !rightTokens.has(tok) || seen.has(tok)) continue;
    seen.add(tok);
    out.push(item);
  }
  return out;
}

export function stdDevOpenUISeries(rows: JsonValue | undefined, field?: string): number {
  const nums = extractNumericSeries(rows, field);
  if (nums.length <= 1) return 0;
  const mean = nums.reduce((acc, n) => acc + n, 0) / nums.length;
  const variance = nums.reduce((acc, n) => acc + (n - mean) ** 2, 0) / nums.length;
  return Number(Math.sqrt(variance).toFixed(4));
}

export function zScoreOpenUIValue(
  valueRaw: unknown,
  meanRaw: unknown,
  stdDevRaw: unknown,
): number {
  const val = toFiniteNumber(valueRaw);
  const mean = toFiniteNumber(meanRaw);
  const stdDev = toFiniteNumber(stdDevRaw);
  if (val === null || mean === null || stdDev === null || stdDev <= 0) return 0;
  return Number(((val - mean) / stdDev).toFixed(2));
}

export function windowDeltaOpenUISeries(rows: JsonValue | undefined, field?: string): number[] {
  const nums = extractNumericSeries(rows, field);
  if (nums.length === 0) return [];
  return nums.map((val, idx) => {
    if (idx === 0) return 0;
    const prev = nums[idx - 1] ?? val;
    return Number((val - prev).toFixed(4));
  });
}

export function slugifyOpenUIText(input: unknown): string {
  if (input === null || input === undefined) return '';
  return String(input)
    .trim()
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, '-')
    .replace(/^-+|-+$/gu, '');
}

export function padEndOpenUIText(
  input: unknown,
  targetLengthRaw: unknown,
  padCharRaw?: unknown,
): string {
  const base = input === null || input === undefined ? '' : String(input);
  const targetLen = toFiniteNumber(targetLengthRaw);
  if (targetLen === null || targetLen <= base.length) return base;
  const clamped = Math.min(256, Math.max(0, Math.trunc(targetLen)));
  const fill = typeof padCharRaw === 'string' && padCharRaw.length > 0 ? padCharRaw : ' ';
  return base.padEnd(clamped, fill);
}

export const BUILTIN_SET_WINDOW_STDLIB_FUNCTIONS: readonly CustomOpenUIFunctionSpec[] = [
  defineOpenUIFunction({
    name: '@Partition',
    description: 'Splits records into { matched, rest } where row[field] === value: @Partition(rows, field, value).',
    fn: (args) =>
      partitionOpenUIRows(
        args[0],
        typeof args[1] === 'string' ? args[1] : '',
        args[2],
      ) as unknown as JsonObject,
  }),
  defineOpenUIFunction({
    name: '@Difference',
    description: 'Returns deduplicated scalar elements in source absent from excluded: @Difference(source, excluded).',
    fn: (args) => differenceOpenUIValues(args[0], args[1]),
  }),
  defineOpenUIFunction({
    name: '@Intersect',
    description: 'Returns deduplicated scalar elements shared by left and right arrays: @Intersect(left, right).',
    fn: (args) => intersectOpenUIValues(args[0], args[1]),
  }),
  defineOpenUIFunction({
    name: '@StdDev',
    description: 'Computes population standard deviation over numbers or record field: @StdDev(rows, field?).',
    fn: (args) =>
      stdDevOpenUISeries(args[0], typeof args[1] === 'string' && args[1] ? args[1] : undefined),
  }),
  defineOpenUIFunction({
    name: '@ZScore',
    description: 'Computes standardized z-score (value - mean) / stdDev (0 if stdDev <= 0): @ZScore(val, mean, stdDev).',
    fn: (args) => zScoreOpenUIValue(args[0], args[1], args[2]),
  }),
  defineOpenUIFunction({
    name: '@WindowDelta',
    description: 'Computes step-by-step first differences [0, v1-v0, ...] over numbers or record field: @WindowDelta(rows, field?).',
    fn: (args) =>
      windowDeltaOpenUISeries(args[0], typeof args[1] === 'string' && args[1] ? args[1] : undefined),
  }),
  defineOpenUIFunction({
    name: '@Slugify',
    description: 'Converts arbitrary text into a lowercase URL/ID-safe kebab-case slug: @Slugify(text).',
    fn: (args) => slugifyOpenUIText(args[0]),
  }),
  defineOpenUIFunction({
    name: '@PadEnd',
    description: 'Right-pads a string up to targetLen (capped at 256) with padChar: @PadEnd(text, targetLen, padChar?).',
    fn: (args) => padEndOpenUIText(args[0], args[1], args[2]),
  }),
];
