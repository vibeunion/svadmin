import type { Snippet } from 'svelte';
import { isRtlDirection } from './component-config.js';

export type DataTableAlign = 'left' | 'center' | 'right';
export type DataTableSortOrder = 'ascend' | 'descend';
export type DataTableSize = 'mini' | 'small' | 'compact' | 'default' | 'large' | 'comfortable';

export interface DataTableFilterOption {
  text: string;
  value: string | number | boolean;
}

export interface DataTableFilterDropdownProps<T extends Record<string, unknown> = Record<string, unknown>> {
  column: DataTableColumn<T>;
  selectedKeys: (string | number | boolean)[];
  setSelectedKeys: (keys: (string | number | boolean)[]) => void;
  confirm: () => void;
  clearFilters: () => void;
  close: () => void;
}

export interface DataTableCellAttributes {
  rowSpan?: number | undefined;
  colSpan?: number | undefined;
  rowspan?: number | undefined;
  colspan?: number | undefined;
  class?: string | undefined;
  style?: string | undefined;
}

export interface DataTableColumn<T extends Record<string, unknown> = Record<string, unknown>> {
  title?: string | undefined;
  dataIndex?: string | undefined;
  key?: string | undefined;
  width?: number | string | undefined;
  minWidth?: number | undefined;
  maxWidth?: number | undefined;
  resizable?: boolean | undefined;
  align?: DataTableAlign | undefined;
  fixed?: 'left' | 'right' | undefined;
  ellipsis?: boolean | undefined;
  sorter?: boolean | ((a: T, b: T) => number) | undefined;
  sortDirections?: DataTableSortOrder[] | undefined;
  defaultSortOrder?: DataTableSortOrder | undefined;
  filters?: DataTableFilterOption[] | undefined;
  filteredValue?: (string | number | boolean)[] | undefined;
  onFilter?: ((value: string | number | boolean, record: T) => boolean) | undefined;
  filterMultiple?: boolean | undefined;
  filterDropdown?: Snippet<[DataTableFilterDropdownProps<T>]> | undefined;
  children?: DataTableColumn<T>[] | undefined;
  onCell?: ((record: T, index: number) => DataTableCellAttributes) | undefined;
  render?: Snippet<[{ value: unknown; record: T; index: number }]> | undefined;
  headerRender?: Snippet<[{ column: DataTableColumn<T> }]> | undefined;
}

export interface DataTableRowSelection<T extends Record<string, unknown> = Record<string, unknown>> {
  type?: 'checkbox' | 'radio' | undefined;
  selectedRowKeys?: (string | number)[] | undefined;
  defaultSelectedRowKeys?: (string | number)[] | undefined;
  columnWidth?: number | string | undefined;
  fixed?: boolean | undefined;
  getCheckboxProps?: ((record: T) => { disabled?: boolean }) | undefined;
  onChange?: ((selectedRowKeys: (string | number)[], selectedRows: T[]) => void) | undefined;
  onchange?: ((selectedRowKeys: (string | number)[], selectedRows: T[]) => void) | undefined;
}

export interface DataTableExpandable<T extends Record<string, unknown> = Record<string, unknown>> {
  expandedRowKeys?: (string | number)[] | undefined;
  defaultExpandedRowKeys?: (string | number)[] | undefined;
  defaultExpandAllRows?: boolean | undefined;
  showExpandAll?: boolean | undefined;
  columnWidth?: number | string | undefined;
  expandedRowRender?: Snippet<[{ record: T; index: number }]> | undefined;
  rowExpandable?: ((record: T) => boolean) | undefined;
  onExpand?: ((expanded: boolean, record: T) => void) | undefined;
  onExpandAll?: ((expanded: boolean, expandedRecords: T[]) => void) | undefined;
  onExpandedRowsChange?: ((expandedKeys: (string | number)[]) => void) | undefined;
}

export interface DataTablePaginationConfig {
  current?: number | undefined;
  page?: number | undefined;
  pageSize?: number | undefined;
  total?: number | undefined;
  showTotal?: boolean | ((total: number, range: [number, number]) => string) | undefined;
  sizeCanChange?: boolean | undefined;
  pageSizeOptions?: readonly number[] | undefined;
  showJumper?: boolean | undefined;
  simple?: boolean | undefined;
  hideOnSinglePage?: boolean | undefined;
}

export interface DataTableScrollConfig {
  x?: number | string | boolean | undefined;
  y?: number | string | undefined;
}

export interface DataTableLocale {
  emptyText?: string | undefined;
  filterConfirm?: string | undefined;
  filterReset?: string | undefined;
}

export interface DataTableSorterState {
  field?: string | undefined;
  order?: DataTableSortOrder | undefined;
}

export interface DataTableBorderedConfig {
  wrapper?: boolean | undefined;
  cell?: boolean | undefined;
}

export interface DataTableColumnLike {
  key?: string | undefined;
  dataIndex?: string | undefined;
  width?: number | string | undefined;
  fixed?: 'left' | 'right' | undefined;
  children?: DataTableColumnLike[] | undefined;
}

export interface HeaderCellMeta<T extends DataTableColumnLike> {
  column: T;
  key: string;
  colSpan: number;
  rowSpan: number;
  isLeaf: boolean;
  leafIndex?: number;
  leafStartIndex: number;
  leafEndIndex: number;
}

export interface DataTableSummaryColumn<T extends Record<string, unknown> = Record<string, unknown>> {
  key: string;
  render?: ((rows: T[]) => string | number) | undefined;
  align?: DataTableAlign | undefined;
  colSpan?: number | undefined;
}

export interface DataTableSummaryCell {
  key: string;
  text: string | number;
  align?: DataTableAlign | undefined;
  colSpan?: number | undefined;
  sticky: 'left' | 'right' | false;
  edge?: 'left' | 'right' | undefined;
  style?: string | undefined;
}

export interface TreeFlatRow<T extends Record<string, unknown>> {
  record: T;
  key: string | number;
  depth: number;
  hasChildren: boolean;
  isExpanded: boolean;
}

export interface CellSpanConfig {
  rowSpan?: number | undefined;
  colSpan?: number | undefined;
  rowspan?: number | undefined;
  colspan?: number | undefined;
  class?: string | undefined;
  style?: string | undefined;
}

export interface ResolvedCellMerge {
  rowSpan: number;
  colSpan: number;
  skip: boolean;
  className?: string | undefined;
  style?: string | undefined;
}

export interface StickyColMeta {
  style?: string | undefined;
  edge?: 'left' | 'right' | undefined;
}

export function getDataTableRowKey<T extends Record<string, unknown>>(
  record: T,
  index: number,
  rowKey: string | ((record: T) => string | number) = 'id',
): string | number {
  if (typeof rowKey === 'function') return rowKey(record);
  const candidate = record[rowKey];
  if (typeof candidate === 'string' || typeof candidate === 'number') return candidate;
  const fallback = record['key'];
  if (typeof fallback === 'string' || typeof fallback === 'number') return fallback;
  return index;
}

export function getDataTableColumnKey(col: DataTableColumnLike, index: number): string {
  return col.key ?? col.dataIndex ?? `col-${index}`;
}

export function readDataTableCellValue(record: Record<string, unknown>, dataIndex?: string): unknown {
  if (!dataIndex) return undefined;
  if (!dataIndex.includes('.')) return record[dataIndex];
  let current: unknown = record;
  for (const part of dataIndex.split('.')) {
    if (current && typeof current === 'object' && part in current) {
      current = (current as Record<string, unknown>)[part];
    } else {
      return undefined;
    }
  }
  return current;
}

export function parseWidthPx(w: number | string | undefined, fallback = 120): number {
  if (typeof w === 'number' && Number.isFinite(w)) return w;
  if (typeof w === 'string') {
    const parsed = Number.parseFloat(w);
    if (Number.isFinite(parsed)) return parsed;
  }
  return fallback;
}

export function formatWidthStyle(w: number | string | undefined): string | undefined {
  if (w === undefined) return undefined;
  return `width:${typeof w === 'number' ? `${w}px` : w};`;
}

export function flattenLeafColumns<T extends DataTableColumnLike>(columns: readonly T[]): T[] {
  const leaves: T[] = [];
  for (const col of columns) {
    if (col.children && col.children.length > 0) {
      leaves.push(...flattenLeafColumns(col.children as T[]));
    } else {
      leaves.push(col);
    }
  }
  return leaves;
}

function getTreeDepth<T extends DataTableColumnLike>(columns: readonly T[]): number {
  let max = 1;
  for (const col of columns) {
    if (col.children && col.children.length > 0) {
      max = Math.max(max, 1 + getTreeDepth(col.children as T[]));
    }
  }
  return max;
}

function countLeaves<T extends DataTableColumnLike>(col: T): number {
  if (!col.children || col.children.length === 0) return 1;
  return (col.children as T[]).reduce((sum, child) => sum + countLeaves(child), 0);
}

export function buildHeaderRows<T extends DataTableColumnLike>(columns: readonly T[]): HeaderCellMeta<T>[][] {
  const maxDepth = getTreeDepth(columns);
  const rows: HeaderCellMeta<T>[][] = Array.from({ length: maxDepth }, () => []);
  let leafCounter = 0;

  const walk = (cols: readonly T[], depth: number, prefix: string) => {
    cols.forEach((col, idx) => {
      const key = col.key ?? col.dataIndex ?? `${prefix}${idx}`;
      const hasChildren = Boolean(col.children && col.children.length > 0);
      const colSpan = countLeaves(col);
      const rowSpan = hasChildren ? 1 : maxDepth - depth;
      const leafStartIndex = leafCounter;
      const cell: HeaderCellMeta<T> = {
        column: col,
        key,
        colSpan,
        rowSpan,
        isLeaf: !hasChildren,
        leafStartIndex,
        leafEndIndex: hasChildren ? leafStartIndex + colSpan - 1 : leafStartIndex,
        ...(hasChildren ? {} : { leafIndex: leafCounter++ }),
      };
      rows[depth]?.push(cell);
      if (hasChildren) {
        walk(col.children as T[], depth + 1, `${key}-`);
      }
    });
  };

  walk(columns, 0, 'col-');
  return rows;
}

export function resolveCellMerge(
  onCellResult: CellSpanConfig | undefined,
  spanMethodResult: CellSpanConfig | [number, number] | undefined,
): ResolvedCellMerge {
  let rowSpan = 1;
  let colSpan = 1;
  let className: string | undefined;
  let style: string | undefined;

  if (Array.isArray(spanMethodResult)) {
    rowSpan = spanMethodResult[0];
    colSpan = spanMethodResult[1];
  } else if (spanMethodResult) {
    rowSpan = spanMethodResult.rowSpan ?? spanMethodResult.rowspan ?? 1;
    colSpan = spanMethodResult.colSpan ?? spanMethodResult.colspan ?? 1;
    className = spanMethodResult.class;
    style = spanMethodResult.style;
  }

  if (onCellResult) {
    rowSpan = onCellResult.rowSpan ?? onCellResult.rowspan ?? rowSpan;
    colSpan = onCellResult.colSpan ?? onCellResult.colspan ?? colSpan;
    className = onCellResult.class ?? className;
    style = onCellResult.style ?? style;
  }

  return {
    rowSpan,
    colSpan,
    skip: rowSpan === 0 || colSpan === 0,
    className,
    style,
  };
}

export function hasAnyTreeChildren<T extends Record<string, unknown>>(
  rows: readonly T[],
  childrenColumnName: string,
): boolean {
  return rows.some((row) => {
    const kids = row[childrenColumnName];
    return Array.isArray(kids) && kids.length > 0;
  });
}

export function flattenTreeData<T extends Record<string, unknown>>(
  rows: readonly T[],
  childrenColumnName: string,
  expandedSet: ReadonlySet<string | number>,
  rowKey: string | ((record: T) => string | number),
  depth = 0,
): TreeFlatRow<T>[] {
  const out: TreeFlatRow<T>[] = [];
  rows.forEach((record, idx) => {
    const key = getDataTableRowKey(record, idx, rowKey);
    const rawKids = record[childrenColumnName];
    const children = Array.isArray(rawKids) ? (rawKids as T[]) : [];
    const hasChildren = children.length > 0;
    const isExpanded = hasChildren && expandedSet.has(key);
    out.push({ record, key, depth, hasChildren, isExpanded });
    if (isExpanded) {
      out.push(...flattenTreeData(children, childrenColumnName, expandedSet, rowKey, depth + 1));
    }
  });
  return out;
}

export function computeLeafStickyMeta<T extends DataTableColumnLike>(
  leafColumns: readonly T[],
  opts: {
    hasExpandCol: boolean;
    expandWidth?: number | string | undefined;
    hasSelectionCol: boolean;
    selectionFixed?: boolean | undefined;
    selectionWidth?: number | string | undefined;
    resizedWidths: Readonly<Record<string, number>>;
  },
): {
  expandStyle?: string | undefined;
  selectionStyle?: string | undefined;
  selectionEdge?: 'left' | undefined;
  columnMeta: StickyColMeta[];
} {
  let leftOffset = 0;
  const expandStyle = formatWidthStyle(opts.expandWidth);
  if (opts.hasExpandCol && opts.selectionFixed) {
    leftOffset += parseWidthPx(opts.expandWidth, 40);
  }

  const selWidthParts: string[] = [];
  const selW = formatWidthStyle(opts.selectionWidth);
  if (selW) selWidthParts.push(selW.replace(/;$/, ''));
  let selectionEdge: 'left' | undefined;

  const leftFixedIndices: number[] = [];
  const rightFixedIndices: number[] = [];
  leafColumns.forEach((col, idx) => {
    if (col.fixed === 'left') leftFixedIndices.push(idx);
    else if (col.fixed === 'right') rightFixedIndices.push(idx);
  });

  if (opts.hasSelectionCol && opts.selectionFixed) {
    selWidthParts.push(`--svadmin-sticky-offset:${leftOffset}px`, `inset-inline-start:${leftOffset}px`);
    leftOffset += parseWidthPx(opts.selectionWidth, 40);
    if (leftFixedIndices.length === 0) selectionEdge = 'left';
  }
  const selectionStyle = selWidthParts.length > 0 ? `${selWidthParts.join(';')};` : undefined;

  const columnMeta: StickyColMeta[] = leafColumns.map((col, idx) => {
    const key = getDataTableColumnKey(col, idx);
    const widthVal = opts.resizedWidths[key] ?? col.width;
    const wStyle = formatWidthStyle(widthVal);
    return { style: wStyle };
  });

  leftFixedIndices.forEach((colIdx, pos) => {
    const col = leafColumns[colIdx];
    if (!col) return;
    const key = getDataTableColumnKey(col, colIdx);
    const widthVal = opts.resizedWidths[key] ?? col.width;
    const widthPx = parseWidthPx(widthVal, 120);
    const parts: string[] = [];
    const wStyle = formatWidthStyle(widthVal);
    if (wStyle) parts.push(wStyle.replace(/;$/, ''));
    parts.push(`--svadmin-sticky-offset:${leftOffset}px`, `inset-inline-start:${leftOffset}px`);
    leftOffset += widthPx;
    columnMeta[colIdx] = {
      style: `${parts.join(';')};`,
      ...(pos === leftFixedIndices.length - 1 ? { edge: 'left' as const } : {}),
    };
  });

  let rightOffset = 0;
  for (let i = rightFixedIndices.length - 1; i >= 0; i -= 1) {
    const colIdx = rightFixedIndices[i];
    const col = colIdx !== undefined ? leafColumns[colIdx] : undefined;
    if (colIdx === undefined || !col) continue;
    const key = getDataTableColumnKey(col, colIdx);
    const widthVal = opts.resizedWidths[key] ?? col.width;
    const widthPx = parseWidthPx(widthVal, 120);
    const parts: string[] = [];
    const wStyle = formatWidthStyle(widthVal);
    if (wStyle) parts.push(wStyle.replace(/;$/, ''));
    parts.push(`--svadmin-sticky-offset:${rightOffset}px`, `inset-inline-end:${rightOffset}px`);
    rightOffset += widthPx;
    columnMeta[colIdx] = {
      style: `${parts.join(';')};`,
      ...(i === 0 ? { edge: 'right' as const } : {}),
    };
  }

  return { expandStyle, selectionStyle, selectionEdge, columnMeta };
}

export interface GroupStickyMetaResult {
  sticky: 'left' | 'right' | false;
  edge?: 'left' | 'right' | undefined;
  style?: string | undefined;
}

export function computeGroupStickyMeta<T extends DataTableColumnLike>(
  cell: HeaderCellMeta<T>,
  leafColumns: readonly T[],
  stickyMeta: { columnMeta: StickyColMeta[] },
): GroupStickyMetaResult {
  if (cell.isLeaf) {
    const leafMeta = cell.leafIndex !== undefined ? stickyMeta.columnMeta[cell.leafIndex] : undefined;
    return {
      sticky: cell.column.fixed ?? false,
      edge: leafMeta?.edge,
      style: leafMeta?.style ?? formatWidthStyle(cell.column.width),
    };
  }
  const groupLeaves = leafColumns.slice(cell.leafStartIndex, cell.leafEndIndex + 1);
  if (groupLeaves.length > 0 && groupLeaves.every((c) => c.fixed === 'left')) {
    const firstMeta = stickyMeta.columnMeta[cell.leafStartIndex];
    const lastMeta = stickyMeta.columnMeta[cell.leafEndIndex];
    const offsetStyle = firstMeta?.style?.match(/(?:--svadmin-sticky-offset|inset-inline-start):[^;]+;/g)?.join('');
    return { sticky: 'left', edge: lastMeta?.edge, style: offsetStyle };
  }
  if (groupLeaves.length > 0 && groupLeaves.every((c) => c.fixed === 'right')) {
    const firstMeta = stickyMeta.columnMeta[cell.leafStartIndex];
    const lastMeta = stickyMeta.columnMeta[cell.leafEndIndex];
    const offsetStyle = lastMeta?.style?.match(/(?:--svadmin-sticky-offset|inset-inline-end):[^;]+;/g)?.join('');
    return { sticky: 'right', edge: firstMeta?.edge, style: offsetStyle };
  }
  return { sticky: false, edge: undefined, style: formatWidthStyle(cell.column.width) };
}

export function getSummaryStickyProps<T extends DataTableColumnLike>(
  leafColumns: readonly T[],
  stickyMeta: { columnMeta: StickyColMeta[] },
  leafIndex: number,
  colSpan = 1,
): GroupStickyMetaResult {
  const spanCount = Math.max(1, colSpan);
  const spanned = leafColumns.slice(leafIndex, leafIndex + spanCount);
  if (spanned.length > 0 && spanned.every((c) => c.fixed === 'left')) {
    const firstMeta = stickyMeta.columnMeta[leafIndex];
    const lastMeta = stickyMeta.columnMeta[leafIndex + spanCount - 1];
    const offsetStyle = firstMeta?.style?.match(/(?:--svadmin-sticky-offset|inset-inline-start):[^;]+;/g)?.join('');
    return { sticky: 'left', edge: lastMeta?.edge, style: offsetStyle };
  }
  if (spanned.length > 0 && spanned.every((c) => c.fixed === 'right')) {
    const firstMeta = stickyMeta.columnMeta[leafIndex];
    const lastMeta = stickyMeta.columnMeta[leafIndex + spanCount - 1];
    const offsetStyle = lastMeta?.style?.match(/(?:--svadmin-sticky-offset|inset-inline-end):[^;]+;/g)?.join('');
    return { sticky: 'right', edge: firstMeta?.edge, style: offsetStyle };
  }
  return { sticky: false };
}

export function resolveDataTableSummaryCells<T extends Record<string, unknown>>(
  summaryColumns: readonly DataTableSummaryColumn<T>[],
  leafColumns: readonly DataTableColumn<T>[],
  stickyMeta: {
    expandStyle?: string | undefined;
    selectionStyle?: string | undefined;
    selectionEdge?: 'left' | undefined;
    columnMeta: StickyColMeta[];
  },
  rows: T[],
  opts: { hasDetailExpandCol: boolean; hasSelectionCol: boolean; selectionFixed?: boolean | undefined },
): DataTableSummaryCell[] {
  const cells: DataTableSummaryCell[] = [];
  if (opts.hasDetailExpandCol) {
    cells.push({ key: '_expand', text: '', sticky: false, style: stickyMeta.expandStyle });
  }
  if (opts.hasSelectionCol) {
    cells.push({
      key: '_select',
      text: '',
      sticky: opts.selectionFixed ? 'left' : false,
      edge: stickyMeta.selectionEdge,
      style: stickyMeta.selectionStyle,
    });
  }
  const summaryMap = new Map(summaryColumns.map((sc) => [sc.key, sc]));
  let skipCount = 0;
  for (let i = 0; i < leafColumns.length; i += 1) {
    if (skipCount > 0) {
      skipCount -= 1;
      continue;
    }
    const col = leafColumns[i];
    if (!col) continue;
    const colKey = getDataTableColumnKey(col, i);
    const sc = summaryMap.get(colKey) ?? (col.dataIndex ? summaryMap.get(col.dataIndex) : undefined);
    const colSpan = Math.max(1, sc?.colSpan ?? 1);
    if (colSpan > 1) skipCount = colSpan - 1;
    const stickyProps = getSummaryStickyProps(leafColumns, stickyMeta, i, colSpan);
    cells.push({
      key: colKey,
      text: sc?.render ? sc.render(rows) : '',
      align: sc?.align ?? col.align,
      ...(colSpan > 1 ? { colSpan } : {}),
      sticky: stickyProps.sticky,
      edge: stickyProps.edge,
      style: stickyProps.style,
    });
  }
  return cells;
}

export function collectExpandableRowKeys<T extends Record<string, unknown>>(
  rows: readonly T[],
  childrenColumnName: string,
  rowKey: string | ((record: T) => string | number),
  rowExpandable?: (record: T) => boolean,
): (string | number)[] {
  const keys: (string | number)[] = [];
  rows.forEach((r, i) => {
    if (rowExpandable?.(r) !== false) keys.push(getDataTableRowKey(r, i, rowKey));
    const kids = r[childrenColumnName];
    if (Array.isArray(kids) && kids.length > 0) {
      keys.push(...collectExpandableRowKeys(kids as T[], childrenColumnName, rowKey, rowExpandable));
    }
  });
  return keys;
}

export function applyDataTableFilters<T extends Record<string, unknown>>(
  rows: readonly T[],
  leafColumns: readonly (DataTableColumnLike & { onFilter?: ((val: string | number | boolean, rec: T) => boolean) | undefined })[],
  filters: Readonly<Record<string, (string | number | boolean)[]>>,
): T[] {
  const activeEntries = Object.entries(filters).filter(([, vals]) => vals.length > 0);
  if (activeEntries.length === 0) return [...rows];
  return rows.filter((record) =>
    activeEntries.every(([colKey, vals]) => {
      const col = leafColumns.find((c, idx) => getDataTableColumnKey(c, idx) === colKey);
      if (!col) return true;
      if (col.onFilter) return vals.some((v) => col.onFilter?.(v, record));
      const cellVal = readDataTableCellValue(record, col.dataIndex ?? col.key);
      return vals.some((v) => v === cellVal);
    }),
  );
}

export function applyDataTableSort<T extends Record<string, unknown>>(
  rows: readonly T[],
  leafColumns: readonly (DataTableColumnLike & { sorter?: boolean | ((a: T, b: T) => number) | undefined })[],
  field: string | undefined,
  order: 'ascend' | 'descend' | undefined,
): T[] {
  if (!field || !order) return [...rows];
  const col = leafColumns.find((c, idx) => (c.dataIndex ?? getDataTableColumnKey(c, idx)) === field);
  if (!col || !col.sorter) return [...rows];
  const dir = order === 'descend' ? -1 : 1;
  const customSorter = typeof col.sorter === 'function' ? col.sorter : null;
  const sortField = col.dataIndex ?? col.key;
  return [...rows].sort((a, b) => {
    if (customSorter) return customSorter(a, b) * dir;
    const va = readDataTableCellValue(a, sortField);
    const vb = readDataTableCellValue(b, sortField);
    if (va === vb) return 0;
    if (va == null) return -1 * dir;
    if (vb == null) return 1 * dir;
    if (typeof va === 'number' && typeof vb === 'number') return (va - vb) * dir;
    return String(va).localeCompare(String(vb)) * dir;
  });
}

export function beginColumnResize(
  event: PointerEvent,
  opts: { minWidth?: number | undefined; maxWidth?: number | undefined; fallbackWidth?: number | undefined; onResize: (width: number) => void },
): void {
  event.preventDefault();
  event.stopPropagation();
  const handle = event.currentTarget as HTMLElement | null;
  const th = handle?.closest('th');
  const initialW = th?.getBoundingClientRect().width || opts.fallbackWidth || 120;
  const startX = event.clientX;
  const minW = opts.minWidth ?? 60;
  const maxW = opts.maxWidth ?? 1200;
  const rtlSign = isRtlDirection(handle) ? -1 : 1;
  const onMove = (moveEvent: PointerEvent) => {
    opts.onResize(Math.max(minW, Math.min(maxW, Math.round(initialW + (moveEvent.clientX - startX) * rtlSign))));
  };
  const onUp = () => {
    window.removeEventListener('pointermove', onMove);
    window.removeEventListener('pointerup', onUp);
    window.removeEventListener('pointercancel', onUp);
  };
  window.addEventListener('pointermove', onMove);
  window.addEventListener('pointerup', onUp);
  window.addEventListener('pointercancel', onUp);
}

export function computeKeyboardResizeWidth(
  event: KeyboardEvent,
  opts: { currentWidth?: number; colWidth?: number | string; minWidth?: number; maxWidth?: number },
): number | null {
  if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return null;
  event.preventDefault();
  const handle = event.currentTarget as HTMLElement;
  const isRtl = isRtlDirection(handle);
  const th = handle.closest('th');
  const parsedWidth = typeof opts.colWidth === 'number'
    ? opts.colWidth
    : (typeof opts.colWidth === 'string' ? parseFloat(opts.colWidth) : NaN);
  const rectW = th?.getBoundingClientRect().width;
  const measuredW = rectW && rectW > 0 ? rectW : undefined;
  const currentW = opts.currentWidth ?? measuredW ?? (Number.isFinite(parsedWidth) ? parsedWidth : 120);
  const step = (event.shiftKey ? 24 : 8) * (event.key === 'ArrowRight' ? 1 : -1) * (isRtl ? -1 : 1);
  const minW = opts.minWidth ?? 60;
  const maxW = opts.maxWidth ?? 1200;
  return Math.max(minW, Math.min(maxW, Math.round(currentW + step)));
}

export function computeVirtualWindow<T>(
  rows: T[],
  virtual: boolean,
  scrollTop: number,
  viewportHeight: number,
  rowHeight: number,
  getRowHeight?: ((row: T, index: number) => number) | undefined,
): { start: number; end: number; topPad: number; bottomPad: number; rows: T[] } {
  if (!virtual) return { start: 0, end: rows.length, topPad: 0, bottomPad: 0, rows };
  if (rows.length === 0) return { start: 0, end: 0, topPad: 0, bottomPad: 0, rows };
  if (!getRowHeight) {
    const start = Math.max(0, Math.floor(scrollTop / rowHeight) - 5);
    const end = Math.min(rows.length, Math.ceil((scrollTop + viewportHeight) / rowHeight) + 5);
    return { start, end, topPad: start * rowHeight, bottomPad: Math.max(0, (rows.length - end) * rowHeight), rows: rows.slice(start, end) };
  }
  const safeHeight = Math.max(24, rowHeight);
  const offsets = new Array<number>(rows.length + 1);
  offsets[0] = 0;
  for (let i = 0; i < rows.length; i += 1) {
    const item = rows[i];
    const h = item !== undefined ? Math.max(24, getRowHeight(item, i)) : safeHeight;
    offsets[i + 1] = (offsets[i] ?? 0) + h;
  }
  const totalHeight = offsets[rows.length] ?? 0;
  let visibleStart = 0;
  while (visibleStart < rows.length - 1 && (offsets[visibleStart + 1] ?? 0) <= scrollTop) {
    visibleStart += 1;
  }
  const start = Math.max(0, visibleStart - 5);
  const viewBottom = scrollTop + Math.max(100, viewportHeight);
  let visibleEnd = visibleStart;
  while (visibleEnd < rows.length && (offsets[visibleEnd] ?? 0) < viewBottom) {
    visibleEnd += 1;
  }
  const end = Math.min(rows.length, visibleEnd + 5);
  return {
    start,
    end,
    topPad: offsets[start] ?? 0,
    bottomPad: Math.max(0, totalHeight - (offsets[end] ?? totalHeight)),
    rows: rows.slice(start, end),
  };
}

export function flattenAllTreeRecords<T extends Record<string, unknown>>(
  rows: T[],
  hasTreeData: boolean,
  childrenColumnName: string,
): T[] {
  if (!hasTreeData) return rows;
  const out: T[] = [];
  const visit = (items: T[]) => {
    for (const item of items) {
      out.push(item);
      const children = item[childrenColumnName];
      if (Array.isArray(children)) visit(children as T[]);
    }
  };
  visit(rows);
  return out;
}

export interface DataTableProps<T extends Record<string, unknown> = Record<string, unknown>> {
  columns: DataTableColumn<T>[];
  data?: T[] | undefined;
  dataSource?: T[] | undefined;
  rowKey?: string | ((record: T) => string | number) | undefined;
  loading?: boolean | undefined;
  bordered?: boolean | DataTableBorderedConfig | undefined;
  stripe?: boolean | undefined;
  hover?: boolean | undefined;
  size?: DataTableSize | undefined;
  pagination?: false | DataTablePaginationConfig | undefined;
  rowSelection?: DataTableRowSelection<T> | undefined;
  expandable?: DataTableExpandable<T> | undefined;
  childrenColumnName?: string | undefined;
  indentSize?: number | undefined;
  resizable?: boolean | undefined;
  virtual?: boolean | undefined;
  virtualHeight?: number | undefined;
  rowHeight?: number | undefined;
  spanMethod?: ((info: { record: T; column: DataTableColumn<T>; rowIndex: number; colIndex: number }) => DataTableCellAttributes | [number, number] | undefined) | undefined;
  scroll?: DataTableScrollConfig | undefined;
  showHeader?: boolean | undefined;
  locale?: DataTableLocale | undefined;
  empty?: string | import('svelte').Snippet | undefined;
  summary?: import('svelte').Snippet<[{ data: T[] }]> | undefined;
  summaryColumns?: readonly DataTableSummaryColumn<T>[] | undefined;
  rowClass?: ((record: T, index: number) => string) | undefined;
  onRow?: ((record: T, index: number) => { onclick?: (event: MouseEvent) => void; ondblclick?: (event: MouseEvent) => void }) | undefined;
  onChange?: ((
    pagination: { current: number; pageSize: number },
    filters: Record<string, (string | number | boolean)[]>,
    sorter: DataTableSorterState,
  ) => void) | undefined;
  onchange?: ((
    pagination: { current: number; pageSize: number },
    filters: Record<string, (string | number | boolean)[]>,
    sorter: DataTableSorterState,
  ) => void) | undefined;
  class?: string | undefined;
}
