---
title: Declarative & OpenUI Surface (@svadmin/surface)
description: Render policy-constrained JSON & OpenUI dashboards with 119 Rich / 131 total widgets, 181 zero-eval stdlib functions, zero-style Svelte 5 codegen, and 8-channel IM compilers
---

`@svadmin/surface` renders policy-validated declarative JSON specs (`surface/v1`) and streaming positional OpenUI Lang programs using trusted, zero-`<style>` pure-Tailwind CSS v4 Svelte 5 widgets. Every document passes strict TypeBox and `SurfacePolicy` validation before any `DataProvider` query or mutation executes.

```bash
bun add @svadmin/surface @svadmin/core @svadmin/ui @tanstack/svelte-query svelte typebox
```

Import the self-contained Tailwind CSS v4 style entry once in `src/app.css`:

```css
@import "tailwindcss";
@import "@svadmin/ui/tailwind.css";
@import "@svadmin/surface/tailwind.css";
```

## Layered Subpath Architecture

| Entrypoint | Key Exports | Purpose |
| --- | --- | --- |
| `@svadmin/surface` | `validateSurfaceSpec`, `createSurfaceParamController`, `SURFACE_SCHEMA_VERSION`, `SurfacePolicy` | DOM-free schema/policy validation and reactive `$param` state machine |
| `@svadmin/surface/svelte` | `SurfaceRenderer`, `OpenUIDevtools`, `LiveOpenUISurfaceBridge`, `defaultSurfaceCatalog`, `styledSurfaceCatalog` | Browser Svelte 5 rendering, DevTools inspector, and catalog extension |
| `@svadmin/surface/rich` & `./business` & `./charts` | `119` Rich / `131` total widgets (`110` chat-safe + `9` desktop-only Rich + `12` base/business/chart) | Enterprise KPI, Gateway, Mesh mTLS, Vector Index, WORM Retention, K8s/CDN/Lineage/FORCE RLS, Design/A11y/Bundle/Handoff widgets |
| `@svadmin/surface/openui` & `./eval` | `parseReactiveOpenUISurface`, `buildCompactSurfaceOpenUIMessages`, `ALL_EXTENDED_STDLIB_FUNCTIONS` (`181` `@*` functions) | Streaming positional OpenUI DSL parser and prototype-safe zero-`eval` expression engine |
| `@svadmin/surface/codegen` | `compileSurfaceToSvelte` | Ejects validated `SurfaceSpec` canvases into zero-`<style>` pure-Tailwind Svelte 5 `.svelte` source blocks |
| `@svadmin/surface/channels` | 8-platform IM & email compilers | Compiles OpenUI surfaces into Slack Block Kit, Discord, Feishu/Lark, DingTalk, WeCom, Teams Adaptive Cards, Telegram, and Email HTML |
| `@svadmin/surface/web-component` | `registerOpenUISurfaceCustomElement` (`<svadmin-openui-surface>`) | Framework-agnostic W3C Custom Element wrapper for micro-frontends |
| `@svadmin/surface/server` & `./server/sqlite` | Server surface store & revision persistence | Durable artifact versioning and rollback storage |

## Render a Policy-Constrained Surface

```svelte
<script lang="ts">
  import type { SurfacePolicy, SurfaceSpec } from '@svadmin/surface';
  import {
    DEFAULT_SURFACE_CATALOG_VERSION,
    SurfaceRenderer,
  } from '@svadmin/surface/svelte';

  const policy = {
    resources: {
      products: {
        readFields: ['id', 'name', 'stock'],
        filterFields: ['stock', 'name'],
        sortFields: ['stock'],
        maxPageSize: 25,
      },
    },
  } satisfies SurfacePolicy;

  const spec = {
    schemaVersion: 'surface/v1',
    catalogVersion: DEFAULT_SURFACE_CATALOG_VERSION,
    surfaceId: 'inventory',
    title: 'Inventory',
    layout: { type: 'grid', columns: 12, gap: 'md' },
    dataSources: [
      { id: 'products', type: 'resource-list', resource: 'products', pageSize: 10 },
    ],
    widgets: [
      {
        id: 'stock',
        type: 'bar-chart',
        props: { title: 'Stock by Product', labelField: 'name', valueField: 'stock' },
        binding: { sourceId: 'products', pointer: '/items' },
        placement: { columnSpan: 12 },
      },
    ],
  } satisfies SurfaceSpec;

  let renderer = $state<{ refresh(sourceId?: string): Promise<void> }>();
</script>

<button type="button" onclick={() => renderer?.refresh()}>Refresh</button>
<SurfaceRenderer bind:this={renderer} {spec} {policy} />
```

## Security & Threat Model

All incoming JSON specs and streaming OpenUI DSL payloads are treated as untrusted data:

1. **Fail-Closed Policy Enforcement**: Unknown widget types, undeclared props, forbidden presentation keys (`innerHTML`, `style`, `on*`, `__proto__`), unauthorized resources, and unexposed fields fail validation with zero `DataProvider` queries executed.
2. **Zero-`eval` Expression AST**: Calculated columns, thresholds, and aggregations run strictly through a closed AST interpreter backed by `181` prototype-safe `@*` stdlib functions (`@ContrastRatio`, `@WcagComplianceGrade`, `@ErrorRatePct`, `@RecallGapPct`, `@CacheHitRatio`, `@PoolSaturation`, `@Fnv1aHash`, etc.) — `new Function` and `eval` are prohibited.
3. **Approval-Gated Mutations**: Any write action declared inside an interactive surface must match an allowlisted mutation binding and pass `SurfaceMutationApprovalRequest` confirmation before calling `DataProvider`.

See [Reactive `$params` Surface](/guides/reactive-surface/) and [Design-System MCP & OpenUI](/guides/ai-mcp-and-openui/) for streaming DSL and client-side cross-filtering.
