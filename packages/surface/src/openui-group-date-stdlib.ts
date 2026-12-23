/**
 * Horizon-24 `h24-8`: Zero-Eval OpenUI Grouping, Lookup, Date-Delta & Numeric Coercion Stdlib
 * (`@CountBy`, `@SumBy`, `@IndexBy`, `@PluckUnique`, `@DateDiff`, `@FormatSigned`, `@ClampPercent`, `@ToNumber`).
 */

import { defineOpenUIFunction, type CustomOpenUIFunctionSpec } from './openui-lang-v1.js';
import type { JsonObject, JsonValue } from './types.js';

const FORBIDDEN_KEYS = new Set(['__proto__', 'prototype', 'constructor']);

function readSafeRecordField(record: unknown, field: string): JsonValue | undefined {
  if (!field || FORBIDDEN_KEYS.has(field)) return undefined;
  if (!record || typeof record !== 'object' || Array.isArray(record)) return undefined;
  if (!Object.hasOwn(record, field)) return undefined;
  return (record as Record<string, JsonValue>)[field];
}

export function toOpenUINumber(input: unknown, fallback = 0): number {
  if (typeof input === 'number') {
    return Number.isFinite(input) ? input : fallback;
  }
  if (typeof input === 'boolean') {
    return input ? 1 : 0;
  }
  if (typeof input === 'string') {
    const cleaned = input.trim().replace(/,/gu, '');
    if (!cleaned) return fallback;
    const parsed = Number(cleaned);
    return Number.isFinite(parsed) ? parsed : fallback;
  }
  return fallback;
}

export function countByOpenUIField(
  rows: JsonValue | undefined,
  field: string,
): Record<string, number> {
  const list = Array.isArray(rows) ? rows : [];
  const counts: Record<string, number> = {};
  if (!field || FORBIDDEN_KEYS.has(field)) return counts;
  for (const row of list) {
    const val = readSafeRecordField(row, field);
    if (val === undefined || val === null) continue;
    const key = String(val);
    if (!key || FORBIDDEN_KEYS.has(key)) continue;
    counts[key] = (counts[key] ?? 0) + 1;
  }
  return counts;
}

export function sumByOpenUIField(
  rows: JsonValue | undefined,
  groupField: string,
  valueField: string,
): Record<string, number> {
  const list = Array.isArray(rows) ? rows : [];
  const totals: Record<string, number> = {};
  if (!groupField || !valueField || FORBIDDEN_KEYS.has(groupField) || FORBIDDEN_KEYS.has(valueField)) {
    return totals;
  }
  for (const row of list) {
    const grp = readSafeRecordField(row, groupField);
    if (grp === undefined || grp === null) continue;
    const key = String(grp);
    if (!key || FORBIDDEN_KEYS.has(key)) continue;
    const num = toOpenUINumber(readSafeRecordField(row, valueField), 0);
    totals[key] = Number(((totals[key] ?? 0) + num).toFixed(6));
  }
  return totals;
}

export function indexByOpenUIField(
  rows: JsonValue | undefined,
  keyField: string,
): Record<string, JsonObject> {
  const list = Array.isArray(rows) ? rows : [];
  const indexed: Record<string, JsonObject> = {};
  if (!keyField || FORBIDDEN_KEYS.has(keyField)) return indexed;
  for (const row of list) {
    if (!row || typeof row !== 'object' || Array.isArray(row)) continue;
    const keyVal = readSafeRecordField(row, keyField);
    if (keyVal === undefined || keyVal === null) continue;
    const key = String(keyVal);
    if (!key || FORBIDDEN_KEYS.has(key)) continue;
    indexed[key] = row as JsonObject;
  }
  return indexed;
}

export function pluckUniqueOpenUIField(
  rows: JsonValue | undefined,
  field: string,
): JsonValue[] {
  const list = Array.isArray(rows) ? rows : [];
  const out: JsonValue[] = [];
  if (!field || FORBIDDEN_KEYS.has(field)) return out;
  const seen = new Set<string>();
  for (const row of list) {
    const val = readSafeRecordField(row, field);
    if (val === undefined || val === null) continue;
    if (typeof val !== 'string' && typeof val !== 'number' && typeof val !== 'boolean') continue;
    const token = `${typeof val}:${String(val)}`;
    if (!seen.has(token)) {
      seen.add(token);
      out.push(val);
    }
  }
  return out;
}

function parseTimestampMs(raw: unknown): number | null {
  if (typeof raw === 'number' && Number.isFinite(raw)) return raw;
  if (typeof raw === 'string' && raw.trim() !== '') {
    const numeric = Number(raw);
    if (Number.isFinite(numeric)) return numeric;
    const parsed = Date.parse(raw);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

export function dateDiffOpenUI(
  endRaw: unknown,
  startRaw: unknown,
  unit: string = 'd',
): number {
  const endMs = parseTimestampMs(endRaw);
  const startMs = parseTimestampMs(startRaw);
  if (endMs === null || startMs === null) return 0;
  const deltaMs = endMs - startMs;
  const divisor =
    unit === 'ms'
      ? 1
      : unit === 's'
        ? 1000
        : unit === 'm'
          ? 60_000
          : unit === 'h'
            ? 3_600_000
            : 86_400_000;
  return Math.round(((deltaMs / divisor) + Number.EPSILON) * 100) / 100;
}

export function formatSignedOpenUI(valueRaw: unknown, decimalsRaw?: unknown): string {
  const num = toOpenUINumber(valueRaw, Number.NaN);
  if (!Number.isFinite(num)) return '0';
  const decParsed = decimalsRaw !== undefined ? toOpenUINumber(decimalsRaw, 0) : undefined;
  const formatted =
    decParsed !== undefined
      ? num.toFixed(Math.max(0, Math.min(6, Math.trunc(decParsed))))
      : String(num);
  if (num > 0) return `+${formatted}`;
  return formatted;
}

export function clampPercentOpenUI(valueRaw: unknown, maxRaw?: unknown): number {
  const value = toOpenUINumber(valueRaw, 0);
  const max = maxRaw !== undefined ? toOpenUINumber(maxRaw, 100) : 100;
  if (max <= 0) return 0;
  const rawPct = (value / max) * 100;
  const clamped = Math.max(0, Math.min(100, rawPct));
  return Math.round((clamped + Number.EPSILON) * 10) / 10;
}

export const BUILTIN_GROUP_DATE_STDLIB_FUNCTIONS: readonly CustomOpenUIFunctionSpec[] = [
  defineOpenUIFunction({
    name: '@CountBy',
    description: 'Counts records grouped by field into an object map: @CountBy(rows, field).',
    fn: (args) => countByOpenUIField(args[0], typeof args[1] === 'string' ? args[1] : ''),
  }),
  defineOpenUIFunction({
    name: '@SumBy',
    description: 'Sums numeric valueField grouped by groupField: @SumBy(rows, groupField, valueField).',
    fn: (args) =>
      sumByOpenUIField(
        args[0],
        typeof args[1] === 'string' ? args[1] : '',
        typeof args[2] === 'string' ? args[2] : '',
      ),
  }),
  defineOpenUIFunction({
    name: '@IndexBy',
    description: 'Indexes an array of records by keyField into { [key]: record }: @IndexBy(rows, keyField).',
    fn: (args) => indexByOpenUIField(args[0], typeof args[1] === 'string' ? args[1] : ''),
  }),
  defineOpenUIFunction({
    name: '@PluckUnique',
    description: 'Extracts deduplicated scalar field values preserving order: @PluckUnique(rows, field).',
    fn: (args) => pluckUniqueOpenUIField(args[0], typeof args[1] === 'string' ? args[1] : ''),
  }),
  defineOpenUIFunction({
    name: '@DateDiff',
    description: 'Computes signed difference (end - start) in "ms"|"s"|"m"|"h"|"d" (default "d"): @DateDiff(end, start, unit?).',
    fn: (args) => dateDiffOpenUI(args[0], args[1], typeof args[2] === 'string' ? args[2] : 'd'),
  }),
  defineOpenUIFunction({
    name: '@FormatSigned',
    description: 'Formats numbers with explicit + sign for positive deltas: @FormatSigned(n, decimals?).',
    fn: (args) => formatSignedOpenUI(args[0], args[1]),
  }),
  defineOpenUIFunction({
    name: '@ClampPercent',
    description: 'Computes (value / max) * 100 clamped strictly to [0, 100]: @ClampPercent(value, max?).',
    fn: (args) => clampPercentOpenUI(args[0], args[1]),
  }),
  defineOpenUIFunction({
    name: '@ToNumber',
    description: 'Safely coerces formatted numeric strings or booleans to finite numbers: @ToNumber(val, fallback?).',
    fn: (args) => toOpenUINumber(args[0], typeof args[1] === 'number' && Number.isFinite(args[1]) ? args[1] : 0),
  }),
];
