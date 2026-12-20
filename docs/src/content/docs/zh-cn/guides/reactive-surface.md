---
title: 响应式 $params 画布与韧性流式 DSL
description: 端侧受策略校验的 $params 实时筛选排序、5 行增量 DSL Patch、意图契约裁剪与单组件故障隔离指南
---

在[声明式 Surface](/zh-cn/guides/declarative-surface/) 基础 JSON 协议（`surface/v1`）之上，`@svadmin/surface` 提供了受策略约束的客户端响应式参数运行时（`$params`）、韧性行级流式协议（`surface-dsl/v1`）以及按意图裁剪契约能力，实现**“一次生成画布，浏览器本地零模型往返（0 LLM Roundtrips）实时筛选、排序与分页”**。

## 核心能力与安全边界

| 能力模块 | 无头入口 (`@svadmin/surface`) | 安全与架构不变量 |
| --- | --- | --- |
| **响应式 `$params` 画布** | `resolveParameterizedSurfaceSpec`、`createSurfaceParamController`、`validateSurfaceParamBindings` | 所有参数绑定的过滤字段、排序字段与分页大小均在查询前重新通过 `SurfacePolicy`（`filterFields`、`sortFields`、`maxPageSize`）校验，越权立即失败关闭。 |
| **行级增量 DSL Patch** | `applySurfaceDslPatch`、`formatSurfaceDsl` | 多轮对话微调画布时仅需输出变更的 `root = ...` 与新增/修改节点（约 50~80 Tokens），合并后整棵 `SurfaceSpec` 重新执行完整 Schema 与策略校验。 |
| **流式自愈与单组件隔离** | `parseSurfaceDslResilient`、`createResilientSurfaceDslStream`、`repairSurfaceDsl` | 单个非安全性幻觉组件或属性偏差自动隔离至 `droppedWidgets`，其余合法兄弟组件照常渲染；任何 `resource_denied`、`field_denied` 或危险属性（`innerHTML`、`href`、`src`、`url`、`on*`、`__proto__`）立即整树失败关闭且零查询发出。 |
| **意图契约裁剪** | `sliceSurfaceContractForIntent`、`buildCompactSurfaceDslMessages` | 根据用户自然语言意图选取最相关的资源与组件子集构建紧凑函数签名提示词（通常节省 55%~80% 系统提示词体积），运行时仍由完整 `SurfacePolicy` 兜底。 |

## 1. 响应式 `$params` 参数绑定（端侧免模型重查）

通过 `SurfaceParamBindingsSpec` 将工具栏控件参数（`string`、`number`、`boolean`、`enum`）绑定到 `resource-list` 数据源的过滤条件、排序规则与每页条数。用户在 `SurfaceRenderer` 顶部工具栏切换筛选条件时，`resolveParameterizedSurfaceSpec` 会在浏览器本地执行标量校验、空值自动省略（默认 `omitWhenEmpty: true`）与 `maxPageSize` 钳制，并直接触发 `DataProvider.getList` 重查：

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
        label: '订单状态',
        defaultValue: '',
        options: ['', 'shipped', 'pending'],
      },
      {
        name: 'maxStock',
        kind: 'number',
        label: '库存上限 <=',
        defaultValue: 200,
        min: 1,
        max: 500,
      },
      {
        name: 'productKeyword',
        kind: 'string',
        label: '商品关键词',
        defaultValue: '',
      },
      {
        name: 'sortField',
        kind: 'enum',
        label: '排序字段',
        defaultValue: 'stock',
        options: ['stock', 'price'],
      },
      {
        name: 'sortOrder',
        kind: 'enum',
        label: '排序方向',
        defaultValue: 'asc',
        options: ['asc', 'desc'],
      },
      {
        name: 'pageSize',
        kind: 'number',
        label: '每页条数',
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
    'root = Surface("ops-canvas", "库存与履约监控画布", [src_products, src_orders], [w_kpi_products, w_kpi_orders, w_chart_stock, w_table_products], "md")',
    'src_products = Source({"id":"products","type":"resource-list","resource":"products","pageSize":6})',
    'src_orders = Source({"id":"orders","type":"resource-list","resource":"sales_orders","pageSize":6})',
    'w_kpi_products = Metric("kpi-products", {"label":"匹配商品数","format":"number"}, {"sourceId":"products","pointer":"/total"}, 6)',
    'w_kpi_orders = Metric("kpi-orders", {"label":"匹配订单数","format":"number"}, {"sourceId":"orders","pointer":"/total"}, 6)',
    'w_chart_stock = BarChart("chart-stock", {"title":"实时库存分布","labelField":"name","valueField":"stock","showValues":true}, {"sourceId":"products","pointer":"/items"}, 12)',
    'w_table_products = ResourceTable("table-products", {"title":"库存商品明细","columns":[{"field":"sku","label":"SKU"},{"field":"name","label":"名称"},{"field":"price","label":"单价","format":"number"},{"field":"stock","label":"库存","format":"number"}]}, {"sourceId":"products","pointer":"/items"}, 12)',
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

### 无头参数状态机（`createSurfaceParamController`）

在非组件层（如状态模块、单元测试或 WebMCP 页面工具回调）中，可直接调用 `createSurfaceParamController` 管理参数变更并精确获取受影响的 `sourceId` 列表：

```ts
import { createSurfaceParamController } from '@svadmin/surface';

const controller = createSurfaceParamController({
  baseSpec,
  bindings: paramBindings,
  catalog: defaultSurfaceCatalog,
  policy,
  onResolvedChange({ spec, params, affectedSourceIds }) {
    // 仅针对受影响的数据源刷新查询
    console.info('受影响的数据源:', affectedSourceIds, params, spec.surfaceId);
  },
});

controller.setParam('maxStock', 50);
controller.setParams({ sortField: 'price', sortOrder: 'desc' });
controller.resetParams();
```

## 2. 行级增量 DSL Patch（`applySurfaceDslPatch`）

多轮追问修改画布（例如“增加一个活跃仓库指标卡并把顶部 KPI 改为三列均分”）时，无需让模型重发整张仪表盘。`applySurfaceDslPatch` 会先将当前已校验的 `baseSpec` 通过 `formatSurfaceDsl` 序列化为规范标识符（数据源为 `src_<sourceId>`，组件为 `w_<widgetId>`，连字符自动归一为 `_`），再以 `allowOverwrite: true` 叠加增量语句：

```ts
import { applySurfaceDslPatch } from '@svadmin/surface';

const patchDsl = [
  'root = Surface("ops-canvas", "库存、订单与仓库监控画布", [src_products, src_orders, src_warehouses], [w_kpi_products, w_kpi_orders, w_kpi_warehouses, w_chart_stock, w_table_products], "md")',
  'src_warehouses = Source({"id":"warehouses","type":"resource-list","resource":"warehouses","pageSize":5})',
  'w_kpi_warehouses = Metric("kpi-warehouses", {"label":"活跃仓库数","format":"number"}, {"sourceId":"warehouses","pointer":"/total"}, 4)',
  'w_kpi_products = Metric("kpi-products", {"label":"匹配商品数","format":"number"}, {"sourceId":"products","pointer":"/total"}, 4)',
  'w_kpi_orders = Metric("kpi-orders", {"label":"匹配订单数","format":"number"}, {"sourceId":"orders","pointer":"/total"}, 4)',
].join('\n');

const patched = applySurfaceDslPatch(baseSpec, patchDsl, defaultSurfaceCatalog, policy);
if (patched.ok && patched.preview) {
  // 未修改的 w_chart_stock 与 w_table_products 自动保留并完成整树二次校验
  const nextSpec = patched.preview;
}
```

## 3. 流式语法自愈与单组件故障隔离

`createResilientSurfaceDslStream` 与 `parseSurfaceDslResilient` 在严格守住权限边界的前提下提升流式生成稳定性：

- **确定性语法修复（`autoRepair: true`）**：自动剥离外层 Markdown 代码围栏、行尾多余逗号/分号、非语义化样式噪音属性（`class`、`className`、`style`、`css`），并将越界整数 `columnSpan`（钳制至 `1..12`）与 `pageSize` 归一至策略上限。
- **单槽位故障隔离（`isolateWidgetErrors: true`）**：若模型在某一个槽位输出了未注册的幻觉组件或非安全性 Schema 偏差，仅将该组件移入 `droppedWidgets`（由 `SurfaceRenderer` 渲染紧凑隔离提示），其余已校验通过的组件保持流式展示。
- **安全越权整树失败关闭（Fail-Closed）**：一旦检测到 `resource_denied`、`field_denied`、原型链污染键或脚本/外链注入属性（`innerHTML`、`html`、`href`、`src`、`url`、`onClick` 等），立即终止解析并返回 `ok: false`，不发出任何数据请求。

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
    // 命中权限越权或根声明语法错误，立即失败关闭
    break;
  }
  // 渐进渲染已就绪组件与 step.pendingWidgets 骨架屏
  updatePreview(step.preview, step.pendingWidgets, step.droppedWidgets);
}

const finalResult = stream.finish();
```

## 4. 按意图裁剪契约与紧凑提示词（`sliceSurfaceContractForIntent`）

当宿主注册了数十个业务资源与自定义组件时，每轮全量下发 JSON Schema 会显著拉高首字延迟（TTFT）。`sliceSurfaceContractForIntent` 会按请求关键词对资源名、字段名与组件描述打分筛选（默认保底保留 `metric`、`resource-table` 等核心摘要组件），配合 `buildCompactSurfaceDslMessages` 输出单行函数签名契约：

```ts
import {
  buildCompactSurfaceDslMessages,
  sliceSurfaceContractForIntent,
} from '@svadmin/surface';

const request = '展示低库存商品柱状图与 SKU 库存明细表';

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

注意：裁剪仅作用于发送给模型的提示词预算；渲染阶段传给 `SurfaceRenderer` 的 `policy` 始终保持宿主的权威策略边界。

## 在线交互演示

在仓库根目录执行 `bun run --cwd example dev` 并访问 `/workspace/ecosystem`，即可在线体验响应式 `$params` 本地零模型重查、5 行增量 DSL Patch 叠加与单组件故障隔离，并与[二维超宽列 VirtualTable](/zh-cn/components/virtual-table/)、[组件语义槽位定制](/zh-cn/components/semantic-slots/)联动验证。

## 富容器、饼图与受控表单组件及跨组件联动

从 `@svadmin/surface/rich` 导入 `createRichSurfaceCatalog`（Node 服务端校验可使用 `@svadmin/surface/rich-contracts` 的 `createRichSurfaceDefinitions`），即可启用 `callout`、`tabs-container`、`collapse-container`、`pie-chart` 与 `surface-form`，并通过 `paramBindings.actions` 将扇区点击、页签切换或受控表单提交直接回写到 `$params`：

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

## 有界递归容器、声明式条件显隐（`visibleWhen`）、商业智能图表与 MCP App 沙箱桥接

`@svadmin/surface` 进一步支持最多 3 层深度的有界递归容器嵌套（`TabsContainer`、`CollapseContainer`、`SplitContainer`，编译期自动拦截环引用、未知子节点与单子节点多父级挂载）、基于 `$params` 的声明式条件显隐（`visibleWhen`）、支持 `textarea` / `date` / `required` / `min` / `max` 的受控表单，以及独立按需子路径 `@svadmin/surface/charts`（漏斗图 `funnel-chart`、雷达图 `radar-chart`、仪表盘 `gauge-chart`、双轴混合图 `dual-axes-chart`）：

```ts
import { createRichSurfaceCatalog } from '@svadmin/surface/rich';
import { createChartsSurfaceCatalog } from '@svadmin/surface/charts';
import { renderSurfaceMCPAppHtml } from '@svadmin/mcp';

const catalog = createChartsSurfaceCatalog(createRichSurfaceCatalog());

// 将已校验的 SurfaceSpec 与预取快照编译为自包含零外链 MCP App HTML 面板（ui://svadmin/surfaces/{id}）
const html = renderSurfaceMCPAppHtml({
  spec: validatedSurfaceSpec,
  data: resolvedSnapshots,
});
```

## 生成式画布转 Svelte 5 源码固化（`@svadmin/surface/codegen`）、受控写回与组件内流式骨架

- **一键编译为静态 Svelte 5 Runes 组件或区块清单**：通过独立子路径 `@svadmin/surface/codegen` 的 `compileSurfaceToSvelte`、`exportSurfaceAsRegistryBlock` 与 `exportSurfaceAsRegistryManifest`，可将已验证的 `SurfaceSpec`（含容器嵌套、`visibleWhen`、`$params`、图表与表格）直接固化为可纳入 Git 维护的 `.svelte` 源码，或导出为带 SHA-256 摘要的 `svadmin-block-registry/v1` 区块清单供 `@svadmin/create add block` 安装。
- **Fail-Closed 表单写回守卫（`SurfacePolicy.mutations` + `executeSurfaceMutation`）**：未在 `policy.resources[resource].mutations` 显式声明 `create` / `update` 时一律拒绝；配置后依次校验 `allowedFields` 字段白名单、可选 TypeBox `schema` 以及 `requireApproval: true` 人工审批改参二次校验，执行成功后 `SurfaceRenderer` 自动调用 `refresh()` 刷新关联数据源。
- **单组件内半闭合列/字段流式骨架（`extractPartialStreamingWidget`）**：当 `ResourceTable` 或 `SurfaceForm` 行尚未闭合 `)` 时，`createResilientSurfaceDslStream` 即可提取已闭合的 `columns[0..k]` 或 `fields[0..k]` 子项作为 `partialWidget`，由 `SurfaceRenderer` 提前渲染列头并在末尾附加脉冲骨架占位。
- **SEP-1865 双向宿主 JSON-RPC 与自适应高度**：`renderSurfaceMCPAppHtml` 内建 `window.addEventListener('message')` 响应宿主的 `ui/themeChanged`、`ui/updateData` 与 `ui/setParams`，并通过 `ResizeObserver` 自动上报 `ui/notifications/sizeChanged`。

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
