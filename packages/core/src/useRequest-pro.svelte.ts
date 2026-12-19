import { onDestroy } from 'svelte';
import { resolveRequestCacheStore } from './useRequest-cache';
import {
  bindRequestSignal,
  useRequest,
  type UseRequestOptions,
  type UseRequestResult,
} from './useRequest.svelte';

export interface PaginationServiceParams {
  current: number;
  pageSize: number;
  [key: string]: unknown;
}

export interface PaginationState {
  readonly current: number;
  readonly pageSize: number;
  readonly total: number;
  readonly totalPage: number;
  changeCurrent: (current: number) => void;
  changePageSize: (pageSize: number) => void;
  changePagination: (current: number, pageSize: number) => void;
  onChange: (current: number, pageSize: number) => void;
}

export interface UsePaginationOptions<
  TData,
  TParams extends [PaginationServiceParams, ...unknown[]] = [PaginationServiceParams, ...unknown[]],
> extends Omit<UseRequestOptions<TData, TParams>, 'defaultParams'> {
  defaultPageSize?: number;
  defaultCurrent?: number;
  defaultParams?: TParams;
  totalKey?: string;
}

export interface UsePaginationResult<
  TData,
  TParams extends [PaginationServiceParams, ...unknown[]] = [PaginationServiceParams, ...unknown[]],
> extends UseRequestResult<TData, TParams> {
  readonly pagination: PaginationState;
}

export interface LoadMoreData<TItem = unknown> {
  list: TItem[];
  nextCursor?: string | number | null;
  hasMore?: boolean;
  total?: number;
}

export interface LoadMoreServiceParams<TData extends LoadMoreData<unknown>> {
  page: number;
  pageSize: number;
  cursor: string | number | undefined;
  data: TData | undefined;
}

export interface UseLoadMoreOptions<TData extends LoadMoreData<unknown>> {
  manual?: boolean;
  pageSize?: number;
  initialCursor?: string | number;
  initialData?: TData;
  isNoMore?: (data: TData | undefined) => boolean;
  ready?: boolean | (() => boolean);
  refreshDeps?: () => unknown;
  reloadDeps?: () => unknown;
  refreshDepsAction?: () => void;
  retryCount?: number;
  retryInterval?: number;
  /** 缓存键：挂载时复用缓存并同步增量结果。 */
  cacheKey?: string;
  /** 缓存新鲜时长（ms）。 */
  staleTime?: number;
  /** 缓存回收时长（ms），默认 300000。 */
  cacheTime?: number;
  /** 周期轮询首页刷新间隔（ms）。 */
  pollingInterval?: number;
  /** 页面隐藏时是否继续轮询，默认 true。 */
  pollingWhenHidden?: boolean;
  /** 底部哨兵元素（或 getter），可见时自动触发 `loadMore()`。 */
  target?: HTMLElement | null | (() => HTMLElement | null | undefined);
  onBefore?: (params: LoadMoreServiceParams<TData>) => void;
  onSuccess?: (data: TData, params: LoadMoreServiceParams<TData>) => void;
  onError?: (error: Error, params: LoadMoreServiceParams<TData>) => void;
  onFinally?: (
    params: LoadMoreServiceParams<TData>,
    data: TData | undefined,
    error: Error | undefined,
  ) => void;
}

export interface UseLoadMoreResult<TData extends LoadMoreData<unknown>> {
  readonly data: TData | undefined;
  readonly loading: boolean;
  readonly loadingMore: boolean;
  readonly noMore: boolean;
  readonly error: Error | undefined;
  loadMore: () => void;
  loadMoreAsync: () => Promise<TData | undefined>;
  reload: () => void;
  reloadAsync: () => Promise<TData>;
  mutate: (next: TData | ((prev: TData | undefined) => TData)) => void;
  observeSentinel: (element: HTMLElement | null | undefined) => () => void;
  cancel: () => void;
}

function tryOnDestroy(fn: () => void): void {
  try {
    onDestroy(fn);
  } catch {
    // 允许在非组件上下文中手动管理生命周期
  }
}

function sleepWithAbort(ms: number, signal: AbortSignal): Promise<void> {
  if (ms <= 0) return Promise.resolve();
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(new DOMException('Aborted', 'AbortError'));
      return;
    }
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(new DOMException('Aborted', 'AbortError'));
    };
    signal.addEventListener('abort', onAbort, { once: true });
  });
}

function extractTotalCount(data: unknown, totalKey: string): number | undefined {
  if (!data || typeof data !== 'object') return undefined;
  const candidate = (data as Record<string, unknown>)[totalKey];
  return typeof candidate === 'number' && Number.isFinite(candidate) ? candidate : undefined;
}

/**
 * 基于 `useRequest` 的分页请求 Hook，内置 current / pageSize / total / totalPage 状态与切换方法。
 */
export function usePagination<
  TData = { list?: unknown[]; total: number },
  TParams extends [PaginationServiceParams, ...unknown[]] = [PaginationServiceParams, ...unknown[]],
>(
  service: (...params: TParams) => Promise<TData>,
  options: UsePaginationOptions<TData, TParams> = {},
): UsePaginationResult<TData, TParams> {
  const defaultCurrent = Math.max(1, Math.trunc(options.defaultCurrent ?? 1));
  const defaultPageSize = Math.max(1, Math.trunc(options.defaultPageSize ?? 10));
  const totalKey = options.totalKey ?? 'total';

  let current = $state(defaultCurrent);
  let pageSize = $state(defaultPageSize);
  let lastKnownTotal = $state(0);

  const initialFirstParam: PaginationServiceParams = {
    ...(options.defaultParams?.[0] ?? {}),
    current: options.defaultParams?.[0]?.current ?? defaultCurrent,
    pageSize: options.defaultParams?.[0]?.pageSize ?? defaultPageSize,
  };
  current = Math.max(1, Math.trunc(initialFirstParam.current));
  pageSize = Math.max(1, Math.trunc(initialFirstParam.pageSize));

  const initialRest = options.defaultParams ? options.defaultParams.slice(1) : [];
  const defaultParams = [initialFirstParam, ...initialRest] as TParams;

  const {
    defaultCurrent: _dc,
    defaultPageSize: _dps,
    totalKey: _tk,
    defaultParams: _dp,
    refreshDeps,
    refreshDepsAction,
    onSuccess,
    ...restOptions
  } = options;

  const req = useRequest<TData, TParams>(service, {
    ...restOptions,
    defaultParams,
    ...(refreshDeps
      ? {
          refreshDeps,
          refreshDepsAction: () => {
            if (refreshDepsAction) {
              refreshDepsAction();
            } else if (!options.manual) {
              changeCurrent(1);
            }
          },
        }
      : {}),
    onSuccess: (res, params) => {
      const nextTotal = extractTotalCount(res, totalKey);
      if (nextTotal !== undefined) lastKnownTotal = nextTotal;
      onSuccess?.(res, params);
    },
  });

  const total = $derived(extractTotalCount(req.data, totalKey) ?? lastKnownTotal);
  const totalPage = $derived(pageSize > 0 ? Math.ceil(total / pageSize) : 0);

  function syncParamsToState(params: TParams): void {
    const first = params[0];
    if (first && typeof first === 'object') {
      if (typeof first.current === 'number' && Number.isFinite(first.current)) {
        current = Math.max(1, Math.trunc(first.current));
      }
      if (typeof first.pageSize === 'number' && Number.isFinite(first.pageSize)) {
        pageSize = Math.max(1, Math.trunc(first.pageSize));
      }
    }
  }

  function buildNextParams(nextCurrent: number, nextPageSize: number): TParams {
    const [prevFirst, ...rest] = req.params;
    const mergedFirst: PaginationServiceParams = {
      ...(prevFirst ?? {}),
      current: nextCurrent,
      pageSize: nextPageSize,
    };
    return [mergedFirst, ...rest] as TParams;
  }

  function run(...params: TParams): void {
    if (params.length > 0) syncParamsToState(params);
    req.run(...params);
  }

  function runAsync(...params: TParams): Promise<TData> {
    if (params.length > 0) syncParamsToState(params);
    return req.runAsync(...params);
  }

  function changeCurrent(nextCurrent: number): void {
    const safeCurrent = Math.max(1, Math.trunc(nextCurrent));
    current = safeCurrent;
    req.run(...buildNextParams(safeCurrent, pageSize));
  }

  function changePageSize(nextPageSize: number): void {
    const safePageSize = Math.max(1, Math.trunc(nextPageSize));
    pageSize = safePageSize;
    current = 1;
    req.run(...buildNextParams(1, safePageSize));
  }

  function changePagination(nextCurrent: number, nextPageSize: number): void {
    const safeCurrent = Math.max(1, Math.trunc(nextCurrent));
    const safePageSize = Math.max(1, Math.trunc(nextPageSize));
    current = safeCurrent;
    pageSize = safePageSize;
    req.run(...buildNextParams(safeCurrent, safePageSize));
  }

  const pagination: PaginationState = {
    get current() { return current; },
    get pageSize() { return pageSize; },
    get total() { return total; },
    get totalPage() { return totalPage; },
    changeCurrent,
    changePageSize,
    changePagination,
    onChange: changePagination,
  };

  return {
    get data() { return req.data; },
    get loading() { return req.loading; },
    get initialLoading() { return req.initialLoading; },
    get refreshing() { return req.refreshing; },
    get error() { return req.error; },
    get params() { return req.params; },
    run,
    runAsync,
    refresh: req.refresh,
    mutate: req.mutate,
    rollback: req.rollback,
    cancel: req.cancel,
    pagination,
  };
}

/**
 * 增量加载更多（支持游标与页码递增追加、loadingMore、noMore、reload）。
 */
export function useLoadMore<TData extends LoadMoreData<unknown>>(
  service: (params: LoadMoreServiceParams<TData>) => Promise<TData>,
  options: UseLoadMoreOptions<TData> = {},
): UseLoadMoreResult<TData> {
  const cacheStore = resolveRequestCacheStore();
  const cachedInit = options.cacheKey ? cacheStore.getCache<TData>(options.cacheKey) : undefined;
  const pageSize = Math.max(1, Math.trunc(options.pageSize ?? 10));
  let data = $state<TData | undefined>(cachedInit ? cachedInit.data : options.initialData);
  let loading = $state(false);
  let loadingMore = $state(false);
  let error = $state<Error | undefined>(undefined);
  let lastBatchCount = $state<number | null>(null);

  let currentPage = cachedInit?.params?.[0] && typeof cachedInit.params[0] === 'number'
    ? Math.max(1, cachedInit.params[0])
    : 1;
  let currentCursor: string | number | undefined = cachedInit?.data?.nextCursor ?? options.initialCursor;
  let latestSeq = 0;
  let activeController: AbortController | null = null;
  let pollingTimer: ReturnType<typeof setTimeout> | null = null;
  let unmounted = false;

  const noMore = $derived.by(() => {
    if (options.isNoMore) return Boolean(options.isNoMore(data));
    if (!data) return false;
    if (typeof data.hasMore === 'boolean') return !data.hasMore;
    if (data.nextCursor !== undefined) {
      return data.nextCursor === null || data.nextCursor === '';
    }
    if (typeof data.total === 'number') {
      return data.list.length >= data.total;
    }
    if (lastBatchCount !== null) {
      return lastBatchCount === 0 || (options.pageSize !== undefined && lastBatchCount < pageSize);
    }
    return false;
  });

  function isReady(): boolean {
    if (typeof options.ready === 'function') return Boolean(options.ready());
    return options.ready !== false;
  }

  function clearPolling(): void {
    if (pollingTimer !== null) {
      clearTimeout(pollingTimer);
      pollingTimer = null;
    }
  }

  function schedulePolling(): void {
    clearPolling();
    const interval = options.pollingInterval ?? 0;
    if (interval <= 0 || unmounted) return;
    if (
      options.pollingWhenHidden === false
      && typeof document !== 'undefined'
      && document.visibilityState === 'hidden'
    ) {
      return;
    }
    pollingTimer = setTimeout(() => {
      pollingTimer = null;
      if (!unmounted && isReady()) {
        reload();
      }
    }, interval);
  }

  function abortActive(): void {
    if (activeController) {
      activeController.abort();
      activeController = null;
    }
  }

  async function invokeWithRetry(
    callParams: LoadMoreServiceParams<TData>,
    controller: AbortController,
  ): Promise<TData> {
    const maxRetries = Math.max(0, options.retryCount ?? 0);
    let attempt = 0;
    while (true) {
      const promise = bindRequestSignal(controller.signal, () => service(callParams));
      try {
        return await promise;
      } catch (err) {
        if (controller.signal.aborted || unmounted || attempt >= maxRetries) {
          throw err;
        }
        const delay = options.retryInterval ?? Math.min(30_000, 1000 * 2 ** attempt);
        attempt += 1;
        await sleepWithAbort(delay, controller.signal);
      }
    }
  }

  async function executeLoad(isMore: boolean): Promise<TData> {
    abortActive();
    const controller = new AbortController();
    activeController = controller;
    const seq = ++latestSeq;
    const targetPage = isMore ? currentPage + 1 : 1;
    const targetCursor = isMore ? currentCursor : options.initialCursor;
    const callParams: LoadMoreServiceParams<TData> = {
      page: targetPage,
      pageSize,
      cursor: targetCursor,
      data: isMore ? data : undefined,
    };

    if (isMore) {
      loadingMore = true;
    } else {
      loading = true;
      loadingMore = false;
    }
    error = undefined;
    options.onBefore?.(callParams);

    let resolvedData: TData | undefined;
    let resolvedError: Error | undefined;
    try {
      if (!isMore && options.cacheKey) {
        const cached = cacheStore.getCache<TData>(options.cacheKey);
        const staleTime = options.staleTime ?? 0;
        if (cached && (staleTime < 0 || (staleTime > 0 && Date.now() - cached.timestamp < staleTime))) {
          data = cached.data;
          loading = false;
          loadingMore = false;
          error = undefined;
          options.onSuccess?.(cached.data, callParams);
          schedulePolling();
          return cached.data;
        }
      }
      const res = await invokeWithRetry(callParams, controller);
      if (seq !== latestSeq || unmounted || controller.signal.aborted) {
        return res;
      }
      const nextData = isMore
        ? ({ ...res, list: [...(data?.list ?? []), ...res.list] } as TData)
        : res;
      data = nextData;
      resolvedData = nextData;
      currentPage = targetPage;
      currentCursor = res.nextCursor ?? undefined;
      lastBatchCount = res.list.length;
      loading = false;
      loadingMore = false;
      if (options.cacheKey) {
        cacheStore.setCache(options.cacheKey, nextData, {
          params: [currentPage],
          cacheTime: options.cacheTime ?? 300_000,
        });
      }
      options.onSuccess?.(nextData, callParams);
      schedulePolling();
      return nextData;
    } catch (err) {
      const normalized = err instanceof Error ? err : new Error(String(err));
      if (seq === latestSeq && !unmounted && !controller.signal.aborted) {
        error = normalized;
        resolvedError = normalized;
        loading = false;
        loadingMore = false;
        options.onError?.(normalized, callParams);
      }
      throw normalized;
    } finally {
      if (activeController === controller) {
        activeController = null;
      }
      if (seq === latestSeq && !unmounted && !controller.signal.aborted) {
        options.onFinally?.(callParams, resolvedData, resolvedError);
      }
    }
  }

  function reloadAsync(): Promise<TData> {
    return executeLoad(false);
  }

  function reload(): void {
    void reloadAsync().catch(() => {});
  }

  async function loadMoreAsync(): Promise<TData | undefined> {
    if (loading || loadingMore || noMore) return data;
    return executeLoad(true);
  }

  function loadMore(): void {
    void loadMoreAsync().catch(() => {});
  }

  function mutate(next: TData | ((prev: TData | undefined) => TData)): void {
    const nextValue = typeof next === 'function'
      ? (next as (prev: TData | undefined) => TData)(data)
      : next;
    data = nextValue;
    if (options.cacheKey) {
      cacheStore.setCache(options.cacheKey, nextValue, {
        params: [currentPage],
        cacheTime: options.cacheTime ?? 300_000,
      });
    }
  }

  function observeSentinel(element: HTMLElement | null | undefined): () => void {
    if (!element || typeof IntersectionObserver === 'undefined') {
      return () => {};
    }
    const observer = new IntersectionObserver((entries) => {
      if (unmounted) return;
      for (const entry of entries) {
        if (entry.isIntersecting && !loading && !loadingMore && !noMore && isReady()) {
          loadMore();
          break;
        }
      }
    });
    observer.observe(element);
    return () => observer.disconnect();
  }

  function cancel(): void {
    latestSeq += 1;
    clearPolling();
    abortActive();
    loading = false;
    loadingMore = false;
  }

  if (options.target) {
    try {
      $effect(() => {
        const el = typeof options.target === 'function' ? options.target() : options.target;
        return observeSentinel(el);
      });
    } catch {
      const el = typeof options.target === 'function' ? options.target() : options.target;
      const stop = observeSentinel(el);
      tryOnDestroy(stop);
    }
  }

  const depTracker = options.reloadDeps ?? options.refreshDeps;
  if (typeof options.ready === 'function' || depTracker) {
    let initialized = false;
    try {
      $effect(() => {
        depTracker?.();
        const readyNow = isReady();
        if (!readyNow) return;
        if (!initialized) {
          initialized = true;
          if (!options.manual) reload();
          return;
        }
        if (depTracker) {
          if (options.refreshDepsAction) {
            options.refreshDepsAction();
          } else if (!options.manual) {
            reload();
          }
        }
      });
    } catch {
      if (!options.manual && isReady()) {
        queueMicrotask(() => {
          if (!unmounted && isReady()) reload();
        });
      }
    }
  } else if (!options.manual && isReady()) {
    queueMicrotask(() => {
      if (!unmounted && isReady()) reload();
    });
  }

  tryOnDestroy(() => {
    unmounted = true;
    cancel();
  });

  return {
    get data() { return data; },
    get loading() { return loading; },
    get loadingMore() { return loadingMore; },
    get noMore() { return noMore; },
    get error() { return error; },
    loadMore,
    loadMoreAsync,
    reload,
    reloadAsync,
    mutate,
    observeSentinel,
    cancel,
  };
}
