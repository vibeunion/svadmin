import { onDestroy } from 'svelte';

export interface UseRequestOptions<TData, TParams extends unknown[] = unknown[]> {
  /** 是否手动触发；为 false 时组件初始化自动执行一次。 */
  manual?: boolean;
  /** 自动触发时传入的默认参数。 */
  defaultParams?: TParams;
  /** 防抖等待毫秒数；>0 时对 `run` 做防抖。 */
  debounceWait?: number;
  /** 防抖是否在延迟窗口开始前立即触发一次，默认 false。 */
  debounceLeading?: boolean;
  /** 防抖最大等待毫秒数；连续触发超过该时长时强制执行一次。 */
  debounceMaxWait?: number;
  /** 节流等待毫秒数；>0 时对 `run` 做节流。 */
  throttleWait?: number;
  /** 节流是否在窗口开始边缘立即触发，默认 true。 */
  throttleLeading?: boolean;
  /** 节流是否在窗口结束边缘补执行最后一次调用，默认 true。 */
  throttleTrailing?: boolean;
  /** 轮询间隔毫秒数；>0 时按固定周期自动重拉。 */
  pollingInterval?: number;
  /** 页面隐藏时是否继续轮询，默认 true。 */
  pollingWhenHidden?: boolean;
  /** 轮询连续失败后允许重试的最大次数；<0 表示不限制。 */
  pollingErrorRetryCount?: number;
  /** 窗口重新获得焦点时自动刷新（仅在 !manual 时生效）。 */
  refreshOnWindowFocus?: boolean;
  /** 窗口聚焦/可见性切换刷新的最小间隔（ms），默认 5000。 */
  focusTimespan?: number;
  /** 延迟显示 loading 状态（ms），避免极快响应闪烁。 */
  loadingDelay?: number;
  /** 请求缓存键；启用后支持 SWR 与 staleTime/cacheTime。 */
  cacheKey?: string;
  /** 缓存新鲜时长（ms）；-1 表示永不过期。 */
  staleTime?: number;
  /** 缓存回收时长（ms），默认 300000（5 分钟）。 */
  cacheTime?: number;
  /** 失败自动重试次数。 */
  retryCount?: number;
  /** 重试间隔（ms），未指定时按指数退避。 */
  retryInterval?: number;
  /** 是否就绪；为 false 时阻止自动与依赖刷新触发。 */
  ready?: boolean | (() => boolean);
  /** 依赖变化追踪函数（需配合 Svelte 组件响应式作用域使用）。 */
  refreshDeps?: () => unknown;
  /** `refreshDeps` 变化时执行的自定义动作；未提供时默认调用 `run` 重拉。 */
  refreshDepsAction?: () => void;
  /** 初始 data 占位。 */
  initialData?: TData;
  onBefore?: (params: TParams) => void;
  onSuccess?: (data: TData, params: TParams) => void;
  onError?: (error: Error, params: TParams) => void;
  onFinally?: (params: TParams, data: TData | undefined, error: Error | undefined) => void;
}

export interface UseRequestResult<TData, TParams extends unknown[] = unknown[]> {
  readonly data: TData | undefined;
  readonly loading: boolean;
  readonly error: Error | undefined;
  readonly params: TParams;
  run: (...params: TParams) => void;
  runAsync: (...params: TParams) => Promise<TData>;
  refresh: () => Promise<TData | undefined>;
  mutate: (next: TData | ((prev: TData | undefined) => TData)) => void;
  cancel: () => void;
}

export interface RequestCacheEntryView<TData = unknown> {
  data: TData;
  params: unknown[];
  timestamp: number;
}

export interface SetRequestCacheOptions {
  params?: unknown[];
  cacheTime?: number;
}

interface RequestCacheEntry {
  data: unknown;
  params: unknown[];
  timestamp: number;
  cacheTime: number;
  expiresAt: number;
  timer: ReturnType<typeof setTimeout> | null;
}

interface SharedInflightEntry {
  controller: AbortController;
  promise: Promise<unknown>;
  subscribers: number;
}

const requestCache = new Map<string, RequestCacheEntry>();
const inflightCacheRequests = new Map<string, SharedInflightEntry>();
const cacheSubscribers = new Map<string, Set<(entry: RequestCacheEntry) => void>>();
let activeRequestSignal: AbortSignal | undefined;

/** 内部辅助：在同步调用周期内绑定当前 AbortSignal（供同模块扩展 Hook 复用）。 */
export function bindRequestSignal<T>(signal: AbortSignal, fn: () => T): T {
  const prevSignal = activeRequestSignal;
  activeRequestSignal = signal;
  try {
    return fn();
  } finally {
    activeRequestSignal = prevSignal;
  }
}

/** 获取当前正在同步启动的 service 调用所关联的中断信号。 */
export function getCurrentRequestSignal(): AbortSignal | undefined {
  return activeRequestSignal;
}

function notifyCacheSubscribers(key: string, entry: RequestCacheEntry): void {
  const subs = cacheSubscribers.get(key);
  if (!subs) return;
  for (const listener of [...subs]) {
    listener(entry);
  }
}

/** 读取指定 cacheKey 的有效缓存条目；不存在或已过期时返回 undefined。 */
export function getCache<TData = unknown>(key: string): RequestCacheEntryView<TData> | undefined {
  const entry = getCachedEntry(key);
  if (!entry) return undefined;
  return {
    data: entry.data as TData,
    params: entry.params,
    timestamp: entry.timestamp,
  };
}

/** 写入或更新指定 cacheKey 的缓存数据，并同步通知共享该 key 的活跃实例。 */
export function setCache<TData = unknown>(
  key: string,
  data: TData,
  options: SetRequestCacheOptions = {},
): void {
  setCachedEntry(key, data, options.params ?? [], options.cacheTime ?? 300_000);
}

/** 清理 useRequest 请求缓存；不传 key 时清空全部缓存。 */
export function clearRequestCache(key?: string): void {
  if (key !== undefined) {
    const entry = requestCache.get(key);
    if (entry?.timer) clearTimeout(entry.timer);
    requestCache.delete(key);
    return;
  }
  for (const entry of requestCache.values()) {
    if (entry.timer) clearTimeout(entry.timer);
  }
  requestCache.clear();
}

/** `clearRequestCache` 别名，清理指定或全部请求缓存。 */
export function clearCache(key?: string): void {
  clearRequestCache(key);
}

function getCachedEntry(key: string): RequestCacheEntry | undefined {
  const entry = requestCache.get(key);
  if (!entry) return undefined;
  if (entry.cacheTime >= 0 && Date.now() > entry.expiresAt) {
    if (entry.timer) clearTimeout(entry.timer);
    requestCache.delete(key);
    return undefined;
  }
  return entry;
}

function setCachedEntry(key: string, data: unknown, params: unknown[], cacheTime: number): void {
  const prev = requestCache.get(key);
  if (prev?.timer) clearTimeout(prev.timer);
  const now = Date.now();
  const expiresAt = cacheTime < 0 ? Number.POSITIVE_INFINITY : now + cacheTime;
  const timer = cacheTime >= 0 && Number.isFinite(cacheTime)
    ? setTimeout(() => {
        const current = requestCache.get(key);
        if (current && current.timestamp === now) {
          requestCache.delete(key);
        }
      }, cacheTime)
    : null;
  const nextEntry: RequestCacheEntry = {
    data,
    params,
    timestamp: now,
    cacheTime,
    expiresAt,
    timer,
  };
  requestCache.set(key, nextEntry);
  notifyCacheSubscribers(key, nextEntry);
}

function tryOnDestroy(fn: () => void): void {
  try {
    onDestroy(fn);
  } catch {
    // 允许在非组件上下文中复用（由调用方手动 cancel）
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

/**
 * Svelte 5 响应式异步请求 Hook，支持缓存 SWR、重试、节流/防抖、轮询控制与真实 AbortController 取消。
 */
export function useRequest<TData, TParams extends unknown[] = unknown[]>(
  service: (...params: TParams) => Promise<TData>,
  options: UseRequestOptions<TData, TParams> = {},
): UseRequestResult<TData, TParams> {
  const cachedInit = options.cacheKey ? getCachedEntry(options.cacheKey) : undefined;
  let data = $state<TData | undefined>(
    cachedInit ? (cachedInit.data as TData) : options.initialData,
  );
  let loading = $state(false);
  let error = $state<Error | undefined>(undefined);
  let lastParams = $state<TParams>(
    (cachedInit?.params?.length ? cachedInit.params : (options.defaultParams ?? [])) as TParams,
  );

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
  let lastFocusRefreshAt = 0;
  let cancelled = false;
  let activeController: AbortController | null = null;
  let activeSharedEntry: SharedInflightEntry | null = null;
  let unmounted = false;

  if (options.cacheKey) {
    const cacheKey = options.cacheKey;
    const listener = (entry: RequestCacheEntry) => {
      if (unmounted) return;
      data = entry.data as TData;
      error = undefined;
    };
    let subs = cacheSubscribers.get(cacheKey);
    if (!subs) {
      subs = new Set();
      cacheSubscribers.set(cacheKey, subs);
    }
    subs.add(listener);
    tryOnDestroy(() => {
      const currentSubs = cacheSubscribers.get(cacheKey);
      if (!currentSubs) return;
      currentSubs.delete(listener);
      if (currentSubs.size === 0) cacheSubscribers.delete(cacheKey);
    });
  }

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
      if (limit >= 0 && consecutivePollingErrors > limit) {
        return;
      }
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
      const prevSignal = activeRequestSignal;
      activeRequestSignal = controller.signal;
      let promise: Promise<TData>;
      try {
        promise = service(...callParams);
      } finally {
        activeRequestSignal = prevSignal;
      }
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

  async function runAsyncInternal(fromFocusRevalidate: boolean, ...params: TParams): Promise<TData> {
    if (!fromFocusRevalidate) {
      cancelled = false;
    } else if (cancelled || options.manual) {
      return data as TData;
    }
    clearPolling();
    clearLoadingDelay();
    const callParams = (params.length > 0 ? params : lastParams) as TParams;
    lastParams = callParams;

    // 同步检查 cacheKey：命中缓存立即更新 data，未过 staleTime 时直接返回不发异步请求
    if (options.cacheKey) {
      const cached = getCachedEntry(options.cacheKey);
      if (cached) {
        const staleTime = options.staleTime ?? 0;
        const isFresh = staleTime < 0 || (staleTime > 0 && Date.now() - cached.timestamp < staleTime);
        data = cached.data as TData;
        if (isFresh) {
          latestSeq += 1;
          abortActive();
          loading = false;
          error = undefined;
          options.onSuccess?.(cached.data as TData, callParams);
          schedulePolling(callParams, false);
          return cached.data as TData;
        }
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
      if (options.cacheKey) {
        const cacheKey = options.cacheKey;
        const existingShared = inflightCacheRequests.get(cacheKey);
        if (existingShared && !existingShared.controller.signal.aborted) {
          existingShared.subscribers += 1;
          joinedSharedEntry = existingShared;
          activeSharedEntry = existingShared;
          isInitiator = false;
          requestPromise = existingShared.promise as Promise<TData>;
        } else {
          const sharedController = new AbortController();
          const promise = invokeWithRetry(callParams, sharedController).finally(() => {
            if (inflightCacheRequests.get(cacheKey)?.promise === promise) {
              inflightCacheRequests.delete(cacheKey);
            }
          });
          const entry: SharedInflightEntry = {
            controller: sharedController,
            promise,
            subscribers: 1,
          };
          inflightCacheRequests.set(cacheKey, entry);
          joinedSharedEntry = entry;
          activeSharedEntry = entry;
          requestPromise = promise;
        }
      } else {
        requestPromise = invokeWithRetry(callParams, localController);
      }

      const res = await requestPromise;
      if (seq !== latestSeq || unmounted || localController.signal.aborted) {
        return res;
      }
      clearLoadingDelay();
      data = res;
      resolvedData = res;
      loading = false;
      if (options.cacheKey && isInitiator) {
        setCachedEntry(options.cacheKey, res, callParams, options.cacheTime ?? 300_000);
      }
      options.onSuccess?.(res, callParams);
      schedulePolling(callParams, false);
      return res;
    } catch (err) {
      clearLoadingDelay();
      const normalized = err instanceof Error ? err : new Error(String(err));
      if (seq === latestSeq && !unmounted && !localController.signal.aborted) {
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
      if (activeController === localController) {
        activeController = null;
      }
      if (seq === latestSeq && !unmounted && !localController.signal.aborted) {
        options.onFinally?.(callParams, resolvedData, resolvedError);
      }
    }
  }

  async function runAsync(...params: TParams): Promise<TData> {
    return runAsyncInternal(false, ...params);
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
      if (lastThrottleAt === 0 && !leading) {
        lastThrottleAt = now;
      }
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
    return runAsync(...lastParams);
  }

  function mutate(next: TData | ((prev: TData | undefined) => TData)): void {
    const nextValue = typeof next === 'function'
      ? (next as (prev: TData | undefined) => TData)(data)
      : next;
    data = nextValue;
    if (options.cacheKey) {
      setCachedEntry(options.cacheKey, nextValue, lastParams, options.cacheTime ?? 300_000);
    }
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

  function triggerFocusRevalidate(): void {
    if (unmounted || cancelled || loading || options.manual || !isReady()) {
      return;
    }
    const span = options.focusTimespan ?? 5000;
    const now = Date.now();
    if (span > 0 && now - lastFocusRefreshAt < span) {
      return;
    }
    lastFocusRefreshAt = now;
    void runAsyncInternal(true, ...lastParams).catch(() => {});
  }

  if (options.refreshOnWindowFocus) {
    if (typeof window !== 'undefined') {
      const onFocus = () => {
        triggerFocusRevalidate();
      };
      window.addEventListener('focus', onFocus);
      tryOnDestroy(() => window.removeEventListener('focus', onFocus));
    }
    if (typeof document !== 'undefined') {
      const onFocusVisibility = () => {
        if (document.visibilityState === 'visible') {
          triggerFocusRevalidate();
        }
      };
      document.addEventListener('visibilitychange', onFocusVisibility);
      tryOnDestroy(() => document.removeEventListener('visibilitychange', onFocusVisibility));
    }
  }

  if (options.pollingWhenHidden === false && typeof document !== 'undefined') {
    const onVisibilityChange = () => {
      if (
        !unmounted
        && !cancelled
        && !options.manual
        && document.visibilityState === 'visible'
        && (options.pollingInterval ?? 0) > 0
        && isReady()
      ) {
        void runAsync(...lastParams).catch(() => {});
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    tryOnDestroy(() => document.removeEventListener('visibilitychange', onVisibilityChange));
  }

  if (typeof options.ready === 'function' || options.refreshDeps) {
    let initialized = false;
    try {
      $effect(() => {
        options.refreshDeps?.();
        const readyNow = isReady();
        if (!readyNow) return;
        if (!initialized) {
          initialized = true;
          if (!options.manual) {
            void runAsync(...((options.defaultParams ?? []) as TParams)).catch(() => {});
          }
          return;
        }
        if (options.refreshDeps) {
          if (options.refreshDepsAction) {
            options.refreshDepsAction();
          } else if (!options.manual) {
            void runAsync(...lastParams).catch(() => {});
          }
        }
      });
    } catch {
      if (!options.manual && isReady()) {
        queueMicrotask(() => {
          if (!unmounted && isReady()) {
            void runAsync(...((options.defaultParams ?? []) as TParams)).catch(() => {});
          }
        });
      }
    }
  } else if (!options.manual && isReady()) {
    queueMicrotask(() => {
      if (!unmounted && isReady()) {
        void runAsync(...((options.defaultParams ?? []) as TParams)).catch(() => {});
      }
    });
  }

  tryOnDestroy(() => {
    unmounted = true;
    cancel();
  });

  return {
    get data() { return data; },
    get loading() { return loading; },
    get error() { return error; },
    get params() { return lastParams; },
    run,
    runAsync,
    refresh,
    mutate,
    cancel,
  };
}
