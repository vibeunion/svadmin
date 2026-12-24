/**
 * Horizon-32: Zero-Eval OpenUI URI Parser, SemVer Range Matcher, Ratio Formatter,
 * Herfindahl-Hirschman Index (HHI), TopN Sorter, CoalesceEmpty, FormatBool & TruncateMiddle Stdlib
 * (`@ParseUri`, `@SemverSatisfies`, `@FormatRatio`, `@HhiIndex`, `@TopN`, `@CoalesceEmpty`, `@FormatBool`, `@TruncateMiddle`)
 * — reaching 125 built-in extended zero-eval stdlib functions!
 */

import { defineOpenUIFunction, type CustomOpenUIFunctionSpec } from './openui-lang-v1.js';
import type { JsonObject, JsonValue } from './types.js';

const FORBIDDEN_KEYS = new Set(['__proto__', 'prototype', 'constructor']);

export function parseUriOpenUI(raw: unknown): JsonObject {
  const input = String(raw ?? '').trim().slice(0, 2048);
  if (!input) {
    return { scheme: '', host: '', path: '', query: '', fragment: '' };
  }
  let rest = input;
  let fragment = '';
  const hashIdx = rest.indexOf('#');
  if (hashIdx >= 0) {
    fragment = rest.slice(hashIdx + 1);
    rest = rest.slice(0, hashIdx);
  }
  let query = '';
  const qIdx = rest.indexOf('?');
  if (qIdx >= 0) {
    query = rest.slice(qIdx + 1);
    rest = rest.slice(0, qIdx);
  }
  let scheme = '';
  let host = '';
  let path = rest;
  const schemeMatch = /^([A-Za-z][A-Za-z0-9+.-]*):\/\/(.*)$/u.exec(rest);
  if (schemeMatch?.[1] && schemeMatch[2] !== undefined) {
    scheme = schemeMatch[1].toLowerCase();
    const afterScheme = schemeMatch[2];
    const slashIdx = afterScheme.indexOf('/');
    if (slashIdx >= 0) {
      host = afterScheme.slice(0, slashIdx).toLowerCase();
      path = afterScheme.slice(slashIdx);
    } else {
      host = afterScheme.toLowerCase();
      path = '/';
    }
  }
  return { scheme, host, path, query, fragment };
}

interface ParsedSemverTuple {
  readonly major: number;
  readonly minor: number;
  readonly patch: number;
}

function parseSemverTuple(raw: string): ParsedSemverTuple | null {
  const cleaned = raw.trim().replace(/^v/iu, '').split(/[-+]/u)[0] ?? '';
  const parts = cleaned.split('.');
  if (parts.length < 1 || parts.length > 3) return null;
  const major = Number(parts[0] ?? '0');
  const minor = Number(parts[1] ?? '0');
  const patch = Number(parts[2] ?? '0');
  if (!Number.isInteger(major) || !Number.isInteger(minor) || !Number.isInteger(patch)) return null;
  if (major < 0 || minor < 0 || patch < 0) return null;
  return { major, minor, patch };
}

function compareSemverTuples(a: ParsedSemverTuple, b: ParsedSemverTuple): number {
  if (a.major !== b.major) return a.major > b.major ? 1 : -1;
  if (a.minor !== b.minor) return a.minor > b.minor ? 1 : -1;
  if (a.patch !== b.patch) return a.patch > b.patch ? 1 : -1;
  return 0;
}

function matchesSingleConstraint(ver: ParsedSemverTuple, token: string): boolean {
  if (token === '*' || token === '') return true;
  if (token.startsWith('^')) {
    const base = parseSemverTuple(token.slice(1));
    if (!base) return false;
    if (compareSemverTuples(ver, base) < 0) return false;
    if (base.major > 0) return ver.major === base.major;
    if (base.minor > 0) return ver.major === 0 && ver.minor === base.minor;
    return ver.major === 0 && ver.minor === 0 && ver.patch === base.patch;
  }
  if (token.startsWith('~')) {
    const base = parseSemverTuple(token.slice(1));
    if (!base) return false;
    return compareSemverTuples(ver, base) >= 0 && ver.major === base.major && ver.minor === base.minor;
  }
  for (const op of ['>=', '<=', '>', '<', '='] as const) {
    if (token.startsWith(op)) {
      const base = parseSemverTuple(token.slice(op.length));
      if (!base) return false;
      const cmp = compareSemverTuples(ver, base);
      if (op === '>=') return cmp >= 0;
      if (op === '<=') return cmp <= 0;
      if (op === '>') return cmp > 0;
      if (op === '<') return cmp < 0;
      return cmp === 0;
    }
  }
  const exact = parseSemverTuple(token);
  if (!exact) return false;
  return compareSemverTuples(ver, exact) === 0;
}

export function semverSatisfiesOpenUI(versionRaw: unknown, rangeRaw: unknown): boolean {
  const ver = parseSemverTuple(String(versionRaw ?? ''));
  if (!ver) return false;
  const rangeStr = String(rangeRaw ?? '').trim();
  if (!rangeStr) return false;
  const orGroups = rangeStr.split('||').map((g) => g.trim()).filter(Boolean);
  for (const group of orGroups) {
    const tokens = group.split(/\s+/u).filter(Boolean);
    if (tokens.length > 0 && tokens.every((tok) => matchesSingleConstraint(ver, tok))) {
      return true;
    }
  }
  return false;
}

export function formatRatioOpenUI(
  numeratorRaw: unknown,
  denominatorRaw: unknown,
  decimalsRaw?: unknown,
): string {
  const num = typeof numeratorRaw === 'number' && Number.isFinite(numeratorRaw) ? numeratorRaw : Number(numeratorRaw);
  const den = typeof denominatorRaw === 'number' && Number.isFinite(denominatorRaw) ? denominatorRaw : Number(denominatorRaw);
  if (!Number.isFinite(num) || !Number.isFinite(den) || den === 0) return '0x';
  const dec =
    typeof decimalsRaw === 'number' && Number.isFinite(decimalsRaw)
      ? Math.max(0, Math.min(4, Math.trunc(decimalsRaw)))
      : 2;
  return `${Number((num / den).toFixed(dec))}x`;
}

export function hhiIndexOpenUI(
  rowsInput: JsonValue | undefined,
  fieldRaw?: unknown,
  scaleRaw?: unknown,
): number {
  if (!Array.isArray(rowsInput) || rowsInput.length === 0) return 0;
  const field = typeof fieldRaw === 'string' && fieldRaw.trim() ? fieldRaw.trim() : '';
  if (field && FORBIDDEN_KEYS.has(field)) return 0;

  const weights: number[] = [];
  let total = 0;
  for (const item of rowsInput) {
    const raw =
      field && item && typeof item === 'object' && !Array.isArray(item)
        ? (item as Record<string, JsonValue>)[field]
        : item;
    const n = typeof raw === 'number' && Number.isFinite(raw) ? raw : Number(raw);
    if (Number.isFinite(n) && n > 0) {
      weights.push(n);
      total += n;
    }
  }
  if (total <= 0) return 0;
  let sumSq = 0;
  for (const w of weights) {
    const share = w / total;
    sumSq += share * share;
  }
  const scale = scaleRaw === 10000 ? 10000 : 1;
  return scale === 10000 ? Math.round(sumSq * 10000) : Number(sumSq.toFixed(4));
}

export function topNOpenUI(
  rowsInput: JsonValue | undefined,
  nRaw: unknown,
  fieldRaw?: unknown,
  directionRaw?: unknown,
): JsonValue[] {
  if (!Array.isArray(rowsInput) || rowsInput.length === 0) return [];
  const limit =
    typeof nRaw === 'number' && Number.isFinite(nRaw)
      ? Math.max(0, Math.min(200, Math.trunc(nRaw)))
      : 5;
  if (limit === 0) return [];
  const field = typeof fieldRaw === 'string' && fieldRaw.trim() ? fieldRaw.trim() : '';
  if (field && FORBIDDEN_KEYS.has(field)) return [];
  const asc = String(directionRaw ?? 'desc').toLowerCase() === 'asc';

  const extract = (item: JsonValue): number | string => {
    const v =
      field && item && typeof item === 'object' && !Array.isArray(item)
        ? (item as Record<string, JsonValue>)[field]
        : item;
    if (typeof v === 'number' && Number.isFinite(v)) return v;
    const parsed = Number(v);
    if (v !== '' && v !== null && v !== undefined && typeof v !== 'boolean' && Number.isFinite(parsed)) {
      return parsed;
    }
    return String(v ?? '');
  };

  return [...rowsInput]
    .sort((a, b) => {
      const va = extract(a);
      const vb = extract(b);
      if (typeof va === 'number' && typeof vb === 'number') {
        return asc ? va - vb : vb - va;
      }
      return asc
        ? String(va).localeCompare(String(vb))
        : String(vb).localeCompare(String(va));
    })
    .slice(0, limit);
}

export function coalesceEmptyOpenUI(values: readonly JsonValue[]): JsonValue {
  for (const val of values) {
    if (val === null || val === undefined) continue;
    if (typeof val === 'string' && val.trim().length === 0) continue;
    if (Array.isArray(val) && val.length === 0) continue;
    if (typeof val === 'object' && !Array.isArray(val) && Object.keys(val).length === 0) continue;
    return val;
  }
  return null;
}

export function formatBoolOpenUI(
  valRaw: unknown,
  trueLabelRaw?: unknown,
  falseLabelRaw?: unknown,
): string {
  const truthy =
    valRaw === true ||
    valRaw === 1 ||
    (typeof valRaw === 'string' && ['true', '1', 'yes', 'on'].includes(valRaw.trim().toLowerCase()));
  const tLabel = typeof trueLabelRaw === 'string' && trueLabelRaw.length > 0 ? trueLabelRaw : 'Yes';
  const fLabel = typeof falseLabelRaw === 'string' && falseLabelRaw.length > 0 ? falseLabelRaw : 'No';
  return truthy ? tLabel : fLabel;
}

export function truncateMiddleOpenUI(
  raw: unknown,
  maxCharsRaw?: unknown,
  sepRaw?: unknown,
): string {
  const s = String(raw ?? '');
  const maxChars =
    typeof maxCharsRaw === 'number' && Number.isFinite(maxCharsRaw)
      ? Math.max(5, Math.min(512, Math.trunc(maxCharsRaw)))
      : 16;
  if (s.length <= maxChars) return s;
  const sep = typeof sepRaw === 'string' && sepRaw.length > 0 ? sepRaw.slice(0, 8) : '...';
  if (maxChars <= sep.length + 2) return s.slice(0, maxChars);
  const keep = maxChars - sep.length;
  const head = Math.ceil(keep / 2);
  const tail = Math.floor(keep / 2);
  return `${s.slice(0, head)}${sep}${s.slice(s.length - tail)}`;
}

export const BUILTIN_URI_STAT_STDLIB_FUNCTIONS: readonly CustomOpenUIFunctionSpec[] = [
  defineOpenUIFunction({
    name: '@ParseUri',
    description: 'Parses absolute or relative URI into { scheme, host, path, query, fragment }: @ParseUri(uri).',
    fn: (args) => parseUriOpenUI(args[0]),
  }),
  defineOpenUIFunction({
    name: '@SemverSatisfies',
    description: 'Checks whether version satisfies SemVer range (^, ~, >=, <, ||): @SemverSatisfies(version, range).',
    fn: (args) => semverSatisfiesOpenUI(args[0], args[1]),
  }),
  defineOpenUIFunction({
    name: '@FormatRatio',
    description: 'Formats zero-safe multiplier ratio (2.5x): @FormatRatio(numerator, denominator, decimals?).',
    fn: (args) => formatRatioOpenUI(args[0], args[1], args[2]),
  }),
  defineOpenUIFunction({
    name: '@HhiIndex',
    description: 'Computes Herfindahl-Hirschman portfolio/traffic concentration index: @HhiIndex(rows, field?, scale?).',
    fn: (args) => hhiIndexOpenUI(args[0], args[1], args[2]),
  }),
  defineOpenUIFunction({
    name: '@TopN',
    description: 'Returns top-N (or bottom-N) items sorted by field: @TopN(rows, n, field?, direction?).',
    fn: (args) => topNOpenUI(args[0], args[1], args[2], args[3]),
  }),
  defineOpenUIFunction({
    name: '@CoalesceEmpty',
    description: 'Returns first value that is non-null, non-blank string, non-empty array/object: @CoalesceEmpty(...vals).',
    fn: (args) => coalesceEmptyOpenUI(args),
  }),
  defineOpenUIFunction({
    name: '@FormatBool',
    description: 'Formats boolean/truthy flag into display label: @FormatBool(val, trueLabel?, falseLabel?).',
    fn: (args) => formatBoolOpenUI(args[0], args[1], args[2]),
  }),
  defineOpenUIFunction({
    name: '@TruncateMiddle',
    description: 'Truncates long IDs/paths in the middle (abc...xyz): @TruncateMiddle(text, maxChars?, sep?).',
    fn: (args) => truncateMiddleOpenUI(args[0], args[1], args[2]),
  }),
];
