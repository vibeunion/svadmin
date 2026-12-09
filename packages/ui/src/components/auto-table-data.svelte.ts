import { tick, untrack } from 'svelte';
import type { QueryClient } from '@tanstack/svelte-query';
import {
  parseQueryKey,
  useList,
  type AdminContextAccessor,
  type Filter,
  type Pagination,
  type ResourceContract,
  type Sort,
} from '@svadmin/core';
import { definedOptions } from '@svadmin/core/options';
import { snapshotPlainData } from '@svadmin/core/schema';
import type { ResourceRendering } from '../rendering/index.js';
import {
  applyLocalDataQuery,
  collectAllTreeRowKeys,
  executeAutoTableRequest,
  flattenTableTreeRows,
  type AutoTableRequestFn,
  type AutoTableRequestState,
} from './auto-table-request.js';
import { checkedTableRowsForKey, copyTableRecordForKey, resolveRowId } from './auto-table-helpers.js';
import { type TableRecord } from './table-contract.js';

interface DataControllerOptions {
  request: () => AutoTableRequestFn | undefined;
  dataSource: () => Record<string, unknown>[] | undefined;
  postData?: () => ((data: Record<string, unknown>[]) => Record<string, unknown>[]) | undefined;
  onLoad?: () => ((data: Record<string, unknown>[]) => void) | undefined;
  onRequestError?: () => ((error: Error) => void) | undefined;
  paginationDisabled: () => boolean;
  manualRequest: () => boolean;
  extraParams: () => Record<string, unknown> | undefined;
  searchTransform?: () => ((values: Record<string, unknown>) => Record<string, unknown>) | undefined;
  beforeSearchSubmit?: () => ((params: Record<string, unknown>) => Record<string, unknown>) | undefined;
  resourceName: () => string;
  primaryKey: () => string;
  childrenColumnName: () => string | undefined;
  defaultExpandAllRows: () => boolean;
  loadChildren?: () => ((record: Record<string, unknown>, id: string | number) => Promise<Record<string, unknown>[]>) | undefined;
  canLoadChildren?: () => ((record: Record<string, unknown>) => boolean) | undefined;
  pollingInterval: () => number | undefined;
  pollingInBackground: () => boolean;
  canRead: () => boolean;
  queryScopeReady: () => boolean;
  activeRendering: () => ResourceRendering | undefined;
  binding: () => { resource: ResourceContract; dataProviderName: string; meta: unknown };
  queryPagination: () => Pagination;
  querySorters: () => Sort[];
  queryFilters: () => Filter[];
  filterValues: () => Record<string, string>;
  appliedSearchText: () => string;
  currentPage: () => number;
  externalPagination: () => { current: number; pageSize: number } | undefined;
  onResetToFirstPage: () => void;
  adminContext: AdminContextAccessor;
  queryClient: QueryClient;
}

export function createAutoTableDataController(options: DataControllerOptions) {
  let expandedTreeKeys = $state<Set<string>>(new Set());
  let loadedTreeChildren = $state<Map<string, TableRecord[]>>(new Map());
  let treeLoadingKeys = $state<Set<string>>(new Set());
  let treeLoadErrors = $state<Map<string, string>>(new Map());
  let treeLoadGeneration = 0;
  let initializedTreeExpand = $state(false);
  let requestNonce = $state(0);
  let prevManualRequest = untrack(() => options.manualRequest());
  let manualTriggered = $state(!prevManualRequest);
  let localDataSourceOverride = $state<Record<string, unknown>[] | null>(null);
  let lastExternalDataSource: Record<string, unknown>[] | undefined = untrack(() => options.dataSource());
  let pendingRequestWaiters: Array<() => void> = [];

  $effect.pre(() => {
    const nextManual = options.manualRequest();
    if (nextManual !== prevManualRequest) {
      prevManualRequest = nextManual;
      manualTriggered = !nextManual;
    }
  });

  const resolvedPollingInterval = $derived(options.pollingInterval());

  function flushRequestWaiters(): void {
    const waiters = pendingRequestWaiters;
    pendingRequestWaiters = [];
    for (const resolve of waiters) resolve();
  }

  $effect.pre(() => {
    const extSource = options.dataSource();
    if (extSource !== lastExternalDataSource) {
      lastExternalDataSource = extSource;
      localDataSourceOverride = null;
      treeLoadGeneration += 1;
      loadedTreeChildren = new Map();
      treeLoadingKeys = new Set();
      treeLoadErrors = new Map();
    }
  });

  function applySearchFilterTransforms(rawValues: Record<string, unknown>): Record<string, unknown> {
    let next = { ...rawValues };
    const transformFn = options.searchTransform?.();
    if (transformFn) next = transformFn(next);
    const beforeSubmit = options.beforeSearchSubmit?.();
    if (beforeSubmit) next = beforeSubmit(next);
    return next;
  }

  const effectiveQueryFilters = $derived.by(() => {
    const baseFilters = options.queryFilters();
    const hasTransform = Boolean(options.searchTransform?.() || options.beforeSearchSubmit?.());
    if (!hasTransform) return baseFilters;
    const rawMap: Record<string, unknown> = {};
    for (const f of baseFilters) {
      if ('field' in f && f.value !== undefined && f.value !== '') rawMap[f.field] = f.value;
    }
    for (const [k, v] of Object.entries(options.filterValues())) {
      if (v !== undefined && v !== '' && !(k in rawMap)) rawMap[k] = v;
    }
    const transformed = applySearchFilterTransforms(rawMap);
    const seenFields = new Set<string>();
    const updated: Filter[] = [];
    for (const f of baseFilters) {
      if (!('field' in f)) {
        updated.push(f);
        continue;
      }
      seenFields.add(f.field);
      if (f.field in transformed) {
        const nextVal = transformed[f.field];
        if (nextVal !== undefined && nextVal !== '') {
          updated.push({ field: f.field, operator: f.operator, value: nextVal });
        }
      }
    }
    for (const [key, val] of Object.entries(transformed)) {
      if (!seenFields.has(key) && val !== undefined && val !== '') {
        updated.push({ field: key, operator: 'eq', value: val });
      }
    }
    return updated;
  });

  const emptyListResult = {
    data: { data: [] as TableRecord[], total: 0 },
    isLoading: false,
    isFetching: false,
    isError: false,
    error: null as Error | null,
    refetch: async () => undefined,
  };
  const standaloneRequestOnly = (Boolean(options.request()) || options.dataSource() !== undefined) && !options.adminContext.providers?.['default'];
  const listResult = standaloneRequestOnly ? emptyListResult : useList({
    get resource() { void options.activeRendering(); return options.binding().resource; },
    get dataProviderName() { return options.binding().dataProviderName; },
    errorNotification: false,
    get queryOptions() {
      const intervalProp = resolvedPollingInterval;
      const interval = intervalProp !== undefined && intervalProp > 0 ? intervalProp : undefined;
      return definedOptions({
        enabled: !options.request() && options.dataSource() === undefined && options.canRead() && options.queryScopeReady() && manualTriggered,
        refetchInterval: interval,
        refetchIntervalInBackground: interval !== undefined ? options.pollingInBackground() : undefined,
      });
    },
    get pagination() { return options.queryPagination(); },
    get sorters() { return options.querySorters(); },
    get filters() { return effectiveQueryFilters; },
  });

  const extraParamsSignature = $derived.by(() => {
    const p = options.extraParams();
    return p ? JSON.stringify(p) : '';
  });
  let prevExtraParamsSignature = untrack(() => extraParamsSignature);
  let requestState = $state<AutoTableRequestState<TableRecord>>({
    data: [],
    total: 0,
    isLoading: false,
    isFetching: false,
    isError: false,
    error: null,
  });

  $effect(() => {
    const fn = options.request();
    if (!fn || !manualTriggered) return;
    void requestNonce;
    const sig = extraParamsSignature;
    if (sig !== prevExtraParamsSignature) {
      prevExtraParamsSignature = sig;
      if (untrack(() => options.currentPage() > 1 && !options.externalPagination())) {
        options.onResetToFirstPage();
        return;
      }
    }
    const pagination = options.queryPagination();
    const extra = options.extraParams();
    const rawFilters: Record<string, unknown> = {};
    for (const f of options.queryFilters()) {
      if ('field' in f && f.value !== undefined && f.value !== '') {
        rawFilters[f.field] = f.value;
      }
    }
    for (const [k, v] of Object.entries(options.filterValues())) {
      if (v !== undefined && v !== '' && !(k in rawFilters)) {
        rawFilters[k] = v;
      }
    }
    const filtersPayload = applySearchFilterTransforms(rawFilters);
    return executeAutoTableRequest(fn, {
      current: pagination?.current ?? 1,
      pageSize: pagination?.pageSize ?? 10,
      filters: filtersPayload,
      sorters: options.querySorters().map((s) => ({ field: s.field, order: s.order })),
      search: options.appliedSearchText(),
      ...(extra ? { params: extra } : {}),
    }, untrack(() => requestState) as AutoTableRequestState<Record<string, unknown>>, (next) => { requestState = next as AutoTableRequestState<TableRecord>; }, {
      postData: options.postData?.(),
      onLoad: options.onLoad?.(),
      onRequestError: options.onRequestError?.(),
      onSettled: flushRequestWaiters,
    });
  });

  $effect(() => {
    return () => {
      flushRequestWaiters();
    };
  });

  $effect(() => {
    const fn = options.request();
    const interval = resolvedPollingInterval;
    if (!fn || !manualTriggered || !options.canRead() || interval === undefined || interval <= 0) return;
    const timer = setInterval(() => {
      if (!options.pollingInBackground() && typeof document !== 'undefined' && document.hidden) return;
      if (!untrack(() => requestState.isFetching)) {
        requestNonce += 1;
      }
    }, interval);
    return () => clearInterval(timer);
  });

  const dataSourceQuery = $derived.by(() => {
    const source = localDataSourceOverride ?? options.dataSource();
    if (source === undefined) return null;
    const post = options.postData?.();
    const transformed = post ? post([...source]) : [...source];
    const pag = options.paginationDisabled() ? false : options.queryPagination();
    const result = applyLocalDataQuery(transformed, effectiveQueryFilters, options.querySorters(), pag);
    return {
      data: { data: result.data as TableRecord[], total: result.total },
      isLoading: false,
      isFetching: false,
      isError: false,
      error: null as Error | null,
      refetch: async () => undefined,
    };
  });

  const query = $derived(options.request() ? {
    data: { data: requestState.data, total: requestState.total },
    isLoading: requestState.isLoading,
    isFetching: requestState.isFetching,
    isError: requestState.isError,
    error: requestState.error,
    refetch: async () => { await refreshList(); },
  } : (dataSourceQuery ?? listResult));

  async function loadTreeNodeChildren(key: string, record: TableRecord): Promise<void> {
    const loader = options.loadChildren?.();
    const colName = options.childrenColumnName();
    if (!loader || !colName || treeLoadingKeys.has(key) || loadedTreeChildren.has(key)) return;
    const canLoad = options.canLoadChildren?.();
    if (!(canLoad ? canLoad(record) : !Array.isArray(record[colName]))) return;
    const generation = treeLoadGeneration;
    treeLoadingKeys = new Set([...treeLoadingKeys, key]);
    if (treeLoadErrors.has(key)) {
      const nextErrs = new Map(treeLoadErrors);
      nextErrs.delete(key);
      treeLoadErrors = nextErrs;
    }
    try {
      const id = resolveRowId(record, options.primaryKey());
      const rawChildren: unknown = snapshotPlainData(await loader(record, id));
      if (generation !== treeLoadGeneration) return;
      if (!Array.isArray(rawChildren) || !rawChildren.every((child): child is Record<string, unknown> =>
        typeof child === 'object' && child !== null && !Array.isArray(child))) {
        throw new Error('Invalid tree children');
      }
      const checked = checkedTableRowsForKey(rawChildren, options.primaryKey());
      const nextLoaded = new Map(loadedTreeChildren);
      nextLoaded.set(key, checked);
      loadedTreeChildren = nextLoaded;
    } catch (err) {
      if (generation === treeLoadGeneration) {
        const nextErrs = new Map(treeLoadErrors);
        nextErrs.set(key, err instanceof Error && err.message ? err.message : 'Failed to load children');
        treeLoadErrors = nextErrs;
      }
    } finally {
      if (generation === treeLoadGeneration) {
        const nextLoading = new Set(treeLoadingKeys);
        nextLoading.delete(key);
        treeLoadingKeys = nextLoading;
      }
    }
  }

  function toggleTreeRow(key: string): void {
    const next = new Set(expandedTreeKeys);
    if (next.has(key)) {
      next.delete(key);
      expandedTreeKeys = next;
      return;
    }
    next.add(key);
    expandedTreeKeys = next;
    const targetNode = treeFlattened?.find((item) => item.key === key);
    if (targetNode) {
      void loadTreeNodeChildren(key, targetNode.record);
    }
  }

  $effect(() => {
    const colName = options.childrenColumnName();
    if (!colName || !options.defaultExpandAllRows() || initializedTreeExpand) return;
    const raw = query.data?.data;
    if (Array.isArray(raw) && raw.length > 0) {
      expandedTreeKeys = new Set(collectAllTreeRowKeys(raw as TableRecord[], colName, options.primaryKey()));
      initializedTreeExpand = true;
    }
  });

  const treeFlattened = $derived.by(() => {
    const colName = options.childrenColumnName();
    if (!colName) return null;
    const rendering = options.activeRendering();
    const raw = rendering ? rendering.records(query.data?.data ?? []) : query.data?.data ?? [];
    const loader = options.loadChildren?.();
    const canLoad = options.canLoadChildren?.();
    return flattenTableTreeRows(
      checkedTableRowsForKey(raw, options.primaryKey()),
      colName,
      expandedTreeKeys,
      options.primaryKey(),
      false,
      {
        loadedChildren: loadedTreeChildren,
        canLoadChildren: canLoad ? (r) => canLoad(r) : undefined,
        hasLoader: Boolean(loader),
      },
    );
  });

  const treeMetaMap = $derived(
    treeFlattened
      ? new Map(treeFlattened.map((item) => [item.key, { depth: item.depth, hasChildren: item.hasChildren }]))
      : null,
  );

  const pageRecords = {
    get ok(): boolean {
      if (!options.canRead()) return true;
      try {
        const rendering = options.activeRendering();
        checkedTableRowsForKey(rendering ? rendering.records(query.data?.data ?? []) : query.data?.data ?? [], options.primaryKey());
        return true;
      } catch {
        return false;
      }
    },
    get data(): TableRecord[] {
      if (!options.canRead()) return [];
      try {
        if (treeFlattened) return treeFlattened.map((item) => item.record);
        const rendering = options.activeRendering();
        return checkedTableRowsForKey(rendering ? rendering.records(query.data?.data ?? []) : query.data?.data ?? [], options.primaryKey());
      } catch {
        return [];
      }
    },
  };

  async function refreshList(): Promise<void> {
    if (!options.canRead()) return;
    if (options.request()) {
      manualTriggered = true;
      const done = new Promise<void>((resolve) => {
        pendingRequestWaiters.push(resolve);
      });
      requestNonce += 1;
      await done;
      return;
    }
    if (options.dataSource() !== undefined) return;
    if (query.isFetching) return;
    const previousPage = options.currentPage();
    if (previousPage === 1 || options.externalPagination()) {
      await listResult.refetch();
      return;
    }
    options.onResetToFirstPage();
    try {
      await tick();
      const targetResource = options.resourceName();
      const providerName = options.binding().dataProviderName ?? 'default';
      const tenant = options.adminContext.queryKeyMatcher(targetResource).tenant;
      const expectedFilters = JSON.stringify(options.queryFilters());
      const expectedSorters = JSON.stringify(options.querySorters());
      await options.queryClient.refetchQueries({
        type: 'active',
        predicate: (candidate) => {
          const descriptor = parseQueryKey(candidate.queryKey);
          if (!descriptor || descriptor.kind !== 'data' || descriptor.action !== 'list'
            || descriptor.resource !== targetResource || providerName !== descriptor.provider
            || descriptor.tenant !== tenant) return false;
          if (!descriptor.params || typeof descriptor.params !== 'object' || Array.isArray(descriptor.params)) return false;
          const params = descriptor.params as { pagination?: { current?: unknown }; filters?: unknown; sorters?: unknown };
          return params.pagination?.current === 1
            && JSON.stringify(params.filters ?? []) === expectedFilters
            && JSON.stringify(params.sorters ?? []) === expectedSorters;
        },
      });
    } catch { /* 第一页查询自有错误态并支持原地重试 */ }
  }

  function retryList(): void {
    if (!options.canRead() || query.isFetching) return;
    manualTriggered = true;
    if (options.request()) { requestNonce += 1; return; }
    void listResult.refetch();
  }

  function triggerManual(): void {
    manualTriggered = true;
  }

  function refreshPermission(): void {
    const targetResource = options.resourceName();
    void options.queryClient.invalidateQueries({
      predicate: (q) => { const p = parseQueryKey(q.queryKey); return p?.kind === 'access' && p.resource === targetResource; },
    }).catch(() => {});
  }

  function upsertLocalRow(savedRow: Record<string, unknown>, isNew: boolean, position: 'top' | 'bottom' = 'bottom'): void {
    const pk = options.primaryKey();
    const targetId = String(resolveRowId(savedRow, pk));
    const plain = copyTableRecordForKey(savedRow, pk);
    if (options.request()) {
      const idx = requestState.data.findIndex((r) => String(resolveRowId(r, pk)) === targetId);
      if (idx >= 0) {
        const next = [...requestState.data];
        next[idx] = plain;
        requestState = { ...requestState, data: next };
      } else if (isNew) {
        const next = position === 'top' ? [plain, ...requestState.data] : [...requestState.data, plain];
        requestState = { ...requestState, data: next, total: requestState.total + 1 };
      }
    } else if (options.dataSource() !== undefined) {
      const base = [...(localDataSourceOverride ?? options.dataSource() ?? [])];
      const idx = base.findIndex((r) => String(resolveRowId(r, pk)) === targetId);
      if (idx >= 0) {
        base[idx] = plain;
      } else if (isNew) {
        if (position === 'top') base.unshift(plain);
        else base.push(plain);
      }
      localDataSourceOverride = base;
    }
  }

  function removeLocalRow(key: string | number): void {
    const pk = options.primaryKey();
    const sKey = String(key);
    if (options.request()) {
      const next = requestState.data.filter((r) => String(resolveRowId(r, pk)) !== sKey);
      if (next.length !== requestState.data.length) {
        requestState = { ...requestState, data: next, total: Math.max(0, requestState.total - 1) };
      }
    } else if (options.dataSource() !== undefined) {
      const base = localDataSourceOverride ?? options.dataSource() ?? [];
      localDataSourceOverride = base.filter((r) => String(resolveRowId(r, pk)) !== sKey);
    }
  }

  return {
    get query() { return query; },
    get pageRecords() { return pageRecords; },
    get treeMetaMap() { return treeMetaMap; },
    get expandedTreeKeys() { return expandedTreeKeys; },
    get treeLoadingKeys() { return treeLoadingKeys; },
    get treeLoadErrors() { return treeLoadErrors; },
    get requestNonce() { return requestNonce; },
    toggleTreeRow,
    refreshList,
    retryList,
    triggerManual,
    refreshPermission,
    upsertLocalRow,
    removeLocalRow,
  };
}
