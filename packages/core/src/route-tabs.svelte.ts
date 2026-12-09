export interface RouteTabEntry {
  key: string;
  path: string;
  title: string;
  closable?: boolean;
  pinned?: boolean;
  /** 固定不可关闭页签（等价于 pinned: true 且 closable: false，不可取消固定）。 */
  affixTab?: boolean;
  /** 是否保留 KeepAlive 缓存；为 false 时不加入 keepAliveKeys。 */
  keepAlive?: boolean;
  /** 页签图标名。 */
  icon?: string;
  /** 是否存在未保存变更。 */
  dirty?: boolean;
  /** 刷新版本号；调用 refresh(key?) 时递增，供 KeepAlive 按需重置视图。 */
  revision?: number;
  lastAccessed: number;
}

export interface RouteTabOpenInput {
  key?: string;
  path: string;
  title: string;
  closable?: boolean;
  pinned?: boolean;
  affixTab?: boolean;
  keepAlive?: boolean;
  icon?: string;
  dirty?: boolean;
}

export interface CreateRouteTabsOptions {
  homePath?: string;
  homeTitle?: string;
  maxTabs?: number;
  initialTabs?: RouteTabOpenInput[];
  /** 持久化存储键名；传入后自动同步页签列表与激活态。 */
  storageKey?: string | undefined;
  /** 持久化存储介质，默认 sessionStorage。 */
  storage?: 'session' | 'local';
  /** 关闭页签前确认钩子（常用于 dirty 未保存拦截）；返回 false 阻止关闭。 */
  onBeforeClose?: (tab: RouteTabEntry) => boolean | Promise<boolean>;
}

interface PersistedRouteTabsState {
  tabs: RouteTabEntry[];
  activeKey: string;
}

function getStorageBackend(kind: 'session' | 'local' = 'session'): Storage | null {
  if (typeof window === 'undefined') return null;
  try {
    return kind === 'local' ? window.localStorage : window.sessionStorage;
  } catch {
    return null;
  }
}

function readPersistedTabs(
  storageKey: string | undefined,
  storageKind: 'session' | 'local',
): PersistedRouteTabsState | null {
  if (!storageKey) return null;
  const backend = getStorageBackend(storageKind);
  if (!backend) return null;
  try {
    const raw = backend.getItem(storageKey);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PersistedRouteTabsState>;
    if (!Array.isArray(parsed.tabs) || parsed.tabs.length === 0) return null;
    const validTabs = parsed.tabs.filter(
      (item): item is RouteTabEntry =>
        Boolean(item && typeof item.key === 'string' && typeof item.path === 'string' && typeof item.title === 'string'),
    );
    const firstValid = validTabs[0];
    if (!firstValid) return null;
    const activeKey = typeof parsed.activeKey === 'string' && validTabs.some((t) => t.key === parsed.activeKey)
      ? parsed.activeKey
      : firstValid.key;
    return { tabs: validTabs, activeKey };
  } catch {
    return null;
  }
}

function writePersistedTabs(
  storageKey: string | undefined,
  storageKind: 'session' | 'local',
  tabs: RouteTabEntry[],
  activeKey: string,
): void {
  if (!storageKey) return;
  const backend = getStorageBackend(storageKind);
  if (!backend) return;
  try {
    backend.setItem(storageKey, JSON.stringify({ tabs, activeKey }));
  } catch {
    // 忽略隐私模式或配额异常
  }
}

function isProtectedTab(tab: RouteTabEntry): boolean {
  return Boolean(tab.affixTab || tab.pinned || tab.closable === false);
}

function isPromiseLike<T>(value: unknown): value is PromiseLike<T> {
  return (typeof value === 'object' || typeof value === 'function')
    && value !== null
    && typeof (value as PromiseLike<T>).then === 'function';
}

function normalizeTabEntry(
  entry: RouteTabOpenInput,
  homePath: string,
  lastAccessed: number,
): RouteTabEntry {
  const isHome = entry.path === homePath;
  const affix = entry.affixTab === true;
  return {
    key: entry.key ?? entry.path,
    path: entry.path,
    title: entry.title,
    closable: affix ? false : (entry.closable ?? !isHome),
    pinned: affix ? true : (entry.pinned ?? isHome),
    ...(affix ? { affixTab: true } : {}),
    ...(entry.keepAlive !== undefined ? { keepAlive: entry.keepAlive } : {}),
    ...(entry.icon !== undefined ? { icon: entry.icon } : {}),
    ...(entry.dirty !== undefined ? { dirty: entry.dirty } : {}),
    lastAccessed,
  };
}

/**
 * 多标签页状态控制器，统一管理标签打开、关闭、左右关闭、拖拽重排、固定、脏状态确认、持久化与 KeepAlive 缓存键集合。
 */
export function createRouteTabs(options: CreateRouteTabsOptions = {}) {
  const homePath = options.homePath ?? '/';
  const homeTitle = options.homeTitle ?? 'Home';
  const maxTabs = Math.max(1, options.maxTabs ?? 12);
  const storageKind = options.storage ?? 'session';

  const defaultSeed: RouteTabEntry[] = options.initialTabs?.length
    ? options.initialTabs.map((t, idx) => normalizeTabEntry(t, homePath, idx + 1))
    : [{
        key: homePath,
        path: homePath,
        title: homeTitle,
        closable: false,
        pinned: true,
        affixTab: true,
        lastAccessed: 1,
      }];

  const restored = readPersistedTabs(options.storageKey, storageKind);
  const seed = restored?.tabs ?? defaultSeed;
  let tick = seed.reduce((max, item) => Math.max(max, item.lastAccessed ?? 0), seed.length);
  let tabs = $state<RouteTabEntry[]>(seed);
  let activeKey = $state<string>(restored?.activeKey ?? seed[0]?.key ?? homePath);

  const keepAliveKeys = $derived(
    tabs.filter((tab) => tab.keepAlive !== false).map((tab) => tab.key),
  );

  function persist(): void {
    writePersistedTabs(options.storageKey, storageKind, tabs, activeKey);
  }

  function enforceLimit(list: RouteTabEntry[], active: string): RouteTabEntry[] {
    if (list.length <= maxTabs) return list;
    const protectedSet = new Set(
      list.filter((t) => isProtectedTab(t) || t.key === active).map((t) => t.key),
    );
    const evictable = list
      .filter((t) => !protectedSet.has(t.key))
      .sort((a, b) => a.lastAccessed - b.lastAccessed);
    const budget = Math.max(0, maxTabs - protectedSet.size);
    const retained = new Set([
      ...protectedSet,
      ...evictable.slice(-budget).map((t) => t.key),
    ]);
    return list.filter((t) => retained.has(t.key));
  }

  function open(entry: RouteTabOpenInput): void {
    const key = entry.key ?? entry.path;
    tick += 1;
    const existing = tabs.find((t) => t.key === key);
    if (existing) {
      tabs = tabs.map((t) => {
        if (t.key !== key) return t;
        const affix = entry.affixTab ?? t.affixTab;
        return {
          ...t,
          path: entry.path,
          title: entry.title || t.title,
          ...(affix ? { affixTab: true, pinned: true, closable: false } : {}),
          ...(entry.keepAlive !== undefined ? { keepAlive: entry.keepAlive } : {}),
          ...(entry.icon !== undefined ? { icon: entry.icon } : {}),
          ...(entry.dirty !== undefined ? { dirty: entry.dirty } : {}),
          lastAccessed: tick,
        };
      });
    } else {
      const next = normalizeTabEntry(entry, homePath, tick);
      tabs = enforceLimit([...tabs, next], key);
    }
    activeKey = key;
    persist();
  }

  function commitClose(key: string): string {
    const idx = tabs.findIndex((t) => t.key === key);
    if (idx === -1) return activeKey;
    const target = tabs[idx];
    if (!target || isProtectedTab(target)) return activeKey;
    const nextTabs = tabs.filter((t) => t.key !== key);
    tabs = nextTabs;
    if (activeKey === key) {
      const fallback = nextTabs[Math.min(idx, nextTabs.length - 1)] ?? nextTabs[0];
      activeKey = fallback?.key ?? homePath;
    }
    persist();
    return activeKey;
  }

  function close(key: string, closeOptions?: { force?: boolean }): string {
    const target = tabs.find((t) => t.key === key);
    if (!target || isProtectedTab(target)) return activeKey;

    if (!closeOptions?.force && options.onBeforeClose) {
      let decision: boolean | Promise<boolean>;
      try {
        decision = options.onBeforeClose(target);
      } catch {
        return activeKey;
      }
      if (isPromiseLike<boolean>(decision)) {
        void Promise.resolve(decision)
          .then((allowed) => {
            if (allowed) commitClose(key);
          })
          .catch(() => {});
        return activeKey;
      }
      if (!decision) return activeKey;
    }

    return commitClose(key);
  }

  async function closeAsync(key: string, closeOptions?: { force?: boolean }): Promise<string> {
    const target = tabs.find((t) => t.key === key);
    if (!target || isProtectedTab(target)) return activeKey;
    if (!closeOptions?.force && options.onBeforeClose) {
      let allowed: boolean;
      try {
        allowed = await options.onBeforeClose(target);
      } catch {
        return activeKey;
      }
      if (!allowed) return activeKey;
    }
    return commitClose(key);
  }

  function applyBulkRemoval(removeKeys: Set<string>, fallbackActiveKey?: string): void {
    if (removeKeys.size === 0) return;
    tabs = tabs.filter((t) => !removeKeys.has(t.key));
    if (!tabs.some((t) => t.key === activeKey)) {
      const hasFallback = fallbackActiveKey !== undefined && tabs.some((t) => t.key === fallbackActiveKey);
      activeKey = hasFallback ? fallbackActiveKey : (tabs[0]?.key ?? homePath);
    }
    persist();
  }

  function filterClosableBulk(
    shouldConsider: (tab: RouteTabEntry, idx: number) => boolean,
    fallbackActiveKey?: string,
  ): Promise<void> {
    const candidates = tabs.filter((t, i) => shouldConsider(t, i) && !isProtectedTab(t));
    if (candidates.length === 0) return Promise.resolve();

    if (!options.onBeforeClose) {
      applyBulkRemoval(new Set(candidates.map((t) => t.key)), fallbackActiveKey);
      return Promise.resolve();
    }

    const syncApproved = new Set<string>();
    const asyncChecks: Array<Promise<string | null>> = [];

    for (const tab of candidates) {
      let decision: boolean | Promise<boolean>;
      try {
        decision = options.onBeforeClose(tab);
      } catch {
        continue;
      }
      if (isPromiseLike<boolean>(decision)) {
        asyncChecks.push(
          Promise.resolve(decision)
            .then((allowed) => (allowed ? tab.key : null))
            .catch(() => null),
        );
      } else if (decision) {
        syncApproved.add(tab.key);
      }
    }

    applyBulkRemoval(syncApproved, fallbackActiveKey);

    if (asyncChecks.length === 0) {
      return Promise.resolve();
    }

    return Promise.all(asyncChecks).then((keys) => {
      const asyncApproved = new Set(
        keys.filter((k): k is string => k !== null && tabs.some((t) => t.key === k && !isProtectedTab(t))),
      );
      applyBulkRemoval(asyncApproved, fallbackActiveKey);
    });
  }

  function closeOthers(key: string): Promise<void> {
    return filterClosableBulk((t) => t.key !== key, key);
  }

  function closeRight(key: string): Promise<void> {
    const idx = tabs.findIndex((t) => t.key === key);
    if (idx === -1) return Promise.resolve();
    return filterClosableBulk((_t, i) => i > idx, key);
  }

  function closeLeft(key: string): Promise<void> {
    const idx = tabs.findIndex((t) => t.key === key);
    if (idx === -1) return Promise.resolve();
    return filterClosableBulk((_t, i) => i < idx, key);
  }

  function closeAll(): Promise<void> {
    return filterClosableBulk(() => true);
  }

  function refresh(key?: string): number {
    const targetKey = key ?? activeKey;
    const target = tabs.find((t) => t.key === targetKey);
    if (!target) return 0;
    tick += 1;
    const nextRevision = (target.revision ?? 0) + 1;
    tabs = tabs.map((t) => {
      if (t.key !== targetKey) return t;
      const next: RouteTabEntry = {
        ...t,
        revision: nextRevision,
        lastAccessed: tick,
      };
      if (next.dirty) next.dirty = false;
      return next;
    });
    persist();
    return nextRevision;
  }

  function getRevision(key?: string): number {
    const targetKey = key ?? activeKey;
    return tabs.find((t) => t.key === targetKey)?.revision ?? 0;
  }

  function togglePin(key: string): void {
    tabs = tabs.map((t) => {
      if (t.key !== key || t.affixTab) return t;
      return { ...t, pinned: !t.pinned };
    });
    persist();
  }

  function setTitle(key: string, title: string): void {
    tabs = tabs.map((t) => (t.key === key ? { ...t, title } : t));
    persist();
  }

  function setIcon(key: string, icon: string | undefined): void {
    tabs = tabs.map((t) => {
      if (t.key !== key) return t;
      const next = { ...t };
      if (icon === undefined) delete next.icon;
      else next.icon = icon;
      return next;
    });
    persist();
  }

  function setDirty(key: string, dirty: boolean): void {
    tabs = tabs.map((t) => (t.key === key ? { ...t, dirty } : t));
    persist();
  }

  function reorder(fromKeyOrIndex: string | number, toKeyOrIndex: string | number): void {
    const fromIdx = typeof fromKeyOrIndex === 'number'
      ? fromKeyOrIndex
      : tabs.findIndex((t) => t.key === fromKeyOrIndex);
    const toIdx = typeof toKeyOrIndex === 'number'
      ? toKeyOrIndex
      : tabs.findIndex((t) => t.key === toKeyOrIndex);
    if (fromIdx < 0 || toIdx < 0 || fromIdx >= tabs.length || toIdx >= tabs.length || fromIdx === toIdx) {
      return;
    }
    const sourceTab = tabs[fromIdx];
    const targetTab = tabs[toIdx];
    if (!sourceTab || !targetTab) return;
    // Fixed/pinned tabs stay grouped together; unpinned tabs cannot jump ahead of pinned tabs.
    const sourceProtected = isProtectedTab(sourceTab);
    const targetProtected = isProtectedTab(targetTab);
    if (sourceProtected !== targetProtected) {
      return;
    }
    if (!sourceProtected) {
      const firstUnpinnedIdx = tabs.findIndex((t) => !isProtectedTab(t));
      if (firstUnpinnedIdx !== -1 && toIdx < firstUnpinnedIdx) {
        return;
      }
    }
    const next = [...tabs];
    const [moved] = next.splice(fromIdx, 1);
    if (!moved) return;
    next.splice(toIdx, 0, moved);
    tabs = next;
    persist();
  }

  function setActive(key: string): void {
    if (tabs.some((t) => t.key === key)) {
      activeKey = key;
      persist();
    }
  }

  function clearPersisted(): void {
    if (!options.storageKey) return;
    const backend = getStorageBackend(storageKind);
    try {
      backend?.removeItem(options.storageKey);
    } catch {
      // 忽略存储异常
    }
  }

  return {
    get tabs() { return tabs; },
    get activeKey() { return activeKey; },
    get keepAliveKeys() { return keepAliveKeys; },
    setActive,
    open,
    close,
    closeAsync,
    closeOthers,
    closeRight,
    closeLeft,
    closeAll,
    refresh,
    getRevision,
    togglePin,
    setTitle,
    setIcon,
    setDirty,
    reorder,
    clearPersisted,
  };
}
