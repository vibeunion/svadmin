---
title: SvelteKit 集成
description: 基于 SvelteKit 3 的 RouterProvider、SSR 状态脱水/注水以及服务端 Loaders 与 Form Actions
---

`@svadmin/sveltekit` 面向 SvelteKit 3（`@sveltejs/kit ^3.0.0`）提供三个子路径入口：

- `@svadmin/sveltekit` — `createSvelteKitRouterProvider()`、`createFormActionBridge()`、`serializeFormActionPayload()`
- `@svadmin/sveltekit/ssr` — `createSvelteKitHandle()`、`composeSvelteKitHandles()`、`createAdminLayoutServerLoad()`、`extractSvelteKitRequestContext()`、`dehydrateAdminState()`、`hydrateAdminState()`
- `@svadmin/sveltekit/server` — `createResourceListLoader()`、`createResourceDetailLoader()`、`createResourceFormActions()`

## 安装

```bash
bun add @svadmin/sveltekit
```

或者使用脚手架直接生成完整的 SvelteKit 3 SSR 项目：

```bash
bunx @svadmin/create init my-admin --framework sveltekit --ssr
```

## 入口与能力

### 1. 请求上下文提取（`hooks.server.ts`）

从 `@svadmin/sveltekit/ssr` 导入 `extractSvelteKitRequestContext(event)`，按请求提取会话 Cookie / Bearer Token、`locale`、`theme` 和 `colorScheme`，避免跨请求污染模块级状态：

```typescript
// src/hooks.server.ts
import type { Handle } from '@sveltejs/kit';
import { extractSvelteKitRequestContext } from '@svadmin/sveltekit/ssr';

export const handle: Handle = async ({ event, resolve }) => {
  const ctx = extractSvelteKitRequestContext(event);
  event.locals.hasSession = ctx.hasSession;
  event.locals.session = ctx.session;
  event.locals.locale = ctx.locale;
  event.locals.theme = ctx.theme;
  event.locals.colorScheme = ctx.colorScheme;
  if (ctx.token) {
    event.locals.token = ctx.token;
  }

  return resolve(event, {
    transformPageChunk: ({ html }) => html.replace('<html lang="en">', `<html lang="${ctx.locale}">`),
  });
};
```

### 2. SSR 状态脱水（`+layout.server.ts`）

在 `+layout.server.ts` 中使用 `dehydrateAdminState()` 将脱敏后的会话、语言、主题、配色、初始状态与可选 TanStack Query 缓存序列化为纯 JSON：

```typescript
// src/routes/+layout.server.ts
import type { LayoutServerLoad } from './$types';
import { dehydrateAdminState } from '@svadmin/sveltekit/ssr';

export const load: LayoutServerLoad = async ({ locals, cookies }) => {
  const hasSessionCookie = locals.hasSession || Boolean(cookies.get('svadmin_session'));
  const adminState = dehydrateAdminState({
    locale: locals.locale ?? 'en',
    theme: locals.theme ?? 'default',
    colorScheme: locals.colorScheme ?? 'system',
    session: locals.session ?? { authenticated: hasSessionCookie },
    initialState: { hasSession: hasSessionCookie },
  });

  return { adminState };
};
```

### 3. Svelte 5 Runes 根布局注水（`+layout.svelte`）

在 `+layout.svelte` 同步初始化阶段恢复 `adminState`、创建请求级隔离的 `i18nScope` / `themeScope`（不要在 `$effect()` 内调用会回退模块单例的 `setLocale`/`setTheme`），并将响应式语言、主题与方向交给 `<ConfigProvider>`：

```svelte
<!-- src/routes/+layout.svelte -->
<script lang="ts">
  import '../app.css';
  import { untrack, type Snippet } from 'svelte';
  import { QueryClient, QueryClientProvider } from '@tanstack/svelte-query';
  import { resolveAdminConfig } from '@svadmin/app';
  import {
    createI18nScope,
    provideAdminContext,
    provideI18nScope,
    provideInitialState,
    provideThemeScope,
  } from '@svadmin/core';
  import { ConfigProvider } from '@svadmin/ui';
  import { createSvelteKitRouterProvider } from '@svadmin/sveltekit';
  import { hydrateAdminState } from '@svadmin/sveltekit/ssr';
  import config from '../svadmin.config';
  import type { LayoutData } from './$types';

  let { data, children }: { data: LayoutData; children?: Snippet } = $props();

  const queryClient = new QueryClient();
  const initialState = untrack(() => hydrateAdminState(data?.adminState, { queryClient }));
  const resolved = resolveAdminConfig(config);
  const routerProvider = createSvelteKitRouterProvider();

  provideI18nScope(createI18nScope({
    locale: initialState.locale,
    ...(initialState.translations ? { translations: initialState.translations } : {}),
  }));
  provideThemeScope({
    defaultTheme: initialState.colorScheme,
    themeConfig: { colorPreset: initialState.theme },
  });

  provideInitialState(() => initialState.initialState, initialState.initialState);
  provideAdminContext({
    ...resolved.providers,
    resources: [...resolved.resources],
    routerProvider,
  });

  const currentState = $derived(hydrateAdminState(data?.adminState));
</script>

<QueryClientProvider client={queryClient}>
  <ConfigProvider
    locale={currentState.locale}
    theme={currentState.colorScheme}
    colorPreset={currentState.theme}
    direction={data?.direction}
  >
    {@render children?.()}
  </ConfigProvider>
</QueryClientProvider>
```

### 4. 服务端 Loader 与 Form Actions（`@svadmin/sveltekit/server`）

将 URL 查询参数（`page`、`pageSize`、`sort`、`order`、`q` 与字段过滤）及 `FormData` 变更操作直接映射到任意 `@svadmin/core` `DataProvider`：

```typescript
// src/routes/resources/[resource]/+page.server.ts
import { error } from '@sveltejs/kit';
import { resolveAdminConfig } from '@svadmin/app';
import { createResourceFormActions, createResourceListLoader } from '@svadmin/sveltekit/server';
import { resources } from '../../../resources';
import config from '../../../svadmin.config';
import type { Actions, PageServerLoad } from './$types';

const resolved = resolveAdminConfig(config);
const dataProvider = typeof resolved.providers.dataProvider === 'object' && !('getList' in resolved.providers.dataProvider)
  ? resolved.providers.dataProvider['default']
  : resolved.providers.dataProvider;

export const load: PageServerLoad = async (event) => {
  const resource = resources.find((r) => r.name === event.params.resource);
  if (!resource || !dataProvider) {
    return { resourceName: event.params.resource, records: [], total: 0 };
  }
  return createResourceListLoader(dataProvider, resource)(event);
};

export const actions: Actions = {
  delete: async (event) => {
    const resource = resources.find((r) => r.name === event.params.resource);
    if (!resource || !dataProvider) throw error(404, 'Resource not found');
    return createResourceFormActions(dataProvider, resource).delete(event);
  },
};
```

详情与编辑路由可配合使用 `createResourceDetailLoader(dataProvider, resource)` 与 `createResourceFormActions(dataProvider, resource).create` / `.update` / `.delete`。

## 路由提供器工作原理

| RouterProvider 方法 | SvelteKit 3 实现 |
|--------------------|------------------|
| `go({ to, query, hash, type })` | `resolve()` + `goto(url)` / `goto(url, { replace: true })` |
| `back()` | `history.back()` |
| `formatLink(path)` | 来自 `$app/paths` 的 `resolve()` |
| `parse()` | 从 `$app/state` 读取 `page.url` 与 `page.params`（非组件环境回退 `window.location`） |

## 与内置路由提供器对比

| 特性 | `@svadmin/sveltekit` | `createHashRouterProvider` | `createHistoryRouterProvider` |
|------|---------------------|---------------------------|-------------------------------|
| 路由 | SvelteKit 文件路由 | Hash 路由 (`#/path`) | History API |
| SSR 与状态注水 | ✅ `@svadmin/sveltekit/ssr` | ❌ | ❌ |
| 服务端 Loader 与 Form Actions | ✅ `@svadmin/sveltekit/server` | ❌ | ❌ |
| 依赖 | `@sveltejs/kit ^3.0.0` | 无 | 无 |
