import { getContext, hasContext, setContext } from 'svelte';

export type RequestCacheKeyResolver<TParams extends unknown[] = unknown[]> =
  | string
  | ((...params: TParams) => string | undefined);

export type RequestCacheMatcher =
  | string
  | RegExp
  | ((key: string) => boolean);

export interface InvalidateRequestCacheOptions {
  /**
   * When true and `matcher` is a string, matches all keys starting with `matcher`.
   * Defaults to `false` (exact key match for string matchers).
   */
  prefix?: boolean;
  /**
   * Notify active mounted `useRequest` subscribers on matching keys to revalidate
   * in the background while keeping previous `data` mounted. Defaults to `true`.
   */
  revalidate?: boolean;
  /**
   * Evict matching entries from the SWR cache before triggering revalidation.
   * Defaults to `true`.
   */
  evict?: boolean;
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
  readonly cacheRevalidators: Map<string, Set<() => void>>;
  getCache: <TData = unknown>(key: string) => RequestCacheEntryView<TData> | undefined;
  setCache: <TData = unknown>(key: string, data: TData, options?: SetRequestCacheOptions) => void;
  clearCache: (key?: string) => void;
  invalidateCache: (
    matcher?: RequestCacheMatcher,
    options?: InvalidateRequestCacheOptions,
  ) => string[];
}

const REQUEST_CACHE_CONTEXT_KEY = Symbol('svadmin-request-cache-store');

export function resolveRequestCacheKey<TParams extends unknown[]>(
  resolver: RequestCacheKeyResolver<TParams> | undefined,
  params: TParams,
): string | undefined {
  if (resolver === undefined) return undefined;
  const raw = typeof resolver === 'function' ? resolver(...params) : resolver;
  if (typeof raw !== 'string') return undefined;
  const trimmed = raw.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

function matchesCacheKey(
  key: string,
  matcher: RequestCacheMatcher | undefined,
  prefix: boolean,
): boolean {
  if (matcher === undefined) return true;
  if (typeof matcher === 'string') {
    return prefix ? key.startsWith(matcher) : key === matcher;
  }
  if (matcher instanceof RegExp) {
    matcher.lastIndex = 0;
    return matcher.test(key);
  }
  return Boolean(matcher(key));
}

export function createRequestCacheStore(): RequestCacheStore {
  const requestCache = new Map<string, RequestCacheEntry>();
  const inflightCacheRequests = new Map<string, SharedInflightEntry>();
  const cacheSubscribers = new Map<string, Set<(entry: RequestCacheEntry) => void>>();
  const cacheRevalidators = new Map<string, Set<() => void>>();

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

  function evictSingleKey(key: string): void {
    const entry = requestCache.get(key);
    if (entry?.timer) clearTimeout(entry.timer);
    requestCache.delete(key);
  }

  function clearCache(key?: string): void {
    if (key !== undefined) {
      evictSingleKey(key);
      return;
    }
    for (const entry of requestCache.values()) {
      if (entry.timer) clearTimeout(entry.timer);
    }
    requestCache.clear();
  }

  function invalidateCache(
    matcher?: RequestCacheMatcher,
    options: InvalidateRequestCacheOptions = {},
  ): string[] {
    const prefix = options.prefix === true;
    const shouldEvict = options.evict !== false;
    const shouldRevalidate = options.revalidate !== false;

    const candidates = new Set<string>([
      ...requestCache.keys(),
      ...cacheRevalidators.keys(),
      ...inflightCacheRequests.keys(),
    ]);

    const matched: string[] = [];
    for (const key of candidates) {
      if (matchesCacheKey(key, matcher, prefix)) {
        matched.push(key);
      }
    }

    for (const key of matched) {
      if (shouldEvict) {
        evictSingleKey(key);
      }
      if (shouldRevalidate) {
        const revalidators = cacheRevalidators.get(key);
        if (revalidators) {
          for (const trigger of [...revalidators]) {
            trigger();
          }
        }
      }
    }

    return matched;
  }

  return {
    requestCache,
    inflightCacheRequests,
    cacheSubscribers,
    cacheRevalidators,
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
    invalidateCache,
  };
}

const defaultBrowserCacheStore = createRequestCacheStore();

/**
 * Provides a request-scoped SWR cache store to a Svelte component tree so SSR requests remain isolated.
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

/**
 * Invalidates matching SWR cache entries by exact key, prefix, RegExp, or predicate
 * and triggers background revalidation on mounted `useRequest` subscribers.
 */
export function invalidateRequestCache(
  matcher?: RequestCacheMatcher,
  options: InvalidateRequestCacheOptions = {},
): string[] {
  return resolveRequestCacheStore().invalidateCache(matcher, options);
}
