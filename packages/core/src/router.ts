// Router — path matching + navigation (supports hash & history via RouterProvider)

import type { RouterProvider } from './router-provider';

let _syncGlobalPath: () => void = () => {};
export function registerRouterSync(fn: () => void) {
  _syncGlobalPath = fn;
}
interface RouteMatch {
  route: string;
  params: Record<string, string>;
}

export type RouteGuard = (to: string, from: string) => boolean | Promise<boolean>;
export type AfterRouteGuard = (to: string, from: string) => void;

export interface RouterGuardsScope {
  beforeEach: (guard: RouteGuard) => () => void;
  afterEach: (guard: AfterRouteGuard) => () => void;
  clear: () => void;
  attach: (provider: RouterProvider) => () => void;
}

export interface AttachRouterGuardsOptions {
  beforeEach?: RouteGuard | readonly RouteGuard[];
  afterEach?: AfterRouteGuard | readonly AfterRouteGuard[];
}

interface ScopedGuardBucket {
  before: RouteGuard[];
  after: AfterRouteGuard[];
}

let _routerProvider: RouterProvider | undefined;
let _beforeGuards: RouteGuard[] = [];
let _afterGuards: AfterRouteGuard[] = [];
const scopedGuardsByProvider = new WeakMap<RouterProvider, ScopedGuardBucket>();

function getOrCreateProviderBucket(provider: RouterProvider): ScopedGuardBucket {
  let bucket = scopedGuardsByProvider.get(provider);
  if (!bucket) {
    bucket = { before: [], after: [] };
    scopedGuardsByProvider.set(provider, bucket);
  }
  return bucket;
}

function isRouterGuardsScope(value: unknown): value is RouterGuardsScope {
  return (
    typeof value === 'object'
    && value !== null
    && 'beforeEach' in value
    && 'afterEach' in value
    && 'clear' in value
  );
}

function removeGuard<T>(list: T[], target: T): void {
  const idx = list.indexOf(target);
  if (idx !== -1) list.splice(idx, 1);
}

function buildScopeOnBucket(
  getBuckets: () => ScopedGuardBucket[],
): RouterGuardsScope {
  const ownBefore: RouteGuard[] = [];
  const ownAfter: AfterRouteGuard[] = [];

  return {
    beforeEach(guard: RouteGuard): () => void {
      ownBefore.push(guard);
      for (const bucket of getBuckets()) {
        if (!bucket.before.includes(guard)) bucket.before.push(guard);
      }
      return () => {
        removeGuard(ownBefore, guard);
        for (const bucket of getBuckets()) {
          removeGuard(bucket.before, guard);
        }
      };
    },
    afterEach(guard: AfterRouteGuard): () => void {
      ownAfter.push(guard);
      for (const bucket of getBuckets()) {
        if (!bucket.after.includes(guard)) bucket.after.push(guard);
      }
      return () => {
        removeGuard(ownAfter, guard);
        for (const bucket of getBuckets()) {
          removeGuard(bucket.after, guard);
        }
      };
    },
    clear(): void {
      for (const bucket of getBuckets()) {
        for (const g of ownBefore) removeGuard(bucket.before, g);
        for (const g of ownAfter) removeGuard(bucket.after, g);
      }
      ownBefore.length = 0;
      ownAfter.length = 0;
    },
    attach(provider: RouterProvider): () => void {
      const bucket = getOrCreateProviderBucket(provider);
      for (const g of ownBefore) {
        if (!bucket.before.includes(g)) bucket.before.push(g);
      }
      for (const g of ownAfter) {
        if (!bucket.after.includes(g)) bucket.after.push(g);
      }
      return () => {
        for (const g of ownBefore) removeGuard(bucket.before, g);
        for (const g of ownAfter) removeGuard(bucket.after, g);
      };
    },
  };
}

/**
 * Create a scoped router guard registry optionally bound to a specific `RouterProvider`.
 * When `provider` is passed, guards are stored per-provider in a `WeakMap` for SSR/multi-tree isolation.
 */
export function createScopedRouterGuards(
  providerOrOptions?: RouterProvider | AttachRouterGuardsOptions,
  maybeOptions?: AttachRouterGuardsOptions,
): RouterGuardsScope {
  const isProvider = providerOrOptions !== undefined && 'go' in providerOrOptions && 'parse' in providerOrOptions;
  const provider = isProvider ? providerOrOptions : undefined;
  const initialOptions = isProvider ? maybeOptions : providerOrOptions;
  const attachedProviders = new Set<RouterProvider>(provider ? [provider] : []);

  const scope = buildScopeOnBucket(() =>
    Array.from(attachedProviders, (p) => getOrCreateProviderBucket(p)),
  );

  const baseAttach = scope.attach;
  scope.attach = (targetProvider: RouterProvider): () => void => {
    attachedProviders.add(targetProvider);
    const detach = baseAttach(targetProvider);
    return () => {
      detach();
      attachedProviders.delete(targetProvider);
    };
  };

  if (initialOptions?.beforeEach) {
    const guards = Array.isArray(initialOptions.beforeEach)
      ? initialOptions.beforeEach
      : [initialOptions.beforeEach];
    for (const guard of guards) scope.beforeEach(guard);
  }
  if (initialOptions?.afterEach) {
    const guards = Array.isArray(initialOptions.afterEach)
      ? initialOptions.afterEach
      : [initialOptions.afterEach];
    for (const guard of guards) scope.afterEach(guard);
  }

  return scope;
}

/**
 * Attach scoped guards or a `RouterGuardsScope` to a specific `RouterProvider` via `WeakMap`.
 * Returns a cleanup function that detaches only the guards registered by this call.
 */
export function attachRouterGuards(
  provider: RouterProvider,
  target: RouterGuardsScope | AttachRouterGuardsOptions,
): () => void {
  if (isRouterGuardsScope(target)) {
    return target.attach(provider);
  }
  const bucket = getOrCreateProviderBucket(provider);
  const addedBefore: RouteGuard[] = [];
  const addedAfter: AfterRouteGuard[] = [];
  if (target.beforeEach) {
    const list = Array.isArray(target.beforeEach) ? target.beforeEach : [target.beforeEach];
    for (const guard of list) {
      bucket.before.push(guard);
      addedBefore.push(guard);
    }
  }
  if (target.afterEach) {
    const list = Array.isArray(target.afterEach) ? target.afterEach : [target.afterEach];
    for (const guard of list) {
      bucket.after.push(guard);
      addedAfter.push(guard);
    }
  }
  return () => {
    for (const guard of addedBefore) removeGuard(bucket.before, guard);
    for (const guard of addedAfter) removeGuard(bucket.after, guard);
  };
}

export function setActiveRouterProvider(provider: RouterProvider | undefined) {
  _routerProvider = provider;
}

export function beforeEach(guard: RouteGuard): () => void {
  _beforeGuards.push(guard);
  return () => { _beforeGuards = _beforeGuards.filter(g => g !== guard); };
}

export function afterEach(guard: AfterRouteGuard): () => void {
  _afterGuards.push(guard);
  return () => { _afterGuards = _afterGuards.filter(g => g !== guard); };
}

// Parse route pattern like /products/edit/:id into regex
function compileRoute(pattern: string): { regex: RegExp; keys: string[] } {
  const keys: string[] = [];
  const regexStr = pattern
    .replace(/:(\w+)/g, (_, key) => {
      keys.push(key);
      return '([^/]+)';
    })
    .replace(/\//g, '\\/');
  return { regex: new RegExp(`^${regexStr}$`), keys };
}

/**
 * Match a pathname against a list of route patterns.
 * Accepts both hash paths (#/foo) and plain paths (/foo).
 */
export function matchRoute(
  pathname: string,
  routes: string[]
): RouteMatch | null {
  const path = pathname.replace(/^#/, '').split('?')[0] || '/';

  for (const pattern of routes) {
    const { regex, keys } = compileRoute(pattern);
    const match = path.match(regex);
    if (match) {
      const params: Record<string, string> = {};
      keys.forEach((key, i) => {
        const value = match[i + 1];
        if (value !== undefined) params[key] = value;
      });
      return { route: pattern, params };
    }
  }
  return null;
}

/**
 * Navigate with an explicit tree-scoped provider while preserving the same
 * guards, path synchronization, and after hooks as the legacy active router.
 */
export async function navigateWithProvider(
  provider: RouterProvider | undefined,
  path: string,
  options?: { replaceState?: boolean },
  isActive: () => boolean = () => true,
): Promise<boolean> {
  if (!isActive()) return false;
  const from = currentPathWithProvider(provider);
  const scopedBucket = provider ? scopedGuardsByProvider.get(provider) : undefined;
  const beforeGuards = [
    ..._beforeGuards,
    ...(scopedBucket ? scopedBucket.before : []),
  ];
  for (const guard of beforeGuards) {
    const allowed = await guard(path, from);
    if (!allowed || !isActive()) return false;
  }
  if (!isActive()) return false;
  if (provider) {
    const navigated = await provider.go({ to: path, type: options?.replaceState ? 'replace' : 'push' });
    if (navigated === false || !isActive()) return false;
  } else if (typeof window !== 'undefined') {
    window.location.hash = '#' + path.replace(/^#/, '');
  }
  _syncGlobalPath();
  const afterGuards = [
    ..._afterGuards,
    ...(scopedBucket ? scopedBucket.after : []),
  ];
  for (const guard of afterGuards) {
    if (!isActive()) return false;
    guard(path, from);
  }
  return true;
}

export async function navigate(path: string, options?: { replaceState?: boolean }): Promise<void> {
  await navigateWithProvider(_routerProvider, path, options);
}

/**
 * Format a path into an href suitable for <a> tags.
 */
export function formatLink(path: string): string {
  return formatLinkWithProvider(_routerProvider, path);
}

export function formatLinkWithProvider(provider: RouterProvider | undefined, path: string): string {
  if (provider?.formatLink) {
    return provider.formatLink(path);
  }
  return '#' + path.replace(/^#/, '');
}

export function currentPath(): string {
  return currentPathWithProvider(_routerProvider);
}

export function currentPathWithProvider(provider: RouterProvider | undefined): string {
  if (provider) {
    const parsed = provider.parse();
    const pathname = parsed.pathname || '/';
    let qs = '';
    if (parsed.params && Object.keys(parsed.params).length > 0) {
      qs = '?' + new URLSearchParams(parsed.params).toString();
    }
    return pathname + qs;
  }
  if (typeof window === 'undefined') return '/';
  return window.location.hash.replace(/^#/, '') || '/';
}

export function resetRouter(): void {
  _routerProvider = undefined;
  _beforeGuards = [];
  _afterGuards = [];
}
