/**
 * Reactive Server-Side `Query()` Pushdown Manager with Stale-While-Revalidate (`prevCacheKey`),
 * Smart Search Debounce + `AbortController` In-Flight Cancellation, and Chained `waitFor` DAG
 * (`@svadmin/surface/openui` — Horizon-8 `h8-2`).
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

  return {
    async syncQueries(descriptors: readonly ReactiveQueryDescriptor[], force = false): Promise<void> {
      if (disposed) return;
      const activeIds = new Set(descriptors.map((d) => d.id));
      for (const [id, entry] of entries) {
        if (!activeIds.has(id)) {
          cancelEntryFlight(entry);
          entries.delete(id);
        }
      }
      for (const desc of descriptors) {
        const existing = entries.get(desc.id);
        if (existing) {
          existing.descriptor = desc;
        } else {
          entries.set(desc.id, {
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
            inFlightPromise: null,
          });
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
      return Promise.all([...entries.values()].map((e) => scheduleEntry(e, true))).then(() => undefined);
    },
    getSnapshots: snapshotAll,
    getData(queryId: string): JsonValue | undefined {
      const entry = entries.get(queryId);
      return entry ? getResolvedData(entry) : undefined;
    },
    dispose(): void {
      disposed = true;
      for (const entry of entries.values()) cancelEntryFlight(entry);
      entries.clear();
      dataCache.clear();
    },
  };
}
