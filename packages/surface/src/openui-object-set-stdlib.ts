/**
 * Horizon-22 `h22-8`: Zero-Eval OpenUI Object, Set & Ratio Stdlib
 * (`@Keys`, `@Values`, `@Entries`, `@Has`, `@Compact`, `@Reverse`, `@PercentOf`, `@Default`).
 */

import { defineOpenUIFunction, type CustomOpenUIFunctionSpec } from './openui-lang-v1.js';
import type { JsonValue } from './types.js';

const FORBIDDEN_KEYS = new Set(['__proto__', 'prototype', 'constructor']);

export function keysOpenUIObject(target: JsonValue | undefined): JsonValue[] {
  if (!target || typeof target !== 'object' || Array.isArray(target)) return [];
  return Object.keys(target).filter((k) => !FORBIDDEN_KEYS.has(k));
}

export function valuesOpenUIObject(target: JsonValue | undefined): JsonValue[] {
  if (!target || typeof target !== 'object' || Array.isArray(target)) return [];
  const rec = target as Record<string, JsonValue>;
  return Object.keys(rec)
    .filter((k) => !FORBIDDEN_KEYS.has(k))
    .map((k) => rec[k] ?? null);
}

export function entriesOpenUIObject(target: JsonValue | undefined): JsonValue[] {
  if (!target || typeof target !== 'object' || Array.isArray(target)) return [];
  const rec = target as Record<string, JsonValue>;
  return Object.keys(rec)
    .filter((k) => !FORBIDDEN_KEYS.has(k))
    .map((key) => ({ key, value: rec[key] ?? null }));
}

export function hasOpenUIEntry(
  target: JsonValue | undefined,
  needle: JsonValue | undefined,
): boolean {
  if (target === null || target === undefined || needle === undefined) return false;
  if (Array.isArray(target)) {
    return target.some((item) => item === needle);
  }
  if (typeof target === 'object') {
    const key = String(needle);
    if (FORBIDDEN_KEYS.has(key)) return false;
    return Object.hasOwn(target, key);
  }
  return false;
}

export function compactOpenUIArray(target: JsonValue | undefined): JsonValue[] {
  if (!Array.isArray(target)) return [];
  return target.filter(
    (item) => item !== null && item !== undefined && !(typeof item === 'string' && item.trim() === ''),
  );
}

export function reverseOpenUIArray(target: JsonValue | undefined): JsonValue[] {
  if (!Array.isArray(target)) return [];
  return [...target].reverse();
}

export function percentOfOpenUINumbers(
  part: unknown,
  total: unknown,
  decimals = 1,
): string {
  const numPart = typeof part === 'number' ? part : Number(part);
  const numTotal = typeof total === 'number' ? total : Number(total);
  const digits = Number.isFinite(decimals) ? Math.max(0, Math.min(6, Math.trunc(decimals))) : 1;
  if (!Number.isFinite(numPart) || !Number.isFinite(numTotal) || numTotal <= 0) {
    return `${(0).toFixed(digits)}%`;
  }
  const pct = Math.max(0, (numPart / numTotal) * 100);
  return `${pct.toFixed(digits)}%`;
}

export function defaultOpenUIValue(
  value: JsonValue | undefined,
  fallback: JsonValue = null,
): JsonValue {
  if (value === null || value === undefined) return fallback;
  if (typeof value === 'number' && !Number.isFinite(value)) return fallback;
  if (typeof value === 'string' && value.trim().length === 0) return fallback;
  return value;
}

export const BUILTIN_OBJECT_SET_STDLIB_FUNCTIONS: readonly CustomOpenUIFunctionSpec[] = [
  defineOpenUIFunction({
    name: '@Keys',
    description: 'Returns safe own property keys of an object as an array.',
    fn: (args) => keysOpenUIObject(args[0]),
  }),
  defineOpenUIFunction({
    name: '@Values',
    description: 'Returns safe own property values of an object as an array.',
    fn: (args) => valuesOpenUIObject(args[0]),
  }),
  defineOpenUIFunction({
    name: '@Entries',
    description: 'Converts an object into [{ key, value }] pairs ready for @Each iteration.',
    fn: (args) => entriesOpenUIObject(args[0]),
  }),
  defineOpenUIFunction({
    name: '@Has',
    description: 'Checks whether an object owns a property key or an array contains a primitive value.',
    fn: (args) => hasOpenUIEntry(args[0], args[1]),
  }),
  defineOpenUIFunction({
    name: '@Compact',
    description: 'Removes null, undefined, and blank string entries from an array.',
    fn: (args) => compactOpenUIArray(args[0]),
  }),
  defineOpenUIFunction({
    name: '@Reverse',
    description: 'Returns a non-mutating reversed copy of an array.',
    fn: (args) => reverseOpenUIArray(args[0]),
  }),
  defineOpenUIFunction({
    name: '@PercentOf',
    description: 'Formats part/total ratio as a safe percentage string ("37.5%"): @PercentOf(part, total, decimals?).',
    fn: (args) => {
      const decimals = typeof args[2] === 'number' ? args[2] : 1;
      return percentOfOpenUINumbers(args[0], args[1], decimals);
    },
  }),
  defineOpenUIFunction({
    name: '@Default',
    description: 'Returns fallback when value is null, undefined, NaN, or blank string: @Default(val, fallback).',
    fn: (args) => defaultOpenUIValue(args[0], args[1] !== undefined ? args[1] : null),
  }),
];
