/**
 * Horizon-23 `h23-8`: Zero-Eval OpenUI Statistical & Array/Record Projection Stdlib
 * (`@Median`, `@Percentile`, `@Rate`, `@Range`, `@Chunk`, `@Flatten`, `@Pick`, `@Omit`).
 */

import { defineOpenUIFunction, type CustomOpenUIFunctionSpec } from './openui-lang-v1.js';
import type { JsonValue } from './types.js';

const FORBIDDEN_KEYS = new Set(['__proto__', 'prototype', 'constructor']);
const MAX_RANGE_ITEMS = 256;

function extractNumericSample(input: JsonValue | undefined, field?: string): number[] {
  const list = Array.isArray(input) ? input : [];
  const out: number[] = [];
  for (const entry of list) {
    let raw: unknown = entry;
    if (field && entry && typeof entry === 'object' && !Array.isArray(entry)) {
      if (!FORBIDDEN_KEYS.has(field) && Object.hasOwn(entry, field)) {
        raw = (entry as Record<string, unknown>)[field];
      } else {
        raw = undefined;
      }
    }
    if (typeof raw === 'number' && Number.isFinite(raw)) {
      out.push(raw);
    } else if (typeof raw === 'string' && raw.trim() !== '') {
      const parsed = Number(raw);
      if (Number.isFinite(parsed)) out.push(parsed);
    }
  }
  out.sort((a, b) => a - b);
  return out;
}

export function medianOpenUINumbers(input: JsonValue | undefined, field?: string): number {
  const sorted = extractNumericSample(input, field);
  if (sorted.length === 0) return 0;
  const mid = Math.floor(sorted.length / 2);
  if (sorted.length % 2 === 1) {
    return sorted[mid] ?? 0;
  }
  return ((sorted[mid - 1] ?? 0) + (sorted[mid] ?? 0)) / 2;
}

export function percentileOpenUINumbers(
  input: JsonValue | undefined,
  percentile: unknown,
  field?: string,
): number {
  const sorted = extractNumericSample(input, field);
  if (sorted.length === 0) return 0;
  const pRaw = typeof percentile === 'number' ? percentile : Number(percentile);
  const p = Number.isFinite(pRaw) ? Math.max(0, Math.min(100, pRaw)) : 50;
  if (sorted.length === 1) return sorted[0] ?? 0;
  const pos = (p / 100) * (sorted.length - 1);
  const lower = Math.floor(pos);
  const upper = Math.ceil(pos);
  const weight = pos - lower;
  const lowVal = sorted[lower] ?? 0;
  const highVal = sorted[upper] ?? lowVal;
  return Number((lowVal + (highVal - lowVal) * weight).toFixed(6));
}

export function rateOpenUINumbers(
  count: unknown,
  durationSec: unknown,
  decimals = 2,
): number {
  const c = typeof count === 'number' ? count : Number(count);
  const d = typeof durationSec === 'number' ? durationSec : Number(durationSec);
  const digits = Number.isFinite(decimals) ? Math.max(0, Math.min(6, Math.trunc(decimals))) : 2;
  if (!Number.isFinite(c) || !Number.isFinite(d) || d <= 0) return 0;
  const factor = 10 ** digits;
  return Math.round(((c / d) + Number.EPSILON) * factor) / factor;
}

export function rangeOpenUINumbers(
  startRaw: unknown,
  endRaw: unknown,
  stepRaw?: unknown,
): number[] {
  const start = typeof startRaw === 'number' ? startRaw : Number(startRaw);
  const end = typeof endRaw === 'number' ? endRaw : Number(endRaw);
  if (!Number.isFinite(start) || !Number.isFinite(end)) return [];
  const defaultStep = end >= start ? 1 : -1;
  const parsedStep =
    stepRaw !== undefined ? (typeof stepRaw === 'number' ? stepRaw : Number(stepRaw)) : defaultStep;
  if (!Number.isFinite(parsedStep) || parsedStep === 0) return [];
  if ((end > start && parsedStep < 0) || (end < start && parsedStep > 0)) return [];
  const out: number[] = [];
  for (
    let cur = start;
    parsedStep > 0 ? cur < end : cur > end;
    cur = Number((cur + parsedStep).toFixed(10))
  ) {
    out.push(cur);
    if (out.length >= MAX_RANGE_ITEMS) break;
  }
  return out;
}

export function chunkOpenUIArray(
  target: JsonValue | undefined,
  sizeRaw: unknown,
): JsonValue[] {
  if (!Array.isArray(target)) return [];
  const parsed = typeof sizeRaw === 'number' ? sizeRaw : Number(sizeRaw);
  const size = Number.isFinite(parsed) && parsed >= 1 ? Math.trunc(parsed) : 1;
  const out: JsonValue[] = [];
  for (let i = 0; i < target.length; i += size) {
    out.push(target.slice(i, i + size));
  }
  return out;
}

export function flattenOpenUIArray(target: JsonValue | undefined): JsonValue[] {
  if (!Array.isArray(target)) return [];
  const out: JsonValue[] = [];
  for (const item of target) {
    if (Array.isArray(item)) {
      out.push(...item);
    } else {
      out.push(item);
    }
  }
  return out;
}

function normalizeKeyList(rawKeys: JsonValue | undefined): Set<string> {
  const keys = Array.isArray(rawKeys) ? rawKeys : rawKeys !== undefined ? [rawKeys] : [];
  const allowed = new Set<string>();
  for (const k of keys) {
    if (typeof k === 'string' && k.length > 0 && !FORBIDDEN_KEYS.has(k)) {
      allowed.add(k);
    }
  }
  return allowed;
}

function projectSingleObject(
  obj: Record<string, JsonValue>,
  keySet: ReadonlySet<string>,
  mode: 'pick' | 'omit',
): Record<string, JsonValue> {
  const out: Record<string, JsonValue> = {};
  for (const key of Object.keys(obj)) {
    if (FORBIDDEN_KEYS.has(key)) continue;
    const keep = mode === 'pick' ? keySet.has(key) : !keySet.has(key);
    if (keep) {
      out[key] = obj[key] ?? null;
    }
  }
  return out;
}

export function pickOpenUIFields(
  target: JsonValue | undefined,
  keys: JsonValue | undefined,
): JsonValue {
  const keySet = normalizeKeyList(keys);
  if (Array.isArray(target)) {
    return target.map((item) =>
      item && typeof item === 'object' && !Array.isArray(item)
        ? projectSingleObject(item as Record<string, JsonValue>, keySet, 'pick')
        : item,
    );
  }
  if (target && typeof target === 'object') {
    return projectSingleObject(target as Record<string, JsonValue>, keySet, 'pick');
  }
  return {};
}

export function omitOpenUIFields(
  target: JsonValue | undefined,
  keys: JsonValue | undefined,
): JsonValue {
  const keySet = normalizeKeyList(keys);
  if (Array.isArray(target)) {
    return target.map((item) =>
      item && typeof item === 'object' && !Array.isArray(item)
        ? projectSingleObject(item as Record<string, JsonValue>, keySet, 'omit')
        : item,
    );
  }
  if (target && typeof target === 'object') {
    return projectSingleObject(target as Record<string, JsonValue>, keySet, 'omit');
  }
  return {};
}

export const BUILTIN_STAT_ARRAY_STDLIB_FUNCTIONS: readonly CustomOpenUIFunctionSpec[] = [
  defineOpenUIFunction({
    name: '@Median',
    description: 'Computes the numeric median of an array or object collection field: @Median(rows, field?).',
    fn: (args) => medianOpenUINumbers(args[0], typeof args[1] === 'string' ? args[1] : undefined),
  }),
  defineOpenUIFunction({
    name: '@Percentile',
    description: 'Computes linear-interpolated P-th percentile (0..100): @Percentile(rows, p, field?).',
    fn: (args) =>
      percentileOpenUINumbers(args[0], args[1], typeof args[2] === 'string' ? args[2] : undefined),
  }),
  defineOpenUIFunction({
    name: '@Rate',
    description: 'Computes safe throughput rate (count / durationSec) rounded to decimals: @Rate(count, sec, decimals?).',
    fn: (args) => rateOpenUINumbers(args[0], args[1], typeof args[2] === 'number' ? args[2] : 2),
  }),
  defineOpenUIFunction({
    name: '@Range',
    description: 'Generates a bounded numeric sequence [start, end) with optional step (capped at 256 items).',
    fn: (args) => rangeOpenUINumbers(args[0], args[1], args[2]),
  }),
  defineOpenUIFunction({
    name: '@Chunk',
    description: 'Splits an array into fixed-size sub-array chunks: @Chunk(arr, size).',
    fn: (args) => chunkOpenUIArray(args[0], args[1]),
  }),
  defineOpenUIFunction({
    name: '@Flatten',
    description: 'Flattens one level of nested arrays safely: @Flatten(arr).',
    fn: (args) => flattenOpenUIArray(args[0]),
  }),
  defineOpenUIFunction({
    name: '@Pick',
    description: 'Projects safe own fields from an object or array of objects: @Pick(target, ["id", "status"]).',
    fn: (args) => pickOpenUIFields(args[0], args[1]),
  }),
  defineOpenUIFunction({
    name: '@Omit',
    description: 'Omits specified fields from an object or array of objects: @Omit(target, ["secret"]).',
    fn: (args) => omitOpenUIFields(args[0], args[1]),
  }),
];
