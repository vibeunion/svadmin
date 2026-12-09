---
title: 扩展包使用指南
description: "@svadmin/app、@svadmin/ui-enterprise、@svadmin/dock、@svadmin/editor 与 @svadmin/mcp 的核心入口与集成说明"
---

在 `@svadmin/core` 与 `@svadmin/ui` 基础运行时之上，svadmin 通过独立工作区包提供企业级 BI、可停靠工作台布局、富文本编辑及 AI MCP 服务端能力，避免拖累首屏体积。

## `@svadmin/app` — 应用编排层

使用 `@svadmin/app` 在 `svadmin.config.ts` 中统一声明应用配置、插件清单、请求客户端、状态模型与字典访问策略：

```typescript
import { defineAdminConfig, resolveAdminConfig, createProviderBundle } from '@svadmin/app';

export default defineAdminConfig({
  providers: createProviderBundle({ dataProvider, authProvider, accessControlProvider }),
  resources,
});
```

核心导出包括 `defineAdminConfig`、`resolveAdminConfig`、`defineSvadminPlugin`、`buildAdminManifest`、`provideInitialState`、`registerModel` / `useModel`、`provideDictProvider` / `useDict`、`provideAccess` / `useAccess` 与 `createRequestClient`。

## `@svadmin/ui-enterprise` — 企业级工作流与 BI 套件

将高阶可视化与治理组件独立打包，按需引入：

- **仪表盘与 BI 分析**：`DashboardGridLayout`、`WidgetContainer`、`GeoScatterMap`、`PivotTable`、`PivotMatrix`、`ConversionFunnel`、`DataScreenContainer`、`RealtimeMonitorView`、`SystemCapacityForecastCard`，以及跨卡片联邦筛选总线 `provideDashboardFilterBus` / `useDashboardFilterBus`。
- **排期与协同引擎**：`KanbanBoard`、`GanttChart`、`SpreadsheetGrid`、`WorkflowGraphDesigner`、`ApprovalChainBuilder`、`OrgChart` 与 `SchedulerCalendar`。
- **安全治理与导出**：`RolePermissionMatrix`、`PermissionSimulator`、`IpAccessRulesPanel`、`SessionTimeoutGuard`、`ElectronicSealStamp`、`AsyncExportModal` 与 `ExcelExportButton`。

## `@svadmin/dock` — IDE 级分割与停靠工作区

提供 `SplitPane`、`DockLayout` 与 `DockWorkspace`（`SplitPaneConfig`、`DockPanel`、`DockPanelPosition`），适用于多视图并排对比、日志底栏与可视化设计器布局：

```svelte
<script lang="ts">
  import { DockWorkspace } from '@svadmin/dock';
</script>

<DockWorkspace panels={[/* left, center, bottom panels */]} />
```

## `@svadmin/editor` — 富文本编辑器

基于 Tiptap 构建并严格对齐 svadmin 设计令牌与暗黑模式：

- **主组件**：`<Editor bind:value placeholder="开始输入内容…" />`（`EditorProps`）。
- **可组合子控件**：`Toolbar`、`ToolbarButton`、`ToolbarGroup`、`ToolbarSelect`、`BubbleMenu`、`FloatingMenu`、`ColorPicker`、`LinkPopover`、`TableMenu` 与 `ImageUpload`。
- **扩展预设**：`fullPreset`、`minimalPreset` 与 `prosePreset`。

## `@svadmin/mcp` — Model Context Protocol 服务端

通过 `createMCPServer` 将 `DataProvider` CRUD 操作、Schema 推断（`inferFromJSONSchema`、`inferFromDatabaseColumns`）、运行时自愈诊断与编码规范巡检（`scanVibeGovernance`）安全暴露给 MCP 客户端与 AI 编程助手：

```typescript
import { createMCPServer } from '@svadmin/mcp';

const server = createMCPServer({
  dataProvider,
  resources: ['posts', 'users', 'orders'],
});
```
