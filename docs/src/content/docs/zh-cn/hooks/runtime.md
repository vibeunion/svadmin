---
title: 运行时 Hook 与工具
description: "@svadmin/core 中的异步请求编排、分页、全局初始状态、共享 Model、同步权限、多标签路由与微应用运行时"
---

除基于 TanStack Query 的 CRUD Hook 外，`@svadmin/core` 还提供一组运行时 Hook 与状态原语，用于自定义异步服务、HTTP 请求客户端、全局初始状态、共享 Model、同步权限校验、多标签页与微前端协同。

## 异步请求 Hook

### `useRequest`

`useRequest(service, options)` 基于 Svelte 5 `$state` 管理异步请求生命周期，支持自动/手动触发、`AbortController` 真实取消、防抖、节流、轮询、聚焦/重连刷新、指数退避重试、乐观更新与 `rollback()` 回滚以及 SWR 缓存。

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

// 手动触发或本地乐观更新
profile.run('u-2');
const undo = profile.mutate((prev) => (prev ? { ...prev, role: 'admin' } : prev));
// profile.rollback();
// profile.cancel();
```

配套缓存辅助函数：
- `provideRequestCache()` — 在组件子树内隔离请求缓存（SSR 场景推荐）。
- `getCache(key)` / `setCache(key, data, options)` / `clearCache(key?)` / `clearRequestCache(key?)`。

### `usePagination`

基于 `useRequest` 封装的分页 Hook，内置 `current`、`pageSize`、`total`、`totalPage` 状态及切换方法：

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

用于游标或分页式增量加载，并支持绑定底部哨兵元素（`IntersectionObserver`）：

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

// 在组件内监听哨兵元素：
// const cleanup = feed.observeSentinel(sentinelEl);
```

## HTTP 请求客户端

### `createRequestClient`

`createRequestClient(options)` 提供基于 `fetch` 的类型化请求客户端，支持请求/响应/错误拦截器、并发 GET 去重、超时控制、自动重试、单飞 `refreshToken` 刷新以及 `BizError` / `ErrorShowType` 统一错误处理：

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

其他方法：
- `request.upload(url, fileOrFormData, config)` / `request.download(url, filename, config)`
- `request.cancelAll(reason)` 或全局 `cancelAll(reason)`
- `request.clearToken()` / `request.resetAuth()`

## 全局初始状态与共享 Model

### `provideInitialState` 与 `useInitialState`

在根组件初始化并注入全局 `initialState`（例如当前用户、租户与功能开关），避免跨请求共享模块级单例：

```svelte
<script lang="ts">
  import { provideInitialState, useInitialState } from '@svadmin/core';

  // 在根布局 / AdminApp 中初始化：
  provideInitialState(async () => ({ currentUser: { name: 'Ada', role: 'admin' } }));

  // 在任意子组件中读取：
  const state = useInitialState<{ currentUser: { name: string; role: string } }>();
</script>

<p>{state.initialState?.currentUser.name}</p>
```

### `provideModels`、`registerModel`、`useModel` 与 `useModelValue`

创建可按树隔离的命名共享 Model（支持 `selector` 投影）。在 `<AdminApp>` 或 `provideModels()` 作用域下自动按组件树隔离（SSR 安全）：

```typescript
import { provideModels, registerModel, useModel, useModelValue } from '@svadmin/core';

registerModel('counter', () => {
  let count = $state(0);
  return {
    get count() { return count; },
    inc() { count += 1; },
  };
});

const counter = useModel<{ count: number; inc: () => void }>('counter');
const countBox = useModelValue<{ count: number }, number>('counter', (m) => m.count);
// 通过内置命名空间读取全局 initialState：
const initial = useModel('@@initialState');
```

## 同步声明式权限

### `provideAccess`、`useAccess` 与 `canAccess`

`provideAccess` 可直接基于 `useInitialState()` 派生同步权限映射，`useAccess()` 返回响应式代理用于模板与路由守卫：

```typescript
import { canAccess, provideAccess, useAccess } from '@svadmin/core';

provideAccess((initial: { role?: string } | undefined) => ({
  canManageUsers: initial?.role === 'admin',
  canEditOrder: (params?: Record<string, unknown>) => params?.status !== 'locked',
}));

const access = useAccess<{ canManageUsers: boolean; canEditOrder: (p?: Record<string, unknown>) => boolean }>();
const editable = canAccess(access, 'canEditOrder', { status: 'draft' });
```

## 多标签页状态控制器

### `createRouteTabs`

`createRouteTabs(options)` 统一管理多标签页的打开、关闭、固定（`affixTab` / `pinned`）、LRU 淘汰（`maxTabs`）、拖拽重排、`onBeforeClose` 未保存确认、KeepAlive 缓存键（`keepAliveKeys` + `refresh()` 版本号）及 `sessionStorage` / `localStorage` 持久化：

```typescript
import { createRouteTabs } from '@svadmin/core';

const routeTabs = createRouteTabs({
  homePath: '/',
  homeTitle: '概览',
  maxTabs: 12,
  storageKey: 'svadmin-tabs',
  onBeforeClose: (tab) => !tab.dirty,
});

routeTabs.open({ path: '/orders/101', title: '订单 #101', icon: 'file-text' });
routeTabs.togglePin('/orders/101');
routeTabs.refresh('/orders/101');
await routeTabs.closeOthers('/orders/101');
```

## 微应用运行时与通信桥

### `createMicroAppRuntime` 与 `createMicroAppBridge`

管理微应用生命周期（`bootstrap`、`mount`、`unmount`、`update`、`onRouteSync`）以及带通道与来源校验的 `postMessage` 通信桥：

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
    // 在 ctx.container 中挂载子应用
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

同时导出默认单例辅助函数：`registerMicroApp`、`unregisterMicroApp`、`getMicroApps`、`matchMicroApp`、`mountMicroApp`、`unmountMicroApp`、`updateMicroAppProps`、`syncMicroAppRoute` 与 `resetMicroApps`。
