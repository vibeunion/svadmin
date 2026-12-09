import {
  createSandboxWindow,
  loadRemoteEntry,
  mountRemoteMicroApp,
  scopeCss,
  type MountedRemoteMicroApp,
  type MountRemoteMicroAppOptions,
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

/** Create an isolated micro-app runtime managing lifecycle states and error boundaries. */
export function createMicroAppRuntime(): MicroAppRuntime {
  const definitions = new Map<string, MicroAppDefinition>();
  const instances = new Map<string, MicroAppInstance>();
  const remoteHandles = new Map<string, MountedRemoteMicroApp>();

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
        if (def.remote) {
          const prevHandle = remoteHandles.get(name);
          if (prevHandle) {
            await prevHandle.unmount();
            remoteHandles.delete(name);
          }
          const remoteOpts = typeof def.remote === 'object' ? def.remote : {};
          const handle = await mountRemoteMicroApp(def.entry, {
            ...remoteOpts,
            name: def.name,
            container,
            props: ctx.props,
            route: ctx.route,
          });
          remoteHandles.set(name, handle);
          inst.bootstrapped = true;
        } else {
          if (!inst.bootstrapped && def.bootstrap) {
            await def.bootstrap(ctx);
            inst.bootstrapped = true;
          }
          if (def.mount) await def.mount(ctx);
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
        const handle = remoteHandles.get(name);
        if (handle) {
          remoteHandles.delete(name);
          await handle.unmount();
        }
        if (def.unmount) await def.unmount(toContext(inst));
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
    reset() {
      for (const handle of remoteHandles.values()) {
        void handle.unmount();
      }
      remoteHandles.clear();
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
export const resetMicroApps = (): void => defaultRuntime.reset();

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
