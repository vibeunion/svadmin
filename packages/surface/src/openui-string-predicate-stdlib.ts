/**
 * Horizon-21 `h21-8`: Zero-Eval OpenUI String Normalization & Predicate Stdlib
 * (`@Trim`, `@Replace`, `@Split`, `@StartsWith`, `@EndsWith`, `@PadStart`, `@IsEmpty`, `@Length`).
 */

import { defineOpenUIFunction, type CustomOpenUIFunctionSpec } from './openui-lang-v1.js';
import type { JsonValue } from './types.js';

export function trimOpenUIString(value: unknown): string {
  if (value === null || value === undefined) return '';
  return String(value).trim();
}

export function replaceOpenUIString(
  value: unknown,
  search: unknown,
  replacement: unknown = '',
): string {
  if (value === null || value === undefined) return '';
  const source = String(value);
  const needle = search === null || search === undefined ? '' : String(search);
  if (needle.length === 0) return source;
  const rep = replacement === null || replacement === undefined ? '' : String(replacement);
  return source.split(needle).join(rep);
}

export function splitOpenUIString(
  value: unknown,
  separator: unknown = ',',
  maxItems = 32,
): JsonValue[] {
  if (value === null || value === undefined) return [];
  const source = String(value);
  if (source.length === 0) return [];
  const sep = separator === null || separator === undefined ? ',' : String(separator);
  const cap = Number.isFinite(maxItems) ? Math.max(1, Math.min(64, Math.trunc(maxItems))) : 32;
  return source
    .split(sep)
    .slice(0, cap)
    .map((part) => part.trim());
}

export function startsWithOpenUIString(value: unknown, prefix: unknown): boolean {
  if (value === null || value === undefined || prefix === null || prefix === undefined) {
    return false;
  }
  return String(value).startsWith(String(prefix));
}

export function endsWithOpenUIString(value: unknown, suffix: unknown): boolean {
  if (value === null || value === undefined || suffix === null || suffix === undefined) {
    return false;
  }
  return String(value).endsWith(String(suffix));
}

export function padStartOpenUIString(
  value: unknown,
  targetLength = 2,
  padChar = '0',
): string {
  const source = value === null || value === undefined ? '' : String(value);
  const len = Number.isFinite(targetLength) ? Math.max(0, Math.min(64, Math.trunc(targetLength))) : 2;
  const fill = typeof padChar === 'string' && padChar.length > 0 ? padChar : '0';
  return source.padStart(len, fill);
}

export function isEmptyOpenUIValue(value: JsonValue | undefined): boolean {
  if (value === null || value === undefined) return true;
  if (typeof value === 'string') return value.trim().length === 0;
  if (Array.isArray(value)) return value.length === 0;
  if (typeof value === 'object') return Object.keys(value).length === 0;
  return false;
}

export function lengthOpenUIValue(value: JsonValue | undefined): number {
  if (value === null || value === undefined) return 0;
  if (typeof value === 'string') return Array.from(value).length;
  if (Array.isArray(value)) return value.length;
  if (typeof value === 'object') return Object.keys(value).length;
  return 0;
}

export const BUILTIN_STRING_PREDICATE_STDLIB_FUNCTIONS: readonly CustomOpenUIFunctionSpec[] = [
  defineOpenUIFunction({
    name: '@Trim',
    description: 'Trims leading and trailing whitespace from a string value.',
    fn: (args) => trimOpenUIString(args[0]),
  }),
  defineOpenUIFunction({
    name: '@Replace',
    description: 'Replaces all literal occurrences of search with replacement (ReDoS-free): @Replace(text, search, replacement).',
    fn: (args) => replaceOpenUIString(args[0], args[1], args[2]),
  }),
  defineOpenUIFunction({
    name: '@Split',
    description: 'Splits a string by separator into trimmed tokens (capped at 64 items): @Split(text, sep?, maxItems?).',
    fn: (args) => {
      const sep = args[1] !== undefined ? args[1] : ',';
      const maxItems = typeof args[2] === 'number' ? args[2] : 32;
      return splitOpenUIString(args[0], sep, maxItems);
    },
  }),
  defineOpenUIFunction({
    name: '@StartsWith',
    description: 'Returns true when string starts with prefix: @StartsWith(text, prefix).',
    fn: (args) => startsWithOpenUIString(args[0], args[1]),
  }),
  defineOpenUIFunction({
    name: '@EndsWith',
    description: 'Returns true when string ends with suffix: @EndsWith(text, suffix).',
    fn: (args) => endsWithOpenUIString(args[0], args[1]),
  }),
  defineOpenUIFunction({
    name: '@PadStart',
    description: 'Left-pads a value to targetLength (max 64) using padChar (default "0"): @PadStart(val, len, padChar?).',
    fn: (args) => {
      const len = typeof args[1] === 'number' ? args[1] : 2;
      const fill = typeof args[2] === 'string' ? args[2] : '0';
      return padStartOpenUIString(args[0], len, fill);
    },
  }),
  defineOpenUIFunction({
    name: '@IsEmpty',
    description: 'Returns true for null, undefined, blank strings, empty arrays, or empty objects.',
    fn: (args) => isEmptyOpenUIValue(args[0]),
  }),
  defineOpenUIFunction({
    name: '@Length',
    description: 'Returns character count of strings, element count of arrays, or key count of objects.',
    fn: (args) => lengthOpenUIValue(args[0]),
  }),
];
