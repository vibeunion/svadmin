/**
 * 微应用沙箱与隔离工具。
 * 提供 Proxy 窗口/文档/定时器/存储/历史记录沙箱，以及非模块脚本的裸全局隔离执行器。
 */
export { scopeCss } from './micro-app-css';

export interface SandboxWindowOptions {
  baseWindow?: Window & typeof globalThis;
  baseDocument?: Document;
  initialProps?: Record<string, unknown>;
  readOnlyGlobals?: readonly string[];
  storagePrefix?: string;
  appName?: string;
  container?: HTMLElement | null;
}

export interface SandboxWindow extends Record<string | symbol, unknown> {
  readonly proxy: SandboxWindow;
  readonly window: SandboxWindow;
  readonly self: SandboxWindow;
  readonly globalThis: SandboxWindow;
  activate: () => void;
  deactivate: () => void;
  dispose: () => void;
  getModifiedKeys: () => Array<string | symbol>;
  addEventListener: (
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | AddEventListenerOptions,
  ) => void;
  removeEventListener: (
    type: string,
    listener: EventListenerOrEventListenerObject,
    options?: boolean | EventListenerOptions,
  ) => void;
}

function shouldBindFunctionName(name: string): boolean {
  return !name || /^[a-z]/.test(name);
}

function createMemoryStorage(): Storage {
  const store = new Map<string, string>();
  return {
    get length() {
      return store.size;
    },
    clear() {
      store.clear();
    },
    getItem(key: string) {
      return store.get(String(key)) ?? null;
    },
    key(index: number) {
      return Array.from(store.keys())[index] ?? null;
    },
    removeItem(key: string) {
      store.delete(String(key));
    },
    setItem(key: string, value: string) {
      store.set(String(key), String(value));
    },
  };
}

function createNamespacedStorage(baseStorage: Storage | undefined, prefix: string): Storage {
  if (!baseStorage) {
    return createMemoryStorage();
  }
  const ownKeys = (): string[] => {
    const keys: string[] = [];
    for (let i = 0; i < baseStorage.length; i += 1) {
      const k = baseStorage.key(i);
      if (k !== null && k.startsWith(prefix)) keys.push(k);
    }
    return keys;
  };
  return {
    get length() {
      return ownKeys().length;
    },
    clear() {
      for (const fullKey of ownKeys()) {
        baseStorage.removeItem(fullKey);
      }
    },
    getItem(key: string) {
      return baseStorage.getItem(`${prefix}${String(key)}`);
    },
    key(index: number) {
      const fullKey = ownKeys()[index];
      return fullKey !== undefined ? fullKey.slice(prefix.length) : null;
    },
    removeItem(key: string) {
      baseStorage.removeItem(`${prefix}${String(key)}`);
    },
    setItem(key: string, value: string) {
      baseStorage.setItem(`${prefix}${String(key)}`, String(value));
    },
  };
}

function removeDomNode(node: unknown): void {
  if (!node || typeof node !== 'object') return;
  const candidate = node as { remove?: () => void; parentNode?: { removeChild?: (child: unknown) => void } };
  if (typeof candidate.remove === 'function') {
    candidate.remove();
  } else if (candidate.parentNode && typeof candidate.parentNode.removeChild === 'function') {
    candidate.parentNode.removeChild(node);
  }
}

/** Create an isolated Proxy-based window sandbox that prevents global property, DOM, timer, storage, and listener leaks. */
export function createSandboxWindow(options: SandboxWindowOptions = {}): SandboxWindow {
  const baseWindow = (options.baseWindow
    ?? (typeof window !== 'undefined' ? window : globalThis)) as unknown as Record<string | symbol, unknown>;
  const baseDocument = (options.baseDocument
    ?? (baseWindow['document'] as Document | undefined)
    ?? (typeof document !== 'undefined' ? document : undefined)) as unknown as Record<string | symbol, unknown> | undefined;

  const updatedValues = new Map<string | symbol, unknown>();
  const deletedProps = new Set<string | symbol>();
  const readOnlySet = new Set<string | symbol>(options.readOnlyGlobals ?? []);
  const registeredListeners: Array<{
    type: string;
    listener: EventListenerOrEventListenerObject;
    options?: boolean | AddEventListenerOptions;
  }> = [];
  const docListeners: Array<{
    type: string;
    listener: EventListenerOrEventListenerObject;
    options?: boolean | AddEventListenerOptions;
  }> = [];
  const historyListeners: Array<() => void> = [];
  const mountedDomNodes = new Set<unknown>();
  const activeTimeouts = new Set<ReturnType<typeof setTimeout>>();
  const activeIntervals = new Set<ReturnType<typeof setInterval>>();
  const activeRafs = new Set<number>();
  let active = true;

  let originalTitle: string | undefined;
  let sandboxTitle: string | undefined;
  let hasModifiedTitle = false;
  let memoryCookieJar = '';

  const prefixBase = options.storagePrefix ?? (options.appName ? `svadmin_micro_app:${options.appName}:` : 'svadmin_micro_app:');
  const sandboxLocalStorage = createNamespacedStorage(
    baseWindow['localStorage'] as Storage | undefined,
    prefixBase,
  );
  const sandboxSessionStorage = createNamespacedStorage(
    baseWindow['sessionStorage'] as Storage | undefined,
    prefixBase,
  );

  if (options.initialProps) {
    for (const [k, v] of Object.entries(options.initialProps)) {
      updatedValues.set(k, v);
    }
  }

  const addSandboxedListener = (
    type: string,
    listener: EventListenerOrEventListenerObject,
    listenerOptions?: boolean | AddEventListenerOptions,
  ): void => {
    const addFn = baseWindow['addEventListener'];
    if (typeof addFn === 'function') {
      (addFn as (...args: unknown[]) => void).call(baseWindow, type, listener, listenerOptions);
      registeredListeners.push({
        type,
        listener,
        ...(listenerOptions !== undefined ? { options: listenerOptions } : {}),
      });
    }
  };

  const removeSandboxedListener = (
    type: string,
    listener: EventListenerOrEventListenerObject,
    listenerOptions?: boolean | EventListenerOptions,
  ): void => {
    const removeFn = baseWindow['removeEventListener'];
    if (typeof removeFn === 'function') {
      (removeFn as (...args: unknown[]) => void).call(baseWindow, type, listener, listenerOptions);
    }
    const idx = registeredListeners.findIndex(
      (entry) => entry.type === type && entry.listener === listener,
    );
    if (idx !== -1) registeredListeners.splice(idx, 1);
  };

  // 定时器代理：记录所有微应用定时器与动画帧，卸载时自动清理。
  const rawSetTimeout = (typeof baseWindow['setTimeout'] === 'function'
    ? (baseWindow['setTimeout'] as typeof setTimeout).bind(baseWindow)
    : globalThis.setTimeout);
  const rawClearTimeout = (typeof baseWindow['clearTimeout'] === 'function'
    ? (baseWindow['clearTimeout'] as typeof clearTimeout).bind(baseWindow)
    : globalThis.clearTimeout);
  const rawSetInterval = (typeof baseWindow['setInterval'] === 'function'
    ? (baseWindow['setInterval'] as typeof setInterval).bind(baseWindow)
    : globalThis.setInterval);
  const rawClearInterval = (typeof baseWindow['clearInterval'] === 'function'
    ? (baseWindow['clearInterval'] as typeof clearInterval).bind(baseWindow)
    : globalThis.clearInterval);
  const rawRaf = typeof baseWindow['requestAnimationFrame'] === 'function'
    ? (baseWindow['requestAnimationFrame'] as (cb: FrameRequestCallback) => number).bind(baseWindow)
    : (typeof globalThis.requestAnimationFrame === 'function' ? globalThis.requestAnimationFrame : undefined);
  const rawCancelRaf = typeof baseWindow['cancelAnimationFrame'] === 'function'
    ? (baseWindow['cancelAnimationFrame'] as (id: number) => void).bind(baseWindow)
    : (typeof globalThis.cancelAnimationFrame === 'function' ? globalThis.cancelAnimationFrame : undefined);

  const sandboxedSetTimeout = (handler: (...args: unknown[]) => void, delay?: number, ...args: unknown[]): ReturnType<typeof setTimeout> => {
    const id = rawSetTimeout(() => {
      activeTimeouts.delete(id);
      if (typeof handler === 'function') handler(...args);
    }, delay);
    activeTimeouts.add(id);
    return id;
  };
  const sandboxedClearTimeout = (id?: ReturnType<typeof setTimeout>): void => {
    if (id === undefined) return;
    activeTimeouts.delete(id);
    rawClearTimeout(id);
  };
  const sandboxedSetInterval = (handler: (...args: unknown[]) => void, delay?: number, ...args: unknown[]): ReturnType<typeof setInterval> => {
    const id = rawSetInterval(() => {
      if (typeof handler === 'function') handler(...args);
    }, delay);
    activeIntervals.add(id);
    return id;
  };
  const sandboxedClearInterval = (id?: ReturnType<typeof setInterval>): void => {
    if (id === undefined) return;
    activeIntervals.delete(id);
    rawClearInterval(id);
  };
  const sandboxedRaf = (callback: FrameRequestCallback): number => {
    if (!rawRaf) return 0;
    const id = rawRaf((time) => {
      activeRafs.delete(id);
      callback(time);
    });
    activeRafs.add(id);
    return id;
  };
  const sandboxedCancelRaf = (id: number): void => {
    activeRafs.delete(id);
    rawCancelRaf?.(id);
  };

  // 代理 document.head / document.body：记录微应用挂载的样式/脚本/节点，卸载时自动移除。
  const createElementContainerProxy = (rawEl: unknown): Record<string | symbol, unknown> | undefined => {
    const targetObj = (rawEl && typeof rawEl === 'object')
      ? (rawEl as Record<string | symbol, unknown>)
      : ({} as Record<string | symbol, unknown>);
    return new Proxy(targetObj, {
      get(target, prop) {
        if (prop === 'appendChild' || prop === 'insertBefore') {
          return (node: unknown, refNode?: unknown) => {
            mountedDomNodes.add(node);
            const fn = target[prop];
            if (typeof fn === 'function') {
              return prop === 'insertBefore'
                ? (fn as (n: unknown, r?: unknown) => unknown).call(target, node, refNode)
                : (fn as (n: unknown) => unknown).call(target, node);
            }
            return node;
          };
        }
        if (prop === 'append' || prop === 'prepend') {
          return (...nodes: unknown[]) => {
            for (const n of nodes) mountedDomNodes.add(n);
            const fn = target[prop];
            if (typeof fn === 'function') {
              return (fn as (...args: unknown[]) => unknown).apply(target, nodes);
            }
            return undefined;
          };
        }
        if (prop === 'removeChild') {
          return (node: unknown) => {
            mountedDomNodes.delete(node);
            const fn = target['removeChild'];
            if (typeof fn === 'function') {
              return (fn as (n: unknown) => unknown).call(target, node);
            }
            return node;
          };
        }
        const val = target[prop];
        return typeof val === 'function' ? val.bind(target) : val;
      },
    });
  };

  const sandboxHead = baseDocument ? createElementContainerProxy(baseDocument['head']) : undefined;
  const sandboxBody = baseDocument ? createElementContainerProxy(baseDocument['body']) : undefined;

  const sandboxDocument = baseDocument
    ? new Proxy(baseDocument, {
        get(target, prop) {
          if (prop === 'head') return sandboxHead;
          if (prop === 'body') return sandboxBody;
          if (prop === 'title') {
            return active && hasModifiedTitle ? (sandboxTitle ?? '') : (target['title'] ?? '');
          }
          if (prop === 'cookie') {
            return 'cookie' in target ? target['cookie'] : memoryCookieJar;
          }
          if (prop === 'addEventListener') {
            return (
              type: string,
              listener: EventListenerOrEventListenerObject,
              listenerOptions?: boolean | AddEventListenerOptions,
            ) => {
              const fn = target['addEventListener'];
              if (typeof fn === 'function') {
                (fn as (...args: unknown[]) => void).call(target, type, listener, listenerOptions);
                docListeners.push({
                  type,
                  listener,
                  ...(listenerOptions !== undefined ? { options: listenerOptions } : {}),
                });
              }
            };
          }
          if (prop === 'removeEventListener') {
            return (
              type: string,
              listener: EventListenerOrEventListenerObject,
              listenerOptions?: boolean | EventListenerOptions,
            ) => {
              const fn = target['removeEventListener'];
              if (typeof fn === 'function') {
                (fn as (...args: unknown[]) => void).call(target, type, listener, listenerOptions);
              }
              const idx = docListeners.findIndex((e) => e.type === type && e.listener === listener);
              if (idx !== -1) docListeners.splice(idx, 1);
            };
          }
          const val = target[prop];
          return typeof val === 'function' ? val.bind(target) : val;
        },
        set(target, prop, value) {
          if (!active) return true;
          if (prop === 'title') {
            if (!hasModifiedTitle) {
              originalTitle = typeof target['title'] === 'string' ? target['title'] : '';
              hasModifiedTitle = true;
            }
            sandboxTitle = String(value);
            target['title'] = sandboxTitle;
            return true;
          }
          if (prop === 'cookie') {
            if ('cookie' in target) {
              target['cookie'] = value;
            } else {
              memoryCookieJar = String(value);
            }
            return true;
          }
          target[prop] = value;
          return true;
        },
      })
    : undefined;

  const baseHistory = baseWindow['history'] as Record<string | symbol, unknown> | undefined;
  const sandboxHistory = baseHistory
    ? new Proxy(baseHistory, {
        get(target, prop) {
          if (prop === 'listen') {
            return (listener: (ev: Event) => void) => {
              const popHandler: EventListener = (ev) => listener(ev);
              addSandboxedListener('popstate', popHandler);
              const unlisten = () => removeSandboxedListener('popstate', popHandler);
              historyListeners.push(unlisten);
              return unlisten;
            };
          }
          const val = target[prop];
          return typeof val === 'function' ? val.bind(target) : val;
        },
      })
    : undefined;

  const restoreTitleIfNeeded = () => {
    if (hasModifiedTitle && baseDocument && originalTitle !== undefined) {
      baseDocument['title'] = originalTitle;
    }
  };

  const dispose = (): void => {
    const removeFn = baseWindow['removeEventListener'];
    if (typeof removeFn === 'function') {
      for (const entry of [...registeredListeners]) {
        (removeFn as (...args: unknown[]) => void).call(baseWindow, entry.type, entry.listener, entry.options);
      }
    }
    registeredListeners.length = 0;

    if (baseDocument && typeof baseDocument['removeEventListener'] === 'function') {
      const removeDocFn = baseDocument['removeEventListener'] as (...args: unknown[]) => void;
      for (const entry of [...docListeners]) {
        removeDocFn.call(baseDocument, entry.type, entry.listener, entry.options);
      }
    }
    docListeners.length = 0;

    for (const unlisten of [...historyListeners]) {
      unlisten();
    }
    historyListeners.length = 0;

    for (const id of [...activeTimeouts]) rawClearTimeout(id);
    activeTimeouts.clear();
    for (const id of [...activeIntervals]) rawClearInterval(id);
    activeIntervals.clear();
    for (const id of [...activeRafs]) rawCancelRaf?.(id);
    activeRafs.clear();

    for (const node of [...mountedDomNodes]) {
      removeDomNode(node);
    }
    mountedDomNodes.clear();

    restoreTitleIfNeeded();
    hasModifiedTitle = false;
    sandboxTitle = undefined;
    originalTitle = undefined;

    updatedValues.clear();
    deletedProps.clear();
    active = false;
  };

  const target: Record<string | symbol, unknown> = {};
  const proxyRef: SandboxWindow = new Proxy(target, {
    get(_target, prop) {
      if (prop === 'proxy' || prop === 'window' || prop === 'self' || prop === 'globalThis') {
        return proxyRef;
      }
      if (prop === 'activate') {
        return () => {
          active = true;
          if (hasModifiedTitle && baseDocument && sandboxTitle !== undefined) {
            baseDocument['title'] = sandboxTitle;
          }
        };
      }
      if (prop === 'deactivate') {
        return () => {
          active = false;
          restoreTitleIfNeeded();
        };
      }
      if (prop === 'dispose') return dispose;
      if (prop === 'getModifiedKeys') return () => Array.from(updatedValues.keys());
      if (prop === 'addEventListener') return addSandboxedListener;
      if (prop === 'removeEventListener') return removeSandboxedListener;
      if (prop === 'setTimeout') return sandboxedSetTimeout;
      if (prop === 'clearTimeout') return sandboxedClearTimeout;
      if (prop === 'setInterval') return sandboxedSetInterval;
      if (prop === 'clearInterval') return sandboxedClearInterval;
      if (prop === 'requestAnimationFrame') return sandboxedRaf;
      if (prop === 'cancelAnimationFrame') return sandboxedCancelRaf;
      if (prop === 'localStorage') return sandboxLocalStorage;
      if (prop === 'sessionStorage') return sandboxSessionStorage;
      if (prop === 'document' && sandboxDocument) return sandboxDocument;
      if (prop === 'history' && sandboxHistory) return sandboxHistory;

      if (active) {
        if (updatedValues.has(prop)) return updatedValues.get(prop);
        if (deletedProps.has(prop)) return undefined;
      }

      const value = baseWindow[prop];
      if (typeof value === 'function' && shouldBindFunctionName(value.name)) {
        return value.bind(baseWindow);
      }
      return value;
    },
    set(_target, prop, value) {
      if (!active) return true;
      if (readOnlySet.has(prop)) return false;
      deletedProps.delete(prop);
      updatedValues.set(prop, value);
      return true;
    },
    has(_target, prop) {
      if (
        prop === 'proxy'
        || prop === 'window'
        || prop === 'self'
        || prop === 'globalThis'
        || prop === 'localStorage'
        || prop === 'sessionStorage'
        || prop === 'setTimeout'
        || prop === 'clearTimeout'
        || prop === 'setInterval'
        || prop === 'clearInterval'
        || prop === 'requestAnimationFrame'
        || prop === 'cancelAnimationFrame'
      ) {
        return true;
      }
      if (prop === 'document' && sandboxDocument) return true;
      if (prop === 'history' && sandboxHistory) return true;
      if (active) {
        if (updatedValues.has(prop)) return true;
        if (deletedProps.has(prop)) return false;
      }
      return prop in baseWindow;
    },
    deleteProperty(_target, prop) {
      if (!active) return true;
      if (readOnlySet.has(prop)) return false;
      updatedValues.delete(prop);
      deletedProps.add(prop);
      return true;
    },
    ownKeys() {
      const keys = new Set<string | symbol>(Reflect.ownKeys(baseWindow));
      if (active) {
        for (const k of updatedValues.keys()) keys.add(k);
        for (const k of deletedProps) keys.delete(k);
      }
      return Array.from(keys);
    },
    getOwnPropertyDescriptor(_target, prop) {
      if (active && updatedValues.has(prop)) {
        return {
          configurable: true,
          enumerable: true,
          writable: true,
          value: updatedValues.get(prop),
        };
      }
      if (active && deletedProps.has(prop)) return undefined;
      const desc = Object.getOwnPropertyDescriptor(baseWindow, prop);
      if (desc && !desc.configurable) {
        return { ...desc, configurable: true };
      }
      return desc;
    },
  }) as SandboxWindow;

  return proxyRef;
}

const RESERVED_SCOPE_PARAMS = new Set<string | symbol>([
  '__svadminSandboxScope__',
  'module',
  'exports',
  'arguments',
  'eval',
]);

/**
 * 为非模块微应用脚本构造裸全局词法绑定代理（`with (__svadminSandboxScope__)`），
 * 确保 `foo = 1`、`document`、`setTimeout` 等裸标识符访问均路由至沙箱而不泄漏到宿主 `globalThis`。
 */
export function executeScriptInSandbox(
  code: string,
  sandbox: Record<string | symbol, unknown>,
  moduleObj: { exports: Record<string, unknown> },
): unknown {
  const hostGlobal = globalThis as unknown as Record<string | symbol, unknown>;
  const scopeProxy = new Proxy<Record<string | symbol, unknown>>({}, {
    has(_target, prop) {
      if (prop === Symbol.unscopables || RESERVED_SCOPE_PARAMS.has(prop)) return false;
      return true;
    },
    get(_target, prop) {
      if (prop === Symbol.unscopables) return undefined;
      if (prop === 'window' || prop === 'self' || prop === 'globalThis') return sandbox;
      if (prop in sandbox) {
        return sandbox[prop];
      }
      return hostGlobal[prop];
    },
    set(_target, prop, value) {
      sandbox[prop] = value;
      return true;
    },
    deleteProperty(_target, prop) {
      return Reflect.deleteProperty(sandbox, prop);
    },
  });

  const wrappedCode = `with (__svadminSandboxScope__) {\n${code}\n}`;
  const runner = new Function('__svadminSandboxScope__', 'module', 'exports', wrappedCode) as (
    scope: Record<string | symbol, unknown>,
    mod: { exports: Record<string, unknown> },
    exp: Record<string, unknown>,
  ) => unknown;
  return runner.call(sandbox, scopeProxy, moduleObj, moduleObj.exports);
}
