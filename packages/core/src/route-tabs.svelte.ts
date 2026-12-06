export interface RouteTabEntry {
  key: string;
  path: string;
  title: string;
  closable?: boolean;
  pinned?: boolean;
  lastAccessed: number;
}

export interface CreateRouteTabsOptions {
  homePath?: string;
  homeTitle?: string;
  maxTabs?: number;
  initialTabs?: Array<{ key?: string; path: string; title: string; closable?: boolean; pinned?: boolean }>;
}

/**
 * 多标签页状态控制器，统一管理标签打开、关闭、固定与 KeepAlive 缓存键集合。
 */
export function createRouteTabs(options: CreateRouteTabsOptions = {}) {
  const homePath = options.homePath ?? '/';
  const homeTitle = options.homeTitle ?? 'Home';
  const maxTabs = Math.max(1, options.maxTabs ?? 12);

  let tick = 1;
  const seed: RouteTabEntry[] = options.initialTabs?.length
    ? options.initialTabs.map((t, idx) => ({
        key: t.key ?? t.path,
        path: t.path,
        title: t.title,
        closable: t.closable ?? (t.path !== homePath),
        pinned: t.pinned ?? (t.path === homePath),
        lastAccessed: idx + 1,
      }))
    : [{
        key: homePath,
        path: homePath,
        title: homeTitle,
        closable: false,
        pinned: true,
        lastAccessed: 1,
      }];

  tick = seed.length;
  let tabs = $state<RouteTabEntry[]>(seed);
  let activeKey = $state<string>(seed[0]?.key ?? homePath);

  const keepAliveKeys = $derived(tabs.map((tab) => tab.key));

  function enforceLimit(list: RouteTabEntry[], active: string): RouteTabEntry[] {
    if (list.length <= maxTabs) return list;
    const protectedSet = new Set(
      list.filter((t) => t.pinned || t.closable === false || t.key === active).map((t) => t.key),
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

  function open(entry: { key?: string; path: string; title: string; closable?: boolean; pinned?: boolean }): void {
    const key = entry.key ?? entry.path;
    tick += 1;
    const existing = tabs.find((t) => t.key === key);
    if (existing) {
      tabs = tabs.map((t) =>
        t.key === key ? { ...t, path: entry.path, title: entry.title || t.title, lastAccessed: tick } : t,
      );
    } else {
      const next: RouteTabEntry = {
        key,
        path: entry.path,
        title: entry.title,
        closable: entry.closable ?? (entry.path !== homePath),
        pinned: entry.pinned ?? false,
        lastAccessed: tick,
      };
      tabs = enforceLimit([...tabs, next], key);
    }
    activeKey = key;
  }

  function close(key: string): string {
    const idx = tabs.findIndex((t) => t.key === key);
    if (idx === -1) return activeKey;
    const target = tabs[idx];
    if (!target || target.closable === false || target.pinned) return activeKey;
    const nextTabs = tabs.filter((t) => t.key !== key);
    tabs = nextTabs;
    if (activeKey === key) {
      const fallback = nextTabs[Math.min(idx, nextTabs.length - 1)] ?? nextTabs[0];
      activeKey = fallback?.key ?? homePath;
    }
    return activeKey;
  }

  function closeOthers(key: string): void {
    tabs = tabs.filter((t) => t.key === key || t.pinned || t.closable === false);
    if (!tabs.some((t) => t.key === activeKey)) {
      activeKey = tabs[0]?.key ?? homePath;
    }
  }

  function closeRight(key: string): void {
    const idx = tabs.findIndex((t) => t.key === key);
    if (idx === -1) return;
    tabs = tabs.filter((t, i) => i <= idx || t.pinned || t.closable === false);
    if (!tabs.some((t) => t.key === activeKey)) {
      activeKey = key;
    }
  }

  function closeAll(): void {
    tabs = tabs.filter((t) => t.pinned || t.closable === false);
    activeKey = tabs[0]?.key ?? homePath;
  }

  function togglePin(key: string): void {
    tabs = tabs.map((t) => (t.key === key ? { ...t, pinned: !t.pinned } : t));
  }

  function setTitle(key: string, title: string): void {
    tabs = tabs.map((t) => (t.key === key ? { ...t, title } : t));
  }

  return {
    get tabs() { return tabs; },
    get activeKey() { return activeKey; },
    get keepAliveKeys() { return keepAliveKeys; },
    setActive(key: string) {
      if (tabs.some((t) => t.key === key)) activeKey = key;
    },
    open,
    close,
    closeOthers,
    closeRight,
    closeAll,
    togglePin,
    setTitle,
  };
}
