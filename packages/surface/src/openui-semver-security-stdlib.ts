/**
 * Horizon-29: Zero-Eval OpenUI SemVer, IRR/Payback Financial Return, Min-Max Scaling,
 * Frequency Table, Relational KeyJoin, PII/Secret Redaction & Cron Humanizer Stdlib
 * (`@SemverCompare`, `@Irr`, `@PaybackPeriod`, `@MinMaxScale`, `@FreqTable`, `@KeyJoin`, `@RedactSensitive`, `@ParseCronSummary`)
 * — reaching the 100-function built-in extended zero-eval stdlib milestone!
 */

import { defineOpenUIFunction, type CustomOpenUIFunctionSpec } from './openui-lang-v1.js';
import type { JsonObject, JsonValue } from './types.js';

const FORBIDDEN_KEYS = new Set(['__proto__', 'prototype', 'constructor']);
const MAX_ROWS = 500;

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

function normalizeZero(n: number): number {
  return Object.is(n, -0) ? 0 : n;
}

interface ParsedSemver {
  readonly major: number;
  readonly minor: number;
  readonly patch: number;
  readonly prerelease: readonly (string | number)[];
}

function parseSemver(raw: unknown): ParsedSemver | null {
  const s = String(raw ?? '').trim().replace(/^v/iu, '');
  const match = /^(\d+)(?:\.(\d+))?(?:\.(\d+))?(?:-([0-9A-Za-z.-]+))?(?:\+[0-9A-Za-z.-]+)?$/u.exec(s);
  if (!match) return null;
  const major = Number(match[1] ?? 0);
  const minor = Number(match[2] ?? 0);
  const patch = Number(match[3] ?? 0);
  const prerelease = match[4]
    ? match[4].split('.').map((seg) => (/^\d+$/u.test(seg) ? Number(seg) : seg))
    : [];
  return { major, minor, patch, prerelease };
}

export function semverCompareOpenUI(aRaw: unknown, bRaw: unknown): -1 | 0 | 1 {
  const a = parseSemver(aRaw);
  const b = parseSemver(bRaw);
  if (!a && !b) return 0;
  if (!a) return -1;
  if (!b) return 1;
  if (a.major !== b.major) return a.major > b.major ? 1 : -1;
  if (a.minor !== b.minor) return a.minor > b.minor ? 1 : -1;
  if (a.patch !== b.patch) return a.patch > b.patch ? 1 : -1;
  if (a.prerelease.length === 0 && b.prerelease.length === 0) return 0;
  if (a.prerelease.length === 0) return 1;
  if (b.prerelease.length === 0) return -1;
  const len = Math.max(a.prerelease.length, b.prerelease.length);
  for (let i = 0; i < len; i += 1) {
    const pa = a.prerelease[i];
    const pb = b.prerelease[i];
    if (pa === undefined) return -1;
    if (pb === undefined) return 1;
    if (pa === pb) continue;
    if (typeof pa === 'number' && typeof pb === 'number') return pa > pb ? 1 : -1;
    if (typeof pa === 'number') return -1;
    if (typeof pb === 'number') return 1;
    return pa > pb ? 1 : -1;
  }
  return 0;
}

export function irrOpenUICashflows(
  cashflowsInput: JsonValue | undefined,
  decimalsRaw?: unknown,
): number | null {
  if (!Array.isArray(cashflowsInput) || cashflowsInput.length < 2) return null;
  const cfs = cashflowsInput.slice(0, MAX_ROWS).map((v) => toFiniteNumber(v) ?? 0);
  const hasPos = cfs.some((v) => v > 0);
  const hasNeg = cfs.some((v) => v < 0);
  if (!hasPos || !hasNeg) return null;

  const npvAt = (r: number): number => {
    let acc = 0;
    for (let t = 0; t < cfs.length; t += 1) {
      acc += (cfs[t] ?? 0) / (1 + r) ** t;
    }
    return acc;
  };

  let low = -0.95;
  let high = 10;
  let fLow = npvAt(low);
  let fHigh = npvAt(high);
  if (fLow * fHigh > 0) return null;

  for (let iter = 0; iter < 80; iter += 1) {
    const mid = (low + high) / 2;
    const fMid = npvAt(mid);
    if (Math.abs(fMid) < 1e-9) {
      low = mid;
      high = mid;
      break;
    }
    if (fLow * fMid <= 0) {
      high = mid;
      fHigh = fMid;
    } else {
      low = mid;
      fLow = fMid;
    }
  }
  void fHigh;
  const pct = ((low + high) / 2) * 100;
  return normalizeZero(Number(pct.toFixed(clampDecimals(decimalsRaw, 2))));
}

export function paybackPeriodOpenUICashflows(
  cashflowsInput: JsonValue | undefined,
  decimalsRaw?: unknown,
): number {
  if (!Array.isArray(cashflowsInput) || cashflowsInput.length === 0) return -1;
  const cfs = cashflowsInput.slice(0, MAX_ROWS).map((v) => toFiniteNumber(v) ?? 0);
  const dec = clampDecimals(decimalsRaw, 2);
  let cumulative = 0;
  for (let t = 0; t < cfs.length; t += 1) {
    const cf = cfs[t] ?? 0;
    const nextCum = cumulative + cf;
    if (nextCum >= 0) {
      if (t === 0) return 0;
      const fraction = cf > 0 ? Math.abs(cumulative) / cf : 0;
      return normalizeZero(Number((t - 1 + fraction).toFixed(dec)));
    }
    cumulative = nextCum;
  }
  return -1;
}

export function minMaxScaleOpenUISeries(
  rowsInput: JsonValue | undefined,
  field?: string,
  minTargetRaw?: unknown,
  maxTargetRaw?: unknown,
  decimalsRaw?: unknown,
): number[] {
  if (!Array.isArray(rowsInput) || rowsInput.length === 0) return [];
  if (field && FORBIDDEN_KEYS.has(field)) return [];
  const vals: number[] = [];
  for (const item of rowsInput.slice(0, MAX_ROWS)) {
    const raw = field ? readSafeField(item, field) : item;
    const n = toFiniteNumber(raw);
    if (n !== null) vals.push(n);
  }
  if (vals.length === 0) return [];
  const minT = toFiniteNumber(minTargetRaw) ?? 0;
  const maxT = toFiniteNumber(maxTargetRaw) ?? 100;
  const dec = clampDecimals(decimalsRaw, 2);
  const minV = Math.min(...vals);
  const maxV = Math.max(...vals);
  if (minV === maxV) return vals.map(() => normalizeZero(Number(minT.toFixed(dec))));
  const spanV = maxV - minV;
  const spanT = maxT - minT;
  return vals.map((v) =>
    normalizeZero(Number((minT + ((v - minV) / spanV) * spanT).toFixed(dec))),
  );
}

export function freqTableOpenUIRows(
  rowsInput: JsonValue | undefined,
  field: string,
  limitRaw?: unknown,
  decimalsRaw?: unknown,
): JsonObject[] {
  if (!Array.isArray(rowsInput) || rowsInput.length === 0 || !field || FORBIDDEN_KEYS.has(field)) {
    return [];
  }
  const counts = new Map<string, number>();
  let total = 0;
  for (const row of rowsInput.slice(0, MAX_ROWS)) {
    const raw = readSafeField(row, field);
    if (raw === undefined || raw === null) continue;
    const key = String(raw);
    counts.set(key, (counts.get(key) ?? 0) + 1);
    total += 1;
  }
  if (total === 0) return [];
  const dec = clampDecimals(decimalsRaw, 1);
  const limit = Math.max(1, Math.min(50, Math.trunc(toFiniteNumber(limitRaw) ?? 20)));
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .slice(0, limit)
    .map(([value, count]) => ({
      value,
      count,
      ratioPct: Number(((count / total) * 100).toFixed(dec)),
    }));
}

export function keyJoinOpenUIRows(
  leftInput: JsonValue | undefined,
  rightInput: JsonValue | undefined,
  leftKey: string,
  rightKey: string,
  prefixRaw?: unknown,
): JsonObject[] {
  if (!Array.isArray(leftInput) || leftInput.length === 0) return [];
  if (!leftKey || !rightKey || FORBIDDEN_KEYS.has(leftKey) || FORBIDDEN_KEYS.has(rightKey)) {
    return [];
  }
  const prefix = typeof prefixRaw === 'string' ? prefixRaw : '';
  const rightIndex = new Map<string, Record<string, JsonValue>>();
  if (Array.isArray(rightInput)) {
    for (const rItem of rightInput.slice(0, MAX_ROWS)) {
      if (!rItem || typeof rItem !== 'object' || Array.isArray(rItem)) continue;
      const rk = readSafeField(rItem, rightKey);
      if (rk === undefined || rk === null) continue;
      const kStr = String(rk);
      if (!rightIndex.has(kStr)) {
        rightIndex.set(kStr, rItem as Record<string, JsonValue>);
      }
    }
  }

  const out: JsonObject[] = [];
  for (const lItem of leftInput.slice(0, MAX_ROWS)) {
    if (!lItem || typeof lItem !== 'object' || Array.isArray(lItem)) continue;
    const merged: Record<string, JsonValue> = {};
    for (const [k, v] of Object.entries(lItem as Record<string, JsonValue>)) {
      if (!FORBIDDEN_KEYS.has(k)) merged[k] = v;
    }
    const lk = readSafeField(lItem, leftKey);
    const match = lk !== undefined && lk !== null ? rightIndex.get(String(lk)) : undefined;
    if (match) {
      for (const [rk, rv] of Object.entries(match)) {
        if (rk === rightKey || FORBIDDEN_KEYS.has(rk)) continue;
        const targetKey = Object.hasOwn(merged, rk) && prefix ? `${prefix}${rk}` : prefix ? `${prefix}${rk}` : rk;
        if (!FORBIDDEN_KEYS.has(targetKey) && !Object.hasOwn(merged, targetKey)) {
          merged[targetKey] = rv;
        }
      }
    }
    out.push(merged);
  }
  return out;
}

export function redactSensitiveOpenUIText(input: unknown): string {
  const raw = String(input ?? '').slice(0, 4096);
  if (!raw) return '';
  return raw
    .replace(/\b(Bearer\s+)[A-Za-z0-9._~+/-]+=*/giu, '$1[REDACTED]')
    .replace(/\b(sk|pk|rk|ghp|gho|xoxb|xoxp|AKIA)[-_]?[A-Za-z0-9]{10,}\b/gu, '$1-***[REDACTED]')
    .replace(/\b([A-Za-z0-9._%+-])[A-Za-z0-9._%+-]*@([A-Za-z0-9.-]+\.[A-Za-z]{2,})\b/gu, '$1***@$2')
    .replace(/\b(\d{1,3}\.\d{1,3})\.\d{1,3}\.\d{1,3}\b/gu, '$1.*.*');
}

const DOW_LABELS: Readonly<Record<string, string>> = {
  '0': 'Sun',
  '1': 'Mon',
  '2': 'Tue',
  '3': 'Wed',
  '4': 'Thu',
  '5': 'Fri',
  '6': 'Sat',
  '7': 'Sun',
  '1-5': 'Mon-Fri',
  '0,6': 'Weekends',
  '6,0': 'Weekends',
};

export function parseCronSummaryOpenUI(exprRaw: unknown): string {
  const expr = String(exprRaw ?? '').trim();
  const parts = expr.split(/\s+/u);
  if (parts.length !== 5) return expr || 'Invalid cron';
  const [min = '*', hour = '*', dom = '*', mon = '*', dow = '*'] = parts;

  if (min === '*' && hour === '*' && dom === '*' && mon === '*' && dow === '*') {
    return 'Every 1m';
  }
  const stepMin = /^\*\/(\d+)$/u.exec(min);
  if (stepMin && hour === '*' && dom === '*' && mon === '*' && dow === '*') {
    return `Every ${stepMin[1]}m`;
  }
  const stepHour = /^\*\/(\d+)$/u.exec(hour);
  if (/^\d+$/u.test(min) && stepHour && dom === '*' && mon === '*' && dow === '*') {
    return `Every ${stepHour[1]}h at :${min.padStart(2, '0')}`;
  }
  if (/^\d+$/u.test(min) && /^\d+$/u.test(hour)) {
    const timeStr = `${hour.padStart(2, '0')}:${min.padStart(2, '0')} UTC`;
    if (dom === '*' && mon === '*' && dow === '*') return `Daily at ${timeStr}`;
    if (dom === '*' && mon === '*' && DOW_LABELS[dow]) return `${timeStr} (${DOW_LABELS[dow]})`;
    if (/^\d+$/u.test(dom) && mon === '*' && dow === '*') return `${timeStr} (day ${dom} monthly)`;
  }
  return `Cron (${expr})`;
}

export const BUILTIN_SEMVER_SECURITY_STDLIB_FUNCTIONS: readonly CustomOpenUIFunctionSpec[] = [
  defineOpenUIFunction({
    name: '@SemverCompare',
    description: 'Compares two SemVer strings returning -1, 0, or 1: @SemverCompare(versionA, versionB).',
    fn: (args) => semverCompareOpenUI(args[0], args[1]),
  }),
  defineOpenUIFunction({
    name: '@Irr',
    description: 'Computes Internal Rate of Return (%) for periodic cashflows via bounded bisection: @Irr(cashflows, decimals?).',
    fn: (args) => irrOpenUICashflows(args[0], args[1]),
  }),
  defineOpenUIFunction({
    name: '@PaybackPeriod',
    description: 'Computes fractional payback period where cumulative cashflow reaches >= 0 (-1 if unrecovered): @PaybackPeriod(cashflows, decimals?).',
    fn: (args) => paybackPeriodOpenUICashflows(args[0], args[1]),
  }),
  defineOpenUIFunction({
    name: '@MinMaxScale',
    description: 'Linearly rescales numeric values or record field into [minTarget..maxTarget] (default 0..100): @MinMaxScale(rows, field?, minTarget?, maxTarget?, decimals?).',
    fn: (args) =>
      minMaxScaleOpenUISeries(
        args[0],
        typeof args[1] === 'string' && args[1] ? args[1] : undefined,
        args[2],
        args[3],
        args[4],
      ),
  }),
  defineOpenUIFunction({
    name: '@FreqTable',
    description: 'Computes sorted categorical frequency table [{ value, count, ratioPct }]: @FreqTable(rows, field, limit?, decimals?).',
    fn: (args) =>
      freqTableOpenUIRows(
        args[0],
        typeof args[1] === 'string' ? args[1] : '',
        args[2],
        args[3],
      ),
  }),
  defineOpenUIFunction({
    name: '@KeyJoin',
    description: 'Performs prototype-safe left hash-join merging right records onto left records: @KeyJoin(leftRows, rightRows, leftKey, rightKey, prefix?).',
    fn: (args) =>
      keyJoinOpenUIRows(
        args[0],
        args[1],
        typeof args[2] === 'string' ? args[2] : '',
        typeof args[3] === 'string' ? args[3] : '',
        args[4],
      ),
  }),
  defineOpenUIFunction({
    name: '@RedactSensitive',
    description: 'Masks emails, bearer/API tokens, and IPv4 hosts in untrusted strings: @RedactSensitive(text).',
    fn: (args) => redactSensitiveOpenUIText(args[0]),
  }),
  defineOpenUIFunction({
    name: '@ParseCronSummary',
    description: 'Formats a 5-field POSIX cron schedule into a concise human summary: @ParseCronSummary(cronExpr).',
    fn: (args) => parseCronSummaryOpenUI(args[0]),
  }),
];
