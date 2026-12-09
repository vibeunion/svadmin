---
title: Workspace Packages Guide
description: Practical entrypoints and composition guides for @svadmin/app, @svadmin/ui-enterprise, @svadmin/dock, @svadmin/editor, and @svadmin/mcp
---

Beyond the core `@svadmin/core` and `@svadmin/ui` runtime, svadmin provides focused workspace packages that keep the default bundle lean while covering enterprise BI, IDE-style docking layouts, rich text editing, and AI MCP tooling.

## `@svadmin/app` — Application Composition Layer

Use `@svadmin/app` to assemble application configuration, plugins, runtime request clients, models, dictionaries, and access maps cleanly in `svadmin.config.ts`:

```typescript
import { defineAdminConfig, resolveAdminConfig, createProviderBundle } from '@svadmin/app';

export default defineAdminConfig({
  providers: createProviderBundle({ dataProvider, authProvider, accessControlProvider }),
  resources,
});
```

Key exports include `defineAdminConfig`, `resolveAdminConfig`, `defineSvadminPlugin`, `buildAdminManifest`, `provideInitialState`, `registerModel` / `useModel`, `provideDictProvider` / `useDict`, `provideAccess` / `useAccess`, and `createRequestClient`.

## `@svadmin/ui-enterprise` — Enterprise Workflows & BI

`@svadmin/ui-enterprise` bundles heavy enterprise modules outside `@svadmin/ui`:

- **Dashboard & BI**: `DashboardGridLayout`, `WidgetContainer`, `GeoScatterMap`, `PivotTable`, `PivotMatrix`, `ConversionFunnel`, `DataScreenContainer`, `RealtimeMonitorView`, `SystemCapacityForecastCard`, and `provideDashboardFilterBus` / `useDashboardFilterBus`.
- **Planning & Collaboration**: `KanbanBoard`, `GanttChart`, `SpreadsheetGrid`, `WorkflowGraphDesigner`, `ApprovalChainBuilder`, `OrgChart`, and `SchedulerCalendar`.
- **Security & Governance**: `RolePermissionMatrix`, `PermissionSimulator`, `IpAccessRulesPanel`, `SessionTimeoutGuard`, `ElectronicSealStamp`, `AsyncExportModal`, and `ExcelExportButton`.

## `@svadmin/dock` — IDE Split & Docking Layouts

Build multi-panel workspaces and inspectable consoles using `SplitPane`, `DockLayout`, and `DockWorkspace` (`SplitPaneConfig`, `DockPanel`, `DockPanelPosition`).

```svelte
<script lang="ts">
  import { DockWorkspace } from '@svadmin/dock';
</script>

<DockWorkspace panels={[/* left, center, bottom panels */]} />
```

## `@svadmin/editor` — Rich Text Editor

`@svadmin/editor` wraps Tiptap with svadmin semantic design tokens and optional modular toolbars:

- **Primary Component**: `<Editor bind:value placeholder="Start writing..." />` (`EditorProps`).
- **Composable Chrome**: `Toolbar`, `ToolbarButton`, `ToolbarGroup`, `ToolbarSelect`, `BubbleMenu`, `FloatingMenu`, `ColorPicker`, `LinkPopover`, `TableMenu`, and `ImageUpload`.
- **Extension Presets**: `fullPreset`, `minimalPreset`, and `prosePreset`.

## `@svadmin/mcp` — Model Context Protocol Server

Expose DataProvider operations, schema inference (`inferFromJSONSchema`, `inferFromDatabaseColumns`), runtime diagnostics, and vibe governance checks (`scanVibeGovernance`) to AI agents via `createMCPServer`:

```typescript
import { createMCPServer } from '@svadmin/mcp';

const server = createMCPServer({
  dataProvider,
  resources: ['posts', 'users', 'orders'],
});
```
