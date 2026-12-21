/**
 * WYSIWYG 表格格式化导出引擎（支持可见列/顺序映射、枚举翻译、自定义格式化、汇总行、UTF-8 BOM CSV/TSV 与分页流式归集）。
 */
import type { AutoTableSummaryColumn } from './components/auto-table-request.js';
import type { AutoTableColumnStateValue } from './components/auto-table-types.js';

export interface TableExportValueEnumEntry {
  text?: string | undefined;
  label?: string | undefined;
}

export interface TableExportOptionEntry {
  label: string;
  value: unknown;
}

export interface TableExportFieldSpec {
  key: string;
  label: string;
  type?: string | undefined;
  valueType?: string | undefined;
  showInList?: boolean | undefined;
  order?: number | undefined;
  emptyText?: string | false | undefined;
  valueEnum?: ReadonlyMap<unknown, string | TableExportValueEnumEntry> | Readonly<Record<string, string | TableExportValueEnumEntry>> | undefined;
  options?: readonly TableExportOptionEntry[] | undefined;
  exportFormatter?: ((value: unknown, record: Record<string, unknown>, rowIndex: number) => string | number | boolean | null) | undefined;
}

export type TableExportSummaryColumn =
  | AutoTableSummaryColumn<Record<string, unknown>>
  | {
      key: string;
      type: 'sum' | 'avg' | 'min' | 'max' | 'count';
      precision?: number | undefined;
      prefix?: string | undefined;
      suffix?: string | undefined;
    };

export interface FormatTableExportOptions {
  rows: readonly Record<string, unknown>[];
  fields: readonly TableExportFieldSpec[];
  columnsState?: Readonly<Record<string, AutoTableColumnStateValue>> | undefined;
  columnOrder?: readonly string[] | undefined;
  columnVisibility?: Readonly<Record<string, boolean>> | undefined;
  summaryColumns?: readonly TableExportSummaryColumn[] | undefined;
  summaryLabel?: string | undefined;
  columnEmptyText?: string | false | undefined;
  neutralizeFormulas?: boolean | undefined;
}

export interface ResolvedExportColumn {
  field: TableExportFieldSpec;
  header: string;
}

/** 防止电子表格公式注入（以 = + - @ 或制表/换行开头的字符串加前导单引号）。 */
export function protectSpreadsheetCell(value: unknown): unknown {
  if (typeof value === 'string' && (/^[\t\r\n]/.test(value) || /^\s*[=+@-]/.test(value))) {
    return `'${value}`;
  }
  return value;
}

/** 按 columnsState / columnVisibility / columnOrder 计算最终可见导出列并保证列名唯一。 */
export function resolveVisibleExportColumns(
  fields: readonly TableExportFieldSpec[],
  options?: {
    columnsState?: Readonly<Record<string, AutoTableColumnStateValue>> | undefined;
    columnOrder?: readonly string[] | undefined;
    columnVisibility?: Readonly<Record<string, boolean>> | undefined;
    neutralizeFormulas?: boolean | undefined;
  },
): ResolvedExportColumn[] {
  const stateMap = options?.columnsState;
  const visMap = options?.columnVisibility;
  const explicitOrder = options?.columnOrder;
  const neutralize = options?.neutralizeFormulas ?? true;

  const visibleIndexed = fields
    .map((field, index) => ({ field, index }))
    .filter(({ field }) => {
      if (field.showInList === false) return false;
      if (visMap && visMap[field.key] === false) return false;
      const stateEntry = stateMap?.[field.key];
      if (stateEntry?.show === false) return false;
      return true;
    });

  const orderIndexMap = new Map<string, number>();
  if (explicitOrder && explicitOrder.length > 0) {
    explicitOrder.forEach((key, idx) => orderIndexMap.set(key, idx));
  }

  visibleIndexed.sort((a, b) => {
    const aExplicit = orderIndexMap.get(a.field.key);
    const bExplicit = orderIndexMap.get(b.field.key);
    if (aExplicit !== undefined || bExplicit !== undefined) {
      return (aExplicit ?? Number.MAX_SAFE_INTEGER) - (bExplicit ?? Number.MAX_SAFE_INTEGER);
    }
    const aOrder = stateMap?.[a.field.key]?.order ?? a.field.order;
    const bOrder = stateMap?.[b.field.key]?.order ?? b.field.order;
    if (aOrder !== undefined || bOrder !== undefined) {
      return (aOrder ?? a.index) - (bOrder ?? b.index);
    }
    return a.index - b.index;
  });

  const usedHeaders = new Set<string>();
  return visibleIndexed.map(({ field }) => {
    const rawBase = neutralize ? String(protectSpreadsheetCell(field.label)) : field.label;
    let header = rawBase;
    let suffix = 1;
    while (usedHeaders.has(header)) {
      header = `${rawBase} (${suffix})`;
      suffix += 1;
    }
    usedHeaders.add(header);
    return { field, header };
  });
}

function resolveEnumDisplay(
  rawValue: unknown,
  valueEnum: TableExportFieldSpec['valueEnum'],
): string | undefined {
  if (!valueEnum || rawValue === null || rawValue === undefined) return undefined;
  let matched: string | TableExportValueEnumEntry | undefined;
  if (valueEnum instanceof Map) {
    matched = (valueEnum.get(rawValue) ?? valueEnum.get(String(rawValue))) as
      | string
      | TableExportValueEnumEntry
      | undefined;
  } else {
    const recordEnum = valueEnum as Readonly<Record<string, string | TableExportValueEnumEntry>>;
    matched = recordEnum[String(rawValue)];
  }
  if (matched === undefined) return undefined;
  if (typeof matched === 'string') return matched;
  return matched.text ?? matched.label;
}

/** 将单个原始单元格值按列配置转换为所见即所得（WYSIWYG）导出值。 */
export function formatTableExportCell(
  value: unknown,
  field: TableExportFieldSpec,
  record: Record<string, unknown>,
  rowIndex: number,
  tableEmptyText?: string | false,
): string | number | boolean | null {
  if (field.exportFormatter) {
    return field.exportFormatter(value, record, rowIndex);
  }

  if (value === null || value === undefined || value === '') {
    const fallback = field.emptyText !== undefined ? field.emptyText : tableEmptyText;
    return fallback && typeof fallback === 'string' ? fallback : '';
  }

  if (Array.isArray(value)) {
    const mapped = value.map((item) => {
      const enumHit = resolveEnumDisplay(item, field.valueEnum);
      if (enumHit !== undefined) return enumHit;
      const optHit = field.options?.find((opt) => Object.is(opt.value, item) || String(opt.value) === String(item));
      if (optHit) return optHit.label;
      return item === null || item === undefined ? '' : String(item);
    });
    return mapped.join(', ');
  }

  const enumText = resolveEnumDisplay(value, field.valueEnum);
  if (enumText !== undefined) return enumText;

  if (field.options && field.options.length > 0) {
    const opt = field.options.find((entry) => Object.is(entry.value, value) || String(entry.value) === String(value));
    if (opt) return opt.label;
  }

  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? '' : value.toISOString();
  }

  const effectiveType = field.valueType ?? field.type;
  if (effectiveType === 'percent') {
    const num = typeof value === 'number' ? value : Number(value);
    if (Number.isFinite(num)) return `${num}%`;
  } else if (effectiveType === 'currency' || effectiveType === 'money') {
    const num = typeof value === 'number' ? value : Number(value);
    if (Number.isFinite(num)) return num.toFixed(2);
  }

  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return value;
  }
  return JSON.stringify(value);
}

function computeSummaryCellValue(
  rows: readonly Record<string, unknown>[],
  spec: TableExportSummaryColumn,
): string | number {
  if ('render' in spec) {
    return spec.render([...rows]);
  }
  const nums: number[] = [];
  for (const row of rows) {
    const raw = row[spec.key];
    const n = typeof raw === 'number' ? raw : Number(raw);
    if (raw !== null && raw !== undefined && raw !== '' && Number.isFinite(n)) {
      nums.push(n);
    }
  }
  let computed = 0;
  if (spec.type === 'count') {
    computed = rows.length;
  } else if (nums.length > 0) {
    if (spec.type === 'sum') {
      computed = nums.reduce((acc, v) => acc + v, 0);
    } else if (spec.type === 'avg') {
      computed = nums.reduce((acc, v) => acc + v, 0) / nums.length;
    } else if (spec.type === 'min') {
      computed = Math.min(...nums);
    } else if (spec.type === 'max') {
      computed = Math.max(...nums);
    }
  }
  const rounded = spec.precision !== undefined ? Number(computed.toFixed(spec.precision)) : computed;
  if (spec.prefix || spec.suffix) {
    return `${spec.prefix ?? ''}${rounded}${spec.suffix ?? ''}`;
  }
  return rounded;
}

/** 生成与当前可见列顺序、枚举映射、格式化器及汇总行一致的导出记录集。 */
export function formatTableExportRows(options: FormatTableExportOptions): Record<string, unknown>[] {
  const neutralize = options.neutralizeFormulas ?? true;
  const wrap = (val: unknown): unknown => (neutralize ? protectSpreadsheetCell(val) : val);
  const columns = resolveVisibleExportColumns(options.fields, {
    columnsState: options.columnsState,
    columnOrder: options.columnOrder,
    columnVisibility: options.columnVisibility,
    neutralizeFormulas: neutralize,
  });
  if (columns.length === 0) return [];

  const formattedRows = options.rows.map((row, rowIndex) => {
    const out: Record<string, unknown> = {};
    for (const col of columns) {
      const formatted = formatTableExportCell(
        row[col.field.key],
        col.field,
        row,
        rowIndex,
        options.columnEmptyText,
      );
      out[col.header] = wrap(formatted);
    }
    return out;
  });

  if (options.summaryColumns && options.summaryColumns.length > 0 && options.rows.length > 0) {
    const summaryByKey = new Map(options.summaryColumns.map((item) => [item.key, item]));
    const summaryRow: Record<string, unknown> = {};
    columns.forEach((col, colIndex) => {
      const spec = summaryByKey.get(col.field.key);
      if (spec) {
        summaryRow[col.header] = wrap(computeSummaryCellValue(options.rows, spec));
      } else if (colIndex === 0) {
        summaryRow[col.header] = wrap(options.summaryLabel ?? 'Total');
      } else {
        summaryRow[col.header] = '';
      }
    });
    formattedRows.push(summaryRow);
  }

  return formattedRows;
}

function escapeDelimitedToken(raw: unknown, delimiter: string): string {
  if (raw === null || raw === undefined) return '';
  const text = String(raw);
  if (text.includes('"') || text.includes('\n') || text.includes('\r') || text.includes(delimiter)) {
    return `"${text.replace(/"/g, '""')}"`;
  }
  return text;
}

/** 序列化为 RFC 4180 CSV 字符串（默认前置 UTF-8 BOM `\uFEFF`，避免桌面表格软件中文乱码）。 */
export function serializeTableExportCsv(
  rows: readonly Record<string, unknown>[],
  options?: { bom?: boolean | undefined; delimiter?: ',' | ';' | undefined; headers?: readonly string[] | undefined },
): string {
  const delimiter = options?.delimiter ?? ',';
  const prefix = options?.bom === false ? '' : '\uFEFF';
  const headers = options?.headers ? [...options.headers] : (rows[0] ? Object.keys(rows[0]) : []);
  if (headers.length === 0) return prefix;

  const lines: string[] = [headers.map((h) => escapeDelimitedToken(h, delimiter)).join(delimiter)];
  for (const row of rows) {
    lines.push(headers.map((h) => escapeDelimitedToken(row[h], delimiter)).join(delimiter));
  }
  return `${prefix}${lines.join('\r\n')}`;
}

/** 序列化为 TSV（制表符分隔）字符串，便于剪贴板粘贴至电子表格。 */
export function serializeTableExportTsv(
  rows: readonly Record<string, unknown>[],
  headers?: readonly string[],
): string {
  const cols = headers ? [...headers] : (rows[0] ? Object.keys(rows[0]) : []);
  if (cols.length === 0) return '';
  const sanitize = (v: unknown): string =>
    v === null || v === undefined ? '' : String(v).replace(/[\t\r\n]+/g, ' ');
  const lines: string[] = [cols.map(sanitize).join('\t')];
  for (const row of rows) {
    lines.push(cols.map((c) => sanitize(row[c])).join('\t'));
  }
  return lines.join('\n');
}

export interface PaginatedExportPageResult<TRow = Record<string, unknown>> {
  data: readonly TRow[];
  total?: number | undefined;
}

export interface CollectPaginatedExportOptions {
  pageSize?: number | undefined;
  maxRows?: number | undefined;
  maxPages?: number | undefined;
  signal?: AbortSignal | undefined;
  onProgress?: ((loadedRows: number, totalRows: number | undefined) => void) | undefined;
}

/** 分页流式拉取全量导出记录（带 maxRows / maxPages / AbortSignal 安全上限保护）。 */
export async function collectPaginatedTableExport<TRow = Record<string, unknown>>(
  fetchPage: (params: { current: number; pageSize: number }) => Promise<PaginatedExportPageResult<TRow>>,
  options?: CollectPaginatedExportOptions,
): Promise<TRow[]> {
  const pageSize = Math.max(1, Math.min(2000, Math.floor(options?.pageSize ?? 200)));
  const maxRows = Math.max(1, Math.floor(options?.maxRows ?? 10_000));
  const maxPages = Math.max(1, Math.floor(options?.maxPages ?? Math.ceil(maxRows / pageSize) + 2));
  const collected: TRow[] = [];

  for (let current = 1; current <= maxPages && collected.length < maxRows; current += 1) {
    if (options?.signal?.aborted) {
      throw new Error('Table export aborted');
    }
    const res = await fetchPage({ current, pageSize });
    if (!res.data || res.data.length === 0) break;

    const remaining = maxRows - collected.length;
    collected.push(...res.data.slice(0, remaining));
    options?.onProgress?.(collected.length, res.total);

    if (res.data.length < pageSize) break;
    if (res.total !== undefined && collected.length >= res.total) break;
  }

  return collected;
}
