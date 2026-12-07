---
title: Lite SSR 与组件对齐架构
description: 零 JS 服务端渲染降级方案、IE11 兼容纯 CSS 基线与 100% 组件对齐架构
---

`@svadmin/lite` 是 svadmin 体系中的服务端渲染（SSR）、零客户端 JS（Zero-JS）管理端组件库。它与 `@svadmin/core` 及 `@svadmin/ui` 完全共享相同的 `DataProvider`、`AuthProvider`、`Resource` 和 `FieldDefinition` 契约。

该包专门为政企客户、内网安全环境、老旧终端（如 IE11）以及弱网/低性能设备设计，通过原生 HTML 表单与链接提供完整的 CRUD 管理能力，无需在客户端运行复杂的 JavaScript 框架运行时。

---

## 架构本质：Lite 到底是什么？

在评估技术方案与架构边界时，首先需要明确 Lite 的本质与定位：

| 核心问题 | 架构本质事实 |
|---|---|
| **是做了一套 Tailwind IE11 吗？** | **不是。** Tailwind v4 面向现代浏览器设计。Lite 采用完全独立、自包含的 `lite.css`（约 19KB），基于标准 CSS Flexbox 实现，**完全不使用 CSS 变量（CSS Custom Properties）、不使用 CSS Grid、不使用现代伪类**（如 `:is()`、`:where()`、`:has()`、`:focus-visible`）。 |
| **是做了一套 shadcn-ui IE11 吗？** | **不是。** shadcn-svelte 依赖客户端 JS 运行时、Bits/Melt UI 状态机、动态 Portal 浮层及现代 CSS 变量。Lite 将其全量替换为**原生语义化 HTML 元素**（`<form method="POST">`、`<a>`、`<select>`、`<input>`）与纯 CSS 锚点（Fragment Target `#modal`）交互。 |
| **仅仅是我们组件的 IE11 适配吗？** | **是的，且是一套完整的无依赖管理端渲染层。** 核心是在服务端完成所有数据加载、表单验证与 HTML 拼装（SvelteKit SSR 配合 `csr = false`），输出的纯 HTML 页面在任意老旧浏览器中均可正常浏览与提交。 |
| **建议抽离出独立仓库维护吗？** | **强烈不建议独立建仓，建议保持 Monorepo 子包。** 保留在主仓库作为 `packages/lite`（`@svadmin/lite`）能够确保与 `@svadmin/core` 的数据契约、资源定义、表单 Schema 保持 100% 同步更新，避免跨仓库版本漂移与维护成本倍增。 |

---

## 组件体系与清单对齐

当前对齐清单的 **179/179 项**均已归类为直接适配、语义降级或仅 SPA。
清单覆盖率不是发布口径，推进时应跟踪三个数字：1:1 对齐率、语义降级率，以及在行为测试中具备断言预算的映射组件数。判定标准、字段 input-domain 规则与"只读仪表盘"定位见 `docs/components/parity.md`、`docs/architecture/lite-field-parity-criteria.md`、`docs/architecture/ssr-dashboard-boundaries.md`、`docs/architecture/ssr-widget-positioning.md` 与 `docs/architecture/ssr-rich-content-boundaries.md`。

### 模块对齐看板

```
===============================================================
       @svadmin/ui ↔ @svadmin/lite 组件对齐进度看板
===============================================================
  [fields]        46/46 (100.0%)  [██████████████]
  [buttons]       10/10 (100.0%)  [██████████████]
  [pages]          18/18 (100.0%)  [██████████████]
  [layout]        25/25 (100.0%)  [██████████████]
  [widgets]       37/37 (100.0%)  [██████████████]
  [advanced]      43/43 (100.0%)  [██████████████]
---------------------------------------------------------------
  清单映射覆盖率: 100% (179/179)
  - 1:1 对齐 (Exact): 110 (61.5%)
  - 语义降级 (Fallback): 67 (37.4%)
  - 免适配 (SPA Only): 2
  - 待补齐 (Missing): 0
  行为断言覆盖: 140/179 (78.2%) · 仅被引用: 0
  字段 1:1: 42/46 (91.3%) · 控件 1:1: 15/37 (40.5%，按设计只读)
===============================================================
```


`LiteQRCode` 采用子路径按需导出：组件内部静态引入可选 peer dependency `qrcode`，因此根入口在未安装该依赖时依然可导入。仅在需要渲染二维码时安装并直接引入组件：

```ts
import LiteQRCode from '@svadmin/lite/components/LiteQRCode.svelte';
```

### 组件分类清单

1. **核心页面 (Pages - 18 个)**:
   - `LiteListPage`、`LiteCreatePage`、`LiteEditPage`、`LiteShowPage`、`LiteLogin`、`LiteRegisterPage`、`LiteForgotPasswordPage`、`LiteUpdatePasswordPage`、`LiteProfilePage`、`LiteMasterDetailView`、`LitePrintableBill`、`LitePdfDocumentViewer`、`LitePagination`、`LiteSkeleton`。
2. **字段与复合选择器组件 (Fields - 46 个)**:
   - **文本与数值类**: `LiteTextField`、`LiteNumberField`、`LiteCurrencyField`、`LitePercentField`、`LitePhoneField`、`LiteEmailField`、`LiteUrlField`、`LiteRatingField`、`LiteCopyField`。
   - **选项与关联类**: `LiteBooleanField`、`LiteDateField`、`LiteDateRangeField`、`LiteSelectField`、`LiteMultiSelectField`、`LiteTreeSelect`、`LiteCascader`、`LiteTagField`、`LiteRelationField`。
   - **媒体与复杂数据**: `LiteAvatarField`、`LiteImageField`、`LiteFileField`、`LiteJsonField`、`LiteArrayField`、`LiteDynamicFormList`、`LiteTransfer`、`LiteImageCropper`、`LiteJsonSchemaForm`、`LiteMentionsInput`、`LiteSignaturePad`。
   - **语义降级字段**: `LiteCodeField`、`LiteMarkdownField`、`LiteRichTextField`、`LiteFileUpload`。
   - **验证与建议**: `LiteOtpInput`、`LiteTwoFactorStepper`、`LiteAutoComplete`。
3. **操作按钮 (Buttons - 10 个)**:
   - `LiteListButton`、`LiteCreateButton`、`LiteEditButton`、`LiteShowButton`、`LiteCloneButton`（原生 `<a>` 链接）。
   - `LiteDeleteButton`（纯 CSS 锚点弹窗确认 + 原生 POST 表单）。
   - `LiteSaveButton`、`LiteRefreshButton`、`LiteExportButton`、`LiteImportButton`。
4. **布局与导航 (Layout - 25 个)**:
   - `LiteLayout`、`LiteSidebar`、`LiteHeader`、`LiteBreadcrumbs`、`LiteCanAccess`、`LiteErrorBoundary`、`LiteSplitPaneLayout`、`LiteMultiTabKeepAlive`。
   - `LitePageHeader`、`LiteStatusTabs`、`LiteMenu`、`LiteAnchor`、`LiteAffix`、`LiteCollapse`、`LiteLink`、`LiteSpace`、`LiteGrid`、`LiteResizeBox`、`LiteFloatButton`、`LiteBackTop`、`LitePagination`。
   - 客户端主题切换（`ThemeToggle` / `ThemeSettingsDrawer`）明确为仅 SPA 能力；Lite 使用固定 Slate/Indigo 配色。`LiteTabs` 与 `LiteEmptyState` 仍作为 SSR 基础组件提供，但不计入对齐矩阵条目。
5. **挂件与图表 (Widgets & Charts - 47 个)**:
   - `LiteStatsCard`、`LiteMetricStrip`、`LiteAnomalyBadge`、`LiteBadge`、`LiteStatusBadge`、`LiteItemList`、`LiteStatistic`、`LiteCountdown`、`LiteTimeline`、`LiteCalendar`、`LiteCarousel`、`LiteImage`、`LiteImagePreview`、`LiteVideoPlayer`、`LiteQRCode`、`LiteMediaThumbnail`、`LiteSkeleton`、`LiteSpin`、`LiteProgress`（KPI、媒体、时间与加载状态）。
   - `LiteBarChart`、`LiteLineChart`、`LitePieChart`、`LiteAreaChart`、`LiteScatterChart`、`LiteRadarChart`、`LiteGaugeChart`、`LiteFunnelChart`、`LiteHeatmapChart`、`LiteWaterfallChart`、`LiteRoseChart`、`LiteDonutChart`、`LiteBulletChart`、`LiteDualAxesChart`、`LiteRadialBarChart`、`LiteLiquidChart`（服务端 SVG/HTML 或有界数据表降级）。
   - `LiteBoxPlotChart`、`LiteBubbleChart`、`LiteCalendarHeatmapChart`、`LiteCandlestickChart`、`LiteChordChart`、`LiteGraphChart`、`LiteHistogramChart`、`LiteSunburstChart`、`LiteTreemapChart`、`LiteWordCloudChart` 提供统计、拓扑、层级与词频的服务端降级，并保留可访问数据表。
   - `LitePresenceAvatarGroup`、`LiteGanttChart`、`LiteOfflineSyncBanner`（服务端存在感、排期与离线状态）。
   - `LiteInsightCard` 继续作为 Lite 独有的 SSR 基础组件提供，不计入 `@svadmin/ui` 对齐矩阵。
6. **高级交互与查询构造器 (Advanced UX - 43 个)**:
   - `LiteTable`（原生排序表格、横向滚动与可选固定边缘/操作列）。
   - `LiteConfirmDialog`、`LiteFilterBuilder`、`LiteDrawerForm`、`LiteModalForm`、`LiteVirtualTable`（原生表格输出，不提供 SPA 虚拟窗口；服务端应分页或限制数据量）。
   - `LiteInlineEdit`、`LiteAutoSaveIndicator`、`LiteToast`、`LiteUndoableNotification`（服务端语义降级）。
   - `LiteWatermark`、`LiteColumnSettings`、`LiteImportWizard`、`LiteColumnHeaderFilter`、`LiteTreeTable`、`LiteSensitiveDataMask`、`LiteApprovalActionCard`。
   - `LiteTreeTable` 输出传入的完整层级树，不提供 SPA 展开折叠、选择、半选或层级键盘导航；服务端必须校验树结构并限制节点量。
   - `LiteStepForm`、`LiteTableSummary`、`LiteVersionDiffViewer`、`LiteEditableTable`、`LiteDraggableRowTable`、`LiteMediaLibraryModal`、`LiteActivityFeed`。
   - `LiteKanbanBoard`、`LitePivotTable`、`LiteCanvasAnnotation`、`LiteSpreadsheetView`、`LiteDecisionTable`。
   - `LiteSpreadsheetView` 是有界原生表单降级，不提供 SPA 公式计算、交互切表或客户端导出；服务端承接这些操作。
   - `LiteCommentThread`、`LiteTour`、`LiteNotificationCenter`、`LiteDetailDrawer`、`LitePopconfirm`、`LiteRowActions`、`LiteTree`、`LiteResult` 提供服务端协作、披露与导航降级。
   - `DevTools` 明确为仅 SPA 组件，不提供 Lite 对应物。
   - 企业运营波次：`LitePricingCard`、`LitePricingTable`、`LiteUsageCard`、`LiteQuotaProgressBar`、`LiteServerStatusGrid`、`LiteSslCertificateMonitorCard`、`LiteSsoConnectionStudio`、`LiteSsoSpMetadataPanel`、`LiteIpAccessRuleEditor`、`LiteRoleSwitcher`、`LiteDataRetentionPolicyEditor`、`LiteFieldMappingBuilder`、`LiteDataImportPipeline`、`LitePrintPreviewModal`、`LitePrintTemplateDesigner`、`LiteExcelExportButton`、`LiteHotkeysHelpModal`、`LiteAuditSnapshotCapture`、`LiteApprovalTimeline`、`LiteAccessRevocationMatrix`、`LiteContractClauseDiffViewer`、`LiteElectronicSealInspector`、`LiteMediaAuthenticityAuditCard`、`LiteMediaGallery`、`LiteOrgTreePicker`、`LiteTreeTransfer`、`LiteShiftScheduler`、`LiteWorkflowProcessCard`、`LiteServiceDeskTicketCard`、`LiteRateLimitPolicyPanel`、`LiteDataFreshnessIndicator`、`LiteContentModerationCenter`、`LiteSensitiveWordAuditor`、`LiteCannedResponsePicker`、`LiteNumberRoll`、`LiteWidgetContainer` 提供服务端摘要与表格；编辑、实时轮询、拖拽与草稿流程仍由 SPA 承接。
   - 基础原语波次：`LiteRow`/`LiteCol`/`LiteFlex`/`LiteDivider`、`LiteLayoutContent`/`LiteLayoutFooter`、`LitePageSection`/`LiteSectionHeader`/`LitePageToolbar`、`LiteButtonGroup`/`LiteDropdownButton`/`LiteTooltipButton`、`LiteCheckCard`/`LiteCheckCardGroup`、`LiteTypography`/`LiteRibbon`/`LiteDescriptionList`、`LiteTableToolbar`/`LiteFilterTagBar`/`LiteDirectoryTree`/`LiteMarquee`/`LiteCopyableText`/`LiteInputGroup`。当新的 UI 公开导出既没有映射、也没有在 `PARITY_REFERENCE_EXCLUSIONS` 中记录原因时，`bun run check:parity:verify` 会直接失败。
   - 原生输入波次：`LitePasswordInput`、`LiteNumberInput`、`LiteMoneyInput`、`LitePercentInput`、`LitePhoneInput`、`LiteDigitRangeInput`、`LiteDateRangeInput`、`LiteDateTimeInput`、`LiteTimeInput`、`LiteTimeRangePicker`、`LiteComboboxInput`、`LiteRadioItem`、`LiteImportDropzone`、`LiteFileList` 统一使用 `lite-input` 基线与原生 name 提交；富弹层、远程搜索与拖拽上传仍由 SPA 承接。
   - 组合件波次：`LiteDateTimeRangePicker`、`LiteBatchActionBar`、`LiteBatchEditModal`、`LiteFooterToolbar`、`LiteFilterToolbar`、`LiteDataState`、`LiteDataTableShell`、`LiteFormItem`、`LiteProFormFieldSet`、`LiteOverflow`、`LiteCursorListFooter`、`LiteSavedViewsMenu`、`LiteSecurityEventTable`、`LiteSplitNavigationRail`。表头拖拽、依赖图与虚拟列表仍明确标记为 `spa_only` 边界。
   - 最终清点波次：`LiteSettingsPanel`、`LiteIcon`、`LiteFeatureFlagStudio`、`LiteGatewayRouteEditor`、`LiteI18nStudio`、`LiteRealtimeMonitorView`、`LiteAudioVisualInspector`、`LiteEmployeeOffboardingAuditor`、`LiteTrafficTopologyInspector`、`LiteWorkflowDesigner`、`LitePivotDrilldown`、`LiteExcelImportWizard` 承接服务端快照；生成器、Provider 与虚拟/媒体网格明确保留为 `spa_only`，所有公开 `.svelte` 导出现已全部纳入矩阵。

---

## 双轨部署架构（Dual-Track）

推荐的生产实践是**双轨同构部署**：现代浏览器默认访问基于 `@svadmin/ui` 的单页应用（SPA），当检测到 IE11 等老旧浏览器或特殊访问参数时，在服务端自动路由至 `@svadmin/lite`。

```
                   [ 客户端 HTTP 请求 ]
                            |
                   [ SvelteKit 服务端 Hook ]
                            |
             +--------------+--------------+
             |                             |
       现代浏览器 (Chrome/Edge/Safari)     老旧浏览器 (IE11 / 极简模式)
             |                             |
      /admin/* 现代 SPA 路由          /lite/* 极简 SSR 路由
      @svadmin/ui                   @svadmin/lite
      Svelte 5 + Tailwind v4        纯 HTML + lite.css (零 JS)
```

> **SvelteKit 3**：`$lib` 已被 `#lib` 子路径导入取代。请在 `package.json` 中声明（SvelteKit 2 项目可运行 `npx sv migrate sveltekit-3` 自动添加）：
>
> ```json
> { "imports": { "#lib": "./src/lib/index.js", "#lib/*": "./src/lib/*" } }
> ```

### 1. 声明 Lite 路由为纯服务端渲染

在 `/lite/+layout.ts` 中禁用客户端 Hydration：

```typescript
// src/routes/lite/+layout.ts
export const ssr = true;
export const csr = false;
```

### 2. 编写服务端数据加载器与 Action

```typescript
// src/routes/lite/posts/+page.server.ts
import { createListLoader, createCrudActions } from '@svadmin/lite';
import { dataProvider, resources } from '#lib/admin.js';

const postsResource = resources.find(r => r.name === 'posts')!;

export const load = createListLoader(dataProvider, postsResource);
export const actions = createCrudActions(dataProvider, postsResource);
```

### 3. 页面视图组件

```svelte
<!-- src/routes/lite/posts/+page.svelte -->
<script lang="ts">
  import { LiteLayout, LiteTable, LitePagination, LiteSearch, LiteAlert } from '@svadmin/lite';
  import '@svadmin/lite/lite.css';
  import { resources } from '#lib/admin.js';

  let { data, form } = $props();
</script>

<LiteLayout resources={resources} currentResource="posts" brandName="管理后台">
  <div class="lite-header">
    <h1>{data.resource.label}</h1>
    <a href="/lite/posts/create" class="lite-btn lite-btn-primary">+ 新建</a>
  </div>

  {#if form?.success}
    <LiteAlert type="success" message="操作执行成功！" />
  {/if}

  <LiteSearch value={data.search} />
  <LiteTable
    records={data.records}
    resource={data.resource}
    currentSort={data.sort}
    currentOrder={data.order}
  />
  <LitePagination page={data.page} totalPages={data.totalPages} />
</LiteLayout>
```

### 4. 服务端 UA 嗅探自动重定向

```typescript
// src/hooks.server.ts
import { createLegacyRedirectHook } from '@svadmin/lite';

export const handle = createLegacyRedirectHook({
  litePrefix: '/lite',
  spaPrefix: '/admin',
  exclude: ['/api', '/_app', '/health'],
});
```

---

## 现代能力降级与边界规范

对于浏览器专有 API 或现代前端重型交互库，Lite 提供了标准化的业务承接降级策略：

| 现代前端能力 | 现代 SPA 方案 | Lite 零 JS 服务端降级方案 |
|---|---|---|
| **流程图 / 画布** | `@xyflow/svelte` / Canvas | `LiteVisualFallback`（静态 SVG / 快照 + 结构化节点/连线表格） |
| **复杂图表** | ECharts / Chart.js | `LiteBarChart` / `LiteLineChart`（服务端纯 SVG + 数据明细表） |
| **代码编辑器** | Monaco / CodeMirror | `LiteCodeField`（`<pre><code>` 语法容器 + 原生 `<textarea>`） |
| **富文本编辑器** | TipTap / Quill | `LiteRichTextField`（服务端安全 HTML + 原生 `<textarea>`） |
| **实时通讯** | WebSocket / SSE | `LiteRealtimeStatus`（数据生成时间戳 + 刷新链接 / 轮询） |
| **剪贴板 API** | `navigator.clipboard` | `LiteCopyField` / `LiteClipboardFallback`（原生选中复制） |
| **拖拽与分片上传** | HTML5 DND / FileSystem API | `LiteDirectoryUpload` / 原生多文件与 ZIP 上传 |

---

## 可视化进度追踪与维护工具链

为确保后续新增业务组件或 `@svadmin/ui` 迭代时能够方便补齐和追踪适配进度，Lite 建立了一整套完整的工具链：

1. **CLI 实时进度看板**:
   ```bash
   bun run check:parity
   ```
   终端直接输出分类覆盖率条形图与统计数据，并自动同步更新 `PARITY.md` 与 `parity.json`。
2. **静态全量矩阵文档**: 查看 [packages/lite/PARITY.md](https://github.com/vibeunion/svadmin/blob/main/packages/lite/PARITY.md) 了解每个组件的详细承接方案。
3. **交互式可视化 Showroom**: 启动 Demo 项目访问 `/lite/parity` 路由，可以在线交互预览全部 179 个组件的真实渲染效果、切换亮色/暗色主题并查看模块级覆盖率。
4. **自动化 CI 合约测试**: `scripts/parity-contract.test.ts` 已纳入 Monorepo 根目录 `bun run test`，当有未在矩阵中声明的 UI 组件时会自动阻断 CI，杜绝隐式遗漏。
