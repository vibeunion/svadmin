import { getContext, hasContext, setContext } from 'svelte';
import type { ValueEnumMap, ValueEnumStatus } from './value-enum.js';

export interface DictItem {
  label: string;
  value: string | number;
  status?: ValueEnumStatus | undefined;
  color?: string | undefined;
  disabled?: boolean | undefined;
}

export type DictProvider = (code: string) => Promise<DictItem[]>;
export type DictBatchProvider = (codes: string[]) => Promise<Record<string, DictItem[]>>;

export interface ProvideDictProviderOptions {
  provider?: DictProvider | undefined;
  batchProvider?: DictBatchProvider | undefined;
}

export interface UseDictOptions {
  /** 缓存新鲜时长（毫秒），默认 5 分钟；在有效期内复用缓存不重复请求。 */
  ttlMs?: number | undefined;
  /** 超过 ttlMs 后先返回过期缓存并后台静默刷新。 */
  staleWhileRevalidate?: boolean | undefined;
  /** 是否跳过自动加载。 */
  manual?: boolean | undefined;
}

export interface UseDictResult {
  readonly items: DictItem[];
  readonly valueEnum: ValueEnumMap;
  readonly loading: boolean;
  readonly error: Error | undefined;
  refresh: () => Promise<DictItem[]>;
}

export interface UseDictsResult {
  readonly dicts: Record<string, DictItem[]>;
  readonly valueEnums: Record<string, ValueEnumMap>;
  readonly loading: boolean;
  readonly error: Error | undefined;
  get: (code: string) => DictItem[];
  getValueEnum: (code: string) => ValueEnumMap;
  refresh: (targetCodes?: readonly string[]) => Promise<Record<string, DictItem[]>>;
}

interface DictCacheRecord {
  items: DictItem[];
  updatedAt: number;
  clearEpoch: number;
}

const DICT_PROVIDER_KEY = Symbol('svadmin-dict-provider');

interface DictRegistry {
  provider: DictProvider | null;
  batchProvider?: DictBatchProvider | undefined;
  cache: Map<string, DictCacheRecord>;
  inflight: Map<string, Promise<DictItem[]>>;
}

const sharedDictCache = new Map<string, DictCacheRecord>();
const sharedInflight = new Map<string, Promise<DictItem[]>>();
let sharedProvider: DictProvider | null = null;
let sharedBatchProvider: DictBatchProvider | undefined;
let clearEpochCounter = 0;
let globalClearEpoch = 0;
const codeClearEpochs = new Map<string, number>();

function effectiveClearEpoch(code: string): number {
  return Math.max(globalClearEpoch, codeClearEpochs.get(code) ?? 0);
}

function readValidCache(reg: DictRegistry, code: string): DictCacheRecord | undefined {
  const entry = reg.cache.get(code);
  if (!entry) return undefined;
  if (entry.clearEpoch < effectiveClearEpoch(code)) {
    reg.cache.delete(code);
    return undefined;
  }
  return entry;
}

/** 把字典条目数组转换为标准化 `ValueEnumMap`。 */
export function dictItemsToValueEnum(items: readonly DictItem[]): ValueEnumMap {
  const result: ValueEnumMap = {};
  for (const item of items) {
    result[String(item.value)] = {
      text: item.label,
      ...(item.status !== undefined ? { status: item.status } : {}),
      ...(item.color !== undefined ? { color: item.color } : {}),
      ...(item.disabled !== undefined ? { disabled: item.disabled } : {}),
    };
  }
  return result;
}

/** 清理字典缓存（同时清理模块级缓存与当前 Svelte 上下文缓存）。 */
export function clearDictCache(code?: string): void {
  clearEpochCounter += 1;
  let contextRegistry: DictRegistry | undefined;
  try {
    if (hasContext(DICT_PROVIDER_KEY)) {
      contextRegistry = getContext<DictRegistry>(DICT_PROVIDER_KEY);
    }
  } catch {
    contextRegistry = undefined;
  }

  if (code !== undefined) {
    codeClearEpochs.set(code, clearEpochCounter);
    sharedDictCache.delete(code);
    sharedInflight.delete(code);
    contextRegistry?.cache.delete(code);
    contextRegistry?.inflight.delete(code);
    return;
  }

  globalClearEpoch = clearEpochCounter;
  codeClearEpochs.clear();
  sharedDictCache.clear();
  sharedInflight.clear();
  contextRegistry?.cache.clear();
  contextRegistry?.inflight.clear();
}

/** 在根应用或全局注入远程字典加载器（可选传入 `batchProvider` 批量加载器）。 */
export function provideDictProvider(
  providerOrOptions: DictProvider | ProvideDictProviderOptions,
  options?: ProvideDictProviderOptions,
): void {
  const resolvedProvider = typeof providerOrOptions === 'function'
    ? providerOrOptions
    : providerOrOptions.provider;
  const resolvedBatchProvider = typeof providerOrOptions === 'function'
    ? options?.batchProvider
    : providerOrOptions.batchProvider;

  const fallbackSingle: DictProvider | null = resolvedProvider
    ?? (resolvedBatchProvider
      ? async (code: string) => {
          const map = await resolvedBatchProvider([code]);
          return Array.isArray(map?.[code]) ? map[code] : [];
        }
      : null);

  if (fallbackSingle) {
    sharedProvider = fallbackSingle;
  }
  if (resolvedBatchProvider !== undefined) {
    sharedBatchProvider = resolvedBatchProvider;
  }

  try {
    setContext<DictRegistry>(DICT_PROVIDER_KEY, {
      provider: fallbackSingle ?? sharedProvider,
      batchProvider: resolvedBatchProvider ?? sharedBatchProvider,
      cache: new Map(),
      inflight: new Map(),
    });
  } catch {
    // 非组件上下文仅更新全局默认加载器
  }
}

/** 注入或更新批量字典加载器 `batchProvider`。 */
export function provideDictBatchProvider(batchProvider: DictBatchProvider): void {
  sharedBatchProvider = batchProvider;
  try {
    if (hasContext(DICT_PROVIDER_KEY)) {
      const existing = getContext<DictRegistry>(DICT_PROVIDER_KEY);
      existing.batchProvider = batchProvider;
      if (!existing.provider) {
        existing.provider = async (code: string) => {
          const map = await batchProvider([code]);
          return Array.isArray(map?.[code]) ? map[code] : [];
        };
      }
      return;
    }
    setContext<DictRegistry>(DICT_PROVIDER_KEY, {
      provider: sharedProvider ?? (async (code: string) => {
        const map = await batchProvider([code]);
        return Array.isArray(map?.[code]) ? map[code] : [];
      }),
      batchProvider,
      cache: new Map(),
      inflight: new Map(),
    });
  } catch {
    // 非组件上下文仅更新全局批量加载器
  }
}

function activeRegistry(): DictRegistry | null {
  try {
    if (hasContext(DICT_PROVIDER_KEY)) {
      return getContext<DictRegistry>(DICT_PROVIDER_KEY);
    }
  } catch {
    // Fall through to shared fallback
  }
  if (!sharedProvider && !sharedBatchProvider) return null;
  return {
    provider: sharedProvider,
    batchProvider: sharedBatchProvider,
    cache: sharedDictCache,
    inflight: sharedInflight,
  };
}

async function fetchSingleFromRegistry(reg: DictRegistry, code: string): Promise<DictItem[]> {
  const existing = reg.inflight.get(code);
  if (existing) return existing;

  const batchProvider = reg.batchProvider;
  const loader = reg.provider ?? (batchProvider
    ? async (target: string) => {
        const res = await batchProvider([target]);
        return Array.isArray(res?.[target]) ? res[target] : [];
      }
    : null);
  if (!loader) return [];

  const epochAtStart = effectiveClearEpoch(code);
  const req = loader(code)
    .then((resolved) => {
      const safe = Array.isArray(resolved) ? resolved : [];
      if (effectiveClearEpoch(code) === epochAtStart) {
        reg.cache.set(code, { items: safe, updatedAt: Date.now(), clearEpoch: epochAtStart });
      }
      return safe;
    })
    .finally(() => {
      reg.inflight.delete(code);
    });

  reg.inflight.set(code, req);
  return req;
}

/** 读取并缓存远程字典（带并发去重与 TTL / SWR 刷新）。 */
export function useDict(code: string, options: UseDictOptions = {}): UseDictResult {
  const ttlMs = options.ttlMs ?? 5 * 60 * 1000;
  const swr = options.staleWhileRevalidate ?? true;

  const registry = activeRegistry();
  const initialCached = code && registry ? readValidCache(registry, code) : undefined;

  let items = $state<DictItem[]>(initialCached?.items ?? []);
  let loading = $state(false);
  let error = $state<Error | undefined>(undefined);

  const valueEnum = $derived(dictItemsToValueEnum(items));

  async function refresh(force = true): Promise<DictItem[]> {
    const reg = activeRegistry() ?? registry;
    if (!reg || !code) return [];
    const cached = readValidCache(reg, code);
    const isFresh = cached && Date.now() - cached.updatedAt < ttlMs;
    if (!force && isFresh) {
      items = cached.items;
      return cached.items;
    }

    if (!force && cached && swr) {
      items = cached.items;
      void fetchSingleFromRegistry(reg, code)
        .then((next) => { items = next; })
        .catch(() => {});
      return cached.items;
    }

    loading = true;
    error = undefined;
    try {
      const next = await fetchSingleFromRegistry(reg, code);
      items = next;
      return next;
    } catch (err) {
      const normalized = err instanceof Error ? err : new Error(String(err));
      error = normalized;
      throw normalized;
    } finally {
      loading = false;
    }
  }

  if (!options.manual && code && registry) {
    const cached = readValidCache(registry, code);
    const fresh = cached && Date.now() - cached.updatedAt < ttlMs;
    if (!fresh) {
      void refresh(false).catch(() => {});
    }
  }

  return {
    get items() { return items; },
    get valueEnum() { return valueEnum; },
    get loading() { return loading; },
    get error() { return error; },
    refresh: () => refresh(true),
  };
}

/** 批量读取并缓存多个远程字典，优先合并调用 `batchProvider`。 */
export function useDicts(codes: readonly string[], options: UseDictOptions = {}): UseDictsResult {
  const uniqueCodes = [...new Set(codes.filter((c) => typeof c === 'string' && c.length > 0))];
  const ttlMs = options.ttlMs ?? 5 * 60 * 1000;
  const swr = options.staleWhileRevalidate ?? true;

  const registry = activeRegistry();
  const initialDicts: Record<string, DictItem[]> = {};
  for (const code of uniqueCodes) {
    const cached = registry ? readValidCache(registry, code) : undefined;
    initialDicts[code] = cached?.items ?? [];
  }

  let dicts = $state<Record<string, DictItem[]>>(initialDicts);
  let loading = $state(false);
  let error = $state<Error | undefined>(undefined);

  const valueEnums = $derived.by(() => {
    const next: Record<string, ValueEnumMap> = {};
    for (const code of uniqueCodes) {
      next[code] = dictItemsToValueEnum(dicts[code] ?? []);
    }
    return next;
  });

  async function loadBatch(reg: DictRegistry, batchCodes: string[]): Promise<Record<string, DictItem[]>> {
    if (batchCodes.length === 0) return {};
    if (!reg.batchProvider) {
      const entries = await Promise.all(
        batchCodes.map(async (code) => [code, await fetchSingleFromRegistry(reg, code)] as const),
      );
      return Object.fromEntries(entries);
    }

    const toFetch: string[] = [];
    const inflightPromises = new Map<string, Promise<DictItem[]>>();
    for (const code of batchCodes) {
      const existing = reg.inflight.get(code);
      if (existing) {
        inflightPromises.set(code, existing);
      } else {
        toFetch.push(code);
      }
    }

    if (toFetch.length > 0) {
      const startEpochs = new Map(toFetch.map((c) => [c, effectiveClearEpoch(c)]));
      const batchPromise = reg.batchProvider(toFetch).then((map) => map ?? {});
      for (const code of toFetch) {
        const singlePromise = batchPromise
          .then((map) => {
            const safe = Array.isArray(map[code]) ? map[code] : [];
            const startEpoch = startEpochs.get(code) ?? 0;
            if (effectiveClearEpoch(code) === startEpoch) {
              reg.cache.set(code, { items: safe, updatedAt: Date.now(), clearEpoch: startEpoch });
            }
            return safe;
          })
          .finally(() => {
            reg.inflight.delete(code);
          });
        reg.inflight.set(code, singlePromise);
        inflightPromises.set(code, singlePromise);
      }
    }

    const resolvedEntries = await Promise.all(
      batchCodes.map(async (code) => [code, await (inflightPromises.get(code) ?? Promise.resolve([]))] as const),
    );
    return Object.fromEntries(resolvedEntries);
  }

  async function refreshInternal(targetCodes?: readonly string[], force = true): Promise<Record<string, DictItem[]>> {
    const reg = activeRegistry() ?? registry;
    const requested = targetCodes
      ? [...new Set(targetCodes.filter((c) => typeof c === 'string' && c.length > 0))]
      : uniqueCodes;
    if (!reg || requested.length === 0) return { ...dicts };

    const needFetch: string[] = [];
    const backgroundFetch: string[] = [];
    const nextSnapshot: Record<string, DictItem[]> = { ...dicts };

    for (const code of requested) {
      const cached = readValidCache(reg, code);
      const isFresh = cached && Date.now() - cached.updatedAt < ttlMs;
      if (!force && isFresh) {
        nextSnapshot[code] = cached.items;
      } else if (!force && cached && swr) {
        nextSnapshot[code] = cached.items;
        backgroundFetch.push(code);
      } else {
        needFetch.push(code);
      }
    }

    dicts = nextSnapshot;

    if (backgroundFetch.length > 0) {
      void loadBatch(reg, backgroundFetch)
        .then((bg) => {
          dicts = { ...dicts, ...bg };
        })
        .catch(() => {});
    }

    if (needFetch.length === 0) return { ...dicts };

    loading = true;
    error = undefined;
    try {
      const fetched = await loadBatch(reg, needFetch);
      dicts = { ...dicts, ...fetched };
      return { ...dicts };
    } catch (err) {
      const normalized = err instanceof Error ? err : new Error(String(err));
      error = normalized;
      throw normalized;
    } finally {
      loading = false;
    }
  }

  if (!options.manual && uniqueCodes.length > 0 && registry) {
    const hasMissingOrStale = uniqueCodes.some((code) => {
      const cached = readValidCache(registry, code);
      return !(cached && Date.now() - cached.updatedAt < ttlMs);
    });
    if (hasMissingOrStale) {
      void refreshInternal(uniqueCodes, false).catch(() => {});
    }
  }

  return {
    get dicts() { return dicts; },
    get valueEnums() { return valueEnums; },
    get loading() { return loading; },
    get error() { return error; },
    get(code: string) {
      return dicts[code] ?? [];
    },
    getValueEnum(code: string) {
      return valueEnums[code] ?? {};
    },
    refresh: (targetCodes?: readonly string[]) => refreshInternal(targetCodes, true),
  };
}
