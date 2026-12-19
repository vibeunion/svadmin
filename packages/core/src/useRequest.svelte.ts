import { onDestroy } from 'svelte';
import {
  resolveDataState,
  type BlockingRequestDataState,
  type RequestDataStateKind,
  type RequestStateLike,
  type ResolveDataStateOptions,
  type ResolvedRequestDataState,
} from './request-data-state';
import {
  clearCache,
  clearRequestCache,
  getCache,
  invalidateRequestCache,
  provideRequestCache,
  resolveRequestCacheKey,
  resolveRequestCacheStore,
  setCache,
  type InvalidateRequestCacheOptions,
  type RequestCacheEntry,
  type RequestCacheEntryView,
  type RequestCacheKeyResolver,
  type RequestCacheMatcher,
  type RequestCacheStore,
  type SetRequestCacheOptions,
  type SharedInflightEntry,
} from './useRequest-cache';
import {
  attachRequestBrowserListeners,
  isBrowserOnline,
  sleepWithAbort,
} from './useRequest-dom';

export {
  clearCache, clearRequestCache, getCache, invalidateRequestCache,
  provideRequestCache, resolveDataState, resolveRequestCacheKey, setCache,
};
export type {
  BlockingRequestDataState, InvalidateRequestCacheOptions, RequestCacheEntryView,
  RequestCacheKeyResolver, RequestCacheMatcher, RequestCacheStore, RequestDataStateKind,
  RequestStateLike, ResolveDataStateOptions, ResolvedRequestDataState, SetRequestCacheOptions,
};

export interface UseRequestOptions<TData, TParams extends unknown[] = unknown[]> {
  /** Manual trigger mode; when false, runs once automatically on initialization. */
  manual?: boolean;
  /** Default arguments passed on initial automatic execution. */
  defaultParams?: TParams;
  /** Debounce wait duration in milliseconds (`> 0` enables debouncing on `run`). */
  debounceWait?: number;
  /** Trigger once on the leading edge of a debounce window (default: `false`). */
  debounceLeading?: boolean;
  /** Maximum debounce wait in milliseconds before forcing an execution. */
  debounceMaxWait?: number;
  /** Throttle window in milliseconds (`> 0` enables throttling on `run`). */
  throttleWait?: number;
  /** Trigger on the leading edge of a throttle window (default: `true`). */
  throttleLeading?: boolean;
  /** Trigger on the trailing edge of a throttle window (default: `true`). */
  throttleTrailing?: boolean;
  /** Fixed polling interval in milliseconds (`> 0` enables periodic refetch). */
  pollingInterval?: number;
  /** Continue polling while `document.visibilityState === 'hidden'` (default: `true`). */
  pollingWhenHidden?: boolean;
  /** Maximum consecutive polling failures before pausing (`< 0` means unlimited). */
  pollingErrorRetryCount?: number;
  /** Revalidate automatically when window regains focus (active when `!manual`). */
  refreshOnWindowFocus?: boolean;
  /** Revalidate automatically on browser `online` event (active when `!manual`). */
  refreshOnReconnect?: boolean;
  /** Pause automatic polling and focus revalidation while `navigator.onLine === false`. */
  pauseWhenOffline?: boolean;
  /** Minimum interval in milliseconds between focus revalidations (default: `5000`). */
  focusTimespan?: number;
  /** Delay in milliseconds before flipping `loading` to `true` to avoid flash on fast responses. */
  loadingDelay?: number;
  /** Static cache key or parameter-derived key resolver enabling SWR, deduplication, and invalidation. */
  cacheKey?: RequestCacheKeyResolver<TParams>;
  /** Retain previous `data` while transitioning to an uncached dynamic `cacheKey` (default: `true`). */
  keepPreviousData?: boolean;
  /** Freshness duration in milliseconds (`-1` means never stale). */
  staleTime?: number;
  /** Garbage-collection TTL in milliseconds (default: `300000` / 5 minutes). */
  cacheTime?: number;
  /** Automatic retry count on failure. */
  retryCount?: number;
  /** Fixed retry delay in milliseconds (defaults to exponential backoff). */
  retryInterval?: number;
  /** Readiness gate; when `false`, blocks automatic and dependency-driven execution. */
  ready?: boolean | (() => boolean);
  /** Reactive dependency tracker evaluated inside a Svelte `$effect` scope. */
  refreshDeps?: () => unknown;
  /** Custom callback when `refreshDeps` change; defaults to re-running with `lastParams`. */
  refreshDepsAction?: () => void;
  /** Initial placeholder value when no cached entry exists. */
  initialData?: TData;
  /** Optimistic projection applied before network dispatch and rolled back automatically on failure. */
  optimisticUpdate?: (prev: TData | undefined, params: TParams) => TData;
  onBefore?: (params: TParams) => void;
  onSuccess?: (data: TData, params: TParams) => void;
  onError?: (error: Error, params: TParams) => void;
  onFinally?: (params: TParams, data: TData | undefined, error: Error | undefined) => void;
}

export interface UseRequestResult<TData, TParams extends unknown[] = unknown[]> {
  readonly data: TData | undefined;
  readonly loading: boolean;
  /** True only when a request is in flight and `data` is still `undefined` (render blocking skeleton). */
  readonly initialLoading: boolean;
  /** True when a request is in flight while previous/cached `data` remains mounted (render `<DataState state="refreshing" />`). */
  readonly refreshing: boolean;
  readonly error: Error | undefined;
  readonly params: TParams;
  run: (...params: TParams) => void;
  runAsync: (...params: TParams) => Promise<TData>;
  refresh: () => Promise<TData | undefined>;
  mutate: (next: TData | ((prev: TData | undefined) => TData)) => () => void;
  rollback: () => void;
  cancel: () => void;
}

let activeRequestSignal: AbortSignal | undefined;

/** Binds the active `AbortSignal` synchronously during service invocation so nested helpers can read it. */
export function bindRequestSignal<T>(signal: AbortSignal, fn: () => T): T {
  const prevSignal = activeRequestSignal;
  activeRequestSignal = signal;
  try {
    return fn();
  } finally {
    activeRequestSignal = prevSignal;
  }
}

/** Returns the `AbortSignal` associated with the currently synchronously starting `useRequest` service call. */
export function getCurrentRequestSignal(): AbortSignal | undefined {
  return activeRequestSignal;
}

function tryOnDestroy(fn: () => void): void {
  try {
    onDestroy(fn);
  } catch {
    // Safe outside component initialization; caller manages lifecycle via cancel().
  }
}

/**
 * Svelte 5 reactive async request primitive with SWR caching, in-flight deduplication,
 * non-flickering `initialLoading` / `refreshing` states, prefix invalidation, retry, and `AbortController` cancellation.
 */
export function useRequest<TData, TParams extends unknown[] = unknown[]>(
  service: (...params: TParams) => Promise<TData>,
  options: UseRequestOptions<TData, TParams> = {},
): UseRequestResult<TData, TParams> {
  const cacheStore = resolveRequestCacheStore();
  const initialParams = (options.defaultParams ?? []) as TParams;
  const initialKey = resolveRequestCacheKey(options.cacheKey, initialParams);
  const cachedInit = initialKey ? cacheStore.getCache<TData>(initialKey) : undefined;
  let data = $state<TData | undefined>(cachedInit ? cachedInit.data : options.initialData);
  let loading = $state(false);
  let error = $state<Error | undefined>(undefined);
  let lastParams = $state<TParams>(
    (cachedInit?.params?.length ? cachedInit.params : initialParams) as TParams,
  );
  let lastRollbackSnapshot: { hasSnapshot: boolean; value: TData | undefined } = {
    hasSnapshot: false,
    value: undefined,
  };

  let latestSeq = 0;
  let consecutivePollingErrors = 0;
  let debounceTimer: ReturnType<typeof setTimeout> | null = null;
  let debounceMaxTimer: ReturnType<typeof setTimeout> | null = null;
  let pendingDebounceParams: TParams | null = null;
  let hasPendingTrailingDebounce = false;
  let throttleTimer: ReturnType<typeof setTimeout> | null = null;
  let pendingThrottleParams: TParams | null = null;
  let pollingTimer: ReturnType<typeof setTimeout> | null = null;
  let loadingDelayTimer: ReturnType<typeof setTimeout> | null = null;
  let lastThrottleAt = 0;
  let cancelled = false;
  let activeController: AbortController | null = null;
  let activeSharedEntry: SharedInflightEntry | null = null;
  let unmounted = false;
  let boundCacheKey: string | undefined = undefined;
  let unbindCacheListeners: (() => void) | null = null;

  function isReady(): boolean {
    if (options.pauseWhenOffline && !isBrowserOnline()) return false;
    if (typeof options.ready === 'function') return Boolean(options.ready());
    return options.ready !== false;
  }

  function bindCacheKey(nextKey: string | undefined): void {
    if (boundCacheKey === nextKey && unbindCacheListeners !== null) return;
    unbindCacheListeners?.();
    unbindCacheListeners = null;
    boundCacheKey = nextKey;
    if (!nextKey || unmounted) return;

    const listener = (entry: RequestCacheEntry) => {
      if (unmounted) return;
      data = entry.data as TData;
      error = undefined;
    };
    const revalidator = () => {
      if (unmounted || cancelled || !isReady()) return;
      void runAsyncInternal({ fromFocusRevalidate: false, forceRefresh: true }, ...lastParams).catch(() => {});
    };

    let subs = cacheStore.cacheSubscribers.get(nextKey);
    if (!subs) {
      subs = new Set();
      cacheStore.cacheSubscribers.set(nextKey, subs);
    }
    subs.add(listener);

    let revalidators = cacheStore.cacheRevalidators.get(nextKey);
    if (!revalidators) {
      revalidators = new Set();
      cacheStore.cacheRevalidators.set(nextKey, revalidators);
    }
    revalidators.add(revalidator);

    unbindCacheListeners = () => {
      const currentSubs = cacheStore.cacheSubscribers.get(nextKey);
      if (currentSubs) {
        currentSubs.delete(listener);
        if (currentSubs.size === 0) cacheStore.cacheSubscribers.delete(nextKey);
      }
      const currentRevalidators = cacheStore.cacheRevalidators.get(nextKey);
      if (currentRevalidators) {
        currentRevalidators.delete(revalidator);
        if (currentRevalidators.size === 0) cacheStore.cacheRevalidators.delete(nextKey);
      }
    };
  }

  bindCacheKey(initialKey);

  function clearPolling(): void {
    if (pollingTimer !== null) {
      clearTimeout(pollingTimer);
      pollingTimer = null;
    }
  }

  function clearDebounceMax(): void {
    if (debounceMaxTimer !== null) {
      clearTimeout(debounceMaxTimer);
      debounceMaxTimer = null;
    }
  }

  function clearDebounce(): void {
    if (debounceTimer !== null) {
      clearTimeout(debounceTimer);
      debounceTimer = null;
    }
    clearDebounceMax();
    pendingDebounceParams = null;
    hasPendingTrailingDebounce = false;
  }

  function clearThrottle(): void {
    if (throttleTimer !== null) {
      clearTimeout(throttleTimer);
      throttleTimer = null;
    }
    pendingThrottleParams = null;
    lastThrottleAt = 0;
  }

  function clearLoadingDelay(): void {
    if (loadingDelayTimer !== null) {
      clearTimeout(loadingDelayTimer);
      loadingDelayTimer = null;
    }
  }

  function abortActive(): void {
    if (activeSharedEntry) {
      activeSharedEntry.subscribers = Math.max(0, activeSharedEntry.subscribers - 1);
      if (activeSharedEntry.subscribers === 0 && !activeSharedEntry.controller.signal.aborted) {
        activeSharedEntry.controller.abort();
      }
      activeSharedEntry = null;
    }
    if (activeController) {
      activeController.abort();
      activeController = null;
    }
  }

  function schedulePolling(params: TParams, hadError: boolean): void {
    clearPolling();
    const interval = options.pollingInterval ?? 0;
    if (interval <= 0 || unmounted) return;
    if (hadError) {
      consecutivePollingErrors += 1;
      const limit = options.pollingErrorRetryCount ?? -1;
      if (limit >= 0 && consecutivePollingErrors > limit) return;
    } else {
      consecutivePollingErrors = 0;
    }
    if (
      options.pollingWhenHidden === false
      && typeof document !== 'undefined'
      && document.visibilityState === 'hidden'
    ) {
      return;
    }
    if (options.pauseWhenOffline && !isBrowserOnline()) return;
    pollingTimer = setTimeout(() => {
      pollingTimer = null;
      if (!unmounted && isReady()) {
        void runAsync(...params).catch(() => {});
      }
    }, interval);
  }

  async function invokeWithRetry(callParams: TParams, controller: AbortController): Promise<TData> {
    const maxRetries = Math.max(0, options.retryCount ?? 0);
    let attempt = 0;
    while (true) {
      const promise = bindRequestSignal(controller.signal, () => service(...callParams));
      try {
        return await promise;
      } catch (err) {
        if (controller.signal.aborted || unmounted || attempt >= maxRetries) throw err;
        const delay = options.retryInterval ?? Math.min(30_000, 1000 * 2 ** attempt);
        attempt += 1;
        await sleepWithAbort(delay, controller.signal);
      }
    }
  }

  async function runAsyncInternal(
    behavior: { fromFocusRevalidate: boolean; forceRefresh: boolean },
    ...params: TParams
  ): Promise<TData> {
    if (!behavior.fromFocusRevalidate) {
      cancelled = false;
    } else if (cancelled || options.manual) {
      return data as TData;
    }
    clearPolling();
    clearLoadingDelay();
    const callParams = (params.length > 0 ? params : lastParams) as TParams;
    lastParams = callParams;
    const previousBoundKey = boundCacheKey;
    const activeCacheKey = resolveRequestCacheKey(options.cacheKey, callParams);
    bindCacheKey(activeCacheKey);

    if (activeCacheKey !== previousBoundKey) {
      const nextCached = activeCacheKey ? cacheStore.getCache<TData>(activeCacheKey) : undefined;
      if (nextCached) {
        data = nextCached.data;
      } else if (options.keepPreviousData === false) {
        data = options.initialData;
      }
    }

    if (activeCacheKey && !behavior.forceRefresh) {
      const cached = cacheStore.getCache<TData>(activeCacheKey);
      if (cached) {
        const staleTime = options.staleTime ?? 0;
        const isFresh = staleTime < 0 || (staleTime > 0 && Date.now() - cached.timestamp < staleTime);
        data = cached.data;
        if (isFresh) {
          latestSeq += 1;
          abortActive();
          loading = false;
          error = undefined;
          options.onSuccess?.(cached.data, callParams);
          schedulePolling(callParams, false);
          return cached.data;
        }
      }
    }

    const optimisticSnapshot = options.optimisticUpdate
      ? { hasValue: true, prev: data }
      : { hasValue: false, prev: undefined as TData | undefined };
    if (options.optimisticUpdate) {
      const nextOptimistic = options.optimisticUpdate(data, callParams);
      lastRollbackSnapshot = { hasSnapshot: true, value: optimisticSnapshot.prev };
      data = nextOptimistic;
      if (activeCacheKey) {
        cacheStore.setCache(activeCacheKey, nextOptimistic, {
          params: callParams,
          cacheTime: options.cacheTime ?? 300_000,
        });
      }
    }

    abortActive();
    const localController = new AbortController();
    activeController = localController;
    const seq = ++latestSeq;
    const delay = options.loadingDelay ?? 0;
    if (delay > 0) {
      loading = false;
      loadingDelayTimer = setTimeout(() => {
        loadingDelayTimer = null;
        if (seq === latestSeq && !unmounted && !localController.signal.aborted) {
          loading = true;
        }
      }, delay);
    } else {
      loading = true;
    }
    error = undefined;
    options.onBefore?.(callParams);

    let resolvedData: TData | undefined;
    let resolvedError: Error | undefined;
    let joinedSharedEntry: SharedInflightEntry | null = null;
    let isInitiator = true;

    try {
      let requestPromise: Promise<TData>;
      if (activeCacheKey && !behavior.forceRefresh) {
        const existingShared = cacheStore.inflightCacheRequests.get(activeCacheKey);
        if (existingShared && !existingShared.controller.signal.aborted) {
          existingShared.subscribers += 1;
          joinedSharedEntry = existingShared;
          activeSharedEntry = existingShared;
          isInitiator = false;
          requestPromise = existingShared.promise as Promise<TData>;
        } else {
          const sharedController = new AbortController();
          const promise = invokeWithRetry(callParams, sharedController).finally(() => {
            if (cacheStore.inflightCacheRequests.get(activeCacheKey)?.promise === promise) {
              cacheStore.inflightCacheRequests.delete(activeCacheKey);
            }
          });
          const entry: SharedInflightEntry = {
            controller: sharedController,
            promise,
            subscribers: 1,
          };
          cacheStore.inflightCacheRequests.set(activeCacheKey, entry);
          joinedSharedEntry = entry;
          activeSharedEntry = entry;
          requestPromise = promise;
        }
      } else {
        requestPromise = invokeWithRetry(callParams, localController);
      }

      const res = await requestPromise;
      if (seq !== latestSeq || unmounted || localController.signal.aborted) return res;
      clearLoadingDelay();
      data = res;
      resolvedData = res;
      lastRollbackSnapshot = { hasSnapshot: false, value: undefined };
      loading = false;
      if (activeCacheKey && isInitiator) {
        cacheStore.setCache(activeCacheKey, res, {
          params: callParams,
          cacheTime: options.cacheTime ?? 300_000,
        });
      }
      options.onSuccess?.(res, callParams);
      schedulePolling(callParams, false);
      return res;
    } catch (err) {
      clearLoadingDelay();
      const normalized = err instanceof Error ? err : new Error(String(err));
      if (seq === latestSeq && !unmounted && !localController.signal.aborted) {
        if (optimisticSnapshot.hasValue) {
          data = optimisticSnapshot.prev;
          if (activeCacheKey) {
            cacheStore.setCache(activeCacheKey, optimisticSnapshot.prev, {
              params: callParams,
              cacheTime: options.cacheTime ?? 300_000,
            });
          }
        }
        error = normalized;
        resolvedError = normalized;
        loading = false;
        options.onError?.(normalized, callParams);
        schedulePolling(callParams, true);
      }
      throw normalized;
    } finally {
      clearLoadingDelay();
      if (joinedSharedEntry && activeSharedEntry === joinedSharedEntry) {
        joinedSharedEntry.subscribers = Math.max(0, joinedSharedEntry.subscribers - 1);
        activeSharedEntry = null;
      }
      if (activeController === localController) activeController = null;
      if (seq === latestSeq && !unmounted && !localController.signal.aborted) {
        options.onFinally?.(callParams, resolvedData, resolvedError);
      }
    }
  }

  async function runAsync(...params: TParams): Promise<TData> {
    return runAsyncInternal({ fromFocusRevalidate: false, forceRefresh: false }, ...params);
  }

  function executeDebouncedOrDirect(...params: TParams): void {
    const wait = options.debounceWait ?? 0;
    if (wait <= 0) {
      void runAsync(...params).catch(() => {});
      return;
    }
    const leading = options.debounceLeading === true;
    const maxWait = options.debounceMaxWait ?? 0;
    const isFirstInBurst = debounceTimer === null;

    if (debounceTimer !== null) {
      clearTimeout(debounceTimer);
      debounceTimer = null;
    }

    if (isFirstInBurst && leading) {
      hasPendingTrailingDebounce = false;
      pendingDebounceParams = null;
      void runAsync(...params).catch(() => {});
    } else {
      pendingDebounceParams = params;
      hasPendingTrailingDebounce = true;
    }

    debounceTimer = setTimeout(() => {
      debounceTimer = null;
      clearDebounceMax();
      if (hasPendingTrailingDebounce && pendingDebounceParams && !cancelled && !unmounted) {
        const nextParams = pendingDebounceParams;
        pendingDebounceParams = null;
        hasPendingTrailingDebounce = false;
        void runAsync(...nextParams).catch(() => {});
      } else {
        pendingDebounceParams = null;
        hasPendingTrailingDebounce = false;
      }
    }, wait);

    if (maxWait > 0 && debounceMaxTimer === null) {
      debounceMaxTimer = setTimeout(() => {
        debounceMaxTimer = null;
        if (hasPendingTrailingDebounce && pendingDebounceParams && !cancelled && !unmounted) {
          if (debounceTimer !== null) {
            clearTimeout(debounceTimer);
            debounceTimer = null;
          }
          const nextParams = pendingDebounceParams;
          pendingDebounceParams = null;
          hasPendingTrailingDebounce = false;
          void runAsync(...nextParams).catch(() => {});
        }
      }, maxWait);
    }
  }

  function run(...params: TParams): void {
    cancelled = false;
    const throttle = options.throttleWait ?? 0;
    if (throttle > 0) {
      const leading = options.throttleLeading !== false;
      const trailing = options.throttleTrailing !== false;
      if (!leading && !trailing) return;

      const now = Date.now();
      if (lastThrottleAt === 0 && !leading) lastThrottleAt = now;
      const remaining = throttle - (now - lastThrottleAt);
      if (remaining <= 0 || remaining > throttle) {
        if (throttleTimer !== null) {
          clearTimeout(throttleTimer);
          throttleTimer = null;
        }
        pendingThrottleParams = null;
        lastThrottleAt = now;
        executeDebouncedOrDirect(...params);
        return;
      }

      if (trailing) {
        pendingThrottleParams = params;
        if (throttleTimer === null) {
          throttleTimer = setTimeout(() => {
            throttleTimer = null;
            lastThrottleAt = leading ? Date.now() : 0;
            const nextParams = pendingThrottleParams;
            pendingThrottleParams = null;
            if (nextParams && !cancelled && !unmounted) {
              executeDebouncedOrDirect(...nextParams);
            }
          }, remaining);
        }
      }
      return;
    }
    executeDebouncedOrDirect(...params);
  }

  function refresh(): Promise<TData | undefined> {
    cancelled = false;
    return runAsyncInternal({ fromFocusRevalidate: false, forceRefresh: true }, ...lastParams);
  }

  function rollback(): void {
    if (!lastRollbackSnapshot.hasSnapshot) return;
    const restored = lastRollbackSnapshot.value;
    lastRollbackSnapshot = { hasSnapshot: false, value: undefined };
    data = restored;
    const activeKey = resolveRequestCacheKey(options.cacheKey, lastParams);
    if (activeKey) {
      cacheStore.setCache(activeKey, restored, {
        params: lastParams,
        cacheTime: options.cacheTime ?? 300_000,
      });
    }
  }

  function mutate(next: TData | ((prev: TData | undefined) => TData)): () => void {
    const previous = data;
    lastRollbackSnapshot = { hasSnapshot: true, value: previous };
    const nextValue = typeof next === 'function'
      ? (next as (prev: TData | undefined) => TData)(data)
      : next;
    data = nextValue;
    const activeKey = resolveRequestCacheKey(options.cacheKey, lastParams);
    if (activeKey) {
      cacheStore.setCache(activeKey, nextValue, {
        params: lastParams,
        cacheTime: options.cacheTime ?? 300_000,
      });
    }
    return () => {
      if (unmounted) return;
      data = previous;
      lastRollbackSnapshot = { hasSnapshot: false, value: undefined };
      const restoreKey = resolveRequestCacheKey(options.cacheKey, lastParams);
      if (restoreKey) {
        cacheStore.setCache(restoreKey, previous, {
          params: lastParams,
          cacheTime: options.cacheTime ?? 300_000,
        });
      }
    };
  }

  function cancel(): void {
    cancelled = true;
    latestSeq += 1;
    clearDebounce();
    clearThrottle();
    clearPolling();
    clearLoadingDelay();
    abortActive();
    loading = false;
  }

  attachRequestBrowserListeners({
    refreshOnReconnect: options.refreshOnReconnect,
    pauseWhenOffline: options.pauseWhenOffline,
    refreshOnWindowFocus: options.refreshOnWindowFocus,
    pollingWhenHidden: options.pollingWhenHidden,
    pollingInterval: options.pollingInterval,
    focusTimespan: options.focusTimespan,
    manual: options.manual,
    isUnmounted: () => unmounted,
    isCancelled: () => cancelled,
    isLoading: () => loading,
    isReady,
    clearPolling,
    revalidate: (forceRefresh) => {
      void runAsyncInternal({ fromFocusRevalidate: true, forceRefresh }, ...lastParams).catch(() => {});
    },
    resumePolling: () => {
      void runAsync(...lastParams).catch(() => {});
    },
    registerCleanup: tryOnDestroy,
  });

  if (typeof options.ready === 'function' || options.refreshDeps) {
    let initialized = false;
    try {
      $effect(() => {
        options.refreshDeps?.();
        const readyNow = isReady();
        if (!readyNow) return;
        if (!initialized) {
          initialized = true;
          if (!options.manual) void runAsync(...initialParams).catch(() => {});
          return;
        }
        if (options.refreshDeps) {
          if (options.refreshDepsAction) options.refreshDepsAction();
          else if (!options.manual) void runAsync(...lastParams).catch(() => {});
        }
      });
    } catch {
      if (!options.manual && isReady()) {
        queueMicrotask(() => {
          if (!unmounted && isReady()) void runAsync(...initialParams).catch(() => {});
        });
      }
    }
  } else if (!options.manual && isReady()) {
    queueMicrotask(() => {
      if (!unmounted && isReady()) void runAsync(...initialParams).catch(() => {});
    });
  }

  tryOnDestroy(() => {
    unmounted = true;
    unbindCacheListeners?.();
    unbindCacheListeners = null;
    cancel();
  });

  return {
    get data() { return data; },
    get loading() { return loading; },
    get initialLoading() { return loading && data === undefined; },
    get refreshing() { return loading && data !== undefined; },
    get error() { return error; },
    get params() { return lastParams; },
    run,
    runAsync,
    refresh,
    mutate,
    rollback,
    cancel,
  };
}
