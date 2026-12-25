---
title: Workspace Packages Guide
description: Practical entrypoints, Tailwind CSS v4 style imports, and composition guides across @svadmin/app, @svadmin/ui, @svadmin/ui-enterprise, @svadmin/surface, @svadmin/ai-elements, @svadmin/charts, @svadmin/dock, @svadmin/editor, @svadmin/flow, and @svadmin/mcp
---

Beyond the headless `@svadmin/core` and primary `@svadmin/ui` packages, svadmin organizes vertical enterprise suites, generative OpenUI canvases, AI Copilot cards, statistical charts, IDE docking panels, rich-text editing, and node graphs into modular workspace packages so default production bundles remain lean.

## 7 Tailwind CSS v4 Companion Style Entries

Seven UI-bearing packages export self-contained `./tailwind.css` files with tarball-verified `@source` directives and `@layer components` rules. Import `@svadmin/ui/tailwind.css` first in `src/app.css`, followed only by the companion packages your application mounts:

| Package | Style Import | Key Exports |
| --- | --- | --- |
| `@svadmin/ui` | `@import "@svadmin/ui/tailwind.css";` | `AdminApp`, `AutoTable`, `AutoForm`, `ProForm*`, `TableDropdown`, `ProList`, `ConfigProvider`, `ThemeSettingsDrawer` |
| `@svadmin/ui-enterprise` | `@import "@svadmin/ui-enterprise/tailwind.css";` | `ApprovalCenter`, `ApprovalActionCard`, `KanbanBoard`, `GanttChart`, `PivotTable`, `SpreadsheetGrid`, `RolePermissionMatrix` |
| `@svadmin/ai-elements` | `@import "@svadmin/ai-elements/tailwind.css";` | `CopilotPanel`, `ChatDialog`, `ToolCallCard`, `ToolApprovalBatchCard`, `CitationVerificationCard`, `KnowledgeIngestionCard`, `AgentHandoffCard` |
| `@svadmin/surface` | `@import "@svadmin/surface/tailwind.css";` | `SurfaceRenderer`, `OpenUIDevtools`, 119 Rich / 131 total widgets, 181 zero-eval stdlib functions, `compileSurfaceToSvelte` |
| `@svadmin/editor` | `@import "@svadmin/editor/tailwind.css";` | `Editor`, `Toolbar`, `BubbleMenu`, `FloatingMenu`, `TableMenu`, `fullPreset`, `minimalPreset`, `prosePreset` |
| `@svadmin/flow` | `@import "@svadmin/flow/tailwind.css";` | `FlowCanvas`, `FlowPalette`, `encodeFlowPaletteItem`, `readFlowPaletteItem` |
| `@svadmin/dock` | `@import "@svadmin/dock/tailwind.css";` | `SplitPane`, `DockLayout`, `DockWorkspace` |

## `@svadmin/app` — Application Composition Layer

Assemble application configuration, plugins, typed `ProviderBundle` instances, request clients, shared models, dictionaries, and AI manifests cleanly in `svadmin.config.ts`:

```ts
import { defineAdminConfig, createProviderBundle } from '@svadmin/app';

export default defineAdminConfig({
  providers: createProviderBundle({ dataProvider, authProvider, accessControlProvider }),
  resources,
});
```

Key exports: `defineAdminConfig`, `resolveAdminConfig`, `defineSvadminPlugin`, `buildAdminManifest`, `provideInitialState`, `registerModel` / `useModel`, `provideDictProvider` / `useDict`, `provideAccess` / `useAccess`, and `createRequestClient`.

## `@svadmin/ui-enterprise` — Enterprise Workflows, Governance & BI

- **Dashboard & BI (`./bi`)**: `DashboardGridLayout`, `WidgetContainer`, `GeoScatterMap`, `PivotTable`, `PivotMatrix`, `ConversionFunnel`, `DataScreenContainer`, `RealtimeMonitorView`, `SystemCapacityForecastCard`, and `provideDashboardFilterBus` / `useDashboardFilterBus`.
- **Workflows & Collaboration (`./workflows`, `./collaboration`)**: `ApprovalCenter`, `ApprovalActionCard`, `ApprovalChainBuilder`, `KanbanBoard`, `GanttChart`, `SpreadsheetGrid`, `WorkflowGraphDesigner`, `OrgChart`, and `SchedulerCalendar`.
- **Security & Operations (`./security`, `./ops`)**: `RolePermissionMatrix`, `PermissionSimulator`, `IpAccessRulesPanel`, `SessionTimeoutGuard`, `ElectronicSealStamp`, `AsyncExportModal`, and `ExcelExportButton`.

## `@svadmin/surface` — Declarative & OpenUI Generative Canvases

`@svadmin/surface` spans DOM-free spec validation (`@svadmin/surface`), Svelte 5 rendering (`@svadmin/surface/svelte`), compact positional OpenUI Lang & 181 zero-eval `@*` stdlib functions (`@svadmin/surface/openui`, `@svadmin/surface/eval`), 119 Rich widgets (`@svadmin/surface/rich`), zero-`<style>` Svelte 5 codegen (`@svadmin/surface/codegen`), W3C Custom Element embedding (`@svadmin/surface/web-component`), and 8-platform IM/email compilers (`@svadmin/surface/channels`). See [Declarative Surface](/guides/declarative-surface/) and [Design-System MCP & OpenUI](/guides/ai-mcp-and-openui/).

## `@svadmin/ai-elements` — Enterprise AI Copilot & HITL Suite

Provides multi-session `<CopilotPanel>`, `<ChatDialog>`, `<AICommandBar>`, streaming Markdown/KaTeX/Mermaid fence skeletons (`extractStreamingFenceSkeletons`), and 20+ zero-`<style>` governance, RAG, computer-use, voice telemetry, and multi-agent handoff cards. See [AI UI Components](/components/ai-components/).

## `@svadmin/charts`, `@svadmin/dock`, `@svadmin/editor` & `@svadmin/flow`

- **`@svadmin/charts`**: 45+ zero-`<style>` SVG/Canvas statistical charts, `ChartContainer` / `createSvadminChartConfig`, plus optional `@svadmin/charts/layerchart` and `@svadmin/charts/echarts` subpaths.
- **`@svadmin/dock`**: IDE multi-pane workspaces via `SplitPane`, `DockLayout`, and `DockWorkspace`.
- **`@svadmin/editor`**: Tiptap Svelte 5 rich-text editor with pure-Tailwind toolbar chrome and ProseMirror `.tiptap` typography layers.
- **`@svadmin/flow`**: Drag-and-drop Svelte Flow node graph editor with keyboard-accessible `FlowPalette`.

## `@svadmin/mcp` & `@svadmin/devtools`

- **`@svadmin/mcp`**: Exposes both runtime `DataProvider` / schema inference / `scanVibeGovernance` tools (`createMCPServer`) and the zero-network 8-tool Design-System MCP server (`@svadmin/mcp/design-system`, launched via `bunx @svadmin/create vibe mcp`).
- **`@svadmin/devtools` & `@svadmin/devtools-contract`**: JSON-safe redacted trace contracts, query/mutation/permission diagnostics collector, and Vite inspector middleware.
