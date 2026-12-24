/**
 * Horizon-33: Zero-Eval OpenUI Queue Drain ETA, Expiry Countdown, HTTP Status Class,
 * Secret Prefix Masking, Grouped Min/Max & Running Cumulative Sum Stdlib
 * (`@DrainEtaMinutes`, `@DaysUntil`, `@IsExpired`, `@HttpStatusClass`, `@MaskSecret`, `@GroupMax`, `@GroupMin`, `@CumSum`)
 * — reaching 133 built-in extended zero-eval stdlib functions!
 */

import { defineOpenUIFunction, type CustomOpenUIFunctionSpec } from './openui-lang-v1.js';
import type { JsonObject, JsonValue } from './types.js';

const FORBIDDEN_KEYS = new Set(['__proto__', 'prototype', 'constructor']);
const MS_PER_DAY = 86_400_000;

export function drainEtaMinutesOpenUI(
  backlogRaw: unknown,
  consumeRatePerSecRaw: unknown,
  publishRatePerSecRaw?: unknown,
  decimalsRaw?: unknown,
): number {
  const backlog =
    typeof backlogRaw === 'number' && Number.isFinite(backlogRaw) ? backlogRaw : Number(backlogRaw);
  if (!Number.isFinite(backlog) || backlog <= 0) return 0;

  const consumeRate =
    typeof consumeRatePerSecRaw === 'number' && Number.isFinite(consumeRatePerSecRaw)
      ? consumeRatePerSecRaw
      : Number(consumeRatePerSecRaw);
  const publishRate =
    publishRatePerSecRaw === undefined || publishRatePerSecRaw === null
      ? 0
      : typeof publishRatePerSecRaw === 'number' && Number.isFinite(publishRatePerSecRaw)
        ? publishRatePerSecRaw
        : Number(publishRatePerSecRaw);

  if (!Number.isFinite(consumeRate) || !Number.isFinite(publishRate)) return -1;
  const netPerSec = consumeRate - publishRate;
  if (netPerSec <= 0) return -1;

  const dec =
    typeof decimalsRaw === 'number' && Number.isFinite(decimalsRaw)
      ? Math.max(0, Math.min(4, Math.trunc(decimalsRaw)))
      : 1;
  return Number((backlog / (netPerSec * 60)).toFixed(dec));
}

function parseTimestampMs(raw: unknown): number | null {
  if (typeof raw === 'number' && Number.isFinite(raw)) {
    return raw;
  }
  if (typeof raw === 'string' && raw.trim().length > 0) {
    const trimmed = raw.trim();
    const numeric = Number(trimmed);
    if (Number.isFinite(numeric)) return numeric;
    const parsed = Date.parse(trimmed);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

export function daysUntilOpenUI(targetRaw: unknown, nowRaw?: unknown): number {
  const targetMs = parseTimestampMs(targetRaw);
  if (targetMs === null) return 0;
  const nowMs = nowRaw !== undefined && nowRaw !== null ? parseTimestampMs(nowRaw) : Date.now();
  if (nowMs === null) return 0;
  return Math.floor((targetMs - nowMs) / MS_PER_DAY);
}

export function isExpiredOpenUI(targetRaw: unknown, nowRaw?: unknown): boolean {
  const targetMs = parseTimestampMs(targetRaw);
  if (targetMs === null) return false;
  const nowMs = nowRaw !== undefined && nowRaw !== null ? parseTimestampMs(nowRaw) : Date.now();
  if (nowMs === null) return false;
  return targetMs <= nowMs;
}

export function httpStatusClassOpenUI(codeRaw: unknown): string {
  const code =
    typeof codeRaw === 'number' && Number.isFinite(codeRaw) ? Math.trunc(codeRaw) : Math.trunc(Number(codeRaw));
  if (!Number.isFinite(code)) return 'unknown';
  if (code >= 100 && code < 200) return 'informational';
  if (code >= 200 && code < 300) return 'success';
  if (code >= 300 && code < 400) return 'redirect';
  if (code >= 400 && code < 500) return 'client-error';
  if (code >= 500 && code < 600) return 'server-error';
  return 'unknown';
}

export function maskSecretOpenUI(secretRaw: unknown, prefixLenRaw?: unknown): string {
  const secret = String(secretRaw ?? '');
  if (secret.length === 0) return '';
  const prefixLen =
    typeof prefixLenRaw === 'number' && Number.isFinite(prefixLenRaw)
      ? Math.max(0, Math.min(12, Math.trunc(prefixLenRaw)))
      : 4;
  if (secret.length <= prefixLen + 4) {
    return '••••••••';
  }
  return `${secret.slice(0, prefixLen)}••••••••`;
}

function groupExtremumOpenUI(
  rowsInput: JsonValue | undefined,
  groupFieldRaw: unknown,
  valueFieldRaw: unknown,
  mode: 'max' | 'min',
): JsonObject {
  if (!Array.isArray(rowsInput) || rowsInput.length === 0) return {};
  const groupField = typeof groupFieldRaw === 'string' ? groupFieldRaw.trim() : '';
  const valueField = typeof valueFieldRaw === 'string' ? valueFieldRaw.trim() : '';
  if (!groupField || !valueField) return {};
  if (FORBIDDEN_KEYS.has(groupField) || FORBIDDEN_KEYS.has(valueField)) return {};

  const acc = new Map<string, number>();
  for (const row of rowsInput) {
    if (!row || typeof row !== 'object' || Array.isArray(row)) continue;
    const rec = row as Record<string, JsonValue>;
    const rawGroup = rec[groupField];
    const groupKey = String(rawGroup ?? '').trim();
    if (!groupKey || FORBIDDEN_KEYS.has(groupKey)) continue;
    const rawVal = rec[valueField];
    const num = typeof rawVal === 'number' && Number.isFinite(rawVal) ? rawVal : Number(rawVal);
    if (!Number.isFinite(num)) continue;
    const prev = acc.get(groupKey);
    if (prev === undefined) {
      acc.set(groupKey, num);
    } else if (mode === 'max' && num > prev) {
      acc.set(groupKey, num);
    } else if (mode === 'min' && num < prev) {
      acc.set(groupKey, num);
    }
  }

  const out: Record<string, JsonValue> = {};
  for (const [k, v] of acc.entries()) {
    out[k] = v;
  }
  return out;
}

export function groupMaxOpenUI(
  rowsInput: JsonValue | undefined,
  groupFieldRaw: unknown,
  valueFieldRaw: unknown,
): JsonObject {
  return groupExtremumOpenUI(rowsInput, groupFieldRaw, valueFieldRaw, 'max');
}

export function groupMinOpenUI(
  rowsInput: JsonValue | undefined,
  groupFieldRaw: unknown,
  valueFieldRaw: unknown,
): JsonObject {
  return groupExtremumOpenUI(rowsInput, groupFieldRaw, valueFieldRaw, 'min');
}

export function cumSumOpenUI(
  rowsInput: JsonValue | undefined,
  fieldRaw?: unknown,
  decimalsRaw?: unknown,
): number[] {
  if (!Array.isArray(rowsInput) || rowsInput.length === 0) return [];
  const field = typeof fieldRaw === 'string' && fieldRaw.trim() ? fieldRaw.trim() : '';
  if (field && FORBIDDEN_KEYS.has(field)) return [];
  const dec =
    typeof decimalsRaw === 'number' && Number.isFinite(decimalsRaw)
      ? Math.max(0, Math.min(6, Math.trunc(decimalsRaw)))
      : 4;

  const out: number[] = [];
  let running = 0;
  for (const item of rowsInput) {
    const raw =
      field && item && typeof item === 'object' && !Array.isArray(item)
        ? (item as Record<string, JsonValue>)[field]
        : item;
    const num = typeof raw === 'number' && Number.isFinite(raw) ? raw : Number(raw);
    if (!Number.isFinite(num)) continue;
    running += num;
    out.push(Number(running.toFixed(dec)));
  }
  return out;
}

export const BUILTIN_WEBHOOK_QUEUE_COMPLIANCE_STDLIB_FUNCTIONS: readonly CustomOpenUIFunctionSpec[] = [
  defineOpenUIFunction({
    name: '@DrainEtaMinutes',
    description:
      'Computes net queue backlog drain ETA in minutes (-1 if stalled/growing): @DrainEtaMinutes(backlog, consumeRatePerSec, publishRatePerSec?, decimals?).',
    fn: (args) => drainEtaMinutesOpenUI(args[0], args[1], args[2], args[3]),
  }),
  defineOpenUIFunction({
    name: '@DaysUntil',
    description:
      'Computes signed integer days remaining until target ISO/epoch timestamp: @DaysUntil(targetIsoOrMs, nowIsoOrMs?).',
    fn: (args) => daysUntilOpenUI(args[0], args[1]),
  }),
  defineOpenUIFunction({
    name: '@IsExpired',
    description:
      'Checks whether target ISO/epoch timestamp has expired (<= reference time): @IsExpired(targetIsoOrMs, nowIsoOrMs?).',
    fn: (args) => isExpiredOpenUI(args[0], args[1]),
  }),
  defineOpenUIFunction({
    name: '@HttpStatusClass',
    description:
      'Classifies HTTP status code into informational | success | redirect | client-error | server-error | unknown: @HttpStatusClass(code).',
    fn: (args) => httpStatusClassOpenUI(args[0]),
  }),
  defineOpenUIFunction({
    name: '@MaskSecret',
    description:
      'Masks API keys or secret tokens keeping at most a non-sensitive prefix: @MaskSecret(secret, visiblePrefixLen?).',
    fn: (args) => maskSecretOpenUI(args[0], args[1]),
  }),
  defineOpenUIFunction({
    name: '@GroupMax',
    description:
      'Computes prototype-safe maximum numeric value per group key: @GroupMax(rows, groupField, valueField).',
    fn: (args) => groupMaxOpenUI(args[0], args[1], args[2]),
  }),
  defineOpenUIFunction({
    name: '@GroupMin',
    description:
      'Computes prototype-safe minimum numeric value per group key: @GroupMin(rows, groupField, valueField).',
    fn: (args) => groupMinOpenUI(args[0], args[1], args[2]),
  }),
  defineOpenUIFunction({
    name: '@CumSum',
    description:
      'Computes running cumulative sum series across numbers or object field rows: @CumSum(rows, field?, decimals?).',
    fn: (args) => cumSumOpenUI(args[0], args[1], args[2]),
  }),
];
