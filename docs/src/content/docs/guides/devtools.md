---
title: DevTools & Diagnostics
description: Vite dev middleware, standalone SSE diagnostics server, and the 9-panel docked DevTools inspector
---

`@svadmin/devtools` and `@svadmin/ui`'s `<DevTools>` component provide zero-secret runtime diagnostics across your Vite dev server, SvelteKit SSR handlers, and live browser sessions.

## Architecture Overview

- **`@svadmin/devtools-contract`** — Redacted snapshot, diagnostic, and event schemas (`createDevtoolsSnapshot`, `redactDevtoolsRecord`).
- **`@svadmin/devtools`** — Headless collector (`createDevtoolsCollector`), provider/resource/route diagnostic builders (`buildProviderDiagnostics`, `buildResourceDiagnostics`, `buildAdminDiagnostics`), self-healing AI prompt generator, and visual writeback patch helpers.
- **`@svadmin/devtools/vite`** — Vite dev-server plugin (`createDevtoolsVitePlugin` / `svadminDevtoolsVitePlugin`) mounting `/__svadmin_devtools/snapshot` and `/__svadmin_devtools/events` (SSE).
- **`@svadmin/devtools/server`** — Standalone local Node HTTP + SSE server (`startDevtoolsServer`, `createDevtoolsHttpHandler`).
- **`@svadmin/ui`** — `<DevTools />` / `<DevTools docked />` 9-panel inspector overlay with 17-locale i18n and RTL support.

## Vite Integration (`@svadmin/devtools/vite`)

Projects scaffolded by `@svadmin/create` automatically guard-load `svadminDevtoolsVitePlugin` during `vite dev` (`apply: 'serve'`):

```typescript
// vite.config.ts
import { defineConfig, type PluginOption } from 'vite';
import { svelte } from '@sveltejs/vite-plugin-svelte';

async function resolveDevtoolsPlugin(command: 'serve' | 'build'): Promise<PluginOption[]> {
  if (command !== 'serve' || process.env['SVADMIN_DEVTOOLS'] === 'false') {
    return [];
  }
  try {
    const { svadminDevtoolsVitePlugin } = await import('@svadmin/devtools/vite');
    return [svadminDevtoolsVitePlugin() as PluginOption];
  } catch {
    return [];
  }
}

export default defineConfig(async ({ command }) => ({
  plugins: [svelte(), ...(await resolveDevtoolsPlugin(command))],
}));
```

### Plugin Options

`createDevtoolsVitePlugin` (aliased as `svadminDevtoolsVitePlugin`) accepts:

| Option | Default | Description |
|--------|---------|-------------|
| `basePath` | `'/__svadmin_devtools'` | Mount prefix for `/snapshot` and `/events`. |
| `collector` | `undefined` | Optional `DevtoolsCollector` instance feeding snapshots and SSE frames. |
| `snapshot` | `collector.snapshot()` | Custom async/sync snapshot supplier. |
| `subscribeEvents` | `collector.subscribe(...)` | Custom event subscription hook for `event: devtools` SSE frames. |
| `token` | `undefined` | Optional Bearer token required on `Authorization: Bearer <token>`. |
| `heartbeatMs` | `15000` | SSE keep-alive comment interval in milliseconds (`0` disables). |

Set `SVADMIN_DEVTOOLS=false` to disable the middleware without editing `vite.config.ts`.

## Standalone Diagnostics Server (`@svadmin/devtools/server`)

For headless inspectors, CLI tooling, or separate Node processes, start an isolated HTTP + SSE server:

```typescript
import { createDevtoolsCollector } from '@svadmin/devtools';
import { startDevtoolsServer } from '@svadmin/devtools/server';

const collector = createDevtoolsCollector({ source: 'backend' });

const server = await startDevtoolsServer({
  host: '127.0.0.1',
  port: 4318,
  token: process.env.DEVTOOLS_TOKEN,
  snapshot: () => collector.snapshot(),
  subscribeEvents: (listener) =>
    collector.subscribe((snap) => {
      const latest = snap.events.at(-1);
      if (latest) listener(latest);
    }),
});

console.info(`DevTools endpoint listening at ${server.url}`);
// GET ${server.url}/snapshot
// GET ${server.url}/events  (SSE: event: snapshot / event: devtools)
```

> **Security boundary**: Never mount `startDevtoolsServer` or `createDevtoolsHttpHandler` in public production traffic. All records pass through `redactDevtoolsRecord` so secrets, tokens, and credentials are scrubbed before serialization.

## Docked `<DevTools>` 9 Panels

`<AdminApp>` mounts `<DevTools />` in development mode (`esm-env` `DEV`), or you can embed `<DevTools docked />` inside a custom layout or Storybook harness:

```svelte
<script lang="ts">
  import { DevTools } from '@svadmin/ui';
</script>

<DevTools docked />
```

The inspector provides **9 dedicated panels** plus a DOM visual element picker:

| Panel | Tab Key | Capabilities |
|-------|---------|--------------|
| **State** | `state` | Live `DevToolsStatePanel` inspecting `initialState`, `useAccess()` rule flags, resource schemas/props, models, locale, theme, and live SSE `/events` updates. |
| **Providers** | `providers` | Configured `DataProvider` list, resource bindings, and framework provider capability matrix (`auth`, `access-control`, `live`, `audit-log`, `ai`, `task`, `router`, `tenant`, `sso`). |
| **Cache** | `cache` | TanStack Query cache counters, recent invalidations, redacted Query Key v2 operations, activity filters, dependency timeline, and one-click `Refetch` replay. |
| **Access** | `access` | `DevToolsAccessPanel` evaluating `accessControlProvider.can()` per-resource CRUD permissions with an interactive role/permission override simulator. |
| **Tokens** | `tokens` | `DevToolsTokenPanel` inspecting active CSS semantic tokens, color preset, light/dark scheme, and density. |
| **Network** | `network` | `DevToolsNetworkPanel` recording intercepted `fetch` calls and query timings with redacted payloads. |
| **Route** | `route` | `DevToolsRoutePanel` showing active path, matched resource routes, locale, and navigation timeline count. |
| **Inferencer** | `inferencer` | `InferencerPanel` for inspecting inferred field definitions and resource schemas from live data. |
| **Self-Healing** | `selfhealing` | `DevToolsDiagnosticsPanel` with categorized runtime diagnostics, badge count, and AI-ready self-healing prompts. |

When the crosshair **Visual Inspector** is active, clicking any element tagged with `data-svadmin-component` / `data-svadmin-resource` / `data-svadmin-field` generates a structured `[SVADMIN_WRITEBACK_PATCH]` prompt and can preview/apply changes locally via the path-jailed dev endpoint `POST /__svadmin_devtools/writeback`.
