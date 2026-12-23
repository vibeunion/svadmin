/**
 * Horizon-19 `h19-8`: Zero-Eval OpenUI Date/Time, String & Collection Standard Library
 * (`@FormatDate`, `@RelativeTime`, `@Upper`, `@Lower`, `@Join`, `@Slice`, `@Unique`, `@Contains`).
 */

import { defineOpenUIFunction, type CustomOpenUIFunctionSpec } from './openui-lang-v1.js';
import { evaluateOpenUIHashJoin } from './openui-analytics-functions.js';
import type { JsonObject, JsonValue } from './types.js';

function parseDateTimestamp(raw: JsonValue | undefined): number | null {
  if (typeof raw === 'number' && Number.isFinite(raw)) return raw;
  if (typeof raw === 'string' && raw.trim() !== '') {
    const trimmed = raw.trim();
    if (/^\d{10,13}$/u.test(trimmed)) {
      const n = Number(trimmed);
      return trimmed.length === 10 ? n * 1000 : n;
    }
    const parsed = Date.parse(trimmed);
    return Number.isNaN(parsed) ? null : parsed;
  }
  return null;
}

export function formatOpenUIDate(
  raw: JsonValue | undefined,
  patternOrStyle = 'YYYY-MM-DD',
  locale = 'en-US',
): string {
  const ts = parseDateTimestamp(raw);
  if (ts === null) return '';
  const dt = new Date(ts);
  const pad2 = (n: number) => String(n).padStart(2, '0');
  const yyyy = String(dt.getUTCFullYear());
  const mm = pad2(dt.getUTCMonth() + 1);
  const dd = pad2(dt.getUTCDate());
  const hh = pad2(dt.getUTCHours());
  const min = pad2(dt.getUTCMinutes());
  const ss = pad2(dt.getUTCSeconds());

  if (patternOrStyle === 'YYYY-MM-DD') return `${yyyy}-${mm}-${dd}`;
  if (patternOrStyle === 'YYYY-MM-DD HH:mm') return `${yyyy}-${mm}-${dd} ${hh}:${min}`;
  if (patternOrStyle === 'YYYY-MM-DD HH:mm:ss') return `${yyyy}-${mm}-${dd} ${hh}:${min}:${ss}`;
  if (patternOrStyle === 'MM-DD') return `${mm}-${dd}`;
  if (patternOrStyle === 'HH:mm') return `${hh}:${min}`;

  if (
    patternOrStyle === 'short' ||
    patternOrStyle === 'medium' ||
    patternOrStyle === 'long' ||
    patternOrStyle === 'full'
  ) {
    try {
      return new Intl.DateTimeFormat(locale, {
        dateStyle: patternOrStyle,
        timeZone: 'UTC',
      }).format(dt);
    } catch {
      return `${yyyy}-${mm}-${dd}`;
    }
  }

  return patternOrStyle
    .replace(/YYYY/gu, yyyy)
    .replace(/MM/gu, mm)
    .replace(/DD/gu, dd)
    .replace(/HH/gu, hh)
    .replace(/mm/gu, min)
    .replace(/ss/gu, ss);
}

export function formatOpenUIRelativeTime(
  raw: JsonValue | undefined,
  nowMs?: number,
  locale = 'en-US',
): string {
  const ts = parseDateTimestamp(raw);
  if (ts === null) return '';
  const anchor = nowMs !== undefined && Number.isFinite(nowMs) ? nowMs : Date.now();
  const diffSec = Math.round((ts - anchor) / 1000);
  const absSec = Math.abs(diffSec);

  let value: number;
  let unit: Intl.RelativeTimeFormatUnit;
  if (absSec < 60) {
    value = diffSec;
    unit = 'second';
  } else if (absSec < 3600) {
    value = Math.round(diffSec / 60);
    unit = 'minute';
  } else if (absSec < 86400) {
    value = Math.round(diffSec / 3600);
    unit = 'hour';
  } else if (absSec < 86400 * 30) {
    value = Math.round(diffSec / 86400);
    unit = 'day';
  } else {
    value = Math.round(diffSec / (86400 * 30));
    unit = 'month';
  }

  try {
    return new Intl.RelativeTimeFormat(locale, { numeric: 'auto' }).format(value, unit);
  } catch {
    return `${value} ${unit}${Math.abs(value) === 1 ? '' : 's'}`;
  }
}

export function sliceOpenUICollection(
  input: JsonValue | undefined,
  start = 0,
  end?: number,
): JsonValue[] {
  if (!Array.isArray(input)) return [];
  const s = Number.isFinite(start) ? Math.trunc(start) : 0;
  const e = end !== undefined && Number.isFinite(end) ? Math.trunc(end) : undefined;
  return input.slice(s, e);
}

export function uniqueOpenUICollection(
  input: JsonValue | undefined,
  field?: string,
): JsonValue[] {
  if (!Array.isArray(input)) return [];
  const seen = new Set<string>();
  const out: JsonValue[] = [];
  for (const item of input) {
    const keyVal =
      field && item && typeof item === 'object' && !Array.isArray(item)
        ? (item as Record<string, JsonValue>)[field]
        : item;
    const key = JSON.stringify(keyVal ?? null);
    if (!seen.has(key)) {
      seen.add(key);
      out.push(item);
    }
  }
  return out;
}

export function containsOpenUIValue(
  haystack: JsonValue | undefined,
  needle: JsonValue | undefined,
  caseInsensitive = false,
): boolean {
  if (needle === undefined) return false;
  if (Array.isArray(haystack)) {
    if (!caseInsensitive || typeof needle !== 'string') {
      return haystack.some((item) => item === needle);
    }
    const lower = needle.toLowerCase();
    return haystack.some((item) => typeof item === 'string' && item.toLowerCase() === lower);
  }
  if (typeof haystack === 'string') {
    const needleStr = String(needle ?? '');
    return caseInsensitive
      ? haystack.toLowerCase().includes(needleStr.toLowerCase())
      : haystack.includes(needleStr);
  }
  return false;
}

export const BUILTIN_COLLECTION_DATE_STDLIB_FUNCTIONS: readonly CustomOpenUIFunctionSpec[] = [
  defineOpenUIFunction({
    name: '@FormatDate',
    description: 'Formats an ISO date string or epoch ms using UTC patterns ("YYYY-MM-DD", "YYYY-MM-DD HH:mm") or Intl styles ("short", "medium", "long").',
    fn: (args) => {
      const pattern = typeof args[1] === 'string' && args[1] ? args[1] : 'YYYY-MM-DD';
      const locale = typeof args[2] === 'string' && args[2] ? args[2] : 'en-US';
      return formatOpenUIDate(args[0], pattern, locale);
    },
  }),
  defineOpenUIFunction({
    name: '@RelativeTime',
    description: 'Formats an ISO timestamp or epoch ms relative to an optional reference epoch ms.',
    fn: (args) => {
      const nowMs = typeof args[1] === 'number' ? args[1] : undefined;
      const locale = typeof args[2] === 'string' && args[2] ? args[2] : 'en-US';
      return formatOpenUIRelativeTime(args[0], nowMs, locale);
    },
  }),
  defineOpenUIFunction({
    name: '@Upper',
    description: 'Converts a string to uppercase.',
    fn: (args) => (args[0] === null || args[0] === undefined ? '' : String(args[0]).toUpperCase()),
  }),
  defineOpenUIFunction({
    name: '@Lower',
    description: 'Converts a string to lowercase.',
    fn: (args) => (args[0] === null || args[0] === undefined ? '' : String(args[0]).toLowerCase()),
  }),
  defineOpenUIFunction({
    name: '@Join',
    description:
      'Joins array elements into a delimited string (default separator ", "), or performs an O(N + M) hash join when two row arrays are supplied.',
    fn: (args) => {
      if (Array.isArray(args[0]) && Array.isArray(args[1])) {
        const asRows = (value: readonly JsonValue[]): readonly JsonObject[] =>
          value.filter(
            (item): item is JsonObject => Boolean(item) && typeof item === 'object' && !Array.isArray(item),
          );
        const leftRows = asRows(args[0]);
        const rightRows = asRows(args[1]);
        const leftKey = typeof args[2] === 'string' ? args[2] : '';
        const rightKey = typeof args[3] === 'string' && args[3] ? args[3] : leftKey;
        const joinType = args[4] === 'inner' ? 'inner' : 'left';
        return evaluateOpenUIHashJoin(leftRows, rightRows, leftKey, rightKey, joinType) as unknown as JsonValue;
      }
      if (!Array.isArray(args[0])) return '';
      const sep = typeof args[1] === 'string' ? args[1] : ', ';
      return args[0]
        .filter((v) => v !== null && v !== undefined)
        .map((v) => String(v))
        .join(sep);
    },
  }),
  defineOpenUIFunction({
    name: '@Slice',
    description: 'Returns a bounded slice of an array: @Slice(rows, start, end?).',
    fn: (args) => {
      const start = typeof args[1] === 'number' ? args[1] : 0;
      const end = typeof args[2] === 'number' ? args[2] : undefined;
      return sliceOpenUICollection(args[0], start, end);
    },
  }),
  defineOpenUIFunction({
    name: '@Unique',
    description: 'Deduplicates an array of primitives or objects (optionally by field key).',
    fn: (args) => {
      const field = typeof args[1] === 'string' && args[1] ? args[1] : undefined;
      return uniqueOpenUICollection(args[0], field);
    },
  }),
  defineOpenUIFunction({
    name: '@Contains',
    description: 'Checks whether an array or string contains a target value (optional caseInsensitive boolean).',
    fn: (args) => containsOpenUIValue(args[0], args[1], args[2] === true),
  }),
];
