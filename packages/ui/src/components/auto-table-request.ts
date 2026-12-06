export interface AutoTableRequestParams {
  current: number;
  pageSize: number;
  filters: Record<string, unknown>;
  sorters: Array<{ field: string; order: 'asc' | 'desc' }>;
  search: string;
  params?: Record<string, unknown> | undefined;
}

export interface AutoTableRequestResult<T extends Record<string, unknown> = Record<string, unknown>> {
  data: T[];
  total: number;
  success?: boolean;
}

export type AutoTableRequestFn<T extends Record<string, unknown> = Record<string, unknown>> = (
  params: AutoTableRequestParams,
) => Promise<AutoTableRequestResult<T>>;

export interface AutoTableSummaryColumn<T extends Record<string, unknown> = Record<string, unknown>> {
  key: string;
  render: (rows: T[]) => string | number;
  align?: 'left' | 'center' | 'right';
}

export interface FlattenedTreeRow<T extends Record<string, unknown> = Record<string, unknown>> {
  record: T;
  depth: number;
  hasChildren: boolean;
  key: string;
}

export function flattenTableTreeRows<T extends Record<string, unknown>>(
  records: readonly T[],
  childrenColumnName: string,
  expandedKeys: ReadonlySet<string>,
  primaryKey = 'id',
  expandAll = false,
): FlattenedTreeRow<T>[] {
  const result: FlattenedTreeRow<T>[] = [];
  function visit(nodes: readonly T[], depth: number, prefix: string) {
    for (let i = 0; i < nodes.length; i += 1) {
      const node = nodes[i];
      if (!node) continue;
      const rawKey = node[primaryKey] ?? `${prefix}${i}`;
      const key = String(rawKey);
      const children = node[childrenColumnName];
      const hasChildren = Array.isArray(children) && children.length > 0;
      result.push({ record: node, depth, hasChildren, key });
      if (hasChildren && (expandAll || expandedKeys.has(key))) {
        visit(children as T[], depth + 1, `${key}.`);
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
      const key = String(node[primaryKey] ?? `${prefix}${i}`);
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

export function computeVirtualWindow<T>(
  rows: readonly T[],
  scrollTop: number,
  viewportHeight: number,
  rowHeight: number,
  overscan = 4,
): {
  visibleRows: readonly T[];
  startIndex: number;
  topSpacerHeight: number;
  bottomSpacerHeight: number;
} {
  if (rows.length === 0) {
    return { visibleRows: rows, startIndex: 0, topSpacerHeight: 0, bottomSpacerHeight: 0 };
  }
  const safeHeight = Math.max(24, rowHeight);
  const startIndex = Math.max(0, Math.floor(scrollTop / safeHeight) - overscan);
  const visibleCount = Math.ceil(Math.max(100, viewportHeight) / safeHeight) + overscan * 2;
  const endIndex = Math.min(rows.length, startIndex + visibleCount);
  return {
    visibleRows: rows.slice(startIndex, endIndex),
    startIndex,
    topSpacerHeight: startIndex * safeHeight,
    bottomSpacerHeight: Math.max(0, (rows.length - endIndex) * safeHeight),
  };
}

export interface AutoTableRequestState<T extends Record<string, unknown> = Record<string, unknown>> {
  data: T[];
  total: number;
  isLoading: boolean;
  isFetching: boolean;
  isError: boolean;
  error: Error | null;
}

export function executeAutoTableRequest<T extends Record<string, unknown>>(
  fn: AutoTableRequestFn<T>,
  params: AutoTableRequestParams,
  prev: AutoTableRequestState<T>,
  onUpdate: (next: AutoTableRequestState<T>) => void,
): () => void {
  let cancelled = false;
  onUpdate({ ...prev, isFetching: true, isLoading: prev.data.length === 0, isError: false, error: null });
  void fn(params)
    .then((res) => {
      if (cancelled) return;
      const rows = Array.isArray(res?.data) ? res.data : [];
      onUpdate({ data: rows, total: typeof res?.total === 'number' ? res.total : rows.length, isLoading: false, isFetching: false, isError: false, error: null });
    })
    .catch((err) => {
      if (cancelled) return;
      onUpdate({ ...prev, isLoading: false, isFetching: false, isError: true, error: err instanceof Error ? err : new Error(String(err)) });
    });
  return () => {
    cancelled = true;
  };
}
