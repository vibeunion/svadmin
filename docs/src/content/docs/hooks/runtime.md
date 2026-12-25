---
title: Runtime Hooks & Utilities
description: Request orchestration, pagination, global state, models, access control, route tabs, and micro-app runtime primitives in @svadmin/core
---

Beyond TanStack Query CRUD hooks, `@svadmin/core` provides runtime hooks and state primitives for custom async services, HTTP clients, global initial state, shared models, synchronous access checks, multi-tab routing, and micro-frontends.

## Async Request Hooks

### `useRequest`

`useRequest(service, options)` manages async service lifecycles with Svelte 5 `$state`, supporting automatic/manual execution, `AbortController` cancellation, debouncing, throttling, polling, window-focus/reconnect revalidation, retry with exponential backoff, optimistic updates with `rollback()`, and SWR caching.

```typescript
import { getCurrentRequestSignal, useRequest } from '@svadmin/core';

const profile = useRequest(
  async (userId: string) => {
    const signal = getCurrentRequestSignal();
    const res = await fetch(`/api/users/${userId}`, { signal });
    return res.json();
  },
  {
    defaultParams: ['u-1'],
    debounceWait: 250,
    retryCount: 2,
    cacheKey: 'user-profile',
    staleTime: 30_000,
    onError: (err) => console.error(err),
  },
);

// Trigger or mutate manually
profile.run('u-2');
const undo = profile.mutate((prev) => (prev ? { ...prev, role: 'admin' } : prev));
// profile.rollback();
// profile.cancel();
```

Cache helpers exported alongside `useRequest`:
- `provideRequestCache()` — scopes request cache to a component subtree (recommended for SSR).
- `getCache(key)` / `setCache(key, data, options)` / `clearCache(key?)` / `clearRequestCache(key?)`.

### `usePagination`

Built on top of `useRequest`, `usePagination` tracks `current`, `pageSize`, `total`, and `totalPage` with convenience mutators:

```typescript
import { usePagination } from '@svadmin/core';

const logs = usePagination(
  async ({ current, pageSize }) => {
    const res = await fetch(`/api/audit?page=${current}&pageSize=${pageSize}`);
    return res.json() as Promise<{ list: Array<{ id: string }>; total: number }>;
  },
  { defaultPageSize: 20, totalKey: 'total' },
);

logs.pagination.changeCurrent(2);
logs.pagination.changePageSize(50);
```

### `useLoadMore`

`useLoadMore` manages cursor- or page-based incremental loading and optional `IntersectionObserver` sentinel binding:

```typescript
import { useLoadMore } from '@svadmin/core';

const feed = useLoadMore(
  async ({ page, pageSize, cursor }) => {
    const res = await fetch(`/api/feed?page=${page}&limit=${pageSize}&cursor=${cursor ?? ''}`);
    return res.json() as Promise<{ list: unknown[]; nextCursor?: string | null; hasMore?: boolean }>;
  },
  {
    pageSize: 20,
    isNoMore: (data) => data?.hasMore === false,
  },
);

// Inside a Svelte component or action:
// const cleanup = feed.observeSentinel(sentinelEl);
```

## HTTP Request Client

### `createRequestClient`

`createRequestClient(options)` creates a typed `fetch`-based HTTP client with request/response/error interceptors, automatic GET request deduplication, timeout, retry, single-flight `refreshToken` handling, and structured `BizError` / `ErrorShowType` error reporting:

```typescript
import { BizError, ErrorShowType, cancelAll, createRequestClient } from '@svadmin/core';

export const request = createRequestClient({
  baseURL: '/api',
  timeout: 10_000,
  retry: 1,
  dedupe: true,
  refreshToken: async () => {
    const res = await fetch('/api/auth/refresh', { method: 'POST' });
    return res.ok;
  },
  errorConfig: {
    adaptResponse: (payload) => payload as { success?: boolean; errorMessage?: string; showType?: number },
  },
});

const orders = await request.get<{ items: unknown[] }>('/orders', { params: { status: 'open' } });
```

Additional helpers:
- `request.upload(url, fileOrFormData, config)` / `request.download(url, filename, config)`
- `request.cancelAll(reason)` or global `cancelAll(reason)`
- `request.clearToken()` / `request.resetAuth()`

## Application Initial State & Shared Models

### `provideInitialState` & `useInitialState`

Initialize and share application-wide bootstrap state (such as current user, tenant settings, and feature flags) across the component tree without module-level singletons:

```svelte
<script lang="ts">
  import { provideInitialState, useInitialState } from '@svadmin/core';

  // In root layout / AdminApp setup:
  provideInitialState(async () => ({ currentUser: { name: 'Ada', role: 'admin' } }));

  // In any child component:
  const state = useInitialState<{ currentUser: { name: string; role: string } }>();
</script>

<p>{state.initialState?.currentUser.name}</p>
```

### `provideModels`, `registerModel`, `useModel`, and `useModelValue`

Create scoped reactive shared models (with optional selector projection). Inside `<AdminApp>` or `provideModels()`, models are isolated per component tree (SSR-safe):

```typescript
import { provideModels, registerModel, useModel, useModelValue } from '@svadmin/core';

// Register globally or scope via provideModels({ counter: () => createCounter() })
registerModel('counter', () => {
  let count = $state(0);
  return {
    get count() { return count; },
    inc() { count += 1; },
  };
});

// Read full model or primitive value box
const counter = useModel<{ count: number; inc: () => void }>('counter');
const countBox = useModelValue<{ count: number }, number>('counter', (m) => m.count);
// Access initial state via built-in namespace:
const initial = useModel('@@initialState');
```

## Synchronous Access Control

### `provideAccess`, `useAccess`, and `canAccess`

`provideAccess` derives a reactive synchronous permission map from `useInitialState()` (or accepts a static map), and `useAccess()` returns a reactive proxy for templates and route guards:

```typescript
import { canAccess, provideAccess, useAccess } from '@svadmin/core';

provideAccess((initial: { role?: string } | undefined) => ({
  canManageUsers: initial?.role === 'admin',
  canEditOrder: (params?: Record<string, unknown>) => params?.status !== 'locked',
}));

const access = useAccess<{ canManageUsers: boolean; canEditOrder: (p?: Record<string, unknown>) => boolean }>();
const editable = canAccess(access, 'canEditOrder', { status: 'draft' });
```

## Multi-Tab Route State

### `createRouteTabs`

`createRouteTabs(options)` manages multi-tab workspace state with pinned/affix home tabs, LRU eviction (`maxTabs`), drag reordering, `onBeforeClose` dirty guards, KeepAlive `keepAliveKeys` + `refresh()` revisions, and `sessionStorage` / `localStorage` persistence:

```typescript
import { createRouteTabs } from '@svadmin/core';

const routeTabs = createRouteTabs({
  homePath: '/',
  homeTitle: 'Overview',
  maxTabs: 12,
  storageKey: 'svadmin-tabs',
  onBeforeClose: (tab) => !tab.dirty,
});

routeTabs.open({ path: '/orders/101', title: 'Order #101', icon: 'file-text' });
routeTabs.togglePin('/orders/101');
routeTabs.refresh('/orders/101');
await routeTabs.closeOthers('/orders/101');
```

## Micro-App Runtime & Bridge

### `createMicroAppRuntime` & `createMicroAppBridge`

Coordinate micro-frontend lifecycles (`bootstrap`, `mount`, `unmount`, `update`, `onRouteSync`) and origin-checked `postMessage` communication:

```typescript
import {
  createMicroAppBridge,
  createMicroAppRuntime,
} from '@svadmin/core';

const runtime = createMicroAppRuntime();
runtime.register({
  name: 'billing-mfe',
  entry: 'https://billing.example.test/remote.js',
  activeRule: '/billing',
  async mount(ctx) {
    // Mount remote app into ctx.container
  },
});

const matched = runtime.match('/billing/invoices');
if (matched) {
  await runtime.mount(matched.name, containerEl, { tenantId: 't-1' });
  await runtime.syncRoute(matched.name, '/billing/invoices');
}

const bridge = createMicroAppBridge({
  channel: 'svadmin-mfe',
  allowedOrigins: ['https://billing.example.test'],
});
const stop = bridge.subscribe((msg) => console.log(msg.type, msg.payload));
bridge.send('theme-change', { mode: 'dark' });
```

Standalone default-runtime helpers are also exported for singleton usage: `registerMicroApp`, `unregisterMicroApp`, `getMicroApps`, `matchMicroApp`, `mountMicroApp`, `unmountMicroApp`, `updateMicroAppProps`, `syncMicroAppRoute`, and `resetMicroApps`.

## Router, Navigation, i18n, Dictionaries & Shell Context Hooks

| Hook | Category | Purpose |
| --- | --- | --- |
| `useGo` | Router | Programmatic route navigation (`push`, `replace`, query/hash composition) |
| `useBack` | Router | Navigates back one history entry via the active `RouterProvider` |
| `useNavigation` | Router | High-level resource route helpers (`list`, `create`, `edit`, `show`, `clone`, `listUrl`, etc.) |
| `useParsed` | Router | Reactive parsed route state (`pathname`, `resource`, `action`, `id`, `params`) |
| `useLink` & `useGetToPath` | Router | Resolves href strings for resource actions respecting `basePath` and hash/history mode |
| `useMenu` & `useBreadcrumb` | Navigation | Derives permission-filtered sidebar menu trees and active route breadcrumb trails |
| `useMeta` & `useKeys` | Query & Context | Merges route/tenant query `meta` payloads and builds canonical TanStack Query cache keys |
| `useTranslation` | i18n | Reactive `translate(key, params, fallback)`, `getLocale()`, and `changeLocale(locale)` across 16 locales |
| `useDict` & `useDicts` | Dictionaries | Loads single or batched remote/cached enum dictionaries registered via `provideDictProvider` |
| `useNotification` | Feedback | Imperative toast/notification dispatcher (`open`, `close`) aligned with the one-event feedback contract |
| `useThemedLayoutContext` | App Shell | Reads and toggles sidebar collapse, mobile drawer state, and layout density inside `Layout` / `AdminApp` |
