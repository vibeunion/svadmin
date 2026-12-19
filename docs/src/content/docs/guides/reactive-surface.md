---
title: Reactive $params Surface & Resilient DSL
description: Client-side policy-validated $params filtering and sorting, 5-line incremental DSL patching, intent contract slicing, and single-widget fault isolation
---

Building on the foundational [Declarative Surface](/guides/declarative-surface/) JSON contract (`surface/v1`), `@svadmin/surface` provides a reactive client-side parameter runtime (`$params`), a resilient line-streaming DSL (`surface-dsl/v1`), and intent-driven prompt slicing so operational canvases **generate once and filter or sort locally with zero extra LLM roundtrips**.

## Capabilities & Security Boundaries

| Capability | Headless Entry (`@svadmin/surface`) | Security Invariant |
| --- | --- | --- |
| **Reactive `$params` Canvas** | `resolveParameterizedSurfaceSpec`, `createSurfaceParamController`, `validateSurfaceParamBindings` | Every bound filter, sorter, and `pageSize` is re-validated against `SurfacePolicy` (`filterFields`, `sortFields`, `maxPageSize`) before querying `DataProvider`. |
| **Line-Level Incremental Patch** | `applySurfaceDslPatch`, `formatSurfaceDsl` | Follow-up turns emit only changed `root = ...` and added/updated declarations (~50–80 tokens); the merged `SurfaceSpec` passes full schema and policy validation. |
| **Resilient Streaming & Fault Isolation** | `parseSurfaceDslResilient`, `createResilientSurfaceDslStream`, `repairSurfaceDsl` | Single non-security widget hallucinations are quarantined into `droppedWidgets` while valid siblings render; `resource_denied`, `field_denied`, and XSS/forbidden keys (`innerHTML`, `href`, `src`, `url`, `on*`, `__proto__`) fail closed across the entire surface. |
| **Intent Contract Slicing** | `sliceSurfaceContractForIntent`, `buildCompactSurfaceDslMessages` | Trims system prompt signatures to the top matching resources and widget definitions (typically 55%–80% fewer prompt characters) without relaxing runtime `SurfacePolicy` checks. |

## 1. Reactive `$params` Bindings (Zero LLM Roundtrips)

Bind UI toolbar parameters (`string`, `number`, `boolean`, `enum`) to `resource-list` filters, sorters, and page sizes through `SurfaceParamBindingsSpec`. When a user changes a filter or sort order in `SurfaceRenderer`, `resolveParameterizedSurfaceSpec` coerces primitives, omits empty optional filters (`omitWhenEmpty: true` by default), clamps `pageSize` to `SurfacePolicy.maxPageSize`, and triggers a fresh `DataProvider.getList` call locally:

```svelte
<script lang="ts">
  import {
    parseSurfaceDslResilient,
    resolveParameterizedSurfaceSpec,
    type SurfaceParamBindingsSpec,
    type SurfaceParamValues,
    type SurfacePolicy,
  } from '@svadmin/surface';
  import {
    SurfaceRenderer,
    defaultSurfaceCatalog,
  } from '@svadmin/surface/svelte';

  const policy: SurfacePolicy = {
    resources: {
      products: {
        readFields: ['id', 'sku', 'name', 'price', 'stock'],
        filterFields: ['stock', 'name'],
        sortFields: ['stock', 'price'],
        maxPageSize: 25,
      },
      sales_orders: {
        readFields: ['id', 'orderNumber', 'customerName', 'status', 'totalAmount'],
        filterFields: ['status'],
        sortFields: ['totalAmount'],
        maxPageSize: 25,
      },
    },
  };

  const paramBindings: SurfaceParamBindingsSpec = {
    params: [
      {
        name: 'orderStatus',
        kind: 'enum',
        label: 'Order Status',
        defaultValue: '',
        options: ['', 'shipped', 'pending'],
      },
      {
        name: 'maxStock',
        kind: 'number',
        label: 'Max Stock <=',
        defaultValue: 200,
        min: 1,
        max: 500,
      },
      {
        name: 'productKeyword',
        kind: 'string',
        label: 'Keyword',
        defaultValue: '',
      },
      {
        name: 'sortField',
        kind: 'enum',
        label: 'Sort By',
        defaultValue: 'stock',
        options: ['stock', 'price'],
      },
      {
        name: 'sortOrder',
        kind: 'enum',
        label: 'Direction',
        defaultValue: 'asc',
        options: ['asc', 'desc'],
      },
      {
        name: 'pageSize',
        kind: 'number',
        label: 'Page Size',
        defaultValue: 6,
        min: 1,
        max: 25,
      },
    ],
    filters: [
      { sourceId: 'orders', field: 'status', operator: 'eq', paramName: 'orderStatus' },
      { sourceId: 'products', field: 'stock', operator: 'lte', paramName: 'maxStock' },
      { sourceId: 'products', field: 'name', operator: 'contains', paramName: 'productKeyword' },
    ],
    sorts: [
      {
        sourceId: 'products',
        fieldParam: 'sortField',
        orderParam: 'sortOrder',
        defaultField: 'stock',
        defaultOrder: 'asc',
      },
    ],
    pageSizes: [
      { sourceId: 'products', paramName: 'pageSize' },
      { sourceId: 'orders', paramName: 'pageSize' },
    ],
  };

  const baseDsl = [
    'root = Surface("ops-canvas", "Inventory & Orders", [src_products, src_orders], [w_kpi_products, w_kpi_orders, w_chart_stock, w_table_products], "md")',
    'src_products = Source({"id":"products","type":"resource-list","resource":"products","pageSize":6})',
    'src_orders = Source({"id":"orders","type":"resource-list","resource":"sales_orders","pageSize":6})',
    'w_kpi_products = Metric("kpi-products", {"label":"Matched SKUs","format":"number"}, {"sourceId":"products","pointer":"/total"}, 6)',
    'w_kpi_orders = Metric("kpi-orders", {"label":"Matched Orders","format":"number"}, {"sourceId":"orders","pointer":"/total"}, 6)',
    'w_chart_stock = BarChart("chart-stock", {"title":"Stock by SKU","labelField":"name","valueField":"stock","showValues":true}, {"sourceId":"products","pointer":"/items"}, 12)',
    'w_table_products = ResourceTable("table-products", {"title":"Filtered Products","columns":[{"field":"sku","label":"SKU"},{"field":"name","label":"Product"},{"field":"price","label":"Price","format":"number"},{"field":"stock","label":"Stock","format":"number"}]}, {"sourceId":"products","pointer":"/items"}, 12)',
  ].join('\n');

  let paramValues = $state<SurfaceParamValues>({
    orderStatus: '',
    maxStock: 200,
    productKeyword: '',
    sortField: 'stock',
    sortOrder: 'asc',
    pageSize: 6,
  });

  const parsed = parseSurfaceDslResilient(baseDsl, defaultSurfaceCatalog, policy);
  const activeSpec = $derived.by(() => {
    if (!parsed.ok || !parsed.preview) return null;
    const resolved = resolveParameterizedSurfaceSpec(
      parsed.preview,
      paramBindings,
      paramValues,
      defaultSurfaceCatalog,
      policy,
    );
    return resolved.ok ? resolved.value : parsed.preview;
  });
</script>

{#if activeSpec}
  <SurfaceRenderer
    spec={activeSpec}
    {policy}
    catalog={defaultSurfaceCatalog}
    droppedWidgets={parsed.droppedWidgets}
    {paramBindings}
    {paramValues}
    onParamChange={(next) => { paramValues = next; }}
  />
{/if}
```

### Headless Controller (`createSurfaceParamController`)

Outside Svelte components (for example in state stores, tests, or WebMCP tools), use `createSurfaceParamController` to mutate parameters and inspect affected `sourceId` targets deterministically:

```ts
import { createSurfaceParamController } from '@svadmin/surface';

const controller = createSurfaceParamController({
  baseSpec,
  bindings: paramBindings,
  catalog: defaultSurfaceCatalog,
  policy,
  onResolvedChange({ spec, params, affectedSourceIds }) {
    // Only affectedSourceIds need targeted DataProvider re-fetching
    console.info('Updated sources:', affectedSourceIds, params, spec.surfaceId);
  },
});

controller.setParam('maxStock', 50);
controller.setParams({ sortField: 'price', sortOrder: 'desc' });
controller.resetParams();
```

## 2. Line-Level Incremental Patching (`applySurfaceDslPatch`)

When refining an existing canvas in multi-turn chat, regenerating the entire dashboard wastes tokens and introduces layout flicker. `applySurfaceDslPatch` serializes the validated `baseSpec` via `formatSurfaceDsl` using canonical identifiers (`src_<sourceId>` and `w_<widgetId>` with non-identifier characters normalized to `_`), then overlays 1..N patch lines with `allowOverwrite: true`:

```ts
import { applySurfaceDslPatch } from '@svadmin/surface';

const patchDsl = [
  'root = Surface("ops-canvas", "Inventory, Orders & Warehouses", [src_products, src_orders, src_warehouses], [w_kpi_products, w_kpi_orders, w_kpi_warehouses, w_chart_stock, w_table_products], "md")',
  'src_warehouses = Source({"id":"warehouses","type":"resource-list","resource":"warehouses","pageSize":5})',
  'w_kpi_warehouses = Metric("kpi-warehouses", {"label":"Active Warehouses","format":"number"}, {"sourceId":"warehouses","pointer":"/total"}, 4)',
  'w_kpi_products = Metric("kpi-products", {"label":"Matched SKUs","format":"number"}, {"sourceId":"products","pointer":"/total"}, 4)',
  'w_kpi_orders = Metric("kpi-orders", {"label":"Matched Orders","format":"number"}, {"sourceId":"orders","pointer":"/total"}, 4)',
].join('\n');

const patched = applySurfaceDslPatch(baseSpec, patchDsl, defaultSurfaceCatalog, policy);
if (patched.ok && patched.preview) {
  // Unchanged widgets (w_chart_stock, w_table_products) and sources are preserved automatically
  const nextSpec = patched.preview;
}
```

## 3. Streaming Resilience & Single-Widget Fault Isolation

`createResilientSurfaceDslStream` and `parseSurfaceDslResilient` repair minor LLM formatting noise and isolate non-security single-widget faults without lowering the authorization boundary:

- **Deterministic auto-repair (`autoRepair: true`)**: Strips outer Markdown fences, trailing commas/semicolons, non-semantic presentation props (`class`, `className`, `style`, `css`), and clamps out-of-range integer `columnSpan` (`1..12`) or `pageSize` values.
- **Slot-level fault isolation (`isolateWidgetErrors: true`)**: If one widget calls an unregistered widget name or fails non-security TypeBox props validation, only that slot is moved into `droppedWidgets` (`SurfaceRenderer` renders a compact warning notice while all valid sibling widgets continue streaming).
- **Fail-closed security enforcement**: Any `resource_denied`, `field_denied`, prototype pollution key, or script-bearing prop (`innerHTML`, `html`, `href`, `src`, `url`, `onClick`, etc.) aborts the entire surface immediately with `ok: false` and zero queries executed.

```ts
import { createResilientSurfaceDslStream } from '@svadmin/surface';

const stream = createResilientSurfaceDslStream({
  catalog: defaultSurfaceCatalog,
  policy,
  autoRepair: true,
  isolateWidgetErrors: true,
});

for await (const chunk of llmTextStream) {
  const step = stream.push(chunk);
  if (!step.ok) {
    // Fail-closed security or root syntax error
    break;
  }
  // Render progressive preview + skeleton slots for step.pendingWidgets
  updatePreview(step.preview, step.pendingWidgets, step.droppedWidgets);
}

const finalResult = stream.finish();
```

## 4. Intent-Driven Contract Slicing (`sliceSurfaceContractForIntent`)

Large enterprise apps often expose dozens of resources and custom catalog widgets. Sending every schema on every turn inflates prompt latency. `sliceSurfaceContractForIntent` scores resources and widgets against the user's natural-language request (always retaining essential summary primitives such as `metric` and `resource-table`) and pairs with `buildCompactSurfaceDslMessages`:

```ts
import {
  buildCompactSurfaceDslMessages,
  sliceSurfaceContractForIntent,
} from '@svadmin/surface';

const request = 'Show low-stock products bar chart and SKU inventory table';

const sliced = sliceSurfaceContractForIntent({
  request,
  catalog: defaultSurfaceCatalog,
  policy: fullAppSurfacePolicy,
  maxResources: 3,
});

const messages = buildCompactSurfaceDslMessages(
  request,
  sliced.catalog,
  sliced.policy,
  { presentation: 'chat' },
);
```

Keep passing the full host `SurfacePolicy` to `SurfaceRenderer` at render time—slicing optimizes LLM prompt budgets, while `SurfaceRenderer` remains the authoritative runtime gate.

## Interactive Showcase

Run `bun run --cwd example dev` and open `/workspace/ecosystem` to inspect reactive `$params` re-queries, the 5-line incremental DSL patch toggle, and single-widget fault isolation side by side with [2D VirtualTable](/components/virtual-table/) and [Semantic DOM Slots](/components/semantic-slots/).

## Rich Container, Pie Chart & Controlled Form Widgets

Import `createRichSurfaceCatalog` from `@svadmin/surface/rich` (or `createRichSurfaceDefinitions` from `@svadmin/surface/rich-contracts` for server/Node validation) to enable `callout`, `tabs-container`, `collapse-container`, `pie-chart`, and `surface-form`, and wire cross-widget click-to-`$params` drill-down with `paramBindings.actions`:

```ts
import { createRichSurfaceCatalog } from '@svadmin/surface/rich';
import type { SurfaceParamBindingsSpec } from '@svadmin/surface';

const catalog = createRichSurfaceCatalog();

const paramBindings: SurfaceParamBindingsSpec = {
  params: [
    { name: 'regionFilter', kind: 'enum', defaultValue: null, options: [null, 'APAC', 'EU'] },
  ],
  filters: [
    { sourceId: 'ordersSrc', field: 'region', operator: 'eq', paramName: 'regionFilter' },
  ],
  actions: [
    { widgetId: 'revenuePie', event: 'select-record', paramMap: { region: 'regionFilter' } },
    { widgetId: 'regionTabs', event: 'select-record', paramMap: { tabKey: 'regionFilter' } },
    { widgetId: 'scenarioForm', event: 'submit-values', paramMap: { regionInput: 'regionFilter' } },
  ],
};
```

## Bounded Recursive Containers, Conditional `visibleWhen`, BI Charts & MCP App Compiler

`@svadmin/surface` supports bounded recursive container composition up to depth 3 (`TabsContainer`, `CollapseContainer`, `SplitContainer`—with compile-time cycle, unknown-child, and multi-parent rejection), declarative `$params`-driven `visibleWhen` predicates, extended `surface-form` fields (`textarea`, `date`, `required`, `min`, `max`), and the tree-shakable `@svadmin/surface/charts` subpath (`funnel-chart`, `radar-chart`, `gauge-chart`, `dual-axes-chart` with click-to-`$params` drill-down):

```ts
import { createRichSurfaceCatalog } from '@svadmin/surface/rich';
import { createChartsSurfaceCatalog } from '@svadmin/surface/charts';
import { renderSurfaceMCPAppHtml } from '@svadmin/mcp';

const catalog = createChartsSurfaceCatalog(createRichSurfaceCatalog());

// Compile a validated SurfaceSpec + prefetched snapshots into a self-contained MCP App HTML view (ui://svadmin/surfaces/{id})
const html = renderSurfaceMCPAppHtml({
  spec: validatedSurfaceSpec,
  data: resolvedSnapshots,
});
```

## Surface-to-Svelte 5 Codegen (`@svadmin/surface/codegen`), Guarded Mutations & Intra-Widget Streaming

- **Eject generative canvases to Svelte 5 Runes or Block Registry manifests**: Import `compileSurfaceToSvelte`, `exportSurfaceAsRegistryBlock`, and `exportSurfaceAsRegistryManifest` from `@svadmin/surface/codegen` to compile any validated `SurfaceSpec` (recursive containers, `visibleWhen`, `$params`, charts, tables, forms) into clean `.svelte` Runes components or `svadmin-block-registry/v1` manifests with FIPS 180-4 SHA-256 digests.
- **Fail-closed `SurfaceFormWidget` writeback (`SurfacePolicy.mutations` + `executeSurfaceMutation`)**: Mutations remain denied unless explicitly whitelisted under `policy.resources[resource].mutations.create` / `update` with `allowedFields`, optional TypeBox `schema`, and optional `requireApproval: true` HITL editing + re-validation; `SurfaceRenderer` automatically calls `refresh()` on bound sources upon commit.
- **Intra-widget partial prop streaming (`extractPartialStreamingWidget`)**: While an open `ResourceTable` or `SurfaceForm` statement is still streaming mid-line, `createResilientSurfaceDslStream` surfaces already-closed `columns[0..k]` or `fields[0..k]` via `partialWidget`, enabling `SurfaceRenderer` to render progressive headers with an inline trailing pulse shimmer.
- **Bidirectional SEP-1865 MCP-App JSON-RPC**: `renderSurfaceMCPAppHtml` handles host `ui/themeChanged`, `ui/updateData`, and `ui/setParams` messages while reporting live iframe dimensions via `ResizeObserver` (`ui/notifications/sizeChanged`).

```ts
import {
  compileSurfaceToSvelte,
  exportSurfaceAsRegistryManifest,
} from '@svadmin/surface/codegen';

const artifact = compileSurfaceToSvelte(validatedSurfaceSpec, {
  componentName: 'RevenueAuditCockpit',
  paramBindings,
});

const registryManifest = exportSurfaceAsRegistryManifest(validatedSurfaceSpec, {
  blockName: 'revenue-audit-cockpit',
  category: 'ai',
});
```
