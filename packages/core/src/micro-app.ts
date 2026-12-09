import {
  createSandboxWindow,
  loadRemoteEntry,
  mountRemoteMicroApp,
  scopeCss,
  type LoadRemoteEntryOptions,
  type MountedRemoteMicroApp,
  type MountRemoteMicroAppOptions,
  type RemoteEntryAssets,
} from './micro-app-loader';

export {
  createSandboxWindow,
  loadRemoteEntry,
  mountRemoteMicroApp,
  scopeCss,
};
export type {
  LoadRemoteEntryOptions,
  MountedRemoteMicroApp,
  MountRemoteMicroAppOptions,
  RemoteEntryAssets,
  RemoteEntryLink,
  RemoteEntryScript,
  RemoteEntryStyle,
  RemoteMicroAppLifecycleContext,
  RemoteMicroAppLifecycles,
  SandboxWindow,
  SandboxWindowOptions,
} from './micro-app-loader';

export type MicroAppGlobalHook = (ctx: MicroAppLifecycleContext) => void | Promise<void>;

export interface MicroAppGlobalLifecycleHooks {
  beforeLoad?: MicroAppGlobalHook | readonly MicroAppGlobalHook[];
  beforeMount?: MicroAppGlobalHook | readonly MicroAppGlobalHook[];
  afterMount?: MicroAppGlobalHook | readonly MicroAppGlobalHook[];
  beforeUnmount?: MicroAppGlobalHook | readonly MicroAppGlobalHook[];
  afterUnmount?: MicroAppGlobalHook | readonly MicroAppGlobalHook[];
}

export type PrefetchAppTarget =
  | string
  | {
      readonly name: string;
      readonly entry: string;
      readonly remote?: MicroAppDefinition['remote'];
    };

export interface PrefetchAppsOptions extends Omit<LoadRemoteEntryOptions, 'container'> {
  concurrency?: number;
}

export type MicroAppLifecycleStatus =
  | 'idle'
  | 'loading'
  | 'mounted'
  | 'error'
  | 'unmounted';

export interface MicroAppLifecycleContext {
  readonly name: string;
  readonly container: HTMLElement | null;
  readonly props: Record<string, unknown>;
  readonly route: string;
}

export interface MicroAppDefinition {
  readonly name: string;
  readonly entry: string;
  readonly activeRule: string | RegExp | ((pathname: string) => boolean);
  readonly defaultProps?: Record<string, unknown>;
  readonly remote?: boolean | Omit<MountRemoteMicroAppOptions, 'container' | 'name' | 'props'>;
  readonly bootstrap?: (ctx: MicroAppLifecycleContext) => void | Promise<void>;
  readonly mount?: (ctx: MicroAppLifecycleContext) => void | Promise<void>;
  readonly unmount?: (ctx: MicroAppLifecycleContext) => void | Promise<void>;
  readonly update?: (ctx: MicroAppLifecycleContext) => void | Promise<void>;
  readonly onRouteSync?: (route: string, ctx: MicroAppLifecycleContext) => void | Promise<void>;
}

export interface MicroAppInstance {
  readonly name: string;
  readonly entry: string;
  status: MicroAppLifecycleStatus;
  bootstrapped: boolean;
  container: HTMLElement | null;
  props: Record<string, unknown>;
  route: string;
  lastError: Error | null;
}

export interface MicroAppRuntime {
  register(app: MicroAppDefinition): MicroAppInstance;
  unregister(name: string): boolean;
  getAll(): MicroAppInstance[];
  get(name: string): MicroAppInstance | undefined;
  match(pathname: string): MicroAppInstance | undefined;
  mount(name: string, container: HTMLElement | null, props?: Record<string, unknown>): Promise<MicroAppInstance>;
  unmount(name: string): Promise<MicroAppInstance | undefined>;
  updateProps(name: string, props: Record<string, unknown>): Promise<MicroAppInstance | undefined>;
  syncRoute(name: string, route: string): Promise<MicroAppInstance | undefined>;
  registerLifeCycles(hooks: MicroAppGlobalLifecycleHooks): () => void;
  clearLifeCycles(): void;
  prefetchApps(apps?: readonly PrefetchAppTarget[], options?: PrefetchAppsOptions): Promise<Map<string, RemoteEntryAssets>>;
  reset(): void;
}

function matchesRule(
  rule: MicroAppDefinition['activeRule'],
  pathname: string,
): boolean {
  if (typeof rule === 'string') {
    const normalized = rule.length > 1 && rule.endsWith('/') ? rule.slice(0, -1) : rule;
    if (normalized === '/') return pathname === '/' || pathname.startsWith('/?') || pathname.startsWith('/#');
    return (
      pathname === normalized
      || pathname === `${normalized}/`
      || pathname.startsWith(`${normalized}/`)
      || pathname.startsWith(`${normalized}?`)
      || pathname.startsWith(`${normalized}#`)
    );
  }
  if (rule instanceof RegExp) return rule.test(pathname);
  return rule(pathname);
}

function normalizeHookList(
  input: MicroAppGlobalHook | readonly MicroAppGlobalHook[] | undefined,
): MicroAppGlobalHook[] {
  if (!input) return [];
  return typeof input === 'function' ? [input] : [...input];
}

/** Create an isolated micro-app runtime managing lifecycle states, global hooks, prefetching, and error boundaries. */
export function createMicroAppRuntime(initialGlobalHooks?: MicroAppGlobalLifecycleHooks): MicroAppRuntime {
  const definitions = new Map<string, MicroAppDefinition>();
  const instances = new Map<string, MicroAppInstance>();
  const remoteHandles = new Map<string, MountedRemoteMicroApp>();
  const prefetchedEntries = new Map<string, RemoteEntryAssets>();
  const globalHooks: {
    beforeLoad: Set<MicroAppGlobalHook>;
    beforeMount: Set<MicroAppGlobalHook>;
    afterMount: Set<MicroAppGlobalHook>;
    beforeUnmount: Set<MicroAppGlobalHook>;
    afterUnmount: Set<MicroAppGlobalHook>;
  } = {
    beforeLoad: new Set(normalizeHookList(initialGlobalHooks?.beforeLoad)),
    beforeMount: new Set(normalizeHookList(initialGlobalHooks?.beforeMount)),
    afterMount: new Set(normalizeHookList(initialGlobalHooks?.afterMount)),
    beforeUnmount: new Set(normalizeHookList(initialGlobalHooks?.beforeUnmount)),
    afterUnmount: new Set(normalizeHookList(initialGlobalHooks?.afterUnmount)),
  };

  async function runGlobalHooks(
    stage: keyof typeof globalHooks,
    ctx: MicroAppLifecycleContext,
  ): Promise<void> {
    for (const hook of [...globalHooks[stage]]) {
      await hook(ctx);
    }
  }

  function toContext(inst: MicroAppInstance): MicroAppLifecycleContext {
    return {
      name: inst.name,
      container: inst.container,
      props: { ...inst.props },
      route: inst.route,
    };
  }

  return {
    register(app) {
      definitions.set(app.name, app);
      const instance: MicroAppInstance = {
        name: app.name,
        entry: app.entry,
        status: 'idle',
        bootstrapped: false,
        container: null,
        props: { ...(app.defaultProps ?? {}) },
        route: '/',
        lastError: null,
      };
      instances.set(app.name, instance);
      return instance;
    },
    unregister(name) {
      definitions.delete(name);
      return instances.delete(name);
    },
    getAll() {
      return Array.from(instances.values());
    },
    get(name) {
      return instances.get(name);
    },
    match(pathname) {
      for (const [name, def] of definitions) {
        if (matchesRule(def.activeRule, pathname)) {
          return instances.get(name);
        }
      }
      return undefined;
    },
    async mount(name, container, props = {}) {
      const def = definitions.get(name);
      const inst = instances.get(name);
      if (!def || !inst) throw new Error(`Micro-app "${name}" is not registered.`);
      inst.status = 'loading';
      inst.container = container;
      inst.props = { ...(def.defaultProps ?? {}), ...props };
      inst.lastError = null;
      try {
        const ctx = toContext(inst);
        await runGlobalHooks('beforeLoad', ctx);
        if (def.remote) {
          const prevHandle = remoteHandles.get(name);
          if (prevHandle) {
            await prevHandle.unmount();
            remoteHandles.delete(name);
          }
          const remoteOpts = typeof def.remote === 'object' ? def.remote : {};
          const prefetchedAssets = prefetchedEntries.get(def.entry);
          const handle = await mountRemoteMicroApp(def.entry, {
            ...remoteOpts,
            name: def.name,
            container,
            props: ctx.props,
            route: ctx.route,
            ...(prefetchedAssets ? { prefetchedAssets } : {}),
            hooks: {
              beforeMount: (hookCtx) => runGlobalHooks('beforeMount', hookCtx),
              afterMount: (hookCtx) => runGlobalHooks('afterMount', hookCtx),
              beforeUnmount: (hookCtx) => runGlobalHooks('beforeUnmount', hookCtx),
              afterUnmount: (hookCtx) => runGlobalHooks('afterUnmount', hookCtx),
            },
          });
          remoteHandles.set(name, handle);
          inst.bootstrapped = true;
        } else {
          if (!inst.bootstrapped && def.bootstrap) {
            await def.bootstrap(ctx);
            inst.bootstrapped = true;
          }
          await runGlobalHooks('beforeMount', ctx);
          if (def.mount) await def.mount(ctx);
          await runGlobalHooks('afterMount', ctx);
        }
        inst.status = 'mounted';
      } catch (err) {
        inst.status = 'error';
        inst.lastError = err instanceof Error ? err : new Error(String(err));
      }
      return inst;
    },
    async unmount(name) {
      const def = definitions.get(name);
      const inst = instances.get(name);
      if (!def || !inst) return undefined;
      try {
        const ctx = toContext(inst);
        const handle = remoteHandles.get(name);
        if (handle) {
          remoteHandles.delete(name);
          await handle.unmount();
          if (def.unmount) await def.unmount(ctx);
        } else {
          await runGlobalHooks('beforeUnmount', ctx);
          if (def.unmount) await def.unmount(ctx);
          await runGlobalHooks('afterUnmount', ctx);
        }
        inst.status = 'unmounted';
        inst.container = null;
      } catch (err) {
        inst.status = 'error';
        inst.lastError = err instanceof Error ? err : new Error(String(err));
      }
      return inst;
    },
    async updateProps(name, props) {
      const def = definitions.get(name);
      const inst = instances.get(name);
      if (!def || !inst) return undefined;
      inst.props = { ...inst.props, ...props };
      if (inst.status === 'mounted') {
        try {
          const handle = remoteHandles.get(name);
          if (handle) await handle.update(inst.props);
          if (def.update) await def.update(toContext(inst));
        } catch (err) {
          inst.status = 'error';
          inst.lastError = err instanceof Error ? err : new Error(String(err));
        }
      }
      return inst;
    },
    async syncRoute(name, route) {
      const def = definitions.get(name);
      const inst = instances.get(name);
      if (!def || !inst) return undefined;
      inst.route = route;
      if (def.onRouteSync) {
        try {
          await def.onRouteSync(route, toContext(inst));
        } catch (err) {
          inst.status = 'error';
          inst.lastError = err instanceof Error ? err : new Error(String(err));
        }
      }
      return inst;
    },
    registerLifeCycles(hooks) {
      const added: Array<{ stage: keyof typeof globalHooks; fn: MicroAppGlobalHook }> = [];
      const stages: Array<keyof typeof globalHooks> = [
        'beforeLoad',
        'beforeMount',
        'afterMount',
        'beforeUnmount',
        'afterUnmount',
      ];
      for (const stage of stages) {
        for (const fn of normalizeHookList(hooks[stage])) {
          globalHooks[stage].add(fn);
          added.push({ stage, fn });
        }
      }
      return () => {
        for (const entry of added) {
          globalHooks[entry.stage].delete(entry.fn);
        }
      };
    },
    clearLifeCycles() {
      globalHooks.beforeLoad.clear();
      globalHooks.beforeMount.clear();
      globalHooks.afterMount.clear();
      globalHooks.beforeUnmount.clear();
      globalHooks.afterUnmount.clear();
    },
    async prefetchApps(apps, options = {}) {
      const targets: Array<{ name: string; entry: string; remote?: MicroAppDefinition['remote'] }> = [];
      if (!apps) {
        for (const def of definitions.values()) {
          if (def.remote !== false) {
            targets.push({ name: def.name, entry: def.entry, remote: def.remote });
          }
        }
      } else {
        for (const item of apps) {
          if (typeof item === 'string') {
            const def = definitions.get(item);
            if (def) targets.push({ name: def.name, entry: def.entry, remote: def.remote });
          } else {
            targets.push(item);
          }
        }
      }

      const results = new Map<string, RemoteEntryAssets>();
      const concurrency = Math.max(1, options.concurrency ?? 3);
      let cursor = 0;

      const worker = async () => {
        while (cursor < targets.length) {
          const target = targets[cursor++];
          if (!target) continue;
          const remoteOpts = typeof target.remote === 'object' ? target.remote : {};
          const scopeSelector = options.scopeSelector
            ?? remoteOpts.scopeSelector
            ?? `[data-svadmin-micro-app-host="${target.name.replaceAll('"', '')}"]`;
          const assets = await loadRemoteEntry(target.entry, {
            ...remoteOpts,
            ...options,
            scopeSelector,
          });
          prefetchedEntries.set(target.entry, assets);
          results.set(target.name, assets);
        }
      };

      await Promise.all(
        Array.from({ length: Math.min(concurrency, targets.length) }, () => worker()),
      );
      return results;
    },
    reset() {
      for (const handle of remoteHandles.values()) {
        void handle.unmount();
      }
      remoteHandles.clear();
      prefetchedEntries.clear();
      globalHooks.beforeLoad.clear();
      globalHooks.beforeMount.clear();
      globalHooks.afterMount.clear();
      globalHooks.beforeUnmount.clear();
      globalHooks.afterUnmount.clear();
      definitions.clear();
      instances.clear();
    },
  };
}

const defaultRuntime = createMicroAppRuntime();

export const registerMicroApp = (app: MicroAppDefinition): MicroAppInstance => defaultRuntime.register(app);
export const unregisterMicroApp = (name: string): boolean => defaultRuntime.unregister(name);
export const getMicroApps = (): MicroAppInstance[] => defaultRuntime.getAll();
export const matchMicroApp = (pathname: string): MicroAppInstance | undefined => defaultRuntime.match(pathname);
export const mountMicroApp = (
  name: string,
  container: HTMLElement | null,
  props?: Record<string, unknown>,
): Promise<MicroAppInstance> => defaultRuntime.mount(name, container, props);
export const unmountMicroApp = (name: string): Promise<MicroAppInstance | undefined> => defaultRuntime.unmount(name);
export const updateMicroAppProps = (
  name: string,
  props: Record<string, unknown>,
): Promise<MicroAppInstance | undefined> => defaultRuntime.updateProps(name, props);
export const syncMicroAppRoute = (name: string, route: string): Promise<MicroAppInstance | undefined> =>
  defaultRuntime.syncRoute(name, route);
export const registerMicroAppLifeCycles = (hooks: MicroAppGlobalLifecycleHooks): () => void =>
  defaultRuntime.registerLifeCycles(hooks);
export const clearMicroAppLifeCycles = (): void => defaultRuntime.clearLifeCycles();
export const prefetchApps = (
  apps?: readonly PrefetchAppTarget[],
  options?: PrefetchAppsOptions,
): Promise<Map<string, RemoteEntryAssets>> => defaultRuntime.prefetchApps(apps, options);
export const resetMicroApps = (): void => defaultRuntime.reset();

export type MicroAppGlobalState = Record<string, unknown>;
export type OnGlobalStateChangeCallback = (
  state: MicroAppGlobalState,
  prevState: MicroAppGlobalState,
) => void;

export interface MicroAppGlobalStateActions {
  onGlobalStateChange: (callback: OnGlobalStateChangeCallback, fireImmediately?: boolean) => () => void;
  setGlobalState: (state: Partial<MicroAppGlobalState>) => boolean;
  offGlobalStateChange: (callback?: OnGlobalStateChangeCallback) => boolean;
  getGlobalState: () => MicroAppGlobalState;
}

function cloneGlobalState(state: MicroAppGlobalState): MicroAppGlobalState {
  try {
    return structuredClone(state);
  } catch {
    return { ...state };
  }
}

/**
 * 创建/初始化微应用跨应用响应式全局状态总线（兼容 Qiankun `initGlobalState` API）。
 */
export function initGlobalState(initialState: MicroAppGlobalState = {}): MicroAppGlobalStateActions {
  let state: MicroAppGlobalState = cloneGlobalState(initialState);
  let prevState: MicroAppGlobalState = cloneGlobalState(initialState);
  const listeners = new Set<OnGlobalStateChangeCallback>();

  const onGlobalStateChange = (
    callback: OnGlobalStateChangeCallback,
    fireImmediately = false,
  ): (() => void) => {
    listeners.add(callback);
    if (fireImmediately) {
      callback(cloneGlobalState(state), cloneGlobalState(prevState));
    }
    return () => {
      listeners.delete(callback);
    };
  };

  const setGlobalState = (nextPartial: Partial<MicroAppGlobalState>): boolean => {
    if (!nextPartial || typeof nextPartial !== 'object') return false;
    let changed = false;
    const nextState: MicroAppGlobalState = { ...state };
    for (const [key, val] of Object.entries(nextPartial)) {
      if (!Object.is(state[key], val)) {
        changed = true;
      }
      nextState[key] = val;
    }
    if (!changed) return false;

    const snapshotPrev = cloneGlobalState(state);
    prevState = snapshotPrev;
    state = cloneGlobalState(nextState);
    const snapshotNext = cloneGlobalState(state);

    for (const listener of [...listeners]) {
      listener(cloneGlobalState(snapshotNext), cloneGlobalState(snapshotPrev));
    }
    return true;
  };

  const offGlobalStateChange = (callback?: OnGlobalStateChangeCallback): boolean => {
    if (callback) {
      return listeners.delete(callback);
    }
    const hadListeners = listeners.size > 0;
    listeners.clear();
    return hadListeners;
  };

  const getGlobalState = (): MicroAppGlobalState => cloneGlobalState(state);

  return {
    onGlobalStateChange,
    setGlobalState,
    offGlobalStateChange,
    getGlobalState,
  };
}

export interface MicroAppBridgeMessage<TPayload = unknown> {
  channel: string;
  type: string;
  payload?: TPayload;
}

export interface MicroAppBridgeOptions {
  channel?: string;
  targetOrigin?: string;
  allowedOrigins?: readonly string[];
  targetWindow?: Pick<Window, 'postMessage'>;
  listenWindow?: Pick<Window, 'addEventListener' | 'removeEventListener'>;
}

export interface MicroAppBridge {
  send: <TPayload = unknown>(type: string, payload?: TPayload) => void;
  subscribe: <TPayload = unknown>(handler: (msg: MicroAppBridgeMessage<TPayload>) => void) => () => void;
}

/** 创建基于 postMessage 的宿主与微应用通信桥（自动校验消息通道与来源）。 */
export function createMicroAppBridge(options: MicroAppBridgeOptions = {}): MicroAppBridge {
  const channel = options.channel ?? 'svadmin-micro-app';
  const targetOrigin = options.targetOrigin ?? '*';
  const allowedSet = options.allowedOrigins ? new Set(options.allowedOrigins) : null;

  function send<TPayload = unknown>(type: string, payload?: TPayload): void {
    const target = options.targetWindow ?? (typeof window !== 'undefined' ? window : undefined);
    if (!target) return;
    target.postMessage({ channel, type, payload }, targetOrigin);
  }

  function subscribe<TPayload = unknown>(handler: (msg: MicroAppBridgeMessage<TPayload>) => void): () => void {
    const listenerHost = options.listenWindow ?? (typeof window !== 'undefined' ? window : undefined);
    if (!listenerHost) return () => {};
    const onMessage = (event: MessageEvent) => {
      if (allowedSet && !allowedSet.has(event.origin)) return;
      const data = event.data as Partial<MicroAppBridgeMessage<TPayload>> | null;
      if (!data || typeof data !== 'object' || data.channel !== channel || typeof data.type !== 'string') return;
      handler({ channel, type: data.type, ...(data.payload !== undefined ? { payload: data.payload } : {}) });
    };
    listenerHost.addEventListener('message', onMessage as EventListener);
    return () => {
      listenerHost.removeEventListener('message', onMessage as EventListener);
    };
  }

  return { send, subscribe };
}
