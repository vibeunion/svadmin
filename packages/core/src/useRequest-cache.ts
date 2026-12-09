import { getContext, hasContext, setContext } from 'svelte';

export interface RequestCacheEntryView<TData = unknown> {
  data: TData;
  params: unknown[];
  timestamp: number;
}

export interface SetRequestCacheOptions {
  params?: unknown[];
  cacheTime?: number;
}

export interface RequestCacheEntry {
  data: unknown;
  params: unknown[];
  timestamp: number;
  cacheTime: number;
  expiresAt: number;
  timer: ReturnType<typeof setTimeout> | null;
}

export interface SharedInflightEntry {
  controller: AbortController;
  promise: Promise<unknown>;
  subscribers: number;
}

export interface RequestCacheStore {
  readonly requestCache: Map<string, RequestCacheEntry>;
  readonly inflightCacheRequests: Map<string, SharedInflightEntry>;
  readonly cacheSubscribers: Map<string, Set<(entry: RequestCacheEntry) => void>>;
  getCache: <TData = unknown>(key: string) => RequestCacheEntryView<TData> | undefined;
  setCache: <TData = unknown>(key: string, data: TData, options?: SetRequestCacheOptions) => void;
  clearCache: (key?: string) => void;
}

const REQUEST_CACHE_CONTEXT_KEY = Symbol('svadmin-request-cache-store');

export function createRequestCacheStore(): RequestCacheStore {
  const requestCache = new Map<string, RequestCacheEntry>();
  const inflightCacheRequests = new Map<string, SharedInflightEntry>();
  const cacheSubscribers = new Map<string, Set<(entry: RequestCacheEntry) => void>>();

  function notifySubscribers(key: string, entry: RequestCacheEntry): void {
    const subs = cacheSubscribers.get(key);
    if (!subs) return;
    for (const listener of [...subs]) {
      listener(entry);
    }
  }

  function getValidEntry(key: string): RequestCacheEntry | undefined {
    const entry = requestCache.get(key);
    if (!entry) return undefined;
    if (entry.cacheTime >= 0 && Date.now() > entry.expiresAt) {
      if (entry.timer) clearTimeout(entry.timer);
      requestCache.delete(key);
      return undefined;
    }
    return entry;
  }

  function setEntry(key: string, data: unknown, params: unknown[], cacheTime: number): void {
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
    notifySubscribers(key, nextEntry);
  }

  function clearCache(key?: string): void {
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

  return {
    requestCache,
    inflightCacheRequests,
    cacheSubscribers,
    getCache<TData = unknown>(key: string): RequestCacheEntryView<TData> | undefined {
      const entry = getValidEntry(key);
      if (!entry) return undefined;
      return {
        data: entry.data as TData,
        params: entry.params,
        timestamp: entry.timestamp,
      };
    },
    setCache<TData = unknown>(key: string, data: TData, options: SetRequestCacheOptions = {}): void {
      setEntry(key, data, options.params ?? [], options.cacheTime ?? 300_000);
    },
    clearCache,
  };
}

const defaultBrowserCacheStore = createRequestCacheStore();

/**
 * 为组件树注入请求级隔离的 SWR 缓存池（避免 SSR 多请求之间共享 cacheKey 状态）。
 */
export function provideRequestCache(): RequestCacheStore {
  const store = createRequestCacheStore();
  setContext(REQUEST_CACHE_CONTEXT_KEY, store);
  return store;
}

export function resolveRequestCacheStore(): RequestCacheStore {
  try {
    if (hasContext(REQUEST_CACHE_CONTEXT_KEY)) {
      return getContext<RequestCacheStore>(REQUEST_CACHE_CONTEXT_KEY);
    }
  } catch {
    // Non-component callsite fallback
  }
  if (typeof window === 'undefined') {
    return createRequestCacheStore();
  }
  return defaultBrowserCacheStore;
}

export function getCache<TData = unknown>(key: string): RequestCacheEntryView<TData> | undefined {
  return resolveRequestCacheStore().getCache<TData>(key);
}

export function setCache<TData = unknown>(
  key: string,
  data: TData,
  options: SetRequestCacheOptions = {},
): void {
  resolveRequestCacheStore().setCache(key, data, options);
}

export function clearRequestCache(key?: string): void {
  resolveRequestCacheStore().clearCache(key);
}

export function clearCache(key?: string): void {
  clearRequestCache(key);
}
