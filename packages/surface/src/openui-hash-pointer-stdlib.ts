/**
 * Horizon-31: Zero-Eval OpenUI FNV-1a Hash, RFC 6901 JSON Pointer, CJK+ASCII Token Estimator,
 * Throughput Rate Formatter, Signed Byte Delta, GroupSum Dictionary, MovingAvg & Email Masking Stdlib
 * (`@Fnv1aHash`, `@JsonPointer`, `@EstimateTokens`, `@FormatRate`, `@HumanizeBytesDelta`, `@GroupSum`, `@MovingAvg`, `@MaskEmail`)
 * — reaching 117 built-in extended zero-eval stdlib functions!
 */

import { defineOpenUIFunction, type CustomOpenUIFunctionSpec } from './openui-lang-v1.js';
import type { JsonObject, JsonValue } from './types.js';

const FORBIDDEN_KEYS = new Set(['__proto__', 'prototype', 'constructor']);

export function fnv1aHashOpenUI(raw: unknown): string {
  const text = String(raw ?? '').slice(0, 8192);
  const bytes = new TextEncoder().encode(text);
  let hash = 0x811c9dc5;
  for (let i = 0; i < bytes.length; i += 1) {
    hash ^= bytes[i] ?? 0;
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return (hash >>> 0).toString(16).padStart(8, '0');
}

export function jsonPointerOpenUI(
  target: JsonValue | undefined,
  pointerRaw: unknown,
  fallback: JsonValue = null,
): JsonValue {
  if (typeof pointerRaw !== 'string') return fallback;
  if (pointerRaw === '') return target ?? fallback;
  if (!pointerRaw.startsWith('/')) return fallback;

  const segments = pointerRaw
    .slice(1)
    .split('/')
    .map((seg) => seg.replaceAll('~1', '/').replaceAll('~0', '~'));

  let cur: JsonValue | undefined = target;
  for (const seg of segments) {
    if (cur === null || cur === undefined || FORBIDDEN_KEYS.has(seg)) {
      return fallback;
    }
    if (Array.isArray(cur)) {
      if (!/^\d+$/u.test(seg)) return fallback;
      const idx = Number(seg);
      if (idx < 0 || idx >= cur.length) return fallback;
      cur = cur[idx];
    } else if (typeof cur === 'object') {
      const rec = cur as Record<string, JsonValue>;
      if (!Object.hasOwn(rec, seg)) return fallback;
      cur = rec[seg];
    } else {
      return fallback;
    }
  }
  return cur ?? fallback;
}

const CJK_RE = /[\u2E80-\u9FFF\uAC00-\uD7AF\uF900-\uFAFF]/gu;

export function estimateTokensOpenUI(raw: unknown): number {
  const text = String(raw ?? '').trim();
  if (!text) return 0;
  const cjkMatches = text.match(CJK_RE);
  const cjkCount = cjkMatches ? cjkMatches.length : 0;
  const nonCjk = text.replace(CJK_RE, '');
  const asciiTokens = Math.ceil(nonCjk.length / 4);
  const cjkTokens = Math.ceil(cjkCount * 1.3);
  return Math.max(1, asciiTokens + cjkTokens);
}

export function formatRateOpenUI(
  countRaw: unknown,
  unitRaw?: unknown,
  decimalsRaw?: unknown,
): string {
  const n = typeof countRaw === 'number' && Number.isFinite(countRaw) ? countRaw : Number(countRaw);
  const unit = typeof unitRaw === 'string' && unitRaw.trim() ? unitRaw.trim() : 'req/s';
  if (!Number.isFinite(n)) return `0 ${unit}`;
  const dec =
    typeof decimalsRaw === 'number' && Number.isFinite(decimalsRaw)
      ? Math.max(0, Math.min(4, Math.trunc(decimalsRaw)))
      : 1;
  const abs = Math.abs(n);
  let numStr: string;
  if (abs >= 1_000_000) numStr = `${Number((n / 1_000_000).toFixed(dec))}M`;
  else if (abs >= 1_000) numStr = `${Number((n / 1_000).toFixed(dec))}K`;
  else numStr = String(Number(n.toFixed(dec)));
  return `${numStr} ${unit}`;
}

const BYTE_UNITS = ['B', 'KB', 'MB', 'GB', 'TB'] as const;

export function humanizeBytesDeltaOpenUI(afterRaw: unknown, beforeRaw: unknown): string {
  const after = typeof afterRaw === 'number' && Number.isFinite(afterRaw) ? afterRaw : Number(afterRaw ?? 0);
  const before = typeof beforeRaw === 'number' && Number.isFinite(beforeRaw) ? beforeRaw : Number(beforeRaw ?? 0);
  if (!Number.isFinite(after) || !Number.isFinite(before)) return '0 B';
  const diff = after - before;
  if (diff === 0) return '0 B';
  const sign = diff > 0 ? '+' : '-';
  let val = Math.abs(diff);
  let uIdx = 0;
  while (val >= 1024 && uIdx < BYTE_UNITS.length - 1) {
    val /= 1024;
    uIdx += 1;
  }
  const formatted = uIdx === 0 ? String(Math.round(val)) : String(Number(val.toFixed(2)));
  return `${sign}${formatted} ${BYTE_UNITS[uIdx]}`;
}

export function groupSumOpenUI(
  rowsInput: JsonValue | undefined,
  groupFieldRaw: unknown,
  valueFieldRaw: unknown,
): JsonObject {
  const out: Record<string, number> = {};
  if (!Array.isArray(rowsInput)) return out;
  const gField = String(groupFieldRaw ?? '').trim();
  const vField = String(valueFieldRaw ?? '').trim();
  if (!gField || !vField || FORBIDDEN_KEYS.has(gField) || FORBIDDEN_KEYS.has(vField)) return out;

  for (const row of rowsInput) {
    if (!row || typeof row !== 'object' || Array.isArray(row)) continue;
    const rec = row as Record<string, JsonValue>;
    const key = String(rec[gField] ?? '').trim();
    if (!key || FORBIDDEN_KEYS.has(key)) continue;
    const rawVal = rec[vField];
    const num = typeof rawVal === 'number' && Number.isFinite(rawVal) ? rawVal : Number(rawVal ?? 0);
    if (!Number.isFinite(num)) continue;
    out[key] = Number(((out[key] ?? 0) + num).toFixed(4));
  }
  return out;
}

export function movingAvgOpenUI(
  rowsInput: JsonValue | undefined,
  windowRaw?: unknown,
  fieldRaw?: unknown,
): JsonValue[] {
  if (!Array.isArray(rowsInput) || rowsInput.length === 0) return [];
  const win =
    typeof windowRaw === 'number' && Number.isFinite(windowRaw)
      ? Math.max(1, Math.min(64, Math.trunc(windowRaw)))
      : 3;
  const field = typeof fieldRaw === 'string' && fieldRaw.trim() ? fieldRaw.trim() : '';
  if (field && FORBIDDEN_KEYS.has(field)) return [];

  const nums: number[] = [];
  for (const item of rowsInput) {
    const raw =
      field && item && typeof item === 'object' && !Array.isArray(item)
        ? (item as Record<string, JsonValue>)[field]
        : item;
    const n = typeof raw === 'number' && Number.isFinite(raw) ? raw : Number(raw);
    if (Number.isFinite(n)) nums.push(n);
  }

  const out: number[] = [];
  let running = 0;
  for (let i = 0; i < nums.length; i += 1) {
    running += nums[i] ?? 0;
    if (i >= win) {
      running -= nums[i - win] ?? 0;
    }
    const denom = Math.min(i + 1, win);
    out.push(Number((running / denom).toFixed(2)));
  }
  return out;
}

export function maskEmailOpenUI(raw: unknown): string {
  const s = String(raw ?? '').trim();
  const atIdx = s.indexOf('@');
  if (atIdx <= 0 || atIdx !== s.lastIndexOf('@') || atIdx >= s.length - 2) return '***';
  const local = s.slice(0, atIdx);
  const domain = s.slice(atIdx + 1);
  if (local.length <= 1) return `*@${domain}`;
  if (local.length === 2) return `${local[0]}*@${domain}`;
  return `${local[0]}***${local.at(-1)}@${domain}`;
}

export const BUILTIN_HASH_POINTER_STDLIB_FUNCTIONS: readonly CustomOpenUIFunctionSpec[] = [
  defineOpenUIFunction({
    name: '@Fnv1aHash',
    description: 'Computes deterministic 32-bit FNV-1a 8-char hex digest: @Fnv1aHash(text).',
    fn: (args) => fnv1aHashOpenUI(args[0]),
  }),
  defineOpenUIFunction({
    name: '@JsonPointer',
    description: 'Prototype-safe RFC 6901 JSON Pointer deep lookup: @JsonPointer(obj, "/a/b/0", fallback?).',
    fn: (args) => jsonPointerOpenUI(args[0], args[1], args[2] ?? null),
  }),
  defineOpenUIFunction({
    name: '@EstimateTokens',
    description: 'Estimates CJK + ASCII LLM prompt/context token count: @EstimateTokens(text).',
    fn: (args) => estimateTokensOpenUI(args[0]),
  }),
  defineOpenUIFunction({
    name: '@FormatRate',
    description: 'Formats compact throughput rate with unit: @FormatRate(count, unit?, decimals?).',
    fn: (args) => formatRateOpenUI(args[0], args[1], args[2]),
  }),
  defineOpenUIFunction({
    name: '@HumanizeBytesDelta',
    description: 'Formats signed binary byte delta (+2.5 MB, -512 KB): @HumanizeBytesDelta(afterBytes, beforeBytes).',
    fn: (args) => humanizeBytesDeltaOpenUI(args[0], args[1]),
  }),
  defineOpenUIFunction({
    name: '@GroupSum',
    description: 'Aggregates numeric sums by group key into { [group]: sum }: @GroupSum(rows, groupField, valueField).',
    fn: (args) => groupSumOpenUI(args[0], args[1], args[2]),
  }),
  defineOpenUIFunction({
    name: '@MovingAvg',
    description: 'Computes k-period simple moving average array: @MovingAvg(rows, windowSize?, field?).',
    fn: (args) => movingAvgOpenUI(args[0], args[1], args[2]),
  }),
  defineOpenUIFunction({
    name: '@MaskEmail',
    description: 'Masks email local-part while preserving domain (a***z@domain): @MaskEmail(email).',
    fn: (args) => maskEmailOpenUI(args[0]),
  }),
];
