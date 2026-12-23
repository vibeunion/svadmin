/**
 * Horizon-20 `h20-8`: Zero-Eval OpenUI Numeric Metric, Operational Unit & Safe Record Lookup Stdlib
 * (`@Clamp`, `@DeltaPercent`, `@FormatBytes`, `@FormatDuration`, `@Get`, `@First`, `@Last`, `@Switch`).
 */

import { defineOpenUIFunction, type CustomOpenUIFunctionSpec } from './openui-lang-v1.js';
import type { JsonValue } from './types.js';

const FORBIDDEN_SEGMENTS = new Set(['__proto__', 'prototype', 'constructor']);

export function clampOpenUINumber(value: unknown, min = 0, max = 100): number {
  const num = typeof value === 'number' ? value : Number(value);
  const lo = Number.isFinite(min) ? min : 0;
  const hi = Number.isFinite(max) ? max : 100;
  const actualMin = Math.min(lo, hi);
  const actualMax = Math.max(lo, hi);
  if (!Number.isFinite(num)) return actualMin;
  return Math.min(actualMax, Math.max(actualMin, num));
}

export function formatOpenUIDeltaPercent(
  current: unknown,
  previous: unknown,
  decimals = 1,
): string {
  const cur = typeof current === 'number' ? current : Number(current);
  const prev = typeof previous === 'number' ? previous : Number(previous);
  const digits = Number.isFinite(decimals) ? Math.max(0, Math.min(6, Math.trunc(decimals))) : 1;
  if (!Number.isFinite(cur) || !Number.isFinite(prev) || prev === 0) {
    return `${(0).toFixed(digits)}%`;
  }
  const pct = ((cur - prev) / Math.abs(prev)) * 100;
  const sign = pct > 0 ? '+' : '';
  return `${sign}${pct.toFixed(digits)}%`;
}

export function formatOpenUIBytes(rawBytes: unknown, decimals = 1): string {
  const num = typeof rawBytes === 'number' ? rawBytes : Number(rawBytes);
  if (!Number.isFinite(num) || num <= 0) return '0 B';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'] as const;
  const digits = Number.isFinite(decimals) ? Math.max(0, Math.min(4, Math.trunc(decimals))) : 1;
  let idx = 0;
  let val = num;
  while (val >= 1024 && idx < units.length - 1) {
    val /= 1024;
    idx += 1;
  }
  return idx === 0 ? `${Math.round(val)} B` : `${val.toFixed(digits)} ${units[idx]}`;
}

export function formatOpenUIDuration(rawValue: unknown, unit: 'ms' | 's' = 'ms'): string {
  const num = typeof rawValue === 'number' ? rawValue : Number(rawValue);
  if (!Number.isFinite(num) || num <= 0) return '0ms';
  const ms = unit === 's' ? num * 1000 : num;
  if (ms < 1000) return `${Math.round(ms)}ms`;
  const totalSec = ms / 1000;
  if (totalSec < 60) return `${Number(totalSec.toFixed(1))}s`;
  const wholeSec = Math.round(totalSec);
  const hours = Math.floor(wholeSec / 3600);
  const mins = Math.floor((wholeSec % 3600) / 60);
  const secs = wholeSec % 60;
  if (hours > 0) return mins > 0 ? `${hours}h ${mins}m` : `${hours}h`;
  return secs > 0 ? `${mins}m ${secs}s` : `${mins}m`;
}

export function getOpenUIPathValue(
  target: JsonValue | undefined,
  path: string,
  fallback: JsonValue = null,
): JsonValue {
  if (target === null || target === undefined || !path.trim()) return fallback;
  const segments = path
    .split('.')
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
  if (segments.length === 0) return fallback;
  let cur: JsonValue | undefined = target;
  for (const seg of segments) {
    if (FORBIDDEN_SEGMENTS.has(seg)) return fallback;
    if (Array.isArray(cur)) {
      const idx = Number(seg);
      if (!Number.isInteger(idx) || idx < 0 || idx >= cur.length) return fallback;
      cur = cur[idx];
    } else if (cur && typeof cur === 'object') {
      const rec = cur as Record<string, JsonValue>;
      if (!Object.hasOwn(rec, seg)) return fallback;
      cur = rec[seg];
    } else {
      return fallback;
    }
  }
  return cur === undefined || cur === null ? fallback : cur;
}

export function evaluateOpenUISwitch(args: readonly (JsonValue | undefined)[]): JsonValue {
  if (args.length < 2) return null;
  const target = args[0];
  let idx = 1;
  while (idx + 1 < args.length) {
    if (args[idx] === target) {
      return args[idx + 1] ?? null;
    }
    idx += 2;
  }
  return idx < args.length ? (args[idx] ?? null) : null;
}

export const BUILTIN_RECORD_METRIC_STDLIB_FUNCTIONS: readonly CustomOpenUIFunctionSpec[] = [
  defineOpenUIFunction({
    name: '@Clamp',
    description: 'Clamps a numeric value between min and max bounds: @Clamp(val, min, max).',
    fn: (args) => {
      const min = typeof args[1] === 'number' ? args[1] : 0;
      const max = typeof args[2] === 'number' ? args[2] : 100;
      return clampOpenUINumber(args[0], min, max);
    },
  }),
  defineOpenUIFunction({
    name: '@DeltaPercent',
    description: 'Computes signed percentage delta between current and previous values: @DeltaPercent(cur, prev, decimals?).',
    fn: (args) => {
      const decimals = typeof args[2] === 'number' ? args[2] : 1;
      return formatOpenUIDeltaPercent(args[0], args[1], decimals);
    },
  }),
  defineOpenUIFunction({
    name: '@FormatBytes',
    description: 'Formats byte counts into human-readable units (B, KB, MB, GB, TB).',
    fn: (args) => {
      const decimals = typeof args[1] === 'number' ? args[1] : 1;
      return formatOpenUIBytes(args[0], decimals);
    },
  }),
  defineOpenUIFunction({
    name: '@FormatDuration',
    description: 'Formats milliseconds (or seconds when unit="s") into compact operational strings ("420ms", "12.4s", "2m 15s").',
    fn: (args) => {
      const unit = args[1] === 's' ? 's' : 'ms';
      return formatOpenUIDuration(args[0], unit);
    },
  }),
  defineOpenUIFunction({
    name: '@Get',
    description: 'Safely reads a dot-separated path from an object or array with prototype-pollution guard and optional fallback.',
    fn: (args) => {
      const path = typeof args[1] === 'string' ? args[1] : '';
      const fallback = args[2] !== undefined ? args[2] : null;
      return getOpenUIPathValue(args[0], path, fallback);
    },
  }),
  defineOpenUIFunction({
    name: '@First',
    description: 'Returns the first element of an array, or fallback (default null) when empty.',
    fn: (args) => {
      const fallback = args[1] !== undefined ? args[1] : null;
      if (!Array.isArray(args[0]) || args[0].length === 0) return fallback;
      return args[0][0] ?? fallback;
    },
  }),
  defineOpenUIFunction({
    name: '@Last',
    description: 'Returns the last element of an array, or fallback (default null) when empty.',
    fn: (args) => {
      const fallback = args[1] !== undefined ? args[1] : null;
      if (!Array.isArray(args[0]) || args[0].length === 0) return fallback;
      return args[0][args[0].length - 1] ?? fallback;
    },
  }),
  defineOpenUIFunction({
    name: '@Switch',
    description: 'Evaluates flat multi-branch case matching: @Switch(val, case1, res1, case2, res2, ..., defaultRes?).',
    fn: (args) => evaluateOpenUISwitch(args),
  }),
];
