---
title: Enterprise Component Migration
description: Upgrade guidance for enterprise component contracts, async relation pickers, SSR parity, and layered exports across @svadmin/*
---

This guide summarizes the breaking contract upgrades across `@svadmin/core`, `@svadmin/ui`, `@svadmin/lite`, `@svadmin/ai-elements`, and `@svadmin/devtools-contract`. Complete data-contract migrations before upgrading UI packages.

## Recommended Upgrade Sequence

1. **Upgrade `@svadmin/core` first**: adopt resource contract schemas, task providers, import/export contracts, pivot/gantt validators, and strict temporal types. Install optional `exceljs` if using `@svadmin/core/spreadsheet-xlsx`.
2. **Upgrade `@svadmin/ui`**: migrate changed component props and callbacks via the public entrypoints (`@svadmin/ui`, `@svadmin/ui/primitives`, `@svadmin/ui/pro`, `@svadmin/ui/enterprise`) rather than internal example paths.
3. **Upgrade `@svadmin/lite` (for SSR / no-JS routes)**: review `PARITY.md` and the capability ledger below to distinguish exact vs. semantic-fallback server-rendered behavior.
4. **Upgrade companion packages**: move AI session surfaces to `@svadmin/ai-elements` and diagnostic trace contracts to `@svadmin/devtools-contract`.
5. **Validate backend & provider boundaries**: run contract, permission, tenant, and file-handling acceptance checks against your host backend before release.

## Dependency & Runtime Checklist

- Keep `@svadmin/core` and `@svadmin/lite` on compatible semver ranges.
- Keep `exceljs` as an optional peer dependency only needed for `@svadmin/core/spreadsheet-xlsx`.
- `@svadmin/ui` declares `devframe` and `esm-env` directly; consumers should not rely on hoisted workspace dependencies.
- Storybook discovers stories only under `packages/ui/stories`; internal test fixtures stay excluded from published story bundles.
- Design tokens, component contracts, and parity tests remain source-of-truth inside the repository.

## Pre-Release Verification

```sh
bunx vitest run --root packages/core src/task-hooks.test.svelte.ts
bunx vitest run --root packages/ui src/components/import-wizard.test.svelte.ts
bunx vitest run --root packages/ui src/components/table-contract.test.svelte.ts
bun run check:parity
bun run pack:check
bun run check:type-boundaries
```

## Responsibility Boundaries & Delivery Matrix

SVAdmin delivers browser components, Core/Lite data contracts, Provider protocols, scope isolation, input validation, and conflict/cancellation handling. Host backends remain solely responsible for:

- Databases, object storage, file uploads, and temporary artifact cleanup.
- Task queues, async import/export workers, durable progress, and server-side cancellation.
- Resource, tenant, field, operator, and shared-view authorization checks.
- Server-side querying, aggregation, file parsing, idempotency, concurrency versioning, and audit persistence.

| Layer | Owns | Does Not Prove |
| --- | --- | --- |
| `packages/core` | Types, contracts, value parsing, boundary limits, provider protocols, scope isolation | API, database, auth enforcement, task execution, or persistence |
| `packages/ui` | Publishable components, interactive states, ARIA semantics, public entrypoints, unit tests | Real backend data, server permissions, full-dataset queries, or production perf |
| `packages/lite` | SSR / no-JS progressive enhancement, native forms/links, parity tests | Backend query execution, mutation persistence, or auth enforcement |
| `example` | Page compositions, demo data/providers, routing, visual regression E2E | Canonical `@svadmin/ui` API or production backend evidence |
| Host app / backend | APIs, auth/authz, database, task/approval/audit execution, storage, deployment | Covered automatically by SVAdmin |

## Enterprise Capability Ledger

| Capability | `@svadmin/ui` | `@svadmin/lite` | `example` | Final Owner |
| --- | --- | --- | --- | --- |
| Forms, values & error summary | `AutoForm`, `FieldRenderer`, `ErrorSummary` | Native form fallback | Interactive E2E | Host re-validates on submit |
| Recursive filters & saved views | Recursive conditions, range/set values, view isolation | Native query/form fallback | Resource pages | Host authz & query execution |
| Async relations & pickers | `RelationPicker`: paging, search, cross-page selection, retry, scope isolation | Native select/link fallback | Page composition | Host candidates & authz |
| Import, export & task feedback | `ImportWizard`, `ExportButton`, `TaskQueueDrawer` (idempotency, resume, cancel/retry) | Native upload/download forms | Demo providers | Host workers & file storage |
| Approvals, dashboard, detail workspace | `ApprovalCenter`, `DashboardView`, `RecordDetailDrawer` | Native list/action fallback | Provider demos | Host workflows, aggregation, audit |
| Spreadsheet | Bounded formulas, cycle/resource limits, workbook JSON, optional XLSX | Native form submit | Component preview | Host XLSX parsing & file authz |
| Gantt | Bounded dependencies, milestones & timeline validation | Native table/links | Component preview | Host calendars & scheduling |
| Pivot / analytics | Bounded local aggregation, drilldown & export contracts | Native links/export | Provider demo | Host full-dataset aggregation |
| Auth, DB, API, Workers, Audit store | Not implemented | Not implemented | Demo-only providers | Host backend & production |

## Form Controls & Input Primitives

- **`SegmentedControl`**: Radio-group mode switcher (`options`, `value`, required `ariaLabel`, `onchange`). Internal buttons use `type="button"` so they never submit host forms; Arrow/Home/End skip disabled items and reverse in RTL. Do not use as a native form field or tab panel controller.
- **`RadioGroup`**: Native radio inputs with `fieldset`/`legend`, `name`, `required`, `disabled`, `invalid`, `describedby`, and two-way `bind:value`. Unnamed groups validate via per-instance custom validity; set `name` explicitly when submitting via `FormData`.
- **`TagsInput`**: Multi-value tag editor with comma/Enter addition, deduplication, IME composition guard, backspace removal, `maxItems`, and repeated hidden inputs when `name` is set.
- **`Slider` & `RangeSlider`**: `Slider` binds a single `number` (`0..100` default); `RangeSlider` binds `{ min, max }` enforcing `min <= max` with optional `minName`/`maxName` hidden inputs. Use `DateRangeInput` for date ranges.
- **`ColorPicker`**: Native color input plus solid/gradient 2D HSV/Alpha picker modes. Host validates contrast and brand allowlists on the server.
- **`Rate`**: Radio-group discrete rating (`0..count`, default `5`) with clear, keyboard navigation, and hidden input submission.
- **`TimePicker` / `DateTimePicker`**: Strict local civil time/date strings (`HH:mm[:ss]`, `YYYY-MM-DDTHH:mm[:ss]`) rather than ambiguous `Date` instances across timezones.
- **`NumericInput` / `NumberInput`**: Supports `controls`, `formatter`/`parser`, and `stringMode` for high-precision decimals without float truncation.
- **`DateTimeInput`**: Distinguishes civil date-time values from instants (`civilDateTimeToInstant`, `parseDateTimeInstant`, `formatCivilDateTime` in `@svadmin/core`).
- **`TreeSelect` & `Cascader`**: Multi-select uses cascading leaf-value semantics (`showCheckedStrategy` configurable) instead of mixing parent and child keys ambiguously.

## AutoForm, ErrorSummary, FilterBuilder & Schema Forms

- **`ErrorSummary` & `AutoForm`**: `ErrorSummary` links each validation error to the target field control and focuses the first invalid field on failed submit. `AutoForm` supports `layout="vertical" | "horizontal" | "inline"`, `readonlyMode`, `convertValues` / `transformValues`, async `FormDependency` (`loadOptions`, `debounce`), and closed conditional expressions (`disabledWhen`, `requiredWhen`, arithmetic `computed`).
- **`FilterBuilder`**: Supports recursive `and`/`or` groups and the 28 Core field operators; use `@svadmin/core/filter-values` (`assertFiltersExecutable`, `providerSupportsOperator`) on the server to validate incoming filters without importing UI runtime code.
- **`JsonSchemaForm` & `LiteJsonSchemaForm`**:
  - Recursive `object` and `array` rendering with schema defaults applied only for missing properties (`undefined`, `null`, `false`, `[]` preserved).
  - Enum values round-trip their original primitive types via schema-scoped index tokens (`__json_enum_*`).
  - Supports `visibleWhen: { path, equals }` conditional fields (unconditional scalar controllers only).
  - Rejects unknown keywords, circular schemas, invalid regexes, >1000 nodes, or >32 depth.
  - On the server, decode `LiteJsonSchemaForm` submissions using your stored **trusted schema**:
    - `decodeSchemaFormData(trustedSchema, formData)` for direct submits.
    - `decodeSchemaFormSubmission(trustedSchema, formData)` when array add/remove actions are enabled (`{ kind: 'draft', data }` vs `{ kind: 'submit', data }`).

```ts
import { decodeSchemaFormSubmission } from '@svadmin/lite';

const result = decodeSchemaFormSubmission(trustedSchema, await request.formData());
if (result.kind === 'draft') {
  // Re-render form with updated array draft; do not persist.
} else {
  // Re-validate full business constraints and authorization, then persist result.data.
}
```

## Resource Lists, Tables, Saved Views & RelationPicker

- **`AutoTable`**, **`VirtualTable`**, and **`TreeTable`**:
  - `AutoTable` supports `toolbarTabs`, `stickyHeader`, `headerFilter`, `multiSort`, `columnPinning`, `columnGroups`, `cellSpan`, `resizableColumns`, `draggableRows`, `filterMode="light"`, `viewMode="card"`, `summaryColumns`, `editable` rows, and `actionRef`.
  - Scoped list state clears stale results when tenant, auth session, resource, or `DataProvider` changes.
- **User-Isolated Saved Views**:
  - `decodeSavedListViewMutationResult(receipt, allowedColumnIds, expected)` accepts a third argument `{ id, source, expectedVersion }` (`expectedVersion: null` on create) to reject stale or cross-view receipts.
  - `decodeSavedListViewAccess` enforces team/personal view visibility boundaries; the host backend must enforce actual ownership and permissions.
- **`RelationPicker`** (replacing abuse of `ComboboxField` as a relational modal picker):
  - Fetches candidates via `DataProvider.getList` and hydrates off-page selected labels via `DataProvider.getMany`.
  - Multi-select holds modal draft state until confirmation and standardizes values to `(string | number)[]` (or `null` when single-select is cleared).
  - Canceling, pressing `Escape`, or changing tenant/auth/provider scope discards uncommitted drafts and cancels stale requests.

```svelte
<RelationPicker
  resource="users"
  multiple
  value={assigneeIds}
  onchange={(next) => (assigneeIds = Array.isArray(next) ? next : [])}
  optionLabel="name"
/>
```

## Spreadsheet, Kanban, Pivot & Gantt

- **`SpreadsheetView`**:
  - Formulas no longer use `new Function()`; only bounded numeric expressions (`+ - * /`, parentheses, cell refs, `IF`, `SUM`, `AVG`, `COUNT`, `MIN`, `MAX`) are evaluated.
  - Errors render explicitly as `#CYCLE!`, `#VALUE!`, or `#LIMIT!`.
  - Default hard caps: `1000` rows, `100` columns, `10000` cells, `32` sheets. Optional `.xlsx` import/export lives in `@svadmin/core/spreadsheet-xlsx` with `exceljs`.
- **`KanbanBoard` / `LiteKanbanBoard`**:
  - `oncardmove(cardId, targetColumnId, targetIndex)` supports async Promises with optimistic preview and rollback on rejection; `canMoveCard(card, targetColumnId)` must return synchronously.
  - `oncardadd(columnId, title)` must return the server-persisted card (including server `id`); the UI no longer synthesizes `Date.now()` IDs.
  - Hard limits: 200 columns, 1000 cards. `LiteKanbanBoard` degrades to native add forms (`retryHref` on errors).
- **`PivotTable` / `LitePivotTable`**:
  - Backed by `@svadmin/core/pivot` with strict type separation (`1` vs `"1"`, missing/`undefined`/`null` grouped separately from `""`).
  - `sum`/`avg`/`min`/`max` reject non-finite numbers and numeric strings instead of coercing `Number(v) || 0`; `count` counts records.
  - Hard caps: 10,000 records, 200 row/col dimensions, 40,000 matrix cells.
- **`GanttChart` / `LiteGanttChart`**:
  - Backed by `@svadmin/core/gantt`: `totalDays` must be integer `1..366`, unique non-empty task `id`, positive integer `durationDays` (or `milestone: true` for zero-duration events), Finish-to-Start dependency & cycle validation, max 1,000 tasks and `tasks * totalDays <= 40000`.

## Files, Import, Export & Background Tasks

- **`FileUpload` & `ImagePreviewGroup`**: Supports chunked/directory uploads, clipboard paste, drag-reorder, and `beforeUpload` validation.
- **`ImportDropzone` & `ImportWizard`**: Enforces `IMPORT_LIMITS`, structured preview errors (`ImportPreviewFailure`), idempotency keys, and recovery/cancel/retry callbacks; server must re-parse and authorize every uploaded file.
- **`TaskQueueDrawer`**: Scopes active tasks, notifications, and `mutationOptions` callbacks to the current auth/tenant session so late responses after logout or tenant switch do not mutate the new view.
- **`useExport` & `ExportButton` (Server Task Mode)**:
  - Providing `taskName` + `taskIdempotencyKey` submits a background task via `TaskProvider.submit` instead of calling `DataProvider.getList` in the browser (`mapData` is disallowed in task mode).
  - Completed tasks expect `{ downloadUrl, format, fileName }` (`downloadUrl` restricted to same-origin HTTP(S) or relative paths) and expose explicit `downloadTask()` / `refetchTask()` actions without auto-downloading.

## Approvals, Dashboard, Multi-Tab & Resource Operations

- **`ApprovalCenter` & `ApprovalProvider`**: Validates `ApprovalRecord` (`id`, positive integer `version`, `allowedActions`, attachment references, ordered history) and enforces `expectedVersion` + idempotency keys on state transitions (`VERSION_CONFLICT` preserves drafts).
- **`DashboardView` & `DashboardProvider`**: Validates versioned snapshots, UTC ISO 8601 `timeRange` (`from <= to`), internal-only widget links (`/path` or `#anchor`), and `onDrillDown(DashboardDrilldown)` callbacks without clearing existing snapshots on drilldown errors.
- **`MultiTabKeepAlive`**: Uses standard `tablist`/`tab` ARIA semantics (`aria-selected`, Enter/Space activation, `pinned`/`affixTab` protection).
- **`ResourceOperationsPage`**: Accepts `tableProps` to pass pagination, sorters, custom cell snippets, and batch actions directly to the underlying `AutoTable`.

## Layered Subpath Imports & Ecosystem Entrypoints

| Domain | Recommended Entrypoint | Notes |
| --- | --- | --- |
| Layered UI imports | `@svadmin/ui/primitives`, `@svadmin/ui/pro`, `@svadmin/ui/enterprise` | Tree-shakeable subpaths; full `@svadmin/ui` root remains compatible. |
| Imperative confirmation | `confirmDialog()` + `ConfirmDialogHost` | Returns `Promise<boolean>`; wired automatically inside `<AdminApp>`. |
| Global config & i18n | `ConfigProvider` (`componentDefaults`, `variant`, `localeMessages`) + `@svadmin/core/locales` | 17 built-in locales including `ar-EG` and `he-IL` RTL. |
| Shell & theme studio | `AdminApp` (`initialPreferences`, `menuLoader`, `enableLockScreen`, `keepAliveTabs`), `ThemeSettingsDrawer` | Live radius, font size, `densityPreset`, OKLCH presets, CSS / Tailwind `@theme` / DTCG JSON export. |
| Scaffold & CLI | `@svadmin/create` (`--preset simple\|pro\|enterprise`, `--framework vite\|sveltekit`, `--ssr`, `add block`, `swizzle --eject`) | 22 installable blocks (8 core + 14 Pro templates) and multi-file source eject. |
