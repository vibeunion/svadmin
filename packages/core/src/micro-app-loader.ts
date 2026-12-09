import { combineAbortSignals, createAbortError } from './request-helpers';

export interface LoadRemoteEntryOptions {
  fetchImpl?: typeof fetch;
  signal?: AbortSignal;
  timeoutMs?: number;
  scopeSelector?: string;
  container?: HTMLElement | null;
}

export interface RemoteEntryScript {
  src?: string;
  code?: string;
  type?: string;
  async?: boolean;
  defer?: boolean;
  isModule: boolean;
  entry?: boolean;
}

export interface RemoteEntryStyle {
  href?: string;
  code?: string;
  scopedCode?: string;
}

export interface RemoteEntryLink {
  rel: string;
  href: string;
}

export interface RemoteEntryAssets {
  url: string;
  kind: 'html' | 'esm';
  template: string;
  scripts: RemoteEntryScript[];
  styles: RemoteEntryStyle[];
  links: RemoteEntryLink[];
  unmountStyles: () => void;
}

function isUnsafeAssetUrl(rawUrl: string): boolean {
  const normalized = rawUrl.trim().toLowerCase();
  return (
    normalized.startsWith('javascript:')
    || normalized.startsWith('vbscript:')
    || normalized.startsWith('data:text/html')
  );
}

function resolveAssetUrl(rawUrl: string, baseUrl: string): string {
  const trimmed = rawUrl.trim();
  if (!trimmed) return trimmed;
  try {
    return new URL(trimmed, baseUrl).href;
  } catch {
    if (trimmed.startsWith('http://') || trimmed.startsWith('https://') || trimmed.startsWith('/')) {
      return trimmed;
    }
    const baseDir = baseUrl.replace(/\/[^/?#]*(?:[?#].*)?$/, '/');
    return `${baseDir}${trimmed.replace(/^\.\//, '')}`;
  }
}

function parseTagAttributes(attrSource: string): Record<string, string | boolean> {
  const attrs: Record<string, string | boolean> = {};
  const attrRegex = /([a-zA-Z_:][\w:.-]*)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g;
  for (const match of attrSource.matchAll(attrRegex)) {
    const name = match[1]?.toLowerCase();
    if (!name) continue;
    const value = match[2] ?? match[3] ?? match[4];
    attrs[name] = value === undefined ? true : value;
  }
  return attrs;
}

function splitTopLevelSelectors(selectorList: string): string[] {
  const parts: string[] = [];
  let current = '';
  let parenDepth = 0;
  let bracketDepth = 0;

  for (let i = 0; i < selectorList.length; i += 1) {
    const ch = selectorList[i] ?? '';
    if (ch === '(') parenDepth += 1;
    else if (ch === ')') parenDepth = Math.max(0, parenDepth - 1);
    else if (ch === '[') bracketDepth += 1;
    else if (ch === ']') bracketDepth = Math.max(0, bracketDepth - 1);

    if (ch === ',' && parenDepth === 0 && bracketDepth === 0) {
      if (current.trim()) parts.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  if (current.trim()) parts.push(current.trim());
  return parts;
}

function scopeSingleSelector(selector: string, scopeSelector: string): string {
  const trimmed = selector.trim();
  if (!trimmed) return trimmed;
  if (trimmed === scopeSelector || trimmed.startsWith(`${scopeSelector} `) || trimmed.startsWith(`${scopeSelector}.`) || trimmed.startsWith(`${scopeSelector}:`) || trimmed.startsWith(`${scopeSelector}>`)) {
    return trimmed;
  }
  const rootReplaced = trimmed.replace(/^(?::root|html|body)(?=$|[\s.:#>+~[])/i, scopeSelector);
  if (rootReplaced !== trimmed) {
    return rootReplaced;
  }
  return `${scopeSelector} ${trimmed}`;
}

/** Rewrite CSS selectors so rules are scoped beneath `scopeSelector`. */
export function scopeCss(css: string, scopeSelector: string): string {
  const scope = scopeSelector.trim();
  if (!scope || !css.trim()) return css;

  const cleaned = css.replace(/\/\*[\s\S]*?\*\//g, '');
  let out = '';
  let cursor = 0;
  const len = cleaned.length;

  while (cursor < len) {
    while (cursor < len && /\s/.test(cleaned[cursor] ?? '')) {
      out += cleaned[cursor];
      cursor += 1;
    }
    if (cursor >= len) break;

    const openBrace = cleaned.indexOf('{', cursor);
    const semi = cleaned.indexOf(';', cursor);

    if (semi !== -1 && (openBrace === -1 || semi < openBrace)) {
      out += cleaned.slice(cursor, semi + 1);
      cursor = semi + 1;
      continue;
    }
    if (openBrace === -1) {
      out += cleaned.slice(cursor);
      break;
    }

    const header = cleaned.slice(cursor, openBrace).trim();
    let depth = 1;
    let scan = openBrace + 1;
    while (scan < len && depth > 0) {
      const ch = cleaned[scan];
      if (ch === '{') depth += 1;
      else if (ch === '}') depth -= 1;
      scan += 1;
    }
    const blockBody = cleaned.slice(openBrace + 1, Math.max(openBrace + 1, scan - 1));
    cursor = scan;

    if (header.startsWith('@')) {
      const lowerHeader = header.toLowerCase();
      if (
        lowerHeader.startsWith('@keyframes')
        || lowerHeader.startsWith('@-webkit-keyframes')
        || lowerHeader.startsWith('@font-face')
        || lowerHeader.startsWith('@property')
      ) {
        out += `${header} {${blockBody}}`;
      } else {
        out += `${header} {${scopeCss(blockBody, scope)}}`;
      }
      continue;
    }

    const scopedSelectors = splitTopLevelSelectors(header)
      .map((sel) => scopeSingleSelector(sel, scope))
      .join(', ');
    out += `${scopedSelectors} {${blockBody}}`;
  }

  return out;
}

function mountEntryStyles(
  styles: readonly RemoteEntryStyle[],
  container: HTMLElement | null | undefined,
): () => void {
  if (!container || typeof document === 'undefined' || styles.length === 0) {
    return () => {};
  }
  const mountedNodes: HTMLElement[] = [];
  for (const style of styles) {
    const text = style.scopedCode ?? style.code;
    if (text) {
      const el = document.createElement('style');
      el.setAttribute('data-svadmin-micro-app', 'style');
      el.textContent = text;
      container.appendChild(el);
      mountedNodes.push(el);
    } else if (style.href) {
      const link = document.createElement('link');
      link.setAttribute('data-svadmin-micro-app', 'stylesheet');
      link.rel = 'stylesheet';
      link.href = style.href;
      container.appendChild(link);
      mountedNodes.push(link);
    }
  }
  return () => {
    for (const node of mountedNodes) {
      node.remove();
    }
  };
}

/**
 * Fetch and parse a remote HTML or ESM micro-app entry, safely extracting script/style/link
 * descriptors and optionally scoping CSS rules under `scopeSelector`.
 */
export async function loadRemoteEntry(
  url: string,
  options: LoadRemoteEntryOptions = {},
): Promise<RemoteEntryAssets> {
  const fetchFn = options.fetchImpl ?? globalThis.fetch;
  if (typeof fetchFn !== 'function') {
    throw new Error('fetch is unavailable for loadRemoteEntry');
  }
  if (options.signal?.aborted) {
    throw createAbortError(options.signal.reason);
  }

  const timeoutController = typeof AbortController !== 'undefined'
    && typeof options.timeoutMs === 'number'
    && options.timeoutMs > 0
    ? new AbortController()
    : undefined;
  const signalBundle = combineAbortSignals([options.signal, timeoutController?.signal]);
  const timer = timeoutController && options.timeoutMs
    ? setTimeout(() => {
      timeoutController.abort(new Error(`Remote entry timeout after ${options.timeoutMs}ms`));
    }, options.timeoutMs)
    : undefined;

  try {
    const response = await fetchFn(
      url,
      signalBundle.signal ? { signal: signalBundle.signal } : undefined,
    );
    if (!response.ok) {
      throw new Error(`Failed to load remote entry "${url}": HTTP ${response.status}`);
    }
    const contentType = (response.headers.get('content-type') ?? '').toLowerCase();
    const bodyText = await response.text();
    const looksLikeEsm = contentType.includes('javascript')
      || contentType.includes('ecmascript')
      || (!contentType.includes('html') && /\.(?:m?js|ts)(?:[?#].*)?$/i.test(url) && !/^\s*</.test(bodyText));

    if (looksLikeEsm) {
      return {
        url,
        kind: 'esm',
        template: '',
        scripts: [{ src: url, code: bodyText, type: 'module', isModule: true, entry: true }],
        styles: [],
        links: [],
        unmountStyles: () => {},
      };
    }

    const scripts: RemoteEntryScript[] = [];
    const styles: RemoteEntryStyle[] = [];
    const links: RemoteEntryLink[] = [];

    let template = bodyText.replace(/<style\b([^>]*)>([\s\S]*?)<\/style>/gi, (_full, _attrs: string, code: string) => {
      const trimmedCode = code.trim();
      if (trimmedCode) {
        styles.push({
          code: trimmedCode,
          ...(options.scopeSelector ? { scopedCode: scopeCss(trimmedCode, options.scopeSelector) } : {}),
        });
      }
      return '';
    });

    template = template.replace(/<link\b([^>]*)\/?>/gi, (full, attrSource: string) => {
      const attrs = parseTagAttributes(attrSource);
      const rawHref = typeof attrs['href'] === 'string' ? attrs['href'] : '';
      const rel = typeof attrs['rel'] === 'string' ? attrs['rel'].toLowerCase() : '';
      if (!rawHref || isUnsafeAssetUrl(rawHref)) {
        return rel === 'stylesheet' ? '' : full;
      }
      const href = resolveAssetUrl(rawHref, url);
      links.push({ rel, href });
      if (rel === 'stylesheet') {
        styles.push({ href });
        return '';
      }
      return full;
    });

    template = template.replace(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi, (_full, attrSource: string, code: string) => {
      const attrs = parseTagAttributes(attrSource);
      const rawSrc = typeof attrs['src'] === 'string' ? attrs['src'] : undefined;
      if (rawSrc && isUnsafeAssetUrl(rawSrc)) {
        return '';
      }
      const src = rawSrc ? resolveAssetUrl(rawSrc, url) : undefined;
      const type = typeof attrs['type'] === 'string' ? attrs['type'] : undefined;
      const trimmedCode = code.trim();
      scripts.push({
        ...(src !== undefined ? { src } : {}),
        ...(trimmedCode ? { code: trimmedCode } : {}),
        ...(type !== undefined ? { type } : {}),
        ...(attrs['async'] === true ? { async: true } : {}),
        ...(attrs['defer'] === true ? { defer: true } : {}),
        isModule: type?.toLowerCase() === 'module',
        ...(attrs['entry'] === true ? { entry: true } : {}),
      });
      return '';
    });

    const unmountStyles = mountEntryStyles(styles, options.container);

    return {
      url,
      kind: 'html',
      template: template.trim(),
      scripts,
      styles,
      links,
      unmountStyles,
    };
  } finally {
    if (timer !== undefined) clearTimeout(timer);
    signalBundle.cleanup();
  }
}

export interface SandboxWindowOptions {
  baseWindow?: Window & typeof globalThis;
  initialProps?: Record<string, unknown>;
  readOnlyGlobals?: readonly string[];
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

/** Create an isolated Proxy-based window sandbox that prevents global property & listener leaks. */
export function createSandboxWindow(options: SandboxWindowOptions = {}): SandboxWindow {
  const baseWindow = (options.baseWindow
    ?? (typeof window !== 'undefined' ? window : globalThis)) as unknown as Record<string | symbol, unknown>;
  const updatedValues = new Map<string | symbol, unknown>();
  const deletedProps = new Set<string | symbol>();
  const readOnlySet = new Set<string | symbol>(options.readOnlyGlobals ?? []);
  const registeredListeners: Array<{
    type: string;
    listener: EventListenerOrEventListenerObject;
    options?: boolean | AddEventListenerOptions;
  }> = [];
  let active = true;

  if (options.initialProps) {
    for (const [k, v] of Object.entries(options.initialProps)) {
      updatedValues.set(k, v);
    }
  }

  const target: Record<string | symbol, unknown> = {};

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

  const dispose = (): void => {
    const removeFn = baseWindow['removeEventListener'];
    if (typeof removeFn === 'function') {
      for (const entry of [...registeredListeners]) {
        (removeFn as (...args: unknown[]) => void).call(baseWindow, entry.type, entry.listener, entry.options);
      }
    }
    registeredListeners.length = 0;
    updatedValues.clear();
    deletedProps.clear();
    active = false;
  };

  const proxyRef: SandboxWindow = new Proxy(target, {
    get(_target, prop) {
      if (prop === 'proxy' || prop === 'window' || prop === 'self' || prop === 'globalThis') {
        return proxyRef;
      }
      if (prop === 'activate') return () => { active = true; };
      if (prop === 'deactivate') return () => { active = false; };
      if (prop === 'dispose') return dispose;
      if (prop === 'getModifiedKeys') return () => Array.from(updatedValues.keys());
      if (prop === 'addEventListener') return addSandboxedListener;
      if (prop === 'removeEventListener') return removeSandboxedListener;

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
      if (prop === 'proxy' || prop === 'window' || prop === 'self' || prop === 'globalThis') {
        return true;
      }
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

export interface RemoteMicroAppLifecycleContext {
  readonly name: string;
  readonly container: HTMLElement | null;
  readonly props: Record<string, unknown>;
  readonly route: string;
}

export type RemoteMicroAppLifecycleHook = (ctx: RemoteMicroAppLifecycleContext) => void | Promise<void>;

export interface RemoteMicroAppLifecycles {
  bootstrap?: RemoteMicroAppLifecycleHook;
  mount?: RemoteMicroAppLifecycleHook;
  unmount?: RemoteMicroAppLifecycleHook;
  update?: RemoteMicroAppLifecycleHook;
}

export interface MountRemoteMicroAppOptions extends LoadRemoteEntryOptions {
  name?: string;
  props?: Record<string, unknown>;
  route?: string;
  sandbox?: SandboxWindowOptions | false;
  importModule?: (
    url: string,
    code: string | undefined,
    sandbox: SandboxWindow | undefined,
  ) => Promise<Record<string, unknown>>;
  globalName?: string;
}

export interface MountedRemoteMicroApp {
  readonly name: string;
  readonly url: string;
  readonly assets: RemoteEntryAssets;
  readonly sandbox: SandboxWindow | undefined;
  readonly container: HTMLElement | null;
  readonly lifecycles: RemoteMicroAppLifecycles;
  update: (nextProps: Record<string, unknown>) => Promise<void>;
  unmount: () => Promise<void>;
}

function pickLifecyclesFromRecord(source: unknown): RemoteMicroAppLifecycles {
  if (!source || typeof source !== 'object') return {};
  const rec = source as Record<string, unknown>;
  const out: RemoteMicroAppLifecycles = {};
  if (typeof rec['bootstrap'] === 'function') out.bootstrap = rec['bootstrap'] as RemoteMicroAppLifecycleHook;
  if (typeof rec['mount'] === 'function') out.mount = rec['mount'] as RemoteMicroAppLifecycleHook;
  if (typeof rec['unmount'] === 'function') out.unmount = rec['unmount'] as RemoteMicroAppLifecycleHook;
  if (typeof rec['update'] === 'function') out.update = rec['update'] as RemoteMicroAppLifecycleHook;
  return out;
}

function mergeLifecycles(target: RemoteMicroAppLifecycles, source: unknown): void {
  if (!source || typeof source !== 'object') return;
  const rec = source as Record<string, unknown>;
  const direct = pickLifecyclesFromRecord(rec);
  const fromDefault = pickLifecyclesFromRecord(rec['default']);
  Object.assign(target, fromDefault, direct);
}

function transformSimpleEsmForSandbox(code: string): string {
  const exportedNames: string[] = [];
  let transformed = code.replace(
    /(^|\n)[ \t]*export[ \t]+default[ \t]+/g,
    '$1__esmExports.default = ',
  );
  transformed = transformed.replace(
    /(^|\n)[ \t]*export[ \t]+(async[ \t]+)?function[ \t]+([A-Za-z_$][\w$]*)/g,
    (_m, lead: string, asyncKw: string | undefined, fnName: string) => {
      exportedNames.push(fnName);
      return `${lead}${asyncKw ?? ''}function ${fnName}`;
    },
  );
  transformed = transformed.replace(
    /(^|\n)[ \t]*export[ \t]+(const|let|var)[ \t]+([A-Za-z_$][\w$]*)/g,
    (_m, lead: string, decl: string, varName: string) => {
      exportedNames.push(varName);
      return `${lead}${decl} ${varName}`;
    },
  );
  transformed = transformed.replace(
    /(^|\n)[ \t]*export[ \t]*\{([^}]+)\}[ \t]*;?/g,
    (_m, lead: string, specifiers: string) => {
      const assigns = specifiers
        .split(',')
        .map((part) => part.trim())
        .filter(Boolean)
        .map((part) => {
          const [local, exported] = part.split(/\s+as\s+/).map((s) => s.trim());
          if (!local) return '';
          return `__esmExports[${JSON.stringify(exported || local)}] = ${local};`;
        })
        .filter(Boolean)
        .join(' ');
      return `${lead}${assigns}`;
    },
  );
  if (exportedNames.length > 0) {
    const tail = exportedNames
      .map((id) => `__esmExports[${JSON.stringify(id)}] = typeof ${id} !== "undefined" ? ${id} : undefined;`)
      .join('\n');
    transformed = `${transformed}\n${tail}`;
  }
  return transformed;
}

async function fetchScriptText(
  src: string,
  options: MountRemoteMicroAppOptions,
): Promise<string> {
  const fetchFn = options.fetchImpl ?? globalThis.fetch;
  if (typeof fetchFn !== 'function') {
    throw new Error(`fetch is unavailable to load micro-app script "${src}"`);
  }
  const response = await fetchFn(src, options.signal ? { signal: options.signal } : undefined);
  if (!response.ok) {
    throw new Error(`Failed to load micro-app script "${src}": HTTP ${response.status}`);
  }
  return await response.text();
}

/**
 * 拉取远程微应用入口并在沙箱作用域（`createSandboxWindow`）中执行脚本/ESM 模块，
 * 依次触发生命周期 `bootstrap` / `mount`，并在卸载时自动清理样式、DOM 与沙箱监听器。
 */
export async function mountRemoteMicroApp(
  url: string,
  options: MountRemoteMicroAppOptions = {},
): Promise<MountedRemoteMicroApp> {
  const name = options.name ?? 'micro-app';
  const container = options.container ?? null;
  const route = options.route ?? '/';
  let currentProps: Record<string, unknown> = { ...(options.props ?? {}) };

  const safeHostAttr = name.replaceAll('"', '');
  let addedHostAttr = false;
  const scopeSelector = options.scopeSelector
    ?? (container ? `[data-svadmin-micro-app-host="${safeHostAttr}"]` : undefined);
  if (container && !options.scopeSelector && typeof container.setAttribute === 'function') {
    container.setAttribute('data-svadmin-micro-app-host', safeHostAttr);
    addedHostAttr = true;
  }

  const assets = await loadRemoteEntry(url, {
    ...options,
    ...(scopeSelector ? { scopeSelector } : {}),
  });

  let templateHost: HTMLElement | null = null;
  let sandbox: SandboxWindow | undefined;
  const cleanupDomAndSandbox = () => {
    assets.unmountStyles();
    templateHost?.remove();
    templateHost = null;
    if (addedHostAttr && container && typeof container.removeAttribute === 'function') {
      container.removeAttribute('data-svadmin-micro-app-host');
      addedHostAttr = false;
    }
    sandbox?.dispose();
  };

  try {
    if (container && assets.template && typeof document !== 'undefined') {
      templateHost = document.createElement('div');
      templateHost.setAttribute('data-svadmin-micro-app-content', name);
      templateHost.innerHTML = assets.template;
      container.appendChild(templateHost);
    }

    sandbox = options.sandbox === false
      ? undefined
      : createSandboxWindow({
          ...options.sandbox,
          initialProps: {
            ...(options.sandbox?.initialProps ?? {}),
            __SVADMIN_MICRO_APP_NAME__: name,
            ...currentProps,
          },
        });
    sandbox?.activate();

    const globalScope = (sandbox ?? (typeof window !== 'undefined' ? window : globalThis)) as Record<
      string | symbol,
      unknown
    >;
    const lifecycles: RemoteMicroAppLifecycles = {};

    for (const script of assets.scripts) {
      if (script.isModule) {
        if (options.importModule) {
          const mod = await options.importModule(script.src ?? url, script.code, sandbox);
          mergeLifecycles(lifecycles, mod);
          continue;
        }
        const code = script.code ?? (script.src ? await fetchScriptText(script.src, options) : '');
        const hasStaticImport = /(?:^|\n)\s*import\s+(?:[\s\S]*?\s+from\s+)?['"]/.test(code);
        if (!hasStaticImport && code.trim()) {
          const esmExports: Record<string, unknown> = {};
          const wrapped = transformSimpleEsmForSandbox(code);
          const runner = new Function(
            'window',
            'self',
            'globalThis',
            '__esmExports',
            wrapped,
          ) as (w: unknown, s: unknown, g: unknown, e: Record<string, unknown>) => void;
          runner.call(globalScope, globalScope, globalScope, globalScope, esmExports);
          mergeLifecycles(lifecycles, esmExports);
        } else if (script.src || code.trim()) {
          const target = script.src ?? `data:text/javascript;charset=utf-8,${encodeURIComponent(code)}`;
          const mod = (await import(/* @vite-ignore */ target)) as Record<string, unknown>;
          mergeLifecycles(lifecycles, mod);
        }
        continue;
      }

      const code = script.code ?? (script.src ? await fetchScriptText(script.src, options) : '');
      if (!code.trim()) continue;
      const moduleObj: { exports: Record<string, unknown> } = { exports: {} };
      const runner = new Function('window', 'self', 'globalThis', 'module', 'exports', code) as (
        w: unknown, s: unknown, g: unknown, m: { exports: Record<string, unknown> }, e: Record<string, unknown>,
      ) => unknown;
      const result = runner.call(globalScope, globalScope, globalScope, globalScope, moduleObj, moduleObj.exports);
      mergeLifecycles(lifecycles, moduleObj.exports);
      mergeLifecycles(lifecycles, result);
    }

    const globalKey = options.globalName ?? name;
    mergeLifecycles(lifecycles, globalScope[globalKey]);
    mergeLifecycles(lifecycles, {
      bootstrap: globalScope['bootstrap'],
      mount: globalScope['mount'],
      unmount: globalScope['unmount'],
      update: globalScope['update'],
    });

    const toCtx = (): RemoteMicroAppLifecycleContext => ({
      name,
      container,
      props: { ...currentProps },
      route,
    });

    if (lifecycles.bootstrap) await lifecycles.bootstrap(toCtx());
    if (lifecycles.mount) await lifecycles.mount(toCtx());

    let unmounted = false;
    return {
      name,
      url,
      assets,
      sandbox,
      container,
      lifecycles,
      async update(nextProps) {
        if (unmounted) return;
        currentProps = { ...currentProps, ...nextProps };
        if (lifecycles.update) await lifecycles.update(toCtx());
      },
      async unmount() {
        if (unmounted) return;
        unmounted = true;
        try {
          if (lifecycles.unmount) await lifecycles.unmount(toCtx());
        } finally {
          cleanupDomAndSandbox();
        }
      },
    };
  } catch (err) {
    cleanupDomAndSandbox();
    throw err;
  }
}
