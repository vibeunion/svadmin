/**
 * Horizon-18 `h18-8`: Zero-Eval OpenUI Formatting & Control-Flow Standard Library
 * (`@FormatNumber`, `@FormatCurrency`, `@FormatPercent`, `@FormatCompact`, `@Coalesce`, `@If`, `@Truncate`).
 */

import {
  defineOpenUIFunction,
  isTruthyOpenUIValue,
  type CustomOpenUIFunctionSpec,
} from './openui-lang-v1.js';
import type { JsonValue } from './types.js';

function toFiniteNumber(raw: JsonValue | undefined): number | null {
  if (typeof raw === 'number' && Number.isFinite(raw)) return raw;
  if (typeof raw === 'string' && raw.trim() !== '') {
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

export function formatOpenUINumber(
  raw: JsonValue | undefined,
  decimals?: number,
  locale = 'en-US',
): string {
  const num = toFiniteNumber(raw);
  if (num === null) return '';
  const digits =
    decimals !== undefined && Number.isFinite(decimals)
      ? Math.min(8, Math.max(0, Math.trunc(decimals)))
      : undefined;
  try {
    return new Intl.NumberFormat(locale, {
      ...(digits !== undefined
        ? { minimumFractionDigits: digits, maximumFractionDigits: digits }
        : { maximumFractionDigits: 2 }),
    }).format(num);
  } catch {
    return digits !== undefined ? num.toFixed(digits) : String(num);
  }
}

export function formatOpenUICurrency(
  raw: JsonValue | undefined,
  currency = 'USD',
  locale = 'en-US',
  decimals?: number,
): string {
  const num = toFiniteNumber(raw);
  if (num === null) return '';
  const code = currency.trim().toUpperCase() || 'USD';
  const digits =
    decimals !== undefined && Number.isFinite(decimals)
      ? Math.min(6, Math.max(0, Math.trunc(decimals)))
      : undefined;
  try {
    return new Intl.NumberFormat(locale, {
      style: 'currency',
      currency: code,
      ...(digits !== undefined
        ? { minimumFractionDigits: digits, maximumFractionDigits: digits }
        : {}),
    }).format(num);
  } catch {
    return `${code} ${num.toFixed(digits ?? 2)}`;
  }
}

export function formatOpenUIPercent(
  raw: JsonValue | undefined,
  decimals = 1,
  scale: '1' | '100' = '1',
): string {
  const num = toFiniteNumber(raw);
  if (num === null) return '';
  const digits = Number.isFinite(decimals) ? Math.min(6, Math.max(0, Math.trunc(decimals))) : 1;
  const pct = scale === '100' ? num : num * 100;
  return `${pct.toFixed(digits)}%`;
}

export function formatOpenUICompact(raw: JsonValue | undefined, locale = 'en-US'): string {
  const num = toFiniteNumber(raw);
  if (num === null) return '';
  try {
    return new Intl.NumberFormat(locale, {
      notation: 'compact',
      maximumFractionDigits: 1,
    }).format(num);
  } catch {
    return String(num);
  }
}

export function coalesceOpenUIValues(args: readonly JsonValue[]): JsonValue {
  for (const val of args) {
    if (val !== null && val !== undefined && val !== '') {
      return val;
    }
  }
  return null;
}

export function truncateOpenUIText(
  raw: JsonValue | undefined,
  maxChars = 60,
  ellipsis = '…',
): string {
  if (raw === null || raw === undefined) return '';
  const text = String(raw);
  const cap = Number.isFinite(maxChars) ? Math.max(1, Math.trunc(maxChars)) : 60;
  const chars = [...text];
  if (chars.length <= cap) return text;
  return `${chars.slice(0, cap).join('')}${ellipsis}`;
}

export const BUILTIN_STDLIB_FUNCTIONS: readonly CustomOpenUIFunctionSpec[] = [
  defineOpenUIFunction({
    name: '@FormatNumber',
    description: 'Formats a number with locale grouping and optional fixed decimal places.',
    fn: (args) => {
      const decimals = typeof args[1] === 'number' ? args[1] : undefined;
      const locale = typeof args[2] === 'string' && args[2] ? args[2] : 'en-US';
      return formatOpenUINumber(args[0], decimals, locale);
    },
  }),
  defineOpenUIFunction({
    name: '@FormatCurrency',
    description: 'Formats a numeric amount as ISO-4217 currency (default "USD", "en-US").',
    fn: (args) => {
      const currency = typeof args[1] === 'string' && args[1] ? args[1] : 'USD';
      const locale = typeof args[2] === 'string' && args[2] ? args[2] : 'en-US';
      const decimals = typeof args[3] === 'number' ? args[3] : undefined;
      return formatOpenUICurrency(args[0], currency, locale, decimals);
    },
  }),
  defineOpenUIFunction({
    name: '@FormatPercent',
    description: 'Formats a ratio (0.184 -> "18.4%") or 0..100 percentage when scale="100".',
    fn: (args) => {
      const decimals = typeof args[1] === 'number' ? args[1] : 1;
      const scale = args[2] === '100' || args[2] === 100 ? '100' : '1';
      return formatOpenUIPercent(args[0], decimals, scale);
    },
  }),
  defineOpenUIFunction({
    name: '@FormatCompact',
    description: 'Formats large numbers using compact notation (1420000 -> "1.4M").',
    fn: (args) => {
      const locale = typeof args[1] === 'string' && args[1] ? args[1] : 'en-US';
      return formatOpenUICompact(args[0], locale);
    },
  }),
  defineOpenUIFunction({
    name: '@Coalesce',
    description: 'Returns the first non-null, non-empty argument.',
    fn: (args) => coalesceOpenUIValues(args),
  }),
  defineOpenUIFunction({
    name: '@If',
    description: 'Evaluates a zero-eval conditional branch: @If(cond, thenVal, elseVal?).',
    fn: (args) => (isTruthyOpenUIValue(args[0]) ? (args[1] ?? null) : (args[2] ?? null)),
  }),
  defineOpenUIFunction({
    name: '@Truncate',
    description: 'Truncates text by Unicode code-point count with configurable ellipsis.',
    fn: (args) => {
      const maxChars = typeof args[1] === 'number' ? args[1] : 60;
      const ellipsis = typeof args[2] === 'string' ? args[2] : '…';
      return truncateOpenUIText(args[0], maxChars, ellipsis);
    },
  }),
];
