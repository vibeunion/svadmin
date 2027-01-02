# @svadmin/gpui

> Experimental GPUI native desktop renderer target for `svadmin` powered by [`gpuix-svelte`](https://github.com/khromov/gpuix-svelte) and Zed's GPU-accelerated GPUI engine.

`@svadmin/gpui` implements **Route A** for SVAdmin: keep your `@svadmin/core` contracts (`defineAdminConfig`, `ResourceContract`, `DataProvider`) and Svelte 5 Runes logic intact, and render natively through GPUI under Bun or Node without Chromium/WebView — while staying compatible with DOM preview and headless Linux CI testing via `createMemoryGpuiSink`.

## Install

```bash
bun add @svadmin/core @svadmin/gpui gpuix-svelte svelte
```

> Note: `gpuix-svelte` is declared as an optional `peerDependency` so DOM/CI consumers without native GPUI bindings can still import `@svadmin/gpui/headless` and `@svadmin/gpui/testing`.

## Quick Start

```svelte
<!-- App.svelte -->
<script lang="ts">
  import { defineAdminConfig } from '@svadmin/core';
  import { createMockDataProvider } from '@svadmin/core/mock-provider';
  import { GpuiAdminApp } from '@svadmin/gpui';

  const config = defineAdminConfig({
    name: 'SVAdmin Desktop',
    providers: { dataProvider: createMockDataProvider() },
    resources: [
      {
        name: 'users',
        label: 'Users',
        group: 'Directory',
        fields: [
          { key: 'id', label: 'ID', type: 'number', showInCreate: false, showInEdit: false },
          { key: 'name', label: 'Name', type: 'text', required: true },
          { key: 'email', label: 'Email', type: 'email', required: true },
          { key: 'role', label: 'Role', type: 'select', options: [
            { label: 'Admin', value: 'admin' },
            { label: 'Editor', value: 'editor' },
            { label: 'Viewer', value: 'viewer' },
          ] },
          { key: 'active', label: 'Active', type: 'boolean' },
        ],
      },
    ],
  });
</script>

<GpuiAdminApp {config} title="SVAdmin Desktop" defaultTheme="light" />
```

```ts
// main.ts
import { renderHotGpuiAdminApp } from '@svadmin/gpui';

await renderHotGpuiAdminApp(new URL('./App.svelte', import.meta.url), {
  title: 'SVAdmin Desktop',
  width: 1200,
  height: 760,
});
```

Run with Bun or Node via `gpuix-svelte`:

```bash
bunx gpuix-svelte --bun main.ts
# or
npx gpuix-svelte main.ts
```

You can also generate the exact launch arguments programmatically with `buildGpuiLaunchArgs({ entry: 'main.ts', runtime: 'bun' })`.

## Subpath Exports

- `@svadmin/gpui` — Components (`GpuiAdminApp`, `GpuiAutoTable`, `GpuiAutoForm`, `GpuiShowPanel`, `GpuiCommandPalette`) plus all headless exports.
- `@svadmin/gpui/headless` — Zero-DOM Runes state machine (`createDesktopWorkbench`), theme tokens, field utilities, runtime bridge, and launcher helpers.
- `@svadmin/gpui/testing` — Pure TypeScript batched mutation sink (`createMemoryGpuiSink`) and tree query helpers for deterministic Linux CI tests.
