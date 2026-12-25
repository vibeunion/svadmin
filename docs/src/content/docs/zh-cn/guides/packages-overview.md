---
title: 工作区扩展包指南
description: "@svadmin/app、@svadmin/ui、@svadmin/ui-enterprise、@svadmin/surface、@svadmin/ai-elements、@svadmin/charts、@svadmin/dock、@svadmin/editor、@svadmin/flow 与 @svadmin/mcp 入口与样式集成手册"
---

在核心 `@svadmin/core` 与 `@svadmin/ui` 之外，svadmin 将企业垂直套件、OpenUI 生成式面板、AI 副驾卡片、统计图表、IDE 停靠分栏、富文本编辑器与节点流程图拆分为独立工作区子包，确保默认业务包体积保持精简。

## 7 大 Tailwind CSS v4 样式入口对照表

7 个带 UI 的组件包均导出自包含的 `./tailwind.css` 入口（在发包阶段通过 tarball 门禁验证 `@source` 扫描路径与 `@layer components` 级联层）。在全局 `src/app.css` 中先引入 `@svadmin/ui/tailwind.css`，再按项目实际挂载的扩展包按需引入：

| 包名 | 样式导入语句 | 核心导出组件 |
| --- | --- | --- |
| `@svadmin/ui` | `@import "@svadmin/ui/tailwind.css";` | `AdminApp`、`AutoTable`、`AutoForm`、`ProForm*`、`TableDropdown`、`ProList`、`ConfigProvider`、`ThemeSettingsDrawer` |
| `@svadmin/ui-enterprise` | `@import "@svadmin/ui-enterprise/tailwind.css";` | `ApprovalCenter`、`ApprovalActionCard`、`KanbanBoard`、`GanttChart`、`PivotTable`、`SpreadsheetGrid`、`RolePermissionMatrix` |
| `@svadmin/ai-elements` | `@import "@svadmin/ai-elements/tailwind.css";` | `CopilotPanel`、`ChatDialog`、`ToolCallCard`、`ToolApprovalBatchCard`、`CitationVerificationCard`、`KnowledgeIngestionCard`、`AgentHandoffCard` |
| `@svadmin/surface` | `@import "@svadmin/surface/tailwind.css";` | `SurfaceRenderer`、`OpenUIDevtools`、119 Rich / 131 总生成式组件、181 零 `eval` 标准库函数、`compileSurfaceToSvelte` |
| `@svadmin/editor` | `@import "@svadmin/editor/tailwind.css";` | `Editor`、`Toolbar`、`BubbleMenu`、`FloatingMenu`、`TableMenu`、`fullPreset`、`minimalPreset`、`prosePreset` |
| `@svadmin/flow` | `@import "@svadmin/flow/tailwind.css";` | `FlowCanvas`、`FlowPalette`、`encodeFlowPaletteItem`、`readFlowPaletteItem` |
| `@svadmin/dock` | `@import "@svadmin/dock/tailwind.css";` | `SplitPane`、`DockLayout`、`DockWorkspace` |

## `@svadmin/app` — 应用组装层

在 `svadmin.config.ts` 中集中编排应用配置、插件、强类型 `ProviderBundle`、请求客户端、共享 Model、数据字典与 AI 清单：

```ts
import { defineAdminConfig, createProviderBundle } from '@svadmin/app';

export default defineAdminConfig({
  providers: createProviderBundle({ dataProvider, authProvider, accessControlProvider }),
  resources,
});
```

核心导出包括 `defineAdminConfig`、`resolveAdminConfig`、`defineSvadminPlugin`、`buildAdminManifest`、`provideInitialState`、`registerModel` / `useModel`、`provideDictProvider` / `useDict`、`provideAccess` / `useAccess` 与 `createRequestClient`。

## `@svadmin/ui-enterprise` — 企业级审批、协同与 BI 套件

- **仪表盘与 BI（`./bi`）**：`DashboardGridLayout`、`WidgetContainer`、`GeoScatterMap`、`PivotTable`、`PivotMatrix`、`ConversionFunnel`、`DataScreenContainer`、`RealtimeMonitorView`、`SystemCapacityForecastCard` 与 `provideDashboardFilterBus` / `useDashboardFilterBus`。
- **工作流与协同（`./workflows`、`./collaboration`）**：`ApprovalCenter`、`ApprovalActionCard`、`ApprovalChainBuilder`、`KanbanBoard`、`GanttChart`、`SpreadsheetGrid`、`WorkflowGraphDesigner`、`OrgChart` 与 `SchedulerCalendar`。
- **安全与运维治理（`./security`、`./ops`）**：`RolePermissionMatrix`、`PermissionSimulator`、`IpAccessRulesPanel`、`SessionTimeoutGuard`、`ElectronicSealStamp`、`AsyncExportModal` 与 `ExcelExportButton`。

## `@svadmin/surface` — 声明式与 OpenUI 生成式画布

涵盖无 DOM 规范校验（`@svadmin/surface`）、Svelte 5 渲染器（`@svadmin/surface/svelte`）、紧凑位置参数 OpenUI Lang 与 181 个零 `eval` 标准库函数（`@svadmin/surface/openui`、`@svadmin/surface/eval`）、119 个 Rich 组件（`@svadmin/surface/rich`）、零 `<style>` Svelte 5 代码编译器（`@svadmin/surface/codegen`）、原生 Web Component 封装（`@svadmin/surface/web-component`）及 8 平台 IM/邮件卡片编译器（`@svadmin/surface/channels`）。详见 [声明式 Surface](/zh-cn/guides/declarative-surface/) 与 [设计系统 MCP 与 OpenUI](/zh-cn/guides/ai-mcp-and-openui/)。

## `@svadmin/ai-elements` — 企业级 AI 副驾与人机协同套件

提供多会话持久化 `<CopilotPanel>`、`<ChatDialog>`、`<AICommandBar>`、未闭合流式代码块零抖动骨架屏（`extractStreamingFenceSkeletons`），以及 20+ 零 `<style>` 工具审批、RAG 入库、引文核查、浏览器接管、语音遥测与多智能体交接卡片。详见 [AI 组件](/zh-cn/components/ai-components/)。

## `@svadmin/charts`、`@svadmin/dock`、`@svadmin/editor` 与 `@svadmin/flow`

- **`@svadmin/charts`**：45+ 零 `<style>` SVG/Canvas 统计图表、`ChartContainer` / `createSvadminChartConfig`，以及可选 `@svadmin/charts/layerchart` 与 `@svadmin/charts/echarts` 适配子路径。
- **`@svadmin/dock`**：提供 `SplitPane`、`DockLayout` 与 `DockWorkspace` 多窗格停靠工作区。
- **`@svadmin/editor`**：基于 Tiptap 的 Svelte 5 富文本编辑器，工具栏全部迁移至纯 Tailwind CSS v4 语义工具类。
- **`@svadmin/flow`**：基于 Svelte Flow 的节点画布与键盘无障碍 `FlowPalette`。

## `@svadmin/mcp` 与 `@svadmin/devtools`

- **`@svadmin/mcp`**：同时提供运行时 `DataProvider` / Schema 推断 / `scanVibeGovernance` 服务（`createMCPServer`）以及零网络离线 8 工具设计系统 MCP 服务（`@svadmin/mcp/design-system`，通过 `bunx @svadmin/create vibe mcp` 启动）。
- **`@svadmin/devtools` & `@svadmin/devtools-contract`**：JSON-safe 脱敏追踪契约、查询/变更/权限诊断采集器与 Vite 调试中间件。
