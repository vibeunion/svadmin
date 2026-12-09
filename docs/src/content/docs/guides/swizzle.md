---
title: Component Swizzling
description: Eject official components into your project for deep source customization (single-file wrappers or multi-file --eject)
---

The `svadmin swizzle` command implements the **Level 4 Escape Hatch** of the Vibe Coding ladder. It lets you copy or wrap official `@svadmin/ui` Core, Pro, and Page Template components directly inside your project for deep source customization.

## List Swizzleable Components

```bash
bunx @svadmin/create swizzle --list
```

The catalog includes:
- **Core (`@svadmin/ui`)**: `AutoTable`, `AutoForm`, `Layout`, `Header`, `Sidebar`, `Modal`, `Drawer`, `PageContainer`, `ModalForm`, `DrawerForm`, `RecordDetailDrawer`, `DetailDrawer`, `ListPage`, `CreatePage`, `EditPage`, `ShowPage`, `LoginPage`, `ProfilePage`, `CommandPalette`, `ConfirmDialog`, `FooterToolbar`, `DataTableShell`
- **Pro (`@svadmin/ui/pro`)**: `ProForm`, `BetaSchemaForm`, `StepForm`, `StepsForm`, `ProFormGroup`, `ProFormFieldSet`, `QueryFilter`, `LightFilter`, `ProDescriptions`, `ProCard`, `ProList`, `ProField`, `EditableTable`, `TreeTable`, `QueryBuilder`, `FilterBuilder`, `TableToolbar`, `KpiCard`, `CheckCard`, `LoginFormPage`, `ThemeSettingsDrawer`
- **Standard Page Templates (`@svadmin/ui/pro`)**: `WorkplaceTemplate`, `MonitorTemplate`, `AnalysisTemplate`, `MultiDimensionAnalysisTemplate`, `SearchTableTemplate`, `SearchListTemplate`, `BasicFormTemplate`, `GroupFormTemplate`, `AdvancedFormTemplate`, `StepFormTemplate`, `BasicDetailTemplate`, `AdvancedDetailTemplate`, `BasicListTemplate`, `CardListTemplate`, `AccountCenterTemplate`, `UserInfoTemplate`, `UserSettingsTemplate`, `ProfileTemplate`, `BasicProfileTemplate`, `AdvancedProfileTemplate`, `LoginTemplate`, `ResultTemplate`, `ExceptionTemplate`

## Modes: Wrapper Swizzle vs. `--eject`

All commands run as a **dry-run** by default; pass `--write` (`-w`) to write files to disk and `--target <dir>` (`-t`) to customize the destination (defaults to `src/components/svadmin`).

### 1. Wrapper Swizzle (Default)

Generates a single local Svelte 5 wrapper forwarding `$props()` and `$bindable()` props (such as `open`, `values`, `currentStep`, `viewMode`) to the upstream component:

```bash
bunx @svadmin/create swizzle AutoTable --write
```

This creates `src/components/svadmin/AutoTable.svelte` so you can customize props, snippets, or surrounding markup while continuing to receive upstream bug fixes.

### 2. Multi-File Source Eject (`--eject`)

Copies the full `.svelte` component source along with its co-located `.ts` / `.svelte.ts` helper and type modules, automatically rewriting relative `@svadmin/ui` module imports to valid public package entrypoints (`@svadmin/ui`, `@svadmin/ui/pro`, `@svadmin/ui/primitives`, `@svadmin/ui/rendering`, `@svadmin/ui/media`, `@svadmin/ui/rich-content`):

```bash
bunx @svadmin/create swizzle BetaSchemaForm --eject --write
bunx @svadmin/create swizzle SearchTableTemplate --eject --target src/features/orders --write
```

## Wiring a Swizzled Override

Pass your local component to `<AdminApp>` via the `components` override map (or import it directly in custom routes):

```svelte
<script lang="ts">
  import { AdminApp } from '@svadmin/ui';
  import CustomAutoTable from './components/svadmin/AutoTable.svelte';
</script>

<AdminApp components={{ AutoTable: CustomAutoTable }} ... />
```
