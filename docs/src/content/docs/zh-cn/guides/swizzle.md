---
title: 组件弹射 (Swizzle)
description: 将官方组件包装或完整源码（--eject）弹射到本地项目进行深度定制
---

`svadmin swizzle` 命令实现了 Vibe Coding **4-Tier Escape Hatch Ladder** 的第四级（源码级逃逸），支持将 `@svadmin/ui` 的核心组件、Pro 组件和标准页面模板包装或完整弹射到项目本地目录中自由定制。

## 查看可弹射组件与模板

```bash
bunx @svadmin/create swizzle --list
```

内置目录覆盖三大分类：
- **Core（`@svadmin/ui`）**：`AutoTable`、`AutoForm`、`Layout`、`Header`、`Sidebar`、`Modal`、`Drawer`、`PageContainer`、`ModalForm`、`DrawerForm`、`RecordDetailDrawer`、`DetailDrawer`、`ListPage`、`CreatePage`、`EditPage`、`ShowPage`、`LoginPage`、`ProfilePage`、`CommandPalette`、`ConfirmDialog`、`FooterToolbar`、`DataTableShell`
- **Pro（`@svadmin/ui/pro`）**：`ProForm`、`BetaSchemaForm`、`StepForm`、`StepsForm`、`ProFormGroup`、`ProFormFieldSet`、`QueryFilter`、`LightFilter`、`ProDescriptions`、`ProCard`、`ProList`、`ProField`、`EditableTable`、`TreeTable`、`QueryBuilder`、`FilterBuilder`、`TableToolbar`、`KpiCard`、`CheckCard`、`LoginFormPage`、`ThemeSettingsDrawer`
- **标准页面模板（`@svadmin/ui/pro`）**：`WorkplaceTemplate`、`MonitorTemplate`、`AnalysisTemplate`、`MultiDimensionAnalysisTemplate`、`SearchTableTemplate`、`SearchListTemplate`、`BasicFormTemplate`、`GroupFormTemplate`、`AdvancedFormTemplate`、`StepFormTemplate`、`BasicDetailTemplate`、`AdvancedDetailTemplate`、`BasicListTemplate`、`CardListTemplate`、`AccountCenterTemplate`、`UserInfoTemplate`、`UserSettingsTemplate`、`ProfileTemplate`、`BasicProfileTemplate`、`AdvancedProfileTemplate`、`LoginTemplate`、`ResultTemplate`、`ExceptionTemplate`

## 两种模式：包装模式与 `--eject` 源码模式

默认仅执行 **dry-run** 预览；传入 `--write`（`-w`）才会写入磁盘，并可通过 `--target <dir>`（`-t`）指定输出目录（默认 `src/components/svadmin`）。

### 1. 默认包装模式

生成单个本地 Svelte 5 包装组件，自动转发 `$props()` 与 `$bindable()` 双向绑定属性（如 `open`、`values`、`currentStep`、`viewMode`）：

```bash
bunx @svadmin/create swizzle AutoTable --write
```

### 2. 多文件完整源码弹射（`--eject`）

同时复制组件 `.svelte` 与同目录依赖的 `.ts` / `.svelte.ts` 辅助及类型模块，并自动将内部相对导入重写为合法公共入口（`@svadmin/ui`、`@svadmin/ui/pro`、`@svadmin/ui/primitives`、`@svadmin/ui/rendering`、`@svadmin/ui/media`、`@svadmin/ui/rich-content`）：

```bash
bunx @svadmin/create swizzle BetaSchemaForm --eject --write
bunx @svadmin/create swizzle SearchTableTemplate --eject --target src/features/orders --write
```

## 在应用中接入覆盖组件

通过 `<AdminApp>` 的 `components` 属性挂载本地覆盖组件（或在自定义页面中直接引入）：

```svelte
<script lang="ts">
  import { AdminApp } from '@svadmin/ui';
  import CustomAutoTable from './components/svadmin/AutoTable.svelte';
</script>

<AdminApp components={{ AutoTable: CustomAutoTable }} ... />
```
