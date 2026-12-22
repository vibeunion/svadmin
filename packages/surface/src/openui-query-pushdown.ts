/**
 * Reactive Server-Side `Query()` Pushdown Manager with Stale-While-Revalidate (`prevCacheKey`),
 * Smart Search Debounce + `AbortController` In-Flight Cancellation, Chained `waitFor` DAG,
 * and Declarative `refreshSeconds` Polling with `document.hidden` Visibility Suspension
 * (`@svadmin/surface/openui` — Horizon-8 `h8-2` + Horizon-10 `h10-3`).
 */

import type { JsonObject, JsonValue } from './types.js';

export type ReactiveQueryStatus = 'idle' | 'waiting' | 'loading' | 'ready' | 'error';

export interface ReactiveQueryDescriptor {
  readonly id: string;
  readonly resourceOrTool: string;
  readonly args?: Readonly<Record<string, unknown>>;
  /** Names of arguments representing free-text search inputs (debounced by `searchDebounceMs`). */
  readonly searchArgKeys?: readonly string[];
  /** Upstream query IDs whose resolved data must exist before this query executes. */
  readonly waitFor?: readonly string[];
  /** Optional builder deriving final request args from upstream resolved query payloads. */
  readonly deriveArgs?: (
    baseArgs: Readonly<Record<string, unknown>>,
    upstreamData: Readonly<Record<string, JsonValue | undefined>>,
  ) => Readonly<Record<string, unknown>>;
  /** Declarative auto-refresh interval in seconds; pauses automatically when tab is hidden (`document.hidden`). */
  readonly refreshSeconds?: number;
}

export interface ReactiveQuerySnapshot {
  readonly id: string;
  readonly status: ReactiveQueryStatus;
  readonly cacheKey: string | null;
  readonly prevCacheKey: string | null;
  readonly data: JsonValue | undefined;
  readonly isRefetching: boolean;
  readonly error: string | null;
}

export interface ReactiveQueryPushdownOptions {
  readonly executeQuery: (
    resourceOrTool: string,
    args: JsonObject,
    context: { readonly queryId: string; readonly signal: AbortSignal },
  ) => Promise<JsonValue>;
  /** Debounce window for free-text search mutations (`$search` / `q` / `keyword`). Defaults to `250` ms. */
  readonly searchDebounceMs?: number;
  readonly onSnapshotChange?: (snapshots: Readonly<Record<string, ReactiveQuerySnapshot>>) => void;
  /** Optional visibility probe overriding `document.hidden` for SSR / unit tests. */
  readonly isDocumentHidden?: () => boolean;
  /** Optional visibility listener factory returning an unsubscribe fn; defaults to `document.addEventListener('visibilitychange', ...)`. */
  readonly subscribeVisibilityChange?: (onVisibilityChange: (hidden: boolean) => void) => () => void;
}

const DEFAULT_SEARCH_KEYS = new Set(['search', '$search', 'q', 'query', 'keyword']);

/**
 * Deterministic serializer sorting object keys recursively and encoding `undefined`,
 * `NaN`, `Infinity`, `-Infinity`, and `Date` instances with unambiguous sentinels.
 */
export function stableQueryStringify(value: unknown): string {
  if (value === undefined) return '"__SVADMIN_UNDEFINED__"';
  if (value instanceof Date) {
    const t = value.getTime();
    return JSON.stringify(Number.isNaN(t) ? '__SVADMIN_INVALID_DATE__' : value.toISOString());
  }
  if (typeof value === 'number') {
    if (Number.isNaN(value)) return '"__SVADMIN_NAN__"';
    if (value === Infinity) return '"__SVADMIN_POS_INF__"';
    if (value === -Infinity) return '"__SVADMIN_NEG_INF__"';
    return JSON.stringify(value);
  }
  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value);
  }
  if (Array.isArray(value)) {
    return `[${value.map((item) => stableQueryStringify(item)).join(',')}]`;
  }
  const rec = value as Record<string, unknown>;
  const keys = Object.keys(rec).sort();
  return `{${keys.map((k) => `${JSON.stringify(k)}:${stableQueryStringify(rec[k])}`).join(',')}}`;
}

export function buildStableQueryCacheKey(
  resourceOrTool: string,
  args: Readonly<Record<string, unknown>>,
  upstreamDeps?: Readonly<Record<string, unknown>>,
): string {
  return `${resourceOrTool}::${stableQueryStringify(args)}::${stableQueryStringify(upstreamDeps ?? null)}`;
}

interface InternalQueryEntry {
  descriptor: ReactiveQueryDescriptor;
  status: ReactiveQueryStatus;
  cacheKey: string | null;
  prevCacheKey: string | null;
  lastArgs: Readonly<Record<string, unknown>> | null;
  lastUpstreamSignature: string | null;
  isRefetching: boolean;
  error: string | null;
  abortController: AbortController | null;
  debounceTimer: ReturnType<typeof setTimeout> | null;
  refreshTimer: ReturnType<typeof setInterval> | null;
  activeRefreshSeconds: number | null;
  missedRefreshWhileHidden: boolean;
  inFlightPromise: Promise<void> | null;
}

function didOnlySearchArgsChange(
  prevArgs: Readonly<Record<string, unknown>> | null,
  nextArgs: Readonly<Record<string, unknown>>,
  customSearchKeys?: readonly string[],
): boolean {
  if (!prevArgs) return false;
  const searchSet = customSearchKeys ? new Set(customSearchKeys) : DEFAULT_SEARCH_KEYS;
  const allKeys = new Set([...Object.keys(prevArgs), ...Object.keys(nextArgs)]);
  let changedCount = 0;
  for (const key of allKeys) {
    if (stableQueryStringify(prevArgs[key]) !== stableQueryStringify(nextArgs[key])) {
      if (!searchSet.has(key)) return false;
      changedCount += 1;
    }
  }
  return changedCount > 0;
}

export function createReactiveQueryPushdownManager(options: ReactiveQueryPushdownOptions) {
  const searchDebounceMs = Math.max(0, options.searchDebounceMs ?? 250);
  const dataCache = new Map<string, { readonly data: JsonValue; readonly serialized: string }>();
  const entries = new Map<string, InternalQueryEntry>();
  let disposed = false;
  let lastNotifiedSignature = '';

  const readHidden = (): boolean => {
    if (options.isDocumentHidden) return options.isDocumentHidden();
    if (typeof document !== 'undefined' && typeof document.hidden === 'boolean') {
      return document.hidden;
    }
    return false;
  };

  function getResolvedData(entry: InternalQueryEntry): JsonValue | undefined {
    if (entry.cacheKey && dataCache.has(entry.cacheKey)) {
      return dataCache.get(entry.cacheKey)?.data;
    }
    if (entry.prevCacheKey && dataCache.has(entry.prevCacheKey)) {
      return dataCache.get(entry.prevCacheKey)?.data;
    }
    return undefined;
  }

  function snapshotAll(): Readonly<Record<string, ReactiveQuerySnapshot>> {
    const out: Record<string, ReactiveQuerySnapshot> = {};
    for (const [id, entry] of entries) {
      out[id] = {
        id,
        status: entry.status,
        cacheKey: entry.cacheKey,
        prevCacheKey: entry.prevCacheKey,
        data: getResolvedData(entry),
        isRefetching: entry.isRefetching,
        error: entry.error,
      };
    }
    return out;
  }

  function notifyIfChanged(): void {
    if (disposed || !options.onSnapshotChange) return;
    const snap = snapshotAll();
    const sig = stableQueryStringify(snap);
    if (sig === lastNotifiedSignature) return;
    lastNotifiedSignature = sig;
    options.onSnapshotChange(snap);
  }

  function clearRefreshTimer(entry: InternalQueryEntry): void {
    if (entry.refreshTimer !== null) {
      clearInterval(entry.refreshTimer);
      entry.refreshTimer = null;
    }
    entry.activeRefreshSeconds = null;
  }

  function cancelEntryFlight(entry: InternalQueryEntry): void {
    if (entry.debounceTimer !== null) {
      clearTimeout(entry.debounceTimer);
      entry.debounceTimer = null;
    }
    if (entry.abortController) {
      entry.abortController.abort();
      entry.abortController = null;
    }
  }

  function collectUpstreamState(descriptor: ReactiveQueryDescriptor): {
    readonly ready: boolean;
    readonly upstreamData: Record<string, JsonValue | undefined>;
    readonly signature: string;
  } {
    const waitIds = descriptor.waitFor ?? [];
    const upstreamData: Record<string, JsonValue | undefined> = {};
    for (const depId of waitIds) {
      const depEntry = entries.get(depId);
      if (!depEntry) return { ready: false, upstreamData, signature: '' };
      const depData = depEntry.cacheKey ? dataCache.get(depEntry.cacheKey)?.data : undefined;
      if (depData === undefined) {
        return { ready: false, upstreamData, signature: '' };
      }
      upstreamData[depId] = depData;
    }
    return {
      ready: true,
      upstreamData,
      signature: stableQueryStringify(upstreamData),
    };
  }

  function dispatchEntryFetch(
    entry: InternalQueryEntry,
    effectiveArgs: Readonly<Record<string, unknown>>,
    fetchKey: string,
    upstreamSig: string,
  ): Promise<void> {
    const controller = new AbortController();
    entry.abortController = controller;
    const hasPriorData = getResolvedData(entry) !== undefined;
    entry.status = hasPriorData ? 'ready' : 'loading';
    entry.isRefetching = hasPriorData;
    entry.error = null;
    notifyIfChanged();

    const promise = (async () => {
      try {
        const result = await options.executeQuery(
          entry.descriptor.resourceOrTool,
          effectiveArgs as JsonObject,
          { queryId: entry.descriptor.id, signal: controller.signal },
        );
        if (disposed || controller.signal.aborted || entry.cacheKey !== fetchKey) {
          return;
        }
        dataCache.set(fetchKey, { data: result, serialized: stableQueryStringify(result) });
        entry.prevCacheKey = null;
        entry.lastUpstreamSignature = upstreamSig;
        entry.status = 'ready';
        entry.isRefetching = false;
        entry.error = null;
        entry.abortController = null;
        entry.inFlightPromise = null;
        notifyIfChanged();
        await reevaluateDependents();
      } catch (err) {
        if (disposed || controller.signal.aborted || entry.cacheKey !== fetchKey) {
          return;
        }
        entry.status = 'error';
        entry.isRefetching = false;
        entry.error = err instanceof Error ? err.message : 'Query execution failed';
        entry.abortController = null;
        entry.inFlightPromise = null;
        notifyIfChanged();
      }
    })();

    entry.inFlightPromise = promise;
    return promise;
  }

  function scheduleEntry(entry: InternalQueryEntry, force = false): Promise<void> {
    const upstream = collectUpstreamState(entry.descriptor);
    if (!upstream.ready) {
      cancelEntryFlight(entry);
      entry.status = 'waiting';
      entry.isRefetching = false;
      notifyIfChanged();
      return Promise.resolve();
    }

    const baseArgs = entry.descriptor.args ?? {};
    const effectiveArgs = entry.descriptor.deriveArgs
      ? entry.descriptor.deriveArgs(baseArgs, upstream.upstreamData)
      : baseArgs;
    const nextCacheKey = buildStableQueryCacheKey(
      entry.descriptor.resourceOrTool,
      effectiveArgs,
      upstream.upstreamData,
    );

    if (!force && entry.cacheKey === nextCacheKey && (entry.inFlightPromise || dataCache.has(nextCacheKey))) {
      return entry.inFlightPromise ?? Promise.resolve();
    }

    const shouldDebounce =
      !force &&
      searchDebounceMs > 0 &&
      didOnlySearchArgsChange(entry.lastArgs, effectiveArgs, entry.descriptor.searchArgKeys);

    cancelEntryFlight(entry);
    if (entry.cacheKey && dataCache.has(entry.cacheKey)) {
      entry.prevCacheKey = entry.cacheKey;
    }
    entry.cacheKey = nextCacheKey;
    entry.lastArgs = { ...effectiveArgs };

    if (!force && dataCache.has(nextCacheKey)) {
      entry.prevCacheKey = null;
      entry.lastUpstreamSignature = upstream.signature;
      entry.status = 'ready';
      entry.isRefetching = false;
      entry.error = null;
      notifyIfChanged();
      return Promise.resolve();
    }

    if (shouldDebounce) {
      const hasPrior = getResolvedData(entry) !== undefined;
      entry.status = hasPrior ? 'ready' : 'loading';
      entry.isRefetching = hasPrior;
      notifyIfChanged();
      return new Promise<void>((resolve) => {
        entry.debounceTimer = setTimeout(() => {
          entry.debounceTimer = null;
          if (disposed || entry.cacheKey !== nextCacheKey) {
            resolve();
            return;
          }
          void dispatchEntryFetch(entry, effectiveArgs, nextCacheKey, upstream.signature).then(resolve);
        }, searchDebounceMs);
      });
    }

    return dispatchEntryFetch(entry, effectiveArgs, nextCacheKey, upstream.signature);
  }

  async function reevaluateDependents(): Promise<void> {
    const maxPasses = entries.size + 1;
    for (let pass = 0; pass < maxPasses; pass += 1) {
      const triggered: Promise<void>[] = [];
      for (const entry of entries.values()) {
        if (!entry.descriptor.waitFor?.length) continue;
        const upstream = collectUpstreamState(entry.descriptor);
        if (!upstream.ready) continue;
        if (entry.status === 'waiting' || entry.lastUpstreamSignature !== upstream.signature) {
          triggered.push(scheduleEntry(entry));
        }
      }
      if (triggered.length === 0) break;
      await Promise.all(triggered);
    }
  }

  function syncEntryRefreshTimer(entry: InternalQueryEntry): void {
    const sec = entry.descriptor.refreshSeconds;
    const validSec = typeof sec === 'number' && Number.isFinite(sec) && sec > 0 ? sec : null;
    if (validSec === entry.activeRefreshSeconds) return;
    clearRefreshTimer(entry);
    if (validSec === null) return;
    entry.activeRefreshSeconds = validSec;
    const intervalMs = Math.max(250, Math.round(validSec * 1000));
    entry.refreshTimer = setInterval(() => {
      if (disposed) return;
      if (readHidden()) {
        entry.missedRefreshWhileHidden = true;
        return;
      }
      if (entry.inFlightPromise) return;
      void scheduleEntry(entry, true);
    }, intervalMs);
  }

  /**
   * Refreshes all root queries in a single wave; dependent queries (`waitFor`) automatically
   * re-run once via `reevaluateDependents()` if root data changes, avoiding duplicate double-fetches.
   */
  async function refreshAll(): Promise<void> {
    if (disposed) return;
    const roots = [...entries.values()].filter((e) => !e.descriptor.waitFor?.length);
    const targets = roots.length > 0 ? roots : [...entries.values()];
    await Promise.all(targets.map((e) => scheduleEntry(e, true)));
  }

  const unsubscribeVisibility = (() => {
    const handleVisibility = (hidden: boolean) => {
      if (disposed || hidden) return;
      const dueEntries = [...entries.values()].filter((e) => e.missedRefreshWhileHidden);
      if (dueEntries.length === 0) return;
      for (const e of dueEntries) e.missedRefreshWhileHidden = false;
      const rootDue = dueEntries.filter((e) => !e.descriptor.waitFor?.length);
      const wave = rootDue.length > 0 ? rootDue : dueEntries;
      for (const e of wave) {
        if (!e.inFlightPromise) void scheduleEntry(e, true);
      }
    };
    if (options.subscribeVisibilityChange) {
      return options.subscribeVisibilityChange(handleVisibility);
    }
    if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
      const listener = () => handleVisibility(readHidden());
      document.addEventListener('visibilitychange', listener);
      return () => document.removeEventListener('visibilitychange', listener);
    }
    return undefined;
  })();

  return {
    async syncQueries(descriptors: readonly ReactiveQueryDescriptor[], force = false): Promise<void> {
      if (disposed) return;
      const activeIds = new Set(descriptors.map((d) => d.id));
      for (const [id, entry] of entries) {
        if (!activeIds.has(id)) {
          cancelEntryFlight(entry);
          clearRefreshTimer(entry);
          entries.delete(id);
        }
      }
      for (const desc of descriptors) {
        const existing = entries.get(desc.id);
        if (existing) {
          existing.descriptor = desc;
          syncEntryRefreshTimer(existing);
        } else {
          const created: InternalQueryEntry = {
            descriptor: desc,
            status: desc.waitFor?.length ? 'waiting' : 'idle',
            cacheKey: null,
            prevCacheKey: null,
            lastArgs: null,
            lastUpstreamSignature: null,
            isRefetching: false,
            error: null,
            abortController: null,
            debounceTimer: null,
            refreshTimer: null,
            activeRefreshSeconds: null,
            missedRefreshWhileHidden: false,
            inFlightPromise: null,
          };
          entries.set(desc.id, created);
          syncEntryRefreshTimer(created);
        }
      }

      const batch: Promise<void>[] = [];
      for (const desc of descriptors) {
        const entry = entries.get(desc.id);
        if (entry) batch.push(scheduleEntry(entry, force));
      }
      await Promise.all(batch);
    },
    invalidate(queryId?: string): Promise<void> {
      if (disposed) return Promise.resolve();
      if (queryId) {
        const entry = entries.get(queryId);
        if (!entry) return Promise.resolve();
        if (entry.cacheKey) dataCache.delete(entry.cacheKey);
        return scheduleEntry(entry, true);
      }
      dataCache.clear();
      return refreshAll();
    },
    refreshAll,
    getSnapshots: snapshotAll,
    getData(queryId: string): JsonValue | undefined {
      const entry = entries.get(queryId);
      return entry ? getResolvedData(entry) : undefined;
    },
    dispose(): void {
      disposed = true;
      unsubscribeVisibility?.();
      for (const entry of entries.values()) {
        cancelEntryFlight(entry);
        clearRefreshTimer(entry);
      }
      entries.clear();
      dataCache.clear();
    },
  };
}
