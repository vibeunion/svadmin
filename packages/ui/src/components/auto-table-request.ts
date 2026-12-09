import type { Filter, Sort } from '@svadmin/core';

export interface AutoTableRequestParams<
  TFilter extends Record<string, unknown> = Record<string, unknown>,
  TSort = Array<{ field: string; order: 'asc' | 'desc' }>,
> {
  current: number;
  pageSize: number;
  filters: TFilter;
  sorters: TSort;
  search: string;
  params?: Record<string, unknown> | undefined;
}

export interface AutoTableRequestResult<T extends Record<string, unknown> = Record<string, unknown>> {
  data: T[];
  total: number;
  success?: boolean;
  message?: string;
  errorMessage?: string;
}

export type AutoTableRequestFn<
  T extends Record<string, unknown> = Record<string, unknown>,
  TFilter extends Record<string, unknown> = Record<string, unknown>,
  TSort = Array<{ field: string; order: 'asc' | 'desc' }>,
> = (
  params: AutoTableRequestParams<TFilter, TSort>,
) => Promise<AutoTableRequestResult<T>>;

export interface AutoTableSummaryColumn<T extends Record<string, unknown> = Record<string, unknown>> {
  key: string;
  render: (rows: T[]) => string | number;
  align?: 'left' | 'center' | 'right';
  colSpan?: number | undefined;
}

export interface FlattenedTreeRow<T extends Record<string, unknown> = Record<string, unknown>> {
  record: T;
  depth: number;
  hasChildren: boolean;
  key: string;
}

export interface FlattenTableTreeOptions<T extends Record<string, unknown> = Record<string, unknown>> {
  loadedChildren?: ReadonlyMap<string, readonly T[]> | undefined;
  canLoadChildren?: ((record: T) => boolean) | undefined;
  hasLoader?: boolean | undefined;
}

export function flattenTableTreeRows<T extends Record<string, unknown>>(
  records: readonly T[],
  childrenColumnName: string,
  expandedKeys: ReadonlySet<string>,
  primaryKey = 'id',
  expandAll = false,
  treeOptions?: FlattenTableTreeOptions<T>,
): FlattenedTreeRow<T>[] {
  const result: FlattenedTreeRow<T>[] = [];
  function visit(nodes: readonly T[], depth: number, prefix: string) {
    for (let i = 0; i < nodes.length; i += 1) {
      const node = nodes[i];
      if (!node) continue;
      const rawKey = node[primaryKey] ?? node['id'] ?? `${prefix}${i}`;
      const key = String(rawKey);
      const loaded = treeOptions?.loadedChildren?.get(key);
      const rawChildren = loaded ?? (Array.isArray(node[childrenColumnName]) ? (node[childrenColumnName] as T[]) : undefined);
      const hasStaticChildren = Array.isArray(rawChildren) && rawChildren.length > 0;
      const canLazyLoad = Boolean(
        treeOptions?.hasLoader
          && !treeOptions?.loadedChildren?.has(key)
          && (treeOptions?.canLoadChildren?.(node) ?? !Array.isArray(node[childrenColumnName])),
      );
      const hasChildren = hasStaticChildren || canLazyLoad;
      result.push({ record: node, depth, hasChildren, key });
      if (hasStaticChildren && (expandAll || expandedKeys.has(key))) {
        visit(rawChildren, depth + 1, `${key}.`);
      }
    }
  }
  visit(records, 0, '');
  return result;
}

export function collectAllTreeRowKeys<T extends Record<string, unknown>>(
  records: readonly T[],
  childrenColumnName: string,
  primaryKey = 'id',
): string[] {
  const keys: string[] = [];
  function visit(nodes: readonly T[], prefix: string) {
    for (let i = 0; i < nodes.length; i += 1) {
      const node = nodes[i];
      if (!node) continue;
      const key = String(node[primaryKey] ?? node['id'] ?? `${prefix}${i}`);
      const children = node[childrenColumnName];
      if (Array.isArray(children) && children.length > 0) {
        keys.push(key);
        visit(children as T[], `${key}.`);
      }
    }
  }
  visit(records, '');
  return keys;
}

export interface VirtualWindowOptions<T> {
  overscan?: number | undefined;
  getRowHeight?: ((row: T, index: number) => number) | undefined;
}

export function computeVirtualWindow<T>(
  rows: readonly T[],
  scrollTop: number,
  viewportHeight: number,
  rowHeight: number,
  overscanOrOptions: number | VirtualWindowOptions<T> = 4,
): {
  visibleRows: readonly T[];
  startIndex: number;
  topSpacerHeight: number;
  bottomSpacerHeight: number;
} {
  if (rows.length === 0) {
    return { visibleRows: rows, startIndex: 0, topSpacerHeight: 0, bottomSpacerHeight: 0 };
  }
  const overscan = typeof overscanOrOptions === 'number' ? overscanOrOptions : (overscanOrOptions.overscan ?? 4);
  const getRowHeight = typeof overscanOrOptions === 'object' ? overscanOrOptions.getRowHeight : undefined;
  const safeHeight = Math.max(24, rowHeight);
  if (!getRowHeight) {
    const rawStart = Math.max(0, Math.floor(scrollTop / safeHeight) - overscan);
    const startIndex = Math.min(Math.max(0, rows.length - 1), rawStart);
    const visibleCount = Math.ceil(Math.max(100, viewportHeight) / safeHeight) + overscan * 2;
    const endIndex = Math.min(rows.length, startIndex + visibleCount);
    return {
      visibleRows: rows.slice(startIndex, endIndex),
      startIndex,
      topSpacerHeight: startIndex * safeHeight,
      bottomSpacerHeight: Math.max(0, (rows.length - endIndex) * safeHeight),
    };
  }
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
  const startIndex = Math.max(0, visibleStart - overscan);
  const viewBottom = scrollTop + Math.max(100, viewportHeight);
  let visibleEnd = visibleStart;
  while (visibleEnd < rows.length && (offsets[visibleEnd] ?? 0) < viewBottom) {
    visibleEnd += 1;
  }
  const endIndex = Math.min(rows.length, visibleEnd + overscan);
  const topSpacerHeight = offsets[startIndex] ?? 0;
  const bottomSpacerHeight = Math.max(0, totalHeight - (offsets[endIndex] ?? totalHeight));
  return {
    visibleRows: rows.slice(startIndex, endIndex),
    startIndex,
    topSpacerHeight,
    bottomSpacerHeight,
  };
}

export function buildAutoTableVirtualWindow<T extends { id: string }>(
  rows: readonly T[],
  virtual: boolean,
  scrollTop: number,
  viewportHeight: number,
  rowHeight: number,
  measuredHeights: Readonly<Record<string, number>>,
  hasExpandedRender: boolean,
  isExpanded: (id: string) => boolean,
) {
  if (!virtual) return null;
  return computeVirtualWindow(rows, scrollTop, viewportHeight, rowHeight, {
    getRowHeight: (row) => {
      const exp = hasExpandedRender && isExpanded(row.id);
      return measuredHeights[`${row.id}:${exp ? '1' : '0'}`] ?? (rowHeight + (exp ? Math.max(72, rowHeight * 2) : 0));
    },
  });
}

export interface AutoTableRequestState<T extends Record<string, unknown> = Record<string, unknown>> {
  data: T[];
  total: number;
  isLoading: boolean;
  isFetching: boolean;
  isError: boolean;
  error: Error | null;
}

export interface ExecuteRequestCallbacks<T extends Record<string, unknown>> {
  postData?: ((data: T[]) => T[]) | undefined;
  onLoad?: ((data: T[]) => void) | undefined;
  onRequestError?: ((error: Error) => void) | undefined;
  onSettled?: (() => void) | undefined;
}

export function executeAutoTableRequest<
  T extends Record<string, unknown>,
  TFilter extends Record<string, unknown> = Record<string, unknown>,
  TSort = Array<{ field: string; order: 'asc' | 'desc' }>,
>(
  fn: AutoTableRequestFn<T, TFilter, TSort>,
  params: AutoTableRequestParams<TFilter, TSort>,
  prev: AutoTableRequestState<T>,
  onUpdate: (next: AutoTableRequestState<T>) => void,
  callbacks?: ExecuteRequestCallbacks<T>,
): () => void {
  let cancelled = false;
  onUpdate({ ...prev, isFetching: true, isLoading: prev.data.length === 0, isError: false, error: null });
  void fn(params)
    .then((res) => {
      if (cancelled) return;
      if (res && res.success === false) {
        const errMsg = res.errorMessage ?? res.message ?? 'Request failed';
        const err = new Error(errMsg);
        onUpdate({ ...prev, isLoading: false, isFetching: false, isError: true, error: err });
        callbacks?.onRequestError?.(err);
        callbacks?.onSettled?.();
        return;
      }
      const rawRows = Array.isArray(res?.data) ? res.data : [];
      const rows = callbacks?.postData ? callbacks.postData(rawRows) : rawRows;
      onUpdate({
        data: rows,
        total: typeof res?.total === 'number' ? res.total : rows.length,
        isLoading: false,
        isFetching: false,
        isError: false,
        error: null,
      });
      callbacks?.onLoad?.(rows);
      callbacks?.onSettled?.();
    })
    .catch((err) => {
      if (cancelled) return;
      const errorObj = err instanceof Error ? err : new Error(String(err));
      onUpdate({ ...prev, isLoading: false, isFetching: false, isError: true, error: errorObj });
      callbacks?.onRequestError?.(errorObj);
      callbacks?.onSettled?.();
    });
  return () => {
    cancelled = true;
  };
}

function matchesSingleFilter(row: Record<string, unknown>, filter: Filter): boolean {
  if (!('field' in filter)) {
    return filter.operator === 'or'
      ? filter.value.some((child) => matchesSingleFilter(row, child))
      : filter.value.every((child) => matchesSingleFilter(row, child));
  }
  const raw = row[filter.field];
  const target = filter.value;
  if (target === undefined || target === null || target === '') return true;
  switch (filter.operator) {
    case 'eq':
      return String(raw ?? '') === String(target);
    case 'ne':
      return String(raw ?? '') !== String(target);
    case 'in':
      return Array.isArray(target) && target.some((item) => String(item) === String(raw ?? ''));
    case 'gte':
      return typeof raw === 'number' || typeof target === 'number'
        ? Number(raw) >= Number(target)
        : String(raw ?? '') >= String(target);
    case 'lte':
      return typeof raw === 'number' || typeof target === 'number'
        ? Number(raw) <= Number(target)
        : String(raw ?? '') <= String(target);
    case 'between':
      if (Array.isArray(target) && target.length >= 2) {
        const [minV, maxV] = target;
        if (typeof raw === 'number' || typeof minV === 'number' || typeof maxV === 'number') {
          return Number(raw) >= Number(minV) && Number(raw) <= Number(maxV);
        }
        return String(raw ?? '') >= String(minV ?? '') && String(raw ?? '') <= String(maxV ?? '');
      }
      return true;
    case 'contains':
    default:
      return String(raw ?? '').toLowerCase().includes(String(target).toLowerCase());
  }
}

export function applyLocalDataQuery<T extends Record<string, unknown>>(
  rows: readonly T[],
  filters: readonly Filter[],
  sorters: readonly Sort[],
  pagination: { current?: number | undefined; pageSize?: number | undefined } | false,
): { data: T[]; total: number } {
  const filtered = filters.length === 0
    ? [...rows]
    : rows.filter((row) => filters.every((filter) => matchesSingleFilter(row, filter)));
  const sorted = sorters.length === 0
    ? filtered
    : [...filtered].sort((a, b) => {
        for (const s of sorters) {
          const av = a[s.field];
          const bv = b[s.field];
          if (av === bv) continue;
          const cmp = typeof av === 'number' && typeof bv === 'number'
            ? av - bv
            : String(av ?? '').localeCompare(String(bv ?? ''));
          if (cmp !== 0) return s.order === 'desc' ? -cmp : cmp;
        }
        return 0;
      });
  const total = sorted.length;
  if (pagination === false) return { data: sorted, total };
  const pageSize = Math.max(1, pagination.pageSize ?? 10);
  const current = Math.max(1, pagination.current ?? 1);
  const start = (current - 1) * pageSize;
  return { data: sorted.slice(start, start + pageSize), total };
}
