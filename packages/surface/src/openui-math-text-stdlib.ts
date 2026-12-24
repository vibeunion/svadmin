/**
 * Horizon-26: Zero-Eval OpenUI Weighted Scoring, Financial Growth, Set Similarity & Text Masking Stdlib
 * (`@WeightedAvg`, `@Normalize`, `@Cagr`, `@Jaccard`, `@ZipObject`, `@Initials`, `@MaskMiddle`, `@QueryString`).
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

function clampDecimals(raw: unknown, fallback: number): number {
  const n = toFiniteNumber(raw);
  if (n === null) return fallback;
  return Math.max(0, Math.min(8, Math.trunc(n)));
}

export function weightedAvgOpenUIRows(
  rows: JsonValue | undefined,
  valueField: string,
  weightField: string,
  decimalsRaw?: unknown,
): number {
  if (!Array.isArray(rows) || !valueField || !weightField) return 0;
  if (FORBIDDEN_KEYS.has(valueField) || FORBIDDEN_KEYS.has(weightField)) return 0;
  let weightedSum = 0;
  let totalWeight = 0;
  for (const row of rows) {
    const v = toFiniteNumber(readSafeField(row, valueField));
    const w = toFiniteNumber(readSafeField(row, weightField));
    if (v === null || w === null || w <= 0) continue;
    weightedSum += v * w;
    totalWeight += w;
  }
  if (totalWeight <= 0) return 0;
  return Number((weightedSum / totalWeight).toFixed(clampDecimals(decimalsRaw, 4)));
}

export function normalizeOpenUIValue(
  valRaw: unknown,
  minRaw: unknown,
  maxRaw: unknown,
  decimalsRaw?: unknown,
): number {
  const val = toFiniteNumber(valRaw);
  const min = toFiniteNumber(minRaw);
  const max = toFiniteNumber(maxRaw);
  if (val === null || min === null || max === null || max <= min) return 0;
  const ratio = Math.max(0, Math.min(1, (val - min) / (max - min)));
  return Number(ratio.toFixed(clampDecimals(decimalsRaw, 4)));
}

export function cagrOpenUIValue(
  endRaw: unknown,
  startRaw: unknown,
  periodsRaw: unknown,
  decimalsRaw?: unknown,
): number {
  const endVal = toFiniteNumber(endRaw);
  const startVal = toFiniteNumber(startRaw);
  const periods = toFiniteNumber(periodsRaw);
  if (
    endVal === null ||
    startVal === null ||
    periods === null ||
    startVal <= 0 ||
    endVal <= 0 ||
    periods <= 0
  ) {
    return 0;
  }
  const pct = ((endVal / startVal) ** (1 / periods) - 1) * 100;
  return Number.isFinite(pct) ? Number(pct.toFixed(clampDecimals(decimalsRaw, 2))) : 0;
}

function scalarToken(val: JsonValue): string | null {
  if (val === null || typeof val === 'string' || typeof val === 'number' || typeof val === 'boolean') {
    return `${typeof val}:${String(val)}`;
  }
  return null;
}

export function jaccardOpenUISets(
  leftInput: JsonValue | undefined,
  rightInput: JsonValue | undefined,
  decimalsRaw?: unknown,
): number {
  const left = Array.isArray(leftInput) ? leftInput : [];
  const right = Array.isArray(rightInput) ? rightInput : [];
  const leftSet = new Set<string>();
  const rightSet = new Set<string>();
  for (const item of left) {
    const tok = scalarToken(item);
    if (tok) leftSet.add(tok);
  }
  for (const item of right) {
    const tok = scalarToken(item);
    if (tok) rightSet.add(tok);
  }
  if (leftSet.size === 0 && rightSet.size === 0) return 1;
  let intersection = 0;
  for (const tok of leftSet) {
    if (rightSet.has(tok)) intersection += 1;
  }
  const union = leftSet.size + rightSet.size - intersection;
  if (union <= 0) return 0;
  return Number((intersection / union).toFixed(clampDecimals(decimalsRaw, 4)));
}

export function zipObjectOpenUIArrays(
  keysInput: JsonValue | undefined,
  valuesInput: JsonValue | undefined,
): JsonObject {
  const keys = Array.isArray(keysInput) ? keysInput : [];
  const values = Array.isArray(valuesInput) ? valuesInput : [];
  const out: Record<string, JsonValue> = {};
  const cap = Math.min(keys.length, 256);
  for (let i = 0; i < cap; i += 1) {
    const rawKey = keys[i];
    if (typeof rawKey !== 'string' && typeof rawKey !== 'number') continue;
    const key = String(rawKey).trim();
    if (!key || FORBIDDEN_KEYS.has(key)) continue;
    out[key] = i < values.length ? (values[i] ?? null) : null;
  }
  return out;
}

export function initialsOpenUIText(input: unknown, maxCharsRaw?: unknown): string {
  if (input === null || input === undefined) return '';
  const cleaned = String(input).trim();
  if (!cleaned) return '';
  const maxChars = Math.max(1, Math.min(6, Math.trunc(toFiniteNumber(maxCharsRaw) ?? 2)));
  const words = cleaned.split(/[\s._-]+/u).filter(Boolean);
  if (words.length >= 2) {
    return words
      .slice(0, maxChars)
      .map((w) => [...w][0] ?? '')
      .join('')
      .toUpperCase();
  }
  return [...cleaned].slice(0, maxChars).join('').toUpperCase();
}

export function maskMiddleOpenUIText(
  input: unknown,
  headLenRaw?: unknown,
  tailLenRaw?: unknown,
  maskStrRaw?: unknown,
): string {
  if (input === null || input === undefined) return '';
  const chars = [...String(input)];
  if (chars.length === 0) return '';
  const head = Math.max(0, Math.min(32, Math.trunc(toFiniteNumber(headLenRaw) ?? 3)));
  const tail = Math.max(0, Math.min(32, Math.trunc(toFiniteNumber(tailLenRaw) ?? 3)));
  const mask = typeof maskStrRaw === 'string' && maskStrRaw.length > 0 ? maskStrRaw : '***';
  if (chars.length <= head + tail) {
    return chars.length <= 1 ? mask : `${chars[0]}${mask}`;
  }
  return `${chars.slice(0, head).join('')}${mask}${tail > 0 ? chars.slice(chars.length - tail).join('') : ''}`;
}

export function queryStringOpenUIRecord(input: JsonValue | undefined): string {
  if (!input || typeof input !== 'object' || Array.isArray(input)) return '';
  const pairs: string[] = [];
  for (const [k, v] of Object.entries(input)) {
    const cleanKey = k.trim();
    if (!cleanKey || FORBIDDEN_KEYS.has(cleanKey) || v === null || v === undefined) continue;
    if (typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean') {
      pairs.push(`${encodeURIComponent(cleanKey)}=${encodeURIComponent(String(v))}`);
    }
  }
  return pairs.join('&');
}

export const BUILTIN_MATH_TEXT_STDLIB_FUNCTIONS: readonly CustomOpenUIFunctionSpec[] = [
  defineOpenUIFunction({
    name: '@WeightedAvg',
    description: 'Computes weighted mean sum(v*w)/sum(w) over records: @WeightedAvg(rows, valueField, weightField, decimals?).',
    fn: (args) =>
      weightedAvgOpenUIRows(
        args[0],
        typeof args[1] === 'string' ? args[1] : '',
        typeof args[2] === 'string' ? args[2] : '',
        args[3],
      ),
  }),
  defineOpenUIFunction({
    name: '@Normalize',
    description: 'Clamps and min-max normalizes a number into [0..1]: @Normalize(val, min, max, decimals?).',
    fn: (args) => normalizeOpenUIValue(args[0], args[1], args[2], args[3]),
  }),
  defineOpenUIFunction({
    name: '@Cagr',
    description: 'Computes compound growth rate percentage ((end/start)^(1/periods)-1)*100: @Cagr(end, start, periods, decimals?).',
    fn: (args) => cagrOpenUIValue(args[0], args[1], args[2], args[3]),
  }),
  defineOpenUIFunction({
    name: '@Jaccard',
    description: 'Computes Jaccard set similarity |A∩B|/|A∪B| in [0..1]: @Jaccard(left, right, decimals?).',
    fn: (args) => jaccardOpenUISets(args[0], args[1], args[2]),
  }),
  defineOpenUIFunction({
    name: '@ZipObject',
    description: 'Builds a prototype-safe record pairing keys[] with values[]: @ZipObject(keys, values).',
    fn: (args) => zipObjectOpenUIArrays(args[0], args[1]),
  }),
  defineOpenUIFunction({
    name: '@Initials',
    description: 'Extracts uppercase avatar/entity initials (1..6 chars): @Initials(name, maxChars?).',
    fn: (args) => initialsOpenUIText(args[0], args[1]),
  }),
  defineOpenUIFunction({
    name: '@MaskMiddle',
    description: 'Redacts middle characters of IDs/tokens/emails: @MaskMiddle(text, headLen?, tailLen?, mask?).',
    fn: (args) => maskMiddleOpenUIText(args[0], args[1], args[2], args[3]),
  }),
  defineOpenUIFunction({
    name: '@QueryString',
    description: 'Serializes flat scalar object fields into a URL-encoded query string: @QueryString(record).',
    fn: (args) => queryStringOpenUIRecord(args[0]),
  }),
];
