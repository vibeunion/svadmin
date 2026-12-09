---
title: SvelteKit Integration
description: SvelteKit 3 RouterProvider, SSR dehydration/hydration, and server loaders/actions via @svadmin/sveltekit
---

`@svadmin/sveltekit` integrates svadmin with SvelteKit 3 (`@sveltejs/kit ^3.0.0`) across three subpath entrypoints:

- `@svadmin/sveltekit` — `createSvelteKitRouterProvider()`, `createFormActionBridge()`, `serializeFormActionPayload()`
- `@svadmin/sveltekit/ssr` — `createSvelteKitHandle()`, `composeSvelteKitHandles()`, `createAdminLayoutServerLoad()`, `extractSvelteKitRequestContext()`, `dehydrateAdminState()`, `hydrateAdminState()`
- `@svadmin/sveltekit/server` — `createResourceListLoader()`, `createResourceDetailLoader()`, `createResourceFormActions()`

## Installation

```bash
bun add @svadmin/sveltekit
```

Or scaffold a complete SvelteKit 3 project directly:

```bash
bunx @svadmin/create init my-admin --framework sveltekit --ssr
```

## Entrypoints & Capabilities

### 1. Request Context (`hooks.server.ts`)

Use `extractSvelteKitRequestContext(event)` from `@svadmin/sveltekit/ssr` to extract session cookies/Bearer tokens, `locale`, `theme`, and `colorScheme` per request without module-level singletons:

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

### 2. SSR State Dehydration (`+layout.server.ts`)

Serialize sanitized session, locale, theme, color scheme, initial state, and optional TanStack Query cache entries in `+layout.server.ts`:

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

### 3. Root Layout Hydration with Svelte 5 Runes (`+layout.svelte`)

Hydrate `adminState` in `+layout.svelte`, create request-scoped `i18nScope` / `themeScope` during component initialization (never inside `$effect()` via global singletons), and pass reactive props into `<ConfigProvider>`:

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

### 4. Server Loaders & Form Actions (`@svadmin/sveltekit/server`)

Map URL query params (`page`, `pageSize`, `sort`, `order`, `q`, field filters) and `FormData` CRUD actions directly to any `@svadmin/core` `DataProvider`:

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

For detail and edit routes, pair `createResourceDetailLoader(dataProvider, resource)` with `createResourceFormActions(dataProvider, resource).create` / `.update` / `.delete`.

## Router Provider Behavior

| RouterProvider Method | SvelteKit 3 Implementation |
|----------------------|----------------------------|
| `go({ to, query, hash, type })` | `resolve()` + `goto(url)` / `goto(url, { replace: true })` |
| `back()` | `history.back()` |
| `formatLink(path)` | `resolve()` from `$app/paths` |
| `parse()` | Reads `page.url` and `page.params` from `$app/state` (falls back to `window.location`) |

## Comparison with Built-in Router Providers

| Feature | `@svadmin/sveltekit` | `createHashRouterProvider` | `createHistoryRouterProvider` |
|---------|---------------------|---------------------------|-------------------------------|
| Routing | SvelteKit file-based | Hash-based (`#/path`) | History API |
| SSR & Hydration | ✅ `@svadmin/sveltekit/ssr` | ❌ | ❌ |
| Server Loaders & Form Actions | ✅ `@svadmin/sveltekit/server` | ❌ | ❌ |
| Dependencies | `@sveltejs/kit ^3.0.0` | None | None |
