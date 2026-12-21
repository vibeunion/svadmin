/**
 * 声明式层级自动纵向合并（`autoRowSpan`）与可折叠分组小计（`groupBy` + `aggregations`）引擎。
 * 与 `AutoTable` / `VirtualTable` 的 `computeCellSpanMatrix` 无缝组合。
 */
import type { AutoTableCellSpanContext, AutoTableCellSpanResult } from './components/auto-table-enhancements.js';

export interface AutoRowSpanOptions {
  /**
   * 按从左到右层级顺序参与自动纵向合并的列字段列表。
   * 右侧子列仅在左侧所有祖先列取值亦相等时才合并，防止跨父分组发生“串组合并”。
   */
  columns: readonly string[];
  /** 是否对空值（`null` / `undefined` / `''`）跳过自动合并，默认 `true`。 */
  ignoreEmpty?: boolean | undefined;
  /** 自定义相等比较器（默认按严格值相等或原始字符串等价）。 */
  isEqual?: ((left: unknown, right: unknown, fieldKey: string) => boolean) | undefined;
}

function defaultSpanValueEqual(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (a === null || a === undefined || b === null || b === undefined) return false;
  if (typeof a === 'object' || typeof b === 'object') return false;
  return String(a) === String(b);
}

function isEmptySpanValue(val: unknown): boolean {
  return val === null || val === undefined || val === '';
}

/**
 * 构建声明式层级 `cellSpan` 解析器：
 * - 对 `columns[k]` 列，仅当 `0..k` 所有列在相邻行取值相等时合并；
 * - 起始行返回 `{ rowSpan: N }`，后续被覆盖行返回 `{ rowSpan: 0 }`。
 */
export function createAutoRowSpanResolver(
  input: readonly string[] | AutoRowSpanOptions,
): (ctx: AutoTableCellSpanContext) => AutoTableCellSpanResult | undefined {
  const opts: AutoRowSpanOptions = Array.isArray(input)
    ? { columns: input }
    : (input as AutoRowSpanOptions);
  const hierarchy = opts.columns.filter((key) => key.trim().length > 0);
  const ignoreEmpty = opts.ignoreEmpty ?? true;
  const eq = opts.isEqual ?? ((a, b) => defaultSpanValueEqual(a, b));
  const indexByKey = new Map<string, number>();
  hierarchy.forEach((key, idx) => indexByKey.set(key, idx));

  function sameGroupUpTo(
    rowA: Record<string, unknown> | undefined,
    rowB: Record<string, unknown> | undefined,
    maxHierarchyIdx: number,
  ): boolean {
    if (!rowA || !rowB) return false;
    for (let i = 0; i <= maxHierarchyIdx; i += 1) {
      const colKey = hierarchy[i] ?? '';
      const vA = rowA[colKey];
      const vB = rowB[colKey];
      if (ignoreEmpty && (isEmptySpanValue(vA) || isEmptySpanValue(vB))) return false;
      if (!eq(vA, vB, colKey)) return false;
    }
    return true;
  }

  return (ctx: AutoTableCellSpanContext): AutoTableCellSpanResult | undefined => {
    const levelIdx = indexByKey.get(ctx.field.key);
    if (levelIdx === undefined) return undefined;

    const currentRow = ctx.data[ctx.rowIndex] ?? ctx.record;
    const currentVal = currentRow[ctx.field.key];
    if (ignoreEmpty && isEmptySpanValue(currentVal)) return undefined;

    if (ctx.rowIndex > 0 && sameGroupUpTo(ctx.data[ctx.rowIndex - 1], currentRow, levelIdx)) {
      return { rowSpan: 0 };
    }

    let span = 1;
    while (
      ctx.rowIndex + span < ctx.data.length &&
      sameGroupUpTo(currentRow, ctx.data[ctx.rowIndex + span], levelIdx)
    ) {
      span += 1;
    }
    return span > 1 ? { rowSpan: span } : undefined;
  };
}

/**
 * 组合用户自定义 `cellSpan` 与声明式 `autoRowSpan`（用户显式返回非 undefined 时优先）。
 */
export function composeTableCellSpanResolvers(
  primary: ((ctx: AutoTableCellSpanContext) => AutoTableCellSpanResult | undefined) | undefined,
  fallback: ((ctx: AutoTableCellSpanContext) => AutoTableCellSpanResult | undefined) | undefined,
): ((ctx: AutoTableCellSpanContext) => AutoTableCellSpanResult | undefined) | undefined {
  if (primary && fallback) {
    return (ctx) => primary(ctx) ?? fallback(ctx);
  }
  return primary ?? fallback;
}

export type TableGroupAggregationOp = 'sum' | 'avg' | 'min' | 'max' | 'count';

export interface TableGroupAggregationSpec {
  field: string;
  op: TableGroupAggregationOp;
  precision?: number | undefined;
}

export interface BuildCollapsibleRowGroupsOptions<TRow extends Record<string, unknown> = Record<string, unknown>> {
  /** 单级或多级分组字段名（例如 `'region'` 或 `['region', 'department']`） */
  groupBy: string | readonly string[];
  /** 分组聚合指标配置 */
  aggregations?: readonly TableGroupAggregationSpec[] | undefined;
  /** 当前已折叠的分组键集合 */
  collapsedGroupKeys?: ReadonlySet<string> | readonly string[] | undefined;
  /** 是否在每个展开分组尾部生成小计汇总行，默认在提供 `aggregations` 时为 `true` */
  includeSubtotalRows?: boolean | undefined;
  /** 小计行标题前缀（默认 `'Subtotal'`） */
  subtotalLabelPrefix?: string | undefined;
  /** 主键字段名（默认 `'id'`），用于为合成的分组头与小计行生成稳定唯一 ID */
  primaryKey?: string | undefined;
  /** 自定义分组显示标题 */
  formatGroupLabel?: ((groupValues: Record<string, unknown>, count: number) => string) | undefined;
  /** 行过滤器（可选） */
  filterRow?: ((row: TRow) => boolean) | undefined;
}

export interface TableGroupRowMeta {
  kind: 'group-header' | 'data' | 'group-subtotal';
  groupKey: string;
  depth: number;
  groupField: string;
  groupValue: unknown;
  label?: string | undefined;
  count: number;
  collapsed: boolean;
  aggregates: Record<string, number>;
}

export interface CollapsibleRowGroupsResult<TRow extends Record<string, unknown> = Record<string, unknown>> {
  /** 扁平化后的渲染行列表（包含分组头、未折叠数据行与分组小计行），可直接喂给 `VirtualTable` 或 `AutoTable` */
  rows: Array<TRow & { __groupMeta?: TableGroupRowMeta }>;
  /** 按分组键索引的分组统计元数据 */
  groupsByKey: Map<string, TableGroupRowMeta>;
}

function computeAggregates(
  records: readonly Record<string, unknown>[],
  specs: readonly TableGroupAggregationSpec[] | undefined,
): Record<string, number> {
  const out: Record<string, number> = {};
  if (!specs || specs.length === 0) return out;
  for (const spec of specs) {
    if (spec.op === 'count') {
      out[spec.field] = records.length;
      continue;
    }
    const nums: number[] = [];
    for (const rec of records) {
      const raw = rec[spec.field];
      const n = typeof raw === 'number' ? raw : Number(raw);
      if (raw !== null && raw !== undefined && raw !== '' && Number.isFinite(n)) nums.push(n);
    }
    let val = 0;
    if (nums.length > 0) {
      if (spec.op === 'sum') val = nums.reduce((a, b) => a + b, 0);
      else if (spec.op === 'avg') val = nums.reduce((a, b) => a + b, 0) / nums.length;
      else if (spec.op === 'min') val = Math.min(...nums);
      else if (spec.op === 'max') val = Math.max(...nums);
    }
    out[spec.field] = spec.precision !== undefined ? Number(val.toFixed(spec.precision)) : val;
  }
  return out;
}

/**
 * 将原始记录列表按 `groupBy` 构建为支持折叠与小计汇总行的虚拟表格兼容扁平行流。
 */
export function buildCollapsibleRowGroups<TRow extends Record<string, unknown> = Record<string, unknown>>(
  sourceRows: readonly TRow[],
  options: BuildCollapsibleRowGroupsOptions<TRow>,
): CollapsibleRowGroupsResult<TRow> {
  const groupFields = (Array.isArray(options.groupBy) ? options.groupBy : [options.groupBy]).filter((k) =>
    k.trim().length > 0,
  );
  const pk = options.primaryKey ?? 'id';
  const collapsedSet: ReadonlySet<string> =
    options.collapsedGroupKeys instanceof Set
      ? options.collapsedGroupKeys
      : new Set(options.collapsedGroupKeys ?? []);
  const filtered = options.filterRow ? sourceRows.filter(options.filterRow) : sourceRows;

  if (groupFields.length === 0) {
    return {
      rows: filtered.map((r) => ({ ...r })),
      groupsByKey: new Map(),
    };
  }

  const outRows: Array<TRow & { __groupMeta?: TableGroupRowMeta }> = [];
  const groupsByKey = new Map<string, TableGroupRowMeta>();
  const includeSubtotals = options.includeSubtotalRows ?? Boolean(options.aggregations && options.aggregations.length > 0);
  const subtotalPrefix = options.subtotalLabelPrefix ?? 'Subtotal';

  function emitLevel(
    bucketRows: readonly TRow[],
    depth: number,
    parentKeyPrefix: string,
    ancestorValues: Record<string, unknown>,
  ): void {
    const field = groupFields[depth] ?? '';
    const buckets = new Map<string, { rawValue: unknown; items: TRow[] }>();
    for (const row of bucketRows) {
      const rawVal = row[field];
      const normKey = rawVal === null || rawVal === undefined || rawVal === '' ? '__empty__' : String(rawVal);
      let bucket = buckets.get(normKey);
      if (!bucket) {
        bucket = { rawValue: rawVal, items: [] };
        buckets.set(normKey, bucket);
      }
      bucket.items.push(row);
    }

    for (const [normKey, bucket] of buckets.entries()) {
      const groupKey = parentKeyPrefix ? `${parentKeyPrefix}/${field}:${normKey}` : `${field}:${normKey}`;
      const collapsed = collapsedSet.has(groupKey);
      const aggregates = computeAggregates(bucket.items, options.aggregations);
      const currentValues = { ...ancestorValues, [field]: bucket.rawValue };
      const displayVal =
        bucket.rawValue === null || bucket.rawValue === undefined || bucket.rawValue === ''
          ? '(Empty)'
          : String(bucket.rawValue);
      const label = options.formatGroupLabel
        ? options.formatGroupLabel(currentValues, bucket.items.length)
        : `${displayVal} (${bucket.items.length})`;

      const headerMeta: TableGroupRowMeta = {
        kind: 'group-header',
        groupKey,
        depth,
        groupField: field,
        groupValue: bucket.rawValue,
        label,
        count: bucket.items.length,
        collapsed,
        aggregates,
      };
      groupsByKey.set(groupKey, headerMeta);

      const syntheticHeader = {
        [pk]: `__group_header__:${groupKey}`,
        [field]: label,
        ...aggregates,
        __groupMeta: headerMeta,
      } as unknown as TRow & { __groupMeta?: TableGroupRowMeta };
      outRows.push(syntheticHeader);

      if (collapsed) continue;

      if (depth + 1 < groupFields.length) {
        emitLevel(bucket.items, depth + 1, groupKey, currentValues);
      } else {
        for (const item of bucket.items) {
          outRows.push({
            ...item,
            __groupMeta: {
              kind: 'data',
              groupKey,
              depth: depth + 1,
              groupField: field,
              groupValue: bucket.rawValue,
              count: 1,
              collapsed: false,
              aggregates: {},
            },
          });
        }
      }

      if (includeSubtotals) {
        const subtotalMeta: TableGroupRowMeta = {
          kind: 'group-subtotal',
          groupKey,
          depth,
          groupField: field,
          groupValue: bucket.rawValue,
          label: `${subtotalPrefix}: ${displayVal}`,
          count: bucket.items.length,
          collapsed: false,
          aggregates,
        };
        const syntheticSubtotal = {
          [pk]: `__group_subtotal__:${groupKey}`,
          [field]: subtotalMeta.label,
          ...aggregates,
          __groupMeta: subtotalMeta,
        } as unknown as TRow & { __groupMeta?: TableGroupRowMeta };
        outRows.push(syntheticSubtotal);
      }
    }
  }

  emitLevel(filtered, 0, '', {});
  return { rows: outRows, groupsByKey };
}
