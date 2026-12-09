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
import type { ResourceRendering } from '../rendering/index.js';
import {
  collectAllTreeRowKeys,
  executeAutoTableRequest,
  flattenTableTreeRows,
  type AutoTableRequestFn,
  type AutoTableRequestState,
} from './auto-table-request.js';
import { checkedTableRows, type TableRecord } from './table-contract.js';

interface DataControllerOptions {
  request: () => AutoTableRequestFn | undefined;
  manualRequest: boolean;
  extraParams: () => Record<string, unknown> | undefined;
  searchTransform?: () => ((values: Record<string, unknown>) => Record<string, unknown>) | undefined;
  beforeSearchSubmit?: () => ((params: Record<string, unknown>) => Record<string, unknown>) | undefined;
  resourceName: () => string;
  primaryKey: () => string;
  childrenColumnName: () => string | undefined;
  defaultExpandAllRows: () => boolean;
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
  let initializedTreeExpand = $state(false);
  let requestNonce = $state(0);
  let manualTriggered = $state(!options.manualRequest);

  const emptyListResult = {
    data: { data: [] as TableRecord[], total: 0 },
    isLoading: false,
    isFetching: false,
    isError: false,
    error: null as Error | null,
    refetch: async () => undefined,
  };
  const standaloneRequestOnly = Boolean(options.request()) && !options.adminContext.providers?.['default'];
  const listResult = standaloneRequestOnly ? emptyListResult : useList({
    get resource() { void options.activeRendering(); return options.binding().resource; },
    get dataProviderName() { return options.binding().dataProviderName; },
    errorNotification: false,
    get queryOptions() {
      const intervalProp = options.pollingInterval();
      const interval = intervalProp !== undefined && intervalProp > 0 ? intervalProp : undefined;
      return definedOptions({
        enabled: !options.request() && options.canRead() && options.queryScopeReady() && manualTriggered,
        refetchInterval: interval,
        refetchIntervalInBackground: interval !== undefined ? options.pollingInBackground() : undefined,
      });
    },
    get pagination() { return options.queryPagination(); },
    get sorters() { return options.querySorters(); },
    get filters() { return options.queryFilters(); },
  });

  const extraParamsSignature = $derived.by(() => {
    const p = options.extraParams();
    return p ? JSON.stringify(p) : '';
  });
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
    void extraParamsSignature;
    const pagination = options.queryPagination();
    const extra = options.extraParams();
    let filtersPayload: Record<string, unknown> = { ...options.filterValues() };
    const transformFn = options.searchTransform?.();
    if (transformFn) filtersPayload = transformFn(filtersPayload);
    const beforeSubmit = options.beforeSearchSubmit?.();
    if (beforeSubmit) filtersPayload = beforeSubmit(filtersPayload);
    return executeAutoTableRequest(fn, {
      current: pagination?.current ?? 1,
      pageSize: pagination?.pageSize ?? 10,
      filters: filtersPayload,
      sorters: options.querySorters().map((s) => ({ field: s.field, order: s.order })),
      search: options.appliedSearchText(),
      ...(extra ? { params: extra } : {}),
    }, untrack(() => requestState), (next) => { requestState = next as AutoTableRequestState<TableRecord>; });
  });

  $effect(() => {
    const fn = options.request();
    const interval = options.pollingInterval();
    if (!fn || !manualTriggered || !options.canRead() || interval === undefined || interval <= 0) return;
    const timer = setInterval(() => {
      if (!options.pollingInBackground() && typeof document !== 'undefined' && document.hidden) return;
      if (!untrack(() => requestState.isFetching)) {
        requestNonce += 1;
      }
    }, interval);
    return () => clearInterval(timer);
  });

  const query = $derived(options.request() ? {
    data: { data: requestState.data, total: requestState.total },
    isLoading: requestState.isLoading,
    isFetching: requestState.isFetching,
    isError: requestState.isError,
    error: requestState.error,
    refetch: async () => { requestNonce += 1; },
  } : listResult);

  function toggleTreeRow(key: string): void {
    const next = new Set(expandedTreeKeys);
    if (next.has(key)) next.delete(key); else next.add(key);
    expandedTreeKeys = next;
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
    return flattenTableTreeRows(checkedTableRows(raw), colName, expandedTreeKeys, options.primaryKey());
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
        checkedTableRows(rendering ? rendering.records(query.data?.data ?? []) : query.data?.data ?? []);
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
        return checkedTableRows(rendering ? rendering.records(query.data?.data ?? []) : query.data?.data ?? []);
      } catch {
        return [];
      }
    },
  };

  async function refreshList(): Promise<void> {
    if (!options.canRead() || query.isFetching) return;
    if (options.request()) { requestNonce += 1; return; }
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

  return {
    get query() { return query; },
    get pageRecords() { return pageRecords; },
    get treeMetaMap() { return treeMetaMap; },
    get expandedTreeKeys() { return expandedTreeKeys; },
    toggleTreeRow,
    refreshList,
    retryList,
    triggerManual,
    refreshPermission,
  };
}
