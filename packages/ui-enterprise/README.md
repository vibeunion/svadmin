# `@svadmin/ui-enterprise`

Zero-`<style>` pure-Tailwind CSS v4 vertical enterprise UI suites (`146/146` zero-`<style>` `.svelte` components) for `svadmin`: approval centers, Kanban/Gantt/Scheduler planning, RBAC/ABAC & data-masking governance studios, pivot/spreadsheet/BI analytics, cluster/gateway operations monitors, and document/media review workbenches.

## Install & Tailwind CSS v4 Entry

```bash
bun add @svadmin/ui-enterprise @svadmin/ui @svadmin/core
```

Import `@svadmin/ui-enterprise/tailwind.css` right after `@svadmin/ui/tailwind.css` in `src/app.css`:

```css
@import "tailwindcss";
@import "@svadmin/ui/tailwind.css";
@import "@svadmin/ui-enterprise/tailwind.css";
```

## Modular Subpaths

- `@svadmin/ui-enterprise` — Full barrel export
- `@svadmin/ui-enterprise/workflows` — `ApprovalCenter`, `ApprovalActionCard`, `ApprovalChainBuilder`, `WorkflowGraphDesigner`
- `@svadmin/ui-enterprise/bi` — `DashboardGridLayout`, `PivotTable`, `PivotMatrix`, `GeoScatterMap`, `ConversionFunnel`, `DataScreenContainer`
- `@svadmin/ui-enterprise/collaboration` — `KanbanBoard`, `GanttChart`, `SpreadsheetGrid`, `OrgChart`, `SchedulerCalendar`
- `@svadmin/ui-enterprise/security` — `RolePermissionMatrix`, `PermissionSimulator`, `IpAccessRulesPanel`, `SessionTimeoutGuard`, `ElectronicSealStamp`
- `@svadmin/ui-enterprise/ops` — `RealtimeMonitorView`, `SystemCapacityForecastCard`, `AsyncExportModal`, `ExcelExportButton`

License: MIT
