/**
 * Zero-Round-Trip B2B Analytics & Relational Hash-Join OpenUI Functions
 * (`@svadmin/surface/openui` — Horizon-8 `h8-2`).
 *
 * Implements `@GroupBy`, `@Pivot`, `@Top`, `@MovingAvg`, `@Cumulative`, and O(N + M) `@Join`
 * as pure, non-throwing `CustomOpenUIFunctionSpec` descriptors, plus an intent detector
 * so analytics function prompts are injected only when analytical queries require them.
 */

import { defineOpenUIFunction, type CustomOpenUIFunctionSpec } from './openui-lang-v1.js';
import type { JsonObject, JsonValue } from './types.js';

export type AnalyticsAggregateOp = 'count' | 'sum' | 'avg' | 'min' | 'max';

function asObjectRows(candidate: JsonValue | undefined): readonly JsonObject[] {
  if (!Array.isArray(candidate)) return [];
  return candidate.filter(
    (item): item is JsonObject => Boolean(item) && typeof item === 'object' && !Array.isArray(item),
  );
}

function readFiniteNumber(row: JsonObject, field: string | undefined): number | null {
  if (!field) return null;
  const raw = row[field];
  if (typeof raw === 'number' && Number.isFinite(raw)) return raw;
  if (typeof raw === 'string' && raw.trim() !== '') {
    const parsed = Number(raw);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function aggregateBucket(values: readonly number[], count: number, op: AnalyticsAggregateOp): number {
  if (op === 'count') return count;
  if (values.length === 0) return 0;
  if (op === 'min') return Math.min(...values);
  if (op === 'max') return Math.max(...values);
  // Kahan compensated sum for precision stability across financial slices
  let sum = 0;
  let comp = 0;
  for (const v of values) {
    const y = v - comp;
    const t = sum + y;
    comp = t - sum - y;
    sum = t;
  }
  return op === 'avg' ? Number((sum / values.length).toFixed(6)) : Number(sum.toFixed(6));
}

function normalizeAggOp(raw: JsonValue | undefined, fallback: AnalyticsAggregateOp): AnalyticsAggregateOp {
  if (raw === 'count' || raw === 'sum' || raw === 'avg' || raw === 'min' || raw === 'max') {
    return raw;
  }
  return fallback;
}

/**
 * `@GroupBy(rows, keyField, valueField?, aggOp?)` -> `Array<{ key, value, count }>`
 */
export function evaluateOpenUIGroupBy(
  rows: readonly JsonObject[],
  keyField: string,
  valueField?: string,
  aggOp: AnalyticsAggregateOp = valueField ? 'sum' : 'count',
): readonly JsonObject[] {
  if (!keyField) return [];
  const buckets = new Map<string, { rawKey: JsonValue; count: number; nums: number[] }>();
  for (const row of rows) {
    const keyVal = row[keyField] ?? null;
    const mapKey = `${typeof keyVal}:${String(keyVal)}`;
    let bucket = buckets.get(mapKey);
    if (!bucket) {
      bucket = { rawKey: keyVal, count: 0, nums: [] };
      buckets.set(mapKey, bucket);
    }
    bucket.count += 1;
    const num = readFiniteNumber(row, valueField);
    if (num !== null) bucket.nums.push(num);
  }
  const out: JsonObject[] = [];
  for (const bucket of buckets.values()) {
    out.push({
      [keyField]: bucket.rawKey,
      key: String(bucket.rawKey ?? ''),
      count: bucket.count,
      value: aggregateBucket(bucket.nums, bucket.count, aggOp),
    });
  }
  return out;
}

/**
 * `@Pivot(rows, rowField, colField, valueField?, aggOp?)` -> matrix rows keyed by `rowField` and distinct `colField` values.
 */
export function evaluateOpenUIPivot(
  rows: readonly JsonObject[],
  rowField: string,
  colField: string,
  valueField?: string,
  aggOp: AnalyticsAggregateOp = valueField ? 'sum' : 'count',
): readonly JsonObject[] {
  if (!rowField || !colField) return [];
  const colNames: string[] = [];
  const colSeen = new Set<string>();
  const matrix = new Map<
    string,
    { rowValue: JsonValue; cells: Map<string, { count: number; nums: number[] }> }
  >();

  for (const row of rows) {
    const rVal = row[rowField] ?? null;
    const cName = String(row[colField] ?? 'unknown');
    if (!colSeen.has(cName)) {
      colSeen.add(cName);
      colNames.push(cName);
    }
    const rKey = `${typeof rVal}:${String(rVal)}`;
    let entry = matrix.get(rKey);
    if (!entry) {
      entry = { rowValue: rVal, cells: new Map() };
      matrix.set(rKey, entry);
    }
    let cell = entry.cells.get(cName);
    if (!cell) {
      cell = { count: 0, nums: [] };
      entry.cells.set(cName, cell);
    }
    cell.count += 1;
    const num = readFiniteNumber(row, valueField);
    if (num !== null) cell.nums.push(num);
  }

  const result: JsonObject[] = [];
  for (const entry of matrix.values()) {
    const record: Record<string, JsonValue> = { [rowField]: entry.rowValue };
    for (const cName of colNames) {
      const cell = entry.cells.get(cName);
      record[cName] = cell ? aggregateBucket(cell.nums, cell.count, aggOp) : 0;
    }
    result.push(record);
  }
  return result;
}

/**
 * `@Join(leftRows, rightRows, leftKey, rightKey?, joinType?)`
 * O(N + M) hash-join preventing quadratic nested `@Filter` degradation across multi-source payloads.
 */
export function evaluateOpenUIHashJoin(
  leftRows: readonly JsonObject[],
  rightRows: readonly JsonObject[],
  leftKey: string,
  rightKey: string = leftKey,
  joinType: 'inner' | 'left' = 'left',
): readonly JsonObject[] {
  if (!leftKey || !rightKey) return [];
  const rightIndex = new Map<string, JsonObject[]>();
  for (const rRow of rightRows) {
    const val = rRow[rightKey];
    if (val === undefined || val === null) continue;
    const k = `${typeof val}:${String(val)}`;
    const bucket = rightIndex.get(k);
    if (bucket) bucket.push(rRow);
    else rightIndex.set(k, [rRow]);
  }

  const joined: JsonObject[] = [];
  for (const lRow of leftRows) {
    const val = lRow[leftKey];
    const k = val === undefined || val === null ? '' : `${typeof val}:${String(val)}`;
    const matches = k ? rightIndex.get(k) : undefined;
    if (matches && matches.length > 0) {
      for (const m of matches) {
        joined.push({ ...m, ...lRow });
      }
    } else if (joinType === 'left') {
      joined.push({ ...lRow });
    }
  }
  return joined;
}

export const BUILTIN_ANALYTICS_FUNCTIONS: readonly CustomOpenUIFunctionSpec[] = [
  defineOpenUIFunction({
    name: '@GroupBy',
    description: 'Groups object rows by keyField with count/sum/avg/min/max aggregation.',
    fn: (args) => {
      const rows = asObjectRows(args[0]);
      const keyField = typeof args[1] === 'string' ? args[1] : '';
      const valueField = typeof args[2] === 'string' && args[2] ? args[2] : undefined;
      const op = normalizeAggOp(args[3], valueField ? 'sum' : 'count');
      return evaluateOpenUIGroupBy(rows, keyField, valueField, op) as unknown as JsonValue;
    },
  }),
  defineOpenUIFunction({
    name: '@Pivot',
    description: 'Builds a 2D pivot matrix grouped by rowField and cross-tabulated by colField.',
    fn: (args) => {
      const rows = asObjectRows(args[0]);
      const rowField = typeof args[1] === 'string' ? args[1] : '';
      const colField = typeof args[2] === 'string' ? args[2] : '';
      const valueField = typeof args[3] === 'string' && args[3] ? args[3] : undefined;
      const op = normalizeAggOp(args[4], valueField ? 'sum' : 'count');
      return evaluateOpenUIPivot(rows, rowField, colField, valueField, op) as unknown as JsonValue;
    },
  }),
  defineOpenUIFunction({
    name: '@Top',
    description: 'Returns top-N rows ordered by a numeric or comparable field ("desc" by default).',
    fn: (args) => {
      const rows = [...asObjectRows(args[0])];
      const field = typeof args[1] === 'string' ? args[1] : '';
      const limit = typeof args[2] === 'number' ? Math.max(0, Math.trunc(args[2])) : 5;
      const dir = args[3] === 'asc' ? 1 : -1;
      if (!field || limit === 0) return [];
      rows.sort((a, b) => {
        const av = a[field];
        const bv = b[field];
        if (typeof av === 'number' && typeof bv === 'number') return (av - bv) * dir;
        return String(av ?? '').localeCompare(String(bv ?? '')) * dir;
      });
      return rows.slice(0, limit) as unknown as JsonValue;
    },
  }),
  defineOpenUIFunction({
    name: '@MovingAvg',
    description: 'Computes a trailing moving average over numbers or object rows.',
    fn: (args) => {
      const rawList = Array.isArray(args[0]) ? args[0] : [];
      const windowSize = typeof args[1] === 'number' ? Math.max(1, Math.trunc(args[1])) : 3;
      const field = typeof args[2] === 'string' && args[2] ? args[2] : undefined;
      const nums = rawList.map((item) => {
        if (typeof item === 'number' && Number.isFinite(item)) return item;
        if (field && item && typeof item === 'object' && !Array.isArray(item)) {
          return readFiniteNumber(item as JsonObject, field) ?? 0;
        }
        return 0;
      });
      return nums.map((_, idx) => {
        const start = Math.max(0, idx - windowSize + 1);
        const slice = nums.slice(start, idx + 1);
        const total = slice.reduce((acc, n) => acc + n, 0);
        return Number((total / slice.length).toFixed(6));
      });
    },
  }),
  defineOpenUIFunction({
    name: '@Cumulative',
    description: 'Computes running cumulative totals over numbers or object rows.',
    fn: (args) => {
      const rawList = Array.isArray(args[0]) ? args[0] : [];
      const field = typeof args[1] === 'string' && args[1] ? args[1] : undefined;
      let running = 0;
      return rawList.map((item) => {
        const val =
          typeof item === 'number' && Number.isFinite(item)
            ? item
            : field && item && typeof item === 'object' && !Array.isArray(item)
              ? (readFiniteNumber(item as JsonObject, field) ?? 0)
              : 0;
        running = Number((running + val).toFixed(6));
        return running;
      });
    },
  }),
  defineOpenUIFunction({
    name: '@Join',
    description: 'Performs an O(N + M) hash join across two row arrays on matching keys.',
    fn: (args) => {
      const leftRows = asObjectRows(args[0]);
      const rightRows = asObjectRows(args[1]);
      const leftKey = typeof args[2] === 'string' ? args[2] : '';
      const rightKey = typeof args[3] === 'string' && args[3] ? args[3] : leftKey;
      const joinType = args[4] === 'inner' ? 'inner' : 'left';
      return evaluateOpenUIHashJoin(leftRows, rightRows, leftKey, rightKey, joinType) as unknown as JsonValue;
    },
  }),
];

export const ANALYTICS_INTENT_KEYWORDS: readonly string[] = [
  'pivot',
  'cohort',
  'group by',
  'groupby',
  'subtotal',
  'moving average',
  'rolling',
  'cumulative',
  'running total',
  'top ',
  'ranking',
  'join',
  '透视',
  '分组',
  '小计',
  '移动平均',
  '滚动均值',
  '累计',
  '排行',
  '关联',
];

export function shouldExposeAnalyticsFunctions(query: string): boolean {
  const lower = query.toLowerCase();
  return ANALYTICS_INTENT_KEYWORDS.some((kw) => lower.includes(kw));
}
