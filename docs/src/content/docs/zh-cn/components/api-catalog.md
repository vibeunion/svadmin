---
title: 组件 API 全量索引
description: 从 component-registry、design-contract 与 TypeScript $props() 自动生成的标准组件 Props、事件回调、Snippets、状态矩阵与 Svelte 5 用法示例。
---

# 组件参考与 Props 清单

Generated from `packages/ui/src/component-registry.ts` and `packages/ui/src/design-contract.ts`.
Do not edit by hand. Refresh with `bun scripts/component-docs.ts --write`.

## 设计契约（Design Contract）

| Contract | svadmin/design-v1 |
| Page families | list, form, detail, workspace, dashboard |
| Page states | ready, loading, empty, filtered-empty, error, forbidden |
| Metric tones | neutral, success, warning, danger, info |

## PagePattern

`@svadmin/ui/components/PagePattern.svelte`

### 属性（Props）

| 属性 | 类型 | 必填 | 默认值 | 可选值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| kind | enum | yes |  | list, form, detail, workspace, dashboard |  |
| title | string | yes |  |  |  |
| description | string |  |  |  |  |
| eyebrow | string |  |  |  |  |
| pageId | string |  |  |  |  |
| width | enum |  | default | narrow, default, wide, full |  |
| density | enum |  | comfortable | comfortable, compact | Deprecated compatibility prop; use the shared baseline. |
| state | enum |  | ready | ready, loading, empty, filtered-empty, error, forbidden |  |
| stateTitle | string |  |  |  |  |
| stateDescription | string |  |  |  |  |
| retry | callback |  |  |  | Use an error-state retry callback. |
| class | string |  |  |  |  |

### 状态矩阵（State Matrix）

| 状态 | 组件 |
| --- | --- |
| ready | page-pattern |
| loading | page-pattern |
| empty | page-pattern |
| filtered-empty | page-pattern |
| error | page-pattern |
| forbidden | page-pattern |

### 复制 Svelte 5 代码示例

```svelte
<PagePattern
  kind="list"
  title="Title"
  width="default"
  density="comfortable"
  state="ready"
>
  {#snippet children()}
  {/snippet}
  {#snippet actions()}
  {/snippet}
  {#snippet toolbar()}
  {/snippet}
  {#snippet metrics()}
  {/snippet}
  {#snippet secondary()}
  {/snippet}
  {#snippet footer()}
  {/snippet}
  {#snippet stateAction()}
  {/snippet}
</PagePattern>
```
## ContentPageShell

`@svadmin/ui/components/content/ContentPageShell.svelte`

### 属性（Props）

| 属性 | 类型 | 必填 | 默认值 | 可选值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| title | string |  |  |  |  |
| eyebrow | string |  |  |  |  |
| description | string |  |  |  |  |
| pageId | string |  |  |  |  |
| width | enum |  | default | narrow, default, wide, full |  |
| density | enum |  | comfortable | comfortable, compact | Deprecated compatibility prop; use the shared baseline. |
| headingLevel | enum |  | h1 | h1, h2 |  |
| class | string |  |  |  |  |

### 状态矩阵（State Matrix）

| 状态 | 组件 |
| --- | --- |
| default | content-page-shell |

### 复制 Svelte 5 代码示例

```svelte
<ContentPageShell
  width="default"
  density="comfortable"
  headingLevel="h1"
>
  {#snippet children()}
  {/snippet}
  {#snippet actions()}
  {/snippet}
  {#snippet toolbar()}
  {/snippet}
</ContentPageShell>
```
## ContentPageHeader

`@svadmin/ui/components/content/ContentPageHeader.svelte`

### 属性（Props）

| 属性 | 类型 | 必填 | 默认值 | 可选值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| title | string | yes |  |  |  |
| eyebrow | string |  |  |  |  |
| description | string |  |  |  |  |
| breadcrumbs | string[] |  |  |  |  |
| class | string |  |  |  |  |

### 状态矩阵（State Matrix）

| 状态 | 组件 |
| --- | --- |
| default | content-page-header |

### 复制 Svelte 5 代码示例

```svelte
<ContentPageHeader
  title="Title"
>
  {#snippet actions()}
  {/snippet}
</ContentPageHeader>
```
## MetricBlock

`@svadmin/ui/components/content/MetricBlock.svelte`

### 属性（Props）

| 属性 | 类型 | 必填 | 默认值 | 可选值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| label | string | yes |  |  |  |
| value | string | number | yes |  |  |  |
| detail | string |  |  |  |  |
| trend | string |  |  |  |  |
| trendTone | enum |  | neutral | positive, negative, warning, neutral |  |
| loading | boolean |  | false |  |  |
| href | string |  |  |  |  |
| onclick | callback |  |  |  |  |
| valueTitle | string |  |  |  |  |
| detailTitle | string |  |  |  |  |
| class | string |  |  |  |  |

### 状态矩阵（State Matrix）

| 状态 | 组件 |
| --- | --- |
| default | metric-block |
| loading | metric-block |

### 复制 Svelte 5 代码示例

```svelte
<MetricBlock
  label="Title"
  value={0}
  trendTone="neutral"
  loading={false}
>
  {#snippet icon()}
  {/snippet}
</MetricBlock>
```
## SettingsFieldRow

`@svadmin/ui/components/content/SettingsFieldRow.svelte`

### 属性（Props）

| 属性 | 类型 | 必填 | 默认值 | 可选值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| label | string | yes |  |  |  |
| description | string |  |  |  |  |
| separated | boolean |  | false |  |  |
| class | string |  |  |  |  |

### 状态矩阵（State Matrix）

| 状态 | 组件 |
| --- | --- |
| default | settings-field-row |
| separated | settings-field-row |

### 复制 Svelte 5 代码示例

```svelte
<SettingsFieldRow
  label="Title"
  separated={false}
>
  {#snippet control()}
  {/snippet}
</SettingsFieldRow>
```
## SettingsGroup

`@svadmin/ui/components/content/SettingsGroup.svelte`

### 属性（Props）

| 属性 | 类型 | 必填 | 默认值 | 可选值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| title | string | yes |  |  |  |
| description | string |  |  |  |  |
| class | string |  |  |  |  |
| bodyClass | string |  |  |  |  |

### 状态矩阵（State Matrix）

| 状态 | 组件 |
| --- | --- |
| default | settings-group |

### 复制 Svelte 5 代码示例

```svelte
<SettingsGroup
  title="Title"
>
  {#snippet children()}
  {/snippet}
  {#snippet actions()}
  {/snippet}
</SettingsGroup>
```
## WorkspaceLayout

`@svadmin/ui/components/content/WorkspaceLayout.svelte`

### 属性（Props）

| 属性 | 类型 | 必填 | 默认值 | 可选值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| secondaryWidth | string |  | 22rem |  |  |
| secondaryCollapsed | boolean |  | false |  |  |
| secondaryCollapsedWidth | string |  | 3rem |  |  |
| mobileOrder | enum |  | primary-first | primary-first, secondary-first |  |
| class | string |  |  |  |  |

### 状态矩阵（State Matrix）

| 状态 | 组件 |
| --- | --- |
| default | workspace-layout |
| secondary-collapsed | workspace-layout |

### 复制 Svelte 5 代码示例

```svelte
<WorkspaceLayout
  secondaryWidth="22rem"
  secondaryCollapsed={false}
  secondaryCollapsedWidth="3rem"
  mobileOrder="primary-first"
>
  {#snippet primary()}
  {/snippet}
  {#snippet summary()}
  {/snippet}
  {#snippet secondary()}
  {/snippet}
</WorkspaceLayout>
```
## button

`@svadmin/ui/components/ui/button/button.svelte`

### 属性（Props）

| 属性 | 类型 | 必填 | 默认值 | 可选值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| variant | enum |  | default | default, outline, secondary, ghost, destructive, link, dashed, text |  |
| size | enum |  | default | default, xs, sm, lg, icon, icon-xs, icon-sm, icon-lg |  |
| disabled | boolean |  | false |  |  |
| disabledReason | string |  |  |  |  |

### 状态矩阵（State Matrix）

| 状态 | 组件 |
| --- | --- |
| default | button |
| disabled | button |
| focus-visible | button |

### 复制 Svelte 5 代码示例

```svelte
<button
  variant="default"
  size="default"
  disabled={false}
>
  {#snippet children()}
  {/snippet}
</button>
```
## badge

`@svadmin/ui/components/ui/badge/badge.svelte`

### 属性（Props）

| 属性 | 类型 | 必填 | 默认值 | 可选值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| variant | enum |  | default | default, secondary, destructive, subtle, subtle-success, subtle-warning, subtle-destructive, subtle-pill, outline, ghost, link |  |
| size | enum |  | default | default, compact |  |

### 状态矩阵（State Matrix）

| 状态 | 组件 |
| --- | --- |
| default | badge |

### 复制 Svelte 5 代码示例

```svelte
<badge
  variant="default"
  size="default"
>
  {#snippet children()}
  {/snippet}
</badge>
```
## textarea

`@svadmin/ui/components/ui/textarea/textarea.svelte`

### 属性（Props）

| 属性 | 类型 | 必填 | 默认值 | 可选值 | 说明 |
| --- | --- | --- | --- | --- | --- |

### 状态矩阵（State Matrix）

| 状态 | 组件 |
| --- | --- |
| default | textarea |
| disabled | textarea |
| focus-visible | textarea |
| aria-invalid | textarea |

### 复制 Svelte 5 代码示例

```svelte
<textarea />
```
## SectionHeader

`@svadmin/ui/components/content/SectionHeader.svelte`

### 属性（Props）

| 属性 | 类型 | 必填 | 默认值 | 可选值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| title | string | yes |  |  |  |
| description | string |  |  |  |  |
| id | string |  |  |  |  |
| class | string |  |  |  |  |

### 状态矩阵（State Matrix）

| 状态 | 组件 |
| --- | --- |
| default | section-header |

### 复制 Svelte 5 代码示例

```svelte
<SectionHeader
  title="Title"
>
  {#snippet actions()}
  {/snippet}
</SectionHeader>
```
## PageToolbar

`@svadmin/ui/components/content/PageToolbar.svelte`

### 属性（Props）

| 属性 | 类型 | 必填 | 默认值 | 可选值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| class | string |  |  |  |  |

### 状态矩阵（State Matrix）

| 状态 | 组件 |
| --- | --- |
| default | page-toolbar |

### 复制 Svelte 5 代码示例

```svelte
<PageToolbar>
  {#snippet leading()}
  {/snippet}
  {#snippet trailing()}
  {/snippet}
  {#snippet children()}
  {/snippet}
</PageToolbar>
```
## StatusBadge

`@svadmin/ui/components/content/StatusBadge.svelte`

### 属性（Props）

| 属性 | 类型 | 必填 | 默认值 | 可选值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| status | enum | yes |  | success, warning, danger, info, neutral |  |
| label | string |  |  |  | Defaults to status |
| class | string |  |  |  |  |

### 状态矩阵（State Matrix）

| 状态 | 组件 |
| --- | --- |
| default | status-badge |

### 复制 Svelte 5 代码示例

```svelte
<StatusBadge
  status="success"
 />
```
## card

`@svadmin/ui/components/ui/card/card.svelte`

### 属性（Props）

| 属性 | 类型 | 必填 | 默认值 | 可选值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| size | enum |  | default | default, sm |  |
| hoverable | boolean |  | false |  |  |
| bordered | boolean |  | true |  |  |
| loading | boolean |  | false |  |  |
| class | string |  |  |  |  |

### 状态矩阵（State Matrix）

| 状态 | 组件 |
| --- | --- |
| default | card |
| hoverable | card |
| loading | card |

### 复制 Svelte 5 代码示例

```svelte
<card
  size="default"
  hoverable={false}
  bordered={true}
  loading={false}
>
  {#snippet children()}
  {/snippet}
  {#snippet extra()}
  {/snippet}
  {#snippet cover()}
  {/snippet}
  {#snippet actions()}
  {/snippet}
</card>
```
## alert

`@svadmin/ui/components/ui/alert/alert.svelte`

### 属性（Props）

| 属性 | 类型 | 必填 | 默认值 | 可选值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| variant | enum |  | default | default, destructive, warning, success |  |
| banner | boolean |  | false |  |  |
| closable | boolean |  | false |  |  |
| showIcon | boolean |  | false |  |  |
| center | boolean |  | false |  |  |
| class | string |  |  |  |  |

### 状态矩阵（State Matrix）

| 状态 | 组件 |
| --- | --- |
| default | alert |
| banner | alert |
| closable | alert |

### 复制 Svelte 5 代码示例

```svelte
<alert
  variant="default"
  banner={false}
  closable={false}
  showIcon={false}
  center={false}
>
  {#snippet children()}
  {/snippet}
  {#snippet icon()}
  {/snippet}
  {#snippet action()}
  {/snippet}
</alert>
```
## tabs

`@svadmin/ui/components/ui/tabs/tabs.svelte`

### 属性（Props）

| 属性 | 类型 | 必填 | 默认值 | 可选值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| position | enum |  | top | top, bottom, left, right |  |
| orientation | enum |  | horizontal | horizontal, vertical |  |
| variant | enum |  | default | default, line, card, card-gutter, rounded, capsule, text |  |
| size | enum |  | default | mini, small, default, large |  |
| class | string |  |  |  |  |

### 状态矩阵（State Matrix）

| 状态 | 组件 |
| --- | --- |
| default | tabs |
| active | tabs |
| disabled | tabs |

### 复制 Svelte 5 代码示例

```svelte
<tabs
  position="top"
  orientation="horizontal"
  variant="default"
  size="default"
>
  {#snippet children()}
  {/snippet}
</tabs>
```
## dialog-content

`@svadmin/ui/components/ui/dialog/dialog-content.svelte`

### 属性（Props）

| 属性 | 类型 | 必填 | 默认值 | 可选值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| size | enum |  |  | sm, md, lg |  |
| loading | boolean |  | false |  |  |
| fullscreenable | boolean |  | false |  |  |
| draggable | boolean |  | false |  |  |
| class | string |  |  |  |  |

### 状态矩阵（State Matrix）

| 状态 | 组件 |
| --- | --- |
| open | dialog |
| closed | dialog |
| loading | dialog |
| fullscreen | dialog |

### 复制 Svelte 5 代码示例

```svelte
<dialog-content
  loading={false}
  fullscreenable={false}
  draggable={false}
>
  {#snippet children()}
  {/snippet}
</dialog-content>
```
## sheet

`@svadmin/ui/components/ui/sheet/sheet.svelte`

### 属性（Props）

| 属性 | 类型 | 必填 | 默认值 | 可选值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| open | boolean |  | false |  |  |
| side | enum |  | right | left, right, top, bottom |  |
| resizable | boolean |  | false |  |  |
| loading | boolean |  | false |  |  |
| class | string |  |  |  |  |

### 状态矩阵（State Matrix）

| 状态 | 组件 |
| --- | --- |
| open | sheet |
| closed | sheet |
| loading | sheet |

### 复制 Svelte 5 代码示例

```svelte
<sheet
  open={false}
  side="right"
  resizable={false}
  loading={false}
>
  {#snippet children()}
  {/snippet}
</sheet>
```
## input

`@svadmin/ui/components/ui/input/input.svelte`

### 属性（Props）

| 属性 | 类型 | 必填 | 默认值 | 可选值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| size | enum |  | default | mini, small, compact, sm, default, large, lg |  |
| status | enum |  | normal | normal, success, warning, error, loading |  |
| allowClear | boolean |  | false |  |  |
| showCount | boolean |  | false |  |  |
| class | string |  |  |  |  |

### 状态矩阵（State Matrix）

| 状态 | 组件 |
| --- | --- |
| default | input |
| focus | input |
| disabled | input |
| loading | input |
| error | input |
| warning | input |
| success | input |

### 复制 Svelte 5 代码示例

```svelte
<input
  size="default"
  status="normal"
  allowClear={false}
  showCount={false}
>
  {#snippet prefix()}
  {/snippet}
  {#snippet suffix()}
  {/snippet}
  {#snippet addonBefore()}
  {/snippet}
  {#snippet addonAfter()}
  {/snippet}
</input>
```
## select

`@svadmin/ui/components/ui/select/select.svelte`

### 属性（Props）

| 属性 | 类型 | 必填 | 默认值 | 可选值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| size | enum |  | default | mini, small, default, large, compact |  |
| status | enum |  | normal | normal, warning, error |  |
| borderless | boolean |  | false |  |  |
| class | string |  |  |  |  |

### 状态矩阵（State Matrix）

| 状态 | 组件 |
| --- | --- |
| default | select |
| disabled | select |
| error | select |

### 复制 Svelte 5 代码示例

```svelte
<select
  size="default"
  status="normal"
  borderless={false}
>
  {#snippet children()}
  {/snippet}
</select>
```
## Steps

`@svadmin/ui/components/Steps.svelte`

### 属性（Props）

| 属性 | 类型 | 必填 | 默认值 | 可选值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| current | number |  | 0 |  |  |
| direction | enum |  | horizontal | horizontal, vertical |  |
| type | enum |  | default | default, line, dot, arrow, navigation, inline |  |
| size | enum |  | default | mini, small, default, large |  |
| status | enum |  | process | wait, process, finish, error |  |
| lineless | boolean |  | false |  |  |
| class | string |  |  |  |  |

### 状态矩阵（State Matrix）

| 状态 | 组件 |
| --- | --- |
| wait | steps |
| process | steps |
| finish | steps |
| error | steps |
| disabled | steps |

### 复制 Svelte 5 代码示例

```svelte
<Steps
  current={0}
  direction="horizontal"
  type="default"
  size="default"
  status="process"
  lineless={false}
 />
```
## Collapse

`@svadmin/ui/components/Collapse.svelte`

### 属性（Props）

| 属性 | 类型 | 必填 | 默认值 | 可选值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| multiple | boolean |  | true |  |  |
| accordion | boolean |  | false |  |  |
| bordered | boolean |  | true |  |  |
| ghost | boolean |  | false |  |  |
| size | enum |  | default | mini, small, default, large |  |
| class | string |  |  |  |  |

### 状态矩阵（State Matrix）

| 状态 | 组件 |
| --- | --- |
| open | collapse |
| closed | collapse |
| disabled | collapse |

### 复制 Svelte 5 代码示例

```svelte
<Collapse
  multiple={true}
  accordion={false}
  bordered={true}
  ghost={false}
  size="default"
>
  {#snippet children()}
  {/snippet}
  {#snippet expandIcon()}
  {/snippet}
</Collapse>
```
## Timeline

`@svadmin/ui/components/Timeline.svelte`

### 属性（Props）

| 属性 | 类型 | 必填 | 默认值 | 可选值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| mode | enum |  | vertical | vertical, horizontal, alternate, right |  |
| labelPosition | enum |  | same | same, relative |  |
| reverse | boolean |  | false |  |  |
| lineType | enum |  | solid | solid, dashed, dotted |  |
| class | string |  |  |  |  |

### 状态矩阵（State Matrix）

| 状态 | 组件 |
| --- | --- |
| default | timeline |
| active | timeline |
| pending | timeline |

### 复制 Svelte 5 代码示例

```svelte
<Timeline
  mode="vertical"
  labelPosition="same"
  reverse={false}
  lineType="solid"
>
  {#snippet children()}
  {/snippet}
  {#snippet dot()}
  {/snippet}
  {#snippet pendingDot()}
  {/snippet}
</Timeline>
```
## Tree

`@svadmin/ui/components/Tree.svelte`

### 属性（Props）

| 属性 | 类型 | 必填 | 默认值 | 可选值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| size | enum |  | default | mini, small, default, large |  |
| checkable | boolean |  | false |  |  |
| selectable | boolean |  | true |  |  |
| multiple | boolean |  | false |  |  |
| showLine | boolean |  | false |  |  |
| draggable | boolean |  | false |  |  |
| class | string |  |  |  |  |

### 状态矩阵（State Matrix）

| 状态 | 组件 |
| --- | --- |
| default | tree |
| selected | tree |
| checked | tree |
| expanded | tree |
| disabled | tree |

### 复制 Svelte 5 代码示例

```svelte
<Tree
  size="default"
  checkable={false}
  selectable={true}
  multiple={false}
  showLine={false}
  draggable={false}
>
  {#snippet icon()}
  {/snippet}
  {#snippet titleRender()}
  {/snippet}
  {#snippet extra()}
  {/snippet}
</Tree>
```
## DatePicker

`@svadmin/ui/components/DatePicker.svelte`

### 属性（Props）

| 属性 | 类型 | 必填 | 默认值 | 可选值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| picker | enum |  | date | date, week, month, year, quarter |  |
| size | enum |  | default | mini, small, default, large |  |
| status | enum |  | normal | normal, warning, error |  |
| allowClear | boolean |  | true |  |  |
| multiple | boolean |  | false |  |  |
| class | string |  |  |  |  |

### 状态矩阵（State Matrix）

| 状态 | 组件 |
| --- | --- |
| default | date-picker |
| open | date-picker |
| disabled | date-picker |
| error | date-picker |
| warning | date-picker |

### 复制 Svelte 5 代码示例

```svelte
<DatePicker
  picker="date"
  size="default"
  status="normal"
  allowClear={true}
  multiple={false}
>
  {#snippet extra()}
  {/snippet}
  {#snippet cellRender()}
  {/snippet}
</DatePicker>
```
## Cascader

`@svadmin/ui/components/Cascader.svelte`

### 属性（Props）

| 属性 | 类型 | 必填 | 默认值 | 可选值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| mode | enum |  | default | default, panel |  |
| size | enum |  | default | mini, small, default, large |  |
| status | enum |  | normal | normal, warning, error |  |
| multiple | boolean |  | false |  |  |
| showSearch | boolean |  | false |  |  |
| allowClear | boolean |  | true |  |  |
| class | string |  |  |  |  |

### 状态矩阵（State Matrix）

| 状态 | 组件 |
| --- | --- |
| default | cascader |
| open | cascader |
| disabled | cascader |
| error | cascader |
| warning | cascader |

### 复制 Svelte 5 代码示例

```svelte
<Cascader
  mode="default"
  size="default"
  status="normal"
  multiple={false}
  showSearch={false}
  allowClear={true}
>
  {#snippet tagRender()}
  {/snippet}
</Cascader>
```

## 组件 Props API 摘要（自动解析自 TypeScript `$props()`，共 797 个组件）

以下表格由 `scripts/component-docs.ts` 通过 TypeScript AST 自动解析各组件 `<script lang="ts">` 中的 `interface Props`、JSDoc 注释、工具类型展开（`Pick`/`Partial`/`Omit`）、事件回调与 Snippets 生成。

### AbacPolicyMatrix

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/AbacPolicyMatrix.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `rules` | `AbacPolicyRule[]` |  | $bindable | `[ { id: 'abac-01', name: '财务经理大额资金调拨审批放行', description: '财务部职级 >= M2 且交易金额 <= 5,000,000 时直接放行', effect: 'allow', resource: 'TreasuryPayment', action: 'write', subjects: [ { field: 'department', operator: 'eq', value: '财务部' }, { field: 'level', operator: 'gte', value: 'M2' }, ], resources: [ { field: 'amount', operator: 'lte', value: '5000000' }, ], environmentNote: '企业内部专用专线 IP 访问', priority: 100, enabled: true, }, { id: 'abac-02', name: '普通业务专员薪酬资产动态脱敏', description: '非人力核心岗位调阅员工列表时，隐藏银行账号与薪资金额', effect: 'mask', resource: 'EmployeeCompensation', action: 'read', subjects: [ { field: 'role', operator: 'in', value: '业务专员,客户运营' }, ], resources: [ { field: 'classification', operator: 'eq', value: '核心隐私' }, ], environmentNote: '全时段适用', priority: 85, enabled: true, }, { id: 'abac-03', name: '非工作时段核心审计库防篡改阻断', description: '夜间 22:00 - 次日 08:00 严禁任何物理删除与结构变更操作', effect: 'deny', resource: 'AuditArchiveStore', action: 'delete', subjects: [ { field: 'role', operator: 'in', value: '全部人员' }, ], resources: [ { field: 'system_tier', operator: 'eq', value: '等保三级库' }, ], environmentNote: '非工作时段触发强制拦截', priority: 95, enabled: true, }, { id: 'abac-04', name: '大批量跨租户数据导出强制 MFA', description: '单次导出超 10,000 条数据必须触发二次 OTP 身份挑战验证', effect: 'require_mfa', resource: 'BatchDataExport', action: 'export', subjects: [ { field: 'role', operator: 'eq', value: '数据管理员' }, ], resources: [ { field: 'record_count', operator: 'gte', value: '10000' }, ], environmentNote: '需绑定双因子 TOTP 令牌', priority: 90, enabled: true, }, ]` |  |
| `title` | `string` |  |  | `'企业级 ABAC 动态访问控制策略矩阵 (Policy Matrix)'` |  |
| `description` | `string` |  |  | `'综合主体属性（部门/职级）、客体属性（数据密级/金额）与环境约束动态判定访问权限'` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onToggleRule` | `((ruleId: string, enabled: boolean) => void)` |  |  |
| `onAddRule` | `(() => void)` |  |  |
| `onDeleteRule` | `((ruleId: string) => void)` |  |  |

### AboutSettings

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/AboutSettings.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `version` | `string` |  |  |  |  |
| `headingLevel` | `'h1' \| 'h2'` |  |  | `'h1'` |  |

### Access

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/Access.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `accessible` | `boolean` |  |  |  | Whether the protected content is accessible to the current user |
| `access` | `string \| readonly string[]` |  |  |  | Optional useAccess() key or array of keys shorthand |
| `accessAll` | `readonly string[]` |  |  |  |  |
| `accessAny` | `readonly string[]` |  |  |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `fallback` | `Snippet` |  | Optional fallback rendered when accessible is false |
| `children` | `Snippet` |  | Protected content rendered when accessible is true |

### AccessRevocationMatrix

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/AccessRevocationMatrix.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `employeeId` | `string` | 是 |  |  |  |
| `employeeName` | `string` | 是 |  |  |  |
| `systems` | `TargetSystemAccess[]` |  |  | `[]` |  |
| `batchRevoking` | `boolean` |  |  | `false` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onRevokeSingle` | `(systemId: string) => void` |  |  |
| `onRevokeBatch` | `(systemIds: string[]) => void` |  |  |
| `onRetryFailed` | `(systemId: string) => void` |  |  |
| `onAuditLogExport` | `() => void` |  |  |

### AccountCenterTemplate

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/templates/AccountCenterTemplate.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `profile` | `AccountCenterProfile` | 是 |  |  |  |
| `tags` | `string[]` |  | $bindable | `[]` |  |
| `articles` | `AccountCenterArticle[]` |  |  | `[]` |  |
| `applications` | `AccountCenterApplication[]` |  |  | `[]` |  |
| `projects` | `ProjectSummary[]` |  |  | `[]` |  |
| `activeTab` | `'articles' \| 'applications' \| 'projects'` |  | $bindable | `'articles'` |  |
| `pageId` | `string` |  |  | `'account-center'` |  |
| `width` | `'narrow' \| 'default' \| 'wide'` |  |  | `'wide'` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onTagsChange` | `(tags: string[]) => void` |  |  |
| `onArticleAction` | `(action: 'like' \| 'star' \| 'comment', article: AccountCenterArticle) => void` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |
| `articlesSlot` | `Snippet` |  |  |
| `applicationsSlot` | `Snippet` |  |  |
| `projectsSlot` | `Snippet` |  |  |

### ActionPalette

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/ActionPalette.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |  |
| `selectedRecords` | `Record<string, unknown>[]` |  |  | `[]` |  |
| `actions` | `PaletteActionItem[]` |  |  | `[ { id: 'assign', label: '批量指派负责人', category: '流转', shortcut: 'A', requiresParam: true, paramPlaceholder: '输入被指派人姓名/工号' }, { id: 'expedite', label: '标记加急处理', category: '操作', shortcut: 'E', description: '提升工单与审批优先级' }, { id: 'verify', label: '核验通过', category: '审核', shortcut: 'V', description: '批量移入已核验状态' }, { id: 'reject', label: '批量驳回', category: '审核', shortcut: 'R', danger: true, requiresParam: true, paramPlaceholder: '填写驳回原因' }, { id: 'tag', label: '添加业务标签', category: '操作', shortcut: 'T', requiresParam: true, paramPlaceholder: '标签名称' }, ]` |  |
| `placeholder` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onExecuteAction` | `((actionId: string, param?: string) => void)` |  |  |
| `onClose` | `(() => void)` |  |  |

### ActivityFeed

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/ActivityFeed.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `activities` | `ActivityItem[]` |  |  | `[]` |  |
| `title` | `string` |  |  | `'Activity & Timeline Stream'` |  |
| `emptyLabel` | `string` |  |  | `'No recent activities'` |  |
| `countLabel` | `string` |  |  |  |  |
| `allowComment` | `boolean` |  |  | `true` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onaddcomment` | `(comment: string) => void \| Promise<void>` |  |  |

### ActivityTimeline

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/profile/ActivityTimeline.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `activities` | `ActivityItem[]` |  |  | `[]` |  |
| `showAutoRefresh` | `boolean` |  |  | `true` |  |

### AdminApp

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/AdminApp.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `siteUrl` | `string` |  |  |  |  |
| `routeMode` | `'hash' \| 'path' \| 'auto'` |  |  |  |  |
| `notifications` | `NotificationItem[]` |  |  |  |  |
| `notificationUnreadCount` | `number` |  |  |  |  |
| `notificationHasMore` | `boolean` |  |  |  |  |
| `notificationLoadingMore` | `boolean` |  |  |  |  |
| `appList` | `readonly AppListItem[]` |  |  |  |  |
| `appListTitle` | `string` |  |  |  |  |
| `showFullscreen` | `boolean` |  |  |  |  |
| `showTabs` | `boolean` |  |  |  |  |
| `maxKeepAliveTabs` | `number` |  |  |  |  |
| `maxTopNavItems` | `number` |  |  |  |  |
| `splitMenus` | `boolean` |  |  |  |  |
| `pageTransitionPreset` | `PageTransitionPreset` |  |  |  |  |
| `beforeTabClose` | `(paths: string[]) => boolean \| Promise<boolean>` |  |  |  |  |
| `tabStorageKey` | `string` |  |  |  |  |
| `tabStorage` | `'session' \| 'local'` |  |  |  |  |
| `footer` | `Snippet \| boolean` |  |  |  |  |
| `watermark` | `string \| boolean` |  |  |  |  |
| `waterMarkProps` | `LayoutWaterMarkProps` |  |  |  |  |
| `searchableSidebar` | `boolean` |  |  |  |  |
| `siderMenuType` | `'sub' \| 'group'` |  |  |  |  |
| `flatMenu` | `boolean` |  |  |  |  |
| `collapsedButtonRender` | `Snippet<[{ collapsed: boolean; toggle: () => void }]> \| false` |  |  |  |  |
| `headerTitleRender` | `Snippet<[{ title: string }]> \| string` |  |  |  |  |
| `avatarProps` | `LayoutAvatarProps` |  |  |  |  |
| `breadcrumbRender` | `Snippet<[{ path: string }]> \| false` |  |  |  |  |
| `pageTitleRender` | `Snippet<[{ title: string; path: string }]> \| false` |  |  |  |  |
| `menuDataRender` | `MenuDataRenderFn` |  |  |  |  |
| `menuItemRender` | `MenuItemRenderSnippet` |  |  |  |  |
| `subMenuItemRender` | `SubMenuItemRenderSnippet` |  |  |  |  |
| `bgLayoutImgList` | `readonly LayoutBgImgItem[]` |  |  |  |  |
| `showHeader` | `boolean` |  |  |  |  |
| `showMenu` | `boolean` |  |  |  |  |
| `fixedHeader` | `boolean` |  |  |  |  |
| `fixSiderbar` | `boolean` |  |  |  |  |
| `siderWidth` | `number` |  |  |  |  |
| `showSearch` | `boolean` |  |  |  |  |
| `showThemeToggle` | `boolean` |  |  |  |  |
| `headerRender` | `Snippet<[{ title: string; collapsed: boolean }]> \| false` |  |  |  |  |
| `showSettingsTrigger` | `boolean` |  |  |  |  |
| `showSidebarFooterControls` | `boolean` |  |  |  |  |
| `mfaEnrollmentProvider` | `MfaEnrollmentProvider` |  |  |  |  |
| `notificationPreferencesProvider` | `NotificationPreferencesProvider` |  |  |  |  |
| `memberDirectoryProvider` | `MemberDirectoryProvider` |  |  |  |  |
| `dataProvider` | `DataProviderInput` |  |  |  | Single provider, or named providers such as '{ default, analytics }'. |
| `providerBundle` | `AdminProviderBundle` |  |  |  | Core canonical provider bundle. Existing top-level props take precedence. |
| `providers` | `AdminProviderBundle` |  |  |  | Compatibility alias for providerBundle. |
| `authProvider` | `AuthProvider` |  |  |  |  |
| `accessControlProvider` | `AccessControlProvider` |  |  |  |  |
| `liveProvider` | `LiveProvider` |  |  |  |  |
| `auditLogProvider` | `AuditLogProvider` |  |  |  |  |
| `notificationProvider` | `NotificationProvider` |  |  |  |  |
| `chatProvider` | `ChatProvider` |  |  |  |  |
| `agentProvider` | `AgentProvider` |  |  |  |  |
| `taskProvider` | `TaskProvider` |  |  |  |  |
| `routerProvider` | `RouterProvider` |  |  |  |  |
| `tenantAdapter` | `TenantAdapter` |  |  |  |  |
| `organizationProvider` | `OrganizationProvider` |  |  |  |  |
| `identityGovernanceProvider` | `IdentityGovernanceProvider` |  |  |  |  |
| `sessionProvider` | `SessionProvider` |  |  |  |  |
| `credentialProvider` | `CredentialProvider` |  |  |  |  |
| `storageProvider` | `StorageProvider` |  |  |  |  |
| `getInitialState` | `() => Promise<Record<string, unknown>> \| Record<string, unknown>` |  |  |  |  |
| `getDict` | `DictProvider` |  |  |  | Remote dictionary loader injected into '@svadmin/core' 'useDict()'. |
| `access` | `AccessFactory<Record<string, boolean>, Record<string, unknown>>` |  |  |  | Synchronous declarative permission factory or map for 'useAccess()' & '<Access>'. |
| `models` | `Record<string, ModelFactory \| unknown>` |  |  |  | Shared model factories or instances for 'useModel()'. |
| `tenant` | `TenantContext` |  |  |  | Request/tree-scoped tenant. Tenant identifiers are never rendered by DevTools. |
| `resources` | `ResourceDefinition[]` | 是 |  |  |  |
| `locale` | `string` |  | $bindable |  | Undefined releases the bound locale to provider/browser detection (English during SSR). |
| `i18nProvider` | `I18nProvider` |  |  |  | Optional tree-local translation provider. |
| `title` | `string` |  |  | `'Admin'` |  |
| `defaultTheme` | `ThemeMode` |  |  |  |  |
| `themeConfig` | `ThemeConfig` |  |  |  | Theme configuration for dark-first mode, CSS overrides, etc. |
| `loginDefaults` | `{ identifier?: string; password?: string; hint?: string; layout?: 'centered' \| 'split'; brandTitle?: string; brandDescription?: string; showRememberMe?: boolean; }` |  |  |  | Prefill and display credentials on the default login page, useful for demos/examples. |
| `loginLayout` | `'centered' \| 'split'` |  |  |  |  |
| `loginBrandTitle` | `string` |  |  |  |  |
| `loginBrandDescription` | `string` |  |  |  |  |
| `loginProps` | `Record<string, unknown>` |  |  |  |  |
| `components` | `Partial<ComponentRegistry>` |  |  |  | Override default components via DI |
| `resourcePages` | `Record<string, { list?: Component<{ resourceName: string }>; create?: Component<{ resourceName: string; mode?: 'create' }>; edit?: Component<{ resourceName: string; mode?: 'edit'; id?: string \| number }>; show?: Component<{ resourceName: string; id?: string \| number }>; clone?: Component<{ resourceName: string; mode?: 'clone'; id?: string \| number }>; }>` |  |  |  | Resource-specific page overrides while keeping svadmin defaults as fallback. |
| `menu` | `MenuItem[]` |  |  |  | Custom multi-level menu configuration |
| `pageRoutes` | `readonly AdminPageRoute[]` |  |  |  | Product or application surface routes rendered before resource fallbacks. |
| `queryClient` | `QueryClient` |  |  |  | Optional TanStack Query client override. |
| `queryClientDefaultOptions` | `DefaultOptions` |  |  |  | Optional TanStack Query default options override when QueryClient is not supplied. |
| `keepAliveTabs` | `boolean` |  |  |  |  |
| `initialPreferences` | `Partial<UiPreferences>` |  |  |  |  |
| `menuLoader` | `() => Promise<MenuItem[]> \| MenuItem[]` |  |  |  |  |
| `enableLockScreen` | `boolean` |  |  | `false` |  |
| `lockIdleMinutes` | `number` |  |  | `0` |  |
| `isolateRouteErrors` | `boolean` |  |  | `true` | Isolate runtime errors inside routed views without unmounting the shell (default true). |
| `tenants` | `Tenant[]` |  |  |  |  |
| `currentTenantId` | `string` |  |  |  |  |
| `tenantPlacement` | `'sidebar' \| 'header' \| 'auto'` |  |  |  |  |
| `devtoolsEnabled` | `boolean` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onnotificationloadmore` | `() => void \| Promise<void>` |  |  |
| `onnotificationread` | `(item: NotificationItem) => void \| Promise<void>` |  |  |
| `onnotificationreadall` | `() => void \| Promise<void>` |  |  |
| `onnotificationopen` | `(item: NotificationItem) => void \| Promise<void>` |  |  |
| `onTabRefresh` | `(path: string) => void` |  |  |
| `onCollapse` | `((collapsed: boolean) => void)` |  |  |
| `onUserClick` | `(() => void)` |  |  |
| `onUnlock` | `(password: string) => Promise<boolean> \| boolean` |  |  |
| `onTenantSwitch` | `((tenantId: string) => void)` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `aiAssistant` | `Snippet<[LayoutAIAssistantProps]>` |  |  |
| `menuHeader` | `Snippet<[{ collapsed: boolean }]>` |  |  |
| `menuFooter` | `Snippet<[{ collapsed: boolean }]>` |  |  |
| `menuExtraRender` | `Snippet<[{ collapsed: boolean }]>` |  |  |
| `headerContentRender` | `Snippet` |  |  |
| `headerActions` | `Snippet` |  |  |
| `actionsRender` | `Snippet` |  |  |
| `rightContentRender` | `Snippet` |  |  |
| `initialStateLoadingFallback` | `Snippet` |  | Fallback rendered while async getInitialState is still resolving. |
| `dashboard` | `Snippet` |  |  |
| `loginPage` | `Snippet` |  |  |
| `routeErrorFallback` | `Snippet<[{ error: Error; reset: () => void }]>` |  |  |

### AdminCopilotWidget

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/AdminCopilotWidget.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` |  |  | `'智能业务表格副驾驶'` | 浮窗卡片主标题 |
| `botName` | `string` |  |  | `'SVAdmin Copilot'` | 机器人助手名称，默认 "SVAdmin Copilot" |
| `placeholder` | `string` |  |  | `'输入自然语言，例如：“筛选华东大区大额已支付订单”...'` | 输入框占位提示文本 |
| `suggestedPrompts` | `string[]` |  |  | `[ '筛选出本周华东大区大额订单', '有哪些高危待复核的异常单据？', '帮我汇总当月各团队销售达成率', ]` | 快捷预设提示词气泡列表 |
| `defaultOpen` | `boolean` |  |  | `false` | 是否默认展开浮窗 |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onapplyfilter` | `((filter: CopilotFilterSuggestion) => void)` |  | 点击应用推荐筛选条件到当前页面的回调 |
| `onsendmessage` | `((query: string) => Promise<string \| CopilotMessage> \| string \| CopilotMessage)` |  | 发送提问消息回调，支持返回回复文本或完整消息对象 |

### AdminLockController

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/AdminLockController.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `locked` | `boolean` |  | $bindable | `false` |  |
| `idleTimeoutMinutes` | `number` |  |  | `0` |  |
| `warningSeconds` | `number` |  |  | `60` |  |
| `user` | `LockScreenUser` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onUnlock` | `((password: string) => Promise<boolean> \| boolean)` |  |  |
| `onLock` | `(() => void)` |  |  |

### AdvancedDetailTemplate

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/templates/AdvancedDetailTemplate.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` | 是 |  |  |  |
| `eyebrow` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `kpis` | `Array<{ label: string; value: string \| number; detail?: string; trend?: string; trendTone?: MetricTrendTone }>` |  |  |  |  |
| `sections` | `Array<{ title?: string; items: DescriptionItem[]; columns?: 1 \| 2 \| 3 \| 4 }>` |  |  |  |  |
| `fields` | `DescriptionItem[]` |  |  |  |  |
| `activityItems` | `TimelineItem[]` |  |  |  |  |
| `relatedMembers` | `MemberSummary[]` |  |  |  |  |
| `pageId` | `string` |  |  | `'advanced-detail'` |  |
| `width` | `'narrow' \| 'default' \| 'wide'` |  |  | `'wide'` |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |
| `metrics` | `Snippet` |  |  |
| `details` | `Snippet` |  |  |
| `activity` | `Snippet` |  |  |
| `related` | `Snippet` |  |  |
| `footer` | `Snippet` |  |  |

### AdvancedFormTemplate

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/templates/AdvancedFormTemplate.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` | 是 |  |  |  |
| `description` | `string` |  |  |  |  |
| `groups` | `FormGroupSection[]` |  |  | `[]` |  |
| `values` | `Record<string, unknown>` |  | $bindable | `{}` |  |
| `summaryItems` | `DescriptionItem[]` |  |  |  |  |
| `activityItems` | `TimelineItem[]` |  |  |  |  |
| `submitText` | `string` |  |  |  |  |
| `showResult` | `boolean` |  |  | `false` |  |
| `resultTitle` | `string` |  |  |  |  |
| `resultSubtitle` | `string` |  |  |  |  |
| `pageId` | `string` |  |  | `'advanced-form'` |  |
| `width` | `'narrow' \| 'default' \| 'wide'` |  |  | `'wide'` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onsubmit` | `(values: Record<string, unknown>) => void \| Promise<void>` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |
| `form` | `Snippet` |  |  |
| `summary` | `Snippet` |  |  |
| `activity` | `Snippet` |  |  |
| `footer` | `Snippet` |  |  |

### AdvancedProfileTemplate

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/templates/AdvancedProfileTemplate.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` | 是 |  |  |  |
| `eyebrow` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `kpis` | `Array<{ label: string; value: string \| number; detail?: string; trend?: string; trendTone?: MetricTrendTone }>` |  |  |  |  |
| `profileData` | `UserInfoProfileData` |  |  |  |  |
| `sections` | `Array<{ title?: string; items: DescriptionItem[]; columns?: 1 \| 2 \| 3 \| 4 }>` |  |  |  |  |
| `projectItems` | `ProjectSummary[]` |  |  |  |  |
| `permissionItems` | `Array<{ name: string; scope?: string; status?: string }>` |  |  |  |  |
| `activityItems` | `TimelineItem[]` |  |  |  |  |
| `pageId` | `string` |  |  | `'advanced-profile'` |  |
| `width` | `'narrow' \| 'default' \| 'wide'` |  |  | `'wide'` |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |
| `metrics` | `Snippet` |  |  |
| `profile` | `Snippet` |  |  |
| `tabs` | `Snippet` |  |  |
| `projects` | `Snippet` |  |  |
| `permissions` | `Snippet` |  |  |
| `activity` | `Snippet` |  |  |
| `footer` | `Snippet` |  |  |

### AdvancedQueryBuilder

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/QueryBuilder.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `fields` | `QueryField[]` |  |  | `[]` |  |
| `initialValue` | `QueryGroup` |  |  |  |  |
| `maxDepth` | `number` |  |  | `3` |  |
| `readOnly` | `boolean` |  |  | `false` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `((value: QueryGroup) => void)` |  |  |

### Affix

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/Affix.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `top` | `number` |  |  |  |  |
| `offsetTop` | `number` |  |  |  |  |
| `bottom` | `number` |  |  |  |  |
| `offsetBottom` | `number` |  |  |  |  |
| `target` | `string \| (() => HTMLElement \| Window \| null)` |  |  | `'window'` |  |
| `targetContainer` | `string \| (() => HTMLElement \| Window \| null)` |  |  |  | Outer scroll container when nested inside a Drawer, Modal, or Splitter pane ('target !== window'). |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'Affix'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'Affix'>>` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |
| `style` | `string` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `((stuck: boolean) => void)` |  |  |
| `onChange` | `((stuck: boolean) => void)` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` | 是 |  |

### AlertBanner

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/AnnouncementBanner.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `message` | `string` |  |  |  | 单条公告文案（与 items 互斥，简易单条模式） |
| `items` | `AnnouncementItem[]` |  |  |  | 多条公告列表，支持自动轮播与手动翻页 |
| `tone` | `'info' \| 'warning' \| 'error' \| 'success'` |  |  | `'warning'` | 严重级别/色彩语义，默认 'warning' |
| `live` | `'off' \| 'polite' \| 'assertive'` |  |  |  | 屏幕阅读器播报策略；未指定时由 blocking 推导 |
| `blocking` | `boolean` |  |  | `true` | 是否阻断当前任务；非阻断提示应设置为 false |
| `countdownTo` | `Date \| string \| number` |  |  |  | 维护/停服倒计时目标时间，自动计算并展示倒计时 |
| `countdownPrefix` | `string` |  |  | `'距系统维护还剩: '` | 倒计时前缀文案，默认 "距系统维护还剩: " |
| `closable` | `boolean` |  |  | `true` | 是否可手动关闭，默认 true |
| `storageKey` | `string` |  |  |  | 点击关闭后保存至 localStorage 的 key，下次访问直接隐藏 |
| `interval` | `number` |  |  | `4000` | 多条公告轮播间隔（毫秒），默认 4000ms，为 0 时不自动轮播 |
| `actionText` | `string` |  |  |  | 快捷操作按钮文本 |
| `actionHref` | `string` |  |  |  | 快捷操作按钮跳转链接 |
| `size` | `'sm' \| 'md'` |  |  | `'md'` | 尺寸规格：'sm' (紧凑) 或 'md' (标准) |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `oncountdownend` | `(() => void)` |  | 倒计时结束时回调 |
| `onaction` | `(() => void)` |  | 快捷操作按钮点击回调 |
| `onclose` | `(() => void)` |  | 关闭横幅回调 |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  | 自定义右侧操作区插槽 |

### AlertIncidentTimeline

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/IncidentWarRoomDrawer.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |  |
| `incidentId` | `string` |  |  | `'INC-2026-902'` |  |
| `title` | `string` |  |  | `'生产主数据库连接池耗尽告警'` |  |
| `severity` | `IncidentSeverity` |  |  | `'P0'` |  |
| `impactUsers` | `number` |  |  | `18400` |  |
| `startedAt` | `string` |  |  | `'10分钟前'` |  |
| `timeline` | `IncidentTimelineEvent[]` |  |  | `[ { id: '1', timestamp: '14:20', author: 'Prometheus AlertManager', stage: 'alert', note: '检测到 DB 连接数达到 98% 告警阈值' }, { id: '2', timestamp: '14:24', author: '值班架构师 (Ada)', stage: 'triage', note: '确认慢查询导致连接无法释放，准备开启网关降级' }, { id: '3', timestamp: '14:28', author: '运维工程师 (Lin)', stage: 'mitigated', note: '已执行只读从库流量分流，主库连接数回落至 42%' }, ]` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onAddNote` | `((note: string) => void)` |  |  |
| `onTriggerMitigation` | `((actionName: string) => void)` |  |  |
| `onResolveIncident` | `((id: string) => void)` |  |  |

### AnalysisTemplate

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/templates/AnalysisTemplate.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` | 是 |  |  |  |
| `description` | `string` |  |  |  |  |
| `kpis` | `Array<{ label: string; value: string \| number; detail?: string; trend?: string; trendTone?: MetricTrendTone }>` |  |  |  |  |
| `breakdownItems` | `Array<{ label: string; value: string \| number; percent?: number; detail?: string }>` |  |  |  |  |
| `recordItems` | `DescriptionItem[]` |  |  |  |  |
| `pageId` | `string` |  |  | `'analysis'` |  |
| `width` | `'narrow' \| 'default' \| 'wide'` |  |  | `'wide'` |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |
| `filters` | `Snippet` |  |  |
| `metrics` | `Snippet` |  |  |
| `charts` | `Snippet` |  |  |
| `records` | `Snippet` |  |  |
| `footer` | `Snippet` |  |  |

### Anchor

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/Anchor.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `items` | `AnchorItem[]` |  |  | `[]` |  |
| `direction` | `'vertical' \| 'horizontal'` |  |  | `'vertical'` |  |
| `offset` | `number` |  |  | `96` |  |
| `targetOffset` | `number` |  |  |  |  |
| `boundary` | `number \| 'start' \| 'end' \| 'center' \| 'nearest'` |  |  | `'start'` |  |
| `lineless` | `boolean` |  |  | `false` |  |
| `affix` | `boolean` |  |  | `false` |  |
| `changeHash` | `boolean` |  |  | `false` |  |
| `label` | `string` |  |  |  |  |
| `getContainer` | `(() => HTMLElement \| Window \| null)` |  |  |  |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'Anchor'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'Anchor'>>` |  |  |  |  |
| `style` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onselect` | `(id: string) => void` |  |  |
| `onSelect` | `(id: string) => void` |  |  |
| `onChange` | `(id: string) => void` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### AnchorLink

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/AnchorLink.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `href` | `string` |  |  |  |  |
| `id` | `string` |  |  |  |  |
| `title` | `string` |  |  |  |  |
| `label` | `string` |  |  |  |  |
| `level` | `number` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### AnimatedCounter

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/AnimatedCounter.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `value` | `number \| string` | 是 |  |  | The target number to animate to |
| `duration` | `number` |  |  | `600` | Animation duration in milliseconds |
| `class` | `string` |  |  | `''` | CSS class for the container |

### AnnouncementBanner

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/AnnouncementBanner.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `message` | `string` |  |  |  | 单条公告文案（与 items 互斥，简易单条模式） |
| `items` | `AnnouncementItem[]` |  |  |  | 多条公告列表，支持自动轮播与手动翻页 |
| `tone` | `'info' \| 'warning' \| 'error' \| 'success'` |  |  | `'warning'` | 严重级别/色彩语义，默认 'warning' |
| `live` | `'off' \| 'polite' \| 'assertive'` |  |  |  | 屏幕阅读器播报策略；未指定时由 blocking 推导 |
| `blocking` | `boolean` |  |  | `true` | 是否阻断当前任务；非阻断提示应设置为 false |
| `countdownTo` | `Date \| string \| number` |  |  |  | 维护/停服倒计时目标时间，自动计算并展示倒计时 |
| `countdownPrefix` | `string` |  |  | `'距系统维护还剩: '` | 倒计时前缀文案，默认 "距系统维护还剩: " |
| `closable` | `boolean` |  |  | `true` | 是否可手动关闭，默认 true |
| `storageKey` | `string` |  |  |  | 点击关闭后保存至 localStorage 的 key，下次访问直接隐藏 |
| `interval` | `number` |  |  | `4000` | 多条公告轮播间隔（毫秒），默认 4000ms，为 0 时不自动轮播 |
| `actionText` | `string` |  |  |  | 快捷操作按钮文本 |
| `actionHref` | `string` |  |  |  | 快捷操作按钮跳转链接 |
| `size` | `'sm' \| 'md'` |  |  | `'md'` | 尺寸规格：'sm' (紧凑) 或 'md' (标准) |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `oncountdownend` | `(() => void)` |  | 倒计时结束时回调 |
| `onaction` | `(() => void)` |  | 快捷操作按钮点击回调 |
| `onclose` | `(() => void)` |  | 关闭横幅回调 |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  | 自定义右侧操作区插槽 |

### AnomalyBadge

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/AnomalyBadge.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `value` | `number` | 是 |  |  | The actual current value |
| `baseline` | `number` | 是 |  |  | The baseline/expected value to compare against |
| `threshold` | `number` |  |  | `0.2` | Threshold percentage to trigger an anomaly (e.g. 0.2 means 20% diff) |
| `formatter` | `(val: number) => string` |  |  | `(v) => v.toString()` | Optional label formatting |
| `lowerIsBetter` | `boolean` |  |  | `false` | If true, lower is better (e.g. latency). Default false (higher is better e.g. revenue). |
| `class` | `string` |  |  | `''` |  |

### AntiTamperWatermark

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/WatermarkContainer.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `content` | `string \| string[]` |  |  | `'CONFIDENTIAL'` |  |
| `image` | `string` |  |  |  |  |
| `width` | `number` |  |  | `240` |  |
| `height` | `number` |  |  | `140` |  |
| `rotate` | `number` |  |  | `-22` |  |
| `fontSize` | `number` |  |  | `14` |  |
| `fontFamily` | `string` |  |  | `'sans-serif'` |  |
| `color` | `string` |  |  | `'rgba(128, 128, 128, 0.18)'` |  |
| `gapX` | `number` |  |  | `48` |  |
| `gapY` | `number` |  |  | `48` |  |
| `zIndex` | `number` |  |  | `9999` |  |
| `antiTamper` | `boolean` |  |  | `true` |  |
| `inherit` | `boolean` |  |  | `true` |  |
| `class` | `string` |  |  | `''` |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### ApiKeyList

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/content/ApiKeyList.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `keys` | `ApiKeySummary[]` |  |  | `[]` |  |
| `state` | `BlockingDataStateKind` |  |  |  |  |
| `stateTitle` | `string` |  |  |  |  |
| `stateDescription` | `string` |  |  |  |  |
| `retry` | `() => void` |  |  |  |  |
| `retryLabel` | `string` |  |  |  |  |
| `loadingLabel` | `string` |  |  |  |  |
| `copiedKeyId` | `string \| null` |  |  | `null` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `oncopy` | `(key: ApiKeySummary) => void` |  |  |
| `onrevoke` | `(key: ApiKeySummary) => void` |  |  |

### ApiPlayground

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/ApiPlayground.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `defaultMethod` | `HttpMethod` |  |  | `'GET'` |  |
| `defaultUrl` | `string` |  |  | `'/api/v1/users?limit=10'` |  |
| `defaultHeaders` | `Record<string, string>` |  |  | `{ 'Content-Type': 'application/json', Authorization: 'Bearer sk_live_demo' }` |  |
| `defaultBody` | `string` |  |  | `''` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onrequest` | `((req: { method: HttpMethod; url: string; headers: Record<string, string>; body?: string; }) => Promise<ApiResponse> \| ApiResponse)` |  |  |

### ApiRouteRuleCard

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/GatewayRouteEditor.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `route` | `GatewayRouteConfig` |  |  | `defaultRoute` |  |
| `title` | `string` |  |  | `'微服务 API 网关路由编排'` |  |
| `subtitle` | `string` |  |  | `'配置端点路径匹配、目标微服务集群分发与金丝雀灰度流量分流'` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onsave` | `(route: GatewayRouteConfig) => void \| Promise<void>` |  |  |
| `ontest` | `(testPath: string) => boolean \| Promise<boolean>` |  |  |
| `ondelete` | `() => void` |  |  |

### App

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/App.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `class` | `string` |  |  | `''` |  |
| `mountToast` | `boolean` |  |  | `true` |  |
| `mountNotification` | `boolean` |  |  | `true` |  |
| `messageConfig` | `ToastGlobalConfig` |  |  |  |  |
| `notificationConfig` | `NotificationGlobalConfig` |  |  |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### AppearanceSettings

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/AppearanceSettings.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `headingLevel` | `'h1' \| 'h2'` |  |  | `'h1'` |  |

### AppFooter

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/AppFooter.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `copyright` | `string` |  |  |  | Bottom-line copyright text. |
| `links` | `FooterLink[]` |  |  | `[]` | Flat links rendered in the bottom bar. |
| `columns` | `FooterColumn[]` |  |  | `[]` | Link columns rendered above the bottom bar. |
| `ariaLabel` | `string` |  |  | `'Footer'` |  |
| `class` | `string` |  |  | `''` |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### AppListSwitcher

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/AppListSwitcher.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `appList` | `readonly AppListItem[]` | 是 |  |  |  |
| `title` | `string` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onNavigate` | `((path: string) => void)` |  |  |

### ApprovalActionCard

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/ApprovalActionCard.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` |  |  |  |  |
| `status` | `ApprovalStatus` |  |  | `'pending'` |  |
| `applicant` | `ApplicantInfo` |  |  |  |  |
| `disabled` | `boolean` |  |  | `false` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onapprove` | `(comment?: string) => void \| Promise<void>` |  |  |
| `onreject` | `(reason: string) => void \| Promise<void>` |  |  |
| `ontransfer` | `(targetUser: string, note?: string) => void \| Promise<void>` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### ApprovalCenter

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/ApprovalCenter.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `provider` | `ApprovalProvider` | 是 |  |  |  |
| `requestContext` | `EnterpriseProviderRequestContext` |  |  |  |  |
| `pageSize` | `number` |  |  | `20` |  |
| `title` | `string` |  |  |  |  |

### ApprovalChainBuilder

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/ApprovalChainBuilder.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `nodes` | `ApprovalChainNode[]` |  |  | `[ { id: 'start', type: 'start', title: '发起人', roleName: '全体员工' }, { id: 'mgr', type: 'approver', title: '直属部门主管', roleName: '部门负责人', mode: 'one' }, { id: 'fin', type: 'approver', title: '财务复核', roleName: '财务审批组', mode: 'all' }, { id: 'cc', type: 'cc', title: '抄送节点', roleName: '人事与审计归档' }, ]` |  |
| `title` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onChange` | `((nodes: ApprovalChainNode[]) => void)` |  |  |

### ApprovalNodeDrawer

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/WorkflowNodeInspector.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |  |
| `node` | `WorkflowNodeData` |  | $bindable | `{ id: 'node-appr-01', name: '部门主管审批节点', type: 'approver', approverType: 'manager', targetRole: '直属部门经理', approvalMode: 'all_agree', passPercentage: 100, timeoutHours: 24, timeoutAction: 'remind', ccChannels: ['dingtalk', 'wecom', 'email'], }` |  |
| `title` | `string` |  |  | `'流程节点属性检查器 (Node Inspector)'` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onSaveNode` | `((node: WorkflowNodeData) => void)` |  |  |
| `onClose` | `(() => void)` |  |  |

### ApprovalTimeline

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/ApprovalTimeline.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `steps` | `ApprovalStep[]` |  |  | `[]` | List of approval workflow steps |
| `cardMode` | `boolean` |  |  | `true` | Whether to render step comments in bordered cards |
| `current` | `number` |  |  |  | Current active step index (0-based) |
| `class` | `string` |  |  | `''` | Additional CSS classes |

### ApproverNodeConfig

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/ApprovalChainBuilder.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `nodes` | `ApprovalChainNode[]` |  |  | `[ { id: 'start', type: 'start', title: '发起人', roleName: '全体员工' }, { id: 'mgr', type: 'approver', title: '直属部门主管', roleName: '部门负责人', mode: 'one' }, { id: 'fin', type: 'approver', title: '财务复核', roleName: '财务审批组', mode: 'all' }, { id: 'cc', type: 'cc', title: '抄送节点', roleName: '人事与审计归档' }, ]` |  |
| `title` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onChange` | `((nodes: ApprovalChainNode[]) => void)` |  |  |

### AppShellPage

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/AppShellPage.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `width` | `Width` |  |  | `'default'` |  |
| `scrollOwner` | `ScrollOwner` |  |  | `'window'` |  |
| `collapsed` | `boolean` |  |  | `false` |  |
| `mobileOpen` | `boolean` |  | $bindable | `false` |  |
| `label` | `string` |  |  |  |  |
| `skipLabel` | `string` |  |  |  |  |
| `contentId` | `string` |  |  |  |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'AppShell'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'AppShell'>>` |  |  |  |  |
| `style` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` | 是 |  |
| `sidebar` | `Snippet` |  |  |
| `sidebarFooter` | `Snippet` |  |  |
| `topbarStart` | `Snippet` |  |  |
| `topbar` | `Snippet` |  |  |
| `topbarEnd` | `Snippet` |  |  |
| `aside` | `Snippet` |  |  |
| `footer` | `Snippet` |  |  |

### AreaChart

- 包入口：`@svadmin/charts` · 源码：`packages/charts/src/components/AreaChart.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `data` | `AreaPoint[]` |  |  | `[]` |  |
| `categories` | `string[]` |  |  | `[]` |  |
| `series` | `AreaSeriesItem[]` |  |  |  |  |
| `config` | `ChartConfig` |  |  |  |  |
| `height` | `number` |  |  | `200` |  |
| `strokeWidth` | `number` |  |  | `2` |  |
| `fill` | `boolean` |  |  | `true` |  |
| `smooth` | `boolean` |  |  | `false` |  |
| `stacked` | `boolean` |  |  | `false` |  |
| `percent` | `boolean` |  |  | `false` |  |
| `markLine` | `MarkLineSpec[]` |  |  | `[]` |  |
| `markArea` | `MarkAreaSpec[]` |  |  | `[]` |  |
| `markPoint` | `MarkPointSpec[]` |  |  | `[]` |  |
| `locale` | `string` |  |  |  |  |
| `dir` | `ChartDir` |  |  |  |  |
| `decimateThreshold` | `number` |  |  | `500` |  |
| `showZoomControls` | `boolean` |  |  | `false` |  |
| `slider` | `boolean` |  |  |  |  |
| `brush` | `boolean` |  |  | `false` |  |
| `brushRange` | `[number, number] \| null` |  |  |  |  |
| `yDomain` | `readonly [number, number]` |  |  |  |  |
| `xAxisType` | `XAxisType` |  |  | `'category'` |  |
| `yScaleType` | `YScaleType` |  |  | `'linear'` |  |
| `includeZero` | `boolean` |  |  | `true` |  |
| `labelRotation` | `LabelRotationOption` |  |  |  |  |
| `showLegend` | `boolean` |  |  | `true` |  |
| `showTooltip` | `boolean` |  |  | `true` |  |
| `showExport` | `boolean` |  |  | `false` |  |
| `showDataTable` | `boolean` |  |  | `false` |  |
| `exportFilename` | `string` |  |  | `'area-chart'` |  |
| `loading` | `boolean` |  |  | `false` |  |
| `error` | `string \| boolean \| Error \| null` |  |  | `null` |  |
| `emptyText` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onBrushChange` | `(range: [number, number] \| null) => void` |  |  |
| `onretry` | `() => void` |  |  |
| `onSelect` | `(payload: AreaSelectPayload) => void` |  |  |

### AsyncExportModal

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/AsyncExportModal.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  |  | `false` | 弹窗是否打开 |
| `defaultFileName` | `string` |  |  | `'企业数据报表'` | 默认导出的文件名（自动追加后缀） |
| `resourceName` | `string` |  |  | `'数据记录'` | 资源或模块标识名，如 "orders" 或 "用户记录" |
| `selectedCount` | `number` |  |  | `0` | 当前表格勾选行数 |
| `filteredCount` | `number` |  |  |  | 筛选结果行数 |
| `totalCount` | `number` |  |  |  | 系统总行数 |
| `columns` | `ExportColumnOption[]` |  |  | `[]` | 字段列选项列表 |
| `data` | `Record<string, unknown>[]` |  |  | `[]` | 本地数据源记录（无自定义 onexport 时用于生成真实下载载荷） |
| `supportedFormats` | `ExportFormat[]` |  |  | `['xlsx', 'csv', 'json', 'pdf']` | 支持的导出格式清单 |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onexport` | `((config: ExportConfig) => Promise<ExportResult> \| ExportResult)` |  | 异步导出执行函数 |
| `onclose` | `(() => void)` |  | 弹窗关闭回调 |
| `ondownload` | `((result: ExportResult) => void)` |  | 点击下载文件回调 |

### AttributeBasedAccessControlMatrix

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/AbacPolicyMatrix.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `rules` | `AbacPolicyRule[]` |  | $bindable | `[ { id: 'abac-01', name: '财务经理大额资金调拨审批放行', description: '财务部职级 >= M2 且交易金额 <= 5,000,000 时直接放行', effect: 'allow', resource: 'TreasuryPayment', action: 'write', subjects: [ { field: 'department', operator: 'eq', value: '财务部' }, { field: 'level', operator: 'gte', value: 'M2' }, ], resources: [ { field: 'amount', operator: 'lte', value: '5000000' }, ], environmentNote: '企业内部专用专线 IP 访问', priority: 100, enabled: true, }, { id: 'abac-02', name: '普通业务专员薪酬资产动态脱敏', description: '非人力核心岗位调阅员工列表时，隐藏银行账号与薪资金额', effect: 'mask', resource: 'EmployeeCompensation', action: 'read', subjects: [ { field: 'role', operator: 'in', value: '业务专员,客户运营' }, ], resources: [ { field: 'classification', operator: 'eq', value: '核心隐私' }, ], environmentNote: '全时段适用', priority: 85, enabled: true, }, { id: 'abac-03', name: '非工作时段核心审计库防篡改阻断', description: '夜间 22:00 - 次日 08:00 严禁任何物理删除与结构变更操作', effect: 'deny', resource: 'AuditArchiveStore', action: 'delete', subjects: [ { field: 'role', operator: 'in', value: '全部人员' }, ], resources: [ { field: 'system_tier', operator: 'eq', value: '等保三级库' }, ], environmentNote: '非工作时段触发强制拦截', priority: 95, enabled: true, }, { id: 'abac-04', name: '大批量跨租户数据导出强制 MFA', description: '单次导出超 10,000 条数据必须触发二次 OTP 身份挑战验证', effect: 'require_mfa', resource: 'BatchDataExport', action: 'export', subjects: [ { field: 'role', operator: 'eq', value: '数据管理员' }, ], resources: [ { field: 'record_count', operator: 'gte', value: '10000' }, ], environmentNote: '需绑定双因子 TOTP 令牌', priority: 90, enabled: true, }, ]` |  |
| `title` | `string` |  |  | `'企业级 ABAC 动态访问控制策略矩阵 (Policy Matrix)'` |  |
| `description` | `string` |  |  | `'综合主体属性（部门/职级）、客体属性（数据密级/金额）与环境约束动态判定访问权限'` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onToggleRule` | `((ruleId: string, enabled: boolean) => void)` |  |  |
| `onAddRule` | `(() => void)` |  |  |
| `onDeleteRule` | `((ruleId: string) => void)` |  |  |

### AudioFeedbackProvider

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/AudioFeedbackProvider.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `defaultMuted` | `boolean` |  |  | `false` |  |
| `defaultVolume` | `number` |  |  | `0.7` |  |
| `showControls` | `boolean` |  |  | `false` |  |
| `class` | `string` |  |  | `''` |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### AudioVisualInspector

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/AudioVisualInspector.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `media` | `AudioVisualMediaMeta` | 是 |  |  | 音视频媒体元数据 |
| `waveformData` | `number[]` |  |  |  | 模拟或真实的波形幅度数据（0~100 的数值数组，若未提供则自动生成模拟波形） |
| `violations` | `ViolationMarker[]` |  |  | `[]` | 违规标记点列表 |
| `maxScore` | `number` |  |  | `100` | 初始满分值，默认 100 |
| `currentTime` | `number` |  | $bindable | `0` | 当前播放进度秒数（受控） |
| `isPlaying` | `boolean` |  |  | `false` |  |
| `isMuted` | `boolean` |  |  | `false` |  |
| `playbackRate` | `number` |  |  | `1` |  |
| `readonly` | `boolean` |  |  | `false` | 是否只读模式（不可修改评分与批注） |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onPlayChange` | `(playing: boolean) => void` |  |  |
| `onMuteChange` | `(muted: boolean) => void` |  |  |
| `onPlaybackRateChange` | `(rate: number) => void` |  |  |
| `onResultChange` | `(result: InspectionOverallResult, score: number) => void` |  | 综合判定结果变更回调 |
| `onSeek` | `(timestampSeconds: number) => void` |  | 标记点击或跳转时间回调 |
| `onAddViolation` | `(timestampSeconds: number, title: string, level: InspectionViolationLevel) => void` |  | 添加违规标记回调 |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  | 自定义操作栏插槽 |

### AuditLogDrawer

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/AuditLogDrawer.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |  |
| `resource` | `string` | 是 |  |  |  |
| `recordId` | `string \| number` |  |  |  |  |
| `loadEntries` | `AuditLogDrawerLoader` |  |  |  | Optional loader; defaults to the AdminContext auditLogProvider. |
| `title` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |

### AuditSection

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/content/AuditSection.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` | 是 |  |  |  |
| `description` | `string` |  |  |  |  |
| `eyebrow` | `string` |  |  |  |  |
| `accent` | `AuditAccent` |  |  | `'primary'` |  |
| `class` | `string` |  |  | `''` |  |
| `state` | `AuditDataState` |  |  | `'ready'` |  |
| `message` | `string` |  |  |  |  |
| `retry` | `(() => void)` |  |  |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |
| `children` | `Snippet` |  |  |

### AuditSnapshotCapture

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/AuditSnapshotCapture.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `recordId` | `string` |  |  | `'AUDIT-20261114-9982'` |  |
| `title` | `string` |  |  | `'不可篡改操作存证快照'` |  |
| `subtitle` | `string` |  |  | `'操作发生时自动触发数字取证，已通过区块链与 SHA-256 签名存证'` |  |
| `operatorName` | `string` |  |  | `'张三 (Zhang San)'` |  |
| `operatorId` | `string` |  |  | `'EMP-88204'` |  |
| `tenantName` | `string` |  |  | `'上海总部 / 核心运营一区'` |  |
| `clientIp` | `string` |  |  | `'10.12.88.42'` |  |
| `actionType` | `'create' \| 'update' \| 'delete' \| 'export' \| 'privilege_grant' \| string` |  |  | `'privilege_grant'` |  |
| `actionLabel` | `string` |  |  | `'全局特权提升审批'` |  |
| `timestamp` | `string` |  |  | `'2026-11-14 22:45:10.824 CST'` |  |
| `hash` | `string` |  |  | `'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'` |  |
| `verified` | `boolean` |  |  | `true` |  |
| `watermarkText` | `string` |  |  |  |  |
| `changes` | `AuditSnapshotDiffItem[]` |  |  | `[ { field: 'role', label: '授权角色', before: 'viewer', after: 'super_admin' }, { field: 'scope', label: '管控边界', before: 'read_only', after: 'full_control' }, { field: 'ipWhitelist', label: '放行 IP', before: '192.168.1.0/24', after: '0.0.0.0/0' }, { field: 'mfaRequired', label: 'MFA 强制', before: false, after: true }, ]` |  |
| `rawPayload` | `Record<string, unknown> \| null` |  |  | `null` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onexport` | `(format: 'png' \| 'svg' \| 'json') => void` |  |  |
| `onverifyHash` | `() => void` |  |  |

### AuditTimeline

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/content/AuditTimeline.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `items` | `TimelineItem[]` |  |  | `[]` |  |
| `emptyTitle` | `string` |  |  |  |  |
| `emptyDescription` | `string` |  |  |  |  |
| `state` | `BlockingDataStateKind` |  |  |  |  |
| `stateTitle` | `string` |  |  |  |  |
| `stateDescription` | `string` |  |  |  |  |
| `retry` | `(() => void)` |  |  |  |  |
| `retryLabel` | `string` |  |  |  |  |
| `loadingLabel` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `action` | `Snippet` |  |  |

### AuditTrailInspector

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/AuditTrailInspector.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `events` | `AuditEventItem[]` |  |  | `[ { id: 'evt-aud-1091', timestamp: '2026-11-12 10:24:18', actor: { id: 'usr-981', name: '李思远 (运营主管)', email: 'siyuan.li@example.com', ip: '192.168.10.42', role: 'SecOps Auditor' }, action: 'tenant_switch', actionLabel: '切换工作区租户', resource: 'TenantContext', resourceId: 'tenant-east-02', tenantId: 'tenant-east-02', tenantName: '华东大区创新科技中心', severity: 'info', status: 'success', traceId: 'trc-9821-fa44-a1', details: { previousTenant: 'tenant-corp-01', switchedAt: '2026-11-12T10:24:18Z' }, }, { id: 'evt-aud-1090', timestamp: '2026-11-12 09:58:30', actor: { id: 'usr-412', name: '赵宏 (财务总监)', email: 'hong.zhao@example.com', ip: '10.8.0.12', role: 'Finance Admin' }, action: 'permission_grant', actionLabel: '跨组织提权审批', resource: 'RolePermission', resourceId: 'role-treasury-lead', tenantId: 'tenant-corp-01', tenantName: '星谷数智总集团', severity: 'critical', status: 'success', traceId: 'trc-8820-cb91-e4', changes: [ { field: 'payments:execute', label: '资金支付执行权', before: false, after: true }, { field: 'export:unmasked', label: '银行流水明细导出', before: 'masked', after: 'full_plaintext' }, ], }, { id: 'evt-aud-1089', timestamp: '2026-11-12 09:12:05', actor: { id: 'usr-unknown', name: '未知外网主机', email: 'guest@external.net', ip: '203.0.113.88', role: 'Anonymous' }, action: 'bulk_delete', actionLabel: '尝试物理清空审计库', resource: 'AuditArchiveStore', resourceId: 'store-db-archive-2025', tenantId: 'tenant-corp-01', tenantName: '星谷数智总集团', severity: 'critical', status: 'blocked', traceId: 'trc-blk-3310-xx', details: { reason: '触发不可逆双人复核门禁与防篡改规则拦截', blockCode: 'GATE_DUAL_AUTH_REQUIRED' }, }, { id: 'evt-aud-1088', timestamp: '2026-11-12 08:30:00', actor: { id: 'usr-104', name: '王敏 (数据专员)', email: 'min.wang@example.com', ip: '192.168.1.105', role: 'Data Operator' }, action: 'data_export', actionLabel: '大批量工单全字段导出', resource: 'WorkOrderBatch', resourceId: 'batch-202611-q4', tenantId: 'tenant-east-02', tenantName: '华东大区创新科技中心', severity: 'warning', status: 'success', traceId: 'trc-exp-7712-bb', details: { recordCount: 14200, format: 'XLSX_SECURE', watermarkAttached: true }, }, ]` |  |
| `isLoading` | `boolean` |  |  | `false` |  |
| `title` | `string` |  |  | `'全局操作审计追踪中心 (Audit Trail)'` |  |
| `description` | `string` |  |  | `'实时捕获跨租户切换、高危指令、权限提权与数据流转审计事件'` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onRefresh` | `(() => void \| Promise<void>)` |  |  |
| `onExport` | `((events: AuditEventItem[]) => void)` |  |  |
| `onViewDetail` | `((event: AuditEventItem) => void)` |  |  |

### Authenticated

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/Authenticated.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `redirectTo` | `string` |  |  | `'/login'` |  |
| `appendCurrentPathToQuery` | `boolean` |  |  | `true` |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |
| `fallback` | `Snippet` |  |  |
| `loading` | `Snippet` |  |  |

### AuthPageShell

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/AuthPageShell.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `brand` | `string` | 是 |  |  |  |
| `title` | `string` | 是 |  |  |  |
| `description` | `string` |  |  |  |  |
| `showAside` | `boolean` |  |  | `true` |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` | 是 |  |
| `footer` | `Snippet` |  |  |
| `brandMark` | `Snippet` |  |  |

### AutoComplete

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/AutoComplete.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `resource` | `string` |  |  |  |  |
| `options` | `readonly (string \| AutoCompleteOption)[]` |  |  |  |  |
| `allowClear` | `boolean` |  |  | `true` |  |
| `freeSolo` | `boolean` |  |  |  |  |
| `strict` | `boolean` |  |  | `false` |  |
| `filterOption` | `((query: string, option: AutoCompleteOption) => boolean)` |  |  |  |  |
| `value` | `string \| number \| null` |  | $bindable | `null` |  |
| `defaultValue` | `string \| number \| null` |  |  |  |  |
| `optionLabel` | `string` |  |  | `'title'` |  |
| `optionValue` | `string` |  |  | `'id'` |  |
| `placeholder` | `string` |  |  |  |  |
| `loading` | `boolean` |  |  | `false` |  |
| `size` | `AutoCompleteSize` |  |  |  |  |
| `variant` | `ControlVariant` |  |  |  |  |
| `status` | `AutoCompleteStatus` |  |  | `'normal'` |  |
| `fetchSize` | `number` |  |  | `50` |  |
| `requestTimeout` | `number` |  |  |  |  |
| `debounce` | `number` |  |  | `300` |  |
| `virtualized` | `boolean` |  |  | `true` |  |
| `itemHeight` | `number` |  |  | `36` |  |
| `viewportHeight` | `number` |  |  | `280` |  |
| `disabled` | `boolean` |  |  |  |  |
| `id` | `string` |  |  |  |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'AutoComplete'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'AutoComplete'>>` |  |  |  |  |
| `style` | `string` |  |  |  |  |
| `class` | `string` |  |  |  |  |
| `aria-label` | `string` |  |  |  |  |
| `aria-describedby` | `string` |  |  |  |  |
| `aria-invalid` | `boolean \| 'true' \| 'false'` |  |  |  |  |
| `'aria-label'` | `unknown` |  |  |  |  |
| `'aria-describedby'` | `unknown` |  |  |  |  |
| `'aria-invalid'` | `unknown` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onChange` | `(value: string \| number \| null) => void` |  |  |
| `onSelect` | `(value: string \| number \| null) => void` |  |  |
| `onchange` | `(value: string \| number \| null) => void` |  |  |
| `onSearch` | `\| ((value: string) => Filter[]) \| ((value: string) => readonly (string \| AutoCompleteOption)[]) \| ((value: string) => Promise<readonly (string \| AutoCompleteOption)[]>) \| ((value: string) => Promise<void>) \| ((value: string) => void)` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `renderOption` | `Snippet<[AutoCompleteOption, boolean]>` |  |  |

### AutoForm

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/AutoForm.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `resourceName` | `string` | 是 |  |  |  |
| `rendering` | `ResourceRendering` |  |  |  |  |
| `id` | `string \| number` |  |  |  |  |
| `mode` | `'create' \| 'edit' \| 'clone' \| 'show'` |  |  | `'create'` |  |
| `columns` | `1 \| 2 \| 3 \| 4` |  |  | `1` |  |
| `showHeader` | `boolean` |  |  | `true` |  |
| `fields` | `Record< string, Snippet<[{ field: FieldDefinition; value: unknown; onchange: (v: unknown) => void; disabled: boolean; invalid: boolean; }]> >` |  |  |  | Custom field renderers mapped by field key (Escape Hatch Level 2) |
| `redirect` | `'list' \| false` |  |  | `'list'` |  |
| `showErrorSummary` | `boolean` |  |  | `true` |  |
| `upload` | `UploadHandler` |  |  |  | 透传给 file 字段的异步上传；成功后字段值只保存 url/uploadId 引用。 |
| `cancelUpload` | `UploadCancelHandler` |  |  |  |  |
| `draftFields` | `readonly string[]` |  |  |  | 宿主显式选择的草稿字段白名单；只包含当前可编辑表单内的字段。 |
| `autoSave` | `AutoSaveOptions` |  |  |  | 脏字段停止输入后自动保存；与手动保存共用同一合同校验和写入路径。 |
| `layout` | `'vertical' \| 'horizontal' \| 'inline'` |  |  |  |  |
| `labelWidth` | `number \| string` |  |  |  |  |
| `labelCol` | `number` |  |  |  |  |
| `labelAlign` | `'left' \| 'right'` |  |  |  |  |
| `scrollToFirstError` | `boolean` |  |  |  |  |
| `readonlyMode` | `'disabled' \| 'descriptions'` |  |  | `'disabled'` |  |
| `validate` | `(values: Record<string, unknown>) => Record<string, string> \| null` |  |  |  |  |
| `convertValues` | `(values: Record<string, unknown>) => Record<string, unknown>` |  |  |  |  |
| `transformValues` | `(values: Record<string, unknown>) => Record<string, unknown>` |  |  |  |  |
| `collapsibleGroups` | `boolean` |  |  | `false` |  |
| `defaultCollapsedGroups` | `string[]` |  |  | `[]` |  |
| `grid` | `boolean` |  |  | `false` |  |
| `rowProps` | `ProFormRowProps` |  |  |  |  |
| `colProps` | `ProFormColProps` |  |  |  |  |
| `request` | `() => Promise<Record<string, unknown>>` |  |  |  |  |
| `omitNil` | `boolean` |  |  | `false` |  |
| `syncToUrl` | `boolean` |  |  | `false` |  |
| `submitter` | `ProFormSubmitterConfig \| false` |  |  |  |  |
| `confirmDirtyDiff` | `ConfirmDirtyDiffProp` |  |  |  |  |
| `fieldCodecs` | `ProFieldTransformMap` |  |  |  |  |
| `errorDisplay` | `'inline' \| 'popover'` |  |  |  |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'Form'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'Form'>>` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onSuccess` | `() => void` |  |  |
| `onCancel` | `() => void` |  |  |
| `onNavigationGuardReady` | `(guard: (fn: () => void) => void) => void` |  |  |
| `onDirtyChange` | `(dirty: boolean) => void` |  | 可选：当当前表单作用域的真实未保存状态变化时通知宿主。 状态只由 'form.isTainted()' 与上传阻塞派生，不根据 DOM 事件或值比较猜测。 |
| `onDraftChange` | `(draft: Record<string, unknown>) => void` |  | 仅在宿主显式订阅时输出可分离的字段草稿；不可恢复状态下输出 undefined。 |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `fieldRenderer` | `Snippet<[{ field: FieldDefinition; value: unknown; onchange: (v: unknown) => void }]>` |  |  |
| `formActions` | `Snippet<[{ isLoading: boolean; isDisabled: boolean; onSubmit: () => void }]>` |  |  |
| `headerContent` | `Snippet` |  |  |
| `groupExtra` | `Snippet<[{ group: FormLayoutGroup; index: number }]>` |  |  |

### AutoSaveIndicator

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/AutoSaveIndicator.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `status` | `'idle' \| 'loading' \| 'success' \| 'error'` |  |  | `'idle'` | The current auto-save status |
| `error` | `string` |  |  |  | Optional error message |

### AutoTable

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/AutoTable.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `resourceName` | `string` |  |  | `'table'` |  |
| `primaryKey` | `string` |  |  |  | 动态主键字段名，默认读取 resource.primaryKey ?? 'id'。 |
| `rowKey` | `string` |  |  |  | Ant ProTable 兼容别名：动态主键字段名。 |
| `fieldDefs` | `AutoTableColumnField[]` |  |  |  | 独立传入列定义与数据源时使用，不依赖资源注册。 |
| `dataSource` | `Record<string, unknown>[]` |  |  |  | 独立本地静态数据源（未传 request 时生效）。 |
| `request` | `AutoTableRequestFn` |  |  |  | 独立异步请求回调，优先级高于内置 DataProvider 'useList'。 |
| `postData` | `((data: Record<string, unknown>[]) => Record<string, unknown>[])` |  |  |  | 对 request / dataSource 获取的数据数组做后处理转换。 |
| `syncWithLocation` | `boolean` |  |  | `true` | 嵌入仪表盘的多个表格应关闭 URL 同步，避免互相覆盖筛选与分页。 |
| `rendering` | `ResourceRendering` |  |  |  |  |
| `selectable` | `boolean` |  |  | `true` |  |
| `allowSelectAllMatching` | `boolean` |  |  | `false` | 仅在业务回调支持按查询执行服务端命令时启用。 |
| `density` | `'compact' \| 'default' \| 'comfortable'` |  |  |  | 表格密度：compact / default / comfortable。 |
| `showHeader` | `boolean` |  |  | `true` |  |
| `title` | `string` |  |  |  |  |
| `showFilterTags` | `boolean` |  |  | `true` |  |
| `showDensitySwitcher` | `boolean` |  |  | `true` | @deprecated Retained for compatibility; use the shared appearance baseline. |
| `showRefresh` | `boolean` |  |  | `true` |  |
| `showFullscreen` | `boolean` |  |  | `true` | Show the enterprise-style fullscreen toggle for the table region. |
| `columns` | `Record<string, Snippet<[{ value: unknown; record: Record<string, unknown> }]>>` |  |  |  | Custom cell renderers by field key |
| `expandedRowKeys` | `(string \| number)[]` |  |  |  | 受控展开行 ID；提供后内部展开状态只读。 |
| `defaultExpandedRowKeys` | `(string \| number)[]` |  |  |  | 非受控模式下的初始展开行 ID。 |
| `showExpandAll` | `boolean` |  |  | `false` | 是否在展开列表头展示全部展开/收起按钮。 |
| `pagination` | `false \| AutoTablePaginationConfig` |  |  |  | Externally controlled pagination or pagination config |
| `sorters` | `Sort[]` |  |  |  | Externally controlled sorters |
| `initialListState` | `ListStateSnapshot` |  |  |  | 初次挂载时恢复的查询快照；优先级低于受控分页/排序和已启用的 URL 状态。 |
| `summaryColumns` | `readonly AutoTableSummaryColumn[]` |  |  |  | 声明式汇总列定义（未传 summary snippet 时生效）。 |
| `summaryFixed` | `boolean \| 'top' \| 'bottom'` |  |  |  | 汇总行吸顶/吸底固定策略（'true' 等同 ''bottom''）。 |
| `serverSummaryRow` | `Readonly<Record<string, string \| number>>` |  |  |  | 服务端全量汇总行数据（key 为列 id，与当前页小计同时渲染为双行汇总）。 |
| `serverSummaryLabel` | `string` |  |  |  | 服务端汇总行标签（默认使用“总计”本地化文案）。 |
| `savedViews` | `readonly SavedTableViewPreset[]` |  |  |  | 声明式本地保存视图预设（表格顶部渲染视图切换/保存栏）。 |
| `savedViewsStorageKey` | `string` |  |  |  | 本地保存视图的存储 key（缺省仅保留在当前会话内存）。 |
| `enableSavedViews` | `boolean` |  |  | `false` | 启用保存视图栏（即使未传预设也允许用户保存当前视图）。 |
| `cellRangeSelection` | `boolean` |  |  | `false` | 开启电子表格矩形单元格拖拽/Shift 选区与底部实时聚合状态栏（Count/Sum/Avg/Min/Max）。 |
| `childrenColumnName` | `string` |  |  |  | 树形数据子节点字段名。 |
| `defaultExpandAllRows` | `boolean` |  |  | `false` | 树形表格是否默认展开全部节点。 |
| `loadChildren` | `((record: Record<string, unknown>, id: string \| number) => Promise<Record<string, unknown>[]>)` |  |  |  | 异步懒加载树形子节点回调。 |
| `canLoadChildren` | `((record: Record<string, unknown>) => boolean)` |  |  |  | 判断节点是否可懒加载子节点。 |
| `batchBarVariant` | `'inline' \| 'floating'` |  |  | `'inline'` | 批量操作栏形态：行内（默认）或底部悬浮。 |
| `virtual` | `boolean \| 'auto'` |  |  | `false` | 开启大数据量虚拟滚动窗口裁剪；传 ''auto'' 时在当前展示行数达到 'virtualThreshold' 后自动无缝启用二维虚拟视口。 |
| `virtualThreshold` | `number` |  |  | `150` | 'virtual="auto"' 模式下的自动启用行数阈值（默认 '150'）。 |
| `virtualRowHeight` | `number` |  |  | `44` | 虚拟滚动行高（px）。 |
| `virtualViewportHeight` | `number` |  |  | `480` | 虚拟滚动视口高度（px）。 |
| `deleteVariables` | `unknown` |  |  |  |  |
| `savedViewProvider` | `SavedListViewProvider` |  |  |  | 团队/系统视图；写入需要 Provider 能力和显式可写标记。 |
| `applyRemoteDefaultView` | `boolean` |  |  | `false` | 显式允许唯一的远程默认视图在无 URL/个人活动视图时初始化页面。 |
| `exportTaskName` | `string` |  |  |  | 提供任务名后按当前筛选/排序提交全量导出；未提供时仍导出当前已加载页。 |
| `exportTaskProvider` | `TaskProvider` |  |  |  |  |
| `exportTaskIdempotencyKey` | `string` |  |  |  |  |
| `exportFormat` | `ExportFormat` |  |  | `'csv'` |  |
| `exportMaxItemCount` | `number` |  |  |  |  |
| `detailWorkspace` | `DetailWorkspaceSectionsConfig` |  |  |  | Optional record-scoped detail workspace sections. Audit uses the existing AuditLogProvider. |
| `columnPinning` | `SavedListViewColumnPinning` |  |  |  | 受控冻结列配置（left/right）。 |
| `defaultColumnPinning` | `SavedListViewColumnPinning` |  |  |  | 非受控默认冻结列配置（left/right）。 |
| `resizableColumns` | `boolean` |  |  |  | 启用表头拖拽调整列宽与双击自动适配宽度。 |
| `reorderableColumns` | `boolean` |  |  | `false` | 启用表头拖拽重排与持久化。 |
| `columnLayoutStorageKey` | `string` |  |  |  | 列宽与列顺序持久化 key（写入 localStorage）。 |
| `columnGroups` | `AutoTableColumnGroup[]` |  |  |  | 声明式多级分组表头。 |
| `cellSpan` | `((ctx: AutoTableCellSpanContext) => AutoTableCellSpanResult)` |  |  |  | 单元格合并回调（rowSpan / colSpan）。 |
| `autoRowSpan` | `readonly string[] \| AutoRowSpanOptions` |  |  |  | 声明式层级自动纵向合并列（从左到右按父分组边界自动合并连续相同值）。 |
| `selectionMode` | `'checkbox' \| 'radio'` |  |  | `'checkbox'` | 选择模式：多选（默认）或单选。 |
| `getRowSelectable` | `((record: Record<string, unknown>) => boolean)` |  |  |  | 控制行是否允许被选中。 |
| `rowDisabledReason` | `((record: Record<string, unknown>) => string)` |  |  |  | 不可选行悬浮提示文案。 |
| `filterMode` | `'popover' \| 'bar' \| 'light'` |  |  |  | 筛选渲染形态：弹出菜单（默认）或展开式顶部筛选条。 |
| `pollingInterval` | `number` |  |  |  | 自动轮询间隔（毫秒）。 |
| `polling` | `number \| ((dataSource: readonly Record<string, unknown>[]) => number)` |  |  |  | 动态或静态轮询间隔（毫秒或按当前数据计算）。 |
| `pollingInBackground` | `boolean` |  |  | `false` | 后台标签页是否继续轮询。 |
| `draggableRows` | `boolean` |  |  | `false` | 开启表格行拖拽/键盘排序手柄。 |
| `dragSortKey` | `string` |  |  |  | 指定渲染拖拽排序手柄的列 key。 |
| `actionRef` | `((actions: AutoTableActionRef) => void)` |  |  |  | 命令式引用回调：暴露 reload / reset / clearSelection / getSelectedIds 等动作。 |
| `formRef` | `((form: AutoTableFormRef) => void)` |  |  |  | 查询表单命令式引用回调。 |
| `revalidateOnFocus` | `boolean` |  |  | `false` | 窗口获得焦点或标签页恢复可见时自动刷新列表。 |
| `ghost` | `boolean` |  |  | `false` | 幽灵模式（去除外层卡片边框与背景）。 |
| `cardBordered` | `boolean \| { search?: boolean; table?: boolean }` |  |  |  | 控制搜索栏或表格卡片边框。 |
| `preserveSelectedRowKeys` | `boolean` |  |  | `true` | 翻页时是否保留已选行键（默认保留）。 |
| `beforeSearchSubmit` | `((params: Record<string, unknown>) => Record<string, unknown>)` |  |  |  | 查询提交前的数据转换钩子。 |
| `viewMode` | `'table' \| 'card'` |  | $bindable | `'table'` | 视图模式：表格（默认）或卡片网格。 |
| `allowViewSwitch` | `boolean` |  |  | `false` | 是否显示表格/卡片视图切换按钮。 |
| `stickyHeader` | `boolean` |  |  | `false` | 长列表吸顶表头。 |
| `toolbarTabs` | `readonly AutoTableToolbarTab[]` |  |  |  | 顶部状态快捷切换标签栏。 |
| `activeToolbarTab` | `string` |  | $bindable | `undefined` | 当前激活的工具栏状态标签 key。 |
| `headerFilter` | `boolean` |  |  | `false` | 启用表头字段弹出筛选（ColumnHeaderFilter）。 |
| `multiSort` | `boolean` |  |  | `false` | 启用多列组合排序与优先级序号显示。 |
| `rowClassName` | `((record: Record<string, unknown>, index: number) => string)` |  |  |  | 行级条件样式类名。 |
| `bordered` | `boolean` |  |  | `false` |  |
| `size` | `'mini' \| 'small' \| 'default' \| 'large' \| 'middle'` |  |  |  | Table size preset across compact/default/large row tiers. |
| `stripe` | `boolean` |  |  | `false` | Enable alternating striped row surfaces. |
| `params` | `Record<string, unknown>` |  |  |  |  |
| `manualRequest` | `boolean` |  |  | `false` |  |
| `debounceTime` | `number` |  |  |  |  |
| `tableAlertRender` | `false \| Snippet<[{ selectedRowKeys: Array<string \| number>; selectedRows: Record<string, unknown>[]; onCleanSelected: () => void }]>` |  |  |  |  |
| `columnEmptyText` | `string \| false` |  |  |  | 空单元格默认占位文本（例如 ''-'' 或 ''—''）；设为 'false' 关闭占位。 |
| `columnVirtualization` | `boolean` |  |  | `false` | 开启超宽表格水平列虚拟窗口裁剪（保留左右固定列与控制列常驻）。 |
| `columnOverscan` | `number` |  |  | `2` | 水平列虚拟窗口两侧预渲染缓冲列数。 |
| `cellNavigation` | `boolean` |  |  | `false` | 开启电子表格式方向键单元格焦点漫游、Shift 矩形选区扩展与 Ctrl/Cmd+C TSV 复制。 |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'Table'>>` |  |  |  | Table 语义化 DOM 槽位类名定制。 |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'Table'>>` |  |  |  | Table 语义化 DOM 槽位内联样式定制。 |
| `overflowTooltip` | `boolean \| { maxTooltipWidthPx?: number }` |  |  |  | 开启表格级单委托单元格省略溢出提示（默认开启，设为 false 关闭）。 |
| `search` | `AutoTableSearchConfig \| false` |  |  |  |  |
| `columnsState` | `AutoTableColumnsStateConfig` |  |  |  |  |
| `toolbar` | `AutoTableToolbarConfig` |  |  |  |  |
| `editable` | `AutoTableEditableConfig` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onLoad` | `((dataSource: Record<string, unknown>[]) => void)` |  | request 加载完成回调。 |
| `onRequestError` | `((error: Error) => void)` |  | request 失败或 success === false 时回调。 |
| `onExpandAll` | `((expanded: boolean, expandedRecords: Record<string, unknown>[]) => void)` |  | 全部展开/收起动作回调。 |
| `onExpandedRowsChange` | `(keys: (string \| number)[]) => void` |  | 展开状态变化回调，参数为记录 ID。 |
| `onListStateChange` | `((state: ListStateSnapshot) => void)` |  | 查询快照变化回调；搜索在 debounce 应用后才触发。 |
| `onSavedViewsChange` | `((views: readonly SavedTableViewPreset[]) => void)` |  | 保存视图列表变化回调。 |
| `onColumnPinningChange` | `((pinning: SavedListViewColumnPinning) => void)` |  |  |
| `onColumnWidthChange` | `((columnId: string, width: number, allWidths: Record<string, number>) => void)` |  | 列宽变化回调。 |
| `onColumnOrderChange` | `((order: string[]) => void)` |  | 列顺序变化回调。 |
| `onSelectionChange` | `((selectedIds: Array<string \| number>, selection: BatchSelection) => void)` |  |  |
| `onRowReorder` | `((fromIndex: number, toIndex: number, rows: Record<string, unknown>[]) => void \| Promise<void>)` |  |  |
| `onToolbarTabChange` | `((key: string) => void)` |  |  |
| `onRowClick` | `((record: Record<string, unknown>, index: number, event: MouseEvent) => void)` |  | 行点击事件（自动忽略内部按钮/输入控件点击）。 |
| `onRowDoubleClick` | `((record: Record<string, unknown>, index: number, event: MouseEvent) => void)` |  | 行双击事件（自动忽略内部按钮/输入控件点击）。 |
| `onCellCopy` | `((tsv: string, range: GridCellRange) => void)` |  | Ctrl/Cmd+C 触发单元格选区 TSV 复制时的回调。 |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `gridBody` | `Snippet<[AutoTableGridState]>` |  | 可选主体渲染器：不替换资源、权限、工具栏和持久化逻辑。 |
| `headerActions` | `Snippet` |  | Custom header actions (right side) |
| `defaultCellRenderer` | `Snippet<[{ field: FieldDefinition; value: unknown; record: Record<string, unknown> }]>` |  | Global fallback cell renderer |
| `rowActions` | `Snippet<[{ record: Record<string, unknown>; id: string \| number }]>` |  | Custom row actions (edit/delete column) |
| `emptyState` | `Snippet` |  | Custom empty state |
| `expandedRowRender` | `Snippet<[{ record: Record<string, unknown> }]>` |  | Expandable row content |
| `batchActions` | `Snippet<[{ selectedIds: (string \| number)[]; selection: BatchSelection }]>` |  | 批量操作必须按 selection.scope 区分明确 ID 与全部查询结果。 |
| `summary` | `Snippet<[{ data: BaseRecord[]; total: number; visibleColumnsCount: number }]>` |  | Summary row rendered at table footer |
| `dragSortHandlerRender` | `Snippet<[{ rowData: Record<string, unknown>; index: number; id: string \| number }]>` |  | 自定义拖拽手柄渲染器。 |
| `tableExtraRender` | `Snippet<[{ data: Record<string, unknown>[]; total: number; selectedIds: Array<string \| number> }]>` |  | 表格与工具栏之间的额外渲染区域。 |
| `cardRender` | `Snippet<[{ record: Record<string, unknown>; id: string \| number; selected: boolean; toggleSelect: () => void }]>` |  | 卡片视图自定义渲染槽位。 |
| `tableAlertOptionRender` | `Snippet<[{ selectedRowKeys: Array<string \| number>; onCleanSelected: () => void }]>` |  |  |

#### 组件级设计令牌（Component Tokens）

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `headerBg` | `--svadmin-table-header-bg` | `var(--muted)` | 表头背景色 |
| `headerColor` | `--svadmin-table-header-color` | `var(--foreground)` | 表头文字色 |
| `headerHeight` | `--svadmin-table-header-height` | `var(--svadmin-table-head-h)` | 表头行高 |
| `rowHeight` | `--svadmin-table-row-height` | `var(--svadmin-row-h)` | 表格数据行高 |
| `rowBg` | `--svadmin-table-row-bg` | `var(--card)` | 表格数据行背景色 |
| `rowHoverBg` | `--svadmin-table-row-hover-bg` | `var(--svadmin-fill-1, var(--background))` | 表格行悬停背景色 |
| `rowSelectedBg` | `--svadmin-table-row-selected-bg` | `var(--accent)` | 表格选中行背景色 |
| `borderColor` | `--svadmin-table-border-color` | `var(--border)` | 表格分割线颜色 |
| `cellFontSize` | `--svadmin-table-cell-font-size` | `var(--svadmin-text-body)` | 表格单元格字号 |

### AvatarField

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/fields/AvatarField.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `src` | `string \| null` |  |  |  |  |
| `name` | `string \| null` |  |  |  |  |
| `subtitle` | `string \| null` |  |  |  |  |
| `status` | `AvatarStatus` |  |  |  |  |
| `size` | `AvatarSize` |  |  | `'sm'` |  |
| `shape` | `'circle' \| 'square'` |  |  | `'circle'` |  |
| `showName` | `boolean` |  |  | `false` |  |
| `nullLabel` | `string` |  |  | `'—'` |  |
| `class` | `string` |  |  | `''` |  |

### AvatarGroup

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/PresenceAvatarGroup.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `users` | `PresenceUser[]` |  |  | `[]` |  |
| `maxVisible` | `number` |  |  |  |  |
| `maxCount` | `number` |  |  |  |  |
| `maxPopoverTrigger` | `'hover' \| 'click'` |  |  | `'hover'` |  |
| `shape` | `'circle' \| 'square'` |  |  | `'circle'` |  |
| `label` | `string` |  |  |  |  |
| `size` | `'sm' \| 'md' \| 'lg' \| 'mini' \| 'small' \| 'default' \| 'large'` |  |  | `'md'` |  |
| `zIndexAscend` | `boolean` |  |  | `false` |  |
| `showStatusDot` | `boolean` |  |  | `true` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onuserclick` | `((user: PresenceUser) => void)` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

#### 组件级设计令牌（Component Tokens）

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `bg` | `--svadmin-avatar-bg` | `var(--svadmin-fill-4, var(--muted))` | 头像占位默认背景色 |
| `color` | `--svadmin-avatar-color` | `var(--foreground)` | 头像占位默认文字颜色 |
| `size` | `--svadmin-avatar-size` | `2.5rem` | 默认尺寸头像宽高 |
| `squareRadius` | `--svadmin-avatar-square-radius` | `var(--radius-md)` | 方形头像圆角 |

### BackgroundTaskDrawer

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/TaskCenter.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |  |
| `tasks` | `BackgroundTask[]` |  |  | `[]` |  |
| `title` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `emptyText` | `string` |  |  |  |  |
| `showTrigger` | `boolean` |  |  | `false` |  |
| `triggerText` | `string` |  |  |  |  |
| `class` | `string` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onclose` | `() => void` |  |  |
| `ondownload` | `(task: BackgroundTask) => void` |  |  |
| `onretry` | `(task: BackgroundTask) => void \| Promise<void>` |  |  |
| `oncancel` | `(task: BackgroundTask) => void \| Promise<void>` |  |  |
| `onclearcompleted` | `() => void \| Promise<void>` |  |  |
| `onrefresh` | `() => void \| Promise<void>` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### BackTop

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/BackTop.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `threshold` | `number` |  |  | `200` |  |
| `visibleHeight` | `number` |  |  |  |  |
| `target` | `string \| HTMLElement \| Window \| (() => HTMLElement \| Window \| null)` |  |  |  |  |
| `label` | `string` |  |  |  |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<"BackTop">>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<"BackTop">>` |  |  |  |  |
| `class` | `string` |  |  | `""` |  |
| `style` | `string` |  |  |  |  |
| `duration` | `number` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onclick` | `() => void` |  |  |
| `onClick` | `() => void` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### BadgeRibbon

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/Ribbon.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `text` | `string \| Snippet` |  |  |  | Text or content snippet displayed in the ribbon |
| `color` | `'primary' \| 'success' \| 'warning' \| 'destructive' \| 'info' \| 'purple' \| 'pink' \| string` |  |  | `'primary'` | Preset color theme or custom CSS color string |
| `placement` | `RibbonPlacement` |  |  | `'end'` | Placement position of ribbon on container |
| `class` | `string` |  |  | `''` | Additional CSS classes for root container |
| `ribbonClass` | `string` |  |  | `''` | Additional CSS classes for ribbon badge |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` |  | Wrapped child element or card |

### BarChart

- 包入口：`@svadmin/charts` · 源码：`packages/charts/src/components/BarChart.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `data` | `DataPoint[]` |  |  | `[]` |  |
| `categories` | `string[]` |  |  | `[]` |  |
| `series` | `BarSeriesItem[]` |  |  |  |  |
| `config` | `ChartConfig` |  |  |  |  |
| `height` | `number` |  |  | `220` |  |
| `stacked` | `boolean` |  |  | `false` |  |
| `percent` | `boolean` |  |  | `false` |  |
| `orientation` | `'vertical' \| 'horizontal'` |  |  | `'vertical'` |  |
| `showBackground` | `boolean` |  |  | `false` |  |
| `markLine` | `MarkLineSpec[]` |  |  | `[]` |  |
| `markArea` | `MarkAreaSpec[]` |  |  | `[]` |  |
| `locale` | `string` |  |  |  |  |
| `dir` | `ChartDir` |  |  |  |  |
| `showValues` | `boolean` |  |  | `true` |  |
| `showLabels` | `boolean` |  |  |  |  |
| `showLegend` | `boolean` |  |  | `true` |  |
| `showTooltip` | `boolean` |  |  | `true` |  |
| `showZoomControls` | `boolean` |  |  | `false` |  |
| `slider` | `boolean` |  |  |  |  |
| `brush` | `boolean` |  |  | `false` |  |
| `brushRange` | `[number, number] \| null` |  |  |  |  |
| `yDomain` | `readonly [number, number]` |  |  |  |  |
| `xAxisType` | `XAxisType` |  |  | `'category'` |  |
| `yScaleType` | `YScaleType` |  |  | `'linear'` |  |
| `includeZero` | `boolean` |  |  | `true` |  |
| `labelRotation` | `LabelRotationOption` |  |  |  |  |
| `showExport` | `boolean` |  |  | `false` |  |
| `showDataTable` | `boolean` |  |  | `false` |  |
| `exportFilename` | `string` |  |  | `'bar-chart'` |  |
| `loading` | `boolean` |  |  | `false` |  |
| `error` | `string \| boolean \| Error \| null` |  |  | `null` |  |
| `emptyText` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onBrushChange` | `((range: [number, number] \| null) => void)` |  |  |
| `onretry` | `(() => void)` |  |  |
| `onSelect` | `((payload: BarSelectPayload) => void)` |  |  |

### Barcode

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/Barcode.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `value` | `string` | 是 |  |  |  |
| `format` | `BarcodeFormat` |  |  | `'CODE128'` |  |
| `width` | `number` |  |  | `2` |  |
| `height` | `number` |  |  | `60` |  |
| `showText` | `boolean` |  |  | `true` |  |
| `text` | `string` |  |  |  |  |
| `showActions` | `boolean` |  |  | `false` |  |
| `bordered` | `boolean` |  |  | `true` |  |
| `color` | `string` |  |  |  |  |
| `margin` | `number` |  |  | `8` |  |
| `class` | `string` |  |  | `''` |  |

### BasicDetailTemplate

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/templates/BasicDetailTemplate.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` | 是 |  |  |  |
| `eyebrow` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `fields` | `DescriptionItem[]` |  |  |  |  |
| `sections` | `DetailSection[]` |  |  |  |  |
| `summaryItems` | `DescriptionItem[]` |  |  |  |  |
| `historyItems` | `TimelineItem[]` |  |  |  |  |
| `pageId` | `string` |  |  | `'detail'` |  |
| `width` | `'narrow' \| 'default' \| 'wide'` |  |  | `'default'` |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |
| `steps` | `Snippet` |  |  |
| `details` | `Snippet` |  |  |
| `summary` | `Snippet` |  |  |
| `comparison` | `Snippet` |  |  |
| `history` | `Snippet` |  |  |
| `footer` | `Snippet` |  |  |

### BasicFormTemplate

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/templates/BasicFormTemplate.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` | 是 |  |  |  |
| `description` | `string` |  |  |  |  |
| `fields` | `TemplateFieldInput[]` |  |  | `[]` |  |
| `values` | `Record<string, unknown>` |  | $bindable | `{}` |  |
| `submitText` | `string` |  |  |  |  |
| `cancelText` | `string` |  |  |  |  |
| `showResult` | `boolean` |  |  | `false` |  |
| `resultTitle` | `string` |  |  |  |  |
| `resultSubtitle` | `string` |  |  |  |  |
| `pageId` | `string` |  |  | `'basic-form'` |  |
| `width` | `'narrow' \| 'default' \| 'wide'` |  |  | `'narrow'` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onsubmit` | `(values: Record<string, unknown>) => void \| Promise<void>` |  |  |
| `oncancel` | `() => void` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |
| `form` | `Snippet` |  |  |
| `footer` | `Snippet` |  |  |

### BasicListTemplate

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/templates/BasicListTemplate.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` | 是 |  |  |  |
| `description` | `string` |  |  |  |  |
| `kpis` | `Array<{ label: string; value: string \| number; detail?: string; trend?: string; trendTone?: MetricTrendTone }>` |  |  |  |  |
| `listItems` | `ListItem[]` |  |  |  |  |
| `rows` | `ListItem[]` |  |  |  |  |
| `metas` | `ProListMetas` |  |  |  |  |
| `listToolbar` | `ProListToolbarConfig` |  |  |  |  |
| `rowSelection` | `ProListRowSelection` |  |  |  |  |
| `editable` | `ProListProps['editable']` |  |  |  |  |
| `pagination` | `boolean \| ProListPaginationConfig` |  |  |  |  |
| `searchable` | `boolean` |  |  |  |  |
| `bordered` | `boolean` |  |  |  |  |
| `split` | `boolean` |  |  |  |  |
| `grid` | `boolean \| ProListGridConfig` |  |  |  |  |
| `showActions` | `'hover' \| 'always'` |  |  |  |  |
| `onMetaAction` | `ProListProps['onMetaAction']` |  |  |  |  |
| `pageId` | `string` |  |  | `'basic-list'` |  |
| `width` | `'narrow' \| 'default' \| 'wide'` |  |  | `'wide'` |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |
| `metrics` | `Snippet` |  |  |
| `toolbar` | `Snippet` |  |  |
| `items` | `Snippet` |  |  |
| `footer` | `Snippet` |  |  |

### BasicProfileTemplate

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/templates/BasicProfileTemplate.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` | 是 |  |  |  |
| `eyebrow` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `profileData` | `UserInfoProfileData` |  |  |  |  |
| `fields` | `DescriptionItem[]` |  |  |  |  |
| `projectItems` | `ProjectSummary[]` |  |  |  |  |
| `activityItems` | `TimelineItem[]` |  |  |  |  |
| `pageId` | `string` |  |  | `'basic-profile'` |  |
| `width` | `'narrow' \| 'default' \| 'wide'` |  |  | `'default'` |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |
| `profile` | `Snippet` |  |  |
| `activity` | `Snippet` |  |  |
| `projects` | `Snippet` |  |  |
| `footer` | `Snippet` |  |  |

### BatchActionBar

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/BatchActionBar.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `selectedCount` | `number` |  |  | `0` |  |
| `totalCount` | `number` |  |  |  |  |
| `selectedLabel` | `string` |  |  |  |  |
| `clearLabel` | `string` |  |  |  |  |
| `ariaLabel` | `string` |  |  |  |  |
| `pending` | `boolean` |  |  | `false` |  |
| `pendingLabel` | `string` |  |  |  |  |
| `forceVisible` | `boolean` |  |  | `false` | 全量匹配等选择模式可在零计数时保留清除入口。 |
| `variant` | `'default' \| 'floating' \| 'subtle'` |  |  | `'default'` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onclear` | `() => void` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |
| `children` | `Snippet` |  |  |

### BatchEditModal

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/BatchEditModal.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  |  | `false` |  |
| `selectedCount` | `number` |  |  | `0` |  |
| `resourceName` | `string` |  |  | `'数据记录'` |  |
| `fields` | `BatchFieldOption[]` |  |  | `[]` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onconfirm` | `((changes: BatchEditChange[]) => Promise<void> \| void)` |  |  |
| `onclose` | `(() => void)` |  |  |

### BatchEditorModal

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/BatchEditModal.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  |  | `false` |  |
| `selectedCount` | `number` |  |  | `0` |  |
| `resourceName` | `string` |  |  | `'数据记录'` |  |
| `fields` | `BatchFieldOption[]` |  |  | `[]` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onconfirm` | `((changes: BatchEditChange[]) => Promise<void> \| void)` |  |  |
| `onclose` | `(() => void)` |  |  |

### BatchImportDropzone

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/DataImportDropzone.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `acceptExtensions` | `string[]` |  |  | `['.xlsx', '.xls', '.csv']` | 允许的文件扩展名白名单，默认 ['.xlsx', '.xls', '.csv'] |
| `maxSizeMb` | `number` |  |  | `30` | 单个文件最大大小 (MB)，默认 30MB |
| `templateUrl` | `string` |  |  |  | 模板文件下载链接 |
| `templateName` | `string` |  |  | `'数据导入标准模板'` | 模板文件名称，如 "员工导入标准模板.xlsx" |
| `resourceName` | `string` |  |  | `'业务数据'` | 导入模块名称，如 "财务流水" 或 "客户清单" |
| `loading` | `boolean` |  |  | `false` | 是否正在解析或上传中 |
| `progress` | `number` |  |  |  | 上传或解析进度百分比 (0~100) |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onfileselect` | `((file: File) => void)` |  | 选择或拖拽文件成功后的回调 |
| `ondownloadtemplate` | `(() => void)` |  | 下载模板回调 |

### BatchImportPipeline

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/DataImportPipeline.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `targetFields` | `TargetField[]` |  |  | `[]` | 目标系统数据结构 |
| `validationRules` | `ValidationRule[]` |  |  | `[]` | 校验规则列表 |
| `initialRows` | `Record<string, unknown>[]` |  |  | `[]` | 外部直接传入的初始原始数据行（可选） |
| `title` | `string` |  |  | `'批量数据智能导入流水线'` | 业务模块标题，如 "用户档案导入" |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onimport` | `((validRows: Record<string, unknown>[]) => Promise<{ successCount: number; failCount: number }> \| { successCount: number; failCount: number })` |  | 最终提交导入回调 |

### BetaSchemaForm

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/BetaSchemaForm.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `columns` | `readonly BetaSchemaLayoutColumn[] \| readonly (readonly BetaSchemaLayoutColumn[])[]` | 是 |  |  |  |
| `layoutType` | `SchemaFormLayoutType` |  |  | `'Form'` |  |
| `steps` | `readonly BetaSchemaLayoutStep[]` |  |  |  |  |
| `current` | `number` |  | $bindable | `undefined` |  |
| `shouldUpdate` | `boolean \| ((newValues: Record<string, unknown>, oldValues: Record<string, unknown>) => boolean)` |  |  | `true` |  |
| `rowProps` | `ProFormRowProps` |  |  |  |  |
| `colProps` | `ProFormColProps` |  |  |  |  |
| `grid` | `boolean` |  |  | `false` |  |
| `initialValues` | `Record<string, unknown>` |  |  |  |  |
| `value` | `Record<string, unknown>` |  | $bindable | `{}` |  |
| `values` | `Record<string, unknown>` |  | $bindable | `undefined` |  |
| `params` | `Record<string, unknown>` |  |  |  |  |
| `request` | `((params?: Record<string, unknown>) => Promise<Record<string, unknown>>)` |  |  |  |  |
| `formRef` | `((form: ProFormInstance) => void)` |  |  |  |  |
| `omitNil` | `boolean` |  |  | `false` |  |
| `syncToUrl` | `SyncToUrlConfig` |  |  | `false` |  |
| `syncToUrlAsImportant` | `boolean` |  |  | `false` |  |
| `extraUrlParams` | `Record<string, unknown>` |  |  |  |  |
| `submitText` | `string` |  |  |  |  |
| `submitter` | `ProFormSubmitterConfig \| false` |  |  |  |  |
| `title` | `string` |  |  |  |  |
| `open` | `boolean` |  | $bindable | `false` |  |
| `visible` | `boolean` |  | $bindable | `undefined` |  |
| `triggerText` | `string` |  |  |  |  |
| `layout` | `'vertical' \| 'horizontal' \| 'inline'` |  |  | `'vertical'` |  |
| `labelWidth` | `number \| string` |  |  |  |  |
| `labelAlign` | `'left' \| 'right'` |  |  | `'left'` |  |
| `labelCol` | `ProFormColProps` |  |  |  |  |
| `wrapperCol` | `ProFormColProps` |  |  |  |  |
| `size` | `'mini' \| 'small' \| 'default' \| 'large'` |  |  | `'default'` |  |
| `validateTrigger` | `'change' \| 'blur' \| 'submit' \| ReadonlyArray<'change' \| 'blur' \| 'submit'>` |  |  | `'submit'` |  |
| `autoFocusFirstInput` | `boolean` |  |  | `false` |  |
| `disabled` | `boolean` |  |  | `false` |  |
| `readonly` | `boolean` |  |  | `false` |  |
| `locale` | `string` |  |  |  |  |
| `cols` | `1 \| 2 \| 3 \| 4` |  |  | `3` |  |
| `defaultCollapsed` | `boolean` |  |  | `true` |  |
| `collapsed` | `boolean` |  | $bindable |  |  |
| `defaultColsNumber` | `number` |  |  |  |  |
| `optionRender` | `false \| Snippet` |  |  |  |  |
| `scrollToFirstError` | `boolean` |  |  | `true` |  |
| `idPrefix` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onStepChange` | `((step: number) => void)` |  |  |
| `onFinish` | `((data: Record<string, unknown>) => unknown)` |  |  |
| `onsubmit` | `((data: Record<string, unknown>) => unknown)` |  |  |
| `onRequestError` | `((error: unknown) => void)` |  |  |
| `onValuesChange` | `((changed: Record<string, unknown>, allValues: Record<string, unknown>) => void)` |  |  |
| `onReset` | `(() => void)` |  |  |
| `onvalidationerror` | `((issues: SchemaFormIssue[]) => void)` |  |  |
| `onopenchange` | `((open: boolean) => void)` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `stepsRender` | `Snippet<[{ steps: SchemaStepRenderItem[]; current: number; goto: (index: number) => void }]>` |  |  |
| `trigger` | `Snippet<[{ open: () => void }]>` |  |  |

### BidirectionalBarChart

- 包入口：`@svadmin/charts` · 源码：`packages/charts/src/components/BidirectionalBarChart.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `data` | `BidirectionalBarDatum[]` |  |  | `[]` |  |
| `leftLabel` | `string` |  |  | `'Outbound'` |  |
| `rightLabel` | `string` |  |  | `'Inbound'` |  |
| `config` | `ChartConfig` |  |  |  |  |
| `height` | `number` |  |  | `220` |  |
| `showLegend` | `boolean` |  |  | `true` |  |
| `showTooltip` | `boolean` |  |  | `true` |  |
| `showExport` | `boolean` |  |  | `false` |  |
| `exportFilename` | `string` |  |  | `'bidirectional-bar-chart'` |  |
| `loading` | `boolean` |  |  | `false` |  |
| `error` | `string \| boolean \| Error \| null` |  |  | `null` |  |
| `empty` | `boolean` |  |  | `false` |  |
| `emptyText` | `string` |  |  |  |  |
| `locale` | `string` |  |  |  |  |
| `dir` | `ChartDir` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onretry` | `(() => void)` |  |  |

### BillingInvoiceDrawer

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/BillingInvoiceDrawer.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  |  | `false` |  |
| `invoice` | `InvoiceData \| null` | 是 |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onclose` | `(() => void)` |  |  |
| `onrequestinvoice` | `(() => void)` |  |  |
| `ondownload` | `((url: string) => void)` |  |  |

### BooleanField

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/fields/BooleanField.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `value` | `boolean \| null` | 是 |  |  |  |
| `mode` | `'icon' \| 'badge' \| 'tag' \| 'text'` |  |  | `'icon'` |  |
| `trueIcon` | `string` |  |  | `'✓'` |  |
| `falseIcon` | `string` |  |  | `'✗'` |  |
| `trueLabel` | `string` |  |  |  |  |
| `falseLabel` | `string` |  |  |  |  |
| `nullLabel` | `string` |  |  | `'—'` |  |
| `trueTone` | `BooleanTone` |  |  | `'success'` |  |
| `falseTone` | `BooleanTone` |  |  | `'danger'` |  |
| `class` | `string` |  |  | `''` |  |

### BoxPlotChart

- 包入口：`@svadmin/charts` · 源码：`packages/charts/src/components/BoxPlotChart.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `data` | `BoxPlotGroup[]` |  |  | `[]` |  |
| `series` | `BoxPlotSeriesInput[]` |  |  |  |  |
| `config` | `ChartConfig` |  |  |  |  |
| `height` | `number` |  |  | `280` |  |
| `width` | `number` |  |  | `480` |  |
| `horizontal` | `boolean` |  |  | `false` |  |
| `showOutliers` | `boolean` |  |  | `true` |  |
| `showMean` | `boolean` |  |  | `true` |  |
| `showLegend` | `boolean` |  |  |  |  |
| `showTooltip` | `boolean` |  |  | `true` |  |
| `showExport` | `boolean` |  |  | `false` |  |
| `showDataTable` | `boolean` |  |  | `false` |  |
| `exportFilename` | `string` |  |  | `'boxplot-chart'` |  |
| `loading` | `boolean` |  |  | `false` |  |
| `error` | `string \| boolean \| Error \| null` |  |  | `null` |  |
| `emptyText` | `string` |  |  |  |  |
| `locale` | `string` |  |  |  |  |
| `dir` | `ChartDir` |  |  |  |  |
| `format` | `(value: number) => string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onretry` | `() => void` |  |  |
| `onSelect` | `(stat: BoxPlotStats) => void` |  |  |

### BpmnWorkflowDesigner

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/WorkflowGraphDesigner.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `initialNodes` | `WorkflowGraphNode[]` |  |  | `defaultStarterNodes` | 初始节点流程列表 |
| `readOnly` | `boolean` |  |  | `false` | 是否只读展示 |
| `showMinimap` | `boolean` |  |  | `true` | 显示小地图 |
| `enableExport` | `boolean` |  |  | `true` | 允许 SVG 导出 |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onnodeschange` | `((nodes: WorkflowGraphNode[]) => void)` |  | 节点变动回调 |
| `onselectnode` | `((node: WorkflowGraphNode) => void)` |  | 点击选中节点回调 |

### Breadcrumbs

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/Breadcrumbs.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `items` | `BreadcrumbItem[]` |  |  |  |  |
| `routes` | `BreadcrumbItem[]` |  |  |  |  |
| `menu` | `MenuItem[]` |  |  |  |  |
| `separator` | `'slash' \| 'arrow' \| string \| Snippet` |  |  | `'slash'` |  |
| `maxItems` | `number` |  |  | `0` |  |
| `maxCount` | `number` |  |  |  |  |
| `class` | `string` |  |  | `'svadmin-breadcrumbs--spaced'` |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `itemRender` | `Snippet<[{ item: Crumb; index: number; isLast: boolean }]>` |  |  |

#### 组件级设计令牌（Component Tokens）

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `itemColor` | `--svadmin-breadcrumb-item-color` | `var(--muted-foreground)` | 面包屑常规项文字颜色 |
| `lastItemColor` | `--svadmin-breadcrumb-last-item-color` | `var(--foreground)` | 面包屑当前页文字颜色 |
| `linkHoverBg` | `--svadmin-breadcrumb-link-hover-bg` | `var(--svadmin-fill-2, var(--muted))` | 面包屑链接悬停背景色 |
| `linkHoverColor` | `--svadmin-breadcrumb-link-hover-color` | `var(--link-6, var(--primary))` | 面包屑链接悬停文字颜色 |
| `fontSize` | `--svadmin-breadcrumb-font-size` | `var(--svadmin-text-body)` | 面包屑字号 |

### BubbleChart

- 包入口：`@svadmin/charts` · 源码：`packages/charts/src/components/BubbleChart.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `data` | `BubbleDatum[]` |  |  | `[]` |  |
| `config` | `ChartConfig` |  |  |  |  |
| `width` | `number` |  |  | `480` |  |
| `height` | `number` |  |  | `240` |  |
| `yScaleType` | `YScaleType` |  |  | `'linear'` |  |
| `includeZero` | `boolean` |  |  | `true` |  |
| `yDomain` | `readonly [number, number]` |  |  |  |  |
| `brush` | `boolean` |  |  | `false` |  |
| `brushMode` | `'zoom' \| 'select'` |  |  | `'zoom'` |  |
| `decimateThreshold` | `number` |  |  | `CANVAS_FAST_PATH_THRESHOLD` |  |
| `locale` | `string` |  |  |  |  |
| `dir` | `ChartDir` |  |  |  |  |
| `showLegend` | `boolean` |  |  | `true` |  |
| `showTooltip` | `boolean` |  |  | `true` |  |
| `showExport` | `boolean` |  |  | `false` |  |
| `exportFilename` | `string` |  |  | `'bubble-chart'` |  |
| `loading` | `boolean` |  |  | `false` |  |
| `error` | `string \| boolean \| Error \| null` |  |  | `null` |  |
| `emptyText` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onBrushSelect` | `(points: BubbleDatum[]) => void` |  |  |
| `onretry` | `() => void` |  |  |

### BulletChart

- 包入口：`@svadmin/charts` · 源码：`packages/charts/src/components/BulletChart.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `data` | `BulletDatum[]` |  |  | `[]` |  |
| `config` | `ChartConfig` |  |  |  |  |
| `locale` | `string` |  |  |  |  |
| `dir` | `ChartDir` |  |  |  |  |
| `showTooltip` | `boolean` |  |  | `true` |  |
| `showLegend` | `boolean` |  |  | `true` |  |
| `showExport` | `boolean` |  |  | `false` |  |
| `exportFilename` | `string` |  |  | `'bullet-chart'` |  |
| `loading` | `boolean` |  |  | `false` |  |
| `error` | `string \| boolean \| Error \| null` |  |  | `null` |  |
| `emptyText` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onretry` | `() => void` |  |  |
| `onSelect` | `(item: BulletDatum, index: number) => void` |  |  |

### ButtonGroup

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/ButtonGroup.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `size` | `'mini' \| 'small' \| 'sm' \| 'default' \| 'large' \| 'lg'` |  |  | `'default'` |  |
| `variant` | `string` |  |  | `'outline'` |  |
| `direction` | `'horizontal' \| 'vertical'` |  |  | `'horizontal'` |  |
| `status` | `'normal' \| 'warning' \| 'danger' \| 'success'` |  |  | `'normal'` |  |
| `disabled` | `boolean` |  |  | `false` |  |
| `shape` | `'square' \| 'round' \| 'circle'` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### Calendar

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/Calendar.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `value` | `string` |  | $bindable | `''` |  |
| `defaultValue` | `string` |  |  |  |  |
| `events` | `CalendarEvent[]` |  |  | `[]` |  |
| `locale` | `string` |  |  |  |  |
| `weekStartsOn` | `0 \| 1 \| 6` |  |  |  |  |
| `min` | `string` |  |  |  |  |
| `max` | `string` |  |  |  |  |
| `card` | `boolean` |  |  | `false` |  |
| `panel` | `boolean` |  |  |  |  |
| `mode` | `'month' \| 'year'` |  | $bindable | `'month'` |  |
| `showModeSwitch` | `boolean` |  |  | `true` |  |
| `disabledDate` | `(date: Date, iso: string) => boolean` |  |  |  |  |
| `showTodayButton` | `boolean` |  |  | `true` |  |
| `headerType` | `'button' \| 'select'` |  |  | `'button'` |  |
| `disabled` | `boolean` |  |  |  |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'Calendar'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'Calendar'>>` |  |  |  |  |
| `style` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onPanelChange` | `((date: string, mode: 'month' \| 'year') => void)` |  |  |
| `onchange` | `(value: string) => void` |  |  |
| `onChange` | `(value: string) => void` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `dateCellRender` | `Snippet<[{ date: Date; iso: string; events: CalendarEvent[]; selected: boolean; today: boolean; outside: boolean }]>` |  |  |
| `monthCellRender` | `Snippet<[{ year: number; month: number; events: CalendarEvent[] }]>` |  |  |
| `headerRender` | `Snippet<[{ value: string; viewYear: number; viewMonth: number; mode: 'month' \| 'year'; onChange: (date: Date) => void; onTypeChange: (nextMode: 'month' \| 'year') => void }]>` |  |  |

### CalendarHeatmapChart

- 包入口：`@svadmin/charts` · 源码：`packages/charts/src/components/CalendarHeatmapChart.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `data` | `CalendarHeatmapDatum[]` |  |  | `[]` |  |
| `config` | `ChartConfig` |  |  |  |  |
| `weeks` | `number` |  |  | `12` |  |
| `startDate` | `string \| Date` |  |  |  |  |
| `endDate` | `string \| Date` |  |  |  |  |
| `showEmptyDays` | `boolean` |  |  | `false` |  |
| `locale` | `string` |  |  |  |  |
| `dir` | `ChartDir` |  |  |  |  |
| `showTooltip` | `boolean` |  |  | `true` |  |
| `showLegend` | `boolean` |  |  | `true` |  |
| `showExport` | `boolean` |  |  | `false` |  |
| `exportFilename` | `string` |  |  | `'calendar-heatmap'` |  |
| `loading` | `boolean` |  |  | `false` |  |
| `error` | `string \| boolean \| Error \| null` |  |  | `null` |  |
| `emptyText` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onretry` | `() => void` |  |  |
| `onSelect` | `(datum: CalendarHeatmapDatum) => void` |  |  |

### Can

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/CanAccess.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `resource` | `string` | 是 |  |  |  |
| `action` | `Action` | 是 |  |  |  |
| `params` | `Record<string, unknown>` |  |  |  |  |
| `meta` | `Record<string, unknown>` |  |  |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` | 是 |  |
| `fallback` | `Snippet` |  |  |

### CanAccess

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/CanAccess.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `resource` | `string` | 是 |  |  |  |
| `action` | `Action` | 是 |  |  |  |
| `params` | `Record<string, unknown>` |  |  |  |  |
| `meta` | `Record<string, unknown>` |  |  |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` | 是 |  |
| `fallback` | `Snippet` |  |  |

### CancelTaskButton

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/CancelTaskButton.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `taskId` | `string` | 是 |  |  |  |
| `taskProvider` | `import('@svadmin/core').TaskProvider` |  |  |  |  |
| `disabled` | `boolean` |  |  | `false` |  |
| `variant` | `import('./ui/button/index.js').ButtonVariant` |  |  | `'outline'` |  |
| `size` | `import('./ui/button/index.js').ButtonSize` |  |  | `'sm'` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onSuccess` | `() => void` |  |  |
| `onError` | `(error: unknown) => void` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `import('svelte').Snippet` |  |  |

### CandlestickChart

- 包入口：`@svadmin/charts` · 源码：`packages/charts/src/components/CandlestickChart.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `data` | `CandlestickDatum[]` |  |  | `[]` |  |
| `config` | `ChartConfig` |  |  |  |  |
| `width` | `number` |  |  | `480` |  |
| `height` | `number` |  |  | `240` |  |
| `locale` | `string` |  |  |  |  |
| `dir` | `ChartDir` |  |  |  |  |
| `showTooltip` | `boolean` |  |  | `true` |  |
| `showLegend` | `boolean` |  |  | `true` |  |
| `showExport` | `boolean` |  |  | `false` |  |
| `showDataTable` | `boolean` |  |  | `false` |  |
| `exportFilename` | `string` |  |  | `'candlestick-chart'` |  |
| `loading` | `boolean` |  |  | `false` |  |
| `error` | `string \| boolean \| Error \| null` |  |  | `null` |  |
| `emptyText` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onretry` | `() => void` |  |  |
| `onSelect` | `(datum: CandlestickDatum, index: number) => void` |  |  |

### CannedResponsePicker

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/CannedResponsePicker.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `templates` | `CannedTemplate[]` |  |  | `[]` | 预设话术模版列表 |
| `contextVariables` | `Record<string, string>` |  |  | `{}` | 外部注入的上下文变量，如 { customer_name: '张三', ticket_id: 'TCK-8848' } |
| `compact` | `boolean` |  |  | `false` | 是否紧凑模式 |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onselect` | `((renderedText: string, template: CannedTemplate) => void)` |  | 选定话术后的回填回调 |

### CanvasAnnotation

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/CanvasAnnotation.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `imageUrl` | `string` |  |  | `''` |  |
| `width` | `number` |  |  | `700` |  |
| `height` | `number` |  |  | `450` |  |
| `activeTool` | `AnnotationTool` |  | $bindable | `'pen'` |  |
| `strokeWidth` | `number` |  |  | `3` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `(dataUrl: string) => void` |  |  |
| `onexport` | `(dataUrl: string) => void` |  |  |

### CardListTemplate

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/templates/CardListTemplate.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` | 是 |  |  |  |
| `description` | `string` |  |  |  |  |
| `cards` | `TemplateCardItem[]` |  |  | `[]` |  |
| `addCardLabel` | `string` |  |  |  |  |
| `pageId` | `string` |  |  | `'card-list'` |  |
| `width` | `'narrow' \| 'default' \| 'wide'` |  |  | `'wide'` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onAddCard` | `() => void` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |
| `tabs` | `Snippet` |  |  |
| `filters` | `Snippet` |  |  |
| `addCard` | `Snippet` |  |  |
| `items` | `Snippet` |  |  |
| `footer` | `Snippet` |  |  |

### Carousel

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/Carousel.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `count` | `number` | 是 |  |  |  |
| `index` | `number` |  | $bindable | `0` |  |
| `current` | `number` |  |  |  |  |
| `defaultCurrent` | `number` |  |  |  |  |
| `initialSlide` | `number` |  |  |  |  |
| `autoPlay` | `boolean \| { interval?: number; hoverToPause?: boolean }` |  |  | `false` |  |
| `interval` | `number` |  |  | `5000` |  |
| `moveSpeed` | `number` |  |  | `280` |  |
| `timingFunc` | `string` |  |  |  |  |
| `loop` | `boolean` |  |  | `true` |  |
| `arrowType` | `"always" \| "hover" \| "never"` |  |  | `"hover"` |  |
| `showArrow` | `"always" \| "hover" \| "never"` |  |  |  |  |
| `arrows` | `boolean` |  |  |  |  |
| `draggable` | `boolean` |  |  | `false` |  |
| `slidesToShow` | `number` |  |  | `1` |  |
| `slidesToScroll` | `number` |  |  | `1` |  |
| `adaptiveHeight` | `boolean` |  |  | `false` |  |
| `indicatorType` | `"dot" \| "line" \| "slider" \| "never"` |  |  | `"dot"` |  |
| `indicatorPosition` | `"inner" \| "outer"` |  |  | `"inner"` |  |
| `dotPosition` | `"top" \| "bottom" \| "left" \| "right"` |  |  | `"bottom"` |  |
| `effect` | `"scrollx" \| "fade"` |  |  |  |  |
| `animation` | `"slide" \| "fade" \| "card"` |  |  |  |  |
| `direction` | `"horizontal" \| "vertical"` |  |  | `"horizontal"` |  |
| `trigger` | `"click" \| "hover"` |  |  | `"click"` |  |
| `ariaLabel` | `string` |  |  |  |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<"Carousel">>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<"Carousel">>` |  |  |  |  |
| `style` | `string` |  |  |  |  |
| `class` | `string` |  |  | `""` |  |
| `beforeChange` | `(current: number, next: number) => void` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `afterChange` | `(current: number) => void` |  |  |
| `onchange` | `(index: number) => void` |  |  |
| `onChange` | `(index: number) => void` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet<[number]>` |  |  |

### Cascader

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/Cascader.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `id` | `string` |  |  |  |  |
| `ariaLabel` | `string` |  |  |  |  |
| `describedby` | `string` |  |  |  |  |
| `invalid` | `boolean` |  |  | `false` |  |
| `status` | `'normal' \| 'error' \| 'warning'` |  |  | `'normal'` |  |
| `placement` | `'bottomLeft' \| 'bottomRight' \| 'topLeft' \| 'topRight'` |  |  | `'bottomLeft'` |  |
| `popupClassName` | `string` |  |  | `''` |  |
| `notFoundContent` | `string` |  |  |  |  |
| `mode` | `'default' \| 'panel'` |  |  | `'default'` |  |
| `options` | `OptionItem[]` |  | $bindable | `[]` |  |
| `data` | `OptionItem[]` |  |  |  |  |
| `value` | `PathValue \| PathValue[]` |  | $bindable | `undefined` |  |
| `separator` | `string` |  |  | `' / '` |  |
| `placeholder` | `string` |  |  |  |  |
| `changeOnSelect` | `boolean` |  |  | `false` |  |
| `expandTrigger` | `'click' \| 'hover'` |  |  | `'click'` |  |
| `disabled` | `boolean` |  |  |  |  |
| `allowClear` | `boolean` |  |  | `true` |  |
| `multiple` | `boolean` |  |  | `false` | Multi-select stores one full path per selected node. |
| `showCheckboxes` | `boolean` |  |  |  | Show checkboxes inside multi-column cascader panels. |
| `checkable` | `boolean` |  |  | `false` | Checkable tree mode; implies multi-select. |
| `checkStrictly` | `boolean` |  |  | `false` | 严格勾选模式：不联动子孙与父节点 |
| `showCheckedStrategy` | `CheckedStrategy` |  |  | `'all'` | 多选/勾选回填策略：all 返回全部，parent 返回父节点，child 仅返回叶子 |
| `checkedStrategy` | `CheckedStrategy` |  |  |  | 'showCheckedStrategy' 的统一命名属性 |
| `showSearch` | `boolean` |  |  | `false` |  |
| `searchPlaceholder` | `string` |  |  |  |  |
| `maxTagCount` | `number \| 'responsive'` |  |  | `2` | Maximum visible tags before showing +N. |
| `maxTagPlaceholder` | `((omittedValues: OptionItem[][]) => string)` |  |  |  |  |
| `displayRender` | `((labels: string[], selectedOptions: OptionItem[][]) => string)` |  |  |  |  |
| `loadChildren` | `((node: OptionItem) => Promise<OptionItem[]>)` |  |  |  |  |
| `loadData` | `((selectedOptions: OptionItem[]) => Promise<OptionItem[]>)` |  |  |  |  |
| `size` | `'mini' \| 'small' \| 'default' \| 'large'` |  |  |  |  |
| `variant` | `ControlVariant` |  |  |  |  |
| `fieldNames` | `TreeFieldNames` |  |  |  |  |
| `virtual` | `boolean` |  |  |  |  |
| `virtualThreshold` | `number` |  |  |  |  |
| `virtualItemHeight` | `number` |  |  |  |  |
| `virtualListProps` | `{ height?: number; itemHeight?: number; threshold?: number }` |  |  |  | 列级虚拟滚动对象化配置（对齐 'virtualListProps' 习惯写法）。 |
| `class` | `string` |  |  |  |  |
| `style` | `string` |  |  |  |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'Cascader'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'Cascader'>>` |  |  |  |  |
| `defaultValue` | `PathValue \| PathValue[]` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `(value: PathValue \| PathValue[], selectedOptions: OptionItem[] \| OptionItem[][]) => void` |  |  |
| `onChange` | `(value: PathValue \| PathValue[], selectedOptions: OptionItem[] \| OptionItem[][]) => void` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `tagRender` | `Snippet<[{ label: string; value: PathValue; closable: boolean; onClose: () => void }]>` |  |  |

#### 组件级设计令牌（Component Tokens）

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `triggerBg` | `--svadmin-cascader-trigger-bg` | `var(--svadmin-fill-2, var(--muted))` | 级联选择器触发器背景色 |
| `triggerRadius` | `--svadmin-cascader-trigger-radius` | `var(--border-radius-small, 2px)` | 级联选择器触发器圆角 |
| `optionHoverBg` | `--svadmin-cascader-option-hover-bg` | `var(--muted)` | 级联选项悬停背景色 |
| `tagBg` | `--svadmin-cascader-tag-bg` | `var(--muted)` | 级联多选标签背景色 |

### CascaderPanel

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/CascaderPanel.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `id` | `string` |  |  |  |  |
| `options` | `OptionItem[]` |  |  | `[]` |  |
| `data` | `OptionItem[]` |  |  |  |  |
| `value` | `PathValue \| PathValue[]` |  | $bindable | `undefined` |  |
| `defaultValue` | `PathValue \| PathValue[]` |  |  |  |  |
| `activePath` | `(string \| number)[]` |  | $bindable | `[]` |  |
| `open` | `boolean` |  |  | `true` |  |
| `separator` | `string` |  |  | `' / '` |  |
| `changeOnSelect` | `boolean` |  |  | `false` |  |
| `expandTrigger` | `'click' \| 'hover'` |  |  | `'click'` |  |
| `disabled` | `boolean` |  |  | `false` |  |
| `multiple` | `boolean` |  |  | `false` |  |
| `showCheckboxes` | `boolean` |  |  |  |  |
| `checkable` | `boolean` |  |  | `false` |  |
| `checkStrictly` | `boolean` |  |  | `false` |  |
| `showCheckedStrategy` | `CheckedStrategy` |  |  | `'all'` |  |
| `showSearch` | `boolean` |  |  | `false` |  |
| `searchPlaceholder` | `string` |  |  |  |  |
| `searchTerm` | `string` |  | $bindable | `''` |  |
| `fieldNames` | `TreeFieldNames` |  |  |  |  |
| `loadChildren` | `((node: OptionItem) => Promise<OptionItem[]>)` |  |  |  |  |
| `loadData` | `((selectedOptions: OptionItem[]) => Promise<OptionItem[]>)` |  |  |  |  |
| `loadedChildren` | `SvelteMap<string, LoadedChildren>` |  |  |  |  |
| `panelRef` | `HTMLDivElement \| null` |  | $bindable | `null` |  |
| `virtual` | `boolean` |  |  |  | 大数据列开启虚拟滚动（默认单列达到 virtualThreshold 自动开启，传 false 可强制关闭） |
| `virtualThreshold` | `number` |  |  | `80` |  |
| `virtualItemHeight` | `number` |  |  | `36` |  |
| `optionClass` | `string` |  |  |  |  |
| `optionStyle` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |
| `style` | `string` |  |  |  |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'Cascader'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'Cascader'>>` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `((value: PathValue \| PathValue[], selectedOptions: OptionItem[] \| OptionItem[][]) => void)` |  |  |
| `onChange` | `((value: PathValue \| PathValue[], selectedOptions: OptionItem[] \| OptionItem[][]) => void)` |  |  |
| `onclose` | `(() => void)` |  |  |
| `onEscapeClose` | `(() => void)` |  |  |
| `onResolvedOptions` | `((options: OptionItem[]) => void)` |  |  |

### CascadingAssigner

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/TreeTransferSelect.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `treeData` | `TreeTransferSelectNode[]` |  |  | `[]` |  |
| `targetKeys` | `string[]` |  | $bindable | `[]` |  |
| `sourceTitle` | `string` |  |  |  |  |
| `targetTitle` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onChange` | `((targetKeys: string[], targetNodes: TreeTransferSelectNode[]) => void)` |  |  |

### Chart

- 包入口：`@svadmin/charts` · 源码：`packages/charts/src/components/Chart.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `type` | `UnifiedChartKind` | 是 |  |  |  |
| `data` | `readonly Record<string, unknown>[]` |  |  | `[]` |  |
| `value` | `number \| string \| null` |  |  | `undefined` |  |
| `config` | `ChartConfig` |  |  |  |  |
| `labelField` | `string` |  |  |  |  |
| `categoryField` | `string` |  |  |  |  |
| `xField` | `string` |  |  |  |  |
| `valueField` | `string` |  |  |  |  |
| `yField` | `string` |  |  |  |  |
| `stageField` | `string` |  |  |  |  |
| `indicatorField` | `string` |  |  |  |  |
| `valueFields` | `readonly string[]` |  |  |  |  |
| `maxValue` | `number` |  |  |  |  |
| `barField` | `string` |  |  |  |  |
| `lineField` | `string` |  |  |  |  |
| `barLabel` | `string` |  |  |  |  |
| `lineLabel` | `string` |  |  |  |  |
| `donut` | `boolean \| number` |  |  |  |  |
| `showValues` | `boolean` |  |  |  |  |
| `showValue` | `boolean` |  |  |  |  |
| `showDots` | `boolean` |  |  |  |  |
| `fill` | `boolean` |  |  |  |  |
| `showLegend` | `boolean` |  |  |  |  |
| `min` | `number` |  |  | `0` |  |
| `max` | `number` |  |  | `100` |  |
| `unit` | `string` |  |  |  |  |
| `target` | `number` |  |  |  |  |
| `shape` | `GaugeType` |  |  |  |  |
| `height` | `number` |  |  |  |  |
| `locale` | `string` |  |  |  |  |
| `dir` | `ChartDir` |  |  |  |  |
| `class` | `string` |  |  |  |  |

### ChartAnnotationOverlay

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/ChartAnnotationOverlay.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `annotations` | `ChartAnnotationItem[]` |  |  |  |  |
| `series` | `Array<number \| AnnotationSeriesPoint>` |  |  | `DEFAULT_SERIES` |  |
| `unit` | `string` |  |  | `''` |  |
| `activeId` | `string \| null` |  | $bindable | `'ann-3'` |  |
| `showLines` | `boolean` |  |  | `true` |  |
| `title` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onAnnotationClick` | `((item: ChartAnnotationItem) => void)` |  |  |

### ChartContainer

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/content/ChartContainer.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `id` | `string` |  |  |  |  |
| `title` | `string` | 是 |  |  |  |
| `description` | `string` |  |  |  |  |
| `config` | `ChartConfigMap` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |
| `state` | `AuditDataState` |  |  | `'ready'` |  |
| `message` | `string` |  |  |  |  |
| `retry` | `(() => void)` |  |  |  |  |
| `data` | `Record<string, unknown>[]` |  |  | `[]` |  |
| `columns` | `ChartColumn[]` |  |  |  |  |
| `exportFilename` | `string` |  |  | `'chart-export'` |  |
| `showExport` | `boolean` |  |  |  |  |
| `showExportSvg` | `boolean` |  |  |  |  |
| `showExportPng` | `boolean` |  |  |  |  |
| `showExportCsv` | `boolean` |  |  |  |  |
| `showExportXlsx` | `boolean` |  |  |  |  |
| `showExportPdf` | `boolean` |  |  |  |  |
| `showDataTable` | `boolean` |  |  | `true` |  |
| `showBrush` | `boolean` |  |  | `true` |  |
| `brushRange` | `[number, number] \| null` |  | $bindable | `null` |  |
| `dir` | `'ltr' \| 'rtl' \| 'auto'` |  |  |  |  |
| `theme` | `'light' \| 'dark'` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onBrushChange` | `((range: [number, number] \| null) => void)` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |
| `children` | `Snippet` |  |  |

### ChartInteractiveOverlay

- 包入口：`@svadmin/charts` · 源码：`packages/charts/src/components/ChartInteractiveOverlay.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `visible` | `boolean` |  |  | `false` |  |
| `x` | `number` |  |  | `0` |  |
| `y` | `number` |  |  | `0` |  |
| `containerWidth` | `number` |  |  | `480` |  |
| `containerHeight` | `number` |  |  | `280` |  |
| `title` | `string` |  |  | `''` |  |
| `items` | `OverlaySeriesValue[]` |  |  | `[]` |  |
| `config` | `ChartConfig` |  |  |  |  |
| `indicator` | `'dot' \| 'line' \| 'dashed'` |  |  | `'dot'` |  |
| `locale` | `string` |  |  |  |  |
| `dir` | `ChartDir` |  |  |  |  |
| `rtl` | `boolean` |  |  |  |  |
| `showZoomControls` | `boolean` |  |  | `false` |  |
| `totalCount` | `number` |  |  | `0` |  |
| `zoomRange` | `[number, number]` |  |  | `[0, 0]` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onZoomChange` | `((next: [number, number]) => void)` |  |  |

### ChartLegendContent

- 包入口：`@svadmin/charts` · 源码：`packages/charts/src/components/ChartLegendContent.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `payload` | `ChartLegendItem[]` |  |  |  |  |
| `config` | `ChartConfig` |  |  |  |  |
| `verticalAlign` | `'top' \| 'bottom'` |  |  | `'bottom'` |  |
| `position` | `'top' \| 'bottom' \| 'left' \| 'right'` |  |  |  |  |
| `nameKey` | `string` |  |  |  |  |
| `hideIcon` | `boolean` |  |  | `false` |  |
| `hiddenKeys` | `ReadonlySet<string> \| readonly string[]` |  |  |  |  |
| `paginate` | `boolean \| 'auto'` |  |  | `'auto'` |  |
| `maxRows` | `number` |  |  | `2` |  |
| `maxItemsPerPage` | `number` |  |  |  |  |
| `locale` | `string` |  |  |  |  |
| `dir` | `ChartDir` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onToggle` | `((key: string) => void)` |  |  |
| `onSolo` | `((key: string) => void)` |  |  |
| `onInvert` | `(() => void)` |  |  |

### ChartTooltipContent

- 包入口：`@svadmin/charts` · 源码：`packages/charts/src/components/ChartTooltipContent.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `active` | `boolean` |  |  | `true` |  |
| `payload` | `ChartTooltipPayloadItem[]` |  |  | `[]` |  |
| `label` | `string \| number` |  |  |  |  |
| `config` | `ChartConfig` |  |  |  |  |
| `indicator` | `'dot' \| 'line' \| 'dashed'` |  |  | `'dot'` |  |
| `hideLabel` | `boolean` |  |  | `false` |  |
| `hideIndicator` | `boolean` |  |  | `false` |  |
| `labelKey` | `string` |  |  |  |  |
| `nameKey` | `string` |  |  |  |  |
| `labelFormatter` | `((label: string \| number, payload: ChartTooltipPayloadItem[]) => string)` |  |  |  |  |
| `formatter` | `((value: unknown, name: string, item: ChartTooltipPayloadItem, index: number) => string)` |  |  |  |  |
| `locale` | `string` |  |  |  |  |
| `dir` | `ChartDir` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

### CheckableTag

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/CheckableTag.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `checked` | `boolean` |  | $bindable | `false` |  |
| `disabled` | `boolean` |  |  | `false` |  |
| `size` | `'mini' \| 'small' \| 'default' \| 'large' \| 'compact'` |  |  | `'default'` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `((checked: boolean) => void)` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

#### 组件级设计令牌（Component Tokens）

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `radius` | `--svadmin-tag-radius` | `var(--border-radius-small, 2px)` | 标签圆角 |
| `height` | `--svadmin-tag-height` | `1.5rem` | 默认标签高度 |

### CheckboxGroup

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/CheckboxGroup.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `options` | `readonly CheckboxGroupOption<T>[]` |  |  | `[]` |  |
| `value` | `T[]` |  | $bindable | `[]` |  |
| `name` | `string` |  |  |  |  |
| `legend` | `string` |  |  |  |  |
| `ariaLabel` | `string` |  |  |  |  |
| `direction` | `'horizontal' \| 'vertical'` |  |  | `'horizontal'` |  |
| `variant` | `'default' \| 'card'` |  |  | `'default'` |  |
| `card` | `boolean` |  |  | `false` |  |
| `showSelectAll` | `boolean` |  |  | `false` |  |
| `selectAllLabel` | `string` |  |  |  |  |
| `size` | `'mini' \| 'small' \| 'default' \| 'large'` |  |  |  |  |
| `disabled` | `boolean` |  |  |  |  |
| `required` | `boolean` |  |  | `false` |  |
| `invalid` | `boolean` |  |  | `false` |  |
| `describedby` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `((value: T[]) => void)` |  |  |
| `onChange` | `((value: T[]) => void)` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `import('svelte').Snippet` |  |  |

### CheckCard

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/CheckCard.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `checked` | `boolean` |  |  |  | Whether the card is selected |
| `defaultChecked` | `boolean` |  |  | `false` | Default checked state for uncontrolled usage |
| `value` | `unknown` |  |  |  | Value for form/group association |
| `title` | `string \| Snippet` |  |  |  | Title of the card |
| `description` | `string \| Snippet` |  |  |  | Description or secondary text |
| `disabled` | `boolean` |  |  | `false` | Disabled state |
| `loading` | `boolean` |  |  | `false` | Loading state |
| `size` | `'default' \| 'small' \| 'large'` |  |  | `'default'` | Card size |
| `bordered` | `boolean` |  |  | `true` | Whether to render outer card border |
| `cover` | `string \| Snippet` |  |  |  | Optional cover image URL or custom snippet |
| `avatar` | `string \| Snippet` |  |  |  | Custom icon, avatar URL, or avatar snippet |
| `class` | `string` |  |  | `''` | Additional CSS classes |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'CheckCard'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'CheckCard'>>` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `(checked: boolean) => void` |  | Callback when checked state changes |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `extra` | `Snippet` |  | Extra content in the header |
| `children` | `Snippet` |  | Card body content |

### CheckCardGroup

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/CheckCardGroup.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `value` | `unknown` |  | $bindable | `undefined` |  |
| `defaultValue` | `unknown` |  |  |  |  |
| `multiple` | `boolean` |  |  | `false` |  |
| `options` | `readonly CheckCardOption[]` |  |  |  |  |
| `columns` | `number \| CheckCardGroupBreakpoints` |  |  | `2` |  |
| `gutter` | `number \| [number, number]` |  |  |  |  |
| `disabled` | `boolean` |  |  | `false` |  |
| `loading` | `boolean` |  |  | `false` |  |
| `size` | `'default' \| 'small'` |  |  | `'default'` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `((value: unknown) => void)` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### ChordChart

- 包入口：`@svadmin/charts` · 源码：`packages/charts/src/components/ChordChart.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `nodes` | `string[]` |  |  | `[]` |  |
| `links` | `ChordLink[]` |  |  | `[]` |  |
| `size` | `number` |  |  | `240` |  |
| `showTooltip` | `boolean` |  |  | `true` |  |
| `showLegend` | `boolean` |  |  | `true` |  |
| `showExport` | `boolean` |  |  | `false` |  |
| `exportFilename` | `string` |  |  | `'chord-chart'` |  |
| `loading` | `boolean` |  |  | `false` |  |
| `error` | `string \| boolean \| Error \| null` |  |  | `null` |  |
| `emptyText` | `string` |  |  |  |  |
| `locale` | `string` |  |  |  |  |
| `dir` | `ChartDir` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onretry` | `() => void` |  |  |

### CircuitBreakerCard

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/RateLimitPolicyPanel.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `config` | `Partial<RateLimitPolicyConfig>` |  |  | `{}` |  |
| `title` | `string` |  |  | `'API 限流熔断与自愈治理看板'` |  |
| `subtitle` | `string` |  |  | `'集成令牌桶 QPS 限流算法、熔断器三态健康流转机及降级兜底响应策略'` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onsave` | `(config: RateLimitPolicyConfig) => void \| Promise<void>` |  |  |
| `onresetCircuitBreaker` | `() => void` |  |  |

### CloneButton

- 包入口：`@svadmin/ui/pro` · 源码：`packages/ui/src/components/buttons/CloneButton.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `resource` | `string` | 是 |  |  |  |
| `recordItemId` | `string \| number` | 是 |  |  |  |
| `label` | `string` |  |  |  |  |
| `hideText` | `boolean` |  |  | `false` |  |
| `accessControl` | `ButtonAccessControl` |  |  | `{ enabled: true, hideIfUnauthorized: true }` |  |
| `class` | `string` |  |  | `''` |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### ClusterHealthMatrix

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/ServerStatusGrid.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` |  |  | `'服务集群健康度全景网格'` |  |
| `nodes` | `ServerNode[]` |  |  | `[]` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onselectnode` | `((node: ServerNode) => void)` |  |  |

### ClusterTopologyGraph

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/ClusterTopologyGraph.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `nodes` | `ClusterTopologyNode[]` |  |  | `[ { id: 'gw', label: 'API Gateway', type: 'gateway', health: 'healthy', qps: 14200, latencyMs: 8, instances: 4 }, { id: 'auth-svc', label: 'Auth Service', type: 'service', health: 'healthy', qps: 4500, latencyMs: 14, instances: 3 }, { id: 'order-svc', label: 'Order Service', type: 'service', health: 'degraded', qps: 6200, latencyMs: 84, errorRate: 2.1, instances: 6 }, { id: 'pay-svc', label: 'Payment Gateway', type: 'service', health: 'healthy', qps: 1800, latencyMs: 32, instances: 2 }, { id: 'pg-main', label: 'PostgreSQL Primary', type: 'database', health: 'healthy', qps: 8200, latencyMs: 4, instances: 1 }, { id: 'redis-cache', label: 'Redis Cluster', type: 'cache', health: 'healthy', qps: 22000, latencyMs: 1, instances: 6 }, ]` |  |
| `edges` | `ClusterTopologyEdge[]` |  |  | `[ { source: 'gw', target: 'auth-svc', qps: 4500 }, { source: 'gw', target: 'order-svc', qps: 6200 }, { source: 'order-svc', target: 'pay-svc', qps: 1800 }, { source: 'order-svc', target: 'pg-main', qps: 8200 }, { source: 'auth-svc', target: 'redis-cache', qps: 12000 }, ]` |  |
| `title` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onNodeSelect` | `((node: ClusterTopologyNode) => void)` |  |  |
| `onRestartNode` | `((node: ClusterTopologyNode) => void)` |  |  |

### ClusterTrafficVisualizer

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/TrafficTopologyInspector.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `nodes` | `TopologyNode[]` |  |  | `[]` | 拓扑节点列表 |
| `edges` | `TopologyEdge[]` |  |  | `[]` | 节点间流量调用关系边 |
| `title` | `string` |  |  | `'多云微服务实时流量拓扑与链路监控'` | 标题 |
| `readonly` | `boolean` |  |  | `false` | 是否只读（不可切换节点旁路切流） |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onToggleBypass` | `(nodeId: string, bypassed: boolean) => void` |  | 节点旁路切流切换回调 |
| `onSelectNode` | `(nodeId: string) => void` |  | 选中节点回调 |
| `onRefresh` | `() => void \| Promise<void>` |  | 刷新拓扑数据回调 |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  | 自定义操作插槽 |

### CodeField

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/fields/CodeField.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `value` | `string \| number \| boolean \| Record<string, unknown> \| unknown[] \| null` |  |  |  |  |
| `language` | `string` |  |  |  |  |
| `copyable` | `boolean` |  |  | `true` |  |
| `title` | `string` |  |  | `'Copy code'` |  |
| `copiedTitle` | `string` |  |  | `'Copied!'` |  |
| `nullLabel` | `string` |  |  | `'—'` |  |
| `maxHeight` | `string` |  |  | `'max-h-48'` |  |
| `class` | `string` |  |  | `''` |  |

### Col

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/Col.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `span` | `number` |  |  | `24` |  |
| `offset` | `number` |  |  | `0` |  |
| `push` | `number` |  |  | `0` |  |
| `pull` | `number` |  |  | `0` |  |
| `flex` | `string \| number` |  |  |  |  |
| `xs` | `ColBreakpointProp` |  |  |  |  |
| `xsOffset` | `number` |  |  |  |  |
| `sm` | `ColBreakpointProp` |  |  |  |  |
| `smOffset` | `number` |  |  |  |  |
| `md` | `ColBreakpointProp` |  |  |  |  |
| `mdOffset` | `number` |  |  |  |  |
| `lg` | `ColBreakpointProp` |  |  |  |  |
| `lgOffset` | `number` |  |  |  |  |
| `xl` | `ColBreakpointProp` |  |  |  |  |
| `xlOffset` | `number` |  |  |  |  |
| `xxl` | `ColBreakpointProp` |  |  |  |  |
| `xxlOffset` | `number` |  |  |  |  |
| `order` | `number` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### Collapse

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/Collapse.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `items` | `CollapseItem[]` |  |  | `[]` |  |
| `openIds` | `(string \| number)[]` |  | $bindable | `[]` |  |
| `activeKey` | `string \| number \| (string \| number)[]` |  |  |  |  |
| `defaultActiveKey` | `string \| number \| (string \| number)[]` |  |  |  |  |
| `multiple` | `boolean` |  |  | `true` | 是否允许多个面板同时展开；accordion 仍优先。 |
| `accordion` | `boolean` |  |  | `false` |  |
| `bordered` | `boolean` |  |  | `true` | 对齐折叠面板：默认带外框，可关闭以适应卡片内嵌套。 |
| `ghost` | `boolean` |  |  | `false` |  |
| `collapsible` | `'header' \| 'icon' \| 'disabled'` |  |  | `'header'` |  |
| `expandIconPosition` | `'left' \| 'right'` |  |  | `'right'` | 展开图标位置，对齐参考实现的 expand-icon-position。 |
| `size` | `'mini' \| 'small' \| 'default' \| 'large'` |  |  |  | 尺寸规范 |
| `destroyOnHide` | `boolean` |  |  | `false` | 关闭后是否销毁内容；默认保留以便做高度过渡。 |
| `destroyInactivePanel` | `boolean` |  |  |  |  |
| `lazyload` | `boolean` |  |  | `false` | 首次展开前不渲染内容，对齐参考实现的 lazyload。 |
| `split` | `boolean` |  |  | `false` | 拆分模式：每个面板为独立卡片，间隔 var(--svadmin-space-2)。 |
| `showExpandIcon` | `boolean` |  |  | `true` | 是否显示展开图标。 |
| `nativeDetails` | `boolean` |  |  | `false` | 启用 W3C Open UI 原生 '<details name="...">' 互斥手风琴与 'interpolate-size: allow-keywords' 平滑尺寸插值。 |
| `exclusiveGroupName` | `string` |  |  |  | 自定义原生互斥折叠分组名（默认在 'accordion' 模式下自动派生）。 |
| `class` | `string` |  |  | `''` |  |
| `style` | `string` |  |  |  |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'Collapse'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'Collapse'>>` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `(openIds: (string \| number)[]) => void` |  |  |
| `onChange` | `(openIds: (string \| number)[]) => void` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `expandIcon` | `Snippet` |  | 自定义展开图标，替代默认 ChevronDown。 |
| `children` | `Snippet` |  |  |

#### 组件级设计令牌（Component Tokens）

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `bg` | `--svadmin-collapse-bg` | `var(--card)` | 折叠面板容器背景色 |
| `borderColor` | `--svadmin-collapse-border-color` | `var(--border)` | 折叠面板边框与分割线颜色 |
| `headerBg` | `--svadmin-collapse-header-bg` | `var(--card)` | 折叠项标题栏背景色 |
| `headerHoverBg` | `--svadmin-collapse-header-hover-bg` | `var(--svadmin-fill-2, var(--muted))` | 折叠项标题栏悬停背景色 |

### CollapseItemPanel

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/CollapseItem.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `id` | `string \| number` |  |  |  |  |
| `key` | `string \| number` |  |  |  |  |
| `name` | `string \| number` |  |  |  |  |
| `header` | `string \| Snippet` |  |  |  |  |
| `title` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `disabled` | `boolean` |  |  | `false` |  |
| `destroyOnHide` | `boolean` |  |  |  |  |
| `showExpandIcon` | `boolean` |  |  |  |  |
| `defaultOpen` | `boolean` |  |  | `false` |  |
| `open` | `boolean` |  | $bindable | `undefined` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `((open: boolean) => void)` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `extra` | `Snippet` |  |  |
| `expandIcon` | `Snippet` |  |  |
| `children` | `Snippet` |  |  |

### ColorPicker

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/ColorPicker.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `value` | `string` |  | $bindable | `''` |  |
| `defaultValue` | `string` |  |  |  |  |
| `name` | `string` |  |  |  |  |
| `id` | `string` |  |  |  |  |
| `size` | `ColorPickerSize` |  |  |  |  |
| `variant` | `ControlVariant` |  |  |  |  |
| `showText` | `boolean \| ((color: string) => string)` |  |  | `false` |  |
| `placement` | `'bottomLeft' \| 'bottomRight' \| 'topLeft' \| 'topRight'` |  |  | `'bottomLeft'` |  |
| `destroyTooltipOnHide` | `boolean` |  |  | `false` |  |
| `panel` | `boolean` |  |  | `true` |  |
| `showAlpha` | `boolean` |  |  | `false` |  |
| `disabledAlpha` | `boolean` |  |  | `false` |  |
| `format` | `ColorFormat` |  | $bindable | `'hex'` |  |
| `mode` | `ColorPickerMode` |  | $bindable | `'single'` |  |
| `allowModeSwitch` | `boolean` |  |  | `false` |  |
| `allowClear` | `boolean` |  |  | `false` |  |
| `presetColors` | `string[]` |  |  |  |  |
| `presets` | `readonly ColorPickerPresetGroup[]` |  |  |  |  |
| `historyColors` | `string[]` |  |  |  |  |
| `locale` | `string` |  |  |  |  |
| `disabled` | `boolean` |  |  |  |  |
| `required` | `boolean` |  |  | `false` |  |
| `invalid` | `boolean` |  |  | `false` |  |
| `describedby` | `string` |  |  |  |  |
| `open` | `boolean` |  | $bindable | `false` |  |
| `ariaLabel` | `string` |  |  |  |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'ColorPicker'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'ColorPicker'>>` |  |  |  |  |
| `style` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onopenchange` | `((open: boolean) => void)` |  |  |
| `onOpenChange` | `((open: boolean) => void)` |  |  |
| `onchange` | `((value: string) => void)` |  |  |
| `onChange` | `((value: string) => void)` |  |  |
| `onChangeComplete` | `((value: string) => void)` |  |  |
| `onchangecomplete` | `((value: string) => void)` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `panelRender` | `Snippet<[Snippet]>` |  |  |

### ColumnFilterBuilder

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/ColumnFilterBuilder.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |  |
| `fields` | `FieldDefinition[]` | 是 |  |  |  |
| `filters` | `Filter[]` |  | $bindable | `[]` |  |
| `logicalOperator` | `('and' \| 'or')` |  | $bindable | `'and'` |  |
| `allowedOperators` | `readonly CrudOperator[]` |  |  |  |  |
| `allowedLogicalOperators` | `readonly ('and' \| 'or')[]` |  |  | `['and', 'or']` |  |
| `title` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `triggerVariant` | `('outline' \| 'ghost' \| 'secondary')` |  |  | `'outline'` |  |
| `triggerSize` | `('default' \| 'sm' \| 'icon')` |  |  | `'sm'` |  |
| `showTrigger` | `boolean` |  |  | `false` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onApply` | `((filters: Filter[]) => void)` |  |  |
| `onReset` | `(() => void)` |  |  |

### ColumnHeaderFilter

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/ColumnHeaderFilter.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `field` | `FieldDefinition` | 是 |  |  |  |
| `currentValue` | `unknown` |  |  |  |  |
| `currentOperator` | `CrudOperator` |  |  | `'contains'` |  |
| `filterSearch` | `boolean` |  |  |  | 在选项超过阈值或显式开启时显示选项搜索框 |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onapply` | `(operator: CrudOperator, value: unknown) => void` |  |  |
| `onclear` | `() => void` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `filterDropdown` | `Snippet<[ColumnHeaderFilterDropdownContext]>` |  | 自定义筛选下拉弹层（透传 value/operator/apply/clear/close） |

### ColumnMappingBuilder

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/FieldMappingBuilder.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `sourceFields` | `SourceField[]` |  |  | `[]` | 外部源字段列表（如来自 CSV 表头或三方接口） |
| `targetFields` | `TargetField[]` |  |  | `[]` | 本系统目标字段要求规范 |
| `value` | `FieldMappingRule[]` |  |  |  | 当前映射规则列表 |
| `sourceSampleRows` | `Record<string, unknown>[]` |  |  | `[]` | 选填源数据样本行，用于实时推演目标值 |
| `disabled` | `boolean` |  |  | `false` | 是否只读禁用 |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `((rules: FieldMappingRule[]) => void)` |  | 映射变更事件 |

### ColumnMappingTable

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/ColumnMappingTable.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `targetFields` | `TargetFieldConfig[]` |  |  | `[]` | 目标系统字段规范 |
| `sourceColumns` | `string[]` |  |  | `[]` | 源文件解析出的表头列名 |
| `sampleData` | `Record<string, unknown[]>` |  |  | `{}` | 每列前若干行样本数据，辅助操作员核对 |
| `initialMapping` | `Record<string, string>` |  |  |  | 初始映射关系 (targetFieldKey -> sourceColumnName) |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onmappingchange` | `((mapping: Record<string, string>) => void)` |  | 映射关系发生变更时的回调 |

### ColumnSettings

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/ColumnSettings.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `columns` | `ColumnItem[]` |  | $bindable | `[]` |  |
| `presets` | `ColumnPreset[]` |  |  | `[]` |  |
| `storageKey` | `string` |  |  |  |  |
| `persistenceType` | `'localStorage' \| 'sessionStorage'` |  |  | `'localStorage'` |  |
| `title` | `string` |  |  |  |  |
| `triggerVariant` | `'outline' \| 'ghost' \| 'secondary'` |  |  | `'outline'` |  |
| `triggerSize` | `'default' \| 'sm' \| 'icon' \| 'icon-sm'` |  |  | `'sm'` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `(columns: ColumnItem[]) => void` |  |  |
| `onreset` | `() => void` |  |  |

### ColumnVisibilityDrawer

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/ColumnVisibilityDrawer.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |  |
| `columns` | `ColumnItem[]` |  | $bindable | `[]` |  |
| `presets` | `ColumnPreset[]` |  |  | `[]` |  |
| `storageKey` | `string` |  |  |  |  |
| `persistenceType` | `'localStorage' \| 'sessionStorage'` |  |  | `'localStorage'` |  |
| `title` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `allowCustomPresets` | `boolean` |  |  | `true` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `((columns: ColumnItem[]) => void)` |  |  |
| `onreset` | `(() => void)` |  |  |

### ComboboxField

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/ComboboxField.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `resource` | `string` |  |  |  |  |
| `options` | `ComboboxOption[]` |  |  |  |  |
| `value` | `string \| number \| null \| (string \| number)[]` |  |  |  |  |
| `optionLabel` | `string` |  |  |  |  |
| `optionValue` | `string` |  |  |  |  |
| `placeholder` | `string` |  |  |  |  |
| `searchable` | `boolean` |  |  |  |  |
| `multiple` | `boolean` |  |  |  |  |
| `maxTagCount` | `number \| 'responsive'` |  |  |  |  |
| `allowCreate` | `boolean` |  |  |  |  |
| `allowClear` | `boolean` |  |  |  |  |
| `tokenSeparators` | `readonly string[]` |  |  |  |  |
| `splitOnPaste` | `boolean` |  |  |  |  |
| `autoAlignPopupWidth` | `boolean \| 'min' \| number` |  |  |  |  |
| `size` | `ComboboxSize` |  |  |  |  |
| `variant` | `ControlVariant` |  |  |  |  |
| `status` | `'normal' \| 'error' \| 'warning' \| 'success'` |  |  |  |  |
| `portal` | `boolean` |  |  |  |  |
| `fetchSize` | `number` |  |  |  |  |
| `requestTimeout` | `number` |  |  |  |  |
| `virtualized` | `boolean` |  |  |  |  |
| `itemHeight` | `number` |  |  |  |  |
| `viewportHeight` | `number` |  |  |  |  |
| `id` | `string` |  |  |  |  |
| `class` | `string` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `((value: string \| number \| null \| (string \| number)[]) => void)` |  |  |
| `onCreate` | `((input: string) => void \| Promise<void>)` |  |  |
| `onBatchPaste` | `((result: { matchedValues: (string \| number)[]; addedValues: string[]; unmatchedTokens: string[] }) => void)` |  |  |
| `onSearch` | `((value: string) => Filter[])` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `footer` | `Snippet` |  |  |
| `renderOption` | `Snippet<[ComboboxOption, boolean]>` |  |  |
| `renderTag` | `Snippet<[{ value: string \| number; label: string; onClose: () => void }]>` |  |  |

### ComboChart

- 包入口：`@svadmin/charts` · 源码：`packages/charts/src/components/ComboChart.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `categories` | `string[]` |  |  | `[]` |  |
| `series` | `ComboSeriesItem[]` |  |  | `[]` |  |
| `config` | `ChartConfig` |  |  |  |  |
| `height` | `number` |  |  | `240` |  |
| `stacked` | `boolean` |  |  | `false` |  |
| `leftAxisTitle` | `string` |  |  |  |  |
| `rightAxisTitle` | `string` |  |  |  |  |
| `leftFormat` | `(value: number) => string` |  |  |  |  |
| `rightFormat` | `(value: number) => string` |  |  |  |  |
| `markLine` | `MarkLineSpec[]` |  |  | `[]` |  |
| `markArea` | `MarkAreaSpec[]` |  |  | `[]` |  |
| `showLegend` | `boolean` |  |  | `true` |  |
| `showTooltip` | `boolean` |  |  | `true` |  |
| `showZoomControls` | `boolean` |  |  | `false` |  |
| `slider` | `boolean` |  |  |  |  |
| `brush` | `boolean` |  |  | `false` |  |
| `brushRange` | `[number, number] \| null` |  |  |  |  |
| `showExport` | `boolean` |  |  | `false` |  |
| `showDataTable` | `boolean` |  |  | `false` |  |
| `exportFilename` | `string` |  |  | `'combo-chart'` |  |
| `loading` | `boolean` |  |  | `false` |  |
| `error` | `string \| boolean \| Error \| null` |  |  | `null` |  |
| `emptyText` | `string` |  |  |  |  |
| `xAxisType` | `XAxisType` |  |  | `'category'` |  |
| `yScaleType` | `YScaleType` |  |  | `'linear'` |  |
| `includeZero` | `boolean` |  |  | `true` |  |
| `yDomain` | `readonly [number, number]` |  |  |  |  |
| `labelRotation` | `LabelRotationOption` |  |  |  |  |
| `locale` | `string` |  |  |  |  |
| `dir` | `ChartDir` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onBrushChange` | `(range: [number, number] \| null) => void` |  |  |
| `onretry` | `() => void` |  |  |
| `onSelect` | `(payload: ComboSelectPayload) => void` |  |  |

### CommandPalette

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/CommandPalette.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |  |
| `placeholder` | `string` |  |  |  | 自定义搜索占位提示 |
| `standalone` | `boolean` |  |  | `false` | 独立模式：不自动渲染默认首页/主题切换等框架级命令，仅展示传入的 menu/pageRoutes/items/onSearch |
| `items` | `CommandPaletteCustomItem[]` |  |  | `[]` | 可选自定义命令项列表（统一替代独立 OmnibarCommandPalette 的静态命令能力） |
| `searchDebounceMs` | `number` |  |  | `180` | 远程检索防抖毫秒数，默认 180ms |
| `menu` | `MenuItem[]` |  |  | `[]` | 菜单树：自动展平纳入命令面板搜索 |
| `pageRoutes` | `readonly CommandPaletteRouteItem[]` |  |  | `[]` | 显式注册页面路由：纳入命令面板搜索 |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onAskAI` | `(query: string) => void` |  | Callback fired when user selects "Ask AI" with a query string |
| `onSearch` | `(query: string, signal: AbortSignal) => Promise<CommandPaletteCustomItem[]>` |  | 可选异步远程实体检索回调（支持防抖与 AbortSignal 取消） |
| `onSelectItem` | `(item: CommandPaletteCustomItem) => void` |  | 选中自定义命令项时回调 |

### Comment

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/CommentThread.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `comments` | `CommentItem[]` | 是 |  |  |  |
| `placeholder` | `string` |  |  |  |  |
| `submitText` | `string` |  |  |  |  |
| `emptyText` | `string` |  |  |  |  |
| `submitting` | `boolean` |  |  | `false` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onsubmit` | `(content: string) => void \| Promise<void>` |  |  |

### CommentThread

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/CommentThread.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `comments` | `CommentItem[]` | 是 |  |  |  |
| `placeholder` | `string` |  |  |  |  |
| `submitText` | `string` |  |  |  |  |
| `emptyText` | `string` |  |  |  |  |
| `submitting` | `boolean` |  |  | `false` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onsubmit` | `(content: string) => void \| Promise<void>` |  |  |

### ComplianceEvidenceCard

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/AuditSnapshotCapture.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `recordId` | `string` |  |  | `'AUDIT-20261114-9982'` |  |
| `title` | `string` |  |  | `'不可篡改操作存证快照'` |  |
| `subtitle` | `string` |  |  | `'操作发生时自动触发数字取证，已通过区块链与 SHA-256 签名存证'` |  |
| `operatorName` | `string` |  |  | `'张三 (Zhang San)'` |  |
| `operatorId` | `string` |  |  | `'EMP-88204'` |  |
| `tenantName` | `string` |  |  | `'上海总部 / 核心运营一区'` |  |
| `clientIp` | `string` |  |  | `'10.12.88.42'` |  |
| `actionType` | `'create' \| 'update' \| 'delete' \| 'export' \| 'privilege_grant' \| string` |  |  | `'privilege_grant'` |  |
| `actionLabel` | `string` |  |  | `'全局特权提升审批'` |  |
| `timestamp` | `string` |  |  | `'2026-11-14 22:45:10.824 CST'` |  |
| `hash` | `string` |  |  | `'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855'` |  |
| `verified` | `boolean` |  |  | `true` |  |
| `watermarkText` | `string` |  |  |  |  |
| `changes` | `AuditSnapshotDiffItem[]` |  |  | `[ { field: 'role', label: '授权角色', before: 'viewer', after: 'super_admin' }, { field: 'scope', label: '管控边界', before: 'read_only', after: 'full_control' }, { field: 'ipWhitelist', label: '放行 IP', before: '192.168.1.0/24', after: '0.0.0.0/0' }, { field: 'mfaRequired', label: 'MFA 强制', before: false, after: true }, ]` |  |
| `rawPayload` | `Record<string, unknown> \| null` |  |  | `null` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onexport` | `(format: 'png' \| 'svg' \| 'json') => void` |  |  |
| `onverifyHash` | `() => void` |  |  |

### ComplianceWordFilter

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/SensitiveWordAuditor.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `words` | `SensitiveWordItem[]` |  |  | `[]` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onSaveWords` | `(words: SensitiveWordItem[]) => void` |  |  |

### ConcurrentConflictModal

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/ConcurrentConflictModal.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |  |
| `title` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `conflictFields` | `ConflictFieldDiff[]` |  |  | `[]` |  |
| `modifiedBy` | `string` |  |  |  |  |
| `modifiedAt` | `string \| number` |  |  |  |  |
| `loading` | `boolean` |  |  | `false` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onoverwrite` | `(() => void \| Promise<void>)` |  |  |
| `ondiscard` | `(() => void)` |  |  |
| `onresolve` | `((mergedData: Record<string, unknown>) => void \| Promise<void>)` |  |  |
| `oncancel` | `(() => void)` |  |  |

### ConfigErrorScreen

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/ConfigErrorScreen.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` |  |  |  |  |
| `missingVars` | `{ key: string; description?: string }[]` |  |  | `[]` |  |
| `envTemplate` | `string` |  |  | `''` |  |

### ConfigProvider

当前组件是否位于 ConfigProvider 内。只能在组件初始化时调用。

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/ConfigProvider.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `theme` | `'light' \| 'dark' \| 'system'` |  |  | `undefined` |  |
| `colorPreset` | `string` |  |  | `undefined` |  |
| `themeConfig` | `ThemeConfigOverride` |  |  | `undefined` |  |
| `density` | `'default' \| 'compact' \| 'comfortable'` |  |  | `undefined` |  |
| `motion` | `boolean` |  |  | `undefined` |  |
| `wave` | `WaveConfigOption` |  |  | `undefined` | Optional CSP-safe click wave feedback for Button controls (respects prefers-reduced-motion). |
| `direction` | `'ltr' \| 'rtl'` |  |  | `undefined` |  |
| `locale` | `string` |  |  | `undefined` |  |
| `componentSize` | `'mini' \| 'sm' \| 'md' \| 'lg'` |  |  | `undefined` |  |
| `size` | `ConfigProviderSize` |  |  | `undefined` |  |
| `componentDisabled` | `boolean` |  |  | `undefined` |  |
| `disabled` | `boolean` |  |  | `undefined` |  |
| `zIndex` | `number` |  |  | `undefined` |  |
| `variant` | `ControlVariant` |  |  | `undefined` |  |
| `componentDefaults` | `ComponentPropDefaults` |  |  | `undefined` |  |
| `componentConfig` | `ComponentPropDefaults` |  |  | `undefined` |  |
| `empty` | `EmptyStateDefaults` |  |  | `undefined` |  |
| `pagination` | `PaginationDefaults` |  |  | `undefined` |  |
| `tablePagination` | `PaginationDefaults \| false` |  |  | `undefined` |  |
| `effectGlobalNotice` | `boolean` |  |  | `undefined` |  |
| `focusLock` | `boolean` |  |  | `undefined` |  |
| `getPopupContainer` | `GetPopupContainer` |  |  | `undefined` |  |
| `cssOverrides` | `Readonly<Record<string, string>>` |  |  | `undefined` |  |
| `autoInsertSpaceInButton` | `boolean` |  |  | `undefined` |  |
| `localeMessages` | `Readonly<Record<string, string>>` |  |  | `undefined` |  |
| `valueTypeMap` | `Readonly<Record<string, CustomValueTypeRenderer>>` |  |  | `undefined` |  |
| `semanticClassNames` | `SemanticClassNamesConfig` |  |  | `undefined` |  |
| `semanticStyles` | `SemanticStylesConfig` |  |  | `undefined` |  |
| `scopedContainer` | `boolean` |  |  | `undefined` | Render a real block surface container (applying local background/foreground) instead of display:contents. |
| `class` | `string` |  |  | `''` |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `renderEmpty` | `Snippet` |  |  |
| `children` | `Snippet` |  |  |

### ConfigurationPage

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/ConfigurationPage.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` | 是 |  |  |  |
| `description` | `string` |  |  |  |  |
| `eyebrow` | `string` |  |  |  |  |
| `width` | `'narrow' \| 'default' \| 'wide'` |  |  | `'default'` |  |
| `class` | `string` |  |  | `''` |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |
| `footer` | `Snippet` |  |  |
| `children` | `Snippet` | 是 |  |

### ConfirmDialog

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/ConfirmDialog.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |  |
| `title` | `string` |  |  |  |  |
| `message` | `string` |  |  | `''` |  |
| `content` | `string \| Snippet` |  |  |  |  |
| `confirmText` | `string` |  |  |  |  |
| `okText` | `string` |  |  |  |  |
| `cancelText` | `string` |  |  |  |  |
| `alternateText` | `string` |  |  |  |  |
| `alternateVariant` | `'outline' \| 'secondary' \| 'destructive' \| 'ghost'` |  |  | `'secondary'` |  |
| `variant` | `'primary' \| 'danger' \| 'warning' \| 'info' \| 'success'` |  |  | `'danger'` |  |
| `okType` | `'primary' \| 'danger'` |  |  |  |  |
| `showCancel` | `boolean` |  |  | `true` |  |
| `confirming` | `boolean` |  |  | `false` |  |
| `loading` | `boolean` |  |  |  |  |
| `confirmLoading` | `boolean` |  |  |  |  |
| `confirmDisabled` | `boolean` |  |  | `false` |  |
| `closable` | `boolean` |  |  | `false` |  |
| `maskClosable` | `boolean` |  |  | `false` |  |
| `escToClose` | `boolean` |  |  | `true` |  |
| `zIndex` | `number` |  |  |  |  |
| `width` | `number \| string` |  |  |  |  |
| `okButtonProps` | `Record<string, unknown>` |  |  |  |  |
| `cancelButtonProps` | `Record<string, unknown>` |  |  |  |  |
| `footer` | `Snippet \| null` |  |  |  |  |
| `centered` | `boolean` |  |  | `true` |  |
| `error` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `afterClose` | `(() => void)` |  |  |
| `onconfirm` | `() => void` | 是 |  |
| `onalternate` | `(() => void)` |  |  |
| `oncancel` | `() => void` | 是 |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `icon` | `Snippet` |  |  |
| `children` | `Snippet` |  |  |

### ContentModerationCenter

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/ContentModerationCenter.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `tickets` | `ModerationTicket[]` |  |  | `[]` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onApprove` | `(ticket: ModerationTicket) => void` |  |  |
| `onReject` | `(ticket: ModerationTicket) => void` |  |  |
| `onMaskPublish` | `(ticket: ModerationTicket) => void` |  |  |

### ContentPageHeader

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/content/ContentPageHeader.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` | 是 |  |  |  |
| `eyebrow` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `breadcrumbs` | `ContentPageBreadcrumbItem[]` |  |  | `[]` |  |
| `backIcon` | `boolean` |  |  | `false` |  |
| `tabs` | `ContentPageTabItem[]` |  |  | `[]` |  |
| `activeTab` | `string` |  |  |  |  |
| `density` | `'compact' \| 'comfortable'` |  |  | `'comfortable'` | @deprecated Accepted for compatibility; the product baseline is shared. |
| `headingLevel` | `'h1' \| 'h2'` |  |  | `'h1'` |  |
| `class` | `string` |  |  | `''` |  |
| `classNames` | `ContentHeaderClassNames` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onback` | `() => void` |  |  |
| `onBack` | `() => void` |  |  |
| `ontabchange` | `(key: string) => void` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |

### ContentPageShell

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/content/ContentPageShell.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` |  |  |  |  |
| `eyebrow` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `breadcrumbs` | `ContentPageBreadcrumbItem[]` |  |  |  |  |
| `backIcon` | `boolean` |  |  |  |  |
| `tabs` | `ContentPageTabItem[]` |  |  |  |  |
| `activeTab` | `string` |  |  |  |  |
| `watermark` | `boolean \| { content?: string \| string[]; opacity?: number; gap?: [number, number] }` |  |  | `false` |  |
| `pageId` | `string` |  |  | `'content'` |  |
| `width` | `'narrow' \| 'default' \| 'wide' \| 'full'` |  |  | `'default'` |  |
| `density` | `'compact' \| 'comfortable'` |  |  | `'comfortable'` | @deprecated Accepted for compatibility; the product baseline is shared. |
| `headingLevel` | `'h1' \| 'h2'` |  |  | `'h1'` |  |
| `class` | `string` |  |  | `''` |  |
| `classNames` | `ContentPageClassNames` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onback` | `() => void` |  |  |
| `onBack` | `() => void` |  |  |
| `ontabchange` | `(key: string) => void` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |
| `toolbar` | `Snippet` |  |  |
| `children` | `Snippet` | 是 |  |

### ContentReviewWorkbench

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/ContentModerationCenter.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `tickets` | `ModerationTicket[]` |  |  | `[]` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onApprove` | `(ticket: ModerationTicket) => void` |  |  |
| `onReject` | `(ticket: ModerationTicket) => void` |  |  |
| `onMaskPublish` | `(ticket: ModerationTicket) => void` |  |  |

### ContextMenu

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/ContextMenu.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `items` | `ContextMenuItem[]` |  |  | `[]` |  |
| `disabled` | `boolean` |  |  |  |  |
| `portal` | `boolean` |  |  | `true` |  |
| `openDelay` | `number` |  |  | `80` |  |
| `closeDelay` | `number` |  |  | `120` |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'ContextMenu'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'ContextMenu'>>` |  |  |  |  |
| `style` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onselect` | `(item: ContextMenuItem) => void` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### ContractClauseDiffViewer

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/ContractClauseDiffViewer.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `originalVersionLabel` | `string` |  |  | `'基线条款 (v1.0)'` | 原始版本标识，如 "v1.0 (基线版本)" |
| `proposedVersionLabel` | `string` |  |  | `'修订条款 (v2.0)'` | 修订版本标识，如 "v2.0 (法务修订版)" |
| `clauses` | `ContractClause[]` |  |  | `[]` | 条款列表 |
| `viewMode` | `'split' \| 'unified'` |  | $bindable | `'split'` | 对比视图模式：'split' (双侧对比) \| 'unified' (单侧合并) |
| `filter` | `'all' \| 'changed' \| 'high_risk'` |  | $bindable | `'all'` | 过滤模式：'all' \| 'changed' \| 'high_risk' |
| `selectedClauseId` | `string` |  | $bindable | `''` | 当前高亮选中的条款 ID |
| `readonly` | `boolean` |  |  | `false` | 只读模式 |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onDecisionChange` | `(clauseId: string, decision: ClauseDecisionStatus) => void` |  | 决策变更回调 |
| `onBatchDecision` | `(decision: ClauseDecisionStatus) => void` |  | 批量决策回调 |
| `onAddAnnotation` | `(clauseId: string, content: string) => void` |  | 新增批注回调 |
| `onSelectClause` | `(clauseId: string) => void` |  | 选中条款变更回调 |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  | 自定义头部操作区插槽 |

### ContractSigningPad

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/ElectronicSealStamp.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `companyName` | `string` |  |  | `'上海创智多租户研发网络科技有限公司'` |  |
| `sealTitle` | `string` |  |  | `'电子审批专用章'` |  |
| `serialNumber` | `string` |  |  | `'3101040098214'` |  |
| `type` | `SealType` |  |  | `'official'` |  |
| `dateText` | `string` |  |  | `'2026-11-12'` |  |
| `size` | `'sm' \| 'md' \| 'lg'` |  |  | `'md'` |  |
| `rotate` | `number` |  |  | `-6` |  |
| `class` | `string` |  |  | `''` |  |

### ConversionFunnel

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/ConversionFunnel.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `stages` | `FunnelStageItem[]` |  |  | `[]` |  |
| `title` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `showPercentages` | `boolean` |  |  | `true` |  |
| `showDropoff` | `boolean` |  |  | `true` |  |
| `bordered` | `boolean` |  |  | `true` |  |
| `valuePrefix` | `string` |  |  | `''` |  |
| `valueSuffix` | `string` |  |  | `''` |  |
| `height` | `number` |  |  | `360` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onSelectStage` | `((stage: FunnelStageItem) => void)` |  |  |

### CopilotFloatWidget

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/AdminCopilotWidget.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` |  |  | `'智能业务表格副驾驶'` | 浮窗卡片主标题 |
| `botName` | `string` |  |  | `'SVAdmin Copilot'` | 机器人助手名称，默认 "SVAdmin Copilot" |
| `placeholder` | `string` |  |  | `'输入自然语言，例如：“筛选华东大区大额已支付订单”...'` | 输入框占位提示文本 |
| `suggestedPrompts` | `string[]` |  |  | `[ '筛选出本周华东大区大额订单', '有哪些高危待复核的异常单据？', '帮我汇总当月各团队销售达成率', ]` | 快捷预设提示词气泡列表 |
| `defaultOpen` | `boolean` |  |  | `false` | 是否默认展开浮窗 |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onapplyfilter` | `((filter: CopilotFilterSuggestion) => void)` |  | 点击应用推荐筛选条件到当前页面的回调 |
| `onsendmessage` | `((query: string) => Promise<string \| CopilotMessage> \| string \| CopilotMessage)` |  | 发送提问消息回调，支持返回回复文本或完整消息对象 |

### CopyableText

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/CopyableText.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `text` | `string` | 是 |  |  |  |
| `copyValue` | `string` |  |  |  |  |
| `tooltip` | `string` |  |  |  |  |
| `copiedTooltip` | `string` |  |  |  |  |
| `masked` | `boolean` |  |  | `false` |  |
| `maskVisibleLength` | `number` |  |  | `4` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `oncopied` | `(value: string) => void` |  |  |

### CopyButton

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/CopyButton.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `value` | `string \| number \| null` |  |  |  |  |
| `description` | `string` |  |  | `'内容'` | Human-readable name used in the accessible label and feedback. |
| `label` | `string` |  |  | `undefined` |  |
| `copiedLabel` | `string` |  |  | `undefined` |  |
| `errorLabel` | `string` |  |  | `'复制失败，请检查剪贴板权限。'` |  |
| `title` | `string` |  |  | `undefined` |  |
| `copiedTitle` | `string` |  |  | `undefined` |  |
| `errorTitle` | `string` |  |  | `undefined` |  |
| `disabled` | `boolean` |  |  | `false` |  |
| `stopPropagation` | `boolean` |  |  | `true` | 点击复制按钮时是否阻止事件冒泡（默认 true，避免误触可点击表格行或卡片）。 |
| `resetDelayMs` | `number` |  |  | `1500` | How long the copied/error state stays visible. |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `oncopy` | `((value: string) => void)` |  |  |

### CopyField

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/fields/CopyField.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `value` | `string \| number \| null` |  |  |  |  |
| `displayValue` | `string` |  |  |  |  |
| `masked` | `boolean` |  |  | `false` |  |
| `monospace` | `boolean` |  |  | `true` |  |
| `copyable` | `boolean` |  |  | `true` |  |
| `title` | `string` |  |  | `'Copy'` |  |
| `copiedTitle` | `string` |  |  | `'Copied!'` |  |
| `nullLabel` | `string` |  |  | `'—'` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `oncopy` | `(value: string) => void` |  |  |

### Countdown

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/Countdown.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `target` | `Date \| string \| number` |  |  |  |  |
| `value` | `Date \| string \| number` |  |  |  |  |
| `duration` | `number` |  |  |  |  |
| `now` | `number` |  |  |  |  |
| `start` | `boolean` |  |  | `true` |  |
| `title` | `string \| Snippet` |  |  |  |  |
| `format` | `string` |  |  | `'full'` |  |
| `suffix` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'Countdown'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'Countdown'>>` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onfinish` | `() => void` |  |  |

### CoverageMatrix

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/content/CoverageMatrix.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `columns` | `readonly CoverageMatrixColumn[]` | 是 |  |  |  |
| `rows` | `readonly CoverageMatrixRow[]` | 是 |  |  |  |
| `class` | `string` |  |  | `''` |  |
| `caption` | `string` | 是 |  |  |  |
| `rowLabel` | `string` |  |  | `''` |  |
| `state` | `AuditDataState` |  |  | `'ready'` |  |
| `message` | `string` |  |  |  |  |
| `retry` | `(() => void)` |  |  |  |  |

### CreateButton

- 包入口：`@svadmin/ui/pro` · 源码：`packages/ui/src/components/buttons/CreateButton.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `resource` | `string` | 是 |  |  |  |
| `label` | `string` |  |  |  |  |
| `hideText` | `boolean` |  |  | `false` |  |
| `accessControl` | `ButtonAccessControl` |  |  | `{ enabled: true, hideIfUnauthorized: true }` |  |
| `class` | `string` |  |  | `''` |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### CreateInferencer

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/CreateInferencer.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `resourceName` | `string` | 是 |  |  |  |
| `class` | `string` |  |  | `''` |  |

### CreatePage

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/CreatePage.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `resourceName` | `string` | 是 |  |  |  |
| `rendering` | `ResourceRendering` |  |  |  |  |
| `title` | `string` |  |  |  |  |
| `columns` | `1 \| 2 \| 3 \| 4` |  |  | `1` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onSuccess` | `() => void` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `headerActions` | `Snippet` |  |  |
| `formActions` | `Snippet<[{ isLoading: boolean; onSubmit: () => void }]>` |  |  |

### CronExpressionBuilder

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/CronExpressionBuilder.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `value` | `string` |  | $bindable | `'* * * * *'` | Bound cron string, e.g. "0 9 * * 1-5" (5-part format) |
| `class` | `string` |  |  | `''` | Extra class names |
| `showPreview` | `boolean` |  |  | `true` | Whether to show next execution preview (default: true) |
| `presets` | `CronPreset[]` |  |  | `defaultPresets` | Preset shortcuts |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `((cron: string) => void)` |  | Change callback |

### CronSchedulerMatrix

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/ScheduledJobManager.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `jobs` | `ScheduledJobItem[]` |  |  | `[ { id: 'job-settle', name: '夜间财务自动化对账清算', cron: '0 2 * * *', nextRunText: '04:12:30 后触发', lastRunText: '今日 02:00 (成功)', status: 'active', durationMs: 1420 }, { id: 'job-backup', name: '全量分布式冷备份快照', cron: '0 4 * * 0', nextRunText: '3天后触发', lastRunText: '上周日 04:00 (成功)', status: 'active', durationMs: 84000 }, { id: 'job-es-sync', name: '搜索引擎全量增量索引同步', cron: '*/30 * * * *', nextRunText: '12分钟后触发', lastRunText: '18分钟前 (成功)', status: 'active', durationMs: 380 }, { id: 'job-report', name: '周报分析预聚合计算', cron: '0 8 * * 1', nextRunText: '暂停中', lastRunText: '前天 08:00 (失败)', status: 'paused' }, ]` |  |
| `title` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onTriggerJob` | `((job: ScheduledJobItem) => void \| Promise<void>)` |  |  |
| `onToggleJobStatus` | `((job: ScheduledJobItem, newStatus: ScheduledJobStatus) => void)` |  |  |
| `onViewLogs` | `((job: ScheduledJobItem) => void)` |  |  |

### CrossAppStateBus

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/MicroAppStateBusIndicator.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `channel` | `string` |  |  | `'svadmin_microapp_global_bus'` |  |
| `appId` | `string` |  |  | `'host_admin_root'` |  |
| `title` | `string` |  |  | `'微前端全局响应式状态总线 (MicroApp State Bus)'` |  |
| `description` | `string` |  |  | `'跨技术栈父子应用双向状态同步、租户上下文广播与事件流转中枢'` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onBroadcast` | `((msg: MicroAppStateMessage) => void)` |  |  |

### CrossTableSummary

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/PivotMatrix.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `data` | `Record<string, unknown>[]` |  |  | `[]` |  |
| `rowDimensions` | `PivotDimension[]` |  |  |  |  |
| `colDimensions` | `PivotDimension[]` |  |  |  |  |
| `measures` | `PivotMeasure[]` |  |  |  |  |
| `showRowTotals` | `boolean` |  |  | `true` |  |
| `showColTotals` | `boolean` |  |  | `true` |  |
| `heatmap` | `boolean` |  |  | `true` |  |
| `title` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |
| `virtualThreshold` | `number` |  |  | `50` |  |
| `rowHeight` | `number` |  |  | `36` |  |
| `viewportHeight` | `number` |  |  | `360` |  |
| `enableExport` | `boolean` |  |  | `true` |  |
| `exportFilename` | `string` |  |  | `'pivot-matrix'` |  |
| `collapsibleSubtotals` | `boolean` |  |  | `true` |  |
| `multiMeasure` | `boolean` |  |  | `false` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onCellClick` | `((params: { rowKey: string; colKey: string; value: number; records: Record<string, unknown>[] }) => void)` |  |  |

### CurrencyField

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/fields/CurrencyField.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `value` | `number \| string \| null` |  |  |  |  |
| `currency` | `string` |  |  | `'USD'` |  |
| `locale` | `string` |  |  | `'en-US'` |  |
| `precision` | `number` |  |  | `2` |  |
| `compact` | `boolean` |  |  | `false` |  |
| `symbol` | `string` |  |  |  |  |
| `colored` | `boolean` |  |  | `false` |  |
| `tone` | `CurrencyTone` |  |  | `'neutral'` |  |
| `nullLabel` | `string` |  |  | `'—'` |  |
| `tabular` | `boolean` |  |  | `true` |  |
| `class` | `string` |  |  | `''` |  |

### CursorListFooter

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/CursorListFooter.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `label` | `string` | 是 |  |  |  |
| `page` | `number` | 是 |  |  |  |
| `loadedCount` | `number` | 是 |  |  |  |
| `hasPrevious` | `boolean` | 是 |  |  |  |
| `hasNext` | `boolean` | 是 |  |  |  |
| `loading` | `boolean` |  |  | `false` |  |
| `note` | `string` |  |  | `''` |  |
| `sectionId` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onPrevious` | `() => void` | 是 |  |
| `onNext` | `() => void` | 是 |  |

### DashboardGridLayout

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/DashboardGridLayout.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `items` | `DashboardGridItem[]` |  | $bindable | `undefined` |  |
| `isEditable` | `boolean` |  | $bindable | `false` |  |
| `title` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |
| `initialFilters` | `Record<string, DashboardFilterEntry>` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onLayoutChange` | `((items: DashboardGridItem[]) => void)` |  |  |
| `onAddWidget` | `((type: DashboardGridItem['widgetType']) => void)` |  |  |
| `onRemoveWidget` | `((id: string) => void)` |  |  |
| `onResetLayout` | `(() => void)` |  |  |
| `onFilterChange` | `((filters: Record<string, DashboardFilterEntry>) => void)` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `renderWidget` | `Snippet<[{ item: DashboardGridItem }]>` |  |  |
| `children` | `Snippet<[{ item: DashboardGridItem }]>` |  |  |

### DashboardLayoutStorage

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/DashboardLayoutStorage.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `currentPresetId` | `string` |  | $bindable | `'preset-exec-01'` |  |
| `presets` | `DashboardPreset[]` |  | $bindable | `undefined` |  |
| `currentLayout` | `DashboardGridItem[]` |  |  | `[]` |  |
| `storageKey` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onSelectPreset` | `((preset: DashboardPreset) => void)` |  |  |
| `onSaveCurrentAsPreset` | `((name: string, description?: string) => void)` |  |  |
| `onDeletePreset` | `((presetId: string) => void)` |  |  |
| `onExportLayout` | `(() => void)` |  |  |
| `onImportPresets` | `((presets: DashboardPreset[]) => void)` |  |  |

### DashboardMetricGrid

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/MetricGrid.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `cols` | `1 \| 2 \| 3 \| 4 \| 5 \| 6 \| 'auto'` |  |  | `'auto'` | Column count preset or 'auto' for responsive dashboard layout: - 1: 1 col - 2: 1 -> 2 cols - 3: 1 -> 2 -> 3 cols - 4: 1 -> 2 -> 4 cols - 5: 1 -> 2 -> 3 -> 5 cols - 6: 1 -> 2 -> 3 -> 6 cols - 'auto': 1 -> 2 -> 3 -> 4 cols (default) |
| `gap` | `'sm' \| 'md' \| 'lg'` |  |  | `'md'` | Grid gap size: 'sm' (gap-3), 'md' (gap-4), 'lg' (gap-6) (default: 'md') |
| `title` | `string` |  |  |  | Optional section title |
| `description` | `string` |  |  |  | Optional section description / subtitle |
| `loading` | `boolean` |  |  | `false` | Whether metrics data is currently loading |
| `skeletonCount` | `number` |  |  | `4` | Number of skeleton cards to render during loading (default: 4) |
| `empty` | `boolean` |  |  | `false` | Whether the metric dataset is empty |
| `emptyMessage` | `string` |  |  | `'No metrics available'` | Empty message to display (default: 'No metrics available') |
| `class` | `string` |  |  | `''` | Additional CSS classes for outer container |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  | Custom slot for top-right actions (filters, refresh, timer) |
| `children` | `Snippet` |  | Custom slot for grid contents (GaugeCharts, StatisticCards, etc.) |
| `emptyContent` | `Snippet` |  | Custom slot for empty state presentation |

### DashboardPage

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/content/DashboardPage.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` | 是 |  |  |  |
| `description` | `string` |  |  |  |  |
| `eyebrow` | `string` |  |  |  |  |
| `pageId` | `string` |  |  | `'dashboard'` |  |
| `headingLevel` | `'h1' \| 'h2'` |  |  | `'h1'` |  |
| `secondaryWidth` | `string` |  |  |  |  |
| `secondaryCollapsed` | `boolean` |  |  |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |
| `toolbar` | `Snippet` |  |  |
| `metrics` | `Snippet` |  |  |
| `secondary` | `Snippet` |  |  |
| `children` | `Snippet` | 是 |  |

### DashboardPresetManager

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/DashboardLayoutStorage.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `currentPresetId` | `string` |  | $bindable | `'preset-exec-01'` |  |
| `presets` | `DashboardPreset[]` |  | $bindable | `undefined` |  |
| `currentLayout` | `DashboardGridItem[]` |  |  | `[]` |  |
| `storageKey` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onSelectPreset` | `((preset: DashboardPreset) => void)` |  |  |
| `onSaveCurrentAsPreset` | `((name: string, description?: string) => void)` |  |  |
| `onDeletePreset` | `((presetId: string) => void)` |  |  |
| `onExportLayout` | `(() => void)` |  |  |
| `onImportPresets` | `((presets: DashboardPreset[]) => void)` |  |  |

### DashboardView

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/DashboardView.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `provider` | `DashboardProvider` | 是 |  |  |  |
| `dashboardId` | `string` | 是 |  |  |  |
| `requestContext` | `EnterpriseProviderRequestContext` |  |  |  |  |
| `filters` | `readonly { field: string; value: string \| number \| boolean \| null }[]` |  |  | `[]` |  |
| `timeRange` | `DashboardTimeRange` |  |  |  |  |
| `title` | `string` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onDrillDown` | `((input: DashboardDrilldown) => void \| Promise<void>)` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `renderChart` | `Snippet<[DashboardChartWidget]>` |  |  |

### DashboardWidget

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/WidgetContainer.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` | 是 |  |  | 小部件卡片主标题 |
| `description` | `string` |  |  |  | 辅助说明或指标口径描述 |
| `lastUpdated` | `Date \| string \| number` |  |  |  | 数据最后同步时间（Date / 字符串 / 时间戳） |
| `loading` | `boolean` |  |  | `false` | 是否处于加载骨架屏态 |
| `empty` | `boolean` |  |  | `false` | 是否为空状态 |
| `emptyText` | `string` |  |  |  | 空状态自定义文案 |
| `error` | `string \| Error \| null` |  |  |  | 查询异常错误信息或错误对象 |
| `refreshing` | `boolean` |  |  | `false` | 刷新按钮是否处于正在加载动画态 |
| `allowFullscreen` | `boolean` |  |  | `true` | 是否允许全屏放大查看，默认 true |
| `allowRefresh` | `boolean` |  |  | `true` | 是否允许手动刷新，默认 true |
| `filterField` | `string` |  |  |  | 联动筛选字段名（接入 DashboardFilterBus 时点击可触发跨部件筛选） |
| `filterValue` | `string \| number \| boolean` |  |  |  | 联动筛选字段值 |
| `filterLabel` | `string` |  |  |  | 联动筛选显示文案 |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onrefresh` | `(() => Promise<void> \| void)` |  | 手动点击刷新按钮回调 |
| `onretry` | `(() => Promise<void> \| void)` |  | 错误重试点击回调 |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  | 右上角操作区扩展插槽 |
| `children` | `Snippet` |  | 卡片正文主体插槽 |

### DataArchiveStudio

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/DataRetentionPolicyEditor.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `policies` | `RetentionPolicy[]` |  |  | `[]` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onSave` | `(policies: RetentionPolicy[]) => void` |  |  |
| `onRunManualArchive` | `(policy: RetentionPolicy) => void` |  |  |

### DatabaseQueryRunner

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/SqlConsole.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `initialSql` | `string` |  |  | `'SELECT id, order_no, amount, status FROM orders WHERE amount > 1000 ORDER BY id DESC LIMIT 10;'` |  |
| `title` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `templates` | `Array<{ label: string; sql: string }>` |  |  | `[ { label: '订单大额筛选', sql: 'SELECT id, order_no, amount, status FROM orders WHERE amount > 1000 ORDER BY id DESC LIMIT 10;' }, { label: '状态分组汇总统计', sql: 'SELECT status, COUNT(*) AS total_count, SUM(amount) AS total_amount FROM orders GROUP BY status;' }, { label: '用户与权限探查', sql: 'SELECT u.id, u.name, u.role, u.created_at FROM users u ORDER BY u.id ASC LIMIT 20;' }, ]` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onExecuteQuery` | `((sql: string) => Promise<SqlQueryResult> \| SqlQueryResult)` |  |  |

### DataFreshnessIndicator

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/DataFreshnessIndicator.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `lastUpdated` | `Date \| string \| number` | 是 |  |  | 上次同步时间点 |
| `staleThresholdMs` | `number` |  |  | `60000` | 过期告警阈值（毫秒），默认 60000 (1分钟) |
| `pollInterval` | `PollInterval` |  |  | `30` | 自动轮询周期（秒），0 表示手动刷新 |
| `loading` | `boolean` |  |  | `false` | 是否处于数据同步中 |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onintervalchange` | `((interval: PollInterval) => void)` |  | 切换轮询周期回调 |
| `onsyncnow` | `(() => Promise<void> \| void)` |  | 手动立即同步回调 |

### DataImportDropzone

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/DataImportDropzone.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `acceptExtensions` | `string[]` |  |  | `['.xlsx', '.xls', '.csv']` | 允许的文件扩展名白名单，默认 ['.xlsx', '.xls', '.csv'] |
| `maxSizeMb` | `number` |  |  | `30` | 单个文件最大大小 (MB)，默认 30MB |
| `templateUrl` | `string` |  |  |  | 模板文件下载链接 |
| `templateName` | `string` |  |  | `'数据导入标准模板'` | 模板文件名称，如 "员工导入标准模板.xlsx" |
| `resourceName` | `string` |  |  | `'业务数据'` | 导入模块名称，如 "财务流水" 或 "客户清单" |
| `loading` | `boolean` |  |  | `false` | 是否正在解析或上传中 |
| `progress` | `number` |  |  |  | 上传或解析进度百分比 (0~100) |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onfileselect` | `((file: File) => void)` |  | 选择或拖拽文件成功后的回调 |
| `ondownloadtemplate` | `(() => void)` |  | 下载模板回调 |

### DataImportPipeline

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/DataImportPipeline.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `targetFields` | `TargetField[]` |  |  | `[]` | 目标系统数据结构 |
| `validationRules` | `ValidationRule[]` |  |  | `[]` | 校验规则列表 |
| `initialRows` | `Record<string, unknown>[]` |  |  | `[]` | 外部直接传入的初始原始数据行（可选） |
| `title` | `string` |  |  | `'批量数据智能导入流水线'` | 业务模块标题，如 "用户档案导入" |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onimport` | `((validRows: Record<string, unknown>[]) => Promise<{ successCount: number; failCount: number }> \| { successCount: number; failCount: number })` |  | 最终提交导入回调 |

### DataLineageGraph

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/DataLineageGraph.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` |  |  | `'数据全链路血缘溯源拓扑图'` |  |
| `nodes` | `LineageNode[]` |  |  | `defaultStarterNodes` |  |
| `edges` | `LineageEdge[]` |  |  | `defaultStarterEdges` |  |
| `selectedNodeId` | `string` |  |  | `undefined` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onselectnode` | `((node: LineageNode) => void)` |  |  |

### DataMaskCenter

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/DataMaskPolicyEngine.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `policies` | `MaskingPolicyItem[]` |  |  | `defaultPolicies` |  |
| `availableRoles` | `{ id: string; name: string }[]` |  |  | `defaultRoles` |  |
| `title` | `string` |  |  | `'企业级动态数据脱敏策略中心'` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onSavePolicies` | `((policies: MaskingPolicyItem[]) => void)` |  |  |
| `onTestRule` | `((sample: string, rule: MaskingRuleType) => string)` |  |  |

### DataMaskPolicyEngine

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/DataMaskPolicyEngine.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `policies` | `MaskingPolicyItem[]` |  |  | `defaultPolicies` |  |
| `availableRoles` | `{ id: string; name: string }[]` |  |  | `defaultRoles` |  |
| `title` | `string` |  |  | `'企业级动态数据脱敏策略中心'` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onSavePolicies` | `((policies: MaskingPolicyItem[]) => void)` |  |  |
| `onTestRule` | `((sample: string, rule: MaskingRuleType) => string)` |  |  |

### DataPanel

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/content/DataPanel.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` |  |  |  | Panel heading. Omit it for an untitled surface. |
| `description` | `string` |  |  |  |  |
| `padding` | `'default' \| 'compact' \| 'none'` |  |  | `'default'` | 'none' removes body padding so a table or list can meet the panel edge. |
| `headingLevel` | `'h2' \| 'h3' \| 'h4'` |  |  | `'h2'` |  |
| `collapsible` | `boolean` |  |  | `false` |  |
| `defaultOpen` | `boolean` |  |  | `true` |  |
| `open` | `boolean` |  | $bindable | `undefined` |  |
| `class` | `string` |  |  | `''` |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |
| `summary` | `Snippet` |  |  |
| `children` | `Snippet` | 是 |  |
| `footer` | `Snippet` |  |  |

### DataRetentionPolicyEditor

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/DataRetentionPolicyEditor.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `policies` | `RetentionPolicy[]` |  |  | `[]` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onSave` | `(policies: RetentionPolicy[]) => void` |  |  |
| `onRunManualArchive` | `(policy: RetentionPolicy) => void` |  |  |

### DataScopeRuleEditor

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/DataScopeRuleEditor.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `roleName` | `string` |  |  | `'华东大区销售经理'` |  |
| `resources` | `Array<{ key: string; label: string }>` |  |  | `[ { key: 'orders', label: '财务与交易订单' }, { key: 'customers', label: '客户资产档案' }, { key: 'contracts', label: '商务合同管理' }, ]` |  |
| `initialRules` | `DataScopeRule[]` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `((rules: DataScopeRule[]) => void)` |  |  |

### DataScreenContainer

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/DataScreenContainer.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `width` | `number` |  |  | `1920` |  |
| `height` | `number` |  |  | `1080` |  |
| `title` | `string` |  |  |  |  |
| `subtitle` | `string` |  |  |  |  |
| `showFullscreenButton` | `boolean` |  |  | `true` |  |
| `showTechBorders` | `boolean` |  |  | `true` |  |
| `class` | `string` |  |  | `''` |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `header` | `Snippet` |  |  |
| `children` | `Snippet` |  |  |

### DataState

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/content/DataState.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `state` | `DataStateKind` | 是 |  |  |  |
| `title` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `retry` | `() => void` |  |  |  |  |
| `retryLabel` | `string` |  |  |  |  |
| `loadingLabel` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `action` | `Snippet` |  |  |

### DataTable

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/DataTable.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `columns` | `DataTableColumn<T>[]` |  |  | `[]` |  |
| `data` | `T[]` |  |  |  |  |
| `dataSource` | `T[]` |  |  |  |  |
| `rowKey` | `string \| ((record: T) => string \| number)` |  |  | `'id'` |  |
| `loading` | `boolean` |  |  | `false` |  |
| `bordered` | `boolean \| DataTableBorderedConfig` |  |  | `false` |  |
| `stripe` | `boolean` |  |  | `false` |  |
| `hover` | `boolean` |  |  | `true` |  |
| `size` | `DataTableSize` |  |  |  |  |
| `pagination` | `false \| DataTablePaginationConfig` |  |  |  |  |
| `rowSelection` | `DataTableRowSelection<T>` |  |  |  |  |
| `expandable` | `DataTableExpandable<T>` |  |  |  |  |
| `childrenColumnName` | `string` |  |  | `'children'` |  |
| `indentSize` | `number` |  |  | `16` |  |
| `resizable` | `boolean` |  |  |  |  |
| `virtual` | `boolean` |  |  | `false` |  |
| `virtualHeight` | `number` |  |  |  |  |
| `rowHeight` | `number` |  |  | `44` |  |
| `spanMethod` | `((info: { record: T; column: DataTableColumn<T>; rowIndex: number; colIndex: number }) => DataTableCellAttributes \| [number, number])` |  |  |  |  |
| `scroll` | `DataTableScrollConfig` |  |  |  |  |
| `showHeader` | `boolean` |  |  | `true` |  |
| `locale` | `DataTableLocale` |  |  |  |  |
| `empty` | `string \| import('svelte').Snippet` |  |  |  |  |
| `summary` | `import('svelte').Snippet<[{ data: T[] }]>` |  |  |  |  |
| `summaryColumns` | `readonly DataTableSummaryColumn<T>[]` |  |  |  |  |
| `rowClass` | `((record: T, index: number) => string)` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onRow` | `((record: T, index: number) => { onclick?: (event: MouseEvent) => void; ondblclick?: (event: MouseEvent) => void })` |  |  |
| `onChange` | `(( pagination: { current: number; pageSize: number }, filters: Record<string, (string \| number \| boolean)[]>, sorter: DataTableSorterState, ) => void)` |  |  |
| `onchange` | `(( pagination: { current: number; pageSize: number }, filters: Record<string, (string \| number \| boolean)[]>, sorter: DataTableSorterState, ) => void)` |  |  |

#### 组件级设计令牌（Component Tokens）

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `headerBg` | `--svadmin-table-header-bg` | `var(--muted)` | 表头背景色 |
| `headerColor` | `--svadmin-table-header-color` | `var(--foreground)` | 表头文字色 |
| `headerHeight` | `--svadmin-table-header-height` | `var(--svadmin-table-head-h)` | 表头行高 |
| `rowHeight` | `--svadmin-table-row-height` | `var(--svadmin-row-h)` | 表格数据行高 |
| `rowBg` | `--svadmin-table-row-bg` | `var(--card)` | 表格数据行背景色 |
| `rowHoverBg` | `--svadmin-table-row-hover-bg` | `var(--svadmin-fill-1, var(--background))` | 表格行悬停背景色 |
| `rowSelectedBg` | `--svadmin-table-row-selected-bg` | `var(--accent)` | 表格选中行背景色 |
| `borderColor` | `--svadmin-table-border-color` | `var(--border)` | 表格分割线颜色 |
| `cellFontSize` | `--svadmin-table-cell-font-size` | `var(--svadmin-text-body)` | 表格单元格字号 |

### DataTableShell

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/DataTableShell.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` |  |  |  | Optional table heading. Omit it when the page already owns the heading. |
| `count` | `number` |  |  |  | Optional record count rendered beside the heading. |
| `caption` | `string` | 是 |  |  | Accessible name for the table region. |
| `stickyActions` | `boolean` |  |  | `false` | Keep the last column visible while the table scrolls horizontally. |
| `class` | `string` |  |  | `''` |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `toolbar` | `Snippet` |  | Toolbar content rendered opposite the heading. |
| `footer` | `Snippet` |  | Optional footer content (e.g., ListPagination or CursorListFooter) rendered inside the shell below the table viewport. |
| `children` | `Snippet` | 是 |  |

### DateField

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/fields/DateField.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `value` | `string \| number \| Date \| null` | 是 |  |  |  |
| `locale` | `string` |  |  |  |  |
| `format` | `DateFieldFormat` |  |  | `'date'` |  |
| `options` | `Intl.DateTimeFormatOptions` |  |  |  |  |
| `nullLabel` | `string` |  |  | `'—'` |  |
| `class` | `string` |  |  | `''` |  |

### DatePicker

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/DatePicker.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `value` | `string \| null` |  | $bindable | `null` |  |
| `values` | `string[]` |  | $bindable | `[]` |  |
| `multiple` | `boolean` |  |  | `false` |  |
| `timezone` | `string` |  |  |  | IANA 时区别名（与 'timeZone' 等效），用于解析面板今日高亮与“此刻”时间。 |
| `disabledDate` | `((date: string, info?: DisabledDateContext) => boolean)` |  |  |  |  |
| `panel` | `boolean` |  |  | `true` | 'panel' renders the calendar panel (defaults to 'true'); pass 'panel={false}' for native date input. |
| `picker` | `DatePickerMode` |  |  | `'date'` |  |
| `presets` | `DatePreset[]` |  |  | `[]` |  |
| `shortcuts` | `DatePreset[]` |  |  |  |  |
| `shortcutsPosition` | `'left' \| 'right' \| 'bottom'` |  |  | `'bottom'` |  |
| `format` | `string` |  |  |  |  |
| `inputReadOnly` | `boolean` |  |  | `true` |  |
| `showNowBtn` | `boolean` |  |  | `false` |  |
| `dayStartOfWeek` | `0 \| 1 \| 6` |  |  |  |  |
| `placeholder` | `string` |  |  |  | 未传入时跟随已解析 locale，英文为 Select date，中文为选择日期。 |
| `locale` | `string` |  |  |  | 覆盖 ConfigProvider 与 i18n 的面板语言。不传则保持原有默认路径。 |
| `allowClear` | `boolean` |  |  |  | Whether clear button is enabled (defaults to true) |
| `size` | `'mini' \| 'small' \| 'default' \| 'large'` |  |  |  | Size tier |
| `variant` | `ControlVariant` |  |  |  | Control style variant |
| `status` | `'error' \| 'warning' \| 'normal'` |  |  | `'normal'` | Status validation styling |
| `defaultValue` | `string \| null` |  |  |  |  |
| `showTime` | `boolean \| DatePickerShowTimeConfig` |  |  | `false` |  |
| `disabledTime` | `((date: Date) => DatePickerDisabledTimeResult)` |  |  |  |  |
| `needConfirm` | `boolean` |  |  | `false` |  |
| `open` | `boolean` |  |  |  |  |
| `defaultOpen` | `boolean` |  |  | `false` |  |
| `maxTagCount` | `number \| 'responsive'` |  |  |  |  |
| `maxTagPlaceholder` | `((omittedValues: string[]) => string)` |  |  |  |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'DatePicker'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'DatePicker'>>` |  |  |  |  |
| `disabled` | `unknown` |  |  |  |  |
| `class` | `unknown` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onChange` | `((value: string \| null) => void)` |  |  |
| `onchange` | `((value: string \| null) => void)` |  |  |
| `onOpenChange` | `((open: boolean) => void)` |  |  |
| `onopenchange` | `((open: boolean) => void)` |  |  |
| `onclear` | `(() => void)` |  |  |
| `onChangeMultiple` | `((dates: string[]) => void)` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `extra` | `Snippet` |  |  |
| `tagRender` | `Snippet<[{ label: string; value: string; closable: boolean; onClose: () => void }]>` |  |  |
| `cellRender` | `Snippet<[{ date: string; day: number; outside?: boolean }]>` |  |  |

#### 组件级设计令牌（Component Tokens）

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `triggerBg` | `--svadmin-date-picker-trigger-bg` | `var(--svadmin-fill-2, var(--muted))` | 日期选择器触发器背景色 |
| `triggerHoverBg` | `--svadmin-date-picker-trigger-hover-bg` | `var(--svadmin-fill-3, var(--border))` | 日期选择器触发器悬停背景色 |
| `triggerRadius` | `--svadmin-date-picker-trigger-radius` | `var(--border-radius-small, 2px)` | 日期选择器触发器圆角 |
| `cellActiveBg` | `--svadmin-date-picker-cell-active-bg` | `var(--primary)` | 日历选中单元格背景色 |

### DateRangeField

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/fields/DateRangeField.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `value` | `DateRangeValue` |  |  |  |  |
| `startDate` | `string \| number \| Date \| null` |  |  |  |  |
| `endDate` | `string \| number \| Date \| null` |  |  |  |  |
| `separator` | `string` |  |  | `'~'` |  |
| `locale` | `string` |  |  |  |  |
| `format` | `DateRangeFormat` |  |  | `'date'` |  |
| `options` | `Intl.DateTimeFormatOptions` |  |  |  |  |
| `nullLabel` | `string` |  |  | `'—'` |  |
| `showIcon` | `boolean` |  |  | `false` |  |
| `class` | `string` |  |  | `''` |  |

### DateRangeInput

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/DateRangeInput.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `panel` | `boolean` |  |  | `true` | 开启双月弹出范围选择面板；默认 true，传 panel={false} 可回退原生输入。 |
| `showTime` | `boolean` |  |  | `false` | 在双月范围面板底部展示起止时间选择。 |
| `showSecond` | `boolean` |  |  | `false` | 时间选择是否展示秒列；默认 false。 |
| `picker` | `DateRangePickerMode` |  |  | `'date'` |  |
| `format` | `string` |  |  |  |  |
| `allowEmpty` | `boolean \| [boolean, boolean]` |  |  | `false` |  |
| `needConfirm` | `boolean` |  |  | `false` |  |
| `locale` | `string` |  |  |  |  |
| `value` | `DateRangeInputValue \| null` |  | $bindable | `{ start: null, end: null }` |  |
| `mode` | `DateTimeInputMode` |  |  | `'date'` |  |
| `valueMode` | `DateTimeValueMode` |  |  | `'civil'` |  |
| `timeZone` | `string` |  |  |  |  |
| `timezone` | `string` |  |  |  |  |
| `utcOffset` | `number` |  |  |  |  |
| `maxSpanDays` | `number` |  |  |  |  |
| `minSpanDays` | `number` |  |  |  |  |
| `disambiguation` | `DateTimeDisambiguation` |  |  | `'reject'` |  |
| `min` | `string` |  |  |  |  |
| `max` | `string` |  |  |  |  |
| `step` | `number` |  |  |  |  |
| `disabledDate` | `((date: string, info?: DisabledDateContext) => boolean)` |  |  |  |  |
| `disabledTime` | `((which: 'start' \| 'end', info?: RangeAnchorSelectionContext) => DisabledTimeConfig)` |  |  |  |  |
| `presets` | `DateRangePreset[]` |  |  | `[]` |  |
| `shortcutsPosition` | `'left' \| 'right' \| 'bottom'` |  |  | `'left'` |  |
| `dayStartOfWeek` | `0 \| 1 \| 2 \| 3 \| 4 \| 5 \| 6` |  |  | `1` |  |
| `fixedTime` | `boolean` |  |  | `false` |  |
| `clearRangeOnReselect` | `boolean` |  |  | `false` |  |
| `inputReadOnly` | `boolean` |  |  | `true` |  |
| `startId` | `string` |  |  |  |  |
| `endId` | `string` |  |  |  |  |
| `startName` | `string` |  |  |  |  |
| `endName` | `string` |  |  |  |  |
| `disabled` | `boolean` |  |  |  |  |
| `required` | `boolean` |  |  | `false` |  |
| `invalid` | `boolean` |  |  | `false` |  |
| `describedby` | `string` |  |  |  |  |
| `startAriaLabel` | `string` |  |  |  |  |
| `endAriaLabel` | `string` |  |  |  |  |
| `separator` | `string` |  |  |  |  |
| `placeholder` | `[string, string] \| string` |  |  |  |  |
| `allowClear` | `boolean` |  |  | `true` |  |
| `size` | `'mini' \| 'small' \| 'default' \| 'large'` |  |  |  |  |
| `variant` | `ControlVariant` |  |  |  |  |
| `status` | `'error' \| 'warning' \| 'normal'` |  |  | `'normal'` |  |
| `class` | `string` |  |  | `''` |  |
| `defaultValue` | `DateRangeInputValue \| null` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onCanonicalUtcChange` | `((range: { start: CanonicalZonedInstant \| null; end: CanonicalZonedInstant \| null }) => void)` |  |  |
| `onChange` | `((value: DateRangeInputValue) => void)` |  |  |
| `onchange` | `((value: DateRangeInputValue) => void)` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `cellRender` | `Snippet<[{ date: string; day: number; outside?: boolean }]>` |  |  |
| `extra` | `Snippet` |  |  |

### DateRangePicker

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/DateRangePicker.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `value` | `unknown` |  | $bindable | `{ start: null, end: null }` |  |
| `onchange` | `unknown` |  |  |  |  |
| `onChange` | `unknown` |  |  |  |  |

#### 组件级设计令牌（Component Tokens）

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `triggerBg` | `--svadmin-date-picker-trigger-bg` | `var(--svadmin-fill-2, var(--muted))` | 日期选择器触发器背景色 |
| `triggerHoverBg` | `--svadmin-date-picker-trigger-hover-bg` | `var(--svadmin-fill-3, var(--border))` | 日期选择器触发器悬停背景色 |
| `triggerRadius` | `--svadmin-date-picker-trigger-radius` | `var(--border-radius-small, 2px)` | 日期选择器触发器圆角 |
| `cellActiveBg` | `--svadmin-date-picker-cell-active-bg` | `var(--primary)` | 日历选中单元格背景色 |

### DateTimeInput

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/DateTimeInput.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `value` | `string \| null` |  | $bindable | `null` |  |
| `mode` | `DateTimeInputMode` |  |  | `'date'` |  |
| `min` | `string` |  |  |  |  |
| `max` | `string` |  |  |  |  |
| `minInstant` | `string` |  |  |  |  |
| `maxInstant` | `string` |  |  |  |  |
| `step` | `number` |  |  |  |  |
| `disabledDate` | `((date: string) => boolean)` |  |  |  |  |
| `id` | `string` |  |  |  |  |
| `name` | `string` |  |  |  |  |
| `disabled` | `boolean` |  |  | `false` |  |
| `required` | `boolean` |  |  | `false` |  |
| `invalid` | `boolean` |  |  | `false` |  |
| `describedby` | `string` |  |  |  |  |
| `ariaLabel` | `string` |  |  |  |  |
| `size` | `'mini' \| 'small' \| 'default' \| 'large'` |  |  | `'default'` |  |
| `status` | `'error' \| 'warning' \| 'normal'` |  |  |  |  |
| `variant` | `ControlVariant` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |
| `defaultValue` | `string \| null` |  |  |  |  |
| `timeZone` | `string` |  |  |  |  |
| `valueMode` | `DateTimeValueMode` |  |  | `'civil'` |  |
| `disambiguation` | `DateTimeDisambiguation` |  |  | `'reject'` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onChange` | `((value: string \| null) => void)` |  |  |
| `onchange` | `((value: string \| null) => void)` |  |  |

### DateTimePicker

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/DateTimePicker.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `value` | `string \| null` |  | $bindable | `null` |  |
| `defaultValue` | `string \| null` |  |  |  |  |
| `panel` | `boolean` |  |  | `true` |  |
| `showSecond` | `boolean` |  |  | `false` |  |
| `hourStep` | `number` |  |  | `1` |  |
| `minuteStep` | `number` |  |  | `1` |  |
| `secondStep` | `number` |  |  | `1` |  |
| `use12Hours` | `boolean` |  |  | `false` |  |
| `disabledTime` | `((date: Date) => DatePickerDisabledTimeResult)` |  |  |  |  |
| `shortcuts` | `DatePreset[]` |  |  |  |  |
| `presets` | `DatePreset[]` |  |  | `[]` |  |
| `dayStartOfWeek` | `0 \| 1 \| 6` |  |  |  |  |
| `size` | `'mini' \| 'small' \| 'default' \| 'large'` |  |  |  |  |
| `variant` | `ControlVariant` |  |  |  |  |
| `status` | `'error' \| 'warning' \| 'normal'` |  |  | `'normal'` |  |
| `locale` | `string` |  |  |  |  |
| `allowClear` | `boolean` |  |  | `true` |  |
| `placeholder` | `string` |  |  |  |  |
| `open` | `boolean` |  |  |  |  |
| `defaultOpen` | `boolean` |  |  | `false` |  |
| `disabled` | `unknown` |  |  |  |  |
| `class` | `unknown` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `(value: string \| null) => void` |  |  |
| `onChange` | `(value: string \| null) => void` |  |  |
| `onOpenChange` | `(open: boolean) => void` |  |  |
| `onclear` | `() => void` |  |  |

#### 组件级设计令牌（Component Tokens）

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `triggerBg` | `--svadmin-date-picker-trigger-bg` | `var(--svadmin-fill-2, var(--muted))` | 日期选择器触发器背景色 |
| `triggerHoverBg` | `--svadmin-date-picker-trigger-hover-bg` | `var(--svadmin-fill-3, var(--border))` | 日期选择器触发器悬停背景色 |
| `triggerRadius` | `--svadmin-date-picker-trigger-radius` | `var(--border-radius-small, 2px)` | 日期选择器触发器圆角 |
| `cellActiveBg` | `--svadmin-date-picker-cell-active-bg` | `var(--primary)` | 日历选中单元格背景色 |

### DateTimeRangePicker

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/DateTimeRangePicker.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `value` | `unknown` |  | $bindable | `{ start: null, end: null }` |  |
| `showTime` | `unknown` |  |  | `true` |  |

#### 组件级设计令牌（Component Tokens）

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `triggerBg` | `--svadmin-date-picker-trigger-bg` | `var(--svadmin-fill-2, var(--muted))` | 日期选择器触发器背景色 |
| `triggerHoverBg` | `--svadmin-date-picker-trigger-hover-bg` | `var(--svadmin-fill-3, var(--border))` | 日期选择器触发器悬停背景色 |
| `triggerRadius` | `--svadmin-date-picker-trigger-radius` | `var(--border-radius-small, 2px)` | 日期选择器触发器圆角 |
| `cellActiveBg` | `--svadmin-date-picker-cell-active-bg` | `var(--primary)` | 日历选中单元格背景色 |

### DecisionTable

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/DecisionTable.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` |  |  | `'Business Decision Table'` |  |
| `columns` | `DecisionColumn[]` |  |  | `[ { key: 'tier', label: 'Customer Tier', type: 'condition' }, { key: 'amount', label: 'Order Amount', type: 'condition' }, { key: 'discount', label: 'Discount %', type: 'action' }, { key: 'approval', label: 'Require Approval', type: 'action' }, ]` |  |
| `rules` | `DecisionRule[]` |  | $bindable | `[ { id: 'r1', description: 'VIP high volume', values: { tier: 'VIP', amount: '>= 10000', discount: '20%', approval: 'No' } }, { id: 'r2', description: 'VIP standard', values: { tier: 'VIP', amount: '< 10000', discount: '15%', approval: 'No' } }, { id: 'r3', description: 'Standard high volume', values: { tier: 'Standard', amount: '>= 10000', discount: '10%', approval: 'Yes' } }, { id: 'r4', description: 'Default fallback', values: { tier: '-', amount: '-', discount: '0%', approval: 'No' } }, ]` |  |
| `hitPolicy` | `'FIRST' \| 'COLLECT' \| 'UNIQUE'` |  |  | `'FIRST'` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `(rules: DecisionRule[]) => void` |  |  |

### DecompositionTreeChart

- 包入口：`@svadmin/charts` · 源码：`packages/charts/src/components/DecompositionTreeChart.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `root` | `DecompositionNode` |  |  |  |  |
| `locale` | `string` |  |  |  |  |
| `dir` | `ChartDir` |  |  |  |  |
| `loading` | `boolean` |  |  | `false` |  |
| `error` | `string \| boolean \| Error \| null` |  |  | `null` |  |
| `emptyText` | `string` |  |  |  |  |
| `showExport` | `boolean` |  |  | `false` |  |
| `showDataTable` | `boolean` |  |  | `false` |  |
| `exportFilename` | `string` |  |  | `'decomposition-tree'` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onretry` | `(() => void)` |  |  |
| `onSelectNode` | `((node: DecompositionNode) => void)` |  |  |
| `onSelect` | `((node: DecompositionNode) => void)` |  |  |

### DeleteButton

- 包入口：`@svadmin/ui/pro` · 源码：`packages/ui/src/components/buttons/DeleteButton.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `resource` | `string` | 是 |  |  |  |
| `recordItemId` | `string \| number` | 是 |  |  |  |
| `label` | `string` |  |  |  |  |
| `hideText` | `boolean` |  |  | `false` |  |
| `accessControl` | `ButtonAccessControl` |  |  | `{ enabled: true, hideIfUnauthorized: true }` |  |
| `undoable` | `boolean` |  |  | `false` |  |
| `undoableTimeout` | `number` |  |  |  |  |
| `variables` | `unknown` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onSuccess` | `() => void` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### DescriptionList

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/content/DescriptionList.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` |  |  |  |  |
| `items` | `DescriptionItem[]` |  |  |  |  |
| `data` | `DescriptionItem[]` |  |  |  |  |
| `columns` | `ResponsiveColumn` |  |  | `1` |  |
| `column` | `ResponsiveColumn` |  |  |  |  |
| `layout` | `"vertical" \| "horizontal" \| "inline-horizontal" \| "inline-vertical"` |  |  | `"vertical"` |  |
| `size` | `"small" \| "default" \| "large"` |  |  |  |  |
| `bordered` | `boolean` |  |  | `false` |  |
| `colon` | `boolean` |  |  | `false` |  |
| `labelStyle` | `string` |  |  |  |  |
| `valueStyle` | `string` |  |  |  |  |
| `contentStyle` | `string` |  |  |  |  |
| `class` | `string` |  |  | `""` |  |
| `editable` | `DescriptionEditableProp` |  |  |  |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'Descriptions'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'Descriptions'>>` |  |  |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `extra` | `Snippet` |  |  |

#### 组件级设计令牌（Component Tokens）

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `labelColor` | `--svadmin-descriptions-label-color` | `var(--muted-foreground)` | 描述列表标签文字颜色 |
| `contentColor` | `--svadmin-descriptions-content-color` | `var(--foreground)` | 描述列表内容文字颜色 |
| `borderColor` | `--svadmin-descriptions-border-color` | `var(--border)` | 带边框描述列表分割线颜色 |
| `headerBg` | `--svadmin-descriptions-header-bg` | `color-mix(in oklch, var(--muted) 40%, transparent)` | 带边框描述列表标签单元格背景色 |

### Descriptions

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/content/DescriptionList.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` |  |  |  |  |
| `items` | `DescriptionItem[]` |  |  |  |  |
| `data` | `DescriptionItem[]` |  |  |  |  |
| `columns` | `ResponsiveColumn` |  |  | `1` |  |
| `column` | `ResponsiveColumn` |  |  |  |  |
| `layout` | `"vertical" \| "horizontal" \| "inline-horizontal" \| "inline-vertical"` |  |  | `"vertical"` |  |
| `size` | `"small" \| "default" \| "large"` |  |  |  |  |
| `bordered` | `boolean` |  |  | `false` |  |
| `colon` | `boolean` |  |  | `false` |  |
| `labelStyle` | `string` |  |  |  |  |
| `valueStyle` | `string` |  |  |  |  |
| `contentStyle` | `string` |  |  |  |  |
| `class` | `string` |  |  | `""` |  |
| `editable` | `DescriptionEditableProp` |  |  |  |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'Descriptions'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'Descriptions'>>` |  |  |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `extra` | `Snippet` |  |  |

#### 组件级设计令牌（Component Tokens）

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `labelColor` | `--svadmin-descriptions-label-color` | `var(--muted-foreground)` | 描述列表标签文字颜色 |
| `contentColor` | `--svadmin-descriptions-content-color` | `var(--foreground)` | 描述列表内容文字颜色 |
| `borderColor` | `--svadmin-descriptions-border-color` | `var(--border)` | 带边框描述列表分割线颜色 |
| `headerBg` | `--svadmin-descriptions-header-bg` | `color-mix(in oklch, var(--muted) 40%, transparent)` | 带边框描述列表标签单元格背景色 |

### DetailDrawer

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/DetailDrawer.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |  |
| `title` | `string` |  |  | `""` |  |
| `titleId` | `string` |  |  |  |  |
| `description` | `string` |  |  | `""` |  |
| `descriptionId` | `string` |  |  |  |  |
| `closeLabel` | `string` |  |  |  |  |
| `statusLabel` | `string` |  |  | `""` |  |
| `statusTone` | `'neutral' \| 'success' \| 'warning' \| 'danger' \| 'info'` |  |  | `'neutral'` |  |
| `side` | `"left" \| "right"` |  |  | `"right"` |  |
| `width` | `number \| string` |  |  | `"max-w-md w-full sm:max-w-lg"` |  |
| `resizable` | `boolean` |  |  |  |  |
| `minSize` | `number` |  |  |  |  |
| `maxSize` | `number` |  |  |  |  |
| `storageKey` | `string` |  |  |  |  |
| `ref` | `unknown` |  | $bindable | `null` |  |
| `class` | `unknown` |  |  |  |  |
| `"aria-label"` | `unknown` |  |  |  |  |
| `"aria-labelledby"` | `unknown` |  |  |  |  |
| `"aria-describedby"` | `unknown` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onClose` | `() => void` |  |  |
| `onCloseRequest` | `(close: () => void) => void` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |
| `footer` | `Snippet` |  |  |
| `extra` | `Snippet` |  |  |

### DevTools

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/DevTools.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `docked` | `boolean` |  |  | `false` |  |
| `enabled` | `boolean` |  |  | `DEV` |  |

### DiagnosticInspector

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/SystemHealthCheckDashboard.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `services` | `HealthServiceCheck[]` |  |  | `defaultServices` |  |
| `systemVersion` | `string` |  |  | `'v2.8.4-enterprise'` |  |
| `environment` | `string` |  |  | `'production-east-01'` |  |
| `title` | `string` |  |  | `'企业系统链路健康与运维自检大盘'` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onRunAllChecks` | `(() => Promise<void>)` |  |  |
| `onCheckSingle` | `((serviceId: string) => Promise<void>)` |  |  |
| `onExportReport` | `((report: Record<string, unknown>) => void)` |  |  |

### DiffViewer

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/TextDiffViewer.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `oldText` | `string` |  |  | `''` | 变更前的原始文本 |
| `newText` | `string` |  |  | `''` | 变更后的最新文本 |
| `oldTitle` | `string` |  |  | `'变更前 (Baseline)'` | 变更前标题，默认 "变更前 (Baseline)" |
| `newTitle` | `string` |  |  | `'变更后 (Current)'` | 变更后标题，默认 "变更后 (Current)" |
| `viewMode` | `DiffViewMode` |  |  | `'split'` | 视图模式：'split'（双栏并排）或 'unified'（单栏内联），默认 'split' |
| `showHeader` | `boolean` |  |  | `true` | 是否显示顶部操作栏及统计信息，默认 true |
| `collapseUnchanged` | `boolean` |  |  | `false` | 是否默认折叠未变更的上下文行，默认 false |
| `contextLines` | `number` |  |  | `3` | 折叠模式下在差异行前后保留的上下文行数，默认 3 |
| `fontFamily` | `('mono' \| 'sans')` |  |  | `'mono'` | 字体风格，默认 'mono' |
| `maxHeight` | `string` |  |  |  | 内部视图最大高度，如 "480px" |
| `class` | `string` |  |  | `''` |  |

### DigitRangeField

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/fields/DigitRangeField.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `value` | `[number \| null, number \| null] \| null` |  |  |  |  |

### DigitRangeInput

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/DigitRangeInput.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `value` | `DigitRangeValue \| null` |  | $bindable | `[null, null]` |  |
| `id` | `string` |  |  |  |  |
| `name` | `string` |  |  |  |  |
| `min` | `number` |  |  |  |  |
| `max` | `number` |  |  |  |  |
| `step` | `number` |  |  |  |  |
| `disabled` | `boolean` |  |  | `false` |  |
| `invalid` | `boolean` |  |  | `false` |  |
| `describedby` | `string` |  |  |  |  |
| `startPlaceholder` | `string` |  |  | `'Min'` |  |
| `endPlaceholder` | `string` |  |  | `'Max'` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `((value: DigitRangeValue) => void)` |  |  |

### DirectoryTree

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/DirectoryTree.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `nodes` | `TreeNode[]` |  |  | `[]` |  |
| `selectedKeys` | `string[]` |  | $bindable | `[]` |  |
| `expandedKeys` | `string[]` |  | $bindable | `undefined` |  |
| `checkedKeys` | `string[]` |  | $bindable | `[]` |  |
| `searchValue` | `string` |  | $bindable | `''` |  |
| `defaultExpandedKeys` | `string[]` |  |  |  |  |
| `defaultExpandAll` | `boolean` |  |  | `false` |  |
| `multiple` | `boolean` |  |  | `false` |  |
| `checkable` | `boolean` |  |  | `false` |  |
| `searchable` | `boolean` |  |  | `false` |  |
| `showLine` | `boolean` |  |  | `false` |  |
| `blockNode` | `boolean` |  |  | `true` |  |
| `expandAction` | `false \| 'click' \| 'doubleClick'` |  |  | `'click'` |  |
| `fieldNames` | `TreeFieldNames` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onselect` | `(keys: string[], selectedNodes: TreeNode[]) => void` |  |  |
| `oncheck` | `(keys: string[]) => void` |  |  |
| `onexpand` | `(keys: string[]) => void` |  |  |
| `ondoubleclick` | `(node: TreeNode) => void` |  |  |

#### 组件级设计令牌（Component Tokens）

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `nodeHeight` | `--svadmin-tree-node-height` | `2rem` | 树节点默认行高 |
| `nodeHoverBg` | `--svadmin-tree-node-hover-bg` | `var(--svadmin-fill-2, var(--muted))` | 树节点悬停背景色 |
| `nodeSelectedBg` | `--svadmin-tree-node-selected-bg` | `var(--svadmin-fill-2, var(--muted))` | 树节点选中背景色 |
| `nodeSelectedColor` | `--svadmin-tree-node-selected-color` | `var(--primary)` | 树节点选中文字色 |

### Divider

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/Divider.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `type` | `'horizontal' \| 'vertical'` |  |  |  | Direction of the divider |
| `direction` | `'horizontal' \| 'vertical'` |  |  |  | Direction of the divider (orientation alias) |
| `orientation` | `'left' \| 'center' \| 'right' \| 'start' \| 'end'` |  |  | `'center'` | Alignment of the text title inside the horizontal divider |
| `orientationMargin` | `number \| string` |  |  |  | Margin between text and closest edge when orientation is left/right |
| `dashed` | `boolean` |  |  | `false` | Whether the divider line is dashed |
| `plain` | `boolean` |  |  | `true` | Whether to use plain style text without extra bolding |
| `class` | `string` |  |  | `''` | Custom CSS class names |
| `style` | `string` |  |  |  | Custom inline styles |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'Divider'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'Divider'>>` |  |  |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` |  | Slot for divider text/content |

### DocumentPrintPreview

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/PrintPreviewModal.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |  |
| `config` | `PrintTemplateConfig` | 是 |  |  |  |
| `data` | `Record<string, unknown>` |  |  | `{}` |  |
| `items` | `Array<Record<string, unknown>>` |  |  | `[]` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onClose` | `() => void` |  |  |

### DocumentPrintStudio

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/PrintTemplateDesigner.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `config` | `Partial<PrintTemplateConfig>` |  |  | `{}` |  |
| `sampleData` | `Record<string, unknown>` |  |  | `{}` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onSave` | `(config: PrintTemplateConfig) => void` |  |  |
| `onPreview` | `(config: PrintTemplateConfig) => void` |  |  |

### DonutChart

- 包入口：`@svadmin/charts` · 源码：`packages/charts/src/components/DonutChart.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `data` | `Slice[]` | 是 |  |  |  |
| `config` | `ChartConfig` |  |  |  |  |
| `size` | `number` |  |  | `200` |  |
| `donut` | `number` |  |  | `0.65` | Hole ratio; 0 renders a full pie. |
| `showTooltip` | `boolean` |  |  | `true` |  |
| `showLegend` | `boolean` |  |  | `true` |  |
| `showExport` | `boolean` |  |  | `false` |  |
| `exportFilename` | `string` |  |  | `'donut-chart'` |  |
| `loading` | `boolean` |  |  | `false` |  |
| `error` | `string \| boolean \| Error \| null` |  |  | `null` |  |
| `emptyText` | `string` |  |  |  |  |
| `locale` | `string` |  |  |  |  |
| `dir` | `ChartDir` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onretry` | `(() => void)` |  |  |
| `onSelect` | `(slice: Slice, index: number) => void` |  |  |

### DoubleCheckModal

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/SafeDeleteConfirm.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |  |
| `targetName` | `string` | 是 |  |  |  |
| `title` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `impactList` | `ImpactItem[]` |  |  | `[]` |  |
| `preventPaste` | `boolean` |  |  | `true` |  |
| `countdown` | `number` |  |  | `3` |  |
| `confirmText` | `string` |  |  |  |  |
| `cancelText` | `string` |  |  |  |  |
| `loading` | `boolean` |  |  | `false` |  |
| `danger` | `boolean` |  |  | `true` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onconfirm` | `(() => void \| Promise<void>)` |  |  |
| `oncancel` | `(() => void)` |  |  |

### DraggableGrid

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/DraggableGrid.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `modules` | `GridModule[]` |  | $bindable | `[]` |  |
| `class` | `string` |  |  | `''` |  |
| `columns` | `string` |  |  | `'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'` |  |
| `gap` | `string` |  |  | `'gap-4'` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onOrderSave` | `(orderedIds: string[]) => void` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `renderItem` | `Snippet<[{ module: GridModule; index: number; dragging: boolean }]>` | 是 |  |

### DraggableHeader

DraggableHeader — Wraps table header cells with HTML5 Drag and Drop to enable column reorder. The parent owns persistence and restoration. Usage: <DraggableHeader columns={columns} onReorder={handleReorder}> {#snippet header(column, index)} <th>...</th> {/snippet} </DraggableHeader>

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/DraggableHeader.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `columns` | `TColumn[]` | 是 |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onReorder` | `(newOrder: TColumn[]) => void` | 是 |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `header` | `Snippet<[TColumn, number, DragHeaderProps]>` | 是 |  |

### DraggableRowTable

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/DraggableRowTable.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `columns` | `DraggableTableColumn[]` | 是 |  |  |  |
| `items` | `Record<string, unknown>[]` |  | $bindable | `[]` |  |
| `dataSource` | `Record<string, unknown>[]` |  |  |  |  |
| `rowKey` | `string` |  |  | `'id'` |  |
| `dragSortKey` | `string` |  |  |  |  |
| `selectable` | `boolean` |  |  | `false` |  |
| `selectedKeys` | `(string \| number)[]` |  | $bindable | `[]` |  |
| `disabled` | `boolean` |  |  | `false` |  |
| `loading` | `boolean` |  |  | `false` |  |
| `size` | `'mini' \| 'small' \| 'default' \| 'large'` |  |  | `'default'` |  |
| `bordered` | `boolean` |  |  | `false` |  |
| `emptyText` | `string` |  |  |  |  |
| `treeGuard` | `boolean` |  |  |  |  |
| `parentKeyField` | `string` |  |  | `'parentId'` |  |
| `childrenColumnName` | `string` |  |  | `'children'` |  |
| `allowCrossParentDrag` | `boolean` |  |  | `false` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onreorder` | `(reorderedItems: Record<string, unknown>[]) => void` |  |  |
| `onReorder` | `(reorderedItems: Record<string, unknown>[]) => void` |  |  |
| `onRowReorder` | `(fromIndex: number, toIndex: number, reorderedItems: Record<string, unknown>[]) => void \| Promise<void>` |  |  |
| `onBlockedReorder` | `(fromIndex: number, toIndex: number, reason: 'cross-parent' \| 'tree-parent') => void` |  |  |
| `onSelectionChange` | `(keys: (string \| number)[]) => void` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `dragSortHandlerRender` | `Snippet<[{ rowData: Record<string, unknown>; index: number; id: string \| number }]>` |  |  |

### DragSortTable

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/DraggableRowTable.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `columns` | `DraggableTableColumn[]` | 是 |  |  |  |
| `items` | `Record<string, unknown>[]` |  | $bindable | `[]` |  |
| `dataSource` | `Record<string, unknown>[]` |  |  |  |  |
| `rowKey` | `string` |  |  | `'id'` |  |
| `dragSortKey` | `string` |  |  |  |  |
| `selectable` | `boolean` |  |  | `false` |  |
| `selectedKeys` | `(string \| number)[]` |  | $bindable | `[]` |  |
| `disabled` | `boolean` |  |  | `false` |  |
| `loading` | `boolean` |  |  | `false` |  |
| `size` | `'mini' \| 'small' \| 'default' \| 'large'` |  |  | `'default'` |  |
| `bordered` | `boolean` |  |  | `false` |  |
| `emptyText` | `string` |  |  |  |  |
| `treeGuard` | `boolean` |  |  |  |  |
| `parentKeyField` | `string` |  |  | `'parentId'` |  |
| `childrenColumnName` | `string` |  |  | `'children'` |  |
| `allowCrossParentDrag` | `boolean` |  |  | `false` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onreorder` | `(reorderedItems: Record<string, unknown>[]) => void` |  |  |
| `onReorder` | `(reorderedItems: Record<string, unknown>[]) => void` |  |  |
| `onRowReorder` | `(fromIndex: number, toIndex: number, reorderedItems: Record<string, unknown>[]) => void \| Promise<void>` |  |  |
| `onBlockedReorder` | `(fromIndex: number, toIndex: number, reason: 'cross-parent' \| 'tree-parent') => void` |  |  |
| `onSelectionChange` | `(keys: (string \| number)[]) => void` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `dragSortHandlerRender` | `Snippet<[{ rowData: Record<string, unknown>; index: number; id: string \| number }]>` |  |  |

### DrawerForm

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/DrawerForm.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `defaultVisible ?? defaultOpen ?? false` |  |
| `visible` | `boolean` |  | $bindable | `undefined` |  |
| `defaultOpen` | `boolean` |  |  |  |  |
| `defaultVisible` | `boolean` |  |  |  |  |
| `title` | `string` | 是 |  |  |  |
| `description` | `string` |  |  |  |  |
| `triggerText` | `string` |  |  | `'Open Drawer'` |  |
| `triggerVariant` | `'default' \| 'outline' \| 'secondary' \| 'ghost' \| 'destructive'` |  |  | `'default'` |  |
| `triggerSize` | `'default' \| 'sm' \| 'lg' \| 'icon'` |  |  | `'sm'` |  |
| `submitText` | `string` |  |  |  |  |
| `okText` | `string` |  |  |  |  |
| `cancelText` | `string` |  |  |  |  |
| `showSaveAndContinue` | `boolean` |  |  | `false` |  |
| `saveAndContinueText` | `string` |  |  |  |  |
| `resetOnOpen` | `boolean` |  |  | `false` |  |
| `syncToInitialValues` | `boolean` |  |  | `false` |  |
| `autoFocusFirst` | `boolean` |  |  | `false` |  |
| `resourceName` | `string` |  |  |  |  |
| `action` | `'create' \| 'edit'` |  |  | `'create'` |  |
| `recordId` | `string \| number` |  |  |  |  |
| `schemaColumns` | `1 \| 2 \| 3 \| 4` |  |  | `1` |  |
| `side` | `'left' \| 'right'` |  |  |  |  |
| `placement` | `'left' \| 'right'` |  |  |  |  |
| `widthClass` | `string` |  |  | `'sm:max-w-md w-full'` |  |
| `width` | `number \| string` |  |  |  |  |
| `maskClosable` | `boolean` |  |  |  |  |
| `isSubmitting` | `boolean` |  |  | `false` |  |
| `confirmLoading` | `boolean` |  |  | `false` |  |
| `disabled` | `boolean` |  |  | `false` |  |
| `readonly` | `boolean` |  |  | `false` |  |
| `layout` | `'vertical' \| 'horizontal' \| 'inline'` |  |  | `'vertical'` |  |
| `labelWidth` | `number \| string` |  |  |  |  |
| `labelAlign` | `'left' \| 'right'` |  |  | `'left'` |  |
| `labelCol` | `ProFormColProps` |  |  |  |  |
| `wrapperCol` | `ProFormColProps` |  |  |  |  |
| `size` | `'mini' \| 'small' \| 'default' \| 'large'` |  |  | `'default'` |  |
| `destroyOnClose` | `boolean` |  |  |  |  |
| `footer` | `Snippet \| false` |  |  |  |  |
| `submitter` | `ProFormSubmitterConfig \| false` |  |  |  |  |
| `initialValues` | `Record<string, unknown>` |  |  | `{}` |  |
| `request` | `() => Promise<Record<string, unknown>>` |  |  |  |  |
| `omitNil` | `boolean` |  |  | `false` |  |
| `confirmDirtyDiff` | `ConfirmDirtyDiffProp` |  |  |  |  |
| `grid` | `boolean` |  |  | `false` |  |
| `rowProps` | `ProFormRowProps` |  |  |  |  |
| `colProps` | `ProFormColProps` |  |  |  |  |
| `validateTrigger` | `'change' \| 'blur' \| 'submit' \| ReadonlyArray<'change' \| 'blur' \| 'submit'>` |  |  | `['change', 'blur', 'submit']` |  |
| `formRef` | `((form: ProFormInstance) => void)` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |
| `fields` | `unknown` |  |  |  |  |
| `tableActionRef` | `TableActionRefLike` |  |  |  |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'Drawer'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'Drawer'>>` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onFormSuccess` | `(() => void)` |  |  |
| `onValuesChange` | `((changed: Record<string, unknown>, allValues: Record<string, unknown>) => void)` |  |  |
| `onFinishFailed` | `((errorInfo: ProFormFinishFailedInfo) => void)` |  |  |
| `onFinish` | `\| ((values: Record<string, unknown>) => boolean \| Promise<boolean>) \| ((values: Record<string, unknown>) => void) \| ((values: Record<string, unknown>) => Promise<void>)` |  |  |
| `onsubmit` | `\| ((values?: Record<string, unknown>) => boolean \| Promise<boolean>) \| ((values?: Record<string, unknown>) => void) \| ((values?: Record<string, unknown>) => Promise<void>)` |  |  |
| `onOk` | `\| ((values?: Record<string, unknown>) => boolean \| Promise<boolean>) \| ((values?: Record<string, unknown>) => void) \| ((values?: Record<string, unknown>) => Promise<void>)` |  |  |
| `onSaveAndContinue` | `(() => void \| Promise<void>)` |  |  |
| `onReset` | `(() => void)` |  |  |
| `oncancel` | `(() => void)` |  |  |
| `onCancel` | `(() => void)` |  |  |
| `onOpenChange` | `((open: boolean) => void)` |  |  |
| `onVisibleChange` | `((visible: boolean) => void)` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `triggerSnippet` | `Snippet` |  |  |
| `children` | `Snippet` |  |  |

#### 组件级设计令牌（Component Tokens）

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `bg` | `--svadmin-drawer-bg` | `var(--card)` | 抽屉面板背景色 |
| `shadow` | `--svadmin-drawer-shadow` | `var(--shadow-overlay)` | 抽屉阴影 |

### DropdownButton

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/DropdownButton.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `items` | `DropdownButtonItem[]` |  |  | `[]` |  |
| `variant` | `ButtonVariant` |  |  | `'outline'` |  |
| `size` | `ButtonSize` |  |  | `'default'` |  |
| `trigger` | `'click' \| 'hover'` |  |  | `'click'` |  |
| `popupMaxHeight` | `number \| string` |  |  |  |  |
| `disabled` | `boolean` |  |  | `false` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onclick` | `(event: MouseEvent) => void` |  |  |
| `onselect` | `((key: string) => void)` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `icon` | `Snippet` |  |  |
| `children` | `Snippet` |  |  |
| `overlay` | `Snippet` |  |  |

#### 组件级设计令牌（Component Tokens）

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `bg` | `--svadmin-dropdown-bg` | `var(--popover)` | 下拉菜单背景色 |
| `borderColor` | `--svadmin-dropdown-border-color` | `var(--svadmin-fill-3, var(--border))` | 下拉菜单边框色 |
| `radius` | `--svadmin-dropdown-radius` | `var(--radius)` | 下拉菜单圆角 |
| `itemHoverBg` | `--svadmin-dropdown-item-hover-bg` | `var(--svadmin-select-option-hover-bg, var(--muted))` | 下拉菜单项悬停底色 |
| `shadow` | `--svadmin-dropdown-shadow` | `var(--svadmin-shadow-popup, var(--svadmin-shadow-overlay))` | 下拉菜单阴影 |

### DualApprovalGate

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/DualApprovalGate.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |  |
| `actionId` | `string` |  |  |  | Stable business action identifier supplied by the host/RPC layer. |
| `actionTitle` | `string` | 是 |  |  |  |
| `actionDescription` | `string` |  |  |  |  |
| `actionPayload` | `Record<string, unknown>` |  |  |  |  |
| `requiredRole` | `string` |  |  | `'合规主管 / Supervisor Admin'` |  |
| `defaultMode` | `ApprovalMode` |  |  | `'onsite'` |  |
| `allowModeSwitch` | `boolean` |  |  | `true` |  |
| `approvalState` | `DualApprovalState` |  |  | `'idle'` |  |
| `approvalError` | `string` |  |  |  |  |
| `remoteReviewUrl` | `string` |  |  |  |  |
| `verifyReviewer` | `((payload: ReviewerVerificationPayload) => Promise<boolean> \| boolean)` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onReviewRequest` | `((request: DualApprovalRequest) => Promise<void> \| void)` |  | Submit a review intent; the host must update approvalState from the FA RPC result. |
| `onRemoteReviewRequest` | `((request: DualApprovalRequest) => Promise<void> \| void)` |  | Request creation of a remote review link; the host supplies the resulting URL. |
| `onRejected` | `((reason?: string) => void)` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `trigger` | `Snippet<[{ openModal: () => void }]>` |  |  |
| `children` | `Snippet` |  |  |

### DualAxesChart

- 包入口：`@svadmin/charts` · 源码：`packages/charts/src/components/DualAxesChart.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `data` | `DualAxesDatum[]` |  |  | `[]` |  |
| `categories` | `string[]` |  |  | `[]` |  |
| `barSeries` | `DualAxesSeriesItem[]` |  |  |  |  |
| `lineSeries` | `DualAxesSeriesItem[]` |  |  |  |  |
| `config` | `ChartConfig` |  |  |  |  |
| `width` | `number` |  |  | `480` |  |
| `height` | `number` |  |  | `240` |  |
| `barLabel` | `string` |  |  |  |  |
| `lineLabel` | `string` |  |  |  |  |
| `leftAxisTitle` | `string` |  |  |  |  |
| `rightAxisTitle` | `string` |  |  |  |  |
| `leftFormat` | `(value: number) => string` |  |  |  |  |
| `rightFormat` | `(value: number) => string` |  |  |  |  |
| `locale` | `string` |  |  |  |  |
| `dir` | `ChartDir` |  |  |  |  |
| `showTooltip` | `boolean` |  |  | `true` |  |
| `showLegend` | `boolean` |  |  | `true` |  |
| `showZoomControls` | `boolean` |  |  | `false` |  |
| `slider` | `boolean` |  |  |  |  |
| `brush` | `boolean` |  |  | `false` |  |
| `brushRange` | `[number, number] \| null` |  |  |  |  |
| `showExport` | `boolean` |  |  | `false` |  |
| `showDataTable` | `boolean` |  |  | `false` |  |
| `exportFilename` | `string` |  |  | `'dual-axes-chart'` |  |
| `loading` | `boolean` |  |  | `false` |  |
| `error` | `string \| boolean \| Error \| null` |  |  | `null` |  |
| `emptyText` | `string` |  |  |  |  |
| `xAxisType` | `XAxisType` |  |  | `'category'` |  |
| `yScaleType` | `YScaleType` |  |  | `'linear'` |  |
| `includeZero` | `boolean` |  |  | `true` |  |
| `yDomain` | `readonly [number, number]` |  |  |  |  |
| `labelRotation` | `LabelRotationOption` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onBrushChange` | `(range: [number, number] \| null) => void` |  |  |
| `onretry` | `() => void` |  |  |
| `onSelect` | `(payload: DualAxesSelectPayload) => void` |  |  |

### DynamicFormList

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/DynamicFormList.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `name` | `string` |  |  |  |  |
| `items` | `T[]` |  | $bindable | `[]` |  |
| `label` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `rules` | `FormRule[]` |  |  | `[]` |  |
| `required` | `boolean` |  |  | `false` |  |
| `addButtonLabel` | `string` |  |  |  |  |
| `minItems` | `number` |  |  | `0` |  |
| `maxItems` | `number` |  |  | `Infinity` |  |
| `defaultItem` | `T` |  |  |  |  |
| `creatorRecord` | `T \| (() => T)` |  |  |  |  |
| `createItem` | `(() => T)` |  |  |  |  |
| `disabled` | `boolean` |  |  | `false` |  |
| `draggable` | `boolean` |  |  | `false` |  |
| `variant` | `'card' \| 'inline'` |  |  | `'card'` |  |
| `emptyText` | `string` |  |  |  |  |
| `alwaysShowItemLabel` | `boolean` |  |  | `false` |  |
| `guardRemove` | `((index: number, item: T) => boolean \| Promise<boolean>)` |  |  |  |  |
| `actionGuard` | `FormListActionGuard<T>` |  |  |  |  |
| `creatorButtonProps` | `{ creatorButtonText?: string; position?: 'top' \| 'bottom'; disabled?: boolean } \| false` |  |  |  |  |
| `copyIconProps` | `{ tooltipText?: string; disabled?: boolean } \| false` |  |  |  |  |
| `deleteIconProps` | `{ tooltipText?: string; disabled?: boolean } \| false` |  |  |  |  |
| `actionRef` | `((actions: { add: (item?: T, insertIndex?: number) => void \| Promise<void>; remove: (index: number) => void \| Promise<void>; move: (from: number, to: number) => void; duplicate: (index: number) => void \| Promise<void> }) => void)` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onAfterAdd` | `((item: T, items: T[]) => void)` |  |  |
| `onBeforeRemove` | `((index: number, item: T) => boolean \| Promise<boolean>)` |  |  |
| `onchange` | `((items: T[]) => void)` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `itemRender` | `Snippet<[{ item: T; index: number; body: Snippet; action: Snippet }]>` |  |  |
| `itemContainerRender` | `Snippet<[{ item: T; index: number; content: Snippet }]>` |  |  |
| `children` | `Snippet<[{ item: T; index: number; remove: () => void; moveUp: () => void; moveDown: () => void; duplicate: () => void; isFirst: boolean; isLast: boolean; }]>` |  |  |
| `headerExtra` | `Snippet<[{ count: number; add: (item?: T) => void }]>` |  |  |

### DynamicSplitter

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/ResizableSplitter.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `direction` | `'horizontal' \| 'vertical'` |  |  | `'horizontal'` |  |
| `initialSizes` | `[number, number]` |  |  | `[50, 50]` |  |
| `minSizes` | `[number, number]` |  |  | `[15, 15]` |  |
| `maxSizes` | `[number, number]` |  |  | `[85, 85]` |  |
| `storageKey` | `string` |  |  |  |  |
| `collapsible` | `boolean` |  |  | `true` |  |
| `gutterSize` | `number` |  |  | `8` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onResize` | `(sizes: [number, number]) => void` |  |  |
| `onCollapse` | `(collapsedPane: 'first' \| 'second' \| null) => void` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `firstPane` | `Snippet` |  |  |
| `secondPane` | `Snippet` |  |  |

### DynamicWidgetGrid

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/DashboardGridLayout.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `items` | `DashboardGridItem[]` |  | $bindable | `undefined` |  |
| `isEditable` | `boolean` |  | $bindable | `false` |  |
| `title` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |
| `initialFilters` | `Record<string, DashboardFilterEntry>` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onLayoutChange` | `((items: DashboardGridItem[]) => void)` |  |  |
| `onAddWidget` | `((type: DashboardGridItem['widgetType']) => void)` |  |  |
| `onRemoveWidget` | `((id: string) => void)` |  |  |
| `onResetLayout` | `(() => void)` |  |  |
| `onFilterChange` | `((filters: Record<string, DashboardFilterEntry>) => void)` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `renderWidget` | `Snippet<[{ item: DashboardGridItem }]>` |  |  |
| `children` | `Snippet<[{ item: DashboardGridItem }]>` |  |  |

### EditableProTable

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/EditableTable.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` |  |  |  |  |
| `columns` | `EditableTableColumn[]` | 是 |  |  |  |
| `data` | `Record<string, unknown>[]` |  | $bindable | `[]` |  |
| `rowKey` | `string` |  |  |  |  |
| `allowAdd` | `boolean` |  |  |  |  |
| `allowDelete` | `boolean` |  |  |  |  |
| `maxLength` | `number` |  |  |  |  |
| `onlyAddOneLineAlertMessage` | `string` |  |  |  |  |
| `onlyOneLineEditorAlertMessage` | `string` |  |  |  |  |
| `editableMode` | `'always' \| 'single' \| 'multiple' \| 'cell'` |  |  |  |  |
| `cellTrigger` | `'click' \| 'dblclick'` |  |  |  |  |
| `editableKeys` | `Array<string \| number>` |  | $bindable | `[]` |  |
| `recordCreatorProps` | `EditableRecordCreatorProps \| false` |  |  |  |  |
| `draggableRows` | `boolean` |  |  |  |  |
| `dragSortKey` | `string` |  |  |  |  |
| `summaryColumns` | `readonly AutoTableSummaryColumn[]` |  |  |  |  |
| `validateRow` | `( rowKey: string \| number, row: Record<string, unknown>, index: number, ) => Record<string, string> \| string \| Promise<Record<string, string> \| string>` |  |  |  |  |
| `rangeSelection` | `boolean` |  |  |  |  |
| `autoAppendOnPaste` | `boolean` |  |  |  |  |
| `enableMatrixPaste` | `boolean` |  |  |  | 开启 N×M 电子表格矩阵粘贴（默认 'true'）。 |
| `virtual` | `boolean` |  |  |  | 开启大数据量虚拟滚动窗口裁剪（支持 1,000~10,000+ 行可编辑数据）。 |
| `virtualRowHeight` | `number` |  |  |  | 虚拟滚动单行基准高度（px，默认 '44'）。 |
| `virtualViewportHeight` | `number` |  |  |  | 虚拟滚动视口高度（px，默认 '420'）。 |
| `virtualOverscan` | `number` |  |  |  | 虚拟滚动上下预渲染缓冲行数（默认 '4'）。 |
| `history` | `boolean` |  |  |  | 开启有界撤销/重做历史栈（默认 'true'，外部 'editor' 控制器下自动跳过）。 |
| `maxHistory` | `number` |  |  |  | 历史栈最大深度（默认 '50'）。 |
| `editor` | `EditableTableEditor` |  |  |  |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'EditableTable'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'EditableTable'>>` |  |  |  |  |
| `style` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `(data: Record<string, unknown>[]) => void` |  |  |
| `onsave` | `(data: Record<string, unknown>[]) => void \| Promise<void>` |  |  |
| `onRowSave` | `(rowKey: string \| number, row: Record<string, unknown>, index: number) => void \| Promise<void>` |  |  |
| `onRowCancel` | `(rowKey: string \| number, row: Record<string, unknown>, index: number) => void` |  |  |
| `onRowReorder` | `(fromIndex: number, toIndex: number, data: Record<string, unknown>[]) => void \| Promise<void>` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `actionRender` | `Snippet<[EditableActionRenderContext]>` |  |  |
| `summary` | `Snippet<[{ data: Record<string, unknown>[]; columns: EditableTableColumn[] }]>` |  |  |

### EditableTable

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/EditableTable.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` |  |  |  |  |
| `columns` | `EditableTableColumn[]` | 是 |  |  |  |
| `data` | `Record<string, unknown>[]` |  | $bindable | `[]` |  |
| `rowKey` | `string` |  |  |  |  |
| `allowAdd` | `boolean` |  |  |  |  |
| `allowDelete` | `boolean` |  |  |  |  |
| `maxLength` | `number` |  |  |  |  |
| `onlyAddOneLineAlertMessage` | `string` |  |  |  |  |
| `onlyOneLineEditorAlertMessage` | `string` |  |  |  |  |
| `editableMode` | `'always' \| 'single' \| 'multiple' \| 'cell'` |  |  |  |  |
| `cellTrigger` | `'click' \| 'dblclick'` |  |  |  |  |
| `editableKeys` | `Array<string \| number>` |  | $bindable | `[]` |  |
| `recordCreatorProps` | `EditableRecordCreatorProps \| false` |  |  |  |  |
| `draggableRows` | `boolean` |  |  |  |  |
| `dragSortKey` | `string` |  |  |  |  |
| `summaryColumns` | `readonly AutoTableSummaryColumn[]` |  |  |  |  |
| `validateRow` | `( rowKey: string \| number, row: Record<string, unknown>, index: number, ) => Record<string, string> \| string \| Promise<Record<string, string> \| string>` |  |  |  |  |
| `rangeSelection` | `boolean` |  |  |  |  |
| `autoAppendOnPaste` | `boolean` |  |  |  |  |
| `enableMatrixPaste` | `boolean` |  |  |  | 开启 N×M 电子表格矩阵粘贴（默认 'true'）。 |
| `virtual` | `boolean` |  |  |  | 开启大数据量虚拟滚动窗口裁剪（支持 1,000~10,000+ 行可编辑数据）。 |
| `virtualRowHeight` | `number` |  |  |  | 虚拟滚动单行基准高度（px，默认 '44'）。 |
| `virtualViewportHeight` | `number` |  |  |  | 虚拟滚动视口高度（px，默认 '420'）。 |
| `virtualOverscan` | `number` |  |  |  | 虚拟滚动上下预渲染缓冲行数（默认 '4'）。 |
| `history` | `boolean` |  |  |  | 开启有界撤销/重做历史栈（默认 'true'，外部 'editor' 控制器下自动跳过）。 |
| `maxHistory` | `number` |  |  |  | 历史栈最大深度（默认 '50'）。 |
| `editor` | `EditableTableEditor` |  |  |  |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'EditableTable'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'EditableTable'>>` |  |  |  |  |
| `style` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `(data: Record<string, unknown>[]) => void` |  |  |
| `onsave` | `(data: Record<string, unknown>[]) => void \| Promise<void>` |  |  |
| `onRowSave` | `(rowKey: string \| number, row: Record<string, unknown>, index: number) => void \| Promise<void>` |  |  |
| `onRowCancel` | `(rowKey: string \| number, row: Record<string, unknown>, index: number) => void` |  |  |
| `onRowReorder` | `(fromIndex: number, toIndex: number, data: Record<string, unknown>[]) => void \| Promise<void>` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `actionRender` | `Snippet<[EditableActionRenderContext]>` |  |  |
| `summary` | `Snippet<[{ data: Record<string, unknown>[]; columns: EditableTableColumn[] }]>` |  |  |

#### 组件级设计令牌（Component Tokens）

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `headerBg` | `--svadmin-table-header-bg` | `var(--muted)` | 表头背景色 |
| `headerColor` | `--svadmin-table-header-color` | `var(--foreground)` | 表头文字色 |
| `headerHeight` | `--svadmin-table-header-height` | `var(--svadmin-table-head-h)` | 表头行高 |
| `rowHeight` | `--svadmin-table-row-height` | `var(--svadmin-row-h)` | 表格数据行高 |
| `rowBg` | `--svadmin-table-row-bg` | `var(--card)` | 表格数据行背景色 |
| `rowHoverBg` | `--svadmin-table-row-hover-bg` | `var(--svadmin-fill-1, var(--background))` | 表格行悬停背景色 |
| `rowSelectedBg` | `--svadmin-table-row-selected-bg` | `var(--accent)` | 表格选中行背景色 |
| `borderColor` | `--svadmin-table-border-color` | `var(--border)` | 表格分割线颜色 |
| `cellFontSize` | `--svadmin-table-cell-font-size` | `var(--svadmin-text-body)` | 表格单元格字号 |

### EditableTabs

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/EditableTabs.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `items` | `EditableTabItem[]` |  | $bindable | `[]` |  |
| `value` | `string` |  | $bindable | `''` |  |
| `variant` | `TabsVariant` |  |  | `'line'` |  |
| `type` | `TabsVariant` |  |  |  |  |
| `size` | `TabsSize` |  |  | `'default'` |  |
| `tabPosition` | `TabsPosition` |  |  |  |  |
| `orientation` | `'horizontal' \| 'vertical'` |  |  | `'horizontal'` |  |
| `destroyOnHide` | `boolean` |  |  | `true` |  |
| `lazyload` | `boolean` |  |  | `false` |  |
| `scrollable` | `boolean` |  |  | `true` |  |
| `addable` | `boolean` |  |  | `true` |  |
| `addLabel` | `string` |  |  | `'Add tab'` |  |
| `maxItems` | `number` |  |  | `20` |  |
| `draggable` | `boolean` |  |  | `false` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onChange` | `(value: string) => void` |  |  |
| `onchange` | `(value: string) => void` |  |  |
| `onadd` | `() => EditableTabItem` |  |  |
| `onremove` | `(value: string) => void` |  |  |
| `onitemschange` | `(items: EditableTabItem[]) => void` |  |  |
| `onReorder` | `(items: EditableTabItem[]) => void` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `panel` | `Snippet<[string]>` |  |  |
| `extra` | `Snippet` |  |  |

### EditButton

- 包入口：`@svadmin/ui/pro` · 源码：`packages/ui/src/components/buttons/EditButton.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `resource` | `string` | 是 |  |  |  |
| `recordItemId` | `string \| number` | 是 |  |  |  |
| `label` | `string` |  |  |  |  |
| `hideText` | `boolean` |  |  | `false` |  |
| `accessControl` | `ButtonAccessControl` |  |  | `{ enabled: true, hideIfUnauthorized: true }` |  |
| `class` | `string` |  |  | `''` |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### EditInferencer

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/EditInferencer.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `resourceName` | `string` | 是 |  |  |  |
| `id` | `string \| number` |  |  |  | Optional explicit id; defaults to the value parsed from the URL. |
| `class` | `string` |  |  | `''` |  |

### EditPage

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/EditPage.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `resourceName` | `string` | 是 |  |  |  |
| `rendering` | `ResourceRendering` |  |  |  |  |
| `id` | `string \| number` | 是 |  |  |  |
| `title` | `string` |  |  |  |  |
| `columns` | `1 \| 2 \| 3 \| 4` |  |  | `1` |  |
| `canDelete` | `boolean` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onSuccess` | `() => void` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `headerActions` | `Snippet` |  |  |
| `formActions` | `Snippet<[{ isLoading: boolean; onSubmit: () => void }]>` |  |  |

### ElectronicSealInspector

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/ElectronicSealInspector.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `seal` | `ElectronicSealInfo` | 是 |  |  | 电子印章与防伪校验数据 |
| `collapsible` | `boolean` |  |  | `true` | 是否可折叠详情卡片 |
| `defaultExpanded` | `boolean` |  |  | `true` | 默认是否展开证书与审计日志 |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onExportReport` | `(seal: ElectronicSealInfo) => void` |  | 验真报告导出回调 |
| `onRevalidate` | `(sealId: string) => void \| Promise<void>` |  | 重新触发验真回调 |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  | 自定义操作区插槽 |

### ElectronicSealStamp

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/ElectronicSealStamp.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `companyName` | `string` |  |  | `'上海创智多租户研发网络科技有限公司'` |  |
| `sealTitle` | `string` |  |  | `'电子审批专用章'` |  |
| `serialNumber` | `string` |  |  | `'3101040098214'` |  |
| `type` | `SealType` |  |  | `'official'` |  |
| `dateText` | `string` |  |  | `'2026-11-12'` |  |
| `size` | `'sm' \| 'md' \| 'lg'` |  |  | `'md'` |  |
| `rotate` | `number` |  |  | `-6` |  |
| `class` | `string` |  |  | `''` |  |

### EllipsisText

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/EllipsisText.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `text` | `string` |  |  | `''` |  |
| `maxLines` | `number` |  |  | `3` |  |
| `rows` | `number` |  |  |  | Rows alias for maxLines |
| `expandable` | `boolean` |  |  | `true` |  |
| `defaultExpanded` | `boolean` |  |  | `false` |  |
| `expanded` | `boolean` |  |  |  | Controlled expanded state |
| `expandText` | `string` |  |  |  |  |
| `collapseText` | `string` |  |  |  |  |
| `tooltip` | `boolean \| string` |  |  | `false` |  |
| `suffix` | `string` |  |  |  | Optional suffix text after ellipsis content |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `(expanded: boolean) => void` |  |  |
| `onExpand` | `(expanded: boolean) => void` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### EmailField

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/fields/EmailField.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `value` | `string \| null` | 是 |  |  |  |

### EmbeddedSandbox

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/MicroAppFrame.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `src` | `string` | 是 |  |  | Target URL to load inside the frame |
| `title` | `string` |  |  | `'Embedded Micro App'` | Human-readable title displayed in the frame header |
| `allowedOrigins` | `string[]` |  |  | `['*']` | Allowed origin whitelist for secure postMessage communication |
| `height` | `string \| number` |  |  | `'650px'` | Height in pixels or CSS string (e.g. '600px', '100%'). Defaults to '650px' unless auto-resizing |
| `autoResize` | `boolean` |  |  | `true` | Allow sub-app to dynamically report its height via postMessage. Defaults to true |
| `theme` | `'light' \| 'dark' \| 'auto'` |  |  | `'auto'` | Current UI color mode ('light' or 'dark') forwarded to the sub-app. |
| `locale` | `string` |  |  | `'zh-CN'` | Current locale forwarded to the sub-app. |
| `showHeader` | `boolean` |  |  | `true` | Show header bar with title, reload, external open and fullscreen toggle. Defaults to true |
| `token` | `string` |  |  |  | Optional auth token forwarded via secure postMessage upon handshake |
| `sandbox` | `string` |  |  | `'allow-scripts allow-same-origin allow-forms allow-popups'` | Iframe sandbox permissions string. Defaults to 'allow-scripts allow-same-origin allow-forms allow-popups' |
| `timeoutMs` | `number` |  |  | `15000` | Timeout in milliseconds before displaying loading error fallback. Defaults to 15000 |
| `class` | `string` |  |  |  | Custom class for outer wrapper |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onready` | `() => void` |  |  |
| `onerror` | `(error: Error) => void` |  |  |
| `onmessage` | `(message: MicroAppMessage) => void` |  |  |

### EmployeeOffboardingAuditor

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/EmployeeOffboardingAuditor.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `employee` | `OffboardingEmployee` | 是 |  |  |  |
| `items` | `OffboardingItem[]` |  |  | `[]` |  |
| `signoffStatus` | `SignoffStatus` |  |  | `{ hrApproved: false, managerApproved: false, itApproved: false, financeApproved: false, }` |  |
| `canSignoff` | `boolean` |  |  | `true` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onItemStatusChange` | `(item: OffboardingItem, newStatus: OffboardingItemStatus, reason?: string) => void` |  |  |
| `onSignoff` | `(role: 'hr' \| 'manager' \| 'it' \| 'finance') => void` |  |  |
| `onExportAuditReport` | `() => void` |  |  |

### Empty

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/EmptyState.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` |  |  |  |  |
| `description` | `string \| boolean \| Snippet` |  |  |  |  |
| `image` | `string` |  |  |  |  |
| `imgSrc` | `string` |  |  |  |  |
| `imageAlt` | `string` |  |  |  |  |
| `imgStyle` | `string` |  |  |  |  |
| `layout` | `"vertical" \| "horizontal"` |  |  | `"vertical"` |  |
| `illustration` | `"default" \| "search" \| "simple"` |  |  | `"default"` |  |
| `live` | `boolean` |  |  | `false` |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<"Empty">>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<"Empty">>` |  |  |  |  |
| `style` | `string` |  |  |  |  |
| `class` | `string` |  |  | `""` |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `icon` | `Snippet` |  |  |
| `extra` | `Snippet` |  |  |
| `children` | `Snippet` |  |  |

### EmptyState

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/EmptyState.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` |  |  |  |  |
| `description` | `string \| boolean \| Snippet` |  |  |  |  |
| `image` | `string` |  |  |  |  |
| `imgSrc` | `string` |  |  |  |  |
| `imageAlt` | `string` |  |  |  |  |
| `imgStyle` | `string` |  |  |  |  |
| `layout` | `"vertical" \| "horizontal"` |  |  | `"vertical"` |  |
| `illustration` | `"default" \| "search" \| "simple"` |  |  | `"default"` |  |
| `live` | `boolean` |  |  | `false` |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<"Empty">>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<"Empty">>` |  |  |  |  |
| `style` | `string` |  |  |  |  |
| `class` | `string` |  |  | `""` |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `icon` | `Snippet` |  |  |
| `extra` | `Snippet` |  |  |
| `children` | `Snippet` |  |  |

### EntityComparisonDrawer

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/RecordCompareModal.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` | Controlled open state |
| `title` | `string` |  |  | `'Record Comparison'` | Display title (default: 'Record Comparison' / '实体记录对比') |
| `description` | `string` |  |  |  | Subtitle or description |
| `records` | `Record<string, unknown>[]` |  |  | `[]` | List of records to compare (2 to 5 records) |
| `fields` | `CompareFieldConfig[]` |  |  |  | Optional custom field definitions. If omitted, automatically inferred from record properties |
| `benchmarkIndex` | `number` |  | $bindable | `0` | Index of baseline/benchmark record (default: 0) |
| `defaultOnlyDiff` | `boolean` |  |  | `false` | Initial filter state: only show rows with differences (default: false) |
| `defaultHideIdentical` | `boolean` |  |  | `false` | Initial filter state: hide identical rows (default: false) |
| `recordIdKey` | `string` |  |  | `'id'` | Record identifier key (default: 'id') |
| `recordTitleKey` | `string` |  |  |  | Record title/name key (default: 'title' \|\| 'name' \|\| 'id') |
| `layout` | `'modal' \| 'drawer'` |  |  | `'modal'` | Presentation mode: 'modal' (center overlay) or 'drawer' (slide from right) (default: 'modal') |
| `allowSync` | `boolean` |  |  | `true` | Allow syncing field value from benchmark to target record (default: true) |
| `class` | `string` |  |  | `''` | Additional CSS classes for modal container |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onclose` | `(() => void)` |  | Callback when user closes the modal |
| `onsync` | `((sourceRecord: Record<string, unknown>, targetRecord: Record<string, unknown>, fieldKey: string) => void)` |  | Callback when user clicks sync button from benchmark to target record |

### EnvVariableEditor

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/EnvVariableEditor.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `environment` | `string` |  |  | `'production'` |  |
| `initialVariables` | `EnvVariableItem[]` |  |  | `[ { key: 'DATABASE_URL', value: 'postgresql://postgres:secret@db.internal:5432/app', isSecret: true }, { key: 'STRIPE_SECRET_KEY', value: 'mock_secret_key_demo_placeholder', isSecret: true }, { key: 'NEXT_PUBLIC_APP_URL', value: 'https://svadmin.example.com', isSecret: false }, { key: 'PORT', value: '3000', isSecret: false }, ]` |  |
| `title` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onSaveEnv` | `((variables: Record<string, string>, environment: string) => void)` |  |  |

### ErrorBoundary

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/ErrorBoundary.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `inline` | `boolean` |  |  | `false` | Render compact container for route-level containment instead of full viewport height |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` | 是 |  |
| `fallback` | `Snippet<[{ error: Error; reset: () => void }]>` |  | Optional custom error UI snippet |

### ErrorComponent

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/ErrorComponent.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `error` | `Error \| null` |  |  |  | Kept for host compatibility; diagnostics are never rendered by default. |
| `title` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `retry` | `() => void` |  |  |  |  |

### ErrorPage

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/ErrorPage.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `status` | `'404' \| '500'` |  |  | `'404'` |  |
| `title` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |

### ErrorSummary

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/ErrorSummary.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `errors` | `FormErrorEntry[]` |  |  | `[]` |  |
| `title` | `string` |  |  |  |  |
| `id` | `string` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onfocusfield` | `(fieldKey: string) => void` |  |  |

### EvidenceCard

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/content/EvidenceCard.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` | 是 |  |  |  |
| `status` | `string` | 是 |  |  |  |
| `statusTone` | `StatusPillTone` |  |  | `'neutral'` |  |
| `description` | `string` |  |  |  |  |
| `source` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### ExcelExportButton

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/ExcelExportButton.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `columns` | `ExcelExportColumn[]` |  |  | `[]` |  |
| `dataSource` | `Record<string, unknown>[] \| (() => Promise<Record<string, unknown>[]>)` | 是 |  |  |  |
| `filename` | `string` |  |  | `'export'` |  |
| `format` | `'csv' \| 'tsv' \| 'xlsx' \| 'pdf'` |  |  | `'csv'` |  |
| `disabled` | `boolean` |  |  | `false` |  |
| `variant` | `'default' \| 'outline' \| 'secondary' \| 'ghost'` |  |  | `'outline'` |  |
| `size` | `'default' \| 'sm' \| 'lg'` |  |  | `'default'` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onexport` | `((count: number) => void)` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### ExcelImportWizard

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/ExcelImportWizard.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `fields` | `ExcelImportField[]` |  |  | `[]` |  |
| `title` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `templateUrl` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onimport` | `((result: { validRows: Record<string, unknown>[]; errorRows: { row: number; errors: Record<string, string>; data: Record<string, unknown> }[]; }) => Promise<void> \| void)` |  |  |
| `oncancel` | `(() => void)` |  |  |

### ExceptionTemplate

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/templates/ExceptionTemplate.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `status` | `403 \| 404 \| 500` | 是 |  |  |  |
| `title` | `string` |  |  |  |  |
| `subtitle` | `string` |  |  |  |  |
| `homeLabel` | `string` |  |  |  |  |
| `backLabel` | `string` |  |  |  |  |
| `pageId` | `string` |  |  | `'exception'` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onHome` | `() => void` |  |  |
| `onBack` | `() => void` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |

### ExifMetadataAuditor

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/MediaAuthenticityAuditCard.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `data` | `MediaAuthenticityData` | 是 |  |  | 多媒体防伪与 EXIF 审计数据 |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onRecheck` | `(mediaId: string) => void \| Promise<void>` |  | 重新触发防伪复核回调 |
| `onExportEvidence` | `(data: MediaAuthenticityData) => void` |  | 导出防伪存证凭据回调 |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  | 自定义操作栏插槽 |

### ExportButton

- 包入口：`@svadmin/ui/pro` · 源码：`packages/ui/src/components/buttons/ExportButton.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `resource` | `string` | 是 |  |  |  |
| `label` | `string` |  |  |  |  |
| `hideText` | `boolean` |  |  | `false` |  |
| `accessControl` | `ButtonAccessControl` |  |  | `{ enabled: true, hideIfUnauthorized: true }` |  |
| `taskName` | `string` |  |  |  |  |
| `taskProvider` | `TaskProvider` |  |  |  |  |
| `taskIdempotencyKey` | `string` |  |  |  |  |
| `initialTaskId` | `string` |  |  |  |  |
| `filters` | `Filter[]` |  |  |  |  |
| `sorters` | `Sort[]` |  |  |  |  |
| `maxItemCount` | `number` |  |  |  |  |
| `format` | `ExportFormat` |  |  | `'csv'` |  |
| `meta` | `Record<string, unknown>` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onTaskSubmitted` | `(taskId: string) => void \| Promise<void>` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### ExportCenterModal

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/AsyncExportModal.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  |  | `false` | 弹窗是否打开 |
| `defaultFileName` | `string` |  |  | `'企业数据报表'` | 默认导出的文件名（自动追加后缀） |
| `resourceName` | `string` |  |  | `'数据记录'` | 资源或模块标识名，如 "orders" 或 "用户记录" |
| `selectedCount` | `number` |  |  | `0` | 当前表格勾选行数 |
| `filteredCount` | `number` |  |  |  | 筛选结果行数 |
| `totalCount` | `number` |  |  |  | 系统总行数 |
| `columns` | `ExportColumnOption[]` |  |  | `[]` | 字段列选项列表 |
| `data` | `Record<string, unknown>[]` |  |  | `[]` | 本地数据源记录（无自定义 onexport 时用于生成真实下载载荷） |
| `supportedFormats` | `ExportFormat[]` |  |  | `['xlsx', 'csv', 'json', 'pdf']` | 支持的导出格式清单 |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onexport` | `((config: ExportConfig) => Promise<ExportResult> \| ExportResult)` |  | 异步导出执行函数 |
| `onclose` | `(() => void)` |  | 弹窗关闭回调 |
| `ondownload` | `((result: ExportResult) => void)` |  | 点击下载文件回调 |

### ExportSecurityWatermark

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/SecureDataExporter.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `data` | `Record<string, unknown>[]` |  |  | `[]` |  |
| `columns` | `ExportColumnDef[]` |  |  | `[]` |  |
| `fileName` | `string` |  |  | `'export_records'` |  |
| `operatorId` | `string` |  |  | `'USER-9527'` |  |
| `operatorName` | `string` |  |  | `'张财务 (Finance Lead)'` |  |
| `title` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onExportAuditRecord` | `((audit: ExportAuditPayload) => void \| Promise<void>)` |  |  |

### FacetChart

- 包入口：`@svadmin/charts` · 源码：`packages/charts/src/components/FacetChart.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `data` | `FacetPanelDatum[]` |  |  | `[]` |  |
| `type` | `'line' \| 'bar'` |  |  | `'bar'` |  |
| `columns` | `1 \| 2 \| 3 \| 4` |  |  | `2` |  |
| `height` | `number` |  |  | `170` |  |
| `shareY` | `boolean` |  |  | `true` |  |
| `locale` | `string` |  |  |  |  |
| `dir` | `ChartDir` |  |  |  |  |
| `showExport` | `boolean` |  |  | `false` |  |
| `exportFilename` | `string` |  |  | `'facet-chart'` |  |
| `loading` | `boolean` |  |  | `false` |  |
| `error` | `string \| boolean \| Error \| null` |  |  | `null` |  |
| `emptyText` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onretry` | `(() => void)` |  |  |

### FeatureAnnouncementModal

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/FeatureAnnouncementModal.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |  |
| `version` | `string` |  |  | `'v0.5.15'` |  |
| `releaseDate` | `string` |  |  | `'2026-11-11'` |  |
| `title` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `features` | `FeatureCardItem[]` |  |  | `[ { id: '1', title: '多级审批流设计器', description: '纵向节点编排，支持会签、或签与多级路由分支。', tag: 'NEW' }, { id: '2', title: '全景微服务拓扑图', description: '0KB 纯原生 SVG 矢量绘制三层集群网关、服务与数据库。', tag: 'ENHANCED' }, { id: '3', title: '动态公式沙箱计算', description: '无 eval() 安全公式字段，支持四则运算与统计函数。', tag: 'SECURITY' }, { id: '4', title: '全键盘动作托盘', description: '按 ⌘. 瞬时呼出 Raycast 极速动作托盘，支持拼音模糊检索。', tag: 'PRODUCTIVITY' }, ]` |  |
| `storageKey` | `string` |  |  | `'svadmin_dismissed_version'` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onExplore` | `(() => void)` |  |  |
| `onClose` | `(() => void)` |  |  |

### FeatureFlagStudio

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/FeatureFlagStudio.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `flags` | `FeatureFlag[]` |  |  | `[]` |  |
| `registry` | `FeatureFlagRegistry` |  |  | `createFeatureFlagRegistry()` |  |
| `class` | `string` |  |  | `''` |  |
| `showSimulator` | `boolean` |  |  | `true` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onChange` | `(flag: FeatureFlag) => void` |  |  |
| `onKillSwitchTriggered` | `(flag: FeatureFlag) => void` |  |  |

### FeedbackNotice

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/content/FeedbackNotice.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `message` | `string` | 是 |  |  |  |
| `tone` | `FeedbackNoticeTone` |  |  | `'info'` |  |
| `priority` | `FeedbackNoticePriority` |  |  | `'contextual'` |  |
| `class` | `string` |  |  | `''` |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `action` | `Snippet` |  |  |

### FieldLineageTracker

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/DataLineageGraph.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` |  |  | `'数据全链路血缘溯源拓扑图'` |  |
| `nodes` | `LineageNode[]` |  |  | `defaultStarterNodes` |  |
| `edges` | `LineageEdge[]` |  |  | `defaultStarterEdges` |  |
| `selectedNodeId` | `string` |  |  | `undefined` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onselectnode` | `((node: LineageNode) => void)` |  |  |

### FieldMappingBuilder

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/FieldMappingBuilder.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `sourceFields` | `SourceField[]` |  |  | `[]` | 外部源字段列表（如来自 CSV 表头或三方接口） |
| `targetFields` | `TargetField[]` |  |  | `[]` | 本系统目标字段要求规范 |
| `value` | `FieldMappingRule[]` |  |  |  | 当前映射规则列表 |
| `sourceSampleRows` | `Record<string, unknown>[]` |  |  | `[]` | 选填源数据样本行，用于实时推演目标值 |
| `disabled` | `boolean` |  |  | `false` | 是否只读禁用 |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `((rules: FieldMappingRule[]) => void)` |  | 映射变更事件 |

### FieldMappingTable

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/ColumnMappingTable.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `targetFields` | `TargetFieldConfig[]` |  |  | `[]` | 目标系统字段规范 |
| `sourceColumns` | `string[]` |  |  | `[]` | 源文件解析出的表头列名 |
| `sampleData` | `Record<string, unknown[]>` |  |  | `{}` | 每列前若干行样本数据，辅助操作员核对 |
| `initialMapping` | `Record<string, string>` |  |  |  | 初始映射关系 (targetFieldKey -> sourceColumnName) |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onmappingchange` | `((mapping: Record<string, string>) => void)` |  | 映射关系发生变更时的回调 |

### FieldRenderer

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/FieldRenderer.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `field` | `FieldDefinition` | 是 |  |  |  |
| `value` | `unknown` | 是 |  |  |  |
| `disabled` | `boolean` |  |  | `false` |  |
| `readonly` | `boolean` |  |  | `false` |  |
| `invalid` | `boolean` |  |  | `false` |  |
| `errorId` | `string` |  |  |  |  |
| `id` | `string` |  |  |  |  |
| `nativeSubmit` | `boolean` |  |  | `true` |  |
| `upload` | `UploadHandler` |  |  |  |  |
| `cancelUpload` | `UploadCancelHandler` |  |  |  |  |
| `fileReferenceMode` | `boolean` |  |  | `false` |  |
| `fileScopeKey` | `string \| number \| object` |  |  |  |  |
| `fieldProps` | `Record<string, unknown>` |  |  |  |  |
| `request` | `RemoteOptionsRequest` |  |  |  |  |
| `params` | `Record<string, unknown>` |  |  |  |  |
| `dependencies` | `readonly string[]` |  |  |  |  |
| `debounceTime` | `number` |  |  | `0` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `(val: unknown) => void` | 是 |  |
| `onUploadStateChange` | `(state: { busy: boolean; unresolved: boolean }) => void` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### FileBrowser

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/content/FileBrowser.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `data` | `FileBrowserData` |  |  |  |  |
| `init` | `FileBrowserInit` |  |  |  |  |
| `menuOptions` | `FileBrowserMenuOptions` |  |  |  |  |
| `mode` | `string` |  |  | `'table'` |  |
| `icons` | `((file: Record<string, unknown>, size: 'big' \| 'small') => string \| false) \| 'simple'` |  |  | `'simple'` |  |
| `readonly` | `boolean` |  |  | `true` |  |
| `words` | `Record<string, unknown>` |  |  |  |  |
| `fonts` | `boolean` |  |  | `false` |  |
| `class` | `string` |  |  | `''` |  |

### FileField

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/fields/FileField.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `value` | `string \| null` | 是 |  |  |  |
| `title` | `string` |  |  |  |  |

### FileList

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/content/FileList.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `files` | `FileItem[]` |  |  | `[]` |  |
| `state` | `BlockingDataStateKind` |  |  |  |  |
| `stateTitle` | `string` |  |  |  |  |
| `stateDescription` | `string` |  |  |  |  |
| `emptyTitle` | `string` |  |  |  |  |
| `emptyDescription` | `string` |  |  |  |  |
| `retry` | `() => void` |  |  |  |  |
| `retryLabel` | `string` |  |  |  |  |
| `loadingLabel` | `string` |  |  |  |  |
| `ondownload` | `FileActionHandler` |  |  |  |  |
| `onpreview` | `FileActionHandler` |  |  |  |  |
| `onremove` | `FileActionHandler` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

### FilterBuilder

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/FilterBuilder.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `fields` | `FieldDefinition[]` |  |  | `[]` |  |
| `filters` | `Filter[]` |  | $bindable | `[]` |  |
| `logicalOperator` | `'and' \| 'or'` |  | $bindable | `'and'` |  |
| `allowedOperators` | `readonly CrudOperator[]` |  |  | `undefined` | 宿主服务端只支持部分操作符时，限制编辑器可选项；默认沿用字段全量操作符。 |
| `fieldOperators` | `Readonly<Record<string, readonly CrudOperator[]>>` |  |  | `undefined` | 按字段进一步限制操作符，与全局白名单取交集；未列出的字段沿用全局限制。 |
| `allowedLogicalOperators` | `readonly ('and' \| 'or')[]` |  |  | `['and', 'or']` | 宿主只支持单一组合逻辑时（如扁平 AND 查询），限制逻辑选择；默认 AND/OR 都可用。 |
| `allowGroups` | `boolean` |  |  | `true` | 宿主不支持嵌套条件组时关闭新增入口；已保存的嵌套组仍会按白名单校验。 |
| `disabled` | `boolean` |  |  | `false` |  |
| `class` | `string` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onApply` | `(filters: Filter[]) => void` |  |  |
| `onReset` | `() => void` |  |  |
| `onInvalid` | `(issues: FilterEditorIssue[]) => void` |  |  |

### FilterDropdown

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/FilterDropdown.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` |  |  | `'Filter'` |  |
| `open` | `boolean` |  | $bindable | `false` |  |
| `active` | `boolean` |  |  |  |  |
| `value` | `unknown` |  | $bindable | `undefined` |  |
| `options` | `OptionItem[]` |  |  |  |  |
| `placeholder` | `string` |  |  | `'Search…'` |  |
| `applyLabel` | `string` |  |  | `'Apply'` |  |
| `resetLabel` | `string` |  |  | `'Reset'` |  |
| `align` | `'left' \| 'right'` |  |  | `'right'` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onapply` | `(value: unknown) => void` |  |  |
| `onreset` | `() => void` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |
| `trigger` | `Snippet` |  |  |

### FilterTagBar

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/FilterTagBar.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `filters` | `FilterTagItem[]` |  |  | `[]` |  |
| `storageKey` | `string` |  |  | `'svadmin_saved_filter_views'` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onremove` | `((filterId: string) => void)` |  |  |
| `onclear` | `(() => void)` |  |  |
| `onapplypreset` | `((preset: SavedPresetView) => void)` |  |  |

### FilterToolbar

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/content/FilterToolbar.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `query` | `string` |  | $bindable | `''` |  |
| `placeholder` | `string` |  |  |  |  |
| `clearLabel` | `string` |  |  |  |  |
| `advancedLabel` | `string` |  |  |  |  |
| `showSearch` | `boolean` |  |  | `true` |  |
| `activeFilterCount` | `number` |  |  | `0` |  |
| `advancedOpen` | `boolean` |  | $bindable | `false` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onClear` | `(() => void)` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `filters` | `Snippet` |  |  |
| `actions` | `Snippet` |  |  |
| `advanced` | `Snippet` |  |  |

### Flex

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/Flex.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `vertical` | `boolean` |  |  | `false` | 垂直主轴简写（等价于 direction = 'column'） |
| `direction` | `'row' \| 'column' \| 'row-reverse' \| 'column-reverse'` |  |  |  |  |
| `wrap` | `boolean \| 'nowrap' \| 'wrap' \| 'wrap-reverse'` |  |  | `false` |  |
| `justify` | `\| 'start' \| 'center' \| 'end' \| 'between' \| 'around' \| 'evenly' \| 'flex-start' \| 'flex-end' \| 'space-between' \| 'space-around' \| 'space-evenly' \| 'normal'` |  |  | `'normal'` |  |
| `align` | `\| 'start' \| 'center' \| 'end' \| 'baseline' \| 'stretch' \| 'flex-start' \| 'flex-end' \| 'normal'` |  |  | `'normal'` |  |
| `gap` | `FlexGap` |  |  | `'none'` |  |
| `flex` | `string \| number` |  |  |  |  |
| `inline` | `boolean` |  |  | `false` |  |
| `as` | `'div' \| 'section' \| 'nav' \| 'header' \| 'footer' \| 'main' \| 'ul' \| 'span'` |  |  | `'div'` |  |
| `class` | `string` |  |  | `''` |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### FloatButtonBackTop

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/FloatButtonBackTop.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `visibilityHeight` | `number` |  |  | `200` |  |
| `target` | `string \| HTMLElement \| Window` |  |  |  |  |
| `tooltip` | `string` |  |  |  |  |
| `duration` | `number` |  |  | `300` |  |
| `position` | `'bottom-right' \| 'bottom-left' \| 'top-right' \| 'top-left'` |  |  | `'bottom-right'` |  |
| `shape` | `'circle' \| 'square'` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onclick` | `() => void` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `icon` | `Snippet` |  |  |

### FloatButtonGroup

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/FloatButtonGroup.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `trigger` | `'click' \| 'hover'` |  |  | `'click'` | Trigger mode to open the button group |
| `open` | `boolean` |  | $bindable | `defaultOpen` | Two-way bindable open state |
| `defaultOpen` | `boolean` |  |  | `false` | Default open state |
| `shape` | `FloatButtonShape` |  |  | `'circle'` | Shape of the main button |
| `position` | `FloatButtonPosition` |  |  | `'bottom-right'` | Screen corner position |
| `placement` | `FloatButtonPlacement` |  |  |  | Direction to expand child buttons |
| `type` | `'default' \| 'primary'` |  |  | `'primary'` | Primary button style |
| `tooltip` | `string` |  |  |  | Tooltip hint |
| `ariaLabel` | `string` |  |  |  | Accessible label |
| `class` | `string` |  |  | `''` | Additional CSS classes |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onopenchange` | `(open: boolean) => void` |  | Callback when open state changes |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `icon` | `Snippet` |  | Custom main icon snippet |
| `closeIcon` | `Snippet` |  | Custom close icon snippet |
| `children` | `Snippet` |  | Child buttons slot |

### FooterToolbar

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/FooterToolbar.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `fixed` | `boolean` |  |  | `true` |  |
| `errors` | `FooterToolbarErrorItem[]` |  |  | `[]` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onErrorClick` | `((field: string) => void)` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `extra` | `Snippet` |  |  |
| `children` | `Snippet` |  |  |
| `renderContent` | `Snippet<[{ left: Snippet; right: Snippet; errors: FooterToolbarErrorItem[] }]>` |  |  |

### ForgotPasswordPage

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/ForgotPasswordPage.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` |  |  | `'Admin'` |  |

### Form

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/Form.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `name` | `string` |  |  |  |  |
| `form` | `FormInstance` |  |  |  |  |
| `model` | `Record<string, unknown>` |  | $bindable | `{}` |  |
| `initialValues` | `Record<string, unknown>` |  |  |  |  |
| `rules` | `Record<string, FormRule[]>` |  |  | `{}` |  |
| `layout` | `FormLayout` |  |  |  |  |
| `labelCol` | `ResponsiveFormColSpec` |  |  |  |  |
| `wrapperCol` | `ResponsiveFormColSpec` |  |  |  |  |
| `labelAlign` | `'left' \| 'right'` |  |  |  |  |
| `requiredSymbol` | `FormRequiredSymbol` |  |  |  |  |
| `requiredMark` | `FormRequiredSymbol` |  |  |  |  |
| `colon` | `boolean` |  |  | `true` |  |
| `feedback` | `boolean` |  |  | `false` |  |
| `hasFeedback` | `boolean` |  |  |  |  |
| `feedbackIcons` | `FormFeedbackIcons` |  |  |  |  |
| `validateMessages` | `FormValidateMessages` |  |  |  |  |
| `preserve` | `boolean` |  |  | `true` |  |
| `validateTrigger` | `FormValidateTrigger \| FormValidateTrigger[]` |  |  | `'submit'` |  |
| `validateDebounce` | `number` |  |  |  |  |
| `validateFirst` | `boolean \| 'parallel'` |  |  |  |  |
| `scrollToFirstError` | `FormScrollToFirstErrorOption` |  |  |  |  |
| `variant` | `ControlVariant` |  |  |  |  |
| `size` | `'mini' \| 'small' \| 'default' \| 'large'` |  |  | `'default'` |  |
| `disabled` | `boolean` |  |  |  |  |
| `autoLabelWidth` | `boolean` |  |  | `false` |  |
| `class` | `string` |  |  | `''` |  |
| `style` | `string` |  |  |  |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'Form'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'Form'>>` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onValuesChange` | `(changedValues: Record<string, unknown>, allValues: Record<string, unknown>) => void` |  |  |
| `onFieldsChange` | `(changedFields: FormFieldData[], allFields: FormFieldData[]) => void` |  |  |
| `onsubmit` | `(values: Record<string, unknown>) => void \| Promise<void>` |  |  |
| `onFinish` | `(values: Record<string, unknown>) => void \| Promise<void>` |  |  |
| `onsubmitFailed` | `(errors: Record<string, string>) => void` |  |  |
| `onFinishFailed` | `(errors: Record<string, string>) => void` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `footer` | `Snippet` |  |  |
| `children` | `Snippet` |  |  |

#### 组件级设计令牌（Component Tokens）

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `labelColor` | `--svadmin-form-label-color` | `var(--foreground)` | 表单标签文字色 |
| `labelFontSize` | `--svadmin-form-label-font-size` | `var(--svadmin-text-body)` | 表单标签字号 |

### FormDependency

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/FormDependency.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `name` | `ProFormFieldName \| readonly ProFormFieldName[]` | 是 |  |  | Field name, nested NamePath, or list of NamePaths to observe |
| `values` | `Record<string, unknown>` |  |  |  | Form values dictionary containing monitored field keys; falls back to AutoForm context when omitted. |
| `clearOnChange` | `readonly ProFormFieldName[]` |  |  |  | Field keys to automatically clear when watched dependencies change |
| `loadOptions` | `((watched: Record<string, unknown>, signal: AbortSignal) => Promise<unknown[]>)` |  |  |  | 异步选项加载器：自动处理防抖、AbortSignal 与防竞态 |
| `debounce` | `number` |  |  | `0` | 依赖变更后触发异步加载的防抖间隔（毫秒） |
| `ignoreFormListField` | `boolean` |  |  | `false` | 在 'ProFormList' 行作用域内是否忽略行级局部上下文、直接监听顶层全局表单字段（默认 'false'） |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onClearFields` | `(keys: string[]) => void` |  | Optional handler when clearOnChange triggers outside AutoForm context |
| `onDependencyChange` | `((watched: Record<string, unknown>, previous: Record<string, unknown>) => void)` |  | 监听字段发生变化时回调（不含首次挂载） |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet<[Record<string, unknown>, FormDependencyAsyncState]>` |  | Render snippet invoked with the watched subset of values and optional async state |

### FormDirtyDiffModal

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/FormDirtyDiffModal.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |  |
| `id` | `string` |  |  |  |  |
| `title` | `string` |  |  |  |  |
| `changes` | `readonly FormDirtyFieldChange[]` | 是 |  |  |  |
| `locale` | `'zh-CN' \| 'en-US' \| string` |  |  | `'zh-CN'` |  |
| `confirmLoading` | `boolean` |  |  | `false` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onConfirm` | `(() => void \| Promise<void>)` |  |  |
| `onCancel` | `(() => void)` |  |  |
| `onRevertField` | `((field: string, beforeValue: unknown) => void)` |  |  |

### FormEditableTableField

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/FormEditableTableField.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `field` | `FieldDefinition` | 是 |  |  |  |
| `value` | `unknown` | 是 |  |  |  |
| `disabled` | `boolean` |  |  | `false` |  |
| `invalid` | `boolean` |  |  | `false` |  |
| `errorId` | `string` |  |  |  |  |
| `validateRows` | `EditableTableRowsValidator` |  |  |  |  |
| `rowKey` | `string` |  |  |  |  |
| `allowAdd` | `boolean` |  |  |  |  |
| `allowDelete` | `boolean` |  |  |  |  |
| `enableMatrixPaste` | `boolean` |  |  |  |  |
| `editableMode` | `'always' \| 'single' \| 'multiple' \| 'cell'` |  |  | `'always'` |  |
| `title` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `(next: Record<string, unknown>[]) => void` | 是 |  |

### FormItem

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/FormItem.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `id` | `string` |  |  |  |  |
| `field` | `FormNamePath` |  |  |  |  |
| `name` | `FormNamePath` |  |  |  |  |
| `label` | `string \| Snippet` |  |  |  |  |
| `tooltip` | `string \| { title?: string } \| Snippet` |  |  |  |  |
| `initialValue` | `unknown` |  |  |  |  |
| `rules` | `FormRule[]` |  |  | `[]` |  |
| `required` | `boolean` |  |  | `false` |  |
| `colon` | `boolean` |  |  |  |  |
| `dependencies` | `FormNamePath[]` |  |  | `[]` |  |
| `validateTrigger` | `FormValidateTrigger \| FormValidateTrigger[]` |  |  |  |  |
| `validateDebounce` | `number` |  |  |  |  |
| `validateDebounceMs` | `number` |  |  |  |  |
| `asyncValidator` | `((value: unknown, signal: AbortSignal) => Promise<string \| null>)` |  |  |  |  |
| `validateFirst` | `boolean \| 'parallel'` |  |  |  |  |
| `help` | `string \| Snippet` |  |  |  |  |
| `extra` | `string \| Snippet` |  |  |  |  |
| `validateStatus` | `'success' \| 'warning' \| 'error' \| 'validating'` |  |  |  |  |
| `feedback` | `boolean` |  |  |  |  |
| `hasFeedback` | `boolean` |  |  |  |  |
| `feedbackIcons` | `FormFeedbackIcons` |  |  |  |  |
| `preserve` | `boolean` |  |  |  |  |
| `disabled` | `boolean` |  |  |  |  |
| `labelCol` | `ResponsiveFormColSpec` |  |  |  |  |
| `wrapperCol` | `ResponsiveFormColSpec` |  |  |  |  |
| `errorDisplay` | `'inline' \| 'popover'` |  |  | `'inline'` | Validation message layout: ''inline'' (default) or ''popover'' (zero row-height shift for dense toolbars & editable cells). |
| `getValueProps` | `((storeValue: unknown) => unknown)` |  |  |  | Synchronous store -> control projection (e.g., epoch ms -> formatted string or '{ checked }'). |
| `normalize` | `((value: unknown, prevValue: unknown, allValues: Record<string, unknown>) => unknown)` |  |  |  | Synchronous control -> store normalization on every change (e.g., trim, uppercase, CSV array). |
| `noStyle` | `boolean` |  |  | `false` |  |
| `class` | `string` |  |  | `''` |  |
| `style` | `string` |  |  |  |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'FormItem'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'FormItem'>>` |  |  |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet<[{ value: unknown; valueProps: Record<string, unknown>; error: string; invalid: boolean; disabled: boolean; size: 'mini' \| 'small' \| 'default' \| 'large'; inputId: string; describedBy: string; setValue: (next: unknown) => void; validate: () => Promise<string>; }]>` |  |  |

### FormList

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/FormList.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `items` | `unknown` |  | $bindable | `undefined` |  |
| `value` | `unknown` |  | $bindable | `undefined` |  |

### FormProvider

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/FormProvider.svelte`

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onFormChange` | `(name: string, info: FormChangeInfo) => void` |  |  |
| `onFormFinish` | `(name: string, info: FormFinishInfo) => void \| Promise<void>` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### FormulaField

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/FormulaField.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `label` | `string` |  |  |  |  |
| `formula` | `string` | 是 |  |  |  |
| `scope` | `FormulaScope` |  |  | `{}` |  |
| `precision` | `number` |  |  | `2` |  |
| `prefix` | `string` |  |  | `''` |  |
| `suffix` | `string` |  |  | `''` |  |
| `placeholder` | `string` |  |  | `'0.00'` |  |
| `showFormulaTooltip` | `boolean` |  |  | `true` |  |
| `allowManualOverride` | `boolean` |  |  | `false` |  |
| `manualValue` | `(number \| string)` |  | $bindable | `undefined` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `((computedValue: number \| null, isManual: boolean) => void)` |  |  |

### FreshnessPill

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/DataFreshnessIndicator.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `lastUpdated` | `Date \| string \| number` | 是 |  |  | 上次同步时间点 |
| `staleThresholdMs` | `number` |  |  | `60000` | 过期告警阈值（毫秒），默认 60000 (1分钟) |
| `pollInterval` | `PollInterval` |  |  | `30` | 自动轮询周期（秒），0 表示手动刷新 |
| `loading` | `boolean` |  |  | `false` | 是否处于数据同步中 |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onintervalchange` | `((interval: PollInterval) => void)` |  | 切换轮询周期回调 |
| `onsyncnow` | `(() => Promise<void> \| void)` |  | 手动立即同步回调 |

### FullscreenButton

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/FullscreenButton.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `target` | `HTMLElement` |  |  |  |  |
| `title` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `((isFullscreen: boolean) => void)` |  |  |

### FullScreenButton

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/FullscreenButton.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `target` | `HTMLElement` |  |  |  |  |
| `title` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `((isFullscreen: boolean) => void)` |  |  |

### FullscreenDashboardLayout

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/DataScreenContainer.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `width` | `number` |  |  | `1920` |  |
| `height` | `number` |  |  | `1080` |  |
| `title` | `string` |  |  |  |  |
| `subtitle` | `string` |  |  |  |  |
| `showFullscreenButton` | `boolean` |  |  | `true` |  |
| `showTechBorders` | `boolean` |  |  | `true` |  |
| `class` | `string` |  |  | `''` |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `header` | `Snippet` |  |  |
| `children` | `Snippet` |  |  |

### FunnelChart

- 包入口：`@svadmin/charts` · 源码：`packages/charts/src/components/FunnelChart.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `data` | `Stage[]` |  |  | `[]` |  |
| `config` | `ChartConfig` |  |  |  |  |
| `width` | `number` |  |  | `320` |  |
| `stageHeight` | `number` |  |  | `52` |  |
| `gap` | `number` |  |  | `6` |  |
| `showValue` | `boolean` |  |  | `true` |  |
| `showTooltip` | `boolean` |  |  | `true` |  |
| `showExport` | `boolean` |  |  | `false` |  |
| `showDataTable` | `boolean` |  |  | `false` |  |
| `exportFilename` | `string` |  |  | `'funnel-chart'` |  |
| `loading` | `boolean` |  |  | `false` |  |
| `error` | `string \| boolean \| Error \| null` |  |  | `null` |  |
| `emptyText` | `string` |  |  |  |  |
| `locale` | `string` |  |  |  |  |
| `dir` | `ChartDir` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onretry` | `() => void` |  |  |
| `onSelect` | `(stage: Stage, index: number) => void` |  |  |

### GanttChart

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/GanttChart.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `tasks` | `GanttTask[]` |  |  | `[]` |  |
| `totalDays` | `number` |  |  | `14` |  |
| `dayLabelPrefix` | `string` |  |  | `'D'` |  |
| `zoomScale` | `GanttZoomScale` |  |  | `'day'` |  |
| `showControls` | `boolean` |  |  | `false` |  |
| `enableExport` | `boolean` |  |  | `false` |  |
| `loading` | `boolean` |  |  | `false` |  |
| `error` | `string` |  |  |  |  |
| `ariaLabel` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onselecttask` | `(task: GanttTask) => void` |  |  |
| `onreschedule` | `(params: { task: GanttTask; startDay: number; durationDays: number }) => void` |  |  |
| `onRetry` | `() => void` |  |  |

### GatewayRouteEditor

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/GatewayRouteEditor.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `route` | `GatewayRouteConfig` |  |  | `defaultRoute` |  |
| `title` | `string` |  |  | `'微服务 API 网关路由编排'` |  |
| `subtitle` | `string` |  |  | `'配置端点路径匹配、目标微服务集群分发与金丝雀灰度流量分流'` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onsave` | `(route: GatewayRouteConfig) => void \| Promise<void>` |  |  |
| `ontest` | `(testPath: string) => boolean \| Promise<boolean>` |  |  |
| `ondelete` | `() => void` |  |  |

### GaugeChart

- 包入口：`@svadmin/charts` · 源码：`packages/charts/src/components/GaugeChart.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `value` | `number` | 是 |  |  | Current numeric metric value |
| `min` | `number` |  |  | `0` | Minimum gauge value (default: 0) |
| `max` | `number` |  |  | `100` | Maximum gauge value (default: 100) |
| `unit` | `string` |  |  | `''` | Unit suffix (e.g. '%', 'MB/s', 'req/s', 'ms', '°C') |
| `label` | `string` |  |  |  | Metric title / label |
| `subtext` | `string` |  |  |  | Subtitle or contextual note (e.g. 'Target: < 80%', 'Peak: 95%') |
| `type` | `GaugeType` |  |  | `'half'` | Gauge arc span type: 'half' (180° semi-circle), 'arc' (240° speedometer), 'circle' (270° wide arc) |
| `mode` | `GaugeMode` |  |  | `'progress'` | Display mode: 'progress' (filled progress arc), 'needle' (classic indicator needle), 'both' |
| `thresholds` | `GaugeThreshold[]` |  |  |  | Custom threshold intervals. Defaults to 60%/85%/100% of [min, max] |
| `target` | `number` |  |  |  | Benchmark target line value (e.g. SLA target 80) |
| `targetLabel` | `string` |  |  |  | Target label (default: 'Target') |
| `ticks` | `number \| number[]` |  |  | `5` | Number of tick marks or custom tick values |
| `showTicks` | `boolean` |  |  | `true` | Whether to show tick marks (default: true) |
| `showTickLabels` | `boolean` |  |  | `true` | Whether to show min/max tick labels (default: true) |
| `size` | `'sm' \| 'md' \| 'lg' \| number` |  |  | `'md'` | Gauge size preset ('sm' \| 'md' \| 'lg') or numeric width (default: 'md' / 220) |
| `thickness` | `number` |  |  | `14` | Stroke thickness for the gauge arc track (default: 14) |
| `strokeWidth` | `number` |  |  |  | Custom stroke width for the gauge arc track (alias for thickness) |
| `format` | `((val: number) => string)` |  |  |  | Custom value formatter (legacy alias for formatter) |
| `formatter` | `((val: number) => string)` |  |  |  | Custom value formatter |
| `color` | `string` |  |  |  | Explicit stroke color override |
| `showBadge` | `boolean` |  |  | `true` | Whether to display current status badge below value (default: true) |
| `bordered` | `boolean` |  |  | `true` | Whether to render outer card border and surface background (default: true) |
| `showTooltip` | `boolean` |  |  | `true` | Whether to show interactive tooltip on hover (default: true) |
| `showExport` | `boolean` |  |  | `false` |  |
| `showDataTable` | `boolean` |  |  | `false` |  |
| `exportFilename` | `string` |  |  | `'gauge-chart'` |  |
| `class` | `string` |  |  | `''` | Additional CSS classes for the outer container |
| `locale` | `string` |  |  |  |  |
| `dir` | `ChartDir` |  |  |  |  |
| `loading` | `boolean` |  |  | `false` |  |
| `error` | `string \| boolean \| Error \| null` |  |  | `null` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onretry` | `(() => void)` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `footer` | `Snippet` |  | Optional bottom actions or extra details slot |

### GeoMapChart

- 包入口：`@svadmin/charts` · 源码：`packages/charts/src/components/GeoMapChart.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `regions` | `GeoRegionDatum[]` |  |  | `[]` |  |
| `points` | `GeoBubbleDatum[]` |  |  | `[]` |  |
| `map` | `'custom' \| 'world' \| 'china'` |  |  | `'custom'` |  |
| `features` | `readonly GeoFeaturePolygon[]` |  |  |  |  |
| `geojson` | `GeoJsonFeatureCollection` |  |  |  |  |
| `projection` | `GeoProjectionType` |  |  | `'equirectangular'` |  |
| `viewBox` | `string` |  |  | `'0 0 400 240'` |  |
| `height` | `number` |  |  | `260` |  |
| `locale` | `string` |  |  |  |  |
| `dir` | `ChartDir` |  |  |  |  |
| `showTooltip` | `boolean` |  |  | `true` |  |
| `showExport` | `boolean` |  |  | `false` |  |
| `showDataTable` | `boolean` |  |  | `false` |  |
| `exportFilename` | `string` |  |  | `'geo-map'` |  |
| `loading` | `boolean` |  |  | `false` |  |
| `error` | `string \| boolean \| Error \| null` |  |  | `null` |  |
| `emptyText` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onretry` | `(() => void)` |  |  |
| `onRegionClick` | `(region: GeoRegionDatum) => void` |  |  |
| `onSelect` | `(region: GeoRegionDatum) => void` |  |  |

### GeoScatterMap

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/GeoScatterMap.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` |  |  |  |  |
| `subtitle` | `string` |  |  |  |  |
| `regions` | `GeoRegionData[]` |  |  | `undefined` |  |
| `metricLabel` | `string` |  |  |  |  |
| `selectedRegionId` | `string` |  |  | `undefined` |  |
| `showBubbles` | `boolean` |  |  | `true` |  |
| `geoJson` | `GeoScatterFeatureCollection` |  |  | `undefined` |  |
| `atlas` | `string \| GeoAtlasInput` |  |  | `undefined` |  |
| `atlasFetcher` | `typeof fetch` |  |  | `undefined` |  |
| `projection` | `GeoProjectionType` |  |  | `'equirectangular'` |  |
| `zoomable` | `boolean` |  |  | `true` |  |
| `pannable` | `boolean` |  |  | `true` |  |
| `loading` | `boolean` |  |  | `false` |  |
| `error` | `string \| boolean \| Error \| null` |  |  | `null` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onretry` | `(() => void)` |  |  |
| `onSelectRegion` | `((region: GeoRegionData) => void)` |  |  |

### GlobalCommandOmnibar

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/OmnibarCommandPalette.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |  |
| `shortcutKey` | `string` |  |  | `'k'` |  |
| `placeholder` | `string` |  |  | `'输入命令、查找页面或搜索实体资源… (⌘K)'` |  |
| `emptyText` | `string` |  |  | `'未找到匹配的命令或资源'` |  |
| `items` | `CommandPaletteItem[]` |  |  | `[ { id: 'nav-dashboard', title: '运营与财务仪表盘', category: 'navigation', categoryLabel: '系统导航', description: '高管大屏与实时多维指标看板', shortcut: 'G D' }, { id: 'nav-users', title: '用户与组织架构管理', category: 'navigation', categoryLabel: '系统导航', description: '多租户员工、部门与岗位授权', shortcut: 'G U' }, { id: 'nav-audit', title: '安全审计与合规追溯', category: 'navigation', categoryLabel: '系统导航', description: '数据变更前/后对比与高危命令日志', shortcut: 'G A' }, { id: 'act-new-order', title: '新建采购审批流', category: 'actions', categoryLabel: '快捷操作', description: '发起大额资金划转与双人复核工单', shortcut: '⌘ N', badge: '审批' }, { id: 'act-export', title: '导出全量报表数据', category: 'actions', categoryLabel: '快捷操作', description: '按脱敏合规格式生成 CSV / XLSX', shortcut: '⌘ E' }, { id: 'res-order-88', title: '订单 #ORD-2026-9882 (未结算)', category: 'resources', categoryLabel: '业务实体', description: '金额 ¥48,200 · 客户: 华东智能电网', badge: '进行中' }, { id: 'res-cust-12', title: '客户: 智汇能源物联科技有限公司', category: 'resources', categoryLabel: '业务实体', description: '战略级签约企业 · 租户代码: CUST-ZH01' }, { id: 'ai-explain', title: 'AI 智能规则解读', category: 'ai', categoryLabel: '智能助手', description: '将当前复杂 SQL 或筛选表达式解释为白话', badge: 'AI' }, ]` |  |
| `recentItemIds` | `string[]` |  |  |  |  |
| `enableAiSuggestions` | `boolean` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onSelect` | `((item: CommandPaletteItem) => void)` |  |  |
| `onClose` | `(() => void)` |  |  |

### GlobalNoticeDrawer

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/NotificationDrawer.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |  |
| `items` | `NotificationItem[]` |  | $bindable | `[]` |  |
| `dndEnabled` | `boolean` |  | $bindable | `false` |  |
| `hasMore` | `boolean` |  |  | `false` |  |
| `loadingMore` | `boolean` |  |  | `false` |  |
| `loadMore` | `() => void \| Promise<void>` |  |  |  |  |
| `loadMoreText` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onClose` | `() => void \| Promise<void>` |  |  |
| `onItemClick` | `(item: NotificationItem) => void \| Promise<void>` |  |  |
| `onMarkAllRead` | `() => void \| Promise<void>` |  |  |
| `onClearRead` | `() => void \| Promise<void>` |  |  |
| `onToggleDnd` | `(enabled: boolean) => void \| Promise<void>` |  |  |
| `onAction` | `(actionId: string, item: NotificationItem) => void \| Promise<void>` |  |  |
| `onError` | `(error: unknown) => void` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `customItem` | `Snippet<[{ item: NotificationItem; index: number }]>` |  |  |

### GlobalShortcuts

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/GlobalShortcuts.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |  |
| `shortcuts` | `ShortcutItem[]` |  |  | `[]` |  |
| `enableBuiltins` | `boolean` |  |  | `true` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onAction` | `(shortcutId: string) => void` |  |  |

### GraphChart

- 包入口：`@svadmin/charts` · 源码：`packages/charts/src/components/GraphChart.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `data` | `GraphData` | 是 |  |  |  |
| `config` | `ChartConfig` |  |  |  |  |
| `height` | `number` |  |  | `300` |  |
| `width` | `number` |  |  | `520` |  |
| `linkDistance` | `number` |  |  | `90` |  |
| `charge` | `number` |  |  | `-220` |  |
| `directed` | `boolean` |  |  | `true` |  |
| `showEdgeLabels` | `boolean` |  |  | `false` |  |
| `showTooltip` | `boolean` |  |  | `true` |  |
| `showExport` | `boolean` |  |  | `false` |  |
| `exportFilename` | `string` |  |  | `'graph-chart'` |  |
| `loading` | `boolean` |  |  | `false` |  |
| `error` | `string \| boolean \| Error \| null` |  |  | `null` |  |
| `emptyText` | `string` |  |  |  |  |
| `locale` | `string` |  |  |  |  |
| `format` | `(value: number) => string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onretry` | `() => void` |  |  |
| `onselect` | `(node: GraphNode) => void` |  |  |
| `onSelect` | `(node: GraphNode) => void` |  |  |

### GrayReleaseManager

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/FeatureFlagStudio.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `flags` | `FeatureFlag[]` |  |  | `[]` |  |
| `registry` | `FeatureFlagRegistry` |  |  | `createFeatureFlagRegistry()` |  |
| `class` | `string` |  |  | `''` |  |
| `showSimulator` | `boolean` |  |  | `true` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onChange` | `(flag: FeatureFlag) => void` |  |  |
| `onKillSwitchTriggered` | `(flag: FeatureFlag) => void` |  |  |

### Grid

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/Grid.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `columns` | `number \| 'auto'` |  |  | `'auto'` |  |
| `cols` | `number \| ResponsiveCols` |  |  |  |  |
| `collapsed` | `boolean` |  |  | `false` |  |
| `collapsedRows` | `number` |  |  | `1` |  |
| `minItemWidth` | `string` |  |  | `'12rem'` |  |
| `smColumns` | `number \| 'auto'` |  |  |  |  |
| `mdColumns` | `number \| 'auto'` |  |  |  |  |
| `lgColumns` | `number \| 'auto'` |  |  |  |  |
| `xlColumns` | `number \| 'auto'` |  |  |  |  |
| `gap` | `Gap` |  |  | `'md'` |  |
| `rowGap` | `Gap` |  |  |  |  |
| `colGap` | `Gap` |  |  |  |  |
| `align` | `'start' \| 'center' \| 'end' \| 'stretch'` |  |  | `'stretch'` |  |
| `class` | `string` |  |  | `''` |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### GridCell

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/GridCell.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `span` | `ResponsiveGridNumber` |  |  | `1` |  |
| `rowSpan` | `number` |  |  | `1` |  |
| `offset` | `ResponsiveGridNumber` |  |  | `0` |  |
| `suffix` | `boolean` |  |  | `false` |  |
| `class` | `string` |  |  | `''` |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### GridItem

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/GridCell.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `span` | `ResponsiveGridNumber` |  |  | `1` |  |
| `rowSpan` | `number` |  |  | `1` |  |
| `offset` | `ResponsiveGridNumber` |  |  | `0` |  |
| `suffix` | `boolean` |  |  | `false` |  |
| `class` | `string` |  |  | `''` |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### GroupedTable

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/GroupedTable.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `columns` | `TableColumn<T>[]` | 是 |  |  |  |
| `rows` | `T[]` | 是 |  |  |  |
| `rowKey` | `(row: T, index: number) => string \| number` |  |  |  |  |
| `caption` | `string` |  |  |  |  |
| `emptyText` | `string` |  |  |  |  |
| `striped` | `boolean` |  |  | `false` |  |
| `bordered` | `boolean` |  |  | `false` |  |
| `stickyHeader` | `boolean` |  |  | `false` |  |
| `class` | `string` |  |  |  |  |

### GroupFormTemplate

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/templates/GroupFormTemplate.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` | 是 |  |  |  |
| `description` | `string` |  |  |  |  |
| `groups` | `FormGroupSection[]` |  |  | `[]` |  |
| `values` | `Record<string, unknown>` |  | $bindable | `{}` |  |
| `summaryItems` | `DescriptionItem[]` |  |  |  |  |
| `submitText` | `string` |  |  |  |  |
| `cancelText` | `string` |  |  |  |  |
| `showResult` | `boolean` |  |  | `false` |  |
| `resultTitle` | `string` |  |  |  |  |
| `resultSubtitle` | `string` |  |  |  |  |
| `pageId` | `string` |  |  | `'group-form'` |  |
| `width` | `'narrow' \| 'default' \| 'wide'` |  |  | `'default'` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onsubmit` | `(values: Record<string, unknown>) => void \| Promise<void>` |  |  |
| `oncancel` | `() => void` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |
| `form` | `Snippet` |  |  |
| `summary` | `Snippet` |  |  |
| `footer` | `Snippet` |  |  |

### HandoverChecklistDrawer

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/EmployeeOffboardingAuditor.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `employee` | `OffboardingEmployee` | 是 |  |  |  |
| `items` | `OffboardingItem[]` |  |  | `[]` |  |
| `signoffStatus` | `SignoffStatus` |  |  | `{ hrApproved: false, managerApproved: false, itApproved: false, financeApproved: false, }` |  |
| `canSignoff` | `boolean` |  |  | `true` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onItemStatusChange` | `(item: OffboardingItem, newStatus: OffboardingItemStatus, reason?: string) => void` |  |  |
| `onSignoff` | `(role: 'hr' \| 'manager' \| 'it' \| 'finance') => void` |  |  |
| `onExportAuditReport` | `() => void` |  |  |

### Header

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/Header.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` |  |  | `'Admin'` |  |
| `showThemeToggle` | `boolean` |  |  | `false` |  |
| `showThemeSettings` | `boolean` |  |  | `true` |  |
| `showFullscreen` | `boolean` |  |  | `false` |  |
| `showNotifications` | `boolean` |  |  | `true` |  |
| `notificationItems` | `NotificationItem[]` |  |  |  |  |
| `notificationUnreadCount` | `number` |  |  |  |  |
| `notificationHasMore` | `boolean` |  |  | `false` |  |
| `notificationLoadingMore` | `boolean` |  |  | `false` |  |
| `showBreadcrumbs` | `boolean` |  |  | `true` |  |
| `breadcrumbRender` | `Snippet<[{ path: string }]> \| false` |  |  |  |  |
| `headerTitleRender` | `Snippet<[{ title: string }]> \| string` |  |  |  |  |
| `showBrand` | `boolean` |  |  | `false` |  |
| `brandHref` | `string` |  |  | `'#/'` |  |
| `fixedHeader` | `boolean` |  |  | `true` |  |
| `avatarProps` | `LayoutAvatarProps` |  |  |  |  |
| `appList` | `readonly AppListItem[]` |  |  |  |  |
| `appListTitle` | `string` |  |  |  |  |
| `showSearch` | `boolean` |  |  | `true` |  |
| `siteUrl` | `string` |  |  |  |  |
| `menu` | `MenuItem[]` |  |  |  |  |
| `showLock` | `boolean` |  |  | `false` |  |
| `showLocaleSwitcher` | `boolean` |  |  | `true` |  |
| `identity` | `Identity \| null` |  |  | `null` |  |
| `tenants` | `Tenant[]` |  |  |  |  |
| `currentTenantId` | `string` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onnotificationloadmore` | `() => void \| Promise<void>` |  |  |
| `onnotificationread` | `(item: NotificationItem) => void \| Promise<void>` |  |  |
| `onnotificationreadall` | `() => void \| Promise<void>` |  |  |
| `onnotificationopen` | `(item: NotificationItem) => void \| Promise<void>` |  |  |
| `onSearchClick` | `() => void` |  |  |
| `onlock` | `() => void` |  |  |
| `onLogout` | `() => void` |  |  |
| `onNavigate` | `(path: string) => void` |  |  |
| `onThemeSettingsClick` | `(() => void)` |  |  |
| `onTenantSwitch` | `((tenantId: string) => void)` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `headerContentRender` | `Snippet` |  |  |
| `topNavigation` | `Snippet` |  |  |
| `children` | `Snippet` |  |  |
| `rightActions` | `Snippet` |  |  |
| `actionsRender` | `Snippet` |  |  |
| `rightContentRender` | `Snippet` |  |  |

### HeatmapChart

- 包入口：`@svadmin/charts` · 源码：`packages/charts/src/components/HeatmapChart.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `data` | `Cell[]` |  |  | `[]` |  |
| `config` | `ChartConfig` |  |  |  |  |
| `xLabels` | `string[]` |  |  |  |  |
| `yLabels` | `string[]` |  |  |  |  |
| `cellSize` | `number` |  |  | `36` |  |
| `gap` | `number` |  |  | `4` |  |
| `max` | `number` |  |  |  |  |
| `format` | `(value: number) => string` |  |  |  |  |
| `showTooltip` | `boolean` |  |  | `true` |  |
| `showExport` | `boolean` |  |  | `false` |  |
| `showDataTable` | `boolean` |  |  | `false` |  |
| `exportFilename` | `string` |  |  | `'heatmap-chart'` |  |
| `loading` | `boolean` |  |  | `false` |  |
| `error` | `string \| boolean \| Error \| null` |  |  | `null` |  |
| `emptyText` | `string` |  |  |  |  |
| `locale` | `string` |  |  |  |  |
| `dir` | `ChartDir` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onretry` | `() => void` |  |  |
| `onSelect` | `(cell: Cell) => void` |  |  |

### HighlightText

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/HighlightText.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `text` | `string` | 是 |  |  |  |
| `query` | `string \| readonly string[]` |  |  |  | One term or a list of terms to highlight. |
| `keyword` | `string \| readonly string[]` |  |  |  | Keyword alias for query |
| `keywords` | `string \| readonly string[]` |  |  |  | Keywords alias for query |
| `caseSensitive` | `boolean` |  |  | `false` |  |
| `wholeWord` | `boolean` |  |  | `false` |  |
| `class` | `string` |  |  | `''` |  |
| `highlightClass` | `string` |  |  | `''` | Overrides the '<mark>' styling without leaving the semantic token system. |
| `highlightClassName` | `string` |  |  | `''` | Alias for highlightClass |

### HistogramChart

- 包入口：`@svadmin/charts` · 源码：`packages/charts/src/components/HistogramChart.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `values` | `number[]` |  |  | `[]` |  |
| `bins` | `number` |  |  | `6` |  |
| `width` | `number` |  |  | `480` |  |
| `height` | `number` |  |  | `220` |  |
| `locale` | `string` |  |  |  |  |
| `dir` | `ChartDir` |  |  |  |  |
| `showTooltip` | `boolean` |  |  | `true` |  |
| `showExport` | `boolean` |  |  | `false` |  |
| `showDataTable` | `boolean` |  |  | `false` |  |
| `exportFilename` | `string` |  |  | `'histogram-chart'` |  |
| `loading` | `boolean` |  |  | `false` |  |
| `error` | `string \| boolean \| Error \| null` |  |  | `null` |  |
| `emptyText` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onretry` | `() => void` |  |  |

### HmacSignatureCalculator

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/HmacSignatureCalculator.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `defaultSecret` | `string` |  |  | `'whsec_test_secret_key_8848'` |  |
| `defaultBody` | `string` |  |  | `'{"event":"order.paid","amount":100}'` |  |
| `algorithm` | `HmacAlgorithm` |  |  | `'SHA-256'` |  |
| `class` | `string` |  |  | `''` |  |

### HotkeysGuideModal

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/HotkeysHelpModal.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |  |
| `hotkeys` | `HotkeysHelpEntry[]` |  |  | `[ { id: '1', name: '打开全局命令栏', keys: ['Meta', 'K'], category: '全局导航', description: '快速搜索系统资源与功能' }, { id: '2', name: '唤醒快捷键指引', keys: ['?'], category: '全局导航', description: '查看系统所有快捷键' }, { id: '3', name: '返回上一级 / 关闭', keys: ['Escape'], category: '全局导航', description: '关闭弹窗或取消当前焦点' }, { id: '4', name: '刷新表格数据', keys: ['Meta', 'R'], category: '表格与视图', description: '重新加载当前视图记录' }, { id: '5', name: '批量选中所有行', keys: ['Meta', 'A'], category: '表格与视图', description: '全选表格当前页数据' }, { id: '6', name: '保存表单 / 提交', keys: ['Meta', 'S'], category: '表单与编辑', description: '保存当前正在编辑的记录' }, { id: '7', name: '撤销编辑', keys: ['Meta', 'Z'], category: '表单与编辑', description: '恢复至上一步状态' }, { id: '8', name: '重做编辑', keys: ['Meta', 'Shift', 'Z'], category: '表单与编辑', description: '重做已被撤销的操作' }, ]` |  |
| `title` | `string` |  |  | `'快捷键指引 (Keyboard Shortcuts)'` |  |
| `description` | `string` |  |  | `'使用键盘快捷键可以极大提升日常操作与数据录入效能'` |  |
| `enableGlobalTrigger` | `boolean` |  |  | `true` |  |
| `platform` | `'auto' \| 'mac' \| 'windows'` |  |  | `'auto'` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onOpenChange` | `(open: boolean) => void` |  |  |

### HotkeysHelpModal

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/HotkeysHelpModal.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |  |
| `hotkeys` | `HotkeysHelpEntry[]` |  |  | `[ { id: '1', name: '打开全局命令栏', keys: ['Meta', 'K'], category: '全局导航', description: '快速搜索系统资源与功能' }, { id: '2', name: '唤醒快捷键指引', keys: ['?'], category: '全局导航', description: '查看系统所有快捷键' }, { id: '3', name: '返回上一级 / 关闭', keys: ['Escape'], category: '全局导航', description: '关闭弹窗或取消当前焦点' }, { id: '4', name: '刷新表格数据', keys: ['Meta', 'R'], category: '表格与视图', description: '重新加载当前视图记录' }, { id: '5', name: '批量选中所有行', keys: ['Meta', 'A'], category: '表格与视图', description: '全选表格当前页数据' }, { id: '6', name: '保存表单 / 提交', keys: ['Meta', 'S'], category: '表单与编辑', description: '保存当前正在编辑的记录' }, { id: '7', name: '撤销编辑', keys: ['Meta', 'Z'], category: '表单与编辑', description: '恢复至上一步状态' }, { id: '8', name: '重做编辑', keys: ['Meta', 'Shift', 'Z'], category: '表单与编辑', description: '重做已被撤销的操作' }, ]` |  |
| `title` | `string` |  |  | `'快捷键指引 (Keyboard Shortcuts)'` |  |
| `description` | `string` |  |  | `'使用键盘快捷键可以极大提升日常操作与数据录入效能'` |  |
| `enableGlobalTrigger` | `boolean` |  |  | `true` |  |
| `platform` | `'auto' \| 'mac' \| 'windows'` |  |  | `'auto'` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onOpenChange` | `(open: boolean) => void` |  |  |

### HttpQuickRunner

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/ApiPlayground.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `defaultMethod` | `HttpMethod` |  |  | `'GET'` |  |
| `defaultUrl` | `string` |  |  | `'/api/v1/users?limit=10'` |  |
| `defaultHeaders` | `Record<string, string>` |  |  | `{ 'Content-Type': 'application/json', Authorization: 'Bearer sk_live_demo' }` |  |
| `defaultBody` | `string` |  |  | `''` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onrequest` | `((req: { method: HttpMethod; url: string; headers: Record<string, string>; body?: string; }) => Promise<ApiResponse> \| ApiResponse)` |  |  |

### I18nLanguagePackEditor

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/I18nLanguagePackEditor.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `targetLocale` | `string` |  |  | `'zh-CN'` |  |
| `initialEntries` | `I18nEntry[]` |  |  | `[ { key: 'common.save', namespace: 'common', defaultValue: 'Save', currentValue: '保存' }, { key: 'common.cancel', namespace: 'common', defaultValue: 'Cancel', currentValue: '取消' }, { key: 'common.delete', namespace: 'common', defaultValue: 'Delete', currentValue: '删除' }, { key: 'table.actions', namespace: 'table', defaultValue: 'Actions', currentValue: '操作' }, { key: 'table.filter', namespace: 'table', defaultValue: 'Filter', currentValue: '筛选' }, { key: 'auth.login', namespace: 'auth', defaultValue: 'Sign in', currentValue: '登录系统' }, ]` |  |
| `title` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onSavePatch` | `((locale: string, patch: Record<string, string>) => void)` |  |  |

### I18nStudio

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/I18nStudio.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `dictionaries` | `Record<string, Record<string, string>>` |  |  | `{}` | Map of locale to translation dictionary records |
| `sourceLocale` | `string` |  |  | `'zh-CN'` | Active source locale for reference (default: 'zh-CN') |
| `targetLocale` | `string` |  |  | `'en-US'` | Active target locale being translated (default: 'en-US') |
| `locales` | `string[]` |  |  | `['zh-CN', 'en-US', 'ja-JP', 'fr-FR']` | Supported locales list |
| `allowLiveApply` | `boolean` |  |  | `true` | Whether to allow hot-reloading translations directly into current runtime memory |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onSave` | `(dictionaries: Record<string, Record<string, string>>) => void \| Promise<void>` |  | Callback when user saves all translation modifications |
| `onApplyLive` | `(locale: string, dict: Record<string, string>) => void` |  | Callback when user live-applies translations |
| `onExport` | `(locale: string, dict: Record<string, string>) => void` |  | Callback when user exports dictionary |
| `onImport` | `(locale: string, dict: Record<string, string>) => void` |  | Callback when user imports dictionary |

### Icon

'<Icon name>' renders, in order: a registered component, a sprite symbol, or a remote SVG. Sprite output is server-rendered '<svg><use>', so SSR and CSP behave like any other inline SVG (no runtime style injection).

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/Icon.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `name` | `string` | 是 |  |  |  |
| `size` | `number \| string` |  |  | `16` |  |
| `label` | `string` |  |  |  | Accessible name; omit for decorative icons. |
| `class` | `string` |  |  |  |  |

### IconApprove

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/icons/IconApprove.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `size` | `number \| string` |  |  | `16` | Icon width and height in px or string |
| `color` | `string` |  |  | `'currentColor'` | Fill or stroke color |
| `strokeWidth` | `number` |  |  | `2` | Stroke width in px |
| `spin` | `boolean` |  |  | `false` | Whether the icon has continuous rotation |
| `class` | `string` |  |  | `''` | Additional CSS class names |
| `style` | `string` |  |  | `''` | Inline style string |

### IconAudit

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/icons/IconAudit.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `size` | `number \| string` |  |  | `16` | Icon width and height in px or string |
| `color` | `string` |  |  | `'currentColor'` | Fill or stroke color |
| `strokeWidth` | `number` |  |  | `2` | Stroke width in px |
| `spin` | `boolean` |  |  | `false` | Whether the icon has continuous rotation |
| `class` | `string` |  |  | `''` | Additional CSS class names |
| `style` | `string` |  |  | `''` | Inline style string |

### IconBilling

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/icons/IconBilling.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `size` | `number \| string` |  |  | `16` | Icon width and height in px or string |
| `color` | `string` |  |  | `'currentColor'` | Fill or stroke color |
| `strokeWidth` | `number` |  |  | `2` | Stroke width in px |
| `spin` | `boolean` |  |  | `false` | Whether the icon has continuous rotation |
| `class` | `string` |  |  | `''` | Additional CSS class names |
| `style` | `string` |  |  | `''` | Inline style string |

### IconCluster

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/icons/IconCluster.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `size` | `number \| string` |  |  | `16` | Icon width and height in px or string |
| `color` | `string` |  |  | `'currentColor'` | Fill or stroke color |
| `strokeWidth` | `number` |  |  | `2` | Stroke width in px |
| `spin` | `boolean` |  |  | `false` | Whether the icon has continuous rotation |
| `class` | `string` |  |  | `''` | Additional CSS class names |
| `style` | `string` |  |  | `''` | Inline style string |

### IconMonitor

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/icons/IconMonitor.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `size` | `number \| string` |  |  | `16` | Icon width and height in px or string |
| `color` | `string` |  |  | `'currentColor'` | Fill or stroke color |
| `strokeWidth` | `number` |  |  | `2` | Stroke width in px |
| `spin` | `boolean` |  |  | `false` | Whether the icon has continuous rotation |
| `class` | `string` |  |  | `''` | Additional CSS class names |
| `style` | `string` |  |  | `''` | Inline style string |

### IconReject

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/icons/IconReject.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `size` | `number \| string` |  |  | `16` | Icon width and height in px or string |
| `color` | `string` |  |  | `'currentColor'` | Fill or stroke color |
| `strokeWidth` | `number` |  |  | `2` | Stroke width in px |
| `spin` | `boolean` |  |  | `false` | Whether the icon has continuous rotation |
| `class` | `string` |  |  | `''` | Additional CSS class names |
| `style` | `string` |  |  | `''` | Inline style string |

### IconSeal

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/icons/IconSeal.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `size` | `number \| string` |  |  | `16` | Icon width and height in px or string |
| `color` | `string` |  |  | `'currentColor'` | Fill or stroke color |
| `strokeWidth` | `number` |  |  | `2` | Stroke width in px |
| `spin` | `boolean` |  |  | `false` | Whether the icon has continuous rotation |
| `class` | `string` |  |  | `''` | Additional CSS class names |
| `style` | `string` |  |  | `''` | Inline style string |

### IconSecurity

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/icons/IconSecurity.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `size` | `number \| string` |  |  | `16` | Icon width and height in px or string |
| `color` | `string` |  |  | `'currentColor'` | Fill or stroke color |
| `strokeWidth` | `number` |  |  | `2` | Stroke width in px |
| `spin` | `boolean` |  |  | `false` | Whether the icon has continuous rotation |
| `class` | `string` |  |  | `''` | Additional CSS class names |
| `style` | `string` |  |  | `''` | Inline style string |

### IconTenant

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/icons/IconTenant.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `size` | `number \| string` |  |  | `16` | Icon width and height in px or string |
| `color` | `string` |  |  | `'currentColor'` | Fill or stroke color |
| `strokeWidth` | `number` |  |  | `2` | Stroke width in px |
| `spin` | `boolean` |  |  | `false` | Whether the icon has continuous rotation |
| `class` | `string` |  |  | `''` | Additional CSS class names |
| `style` | `string` |  |  | `''` | Inline style string |

### IconWorkflow

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/icons/IconWorkflow.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `size` | `number \| string` |  |  | `16` | Icon width and height in px or string |
| `color` | `string` |  |  | `'currentColor'` | Fill or stroke color |
| `strokeWidth` | `number` |  |  | `2` | Stroke width in px |
| `spin` | `boolean` |  |  | `false` | Whether the icon has continuous rotation |
| `class` | `string` |  |  | `''` | Additional CSS class names |
| `style` | `string` |  |  | `''` | Inline style string |

### IdentityProviderManager

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/SsoConnectionStudio.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `connections` | `SsoConnection[]` |  |  | `[]` |  |
| `class` | `string` |  |  | `''` |  |
| `spEntityId` | `string` |  |  | `'https://auth.svadmin.internal/saml/metadata'` |  |
| `spAcsUrl` | `string` |  |  | `'https://auth.svadmin.internal/saml/acs'` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onSave` | `(conn: SsoConnection) => void` |  |  |
| `onDelete` | `(id: string) => void` |  |  |
| `onTest` | `(conn: SsoConnection) => Promise<{ success: boolean; message: string }>` |  |  |

### Image

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/Image.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `src` | `string` |  |  |  |  |
| `alt` | `string` |  |  | `''` |  |
| `title` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `width` | `string \| number` |  |  |  |  |
| `height` | `string \| number` |  |  |  |  |
| `fit` | `'cover' \| 'contain' \| 'fill' \| 'none'` |  |  | `'cover'` |  |
| `rounded` | `boolean` |  |  | `false` |  |
| `preview` | `boolean \| ImagePreviewConfig` |  |  | `false` |  |
| `loader` | `boolean \| Snippet` |  |  | `false` |  |
| `previewSrc` | `string` |  |  |  |  |
| `footerPosition` | `'inner' \| 'outer'` |  |  | `'outer'` |  |
| `fallback` | `string` |  |  |  |  |
| `placeholder` | `string \| Snippet` |  |  |  |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'Image'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'Image'>>` |  |  |  |  |
| `style` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onclick` | `(event: MouseEvent) => void` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |
| `error` | `Snippet` |  |  |
| `children` | `Snippet` |  |  |

### ImageCropModal

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/ImageCropModal.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `true` |  |
| `file` | `File \| Blob \| null` |  |  | `null` |  |
| `src` | `string` |  |  |  |  |
| `imageUrl` | `string` |  |  |  |  |
| `aspectRatio` | `number` |  |  | `1` |  |
| `zoom` | `number` |  | $bindable | `1` |  |
| `rotation` | `number` |  | $bindable | `0` |  |
| `grid` | `boolean` |  |  | `true` |  |
| `circularCrop` | `boolean` |  |  | `false` |  |
| `quality` | `number` |  |  | `0.92` |  |
| `outputType` | `string` |  |  | `'image/png'` |  |
| `outputName` | `string` |  |  |  |  |
| `title` | `string` |  |  | `'Crop image'` |  |
| `confirmLabel` | `string` |  |  | `'Apply crop'` |  |
| `cancelLabel` | `string` |  |  | `'Cancel'` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onConfirm` | `((file: File, blob: Blob) => void)` |  |  |
| `onCrop` | `((file: File) => void)` |  |  |
| `onCancel` | `(() => void)` |  |  |
| `onClose` | `(() => void)` |  |  |

### ImageCropper

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/ImageCropper.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `imageUrl` | `string` | 是 |  |  |  |
| `aspectRatio` | `number` |  | $bindable | `1` |  |
| `zoom` | `number` |  | $bindable | `1` |  |
| `rotation` | `number` |  | $bindable | `0` |  |
| `offsetX` | `number` |  | $bindable | `0` |  |
| `offsetY` | `number` |  | $bindable | `0` |  |
| `minZoom` | `number` |  |  | `0.5` |  |
| `maxZoom` | `number` |  |  | `4` |  |
| `wheelZoomStep` | `number` |  |  | `0.1` |  |
| `maxOutputDimension` | `number` |  |  | `1600` | 最大输出长边像素（默认 1600，按原图自然分辨率计算以避免缩略图失真） |
| `outputType` | `'image/png' \| 'image/jpeg' \| 'image/webp'` |  |  | `'image/png'` |  |
| `outputQuality` | `number` |  |  | `0.92` |  |
| `aspectPresets` | `readonly ImageCropperAspectPreset[]` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `oncrop` | `(croppedDataUrl: string) => void` |  |  |
| `oncancel` | `() => void` |  |  |

### ImageField

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/fields/ImageField.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `value` | `string \| null` | 是 |  |  |  |
| `alt` | `string` |  |  | `''` |  |
| `title` | `string` |  |  |  |  |
| `width` | `number` |  |  | `80` |  |
| `height` | `number` |  |  | `80` |  |
| `previewable` | `boolean` |  |  | `true` |  |
| `emptyLabel` | `string` |  |  | `'No image'` |  |
| `class` | `string` |  |  | `''` |  |

### ImagePreview

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/ImagePreview.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `src` | `string` | 是 |  |  |  |
| `alt` | `string` |  |  | `''` |  |
| `images` | `PreviewImage[]` |  |  | `[]` |  |
| `initialIndex` | `number` |  |  | `0` |  |
| `hideTrigger` | `boolean` |  |  | `false` |  |
| `open` | `boolean` |  | $bindable | `false` |  |
| `actionsLayout` | `string[]` |  |  |  |  |
| `scales` | `number[]` |  |  |  |  |
| `scaleStep` | `number` |  |  | `0.25` |  |
| `minScale` | `number` |  |  | `0.5` |  |
| `maxScale` | `number` |  |  | `3` |  |
| `maskClosable` | `boolean` |  |  | `true` |  |
| `closable` | `boolean` |  |  | `true` |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'ImagePreview'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'ImagePreview'>>` |  |  |  |  |
| `style` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onIndexChange` | `((current: number, prev: number) => void)` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |

### ImagePreviewGroup

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/ImagePreviewGroup.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `images` | `PreviewImage[]` |  |  | `[]` |  |
| `open` | `boolean` |  | $bindable | `false` |  |
| `current` | `number` |  |  |  |  |
| `scales` | `number[]` |  |  |  |  |
| `maskClosable` | `boolean` |  |  |  |  |
| `closable` | `boolean` |  |  |  |  |
| `actionsLayout` | `string[]` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onChange` | `((current: number, prevCurrent: number) => void)` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `actions` | `Snippet<[{ index: number; total: number }]>` |  |  |
| `children` | `Snippet` |  |  |

### ImportButton

- 包入口：`@svadmin/ui/pro` · 源码：`packages/ui/src/components/buttons/ImportButton.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `resource` | `string` | 是 |  |  |  |
| `label` | `string` |  |  |  |  |
| `hideText` | `boolean` |  |  | `false` |  |
| `mapData` | `(row: Record<string, unknown>) => unknown` |  |  |  |  |
| `accessControl` | `ButtonAccessControl` |  |  | `{ enabled: true, hideIfUnauthorized: true }` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onFinish` | `(result: ImportResult<ContractSchemas>) => void \| Promise<void>` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### ImportDataValidator

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/ImportPreviewValidator.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `columns` | `Array<{ key: string; label: string }>` |  |  | `[]` | 预览列定义 |
| `rows` | `Array<Record<string, unknown>>` |  |  | `[]` | 解析出的各行数据数组 |
| `errors` | `RowValidationError[]` |  |  | `[]` | 校验错误列表 |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onrowchange` | `((rowIndex: number, field: string, newValue: string) => void)` |  | 行内修改单元格回调 |
| `onremoverow` | `((rowIndex: number) => void)` |  | 删除某行回调 |
| `onsubmit` | `((validRows: Array<Record<string, unknown>>) => Promise<void> \| void)` |  | 提交导入回调 |

### ImportDropzone

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/content/ImportDropzone.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `accept` | `string` |  |  | `'.csv,.xlsx'` |  |
| `multiple` | `boolean` |  |  | `false` |  |
| `loading` | `boolean` |  |  | `false` |  |
| `status` | `string` |  |  | `''` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onimport` | `(files: FileList \| null) => void` |  |  |

### ImportMembersPage

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/account/ImportMembersPage.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `resourceName` | `string` |  |  | `'users'` |  |

### ImportPreviewValidator

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/ImportPreviewValidator.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `columns` | `Array<{ key: string; label: string }>` |  |  | `[]` | 预览列定义 |
| `rows` | `Array<Record<string, unknown>>` |  |  | `[]` | 解析出的各行数据数组 |
| `errors` | `RowValidationError[]` |  |  | `[]` | 校验错误列表 |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onrowchange` | `((rowIndex: number, field: string, newValue: string) => void)` |  | 行内修改单元格回调 |
| `onremoverow` | `((rowIndex: number) => void)` |  | 删除某行回调 |
| `onsubmit` | `((validRows: Array<Record<string, unknown>>) => Promise<void> \| void)` |  | 提交导入回调 |

### ImportWizard

Core 的 HttpError.message 只用于诊断；界面仅按安全 code 选择本地化文案。

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/ImportWizard.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `resourceName` | `string` | 是 |  |  |  |
| `open` | `boolean` |  | $bindable | `false` |  |
| `batchSize` | `number` |  |  | `20` |  |
| `maxRows` | `number` |  |  | `IMPORT_LIMITS.maxRows` |  |
| `maxBytes` | `number` |  |  | `IMPORT_LIMITS.maxBytes` |  |
| `taskName` | `string` |  |  |  |  |
| `retryTaskName` | `string` |  |  |  |  |
| `taskProvider` | `TaskProvider` |  |  |  |  |
| `taskArtifactProvider` | `ImportArtifactProvider` |  |  |  | 上传原文件并以 artifact 引用提交任务，避免任务请求重复携带 records。 |
| `taskIdempotencyKey` | `string` |  |  |  |  |
| `initialTaskId` | `string` |  |  |  |  |
| `dryRun` | `boolean` |  |  | `false` | 只做本地解析、映射和逐行校验，不调用 Provider 写入，也不提交、轮询或取消任务。 |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onTaskSubmitted` | `(taskId: string) => void` |  |  |
| `onSuccess` | `(result: { succeeded: number; failed: number }) => void` |  |  |
| `onPreview` | `(result: ImportPreviewResult) => void` |  | 预览结果回调；接收隔离的只读快照，失败原因与失败报告一样只含安全通用文本。 |

### IncidentWarRoomDrawer

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/IncidentWarRoomDrawer.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |  |
| `incidentId` | `string` |  |  | `'INC-2026-902'` |  |
| `title` | `string` |  |  | `'生产主数据库连接池耗尽告警'` |  |
| `severity` | `IncidentSeverity` |  |  | `'P0'` |  |
| `impactUsers` | `number` |  |  | `18400` |  |
| `startedAt` | `string` |  |  | `'10分钟前'` |  |
| `timeline` | `IncidentTimelineEvent[]` |  |  | `[ { id: '1', timestamp: '14:20', author: 'Prometheus AlertManager', stage: 'alert', note: '检测到 DB 连接数达到 98% 告警阈值' }, { id: '2', timestamp: '14:24', author: '值班架构师 (Ada)', stage: 'triage', note: '确认慢查询导致连接无法释放，准备开启网关降级' }, { id: '3', timestamp: '14:28', author: '运维工程师 (Lin)', stage: 'mitigated', note: '已执行只读从库流量分流，主库连接数回落至 42%' }, ]` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onAddNote` | `((note: string) => void)` |  |  |
| `onTriggerMitigation` | `((actionName: string) => void)` |  |  |
| `onResolveIncident` | `((id: string) => void)` |  |  |

### InfiniteList

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/InfiniteList.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `resource` | `string` | 是 |  |  |  |
| `pageSize` | `number` |  |  | `20` |  |
| `sorters` | `Sort[]` |  |  |  |  |
| `filters` | `Filter[]` |  |  |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet<[{ item: BaseRecord & { id: string \| number }; index: number }]>` | 是 | Render each item |
| `empty` | `Snippet` |  | Custom empty state |
| `loadingSkeleton` | `Snippet` |  | Custom loading skeleton |

### InlineEdit

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/InlineEdit.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `resourceName` | `string` | 是 |  |  |  |
| `recordId` | `string \| number` | 是 |  |  |  |
| `field` | `FieldDefinition` | 是 |  |  |  |
| `value` | `unknown` | 是 |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onSave` | `(newValue: unknown) => void` |  | Callback after successful save |

### InputGroup

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/InputGroup.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `addBefore` | `string \| Snippet` |  |  |  | Leading addon rendered before the control (design-system 'addBefore' slot). |
| `addAfter` | `string \| Snippet` |  |  |  | Trailing addon rendered after the control (design-system 'addAfter' slot). |
| `size` | `'mini' \| 'small' \| 'default' \| 'large' \| 'compact'` |  |  | `'default'` |  |
| `compact` | `boolean` |  |  | `false` |  |
| `invalid` | `boolean` |  |  | `false` |  |
| `disabled` | `boolean` |  |  | `false` |  |
| `class` | `string` |  |  | `''` |  |
| `label` | `string` |  |  |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` | 是 |  |

### InputNumber

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/NumberInput.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `mode` | `'embed' \| 'button'` |  |  |  | 步进器呈现模式：'embed' 右侧悬浮上下微调，'button' 左右方形 -/+ 按钮。 |
| `value` | `number \| null` |  | $bindable | `null` |  |
| `locale` | `NumericInputLocale` |  |  |  |  |
| `min` | `number` |  |  |  |  |
| `max` | `number` |  |  |  |  |
| `step` | `number` |  |  |  |  |
| `minString` | `string` |  |  |  |  |
| `maxString` | `string` |  |  |  |  |
| `stepString` | `string` |  |  |  |  |
| `precision` | `number` |  |  |  |  |
| `controls` | `boolean` |  |  |  |  |
| `controlsMode` | `NumericInputControlsMode` |  |  |  |  |
| `formatter` | `((value: string) => string)` |  |  |  |  |
| `parser` | `((displayValue: string) => string)` |  |  |  |  |
| `prefix` | `string` |  |  |  |  |
| `suffix` | `string` |  |  |  |  |
| `stringMode` | `boolean` |  |  |  |  |
| `stringValue` | `string \| null` |  | $bindable | `null` |  |
| `id` | `string` |  |  |  |  |
| `name` | `string` |  |  |  |  |
| `placeholder` | `string` |  |  |  |  |
| `size` | `'mini' \| 'small' \| 'default' \| 'large'` |  |  |  |  |
| `readonly` | `boolean` |  |  |  |  |
| `variant` | `ControlVariant` |  |  |  |  |
| `disabled` | `boolean` |  |  |  |  |
| `required` | `boolean` |  |  |  |  |
| `invalid` | `boolean` |  |  |  |  |
| `describedby` | `string` |  |  |  |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'NumberInput'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'NumberInput'>>` |  |  |  |  |
| `style` | `string` |  |  |  |  |
| `class` | `string` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onstringchange` | `((value: string \| null) => void)` |  |  |
| `onchange` | `((value: number \| null) => void)` |  |  |

### InputPair

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/InputPair.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `id` | `string` |  |  |  |  |
| `values` | `InputPairValue` |  | $bindable | `undefined` |  |
| `defaultValue` | `InputPairValue` |  |  |  |  |
| `separator` | `string` |  |  | `'~'` |  |
| `placeholder` | `[string, string]` |  |  |  |  |
| `disabled` | `boolean \| [boolean, boolean]` |  |  | `false` |  |
| `readOnly` | `boolean \| [boolean, boolean]` |  |  | `false` |  |
| `size` | `InputPairSize` |  |  |  |  |
| `allowClear` | `boolean` |  |  |  |  |
| `status` | `InputPairStatus` |  |  | `'normal'` |  |
| `invalid` | `boolean` |  |  | `false` |  |
| `variant` | `ControlVariant` |  |  |  |  |
| `name` | `[string, string]` |  |  |  |  |
| `ariaLabel` | `string \| [string, string]` |  |  |  |  |
| `describedby` | `string` |  |  |  |  |
| `prefix` | `Snippet \| string` |  |  |  |  |
| `suffix` | `Snippet \| string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `((values: InputPairValue) => void)` |  |  |
| `onChange` | `((values: InputPairValue) => void)` |  |  |
| `onclear` | `(() => void)` |  |  |
| `onfocus` | `((event: FocusEvent, index: 0 \| 1) => void)` |  |  |
| `onblur` | `((event: FocusEvent, index: 0 \| 1) => void)` |  |  |

### InputPassword

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/InputPassword.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `id` | `string` |  |  | `'svadmin-input-password-${uid}'` |  |
| `visibility` | `boolean` |  | $bindable | `undefined` |  |
| `defaultValue` | `unknown` |  |  | `''` |  |
| `value` | `unknown` |  | $bindable | `untrack(() => defaultValue)` |  |

### InputSearch

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/InputSearch.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `value` | `string` |  | $bindable | `''` |  |
| `placeholder` | `string` |  |  | `''` |  |
| `disabled` | `boolean` |  |  |  |  |
| `loading` | `boolean` |  |  | `false` |  |
| `allowClear` | `boolean` |  |  | `false` |  |
| `enterButton` | `boolean \| string` |  |  | `false` |  |
| `size` | `'mini' \| 'small' \| 'sm' \| 'md' \| 'default' \| 'large' \| 'lg'` |  |  |  |  |
| `variant` | `ControlVariant` |  |  |  |  |
| `status` | `'error' \| 'warning' \| 'normal'` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onsearch` | `((value: string) => void)` |  |  |
| `onchange` | `(value: string) => void` |  |  |
| `oninput` | `(event: Event) => void` |  |  |

### InputTag

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/TagsInput.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `value` | `string[]` |  | $bindable |  |  |
| `defaultValue` | `string[]` |  |  | `[]` |  |
| `name` | `string` |  |  |  |  |
| `placeholder` | `string` |  |  |  |  |
| `separator` | `string` |  |  | `','` |  |
| `tokenSeparators` | `string[]` |  |  |  |  |
| `splitOnPaste` | `boolean \| RegExp \| string[]` |  |  | `true` |  |
| `dragToSort` | `boolean` |  |  | `false` |  |
| `draggableTags` | `boolean` |  |  | `false` |  |
| `editableTags` | `boolean` |  |  | `false` |  |
| `saveOnBlur` | `boolean` |  |  | `false` |  |
| `validate` | `(( input: string, values: string[], ) => TagsInputValidationResult \| Promise<TagsInputValidationResult>)` |  |  |  |  |
| `prefix` | `string \| Snippet` |  |  |  |  |
| `suffix` | `string \| Snippet` |  |  |  |  |
| `addBefore` | `string \| Snippet` |  |  |  |  |
| `addAfter` | `string \| Snippet` |  |  |  |  |
| `maxItems` | `number` |  |  |  |  |
| `maxTagCount` | `number \| 'responsive'` |  |  |  |  |
| `responsiveContainerWidthPx` | `number` |  |  |  |  |
| `allowClear` | `boolean` |  |  | `false` |  |
| `disabled` | `boolean` |  |  |  |  |
| `readonly` | `boolean` |  |  | `false` |  |
| `size` | `'mini' \| 'small' \| 'default' \| 'large'` |  |  |  |  |
| `variant` | `ControlVariant` |  |  |  |  |
| `status` | `'error' \| 'warning' \| 'normal'` |  |  | `'normal'` |  |
| `required` | `boolean` |  |  | `false` |  |
| `invalid` | `boolean` |  |  | `false` |  |
| `ariaInvalid` | `boolean \| 'true' \| 'false'` |  |  |  |  |
| `aria-invalid` | `boolean \| 'true' \| 'false'` |  |  |  |  |
| `describedby` | `string` |  |  |  |  |
| `ariaLabel` | `string` |  |  |  |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'TagsInput'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'TagsInput'>>` |  |  |  |  |
| `style` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |
| `'aria-invalid'` | `unknown` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onReorder` | `((nextTags: string[]) => void)` |  |  |
| `onchange` | `((value: string[], meta: TagsInputChangeMeta) => void)` |  |  |
| `onChange` | `((value: string[], meta: TagsInputChangeMeta) => void)` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `renderTag` | `Snippet<[{ value: string; index: number; closable: boolean; onClose: () => void }]>` |  |  |

### InputTextArea

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/InputTextArea.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `ref` | `unknown` |  | $bindable | `null` |  |
| `value` | `unknown` |  | $bindable |  |  |

### IntegrationCard

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/content/IntegrationCard.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `integration` | `IntegrationSummary` | 是 |  |  |  |
| `actionLabel` | `string` |  |  |  |  |
| `disabled` | `boolean` |  |  | `false` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onconnect` | `() => void` |  |  |

### IntegrationsSettings

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/IntegrationsSettings.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `headingLevel` | `'h1' \| 'h2'` |  |  | `'h1'` |  |
| `integrations` | `Integration[]` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onConnectionChange` | `(id: string, connected: boolean) => void \| Promise<void>` |  |  |

### InvoiceDetailDrawer

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/BillingInvoiceDrawer.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  |  | `false` |  |
| `invoice` | `InvoiceData \| null` | 是 |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onclose` | `(() => void)` |  |  |
| `onrequestinvoice` | `(() => void)` |  |  |
| `ondownload` | `((url: string) => void)` |  |  |

### IpAccessControlDrawer

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/IpWhitelistDrawer.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `rules` | `IpAccessRule[]` |  | $bindable | `[]` |  |
| `mode` | `IpAccessMode` |  | $bindable | `'WHITELIST'` |  |
| `currentClientIp` | `string` |  |  | `''` |  |
| `resolveClientIp` | `() => Promise<string>` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |
| `open` | `boolean` |  | $bindable | `false` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onChange` | `(rules: IpAccessRule[]) => void \| Promise<void>` |  |  |
| `onAddMyIp` | `(ip: string) => void \| Promise<void>` |  |  |
| `onClose` | `() => void` |  |  |
| `onModeChange` | `(mode: IpAccessMode) => void \| Promise<void>` |  |  |

### IpAccessRuleEditor

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/IpAccessRuleEditor.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `rules` | `IpAccessRule[]` |  | $bindable | `[]` |  |
| `mode` | `IpAccessMode` |  |  | `'WHITELIST'` |  |
| `currentClientIp` | `string` |  |  | `''` |  |
| `resolveClientIp` | `() => Promise<string>` |  |  |  |  |
| `busy` | `boolean` |  | $bindable | `false` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onChange` | `(rules: IpAccessRule[]) => void \| Promise<void>` |  |  |
| `onAddMyIp` | `(ip: string) => void \| Promise<void>` |  |  |

### IpWhitelistDrawer

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/IpWhitelistDrawer.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `rules` | `IpAccessRule[]` |  | $bindable | `[]` |  |
| `mode` | `IpAccessMode` |  | $bindable | `'WHITELIST'` |  |
| `currentClientIp` | `string` |  |  | `''` |  |
| `resolveClientIp` | `() => Promise<string>` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |
| `open` | `boolean` |  | $bindable | `false` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onChange` | `(rules: IpAccessRule[]) => void \| Promise<void>` |  |  |
| `onAddMyIp` | `(ip: string) => void \| Promise<void>` |  |  |
| `onClose` | `() => void` |  |  |
| `onModeChange` | `(mode: IpAccessMode) => void \| Promise<void>` |  |  |

### ItemList

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/ItemList.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `items` | `ListItem[]` |  |  | `[]` |  |
| `dataSource` | `ListItem[]` |  |  |  |  |
| `resource` | `string` |  |  |  |  |
| `request` | `(params: { page: number; pageSize: number; search: string }) => Promise<{ data: Array<ListItem \| Record<string, unknown>>; total: number }>` |  |  |  |  |
| `metas` | `ProListMetas` |  |  |  |  |
| `bordered` | `boolean` |  |  | `false` |  |
| `split` | `boolean` |  |  | `true` |  |
| `loading` | `boolean` |  |  | `false` |  |
| `scrollLoading` | `boolean` |  |  | `false` |  |
| `hoverable` | `boolean` |  |  | `false` |  |
| `size` | `'small' \| 'default' \| 'large'` |  |  |  |  |
| `emptyText` | `string` |  |  |  |  |
| `rowKey` | `string` |  |  | `'id'` |  |
| `titleField` | `string` |  |  | `'title'` |  |
| `descriptionField` | `string` |  |  | `'description'` |  |
| `grid` | `boolean \| ProListGridConfig` |  | $bindable | `false` |  |
| `allowViewSwitch` | `boolean` |  |  | `false` |  |
| `searchable` | `boolean` |  |  | `false` |  |
| `searchPlaceholder` | `string` |  |  |  |  |
| `selectable` | `boolean` |  |  | `false` |  |
| `selectedKeys` | `string[]` |  | $bindable | `[]` |  |
| `expandable` | `boolean` |  |  | `false` |  |
| `expandedKeys` | `string[]` |  | $bindable | `[]` |  |
| `pagination` | `boolean \| ProListPaginationConfig` |  |  | `false` |  |
| `virtualList` | `boolean \| { itemHeight?: number; height?: number }` |  |  | `false` |  |
| `virtual` | `boolean` |  |  | `false` |  |
| `itemHeight` | `number` |  |  |  |  |
| `viewportHeight` | `number` |  |  |  |  |
| `toolbar` | `ProListToolbarConfig` |  |  |  |  |
| `itemCardProps` | `ProListCardProps \| ((item: ListItem, index: number) => ProListCardProps)` |  |  |  |  |
| `rowSelection` | `ProListRowSelection` |  |  |  |  |
| `itemLayout` | `'horizontal' \| 'vertical'` |  |  | `'horizontal'` |  |
| `showActions` | `'hover' \| 'always'` |  |  | `'always'` |  |
| `showExtra` | `'hover' \| 'always'` |  |  | `'always'` |  |
| `editable` | `ProListEditableConfig` |  |  |  |  |
| `actionRef` | `((actions: { reload: () => void; reset: () => void }) => void)` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |
| `syncWithLocation` | `boolean` |  |  | `false` |  |
| `sorters` | `Sort[]` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onMetaAction` | `((action: { key: string; label: string }, item: ListItem) => void)` |  |  |
| `onReachBottom` | `() => void` |  |  |
| `onSelectionChange` | `(keys: string[]) => void` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `loadMore` | `Snippet` |  |  |
| `header` | `Snippet` |  |  |
| `footer` | `Snippet` |  |  |
| `batchActions` | `Snippet<[{ selectedKeys: string[]; clear: () => void }]>` |  |  |
| `actions` | `Snippet<[ListItem]>` |  |  |
| `extraSlot` | `Snippet<[ListItem]>` |  |  |
| `expandedRowRender` | `Snippet<[ListItem]>` |  |  |
| `renderItem` | `Snippet<[ListItem]>` |  |  |
| `children` | `Snippet \| Snippet<[ListItem]>` |  |  |

### JsonField

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/fields/JsonField.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `value` | `unknown` | 是 |  |  |  |

### JsonSchemaForm

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/JsonSchemaForm.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `schema` | `JsonSchema` |  |  |  |  |
| `columns` | `readonly BetaSchemaColumn[] \| readonly (readonly BetaSchemaColumn[])[]` |  |  |  |  |
| `steps` | `readonly BetaSchemaStepConfig[]` |  |  |  |  |
| `current` | `number` |  | $bindable | `undefined` |  |
| `value` | `Record<string, unknown>` |  | $bindable | `{}` |  |
| `params` | `Record<string, unknown>` |  |  |  |  |
| `request` | `((params?: Record<string, unknown>) => Promise<Record<string, unknown>>)` |  |  |  |  |
| `formRef` | `((form: ProFormInstance) => void)` |  |  |  |  |
| `omitNil` | `boolean` |  |  | `false` |  |
| `syncToUrl` | `SyncToUrlConfig` |  |  | `false` |  |
| `syncToUrlAsImportant` | `boolean` |  |  | `false` |  |
| `extraUrlParams` | `Record<string, unknown>` |  |  |  |  |
| `submitText` | `string` |  |  | `'Submit Form'` |  |
| `submitter` | `ProFormSubmitterConfig \| false` |  |  |  |  |
| `disabled` | `boolean` |  |  | `false` |  |
| `readonly` | `boolean` |  |  | `false` |  |
| `locale` | `string` |  |  |  |  |
| `referenceDocuments` | `SchemaFormReferenceDocuments` |  |  | `{}` |  |
| `idPrefix` | `string` |  |  |  |  |
| `layout` | `'vertical' \| 'horizontal' \| 'inline'` |  |  | `'vertical'` |  |
| `layoutType` | `SchemaFormLayoutType` |  |  | `'Form'` |  |
| `open` | `boolean` |  | $bindable | `false` |  |
| `title` | `string` |  |  |  |  |
| `triggerText` | `string` |  |  |  |  |
| `labelWidth` | `number \| string` |  |  |  |  |
| `labelAlign` | `'left' \| 'right'` |  |  | `'left'` |  |
| `labelCol` | `ProFormColProps` |  |  |  |  |
| `wrapperCol` | `ProFormColProps` |  |  |  |  |
| `size` | `'mini' \| 'small' \| 'default' \| 'large'` |  |  | `'default'` |  |
| `validateTrigger` | `'change' \| 'blur' \| 'submit' \| ReadonlyArray<'change' \| 'blur' \| 'submit'>` |  |  | `'submit'` |  |
| `autoFocusFirstInput` | `boolean` |  |  | `false` |  |
| `scrollToFirstError` | `boolean` |  |  | `true` |  |
| `grid` | `boolean` |  |  | `false` |  |
| `rowProps` | `ProFormRowProps` |  |  |  |  |
| `colProps` | `ProFormColProps` |  |  |  |  |
| `cols` | `1 \| 2 \| 3 \| 4` |  |  | `3` |  |
| `defaultCollapsed` | `boolean` |  |  | `true` |  |
| `collapsed` | `boolean` |  | $bindable |  |  |
| `defaultColsNumber` | `number` |  |  |  |  |
| `optionRender` | `false \| Snippet` |  |  |  |  |
| `shouldUpdate` | `boolean \| ((newValues: Record<string, unknown>, oldValues: Record<string, unknown>) => boolean)` |  |  | `true` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onStepChange` | `((step: number) => void)` |  |  |
| `onsubmit` | `((data: Record<string, unknown>) => unknown)` |  |  |
| `onRequestError` | `((error: unknown) => void)` |  |  |
| `onValuesChange` | `((changed: Record<string, unknown>, allValues: Record<string, unknown>) => void)` |  |  |
| `onReset` | `(() => void)` |  |  |
| `onerror` | `(error: unknown) => void` |  |  |
| `onvalidationerror` | `(issues: SchemaFormIssue[]) => void` |  |  |
| `onschemaerror` | `(issues: SchemaFormIssue[]) => void` |  |  |
| `onopenchange` | `(open: boolean) => void` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `stepsRender` | `Snippet<[{ steps: SchemaStepRenderItem[]; current: number; goto: (index: number) => void }]>` |  |  |
| `trigger` | `Snippet<[{ open: () => void }]>` |  |  |

### JsonViewer

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/JsonViewer.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `data` | `unknown` | 是 |  |  | 待解析展示的数据，可为对象、数组或合法的 JSON 字符串 |
| `initialDepth` | `number` |  |  | `2` | 初始展开深度，默认 2 |
| `copyable` | `boolean` |  |  | `true` | 是否显示一键复制完整 JSON 按钮，默认 true |
| `searchable` | `boolean` |  |  | `true` | 是否显示关键词搜索过滤栏，默认 true |
| `size` | `'sm' \| 'md'` |  |  | `'sm'` | 字体大小：'sm' \| 'md'，默认 'sm' |
| `maxHeight` | `string` |  |  | `'max-h-[32rem]'` | 自定义最大高度类名，如 'max-h-96' |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onCopyPath` | `((path: string, value: unknown) => void)` |  | 复制指定属性路径时的回调 |

### KanbanBoard

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/KanbanBoard.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `columns` | `KanbanColumn[]` |  |  | `[]` |  |
| `cards` | `KanbanCard[]` |  | $bindable | `[]` |  |
| `allowAddCard` | `boolean` |  |  | `true` |  |
| `canMoveCard` | `(card: KanbanCard, targetColumnId: string) => boolean` |  |  |  |  |
| `scopeKey` | `string \| number` |  |  |  |  |
| `loading` | `boolean` |  |  | `false` |  |
| `error` | `string` |  |  |  |  |
| `ariaLabel` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `oncardmove` | `((cardId: string, targetColumnId: string, targetIndex: number) => KanbanCard \| Promise<KanbanCard>)` |  |  |
| `oncardmoveerror` | `((error: unknown) => void)` |  |  |
| `oncardclick` | `(card: KanbanCard) => void` |  |  |
| `oncardadd` | `(columnId: string, title: string) => KanbanCard \| Promise<KanbanCard>` |  |  |
| `onRetry` | `() => void` |  |  |

### KeyboardShortcuts

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/KeyboardShortcuts.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |  |

### KeyboardShortcutsModal

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/KeyboardShortcutsModal.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |  |
| `shortcuts` | `KeyboardShortcutEntry[]` |  |  | `[]` |  |
| `includeBuiltins` | `boolean` |  |  | `true` |  |
| `includeRegistered` | `boolean` |  |  | `true` |  |
| `enableGlobalTrigger` | `boolean` |  |  | `true` |  |
| `title` | `string` |  |  |  |  |
| `subtitle` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onAction` | `((shortcutId: string) => void)` |  |  |

### KpiCard

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/KpiCard.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` | 是 |  |  | KPI 标题 / 指标名称，如 "季度总营收"、"API 响应成功率" |
| `value` | `number \| string` | 是 |  |  | 主指标数值，如 1284500 或 "99.98%" |
| `prefix` | `string` |  |  | `''` | 数值前缀，如 "¥"、"$" |
| `suffix` | `string` |  |  | `''` | 数值后缀，如 "元"、"次"、"ms" |
| `subtitle` | `string` |  |  |  | 辅助副标题或时间跨度，如 "近 30 天"、"统计周期: Q3" |
| `subtitleLines` | `number` |  |  |  | 限制副标题最大显示行数并保留固定高度（多列看板对齐防挤占，悬停仍显示完整文本） |
| `prevValue` | `number` |  |  |  | 上一期数值，若提供则自动使用 TrendIndicator 计算并展示同环比 |
| `trendPrefix` | `string` |  |  | `'环比'` | 同环比前缀，如 "YoY" 或 "环比" |
| `reverseTrendColor` | `boolean` |  |  | `false` | 是否反转同环比色彩极性（如报错率降低为优） |
| `targetProgress` | `{ current: number; target: number; label?: string }` |  |  |  | 目标达成率：当前达成数值与目标数值，如 { current: 85, target: 100 } |
| `sparklineData` | `number[]` |  |  |  | 走势微图数据点（如近 7 天或 12 个月的数值数组，自动渲染纯 SVG 平滑 Sparkline） |
| `sparklineTone` | `'primary' \| 'success' \| 'warning' \| 'destructive'` |  |  | `'primary'` | 走势微图色调：'primary' \| 'success' \| 'warning' \| 'destructive' |
| `loading` | `boolean` |  |  | `false` | 加载中状态（骨架屏态） |
| `alertStatus` | `'normal' \| 'warning' \| 'danger'` |  |  | `'normal'` | 预警状态：'normal' \| 'warning' \| 'danger' |
| `alertMessage` | `string` |  |  |  | 异常预警提示信息 |
| `badge` | `string` |  |  |  | 徽标标签文本 |
| `class` | `string` |  |  | `''` |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'KpiCard'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'KpiCard'>>` |  |  |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `extra` | `Snippet` |  | 自定义卡片右上角操作区或底部插槽 |
| `children` | `Snippet` |  |  |

### Layout

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/Layout.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` |  |  |  |  |
| `menu` | `MenuItem[]` |  |  |  |  |
| `siteUrl` | `string` |  |  |  |  |
| `routeMode` | `'hash' \| 'path' \| 'auto'` |  |  |  |  |
| `notifications` | `NotificationItem[]` |  |  |  |  |
| `notificationUnreadCount` | `number` |  |  |  |  |
| `notificationHasMore` | `boolean` |  |  |  |  |
| `notificationLoadingMore` | `boolean` |  |  |  |  |
| `appList` | `readonly AppListItem[]` |  |  |  |  |
| `appListTitle` | `string` |  |  |  |  |
| `pageRoutes` | `readonly CommandPaletteRouteItem[]` |  |  |  |  |
| `commandItems` | `CommandPaletteCustomItem[]` |  |  |  |  |
| `showFullscreen` | `boolean` |  |  |  |  |
| `showBreadcrumbs` | `boolean` |  |  |  |  |
| `showThemeSettings` | `boolean` |  |  |  |  |
| `showLock` | `boolean` |  |  |  |  |
| `showTabs` | `boolean` |  |  |  |  |
| `keepAlive` | `boolean` |  |  |  |  |
| `maxKeepAliveTabs` | `number` |  |  |  |  |
| `maxTopNavItems` | `number` |  |  |  |  |
| `splitMenus` | `boolean` |  |  |  |  |
| `maximized` | `boolean` |  | $bindable | `false` |  |
| `pageTransitionPreset` | `PageTransitionPreset` |  |  |  |  |
| `beforeTabClose` | `(paths: string[]) => boolean \| Promise<boolean>` |  |  |  |  |
| `tabStorageKey` | `string` |  |  |  |  |
| `tabStorage` | `'session' \| 'local'` |  |  |  |  |
| `menuLoading` | `boolean` |  |  |  |  |
| `footer` | `Snippet \| boolean` |  |  |  |  |
| `watermark` | `string \| boolean` |  |  |  |  |
| `waterMarkProps` | `LayoutWaterMarkProps` |  |  |  |  |
| `searchableSidebar` | `boolean` |  |  |  |  |
| `siderMenuType` | `'sub' \| 'group'` |  |  |  |  |
| `flatMenu` | `boolean` |  |  |  |  |
| `layout` | `boolean` |  |  |  |  |
| `activePath` | `string` |  |  |  |  |
| `authRechecking` | `boolean` |  |  |  |  |
| `authRecheckingLabel` | `string` |  |  |  |  |
| `collapsedButtonRender` | `Snippet<[{ collapsed: boolean; toggle: () => void }]> \| false` |  |  |  |  |
| `headerTitleRender` | `Snippet<[{ title: string }]> \| string` |  |  |  |  |
| `avatarProps` | `LayoutAvatarProps` |  |  |  |  |
| `breadcrumbRender` | `Snippet<[{ path: string }]> \| false` |  |  |  |  |
| `pageTitleRender` | `Snippet<[{ title: string; path: string }]> \| false` |  |  |  |  |
| `menuDataRender` | `MenuDataRenderFn` |  |  |  |  |
| `menuItemRender` | `MenuItemRenderSnippet` |  |  |  |  |
| `subMenuItemRender` | `SubMenuItemRenderSnippet` |  |  |  |  |
| `bgLayoutImgList` | `readonly LayoutBgImgItem[]` |  |  |  |  |
| `showHeader` | `boolean` |  |  |  |  |
| `showMenu` | `boolean` |  |  |  |  |
| `fixedHeader` | `boolean` |  |  |  |  |
| `fixSiderbar` | `boolean` |  |  |  |  |
| `siderWidth` | `number` |  |  |  |  |
| `showSearch` | `boolean` |  |  |  |  |
| `showThemeToggle` | `boolean` |  |  |  |  |
| `headerRender` | `Snippet<[{ title: string; collapsed: boolean }]> \| false` |  |  |  |  |
| `collapsed` | `boolean` |  |  |  |  |
| `defaultCollapsed` | `boolean` |  |  |  |  |
| `navigation` | `NavigationMode` |  |  |  |  |
| `navTheme` | `NavigationTheme` |  |  |  |  |
| `contentWidth` | `ContentWidth` |  |  |  |  |
| `flushHeader` | `boolean` |  |  |  |  |
| `persistTabs` | `boolean` |  |  |  |  |
| `canOpenTab` | `((path: string) => boolean)` |  |  |  |  |
| `activeTabPath` | `string` |  |  |  |  |
| `showSettingsTrigger` | `boolean` |  |  |  |  |
| `showSidebarFooterControls` | `boolean` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |
| `tenants` | `Tenant[]` |  |  |  |  |
| `currentTenantId` | `string` |  |  |  |  |
| `tenantPlacement` | `'sidebar' \| 'header' \| 'auto'` |  |  |  |  |
| `devtoolsEnabled` | `boolean` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onnotificationloadmore` | `() => void \| Promise<void>` |  |  |
| `onnotificationread` | `(item: NotificationItem) => void \| Promise<void>` |  |  |
| `onnotificationreadall` | `() => void \| Promise<void>` |  |  |
| `onnotificationopen` | `(item: NotificationItem) => void \| Promise<void>` |  |  |
| `onlock` | `() => void` |  |  |
| `onTabRefresh` | `(path: string) => void` |  |  |
| `onCollapse` | `((collapsed: boolean) => void)` |  |  |
| `onUserClick` | `(() => void)` |  |  |
| `onTenantSwitch` | `((tenantId: string) => void)` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` | 是 |  |
| `aiAssistant` | `Snippet<[LayoutAIAssistantProps]>` |  |  |
| `renderRoute` | `Snippet<[string]>` |  |  |
| `menuHeader` | `Snippet<[{ collapsed: boolean }]>` |  |  |
| `menuFooter` | `Snippet<[{ collapsed: boolean }]>` |  |  |
| `menuExtraRender` | `Snippet<[{ collapsed: boolean }]>` |  |  |
| `headerContentRender` | `Snippet` |  |  |
| `headerActions` | `Snippet` |  |  |
| `actionsRender` | `Snippet` |  |  |
| `rightContentRender` | `Snippet` |  |  |

### LayoutContent

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/LayoutContent.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `class` | `string` |  |  | `''` |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### LayoutFooter

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/LayoutFooter.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `class` | `string` |  |  | `''` |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### LayoutHeader

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/LayoutHeader.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `class` | `string` |  |  | `''` |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### LayoutKeepAliveViewport

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/LayoutKeepAliveViewport.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `id` | `string` |  |  | `'svadmin-main-content'` |  |
| `keepAlive` | `boolean` |  |  | `false` |  |
| `unfixedLayout` | `boolean` |  |  | `false` |  |
| `flushHeader` | `boolean` |  |  | `false` |  |
| `activePath` | `string` | 是 |  |  |  |
| `activePaths` | `readonly string[]` |  |  |  |  |
| `refreshEpochs` | `Readonly<Record<string, number>>` |  |  | `{}` |  |
| `maxCached` | `number` |  |  | `12` |  |
| `pageTransition` | `boolean` |  |  | `true` |  |
| `pageTransitionPreset` | `PageTransitionPreset` |  |  | `'slide'` |  |
| `tabStateAdapter` | `WorkspaceTabStateAdapter` |  |  |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `renderRoute` | `Snippet<[string]>` |  |  |
| `children` | `Snippet` | 是 |  |

### LayoutSider

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/LayoutSider.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `collapsed` | `boolean` |  | $bindable | `false` |  |
| `width` | `number \| string` |  | $bindable | `220` |  |
| `collapsedWidth` | `number \| string` |  |  | `64` |  |
| `minWidth` | `number` |  |  | `140` |  |
| `maxWidth` | `number` |  |  | `480` |  |
| `collapsible` | `boolean` |  |  | `false` |  |
| `breakpoint` | `SiderBreakpoint` |  |  |  |  |
| `theme` | `'light' \| 'dark'` |  |  | `'light'` |  |
| `resizeDirections` | `('left' \| 'right')[]` |  |  |  |  |
| `reverseArrow` | `boolean` |  |  | `false` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onCollapse` | `(collapsed: boolean) => void` |  |  |
| `onBreakpoint` | `(broken: boolean) => void` |  |  |
| `onWidthChange` | `(nextWidth: number) => void` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `trigger` | `Snippet<[{ collapsed: boolean }]>` |  |  |
| `children` | `Snippet` |  |  |

### LayoutTabBar

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/LayoutTabBar.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `currentPath` | `string` | 是 |  |  |  |
| `menu` | `MenuItem[]` |  |  | `[]` |  |
| `pageRoutes` | `readonly TabRouteDescriptor[]` |  |  | `[]` |  |
| `maxTabs` | `number` |  |  | `12` |  |
| `maximized` | `boolean` |  |  | `false` |  |
| `tabStorageKey` | `string` |  |  |  |  |
| `tabStorage` | `'session' \| 'local'` |  |  | `'session'` |  |
| `persistTabs` | `boolean` |  |  | `false` |  |
| `tabStateStorage` | `WorkspaceTabStateStorage \| null` |  |  |  |  |
| `scrollManagedExternally` | `boolean` |  |  | `false` |  |
| `canOpenTab` | `((path: string) => boolean)` |  |  |  |  |
| `beforeClose` | `((paths: string[]) => boolean \| Promise<boolean>)` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onAdapterReady` | `((adapter: WorkspaceTabStateAdapter) => void)` |  |  |
| `onrefresh` | `((path: string) => void)` |  |  |
| `onclose` | `((closedPaths: string[]) => void)` |  |  |
| `onTabsChange` | `((paths: string[], keepAlivePaths?: string[]) => void)` |  |  |
| `onToggleMaximize` | `(() => void)` |  |  |

### LegalClauseComparator

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/ContractClauseDiffViewer.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `originalVersionLabel` | `string` |  |  | `'基线条款 (v1.0)'` | 原始版本标识，如 "v1.0 (基线版本)" |
| `proposedVersionLabel` | `string` |  |  | `'修订条款 (v2.0)'` | 修订版本标识，如 "v2.0 (法务修订版)" |
| `clauses` | `ContractClause[]` |  |  | `[]` | 条款列表 |
| `viewMode` | `'split' \| 'unified'` |  | $bindable | `'split'` | 对比视图模式：'split' (双侧对比) \| 'unified' (单侧合并) |
| `filter` | `'all' \| 'changed' \| 'high_risk'` |  | $bindable | `'all'` | 过滤模式：'all' \| 'changed' \| 'high_risk' |
| `selectedClauseId` | `string` |  | $bindable | `''` | 当前高亮选中的条款 ID |
| `readonly` | `boolean` |  |  | `false` | 只读模式 |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onDecisionChange` | `(clauseId: string, decision: ClauseDecisionStatus) => void` |  | 决策变更回调 |
| `onBatchDecision` | `(decision: ClauseDecisionStatus) => void` |  | 批量决策回调 |
| `onAddAnnotation` | `(clauseId: string, content: string) => void` |  | 新增批注回调 |
| `onSelectClause` | `(clauseId: string) => void` |  | 选中条款变更回调 |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  | 自定义头部操作区插槽 |

### LightFilter

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/LightFilter.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `items` | `LightFilterItem[]` |  |  | `[]` | Filter field definitions |
| `data` | `LightFilterItem[]` |  |  |  | Filter items alias |
| `values` | `Record<string, unknown>` |  | $bindable |  | Bound values object: key -> value |
| `value` | `Record<string, unknown>` |  | $bindable |  | Values alias |
| `defaultValue` | `Record<string, unknown>` |  |  | `{}` | Initial values for uncontrolled usage |
| `bordered` | `boolean` |  |  | `false` | Whether the filter bar has an outer border |
| `size` | `'small' \| 'default'` |  |  |  | Size tier |
| `disabled` | `boolean` |  |  |  |  |
| `maxDisplayCount` | `number` |  |  | `5` | Maximum visible items before collapsing into 'More' |
| `collapse` | `boolean` |  |  | `false` | Collapse all filter items into a single filter button trigger. |
| `collapseLabel` | `string` |  |  |  | Label for collapsed trigger button. |
| `footerRender` | `import('svelte').Snippet<[{ reset: () => void; close?: () => void }]>` |  |  |  | Optional footer render inside popovers. |
| `extra` | `import('svelte').Snippet` |  |  |  | Extra elements on the right |
| `class` | `string` |  |  | `''` | Custom class name |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'LightFilter'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'LightFilter'>>` |  |  |  |  |
| `style` | `string` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `(values: Record<string, unknown>) => void` |  | Callback when filter values change |
| `onreset` | `() => void` |  | Callback when all filters are reset |

### LineChart

- 包入口：`@svadmin/charts` · 源码：`packages/charts/src/components/LineChart.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `data` | `DataPoint[]` |  |  | `[]` |  |
| `categories` | `string[]` |  |  | `[]` |  |
| `series` | `LineSeriesItem[]` |  |  |  |  |
| `config` | `ChartConfig` |  |  |  |  |
| `height` | `number` |  |  | `200` |  |
| `color` | `string` |  |  | `'var(--primary)'` |  |
| `showDots` | `boolean` |  |  | `true` |  |
| `fill` | `boolean` |  |  | `true` |  |
| `smooth` | `boolean` |  |  | `false` |  |
| `markLine` | `MarkLineSpec[]` |  |  | `[]` |  |
| `markArea` | `MarkAreaSpec[]` |  |  | `[]` |  |
| `markPoint` | `MarkPointSpec[]` |  |  | `[]` |  |
| `locale` | `string` |  |  |  |  |
| `dir` | `ChartDir` |  |  |  |  |
| `decimateThreshold` | `number` |  |  | `500` |  |
| `showZoomControls` | `boolean` |  |  | `false` |  |
| `slider` | `boolean` |  |  |  |  |
| `brush` | `boolean` |  |  | `false` |  |
| `brushRange` | `[number, number] \| null` |  |  |  |  |
| `syncId` | `string` |  |  |  |  |
| `connectNulls` | `boolean` |  |  | `true` |  |
| `yDomain` | `readonly [number, number]` |  |  |  |  |
| `xAxisType` | `XAxisType` |  |  | `'category'` |  |
| `yScaleType` | `YScaleType` |  |  | `'linear'` |  |
| `includeZero` | `boolean` |  |  | `true` |  |
| `labelRotation` | `LabelRotationOption` |  |  |  |  |
| `showLegend` | `boolean` |  |  | `true` |  |
| `showTooltip` | `boolean` |  |  | `true` |  |
| `showExport` | `boolean` |  |  | `false` |  |
| `showDataTable` | `boolean` |  |  | `false` |  |
| `exportFilename` | `string` |  |  | `'line-chart'` |  |
| `loading` | `boolean` |  |  | `false` |  |
| `error` | `string \| boolean \| Error \| null` |  |  | `null` |  |
| `emptyText` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onBrushChange` | `((range: [number, number] \| null) => void)` |  |  |
| `onretry` | `(() => void)` |  |  |
| `onSelect` | `((payload: LineSelectPayload) => void)` |  |  |

### Link

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/Link.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `disabled` | `boolean` |  |  | `false` |  |
| `loading` | `boolean` |  |  | `false` |  |
| `status` | `LinkStatus` |  |  | `"default"` |  |
| `hoverable` | `boolean` |  |  | `true` |  |
| `icon` | `boolean \| Snippet` |  |  | `false` |  |
| `href` | `unknown` |  |  |  |  |
| `class` | `unknown` |  |  |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### LiquidChart

- 包入口：`@svadmin/charts` · 源码：`packages/charts/src/components/LiquidChart.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `percent` | `number` |  |  | `0.5` |  |
| `size` | `number` |  |  | `160` |  |
| `label` | `string` |  |  |  |  |
| `config` | `ChartConfig` |  |  |  |  |
| `locale` | `string` |  |  |  |  |
| `dir` | `ChartDir` |  |  |  |  |
| `animate` | `boolean` |  |  | `true` |  |
| `showTooltip` | `boolean` |  |  | `true` |  |
| `showExport` | `boolean` |  |  | `false` |  |
| `showDataTable` | `boolean` |  |  | `false` |  |
| `exportFilename` | `string` |  |  | `'liquid-chart'` |  |
| `loading` | `boolean` |  |  | `false` |  |
| `error` | `string \| boolean \| Error \| null` |  |  | `null` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onretry` | `() => void` |  |  |

### List

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/ItemList.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `items` | `ListItem[]` |  |  | `[]` |  |
| `dataSource` | `ListItem[]` |  |  |  |  |
| `resource` | `string` |  |  |  |  |
| `request` | `(params: { page: number; pageSize: number; search: string }) => Promise<{ data: Array<ListItem \| Record<string, unknown>>; total: number }>` |  |  |  |  |
| `metas` | `ProListMetas` |  |  |  |  |
| `bordered` | `boolean` |  |  | `false` |  |
| `split` | `boolean` |  |  | `true` |  |
| `loading` | `boolean` |  |  | `false` |  |
| `scrollLoading` | `boolean` |  |  | `false` |  |
| `hoverable` | `boolean` |  |  | `false` |  |
| `size` | `'small' \| 'default' \| 'large'` |  |  |  |  |
| `emptyText` | `string` |  |  |  |  |
| `rowKey` | `string` |  |  | `'id'` |  |
| `titleField` | `string` |  |  | `'title'` |  |
| `descriptionField` | `string` |  |  | `'description'` |  |
| `grid` | `boolean \| ProListGridConfig` |  | $bindable | `false` |  |
| `allowViewSwitch` | `boolean` |  |  | `false` |  |
| `searchable` | `boolean` |  |  | `false` |  |
| `searchPlaceholder` | `string` |  |  |  |  |
| `selectable` | `boolean` |  |  | `false` |  |
| `selectedKeys` | `string[]` |  | $bindable | `[]` |  |
| `expandable` | `boolean` |  |  | `false` |  |
| `expandedKeys` | `string[]` |  | $bindable | `[]` |  |
| `pagination` | `boolean \| ProListPaginationConfig` |  |  | `false` |  |
| `virtualList` | `boolean \| { itemHeight?: number; height?: number }` |  |  | `false` |  |
| `virtual` | `boolean` |  |  | `false` |  |
| `itemHeight` | `number` |  |  |  |  |
| `viewportHeight` | `number` |  |  |  |  |
| `toolbar` | `ProListToolbarConfig` |  |  |  |  |
| `itemCardProps` | `ProListCardProps \| ((item: ListItem, index: number) => ProListCardProps)` |  |  |  |  |
| `rowSelection` | `ProListRowSelection` |  |  |  |  |
| `itemLayout` | `'horizontal' \| 'vertical'` |  |  | `'horizontal'` |  |
| `showActions` | `'hover' \| 'always'` |  |  | `'always'` |  |
| `showExtra` | `'hover' \| 'always'` |  |  | `'always'` |  |
| `editable` | `ProListEditableConfig` |  |  |  |  |
| `actionRef` | `((actions: { reload: () => void; reset: () => void }) => void)` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |
| `syncWithLocation` | `boolean` |  |  | `false` |  |
| `sorters` | `Sort[]` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onMetaAction` | `((action: { key: string; label: string }, item: ListItem) => void)` |  |  |
| `onReachBottom` | `() => void` |  |  |
| `onSelectionChange` | `(keys: string[]) => void` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `loadMore` | `Snippet` |  |  |
| `header` | `Snippet` |  |  |
| `footer` | `Snippet` |  |  |
| `batchActions` | `Snippet<[{ selectedKeys: string[]; clear: () => void }]>` |  |  |
| `actions` | `Snippet<[ListItem]>` |  |  |
| `extraSlot` | `Snippet<[ListItem]>` |  |  |
| `expandedRowRender` | `Snippet<[ListItem]>` |  |  |
| `renderItem` | `Snippet<[ListItem]>` |  |  |
| `children` | `Snippet \| Snippet<[ListItem]>` |  |  |

### ListButton

- 包入口：`@svadmin/ui/pro` · 源码：`packages/ui/src/components/buttons/ListButton.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `resource` | `string` | 是 |  |  |  |
| `hideText` | `boolean` |  |  | `false` |  |
| `label` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onBeforeNavigate` | `(navigate: () => void) => void` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### ListFooter

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/ListFooter.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `label` | `string` | 是 |  |  |  |
| `total` | `number` | 是 |  |  |  |
| `loadedCount` | `number` |  |  | `total` |  |
| `page` | `number` | 是 |  |  |  |
| `totalPages` | `number` | 是 |  |  |  |
| `rangeStart` | `number` |  |  | `0` |  |
| `rangeEnd` | `number` |  |  | `0` |  |
| `pageSize` | `number` |  |  |  |  |
| `pageSizeOptions` | `readonly number[]` |  |  |  |  |
| `pageSizeLabel` | `string` |  |  |  |  |
| `showSummary` | `boolean` |  |  | `false` |  |
| `truncated` | `boolean` |  |  | `false` |  |
| `maxRecords` | `number` |  |  | `1000` |  |
| `note` | `string` |  |  | `''` |  |
| `sectionId` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onPageChange` | `(page: number) => void` | 是 |  |
| `onPageSizeChange` | `((pageSize: number) => void)` |  |  |

### ListInferencer

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/ListInferencer.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `resourceName` | `string` | 是 |  |  |  |
| `class` | `string` |  |  | `''` |  |

### ListItemMeta

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/ListItemMeta.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `avatar` | `string \| Snippet` |  |  |  |  |
| `title` | `string \| Snippet` |  |  |  |  |
| `description` | `string \| Snippet` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

### ListPage

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/ListPage.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `resourceName` | `string` | 是 |  |  |  |
| `rendering` | `ResourceRendering` |  |  |  |  |
| `title` | `string` |  |  |  |  |
| `canCreate` | `boolean` |  |  |  |  |
| `selectable` | `boolean` |  |  |  | Passthrough: enable row selection checkboxes |
| `allowSelectAllMatching` | `boolean` |  |  |  |  |
| `savedViewProvider` | `SavedListViewProvider` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `headerActions` | `Snippet` |  | Passthrough: custom header actions |
| `statusTabs` | `Snippet` |  | Optional status tabs slot above filter/table |
| `filterToolbar` | `Snippet` |  | Optional filter toolbar slot between status tabs and table |
| `batchActions` | `Snippet<[{ selectedIds: (string \| number)[]; selection: BatchSelection }]>` |  | Passthrough: custom batch actions to render when rows are selected |
| `cellRenderer` | `Snippet<[{ field: FieldDefinition; value: unknown; record: Record<string, unknown> }]>` |  | Passthrough: custom cell renderer per field |
| `rowActions` | `Snippet<[{ record: Record<string, unknown>; id: string \| number }]>` |  | Passthrough: custom row actions |
| `emptyState` | `Snippet` |  | Passthrough: custom empty state |
| `expandedRowRender` | `Snippet<[{ record: Record<string, unknown> }]>` |  | Passthrough: expandable row content |

### ListPagination

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/ListPagination.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `page` | `number` |  |  |  |  |
| `current` | `number` |  |  |  |  |
| `defaultCurrent` | `number` |  |  |  |  |
| `totalPages` | `number` |  |  |  |  |
| `total` | `number` | 是 |  |  |  |
| `label` | `string` |  |  | `''` |  |
| `rangeStart` | `number` |  |  | `0` |  |
| `rangeEnd` | `number` |  |  | `0` |  |
| `pageSize` | `number` |  |  |  |  |
| `defaultPageSize` | `number` |  |  |  |  |
| `pageSizeOptions` | `readonly number[]` |  |  |  |  |
| `pageSizeLabel` | `string` |  |  |  |  |
| `showSummary` | `boolean` |  |  |  |  |
| `showTotal` | `boolean \| ((total: number, range: [number, number]) => string)` |  |  |  |  |
| `hideOnSinglePage` | `boolean` |  |  | `false` |  |
| `sizeCanChange` | `boolean` |  |  |  |  |
| `showSizeChanger` | `boolean` |  |  |  |  |
| `bufferSize` | `number` |  |  | `1` |  |
| `showLessItems` | `boolean` |  |  | `false` |  |
| `responsive` | `boolean` |  |  | `false` |  |
| `simple` | `boolean` |  |  |  |  |
| `showJumper` | `boolean` |  |  |  |  |
| `showQuickJumper` | `boolean` |  |  |  |  |
| `align` | `'start' \| 'center' \| 'end'` |  |  | `'end'` |  |
| `disabled` | `boolean` |  |  |  |  |
| `size` | `'mini' \| 'small' \| 'default' \| 'large'` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'Pagination'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'Pagination'>>` |  |  |  |  |
| `style` | `unknown` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onPageChange` | `(page: number) => void` |  |  |
| `onChange` | `((page: number, pageSize?: number) => void)` |  |  |
| `onPageSizeChange` | `((pageSize: number) => void)` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `itemRender` | `Snippet<[{ page: number; type: 'page' \| 'prev' \| 'next' \| 'jump-prev' \| 'jump-next'; originalElement: string }]>` |  |  |

#### 组件级设计令牌（Component Tokens）

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `itemSize` | `--svadmin-pagination-item-size` | `var(--svadmin-control-h)` | 分页按钮尺寸 |
| `itemRadius` | `--svadmin-pagination-item-radius` | `var(--border-radius-small, 2px)` | 分页按钮圆角 |
| `itemActiveBg` | `--svadmin-pagination-item-active-bg` | `var(--primary-light-1, var(--accent))` | 当前页码背景色 |
| `itemActiveColor` | `--svadmin-pagination-item-active-color` | `var(--primary)` | 当前页码文字色 |

### LiveIndicator

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/LiveIndicator.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `status` | `'connecting' \| 'connected' \| 'disconnected'` |  |  | `'disconnected'` |  |
| `resource` | `string` |  |  | `''` |  |
| `lastEvent` | `{ type: string; timestamp?: number } \| null` |  |  | `null` |  |
| `showDetails` | `boolean` |  |  | `false` |  |

### LiveStreamLogViewer

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/LiveStreamLogViewer.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` |  |  | `'实时流式日志终端'` |  |
| `logs` | `LogEntry[]` |  |  | `defaultStarterLogs` |  |
| `streaming` | `boolean` |  |  | `true` |  |
| `autoScroll` | `boolean` |  |  | `true` |  |
| `maxEntries` | `number` |  |  | `500` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onclear` | `(() => void)` |  |  |
| `ontogglestream` | `((active: boolean) => void)` |  |  |

### LockScreen

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/LockScreen.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `locked` | `boolean` |  | $bindable | `false` |  |
| `user` | `LockScreenUser` |  |  | `{ name: 'Admin', role: 'Administrator' }` |  |
| `idleTimeout` | `number` |  |  | `0` |  |
| `showTrigger` | `boolean` |  |  | `false` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onUnlock` | `(password: string) => Promise<boolean> \| boolean` |  |  |
| `onLock` | `() => void` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### LogicalRuleTree

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/RuleExpressionBuilder.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `fields` | `RuleFieldOption[]` |  |  | `[ { key: 'order.amount', label: '订单金额', type: 'number' }, { key: 'user.level', label: '会员等级', type: 'string' }, { key: 'user.riskScore', label: '风险评分', type: 'number' }, { key: 'order.status', label: '订单状态', type: 'string' }, ]` |  |
| `rootGroup` | `RuleGroupNode` |  |  | `{ id: 'root', type: 'group', combinator: 'and', not: false, children: [ { id: 'r1', type: 'leaf', field: 'order.amount', operator: 'gt', value: '5000' }, { id: 'r2', type: 'leaf', field: 'user.level', operator: 'in', value: 'VIP, SVIP' }, ], }` |  |
| `title` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onChange` | `((root: RuleGroupNode, naturalText: string) => void)` |  |  |

### LoginForm

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/LoginForm.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `logo` | `string \| Snippet` |  |  |  |  |
| `title` | `string \| Snippet` |  |  | `'Admin'` |  |
| `subTitle` | `string` |  |  |  |  |
| `message` | `string \| Snippet` |  |  |  |  |
| `submitText` | `string` |  |  |  |  |
| `submitter` | `ProFormSubmitterConfig \| false` |  |  |  |  |
| `initialValues` | `Record<string, unknown>` |  |  | `{}` |  |
| `disabled` | `boolean` |  |  | `false` |  |
| `containerStyle` | `string` |  |  |  |  |
| `contentStyle` | `string` |  |  |  |  |
| `formRef` | `((form: ProFormInstance) => void)` |  |  |  |  |
| `tabs` | `boolean \| readonly LoginFormTab[]` |  |  |  |  |
| `activeTab` | `LoginFormTabKey` |  | $bindable | `undefined` |  |
| `oauthProviders` | `readonly LoginFormOAuthProvider[]` |  |  |  |  |
| `ssoProviders` | `readonly LoginFormOAuthProvider[]` |  |  |  |  |
| `qrCodeValue` | `string` |  |  | `'svadmin://login'` |  |
| `qrCodeStatus` | `QRCodeStatus` |  |  | `'active'` |  |
| `phoneCountry` | `string` |  | $bindable | `'CN'` |  |
| `sliderCaptcha` | `boolean \| Partial<SliderCaptchaProps>` |  |  | `false` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onTabChange` | `((key: LoginFormTabKey) => void)` |  |  |
| `onOAuthLogin` | `((providerKey: string) => void \| Promise<void>)` |  |  |
| `onGetCaptcha` | `((phone?: string) => void \| Promise<void>)` |  |  |
| `onRefreshQrCode` | `(() => void)` |  |  |
| `onSliderCaptchaSuccess` | `((result: SliderCaptchaResult) => void)` |  |  |
| `onFinish` | `\| ((values: Record<string, unknown>) => boolean \| Promise<boolean>) \| ((values: Record<string, unknown>) => void) \| ((values: Record<string, unknown>) => Promise<void>)` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |
| `children` | `Snippet` |  |  |

### LoginFormPage

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/LoginFormPage.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `logo` | `string \| Snippet` |  |  |  |  |
| `title` | `string \| Snippet` |  |  |  |  |
| `subTitle` | `string` |  |  |  |  |
| `message` | `string \| Snippet` |  |  |  |  |
| `submitText` | `string` |  |  |  |  |
| `submitter` | `ProFormSubmitterConfig \| false` |  |  |  |  |
| `initialValues` | `Record<string, unknown>` |  |  |  |  |
| `disabled` | `boolean` |  |  |  |  |
| `containerStyle` | `string` |  |  |  |  |
| `contentStyle` | `string` |  |  |  |  |
| `formRef` | `((form: ProFormInstance) => void)` |  |  |  |  |
| `tabs` | `boolean \| readonly LoginFormTab[]` |  |  |  |  |
| `activeTab` | `LoginFormTabKey` |  | $bindable |  |  |
| `oauthProviders` | `readonly LoginFormOAuthProvider[]` |  |  |  |  |
| `ssoProviders` | `readonly LoginFormOAuthProvider[]` |  |  |  |  |
| `qrCodeValue` | `string` |  |  |  |  |
| `qrCodeStatus` | `QRCodeStatus` |  |  |  |  |
| `phoneCountry` | `string` |  |  |  |  |
| `sliderCaptcha` | `boolean \| Partial<SliderCaptchaProps>` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |
| `backgroundImageUrl` | `string` |  |  |  |  |
| `backgroundVideoUrl` | `string` |  |  |  |  |
| `mainStyle` | `string` |  |  |  |  |
| `activityConfig` | `LoginFormActivityConfig` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onTabChange` | `((key: LoginFormTabKey) => void)` |  |  |
| `onOAuthLogin` | `((providerKey: string) => void \| Promise<void>)` |  |  |
| `onGetCaptcha` | `((phone?: string) => void \| Promise<void>)` |  |  |
| `onRefreshQrCode` | `(() => void)` |  |  |
| `onSliderCaptchaSuccess` | `((result: SliderCaptchaResult) => void)` |  |  |
| `onFinish` | `\| ((values: Record<string, unknown>) => boolean \| Promise<boolean>) \| ((values: Record<string, unknown>) => void) \| ((values: Record<string, unknown>) => Promise<void>)` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |
| `children` | `Snippet` |  |  |

### LoginPage

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/LoginPage.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` |  |  | `'Admin'` |  |
| `socialProviders` | `SocialProvider[]` |  |  | `[]` |  |
| `defaultIdentifier` | `string` |  |  | `''` |  |
| `defaultPassword` | `string` |  |  | `''` |  |
| `loginHint` | `string` |  |  |  |  |
| `identifierLabel` | `string` |  |  |  |  |
| `identifierPlaceholder` | `string` |  |  |  |  |
| `passwordLabel` | `string` |  |  |  |  |
| `loginButtonLabel` | `string` |  |  |  |  |
| `modes` | `readonly LoginMode[]` |  |  | `['account']` |  |
| `activeMode` | `LoginMode` |  | $bindable | `undefined` |  |
| `layout` | `'centered' \| 'split'` |  |  | `'centered'` |  |
| `brandTitle` | `string` |  |  |  |  |
| `brandDescription` | `string` |  |  |  |  |
| `showRememberMe` | `boolean` |  |  | `false` |  |
| `rememberMe` | `boolean` |  | $bindable | `false` |  |
| `forgotPasswordHref` | `string` |  |  |  |  |
| `registerHref` | `string` |  |  |  |  |
| `codeCooldownSeconds` | `number` |  |  | `60` |  |
| `enableSliderCaptcha` | `boolean` |  |  | `false` |  |
| `tenants` | `ReadonlyArray<{ id: string; name: string; label?: string }>` |  |  | `[]` |  |
| `selectedTenant` | `string` |  | $bindable | `undefined` |  |
| `banners` | `ReadonlyArray<{ title: string; subtitle?: string; badge?: string; image?: string }>` |  |  | `[]` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onSuccess` | `() => void` |  |  |
| `onSendCode` | `(phone: string) => Promise<void> \| void` |  |  |
| `onPhoneLogin` | `(payload: { phone: string; code: string; rememberMe: boolean }) => Promise<void> \| void` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `captcha` | `Snippet` |  |  |
| `qrContent` | `Snippet` |  |  |
| `hero` | `Snippet` |  |  |

### LoginTemplate

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/templates/LoginTemplate.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `layout` | `'split' \| 'centered'` |  |  | `'split'` |  |
| `heroTheme` | `'light' \| 'dark-carousel'` |  |  | `'light'` |  |
| `heroSlides` | `readonly LoginHeroSlide[]` |  |  |  |  |
| `brandTitle` | `string` |  |  | `'SVAdmin'` |  |
| `brandDescription` | `string` |  |  |  |  |
| `brandTagline` | `string` |  |  |  |  |
| `highlights` | `readonly string[]` |  |  |  |  |
| `title` | `string` |  |  |  |  |
| `subtitle` | `string` |  |  |  |  |
| `modes` | `readonly LoginTemplateMode[]` |  |  | `['account', 'phone', 'qr']` |  |
| `activeMode` | `LoginTemplateMode` |  | $bindable | `'account'` |  |
| `defaultIdentifier` | `string` |  |  | `''` |  |
| `defaultPassword` | `string` |  |  | `''` |  |
| `loginHint` | `string` |  |  |  |  |
| `demoCredentials` | `{ identifier?: string; password?: string; hint?: string; }` |  |  |  |  |
| `showRememberMe` | `boolean` |  |  | `true` |  |
| `rememberMe` | `boolean` |  | $bindable | `false` |  |
| `forgotPasswordHref` | `string` |  |  |  |  |
| `registerHref` | `string` |  |  |  |  |
| `enableSliderCaptcha` | `boolean` |  |  | `false` |  |
| `codeCooldownSeconds` | `number` |  |  | `60` |  |
| `qrCodeValue` | `string` |  |  | `'svadmin://login-session'` |  |
| `qrCodeStatus` | `QRCodeStatus` |  |  | `'active'` |  |
| `socialProviders` | `readonly LoginTemplateSocialProvider[]` |  |  | `[]` |  |
| `submitting` | `boolean` |  |  | `false` |  |
| `error` | `string` |  |  | `''` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onForgotPassword` | `() => void` |  |  |
| `onRegister` | `() => void` |  |  |
| `onSendCode` | `(phone: string) => void \| Promise<void>` |  |  |
| `onRefreshQrCode` | `() => void` |  |  |
| `onsubmit` | `(payload: LoginTemplateSubmitPayload) => void \| Promise<void>` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `captcha` | `Snippet` |  |  |
| `hero` | `Snippet` |  |  |
| `footer` | `Snippet` |  |  |
| `brandMark` | `Snippet` |  |  |

### MarimekkoChart

- 包入口：`@svadmin/charts` · 源码：`packages/charts/src/components/MarimekkoChart.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `data` | `MarimekkoColumnDatum[]` |  |  | `[]` |  |
| `height` | `number` |  |  | `240` |  |
| `locale` | `string` |  |  |  |  |
| `dir` | `ChartDir` |  |  |  |  |
| `showTooltip` | `boolean` |  |  | `true` |  |
| `showExport` | `boolean` |  |  | `false` |  |
| `showDataTable` | `boolean` |  |  | `false` |  |
| `exportFilename` | `string` |  |  | `'marimekko-chart'` |  |
| `loading` | `boolean` |  |  | `false` |  |
| `error` | `string \| boolean \| Error \| null` |  |  | `null` |  |
| `empty` | `boolean` |  |  | `false` |  |
| `emptyText` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onretry` | `(() => void)` |  |  |

### MarkdownField

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/fields/MarkdownField.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `value` | `string \| null` |  |  |  |  |
| `class` | `string` |  |  | `""` |  |

### Marquee

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/Marquee.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `text` | `string` |  |  |  | Plain text shortcut; ignored when 'children' is provided. |
| `duration` | `number` |  |  | `14` | Seconds for one full loop. |
| `direction` | `'left' \| 'right'` |  |  | `'left'` |  |
| `vertical` | `boolean` |  |  | `false` |  |
| `repeat` | `number` |  |  | `2` | Copies of the content used to build a seamless loop. |
| `pauseOnHover` | `boolean` |  |  | `true` |  |
| `fade` | `boolean` |  |  | `true` | Fades the leading and trailing edges. |
| `ariaLabel` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### MaskedText

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/SensitiveDataMask.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `value` | `string \| number \| null` |  |  | `''` |  |
| `type` | `MaskType` |  |  | `'phone'` |  |
| `maskPattern` | `((val: string) => string)` |  |  |  |  |
| `allowUnmask` | `boolean` |  |  | `true` |  |
| `defaultMasked` | `boolean` |  |  | `true` |  |
| `allowCopy` | `boolean` |  |  | `true` |  |
| `copyMode` | `CopyMode` |  |  | `'raw'` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onReveal` | `(() => boolean \| Promise<boolean>)` |  |  |
| `onUnmask` | `(() => void \| Promise<void>)` |  |  |
| `onCopy` | `((copiedText: string) => void)` |  |  |

### Masonry

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/Masonry.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `items` | `readonly T[]` | 是 |  |  |  |
| `columns` | `number \| MasonryBreakpoints` |  |  | `{ xs: 1, sm: 2, md: 3, lg: 4 }` |  |
| `gutter` | `number \| [number, number]` |  |  | `16` |  |
| `itemKey` | `(item: T, index: number) => string \| number` |  |  |  |  |
| `estimateHeight` | `(item: T, index: number) => number` |  |  |  |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'Masonry'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'Masonry'>>` |  |  |  |  |
| `style` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `item` | `Snippet<[T, number]>` | 是 |  |

### MasterDetailView

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/MasterDetailView.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `items` | `Record<string, unknown>[]` |  |  | `[]` |  |
| `selectedId` | `string \| number` |  | $bindable | `items[0]?.['id'] as (string \| number \| undefined)` |  |
| `idKey` | `string` |  |  | `'id'` |  |
| `titleKey` | `string` |  |  | `'title'` |  |
| `subtitleKey` | `string` |  |  | `'subtitle'` |  |
| `listWidth` | `string` |  |  | `'w-72 sm:w-80'` |  |
| `emptyText` | `string` |  |  | `'No items found'` |  |
| `class` | `string` |  |  | `''` |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `itemSnippet` | `Snippet<[Record<string, unknown>, boolean]>` |  |  |
| `detailSnippet` | `Snippet<[Record<string, unknown>]>` |  |  |

### MasterSubTableDrawer

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/MasterSubTableDrawer.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |  |
| `masterRecord` | `Record<string, unknown>` |  |  | `{}` |  |
| `masterFields` | `MasterFieldMeta[]` |  |  | `[ { key: 'orderNo', label: '主订单编号' }, { key: 'customer', label: '客户姓名' }, { key: 'status', label: '审批状态' }, { key: 'totalAmount', label: '核算总金额' }, ]` |  |
| `subColumns` | `SubTableColumnMeta[]` |  |  | `[ { key: 'sku', label: '商品SKU' }, { key: 'name', label: '品名' }, { key: 'quantity', label: '采购数量', align: 'right' }, { key: 'unitPrice', label: '单价', align: 'right' }, { key: 'subtotal', label: '小计', align: 'right' }, ]` |  |
| `subItems` | `Array<Record<string, unknown>>` |  | $bindable | `[ { sku: 'HW-01', name: '万兆光模块', quantity: 20, unitPrice: '¥380.00', subtotal: '¥7,600.00' }, { sku: 'HW-02', name: '机架式光缆熔接盒', quantity: 4, unitPrice: '¥850.00', subtotal: '¥3,400.00' }, ]` |  |
| `title` | `string` |  |  |  |  |
| `subTitle` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onAddSubItem` | `(() => void)` |  |  |
| `onDeleteSubItem` | `((index: number, item: Record<string, unknown>) => void)` |  |  |
| `onSave` | `((subItems: Array<Record<string, unknown>>) => void)` |  |  |

### MediaAuthenticityAuditCard

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/MediaAuthenticityAuditCard.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `data` | `MediaAuthenticityData` | 是 |  |  | 多媒体防伪与 EXIF 审计数据 |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onRecheck` | `(mediaId: string) => void \| Promise<void>` |  | 重新触发防伪复核回调 |
| `onExportEvidence` | `(data: MediaAuthenticityData) => void` |  | 导出防伪存证凭据回调 |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  | 自定义操作栏插槽 |

### MediaCardSelect

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/VirtualCardGrid.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `items` | `T[]` |  |  | `[]` |  |
| `columns` | `number` |  |  | `4` |  |
| `cardHeight` | `number` |  |  | `180` |  |
| `selectedIds` | `string[]` |  | $bindable | `[]` |  |
| `multiSelect` | `boolean` |  |  | `true` |  |
| `overscan` | `number` |  |  | `2` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onSelectionChange` | `((selectedIds: string[], selectedItems: T[]) => void)` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `cardSnippet` | `Snippet<[{ item: T; isSelected: boolean; toggle: () => void }]>` |  |  |

### MediaGallery

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/MediaGallery.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `items` | `MediaGalleryItem[]` |  |  | `[]` |  |
| `maxDisplay` | `number` |  |  | `9` |  |
| `gridCols` | `2 \| 3 \| 4 \| 6` |  |  | `3` |  |
| `watermarkText` | `string` |  |  | `''` |  |
| `enableZoom` | `boolean` |  |  | `true` |  |
| `enableRotate` | `boolean` |  |  | `true` |  |
| `enableDownload` | `boolean` |  |  | `true` |  |
| `enableMetadataDrawer` | `boolean` |  |  | `true` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onItemClick` | `(item: MediaGalleryItem, index: number) => void` |  |  |
| `onDownload` | `(item: MediaGalleryItem) => void` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `customThumbnail` | `Snippet<[{ item: MediaGalleryItem; index: number }]>` |  |  |

### MediaInspectionCard

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/AudioVisualInspector.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `media` | `AudioVisualMediaMeta` | 是 |  |  | 音视频媒体元数据 |
| `waveformData` | `number[]` |  |  |  | 模拟或真实的波形幅度数据（0~100 的数值数组，若未提供则自动生成模拟波形） |
| `violations` | `ViolationMarker[]` |  |  | `[]` | 违规标记点列表 |
| `maxScore` | `number` |  |  | `100` | 初始满分值，默认 100 |
| `currentTime` | `number` |  | $bindable | `0` | 当前播放进度秒数（受控） |
| `isPlaying` | `boolean` |  |  | `false` |  |
| `isMuted` | `boolean` |  |  | `false` |  |
| `playbackRate` | `number` |  |  | `1` |  |
| `readonly` | `boolean` |  |  | `false` | 是否只读模式（不可修改评分与批注） |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onPlayChange` | `(playing: boolean) => void` |  |  |
| `onMuteChange` | `(muted: boolean) => void` |  |  |
| `onPlaybackRateChange` | `(rate: number) => void` |  |  |
| `onResultChange` | `(result: InspectionOverallResult, score: number) => void` |  | 综合判定结果变更回调 |
| `onSeek` | `(timestampSeconds: number) => void` |  | 标记点击或跳转时间回调 |
| `onAddViolation` | `(timestampSeconds: number, title: string, level: InspectionViolationLevel) => void` |  | 添加违规标记回调 |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  | 自定义操作栏插槽 |

### MediaLibraryModal

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/MediaLibraryModal.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |  |
| `title` | `string` |  |  | `'Media Asset Library'` |  |
| `multiple` | `boolean` |  |  | `false` |  |
| `selectedUrls` | `string[]` |  | $bindable | `[]` |  |
| `mediaItems` | `MediaItem[]` |  |  | `[]` |  |
| `categories` | `string[]` |  |  | `['All', 'Images', 'Documents', 'Banners']` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onselect` | `(urls: string[]) => void` |  |  |
| `onupload` | `(files: File[]) => void \| Promise<void>` |  |  |

### MediaPlayer

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/MediaPlayer.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `src` | `string` | 是 |  |  |  |
| `media` | `'video' \| 'audio'` |  |  | `'video'` |  |
| `poster` | `string` |  |  |  |  |
| `title` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `controls` | `boolean` |  |  | `true` |  |
| `autoplay` | `boolean` |  |  | `false` |  |
| `loop` | `boolean` |  |  | `false` |  |
| `muted` | `boolean` |  |  | `false` |  |
| `playsinline` | `boolean` |  |  | `true` |  |
| `preload` | `'none' \| 'metadata' \| 'auto'` |  |  | `'metadata'` |  |
| `aspectRatio` | `string` |  |  | `'16 / 9'` | CSS aspect ratio for video, e.g. '16 / 9'. |
| `format` | `'auto' \| 'native' \| 'hls'` |  |  | `'auto'` | 'auto' loads HLS only for '.m3u8' sources, 'native' always uses the browser element, and 'hls' forces the HLS engine for video sources. |
| `hlsConfig` | `Record<string, unknown>` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `ontimeupdate` | `(event: Event) => void` |  |  |
| `onended` | `(event: Event) => void` |  |  |
| `onerror` | `(message: string) => void` |  |  |

### MediaThumbnail

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/content/MediaThumbnail.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `src` | `string \| null` |  |  | `null` |  |
| `alt` | `string` |  |  | `''` |  |
| `title` | `string` |  |  | `''` |  |
| `fileName` | `string` |  |  | `''` |  |
| `mimeType` | `string` |  |  | `''` |  |
| `size` | `MediaThumbnailSize` |  |  | `'md'` |  |
| `fit` | `MediaThumbnailFit` |  |  | `'contain'` |  |
| `aspectRatio` | `string` |  |  |  |  |
| `showOverlay` | `boolean` |  |  | `true` |  |
| `overlayText` | `string` |  |  | `'View'` |  |
| `emptyLabel` | `string` |  |  | `'No media'` |  |
| `loadingLabel` | `string` |  |  | `'Loading media'` |  |
| `errorLabel` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onopen` | `() => void` |  |  |

### MemberList

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/content/MemberList.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `members` | `MemberSummary[]` |  |  | `[]` |  |
| `state` | `BlockingDataStateKind` |  |  |  |  |
| `stateTitle` | `string` |  |  |  |  |
| `stateDescription` | `string` |  |  |  |  |
| `emptyTitle` | `string` |  |  |  |  |
| `emptyDescription` | `string` |  |  |  |  |
| `retry` | `() => void` |  |  |  |  |
| `retryLabel` | `string` |  |  |  |  |
| `loadingLabel` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onaction` | `(member: MemberSummary) => void` |  |  |

### MembersStarterPage

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/account/MembersStarterPage.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `memberProvider` | `MemberDirectoryProvider` |  |  |  |  |

### Mention

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/MentionsInput.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `value` | `string` |  | $bindable | `''` |  |
| `defaultValue` | `string` |  |  |  |  |
| `placeholder` | `string` |  |  |  |  |
| `triggers` | `string[]` |  |  | `['@', '#']` |  |
| `prefix` | `string \| string[]` |  |  |  |  |
| `prefixOptions` | `Record<string, MentionOption[]>` |  |  |  |  |
| `users` | `MentionOption[]` |  |  | `[]` |  |
| `tags` | `MentionOption[]` |  |  | `[]` |  |
| `options` | `MentionOption[]` |  |  |  |  |
| `split` | `string` |  |  | `' '` |  |
| `rows` | `number` |  |  | `3` |  |
| `autoSize` | `boolean \| { minRows?: number; maxRows?: number }` |  |  | `false` |  |
| `disabled` | `boolean` |  |  |  |  |
| `size` | `'mini' \| 'small' \| 'default' \| 'large' \| 'sm' \| 'md' \| 'lg'` |  |  |  |  |
| `variant` | `ControlVariant` |  |  |  |  |
| `status` | `'normal' \| 'error' \| 'warning' \| 'success'` |  |  | `'normal'` |  |
| `invalid` | `boolean` |  |  | `false` |  |
| `aria-invalid` | `boolean \| 'true' \| 'false'` |  |  |  |  |
| `allowClear` | `boolean` |  |  | `false` |  |
| `placement` | `'top' \| 'bottom'` |  |  |  |  |
| `validateSearch` | `(text: string, prefix: string) => boolean` |  |  |  |  |
| `filterOption` | `false \| ((input: string, option: MentionOption) => boolean)` |  |  |  |  |
| `loading` | `boolean` |  |  | `false` |  |
| `notFoundContent` | `string` |  |  |  |  |
| `debounceMs` | `number` |  |  | `200` |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'Mentions'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'Mentions'>>` |  |  |  |  |
| `style` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |
| `'aria-invalid'` | `unknown` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onSearch` | `\| ((query: string, prefix: string) => MentionOption[] \| Promise<MentionOption[]>) \| ((query: string, prefix: string) => Promise<void>) \| ((query: string, prefix: string) => void)` |  |  |
| `onchange` | `(value: string) => void` |  |  |
| `onChange` | `(value: string) => void` |  |  |

### Mentions

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/MentionsInput.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `value` | `string` |  | $bindable | `''` |  |
| `defaultValue` | `string` |  |  |  |  |
| `placeholder` | `string` |  |  |  |  |
| `triggers` | `string[]` |  |  | `['@', '#']` |  |
| `prefix` | `string \| string[]` |  |  |  |  |
| `prefixOptions` | `Record<string, MentionOption[]>` |  |  |  |  |
| `users` | `MentionOption[]` |  |  | `[]` |  |
| `tags` | `MentionOption[]` |  |  | `[]` |  |
| `options` | `MentionOption[]` |  |  |  |  |
| `split` | `string` |  |  | `' '` |  |
| `rows` | `number` |  |  | `3` |  |
| `autoSize` | `boolean \| { minRows?: number; maxRows?: number }` |  |  | `false` |  |
| `disabled` | `boolean` |  |  |  |  |
| `size` | `'mini' \| 'small' \| 'default' \| 'large' \| 'sm' \| 'md' \| 'lg'` |  |  |  |  |
| `variant` | `ControlVariant` |  |  |  |  |
| `status` | `'normal' \| 'error' \| 'warning' \| 'success'` |  |  | `'normal'` |  |
| `invalid` | `boolean` |  |  | `false` |  |
| `aria-invalid` | `boolean \| 'true' \| 'false'` |  |  |  |  |
| `allowClear` | `boolean` |  |  | `false` |  |
| `placement` | `'top' \| 'bottom'` |  |  |  |  |
| `validateSearch` | `(text: string, prefix: string) => boolean` |  |  |  |  |
| `filterOption` | `false \| ((input: string, option: MentionOption) => boolean)` |  |  |  |  |
| `loading` | `boolean` |  |  | `false` |  |
| `notFoundContent` | `string` |  |  |  |  |
| `debounceMs` | `number` |  |  | `200` |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'Mentions'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'Mentions'>>` |  |  |  |  |
| `style` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |
| `'aria-invalid'` | `unknown` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onSearch` | `\| ((query: string, prefix: string) => MentionOption[] \| Promise<MentionOption[]>) \| ((query: string, prefix: string) => Promise<void>) \| ((query: string, prefix: string) => void)` |  |  |
| `onchange` | `(value: string) => void` |  |  |
| `onChange` | `(value: string) => void` |  |  |

### MentionsInput

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/MentionsInput.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `value` | `string` |  | $bindable | `''` |  |
| `defaultValue` | `string` |  |  |  |  |
| `placeholder` | `string` |  |  |  |  |
| `triggers` | `string[]` |  |  | `['@', '#']` |  |
| `prefix` | `string \| string[]` |  |  |  |  |
| `prefixOptions` | `Record<string, MentionOption[]>` |  |  |  |  |
| `users` | `MentionOption[]` |  |  | `[]` |  |
| `tags` | `MentionOption[]` |  |  | `[]` |  |
| `options` | `MentionOption[]` |  |  |  |  |
| `split` | `string` |  |  | `' '` |  |
| `rows` | `number` |  |  | `3` |  |
| `autoSize` | `boolean \| { minRows?: number; maxRows?: number }` |  |  | `false` |  |
| `disabled` | `boolean` |  |  |  |  |
| `size` | `'mini' \| 'small' \| 'default' \| 'large' \| 'sm' \| 'md' \| 'lg'` |  |  |  |  |
| `variant` | `ControlVariant` |  |  |  |  |
| `status` | `'normal' \| 'error' \| 'warning' \| 'success'` |  |  | `'normal'` |  |
| `invalid` | `boolean` |  |  | `false` |  |
| `aria-invalid` | `boolean \| 'true' \| 'false'` |  |  |  |  |
| `allowClear` | `boolean` |  |  | `false` |  |
| `placement` | `'top' \| 'bottom'` |  |  |  |  |
| `validateSearch` | `(text: string, prefix: string) => boolean` |  |  |  |  |
| `filterOption` | `false \| ((input: string, option: MentionOption) => boolean)` |  |  |  |  |
| `loading` | `boolean` |  |  | `false` |  |
| `notFoundContent` | `string` |  |  |  |  |
| `debounceMs` | `number` |  |  | `200` |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'Mentions'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'Mentions'>>` |  |  |  |  |
| `style` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |
| `'aria-invalid'` | `unknown` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onSearch` | `\| ((query: string, prefix: string) => MentionOption[] \| Promise<MentionOption[]>) \| ((query: string, prefix: string) => Promise<void>) \| ((query: string, prefix: string) => void)` |  |  |
| `onchange` | `(value: string) => void` |  |  |
| `onChange` | `(value: string) => void` |  |  |

### Menu

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/Menu.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `items` | `MenuEntry[]` |  |  | `[]` |  |
| `mode` | `'vertical' \| 'horizontal' \| 'pop' \| 'popButton'` |  |  | `'vertical'` |  |
| `theme` | `'light' \| 'dark'` |  |  | `'light'` |  |
| `accordion` | `boolean` |  |  | `false` |  |
| `selected` | `string` |  | $bindable |  |  |
| `openKeys` | `string[]` |  | $bindable | `[]` |  |
| `collapsed` | `boolean` |  |  | `false` |  |
| `levelIndent` | `number` |  |  | `16` |  |
| `maxVisibleItems` | `number` |  |  |  |  |
| `ellipsis` | `boolean` |  |  | `false` |  |
| `autoScrollIntoView` | `boolean` |  |  | `false` |  |
| `autoOpen` | `boolean` |  |  | `false` |  |
| `autoOpenSelected` | `boolean` |  |  | `false` |  |
| `hoverOpenDelay` | `number` |  |  | `90` |  |
| `hoverCloseDelay` | `number` |  |  | `140` |  |
| `label` | `string` |  |  | `'Menu'` |  |
| `class` | `string` |  |  | `''` |  |
| `style` | `string` |  |  |  |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'Menu'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'Menu'>>` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onselect` | `(item: MenuEntry) => void` |  |  |
| `onopenchange` | `(keys: string[]) => void` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `icon` | `Snippet<[MenuEntry]>` |  |  |
| `children` | `Snippet` |  |  |

#### 组件级设计令牌（Component Tokens）

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `bg` | `--svadmin-menu-bg` | `var(--sidebar)` | 菜单背景色 |
| `itemColor` | `--svadmin-menu-item-color` | `var(--sidebar-foreground)` | 菜单项文字色 |
| `itemHoverBg` | `--svadmin-menu-item-hover-bg` | `var(--svadmin-fill-2, var(--muted))` | 菜单项悬停背景色 |
| `itemActiveBg` | `--svadmin-menu-item-active-bg` | `var(--svadmin-fill-2, var(--muted))` | 激活菜单项背景色 |
| `itemActiveColor` | `--svadmin-menu-item-active-color` | `var(--primary)` | 激活菜单项文字与图标色 |
| `itemHeight` | `--svadmin-menu-item-height` | `2.5rem` | 纵向菜单项高度 |
| `itemRadius` | `--svadmin-menu-item-radius` | `var(--border-radius-small, 2px)` | 菜单项圆角 |

### MenuItem

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/MenuItem.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `id` | `string` |  |  |  |  |
| `key` | `string` |  |  |  |  |
| `name` | `string` |  |  |  |  |
| `title` | `string` |  |  |  |  |
| `label` | `string` |  |  |  |  |
| `href` | `string` |  |  |  |  |
| `disabled` | `boolean` |  |  | `false` |  |
| `badge` | `string \| number` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onclick` | `((event: MouseEvent) => void)` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `icon` | `Snippet` |  |  |
| `children` | `Snippet` |  |  |

### MenuItemGroup

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/MenuItemGroup.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string \| Snippet` |  |  |  |  |
| `label` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### MenuManagementTemplate

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/templates/MenuManagementTemplate.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `items` | `MenuManagementItem[]` |  | $bindable | `[]` |  |
| `pageId` | `string` |  |  | `'menu-management'` |  |
| `width` | `'narrow' \| 'default' \| 'wide'` |  |  | `'wide'` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onSave` | `((item: MenuManagementItem, meta: MenuManagementSaveMeta) => void \| Promise<void>)` |  |  |
| `onDelete` | `((item: MenuManagementItem) => void \| Promise<void>)` |  |  |
| `onToggleVisible` | `((item: MenuManagementItem, visible: boolean) => void \| Promise<void>)` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |

### MetricBlock

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/content/MetricBlock.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `label` | `string` | 是 |  |  |  |
| `value` | `string \| number` | 是 |  |  |  |
| `detail` | `string` |  |  |  |  |
| `trend` | `string` |  |  |  |  |
| `trendTone` | `MetricTrendTone` |  |  | `'neutral'` |  |
| `loading` | `boolean` |  |  | `false` |  |
| `href` | `string` |  |  |  |  |
| `valueTitle` | `string` |  |  |  |  |
| `detailTitle` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |
| `classNames` | `MetricBlockClassNames` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onclick` | `(event: MouseEvent) => void` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `icon` | `Snippet` |  |  |

### MetricEventAnnotation

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/ChartAnnotationOverlay.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `annotations` | `ChartAnnotationItem[]` |  |  |  |  |
| `series` | `Array<number \| AnnotationSeriesPoint>` |  |  | `DEFAULT_SERIES` |  |
| `unit` | `string` |  |  | `''` |  |
| `activeId` | `string \| null` |  | $bindable | `'ann-3'` |  |
| `showLines` | `boolean` |  |  | `true` |  |
| `title` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onAnnotationClick` | `((item: ChartAnnotationItem) => void)` |  |  |

### MetricGrid

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/MetricGrid.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `cols` | `1 \| 2 \| 3 \| 4 \| 5 \| 6 \| 'auto'` |  |  | `'auto'` | Column count preset or 'auto' for responsive dashboard layout: - 1: 1 col - 2: 1 -> 2 cols - 3: 1 -> 2 -> 3 cols - 4: 1 -> 2 -> 4 cols - 5: 1 -> 2 -> 3 -> 5 cols - 6: 1 -> 2 -> 3 -> 6 cols - 'auto': 1 -> 2 -> 3 -> 4 cols (default) |
| `gap` | `'sm' \| 'md' \| 'lg'` |  |  | `'md'` | Grid gap size: 'sm' (gap-3), 'md' (gap-4), 'lg' (gap-6) (default: 'md') |
| `title` | `string` |  |  |  | Optional section title |
| `description` | `string` |  |  |  | Optional section description / subtitle |
| `loading` | `boolean` |  |  | `false` | Whether metrics data is currently loading |
| `skeletonCount` | `number` |  |  | `4` | Number of skeleton cards to render during loading (default: 4) |
| `empty` | `boolean` |  |  | `false` | Whether the metric dataset is empty |
| `emptyMessage` | `string` |  |  | `'No metrics available'` | Empty message to display (default: 'No metrics available') |
| `class` | `string` |  |  | `''` | Additional CSS classes for outer container |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  | Custom slot for top-right actions (filters, refresh, timer) |
| `children` | `Snippet` |  | Custom slot for grid contents (GaugeCharts, StatisticCards, etc.) |
| `emptyContent` | `Snippet` |  | Custom slot for empty state presentation |

### MetricsDeltaPill

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/PeriodComparisonCard.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` | 是 |  |  |  |
| `currentValue` | `number` | 是 |  |  |  |
| `previousValue` | `number` | 是 |  |  |  |
| `currentLabel` | `string` |  |  |  |  |
| `previousLabel` | `string` |  |  |  |  |
| `periodName` | `string` |  |  |  |  |
| `prefix` | `string` |  |  | `''` |  |
| `suffix` | `string` |  |  | `''` |  |
| `reverseColor` | `boolean` |  |  | `false` |  |
| `precision` | `number` |  |  | `1` |  |
| `class` | `string` |  |  | `''` |  |

### MetricStrip

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/MetricStrip.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `items` | `MetricStripItem[]` |  |  | `[]` |  |
| `columns` | `2 \| 3 \| 4 \| 5 \| 6 \| 'auto'` |  |  | `'auto'` |  |
| `ariaLabel` | `string` |  |  | `'Metrics overview'` |  |
| `class` | `string` |  |  | `''` |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### MicroApp

- 包入口：`@svadmin/ui/pro` · 源码：`packages/ui/src/components/MicroApp.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `entry` | `string` | 是 |  |  |  |
| `name` | `string` |  |  |  |  |
| `basename` | `string` |  |  |  |  |
| `sandbox` | `boolean \| SandboxWindowOptions` |  |  | `true` |  |
| `cssScope` | `boolean \| string` |  |  | `true` |  |
| `props` | `Record<string, unknown>` |  |  |  |  |
| `globalName` | `string` |  |  |  |  |
| `timeoutMs` | `number` |  |  |  |  |
| `fetchImpl` | `typeof fetch` |  |  |  |  |
| `importModule` | `MountRemoteMicroAppOptions['importModule']` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onMount` | `((handle: MountedRemoteMicroApp) => void)` |  |  |
| `onUnmount` | `(() => void)` |  |  |
| `onError` | `((error: Error) => void)` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `loadingFallback` | `Snippet` |  |  |
| `errorFallback` | `Snippet<[{ error: Error; retry: () => void }]>` |  |  |

### MicroAppBridge

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/MicroAppBridge.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `channel` | `string` |  |  | `'svadmin_microapp'` |  |
| `allowedOrigins` | `string[]` |  |  | `['*']` |  |
| `appId` | `string` |  |  | `'main-bridge'` |  |
| `class` | `string` |  |  | `''` |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### MicroAppFrame

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/MicroAppFrame.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `src` | `string` | 是 |  |  | Target URL to load inside the frame |
| `title` | `string` |  |  | `'Embedded Micro App'` | Human-readable title displayed in the frame header |
| `allowedOrigins` | `string[]` |  |  | `['*']` | Allowed origin whitelist for secure postMessage communication |
| `height` | `string \| number` |  |  | `'650px'` | Height in pixels or CSS string (e.g. '600px', '100%'). Defaults to '650px' unless auto-resizing |
| `autoResize` | `boolean` |  |  | `true` | Allow sub-app to dynamically report its height via postMessage. Defaults to true |
| `theme` | `'light' \| 'dark' \| 'auto'` |  |  | `'auto'` | Current UI color mode ('light' or 'dark') forwarded to the sub-app. |
| `locale` | `string` |  |  | `'zh-CN'` | Current locale forwarded to the sub-app. |
| `showHeader` | `boolean` |  |  | `true` | Show header bar with title, reload, external open and fullscreen toggle. Defaults to true |
| `token` | `string` |  |  |  | Optional auth token forwarded via secure postMessage upon handshake |
| `sandbox` | `string` |  |  | `'allow-scripts allow-same-origin allow-forms allow-popups'` | Iframe sandbox permissions string. Defaults to 'allow-scripts allow-same-origin allow-forms allow-popups' |
| `timeoutMs` | `number` |  |  | `15000` | Timeout in milliseconds before displaying loading error fallback. Defaults to 15000 |
| `class` | `string` |  |  |  | Custom class for outer wrapper |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onready` | `() => void` |  |  |
| `onerror` | `(error: Error) => void` |  |  |
| `onmessage` | `(message: MicroAppMessage) => void` |  |  |

### MicroAppRouteSync

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/MicroAppRouteSync.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `hostBaseUrl` | `string` |  |  | `'https://admin.example.com/portal/bi-workspace'` |  |
| `queryKey` | `string` |  |  | `'subAppRoute'` |  |
| `initialRoute` | `string` |  |  | `'/reports/quarterly-gmv/details'` |  |
| `appName` | `string` |  |  |  |  |
| `title` | `string` |  |  | `'微前端父子应用路由双向无感同步器 (Route Sync)'` |  |
| `description` | `string` |  |  | `'实时协调宿主浏览器 URL 与子应用内部单页路由，消除页面刷新 404 与前进后退断裂'` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onRouteChange` | `((route: string, syncedUrl: string) => void)` |  |  |

### MicroAppSandbox

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/MicroAppSandbox.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `src` | `string` |  |  | `'https://sub-bi.example.internal/embed'` |  |
| `appName` | `string` |  |  | `'企业商业智能 (BI) 报表子应用'` |  |
| `appId` | `string` |  |  | `'app-bi-micro-01'` |  |
| `token` | `string` |  |  | `'Bearer subapp-mock-jwt-token-9821'` |  |
| `theme` | `'light' \| 'dark' \| 'system'` |  |  | `'dark'` |  |
| `locale` | `string` |  |  | `'zh-CN'` |  |
| `height` | `string \| number` |  |  | `420` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onLoad` | `(() => void)` |  |  |
| `onError` | `((error: string) => void)` |  |  |
| `onReload` | `(() => void)` |  |  |

### MicroAppStateBusIndicator

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/MicroAppStateBusIndicator.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `channel` | `string` |  |  | `'svadmin_microapp_global_bus'` |  |
| `appId` | `string` |  |  | `'host_admin_root'` |  |
| `title` | `string` |  |  | `'微前端全局响应式状态总线 (MicroApp State Bus)'` |  |
| `description` | `string` |  |  | `'跨技术栈父子应用双向状态同步、租户上下文广播与事件流转中枢'` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onBroadcast` | `((msg: MicroAppStateMessage) => void)` |  |  |

### MockDataInterceptor

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/MockDataInterceptor.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `rules` | `MockRuleItem[]` |  |  | `defaultRules` |  |
| `isInterceptorActive` | `boolean` |  |  | `true` |  |
| `title` | `string` |  |  | `'前端请求拦截与离线 Mock 沙箱控制台'` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onToggleActive` | `((active: boolean) => void)` |  |  |
| `onSaveRules` | `((rules: MockRuleItem[]) => void)` |  |  |
| `onTestMock` | `((rule: MockRuleItem) => Promise<{ status: number; duration: number; data: unknown }>)` |  |  |

### ModalContextHolder

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/ModalContextHolder.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `controller` | `ImperativeModalController` | 是 |  |  |  |

### ModalForm

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/ModalForm.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `defaultVisible ?? defaultOpen ?? false` |  |
| `visible` | `boolean` |  | $bindable | `undefined` |  |
| `defaultOpen` | `boolean` |  |  |  |  |
| `defaultVisible` | `boolean` |  |  |  |  |
| `title` | `string` | 是 |  |  |  |
| `description` | `string` |  |  |  |  |
| `triggerText` | `string` |  |  | `'Open Form'` |  |
| `triggerVariant` | `'default' \| 'outline' \| 'secondary' \| 'ghost' \| 'destructive'` |  |  | `'default'` |  |
| `triggerSize` | `'default' \| 'sm' \| 'lg' \| 'icon'` |  |  | `'sm'` |  |
| `submitText` | `string` |  |  |  |  |
| `okText` | `string` |  |  |  |  |
| `cancelText` | `string` |  |  |  |  |
| `showSaveAndContinue` | `boolean` |  |  | `false` |  |
| `saveAndContinueText` | `string` |  |  |  |  |
| `resetOnOpen` | `boolean` |  |  | `false` |  |
| `syncToInitialValues` | `boolean` |  |  | `false` |  |
| `autoFocusFirst` | `boolean` |  |  | `false` |  |
| `resourceName` | `string` |  |  |  |  |
| `action` | `'create' \| 'edit'` |  |  | `'create'` |  |
| `recordId` | `string \| number` |  |  |  |  |
| `schemaColumns` | `1 \| 2 \| 3 \| 4` |  |  | `1` |  |
| `widthClass` | `string` |  |  | `''` |  |
| `width` | `number \| string` |  |  |  |  |
| `size` | `'sm' \| 'md' \| 'lg'` |  |  |  |  |
| `maskClosable` | `boolean` |  |  |  |  |
| `draggable` | `boolean` |  |  | `false` |  |
| `fullscreenable` | `boolean` |  |  | `false` |  |
| `fullscreen` | `boolean` |  | $bindable | `false` |  |
| `isSubmitting` | `boolean` |  |  | `false` |  |
| `confirmLoading` | `boolean` |  |  | `false` |  |
| `disabled` | `boolean` |  |  | `false` |  |
| `readonly` | `boolean` |  |  | `false` |  |
| `layout` | `'vertical' \| 'horizontal' \| 'inline'` |  |  | `'vertical'` |  |
| `labelWidth` | `number \| string` |  |  |  |  |
| `labelAlign` | `'left' \| 'right'` |  |  | `'left'` |  |
| `labelCol` | `ProFormColProps` |  |  |  |  |
| `wrapperCol` | `ProFormColProps` |  |  |  |  |
| `formSize` | `'mini' \| 'small' \| 'default' \| 'large'` |  |  |  |  |
| `destroyOnClose` | `boolean` |  |  |  |  |
| `footer` | `Snippet \| false` |  |  |  |  |
| `submitter` | `ProFormSubmitterConfig \| false` |  |  |  |  |
| `initialValues` | `Record<string, unknown>` |  |  | `{}` |  |
| `request` | `() => Promise<Record<string, unknown>>` |  |  |  |  |
| `omitNil` | `boolean` |  |  | `false` |  |
| `confirmDirtyDiff` | `ConfirmDirtyDiffProp` |  |  |  |  |
| `grid` | `boolean` |  |  | `false` |  |
| `rowProps` | `ProFormRowProps` |  |  |  |  |
| `colProps` | `ProFormColProps` |  |  |  |  |
| `validateTrigger` | `'change' \| 'blur' \| 'submit' \| ReadonlyArray<'change' \| 'blur' \| 'submit'>` |  |  | `['change', 'blur', 'submit']` |  |
| `formRef` | `((form: ProFormInstance) => void)` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |
| `fields` | `unknown` |  |  |  |  |
| `tableActionRef` | `TableActionRefLike` |  |  |  |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'Modal'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'Modal'>>` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onFormSuccess` | `(() => void)` |  |  |
| `onValuesChange` | `((changed: Record<string, unknown>, allValues: Record<string, unknown>) => void)` |  |  |
| `onFinishFailed` | `((errorInfo: ProFormFinishFailedInfo) => void)` |  |  |
| `onFinish` | `\| ((values: Record<string, unknown>) => boolean \| Promise<boolean>) \| ((values: Record<string, unknown>) => void) \| ((values: Record<string, unknown>) => Promise<void>)` |  |  |
| `onsubmit` | `\| ((values?: Record<string, unknown>) => boolean \| Promise<boolean>) \| ((values?: Record<string, unknown>) => void) \| ((values?: Record<string, unknown>) => Promise<void>)` |  |  |
| `onOk` | `\| ((values?: Record<string, unknown>) => boolean \| Promise<boolean>) \| ((values?: Record<string, unknown>) => void) \| ((values?: Record<string, unknown>) => Promise<void>)` |  |  |
| `onSaveAndContinue` | `(() => void \| Promise<void>)` |  |  |
| `onReset` | `(() => void)` |  |  |
| `oncancel` | `(() => void)` |  |  |
| `onCancel` | `(() => void)` |  |  |
| `onOpenChange` | `((open: boolean) => void)` |  |  |
| `onVisibleChange` | `((visible: boolean) => void)` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `triggerSnippet` | `Snippet` |  |  |
| `children` | `Snippet` |  |  |

#### 组件级设计令牌（Component Tokens）

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `bg` | `--svadmin-modal-bg` | `var(--color-bg-modal, var(--card))` | 弹窗背景色 |
| `radius` | `--svadmin-modal-radius` | `var(--radius-md)` | 弹窗圆角 |
| `shadow` | `--svadmin-modal-shadow` | `var(--shadow-overlay)` | 弹窗阴影 |

### ModalStepsForm

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/ModalStepsForm.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `defaultOpen` |  |
| `defaultOpen` | `boolean` |  |  | `false` |  |
| `title` | `string` | 是 |  |  |  |
| `description` | `string` |  |  |  |  |
| `triggerText` | `string` |  |  | `'Open Wizard'` |  |
| `triggerVariant` | `'default' \| 'outline' \| 'secondary' \| 'ghost' \| 'destructive'` |  |  | `'default'` |  |
| `triggerSize` | `'default' \| 'sm' \| 'lg' \| 'icon'` |  |  | `'sm'` |  |
| `resourceName` | `string` |  |  |  |  |
| `id` | `string \| number` |  |  |  |  |
| `mode` | `'create' \| 'edit'` |  |  | `'create'` |  |
| `steps` | `StepDef[]` |  |  | `[]` |  |
| `initialValues` | `Record<string, unknown>` |  |  |  |  |
| `layout` | `'vertical' \| 'horizontal' \| 'inline'` |  |  |  |  |
| `labelWidth` | `number \| string` |  |  |  |  |
| `labelAlign` | `'left' \| 'right'` |  |  |  |  |
| `grid` | `boolean` |  |  |  |  |
| `rowProps` | `ProFormRowProps` |  |  |  |  |
| `colProps` | `ProFormColProps` |  |  |  |  |
| `destroyInactiveStep` | `boolean` |  |  |  |  |
| `stepsProps` | `StepsFormStepsProps` |  |  |  |  |
| `formMapRef` | `((ref: { getValues: () => Record<string, unknown>; setValues: (patch: Record<string, unknown>) => void; reset: () => void; gotoStep: (step: number) => Promise<boolean> }) => void)` |  |  |  |  |
| `widthClass` | `string` |  |  | `'sm:max-w-2xl'` |  |
| `draggable` | `boolean` |  |  | `false` |  |
| `fullscreenable` | `boolean` |  |  | `false` |  |
| `fullscreen` | `boolean` |  | $bindable | `false` |  |
| `submitter` | `Snippet<[{ step: number; total: number; prev: () => void; next: () => void; submit: () => void; submitting: boolean }]> \| false` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onFinish` | `\| ((values: Record<string, unknown>) => boolean \| Promise<boolean>) \| ((values: Record<string, unknown>) => void) \| ((values: Record<string, unknown>) => Promise<void>)` |  |  |
| `onStepFinish` | `((stepIndex: number, values: Record<string, unknown>) => Promise<boolean> \| boolean)` |  |  |
| `onSuccess` | `(() => void)` |  |  |
| `onStepChange` | `((step: number) => void)` |  |  |
| `onOpenChange` | `((open: boolean) => void)` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `stepsRender` | `Snippet<[{ steps: StepDef[]; current: number; goto: (index: number) => void }]>` |  |  |
| `stepFormRender` | `Snippet<[{ step: StepDef; index: number; values: Record<string, unknown>; setValue: (key: string, val: unknown) => void; fields: FieldDefinition[] }]>` |  |  |
| `triggerSnippet` | `Snippet` |  |  |
| `children` | `Snippet` |  |  |

### MoneyInput

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/MoneyInput.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `value` | `number \| null` |  | $bindable | `null` | 默认按主单位（元）读写；minorUnits 为 true 时按最小货币单位（分）读写。 |
| `minorUnits` | `boolean` |  |  | `false` |  |
| `locale` | `NumericInputLocale` |  |  |  |  |
| `currency` | `string` |  |  |  |  |
| `min` | `number` |  |  |  | 与 value 使用同一单位；minorUnits 为 true 时同样按分传入。 |
| `max` | `number` |  |  |  |  |
| `step` | `number` |  |  |  |  |
| `precision` | `number` |  |  |  |  |
| `id` | `string` |  |  |  |  |
| `name` | `string` |  |  |  |  |
| `placeholder` | `string` |  |  |  |  |
| `disabled` | `boolean` |  |  |  |  |
| `required` | `boolean` |  |  |  |  |
| `invalid` | `boolean` |  |  |  |  |
| `describedby` | `string` |  |  |  |  |
| `class` | `string` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `((value: number \| null) => void)` |  |  |

### MonitorTemplate

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/templates/MonitorTemplate.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` | 是 |  |  |  |
| `description` | `string` |  |  |  |  |
| `kpis` | `Array<{ label: string; value: string \| number; detail?: string; trend?: string; trendTone?: MetricTrendTone }>` |  |  |  |  |
| `alertItems` | `Array<{ id?: string; title: string; description?: string; tone?: Status; time?: string }>` |  |  |  |  |
| `activityItems` | `TimelineItem[]` |  |  |  |  |
| `statusItems` | `DescriptionItem[]` |  |  |  |  |
| `pageId` | `string` |  |  | `'monitor'` |  |
| `width` | `'narrow' \| 'default' \| 'wide'` |  |  | `'wide'` |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |
| `metrics` | `Snippet` |  |  |
| `alerts` | `Snippet` |  |  |
| `activity` | `Snippet` |  |  |
| `chart` | `Snippet` |  |  |
| `chat` | `Snippet` |  |  |
| `status` | `Snippet` |  |  |
| `quickOperations` | `Snippet` |  |  |
| `information` | `Snippet` |  |  |

### MonthPicker

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/MonthPicker.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `value` | `unknown` |  | $bindable | `null` |  |
| `values` | `unknown` |  | $bindable | `[]` |  |

### MultiDimensionAnalysisTemplate

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/templates/MultiDimensionAnalysisTemplate.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` | 是 |  |  |  |
| `description` | `string` |  |  |  |  |
| `kpis` | `Array<{ label: string; value: string \| number; detail?: string; trend?: string; trendTone?: MetricTrendTone }>` |  |  |  |  |
| `dimensionItems` | `MultiDimensionBreakdownItem[]` |  |  |  |  |
| `insightItems` | `MultiDimensionInsightItem[]` |  |  |  |  |
| `dimensionLabels` | `Array<{ key: string; label: string }>` |  |  |  |  |
| `activeDimension` | `string` |  | $bindable | `undefined` |  |
| `pageId` | `string` |  |  | `'multi-dimension-analysis'` |  |
| `width` | `'narrow' \| 'default' \| 'wide'` |  |  | `'wide'` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onDimensionChange` | `(key: string) => void` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |
| `dimensions` | `Snippet` |  |  |
| `metrics` | `Snippet` |  |  |
| `chart` | `Snippet` |  |  |
| `breakdown` | `Snippet` |  |  |
| `insights` | `Snippet` |  |  |
| `footer` | `Snippet` |  |  |

### MultiModalMediaGallery

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/MediaGallery.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `items` | `MediaGalleryItem[]` |  |  | `[]` |  |
| `maxDisplay` | `number` |  |  | `9` |  |
| `gridCols` | `2 \| 3 \| 4 \| 6` |  |  | `3` |  |
| `watermarkText` | `string` |  |  | `''` |  |
| `enableZoom` | `boolean` |  |  | `true` |  |
| `enableRotate` | `boolean` |  |  | `true` |  |
| `enableDownload` | `boolean` |  |  | `true` |  |
| `enableMetadataDrawer` | `boolean` |  |  | `true` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onItemClick` | `(item: MediaGalleryItem, index: number) => void` |  |  |
| `onDownload` | `(item: MediaGalleryItem) => void` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `customThumbnail` | `Snippet<[{ item: MediaGalleryItem; index: number }]>` |  |  |

### MultiQuotaProgress

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/PlanUsageQuotaBar.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `planName` | `string` |  |  | `'企业旗舰版 (Enterprise)'` | 套餐名称，如 "企业尊享版" 或 "Team Scale" |
| `planBadge` | `string` |  |  | `'活跃订阅中'` | 套餐徽标文本，如 "SLA 99.99%" |
| `quotas` | `QuotaItem[]` |  |  | `[]` | 配额用量维度列表 |
| `resetDateText` | `string` |  |  |  | 下次配额重置时间文案，如 "2026-12-01 自动重置" |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onupgrade` | `(() => void)` |  | 点击升级套餐回调 |

### MultiSelectField

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/fields/MultiSelectField.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `value` | `(string \| number)[] \| null` | 是 |  |  |  |
| `options` | `{ label: string; value: string \| number }[]` |  |  |  |  |
| `maxTagCount` | `number` |  |  |  |  |

### MultiTabKeepAlive

原子打开入口：maxTabs 只在这里准入，宿主直接改 tabs 或下调 maxTabs 不会触发删除。 淘汰需要 onbeforeclose 确认；任一守卫拒绝、抛错、卸载或状态变化都保持 tabs 不变。

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/MultiTabKeepAlive.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `tabs` | `WorkspaceTab[]` |  | $bindable | `[]` |  |
| `activeTabId` | `string` |  | $bindable | `''` |  |
| `maxTabs` | `number` |  |  |  | 可选上限，仅统计非固定标签；不提供则不设隐式默认值。 |
| `draggableReorder` | `boolean` |  |  | `true` |  |
| `routeSnapshotRegistry` | `MultiTabRouteSnapshotRegistry` |  |  |  | Optional LRU route state snapshot registry for AutoTable filters/scroll & Form drafts. |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'MultiTab'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'MultiTab'>>` |  |  |  |  |
| `style` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onselect` | `((tab: WorkspaceTab) => void)` |  |  |
| `onclose` | `((tabId: string) => void)` |  |  |
| `onbeforeclose` | `((tab: WorkspaceTab) => boolean \| Promise<boolean>)` |  | 关闭保护：返回 false（或抛错）时保留标签；异步确认期间不提前移除。 仅对可关闭且未固定的标签调用。 |
| `oncloseothers` | `((tabId: string) => void)` |  |  |
| `oncloseright` | `((tabId: string) => void)` |  |  |
| `oncloseall` | `(() => void)` |  |  |
| `onpinchange` | `((tabId: string, pinned: boolean) => void)` |  |  |
| `onreorder` | `((tabs: WorkspaceTab[], fromIndex: number, toIndex: number) => void)` |  |  |
| `onCaptureRouteState` | `((tab: WorkspaceTab) => { tableState?: MultiTabRouteStateSnapshot['tableState']; formDrafts?: MultiTabRouteStateSnapshot['formDrafts']; dirty?: boolean })` |  |  |
| `onRestoreRouteState` | `((tab: WorkspaceTab, snapshot: MultiTabRouteStateSnapshot) => void)` |  |  |
| `onrefresh` | `((tab: WorkspaceTab) => void)` |  |  |
| `onTabLimitReached` | `((detail: WorkspaceTabLimitReachedDetail) => void)` |  | 打开准入失败且未改动 tabs 时报告，由宿主决定提示或拒绝。 |

### NativeCustomizableSelect

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/NativeCustomizableSelect.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `options` | `readonly CustomizableSelectOption[]` | 是 |  |  |  |
| `value` | `string` |  | $bindable | `''` |  |
| `name` | `string` |  |  |  |  |
| `id` | `string` |  |  |  |  |
| `placeholder` | `string` |  |  |  |  |
| `disabled` | `boolean` |  |  | `false` |  |
| `required` | `boolean` |  |  | `false` |  |
| `ariaLabel` | `string` |  |  |  |  |
| `class` | `string` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `((value: string) => void)` |  |  |

### NestedRecordExplorer

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/MasterSubTableDrawer.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |  |
| `masterRecord` | `Record<string, unknown>` |  |  | `{}` |  |
| `masterFields` | `MasterFieldMeta[]` |  |  | `[ { key: 'orderNo', label: '主订单编号' }, { key: 'customer', label: '客户姓名' }, { key: 'status', label: '审批状态' }, { key: 'totalAmount', label: '核算总金额' }, ]` |  |
| `subColumns` | `SubTableColumnMeta[]` |  |  | `[ { key: 'sku', label: '商品SKU' }, { key: 'name', label: '品名' }, { key: 'quantity', label: '采购数量', align: 'right' }, { key: 'unitPrice', label: '单价', align: 'right' }, { key: 'subtotal', label: '小计', align: 'right' }, ]` |  |
| `subItems` | `Array<Record<string, unknown>>` |  | $bindable | `[ { sku: 'HW-01', name: '万兆光模块', quantity: 20, unitPrice: '¥380.00', subtotal: '¥7,600.00' }, { sku: 'HW-02', name: '机架式光缆熔接盒', quantity: 4, unitPrice: '¥850.00', subtotal: '¥3,400.00' }, ]` |  |
| `title` | `string` |  |  |  |  |
| `subTitle` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onAddSubItem` | `(() => void)` |  |  |
| `onDeleteSubItem` | `((index: number, item: Record<string, unknown>) => void)` |  |  |
| `onSave` | `((subItems: Array<Record<string, unknown>>) => void)` |  |  |

### NetworkTable

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/content/NetworkTable.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `rows` | `T[]` |  |  | `[]` |  |
| `columns` | `NetworkColumn<T>[]` | 是 |  |  |  |
| `state` | `BlockingDataStateKind` |  |  |  |  |
| `stateTitle` | `string` |  |  |  |  |
| `stateDescription` | `string` |  |  |  |  |
| `emptyTitle` | `string` |  |  |  |  |
| `emptyDescription` | `string` |  |  |  |  |
| `retry` | `() => void` |  |  |  |  |
| `retryLabel` | `string` |  |  |  |  |
| `loadingLabel` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `row` | `Snippet<[T]>` |  |  |

### NetworkUserCard

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/content/NetworkUserCard.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `user` | `NetworkUser` | 是 |  |  |  |
| `tags` | `string[]` |  |  | `[]` |  |
| `metrics` | `NetworkMetric[]` |  |  | `[]` |  |
| `verified` | `boolean` |  |  | `false` |  |
| `verifiedLabel` | `string` |  |  | `'Verified'` |  |
| `connected` | `boolean` |  |  | `false` |  |
| `connectLabel` | `string` |  |  | `'Connect'` |  |
| `connectedLabel` | `string` |  |  | `'Connected'` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onconnect` | `() => void` |  |  |
| `onmessage` | `() => void` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `footer` | `Snippet` |  |  |

### NotificationCenter

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/NotificationCenter.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `items` | `NotificationItem[]` |  |  |  |  |
| `title` | `string` |  |  |  |  |
| `emptyText` | `string` |  |  |  |  |
| `markAllText` | `string` |  |  |  |  |
| `unreadCount` | `number` |  |  |  |  |
| `showFilters` | `boolean` |  |  | `false` |  |
| `showTabBadges` | `boolean` |  |  | `false` |  |
| `categories` | `string[]` |  |  |  |  |
| `category` | `string` |  | $bindable | `'all'` |  |
| `allLabel` | `string` |  |  |  |  |
| `loading` | `boolean` |  |  | `false` |  |
| `hasMore` | `boolean` |  |  | `false` |  |
| `loadingMore` | `boolean` |  |  | `false` |  |
| `loadMore` | `(() => void \| Promise<void>)` |  |  |  |  |
| `loadMoreText` | `string` |  |  |  |  |
| `open` | `boolean` |  | $bindable | `false` |  |
| `showDrawerButton` | `boolean` |  |  | `false` |  |
| `clearText` | `string` |  |  |  |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'Notification'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'Notification'>>` |  |  |  |  |
| `style` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onopendrawer` | `(() => void)` |  |  |
| `onread` | `((item: NotificationItem) => void \| Promise<void>)` |  |  |
| `onreadall` | `(() => void \| Promise<void>)` |  |  |
| `onclear` | `(() => void \| Promise<void>)` |  |  |
| `onopen` | `((item: NotificationItem) => void \| Promise<void>)` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

#### 组件级设计令牌（Component Tokens）

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `bg` | `--svadmin-notification-bg` | `var(--card)` | 通知提醒卡片背景色 |
| `borderColor` | `--svadmin-notification-border-color` | `var(--border)` | 通知提醒卡片边框色 |
| `radius` | `--svadmin-notification-radius` | `var(--radius)` | 通知提醒卡片圆角 |
| `width` | `--svadmin-notification-width` | `340px` | 通知提醒卡片宽度 |
| `padding` | `--svadmin-notification-padding` | `20px` | 通知提醒卡片内边距 |

### NotificationDrawer

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/NotificationDrawer.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |  |
| `items` | `NotificationItem[]` |  | $bindable | `[]` |  |
| `dndEnabled` | `boolean` |  | $bindable | `false` |  |
| `hasMore` | `boolean` |  |  | `false` |  |
| `loadingMore` | `boolean` |  |  | `false` |  |
| `loadMore` | `() => void \| Promise<void>` |  |  |  |  |
| `loadMoreText` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onClose` | `() => void \| Promise<void>` |  |  |
| `onItemClick` | `(item: NotificationItem) => void \| Promise<void>` |  |  |
| `onMarkAllRead` | `() => void \| Promise<void>` |  |  |
| `onClearRead` | `() => void \| Promise<void>` |  |  |
| `onToggleDnd` | `(enabled: boolean) => void \| Promise<void>` |  |  |
| `onAction` | `(actionId: string, item: NotificationItem) => void \| Promise<void>` |  |  |
| `onError` | `(error: unknown) => void` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `customItem` | `Snippet<[{ item: NotificationItem; index: number }]>` |  |  |

### NotificationsSettings

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/NotificationsSettings.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `preferencesProvider` | `NotificationPreferencesProvider` |  |  |  |  |
| `headingLevel` | `'h1' \| 'h2'` |  |  | `'h1'` |  |

### NumberField

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/fields/NumberField.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `value` | `number \| string \| null` | 是 |  |  |  |
| `locale` | `string` |  |  | `'en-US'` |  |
| `currency` | `string` |  |  |  |  |
| `unit` | `string` |  |  |  |  |
| `prefix` | `string` |  |  |  |  |
| `precision` | `number` |  |  |  |  |
| `compact` | `boolean` |  |  | `false` |  |
| `signed` | `boolean` |  |  | `false` |  |
| `tabular` | `boolean` |  |  | `true` |  |
| `options` | `Intl.NumberFormatOptions` |  |  | `{}` |  |
| `nullLabel` | `string` |  |  | `'—'` |  |
| `class` | `string` |  |  | `''` |  |

### NumberInput

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/NumberInput.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `mode` | `'embed' \| 'button'` |  |  |  | 步进器呈现模式：'embed' 右侧悬浮上下微调，'button' 左右方形 -/+ 按钮。 |
| `value` | `number \| null` |  | $bindable | `null` |  |
| `locale` | `NumericInputLocale` |  |  |  |  |
| `min` | `number` |  |  |  |  |
| `max` | `number` |  |  |  |  |
| `step` | `number` |  |  |  |  |
| `minString` | `string` |  |  |  |  |
| `maxString` | `string` |  |  |  |  |
| `stepString` | `string` |  |  |  |  |
| `precision` | `number` |  |  |  |  |
| `controls` | `boolean` |  |  |  |  |
| `controlsMode` | `NumericInputControlsMode` |  |  |  |  |
| `formatter` | `((value: string) => string)` |  |  |  |  |
| `parser` | `((displayValue: string) => string)` |  |  |  |  |
| `prefix` | `string` |  |  |  |  |
| `suffix` | `string` |  |  |  |  |
| `stringMode` | `boolean` |  |  |  |  |
| `stringValue` | `string \| null` |  | $bindable | `null` |  |
| `id` | `string` |  |  |  |  |
| `name` | `string` |  |  |  |  |
| `placeholder` | `string` |  |  |  |  |
| `size` | `'mini' \| 'small' \| 'default' \| 'large'` |  |  |  |  |
| `readonly` | `boolean` |  |  |  |  |
| `variant` | `ControlVariant` |  |  |  |  |
| `disabled` | `boolean` |  |  |  |  |
| `required` | `boolean` |  |  |  |  |
| `invalid` | `boolean` |  |  |  |  |
| `describedby` | `string` |  |  |  |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'NumberInput'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'NumberInput'>>` |  |  |  |  |
| `style` | `string` |  |  |  |  |
| `class` | `string` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onstringchange` | `((value: string \| null) => void)` |  |  |
| `onchange` | `((value: number \| null) => void)` |  |  |

### NumberRoll

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/NumberRoll.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `value` | `number` | 是 |  |  |  |
| `from` | `number` |  |  | `0` |  |
| `duration` | `number` |  |  | `1200` |  |
| `decimals` | `number` |  |  | `0` |  |
| `separator` | `string` |  |  | `','` |  |
| `decimalSeparator` | `string` |  |  | `'.'` |  |
| `prefix` | `string` |  |  | `''` |  |
| `suffix` | `string` |  |  | `''` |  |
| `trendColor` | `boolean` |  |  | `false` |  |
| `showTrendIcon` | `boolean` |  |  | `false` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `oncomplete` | `() => void` |  |  |

### NumericInput

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/NumericInput.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `value` | `number \| null` |  | $bindable | `null` |  |
| `mode` | `InputMode` |  |  | `'number'` |  |
| `currency` | `string` |  |  |  |  |
| `scale` | `'100' \| '1'` |  |  | `'100'` |  |
| `locale` | `NumericInputLocale` |  |  |  |  |
| `min` | `number` |  |  |  |  |
| `max` | `number` |  |  |  |  |
| `step` | `number` |  |  |  |  |
| `minString` | `string` |  |  |  |  |
| `maxString` | `string` |  |  |  |  |
| `stepString` | `string` |  |  |  |  |
| `precision` | `number` |  |  |  |  |
| `controls` | `boolean` |  |  | `true` |  |
| `hideControl` | `boolean` |  |  | `false` |  |
| `controlsMode` | `ControlsMode` |  |  | `'embed'` |  |
| `changeOnWheel` | `boolean` |  |  | `false` |  |
| `allowClear` | `boolean` |  |  | `false` |  |
| `formatter` | `((value: string) => string)` |  |  |  |  |
| `parser` | `((displayValue: string) => string)` |  |  |  |  |
| `prefix` | `string \| Snippet` |  |  |  |  |
| `suffix` | `string \| Snippet` |  |  |  |  |
| `stringMode` | `boolean` |  |  | `false` |  |
| `stringValue` | `string \| null` |  | $bindable | `null` |  |
| `id` | `string` |  |  |  |  |
| `name` | `string` |  |  |  |  |
| `placeholder` | `string` |  |  |  |  |
| `size` | `'mini' \| 'small' \| 'default' \| 'large'` |  |  |  |  |
| `readonly` | `boolean` |  |  | `false` |  |
| `variant` | `ControlVariant` |  |  |  |  |
| `status` | `'normal' \| 'error' \| 'warning'` |  |  | `'normal'` |  |
| `disabled` | `boolean` |  |  |  |  |
| `required` | `boolean` |  |  | `false` |  |
| `invalid` | `boolean` |  |  | `false` |  |
| `describedby` | `string` |  |  |  |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'NumberInput'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'NumberInput'>>` |  |  |  |  |
| `style` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onclear` | `(() => void)` |  |  |
| `onstringchange` | `((value: string \| null) => void)` |  |  |
| `onchange` | `((value: number \| null) => void)` |  |  |
| `onChange` | `((value: number \| null) => void)` |  |  |

### OfflineBanner

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/OfflineSyncBanner.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `isOnline` | `boolean` |  | $bindable | `true` |  |
| `pendingMutations` | `PendingMutation[]` |  | $bindable | `[]` |  |
| `autoSync` | `boolean` |  |  | `true` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onsync` | `(mutations: PendingMutation[]) => void \| Promise<void>` |  |  |
| `onretry` | `(mutationId: string) => void` |  |  |

### OfflineGuard

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/OfflineGuard.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `online` | `boolean` |  |  |  | Controlled online state |
| `mode` | `'disable' \| 'overlay'` |  |  | `'disable'` | Guard protection mode: 'disable' reduces opacity and blocks pointer events; 'overlay' renders a translucent card overlay. Defaults to 'disable'. |
| `message` | `string` |  |  | `'Actions temporarily restricted while offline to prevent data loss'` | Custom offline alert message displayed when blocked |
| `class` | `string` |  |  |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |
| `fallback` | `Snippet` |  |  |

### OfflineMockStudio

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/MockDataInterceptor.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `rules` | `MockRuleItem[]` |  |  | `defaultRules` |  |
| `isInterceptorActive` | `boolean` |  |  | `true` |  |
| `title` | `string` |  |  | `'前端请求拦截与离线 Mock 沙箱控制台'` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onToggleActive` | `((active: boolean) => void)` |  |  |
| `onSaveRules` | `((rules: MockRuleItem[]) => void)` |  |  |
| `onTestMock` | `((rule: MockRuleItem) => Promise<{ status: number; duration: number; data: unknown }>)` |  |  |

### OfflineSyncBanner

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/OfflineSyncBanner.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `isOnline` | `boolean` |  | $bindable | `true` |  |
| `pendingMutations` | `PendingMutation[]` |  | $bindable | `[]` |  |
| `autoSync` | `boolean` |  |  | `true` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onsync` | `(mutations: PendingMutation[]) => void \| Promise<void>` |  |  |
| `onretry` | `(mutationId: string) => void` |  |  |

### OmnibarCommandPalette

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/OmnibarCommandPalette.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |  |
| `shortcutKey` | `string` |  |  | `'k'` |  |
| `placeholder` | `string` |  |  | `'输入命令、查找页面或搜索实体资源… (⌘K)'` |  |
| `emptyText` | `string` |  |  | `'未找到匹配的命令或资源'` |  |
| `items` | `CommandPaletteItem[]` |  |  | `[ { id: 'nav-dashboard', title: '运营与财务仪表盘', category: 'navigation', categoryLabel: '系统导航', description: '高管大屏与实时多维指标看板', shortcut: 'G D' }, { id: 'nav-users', title: '用户与组织架构管理', category: 'navigation', categoryLabel: '系统导航', description: '多租户员工、部门与岗位授权', shortcut: 'G U' }, { id: 'nav-audit', title: '安全审计与合规追溯', category: 'navigation', categoryLabel: '系统导航', description: '数据变更前/后对比与高危命令日志', shortcut: 'G A' }, { id: 'act-new-order', title: '新建采购审批流', category: 'actions', categoryLabel: '快捷操作', description: '发起大额资金划转与双人复核工单', shortcut: '⌘ N', badge: '审批' }, { id: 'act-export', title: '导出全量报表数据', category: 'actions', categoryLabel: '快捷操作', description: '按脱敏合规格式生成 CSV / XLSX', shortcut: '⌘ E' }, { id: 'res-order-88', title: '订单 #ORD-2026-9882 (未结算)', category: 'resources', categoryLabel: '业务实体', description: '金额 ¥48,200 · 客户: 华东智能电网', badge: '进行中' }, { id: 'res-cust-12', title: '客户: 智汇能源物联科技有限公司', category: 'resources', categoryLabel: '业务实体', description: '战略级签约企业 · 租户代码: CUST-ZH01' }, { id: 'ai-explain', title: 'AI 智能规则解读', category: 'ai', categoryLabel: '智能助手', description: '将当前复杂 SQL 或筛选表达式解释为白话', badge: 'AI' }, ]` |  |
| `recentItemIds` | `string[]` |  |  |  |  |
| `enableAiSuggestions` | `boolean` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onSelect` | `((item: CommandPaletteItem) => void)` |  |  |
| `onClose` | `(() => void)` |  |  |

### OrganizationGraph

- 包入口：`@svadmin/charts` · 源码：`packages/charts/src/components/OrganizationGraph.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `data` | `OrgNode \| null` |  |  | `null` |  |
| `direction` | `'vertical' \| 'horizontal'` |  |  | `'vertical'` |  |
| `collapsible` | `boolean` |  |  | `true` |  |
| `height` | `number` |  |  | `300` |  |
| `showTooltip` | `boolean` |  |  | `true` |  |
| `showExport` | `boolean` |  |  | `false` |  |
| `exportFilename` | `string` |  |  | `'organization-graph'` |  |
| `loading` | `boolean` |  |  | `false` |  |
| `error` | `string \| boolean \| Error \| null` |  |  | `null` |  |
| `emptyText` | `string` |  |  |  |  |
| `locale` | `string` |  |  |  |  |
| `dir` | `ChartDir` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onretry` | `(() => void)` |  |  |
| `onSelect` | `(node: OrgNode) => void` |  |  |

### OrgChart

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/OrgChart.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `data` | `OrgNode \| OrgNode[]` | 是 |  |  | Root organization node or list of root nodes |
| `direction` | `'vertical' \| 'horizontal'` |  |  | `'vertical'` | Orientation: 'vertical' (top-to-bottom) or 'horizontal' (left-to-right) |
| `class` | `string` |  |  | `''` | Extra classes |
| `enableZoomPan` | `boolean` |  |  | `true` | Enable interactive zoom and pan toolbar |
| `enableExport` | `boolean` |  |  | `true` | Enable SVG export |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onnodeclick` | `((node: OrgNode) => void)` |  | Node click event callback |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet<[OrgNode]>` |  | Custom node content slot |

### OrgTreePicker

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/OrgTreePicker.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `departments` | `OrgDepartment[]` |  |  | `[]` | Departments hierarchy tree |
| `members` | `OrgMember[]` |  |  | `[]` | Flat list of organization members |
| `selectedUserIds` | `string[]` |  | $bindable | `[]` | Bound list of selected user IDs |
| `multiple` | `boolean` |  |  | `true` | Whether multiple users can be selected (default: true) |
| `maxCount` | `number` |  |  |  | Maximum allowed selections |
| `class` | `string` |  |  | `''` | Additional CSS classes |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `((selectedIds: string[], selectedMembers: OrgMember[]) => void)` |  | Callback when selection changes |

### OtpInput

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/OtpInput.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `length` | `number` |  |  | `6` |  |
| `value` | `string \| string[]` |  | $bindable |  |  |
| `defaultValue` | `string \| string[]` |  |  | `''` |  |
| `type` | `'number' \| 'text' \| 'alphanumeric'` |  |  | `'alphanumeric'` |  |
| `mask` | `boolean \| string` |  |  | `false` |  |
| `disabled` | `boolean` |  |  |  |  |
| `readonly` | `boolean` |  |  | `false` |  |
| `error` | `boolean` |  |  | `false` |  |
| `status` | `'error' \| 'warning' \| 'normal'` |  |  | `'normal'` |  |
| `resetOnError` | `boolean` |  |  | `false` |  |
| `variant` | `'outlined' \| 'filled' \| 'borderless' \| 'underlined'` |  |  |  |  |
| `autoFocus` | `boolean` |  |  | `false` |  |
| `size` | `'mini' \| 'small' \| 'default' \| 'large' \| 'sm' \| 'md' \| 'lg'` |  |  |  |  |
| `separator` | `string \| ((index: number, character: string) => string)` |  |  |  |  |
| `separatorInterval` | `number` |  |  |  |  |
| `formatter` | `(char: string) => string` |  |  |  |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'OtpInput'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'OtpInput'>>` |  |  |  |  |
| `style` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |
| `aria-label` | `string` |  |  |  |  |
| `'aria-label'` | `unknown` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `(value: string) => void` |  |  |
| `oncomplete` | `(value: string) => void \| Promise<void>` |  |  |
| `onFinish` | `(value: string) => void \| Promise<void>` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `separatorRender` | `Snippet<[{ index: number; character: string }]>` |  |  |

### Overflow

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/Overflow.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `items` | `T[]` | 是 |  |  |  |
| `max` | `number` |  |  | `3` |  |
| `moreLabel` | `string` |  |  | `'More'` |  |
| `class` | `string` |  |  |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet<[T, number]>` | 是 |  |

### OverflowList

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/OverflowList.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `items` | `readonly T[]` | 是 |  |  |  |
| `maxVisible` | `number` |  |  |  |  |
| `collapseFrom` | `'end' \| 'start'` |  |  | `'end'` |  |
| `from` | `'end' \| 'start'` |  |  |  |  |
| `margin` | `number` |  |  | `4` |  |
| `min` | `number` |  |  | `1` |  |
| `overflowLabel` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `item` | `Snippet<[T, number]>` | 是 |  |
| `overflow` | `Snippet<[T[]]>` |  |  |

### PageContainer

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/PageContainer.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string \| Snippet` |  |  |  | Main page title text |
| `subTitle` | `string \| Snippet` |  |  |  | Subtitle or secondary description text |
| `breadcrumbs` | `PageContainerBreadcrumb[]` |  |  |  | Breadcrumb trail items |
| `breadcrumb` | `PageContainerBreadcrumb[] \| false` |  |  |  | Alias for breadcrumbs (pass false to hide auto-breadcrumbs) |
| `backIcon` | `boolean` |  |  | `false` | Whether to show back navigation button |
| `avatar` | `string \| { src?: string; alt?: string; fallback?: string } \| Snippet` |  |  |  | Avatar next to page title |
| `tags` | `PageContainerTag[]` |  |  |  | Status tags or badges displayed next to the title |
| `tabs` | `PageContainerTab[]` |  |  |  | Header tabs navigation items |
| `tabList` | `PageContainerTab[]` |  |  |  | Alias for tabs |
| `activeTab` | `string` |  | $bindable |  | Currently active tab key |
| `tabActiveKey` | `string` |  | $bindable |  | Alias for activeTab |
| `defaultActiveTab` | `string` |  |  |  | Default active tab for uncontrolled usage |
| `defaultTabActiveKey` | `string` |  |  |  | Alias for defaultActiveTab |
| `ghost` | `boolean \| 'auto'` |  |  |  | If true, content has no card wrapper background (transparent). 'auto' (default when omitted) drops outer border when composing modular cards/tables. |
| `contentWidth` | `'fluid' \| 'fixed'` |  |  | `'fluid'` | Content container width layout ('fluid' or 'fixed') |
| `fixedHeader` | `boolean` |  |  | `false` | Whether header is fixed/sticky at top |
| `stickyHeader` | `boolean` |  |  | `false` |  |
| `flushHeader` | `boolean` |  |  | `false` | Flush header edge-to-edge against Layout viewport padding |
| `content` | `string \| Snippet` |  |  |  | Content area below title in header |
| `extraContent` | `string \| Snippet` |  |  |  | Secondary content area on the right side of header content |
| `header` | `Snippet \| PageContainerHeaderConfig` |  |  |  | Custom complete header slot or header config object |
| `stickyFooter` | `boolean` |  |  | `false` | Render footer inside sticky FooterToolbar at the bottom of the page |
| `loading` | `boolean` |  |  | `false` | Show structural loading skeleton inside the content area |
| `loadingType` | `'list' \| 'result' \| 'descriptions' \| 'table' \| 'form' \| 'cards'` |  |  | `'table'` | Skeleton layout preset when loading is true |
| `watermark` | `boolean \| { content?: string \| string[]; opacity?: number; gap?: [number, number] }` |  |  | `false` | Optional page watermark configuration |
| `affixProps` | `{ offsetTop?: number }` |  |  |  | Optional sticky header affix options (Pro PageContainer compat) |
| `affixTabs` | `boolean` |  |  | `false` | Whether tab bar remains sticky at top when scrolling |
| `destroyInactiveTabPane` | `boolean` |  |  | `false` | Destroy inactive tab pane DOM when switching tabs |
| `waterMarkProps` | `{ content?: string \| string[]; opacity?: number; gap?: [number, number] }` |  |  |  | Optional watermark props object alias (Pro PageContainer compat) |
| `tabProps` | `{ size?: 'sm' \| 'md'; type?: 'line' \| 'card' \| 'editable-card'; hideAdd?: boolean; onEdit?: (targetKey: string, action: 'add' \| 'remove') => void; }` |  |  |  | Optional header tab strip styling configuration |
| `class` | `string` |  |  | `''` | Additional classes |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onback` | `() => void` |  | Callback when back button is clicked |
| `onBack` | `() => void` |  | Alias for onback |
| `ontabchange` | `(key: string) => void` |  | Callback triggered when a tab is selected |
| `onTabChange` | `(key: string) => void` |  | Alias for ontabchange |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `breadcrumbRender` | `Snippet<[{ items: PageContainerBreadcrumb[] }]>` |  | Custom breadcrumb renderer |
| `children` | `Snippet` |  | Main content body |
| `extra` | `Snippet` |  | Extra actions slot placed on top right |
| `footer` | `Snippet` |  | Footer slot below page body or sticky FooterToolbar when stickyFooter=true |
| `tabBarExtraContent` | `Snippet` |  | Extra content aligned right in the header tab strip |

### PageHeader

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/PageHeader.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string \| Snippet` | 是 |  |  |  |
| `description` | `string \| Snippet` |  |  |  |  |
| `subTitle` | `string \| Snippet` |  |  |  |  |
| `backIcon` | `Snippet \| boolean` |  |  |  |  |
| `backLabel` | `string` |  |  |  |  |
| `showBreadcrumbs` | `boolean` |  |  | `true` |  |
| `headerStyle` | `string` |  |  |  |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'PageHeader'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'PageHeader'>>` |  |  |  |  |
| `style` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onBack` | `() => void` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |
| `extra` | `Snippet` |  |  |
| `tags` | `Snippet` |  |  |
| `back` | `Snippet` |  |  |
| `breadcrumb` | `Snippet` |  |  |
| `footer` | `Snippet` |  |  |

### PagePattern

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/PagePattern.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `kind` | `PagePatternKind` | 是 |  |  |  |
| `title` | `string` | 是 |  |  |  |
| `description` | `string` |  |  |  |  |
| `eyebrow` | `string` |  |  |  |  |
| `width` | `'narrow' \| 'default' \| 'wide'` |  |  |  |  |
| `density` | `'compact' \| 'comfortable'` |  |  | `'comfortable'` | @deprecated Accepted for compatibility; the product baseline is shared. |
| `pageId` | `string` |  |  |  |  |
| `state` | `PagePatternState` |  |  | `'ready'` |  |
| `stateTitle` | `string` |  |  |  |  |
| `stateDescription` | `string` |  |  |  |  |
| `retry` | `() => void` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |
| `toolbar` | `Snippet` |  |  |
| `metrics` | `Snippet` |  |  |
| `secondary` | `Snippet` |  |  |
| `children` | `Snippet` | 是 |  |
| `footer` | `Snippet` |  |  |
| `stateAction` | `Snippet` |  |  |

### PageSection

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/content/PageSection.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` | 是 |  |  |  |
| `description` | `string` |  |  |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |
| `children` | `Snippet` | 是 |  |

### PageSkeleton

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/PageSkeleton.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `type` | `'list' \| 'show' \| 'form'` |  |  | `'list'` |  |
| `rows` | `number` |  |  | `5` |  |
| `ariaLabel` | `string` |  |  | `'Loading page'` |  |
| `class` | `string` |  |  | `''` |  |

#### 组件级设计令牌（Component Tokens）

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `bg` | `--svadmin-skeleton-bg` | `var(--svadmin-fill-2, var(--muted))` | 骨架屏基础占位背景色 |
| `shimmerColor` | `--svadmin-skeleton-shimmer-color` | `var(--svadmin-fill-3, var(--border))` | 骨架屏流光高亮颜色 |
| `radius` | `--svadmin-skeleton-radius` | `var(--border-radius-small, 2px)` | 骨架屏圆角 |

### PageToolbar

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/content/PageToolbar.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `class` | `string` |  |  | `''` |  |
| `classNames` | `ProductToolbarClassNames` |  |  |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `leading` | `Snippet` |  |  |
| `trailing` | `Snippet` |  |  |
| `children` | `Snippet` |  |  |

### Paragraph

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/TypographyText.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `text` | `string` |  | $bindable | `''` |  |
| `type` | `TypographyType` |  |  | `'default'` |  |
| `strong` | `boolean` |  |  | `false` |  |
| `bold` | `boolean` |  |  | `false` |  |
| `disabled` | `boolean` |  |  | `false` |  |
| `italic` | `boolean` |  |  | `false` |  |
| `underline` | `boolean` |  |  | `false` |  |
| `delete` | `boolean` |  |  | `false` |  |
| `mark` | `boolean` |  |  | `false` |  |
| `code` | `boolean` |  |  | `false` |  |
| `keyboard` | `boolean` |  |  | `false` |  |
| `blockquote` | `boolean` |  |  | `false` |  |
| `spacing` | `'default' \| 'close'` |  |  | `'default'` |  |
| `copyable` | `boolean \| TypographyCopyableConfig` |  |  | `false` |  |
| `copyLabel` | `string` |  |  |  |  |
| `copyDescription` | `string` |  |  |  |  |
| `ellipsis` | `boolean \| TypographyEllipsisConfig` |  |  | `false` |  |
| `editable` | `boolean \| TypographyEditableConfig` |  |  | `false` |  |
| `editing` | `boolean` |  | $bindable | `false` |  |
| `multiline` | `boolean` |  |  | `false` |  |
| `editLabel` | `string` |  |  |  |  |
| `saveLabel` | `string` |  |  |  |  |
| `cancelLabel` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `((text: string) => void)` |  |  |
| `oncopied` | `((text: string) => void)` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### ParallelChart

- 包入口：`@svadmin/charts` · 源码：`packages/charts/src/components/ParallelChart.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `data` | `ParallelDatum[]` |  |  | `[]` |  |
| `dimensions` | `ParallelDimension[]` |  |  |  |  |
| `config` | `ChartConfig` |  |  |  |  |
| `height` | `number` |  |  | `260` |  |
| `smooth` | `boolean` |  |  | `false` |  |
| `showLegend` | `boolean` |  |  | `true` |  |
| `showTooltip` | `boolean` |  |  | `true` |  |
| `showExport` | `boolean` |  |  | `false` |  |
| `exportFilename` | `string` |  |  | `'parallel-chart'` |  |
| `loading` | `boolean` |  |  | `false` |  |
| `error` | `string \| boolean \| Error \| null` |  |  | `null` |  |
| `emptyText` | `string` |  |  |  |  |
| `locale` | `string` |  |  |  |  |
| `dir` | `ChartDir` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onretry` | `() => void` |  |  |
| `onSelect` | `(datum: ParallelDatum, index: number) => void` |  |  |

### PasswordInput

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/PasswordInput.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `id` | `string` | 是 |  |  |  |
| `name` | `string` |  |  |  |  |
| `label` | `string` |  |  | `'Password'` |  |
| `value` | `string` |  | $bindable | `untrack(() => defaultValue)` |  |
| `defaultValue` | `string` |  |  | `''` |  |
| `placeholder` | `string` |  |  | `'••••••••'` |  |
| `autocomplete` | `FullAutoFill` |  |  | `'current-password'` |  |
| `showStrength` | `boolean` |  |  | `false` |  |
| `showCapsLockWarning` | `boolean` |  |  | `true` |  |
| `disabled` | `boolean` |  |  |  |  |
| `showLabel` | `boolean` |  |  |  |  |
| `visibilityToggle` | `boolean` |  |  | `true` |  |
| `visibility` | `boolean` |  | $bindable |  |  |
| `defaultVisibility` | `boolean` |  |  | `false` |  |
| `size` | `'mini' \| 'small' \| 'default' \| 'large'` |  |  |  |  |
| `variant` | `ControlVariant` |  |  |  |  |
| `status` | `'error' \| 'warning' \| 'normal'` |  |  | `'normal'` |  |
| `class` | `string` |  |  | `''` |  |
| `ariaInvalid` | `'true' \| 'false'` |  |  |  |  |
| `ariaDescribedby` | `string` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onvisibilitychange` | `(visible: boolean) => void` |  |  |
| `onchange` | `(value: string) => void` |  |  |

### PdfDocumentViewer

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/PdfDocumentViewer.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `fileUrl` | `string` |  |  | `''` |  |
| `fileName` | `string` |  |  | `'Contract_Document.pdf'` |  |
| `totalPages` | `number` |  |  | `1` |  |
| `currentPage` | `number` |  | $bindable | `1` |  |
| `stamps` | `DocumentStamp[]` |  |  | `[]` |  |
| `allowPrint` | `boolean` |  |  | `true` | Show the print action button in the toolbar (default true). |
| `allowDownload` | `boolean` |  |  | `true` | Show the download action button in the toolbar (default true). |
| `embedpdf` | `boolean` |  |  | `true` | Use the EmbedPDF renderer by default when a fileUrl is provided. |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onpagechange` | `(page: number) => void` |  |  |
| `ondownload` | `() => void` |  |  |
| `onprint` | `() => void` |  |  |
| `onerror` | `(cause: unknown) => void` |  | Called when the optional EmbedPDF renderer fails to initialize and falls back. |

### PercentField

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/fields/PercentField.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `value` | `number \| string \| null` |  |  |  |  |
| `precision` | `number` |  |  | `1` |  |
| `scale` | `'100' \| '1'` |  |  | `'100'` |  |
| `showProgress` | `boolean` |  |  | `false` |  |
| `tone` | `PercentTone` |  |  | `'neutral'` |  |
| `nullLabel` | `string` |  |  | `'—'` |  |
| `class` | `string` |  |  | `''` |  |

### PercentInput

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/PercentInput.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `value` | `number \| null` |  | $bindable | `null` |  |
| `locale` | `NumericInputLocale` |  |  |  |  |
| `scale` | `'100' \| '1'` |  |  |  |  |
| `min` | `number` |  |  |  |  |
| `max` | `number` |  |  |  |  |
| `step` | `number` |  |  |  |  |
| `precision` | `number` |  |  |  |  |
| `id` | `string` |  |  |  |  |
| `name` | `string` |  |  |  |  |
| `placeholder` | `string` |  |  |  |  |
| `disabled` | `boolean` |  |  |  |  |
| `required` | `boolean` |  |  |  |  |
| `invalid` | `boolean` |  |  |  |  |
| `describedby` | `string` |  |  |  |  |
| `class` | `string` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `((value: number \| null) => void)` |  |  |

### PeriodComparisonCard

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/PeriodComparisonCard.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` | 是 |  |  |  |
| `currentValue` | `number` | 是 |  |  |  |
| `previousValue` | `number` | 是 |  |  |  |
| `currentLabel` | `string` |  |  |  |  |
| `previousLabel` | `string` |  |  |  |  |
| `periodName` | `string` |  |  |  |  |
| `prefix` | `string` |  |  | `''` |  |
| `suffix` | `string` |  |  | `''` |  |
| `reverseColor` | `boolean` |  |  | `false` |  |
| `precision` | `number` |  |  | `1` |  |
| `class` | `string` |  |  | `''` |  |

### PermissionAuditDiffModal

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/RolePermissionComparator.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `roleId` | `string` |  |  | `'finance_auditor'` |  |
| `roleName` | `string` |  |  | `'财务审核专员'` |  |
| `changes` | `ResourcePermissionDiff[]` |  |  | `[ { resource: 'financial_ledger', resourceLabel: '财务账目明细', action: 'export', previousAllowed: false, currentAllowed: true, isHighRisk: true }, { resource: 'financial_ledger', resourceLabel: '财务账目明细', action: 'delete', previousAllowed: false, currentAllowed: true, isHighRisk: true }, { resource: 'customer_contact', resourceLabel: '客户联系方式', action: 'read', previousAllowed: true, currentAllowed: true }, { resource: 'customer_contact', resourceLabel: '客户联系方式', action: 'update', previousAllowed: false, currentAllowed: true }, ]` |  |
| `title` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onConfirmChanges` | `((payload: PermissionChangeAuditPayload) => void \| Promise<void>)` |  |  |

### PermissionMatrix

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/PermissionMatrix.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `roles` | `RoleInfo[]` |  |  | `[]` |  |
| `resources` | `ResourceInfo[]` |  |  | `[]` |  |
| `actions` | `ActionInfo[]` |  |  | `[]` |  |
| `isGranted` | `(role: string, resource: string, action: string) => boolean` | 是 |  |  |  |
| `selectedRole` | `string` |  | $bindable | `''` |  |
| `loading` | `boolean` |  |  | `false` |  |
| `message` | `string` |  |  | `''` |  |
| `messageType` | `'success' \| 'error' \| 'warning'` |  |  | `'success'` |  |
| `conflictCount` | `number` |  |  | `0` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onToggle` | `(role: string, resource: string, action: string, grant: boolean) => void` | 是 |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `sidebarExtra` | `Snippet` |  |  |
| `headerExtra` | `Snippet` |  |  |
| `tableContent` | `Snippet` |  |  |

### PermissionSimulator

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/PermissionSimulator.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `users` | `SimulationTargetUser[]` |  |  | `[ { id: 'usr-fin-01', name: '李思远 (财务主管)', department: '财务结算中心', level: 'M2', securityClearance: 'L3', roles: ['财务经理', '资金调度员'], simulatedIp: '192.168.10.42 (内网专用专线)', isWorkingHours: true, }, { id: 'usr-dev-02', name: '王小磊 (初级开发工程师)', department: '技术工程部', level: 'P5', securityClearance: 'L1', roles: ['研发人员'], simulatedIp: '10.8.0.55 (本地测试网段)', isWorkingHours: true, }, { id: 'usr-sec-03', name: '赵宏 (合规安全总监)', department: '信息安全合规处', level: 'D1', securityClearance: 'L4', roles: ['合规审计员', '安全网关主管'], simulatedIp: '192.168.1.1 (机房管理骨干网)', isWorkingHours: false, }, ]` |  |
| `selectedUserId` | `string` |  | $bindable | `'usr-fin-01'` |  |
| `title` | `string` |  |  | `'角色与多维属性权限模拟沙箱 (Permission Simulator)'` |  |
| `description` | `string` |  |  | `'无需换号登录，直接以指定员工身份模拟其可访问菜单、高危动作裁决与行级数据范围'` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onSimulate` | `((user: SimulationTargetUser) => void)` |  |  |

### PhoneField

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/fields/PhoneField.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `value` | `string \| number \| null` |  |  |  |  |
| `href` | `string` |  |  |  |  |
| `showIcon` | `boolean` |  |  | `true` |  |
| `clickable` | `boolean` |  |  | `true` |  |
| `copyable` | `boolean` |  |  | `false` |  |
| `nullLabel` | `string` |  |  | `'—'` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `oncopy` | `(value: string) => void` |  |  |

### PhoneInput

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/PhoneInput.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `country` | `string` |  | $bindable | `'CN'` | ISO 3166-1 alpha-2 country code. |
| `nationalNumber` | `string` |  | $bindable | `''` | National number without the dialling prefix. |
| `countries` | `readonly PhoneDialCode[]` |  |  | `PHONE_DIAL_CODES` |  |
| `id` | `string` |  |  |  |  |
| `name` | `string` |  |  |  |  |
| `placeholder` | `string` |  |  | `'Phone number'` |  |
| `disabled` | `boolean` |  |  | `false` |  |
| `readonly` | `boolean` |  |  | `false` |  |
| `required` | `boolean` |  |  | `false` |  |
| `invalid` | `boolean` |  |  | `false` |  |
| `describedby` | `string` |  |  |  |  |
| `ariaLabel` | `string` |  |  | `'Phone number'` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `(payload: { country: string; nationalNumber: string; e164: string }) => void` |  |  |

### PictorialBarChart

- 包入口：`@svadmin/charts` · 源码：`packages/charts/src/components/PictorialBarChart.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `data` | `PictorialBarDatum[]` |  |  | `[]` |  |
| `categories` | `string[]` |  |  |  |  |
| `series` | `PictorialBarSeriesItem[]` |  |  |  |  |
| `config` | `ChartConfig` |  |  |  |  |
| `symbol` | `PictorialSymbol` |  |  | `'roundRect'` |  |
| `symbolRepeat` | `boolean` |  |  | `true` |  |
| `horizontal` | `boolean` |  |  | `false` |  |
| `height` | `number` |  |  | `280` |  |
| `width` | `number` |  |  | `480` |  |
| `showTooltip` | `boolean` |  |  | `true` |  |
| `showLegend` | `boolean` |  |  |  |  |
| `showExport` | `boolean` |  |  | `false` |  |
| `showDataTable` | `boolean` |  |  | `false` |  |
| `exportFilename` | `string` |  |  | `'pictorial-bar-chart'` |  |
| `loading` | `boolean` |  |  | `false` |  |
| `error` | `string \| boolean \| Error \| null` |  |  | `null` |  |
| `emptyText` | `string` |  |  |  |  |
| `locale` | `string` |  |  |  |  |
| `dir` | `ChartDir` |  |  |  |  |
| `format` | `(value: number) => string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onretry` | `() => void` |  |  |
| `onSelect` | `(payload: PictorialBarSelectPayload) => void` |  |  |

### PieChart

- 包入口：`@svadmin/charts` · 源码：`packages/charts/src/components/PieChart.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `data` | `Slice[]` |  |  | `[]` |  |
| `config` | `ChartConfig` |  |  |  |  |
| `size` | `number` |  |  | `200` |  |
| `donut` | `number` |  |  | `0.6` | Donut hole ratio (0 = pie, 0.6 = donut) |
| `showTooltip` | `boolean` |  |  | `true` |  |
| `showLegend` | `boolean` |  |  | `true` |  |
| `showExport` | `boolean` |  |  | `false` |  |
| `showDataTable` | `boolean` |  |  | `false` |  |
| `exportFilename` | `string` |  |  | `'pie-chart'` |  |
| `loading` | `boolean` |  |  | `false` |  |
| `error` | `string \| boolean \| Error \| null` |  |  | `null` |  |
| `emptyText` | `string` |  |  |  |  |
| `locale` | `string` |  |  |  |  |
| `dir` | `ChartDir` |  |  |  |  |
| `componentName` | `string` |  |  | `'PieChart'` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onretry` | `(() => void)` |  |  |
| `onSelect` | `((slice: Slice, index: number) => void)` |  |  |

### PipelineFunnelChart

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/ConversionFunnel.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `stages` | `FunnelStageItem[]` |  |  | `[]` |  |
| `title` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `showPercentages` | `boolean` |  |  | `true` |  |
| `showDropoff` | `boolean` |  |  | `true` |  |
| `bordered` | `boolean` |  |  | `true` |  |
| `valuePrefix` | `string` |  |  | `''` |  |
| `valueSuffix` | `string` |  |  | `''` |  |
| `height` | `number` |  |  | `360` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onSelectStage` | `((stage: FunnelStageItem) => void)` |  |  |

### PivotDrilldownModal

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/PivotDrilldownModal.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |  |
| `title` | `string` |  |  |  |  |
| `filters` | `PivotDrilldownFilter[]` |  |  | `[]` |  |
| `columns` | `PivotDrilldownColumn[]` |  |  | `[]` |  |
| `records` | `Record<string, unknown>[]` |  |  | `[]` |  |
| `exportable` | `boolean` |  |  | `true` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onclose` | `(() => void)` |  |  |

### PivotExportButton

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/PivotExportButton.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `query` | `PivotQuery` | 是 |  |  |  |
| `scopeKey` | `string` | 是 |  |  |  |
| `taskName` | `string` | 是 |  |  |  |
| `taskProvider` | `TaskProvider` |  |  |  |  |
| `idempotencyKey` | `string` |  |  |  |  |
| `initialTaskId` | `string` |  |  |  |  |
| `format` | `ExportFormat` |  |  | `'csv'` |  |
| `disabled` | `boolean` |  |  | `false` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onTaskSubmitted` | `(id: string) => void \| Promise<void>` |  |  |

### PivotMatrix

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/PivotMatrix.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `data` | `Record<string, unknown>[]` |  |  | `[]` |  |
| `rowDimensions` | `PivotDimension[]` |  |  |  |  |
| `colDimensions` | `PivotDimension[]` |  |  |  |  |
| `measures` | `PivotMeasure[]` |  |  |  |  |
| `showRowTotals` | `boolean` |  |  | `true` |  |
| `showColTotals` | `boolean` |  |  | `true` |  |
| `heatmap` | `boolean` |  |  | `true` |  |
| `title` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |
| `virtualThreshold` | `number` |  |  | `50` |  |
| `rowHeight` | `number` |  |  | `36` |  |
| `viewportHeight` | `number` |  |  | `360` |  |
| `enableExport` | `boolean` |  |  | `true` |  |
| `exportFilename` | `string` |  |  | `'pivot-matrix'` |  |
| `collapsibleSubtotals` | `boolean` |  |  | `true` |  |
| `multiMeasure` | `boolean` |  |  | `false` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onCellClick` | `((params: { rowKey: string; colKey: string; value: number; records: Record<string, unknown>[] }) => void)` |  |  |

### PivotTable

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/PivotTable.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `data` | `Record<string, unknown>[]` |  |  | `[]` |  |
| `rowField` | `string` | 是 |  |  |  |
| `rowFields` | `string[]` |  |  |  |  |
| `rowLabel` | `string` |  |  | `rowField` |  |
| `columnField` | `string` | 是 |  |  |  |
| `columnLabel` | `string` |  |  | `columnField` |  |
| `valueField` | `string` | 是 |  |  |  |
| `valueLabel` | `string` |  |  | `valueField` |  |
| `aggregator` | `AggregationFn` |  |  | `'sum'` |  |
| `measures` | `Array<{ key: string; label?: string; aggregator?: AggregationFn }>` |  |  |  |  |
| `formatValue` | `(val: number) => string` |  |  |  |  |
| `loading` | `boolean` |  |  | `false` |  |
| `error` | `string` |  |  |  |  |
| `ariaLabel` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |
| `resource` | `string` |  |  | `''` |  |
| `provider` | `PivotProvider` |  |  |  |  |
| `cache` | `PivotCache` |  |  |  |  |
| `scopeKey` | `string` |  |  |  | 由宿主提供的身份、租户和授权版本作用域键；服务端模式必须非空。 |
| `filters` | `Filter[]` |  |  |  |  |
| `meta` | `Record<string, unknown>` |  |  |  |  |
| `enabled` | `boolean` |  |  | `true` |  |
| `accessCheck` | `boolean` |  |  | `true` |  |
| `aggregateData` | `unknown` |  |  |  |  |
| `enableExport` | `boolean` |  |  | `true` |  |
| `exportFilename` | `string` |  |  | `'pivot-table'` |  |
| `virtualThreshold` | `number` |  |  | `50` |  |
| `rowHeight` | `number` |  |  | `34` |  |
| `viewportHeight` | `number` |  |  | `360` |  |
| `collapsibleSubtotals` | `boolean` |  |  | `true` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onRetry` | `() => void` |  |  |
| `onDrillDown` | `(input: PivotDrilldown) => void \| Promise<void>` |  |  |

### PlanUsageQuotaBar

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/PlanUsageQuotaBar.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `planName` | `string` |  |  | `'企业旗舰版 (Enterprise)'` | 套餐名称，如 "企业尊享版" 或 "Team Scale" |
| `planBadge` | `string` |  |  | `'活跃订阅中'` | 套餐徽标文本，如 "SLA 99.99%" |
| `quotas` | `QuotaItem[]` |  |  | `[]` | 配额用量维度列表 |
| `resetDateText` | `string` |  |  |  | 下次配额重置时间文案，如 "2026-12-01 自动重置" |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onupgrade` | `(() => void)` |  | 点击升级套餐回调 |

### Popconfirm

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/Popconfirm.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string \| Snippet` | 是 |  |  |  |
| `content` | `string \| Snippet` |  |  |  |  |
| `okText` | `string` |  |  |  |  |
| `cancelText` | `string` |  |  |  |  |
| `okType` | `"primary" \| "danger"` |  |  | `"primary"` |  |
| `risk` | `"light" \| "irreversible"` |  |  | `"light"` | light：频繁的轻确认，仍用气泡，宽度不超过 320px。 irreversible：有风险或不可逆，改成对话框，不再弹出气泡。 |
| `placement` | `PopconfirmPlacement` |  |  | `"top"` |  |
| `okLoading` | `boolean` |  |  | `false` |  |
| `showCancel` | `boolean` |  |  | `true` |  |
| `description` | `string \| Snippet` |  |  |  |  |
| `disabled` | `boolean` |  |  |  |  |
| `locale` | `string` |  |  |  |  |
| `popupVisible` | `boolean` |  |  |  |  |
| `visible` | `boolean` |  |  |  |  |
| `defaultPopupVisible` | `boolean` |  |  | `false` |  |
| `defaultVisible` | `boolean` |  |  |  |  |
| `okButtonProps` | `Record<string, unknown>` |  |  |  |  |
| `cancelButtonProps` | `Record<string, unknown>` |  |  |  |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<"Popconfirm">>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<"Popconfirm">>` |  |  |  |  |
| `style` | `string` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onVisibleChange` | `(visible: boolean) => void` |  |  |
| `onConfirm` | `((() => Promise<unknown>) \| (() => void))` |  |  |
| `onOk` | `(() => Promise<unknown>) \| (() => void)` |  |  |
| `onCancel` | `() => void` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `icon` | `Snippet` |  |  |
| `children` | `Snippet` | 是 |  |

### PresenceAvatarGroup

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/PresenceAvatarGroup.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `users` | `PresenceUser[]` |  |  | `[]` |  |
| `maxVisible` | `number` |  |  |  |  |
| `maxCount` | `number` |  |  |  |  |
| `maxPopoverTrigger` | `'hover' \| 'click'` |  |  | `'hover'` |  |
| `shape` | `'circle' \| 'square'` |  |  | `'circle'` |  |
| `label` | `string` |  |  |  |  |
| `size` | `'sm' \| 'md' \| 'lg' \| 'mini' \| 'small' \| 'default' \| 'large'` |  |  | `'md'` |  |
| `zIndexAscend` | `boolean` |  |  | `false` |  |
| `showStatusDot` | `boolean` |  |  | `true` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onuserclick` | `((user: PresenceUser) => void)` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### PresenceAvatars

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/PresenceAvatarGroup.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `users` | `PresenceUser[]` |  |  | `[]` |  |
| `maxVisible` | `number` |  |  |  |  |
| `maxCount` | `number` |  |  |  |  |
| `maxPopoverTrigger` | `'hover' \| 'click'` |  |  | `'hover'` |  |
| `shape` | `'circle' \| 'square'` |  |  | `'circle'` |  |
| `label` | `string` |  |  |  |  |
| `size` | `'sm' \| 'md' \| 'lg' \| 'mini' \| 'small' \| 'default' \| 'large'` |  |  | `'md'` |  |
| `zIndexAscend` | `boolean` |  |  | `false` |  |
| `showStatusDot` | `boolean` |  |  | `true` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onuserclick` | `((user: PresenceUser) => void)` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### PricingCard

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/PricingCard.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` | 是 |  |  | Tier name, e.g., 'Starter', 'Professional', 'Enterprise' |
| `description` | `string` |  |  |  | Short summary or audience description |
| `price` | `string \| number` | 是 |  |  | Display price, e.g. '$29' or 29 |
| `interval` | `string` |  |  | `'/mo'` | Billing interval suffix, e.g. '/month', '/yr' or 'per seat' |
| `badge` | `string` |  |  |  | Optional tag/badge text, e.g. 'Recommended', 'Most Popular' |
| `highlighted` | `boolean` |  |  | `false` | Whether this card is highlighted as the primary tier |
| `features` | `(PricingFeature \| string)[]` |  |  | `[]` | List of features for this tier |
| `buttonText` | `string` |  |  | `'Get Started'` | Primary CTA button label |
| `disabled` | `boolean` |  |  | `false` | Primary CTA button disabled state |
| `buttonVariant` | `'default' \| 'outline' \| 'secondary'` |  |  | `'default'` | CTA variant style |
| `class` | `string` |  |  | `''` | Additional CSS classes |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onselect` | `(() => void)` |  | Click callback when CTA is activated |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `action` | `Snippet` |  | Custom CTA snippet slot |
| `headerExtra` | `Snippet` |  | Custom header or badge slot |

### PricingMatrixTable

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/TierFeatureComparison.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `tiers` | `PricingTier[]` |  |  | `[]` |  |
| `groups` | `FeatureGroup[]` |  |  | `[]` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onselecttier` | `((tierKey: string) => void)` |  |  |

### PricingTable

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/PricingTable.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `plans` | `PricingPlan[]` |  |  | `[]` | Available subscription plans |
| `cycle` | `'monthly' \| 'yearly'` |  | $bindable | `'monthly'` | Current billing cycle (can be bound with bind:cycle) |
| `yearlyDiscountBadge` | `string` |  |  | `'Save 20%'` | Badge or highlight on the yearly toggle |
| `comparisonGroups` | `FeatureComparisonGroup[]` |  |  | `[]` | Optional detailed feature comparison matrix |
| `class` | `string` |  |  | `''` | Additional CSS classes |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onselectplan` | `(plan: PricingPlan, cycle: 'monthly' \| 'yearly') => void` |  | Callback when a plan CTA is clicked |

### PrintableBill

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/PrintableBill.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` |  |  | `'INVOICE / RECEIPT'` |  |
| `billNumber` | `string` | 是 |  |  |  |
| `date` | `string` | 是 |  |  |  |
| `companyName` | `string` |  |  | `'Enterprise Admin Co., Ltd.'` |  |
| `companyAddress` | `string` |  |  |  |  |
| `customerName` | `string` | 是 |  |  |  |
| `customerAddress` | `string` |  |  |  |  |
| `items` | `BillItem[]` |  |  | `[]` |  |
| `notes` | `string` |  |  |  |  |
| `issuer` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onprint` | `() => void` |  |  |

### PrintableReportLayout

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/PrintableReportLayout.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` | 是 |  |  |  |
| `subtitle` | `string` |  |  |  |  |
| `reportNo` | `string` |  |  |  |  |
| `companyName` | `string` |  |  |  |  |
| `paperSize` | `('a4' \| 'a5' \| 'letter')` |  |  | `'a4'` |  |
| `orientation` | `('portrait' \| 'landscape')` |  |  | `'portrait'` |  |
| `watermarkText` | `string` |  |  |  |  |
| `showPageNumbers` | `boolean` |  |  | `true` |  |
| `showStampArea` | `boolean` |  |  | `true` |  |
| `stampText` | `string` |  |  |  |  |
| `metadata` | `ReportMetadataItem[]` |  |  | `[]` |  |
| `signatures` | `ReportSignatureItem[]` |  |  | `[]` |  |
| `class` | `string` |  |  | `''` |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |
| `header` | `Snippet` |  |  |
| `footer` | `Snippet` |  |  |
| `children` | `Snippet` |  |  |

### PrintPreviewModal

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/PrintPreviewModal.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |  |
| `config` | `PrintTemplateConfig` | 是 |  |  |  |
| `data` | `Record<string, unknown>` |  |  | `{}` |  |
| `items` | `Array<Record<string, unknown>>` |  |  | `[]` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onClose` | `() => void` |  |  |

### PrintTemplateDesigner

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/PrintTemplateDesigner.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `config` | `Partial<PrintTemplateConfig>` |  |  | `{}` |  |
| `sampleData` | `Record<string, unknown>` |  |  | `{}` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onSave` | `(config: PrintTemplateConfig) => void` |  |  |
| `onPreview` | `(config: PrintTemplateConfig) => void` |  |  |

### PrivilegeDeprovisionCard

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/AccessRevocationMatrix.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `employeeId` | `string` | 是 |  |  |  |
| `employeeName` | `string` | 是 |  |  |  |
| `systems` | `TargetSystemAccess[]` |  |  | `[]` |  |
| `batchRevoking` | `boolean` |  |  | `false` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onRevokeSingle` | `(systemId: string) => void` |  |  |
| `onRevokeBatch` | `(systemIds: string[]) => void` |  |  |
| `onRetryFailed` | `(systemId: string) => void` |  |  |
| `onAuditLogExport` | `() => void` |  |  |

### PrivilegeElevationModal

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/StepUpAuthModal.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |  |
| `title` | `string` |  |  | `'高敏特权二次认证'` |  |
| `subtitle` | `string` |  |  | `'当前操作涉及高风险核心资源变更，需完成多因子特权鉴权'` |  |
| `operationName` | `string` |  |  | `'特权操作执行 / 敏感数据导出'` |  |
| `riskLevel` | `StepUpRiskLevel` |  |  | `'critical'` |  |
| `clientIp` | `string` |  |  | `'10.12.88.42'` |  |
| `phoneMask` | `string` |  |  | `'138****8888'` |  |
| `methods` | `StepUpAuthMethod[]` |  |  | `['totp', 'sms', 'supervisor']` |  |
| `defaultMethod` | `StepUpAuthMethod` |  |  | `'totp'` |  |
| `maxAttempts` | `number` |  |  | `5` |  |
| `cooldownSeconds` | `number` |  |  | `60` |  |
| `lockoutDurationSeconds` | `number` |  |  | `300` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onverify` | `(payload: { method: StepUpAuthMethod; code: string; supervisorToken?: string }) => Promise<boolean> \| boolean` |  |  |
| `oncancel` | `() => void` |  |  |
| `onlockout` | `() => void` |  |  |

### ProCard

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/ProCard.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string \| Snippet` |  |  |  | Title of the card header |
| `subTitle` | `string \| Snippet` |  |  |  | Subtitle or secondary description |
| `tooltip` | `string` |  |  |  | Information tooltip description displayed next to the title |
| `headerStyle` | `string` |  |  |  | Custom style for header |
| `bodyStyle` | `string` |  |  |  | Custom style for body |
| `bordered` | `boolean` |  |  | `true` | Whether the card has an outer border |
| `headerBordered` | `boolean` |  |  | `false` | Whether header divider border is rendered explicitly |
| `hoverable` | `boolean` |  |  | `false` | Whether the card elevates on hover |
| `ghost` | `boolean` |  |  | `false` | Ghost mode: removes background, border, and padding for seamless grid nesting |
| `collapsible` | `boolean` |  |  | `false` | Whether the card can be collapsed |
| `collapsed` | `boolean` |  |  |  | Controlled collapsed state |
| `defaultCollapsed` | `boolean` |  |  | `false` | Initial default collapsed state |
| `split` | `'vertical' \| 'horizontal'` |  |  |  | Split layout for child elements |
| `tabs` | `ProCardTab[] \| ProCardTabsConfig` |  |  |  | Tab items array or ProCard tabs config object |
| `tabsType` | `'line' \| 'card'` |  |  | `'card'` | Tab strip visual style |
| `tabPosition` | `'top' \| 'bottom' \| 'left' \| 'right'` |  |  | `'top'` | Tab strip placement |
| `activeTabKey` | `string` |  | $bindable |  | Controlled active tab key |
| `wrap` | `boolean` |  |  | `false` | Allow wrapping child cards in row direction |
| `size` | `'default' \| 'small'` |  |  | `'default'` | Size tier of the card |
| `type` | `'default' \| 'inner'` |  |  | `'default'` | Card surface variant |
| `loading` | `boolean` |  |  | `false` | Loading indicator |
| `colSpan` | `number \| string \| ProCardColSpanBreakpoints` |  |  |  | 24-grid column span (number, fraction/px/percent string, or responsive breakpoints) |
| `gutter` | `number \| [number, number]` |  |  |  | Inner gutter between child cards (px or [horizontal, vertical]) |
| `direction` | `'row' \| 'column'` |  |  | `'column'` | Flex direction when acting as a group container |
| `layout` | `'default' \| 'center'` |  |  | `'default'` | Content alignment layout |
| `checked` | `boolean` |  |  |  | Selectable checked state |
| `headerClass` | `string` |  |  | `''` | Additional class names for header |
| `bodyClass` | `string` |  |  | `''` | Additional class names for card body |
| `class` | `string` |  |  | `''` | Additional root class names |
| `style` | `string` |  |  |  | Inline style for root container |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'Card'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'Card'>>` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `oncollapse` | `(collapsed: boolean) => void` |  | Callback when collapsed state toggles |
| `ontabchange` | `(key: string) => void` |  | Callback when active tab changes |
| `oncheckedchange` | `(checked: boolean) => void` |  | Callback when selectable checked state toggles |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `extra` | `Snippet` |  | Extra actions or elements in the top right of the header |
| `actions` | `Snippet` |  | Bottom actions slot |
| `cover` | `Snippet` |  | Cover media slot displayed at top |
| `children` | `Snippet` |  | Body content slot |

#### 组件级设计令牌（Component Tokens）

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `bg` | `--svadmin-card-bg` | `var(--card)` | 卡片背景色 |
| `borderColor` | `--svadmin-card-border-color` | `var(--border)` | 卡片边框色 |
| `radius` | `--svadmin-card-radius` | `var(--radius)` | 卡片圆角 |
| `padding` | `--svadmin-card-padding` | `1rem` | 卡片内边距 |
| `shadow` | `--svadmin-card-shadow` | `none` | 卡片默认阴影 |

### ProCardDivider

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/ProCardDivider.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `type` | `'horizontal' \| 'vertical'` |  |  | `'horizontal'` |  |
| `class` | `string` |  |  | `''` |  |

### ProCardGroup

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/ProCardGroup.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string \| Snippet` |  |  |  |  |
| `gutter` | `number \| [number, number]` |  |  | `16` |  |
| `direction` | `'row' \| 'column'` |  |  | `'row'` |  |
| `split` | `'vertical' \| 'horizontal'` |  |  |  |  |
| `ghost` | `boolean` |  |  | `false` |  |
| `bordered` | `boolean` |  |  | `true` |  |
| `class` | `string` |  |  | `''` |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `extra` | `Snippet` |  |  |
| `children` | `Snippet` |  |  |

### ProCardTabPane

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/ProCardTabPane.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `tab` | `string` |  |  |  |  |
| `key` | `string` |  |  |  |  |
| `tabKey` | `string` |  |  |  |  |
| `active` | `boolean` |  |  |  |  |
| `disabled` | `boolean` |  |  | `false` |  |
| `icon` | `string \| Snippet` |  |  |  |  |
| `closable` | `boolean` |  |  | `false` |  |
| `destroyInactiveTabPane` | `boolean` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onClose` | `((key: string) => void)` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### ProDescriptionDictValue

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/ProDescriptionDictValue.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `dict` | `string` | 是 |  |  |  |
| `value` | `unknown` | 是 |  |  |  |
| `displayMode` | `'tag' \| 'badge' \| 'text'` |  |  | `'tag'` |  |
| `fallback` | `string` |  |  | `'-'` |  |
| `ellipsis` | `boolean` |  |  | `false` |  |

### ProDescriptions

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/ProDescriptions.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string \| Snippet` |  |  |  | Title of the descriptions card |
| `resource` | `string` |  |  |  | Optional resource + id binding to auto-fetch and save edits via DataProvider |
| `id` | `string \| number` |  |  |  |  |
| `request` | `(params?: Record<string, unknown>) => Promise<{ data?: Record<string, unknown>; items?: ProDescriptionItem[] } \| Record<string, unknown> \| ProDescriptionItem[]>` |  |  |  | Optional standalone request loader |
| `params` | `Record<string, unknown>` |  |  |  | Reactive parameters forwarded to request |
| `actionRef` | `(actions: { reload: () => Promise<void> }) => void` |  |  |  | Imperative action handle callback |
| `locale` | `string` |  |  |  | Explicit locale override |
| `emptyText` | `string` |  |  |  | Empty placeholder label when no items |
| `bordered` | `boolean` |  |  | `true` | Whether to display a border around the container and between cells (default: true) |
| `columns` | `number \| ProDescriptionsBreakpoints \| ProDescriptionItem[]` |  |  |  | Number of columns in a row (>= 1 / breakpoints) OR items array (ProDescriptions columns prop) |
| `column` | `number \| ProDescriptionsBreakpoints` |  |  |  |  |
| `size` | `'mini' \| 'small' \| 'default' \| 'large'` |  |  | `'default'` | Density / size of the cells: 'mini' \| 'small' \| 'default' \| 'large' (default: 'default') |
| `layout` | `'horizontal' \| 'vertical'` |  |  | `'horizontal'` | Layout direction of label and value: 'horizontal' \| 'vertical' (default: 'horizontal') |
| `items` | `ProDescriptionItem[]` |  | $bindable |  | List of description items to render |
| `data` | `ProDescriptionItem[]` |  |  |  |  |
| `record` | `Record<string, unknown>` |  |  |  | Optional record object for dataIndex lookup |
| `dataSource` | `Record<string, unknown>` |  |  |  |  |
| `colon` | `boolean` |  |  | `false` | Whether to show a colon after the label in horizontal layout |
| `editable` | `boolean \| ProDescriptionsEditableConfig` |  |  | `false` | Whether inline editing is enabled globally |
| `validateEdit` | `((key: string, value: unknown) => string \| Promise<string>)` |  |  |  | Optional validator before saving inline edit |
| `class` | `string` |  |  | `''` | Additional CSS classes |
| `style` | `string` |  |  |  |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'Descriptions'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'Descriptions'>>` |  |  |  |  |
| `debounceTime` | `number` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onedit` | `(key: string, value: unknown) => void \| Promise<void>` |  | Callback triggered when a field value is saved |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `extra` | `Snippet` |  | Extra actions slot on the top right |
| `children` | `Snippet` |  | Children slot |

#### 组件级设计令牌（Component Tokens）

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `labelColor` | `--svadmin-descriptions-label-color` | `var(--muted-foreground)` | 描述列表标签文字颜色 |
| `contentColor` | `--svadmin-descriptions-content-color` | `var(--foreground)` | 描述列表内容文字颜色 |
| `borderColor` | `--svadmin-descriptions-border-color` | `var(--border)` | 带边框描述列表分割线颜色 |
| `headerBg` | `--svadmin-descriptions-header-bg` | `color-mix(in oklch, var(--muted) 40%, transparent)` | 带边框描述列表标签单元格背景色 |

### ProDescriptionsItem

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/ProDescriptionsItem.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `itemKey` | `string` |  |  |  |  |
| `label` | `string` | 是 |  |  |  |
| `dataIndex` | `string \| string[]` |  |  |  |  |
| `value` | `unknown` |  |  |  |  |
| `span` | `number \| 'filled'` |  |  |  |  |
| `editable` | `boolean` |  |  |  |  |
| `copyable` | `boolean` |  |  |  |  |
| `ellipsis` | `boolean` |  |  |  |  |
| `tooltip` | `string` |  |  |  |  |
| `currency` | `string` |  |  |  |  |
| `scale` | `'100' \| '1' \| 'points' \| 'ratio'` |  |  |  |  |
| `dict` | `string` |  |  |  |  |
| `valueEnum` | `ValueEnumMap` |  |  |  |  |
| `options` | `Array<{ label: string; value: string \| number; disabled?: boolean }>` |  |  |  |  |
| `type` | `ProDescriptionFieldType` |  |  |  |  |
| `valueType` | `ProDescriptionFieldType` |  |  |  |  |
| `tone` | `'primary' \| 'success' \| 'warning' \| 'danger' \| 'neutral'` |  |  |  |  |
| `rules` | `FormRule[]` |  |  |  |  |
| `renderText` | `((value: unknown, item: ProDescriptionItem, record: Record<string, unknown>) => string)` |  |  |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `render` | `Snippet<[{ value: unknown; item: ProDescriptionItem; record: Record<string, unknown> }]>` |  |  |
| `children` | `Snippet` |  |  |

### ProField

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/ProField.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `mode` | `'read' \| 'edit'` |  |  | `'read'` |  |
| `valueType` | `string` |  |  | `'text'` |  |
| `valueEnum` | `ValueEnumMap` |  |  |  |  |
| `options` | `readonly RemoteFieldOption[]` |  |  |  |  |
| `text` | `unknown` |  |  |  |  |
| `value` | `unknown` |  | $bindable |  |  |
| `fieldProps` | `Record<string, unknown>` |  |  |  |  |
| `formItemProps` | `Record<string, unknown>` |  |  |  |  |
| `request` | `RemoteOptionsRequest` |  |  |  |  |
| `params` | `Record<string, unknown>` |  |  |  |  |
| `dependencies` | `readonly string[]` |  |  |  |  |
| `debounceTime` | `number` |  |  | `0` |  |
| `emptyText` | `string` |  |  | `'—'` |  |
| `readonly` | `boolean` |  |  | `false` |  |
| `disabled` | `boolean` |  |  | `false` |  |
| `invalid` | `boolean` |  |  | `false` |  |
| `id` | `string` |  |  |  |  |
| `name` | `string` |  |  |  |  |
| `label` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `((val: unknown) => void)` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `render` | `Snippet<[{ text: unknown; mode: 'read' \| 'edit'; props: Record<string, unknown> }]>` |  |  |
| `renderFormItem` | `Snippet<[{ text: unknown; mode: 'read' \| 'edit'; value: unknown; onchange: (next: unknown) => void; props: Record<string, unknown> }]>` |  |  |
| `children` | `Snippet` |  |  |

### ProfileCard

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/profile/ProfileCard.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `variant` | `'default' \| 'company' \| 'gamer'` |  |  | `'default'` |  |
| `name` | `string` | 是 |  |  |  |
| `tagline` | `string` |  |  | `''` |  |
| `avatar` | `string` |  |  |  |  |
| `coverImage` | `string` |  |  |  |  |
| `location` | `string` |  |  |  |  |
| `website` | `string` |  |  |  |  |
| `joinedDate` | `string` |  |  |  |  |
| `stats` | `ProfileStats[]` |  |  | `[]` |  |
| `tags` | `string[]` |  |  | `[]` |  |
| `followers` | `number` |  |  | `0` |  |
| `following` | `number` |  |  | `0` |  |
| `industry` | `string` |  |  |  |  |
| `employees` | `number` |  |  |  |  |
| `founded` | `string` |  |  |  |  |
| `gamerTag` | `string` |  |  |  |  |
| `level` | `number` |  |  |  |  |
| `rank` | `string` |  |  |  |  |

### ProfilePage

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/ProfilePage.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `headingLevel` | `'h1' \| 'h2'` |  |  | `'h1'` |  |

### ProfileTemplate

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/templates/ProfileTemplate.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` | 是 |  |  |  |
| `description` | `string` |  |  |  |  |
| `profileData` | `UserInfoProfileData` |  |  |  |  |
| `summaryItems` | `DescriptionItem[]` |  |  |  |  |
| `activityItems` | `TimelineItem[]` |  |  |  |  |
| `projectItems` | `ProjectSummary[]` |  |  |  |  |
| `pageId` | `string` |  |  | `'profile'` |  |
| `width` | `'narrow' \| 'default' \| 'wide'` |  |  | `'wide'` |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |
| `profile` | `Snippet` |  |  |
| `activity` | `Snippet` |  |  |
| `projects` | `Snippet` |  |  |

### ProfileVariantSections

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/profile/ProfileVariantSections.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `variant` | `ProfileVariant` |  |  | `'default'` |  |

### ProForm

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/pro-form/ProForm.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `initialValues` | `Record<string, unknown>` |  |  | `{}` |  |
| `values` | `Record<string, unknown>` |  | $bindable | `{}` |  |
| `request` | `((params?: Record<string, unknown>) => Promise<Record<string, unknown>>)` |  |  |  |  |
| `params` | `Record<string, unknown>` |  |  |  |  |
| `readonly` | `boolean` |  |  | `false` |  |
| `disabled` | `boolean` |  |  | `false` |  |
| `size` | `'mini' \| 'small' \| 'default' \| 'large'` |  |  | `'default'` |  |
| `layout` | `'vertical' \| 'horizontal' \| 'inline'` |  |  | `'vertical'` |  |
| `labelWidth` | `number \| string` |  |  |  |  |
| `labelAlign` | `'left' \| 'right'` |  |  | `'left'` |  |
| `labelCol` | `ProFormColProps` |  |  |  |  |
| `wrapperCol` | `ProFormColProps` |  |  |  |  |
| `grid` | `boolean` |  |  | `false` |  |
| `rowProps` | `ProFormRowProps` |  |  |  |  |
| `colProps` | `ProFormColProps` |  |  |  |  |
| `omitNil` | `boolean` |  |  | `true` |  |
| `syncToUrl` | `boolean` |  |  | `false` |  |
| `syncToUrlAsImportant` | `boolean` |  |  | `false` |  |
| `syncToInitialValues` | `boolean` |  |  | `false` |  |
| `validateTrigger` | `'change' \| 'blur' \| 'submit' \| ReadonlyArray<'change' \| 'blur' \| 'submit'>` |  |  | `['change', 'blur', 'submit']` |  |
| `scrollToFirstError` | `\| boolean \| { behavior?: 'auto' \| 'instant' \| 'smooth'; block?: 'start' \| 'center' \| 'end' \| 'nearest'; inline?: 'start' \| 'center' \| 'end' \| 'nearest'; }` |  |  | `true` |  |
| `autoFocusFirstInput` | `boolean` |  |  | `false` |  |
| `submitter` | `ProFormSubmitterConfig \| false` |  |  |  |  |
| `formRef` | `((form: ProFormInstance) => void)` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onRequestError` | `((error: unknown) => void)` |  |  |
| `onFinish` | `\| ((values: Record<string, unknown>) => boolean \| Promise<boolean>) \| ((values: Record<string, unknown>) => void) \| ((values: Record<string, unknown>) => Promise<void>)` |  |  |
| `onFinishFailed` | `((errorInfo: ProFormFinishFailedInfo) => void)` |  |  |
| `onsubmit` | `\| ((values: Record<string, unknown>) => boolean \| Promise<boolean>) \| ((values: Record<string, unknown>) => void) \| ((values: Record<string, unknown>) => Promise<void>)` |  |  |
| `onValuesChange` | `((changed: Record<string, unknown>, allValues: Record<string, unknown>) => void)` |  |  |
| `onReset` | `(() => void)` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

#### 组件级设计令牌（Component Tokens）

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `labelColor` | `--svadmin-form-label-color` | `var(--foreground)` | 表单标签文字色 |
| `labelFontSize` | `--svadmin-form-label-font-size` | `var(--svadmin-text-body)` | 表单标签字号 |

### ProFormCaptcha

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/ProFormCaptcha.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `value` | `string` |  | $bindable | `''` |  |
| `phoneName` | `ProFormFieldName` |  |  |  |  |
| `countDown` | `number` |  |  | `60` |  |
| `captchaTextRender` | `((timing: boolean, count: number) => string)` |  |  |  |  |
| `size` | `'mini' \| 'small' \| 'default' \| 'large'` |  |  |  |  |
| `disabled` | `boolean` |  |  |  |  |
| `readonly` | `boolean` |  |  |  |  |
| `hidden` | `boolean` |  |  |  |  |
| `required` | `boolean` |  |  | `false` |  |
| `rules` | `readonly FormRule[]` |  |  | `[]` |  |
| `label` | `string` |  |  |  |  |
| `tooltip` | `string` |  |  |  |  |
| `extra` | `string \| Snippet` |  |  |  |  |
| `help` | `string` |  |  |  |  |
| `width` | `ProFormFieldWidth` |  |  |  |  |
| `colProps` | `ProFormColProps` |  |  |  |  |
| `layout` | `'vertical' \| 'horizontal' \| 'inline'` |  |  |  |  |
| `convertValue` | `ProFormValueHook` |  |  |  |  |
| `transform` | `ProFormValueHook` |  |  |  |  |
| `fieldProps` | `Record<string, unknown>` |  |  |  |  |
| `placeholder` | `string` |  |  |  |  |
| `name` | `ProFormFieldName` |  |  |  |  |
| `id` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onGetCaptcha` | `((phone?: string) => Promise<void> \| void)` |  |  |
| `onchange` | `((value: string) => void)` |  |  |

### ProFormCascader

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/pro-form/ProFormCascader.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `name` | `ProFormFieldName` |  |  |  |  |
| `label` | `string` |  |  |  |  |
| `tooltip` | `string` |  |  |  |  |
| `placeholder` | `string` |  |  |  |  |
| `value` | `CascaderValue` |  | $bindable | `undefined` |  |
| `options` | `CascaderOption[]` |  |  | `[]` |  |
| `multiple` | `boolean` |  |  | `false` |  |
| `changeOnSelect` | `boolean` |  |  | `false` |  |
| `showSearch` | `boolean` |  |  | `true` |  |
| `allowClear` | `boolean` |  |  | `true` |  |
| `required` | `boolean` |  |  |  |  |
| `rules` | `readonly FormRule[]` |  |  |  |  |
| `readonly` | `boolean` |  |  |  |  |
| `disabled` | `boolean` |  |  |  |  |
| `hidden` | `boolean` |  |  |  |  |
| `width` | `ProFormFieldWidth` |  |  |  |  |
| `colProps` | `ProFormColProps` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `((value: CascaderValue) => void)` |  |  |

### ProFormCheckbox

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/pro-form/ProFormCheckbox.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `name` | `ProFormFieldName` |  |  |  |  |
| `label` | `string` |  |  |  |  |
| `tooltip` | `string` |  |  |  |  |
| `value` | `CheckboxValue` |  | $bindable | `[]` |  |
| `options` | `readonly CheckboxGroupOption<string \| number>[]` |  |  |  |  |
| `valueEnum` | `ValueEnumMap` |  |  |  |  |
| `dict` | `string` |  |  |  |  |
| `request` | `(() => Promise<readonly FieldOption[]>)` |  |  |  |  |
| `direction` | `'horizontal' \| 'vertical'` |  |  | `'horizontal'` |  |
| `showSelectAll` | `boolean` |  |  | `false` |  |
| `required` | `boolean` |  |  |  |  |
| `rules` | `readonly FormRule[]` |  |  |  |  |
| `readonly` | `boolean` |  |  |  |  |
| `disabled` | `boolean` |  |  |  |  |
| `hidden` | `boolean` |  |  |  |  |
| `width` | `ProFormFieldWidth` |  |  |  |  |
| `colProps` | `ProFormColProps` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `((value: CheckboxValue) => void)` |  |  |

### ProFormColorPicker

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/pro-form/ProFormColorPicker.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `name` | `ProFormFieldName` |  |  |  |  |
| `label` | `string` |  |  |  |  |
| `tooltip` | `string` |  |  |  |  |
| `value` | `string` |  | $bindable | `DEFAULT_CUSTOM_BRAND_COLOR` |  |
| `showText` | `boolean` |  |  | `true` |  |
| `showAlpha` | `boolean` |  |  | `false` |  |
| `required` | `boolean` |  |  |  |  |
| `rules` | `readonly FormRule[]` |  |  |  |  |
| `readonly` | `boolean` |  |  |  |  |
| `disabled` | `boolean` |  |  |  |  |
| `hidden` | `boolean` |  |  |  |  |
| `width` | `ProFormFieldWidth` |  |  |  |  |
| `colProps` | `ProFormColProps` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `((value: string) => void)` |  |  |

### ProFormDatePicker

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/pro-form/ProFormDatePicker.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `name` | `ProFormFieldName` |  |  |  |  |
| `label` | `string` |  |  |  |  |
| `tooltip` | `string` |  |  |  |  |
| `placeholder` | `string` |  |  |  |  |
| `value` | `string \| null` |  | $bindable | `null` |  |
| `picker` | `DatePickerMode` |  |  | `'date'` |  |
| `format` | `string` |  |  |  |  |
| `required` | `boolean` |  |  |  |  |
| `rules` | `readonly FormRule[]` |  |  |  |  |
| `readonly` | `boolean` |  |  |  |  |
| `disabled` | `boolean` |  |  |  |  |
| `hidden` | `boolean` |  |  |  |  |
| `width` | `ProFormFieldWidth` |  |  |  |  |
| `colProps` | `ProFormColProps` |  |  |  |  |
| `colSize` | `number` |  |  |  |  |
| `convertValue` | `ProFormValueHook` |  |  |  |  |
| `transform` | `ProFormValueHook` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `((value: string \| null) => void)` |  |  |

### ProFormDateRangePicker

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/pro-form/ProFormDateRangePicker.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `name` | `ProFormFieldName` |  |  |  |  |
| `label` | `string` |  |  |  |  |
| `tooltip` | `string` |  |  |  |  |
| `value` | `ProFormDateRangeValue` |  | $bindable | `{ start: null, end: null }` |  |
| `required` | `boolean` |  |  |  |  |
| `rules` | `readonly FormRule[]` |  |  |  |  |
| `readonly` | `boolean` |  |  |  |  |
| `disabled` | `boolean` |  |  |  |  |
| `hidden` | `boolean` |  |  |  |  |
| `width` | `ProFormFieldWidth` |  |  |  |  |
| `colProps` | `ProFormColProps` |  |  |  |  |
| `colSize` | `number` |  |  |  |  |
| `dataFormat` | `string \| ((value: string \| null) => string)` |  |  |  |  |
| `valueFormat` | `'object' \| 'tuple'` |  |  |  |  |
| `transformKeys` | `readonly [string, string]` |  |  |  |  |
| `convertValue` | `ProFormValueHook` |  |  |  |  |
| `transform` | `ProFormValueHook` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `((value: ProFormDateRangeValue) => void)` |  |  |

### ProFormDateTimePicker

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/pro-form/ProFormDateTimePicker.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `name` | `ProFormFieldName` |  |  |  |  |
| `label` | `string` |  |  |  |  |
| `tooltip` | `string` |  |  |  |  |
| `placeholder` | `string` |  |  |  |  |
| `value` | `string \| null` |  | $bindable | `null` |  |
| `showSecond` | `boolean` |  |  | `false` |  |
| `required` | `boolean` |  |  |  |  |
| `rules` | `readonly FormRule[]` |  |  |  |  |
| `readonly` | `boolean` |  |  |  |  |
| `disabled` | `boolean` |  |  |  |  |
| `hidden` | `boolean` |  |  |  |  |
| `width` | `ProFormFieldWidth` |  |  |  |  |
| `colProps` | `ProFormColProps` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `((value: string \| null) => void)` |  |  |

### ProFormDateTimeRangePicker

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/pro-form/ProFormDateTimeRangePicker.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `name` | `ProFormFieldName` |  |  |  |  |
| `label` | `string` |  |  |  |  |
| `tooltip` | `string` |  |  |  |  |
| `value` | `ProFormDateTimeRangeValue` |  | $bindable | `{ start: null, end: null }` |  |
| `showTime` | `boolean` |  |  | `true` |  |
| `required` | `boolean` |  |  |  |  |
| `rules` | `readonly FormRule[]` |  |  |  |  |
| `readonly` | `boolean` |  |  |  |  |
| `disabled` | `boolean` |  |  |  |  |
| `hidden` | `boolean` |  |  |  |  |
| `width` | `ProFormFieldWidth` |  |  |  |  |
| `colProps` | `ProFormColProps` |  |  |  |  |
| `colSize` | `number` |  |  |  |  |
| `dataFormat` | `string \| ((value: string \| null) => string)` |  |  |  |  |
| `valueFormat` | `'object' \| 'tuple'` |  |  |  |  |
| `transformKeys` | `readonly [string, string]` |  |  |  |  |
| `convertValue` | `ProFormValueHook` |  |  |  |  |
| `transform` | `ProFormValueHook` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `((value: ProFormDateTimeRangeValue) => void)` |  |  |

### ProFormDependency

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/pro-form/ProFormDependency.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `name` | `ProFormFieldName \| readonly ProFormFieldName[]` | 是 |  |  |  |
| `values` | `Record<string, unknown>` |  |  |  |  |
| `clearOnChange` | `readonly ProFormFieldName[]` |  |  |  |  |
| `loadOptions` | `((watched: Record<string, unknown>, signal: AbortSignal) => Promise<unknown[]>)` |  |  |  |  |
| `debounce` | `number` |  |  |  |  |
| `ignoreFormListField` | `boolean` |  |  |  | 在 'ProFormList' 行内设为 'true' 时跨出行作用域监听顶层表单字段 |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onClearFields` | `((keys: string[]) => void)` |  |  |
| `onDependencyChange` | `((watched: Record<string, unknown>, previous: Record<string, unknown>) => void)` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet<[Record<string, unknown>, FormDependencyAsyncState]>` |  |  |

### ProFormDigit

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/pro-form/ProFormDigit.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `name` | `ProFormFieldName` |  |  |  |  |
| `label` | `string` |  |  |  |  |
| `tooltip` | `string` |  |  |  |  |
| `placeholder` | `string` |  |  |  |  |
| `value` | `number \| null` |  | $bindable | `null` |  |
| `min` | `number` |  |  |  |  |
| `max` | `number` |  |  |  |  |
| `step` | `number` |  |  |  |  |
| `precision` | `number` |  |  |  |  |
| `required` | `boolean` |  |  |  |  |
| `rules` | `readonly FormRule[]` |  |  |  |  |
| `readonly` | `boolean` |  |  |  |  |
| `disabled` | `boolean` |  |  |  |  |
| `hidden` | `boolean` |  |  |  |  |
| `width` | `ProFormFieldWidth` |  |  |  |  |
| `colProps` | `ProFormColProps` |  |  |  |  |
| `colSize` | `number` |  |  |  |  |
| `convertValue` | `ProFormValueHook` |  |  |  |  |
| `transform` | `ProFormValueHook` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `((value: number \| null) => void)` |  |  |

### ProFormDigitRange

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/pro-form/ProFormDigitRange.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `name` | `ProFormFieldName` |  |  |  |  |
| `label` | `string` |  |  |  |  |
| `tooltip` | `string` |  |  |  |  |
| `value` | `DigitRangeValue \| null` |  | $bindable | `[null, null]` |  |
| `min` | `number` |  |  |  |  |
| `max` | `number` |  |  |  |  |
| `step` | `number` |  |  |  |  |
| `required` | `boolean` |  |  |  |  |
| `rules` | `readonly FormRule[]` |  |  |  |  |
| `readonly` | `boolean` |  |  |  |  |
| `disabled` | `boolean` |  |  |  |  |
| `hidden` | `boolean` |  |  |  |  |
| `width` | `ProFormFieldWidth` |  |  |  |  |
| `colProps` | `ProFormColProps` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `((value: DigitRangeValue) => void)` |  |  |

### ProFormFieldSet

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/ProFormFieldSet.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `label` | `string` |  |  |  |  |
| `type` | `'group' \| 'space'` |  |  | `'space'` |  |
| `direction` | `'horizontal' \| 'vertical'` |  |  | `'horizontal'` |  |
| `size` | `number \| 'small' \| 'middle' \| 'large'` |  |  |  |  |
| `disabled` | `boolean` |  |  |  |  |
| `readonly` | `boolean` |  |  |  |  |
| `wrap` | `boolean` |  |  | `true` |  |
| `name` | `ProFormFieldName` |  |  |  |  |
| `value` | `unknown` |  | $bindable |  |  |
| `labelWidth` | `number \| string` |  |  |  |  |
| `labelAlign` | `'left' \| 'right'` |  |  |  |  |
| `labelCol` | `ProFormColProps` |  |  |  |  |
| `wrapperCol` | `ProFormColProps` |  |  |  |  |
| `convertValue` | `((value: unknown, values?: Record<string, unknown>) => unknown)` |  |  |  |  |
| `transform` | `((value: unknown, values?: Record<string, unknown>) => unknown)` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `(value: unknown) => void` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet<[unknown]>` |  |  |

### ProFormFieldShell

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/pro-form/ProFormFieldShell.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `name` | `ProFormFieldName` |  |  |  |  |
| `label` | `string` |  |  |  |  |
| `tooltip` | `string` |  |  |  |  |
| `extra` | `string \| Snippet` |  |  |  |  |
| `help` | `string` |  |  |  |  |
| `required` | `boolean` |  |  | `false` |  |
| `rules` | `readonly FormRule[]` |  |  | `[]` |  |
| `readonly` | `boolean` |  |  |  |  |
| `disabled` | `boolean` |  |  |  |  |
| `hidden` | `boolean` |  |  | `false` |  |
| `width` | `ProFormFieldWidth` |  |  |  |  |
| `colProps` | `ProFormColProps` |  |  |  |  |
| `colSize` | `number` |  |  |  |  |
| `layout` | `'vertical' \| 'horizontal' \| 'inline'` |  |  |  |  |
| `labelWidth` | `number \| string` |  |  |  |  |
| `labelAlign` | `'left' \| 'right'` |  |  |  |  |
| `labelCol` | `ProFormColProps` |  |  |  |  |
| `wrapperCol` | `ProFormColProps` |  |  |  |  |
| `value` | `unknown` |  |  |  |  |
| `valueType` | `FieldDefinition['type']` |  |  |  |  |
| `convertValue` | `ProFormValueHook` |  |  |  |  |
| `transform` | `ProFormValueHook` |  |  |  |  |
| `options` | `readonly FieldOption[]` |  |  |  |  |
| `valueEnum` | `ValueEnumMap` |  |  |  |  |
| `dict` | `string` |  |  |  |  |
| `request` | `RemoteOptionsRequest` |  |  |  |  |
| `params` | `Record<string, unknown>` |  |  |  |  |
| `dependencies` | `readonly ProFormFieldName[]` |  |  |  |  |
| `debounceTime` | `number` |  |  | `0` |  |
| `clearOnDependencyChange` | `boolean` |  |  |  |  |
| `fieldProps` | `Record<string, unknown>` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet<[{ controlId: string; disabled: boolean; readonly: boolean; invalid: boolean; resolvedOptions: readonly FieldOption[]; fieldProps: Record<string, unknown>; }]>` | 是 |  |
| `renderReadonly` | `Snippet<[{ value: unknown; resolvedOptions: readonly FieldOption[] }]>` |  |  |

### ProFormGroup

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/ProFormGroup.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` |  |  |  |  |
| `subTitle` | `string` |  |  |  |  |
| `grid` | `boolean` |  |  |  |  |
| `rowProps` | `ProFormRowProps` |  |  |  |  |
| `colProps` | `ProFormColProps` |  |  |  |  |
| `disabled` | `boolean` |  |  |  |  |
| `readonly` | `boolean` |  |  |  |  |
| `size` | `'mini' \| 'small' \| 'default' \| 'large'` |  |  |  |  |
| `collapsible` | `boolean` |  |  | `false` |  |
| `defaultCollapsed` | `boolean` |  |  | `false` |  |
| `class` | `string` |  |  | `''` |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `extra` | `Snippet` |  |  |
| `children` | `Snippet` |  |  |

### ProFormList

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/pro-form/ProFormList.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `name` | `ProFormFieldName` |  |  |  |  |
| `items` | `T[]` |  | $bindable | `undefined` |  |
| `value` | `T[]` |  | $bindable | `undefined` |  |
| `initialValue` | `T[]` |  |  |  |  |
| `label` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `rules` | `FormRule[]` |  |  | `[]` |  |
| `required` | `boolean` |  |  | `false` |  |
| `min` | `number` |  |  |  |  |
| `max` | `number` |  |  |  |  |
| `minItems` | `number` |  |  |  |  |
| `maxItems` | `number` |  |  |  |  |
| `defaultItem` | `T` |  |  |  |  |
| `creatorRecord` | `T \| (() => T)` |  |  |  |  |
| `createItem` | `(() => T)` |  |  |  |  |
| `disabled` | `boolean` |  |  | `false` |  |
| `readonly` | `boolean` |  |  | `false` |  |
| `draggable` | `boolean` |  |  | `false` |  |
| `variant` | `'card' \| 'inline'` |  |  | `'card'` |  |
| `emptyText` | `string` |  |  |  |  |
| `alwaysShowItemLabel` | `boolean` |  |  | `false` |  |
| `creatorButtonProps` | `{ creatorButtonText?: string; position?: 'top' \| 'bottom'; disabled?: boolean } \| false` |  |  |  |  |
| `copyIconProps` | `{ tooltipText?: string; disabled?: boolean } \| false` |  |  |  |  |
| `deleteIconProps` | `{ tooltipText?: string; disabled?: boolean } \| false` |  |  |  |  |
| `actionGuard` | `FormListActionGuard<T>` |  |  |  |  |
| `actionRef` | `((actions: { add: (item?: T, insertIndex?: number) => void \| Promise<void>; remove: (index: number) => void \| Promise<void>; move: (from: number, to: number) => void; duplicate: (index: number) => void \| Promise<void> }) => void)` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onAfterAdd` | `((item: T, items: T[]) => void)` |  |  |
| `onBeforeRemove` | `((index: number, item: T) => boolean \| Promise<boolean>)` |  |  |
| `onchange` | `((items: T[]) => void)` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `itemRender` | `Snippet<[{ item: T; index: number; body: Snippet; action: Snippet }]>` |  |  |
| `itemContainerRender` | `Snippet<[{ item: T; index: number; content: Snippet }]>` |  |  |
| `children` | `Snippet<[{ item: T; index: number; remove: () => void; moveUp: () => void; moveDown: () => void; duplicate: () => void; isFirst: boolean; isLast: boolean; }]>` |  |  |

### ProFormMoney

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/pro-form/ProFormMoney.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `name` | `ProFormFieldName` |  |  |  |  |
| `label` | `string` |  |  |  |  |
| `tooltip` | `string` |  |  |  |  |
| `placeholder` | `string` |  |  |  |  |
| `value` | `number \| null` |  | $bindable | `null` |  |
| `currency` | `string` |  |  | `'USD'` |  |
| `minorUnits` | `boolean` |  |  | `false` |  |
| `min` | `number` |  |  |  |  |
| `max` | `number` |  |  |  |  |
| `precision` | `number` |  |  |  |  |
| `required` | `boolean` |  |  |  |  |
| `rules` | `readonly FormRule[]` |  |  |  |  |
| `readonly` | `boolean` |  |  |  |  |
| `disabled` | `boolean` |  |  |  |  |
| `hidden` | `boolean` |  |  |  |  |
| `width` | `ProFormFieldWidth` |  |  |  |  |
| `colProps` | `ProFormColProps` |  |  |  |  |
| `convertValue` | `ProFormValueHook` |  |  |  |  |
| `transform` | `ProFormValueHook` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `((value: number \| null) => void)` |  |  |

### ProFormPassword

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/pro-form/ProFormPassword.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `name` | `ProFormFieldName` |  |  |  |  |
| `label` | `string` |  |  |  |  |
| `tooltip` | `string` |  |  |  |  |
| `placeholder` | `string` |  |  |  |  |
| `value` | `string` |  | $bindable | `''` |  |
| `required` | `boolean` |  |  |  |  |
| `rules` | `readonly FormRule[]` |  |  |  |  |
| `readonly` | `boolean` |  |  |  |  |
| `disabled` | `boolean` |  |  |  |  |
| `hidden` | `boolean` |  |  |  |  |
| `width` | `ProFormFieldWidth` |  |  |  |  |
| `colProps` | `ProFormColProps` |  |  |  |  |
| `showStrength` | `boolean` |  |  | `false` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `((value: string) => void)` |  |  |

### ProFormRadio

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/pro-form/ProFormRadio.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `name` | `ProFormFieldName` |  |  |  |  |
| `label` | `string` |  |  |  |  |
| `tooltip` | `string` |  |  |  |  |
| `value` | `string \| null` |  | $bindable | `null` |  |
| `options` | `readonly RadioGroupOption<string>[]` |  |  |  |  |
| `valueEnum` | `ValueEnumMap` |  |  |  |  |
| `dict` | `string` |  |  |  |  |
| `request` | `(() => Promise<readonly FieldOption[]>)` |  |  |  |  |
| `radioType` | `'default' \| 'button' \| 'card'` |  |  | `'default'` |  |
| `direction` | `'horizontal' \| 'vertical'` |  |  | `'horizontal'` |  |
| `required` | `boolean` |  |  |  |  |
| `rules` | `readonly FormRule[]` |  |  |  |  |
| `readonly` | `boolean` |  |  |  |  |
| `disabled` | `boolean` |  |  |  |  |
| `hidden` | `boolean` |  |  |  |  |
| `width` | `ProFormFieldWidth` |  |  |  |  |
| `colProps` | `ProFormColProps` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `((value: string) => void)` |  |  |

### ProFormRate

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/pro-form/ProFormRate.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `name` | `ProFormFieldName` |  |  |  |  |
| `label` | `string` |  |  |  |  |
| `tooltip` | `string` |  |  |  |  |
| `value` | `number` |  | $bindable | `0` |  |
| `count` | `number` |  |  | `5` |  |
| `allowHalf` | `boolean` |  |  | `false` |  |
| `required` | `boolean` |  |  |  |  |
| `rules` | `readonly FormRule[]` |  |  |  |  |
| `readonly` | `boolean` |  |  |  |  |
| `disabled` | `boolean` |  |  |  |  |
| `hidden` | `boolean` |  |  |  |  |
| `width` | `ProFormFieldWidth` |  |  |  |  |
| `colProps` | `ProFormColProps` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `((value: number) => void)` |  |  |

### ProFormSegmented

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/pro-form/ProFormSegmented.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `name` | `ProFormFieldName` |  |  |  |  |
| `label` | `string` |  |  |  |  |
| `ariaLabel` | `string` |  |  |  |  |
| `tooltip` | `string` |  |  |  |  |
| `value` | `string` |  | $bindable | `undefined` |  |
| `options` | `readonly SegmentedControlItem<string>[]` | 是 |  |  |  |
| `block` | `boolean` |  |  | `false` |  |
| `required` | `boolean` |  |  |  |  |
| `rules` | `readonly FormRule[]` |  |  |  |  |
| `readonly` | `boolean` |  |  |  |  |
| `disabled` | `boolean` |  |  |  |  |
| `hidden` | `boolean` |  |  |  |  |
| `width` | `ProFormFieldWidth` |  |  |  |  |
| `colProps` | `ProFormColProps` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `((value: string) => void)` |  |  |

### ProFormSelect

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/pro-form/ProFormSelect.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `name` | `ProFormFieldName` |  |  |  |  |
| `label` | `string` |  |  |  |  |
| `tooltip` | `string` |  |  |  |  |
| `placeholder` | `string` |  |  |  |  |
| `value` | `RichSelectValue` |  | $bindable | `undefined` |  |
| `options` | `readonly SelectOptionInput[]` |  |  |  |  |
| `valueEnum` | `ValueEnumMap` |  |  |  |  |
| `dict` | `string` |  |  |  |  |
| `request` | `RemoteOptionsRequest` |  |  |  |  |
| `params` | `Record<string, unknown>` |  |  |  |  |
| `dependencies` | `readonly ProFormFieldName[]` |  |  |  |  |
| `debounceTime` | `number` |  |  | `0` |  |
| `clearOnDependencyChange` | `boolean` |  |  |  |  |
| `fieldProps` | `Record<string, unknown>` |  |  |  |  |
| `mode` | `RichSelectMode` |  |  |  |  |
| `multiple` | `boolean` |  |  | `false` |  |
| `showSearch` | `boolean` |  |  | `false` |  |
| `allowClear` | `boolean` |  |  | `true` |  |
| `required` | `boolean` |  |  |  |  |
| `rules` | `readonly FormRule[]` |  |  |  |  |
| `readonly` | `boolean` |  |  |  |  |
| `disabled` | `boolean` |  |  |  |  |
| `hidden` | `boolean` |  |  |  |  |
| `width` | `ProFormFieldWidth` |  |  |  |  |
| `colProps` | `ProFormColProps` |  |  |  |  |
| `colSize` | `number` |  |  |  |  |
| `convertValue` | `ProFormValueHook` |  |  |  |  |
| `transform` | `ProFormValueHook` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `((value: RichSelectValue) => void)` |  |  |

### ProFormSlider

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/pro-form/ProFormSlider.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `name` | `ProFormFieldName` |  |  |  |  |
| `label` | `string` |  |  |  |  |
| `tooltip` | `string` |  |  |  |  |
| `value` | `number` |  | $bindable | `0` |  |
| `min` | `number` |  |  | `0` |  |
| `max` | `number` |  |  | `100` |  |
| `step` | `number` |  |  | `1` |  |
| `marks` | `Record<number, string>` |  |  |  |  |
| `required` | `boolean` |  |  |  |  |
| `rules` | `readonly FormRule[]` |  |  |  |  |
| `readonly` | `boolean` |  |  |  |  |
| `disabled` | `boolean` |  |  |  |  |
| `hidden` | `boolean` |  |  |  |  |
| `width` | `ProFormFieldWidth` |  |  |  |  |
| `colProps` | `ProFormColProps` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `((value: number) => void)` |  |  |

### ProFormSwitch

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/pro-form/ProFormSwitch.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `name` | `ProFormFieldName` |  |  |  |  |
| `label` | `string` |  |  |  |  |
| `tooltip` | `string` |  |  |  |  |
| `checked` | `boolean` |  | $bindable | `false` |  |
| `checkedChildren` | `string` |  |  |  |  |
| `unCheckedChildren` | `string` |  |  |  |  |
| `required` | `boolean` |  |  |  |  |
| `rules` | `readonly FormRule[]` |  |  |  |  |
| `readonly` | `boolean` |  |  |  |  |
| `disabled` | `boolean` |  |  |  |  |
| `hidden` | `boolean` |  |  |  |  |
| `width` | `ProFormFieldWidth` |  |  |  |  |
| `colProps` | `ProFormColProps` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `((checked: boolean) => void)` |  |  |

### ProFormText

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/pro-form/ProFormText.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `name` | `ProFormFieldName` |  |  |  |  |
| `label` | `string` |  |  |  |  |
| `ariaLabel` | `string` |  |  |  |  |
| `tooltip` | `string` |  |  |  |  |
| `placeholder` | `string` |  |  | `''` |  |
| `value` | `string` |  | $bindable | `''` |  |
| `required` | `boolean` |  |  |  |  |
| `rules` | `readonly FormRule[]` |  |  |  |  |
| `readonly` | `boolean` |  |  |  |  |
| `disabled` | `boolean` |  |  |  |  |
| `hidden` | `boolean` |  |  |  |  |
| `width` | `ProFormFieldWidth` |  |  |  |  |
| `colProps` | `ProFormColProps` |  |  |  |  |
| `colSize` | `number` |  |  |  |  |
| `allowClear` | `boolean` |  |  | `false` |  |
| `maxLength` | `number` |  |  |  |  |
| `showWordLimit` | `boolean` |  |  | `false` |  |
| `convertValue` | `ProFormValueHook` |  |  |  |  |
| `transform` | `ProFormValueHook` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `((value: string) => void)` |  |  |

### ProFormTextArea

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/pro-form/ProFormTextArea.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `name` | `ProFormFieldName` |  |  |  |  |
| `label` | `string` |  |  |  |  |
| `tooltip` | `string` |  |  |  |  |
| `placeholder` | `string` |  |  | `''` |  |
| `value` | `string` |  | $bindable | `''` |  |
| `rows` | `number` |  |  | `3` |  |
| `maxLength` | `number` |  |  |  |  |
| `showWordLimit` | `boolean` |  |  | `false` |  |
| `autoSize` | `boolean \| { minRows?: number; maxRows?: number }` |  |  | `false` |  |
| `required` | `boolean` |  |  |  |  |
| `rules` | `readonly FormRule[]` |  |  |  |  |
| `readonly` | `boolean` |  |  |  |  |
| `disabled` | `boolean` |  |  |  |  |
| `hidden` | `boolean` |  |  |  |  |
| `width` | `ProFormFieldWidth` |  |  |  |  |
| `colProps` | `ProFormColProps` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `((value: string) => void)` |  |  |

### ProFormTimePicker

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/pro-form/ProFormTimePicker.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `name` | `ProFormFieldName` |  |  |  |  |
| `label` | `string` |  |  |  |  |
| `tooltip` | `string` |  |  |  |  |
| `placeholder` | `string` |  |  |  |  |
| `value` | `string \| null` |  | $bindable | `null` |  |
| `showSecond` | `boolean` |  |  | `true` |  |
| `use12Hours` | `boolean` |  |  | `false` |  |
| `required` | `boolean` |  |  |  |  |
| `rules` | `readonly FormRule[]` |  |  |  |  |
| `readonly` | `boolean` |  |  |  |  |
| `disabled` | `boolean` |  |  |  |  |
| `hidden` | `boolean` |  |  |  |  |
| `width` | `ProFormFieldWidth` |  |  |  |  |
| `colProps` | `ProFormColProps` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `((value: string \| null) => void)` |  |  |

### ProFormTimeRangePicker

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/pro-form/ProFormTimeRangePicker.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `name` | `ProFormFieldName` |  |  |  |  |
| `label` | `string` |  |  |  |  |
| `tooltip` | `string` |  |  |  |  |
| `value` | `TimeRangeValue \| null` |  | $bindable | `{ start: null, end: null }` |  |
| `showSecond` | `boolean` |  |  | `true` |  |
| `use12Hours` | `boolean` |  |  | `false` |  |
| `required` | `boolean` |  |  |  |  |
| `rules` | `readonly FormRule[]` |  |  |  |  |
| `readonly` | `boolean` |  |  |  |  |
| `disabled` | `boolean` |  |  |  |  |
| `hidden` | `boolean` |  |  |  |  |
| `width` | `ProFormFieldWidth` |  |  |  |  |
| `colProps` | `ProFormColProps` |  |  |  |  |
| `convertValue` | `ProFormValueHook` |  |  |  |  |
| `transform` | `ProFormValueHook` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `((value: TimeRangeValue) => void)` |  |  |

### ProFormTreeSelect

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/pro-form/ProFormTreeSelect.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `name` | `ProFormFieldName` |  |  |  |  |
| `label` | `string` |  |  |  |  |
| `tooltip` | `string` |  |  |  |  |
| `placeholder` | `string` |  |  |  |  |
| `value` | `TreeValue` |  | $bindable | `undefined` |  |
| `treeData` | `TreeSelectOption[]` |  |  |  |  |
| `options` | `TreeSelectOption[]` |  |  |  |  |
| `multiple` | `boolean` |  |  | `false` |  |
| `treeCheckable` | `boolean` |  |  | `false` |  |
| `showSearch` | `boolean` |  |  | `true` |  |
| `allowClear` | `boolean` |  |  | `true` |  |
| `required` | `boolean` |  |  |  |  |
| `rules` | `readonly FormRule[]` |  |  |  |  |
| `readonly` | `boolean` |  |  |  |  |
| `disabled` | `boolean` |  |  |  |  |
| `hidden` | `boolean` |  |  |  |  |
| `width` | `ProFormFieldWidth` |  |  |  |  |
| `colProps` | `ProFormColProps` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `((value: TreeValue) => void)` |  |  |

### ProFormUploadButton

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/pro-form/ProFormUploadButton.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `name` | `ProFormFieldName` |  |  |  |  |
| `label` | `string` |  |  |  |  |
| `tooltip` | `string` |  |  |  |  |
| `fileList` | `UploadItem[]` |  | $bindable | `[]` |  |
| `accept` | `string` |  |  | `''` |  |
| `multiple` | `boolean` |  |  | `false` |  |
| `maxFiles` | `number` |  |  |  |  |
| `upload` | `UploadHandler` |  |  |  |  |
| `action` | `string` |  |  |  |  |
| `required` | `boolean` |  |  |  |  |
| `rules` | `readonly FormRule[]` |  |  |  |  |
| `readonly` | `boolean` |  |  |  |  |
| `disabled` | `boolean` |  |  |  |  |
| `hidden` | `boolean` |  |  |  |  |
| `width` | `ProFormFieldWidth` |  |  |  |  |
| `colProps` | `ProFormColProps` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `((items: UploadItem[]) => void)` |  |  |

### ProFormUploadDragger

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/pro-form/ProFormUploadDragger.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `name` | `ProFormFieldName` |  |  |  |  |
| `label` | `string` |  |  |  |  |
| `tooltip` | `string` |  |  |  |  |
| `fileList` | `UploadItem[]` |  | $bindable | `[]` |  |
| `accept` | `string` |  |  | `''` |  |
| `multiple` | `boolean` |  |  | `true` |  |
| `maxFiles` | `number` |  |  |  |  |
| `upload` | `UploadHandler` |  |  |  |  |
| `action` | `string` |  |  |  |  |
| `required` | `boolean` |  |  |  |  |
| `rules` | `readonly FormRule[]` |  |  |  |  |
| `readonly` | `boolean` |  |  |  |  |
| `disabled` | `boolean` |  |  |  |  |
| `hidden` | `boolean` |  |  |  |  |
| `width` | `ProFormFieldWidth` |  |  |  |  |
| `colProps` | `ProFormColProps` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `((items: UploadItem[]) => void)` |  |  |

### ProjectCard

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/content/ProjectCard.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `project` | `ProjectSummary` | 是 |  |  |  |
| `progressLabel` | `string` |  |  |  |  |
| `statusLabel` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onclick` | `() => void` |  |  |

### ProjectsGrid

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/profile/ProjectsGrid.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `columns` | `2 \| 3` |  |  | `2` |  |
| `projects` | `ProjectSummary[]` |  |  | `[]` |  |

### ProList

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/ProList.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `headerTitle` | `string \| Snippet` |  |  |  |  |
| `dataSource` | `readonly T[]` |  |  | `[]` |  |
| `request` | `((params: ProListRequestParams) => Promise<ProListRequestResult<T>>)` |  |  |  |  |
| `rowKey` | `string \| ((item: T, index: number) => string \| number)` |  |  | `'id'` |  |
| `metas` | `ProListMetas<T>` |  |  |  |  |
| `grid` | `ProListGridConfig` |  |  |  |  |
| `viewMode` | `ProListViewMode` |  | $bindable | `undefined` |  |
| `showViewToggle` | `boolean` |  |  | `false` |  |
| `search` | `boolean \| { readonly placeholder?: string }` |  |  | `false` |  |
| `keyword` | `string` |  | $bindable | `''` |  |
| `rowSelection` | `ProListRowSelection<T> \| false` |  |  | `false` |  |
| `expandable` | `ProListExpandable` |  |  |  |  |
| `editable` | `ProListEditable<T> \| false` |  |  | `false` |  |
| `pagination` | `ProListPaginationConfig \| false` |  |  | `undefined` |  |
| `size` | `'small' \| 'default' \| 'large'` |  |  | `'default'` |  |
| `split` | `boolean` |  |  | `true` |  |
| `bordered` | `boolean` |  |  | `true` |  |
| `hoverable` | `boolean` |  |  | `false` |  |
| `loading` | `boolean` |  |  | `false` |  |
| `emptyText` | `string` |  |  |  |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'ProList'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'ProList'>>` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |
| `style` | `string` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onViewModeChange` | `((mode: ProListViewMode) => void)` |  |  |
| `onSearch` | `((keyword: string) => void)` |  |  |
| `onRowClick` | `((item: T, index: number) => void)` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `toolbarActions` | `Snippet` |  |  |
| `tableAlertOptionRender` | `Snippet<[{ readonly selectedRowKeys: readonly (string \| number)[]; readonly selectedRows: readonly T[]; readonly onCleanSelected: () => void }]>` |  |  |
| `expandedRowRender` | `Snippet<[{ readonly item: T; readonly index: number }]>` |  |  |

### ProSkeleton

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/ProSkeleton.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `type` | `ProSkeletonType` |  |  | `'table'` | Structural layout template type |
| `active` | `boolean` |  |  | `true` | Whether skeleton elements have pulsing animation |
| `animation` | `boolean` |  |  |  | Animation alias for active |
| `loading` | `boolean` |  |  | `true` | Whether content is loading; when false and children is provided, renders children |
| `rows` | `number` |  |  | `5` | Number of rows to render |
| `columns` | `number` |  |  | `4` | Number of columns for table or descriptions |
| `avatar` | `boolean` |  |  | `false` | Whether to include avatar skeleton in list or result |
| `statistic` | `number` |  |  | `0` | Number of statistic KPI cards to render at the top |
| `class` | `string` |  |  | `''` | Additional CSS classes |
| `ariaLabel` | `string` |  |  | `'Loading content'` | Accessible label for the loading region |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` |  | Content to render when loading is false |

#### 组件级设计令牌（Component Tokens）

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `bg` | `--svadmin-skeleton-bg` | `var(--svadmin-fill-2, var(--muted))` | 骨架屏基础占位背景色 |
| `shimmerColor` | `--svadmin-skeleton-shimmer-color` | `var(--svadmin-fill-3, var(--border))` | 骨架屏流光高亮颜色 |
| `radius` | `--svadmin-skeleton-radius` | `var(--border-radius-small, 2px)` | 骨架屏圆角 |

### ProTable

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/AutoTable.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `resourceName` | `string` |  |  | `'table'` |  |
| `primaryKey` | `string` |  |  |  | 动态主键字段名，默认读取 resource.primaryKey ?? 'id'。 |
| `rowKey` | `string` |  |  |  | Ant ProTable 兼容别名：动态主键字段名。 |
| `fieldDefs` | `AutoTableColumnField[]` |  |  |  | 独立传入列定义与数据源时使用，不依赖资源注册。 |
| `dataSource` | `Record<string, unknown>[]` |  |  |  | 独立本地静态数据源（未传 request 时生效）。 |
| `request` | `AutoTableRequestFn` |  |  |  | 独立异步请求回调，优先级高于内置 DataProvider 'useList'。 |
| `postData` | `((data: Record<string, unknown>[]) => Record<string, unknown>[])` |  |  |  | 对 request / dataSource 获取的数据数组做后处理转换。 |
| `syncWithLocation` | `boolean` |  |  | `true` | 嵌入仪表盘的多个表格应关闭 URL 同步，避免互相覆盖筛选与分页。 |
| `rendering` | `ResourceRendering` |  |  |  |  |
| `selectable` | `boolean` |  |  | `true` |  |
| `allowSelectAllMatching` | `boolean` |  |  | `false` | 仅在业务回调支持按查询执行服务端命令时启用。 |
| `density` | `'compact' \| 'default' \| 'comfortable'` |  |  |  | 表格密度：compact / default / comfortable。 |
| `showHeader` | `boolean` |  |  | `true` |  |
| `title` | `string` |  |  |  |  |
| `showFilterTags` | `boolean` |  |  | `true` |  |
| `showDensitySwitcher` | `boolean` |  |  | `true` | @deprecated Retained for compatibility; use the shared appearance baseline. |
| `showRefresh` | `boolean` |  |  | `true` |  |
| `showFullscreen` | `boolean` |  |  | `true` | Show the enterprise-style fullscreen toggle for the table region. |
| `columns` | `Record<string, Snippet<[{ value: unknown; record: Record<string, unknown> }]>>` |  |  |  | Custom cell renderers by field key |
| `expandedRowKeys` | `(string \| number)[]` |  |  |  | 受控展开行 ID；提供后内部展开状态只读。 |
| `defaultExpandedRowKeys` | `(string \| number)[]` |  |  |  | 非受控模式下的初始展开行 ID。 |
| `showExpandAll` | `boolean` |  |  | `false` | 是否在展开列表头展示全部展开/收起按钮。 |
| `pagination` | `false \| AutoTablePaginationConfig` |  |  |  | Externally controlled pagination or pagination config |
| `sorters` | `Sort[]` |  |  |  | Externally controlled sorters |
| `initialListState` | `ListStateSnapshot` |  |  |  | 初次挂载时恢复的查询快照；优先级低于受控分页/排序和已启用的 URL 状态。 |
| `summaryColumns` | `readonly AutoTableSummaryColumn[]` |  |  |  | 声明式汇总列定义（未传 summary snippet 时生效）。 |
| `summaryFixed` | `boolean \| 'top' \| 'bottom'` |  |  |  | 汇总行吸顶/吸底固定策略（'true' 等同 ''bottom''）。 |
| `serverSummaryRow` | `Readonly<Record<string, string \| number>>` |  |  |  | 服务端全量汇总行数据（key 为列 id，与当前页小计同时渲染为双行汇总）。 |
| `serverSummaryLabel` | `string` |  |  |  | 服务端汇总行标签（默认使用“总计”本地化文案）。 |
| `savedViews` | `readonly SavedTableViewPreset[]` |  |  |  | 声明式本地保存视图预设（表格顶部渲染视图切换/保存栏）。 |
| `savedViewsStorageKey` | `string` |  |  |  | 本地保存视图的存储 key（缺省仅保留在当前会话内存）。 |
| `enableSavedViews` | `boolean` |  |  | `false` | 启用保存视图栏（即使未传预设也允许用户保存当前视图）。 |
| `cellRangeSelection` | `boolean` |  |  | `false` | 开启电子表格矩形单元格拖拽/Shift 选区与底部实时聚合状态栏（Count/Sum/Avg/Min/Max）。 |
| `childrenColumnName` | `string` |  |  |  | 树形数据子节点字段名。 |
| `defaultExpandAllRows` | `boolean` |  |  | `false` | 树形表格是否默认展开全部节点。 |
| `loadChildren` | `((record: Record<string, unknown>, id: string \| number) => Promise<Record<string, unknown>[]>)` |  |  |  | 异步懒加载树形子节点回调。 |
| `canLoadChildren` | `((record: Record<string, unknown>) => boolean)` |  |  |  | 判断节点是否可懒加载子节点。 |
| `batchBarVariant` | `'inline' \| 'floating'` |  |  | `'inline'` | 批量操作栏形态：行内（默认）或底部悬浮。 |
| `virtual` | `boolean \| 'auto'` |  |  | `false` | 开启大数据量虚拟滚动窗口裁剪；传 ''auto'' 时在当前展示行数达到 'virtualThreshold' 后自动无缝启用二维虚拟视口。 |
| `virtualThreshold` | `number` |  |  | `150` | 'virtual="auto"' 模式下的自动启用行数阈值（默认 '150'）。 |
| `virtualRowHeight` | `number` |  |  | `44` | 虚拟滚动行高（px）。 |
| `virtualViewportHeight` | `number` |  |  | `480` | 虚拟滚动视口高度（px）。 |
| `deleteVariables` | `unknown` |  |  |  |  |
| `savedViewProvider` | `SavedListViewProvider` |  |  |  | 团队/系统视图；写入需要 Provider 能力和显式可写标记。 |
| `applyRemoteDefaultView` | `boolean` |  |  | `false` | 显式允许唯一的远程默认视图在无 URL/个人活动视图时初始化页面。 |
| `exportTaskName` | `string` |  |  |  | 提供任务名后按当前筛选/排序提交全量导出；未提供时仍导出当前已加载页。 |
| `exportTaskProvider` | `TaskProvider` |  |  |  |  |
| `exportTaskIdempotencyKey` | `string` |  |  |  |  |
| `exportFormat` | `ExportFormat` |  |  | `'csv'` |  |
| `exportMaxItemCount` | `number` |  |  |  |  |
| `detailWorkspace` | `DetailWorkspaceSectionsConfig` |  |  |  | Optional record-scoped detail workspace sections. Audit uses the existing AuditLogProvider. |
| `columnPinning` | `SavedListViewColumnPinning` |  |  |  | 受控冻结列配置（left/right）。 |
| `defaultColumnPinning` | `SavedListViewColumnPinning` |  |  |  | 非受控默认冻结列配置（left/right）。 |
| `resizableColumns` | `boolean` |  |  |  | 启用表头拖拽调整列宽与双击自动适配宽度。 |
| `reorderableColumns` | `boolean` |  |  | `false` | 启用表头拖拽重排与持久化。 |
| `columnLayoutStorageKey` | `string` |  |  |  | 列宽与列顺序持久化 key（写入 localStorage）。 |
| `columnGroups` | `AutoTableColumnGroup[]` |  |  |  | 声明式多级分组表头。 |
| `cellSpan` | `((ctx: AutoTableCellSpanContext) => AutoTableCellSpanResult)` |  |  |  | 单元格合并回调（rowSpan / colSpan）。 |
| `autoRowSpan` | `readonly string[] \| AutoRowSpanOptions` |  |  |  | 声明式层级自动纵向合并列（从左到右按父分组边界自动合并连续相同值）。 |
| `selectionMode` | `'checkbox' \| 'radio'` |  |  | `'checkbox'` | 选择模式：多选（默认）或单选。 |
| `getRowSelectable` | `((record: Record<string, unknown>) => boolean)` |  |  |  | 控制行是否允许被选中。 |
| `rowDisabledReason` | `((record: Record<string, unknown>) => string)` |  |  |  | 不可选行悬浮提示文案。 |
| `filterMode` | `'popover' \| 'bar' \| 'light'` |  |  |  | 筛选渲染形态：弹出菜单（默认）或展开式顶部筛选条。 |
| `pollingInterval` | `number` |  |  |  | 自动轮询间隔（毫秒）。 |
| `polling` | `number \| ((dataSource: readonly Record<string, unknown>[]) => number)` |  |  |  | 动态或静态轮询间隔（毫秒或按当前数据计算）。 |
| `pollingInBackground` | `boolean` |  |  | `false` | 后台标签页是否继续轮询。 |
| `draggableRows` | `boolean` |  |  | `false` | 开启表格行拖拽/键盘排序手柄。 |
| `dragSortKey` | `string` |  |  |  | 指定渲染拖拽排序手柄的列 key。 |
| `actionRef` | `((actions: AutoTableActionRef) => void)` |  |  |  | 命令式引用回调：暴露 reload / reset / clearSelection / getSelectedIds 等动作。 |
| `formRef` | `((form: AutoTableFormRef) => void)` |  |  |  | 查询表单命令式引用回调。 |
| `revalidateOnFocus` | `boolean` |  |  | `false` | 窗口获得焦点或标签页恢复可见时自动刷新列表。 |
| `ghost` | `boolean` |  |  | `false` | 幽灵模式（去除外层卡片边框与背景）。 |
| `cardBordered` | `boolean \| { search?: boolean; table?: boolean }` |  |  |  | 控制搜索栏或表格卡片边框。 |
| `preserveSelectedRowKeys` | `boolean` |  |  | `true` | 翻页时是否保留已选行键（默认保留）。 |
| `beforeSearchSubmit` | `((params: Record<string, unknown>) => Record<string, unknown>)` |  |  |  | 查询提交前的数据转换钩子。 |
| `viewMode` | `'table' \| 'card'` |  | $bindable | `'table'` | 视图模式：表格（默认）或卡片网格。 |
| `allowViewSwitch` | `boolean` |  |  | `false` | 是否显示表格/卡片视图切换按钮。 |
| `stickyHeader` | `boolean` |  |  | `false` | 长列表吸顶表头。 |
| `toolbarTabs` | `readonly AutoTableToolbarTab[]` |  |  |  | 顶部状态快捷切换标签栏。 |
| `activeToolbarTab` | `string` |  | $bindable | `undefined` | 当前激活的工具栏状态标签 key。 |
| `headerFilter` | `boolean` |  |  | `false` | 启用表头字段弹出筛选（ColumnHeaderFilter）。 |
| `multiSort` | `boolean` |  |  | `false` | 启用多列组合排序与优先级序号显示。 |
| `rowClassName` | `((record: Record<string, unknown>, index: number) => string)` |  |  |  | 行级条件样式类名。 |
| `bordered` | `boolean` |  |  | `false` |  |
| `size` | `'mini' \| 'small' \| 'default' \| 'large' \| 'middle'` |  |  |  | Table size preset across compact/default/large row tiers. |
| `stripe` | `boolean` |  |  | `false` | Enable alternating striped row surfaces. |
| `params` | `Record<string, unknown>` |  |  |  |  |
| `manualRequest` | `boolean` |  |  | `false` |  |
| `debounceTime` | `number` |  |  |  |  |
| `tableAlertRender` | `false \| Snippet<[{ selectedRowKeys: Array<string \| number>; selectedRows: Record<string, unknown>[]; onCleanSelected: () => void }]>` |  |  |  |  |
| `columnEmptyText` | `string \| false` |  |  |  | 空单元格默认占位文本（例如 ''-'' 或 ''—''）；设为 'false' 关闭占位。 |
| `columnVirtualization` | `boolean` |  |  | `false` | 开启超宽表格水平列虚拟窗口裁剪（保留左右固定列与控制列常驻）。 |
| `columnOverscan` | `number` |  |  | `2` | 水平列虚拟窗口两侧预渲染缓冲列数。 |
| `cellNavigation` | `boolean` |  |  | `false` | 开启电子表格式方向键单元格焦点漫游、Shift 矩形选区扩展与 Ctrl/Cmd+C TSV 复制。 |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'Table'>>` |  |  |  | Table 语义化 DOM 槽位类名定制。 |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'Table'>>` |  |  |  | Table 语义化 DOM 槽位内联样式定制。 |
| `overflowTooltip` | `boolean \| { maxTooltipWidthPx?: number }` |  |  |  | 开启表格级单委托单元格省略溢出提示（默认开启，设为 false 关闭）。 |
| `search` | `AutoTableSearchConfig \| false` |  |  |  |  |
| `columnsState` | `AutoTableColumnsStateConfig` |  |  |  |  |
| `toolbar` | `AutoTableToolbarConfig` |  |  |  |  |
| `editable` | `AutoTableEditableConfig` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onLoad` | `((dataSource: Record<string, unknown>[]) => void)` |  | request 加载完成回调。 |
| `onRequestError` | `((error: Error) => void)` |  | request 失败或 success === false 时回调。 |
| `onExpandAll` | `((expanded: boolean, expandedRecords: Record<string, unknown>[]) => void)` |  | 全部展开/收起动作回调。 |
| `onExpandedRowsChange` | `(keys: (string \| number)[]) => void` |  | 展开状态变化回调，参数为记录 ID。 |
| `onListStateChange` | `((state: ListStateSnapshot) => void)` |  | 查询快照变化回调；搜索在 debounce 应用后才触发。 |
| `onSavedViewsChange` | `((views: readonly SavedTableViewPreset[]) => void)` |  | 保存视图列表变化回调。 |
| `onColumnPinningChange` | `((pinning: SavedListViewColumnPinning) => void)` |  |  |
| `onColumnWidthChange` | `((columnId: string, width: number, allWidths: Record<string, number>) => void)` |  | 列宽变化回调。 |
| `onColumnOrderChange` | `((order: string[]) => void)` |  | 列顺序变化回调。 |
| `onSelectionChange` | `((selectedIds: Array<string \| number>, selection: BatchSelection) => void)` |  |  |
| `onRowReorder` | `((fromIndex: number, toIndex: number, rows: Record<string, unknown>[]) => void \| Promise<void>)` |  |  |
| `onToolbarTabChange` | `((key: string) => void)` |  |  |
| `onRowClick` | `((record: Record<string, unknown>, index: number, event: MouseEvent) => void)` |  | 行点击事件（自动忽略内部按钮/输入控件点击）。 |
| `onRowDoubleClick` | `((record: Record<string, unknown>, index: number, event: MouseEvent) => void)` |  | 行双击事件（自动忽略内部按钮/输入控件点击）。 |
| `onCellCopy` | `((tsv: string, range: GridCellRange) => void)` |  | Ctrl/Cmd+C 触发单元格选区 TSV 复制时的回调。 |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `gridBody` | `Snippet<[AutoTableGridState]>` |  | 可选主体渲染器：不替换资源、权限、工具栏和持久化逻辑。 |
| `headerActions` | `Snippet` |  | Custom header actions (right side) |
| `defaultCellRenderer` | `Snippet<[{ field: FieldDefinition; value: unknown; record: Record<string, unknown> }]>` |  | Global fallback cell renderer |
| `rowActions` | `Snippet<[{ record: Record<string, unknown>; id: string \| number }]>` |  | Custom row actions (edit/delete column) |
| `emptyState` | `Snippet` |  | Custom empty state |
| `expandedRowRender` | `Snippet<[{ record: Record<string, unknown> }]>` |  | Expandable row content |
| `batchActions` | `Snippet<[{ selectedIds: (string \| number)[]; selection: BatchSelection }]>` |  | 批量操作必须按 selection.scope 区分明确 ID 与全部查询结果。 |
| `summary` | `Snippet<[{ data: BaseRecord[]; total: number; visibleColumnsCount: number }]>` |  | Summary row rendered at table footer |
| `dragSortHandlerRender` | `Snippet<[{ rowData: Record<string, unknown>; index: number; id: string \| number }]>` |  | 自定义拖拽手柄渲染器。 |
| `tableExtraRender` | `Snippet<[{ data: Record<string, unknown>[]; total: number; selectedIds: Array<string \| number> }]>` |  | 表格与工具栏之间的额外渲染区域。 |
| `cardRender` | `Snippet<[{ record: Record<string, unknown>; id: string \| number; selected: boolean; toggleSelect: () => void }]>` |  | 卡片视图自定义渲染槽位。 |
| `tableAlertOptionRender` | `Snippet<[{ selectedRowKeys: Array<string \| number>; onCleanSelected: () => void }]>` |  |  |

### PublicProfilePage

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/profile/PublicProfilePage.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `variant` | `ProfileVariant` |  |  | `'default'` |  |
| `initialTab` | `ProfileTab` |  |  | `'projects'` |  |
| `columns` | `2 \| 3` |  |  | `2` |  |
| `showSections` | `boolean` |  |  | `false` |  |

### QRCode

Renders a QR code from the Svelte ecosystem 'qrcode' package as a crisp SVG or HiDPI Canvas, with status overlays and one-click SVG/PNG export.

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/QRCode.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `value` | `string` | 是 |  |  | Content to encode. Empty content renders a neutral placeholder. |
| `type` | `'svg' \| 'canvas'` |  |  | `'svg'` | Rendered type: svg or canvas |
| `size` | `number` |  |  | `160` | Rendered size in pixels. |
| `bordered` | `boolean` |  |  | `true` | Whether to show border and background. |
| `icon` | `string` |  |  |  | Center icon/logo image URL. |
| `image` | `string` |  |  |  | Center icon/logo image URL alias. |
| `iconSize` | `number` |  |  |  | Center icon size in pixels. |
| `margin` | `number` |  |  | `4` | Quiet-zone width in modules. Keep at least 4 for reliable scanning. |
| `errorCorrectionLevel` | `'L' \| 'M' \| 'Q' \| 'H'` |  |  | `'M'` |  |
| `errorLevel` | `'L' \| 'M' \| 'Q' \| 'H'` |  |  |  |  |
| `boostLevel` | `boolean` |  |  | `true` |  |
| `color` | `string` |  |  | `'var(--svadmin-ink, black)'` | Module color; defaults to the semantic dark ink token. |
| `background` | `string` |  |  | `'var(--color-white, white)'` | Background color; defaults to the crisp light white token. |
| `bgColor` | `string` |  |  |  |  |
| `status` | `QRCodeStatus` |  |  | `'normal'` | Current status of the QR code |
| `statusText` | `string` |  |  |  | Custom status text displayed on overlay |
| `downloadable` | `boolean` |  |  | `false` | Show an inline export/download trigger below or on the QR code card. |
| `downloadFileName` | `string` |  |  | `'qrcode'` | Default file base name (without extension) when downloading SVG or PNG. |
| `downloadLabel` | `string` |  |  |  | Optional accessible label for the download button. |
| `locale` | `string` |  |  |  | Overrides ConfigProvider and i18n for the status copy. |
| `ariaLabel` | `string` |  |  | `'QR code'` |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'QRCode'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'QRCode'>>` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |
| `style` | `string` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onDownload` | `(dataUrl: string, fileName: string) => void` |  | Callback invoked with the generated data URL whenever download runs. |
| `onRefresh` | `() => void` |  | Callback when user clicks the refresh button in expired status (alias) |
| `onrefresh` | `() => void` |  | Callback when user clicks the refresh button in expired status |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `statusRender` | `Snippet<[{ status: QRCodeStatus; locale?: string }]>` |  | Custom status overlay renderer |

### QuarterPicker

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/QuarterPicker.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `value` | `unknown` |  | $bindable | `null` |  |
| `values` | `unknown` |  | $bindable | `[]` |  |

### QueryAiExplainer

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/QueryAiExplainer.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `queryText` | `string` | 是 |  |  | 待解析的原始 SQL / 复杂表达式 |
| `contextName` | `string` |  |  | `'业务数据表'` | 数据表或业务实体名称，如 "订单中心财务流水" |
| `explanation` | `string` |  |  |  | 外部直接传入的已解析业务解释 |
| `loading` | `boolean` |  |  | `false` | 是否正在调用 AI 解释中 |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onexplain` | `((query: string) => Promise<string> \| string)` |  | 点击重新请求 AI 解析回调 |

### QueryBuilder

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/QueryBuilder.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `fields` | `QueryField[]` |  |  | `[]` |  |
| `initialValue` | `QueryGroup` |  |  |  |  |
| `maxDepth` | `number` |  |  | `3` |  |
| `readOnly` | `boolean` |  |  | `false` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `((value: QueryGroup) => void)` |  |  |

### QueryFilter

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/QueryFilter.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `cols` | `1 \| 2 \| 3 \| 4` |  |  | `3` | Number of columns in the grid layout (1 - 4, default: 3) |
| `defaultCollapsed` | `boolean` |  |  | `true` | Initial collapsed state when uncontrolled |
| `collapsed` | `boolean` |  | $bindable |  | Controlled collapsed state |
| `validateTrigger` | `'change' \| 'blur' \| 'submit' \| ReadonlyArray<'change' \| 'blur' \| 'submit'>` |  |  | `'submit'` | Validation trigger timing for QueryFilter fields |
| `searchBtnText` | `string` |  |  |  | Label text for search button (default: '查询') |
| `searchText` | `string` |  |  |  | Search button text alias |
| `resetBtnText` | `string` |  |  |  | Label text for reset button (default: '重置') |
| `resetText` | `string` |  |  |  | Reset button text alias |
| `collapseText` | `string` |  |  |  | Text for collapse button (default: '收起') |
| `expandText` | `string` |  |  |  | Text for expand button (default: '展开') |
| `locale` | `string` |  |  |  | Explicit locale override when using localized QueryFilter labels |
| `loading` | `boolean` |  |  | `false` | Loading state for search action |
| `searchLoading` | `boolean` |  |  | `false` | Search loading state alias |
| `disabled` | `boolean` |  |  |  | Disable all filter fields and actions |
| `size` | `'mini' \| 'small' \| 'default' \| 'large'` |  |  |  | Size tier |
| `initialValues` | `Record<string, unknown>` |  |  | `{}` | Initial values for fields inside QueryFilter |
| `syncToInitialValues` | `boolean` |  |  | `false` | Sync draft values when initialValues changes |
| `syncToUrl` | `SyncToUrlConfig` |  |  | `false` | Sync filter values with URL query parameters (boolean or custom get/set mapper). |
| `syncToUrlAsImportant` | `boolean` |  |  | `false` | Give URL query parameters higher priority than initialValues on mount. |
| `extraUrlParams` | `Record<string, unknown>` |  |  |  | Extra static URL query parameters preserved during URL sync. |
| `formRef` | `((form: ProFormInstance) => void)` |  |  |  | Form ref |
| `showCollapseButton` | `boolean` |  |  | `true` | Whether to show the expand/collapse toggle button (default: true) |
| `showResetButton` | `boolean` |  |  | `true` | Whether to show the reset button (default: true) |
| `layout` | `'horizontal' \| 'vertical' \| 'inline'` |  |  | `'horizontal'` | Label layout mode: horizontal, vertical, or inline (default: 'horizontal') |
| `preserve` | `boolean` |  |  | `true` | Preserve hidden filter DOM/values when collapsed (default: true). |
| `optionRender` | `false \| Snippet` |  |  |  | Optional custom option render snippet, or false to hide default action buttons. |
| `labelWidth` | `number \| string` |  |  |  | Optional label width forwarded by search config. |
| `labelAlign` | `'left' \| 'right'` |  |  |  | Optional label alignment |
| `split` | `boolean` |  |  | `false` | Whether to display dashed divider above trailing action row / between filter rows |
| `actionsLayout` | `'inline' \| 'vertical-split'` |  |  | `'inline'` | Action layout: inline trailing row (default) or vertical-split right column with 1px divider |
| `submitter` | `ProFormSubmitterConfig \| false` |  |  |  | Submitter configuration matching ProForm |
| `defaultColsNumber` | `number` |  |  |  | Explicit number of visible fields before collapsing (overrides cols - 1 calculation). |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'QueryFilter'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'QueryFilter'>>` |  |  |  |  |
| `style` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `oncollapse` | `((collapsed: boolean) => void)` |  | Callback triggered when collapsed state changes |
| `onsubmit` | `((event?: SubmitEvent, values?: Record<string, unknown>) => void)` |  | Callback triggered when search/filter form is submitted |
| `onSearch` | `((event?: SubmitEvent, values?: Record<string, unknown>) => void)` |  | Callback alias for onsubmit |
| `onFinishFailed` | `((info: ProFormFinishFailedInfo) => void)` |  | Callback triggered when validation fails |
| `onreset` | `(() => void)` |  | Callback triggered when reset button is clicked |
| `onReset` | `(() => void)` |  | Callback alias for onreset |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` |  | Content slot containing form filter items |
| `extra` | `Snippet` |  | Custom extra action buttons slot next to search/reset |
| `collapseRender` | `Snippet<[{ collapsed: boolean; toggle: () => void }]>` |  | Custom collapse toggle render snippet. |
| `footerRender` | `Snippet<[{ collapsed: boolean; loading: boolean; toggle: () => void; reset: () => void }]>` |  | Custom footer / action bar render snippet. |

#### 组件级设计令牌（Component Tokens）

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `labelColor` | `--svadmin-form-label-color` | `var(--foreground)` | 表单标签文字色 |
| `labelFontSize` | `--svadmin-form-label-font-size` | `var(--svadmin-text-body)` | 表单标签字号 |

### QuickActionDrawer

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/ActionPalette.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |  |
| `selectedRecords` | `Record<string, unknown>[]` |  |  | `[]` |  |
| `actions` | `PaletteActionItem[]` |  |  | `[ { id: 'assign', label: '批量指派负责人', category: '流转', shortcut: 'A', requiresParam: true, paramPlaceholder: '输入被指派人姓名/工号' }, { id: 'expedite', label: '标记加急处理', category: '操作', shortcut: 'E', description: '提升工单与审批优先级' }, { id: 'verify', label: '核验通过', category: '审核', shortcut: 'V', description: '批量移入已核验状态' }, { id: 'reject', label: '批量驳回', category: '审核', shortcut: 'R', danger: true, requiresParam: true, paramPlaceholder: '填写驳回原因' }, { id: 'tag', label: '添加业务标签', category: '操作', shortcut: 'T', requiresParam: true, paramPlaceholder: '标签名称' }, ]` |  |
| `placeholder` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onExecuteAction` | `((actionId: string, param?: string) => void)` |  |  |
| `onClose` | `(() => void)` |  |  |

### QuickReplyDrawer

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/CannedResponsePicker.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `templates` | `CannedTemplate[]` |  |  | `[]` | 预设话术模版列表 |
| `contextVariables` | `Record<string, string>` |  |  | `{}` | 外部注入的上下文变量，如 { customer_name: '张三', ticket_id: 'TCK-8848' } |
| `compact` | `boolean` |  |  | `false` | 是否紧凑模式 |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onselect` | `((renderedText: string, template: CannedTemplate) => void)` |  | 选定话术后的回填回调 |

### QuotaEnforcementGuard

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/TenantQuotasMatrix.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `tenantName` | `string` |  |  | `'Acme Global Group'` |  |
| `planName` | `string` |  |  | `'Enterprise Pro'` |  |
| `quotas` | `TenantQuotaItem[]` |  |  | `[ { id: 'api_calls', resourceName: '每月 API 调用次数', used: 980000, limit: 1000000, unit: '次', icon: 'api' }, { id: 'cloud_storage', resourceName: '分布式对象存储容量', used: 485, limit: 500, unit: 'GB', icon: 'storage' }, { id: 'team_seats', resourceName: '企业已分配席位', used: 48, limit: 50, unit: '人', icon: 'seats' }, { id: 'gpu_compute', resourceName: 'AI 算力点数消耗', used: 12000, limit: 12000, unit: '点', icon: 'compute' }, ]` |  |
| `title` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onUpgradePlan` | `(() => void)` |  |  |
| `onRequestQuotaIncrease` | `((quota: TenantQuotaItem) => void)` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### QuotaProgressBar

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/QuotaProgressBar.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `label` | `string` | 是 |  |  | Usage metric label (e.g., 'API Requests', 'Storage') |
| `used` | `number` | 是 |  |  | Current used amount |
| `total` | `number` | 是 |  |  | Total allocated quota limit |
| `unit` | `string` |  |  | `''` | Metric unit suffix (e.g. 'GB', 'calls', 'seats') |
| `warningThreshold` | `number` |  |  | `0.8` | Ratio for warning state (0-1). Defaults to 0.8 (80%) |
| `criticalThreshold` | `number` |  |  | `0.95` | Ratio for critical state (0-1). Defaults to 0.95 (95%) |
| `showPercent` | `boolean` |  |  | `true` | Whether to display the percentage badge. Defaults to true |
| `formatter` | `((val: number) => string)` |  |  | `(val) => formatAdminNumber(val, { locale: null })` | Optional custom number formatter |
| `description` | `string` |  |  |  | Optional extra description or action |
| `compact` | `boolean` |  |  | `false` | Compact inline single-line display |
| `class` | `string` |  |  | `''` | Additional CSS classes |

### RadarChart

- 包入口：`@svadmin/charts` · 源码：`packages/charts/src/components/RadarChart.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `indicators` | `Indicator[]` | 是 |  |  |  |
| `series` | `Series[]` | 是 |  |  |  |
| `config` | `ChartConfig` |  |  |  |  |
| `size` | `number` |  |  | `260` |  |
| `levels` | `number` |  |  | `4` |  |
| `max` | `number` |  |  |  |  |
| `showLegend` | `boolean` |  |  | `true` |  |
| `showTooltip` | `boolean` |  |  | `true` |  |
| `showExport` | `boolean` |  |  | `false` |  |
| `exportFilename` | `string` |  |  | `'radar-chart'` |  |
| `loading` | `boolean` |  |  | `false` |  |
| `error` | `string \| boolean \| Error \| null` |  |  | `null` |  |
| `emptyText` | `string` |  |  |  |  |
| `locale` | `string` |  |  |  |  |
| `dir` | `ChartDir` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onretry` | `(() => void)` |  |  |
| `onSelect` | `(payload: { series: string; indicator: string; value: number; index: number }) => void` |  |  |

### RadialBarChart

- 包入口：`@svadmin/charts` · 源码：`packages/charts/src/components/RadialBarChart.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `data` | `RadialBarDatum[]` |  |  | `[]` |  |
| `config` | `ChartConfig` |  |  |  |  |
| `size` | `number` |  |  | `220` |  |
| `locale` | `string` |  |  |  |  |
| `dir` | `ChartDir` |  |  |  |  |
| `showTooltip` | `boolean` |  |  | `true` |  |
| `showLegend` | `boolean` |  |  | `true` |  |
| `showExport` | `boolean` |  |  | `false` |  |
| `showDataTable` | `boolean` |  |  | `false` |  |
| `exportFilename` | `string` |  |  | `'radial-bar-chart'` |  |
| `loading` | `boolean` |  |  | `false` |  |
| `error` | `string \| boolean \| Error \| null` |  |  | `null` |  |
| `empty` | `boolean` |  |  | `false` |  |
| `emptyText` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onretry` | `() => void` |  |  |

### Radio

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/RadioGroup.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `options` | `readonly RadioGroupOption<T>[]` |  |  | `[]` |  |
| `value` | `T \| null` |  | $bindable | `null` |  |
| `name` | `string` |  |  |  |  |
| `legend` | `string` |  |  |  |  |
| `ariaLabel` | `string` |  |  |  |  |
| `direction` | `'horizontal' \| 'vertical'` |  |  | `'vertical'` |  |
| `type` | `'radio' \| 'button' \| 'card'` |  |  | `'radio'` |  |
| `optionType` | `'default' \| 'button' \| 'card'` |  |  |  |  |
| `buttonStyle` | `'solid' \| 'outline'` |  |  | `'outline'` |  |
| `variant` | `'default' \| 'button' \| 'card'` |  |  |  |  |
| `card` | `boolean` |  |  | `false` |  |
| `size` | `'mini' \| 'small' \| 'default' \| 'large'` |  |  |  |  |
| `disabled` | `boolean` |  |  |  |  |
| `required` | `boolean` |  |  | `false` |  |
| `invalid` | `boolean` |  |  | `false` |  |
| `describedby` | `string` |  |  |  |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'Radio'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'Radio'>>` |  |  |  |  |
| `style` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `(value: T) => void` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### RadioGroup

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/RadioGroup.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `options` | `readonly RadioGroupOption<T>[]` |  |  | `[]` |  |
| `value` | `T \| null` |  | $bindable | `null` |  |
| `name` | `string` |  |  |  |  |
| `legend` | `string` |  |  |  |  |
| `ariaLabel` | `string` |  |  |  |  |
| `direction` | `'horizontal' \| 'vertical'` |  |  | `'vertical'` |  |
| `type` | `'radio' \| 'button' \| 'card'` |  |  | `'radio'` |  |
| `optionType` | `'default' \| 'button' \| 'card'` |  |  |  |  |
| `buttonStyle` | `'solid' \| 'outline'` |  |  | `'outline'` |  |
| `variant` | `'default' \| 'button' \| 'card'` |  |  |  |  |
| `card` | `boolean` |  |  | `false` |  |
| `size` | `'mini' \| 'small' \| 'default' \| 'large'` |  |  |  |  |
| `disabled` | `boolean` |  |  |  |  |
| `required` | `boolean` |  |  | `false` |  |
| `invalid` | `boolean` |  |  | `false` |  |
| `describedby` | `string` |  |  |  |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'Radio'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'Radio'>>` |  |  |  |  |
| `style` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `(value: T) => void` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### RadioItem

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/RadioItem.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `value` | `string \| number` |  |  |  |  |
| `checked` | `boolean` |  | $bindable | `false` |  |
| `disabled` | `boolean` |  |  | `false` |  |
| `name` | `string` |  |  |  |  |
| `label` | `string` |  |  |  |  |
| `card` | `boolean` |  |  | `false` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `(checked: boolean, value?: string \| number) => void` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### RangePicker

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/RangePicker.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `value` | `unknown` |  | $bindable | `{ start: null, end: null }` |  |

### RangeSlider

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/RangeSlider.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `value` | `RangeSliderValue` |  | $bindable |  |  |
| `defaultValue` | `RangeSliderValue` |  |  | `{ min: 0, max: 100 }` |  |
| `min` | `number` |  |  | `0` |  |
| `max` | `number` |  |  | `100` |  |
| `step` | `number \| null` |  |  | `1` |  |
| `minName` | `string` |  |  |  |  |
| `maxName` | `string` |  |  |  |  |
| `disabled` | `boolean` |  |  |  |  |
| `invalid` | `boolean` |  |  | `false` |  |
| `describedby` | `string` |  |  |  |  |
| `ariaLabel` | `string` |  |  |  |  |
| `showValue` | `boolean` |  |  | `false` |  |
| `tooltipVisible` | `boolean` |  |  | `undefined` |  |
| `formatTooltip` | `((value: number) => string)` |  |  |  |  |
| `vertical` | `boolean` |  |  | `false` |  |
| `showTicks` | `boolean` |  |  | `false` |  |
| `showInput` | `boolean` |  |  | `false` |  |
| `draggableTrack` | `boolean` |  |  | `false` |  |
| `reverse` | `boolean` |  |  | `false` |  |
| `marks` | `Record<number, string>` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onChange` | `((value: RangeSliderValue) => void)` |  |  |
| `onchange` | `((value: RangeSliderValue) => void)` |  |  |
| `onChangeComplete` | `((value: RangeSliderValue) => void)` |  |  |

#### 组件级设计令牌（Component Tokens）

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `railBg` | `--svadmin-slider-rail-bg` | `var(--svadmin-fill-3, var(--muted))` | 滑动输入条底轨背景色 |
| `trackBg` | `--svadmin-slider-track-bg` | `var(--primary)` | 滑动输入条已选区间色 |
| `thumbSize` | `--svadmin-slider-thumb-size` | `14px` | 滑动输入条滑块尺寸 |
| `thumbBorderColor` | `--svadmin-slider-thumb-border-color` | `var(--primary)` | 滑动输入条滑块边框色 |

### Rate

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/Rate.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `value` | `number` |  | $bindable | `0` |  |
| `defaultValue` | `number` |  |  |  |  |
| `count` | `number` |  |  | `5` |  |
| `character` | `string \| Snippet<[{ index: number; value: number }]> \| Snippet` |  |  |  |  |
| `allowClear` | `boolean` |  |  | `true` |  |
| `allowHalf` | `boolean` |  |  | `false` |  |
| `readonly` | `boolean` |  |  | `false` |  |
| `readOnly` | `boolean` |  |  |  |  |
| `size` | `'mini' \| 'small' \| 'default' \| 'large' \| number` |  |  |  |  |
| `name` | `string` |  |  |  |  |
| `disabled` | `boolean` |  |  |  |  |
| `required` | `boolean` |  |  | `false` |  |
| `invalid` | `boolean` |  |  | `false` |  |
| `describedby` | `string` |  |  |  |  |
| `ariaLabel` | `string` |  |  |  |  |
| `tooltips` | `string[]` |  |  |  | List of tooltips or labels for each star |
| `grading` | `boolean` |  |  | `false` | Dynamic color grading based on rating score |
| `color` | `string \| Record<number, string>` |  |  |  | Custom star color or per-index color map |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'Rate'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'Rate'>>` |  |  |  |  |
| `style` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `((value: number) => void)` |  |  |
| `onChange` | `((value: number) => void)` |  |  |
| `onHoverChange` | `((value: number) => void)` |  |  |

#### 组件级设计令牌（Component Tokens）

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `starColor` | `--svadmin-rate-star-color` | `var(--color-gold-6, var(--warning))` | 评分高亮星标颜色 |
| `starBg` | `--svadmin-rate-star-bg` | `var(--muted-foreground)` | 评分未选中星标颜色 |
| `starSize` | `--svadmin-rate-star-size` | `32px` | 评分默认星标按钮尺寸 |
| `starGap` | `--svadmin-rate-star-gap` | `2px` | 评分星标间距 |

### RateLimitPolicyPanel

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/RateLimitPolicyPanel.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `config` | `Partial<RateLimitPolicyConfig>` |  |  | `{}` |  |
| `title` | `string` |  |  | `'API 限流熔断与自愈治理看板'` |  |
| `subtitle` | `string` |  |  | `'集成令牌桶 QPS 限流算法、熔断器三态健康流转机及降级兜底响应策略'` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onsave` | `(config: RateLimitPolicyConfig) => void \| Promise<void>` |  |  |
| `onresetCircuitBreaker` | `() => void` |  |  |

### RatingField

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/fields/RatingField.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `value` | `number \| string \| null` |  |  |  |  |
| `max` | `number` |  |  | `5` |  |
| `showValue` | `boolean` |  |  | `false` |  |
| `size` | `RatingSize` |  |  | `'default'` |  |
| `nullLabel` | `string` |  |  | `'—'` |  |
| `class` | `string` |  |  | `''` |  |

#### 组件级设计令牌（Component Tokens）

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `starColor` | `--svadmin-rate-star-color` | `var(--color-gold-6, var(--warning))` | 评分高亮星标颜色 |
| `starBg` | `--svadmin-rate-star-bg` | `var(--muted-foreground)` | 评分未选中星标颜色 |
| `starSize` | `--svadmin-rate-star-size` | `32px` | 评分默认星标按钮尺寸 |
| `starGap` | `--svadmin-rate-star-gap` | `2px` | 评分星标间距 |

### RealtimeMonitorView

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/RealtimeMonitorView.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` |  |  |  | Title of the monitor dashboard |
| `description` | `string` |  |  |  | Subtitle or description |
| `liveStatus` | `'live' \| 'buffering' \| 'paused' \| 'offline'` |  |  | `'live'` | Current streaming or service status |
| `metrics` | `MetricCardItem[]` |  |  |  | Server metrics list |
| `streamResolution` | `string` |  |  | `'1080P @ 60 FPS'` | Stream resolution string (e.g. 1080P 60fps) |
| `bitrate` | `string` |  |  | `'6.8 Mbps'` | Bitrate display string (e.g. 6.4 Mbps) |
| `viewersCount` | `number` |  |  | `12480` | Active viewers count |
| `logs` | `Array<{ id: string; time: string; level: 'info' \| 'warn' \| 'error'; message: string }>` |  |  |  | Event logs or audit entries |
| `class` | `string` |  |  | `''` | Additional CSS classes |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onswitchtoggle` | `(key: string, enabled: boolean) => void` |  | Callback when emergency switch is toggled |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `extra` | `Snippet` |  | Custom extra actions in the header |

### RecordAnnotationBox

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/ThreadedCommentDrawer.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |  |
| `recordId` | `string \| number` |  |  |  |  |
| `recordTitle` | `string` |  |  |  |  |
| `comments` | `ThreadedComment[]` |  |  | `[ { id: 'c1', author: '张合规 (Auditor)', content: '请核实该记录附带的发票抬头与税号是否与企业开票资料完全一致。', createdAt: '10 分钟前', isResolved: false, reactions: { '👍': 2 }, replies: [ { id: 'c1-1', author: '李财务 (Finance)', content: '已核验完毕，金税四期电子发票已在线核销通过。', createdAt: '2 分钟前', parentId: 'c1', reactions: { '✅': 1 }, }, ], }, ]` |  |
| `title` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onAddComment` | `((content: string, parentId?: string) => void)` |  |  |
| `onToggleReaction` | `((commentId: string, emoji: string) => void)` |  |  |
| `onToggleResolved` | `((commentId: string, resolved: boolean) => void)` |  |  |
| `onDeleteComment` | `((commentId: string) => void)` |  |  |

### RecordCompareModal

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/RecordCompareModal.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` | Controlled open state |
| `title` | `string` |  |  | `'Record Comparison'` | Display title (default: 'Record Comparison' / '实体记录对比') |
| `description` | `string` |  |  |  | Subtitle or description |
| `records` | `Record<string, unknown>[]` |  |  | `[]` | List of records to compare (2 to 5 records) |
| `fields` | `CompareFieldConfig[]` |  |  |  | Optional custom field definitions. If omitted, automatically inferred from record properties |
| `benchmarkIndex` | `number` |  | $bindable | `0` | Index of baseline/benchmark record (default: 0) |
| `defaultOnlyDiff` | `boolean` |  |  | `false` | Initial filter state: only show rows with differences (default: false) |
| `defaultHideIdentical` | `boolean` |  |  | `false` | Initial filter state: hide identical rows (default: false) |
| `recordIdKey` | `string` |  |  | `'id'` | Record identifier key (default: 'id') |
| `recordTitleKey` | `string` |  |  |  | Record title/name key (default: 'title' \|\| 'name' \|\| 'id') |
| `layout` | `'modal' \| 'drawer'` |  |  | `'modal'` | Presentation mode: 'modal' (center overlay) or 'drawer' (slide from right) (default: 'modal') |
| `allowSync` | `boolean` |  |  | `true` | Allow syncing field value from benchmark to target record (default: true) |
| `class` | `string` |  |  | `''` | Additional CSS classes for modal container |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onclose` | `(() => void)` |  | Callback when user closes the modal |
| `onsync` | `((sourceRecord: Record<string, unknown>, targetRecord: Record<string, unknown>, fieldKey: string) => void)` |  | Callback when user clicks sync button from benchmark to target record |

### RecordDetailDrawer

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/RecordDetailDrawer.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `resourceName` | `string` | 是 |  |  |  |
| `rendering` | `ResourceRendering` |  |  |  |  |
| `open` | `boolean` |  | $bindable | `false` |  |
| `recordId` | `string \| number` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onClose` | `() => void` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `extraSections` | `Snippet` |  |  |

### RefreshButton

- 包入口：`@svadmin/ui/pro` · 源码：`packages/ui/src/components/buttons/RefreshButton.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `resource` | `string` | 是 |  |  |  |
| `label` | `string` |  |  |  |  |
| `hideText` | `boolean` |  |  | `false` |  |
| `class` | `string` |  |  | `''` |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### RegionDistributionMap

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/GeoScatterMap.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` |  |  |  |  |
| `subtitle` | `string` |  |  |  |  |
| `regions` | `GeoRegionData[]` |  |  | `undefined` |  |
| `metricLabel` | `string` |  |  |  |  |
| `selectedRegionId` | `string` |  |  | `undefined` |  |
| `showBubbles` | `boolean` |  |  | `true` |  |
| `geoJson` | `GeoScatterFeatureCollection` |  |  | `undefined` |  |
| `atlas` | `string \| GeoAtlasInput` |  |  | `undefined` |  |
| `atlasFetcher` | `typeof fetch` |  |  | `undefined` |  |
| `projection` | `GeoProjectionType` |  |  | `'equirectangular'` |  |
| `zoomable` | `boolean` |  |  | `true` |  |
| `pannable` | `boolean` |  |  | `true` |  |
| `loading` | `boolean` |  |  | `false` |  |
| `error` | `string \| boolean \| Error \| null` |  |  | `null` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onretry` | `(() => void)` |  |  |
| `onSelectRegion` | `((region: GeoRegionData) => void)` |  |  |

### RegisterPage

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/RegisterPage.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` |  |  | `'Admin'` |  |
| `resultPath` | `string` |  |  | `'/register-result'` |  |
| `showPhone` | `boolean` |  |  | `true` |  |
| `showVerificationCode` | `boolean` |  |  | `true` |  |
| `showAgreement` | `boolean` |  |  | `true` |  |
| `requirePhone` | `boolean` |  |  | `false` |  |
| `requireVerificationCode` | `boolean` |  |  | `false` |  |
| `requireAgreement` | `boolean` |  |  | `false` |  |
| `codeCooldownSeconds` | `number` |  |  | `60` |  |
| `privacyHref` | `string` |  |  |  |  |
| `termsHref` | `string` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onSuccess` | `(identifier?: string) => void` |  |  |
| `onSendCode` | `(target: string) => void \| Promise<void>` |  |  |
| `onLogin` | `() => void` |  |  |

### RegisterResultPage

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/RegisterResultPage.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` |  |  | `'Admin'` |  |
| `email` | `string` |  |  |  |  |
| `heading` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `mailboxUrl` | `string` |  |  |  |  |
| `resendCooldownSeconds` | `number` |  |  | `60` |  |
| `showAside` | `boolean` |  |  | `true` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onResend` | `(email: string) => void \| Promise<void>` |  |  |
| `onOpenMailbox` | `(email: string) => void` |  |  |
| `onBackToLogin` | `() => void` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |

### RelationField

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/fields/RelationField.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `value` | `string \| number \| null` | 是 |  |  |  |
| `resourceName` | `string` |  |  |  |  |
| `displayValue` | `string` |  |  |  |  |

### RelationPicker

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/RelationPicker.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `resource` | `KnownResources` | 是 |  |  |  |
| `value` | `string \| number \| null \| (string \| number)[]` |  |  | `null` |  |
| `optionLabel` | `string` |  |  | `'title'` |  |
| `placeholder` | `string` |  |  |  |  |
| `title` | `string` |  |  |  |  |
| `multiple` | `boolean` |  |  | `false` |  |
| `searchable` | `boolean` |  |  | `true` |  |
| `fetchSize` | `number` |  |  | `20` |  |
| `sorters` | `{ field: string; order: 'asc' \| 'desc' }[]` |  |  | `[]` |  |
| `filters` | `Filter[]` |  |  | `[]` |  |
| `disabled` | `boolean` |  |  | `false` |  |
| `allowClear` | `boolean` |  |  | `true` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `(value: string \| number \| null \| (string \| number)[]) => void` |  |  |

### ReportPrintLayout

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/PrintableReportLayout.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` | 是 |  |  |  |
| `subtitle` | `string` |  |  |  |  |
| `reportNo` | `string` |  |  |  |  |
| `companyName` | `string` |  |  |  |  |
| `paperSize` | `('a4' \| 'a5' \| 'letter')` |  |  | `'a4'` |  |
| `orientation` | `('portrait' \| 'landscape')` |  |  | `'portrait'` |  |
| `watermarkText` | `string` |  |  |  |  |
| `showPageNumbers` | `boolean` |  |  | `true` |  |
| `showStampArea` | `boolean` |  |  | `true` |  |
| `stampText` | `string` |  |  |  |  |
| `metadata` | `ReportMetadataItem[]` |  |  | `[]` |  |
| `signatures` | `ReportSignatureItem[]` |  |  | `[]` |  |
| `class` | `string` |  |  | `''` |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |
| `header` | `Snippet` |  |  |
| `footer` | `Snippet` |  |  |
| `children` | `Snippet` |  |  |

### ResizableGrid

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/ResizableGrid.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `items` | `GridItem[]` |  | $bindable | `[]` |  |
| `cols` | `number` |  |  | `12` | Number of columns in the grid. |
| `rowHeight` | `number` |  |  | `80` | Height of a single row in pixels. |
| `gap` | `number` |  |  | `12` | Gap between cells in pixels. |
| `minW` | `number` |  |  | `1` |  |
| `minH` | `number` |  |  | `1` |  |
| `editable` | `boolean` |  |  | `true` | Enables move/resize handles. |
| `ariaLabel` | `string` |  |  | `'Grid layout'` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `(items: GridItem[]) => void` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `item` | `Snippet<[GridItem]>` |  | Renders each cell's content. Falls back to 'children'. |
| `children` | `Snippet` |  |  |

### ResizableSplitter

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/ResizableSplitter.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `direction` | `'horizontal' \| 'vertical'` |  |  | `'horizontal'` |  |
| `initialSizes` | `[number, number]` |  |  | `[50, 50]` |  |
| `minSizes` | `[number, number]` |  |  | `[15, 15]` |  |
| `maxSizes` | `[number, number]` |  |  | `[85, 85]` |  |
| `storageKey` | `string` |  |  |  |  |
| `collapsible` | `boolean` |  |  | `true` |  |
| `gutterSize` | `number` |  |  | `8` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onResize` | `(sizes: [number, number]) => void` |  |  |
| `onCollapse` | `(collapsedPane: 'first' \| 'second' \| null) => void` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `firstPane` | `Snippet` |  |  |
| `secondPane` | `Snippet` |  |  |

### ResizeBox

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/ResizeBox.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `width` | `number` |  | $bindable |  |  |
| `height` | `number` |  | $bindable |  |  |
| `minWidth` | `number` |  |  |  |  |
| `minHeight` | `number` |  |  |  |  |
| `maxWidth` | `number` |  |  |  |  |
| `maxHeight` | `number` |  |  |  |  |
| `min` | `number \| [number, number]` |  |  |  |  |
| `max` | `number \| [number, number]` |  |  |  |  |
| `direction` | `'both' \| 'horizontal' \| 'vertical'` |  |  | `'both'` |  |
| `directions` | `Array<'left' \| 'right' \| 'top' \| 'bottom'>` |  |  |  |  |
| `disabled` | `boolean` |  |  | `false` |  |
| `label` | `string` |  |  | `'Resize panel'` |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'ResizeBox'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'ResizeBox'>>` |  |  |  |  |
| `style` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onMovingStart` | `() => void` |  |  |
| `onMoving` | `(size: { width: number; height: number }) => void` |  |  |
| `onMovingEnd` | `() => void` |  |  |
| `onResizeObserved` | `(size: { width: number; height: number }) => void` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `resizeIcons` | `Snippet<[{ direction: 'left' \| 'right' \| 'top' \| 'bottom' \| 'corner' }]>` |  |  |
| `resizeTriggers` | `Snippet<[{ direction: 'left' \| 'right' \| 'top' \| 'bottom' \| 'corner' }]>` |  |  |
| `children` | `Snippet` |  |  |

### ResourceAccessGuard

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/ResourceAccessGuard.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `resourceName` | `string` | 是 |  |  |  |
| `action` | `Action` | 是 |  |  |  |
| `id` | `string \| number` |  |  |  |  |
| `requireSourceRead` | `boolean` |  |  | `false` |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` | 是 |  |

### ResourceCapacityPredictor

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/SystemCapacityForecastCard.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `resourceName` | `string` |  |  |  |  |
| `currentUsage` | `number` |  |  | `920` |  |
| `hardLimit` | `number` |  |  | `1000` |  |
| `unit` | `string` |  |  | `'GB'` |  |
| `historicalPoints` | `CapacityMetricPoint[]` |  |  | `defaultStarterPoints` |  |
| `estimatedDaysRemaining` | `number` |  |  | `14` |  |
| `growthRateDaily` | `number` |  |  | `1.8` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onrequestupgrade` | `(() => void)` |  |  |

### ResourceInferencer

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/ResourceInferencer.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `resourceName` | `string` | 是 |  |  |  |
| `class` | `string` |  |  | `''` |  |

### ResourceOperationsPage

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/ResourceOperationsPage.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `resourceName` | `string` | 是 |  |  |  |
| `rendering` | `ResourceRendering` |  |  |  |  |
| `eyebrow` | `string` | 是 |  |  |  |
| `title` | `string` | 是 |  |  |  |
| `description` | `string` | 是 |  |  |  |
| `actionLabel` | `string` | 是 |  |  |  |
| `icon` | `Component<{ class?: string }>` |  |  |  |  |
| `metrics` | `SummaryMetric[]` |  |  | `[]` |  |
| `lanes` | `StatusLane[]` |  |  | `[]` |  |
| `highlights` | `HighlightItem[]` |  |  | `[]` |  |
| `tableLabel` | `string` |  |  | `'Records'` |  |
| `tableDescription` | `string` |  |  |  |  |
| `emptyLanesText` | `string` |  |  | `'No grouped records yet.'` |  |
| `highlightsLabel` | `string` |  |  | `'Focus queue'` |  |
| `workspaceStyle` | `WorkspaceStyle` |  |  | `'operations'` |  |
| `tableProps` | `Omit<ComponentProps<typeof AutoTable>, 'resourceName'>` |  |  | `{}` |  |

### ResourceOverview

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/ResourceOverview.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` |  |  |  |  |

### ResponsiveOverflowTagsPopover

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/ResponsiveOverflowTagsPopover.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `items` | `readonly OverflowTagEntry<TKey>[]` | 是 |  |  |  |
| `disabled` | `boolean` |  |  | `false` |  |
| `badgeClass` | `string` |  |  | `''` |  |
| `badgeStyle` | `string` |  |  |  |  |
| `removeAriaLabel` | `(label: string) => string` |  |  | `(label) => 'Remove ${label}'` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onRemove` | `(rawValue: TKey, event: MouseEvent) => void` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### Result

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/Result.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `status` | `ResultStatus` |  |  | `"info"` |  |
| `title` | `string \| Snippet` |  |  |  |  |
| `subtitle` | `string \| Snippet` |  |  |  |  |
| `subTitle` | `string \| Snippet` |  |  |  |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<"Result">>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<"Result">>` |  |  |  |  |
| `style` | `string` |  |  |  |  |
| `class` | `string` |  |  | `""` |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `icon` | `Snippet` |  |  |
| `extra` | `Snippet` |  |  |
| `children` | `Snippet` |  |  |

### ResultPage

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/ResultPage.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `status` | `ResultStatus` |  |  | `'success'` | 业务结果或异常状态类型，默认 'success' |
| `title` | `string` | 是 |  |  | 大号主标题，如 "订单提交成功" 或 "无权访问此页面" |
| `description` | `string` |  |  |  | 详细描述说明或提示信息 |
| `primaryActionText` | `string` |  |  |  | 主要操作按钮文案（如 "返回工作台"、"重新提交"） |
| `secondaryActionText` | `string` |  |  |  | 次要操作按钮文案（如 "查看详情"、"返回上一页"） |
| `layout` | `'page' \| 'card'` |  |  | `'card'` | 布局形态：'page'（页面级全宽居中）或 'card'（卡片容器内嵌），默认 'card' |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onPrimaryAction` | `(() => void)` |  | 主要操作按钮点击回调 |
| `onSecondaryAction` | `(() => void)` |  | 次要操作按钮点击回调 |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  | 自定义操作按钮区域插槽 |
| `children` | `Snippet` |  | 关联业务信息或补充详情插槽（如订单明细卡片、审批人流水等） |

### ResultTemplate

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/templates/ResultTemplate.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `status` | `ResultStatus` | 是 |  |  |  |
| `title` | `string` | 是 |  |  |  |
| `subtitle` | `string` |  |  |  |  |
| `detailItems` | `DescriptionItem[]` |  |  |  |  |
| `failureReasons` | `Array<ResultFailureReason \| string>` |  |  |  |  |
| `failureReasonsTitle` | `string` |  |  |  |  |
| `primaryAction` | `{ label: string; onclick: () => void }` |  |  |  |  |
| `secondaryAction` | `{ label: string; onclick: () => void }` |  |  |  |  |
| `pageId` | `string` |  |  | `'result'` |  |
| `class` | `string` |  |  | `''` |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |
| `details` | `Snippet` |  |  |

### RetryTaskButton

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/RetryTaskButton.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `taskId` | `string` | 是 |  |  |  |
| `taskProvider` | `import('@svadmin/core').TaskProvider` |  |  |  |  |
| `disabled` | `boolean` |  |  | `false` |  |
| `variant` | `import('./ui/button/index.js').ButtonVariant` |  |  | `'outline'` |  |
| `size` | `import('./ui/button/index.js').ButtonSize` |  |  | `'sm'` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onSuccess` | `() => void` |  |  |
| `onError` | `(error: unknown) => void` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `import('svelte').Snippet` |  |  |

### Ribbon

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/Ribbon.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `text` | `string \| Snippet` |  |  |  | Text or content snippet displayed in the ribbon |
| `color` | `'primary' \| 'success' \| 'warning' \| 'destructive' \| 'info' \| 'purple' \| 'pink' \| string` |  |  | `'primary'` | Preset color theme or custom CSS color string |
| `placement` | `RibbonPlacement` |  |  | `'end'` | Placement position of ribbon on container |
| `class` | `string` |  |  | `''` | Additional CSS classes for root container |
| `ribbonClass` | `string` |  |  | `''` | Additional CSS classes for ribbon badge |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` |  | Wrapped child element or card |

### RichSelect

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/RichSelect.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `id` | `string` |  |  |  |  |
| `value` | `RichSelectValue` |  | $bindable |  |  |
| `defaultValue` | `RichSelectValue` |  |  |  |  |
| `options` | `readonly SelectOptionInput[]` |  |  |  |  |
| `fallbackLabels` | `Readonly<Record<string, string>>` |  |  |  | Cross-page fallback label map for selected values whose options are not in the current page. |
| `resolveMissingLabels` | `((missingValues: readonly string[]) => Promise<Readonly<Record<string, string>>> \| Readonly<Record<string, string>>)` |  |  |  | Resolve human-readable labels for selected values missing from the current option page. |
| `fieldNames` | `SelectFieldNames` |  |  |  |  |
| `mode` | `RichSelectMode` |  |  |  |  |
| `multiple` | `boolean` |  |  |  |  |
| `maxCount` | `number` |  |  |  |  |
| `maxTagCount` | `number \| 'responsive'` |  |  |  |  |
| `maxTagPlaceholder` | `((omittedValues: SelectOptionItem[]) => string)` |  |  |  |  |
| `tokenSeparators` | `string[]` |  |  |  |  |
| `splitOnPaste` | `boolean` |  |  |  | 多选或配置 'tokenSeparators' 时，粘贴多行/分隔符文本自动拆分为批量选中项（默认 'true'） |
| `dragToSort` | `boolean` |  |  |  | 多选模式下允许拖拽已选标签调整顺序（默认 'false'）。 |
| `saveOnBlur` | `boolean` |  |  |  | 搜索或创建模式下输入框失焦时自动将非空输入固化为标签或匹配项（默认 'false'）。 |
| `labelInValue` | `boolean` |  |  |  |  |
| `optionLabelProp` | `string` |  |  |  |  |
| `popupMatchSelectWidth` | `boolean \| number` |  |  |  |  |
| `showArrow` | `boolean` |  |  |  |  |
| `virtual` | `boolean` |  |  |  |  |
| `virtualList` | `boolean` |  |  |  |  |
| `virtualItemHeight` | `number` |  |  |  |  |
| `itemHeight` | `number` |  |  |  |  |
| `allowCreate` | `boolean` |  |  |  |  |
| `showSearch` | `boolean` |  |  |  |  |
| `optionFilterProp` | `string` |  |  |  |  |
| `filterOption` | `boolean \| ((query: string, option: SelectOptionItem) => boolean)` |  |  |  |  |
| `allowClear` | `boolean` |  |  |  |  |
| `loading` | `boolean` |  |  |  |  |
| `hasMore` | `boolean` |  |  |  |  |
| `loadingMore` | `boolean` |  |  |  |  |
| `loadMoreThreshold` | `number` |  |  |  |  |
| `disabled` | `boolean` |  |  |  |  |
| `size` | `RichSelectSize` |  |  |  |  |
| `variant` | `ControlVariant` |  |  |  |  |
| `status` | `RichSelectStatus` |  |  |  |  |
| `invalid` | `boolean` |  |  |  |  |
| `placeholder` | `string` |  |  |  |  |
| `emptyText` | `string` |  |  |  |  |
| `notFoundContent` | `string` |  |  |  |  |
| `ariaLabel` | `string` |  |  |  |  |
| `open` | `boolean` |  | $bindable | `undefined` |  |
| `defaultOpen` | `boolean` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'Select'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'Select'>>` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onLoadMore` | `(() => void)` |  |  |
| `onchange` | `((value: RichSelectValue) => void)` |  |  |
| `onChange` | `((value: RichSelectValue) => void)` |  |  |
| `onsearch` | `((query: string) => void)` |  |  |
| `onSearch` | `((query: string) => void)` |  |  |
| `onclear` | `(() => void)` |  |  |
| `onCreate` | `((value: string) => void)` |  |  |
| `onBatchPaste` | `((result: { matchedValues: (string \| number)[]; addedValues: string[]; unmatchedTokens: string[] }) => void)` |  |  |
| `onDropdownVisibleChange` | `((open: boolean) => void)` |  |  |
| `onOpenChange` | `((open: boolean) => void)` |  |  |
| `onPopupScroll` | `((event: Event) => void)` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `prefix` | `Snippet` |  |  |
| `suffixIcon` | `Snippet` |  |  |
| `header` | `Snippet` |  |  |
| `footer` | `Snippet` |  |  |
| `dropdownRender` | `Snippet<[Snippet]>` |  |  |
| `renderOption` | `Snippet<[SelectOptionItem, boolean]>` |  |  |
| `renderTag` | `Snippet<[{ value: string \| number; label: string; closable: boolean; onClose: () => void }]>` |  |  |

#### 组件级设计令牌（Component Tokens）

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `bg` | `--svadmin-select-bg` | `var(--svadmin-fill-2, var(--muted))` | 选择器默认底色 |
| `hoverBg` | `--svadmin-select-hover-bg` | `var(--svadmin-fill-3, var(--border))` | 选择器悬停底色 |
| `radius` | `--svadmin-select-radius` | `var(--border-radius-small, 2px)` | 选择器圆角 |
| `optionHeight` | `--svadmin-select-option-height` | `2.25rem` | 下拉选项行高 |
| `optionHoverBg` | `--svadmin-select-option-hover-bg` | `var(--muted)` | 下拉选项悬停底色 |
| `optionSelectedBg` | `--svadmin-select-option-selected-bg` | `var(--accent)` | 下拉选项选中底色 |

### RichTextField

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/fields/RichTextField.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `value` | `string \| null` | 是 |  |  |  |
| `maxLength` | `number` |  |  | `200` |  |

### RingProgress

- 包入口：`@svadmin/charts` · 源码：`packages/charts/src/components/RingProgress.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `percent` | `number` |  |  | `0.65` |  |
| `size` | `number` |  |  | `48` |  |
| `color` | `string` |  |  | `'var(--primary)'` |  |
| `strokeWidth` | `number` |  |  | `2.5` |  |
| `loading` | `boolean` |  |  | `false` |  |
| `error` | `string \| boolean \| Error \| null` |  |  | `null` |  |
| `empty` | `boolean` |  |  | `false` |  |
| `emptyText` | `string` |  |  |  |  |
| `locale` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onretry` | `(() => void)` |  |  |

### RolePermissionComparator

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/RolePermissionComparator.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `roleId` | `string` |  |  | `'finance_auditor'` |  |
| `roleName` | `string` |  |  | `'财务审核专员'` |  |
| `changes` | `ResourcePermissionDiff[]` |  |  | `[ { resource: 'financial_ledger', resourceLabel: '财务账目明细', action: 'export', previousAllowed: false, currentAllowed: true, isHighRisk: true }, { resource: 'financial_ledger', resourceLabel: '财务账目明细', action: 'delete', previousAllowed: false, currentAllowed: true, isHighRisk: true }, { resource: 'customer_contact', resourceLabel: '客户联系方式', action: 'read', previousAllowed: true, currentAllowed: true }, { resource: 'customer_contact', resourceLabel: '客户联系方式', action: 'update', previousAllowed: false, currentAllowed: true }, ]` |  |
| `title` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onConfirmChanges` | `((payload: PermissionChangeAuditPayload) => void \| Promise<void>)` |  |  |

### RolePermissionSandbox

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/PermissionSimulator.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `users` | `SimulationTargetUser[]` |  |  | `[ { id: 'usr-fin-01', name: '李思远 (财务主管)', department: '财务结算中心', level: 'M2', securityClearance: 'L3', roles: ['财务经理', '资金调度员'], simulatedIp: '192.168.10.42 (内网专用专线)', isWorkingHours: true, }, { id: 'usr-dev-02', name: '王小磊 (初级开发工程师)', department: '技术工程部', level: 'P5', securityClearance: 'L1', roles: ['研发人员'], simulatedIp: '10.8.0.55 (本地测试网段)', isWorkingHours: true, }, { id: 'usr-sec-03', name: '赵宏 (合规安全总监)', department: '信息安全合规处', level: 'D1', securityClearance: 'L4', roles: ['合规审计员', '安全网关主管'], simulatedIp: '192.168.1.1 (机房管理骨干网)', isWorkingHours: false, }, ]` |  |
| `selectedUserId` | `string` |  | $bindable | `'usr-fin-01'` |  |
| `title` | `string` |  |  | `'角色与多维属性权限模拟沙箱 (Permission Simulator)'` |  |
| `description` | `string` |  |  | `'无需换号登录，直接以指定员工身份模拟其可访问菜单、高危动作裁决与行级数据范围'` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onSimulate` | `((user: SimulationTargetUser) => void)` |  |  |

### RoleSwitcher

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/RoleSwitcher.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `roles` | `RoleItem[]` |  |  | `[ { key: 'super_admin', label: '超级管理员', description: '系统最高权限，具备所有模块的写操作、系统审计与多租户管理权限', permissions: ['system:write', 'user:admin', 'audit:export', 'tenant:full'], tenant: '全平台 (Root)', badge: '全量', }, { key: 'operator', label: '运营专家', description: '负责业务数据运营、活动流转与内容审核，不可修改核心系统配置', permissions: ['order:read', 'order:audit', 'marketing:write', 'content:publish'], tenant: '华东大区运营中心', }, { key: 'developer', label: '研发技术专员', description: '拥有 API 网关配置、自动化脚本调试与系统监控诊断权限', permissions: ['gateway:config', 'monitor:read', 'devtools:debug'], tenant: '技术工程部', }, { key: 'auditor', label: '合规审计员', description: '仅具备全局只读与全量不可篡改审计日志导出检索权限', permissions: ['audit:read', 'audit:export', 'log:immutable'], tenant: '风险与合规法务组', badge: '只读', }, { key: 'guest', label: '访客体验角色', description: '仅用于公共视图预览，受限于最低数据展示策略', permissions: ['public:view'], tenant: '演示沙盒环境', disabled: false, }, ]` | List of available mock roles |
| `activeRole` | `string` |  |  | `'super_admin'` | Currently active role key |
| `title` | `string` |  |  | `'角色与权限模拟器'` | Title shown in the role switcher drawer/popover |
| `triggerText` | `string` |  |  |  | Trigger button label override |
| `compact` | `boolean` |  |  | `false` | Compact mode (icon or minimal badge only) |
| `class` | `string` |  |  | `''` | Additional CSS classes |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onroleswitch` | `(role: RoleItem) => void` |  | Callback when a role is selected |
| `onreset` | `() => void` |  | Callback when reset to standard role |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `extra` | `Snippet` |  | Custom extra action in footer |

### RoseChart

- 包入口：`@svadmin/charts` · 源码：`packages/charts/src/components/RoseChart.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `data` | `Slice[]` |  |  | `[]` |  |
| `config` | `ChartConfig` |  |  |  |  |
| `size` | `number` |  |  | `220` |  |
| `innerRadius` | `number` |  |  | `24` |  |
| `showLegend` | `boolean` |  |  | `true` |  |
| `showTooltip` | `boolean` |  |  | `true` |  |
| `showExport` | `boolean` |  |  | `false` |  |
| `exportFilename` | `string` |  |  | `'rose-chart'` |  |
| `loading` | `boolean` |  |  | `false` |  |
| `error` | `string \| boolean \| Error \| null` |  |  | `null` |  |
| `emptyText` | `string` |  |  |  |  |
| `locale` | `string` |  |  |  |  |
| `dir` | `ChartDir` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onretry` | `(() => void)` |  |  |
| `onSelect` | `(slice: Slice, index: number) => void` |  |  |

### RouteAccessGuard

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/RouteAccessGuard.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `resource` | `string` |  |  |  |  |
| `action` | `Action` |  |  | `'list'` |  |
| `id` | `string \| number` |  |  |  |  |
| `access` | `string \| readonly string[]` |  |  |  |  |
| `accessAll` | `readonly string[]` |  |  |  |  |
| `accessAny` | `readonly string[]` |  |  |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` | 是 |  |

### Row

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/Row.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `gutter` | `GutterInput \| [GutterInput, GutterInput]` |  |  | `'md'` |  |
| `align` | `'start' \| 'center' \| 'end' \| 'stretch' \| 'top' \| 'middle' \| 'bottom'` |  |  | `'stretch'` |  |
| `justify` | `'start' \| 'center' \| 'end' \| 'between' \| 'around' \| 'space-between' \| 'space-around'` |  |  | `'start'` |  |
| `wrap` | `boolean` |  |  | `true` |  |
| `class` | `string` |  |  | `''` |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### RowActions

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/RowActions.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `actions` | `RowActionItem[]` |  |  | `[]` |  |
| `maxVisible` | `number` |  |  | `2` |  |
| `moreLabel` | `string` |  |  |  |  |
| `ref` | `unknown` |  | $bindable | `null` |  |
| `class` | `unknown` |  |  |  |  |
| `onkeydown` | `unknown` |  |  |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |
| `moreContent` | `Snippet` |  |  |

### RowLevelSecurityEditor

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/DataScopeRuleEditor.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `roleName` | `string` |  |  | `'华东大区销售经理'` |  |
| `resources` | `Array<{ key: string; label: string }>` |  |  | `[ { key: 'orders', label: '财务与交易订单' }, { key: 'customers', label: '客户资产档案' }, { key: 'contracts', label: '商务合同管理' }, ]` |  |
| `initialRules` | `DataScopeRule[]` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `((rules: DataScopeRule[]) => void)` |  |  |

### RuleExpressionBuilder

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/RuleExpressionBuilder.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `fields` | `RuleFieldOption[]` |  |  | `[ { key: 'order.amount', label: '订单金额', type: 'number' }, { key: 'user.level', label: '会员等级', type: 'string' }, { key: 'user.riskScore', label: '风险评分', type: 'number' }, { key: 'order.status', label: '订单状态', type: 'string' }, ]` |  |
| `rootGroup` | `RuleGroupNode` |  |  | `{ id: 'root', type: 'group', combinator: 'and', not: false, children: [ { id: 'r1', type: 'leaf', field: 'order.amount', operator: 'gt', value: '5000' }, { id: 'r2', type: 'leaf', field: 'user.level', operator: 'in', value: 'VIP, SVIP' }, ], }` |  |
| `title` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onChange` | `((root: RuleGroupNode, naturalText: string) => void)` |  |  |

### SafeDeleteConfirm

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/SafeDeleteConfirm.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |  |
| `targetName` | `string` | 是 |  |  |  |
| `title` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `impactList` | `ImpactItem[]` |  |  | `[]` |  |
| `preventPaste` | `boolean` |  |  | `true` |  |
| `countdown` | `number` |  |  | `3` |  |
| `confirmText` | `string` |  |  |  |  |
| `cancelText` | `string` |  |  |  |  |
| `loading` | `boolean` |  |  | `false` |  |
| `danger` | `boolean` |  |  | `true` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onconfirm` | `(() => void \| Promise<void>)` |  |  |
| `oncancel` | `(() => void)` |  |  |

### SankeyChart

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/SankeyChart.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `nodes` | `SankeyNode[]` |  |  | `[]` |  |
| `links` | `SankeyLink[]` |  |  | `[]` |  |
| `title` | `string` |  |  |  |  |
| `height` | `number` |  |  | `300` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onSelectNode` | `((node: SankeyNode) => void)` |  |  |

### SaveButton

- 包入口：`@svadmin/ui/pro` · 源码：`packages/ui/src/components/buttons/SaveButton.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `loading` | `boolean` |  |  | `false` |  |
| `label` | `string` |  |  |  |  |
| `hideText` | `boolean` |  |  | `false` |  |
| `type` | `'submit' \| 'button'` |  |  | `'submit'` |  |
| `class` | `string` |  |  | `''` |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### SavedViewsMenu

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/SavedViewsMenu.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `savedViews` | `SavedViewsController` | 是 |  |  | 由 createSavedListViews 创建；菜单只负责交互，查询与持久化仍由宿主控制。 |
| `disabled` | `boolean` |  |  | `false` |  |
| `class` | `string` |  |  | `''` |  |

### ScatterChart

- 包入口：`@svadmin/charts` · 源码：`packages/charts/src/components/ScatterChart.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `data` | `ScatterPoint[]` |  |  | `[]` |  |
| `config` | `ChartConfig` |  |  |  |  |
| `height` | `number` |  |  | `220` |  |
| `pointRadius` | `number` |  |  | `4` |  |
| `xLabel` | `string` |  |  |  |  |
| `yLabel` | `string` |  |  |  |  |
| `xAxisType` | `XAxisType` |  |  | `'value'` |  |
| `yScaleType` | `YScaleType` |  |  | `'linear'` |  |
| `includeZero` | `boolean` |  |  | `true` |  |
| `xDomain` | `readonly [number, number]` |  |  |  |  |
| `yDomain` | `readonly [number, number]` |  |  |  |  |
| `labelRotation` | `LabelRotationOption` |  |  |  |  |
| `brush` | `boolean` |  |  | `false` |  |
| `brushMode` | `'zoom' \| 'select'` |  |  | `'zoom'` |  |
| `decimateThreshold` | `number` |  |  | `CANVAS_FAST_PATH_THRESHOLD` |  |
| `locale` | `string` |  |  |  |  |
| `dir` | `ChartDir` |  |  |  |  |
| `showTooltip` | `boolean` |  |  | `true` |  |
| `showLegend` | `boolean` |  |  | `true` |  |
| `showExport` | `boolean` |  |  | `false` |  |
| `showDataTable` | `boolean` |  |  | `false` |  |
| `exportFilename` | `string` |  |  | `'scatter-chart'` |  |
| `loading` | `boolean` |  |  | `false` |  |
| `error` | `string \| boolean \| Error \| null` |  |  | `null` |  |
| `emptyText` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onBrushSelect` | `(points: ScatterPoint[]) => void` |  |  |
| `onretry` | `() => void` |  |  |
| `onSelect` | `(point: ScatterPoint, index: number) => void` |  |  |

### ScheduledJobManager

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/ScheduledJobManager.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `jobs` | `ScheduledJobItem[]` |  |  | `[ { id: 'job-settle', name: '夜间财务自动化对账清算', cron: '0 2 * * *', nextRunText: '04:12:30 后触发', lastRunText: '今日 02:00 (成功)', status: 'active', durationMs: 1420 }, { id: 'job-backup', name: '全量分布式冷备份快照', cron: '0 4 * * 0', nextRunText: '3天后触发', lastRunText: '上周日 04:00 (成功)', status: 'active', durationMs: 84000 }, { id: 'job-es-sync', name: '搜索引擎全量增量索引同步', cron: '*/30 * * * *', nextRunText: '12分钟后触发', lastRunText: '18分钟前 (成功)', status: 'active', durationMs: 380 }, { id: 'job-report', name: '周报分析预聚合计算', cron: '0 8 * * 1', nextRunText: '暂停中', lastRunText: '前天 08:00 (失败)', status: 'paused' }, ]` |  |
| `title` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onTriggerJob` | `((job: ScheduledJobItem) => void \| Promise<void>)` |  |  |
| `onToggleJobStatus` | `((job: ScheduledJobItem, newStatus: ScheduledJobStatus) => void)` |  |  |
| `onViewLogs` | `((job: ScheduledJobItem) => void)` |  |  |

### SchemaQuickFields

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/SchemaQuickFields.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `fields` | `unknown` |  |  |  |  |
| `schema` | `unknown` |  |  |  |  |
| `values` | `Record<string, unknown>` | 是 |  |  |  |
| `disabled` | `boolean` |  |  | `false` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `(key: string, value: unknown) => void` | 是 |  |

### SchemaVisualModeler

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/SchemaVisualModeler.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `resourceName` | `string` |  |  | `'Customer'` |  |
| `initialFields` | `SchemaFieldModel[]` |  |  | `[ { key: 'id', label: 'ID', type: 'number', required: true, filterable: true, sortable: true }, { key: 'name', label: 'Name', type: 'text', required: true, filterable: true, sortable: true }, { key: 'email', label: 'Email', type: 'text', required: false, filterable: true, sortable: false }, ]` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onSaveSchema` | `((resourceName: string, fields: SchemaFieldModel[]) => void)` |  |  |

### ScreenAntiLeakGuard

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/ScreenAntiLeakGuard.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `text` | `string` |  |  | `'机密数据 · 严禁拍照'` |  |
| `subtext` | `string` |  |  | `'保密审计中 · 泄漏追责'` |  |
| `rotate` | `number` |  |  | `-22` |  |
| `opacity` | `number` |  |  | `0.08` |  |
| `active` | `boolean` |  |  | `true` |  |
| `autoHeal` | `boolean` |  |  | `true` |  |
| `class` | `string` |  |  | `''` |  |

### ScreenLock

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/LockScreen.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `locked` | `boolean` |  | $bindable | `false` |  |
| `user` | `LockScreenUser` |  |  | `{ name: 'Admin', role: 'Administrator' }` |  |
| `idleTimeout` | `number` |  |  | `0` |  |
| `showTrigger` | `boolean` |  |  | `false` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onUnlock` | `(password: string) => Promise<boolean> \| boolean` |  |  |
| `onLock` | `() => void` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### ScrollableTable

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/ScrollableTable.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `class` | `string` |  |  | `''` |  |
| `scrollMode` | `ScrollMode` |  |  | `'page'` | 'contained' limits vertical height and keeps the table header visible. |
| `scrollbarPlacement` | `ScrollbarPlacement` |  |  | `'bottom'` | Place the mirrored horizontal scrollbar above or below the viewport. |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` | 是 |  |

### SearchListTemplate

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/templates/SearchListTemplate.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` | 是 |  |  |  |
| `description` | `string` |  |  |  |  |
| `mode` | `SearchListMode` |  | $bindable | `'articles'` |  |
| `showModeTabs` | `boolean` |  |  | `false` |  |
| `tagOptions` | `readonly TagSelectOption[]` |  |  |  |  |
| `selectedTags` | `string[]` |  | $bindable | `[]` |  |
| `tagLabel` | `string` |  |  |  |  |
| `searchQuery` | `string` |  | $bindable | `''` |  |
| `searchPlaceholder` | `string` |  |  |  |  |
| `listItems` | `ListItem[]` |  |  |  |  |
| `articles` | `ListItem[]` |  |  | `[]` |  |
| `projects` | `ProjectSummary[]` |  |  | `[]` |  |
| `applications` | `SearchListApplicationItem[]` |  |  | `[]` |  |
| `request` | `((params: SearchListRequestParams) => Promise<SearchListRequestResult>)` |  |  |  |  |
| `params` | `Record<string, unknown>` |  |  |  |  |
| `pagination` | `{ current?: number; pageSize?: number; total?: number } \| false` |  |  |  |  |
| `pageId` | `string` |  |  | `'search-list'` |  |
| `width` | `'narrow' \| 'default' \| 'wide'` |  |  | `'wide'` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onParamsChange` | `((params: SearchListRequestParams) => void)` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |
| `filters` | `Snippet` |  |  |
| `tabs` | `Snippet` |  |  |
| `items` | `Snippet` |  |  |
| `footer` | `Snippet` |  |  |

### SearchTableTemplate

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/templates/SearchTableTemplate.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` | 是 |  |  |  |
| `description` | `string` |  |  |  |  |
| `kpis` | `Array<{ label: string; value: string \| number; detail?: string; trend?: string; trendTone?: MetricTrendTone }>` |  |  |  |  |
| `columns` | `SearchTableColumn[]` |  |  |  |  |
| `rows` | `Array<Record<string, unknown>>` |  |  | `[]` |  |
| `filterItems` | `LightFilterItem[]` |  |  |  |  |
| `filterValues` | `Record<string, unknown>` |  | $bindable | `{}` |  |
| `filterMode` | `'query' \| 'light'` |  |  | `'query'` |  |
| `actionsLayout` | `'inline' \| 'vertical-split'` |  |  | `'inline'` |  |
| `showToolbarOptions` | `boolean` |  |  | `true` |  |
| `resourceName` | `string` |  |  |  |  |
| `rendering` | `ResourceRendering` |  |  |  |  |
| `useAutoTable` | `boolean` |  |  | `false` |  |
| `selectable` | `boolean` |  |  | `false` |  |
| `selectedRowKeys` | `string[]` |  | $bindable | `[]` |  |
| `pageSize` | `number` |  |  | `0` |  |
| `rowKey` | `string` |  |  | `'id'` |  |
| `pageId` | `string` |  |  | `'search-table'` |  |
| `width` | `'narrow' \| 'default' \| 'wide'` |  |  | `'wide'` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onRefresh` | `() => void` |  |  |
| `onSelectionChange` | `(keys: string[]) => void` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |
| `filters` | `Snippet` |  |  |
| `bulkActions` | `Snippet` |  |  |
| `metrics` | `Snippet` |  |  |
| `table` | `Snippet` |  |  |
| `pagination` | `Snippet` |  |  |
| `footer` | `Snippet` |  |  |

### SearchTableToolbar

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/TableToolbar.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `columns` | `ColumnItem[]` |  | $bindable | `[]` |  |
| `density` | `"default" \| "compact"` |  | $bindable | `"default"` |  |
| `loading` | `boolean` |  |  | `false` |  |
| `storageKey` | `string` |  |  |  |  |
| `columnPresets` | `ColumnPreset[]` |  |  | `[]` |  |
| `fullscreenTarget` | `HTMLElement \| null` |  |  |  |  |
| `showRefresh` | `boolean` |  |  | `true` |  |
| `showDensity` | `boolean` |  |  | `true` |  |
| `showColumns` | `boolean` |  |  | `true` |  |
| `showFullscreen` | `boolean` |  |  | `true` |  |
| `lightFilterItems` | `LightFilterItem[]` |  |  | `[]` | Inline LightFilter items for high-density toolbar filtering. |
| `lightFilterValues` | `Record<string, unknown>` |  | $bindable | `{}` |  |
| `tabs` | `readonly AutoTableToolbarTab[]` |  |  | `[]` | Quick view tabs inside the toolbar. |
| `activeTab` | `string` |  |  |  |  |
| `pollingIntervalMs` | `number` |  |  |  | Active polling interval in milliseconds (renders a live status pill when > 0). |
| `class` | `string` |  |  | `""` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onLightFilterChange` | `(values: Record<string, unknown>) => void` |  |  |
| `onLightFilterReset` | `() => void` |  |  |
| `onTabChange` | `(tab: AutoTableToolbarTab) => void` |  |  |
| `onrefresh` | `() => void` |  |  |
| `ondensitychange` | `(density: "default" \| "compact") => void` |  |  |
| `oncolumnschange` | `(columns: ColumnItem[]) => void` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |
| `extra` | `Snippet` |  |  |
| `children` | `Snippet` |  |  |

### SecretVaultManager

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/EnvVariableEditor.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `environment` | `string` |  |  | `'production'` |  |
| `initialVariables` | `EnvVariableItem[]` |  |  | `[ { key: 'DATABASE_URL', value: 'postgresql://postgres:secret@db.internal:5432/app', isSecret: true }, { key: 'STRIPE_SECRET_KEY', value: 'mock_secret_key_demo_placeholder', isSecret: true }, { key: 'NEXT_PUBLIC_APP_URL', value: 'https://svadmin.example.com', isSecret: false }, { key: 'PORT', value: '3000', isSecret: false }, ]` |  |
| `title` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onSaveEnv` | `((variables: Record<string, string>, environment: string) => void)` |  |  |

### SectionHeader

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/content/SectionHeader.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` | 是 |  |  |  |
| `description` | `string` |  |  |  |  |
| `id` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |
| `classNames` | `ProductSectionClassNames` |  |  |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |

### SecureDataExporter

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/SecureDataExporter.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `data` | `Record<string, unknown>[]` |  |  | `[]` |  |
| `columns` | `ExportColumnDef[]` |  |  | `[]` |  |
| `fileName` | `string` |  |  | `'export_records'` |  |
| `operatorId` | `string` |  |  | `'USER-9527'` |  |
| `operatorName` | `string` |  |  | `'张财务 (Finance Lead)'` |  |
| `title` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onExportAuditRecord` | `((audit: ExportAuditPayload) => void \| Promise<void>)` |  |  |

### SecurityAuditTimeline

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/AuditTrailInspector.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `events` | `AuditEventItem[]` |  |  | `[ { id: 'evt-aud-1091', timestamp: '2026-11-12 10:24:18', actor: { id: 'usr-981', name: '李思远 (运营主管)', email: 'siyuan.li@example.com', ip: '192.168.10.42', role: 'SecOps Auditor' }, action: 'tenant_switch', actionLabel: '切换工作区租户', resource: 'TenantContext', resourceId: 'tenant-east-02', tenantId: 'tenant-east-02', tenantName: '华东大区创新科技中心', severity: 'info', status: 'success', traceId: 'trc-9821-fa44-a1', details: { previousTenant: 'tenant-corp-01', switchedAt: '2026-11-12T10:24:18Z' }, }, { id: 'evt-aud-1090', timestamp: '2026-11-12 09:58:30', actor: { id: 'usr-412', name: '赵宏 (财务总监)', email: 'hong.zhao@example.com', ip: '10.8.0.12', role: 'Finance Admin' }, action: 'permission_grant', actionLabel: '跨组织提权审批', resource: 'RolePermission', resourceId: 'role-treasury-lead', tenantId: 'tenant-corp-01', tenantName: '星谷数智总集团', severity: 'critical', status: 'success', traceId: 'trc-8820-cb91-e4', changes: [ { field: 'payments:execute', label: '资金支付执行权', before: false, after: true }, { field: 'export:unmasked', label: '银行流水明细导出', before: 'masked', after: 'full_plaintext' }, ], }, { id: 'evt-aud-1089', timestamp: '2026-11-12 09:12:05', actor: { id: 'usr-unknown', name: '未知外网主机', email: 'guest@external.net', ip: '203.0.113.88', role: 'Anonymous' }, action: 'bulk_delete', actionLabel: '尝试物理清空审计库', resource: 'AuditArchiveStore', resourceId: 'store-db-archive-2025', tenantId: 'tenant-corp-01', tenantName: '星谷数智总集团', severity: 'critical', status: 'blocked', traceId: 'trc-blk-3310-xx', details: { reason: '触发不可逆双人复核门禁与防篡改规则拦截', blockCode: 'GATE_DUAL_AUTH_REQUIRED' }, }, { id: 'evt-aud-1088', timestamp: '2026-11-12 08:30:00', actor: { id: 'usr-104', name: '王敏 (数据专员)', email: 'min.wang@example.com', ip: '192.168.1.105', role: 'Data Operator' }, action: 'data_export', actionLabel: '大批量工单全字段导出', resource: 'WorkOrderBatch', resourceId: 'batch-202611-q4', tenantId: 'tenant-east-02', tenantName: '华东大区创新科技中心', severity: 'warning', status: 'success', traceId: 'trc-exp-7712-bb', details: { recordCount: 14200, format: 'XLSX_SECURE', watermarkAttached: true }, }, ]` |  |
| `isLoading` | `boolean` |  |  | `false` |  |
| `title` | `string` |  |  | `'全局操作审计追踪中心 (Audit Trail)'` |  |
| `description` | `string` |  |  | `'实时捕获跨租户切换、高危指令、权限提权与数据流转审计事件'` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onRefresh` | `(() => void \| Promise<void>)` |  |  |
| `onExport` | `((events: AuditEventItem[]) => void)` |  |  |
| `onViewDetail` | `((event: AuditEventItem) => void)` |  |  |

### SecurityEventTable

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/content/SecurityEventTable.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `events` | `SecurityEvent[]` |  |  | `[]` |  |
| `state` | `BlockingDataStateKind` |  |  |  |  |
| `stateTitle` | `string` |  |  |  |  |
| `stateDescription` | `string` |  |  |  |  |
| `emptyTitle` | `string` |  |  |  |  |
| `emptyDescription` | `string` |  |  |  |  |
| `retry` | `() => void` |  |  |  |  |
| `retryLabel` | `string` |  |  |  |  |
| `loadingLabel` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

### SecuritySettings

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/SecuritySettings.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `headingLevel` | `'h1' \| 'h2'` |  |  | `'h1'` |  |

### Segmented

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/SegmentedControl.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `options` | `readonly SegmentedControlItem<T>[]` | 是 |  |  |  |
| `value` | `T` |  | $bindable |  |  |
| `defaultValue` | `T` |  |  |  |  |
| `size` | `'mini' \| 'small' \| 'default' \| 'large'` |  |  |  |  |
| `shape` | `'square' \| 'round'` |  |  | `'square'` |  |
| `disabled` | `boolean` |  |  |  |  |
| `block` | `boolean` |  |  | `false` |  |
| `vertical` | `boolean` |  |  | `false` |  |
| `ariaLabel` | `string` |  |  |  |  |
| `dir` | `'ltr' \| 'rtl'` |  |  |  |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'SegmentedControl'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'SegmentedControl'>>` |  |  |  |  |
| `style` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onChange` | `(value: T) => void` |  |  |
| `onchange` | `(value: T) => void` |  |  |

### SegmentedControl

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/SegmentedControl.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `options` | `readonly SegmentedControlItem<T>[]` | 是 |  |  |  |
| `value` | `T` |  | $bindable |  |  |
| `defaultValue` | `T` |  |  |  |  |
| `size` | `'mini' \| 'small' \| 'default' \| 'large'` |  |  |  |  |
| `shape` | `'square' \| 'round'` |  |  | `'square'` |  |
| `disabled` | `boolean` |  |  |  |  |
| `block` | `boolean` |  |  | `false` |  |
| `vertical` | `boolean` |  |  | `false` |  |
| `ariaLabel` | `string` |  |  |  |  |
| `dir` | `'ltr' \| 'rtl'` |  |  |  |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'SegmentedControl'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'SegmentedControl'>>` |  |  |  |  |
| `style` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onChange` | `(value: T) => void` |  |  |
| `onchange` | `(value: T) => void` |  |  |

### SelectField

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/fields/SelectField.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `value` | `string \| number \| null` | 是 |  |  |  |
| `options` | `{ label: string; value: string \| number }[]` |  |  |  |  |

### SensitiveDataMask

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/SensitiveDataMask.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `value` | `string \| number \| null` |  |  | `''` |  |
| `type` | `MaskType` |  |  | `'phone'` |  |
| `maskPattern` | `((val: string) => string)` |  |  |  |  |
| `allowUnmask` | `boolean` |  |  | `true` |  |
| `defaultMasked` | `boolean` |  |  | `true` |  |
| `allowCopy` | `boolean` |  |  | `true` |  |
| `copyMode` | `CopyMode` |  |  | `'raw'` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onReveal` | `(() => boolean \| Promise<boolean>)` |  |  |
| `onUnmask` | `(() => void \| Promise<void>)` |  |  |
| `onCopy` | `((copiedText: string) => void)` |  |  |

### SensitiveWordAuditor

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/SensitiveWordAuditor.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `words` | `SensitiveWordItem[]` |  |  | `[]` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onSaveWords` | `(words: SensitiveWordItem[]) => void` |  |  |

### ServerStatusGrid

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/ServerStatusGrid.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` |  |  | `'服务集群健康度全景网格'` |  |
| `nodes` | `ServerNode[]` |  |  | `[]` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onselectnode` | `((node: ServerNode) => void)` |  |  |

### ServiceDeskTicketCard

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/ServiceDeskTicketCard.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `ticketId` | `string` | 是 |  |  | 工单唯一编号，如 "TCK-20261114-8848" |
| `title` | `string` | 是 |  |  | 工单主题标题 |
| `description` | `string` |  |  |  | 工单概要详情或描述 |
| `priority` | `TicketPriority` |  |  | `'P2'` | 工单优先级 |
| `status` | `TicketStatus` |  |  | `'in_progress'` | 工单流转状态 |
| `categoryTags` | `string[]` |  |  | `[]` | 业务分类/服务目录标签，如 ["财务开票", "企业发票"] |
| `reporter` | `TicketActor` | 是 |  |  | 提单人信息 |
| `assignee` | `TicketActor` |  |  |  | 当前指派处理人 |
| `collaborators` | `TicketActor[]` |  |  | `[]` | 协同参与者列表 |
| `sla` | `SlaInfo` |  |  |  | SLA 承诺信息 |
| `createdAt` | `string` |  |  | `'刚刚'` | 创建时间说明或 ISO 字符串 |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onclick` | `(() => void)` |  | 点击卡片查看详情回调 |
| `onreassign` | `(() => void)` |  | 快捷转派处理人回调 |
| `onresolve` | `(() => void)` |  | 快捷结单回调 |
| `onurge` | `(() => void)` |  | 快捷催办回调 |

### ServiceHealthGrid

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/ClusterTopologyGraph.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `nodes` | `ClusterTopologyNode[]` |  |  | `[ { id: 'gw', label: 'API Gateway', type: 'gateway', health: 'healthy', qps: 14200, latencyMs: 8, instances: 4 }, { id: 'auth-svc', label: 'Auth Service', type: 'service', health: 'healthy', qps: 4500, latencyMs: 14, instances: 3 }, { id: 'order-svc', label: 'Order Service', type: 'service', health: 'degraded', qps: 6200, latencyMs: 84, errorRate: 2.1, instances: 6 }, { id: 'pay-svc', label: 'Payment Gateway', type: 'service', health: 'healthy', qps: 1800, latencyMs: 32, instances: 2 }, { id: 'pg-main', label: 'PostgreSQL Primary', type: 'database', health: 'healthy', qps: 8200, latencyMs: 4, instances: 1 }, { id: 'redis-cache', label: 'Redis Cluster', type: 'cache', health: 'healthy', qps: 22000, latencyMs: 1, instances: 6 }, ]` |  |
| `edges` | `ClusterTopologyEdge[]` |  |  | `[ { source: 'gw', target: 'auth-svc', qps: 4500 }, { source: 'gw', target: 'order-svc', qps: 6200 }, { source: 'order-svc', target: 'pay-svc', qps: 1800 }, { source: 'order-svc', target: 'pg-main', qps: 8200 }, { source: 'auth-svc', target: 'redis-cache', qps: 12000 }, ]` |  |
| `title` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onNodeSelect` | `((node: ClusterTopologyNode) => void)` |  |  |
| `onRestartNode` | `((node: ClusterTopologyNode) => void)` |  |  |

### SessionTimeoutGuard

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/SessionTimeoutGuard.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `timeoutMinutes` | `number` |  |  | `15` | Inactivity threshold in minutes (default: 15) |
| `warningSeconds` | `number` |  |  | `60` | Warning countdown window in seconds (default: 60) |
| `enabled` | `boolean` |  |  | `true` | Whether monitoring is actively enabled (default: true) |
| `title` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `extendText` | `string` |  |  |  |  |
| `lockText` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onTimeout` | `(() => void)` |  |  |
| `onExtend` | `(() => void)` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |
| `modal` | `Snippet<[{ remainingSeconds: number; extend: () => void; lockNow: () => void }]>` |  |  |

### SettingsFieldRow

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/content/SettingsFieldRow.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `label` | `string` | 是 |  |  |  |
| `description` | `string` |  |  |  |  |
| `controlId` | `string` |  |  |  |  |
| `separated` | `boolean` |  |  | `false` |  |
| `class` | `string` |  |  | `''` |  |
| `classNames` | `ProductSettingsRowClassNames` |  |  |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `control` | `Snippet` | 是 |  |

### SettingsGroup

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/content/SettingsGroup.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` | 是 |  |  |  |
| `description` | `string` |  |  |  |  |
| `headingLevel` | `'h2' \| 'h3'` |  |  | `'h2'` |  |
| `class` | `string` |  |  | `''` |  |
| `bodyClass` | `string` |  |  | `''` |  |
| `classNames` | `ProductSettingsClassNames` |  |  |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |
| `children` | `Snippet` | 是 |  |

### SettingsPage

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/SettingsPage.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `preferencesProvider` | `import('./NotificationsSettings.svelte').NotificationPreferencesProvider` |  |  |  |  |
| `customSections` | `SettingsSection[]` |  |  |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `profile` | `Snippet` |  |  |
| `appearance` | `Snippet` |  |  |
| `roles` | `Snippet` |  |  |
| `security` | `Snippet` |  |  |
| `integrations` | `Snippet` |  |  |
| `notifications` | `Snippet` |  |  |
| `api` | `Snippet` |  |  |
| `audit` | `Snippet` |  |  |
| `about` | `Snippet` |  |  |
| `content` | `Snippet<[string]>` |  |  |

### SettingsPlainPage

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/account/SettingsPlainPage.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `preferencesProvider` | `import('../NotificationsSettings.svelte').NotificationPreferencesProvider` |  |  |  |  |

### ShiftScheduler

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/ShiftScheduler.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `staffList` | `StaffMember[]` |  |  | `[]` | 参与排班人员列表 |
| `shiftTypes` | `ShiftType[]` |  |  | `[]` | 可选班次类型定义 |
| `assignments` | `ShiftAssignment[]` |  |  |  | 初始排班结果 |
| `startDate` | `string` |  |  |  | 起始基准日期 (YYYY-MM-DD)，默认今天所在的周一 |
| `maxWeeklyHours` | `number` |  |  | `40` | 每周最大合规出勤工时上限，默认 40 |
| `maxConsecutiveDays` | `number` |  |  | `6` | 最大连续上班天数上限，默认 6 |
| `disabled` | `boolean` |  |  | `false` | 是否只读禁用 |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `((assignments: ShiftAssignment[]) => void)` |  | 排班变动回调 |

### ShowButton

- 包入口：`@svadmin/ui/pro` · 源码：`packages/ui/src/components/buttons/ShowButton.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `resource` | `string` | 是 |  |  |  |
| `recordItemId` | `string \| number` | 是 |  |  |  |
| `label` | `string` |  |  |  |  |
| `hideText` | `boolean` |  |  | `false` |  |
| `accessControl` | `ButtonAccessControl` |  |  | `{ enabled: true, hideIfUnauthorized: true }` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onBeforeNavigate` | `(navigate: () => void) => void` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### ShowInferencer

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/ShowInferencer.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `resourceName` | `string` | 是 |  |  |  |
| `rendering` | `ResourceRendering` |  |  |  |  |
| `id` | `string \| number` |  |  |  | Optional explicit id; defaults to the value parsed from the URL. |
| `class` | `string` |  |  | `''` |  |

### ShowPage

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/ShowPage.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `resourceName` | `string` | 是 |  |  |  |
| `rendering` | `ResourceRendering` |  |  |  |  |
| `id` | `string \| number` | 是 |  |  |  |
| `layout` | `'list' \| 'grid'` |  |  | `'list'` |  |
| `columns` | `1 \| 2 \| 3 \| 4` |  |  | `2` |  |
| `bordered` | `boolean` |  |  | `false` |  |
| `class` | `string` |  |  | `''` |  |
| `returnTo` | `string` |  |  |  | 宿主明确提供来源时优先使用，拒绝外部地址。 |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onBack` | `() => void` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `headerActions` | `Snippet` |  |  |
| `children` | `Snippet` |  |  |

### Sidebar

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/Sidebar.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `collapsed` | `boolean` | 是 |  |  |  |
| `identity` | `Identity \| null` | 是 |  |  |  |
| `title` | `string` | 是 |  |  |  |
| `menu` | `MenuItem[]` |  |  |  |  |
| `rawMenu` | `MenuItem[]` |  |  |  |  |
| `routeMode` | `'hash' \| 'path' \| 'auto'` |  |  | `'auto'` |  |
| `searchable` | `boolean` |  |  | `false` |  |
| `accordion` | `boolean` |  |  | `false` |  |
| `loading` | `boolean` |  |  | `false` |  |
| `resizable` | `boolean` |  |  | `true` |  |
| `siderMenuType` | `'sub' \| 'group'` |  |  | `'sub'` |  |
| `collapsedButtonRender` | `Snippet<[{ collapsed: boolean; toggle: () => void }]> \| false` |  |  |  |  |
| `menuItemRender` | `MenuItemRenderSnippet` |  |  |  |  |
| `subMenuItemRender` | `SubMenuItemRenderSnippet` |  |  |  |  |
| `showSidebarFooterControls` | `boolean` |  |  | `true` |  |
| `menuWidth` | `number` |  |  |  |  |
| `showBrand` | `boolean` |  |  | `true` |  |
| `offsetTop` | `boolean` |  |  | `false` |  |
| `tenants` | `Tenant[]` |  |  |  |  |
| `currentTenantId` | `string` |  |  |  |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'Sidebar'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'Sidebar'>>` |  |  |  |  |
| `style` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onToggle` | `() => void` | 是 |  |
| `onLogout` | `() => void` | 是 |  |
| `onUserClick` | `(() => void)` |  |  |
| `onTenantSwitch` | `((tenantId: string) => void)` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `menuHeader` | `Snippet<[{ collapsed: boolean }]>` |  |  |
| `menuFooter` | `Snippet<[{ collapsed: boolean }]>` |  |  |
| `menuExtraRender` | `Snippet<[{ collapsed: boolean }]>` |  |  |

#### 组件级设计令牌（Component Tokens）

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `bg` | `--svadmin-menu-bg` | `var(--sidebar)` | 菜单背景色 |
| `itemColor` | `--svadmin-menu-item-color` | `var(--sidebar-foreground)` | 菜单项文字色 |
| `itemHoverBg` | `--svadmin-menu-item-hover-bg` | `var(--svadmin-fill-2, var(--muted))` | 菜单项悬停背景色 |
| `itemActiveBg` | `--svadmin-menu-item-active-bg` | `var(--svadmin-fill-2, var(--muted))` | 激活菜单项背景色 |
| `itemActiveColor` | `--svadmin-menu-item-active-color` | `var(--primary)` | 激活菜单项文字与图标色 |
| `itemHeight` | `--svadmin-menu-item-height` | `2.5rem` | 纵向菜单项高度 |
| `itemRadius` | `--svadmin-menu-item-radius` | `var(--border-radius-small, 2px)` | 菜单项圆角 |

### SignatureDebugger

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/HmacSignatureCalculator.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `defaultSecret` | `string` |  |  | `'whsec_test_secret_key_8848'` |  |
| `defaultBody` | `string` |  |  | `'{"event":"order.paid","amount":100}'` |  |
| `algorithm` | `HmacAlgorithm` |  |  | `'SHA-256'` |  |
| `class` | `string` |  |  | `''` |  |

### SignaturePad

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/SignaturePad.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `value` | `string` |  | $bindable | `''` |  |
| `width` | `number` |  |  | `500` |  |
| `height` | `number` |  |  | `200` |  |
| `strokeColor` | `string` |  |  | `'currentColor'` |  |
| `strokeWidth` | `number` |  |  | `2.5` |  |
| `disabled` | `boolean` |  |  | `false` |  |
| `withTimestamp` | `boolean` |  |  | `false` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `(dataUrl: string) => void` |  |  |
| `onsave` | `(dataUrl: string) => void` |  |  |

### SkeletonImage

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/SkeletonImage.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `size` | `'small' \| 'default' \| 'large' \| number` |  |  | `'default'` |  |
| `shape` | `'square' \| 'circle'` |  |  | `'square'` |  |
| `active` | `boolean` |  |  |  |  |
| `animation` | `boolean` |  |  | `true` |  |
| `class` | `string` |  |  | `''` |  |
| `ref` | `unknown` |  | $bindable | `null` |  |
| `style` | `unknown` |  |  |  |  |

### SkeletonNode

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/SkeletonNode.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `size` | `'small' \| 'default' \| 'large' \| number` |  |  | `'default'` |  |
| `shape` | `'square' \| 'round' \| 'circle'` |  |  | `'square'` |  |
| `active` | `boolean` |  |  |  |  |
| `animation` | `boolean` |  |  | `true` |  |
| `class` | `string` |  |  | `''` |  |
| `ref` | `unknown` |  | $bindable | `null` |  |
| `style` | `unknown` |  |  |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### Slider

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/Slider.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `value` | `number \| [number, number] \| RangeSliderValue` |  | $bindable |  |  |
| `defaultValue` | `number \| [number, number] \| RangeSliderValue` |  |  | `0` |  |
| `range` | `boolean` |  |  | `false` |  |
| `draggableTrack` | `boolean` |  |  | `false` |  |
| `vertical` | `boolean` |  |  | `false` |  |
| `showTicks` | `boolean` |  |  | `false` |  |
| `showInput` | `boolean` |  |  | `false` |  |
| `formatTooltip` | `((value: number) => string)` |  |  |  |  |
| `min` | `number` |  |  | `0` |  |
| `max` | `number` |  |  | `100` |  |
| `step` | `number \| null` |  |  | `1` |  |
| `id` | `string` |  |  |  |  |
| `name` | `string` |  |  |  |  |
| `disabled` | `boolean` |  |  |  |  |
| `required` | `boolean` |  |  | `false` |  |
| `invalid` | `boolean` |  |  | `false` |  |
| `describedby` | `string` |  |  |  |  |
| `ariaLabel` | `string` |  |  |  |  |
| `showValue` | `boolean` |  |  | `false` |  |
| `tooltipVisible` | `boolean` |  |  | `undefined` |  |
| `reverse` | `boolean` |  |  | `false` |  |
| `marks` | `Record<number, string>` |  |  |  |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'Slider'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'Slider'>>` |  |  |  |  |
| `style` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |
| `onChange` | `unknown` |  |  |  |  |
| `onchange` | `unknown` |  |  |  |  |
| `onChangeComplete` | `unknown` |  |  |  |  |
| `onAfterChange` | `unknown` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onRangeChange` | `((value: RangeSliderValue) => void)` |  |  |

#### 组件级设计令牌（Component Tokens）

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `railBg` | `--svadmin-slider-rail-bg` | `var(--svadmin-fill-3, var(--muted))` | 滑动输入条底轨背景色 |
| `trackBg` | `--svadmin-slider-track-bg` | `var(--primary)` | 滑动输入条已选区间色 |
| `thumbSize` | `--svadmin-slider-thumb-size` | `14px` | 滑动输入条滑块尺寸 |
| `thumbBorderColor` | `--svadmin-slider-thumb-border-color` | `var(--primary)` | 滑动输入条滑块边框色 |

### SliderCaptcha

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/SliderCaptcha.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `width` | `number` |  |  | `320` |  |
| `height` | `number` |  |  | `160` |  |
| `puzzleSize` | `number` |  |  | `42` |  |
| `tolerance` | `number` |  |  | `5` |  |
| `minTimeMs` | `number` |  |  | `200` |  |
| `maxTimeMs` | `number` |  |  | `10000` |  |
| `bgImage` | `string` |  |  |  |  |
| `text` | `string` |  |  |  |  |
| `successText` | `string` |  |  |  |  |
| `failText` | `string` |  |  |  |  |
| `disabled` | `boolean` |  |  | `false` |  |
| `verified` | `boolean` |  | $bindable | `false` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onsuccess` | `((result: SliderCaptchaResult) => void)` |  |  |
| `onverify` | `((verified: boolean) => void)` |  |  |
| `onfail` | `(() => void)` |  |  |
| `onrefresh` | `(() => void)` |  |  |

### SnapshotTimelineReplay

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/SnapshotTimelineReplay.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `revisions` | `SnapshotRevision[]` |  |  | `[]` |  |
| `title` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onApplyRollback` | `((revision: SnapshotRevision) => void)` |  |  |

### Space

官方间距：mini / small / medium / large = 4 / 8 / 16 / 24。 xs / sm / lg / xl 保留。lg 仍是 16px，不改成官方 large 的 24px。 12px 的 md 已删除。

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/Space.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `direction` | `'horizontal' \| 'vertical'` |  |  | `'horizontal'` |  |
| `size` | `SpaceSize \| [SpaceSize, SpaceSize]` |  |  | `'sm'` |  |
| `align` | `'start' \| 'center' \| 'end' \| 'baseline' \| 'stretch' \| 'top' \| 'middle' \| 'bottom'` |  |  | `'center'` |  |
| `justify` | `'start' \| 'center' \| 'end' \| 'between' \| 'around' \| 'evenly' \| 'space-between' \| 'space-around' \| 'space-evenly'` |  |  | `'start'` |  |
| `wrap` | `boolean` |  |  | `false` |  |
| `inline` | `boolean` |  |  | `false` |  |
| `class` | `string` |  |  | `''` |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `split` | `Snippet` |  |  |
| `children` | `Snippet` |  |  |

### SpaceCompact

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/SpaceCompact.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `direction` | `'horizontal' \| 'vertical'` |  |  | `'horizontal'` |  |
| `block` | `boolean` |  |  | `false` |  |
| `size` | `'mini' \| 'small' \| 'default' \| 'large'` |  |  | `'default'` |  |
| `focusGroup` | `boolean` |  |  | `true` |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'SpaceCompact'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'SpaceCompact'>>` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |
| `style` | `unknown` |  |  |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### SpeedometerGauge

- 包入口：`@svadmin/charts` · 源码：`packages/charts/src/components/GaugeChart.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `value` | `number` | 是 |  |  | Current numeric metric value |
| `min` | `number` |  |  | `0` | Minimum gauge value (default: 0) |
| `max` | `number` |  |  | `100` | Maximum gauge value (default: 100) |
| `unit` | `string` |  |  | `''` | Unit suffix (e.g. '%', 'MB/s', 'req/s', 'ms', '°C') |
| `label` | `string` |  |  |  | Metric title / label |
| `subtext` | `string` |  |  |  | Subtitle or contextual note (e.g. 'Target: < 80%', 'Peak: 95%') |
| `type` | `GaugeType` |  |  | `'half'` | Gauge arc span type: 'half' (180° semi-circle), 'arc' (240° speedometer), 'circle' (270° wide arc) |
| `mode` | `GaugeMode` |  |  | `'progress'` | Display mode: 'progress' (filled progress arc), 'needle' (classic indicator needle), 'both' |
| `thresholds` | `GaugeThreshold[]` |  |  |  | Custom threshold intervals. Defaults to 60%/85%/100% of [min, max] |
| `target` | `number` |  |  |  | Benchmark target line value (e.g. SLA target 80) |
| `targetLabel` | `string` |  |  |  | Target label (default: 'Target') |
| `ticks` | `number \| number[]` |  |  | `5` | Number of tick marks or custom tick values |
| `showTicks` | `boolean` |  |  | `true` | Whether to show tick marks (default: true) |
| `showTickLabels` | `boolean` |  |  | `true` | Whether to show min/max tick labels (default: true) |
| `size` | `'sm' \| 'md' \| 'lg' \| number` |  |  | `'md'` | Gauge size preset ('sm' \| 'md' \| 'lg') or numeric width (default: 'md' / 220) |
| `thickness` | `number` |  |  | `14` | Stroke thickness for the gauge arc track (default: 14) |
| `strokeWidth` | `number` |  |  |  | Custom stroke width for the gauge arc track (alias for thickness) |
| `format` | `((val: number) => string)` |  |  |  | Custom value formatter (legacy alias for formatter) |
| `formatter` | `((val: number) => string)` |  |  |  | Custom value formatter |
| `color` | `string` |  |  |  | Explicit stroke color override |
| `showBadge` | `boolean` |  |  | `true` | Whether to display current status badge below value (default: true) |
| `bordered` | `boolean` |  |  | `true` | Whether to render outer card border and surface background (default: true) |
| `showTooltip` | `boolean` |  |  | `true` | Whether to show interactive tooltip on hover (default: true) |
| `showExport` | `boolean` |  |  | `false` |  |
| `showDataTable` | `boolean` |  |  | `false` |  |
| `exportFilename` | `string` |  |  | `'gauge-chart'` |  |
| `class` | `string` |  |  | `''` | Additional CSS classes for the outer container |
| `locale` | `string` |  |  |  |  |
| `dir` | `ChartDir` |  |  |  |  |
| `loading` | `boolean` |  |  | `false` |  |
| `error` | `string \| boolean \| Error \| null` |  |  | `null` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onretry` | `(() => void)` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `footer` | `Snippet` |  | Optional bottom actions or extra details slot |

### Spin

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/Spin.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `loading` | `boolean` |  |  | `true` |  |
| `spinning` | `boolean` |  |  |  |  |
| `fullscreen` | `boolean` |  |  | `false` |  |
| `percent` | `number \| "auto"` |  |  |  |  |
| `tip` | `string \| Snippet` |  |  | `""` |  |
| `size` | `SpinSize` |  |  |  |  |
| `dot` | `boolean` |  |  | `false` |  |
| `delay` | `number` |  |  | `0` |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<"Spin">>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<"Spin">>` |  |  |  |  |
| `style` | `string` |  |  |  |  |
| `class` | `string` |  |  | `""` |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `icon` | `Snippet` |  |  |
| `element` | `Snippet` |  |  |
| `children` | `Snippet` |  |  |

### Split

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/SplitPaneLayout.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `direction` | `'horizontal' \| 'vertical'` |  |  | `'horizontal'` |  |
| `initialRatio` | `number` |  |  | `0.3` |  |
| `minRatio` | `number` |  |  | `0.15` |  |
| `maxRatio` | `number` |  |  | `0.85` |  |
| `class` | `string` |  |  | `''` |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `pane1` | `Snippet` |  |  |
| `pane2` | `Snippet` |  |  |

### SplitGroup

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/SplitGroup.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `direction` | `'horizontal' \| 'vertical'` |  |  | `'horizontal'` |  |
| `panes` | `readonly SplitGroupPaneSpecModel[]` |  |  |  |  |
| `ratios` | `number[]` |  | $bindable | `undefined` | 受控或双向绑定的归一化比例数组（恒满足 sum === 1.0） |
| `defaultRatios` | `readonly number[]` |  |  |  |  |
| `cascade` | `boolean` |  |  | `false` |  |
| `lazy` | `boolean` |  |  | `false` | 开启幽灵参考线延迟布局提交模式：拖拽期间仅移动幽灵线，松手时一次性提交布局重排 |
| `collapsible` | `boolean \| SplitGroupCollapsibleOptions` |  |  | `false` | 在分隔条上渲染一键收起/展开微按钮 |
| `disabled` | `boolean` |  |  | `false` |  |
| `storageKey` | `string` |  |  |  |  |
| `persistenceType` | `'localStorage' \| 'sessionStorage'` |  |  | `'localStorage'` |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'SplitGroup'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'SplitGroup'>>` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |
| `style` | `string` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `((ratios: number[]) => void)` |  |  |
| `onChange` | `((ratios: number[]) => void)` |  |  |
| `onResizeEnd` | `((ratios: number[]) => void)` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `pane` | `Snippet<[{ pane: SplitGroupPaneSpecModel; index: number; ratio: number }]>` |  |  |
| `first` | `Snippet<[{ ratio: number }]>` |  |  |
| `second` | `Snippet<[{ ratio: number }]>` |  |  |
| `third` | `Snippet<[{ ratio: number }]>` |  |  |

### SplitNavigationRail

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/SplitNavigationRail.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `items` | `MenuItem[]` | 是 |  |  |  |
| `activeRootName` | `string \| null` |  |  | `null` |  |
| `label` | `string` |  |  | `'Primary navigation'` |  |
| `collapsed` | `boolean` |  | $bindable | `true` |  |
| `flyoutOnHover` | `boolean` |  |  | `true` |  |
| `showFlyoutToggle` | `boolean` |  |  | `true` |  |
| `showGroupTitles` | `boolean` |  |  | `true` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onSelectRoot` | `(item: MenuItem) => void` | 是 |  |
| `onSelectItem` | `((item: MenuItem, root: MenuItem) => void)` |  |  |

### SplitPaneLayout

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/SplitPaneLayout.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `direction` | `'horizontal' \| 'vertical'` |  |  | `'horizontal'` |  |
| `initialRatio` | `number` |  |  | `0.3` |  |
| `minRatio` | `number` |  |  | `0.15` |  |
| `maxRatio` | `number` |  |  | `0.85` |  |
| `class` | `string` |  |  | `''` |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `pane1` | `Snippet` |  |  |
| `pane2` | `Snippet` |  |  |

### Splitter

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/Splitter.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `layout` | `'horizontal' \| 'vertical'` |  |  | `'horizontal'` |  |
| `lazy` | `boolean` |  |  | `false` |  |
| `snapCollapse` | `boolean` |  |  | `true` | Snap collapsible panels closed when dragged past min - snapThreshold (default true). |
| `snapThreshold` | `number` |  |  | `4` | Percentage past 'min' required to snap a collapsible panel to 0% (default 4). |
| `storageKey` | `string` |  |  |  | Optional localStorage key to persist and restore split panel percentages across sessions. |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'Splitter'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'Splitter'>>` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |
| `style` | `string` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onResize` | `((sizes: number[]) => void)` |  |  |
| `onResizeEnd` | `((sizes: number[]) => void)` |  |  |
| `onCollapse` | `((collapsed: boolean[], sizes: number[]) => void)` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### SplitterPanel

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/SplitterPanel.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `size` | `number` |  | $bindable |  |  |
| `defaultSize` | `number` |  |  |  |  |
| `min` | `number` |  |  | `10` |  |
| `max` | `number` |  |  | `90` |  |
| `collapsible` | `SplitterCollapsibleConfig` |  |  | `false` |  |
| `resizable` | `boolean` |  |  | `true` |  |
| `class` | `string` |  |  | `''` |  |
| `style` | `string` |  |  |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### SpreadsheetView

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/SpreadsheetView.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `sheets` | `SheetData[]` |  | $bindable | `createDefaultSpreadsheetSheets()` |  |
| `activeSheetId` | `string` |  | $bindable | `'sheet1'` |  |
| `scopeKey` | `string` |  |  |  |  |
| `readonly` | `boolean` |  |  | `false` |  |
| `xlsxexporter` | `(workbook: SpreadsheetWorkbook) => Promise<Uint8Array>` |  |  |  |  |
| `xlsximporter` | `(bytes: Uint8Array, limits: SpreadsheetLimits, signal: AbortSignal) => Promise<unknown>` |  |  |  |  |
| `limits` | `Partial<SpreadsheetLimits>` |  |  | `{}` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `(sheets: SheetData[]) => void` |  |  |
| `onexport` | `(csv: string) => void` |  |  |
| `onworkbookexport` | `(json: string) => void` |  |  |
| `onxlsxexport` | `(bytes: Uint8Array) => void \| Promise<void>` |  |  |

### SqlConsole

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/SqlConsole.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `initialSql` | `string` |  |  | `'SELECT id, order_no, amount, status FROM orders WHERE amount > 1000 ORDER BY id DESC LIMIT 10;'` |  |
| `title` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `templates` | `Array<{ label: string; sql: string }>` |  |  | `[ { label: '订单大额筛选', sql: 'SELECT id, order_no, amount, status FROM orders WHERE amount > 1000 ORDER BY id DESC LIMIT 10;' }, { label: '状态分组汇总统计', sql: 'SELECT status, COUNT(*) AS total_count, SUM(amount) AS total_amount FROM orders GROUP BY status;' }, { label: '用户与权限探查', sql: 'SELECT u.id, u.name, u.role, u.created_at FROM users u ORDER BY u.id ASC LIMIT 20;' }, ]` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onExecuteQuery` | `((sql: string) => Promise<SqlQueryResult> \| SqlQueryResult)` |  |  |

### SqlRuleAiExplainer

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/QueryAiExplainer.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `queryText` | `string` | 是 |  |  | 待解析的原始 SQL / 复杂表达式 |
| `contextName` | `string` |  |  | `'业务数据表'` | 数据表或业务实体名称，如 "订单中心财务流水" |
| `explanation` | `string` |  |  |  | 外部直接传入的已解析业务解释 |
| `loading` | `boolean` |  |  | `false` | 是否正在调用 AI 解释中 |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onexplain` | `((query: string) => Promise<string> \| string)` |  | 点击重新请求 AI 解析回调 |

### SslCertificateMonitorCard

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/SslCertificateMonitorCard.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `certificate` | `SslCertificateData` | 是 |  |  | SSL/TLS 证书监控数据 |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onTriggerAutoRenew` | `(certId: string) => void \| Promise<void>` |  | 自动续期触发回调 |
| `onRecheckChain` | `(certId: string) => void \| Promise<void>` |  | 重新扫描证书链状态回调 |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  | 自定义操作栏插槽 |

### SsoConnectionStudio

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/SsoConnectionStudio.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `connections` | `SsoConnection[]` |  |  | `[]` |  |
| `class` | `string` |  |  | `''` |  |
| `spEntityId` | `string` |  |  | `'https://auth.svadmin.internal/saml/metadata'` |  |
| `spAcsUrl` | `string` |  |  | `'https://auth.svadmin.internal/saml/acs'` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onSave` | `(conn: SsoConnection) => void` |  |  |
| `onDelete` | `(id: string) => void` |  |  |
| `onTest` | `(conn: SsoConnection) => Promise<{ success: boolean; message: string }>` |  |  |

### StampAuthenticityCard

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/ElectronicSealInspector.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `seal` | `ElectronicSealInfo` | 是 |  |  | 电子印章与防伪校验数据 |
| `collapsible` | `boolean` |  |  | `true` | 是否可折叠详情卡片 |
| `defaultExpanded` | `boolean` |  |  | `true` | 默认是否展开证书与审计日志 |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onExportReport` | `(seal: ElectronicSealInfo) => void` |  | 验真报告导出回调 |
| `onRevalidate` | `(sealId: string) => void \| Promise<void>` |  | 重新触发验真回调 |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  | 自定义操作区插槽 |

### Statistic

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/Statistic.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string \| Snippet` |  |  |  |  |
| `tip` | `string \| Snippet` |  |  |  |  |
| `tooltip` | `string \| Snippet` |  |  |  |  |
| `value` | `number \| string` | 是 |  |  |  |
| `precision` | `number` |  |  | `0` |  |
| `prefix` | `string \| Snippet` |  |  |  |  |
| `suffix` | `string \| Snippet` |  |  |  |  |
| `extra` | `string \| Snippet` |  |  |  |  |
| `groupSeparator` | `boolean \| string` |  |  | `false` |  |
| `separator` | `string` |  |  |  |  |
| `decimalSeparator` | `string` |  |  | `'.'` |  |
| `trend` | `'up' \| 'down' \| 'neutral'` |  |  |  |  |
| `trendLabel` | `string` |  |  |  |  |
| `loading` | `boolean` |  |  | `false` |  |
| `countUp` | `boolean` |  |  | `false` |  |
| `countFrom` | `number` |  |  | `0` |  |
| `duration` | `number` |  |  | `600` |  |
| `valueStyle` | `string` |  |  |  |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'Statistic'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'Statistic'>>` |  |  |  |  |
| `style` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `formatter` | `Snippet<[{ value: number \| string; formatted: string }]>` |  |  |
| `children` | `Snippet` |  |  |

#### 组件级设计令牌（Component Tokens）

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `titleColor` | `--svadmin-statistic-title-color` | `var(--muted-foreground)` | 统计数值标题文字颜色 |
| `titleFontSize` | `--svadmin-statistic-title-font-size` | `var(--svadmin-text-body)` | 统计数值标题字号 |
| `valueColor` | `--svadmin-statistic-value-color` | `var(--foreground)` | 统计数值正文颜色 |
| `valueFontSize` | `--svadmin-statistic-value-font-size` | `1.625rem` | 统计数值正文字号 |

### StatisticCard

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/StatisticCard.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string \| Snippet` |  |  |  | Card title |
| `tip` | `string` |  |  |  | Tooltip explanation text |
| `tooltip` | `string` |  |  |  | Tooltip alias |
| `value` | `string \| number` |  |  |  | Main numerical value |
| `prefix` | `string` |  |  |  | Prefix symbol (e.g. '¥', '$') |
| `suffix` | `string` |  |  |  | Suffix symbol (e.g. '%', '人', '单') |
| `precision` | `number` |  |  |  | Decimal precision |
| `status` | `StatisticStatus` |  |  |  | Status indicator dot |
| `statistic` | `StatisticConfig` |  |  |  | Optional nested statistic config object (Ant Pro compat) |
| `operation` | `Snippet \| string` |  |  |  | Optional inline operation slot or text |
| `loading` | `boolean` |  |  | `false` | Loading state |
| `trends` | `StatisticTrendItem[]` |  |  | `[]` | Array of trend comparisons (e.g. YoY / MoM) |
| `chartPlacement` | `'left' \| 'right' \| 'bottom'` |  |  | `'bottom'` | Placement of chart relative to main metric |
| `colSpan` | `number \| string` |  |  |  | 24-grid span when nested inside ProCard row |
| `size` | `'default' \| 'small'` |  |  | `'default'` | Card size |
| `class` | `string` |  |  | `''` | Additional CSS classes |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `icon` | `Snippet` |  | Optional decorative icon slot |
| `extra` | `Snippet` |  | Custom extra action in header |
| `chart` | `Snippet` |  | Embedded chart or sparkline slot |
| `footer` | `Snippet` |  | Bottom footer summary slot |
| `children` | `Snippet` |  | Card content slot |

#### 组件级设计令牌（Component Tokens）

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `titleColor` | `--svadmin-statistic-title-color` | `var(--muted-foreground)` | 统计数值标题文字颜色 |
| `titleFontSize` | `--svadmin-statistic-title-font-size` | `var(--svadmin-text-body)` | 统计数值标题字号 |
| `valueColor` | `--svadmin-statistic-value-color` | `var(--foreground)` | 统计数值正文颜色 |
| `valueFontSize` | `--svadmin-statistic-value-font-size` | `1.625rem` | 统计数值正文字号 |

### StatisticCardGroup

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/StatisticCardGroup.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` |  |  |  |  |
| `direction` | `'row' \| 'column'` |  |  | `'row'` |  |
| `bordered` | `boolean` |  |  | `true` |  |
| `divided` | `boolean` |  |  | `true` |  |
| `class` | `string` |  |  | `''` |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `extra` | `Snippet` |  |  |
| `children` | `Snippet` |  |  |

### StatisticTimer

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/StatisticTimer.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `type` | `'countdown' \| 'countup'` |  |  | `'countdown'` |  |
| `value` | `number \| Date` |  |  | `0` |  |
| `format` | `string` |  |  | `'HH:mm:ss'` |  |
| `title` | `string \| Snippet` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onfinish` | `() => void` |  |  |
| `onchange` | `(remainingMs: number) => void` |  |  |
| `onChange` | `(remainingMs: number) => void` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `prefix` | `Snippet` |  |  |
| `suffix` | `Snippet` |  |  |

### StatsCard

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/StatsCard.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `label` | `string` | 是 |  |  |  |
| `value` | `string \| number` | 是 |  |  |  |
| `icon` | `import('svelte').Component<{ class?: string }>` |  |  |  |  |
| `trend` | `{ value: number; label?: string }` |  |  |  |  |
| `loading` | `boolean` |  |  | `false` |  |
| `color` | `ColorVariant` |  |  | `'primary'` |  |
| `variant` | `StyleVariant` |  |  | `'default'` |  |
| `class` | `string` |  |  | `''` |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `footer` | `Snippet` |  | Optional footer snippet for additional content below the value |

#### 组件级设计令牌（Component Tokens）

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `titleColor` | `--svadmin-statistic-title-color` | `var(--muted-foreground)` | 统计数值标题文字颜色 |
| `titleFontSize` | `--svadmin-statistic-title-font-size` | `var(--svadmin-text-body)` | 统计数值标题字号 |
| `valueColor` | `--svadmin-statistic-value-color` | `var(--foreground)` | 统计数值正文颜色 |
| `valueFontSize` | `--svadmin-statistic-value-font-size` | `1.625rem` | 统计数值正文字号 |

### StatusBadge

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/content/StatusBadge.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `status` | `Status` | 是 |  |  |  |
| `label` | `string` |  |  | `status` |  |
| `class` | `string` |  |  | `''` |  |
| `classNames` | `ProductStatusClassNames` |  |  |  |  |

### StatusIllustration

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/illustrations/StatusIllustration.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `kind` | `StatusIllustrationKind` |  |  | `'empty'` |  |
| `size` | `number` |  |  | `88` |  |
| `class` | `string` |  |  | `''` |  |

### StatusPill

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/content/StatusPill.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `label` | `string` | 是 |  |  |  |
| `tone` | `StatusPillTone` |  |  | `'neutral'` |  |
| `class` | `string` |  |  | `''` |  |

### StatusTabs

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/content/StatusTabs.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `items` | `StatusTabItem[]` |  |  | `[]` |  |
| `value` | `string` |  | $bindable | `items[0]?.key ?? ''` |  |
| `variant` | `'pills' \| 'underline' \| 'segmented'` |  |  | `'pills'` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `(key: string) => void` |  |  |

### StepForm

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/StepForm.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `steps` | `FormStep[]` | 是 |  |  |  |
| `currentStep` | `number` |  | $bindable | `0` |  |
| `submitText` | `string` |  |  |  |  |
| `nextText` | `string` |  |  |  |  |
| `prevText` | `string` |  |  |  |  |
| `isSubmitting` | `boolean` |  |  | `false` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onstepchange` | `(newStep: number, prevStep: number) => boolean \| Promise<boolean>` |  |  |
| `onfinish` | `() => void \| Promise<void>` |  |  |
| `oncancel` | `() => void` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |
| `stepContent` | `Snippet<[number]>` |  |  |

### StepFormTemplate

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/templates/StepFormTemplate.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` | 是 |  |  |  |
| `description` | `string` |  |  |  |  |
| `steps` | `FormStep[]` | 是 |  |  |  |
| `currentStep` | `number` |  | $bindable | `0` |  |
| `stepFields` | `StepTemplateField[][]` |  |  |  |  |
| `values` | `Record<string, unknown>` |  | $bindable | `{}` |  |
| `submitText` | `string` |  |  |  |  |
| `nextText` | `string` |  |  |  |  |
| `prevText` | `string` |  |  |  |  |
| `isSubmitting` | `boolean` |  |  | `false` |  |
| `showResult` | `boolean` |  |  | `false` |  |
| `resultTitle` | `string` |  |  |  |  |
| `resultSubtitle` | `string` |  |  |  |  |
| `pageId` | `string` |  |  | `'step-form'` |  |
| `width` | `'narrow' \| 'default' \| 'wide'` |  |  | `'default'` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onstepchange` | `(newStep: number, prevStep: number) => boolean \| Promise<boolean>` |  |  |
| `onfinish` | `() => void \| Promise<void>` |  |  |
| `oncancel` | `() => void` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |
| `children` | `Snippet` |  |  |
| `stepContent` | `Snippet<[number]>` |  |  |

### StepsForm

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/StepsForm.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `resourceName` | `string` |  |  |  |  |
| `id` | `string \| number` |  |  |  |  |
| `mode` | `'create' \| 'edit'` |  |  | `'create'` |  |
| `steps` | `StepDef[]` |  |  | `[]` |  |
| `current` | `number` |  | $bindable | `undefined` |  |
| `bordered` | `boolean` |  |  | `true` |  |
| `layout` | `'vertical' \| 'horizontal' \| 'inline'` |  |  | `'vertical'` |  |
| `labelWidth` | `number \| string` |  |  |  |  |
| `labelAlign` | `'left' \| 'right'` |  |  | `'left'` |  |
| `grid` | `boolean` |  |  | `false` |  |
| `rowProps` | `ProFormRowProps` |  |  |  |  |
| `colProps` | `ProFormColProps` |  |  |  |  |
| `initialValues` | `Record<string, unknown>` |  |  | `{}` |  |
| `destroyInactiveStep` | `boolean` |  |  | `false` |  |
| `stepsProps` | `StepsFormStepsProps` |  |  |  |  |
| `containerStyle` | `string` |  |  |  |  |
| `formMapRef` | `((ref: { getValues: () => Record<string, unknown>; setValues: (patch: Record<string, unknown>) => void; reset: () => void; gotoStep: (step: number) => Promise<boolean> }) => void)` |  |  |  |  |
| `submitter` | `Snippet<[{ step: number; total: number; prev: () => void; next: () => void; submit: () => void; submitting: boolean }]> \| false` |  |  |  |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'StepsForm'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'StepsForm'>>` |  |  |  |  |
| `style` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onFinish` | `\| ((values: Record<string, unknown>) => boolean \| Promise<boolean>) \| ((values: Record<string, unknown>) => void) \| ((values: Record<string, unknown>) => Promise<void>)` |  |  |
| `onSuccess` | `(() => void)` |  |  |
| `onStepChange` | `((step: number) => void)` |  |  |
| `onStepFinish` | `(stepIndex: number, values: Record<string, unknown>) => Promise<boolean> \| boolean` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `stepsRender` | `Snippet<[{ steps: StepDef[]; current: number; goto: (index: number) => void }]>` |  |  |
| `stepFormRender` | `Snippet<[{ step: StepDef; index: number; values: Record<string, unknown>; setValue: (key: string, val: unknown) => void; fields: FieldDefinition[] }]>` |  |  |
| `children` | `Snippet` |  |  |

#### 组件级设计令牌（Component Tokens）

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `iconSize` | `--svadmin-steps-icon-size` | `1.75rem` | 步骤节点图标尺寸 |
| `processBg` | `--svadmin-steps-process-bg` | `var(--primary)` | 进行中步骤节点背景色 |
| `finishBg` | `--svadmin-steps-finish-bg` | `var(--primary-light-1, var(--accent))` | 已完成步骤节点背景色 |
| `connectorColor` | `--svadmin-steps-connector-color` | `var(--border)` | 步骤连线默认颜色 |

### StepsFormIndicators

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/pro-form/StepsFormIndicators.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `steps` | `StepDef[]` | 是 |  |  |  |
| `currentStep` | `number` | 是 |  |  |  |
| `disabled` | `boolean` |  |  | `false` |  |
| `stepsProps` | `StepsFormStepsProps` |  |  |  |  |
| `stepPropsList` | `readonly (StepsFormStepProps)[]` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onSelectStep` | `(idx: number) => void` | 是 |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `stepsRender` | `Snippet<[{ steps: StepDef[]; current: number; goto: (index: number) => void }]>` |  |  |

### StepsFormStepForm

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/pro-form/StepsFormStepForm.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `name` | `string` |  |  |  |  |
| `title` | `string` | 是 |  |  |  |
| `description` | `string` |  |  |  |  |
| `stepProps` | `StepsFormStepProps` |  |  |  |  |
| `initialValues` | `Record<string, unknown>` |  |  |  |  |
| `layout` | `'vertical' \| 'horizontal' \| 'inline'` |  |  |  |  |
| `grid` | `boolean` |  |  |  |  |
| `rowProps` | `ProFormRowProps` |  |  |  |  |
| `colProps` | `ProFormColProps` |  |  |  |  |
| `destroyInactiveStep` | `boolean` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onFinish` | `\| ((values: Record<string, unknown>) => boolean \| Promise<boolean>) \| ((values: Record<string, unknown>) => void) \| ((values: Record<string, unknown>) => Promise<void>)` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### StepUpAuthModal

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/StepUpAuthModal.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |  |
| `title` | `string` |  |  | `'高敏特权二次认证'` |  |
| `subtitle` | `string` |  |  | `'当前操作涉及高风险核心资源变更，需完成多因子特权鉴权'` |  |
| `operationName` | `string` |  |  | `'特权操作执行 / 敏感数据导出'` |  |
| `riskLevel` | `StepUpRiskLevel` |  |  | `'critical'` |  |
| `clientIp` | `string` |  |  | `'10.12.88.42'` |  |
| `phoneMask` | `string` |  |  | `'138****8888'` |  |
| `methods` | `StepUpAuthMethod[]` |  |  | `['totp', 'sms', 'supervisor']` |  |
| `defaultMethod` | `StepUpAuthMethod` |  |  | `'totp'` |  |
| `maxAttempts` | `number` |  |  | `5` |  |
| `cooldownSeconds` | `number` |  |  | `60` |  |
| `lockoutDurationSeconds` | `number` |  |  | `300` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onverify` | `(payload: { method: StepUpAuthMethod; code: string; supervisorToken?: string }) => Promise<boolean> \| boolean` |  |  |
| `oncancel` | `() => void` |  |  |
| `onlockout` | `() => void` |  |  |

### StepWizard

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/StepWizard.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `steps` | `StepWizardItem[]` | 是 |  |  |  |
| `currentStep` | `number` |  | $bindable | `0` |  |
| `draft` | `Record<string, unknown>` |  | $bindable | `{}` |  |
| `direction` | `'horizontal' \| 'vertical'` |  |  | `'horizontal'` |  |
| `status` | `StepWizardStatus` |  |  | `'process'` |  |
| `clickable` | `boolean` |  |  | `true` |  |
| `storageKey` | `string` |  |  |  |  |
| `showProgress` | `boolean` |  |  | `true` |  |
| `beforeNext` | `\| ((stepIndex: number, step: StepWizardItem, draft: Record<string, unknown>) => Promise<boolean> \| boolean)` |  |  |  |  |
| `submitText` | `string` |  |  |  |  |
| `nextText` | `string` |  |  |  |  |
| `prevText` | `string` |  |  |  |  |
| `cancelText` | `string` |  |  |  |  |
| `isSubmitting` | `boolean` |  |  | `false` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onStepChange` | `((newStep: number, prevStep: number) => void)` |  |  |
| `onFinish` | `((draft: Record<string, unknown>) => Promise<void> \| void)` |  |  |
| `onCancel` | `(() => void)` |  |  |
| `onDraftRestore` | `((restored: { currentStep: number; draft: Record<string, unknown> }) => void)` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `stepContent` | `Snippet<[{ step: StepWizardItem; index: number; draft: Record<string, unknown>; setDraft: (patch: Record<string, unknown>) => void }]>` |  |  |
| `children` | `Snippet` |  |  |

### StockChart

- 包入口：`@svadmin/charts` · 源码：`packages/charts/src/components/StockChart.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `data` | `StockDatum[]` |  |  | `[]` |  |
| `config` | `ChartConfig` |  |  |  |  |
| `height` | `number` |  |  | `320` |  |
| `maPeriods` | `number[]` |  |  | `[5, 10, 20]` |  |
| `hollowBullish` | `boolean` |  |  | `true` |  |
| `showVolume` | `boolean` |  |  | `true` |  |
| `showTooltip` | `boolean` |  |  | `true` |  |
| `showLegend` | `boolean` |  |  | `true` |  |
| `showZoomControls` | `boolean` |  |  | `true` |  |
| `slider` | `boolean` |  |  |  |  |
| `brush` | `boolean` |  |  | `false` |  |
| `brushRange` | `[number, number] \| null` |  |  |  |  |
| `showExport` | `boolean` |  |  | `false` |  |
| `showDataTable` | `boolean` |  |  | `false` |  |
| `exportFilename` | `string` |  |  | `'stock-chart'` |  |
| `loading` | `boolean` |  |  | `false` |  |
| `error` | `string \| boolean \| Error \| null` |  |  | `null` |  |
| `emptyText` | `string` |  |  |  |  |
| `locale` | `string` |  |  |  |  |
| `dir` | `ChartDir` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onBrushChange` | `(range: [number, number] \| null) => void` |  |  |
| `onretry` | `() => void` |  |  |
| `onSelect` | `(datum: StockDatum, index: number) => void` |  |  |

### SubAppRuntimeSandbox

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/MicroAppSandbox.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `src` | `string` |  |  | `'https://sub-bi.example.internal/embed'` |  |
| `appName` | `string` |  |  | `'企业商业智能 (BI) 报表子应用'` |  |
| `appId` | `string` |  |  | `'app-bi-micro-01'` |  |
| `token` | `string` |  |  | `'Bearer subapp-mock-jwt-token-9821'` |  |
| `theme` | `'light' \| 'dark' \| 'system'` |  |  | `'dark'` |  |
| `locale` | `string` |  |  | `'zh-CN'` |  |
| `height` | `string \| number` |  |  | `420` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onLoad` | `(() => void)` |  |  |
| `onError` | `((error: string) => void)` |  |  |
| `onReload` | `(() => void)` |  |  |

### SubAppUrlSynchronizer

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/MicroAppRouteSync.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `hostBaseUrl` | `string` |  |  | `'https://admin.example.com/portal/bi-workspace'` |  |
| `queryKey` | `string` |  |  | `'subAppRoute'` |  |
| `initialRoute` | `string` |  |  | `'/reports/quarterly-gmv/details'` |  |
| `appName` | `string` |  |  |  |  |
| `title` | `string` |  |  | `'微前端父子应用路由双向无感同步器 (Route Sync)'` |  |
| `description` | `string` |  |  | `'实时协调宿主浏览器 URL 与子应用内部单页路由，消除页面刷新 404 与前进后退断裂'` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onRouteChange` | `((route: string, syncedUrl: string) => void)` |  |  |

### SubMenu

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/SubMenu.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `id` | `string` |  |  |  |  |
| `key` | `string` |  |  |  |  |
| `name` | `string` |  |  |  |  |
| `title` | `string \| Snippet` |  |  |  |  |
| `label` | `string` |  |  |  |  |
| `disabled` | `boolean` |  |  | `false` |  |
| `defaultOpen` | `boolean` |  |  | `false` |  |
| `class` | `string` |  |  | `''` |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `icon` | `Snippet` |  |  |
| `expandIcon` | `Snippet` |  |  |
| `children` | `Snippet` |  |  |

### SunburstChart

- 包入口：`@svadmin/charts` · 源码：`packages/charts/src/components/SunburstChart.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `data` | `SunburstNode` | 是 |  |  |  |
| `config` | `ChartConfig` |  |  |  |  |
| `height` | `number` |  |  | `280` |  |
| `width` | `number` |  |  | `480` |  |
| `maxDepth` | `number` |  |  | `3` |  |
| `drillable` | `boolean` |  |  | `true` |  |
| `showTooltip` | `boolean` |  |  | `true` |  |
| `showExport` | `boolean` |  |  | `false` |  |
| `showDataTable` | `boolean` |  |  | `false` |  |
| `exportFilename` | `string` |  |  | `'sunburst-chart'` |  |
| `loading` | `boolean` |  |  | `false` |  |
| `error` | `string \| boolean \| Error \| null` |  |  | `null` |  |
| `emptyText` | `string` |  |  |  |  |
| `locale` | `string` |  |  |  |  |
| `dir` | `ChartDir` |  |  |  |  |
| `format` | `(value: number) => string` |  |  | `(value: number) => value.toLocaleString()` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onretry` | `() => void` |  |  |
| `onselect` | `(node: SunburstNode) => void` |  |  |

### SupportTicketCard

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/ServiceDeskTicketCard.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `ticketId` | `string` | 是 |  |  | 工单唯一编号，如 "TCK-20261114-8848" |
| `title` | `string` | 是 |  |  | 工单主题标题 |
| `description` | `string` |  |  |  | 工单概要详情或描述 |
| `priority` | `TicketPriority` |  |  | `'P2'` | 工单优先级 |
| `status` | `TicketStatus` |  |  | `'in_progress'` | 工单流转状态 |
| `categoryTags` | `string[]` |  |  | `[]` | 业务分类/服务目录标签，如 ["财务开票", "企业发票"] |
| `reporter` | `TicketActor` | 是 |  |  | 提单人信息 |
| `assignee` | `TicketActor` |  |  |  | 当前指派处理人 |
| `collaborators` | `TicketActor[]` |  |  | `[]` | 协同参与者列表 |
| `sla` | `SlaInfo` |  |  |  | SLA 承诺信息 |
| `createdAt` | `string` |  |  | `'刚刚'` | 创建时间说明或 ISO 字符串 |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onclick` | `(() => void)` |  | 点击卡片查看详情回调 |
| `onreassign` | `(() => void)` |  | 快捷转派处理人回调 |
| `onresolve` | `(() => void)` |  | 快捷结单回调 |
| `onurge` | `(() => void)` |  | 快捷催办回调 |

### SvadminLogo

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/SvadminLogo.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `size` | `number` |  |  | `34` |  |
| `onDark` | `boolean` |  |  | `false` |  |

### SystemCapacityForecastCard

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/SystemCapacityForecastCard.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `resourceName` | `string` |  |  |  |  |
| `currentUsage` | `number` |  |  | `920` |  |
| `hardLimit` | `number` |  |  | `1000` |  |
| `unit` | `string` |  |  | `'GB'` |  |
| `historicalPoints` | `CapacityMetricPoint[]` |  |  | `defaultStarterPoints` |  |
| `estimatedDaysRemaining` | `number` |  |  | `14` |  |
| `growthRateDaily` | `number` |  |  | `1.8` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onrequestupgrade` | `(() => void)` |  |  |

### SystemErrorState

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/content/SystemErrorState.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `status` | `'404' \| '500'` |  |  | `'404'` |  |
| `title` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `action` | `Snippet` |  |  |

### SystemHealthCheckDashboard

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/SystemHealthCheckDashboard.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `services` | `HealthServiceCheck[]` |  |  | `defaultServices` |  |
| `systemVersion` | `string` |  |  | `'v2.8.4-enterprise'` |  |
| `environment` | `string` |  |  | `'production-east-01'` |  |
| `title` | `string` |  |  | `'企业系统链路健康与运维自检大盘'` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onRunAllChecks` | `(() => Promise<void>)` |  |  |
| `onCheckSingle` | `((serviceId: string) => Promise<void>)` |  |  |
| `onExportReport` | `((report: Record<string, unknown>) => void)` |  |  |

### TabBar

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/content/WorkspaceTabBar.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `items` | `WorkspaceTabItem[]` | 是 |  |  |  |
| `activeId` | `string` | 是 |  |  |  |
| `variant` | `'segmented' \| 'pill' \| 'underline'` |  |  | `'segmented'` |  |
| `ariaLabel` | `string` |  |  | `'Workspace tabs'` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onselect` | `(item: WorkspaceTabItem) => void` |  |  |

### TableAggregationFooter

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/TableAggregationFooter.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `columns` | `AggregationColumnConfig[]` |  |  | `[]` |  |
| `pageRows` | `Record<string, unknown>[]` |  |  | `[]` |  |
| `selectedRows` | `Record<string, unknown>[]` |  |  | `[]` |  |
| `overallTotal` | `Record<string, number \| string>` |  |  | `{}` |  |
| `titleColumnKey` | `string` |  |  |  |  |
| `title` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

### TableClipboardManager

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/TableClipboardManager.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `columns` | `ColumnDef[]` | 是 |  |  |  |
| `selectedRows` | `Record<string, unknown>[]` |  |  | `[]` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onPasteConfirmed` | `((rows: Record<string, unknown>[], mode: 'append' \| 'overwrite') => void)` |  |  |
| `onUndo` | `(() => void)` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### TableColumnSumSummary

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/TableAggregationFooter.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `columns` | `AggregationColumnConfig[]` |  |  | `[]` |  |
| `pageRows` | `Record<string, unknown>[]` |  |  | `[]` |  |
| `selectedRows` | `Record<string, unknown>[]` |  |  | `[]` |  |
| `overallTotal` | `Record<string, number \| string>` |  |  | `{}` |  |
| `titleColumnKey` | `string` |  |  |  |  |
| `title` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

### TableDualSummaryFooter

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/TableDualSummaryFooter.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `columnIds` | `readonly string[]` | 是 |  |  |  |
| `leafColumns` | `readonly Column<TableFeatures, TableRecord, unknown>[]` |  |  | `[]` |  |
| `stickyEdgeIds` | `{ left?: string; right?: string }` |  |  | `{}` |  |
| `resizableColumns` | `boolean` |  |  | `false` |  |
| `hasColumnGroups` | `boolean` |  |  | `false` |  |
| `summaryColumns` | `readonly AutoTableSummaryColumn[]` |  |  |  |  |
| `rows` | `Record<string, unknown>[]` |  |  | `[]` |  |
| `fixed` | `boolean \| 'top' \| 'bottom'` |  |  |  |  |
| `pageSummaryRow` | `Snippet<[{ data: Record<string, unknown>[]; rows: Record<string, unknown>[]; total: number; visibleColumnsCount: number }]> \| SummaryRecord` |  |  |  |  |
| `pageSummaryLabel` | `string` |  |  |  |  |
| `total` | `number` |  |  | `0` |  |
| `serverSummaryRow` | `SummaryRecord` |  |  |  |  |
| `serverSummaryLabel` | `string` |  |  |  |  |
| `footerClass` | `string` |  |  |  |  |
| `footerStyle` | `string` |  |  |  |  |

### TableSavedViewsBar

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/TableSavedViewsBar.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `controller` | `TableSavedViewsController` |  |  |  |  |
| `savedViews` | `TableSavedViewsController` |  |  |  |  |
| `views` | `readonly SavedTableViewPreset[]` |  |  |  |  |
| `presets` | `readonly SavedTableViewPreset[]` |  |  |  |  |
| `activeId` | `string \| null` |  |  | `null` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onSelect` | `((preset: SavedTableViewPreset) => void)` |  |  |
| `onApply` | `((preset: SavedTableViewPreset) => void)` |  |  |
| `onSave` | `((preset: SavedTableViewPreset) => void)` |  |  |
| `onDelete` | `((id: string) => void)` |  |  |
| `onSavedViewsChange` | `((views: readonly SavedTableViewPreset[]) => void)` |  |  |

### TableSummary

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/TableSummary.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `columns` | `TableSummaryColumn[]` | 是 |  |  |  |
| `data` | `Record<string, unknown>[]` |  |  | `[]` |  |
| `aggregations` | `Record<string, AggregationType>` |  |  | `{}` |  |
| `title` | `string` |  |  | `'Total'` |  |
| `titleColumnKey` | `string` |  |  |  |  |
| `prefix` | `Record<string, string>` |  |  | `{}` |  |
| `suffix` | `Record<string, string>` |  |  | `{}` |  |
| `precision` | `Record<string, number>` |  |  | `{}` |  |
| `class` | `string` |  |  | `''` |  |

### TableToolbar

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/TableToolbar.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `columns` | `ColumnItem[]` |  | $bindable | `[]` |  |
| `density` | `"default" \| "compact"` |  | $bindable | `"default"` |  |
| `loading` | `boolean` |  |  | `false` |  |
| `storageKey` | `string` |  |  |  |  |
| `columnPresets` | `ColumnPreset[]` |  |  | `[]` |  |
| `fullscreenTarget` | `HTMLElement \| null` |  |  |  |  |
| `showRefresh` | `boolean` |  |  | `true` |  |
| `showDensity` | `boolean` |  |  | `true` |  |
| `showColumns` | `boolean` |  |  | `true` |  |
| `showFullscreen` | `boolean` |  |  | `true` |  |
| `lightFilterItems` | `LightFilterItem[]` |  |  | `[]` | Inline LightFilter items for high-density toolbar filtering. |
| `lightFilterValues` | `Record<string, unknown>` |  | $bindable | `{}` |  |
| `tabs` | `readonly AutoTableToolbarTab[]` |  |  | `[]` | Quick view tabs inside the toolbar. |
| `activeTab` | `string` |  |  |  |  |
| `pollingIntervalMs` | `number` |  |  |  | Active polling interval in milliseconds (renders a live status pill when > 0). |
| `class` | `string` |  |  | `""` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onLightFilterChange` | `(values: Record<string, unknown>) => void` |  |  |
| `onLightFilterReset` | `() => void` |  |  |
| `onTabChange` | `(tab: AutoTableToolbarTab) => void` |  |  |
| `onrefresh` | `() => void` |  |  |
| `ondensitychange` | `(density: "default" \| "compact") => void` |  |  |
| `oncolumnschange` | `(columns: ColumnItem[]) => void` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |
| `extra` | `Snippet` |  |  |
| `children` | `Snippet` |  |  |

### TableTransfer

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/TableTransfer.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `dataSource` | `TransferItem[]` |  |  | `[]` |  |
| `targetKeys` | `(string \| number)[]` |  | $bindable | `[]` |  |
| `defaultTargetKeys` | `(string \| number)[]` |  |  |  |  |
| `titles` | `[string, string]` |  |  |  |  |
| `columns` | `TableTransferColumn[]` |  |  |  |  |
| `leftColumns` | `TableTransferColumn[]` |  |  |  |  |
| `rightColumns` | `TableTransferColumn[]` |  |  |  |  |
| `searchable` | `boolean` |  |  | `true` |  |
| `showSearch` | `boolean` |  |  |  |  |
| `oneWay` | `boolean` |  |  | `false` |  |
| `disabled` | `boolean` |  |  |  |  |
| `pagination` | `boolean \| { pageSize?: number }` |  |  | `false` |  |
| `virtual` | `boolean` |  |  |  | 10k+ 行虚拟滚动（未启用分页且行数 >= virtualThreshold 时自动开启，传 false 可关闭） |
| `virtualThreshold` | `number` |  |  | `80` |  |
| `itemHeight` | `number` |  |  | `32` |  |
| `viewportHeight` | `number` |  |  | `224` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onChange` | `( nextTargetKeys: (string \| number)[], direction: 'left' \| 'right', moveKeys: (string \| number)[], ) => void` |  |  |
| `onchange` | `( nextTargetKeys: (string \| number)[], direction: 'left' \| 'right', moveKeys: (string \| number)[], ) => void` |  |  |

#### 组件级设计令牌（Component Tokens）

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `panelBg` | `--svadmin-transfer-panel-bg` | `var(--card)` | 穿梭框面板背景色 |
| `panelBorderColor` | `--svadmin-transfer-panel-border-color` | `var(--border)` | 穿梭框面板边框色 |
| `panelHeight` | `--svadmin-transfer-panel-height` | `18rem` | 穿梭框面板高度 |
| `itemSelectedBg` | `--svadmin-transfer-item-selected-bg` | `color-mix(in oklch, var(--primary) 10%, transparent)` | 穿梭框选中项背景色 |

### Tag

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/Tag.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `variant` | `BadgeVariant` |  |  | `'secondary'` |  |
| `color` | `ColorProp` |  |  |  |  |
| `size` | `SizeProp` |  |  |  |  |
| `shape` | `ShapeProp` |  |  | `'square'` |  |
| `bordered` | `boolean` |  |  |  |  |
| `closable` | `boolean` |  |  | `false` |  |
| `checkable` | `boolean` |  |  | `false` |  |
| `checked` | `boolean` |  |  |  |  |
| `defaultChecked` | `boolean` |  |  | `false` |  |
| `visible` | `boolean` |  |  |  |  |
| `defaultVisible` | `boolean` |  |  | `true` |  |
| `disabled` | `boolean` |  |  | `false` |  |
| `loading` | `boolean` |  |  | `false` |  |
| `closeLabel` | `string` |  |  | `'Remove tag'` |  |
| `class` | `string` |  |  |  |  |
| `style` | `string` |  |  |  |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'Tag'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'Tag'>>` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onclose` | `(event: MouseEvent) => void` |  |  |
| `onClose` | `(event: MouseEvent) => void` |  |  |
| `afterClose` | `() => void` |  |  |
| `onchange` | `(checked: boolean) => void` |  |  |
| `onChange` | `(checked: boolean) => void` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `icon` | `Snippet` |  |  |
| `children` | `Snippet` |  |  |

#### 组件级设计令牌（Component Tokens）

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `radius` | `--svadmin-tag-radius` | `var(--border-radius-small, 2px)` | 标签圆角 |
| `height` | `--svadmin-tag-height` | `1.5rem` | 默认标签高度 |

### TagField

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/fields/TagField.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `value` | `string \| string[] \| null` | 是 |  |  |  |
| `colorMap` | `Record<string, TagTone \| string>` |  |  |  |  |
| `tone` | `TagTone` |  |  |  |  |
| `variant` | `'secondary' \| 'outline' \| 'default' \| 'destructive'` |  |  | `'secondary'` |  |
| `size` | `'sm' \| 'default'` |  |  | `'default'` |  |
| `clickable` | `boolean` |  |  | `false` |  |
| `nullLabel` | `string` |  |  | `'—'` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onclick` | `(tag: string) => void` |  |  |

### TagSelect

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/TagSelect.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `options` | `readonly TagSelectOption[]` | 是 |  |  |  |
| `value` | `string[]` |  | $bindable | `[]` |  |
| `label` | `string` |  |  |  |  |
| `expandable` | `boolean` |  |  | `true` |  |
| `defaultExpanded` | `boolean` |  |  | `false` |  |
| `hideCheckAll` | `boolean` |  |  | `false` |  |
| `allLabel` | `string` |  |  |  |  |
| `expandText` | `string` |  |  |  |  |
| `collapseText` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `(nextValue: string[]) => void` |  |  |

### TagsInput

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/TagsInput.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `value` | `string[]` |  | $bindable |  |  |
| `defaultValue` | `string[]` |  |  | `[]` |  |
| `name` | `string` |  |  |  |  |
| `placeholder` | `string` |  |  |  |  |
| `separator` | `string` |  |  | `','` |  |
| `tokenSeparators` | `string[]` |  |  |  |  |
| `splitOnPaste` | `boolean \| RegExp \| string[]` |  |  | `true` |  |
| `dragToSort` | `boolean` |  |  | `false` |  |
| `draggableTags` | `boolean` |  |  | `false` |  |
| `editableTags` | `boolean` |  |  | `false` |  |
| `saveOnBlur` | `boolean` |  |  | `false` |  |
| `validate` | `(( input: string, values: string[], ) => TagsInputValidationResult \| Promise<TagsInputValidationResult>)` |  |  |  |  |
| `prefix` | `string \| Snippet` |  |  |  |  |
| `suffix` | `string \| Snippet` |  |  |  |  |
| `addBefore` | `string \| Snippet` |  |  |  |  |
| `addAfter` | `string \| Snippet` |  |  |  |  |
| `maxItems` | `number` |  |  |  |  |
| `maxTagCount` | `number \| 'responsive'` |  |  |  |  |
| `responsiveContainerWidthPx` | `number` |  |  |  |  |
| `allowClear` | `boolean` |  |  | `false` |  |
| `disabled` | `boolean` |  |  |  |  |
| `readonly` | `boolean` |  |  | `false` |  |
| `size` | `'mini' \| 'small' \| 'default' \| 'large'` |  |  |  |  |
| `variant` | `ControlVariant` |  |  |  |  |
| `status` | `'error' \| 'warning' \| 'normal'` |  |  | `'normal'` |  |
| `required` | `boolean` |  |  | `false` |  |
| `invalid` | `boolean` |  |  | `false` |  |
| `ariaInvalid` | `boolean \| 'true' \| 'false'` |  |  |  |  |
| `aria-invalid` | `boolean \| 'true' \| 'false'` |  |  |  |  |
| `describedby` | `string` |  |  |  |  |
| `ariaLabel` | `string` |  |  |  |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'TagsInput'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'TagsInput'>>` |  |  |  |  |
| `style` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |
| `'aria-invalid'` | `unknown` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onReorder` | `((nextTags: string[]) => void)` |  |  |
| `onchange` | `((value: string[], meta: TagsInputChangeMeta) => void)` |  |  |
| `onChange` | `((value: string[], meta: TagsInputChangeMeta) => void)` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `renderTag` | `Snippet<[{ value: string; index: number; closable: boolean; onClose: () => void }]>` |  |  |

### TailLogConsole

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/LiveStreamLogViewer.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` |  |  | `'实时流式日志终端'` |  |
| `logs` | `LogEntry[]` |  |  | `defaultStarterLogs` |  |
| `streaming` | `boolean` |  |  | `true` |  |
| `autoScroll` | `boolean` |  |  | `true` |  |
| `maxEntries` | `number` |  |  | `500` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onclear` | `(() => void)` |  |  |
| `ontogglestream` | `((active: boolean) => void)` |  |  |

### TaskCenter

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/TaskCenter.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |  |
| `tasks` | `BackgroundTask[]` |  |  | `[]` |  |
| `title` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `emptyText` | `string` |  |  |  |  |
| `showTrigger` | `boolean` |  |  | `false` |  |
| `triggerText` | `string` |  |  |  |  |
| `class` | `string` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onclose` | `() => void` |  |  |
| `ondownload` | `(task: BackgroundTask) => void` |  |  |
| `onretry` | `(task: BackgroundTask) => void \| Promise<void>` |  |  |
| `oncancel` | `(task: BackgroundTask) => void \| Promise<void>` |  |  |
| `onclearcompleted` | `() => void \| Promise<void>` |  |  |
| `onrefresh` | `() => void \| Promise<void>` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### TaskDetails

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/TaskDetails.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `task` | `TaskRecord` |  |  |  |  |
| `taskId` | `string` |  |  |  |  |
| `taskProvider` | `TaskProvider<TaskRecord>` |  |  | `getTaskProvider({ optional: true }) ?? undefined` |  |
| `title` | `string` |  |  |  |  |
| `useProviderData` | `boolean` |  |  | `!task && !!taskId` |  |
| `queryOptions` | `{ enabled?: boolean; staleTime?: number; gcTime?: number; refetchOnWindowFocus?: boolean; refetchInterval?: number \| false; refetchIntervalInBackground?: boolean; }` |  |  |  |  |

### TaskList

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/TaskList.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `tasks` | `TaskRecord[]` |  |  |  |  |
| `taskProvider` | `TaskProvider<TaskRecord>` |  |  | `getTaskProvider({ optional: true }) ?? undefined` |  |
| `params` | `Record<string, unknown>` |  |  |  |  |
| `dlq` | `boolean` |  |  | `false` |  |
| `title` | `string` |  |  |  |  |
| `emptyText` | `string` |  |  |  |  |
| `showActions` | `boolean` |  |  | `true` |  |
| `showProgress` | `boolean` |  |  | `true` |  |
| `useProviderData` | `boolean` |  |  | `!tasks` |  |
| `queryOptions` | `{ enabled?: boolean; staleTime?: number; gcTime?: number; refetchOnWindowFocus?: boolean; refetchInterval?: number \| false; refetchIntervalInBackground?: boolean; }` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onSelect` | `(task: TaskRecord) => void` |  |  |

### TaskProgressBar

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/TaskProgressBar.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `value` | `number` |  |  | `0` |  |
| `label` | `string` |  |  | `'Progress'` |  |
| `showLabel` | `boolean` |  |  | `true` |  |

### TaskQueueDrawer

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/TaskQueueDrawer.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |  |
| `taskProvider` | `TaskProvider<TaskRecord>` |  |  |  |  |
| `title` | `string` |  |  |  |  |
| `initialTab` | `TaskTab` |  |  | `'tasks'` |  |

### TaskStatusBadge

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/TaskStatusBadge.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `status` | `string` |  |  | `'pending'` |  |
| `showIcon` | `boolean` |  |  | `true` |  |
| `class` | `string` |  |  | `''` |  |

### TeamCard

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/content/TeamCard.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `team` | `TeamSummary` | 是 |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onjoin` | `() => void` |  |  |
| `onclick` | `() => void` |  |  |

### TeamMembersPage

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/account/TeamMembersPage.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `memberProvider` | `MemberDirectoryProvider` |  |  |  |  |

### TeamsShowcase

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/profile/TeamsShowcase.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `teams` | `Team[]` |  |  | `[]` |  |

### TemplatePageShell

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/templates/TemplatePageShell.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` | 是 |  |  |  |
| `eyebrow` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `breadcrumbs` | `ContentPageBreadcrumbItem[]` |  |  |  |  |
| `backIcon` | `boolean` |  |  |  |  |
| `tabs` | `ContentPageTabItem[]` |  |  |  |  |
| `activeTab` | `string` |  | $bindable |  |  |
| `ghost` | `boolean \| 'auto'` |  |  | `'auto'` |  |
| `stickyFooter` | `boolean` |  |  | `false` |  |
| `watermark` | `boolean \| { content?: string \| string[]; opacity?: number; gap?: [number, number] }` |  |  | `false` |  |
| `pageId` | `string` |  |  | `'template'` |  |
| `width` | `'narrow' \| 'default' \| 'wide'` |  |  | `'default'` |  |
| `metricsLabel` | `string` |  |  |  |  |
| `primaryLabel` | `string` |  |  |  |  |
| `secondaryLabel` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onback` | `(() => void)` |  |  |
| `onBack` | `(() => void)` |  |  |
| `ontabchange` | `((key: string) => void)` |  |  |
| `onTabChange` | `((key: string) => void)` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |
| `metrics` | `Snippet` |  |  |
| `toolbar` | `Snippet` |  |  |
| `primary` | `Snippet` |  |  |
| `secondary` | `Snippet` |  |  |
| `footer` | `Snippet` |  |  |

### TenantContextSwitcher

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/TenantContextSwitcher.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `currentTenantId` | `string` |  | $bindable | `'tenant-corp-01'` |  |
| `tenants` | `TenantItem[]` |  |  | `[ { id: 'tenant-corp-01', name: '星谷数智总集团', code: 'HQ-GLOBAL', type: 'group', tier: 'enterprise', memberCount: 1280, status: 'active' }, { id: 'tenant-east-02', name: '华东大区创新科技中心', code: 'DIV-EAST', type: 'subsidiary', tier: 'enterprise', memberCount: 420, status: 'active' }, { id: 'tenant-cloud-03', name: 'SupaCloud 云原生实验室', code: 'LAB-CLOUD', type: 'workspace', tier: 'pro', memberCount: 65, status: 'active' }, { id: 'tenant-sandbox-04', name: '金融合规验收隔离沙箱', code: 'FIN-SANDBOX', type: 'subsidiary', tier: 'pro', memberCount: 18, status: 'trial' }, ]` |  |
| `recentTenantIds` | `string[]` |  |  | `['tenant-corp-01', 'tenant-east-02']` |  |
| `userRole` | `string` |  |  | `'全局系统主管'` |  |
| `isSwitching` | `boolean` |  |  | `false` |  |
| `allowCreate` | `boolean` |  |  | `true` |  |
| `placeholder` | `string` |  |  | `'选择工作区/租户'` |  |
| `searchPlaceholder` | `string` |  |  | `'搜索租户名称或编号…'` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onTenantSelect` | `((tenant: TenantItem) => void \| Promise<void>)` |  |  |
| `onCreateTenant` | `(() => void)` |  |  |
| `onManageWorkspaces` | `(() => void)` |  |  |

### TenantQuotasMatrix

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/TenantQuotasMatrix.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `tenantName` | `string` |  |  | `'Acme Global Group'` |  |
| `planName` | `string` |  |  | `'Enterprise Pro'` |  |
| `quotas` | `TenantQuotaItem[]` |  |  | `[ { id: 'api_calls', resourceName: '每月 API 调用次数', used: 980000, limit: 1000000, unit: '次', icon: 'api' }, { id: 'cloud_storage', resourceName: '分布式对象存储容量', used: 485, limit: 500, unit: 'GB', icon: 'storage' }, { id: 'team_seats', resourceName: '企业已分配席位', used: 48, limit: 50, unit: '人', icon: 'seats' }, { id: 'gpu_compute', resourceName: 'AI 算力点数消耗', used: 12000, limit: 12000, unit: '点', icon: 'compute' }, ]` |  |
| `title` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onUpgradePlan` | `(() => void)` |  |  |
| `onRequestQuotaIncrease` | `((quota: TenantQuotaItem) => void)` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### TenantSwitcher

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/TenantSwitcher.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `tenants` | `Tenant[]` |  |  | `[]` |  |
| `currentTenantId` | `string` |  | $bindable | `undefined as string \| undefined` |  |
| `collapsed` | `boolean` |  |  | `false` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onSwitch` | `(tenantId: string) => void` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `headerSnippet` | `Snippet` |  |  |

### Text

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/Text.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `type` | `'default' \| 'secondary' \| 'success' \| 'warning' \| 'danger' \| 'primary'` |  |  | `'default'` |  |
| `text` | `unknown` |  | $bindable | `''` |  |
| `editing` | `unknown` |  | $bindable | `false` |  |
| `class` | `unknown` |  |  | `''` |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `unknown` |  |  |

### TextDiffViewer

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/TextDiffViewer.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `oldText` | `string` |  |  | `''` | 变更前的原始文本 |
| `newText` | `string` |  |  | `''` | 变更后的最新文本 |
| `oldTitle` | `string` |  |  | `'变更前 (Baseline)'` | 变更前标题，默认 "变更前 (Baseline)" |
| `newTitle` | `string` |  |  | `'变更后 (Current)'` | 变更后标题，默认 "变更后 (Current)" |
| `viewMode` | `DiffViewMode` |  |  | `'split'` | 视图模式：'split'（双栏并排）或 'unified'（单栏内联），默认 'split' |
| `showHeader` | `boolean` |  |  | `true` | 是否显示顶部操作栏及统计信息，默认 true |
| `collapseUnchanged` | `boolean` |  |  | `false` | 是否默认折叠未变更的上下文行，默认 false |
| `contextLines` | `number` |  |  | `3` | 折叠模式下在差异行前后保留的上下文行数，默认 3 |
| `fontFamily` | `('mono' \| 'sans')` |  |  | `'mono'` | 字体风格，默认 'mono' |
| `maxHeight` | `string` |  |  |  | 内部视图最大高度，如 "480px" |
| `class` | `string` |  |  | `''` |  |

### TextField

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/fields/TextField.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `value` | `string \| null` | 是 |  |  |  |
| `maxLength` | `number` |  |  |  |  |

#### 组件级设计令牌（Component Tokens）

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `bg` | `--svadmin-input-bg` | `var(--svadmin-fill-2, var(--muted))` | 输入框默认填充底色 |
| `hoverBg` | `--svadmin-input-hover-bg` | `var(--svadmin-fill-3, var(--border))` | 输入框悬停底色 |
| `activeBg` | `--svadmin-input-active-bg` | `var(--card)` | 输入框聚焦底色 |
| `borderColor` | `--svadmin-input-border-color` | `transparent` | 输入框默认边框色 |
| `activeBorderColor` | `--svadmin-input-active-border-color` | `var(--ring)` | 输入框聚焦边框色 |
| `radius` | `--svadmin-input-radius` | `var(--border-radius-small, 2px)` | 输入框圆角 |
| `height` | `--svadmin-input-height` | `var(--svadmin-control-h)` | 默认输入框高度 |

### ThemeDesignLabPanel

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/ThemeDesignLabPanel.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `brandColor` | `string` |  |  | `DEFAULT_THEME_STUDIO_SEED` |  |
| `darkMode` | `boolean` |  |  | `false` |  |
| `compactMode` | `boolean` |  |  | `false` |  |
| `autoClampContrast` | `boolean` |  |  | `false` |  |
| `borderRadiusPx` | `number` |  |  | `6` |  |
| `fontSizePx` | `number` |  |  | `14` |  |
| `semanticSuccessColor` | `string` |  |  |  |  |
| `semanticWarningColor` | `string` |  |  |  |  |
| `semanticDestructiveColor` | `string` |  |  |  |  |
| `semanticInfoColor` | `string` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onApplyImportedTokens` | `(patch: Partial<ThemeTokenExportInput>) => void` |  |  |

### ThemedTitle

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/ThemedTitle.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `collapsed` | `boolean` |  |  | `false` |  |
| `icon` | `string` |  |  |  |  |
| `text` | `string` |  |  |  |  |
| `wrapperStyles` | `string` |  |  | `''` |  |

### ThemeProvider

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/ThemeProvider.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `theme` | `'light' \| 'dark' \| 'system'` |  |  |  |  |
| `colorPreset` | `string` |  |  |  |  |
| `themeConfig` | `ThemeConfigOverride` |  |  | `undefined` |  |
| `density` | `'default' \| 'compact' \| 'comfortable'` |  |  |  |  |
| `motion` | `boolean` |  |  |  |  |
| `wave` | `WaveConfigOption` |  |  |  | Optional CSP-safe click wave feedback for Button controls (respects prefers-reduced-motion). |
| `direction` | `'ltr' \| 'rtl'` |  |  |  |  |
| `locale` | `string` |  |  |  |  |
| `componentSize` | `'mini' \| 'sm' \| 'md' \| 'lg'` |  |  |  |  |
| `size` | `ConfigProviderSize` |  |  |  |  |
| `componentDisabled` | `boolean` |  |  |  |  |
| `disabled` | `boolean` |  |  |  |  |
| `zIndex` | `number` |  |  |  |  |
| `variant` | `ControlVariant` |  |  |  |  |
| `componentDefaults` | `ComponentPropDefaults` |  |  |  |  |
| `componentConfig` | `ComponentPropDefaults` |  |  |  |  |
| `empty` | `EmptyStateDefaults` |  |  |  |  |
| `pagination` | `PaginationDefaults` |  |  |  |  |
| `tablePagination` | `PaginationDefaults \| false` |  |  |  |  |
| `effectGlobalNotice` | `boolean` |  |  |  |  |
| `focusLock` | `boolean` |  |  |  |  |
| `getPopupContainer` | `GetPopupContainer` |  |  |  |  |
| `cssOverrides` | `Readonly<Record<string, string>>` |  |  |  |  |
| `autoInsertSpaceInButton` | `boolean` |  |  |  |  |
| `localeMessages` | `Readonly<Record<string, string>>` |  |  |  |  |
| `valueTypeMap` | `Readonly<Record<string, CustomValueTypeRenderer>>` |  |  |  |  |
| `semanticClassNames` | `SemanticClassNamesConfig` |  |  |  |  |
| `semanticStyles` | `SemanticStylesConfig` |  |  |  |  |
| `scopedContainer` | `boolean` |  |  |  | Render a real block surface container (applying local background/foreground) instead of display:contents. |
| `token` | `ThemeConfigOverride['token']` |  |  | `undefined` |  |
| `components` | `ThemeConfigOverride['components']` |  |  | `undefined` |  |
| `algorithm` | `ThemeConfigOverride['algorithm']` |  |  | `undefined` |  |
| `class` | `string` |  |  |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `renderEmpty` | `Snippet` |  |  |
| `children` | `Snippet` |  |  |

### ThemeSettingsDrawer

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/ThemeSettingsDrawer.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |  |
| `showTrigger` | `boolean` |  |  | `true` |  |
| `showSettingsTrigger` | `boolean` |  |  | `false` |  |
| `showHeader` | `boolean` |  | $bindable | `true` |  |
| `showMenu` | `boolean` |  | $bindable | `true` |  |
| `title` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `triggerLabel` | `string` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onShowHeaderChange` | `(value: boolean) => void` |  |  |
| `onShowMenuChange` | `(value: boolean) => void` |  |  |

### ThemeStudio

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/ThemeStudio.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `initialSeedColor` | `string` |  |  | `DEFAULT_THEME_STUDIO_SEED` |  |
| `initialName` | `string` |  |  | `'enterprise-cobalt'` |  |
| `initialDensity` | `ThemeDensityAlgorithm` |  |  | `'default'` |  |
| `initialRadiusPx` | `number` |  |  | `6` |  |
| `initialNeutralTint` | `number` |  |  | `0.012` |  |
| `locale` | `'zh-CN' \| 'en-US' \| string` |  |  | `'zh-CN'` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onApplyVariables` | `((variables: Readonly<Record<string, string>>, mode: 'light' \| 'dark') => void)` |  |  |

### ThreadedCommentDrawer

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/ThreadedCommentDrawer.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |  |
| `recordId` | `string \| number` |  |  |  |  |
| `recordTitle` | `string` |  |  |  |  |
| `comments` | `ThreadedComment[]` |  |  | `[ { id: 'c1', author: '张合规 (Auditor)', content: '请核实该记录附带的发票抬头与税号是否与企业开票资料完全一致。', createdAt: '10 分钟前', isResolved: false, reactions: { '👍': 2 }, replies: [ { id: 'c1-1', author: '李财务 (Finance)', content: '已核验完毕，金税四期电子发票已在线核销通过。', createdAt: '2 分钟前', parentId: 'c1', reactions: { '✅': 1 }, }, ], }, ]` |  |
| `title` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onAddComment` | `((content: string, parentId?: string) => void)` |  |  |
| `onToggleReaction` | `((commentId: string, emoji: string) => void)` |  |  |
| `onToggleResolved` | `((commentId: string, resolved: boolean) => void)` |  |  |
| `onDeleteComment` | `((commentId: string) => void)` |  |  |

### TierFeatureComparison

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/TierFeatureComparison.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `tiers` | `PricingTier[]` |  |  | `[]` |  |
| `groups` | `FeatureGroup[]` |  |  | `[]` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onselecttier` | `((tierKey: string) => void)` |  |  |

### Timeline

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/Timeline.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `items` | `TimelineEntry[]` |  |  | `[]` |  |
| `mode` | `'vertical' \| 'horizontal' \| 'alternate' \| 'right'` |  |  | `'vertical'` |  |
| `direction` | `'horizontal' \| 'vertical'` |  |  |  |  |
| `labelPosition` | `'same' \| 'relative'` |  |  | `'same'` |  |
| `reverse` | `boolean` |  |  | `false` |  |
| `pending` | `boolean \| string \| Snippet` |  |  |  |  |
| `label` | `string` |  |  | `'Timeline'` |  |
| `lineType` | `'solid' \| 'dashed' \| 'dotted'` |  |  | `'solid'` | 列表级连线样式，节点可用 'lineType' 覆盖。 |
| `class` | `string` |  |  | `''` |  |
| `style` | `string` |  |  |  |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'Timeline'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'Timeline'>>` |  |  |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `pendingDot` | `Snippet` |  |  |
| `dot` | `Snippet<[TimelineEntry]>` |  |  |
| `children` | `Snippet<[TimelineEntry]> \| Snippet` |  |  |

#### 组件级设计令牌（Component Tokens）

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `dotColor` | `--svadmin-timeline-dot-color` | `var(--primary)` | 时间轴节点默认圆点色 |
| `lineColor` | `--svadmin-timeline-line-color` | `var(--border)` | 时间轴连线默认颜色 |

### TimelineItem

- 包入口：`@svadmin/ui/primitives` · 源码：`packages/ui/src/components/TimelineItem.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `label` | `string` |  |  |  |  |
| `time` | `string` |  |  |  |  |
| `title` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `tone` | `'neutral' \| 'info' \| 'success' \| 'warning' \| 'danger'` |  |  | `'neutral'` |  |
| `active` | `boolean` |  |  | `false` |  |
| `dotColor` | `string` |  |  |  |  |
| `lineType` | `'solid' \| 'dashed' \| 'dotted'` |  |  |  |  |
| `lineColor` | `string` |  |  |  |  |
| `side` | `'left' \| 'right'` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `dot` | `Snippet` |  |  |
| `children` | `Snippet` |  |  |

### TimelineItemNode

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/TimelineItem.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `label` | `string` |  |  |  |  |
| `time` | `string` |  |  |  |  |
| `title` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `tone` | `'neutral' \| 'info' \| 'success' \| 'warning' \| 'danger'` |  |  | `'neutral'` |  |
| `active` | `boolean` |  |  | `false` |  |
| `dotColor` | `string` |  |  |  |  |
| `lineType` | `'solid' \| 'dashed' \| 'dotted'` |  |  |  |  |
| `lineColor` | `string` |  |  |  |  |
| `side` | `'left' \| 'right'` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `dot` | `Snippet` |  |  |
| `children` | `Snippet` |  |  |

### TimePicker

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/TimePicker.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `value` | `string \| null` |  | $bindable | `null` |  |
| `defaultValue` | `string \| null` |  |  |  |  |
| `panel` | `boolean` |  |  | `true` |  |
| `disableConfirm` | `boolean` |  |  | `false` |  |
| `allowClear` | `boolean` |  |  | `true` |  |
| `showSecond` | `boolean` |  |  |  |  |
| `format` | `string` |  |  |  |  |
| `placeholder` | `string` |  |  |  |  |
| `hourStep` | `number` |  |  | `1` |  |
| `minuteStep` | `number` |  |  | `1` |  |
| `secondStep` | `number` |  |  | `1` |  |
| `use12Hours` | `boolean` |  |  | `false` |  |
| `locale` | `string` |  |  |  |  |
| `disabledHours` | `(() => number[])` |  |  |  |  |
| `disabledMinutes` | `((selectedHour: number) => number[])` |  |  |  |  |
| `disabledSeconds` | `((selectedHour: number, selectedMinute: number) => number[])` |  |  |  |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'TimePicker'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'TimePicker'>>` |  |  |  |  |
| `style` | `string` |  |  |  |  |
| `disabled` | `unknown` |  |  |  |  |
| `class` | `unknown` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `((value: string \| null) => void)` |  |  |
| `onChange` | `((value: string \| null) => void)` |  |  |

### TimePickerPanel

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/TimePickerPanel.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `value` | `string \| null` |  |  |  |  |
| `showSecond` | `boolean` |  |  | `true` |  |
| `hourStep` | `number` |  |  | `1` |  |
| `minuteStep` | `number` |  |  | `1` |  |
| `secondStep` | `number` |  |  | `1` |  |
| `use12Hours` | `boolean` |  |  | `false` |  |
| `locale` | `string` |  |  |  |  |
| `disabledHours` | `(() => number[])` |  |  |  |  |
| `disabledMinutes` | `((selectedHour: number) => number[])` |  |  |  |  |
| `disabledSeconds` | `((selectedHour: number, selectedMinute: number) => number[])` |  |  |  |  |
| `hideFooter` | `boolean` |  |  | `false` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `((value: string) => void)` |  |  |
| `onconfirm` | `((value: string) => void)` |  |  |

### TimeRangePicker

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/TimeRangePicker.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `value` | `TimeRangeValue \| null` |  | $bindable | `null` |  |
| `panel` | `boolean` |  |  | `true` |  |
| `disableConfirm` | `boolean` |  |  | `false` |  |
| `showSecond` | `boolean` |  |  | `true` |  |
| `hourStep` | `number` |  |  | `1` |  |
| `minuteStep` | `number` |  |  | `1` |  |
| `secondStep` | `number` |  |  | `1` |  |
| `use12Hours` | `boolean` |  |  | `false` |  |
| `format` | `string` |  |  |  |  |
| `placeholder` | `[string, string]` |  |  |  |  |
| `order` | `boolean` |  |  | `true` |  |
| `allowClear` | `boolean` |  |  | `true` |  |
| `disabled` | `boolean` |  |  |  |  |
| `size` | `'mini' \| 'small' \| 'default' \| 'large'` |  |  |  |  |
| `variant` | `ControlVariant` |  |  |  |  |
| `status` | `'error' \| 'warning' \| 'normal'` |  |  | `'normal'` |  |
| `invalid` | `boolean` |  |  | `false` |  |
| `disabledHours` | `() => number[]` |  |  |  |  |
| `disabledMinutes` | `(selectedHour: number) => number[]` |  |  |  |  |
| `disabledSeconds` | `(selectedHour: number, selectedMinute: number) => number[]` |  |  |  |  |
| `locale` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `((value: TimeRangeValue) => void)` |  |  |
| `onChange` | `((value: TimeRangeValue) => void)` |  |  |

### TimeTravelDiff

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/SnapshotTimelineReplay.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `revisions` | `SnapshotRevision[]` |  |  | `[]` |  |
| `title` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onApplyRollback` | `((revision: SnapshotRevision) => void)` |  |  |

### TinyArea

- 包入口：`@svadmin/charts` · 源码：`packages/charts/src/components/TinyArea.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `data` | `number[]` |  |  | `[]` |  |
| `width` | `number` |  |  | `140` |  |
| `height` | `number` |  |  | `36` |  |
| `color` | `string` |  |  | `'var(--primary)'` |  |
| `strokeWidth` | `number` |  |  | `1.75` |  |
| `loading` | `boolean` |  |  | `false` |  |
| `error` | `string \| boolean \| Error \| null` |  |  | `null` |  |
| `empty` | `boolean` |  |  | `false` |  |
| `emptyText` | `string` |  |  |  |  |
| `locale` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onretry` | `(() => void)` |  |  |

### TinyColumn

- 包入口：`@svadmin/charts` · 源码：`packages/charts/src/components/TinyColumn.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `data` | `number[]` |  |  | `[]` |  |
| `width` | `number` |  |  | `140` |  |
| `height` | `number` |  |  | `36` |  |
| `color` | `string` |  |  | `'var(--primary)'` |  |
| `loading` | `boolean` |  |  | `false` |  |
| `error` | `string \| boolean \| Error \| null` |  |  | `null` |  |
| `empty` | `boolean` |  |  | `false` |  |
| `emptyText` | `string` |  |  |  |  |
| `locale` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onretry` | `(() => void)` |  |  |

### TinyLine

- 包入口：`@svadmin/charts` · 源码：`packages/charts/src/components/TinyLine.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `data` | `number[]` |  |  | `[]` |  |
| `width` | `number` |  |  | `140` |  |
| `height` | `number` |  |  | `36` |  |
| `color` | `string` |  |  | `'var(--primary)'` |  |
| `strokeWidth` | `number` |  |  | `1.75` |  |
| `loading` | `boolean` |  |  | `false` |  |
| `error` | `string \| boolean \| Error \| null` |  |  | `null` |  |
| `empty` | `boolean` |  |  | `false` |  |
| `emptyText` | `string` |  |  |  |  |
| `locale` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onretry` | `(() => void)` |  |  |

### TinyProgress

- 包入口：`@svadmin/charts` · 源码：`packages/charts/src/components/TinyProgress.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `percent` | `number` |  |  | `0.65` |  |
| `width` | `number` |  |  | `140` |  |
| `height` | `number` |  |  | `14` |  |
| `color` | `string` |  |  | `'var(--primary)'` |  |
| `trackColor` | `string` |  |  | `'var(--muted)'` |  |
| `showLabel` | `boolean` |  |  | `false` |  |
| `label` | `string` |  |  |  |  |
| `locale` | `string` |  |  |  |  |
| `loading` | `boolean` |  |  | `false` |  |
| `error` | `string \| boolean \| Error \| null` |  |  | `null` |  |
| `empty` | `boolean` |  |  | `false` |  |
| `emptyText` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onretry` | `(() => void)` |  |  |

### TinySparkline

- 包入口：`@svadmin/charts` · 源码：`packages/charts/src/components/TinySparkline.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `variant` | `'line' \| 'area' \| 'column' \| 'ring'` |  |  | `'line'` |  |
| `data` | `number[]` |  |  | `[]` |  |
| `percent` | `number` |  |  | `0.65` |  |
| `width` | `number` |  |  | `140` |  |
| `height` | `number` |  |  | `36` |  |
| `color` | `string` |  |  | `'var(--primary)'` |  |
| `strokeWidth` | `number` |  |  | `1.75` |  |
| `componentName` | `string` |  |  |  |  |
| `loading` | `boolean` |  |  | `false` |  |
| `error` | `string \| boolean \| Error \| null` |  |  | `null` |  |
| `empty` | `boolean` |  |  | `false` |  |
| `emptyText` | `string` |  |  |  |  |
| `locale` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onretry` | `(() => void)` |  |  |

### Title

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/Typography.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `level` | `TitleLevel` |  |  | `1` |  |
| `heading` | `TitleLevel` |  |  |  |  |
| `text` | `string` |  | $bindable | `''` |  |
| `type` | `TypographyType` |  |  | `'default'` |  |
| `bold` | `boolean` |  |  | `false` |  |
| `disabled` | `boolean` |  |  | `false` |  |
| `italic` | `boolean` |  |  | `false` |  |
| `underline` | `boolean` |  |  | `false` |  |
| `delete` | `boolean` |  |  | `false` |  |
| `mark` | `boolean` |  |  | `false` |  |
| `code` | `boolean` |  |  | `false` |  |
| `blockquote` | `boolean` |  |  | `false` |  |
| `spacing` | `'default' \| 'close'` |  |  | `'default'` |  |
| `copyable` | `boolean` |  |  | `false` |  |
| `editable` | `boolean` |  |  | `false` |  |
| `ellipsis` | `boolean \| TypographyEllipsisConfig` |  |  | `false` |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'Typography'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'Typography'>>` |  |  |  |  |
| `style` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `((text: string) => void)` |  |  |
| `oncopied` | `(text: string) => void` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### TlsCertExpiryRadar

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/SslCertificateMonitorCard.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `certificate` | `SslCertificateData` | 是 |  |  | SSL/TLS 证书监控数据 |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onTriggerAutoRenew` | `(certId: string) => void \| Promise<void>` |  | 自动续期触发回调 |
| `onRecheckChain` | `(certId: string) => void \| Promise<void>` |  | 重新扫描证书链状态回调 |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  | 自定义操作栏插槽 |

### Toast

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/Toast.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `placement` | `'top' \| 'bottom'` |  |  |  |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'Toast'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'Toast'>>` |  |  |  |  |

### TooltipButton

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/TooltipButton.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `tooltip` | `string` | 是 |  |  |  |
| `href` | `string` |  |  |  |  |
| `target` | `string` |  |  |  |  |
| `rel` | `string` |  |  |  |  |
| `variant` | `'default' \| 'destructive' \| 'outline' \| 'secondary' \| 'ghost' \| 'link'` |  |  | `'ghost'` |  |
| `size` | `'default' \| 'sm' \| 'lg' \| 'icon' \| 'icon-sm'` |  |  | `'icon'` |  |
| `side` | `'top' \| 'right' \| 'bottom' \| 'left'` |  |  | `'top'` |  |
| `color` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |
| `type` | `ButtonProps['type']` |  |  | `'button'` |  |
| `disabled` | `unknown` |  |  | `false` |  |
| `tabindex` | `unknown` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onclick` | `(e: MouseEvent) => void` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` | 是 |  |

#### 组件级设计令牌（Component Tokens）

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `bg` | `--svadmin-tooltip-bg` | `var(--color-tooltip-bg, var(--svadmin-ink))` | 文字气泡背景色 |
| `radius` | `--svadmin-tooltip-radius` | `var(--border-radius-small, 2px)` | 文字气泡圆角 |

### TooltipSingletonGroup

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/TooltipSingletonGroup.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `openDelayMs` | `number` |  |  | `180` |  |
| `closeDelayMs` | `number` |  |  | `90` |  |
| `warmGraceMs` | `number` |  |  | `320` |  |
| `offsetPx` | `number` |  |  | `8` |  |
| `placement` | `'top' \| 'bottom' \| 'left' \| 'right'` |  |  | `'top'` |  |
| `transitionDurationMs` | `number` |  |  | `160` |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'TooltipSingleton'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'TooltipSingleton'>>` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet<[TooltipSingletonContextValue]>` |  |  |

### TopProgressBar

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/TopProgressBar.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `value` | `number \| null` |  |  |  | 0–100 progress. Leave undefined for an idle/hidden bar. |
| `indeterminate` | `boolean` |  |  | `false` | Renders an animated unknown-progress bar regardless of 'value'. |
| `height` | `number` |  |  | `3` | Bar thickness in pixels. |
| `fixed` | `boolean` |  |  | `true` | Pins the bar to the top edge of the viewport. |
| `ariaLabel` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

### Tour

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/Tour.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `steps` | `TourStep[]` | 是 |  |  |  |
| `open` | `boolean` |  | $bindable | `false` |  |
| `visible` | `boolean` |  |  |  |  |
| `defaultVisible` | `boolean` |  |  |  |  |
| `current` | `number` |  | $bindable | `0` |  |
| `defaultCurrent` | `number` |  |  |  |  |
| `mask` | `boolean` |  |  | `true` |  |
| `maskClosable` | `boolean` |  |  | `true` |  |
| `closable` | `boolean` |  |  | `false` |  |
| `indicators` | `boolean` |  |  | `true` | Show interactive step-dot indicators in the footer when multiple steps exist. |
| `type` | `'default' \| 'primary'` |  |  | `'default'` |  |
| `title` | `string` |  |  |  |  |
| `nextText` | `string` |  |  |  |  |
| `previousText` | `string` |  |  |  |  |
| `finishText` | `string` |  |  |  |  |
| `skipText` | `string` |  |  |  |  |
| `beforeStepChange` | `TourStepGuard` |  |  |  | Optional async guard executed before committing a step change; return 'false' to cancel. |
| `waitForTargetMs` | `number` |  |  |  | Bounded wait in ms for async target DOM mount before measuring spotlight (default 1200). |
| `storageKey` | `string` |  |  |  |  |
| `portal` | `boolean \| HTMLElement \| string` |  |  | `true` |  |
| `arrow` | `boolean` |  |  | `true` |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'Tour'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'Tour'>>` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |
| `style` | `string` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onFinish` | `() => void` |  |  |
| `onfinish` | `() => void` |  |  |
| `onClose` | `() => void` |  |  |
| `onclose` | `() => void` |  |  |
| `onChange` | `(index: number) => void` |  |  |
| `onstepchange` | `(index: number) => void` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet<[TourStep, number]>` |  |  |

### TourGuide

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/Tour.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `steps` | `TourStep[]` | 是 |  |  |  |
| `open` | `boolean` |  | $bindable | `false` |  |
| `visible` | `boolean` |  |  |  |  |
| `defaultVisible` | `boolean` |  |  |  |  |
| `current` | `number` |  | $bindable | `0` |  |
| `defaultCurrent` | `number` |  |  |  |  |
| `mask` | `boolean` |  |  | `true` |  |
| `maskClosable` | `boolean` |  |  | `true` |  |
| `closable` | `boolean` |  |  | `false` |  |
| `indicators` | `boolean` |  |  | `true` | Show interactive step-dot indicators in the footer when multiple steps exist. |
| `type` | `'default' \| 'primary'` |  |  | `'default'` |  |
| `title` | `string` |  |  |  |  |
| `nextText` | `string` |  |  |  |  |
| `previousText` | `string` |  |  |  |  |
| `finishText` | `string` |  |  |  |  |
| `skipText` | `string` |  |  |  |  |
| `beforeStepChange` | `TourStepGuard` |  |  |  | Optional async guard executed before committing a step change; return 'false' to cancel. |
| `waitForTargetMs` | `number` |  |  |  | Bounded wait in ms for async target DOM mount before measuring spotlight (default 1200). |
| `storageKey` | `string` |  |  |  |  |
| `portal` | `boolean \| HTMLElement \| string` |  |  | `true` |  |
| `arrow` | `boolean` |  |  | `true` |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'Tour'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'Tour'>>` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |
| `style` | `string` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onFinish` | `() => void` |  |  |
| `onfinish` | `() => void` |  |  |
| `onClose` | `() => void` |  |  |
| `onclose` | `() => void` |  |  |
| `onChange` | `(index: number) => void` |  |  |
| `onstepchange` | `(index: number) => void` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet<[TourStep, number]>` |  |  |

### TrafficTopologyInspector

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/TrafficTopologyInspector.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `nodes` | `TopologyNode[]` |  |  | `[]` | 拓扑节点列表 |
| `edges` | `TopologyEdge[]` |  |  | `[]` | 节点间流量调用关系边 |
| `title` | `string` |  |  | `'多云微服务实时流量拓扑与链路监控'` | 标题 |
| `readonly` | `boolean` |  |  | `false` | 是否只读（不可切换节点旁路切流） |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onToggleBypass` | `(nodeId: string, bypassed: boolean) => void` |  | 节点旁路切流切换回调 |
| `onSelectNode` | `(nodeId: string) => void` |  | 选中节点回调 |
| `onRefresh` | `() => void \| Promise<void>` |  | 刷新拓扑数据回调 |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  | 自定义操作插槽 |

### Transfer

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/Transfer.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `id` | `string` |  |  |  |  |
| `labelledby` | `string` |  |  |  |  |
| `describedby` | `string` |  |  |  |  |
| `invalid` | `boolean` |  |  | `false` |  |
| `status` | `'normal' \| 'error' \| 'warning'` |  |  | `'normal'` |  |
| `selectAllLabels` | `[string, string]` |  |  |  |  |
| `dataSource` | `TransferItem[]` |  |  | `[]` |  |
| `data` | `TransferItem[]` |  |  |  |  |
| `targetKeys` | `(string \| number)[]` |  | $bindable | `[]` |  |
| `defaultTargetKeys` | `(string \| number)[]` |  |  |  |  |
| `selectedKeys` | `(string \| number)[]` |  | $bindable |  |  |
| `titles` | `[string, string]` |  |  |  |  |
| `titleText` | `[string, string]` |  |  |  |  |
| `operations` | `[string, string]` |  |  |  |  |
| `showSelectAll` | `boolean` |  |  | `true` |  |
| `searchable` | `boolean` |  |  | `true` |  |
| `showSearch` | `boolean` |  |  |  |  |
| `oneWay` | `boolean` |  |  | `false` |  |
| `simple` | `boolean` |  |  | `false` |  |
| `disabled` | `boolean` |  |  |  |  |
| `size` | `'mini' \| 'small' \| 'default' \| 'large'` |  |  |  |  |
| `pagination` | `boolean \| { pageSize?: number }` |  |  | `false` |  |
| `virtual` | `boolean` |  |  |  | 10k+ 大数据量双栏虚拟滚动（未启用分页且列表项 >= virtualThreshold 时自动开启，传 false 可关闭） |
| `virtualThreshold` | `number` |  |  | `100` |  |
| `virtualItemHeight` | `number` |  |  | `34` |  |
| `virtualViewportHeight` | `number` |  |  | `200` |  |
| `targetSortable` | `boolean` |  |  |  | 右栏目标项支持拖拽排序（'draggable' 为兼容别名） |
| `draggable` | `boolean` |  |  |  |  |
| `filterOption` | `((query: string, item: TransferItem) => boolean)` |  |  |  |  |
| `class` | `string` |  |  |  |  |
| `style` | `string` |  |  |  |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'Transfer'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'Transfer'>>` |  |  |  |  |
| `onChange` | `TransferChangeHandler` |  |  |  |  |
| `onchange` | `TransferChangeHandler` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onSelectChange` | `(( sourceSelectedKeys: (string \| number)[], targetSelectedKeys: (string \| number)[] ) => void)` |  |  |
| `onSearch` | `((direction: 'left' \| 'right', value: string) => void)` |  |  |
| `onTargetReorder` | `((nextTargetKeys: (string \| number)[], movedKey: string \| number) => void)` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `footer` | `Snippet<[{ direction: 'left' \| 'right' }]>` |  |  |
| `children` | `Snippet<[TransferBodyContext]>` |  |  |
| `listBody` | `Snippet<[TransferBodyContext]>` |  |  |
| `renderItem` | `Snippet<[{ item: TransferItem; direction: 'left' \| 'right' }]>` |  |  |

#### 组件级设计令牌（Component Tokens）

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `panelBg` | `--svadmin-transfer-panel-bg` | `var(--card)` | 穿梭框面板背景色 |
| `panelBorderColor` | `--svadmin-transfer-panel-border-color` | `var(--border)` | 穿梭框面板边框色 |
| `panelHeight` | `--svadmin-transfer-panel-height` | `18rem` | 穿梭框面板高度 |
| `itemSelectedBg` | `--svadmin-transfer-item-selected-bg` | `color-mix(in oklch, var(--primary) 10%, transparent)` | 穿梭框选中项背景色 |

### TranslationManager

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/I18nStudio.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `dictionaries` | `Record<string, Record<string, string>>` |  |  | `{}` | Map of locale to translation dictionary records |
| `sourceLocale` | `string` |  |  | `'zh-CN'` | Active source locale for reference (default: 'zh-CN') |
| `targetLocale` | `string` |  |  | `'en-US'` | Active target locale being translated (default: 'en-US') |
| `locales` | `string[]` |  |  | `['zh-CN', 'en-US', 'ja-JP', 'fr-FR']` | Supported locales list |
| `allowLiveApply` | `boolean` |  |  | `true` | Whether to allow hot-reloading translations directly into current runtime memory |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onSave` | `(dictionaries: Record<string, Record<string, string>>) => void \| Promise<void>` |  | Callback when user saves all translation modifications |
| `onApplyLive` | `(locale: string, dict: Record<string, string>) => void` |  | Callback when user live-applies translations |
| `onExport` | `(locale: string, dict: Record<string, string>) => void` |  | Callback when user exports dictionary |
| `onImport` | `(locale: string, dict: Record<string, string>) => void` |  | Callback when user imports dictionary |

### Tree

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/Tree.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `nodes` | `TreeNode[]` |  | $bindable | `[]` |  |
| `data` | `TreeNode[]` |  |  |  |  |
| `treeData` | `TreeNode[]` |  |  |  |  |
| `size` | `'mini' \| 'small' \| 'default' \| 'large'` |  |  |  |  |
| `blockNode` | `boolean` |  |  | `false` |  |
| `expandedKeys` | `string[]` |  | $bindable | `undefined` | Controlled expansion; omit for uncontrolled behavior. |
| `defaultExpandedKeys` | `string[]` |  |  |  |  |
| `selectedKeys` | `string[]` |  | $bindable | `[]` |  |
| `defaultSelectedKeys` | `string[]` |  |  |  |  |
| `checkedKeys` | `string[]` |  | $bindable | `[]` |  |
| `defaultCheckedKeys` | `string[]` |  |  |  |  |
| `checkable` | `boolean` |  |  | `false` |  |
| `checkStrictly` | `boolean` |  |  | `false` | 严格模式：复选框不再父子级联或产生半选状态 |
| `checkedStrategy` | `'all' \| 'parent' \| 'child'` |  |  | `'all'` |  |
| `selectable` | `boolean` |  |  | `true` |  |
| `actionOnClick` | `'expand' \| 'check'` |  |  |  |  |
| `expandOnDoubleClick` | `boolean` |  |  | `false` |  |
| `multiple` | `boolean` |  |  | `false` |  |
| `defaultExpandAll` | `boolean` |  |  | `false` |  |
| `showLine` | `boolean` |  |  | `false` |  |
| `draggable` | `TreeDraggableConfig` |  |  | `false` |  |
| `allowDrop` | `(info: TreeDragInfo) => boolean` |  |  |  |  |
| `disabled` | `boolean` |  |  |  |  |
| `searchValue` | `string` |  |  | `''` |  |
| `filterTreeNode` | `(node: TreeNode, query: string) => boolean` |  |  |  |  |
| `highlightSearch` | `boolean` |  |  | `true` |  |
| `virtual` | `boolean` |  |  |  | 启用树节点虚拟滚动（'virtualized' 的简写别名；显式设为 'true' 时无视阈值立即启用虚拟视口）。 |
| `virtualHeight` | `number` |  |  |  |  |
| `virtualized` | `boolean` |  |  | `false` |  |
| `virtualThreshold` | `number` |  |  | `50` |  |
| `itemHeight` | `number` |  |  | `32` |  |
| `viewportHeight` | `number` |  |  | `320` |  |
| `fieldNames` | `TreeFieldNames` |  |  |  |  |
| `loadChildren` | `(node: TreeNode) => Promise<TreeNode[]>` |  |  |  |  |
| `loadMore` | `(node: TreeNode) => Promise<TreeNode[]>` |  |  |  |  |
| `emptyText` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |
| `style` | `string` |  |  |  |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'Tree'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'Tree'>>` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onexpand` | `(keys: string[]) => void` |  |  |
| `onExpand` | `(keys: string[]) => void` |  |  |
| `onselect` | `(keys: string[], nodes: TreeNode[]) => void` |  |  |
| `onSelect` | `(keys: string[], nodes: TreeNode[]) => void` |  |  |
| `oncheck` | `(keys: string[], info: TreeCheckInfo) => void` |  |  |
| `onCheck` | `(keys: string[], info: TreeCheckInfo) => void` |  |  |
| `onload` | `(id: string, children: TreeNode[]) => void` |  |  |
| `onLoad` | `(id: string, children: TreeNode[]) => void` |  |  |
| `ondragend` | `(info: TreeDragInfo) => void` |  |  |
| `ondrop` | `(info: TreeDragInfo) => void` |  |  |
| `onDrop` | `((info: TreeDragInfo) => void)` |  |  |
| `onDragStart` | `((node: TreeNode) => void)` |  |  |
| `onDragEnd` | `((info?: TreeDragInfo) => void)` |  |  |
| `ondoubleclick` | `((node: TreeNode) => void)` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `icon` | `Snippet<[{ node: TreeNode; expanded: boolean }]>` |  |  |
| `titleRender` | `Snippet<[TreeNode]>` |  |  |
| `extra` | `Snippet<[TreeNode]>` |  |  |

#### 组件级设计令牌（Component Tokens）

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `nodeHeight` | `--svadmin-tree-node-height` | `2rem` | 树节点默认行高 |
| `nodeHoverBg` | `--svadmin-tree-node-hover-bg` | `var(--svadmin-fill-2, var(--muted))` | 树节点悬停背景色 |
| `nodeSelectedBg` | `--svadmin-tree-node-selected-bg` | `var(--svadmin-fill-2, var(--muted))` | 树节点选中背景色 |
| `nodeSelectedColor` | `--svadmin-tree-node-selected-color` | `var(--primary)` | 树节点选中文字色 |

### TreemapChart

- 包入口：`@svadmin/charts` · 源码：`packages/charts/src/components/TreemapChart.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `data` | `TreemapNode` | 是 |  |  |  |
| `config` | `ChartConfig` |  |  |  |  |
| `height` | `number` |  |  | `280` |  |
| `width` | `number` |  |  | `480` |  |
| `padding` | `number` |  |  | `2` |  |
| `colors` | `string[]` |  |  |  |  |
| `drillable` | `boolean` |  |  | `true` |  |
| `showTooltip` | `boolean` |  |  | `true` |  |
| `showExport` | `boolean` |  |  | `false` |  |
| `showDataTable` | `boolean` |  |  | `false` |  |
| `exportFilename` | `string` |  |  | `'treemap-chart'` |  |
| `loading` | `boolean` |  |  | `false` |  |
| `error` | `string \| boolean \| Error \| null` |  |  | `null` |  |
| `emptyText` | `string` |  |  |  |  |
| `locale` | `string` |  |  |  |  |
| `dir` | `ChartDir` |  |  |  |  |
| `format` | `(value: number) => string` |  |  | `(value: number) => value.toLocaleString()` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onretry` | `() => void` |  |  |
| `onselect` | `(node: TreemapNode) => void` |  |  |
| `onSelect` | `(node: TreemapNode) => void` |  |  |

### TreeSelect

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/TreeSelect.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `id` | `string` |  |  |  |  |
| `ariaLabel` | `string` |  |  |  |  |
| `describedby` | `string` |  |  |  |  |
| `invalid` | `boolean` |  |  | `false` |  |
| `options` | `TreeSelectOption[]` |  | $bindable | `[]` |  |
| `fallbackLabels` | `Readonly<Record<string, string>>` |  |  |  |  |
| `resolveMissingLabels` | `((missingValues: readonly string[]) => Promise<Readonly<Record<string, string>>> \| Readonly<Record<string, string>>)` |  |  |  |  |
| `treeData` | `TreeSelectOption[]` |  |  |  |  |
| `data` | `TreeSelectOption[]` |  |  |  |  |
| `treeDataSimpleMode` | `TreeDataSimpleMode` |  |  |  |  |
| `multiple` | `boolean` |  |  | `false` |  |
| `treeCheckable` | `boolean` |  |  | `false` |  |
| `maxCount` | `number` |  |  |  |  |
| `checkStrictly` | `boolean` |  |  | `false` |  |
| `treeCheckStrictly` | `boolean` |  |  |  |  |
| `searchDebounceMs` | `number` |  |  | `0` |  |
| `placeholder` | `string` |  |  |  |  |
| `searchable` | `boolean` |  |  | `true` |  |
| `showSearch` | `boolean` |  |  |  |  |
| `onlyLeafSelectable` | `boolean` |  |  | `false` |  |
| `disabled` | `boolean` |  |  |  |  |
| `showCheckedStrategy` | `CheckedStrategy` |  |  | `'child'` |  |
| `checkedStrategy` | `'all' \| 'parent' \| 'child'` |  |  |  |  |
| `allowClear` | `boolean` |  |  | `true` |  |
| `loadChildren` | `((node: TreeSelectOption) => Promise<TreeSelectOption[]>)` |  |  |  |  |
| `loadMore` | `((node: TreeSelectOption) => Promise<TreeSelectOption[]>)` |  |  |  |  |
| `virtualized` | `boolean` |  |  | `true` |  |
| `itemHeight` | `number` |  |  | `36` |  |
| `viewportHeight` | `number` |  |  | `280` |  |
| `size` | `'mini' \| 'small' \| 'default' \| 'large'` |  |  |  |  |
| `variant` | `ControlVariant` |  |  |  |  |
| `fieldNames` | `TreeFieldNames` |  |  |  |  |
| `class` | `string` |  |  |  |  |
| `value` | `TreeSelectEmitValue` |  | $bindable | `undefined` |  |
| `defaultValue` | `TreeSelectEmitValue` |  |  |  |  |
| `maxTagCount` | `number \| 'responsive'` |  |  |  |  |
| `status` | `'error' \| 'warning' \| 'normal'` |  |  | `'normal'` |  |
| `labelInValue` | `boolean` |  |  | `false` |  |
| `maxTagPlaceholder` | `((omittedValues: { value: string \| number; label: string }[]) => string) \| Snippet<[{ value: string \| number; label: string }[]]>` |  |  |  |  |
| `treeLine` | `boolean` |  |  | `false` |  |
| `defaultExpandAll` | `boolean` |  |  | `false` |  |
| `expandedKeys` | `(string \| number)[]` |  | $bindable | `undefined` |  |
| `defaultExpandedKeys` | `(string \| number)[]` |  |  |  |  |
| `filterTreeNode` | `boolean \| ((inputValue: string, treeNode: SelectOption) => boolean)` |  |  |  |  |
| `loading` | `boolean` |  |  | `false` |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'TreeSelect'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'TreeSelect'>>` |  |  |  |  |
| `style` | `string` |  |  |  |  |
| `onchange` | `unknown` |  |  |  |  |
| `onChange` | `unknown` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onMaxCountExceed` | `((attemptedKeys: (string \| number)[], maxCount: number) => void)` |  |  |
| `onSearch` | `((query: string) => void \| Promise<void>)` |  |  |
| `onTreeExpand` | `((keys: (string \| number)[]) => void)` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `tagRender` | `Snippet<[{ value: string \| number; label: string; closable: boolean; onClose: () => void }]>` |  |  |

#### 组件级设计令牌（Component Tokens）

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `nodeHeight` | `--svadmin-tree-node-height` | `2rem` | 树节点默认行高 |
| `nodeHoverBg` | `--svadmin-tree-node-hover-bg` | `var(--svadmin-fill-2, var(--muted))` | 树节点悬停背景色 |
| `nodeSelectedBg` | `--svadmin-tree-node-selected-bg` | `var(--svadmin-fill-2, var(--muted))` | 树节点选中背景色 |
| `nodeSelectedColor` | `--svadmin-tree-node-selected-color` | `var(--primary)` | 树节点选中文字色 |

### TreeTable

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/TreeTable.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `data` | `Record<string, unknown>[]` |  |  | `[]` |  |
| `columns` | `TreeTableColumn[]` |  |  | `[]` |  |
| `primaryKey` | `string` |  |  | `'id'` |  |
| `childrenKey` | `string` |  |  | `'children'` |  |
| `selectable` | `boolean` |  |  | `false` |  |
| `selectedKeys` | `(string \| number)[]` |  | $bindable | `[]` |  |
| `scopeKey` | `string \| number` |  |  |  |  |
| `ariaLabel` | `string` |  |  |  |  |
| `loading` | `boolean` |  |  | `false` |  |
| `disabled` | `boolean` |  |  | `false` |  |
| `error` | `string` |  |  |  |  |
| `filterText` | `string` |  | $bindable | `''` |  |
| `filterable` | `boolean` |  |  | `false` |  |
| `filterPlaceholder` | `string` |  |  |  |  |
| `filterKeys` | `string[]` |  |  |  |  |
| `sort` | `TreeTableSort` |  | $bindable |  |  |
| `page` | `number` |  | $bindable | `1` |  |
| `pageSize` | `number` |  |  | `0` |  |
| `loadChildren` | `(record: Record<string, unknown>, id: TreeTableId) => Promise<Record<string, unknown>[]>` |  |  |  |  |
| `canLoadChildren` | `(record: Record<string, unknown>) => boolean` |  |  |  |  |
| `virtualized` | `boolean` |  |  | `false` |  |
| `height` | `number` |  |  | `360` |  |
| `rowHeight` | `number` |  |  | `40` |  |
| `overscan` | `number` |  |  | `4` |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'TreeTable'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'TreeTable'>>` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onselect` | `(selectedKeys: (string \| number)[]) => void` |  |  |
| `onRetry` | `() => void` |  |  |
| `onsortchange` | `(sort: TreeTableSort) => void` |  |  |
| `onpagechange` | `(page: number) => void` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `rowActions` | `Snippet<[{ record: Record<string, unknown>; id: string \| number }]>` |  |  |
| `customCell` | `Snippet<[{ column: TreeTableColumn; record: Record<string, unknown>; value: unknown }]>` |  |  |

#### 组件级设计令牌（Component Tokens）

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `headerBg` | `--svadmin-table-header-bg` | `var(--muted)` | 表头背景色 |
| `headerColor` | `--svadmin-table-header-color` | `var(--foreground)` | 表头文字色 |
| `headerHeight` | `--svadmin-table-header-height` | `var(--svadmin-table-head-h)` | 表头行高 |
| `rowHeight` | `--svadmin-table-row-height` | `var(--svadmin-row-h)` | 表格数据行高 |
| `rowBg` | `--svadmin-table-row-bg` | `var(--card)` | 表格数据行背景色 |
| `rowHoverBg` | `--svadmin-table-row-hover-bg` | `var(--svadmin-fill-1, var(--background))` | 表格行悬停背景色 |
| `rowSelectedBg` | `--svadmin-table-row-selected-bg` | `var(--accent)` | 表格选中行背景色 |
| `borderColor` | `--svadmin-table-border-color` | `var(--border)` | 表格分割线颜色 |
| `cellFontSize` | `--svadmin-table-cell-font-size` | `var(--svadmin-text-body)` | 表格单元格字号 |

### TreeTransfer

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/TreeTransfer.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `dataSource` | `TreeTransferItem[]` |  |  | `[]` |  |
| `data` | `TreeTransferItem[]` |  |  |  |  |
| `treeData` | `TreeTransferItem[]` |  |  |  |  |
| `treeDataSimpleMode` | `TreeDataSimpleMode` |  |  |  |  |
| `targetKeys` | `(string \| number)[]` |  | $bindable | `[]` |  |
| `defaultTargetKeys` | `(string \| number)[]` |  |  |  |  |
| `titles` | `[string, string]` |  |  |  |  |
| `showSearch` | `boolean` |  |  | `false` |  |
| `searchPlaceholder` | `[string, string] \| string` |  |  |  |  |
| `disabled` | `boolean` |  |  |  |  |
| `oneWay` | `boolean` |  |  | `false` |  |
| `checkStrictly` | `boolean` |  |  | `false` |  |
| `checkedStrategy` | `TreeCheckedStrategy` |  |  | `'child'` |  |
| `targetMode` | `'list' \| 'tree'` |  |  | `'list'` |  |
| `virtual` | `boolean` |  |  |  | 10k+ 节点双栏虚拟滚动（节点数 >= virtualThreshold 时自动启用，传 false 可关闭） |
| `virtualThreshold` | `number` |  |  | `80` |  |
| `itemHeight` | `number` |  |  | `32` |  |
| `viewportHeight` | `number` |  |  | `256` |  |
| `emptyText` | `string` |  |  |  |  |
| `filterOption` | `((query: string, item: TreeTransferItem) => boolean)` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onChange` | `(( nextTargetKeys: (string \| number)[], direction: 'left' \| 'right', moveKeys: (string \| number)[], ) => void)` |  |  |
| `onchange` | `(( nextTargetKeys: (string \| number)[], direction: 'left' \| 'right', moveKeys: (string \| number)[], ) => void)` |  |  |

#### 组件级设计令牌（Component Tokens）

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `panelBg` | `--svadmin-transfer-panel-bg` | `var(--card)` | 穿梭框面板背景色 |
| `panelBorderColor` | `--svadmin-transfer-panel-border-color` | `var(--border)` | 穿梭框面板边框色 |
| `panelHeight` | `--svadmin-transfer-panel-height` | `18rem` | 穿梭框面板高度 |
| `itemSelectedBg` | `--svadmin-transfer-item-selected-bg` | `color-mix(in oklch, var(--primary) 10%, transparent)` | 穿梭框选中项背景色 |

### TreeTransferSelect

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/TreeTransferSelect.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `treeData` | `TreeTransferSelectNode[]` |  |  | `[]` |  |
| `targetKeys` | `string[]` |  | $bindable | `[]` |  |
| `sourceTitle` | `string` |  |  |  |  |
| `targetTitle` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onChange` | `((targetKeys: string[], targetNodes: TreeTransferSelectNode[]) => void)` |  |  |

### Trend

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/TrendIndicator.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `value` | `number \| string` |  |  |  | Current numeric or string value / rate (e.g. 12.5, '+12.5%', -3.2) |
| `prevValue` | `number` |  |  |  | Previous reference value to automatically compute percentage change |
| `direction` | `'up' \| 'down' \| 'neutral'` |  |  |  | Explicit direction override |
| `prefix` | `string` |  |  |  | Display prefix (e.g. 'YoY', '环比', 'MoM') |
| `suffix` | `string` |  |  | `'%'` | Display suffix (default: '%') |
| `precision` | `number` |  |  | `1` | Number of decimal places when auto computing rate (default: 1) |
| `showSign` | `boolean` |  |  | `true` | Whether to explicitly prefix positive numbers with '+' (default: true) |
| `reverseColor` | `boolean` |  |  | `false` | Invert color semantics (useful for error rate, latency, queue backlog where lower is better) |
| `variant` | `'text' \| 'badge' \| 'solid' \| 'icon'` |  |  | `'text'` | Visual style variant: 'text' (inline text), 'badge' (pill badge with subtle background), 'solid', 'icon' (compact icon only) |
| `size` | `'sm' \| 'md' \| 'lg'` |  |  | `'md'` | Size: 'sm' \| 'md' \| 'lg' |
| `showIcon` | `boolean` |  |  | `true` | Whether to render trending arrow icon (default: true) |
| `class` | `string` |  |  | `''` | Extra classes |

### TrendIndicator

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/TrendIndicator.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `value` | `number \| string` |  |  |  | Current numeric or string value / rate (e.g. 12.5, '+12.5%', -3.2) |
| `prevValue` | `number` |  |  |  | Previous reference value to automatically compute percentage change |
| `direction` | `'up' \| 'down' \| 'neutral'` |  |  |  | Explicit direction override |
| `prefix` | `string` |  |  |  | Display prefix (e.g. 'YoY', '环比', 'MoM') |
| `suffix` | `string` |  |  | `'%'` | Display suffix (default: '%') |
| `precision` | `number` |  |  | `1` | Number of decimal places when auto computing rate (default: 1) |
| `showSign` | `boolean` |  |  | `true` | Whether to explicitly prefix positive numbers with '+' (default: true) |
| `reverseColor` | `boolean` |  |  | `false` | Invert color semantics (useful for error rate, latency, queue backlog where lower is better) |
| `variant` | `'text' \| 'badge' \| 'solid' \| 'icon'` |  |  | `'text'` | Visual style variant: 'text' (inline text), 'badge' (pill badge with subtle background), 'solid', 'icon' (compact icon only) |
| `size` | `'sm' \| 'md' \| 'lg'` |  |  | `'md'` | Size: 'sm' \| 'md' \| 'lg' |
| `showIcon` | `boolean` |  |  | `true` | Whether to render trending arrow icon (default: true) |
| `class` | `string` |  |  | `''` | Extra classes |

### Trigger

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/Trigger.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `trigger` | `TriggerAction \| TriggerAction[]` |  |  | `'hover'` |  |
| `popupVisible` | `boolean` |  | $bindable | `undefined` |  |
| `defaultPopupVisible` | `boolean` |  |  | `false` |  |
| `position` | `TriggerPosition` |  |  | `'bottom'` |  |
| `popupAlign` | `TriggerPopupAlign` |  |  |  |  |
| `popupOffset` | `number` |  |  |  |  |
| `mouseEnterDelay` | `number` |  |  | `100` |  |
| `mouseLeaveDelay` | `number` |  |  | `100` |  |
| `autoFitPopupWidth` | `boolean` |  |  | `false` |  |
| `autoFitPopupMinWidth` | `boolean` |  |  | `false` |  |
| `autoFitPosition` | `boolean` |  |  | `true` |  |
| `alignPoint` | `boolean` |  |  | `false` |  |
| `safeTriangle` | `boolean` |  |  | `true` | 启用多级浮层光标斜移几何安全三角走廊（默认 'true'）。 |
| `unmountOnExit` | `boolean` |  |  | `true` |  |
| `showArrow` | `boolean` |  |  | `false` |  |
| `disabled` | `boolean` |  |  |  |  |
| `clickOutsideToClose` | `boolean` |  |  | `true` |  |
| `escToClose` | `boolean` |  |  | `true` |  |
| `getPopupContainer` | `GetPopupContainer` |  |  |  |  |
| `zIndex` | `number` |  |  |  |  |
| `topLayer` | `boolean` |  |  | `false` | 启用 W3C Open UI 原生 Top-Layer ('popover') 提升，彻底免疫祖先 'overflow: hidden' 与层级遮挡。 |
| `popoverMode` | `TriggerPopoverMode` |  |  |  | W3C Open UI Popover Top-Layer 模式（'auto' 轻量互斥 \| 'hint' 悬停提示层不关闭已有 auto 浮层 \| 'manual' 完全受控）。 |
| `interestInvoker` | `boolean` |  |  | `false` | 启用 W3C Open UI Interest Invokers 意图驻留与 Alt+ArrowUp / Escape 无焦点抢夺键盘预览。 |
| `interestDelay` | `number` |  |  | `320` |  |
| `loseInterestDelay` | `number` |  |  | `200` |  |
| `cssAnchor` | `boolean` |  |  | `false` | 启用渐进增强 CSS Anchor Positioning ('anchor-name' / 'position-anchor') 锚点关联。 |
| `positionTryFallbacks` | `boolean \| string` |  |  | `true` | W3C CSS Anchor Positioning 视口碰撞自动翻转栈（默认在 'cssAnchor' 开启时注入 'flip-block, flip-inline'）。 |
| `hideOnOverflow` | `boolean` |  |  | `false` | 锚点滚出滚动容器时是否应用 'position-visibility: no-overflow' 自动隐藏。 |
| `popupId` | `string` |  |  |  | 自定义浮层 DOM ID，可用于关联外部 W3C Invoker Commands 'commandfor'。 |
| `class` | `string` |  |  | `''` |  |
| `popupClass` | `string` |  |  | `''` |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'Trigger'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'Trigger'>>` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onVisibleChange` | `((visible: boolean) => void)` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `popup` | `Snippet` |  |  |
| `children` | `Snippet` |  |  |

### TwoFactorAuthPage

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/TwoFactorAuthPage.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `enrollmentProvider` | `MfaEnrollmentProvider` |  |  |  |  |

### TwoFactorStepper

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/content/TwoFactorStepper.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `current` | `number` | 是 |  |  |  |
| `steps` | `string[]` |  |  | `['Setup', 'Verify', 'Recovery']` |  |
| `class` | `string` |  |  | `''` |  |

### TwoPersonRuleModal

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/DualApprovalGate.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |  |
| `actionId` | `string` |  |  |  | Stable business action identifier supplied by the host/RPC layer. |
| `actionTitle` | `string` | 是 |  |  |  |
| `actionDescription` | `string` |  |  |  |  |
| `actionPayload` | `Record<string, unknown>` |  |  |  |  |
| `requiredRole` | `string` |  |  | `'合规主管 / Supervisor Admin'` |  |
| `defaultMode` | `ApprovalMode` |  |  | `'onsite'` |  |
| `allowModeSwitch` | `boolean` |  |  | `true` |  |
| `approvalState` | `DualApprovalState` |  |  | `'idle'` |  |
| `approvalError` | `string` |  |  |  |  |
| `remoteReviewUrl` | `string` |  |  |  |  |
| `verifyReviewer` | `((payload: ReviewerVerificationPayload) => Promise<boolean> \| boolean)` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onReviewRequest` | `((request: DualApprovalRequest) => Promise<void> \| void)` |  | Submit a review intent; the host must update approvalState from the FA RPC result. |
| `onRemoteReviewRequest` | `((request: DualApprovalRequest) => Promise<void> \| void)` |  | Request creation of a remote review link; the host supplies the resulting URL. |
| `onRejected` | `((reason?: string) => void)` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `trigger` | `Snippet<[{ openModal: () => void }]>` |  |  |
| `children` | `Snippet` |  |  |

### TypographyEllipsis

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/TypographyEllipsis.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `rows` | `number` |  |  | `1` |  |
| `expandable` | `boolean` |  |  | `false` |  |
| `expanded` | `boolean` |  | $bindable | `false` |  |
| `expandText` | `string` |  |  |  |  |
| `collapseText` | `string` |  |  |  |  |
| `cssEllipsis` | `boolean` |  |  |  |  |
| `text` | `string` |  |  |  |  |
| `suffixCount` | `number` |  |  |  |  |
| `maxChars` | `number` |  |  |  |  |
| `suffix` | `string` |  |  |  |  |
| `tooltip` | `string` |  |  |  |  |
| `expandLabel` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onExpand` | `((expanded: boolean) => void)` |  |  |
| `onEllipsis` | `((overflowing: boolean) => void)` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### TypographyParagraph

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/TypographyParagraph.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `text` | `string` |  | $bindable | `''` |  |
| `type` | `TypographyType` |  |  | `'default'` |  |
| `bold` | `boolean` |  |  | `false` |  |
| `strong` | `boolean` |  |  | `false` |  |
| `italic` | `boolean` |  |  | `false` |  |
| `underline` | `boolean` |  |  | `false` |  |
| `delete` | `boolean` |  |  | `false` |  |
| `mark` | `boolean` |  |  | `false` |  |
| `code` | `boolean` |  |  | `false` |  |
| `blockquote` | `boolean` |  |  | `false` |  |
| `spacing` | `'default' \| 'close'` |  |  | `'default'` |  |
| `disabled` | `boolean` |  |  | `false` |  |
| `copyable` | `boolean \| TypographyCopyableConfig` |  |  | `false` |  |
| `ellipsis` | `boolean \| TypographyEllipsisConfig` |  |  | `false` |  |
| `editable` | `boolean \| TypographyEditableConfig` |  |  | `false` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `((text: string) => void)` |  |  |
| `oncopied` | `(text: string) => void` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### TypographyText

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/TypographyText.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `text` | `string` |  | $bindable | `''` |  |
| `type` | `TypographyType` |  |  | `'default'` |  |
| `strong` | `boolean` |  |  | `false` |  |
| `bold` | `boolean` |  |  | `false` |  |
| `disabled` | `boolean` |  |  | `false` |  |
| `italic` | `boolean` |  |  | `false` |  |
| `underline` | `boolean` |  |  | `false` |  |
| `delete` | `boolean` |  |  | `false` |  |
| `mark` | `boolean` |  |  | `false` |  |
| `code` | `boolean` |  |  | `false` |  |
| `keyboard` | `boolean` |  |  | `false` |  |
| `blockquote` | `boolean` |  |  | `false` |  |
| `spacing` | `'default' \| 'close'` |  |  | `'default'` |  |
| `copyable` | `boolean \| TypographyCopyableConfig` |  |  | `false` |  |
| `copyLabel` | `string` |  |  |  |  |
| `copyDescription` | `string` |  |  |  |  |
| `ellipsis` | `boolean \| TypographyEllipsisConfig` |  |  | `false` |  |
| `editable` | `boolean \| TypographyEditableConfig` |  |  | `false` |  |
| `editing` | `boolean` |  | $bindable | `false` |  |
| `multiline` | `boolean` |  |  | `false` |  |
| `editLabel` | `string` |  |  |  |  |
| `saveLabel` | `string` |  |  |  |  |
| `cancelLabel` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `((text: string) => void)` |  |  |
| `oncopied` | `((text: string) => void)` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### UndoableNotification

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/UndoableNotification.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `message` | `string` | 是 |  |  |  |
| `duration` | `number` |  |  | `5000` |  |
| `embedded` | `boolean` |  |  | `false` |  |
| `managedExternally` | `boolean` |  |  | `false` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onUndo` | `() => void` | 是 |  |
| `onTimeout` | `() => void` | 是 |  |

### UnsavedChangesGuard

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/UnsavedChangesGuard.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `isDirty` | `boolean` |  |  | `false` | Controlled dirty flag indicating whether current form has unsaved modifications |
| `enabled` | `boolean` |  |  | `true` | Whether protection is actively enabled (default: true) |
| `title` | `string` |  |  | `'Unsaved Changes'` | Modal dialog title (default: 'Unsaved Changes') |
| `message` | `string` |  |  | `'You have unsaved changes that will be lost if you leave this page. Are you sure you want to discard them?'` | Modal dialog description / warning text |
| `stayText` | `string` |  |  | `'Stay on Page'` | Stay button label (default: 'Stay on Page') |
| `leaveText` | `string` |  |  | `'Discard & Leave'` | Leave button label (default: 'Discard & Leave') |
| `class` | `string` |  |  | `''` | Extra classes for wrapper |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onleave` | `(() => void)` |  | Callback when user confirms discard |
| `onstay` | `(() => void)` |  | Callback when user cancels and stays |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` |  | Page or form content |
| `modal` | `Snippet<[{ proceed: () => void; cancel: () => void; isBlocked: boolean }]>` |  | Custom modal replacement snippet |

### UnsavedChangesModal

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/UnsavedChangesGuard.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `isDirty` | `boolean` |  |  | `false` | Controlled dirty flag indicating whether current form has unsaved modifications |
| `enabled` | `boolean` |  |  | `true` | Whether protection is actively enabled (default: true) |
| `title` | `string` |  |  | `'Unsaved Changes'` | Modal dialog title (default: 'Unsaved Changes') |
| `message` | `string` |  |  | `'You have unsaved changes that will be lost if you leave this page. Are you sure you want to discard them?'` | Modal dialog description / warning text |
| `stayText` | `string` |  |  | `'Stay on Page'` | Stay button label (default: 'Stay on Page') |
| `leaveText` | `string` |  |  | `'Discard & Leave'` | Leave button label (default: 'Discard & Leave') |
| `class` | `string` |  |  | `''` | Extra classes for wrapper |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onleave` | `(() => void)` |  | Callback when user confirms discard |
| `onstay` | `(() => void)` |  | Callback when user cancels and stays |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` |  | Page or form content |
| `modal` | `Snippet<[{ proceed: () => void; cancel: () => void; isBlocked: boolean }]>` |  | Custom modal replacement snippet |

### UnsavedChangesPrompt

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/UnsavedChangesPrompt.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `dirty` | `boolean` | 是 |  |  |  |
| `message` | `string` |  |  |  |  |

### UpdatePasswordPage

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/UpdatePasswordPage.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` |  |  | `'Admin'` |  |

### UploadField

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/fields/UploadField.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `value` | `string \| string[] \| null` |  | $bindable | `null` |  |
| `multiple` | `boolean` |  |  | `false` |  |
| `accept` | `string` |  |  | `'*/*'` |  |
| `maxSizeBytes` | `number` |  |  |  |  |
| `path` | `string` |  |  | `'uploads'` |  |
| `disabled` | `boolean` |  |  | `false` |  |
| `label` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `storage` | `StorageProvider` |  |  |  | Optional storage adapter; defaults to the StorageProvider from AdminContext. |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `(value: string \| string[] \| null) => void` |  |  |

#### 组件级设计令牌（Component Tokens）

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `dropzoneBg` | `--svadmin-upload-dropzone-bg` | `var(--svadmin-fill-1, var(--muted))` | 上传拖拽区默认背景色 |
| `dropzoneHoverBg` | `--svadmin-upload-dropzone-hover-bg` | `var(--svadmin-fill-3, var(--muted))` | 上传拖拽区悬停背景色 |
| `dropzoneBorderColor` | `--svadmin-upload-dropzone-border-color` | `var(--border)` | 上传拖拽区边框色 |
| `radius` | `--svadmin-upload-radius` | `var(--border-radius-small, 2px)` | 上传区域与文件项圆角 |
| `itemBg` | `--svadmin-upload-item-bg` | `var(--svadmin-fill-1, var(--muted))` | 上传文件列表项背景色 |

### UrlField

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/fields/UrlField.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `value` | `string \| null` | 是 |  |  |  |
| `label` | `string` |  |  |  |  |
| `target` | `string` |  |  | `'_blank'` |  |
| `maxDisplayLength` | `number` |  |  | `40` |  |
| `showIcon` | `boolean` |  |  | `true` |  |
| `nullLabel` | `string` |  |  | `'—'` |  |
| `class` | `string` |  |  | `''` |  |

### UsageCard

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/UsageCard.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` |  |  | `'Plan Usage & Quotas'` | Card title, e.g. 'Plan & Usage' |
| `tier` | `string` |  |  | `'Pro Plan'` | Current plan tier name, e.g. 'Pro Plan' |
| `renewalDate` | `string` |  |  |  | Next billing or renewal date string |
| `metrics` | `UsageMetric[]` |  |  | `[]` | Metrics to track |
| `upgradeText` | `string` |  |  | `'Upgrade Plan'` | Upgrade button text |
| `class` | `string` |  |  | `''` | Additional CSS classes |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onupgrade` | `() => void` |  | Callback on upgrade button click |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `extra` | `Snippet` |  | Custom extra action in header |

### UserInfoTemplate

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/templates/UserInfoTemplate.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` | 是 |  |  |  |
| `description` | `string` |  |  |  |  |
| `profile` | `UserInfoProfileData` |  |  |  |  |
| `projectItems` | `ProjectSummary[]` |  |  |  |  |
| `newsItems` | `TimelineItem[]` |  |  |  |  |
| `teamMembers` | `MemberSummary[]` |  |  |  |  |
| `pageId` | `string` |  |  | `'user-info'` |  |
| `width` | `'narrow' \| 'default' \| 'wide'` |  |  | `'wide'` |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |
| `header` | `Snippet` |  |  |
| `projects` | `Snippet` |  |  |
| `news` | `Snippet` |  |  |
| `team` | `Snippet` |  |  |
| `footer` | `Snippet` |  |  |

### UserSettingsTemplate

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/templates/UserSettingsTemplate.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` | 是 |  |  |  |
| `description` | `string` |  |  |  |  |
| `profile` | `UserSettingsProfileSummary` |  |  |  |  |
| `active` | `'basic' \| 'security' \| 'verification'` |  | $bindable | `'basic'` |  |
| `tabLabels` | `{ basic?: string; security?: string; verification?: string; }` |  |  |  |  |
| `pageId` | `string` |  |  | `'user-settings'` |  |
| `width` | `'narrow' \| 'default' \| 'wide'` |  |  | `'default'` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onCertificationSubmit` | `(payload: UserSettingsCertificationPayload) => void \| Promise<void>` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |
| `header` | `Snippet` |  |  |
| `basic` | `Snippet` | 是 |  |
| `security` | `Snippet` | 是 |  |
| `verification` | `Snippet` |  |  |
| `footer` | `Snippet` |  |  |

### VennChart

- 包入口：`@svadmin/charts` · 源码：`packages/charts/src/components/VennChart.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `sets` | `VennSetDatum[]` |  |  | `[]` |  |
| `height` | `number` |  |  | `260` |  |
| `showLabels` | `boolean` |  |  | `true` |  |
| `showLegend` | `boolean` |  |  | `true` |  |
| `showTooltip` | `boolean` |  |  | `true` |  |
| `showExport` | `boolean` |  |  | `false` |  |
| `exportFilename` | `string` |  |  | `'venn-chart'` |  |
| `loading` | `boolean` |  |  | `false` |  |
| `error` | `string \| boolean \| Error \| null` |  |  | `null` |  |
| `emptyText` | `string` |  |  |  |  |
| `locale` | `string` |  |  |  |  |
| `dir` | `ChartDir` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onretry` | `(() => void)` |  |  |
| `onSelect` | `(item: VennSetDatum) => void` |  |  |

### VerificationCode

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/OtpInput.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `length` | `number` |  |  | `6` |  |
| `value` | `string \| string[]` |  | $bindable |  |  |
| `defaultValue` | `string \| string[]` |  |  | `''` |  |
| `type` | `'number' \| 'text' \| 'alphanumeric'` |  |  | `'alphanumeric'` |  |
| `mask` | `boolean \| string` |  |  | `false` |  |
| `disabled` | `boolean` |  |  |  |  |
| `readonly` | `boolean` |  |  | `false` |  |
| `error` | `boolean` |  |  | `false` |  |
| `status` | `'error' \| 'warning' \| 'normal'` |  |  | `'normal'` |  |
| `resetOnError` | `boolean` |  |  | `false` |  |
| `variant` | `'outlined' \| 'filled' \| 'borderless' \| 'underlined'` |  |  |  |  |
| `autoFocus` | `boolean` |  |  | `false` |  |
| `size` | `'mini' \| 'small' \| 'default' \| 'large' \| 'sm' \| 'md' \| 'lg'` |  |  |  |  |
| `separator` | `string \| ((index: number, character: string) => string)` |  |  |  |  |
| `separatorInterval` | `number` |  |  |  |  |
| `formatter` | `(char: string) => string` |  |  |  |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'OtpInput'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'OtpInput'>>` |  |  |  |  |
| `style` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |
| `aria-label` | `string` |  |  |  |  |
| `'aria-label'` | `unknown` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `(value: string) => void` |  |  |
| `oncomplete` | `(value: string) => void \| Promise<void>` |  |  |
| `onFinish` | `(value: string) => void \| Promise<void>` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `separatorRender` | `Snippet<[{ index: number; character: string }]>` |  |  |

### VersionDiffViewer

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/VersionDiffViewer.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `oldValue` | `Record<string, unknown>` |  |  | `{}` |  |
| `newValue` | `Record<string, unknown>` |  |  | `{}` |  |
| `oldTitle` | `string` |  |  | `'Previous Version'` |  |
| `newTitle` | `string` |  |  | `'Current Version'` |  |
| `viewMode` | `'split' \| 'unified'` |  |  | `'split'` |  |
| `fieldLabels` | `Record<string, string>` |  |  | `{}` |  |
| `class` | `string` |  |  | `''` |  |

### VideoPlayer

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/VideoPlayer.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `src` | `string` | 是 |  |  |  |
| `poster` | `string` |  |  |  |  |
| `title` | `string` |  |  |  |  |
| `media` | `'video' \| 'audio'` |  |  | `'video'` |  |
| `autoplay` | `boolean` |  |  | `false` |  |
| `muted` | `boolean` |  |  | `false` |  |
| `loop` | `boolean` |  |  | `false` |  |
| `playsinline` | `boolean` |  |  | `true` |  |
| `tracks` | `VideoTrack[]` |  |  | `[]` |  |
| `aspectRatio` | `string` |  |  | `'16 / 9'` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onready` | `(element: HTMLElement) => void` |  |  |
| `onerror` | `(message: string) => void` |  |  |

### ViewModeToggle

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/ViewModeToggle.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `value` | `'table' \| 'cards'` |  | $bindable | `'table'` |  |
| `tableLabel` | `string` |  |  | `'Table view'` |  |
| `cardsLabel` | `string` |  |  | `'Card view'` |  |
| `disabled` | `boolean` |  |  | `false` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `(value: 'table' \| 'cards') => void` |  |  |

### ViolinChart

- 包入口：`@svadmin/charts` · 源码：`packages/charts/src/components/ViolinChart.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `data` | `ViolinGroupDatum[]` |  |  | `[]` |  |
| `height` | `number` |  |  | `240` |  |
| `locale` | `string` |  |  |  |  |
| `dir` | `ChartDir` |  |  |  |  |
| `showTooltip` | `boolean` |  |  | `true` |  |
| `showExport` | `boolean` |  |  | `false` |  |
| `exportFilename` | `string` |  |  | `'violin-chart'` |  |
| `loading` | `boolean` |  |  | `false` |  |
| `error` | `string \| boolean \| Error \| null` |  |  | `null` |  |
| `empty` | `boolean` |  |  | `false` |  |
| `emptyText` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onretry` | `(() => void)` |  |  |

### VirtualCardGrid

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/VirtualCardGrid.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `items` | `T[]` |  |  | `[]` |  |
| `columns` | `number` |  |  | `4` |  |
| `cardHeight` | `number` |  |  | `180` |  |
| `selectedIds` | `string[]` |  | $bindable | `[]` |  |
| `multiSelect` | `boolean` |  |  | `true` |  |
| `overscan` | `number` |  |  | `2` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onSelectionChange` | `((selectedIds: string[], selectedItems: T[]) => void)` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `cardSnippet` | `Snippet<[{ item: T; isSelected: boolean; toggle: () => void }]>` |  |  |

### VirtualList

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/VirtualList.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `items` | `T[]` |  |  | `[]` |  |
| `itemHeight` | `number` |  |  | `48` |  |
| `estimatedItemHeight` | `number` |  |  |  |  |
| `variableHeight` | `boolean` |  |  | `true` |  |
| `getEstimatedHeight` | `((item: T, index: number) => number)` |  |  |  |  |
| `columns` | `number` |  |  | `1` |  |
| `gridGap` | `number \| [number, number]` |  |  | `12` |  |
| `height` | `number \| string` |  |  | `400` |  |
| `overscan` | `number` |  |  | `5` |  |
| `endReachedThreshold` | `number` |  |  | `50` |  |
| `class` | `string` |  |  | `''` |  |
| `keyField` | `string \| keyof T \| ((item: T, index: number) => string \| number)` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onendreached` | `() => void` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet<[T, number]>` |  |  |
| `empty` | `Snippet` |  |  |

### VirtualTable

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/VirtualTable.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `items` | `Record<string, unknown>[]` |  |  | `[]` |  |
| `columns` | `VirtualTableColumn[]` | 是 |  |  |  |
| `itemHeight` | `number` |  |  | `44` |  |
| `rowHeight` | `((item: Record<string, unknown>, index: number) => number)` |  |  |  | 可选动态行高计算函数；提供时走前缀和 O(log N) 二分检索。 |
| `height` | `number` |  |  | `360` |  |
| `overscan` | `number` |  |  | `4` |  |
| `columnVirtualization` | `boolean` |  |  | `false` | 启用横向列虚拟化（50~200+ 超宽列场景），同时保留 sticky 左右冻结列。 |
| `columnOverscan` | `number` |  |  | `2` |  |
| `cellNavigation` | `boolean` |  |  | `false` | 启用电子表格式方向键/Shift 区域选区与 Ctrl/Cmd+C TSV 复制。 |
| `rowKey` | `string` |  |  | `'id'` |  |
| `scopeKey` | `string \| number` |  |  |  |  |
| `ariaLabel` | `string` |  |  |  |  |
| `loading` | `boolean` |  |  | `false` |  |
| `error` | `string` |  |  |  |  |
| `selectable` | `boolean` |  |  | `false` |  |
| `selectedKeys` | `(string \| number)[]` |  | $bindable | `[]` |  |
| `sort` | `VirtualTableSortState` |  | $bindable | `undefined` |  |
| `resizableColumns` | `boolean` |  |  | `false` |  |
| `columnWidthsStorageKey` | `string` |  |  |  | 列宽拖拽本地持久化存储键（如 'svadmin:orders:col-widths'）。 |
| `childrenColumnName` | `string` |  |  | `'children'` | 树形子节点字段名（默认 'children'）；当行数据包含对象数组时自动启用分层折叠展开。 |
| `childrenKey` | `string` |  |  |  | 'childrenColumnName' 的便捷别名。 |
| `expandedRowKeys` | `(string \| number)[]` |  | $bindable | `undefined` |  |
| `defaultExpandedRowKeys` | `(string \| number)[]` |  |  |  |  |
| `defaultExpandAllRows` | `boolean` |  |  | `false` |  |
| `indentSize` | `number` |  |  | `16` | 树形层级每级缩进像素（默认 16）。 |
| `summary` | `VirtualTableSummaryProp` |  |  |  | 吸底粘性汇总行（支持列键映射对象或聚合函数，与横向虚拟列及冻结列同步滚动）。 |
| `class` | `string` |  |  | `''` |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'Table'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'Table'>>` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onCellCopy` | `((tsv: string, range: GridCellRange) => void)` |  |  |
| `onRetry` | `() => void` |  |  |
| `onSelectionChange` | `(keys: (string \| number)[]) => void` |  |  |
| `onSortChange` | `(sort: VirtualTableSortState) => void` |  |  |
| `onColumnResize` | `(key: string, width: number) => void` |  |  |
| `onExpandedRowsChange` | `((keys: (string \| number)[]) => void)` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `rowSnippet` | `Snippet<[Record<string, unknown>, number]>` |  |  |

#### 组件级设计令牌（Component Tokens）

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `headerBg` | `--svadmin-table-header-bg` | `var(--muted)` | 表头背景色 |
| `headerColor` | `--svadmin-table-header-color` | `var(--foreground)` | 表头文字色 |
| `headerHeight` | `--svadmin-table-header-height` | `var(--svadmin-table-head-h)` | 表头行高 |
| `rowHeight` | `--svadmin-table-row-height` | `var(--svadmin-row-h)` | 表格数据行高 |
| `rowBg` | `--svadmin-table-row-bg` | `var(--card)` | 表格数据行背景色 |
| `rowHoverBg` | `--svadmin-table-row-hover-bg` | `var(--svadmin-fill-1, var(--background))` | 表格行悬停背景色 |
| `rowSelectedBg` | `--svadmin-table-row-selected-bg` | `var(--accent)` | 表格选中行背景色 |
| `borderColor` | `--svadmin-table-border-color` | `var(--border)` | 表格分割线颜色 |
| `cellFontSize` | `--svadmin-table-cell-font-size` | `var(--svadmin-text-body)` | 表格单元格字号 |

### VirtualTreeSelect

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/VirtualTreeSelect.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `options` | `VirtualTreeNode[]` |  |  | `[]` |  |
| `value` | `string \| number \| (string \| number)[]` |  | $bindable | `undefined` |  |
| `multiple` | `boolean` |  |  | `false` |  |
| `placeholder` | `string` |  |  |  |  |
| `ariaLabel` | `string` |  |  |  |  |
| `disabled` | `boolean` |  |  |  |  |
| `invalid` | `boolean` |  |  | `false` |  |
| `size` | `'mini' \| 'small' \| 'default' \| 'large'` |  |  |  |  |
| `variant` | `ControlVariant` |  |  |  |  |
| `height` | `number` |  |  | `260` |  |
| `itemHeight` | `number` |  |  | `32` |  |
| `searchable` | `boolean` |  |  | `true` |  |
| `cascade` | `boolean` |  |  | `true` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `((val: string \| number \| (string \| number)[]) => void)` |  |  |

### WaterfallChart

- 包入口：`@svadmin/charts` · 源码：`packages/charts/src/components/WaterfallChart.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `data` | `Item[]` |  |  | `[]` |  |
| `width` | `number` |  |  | `360` |  |
| `height` | `number` |  |  | `220` |  |
| `locale` | `string` |  |  |  |  |
| `dir` | `ChartDir` |  |  |  |  |
| `showLegend` | `boolean` |  |  | `true` |  |
| `showTooltip` | `boolean` |  |  | `true` |  |
| `showExport` | `boolean` |  |  | `false` |  |
| `exportFilename` | `string` |  |  | `'waterfall-chart'` |  |
| `loading` | `boolean` |  |  | `false` |  |
| `error` | `string \| boolean \| Error \| null` |  |  | `null` |  |
| `emptyText` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onretry` | `(() => void)` |  |  |
| `onSelect` | `(item: Item, index: number) => void` |  |  |

### Watermark

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/Watermark.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `content` | `string \| string[]` |  |  | `'CONFIDENTIAL'` |  |
| `image` | `string` |  |  |  |  |
| `width` | `number` |  |  | `120` |  |
| `height` | `number` |  |  | `64` |  |
| `rotate` | `number` |  |  | `-22` |  |
| `zIndex` | `number` |  |  | `9` |  |
| `gap` | `[number, number]` |  |  | `[100, 100]` |  |
| `offset` | `[number, number]` |  |  | `[gap[0] / 2, gap[1] / 2]` |  |
| `opacity` | `number` |  |  | `0.12` |  |
| `font` | `WatermarkFont` |  |  | `{}` |  |
| `lineStyles` | `readonly WatermarkLineStyle[]` |  |  |  | 多行水印的逐行字体与颜色覆盖（按行索引与 content 数组对齐） |
| `fontSize` | `number` |  |  |  |  |
| `fontColor` | `string` |  |  |  |  |
| `darkColor` | `string` |  |  |  | Optional high-contrast ink used automatically when dark theme is active. |
| `antiTamper` | `boolean` |  |  | `true` |  |
| `tamperProof` | `boolean` |  |  | `true` | 篡改自愈开关（默认 'true'）：移除水印节点或修改其样式/类名/隐藏属性时立即修复。 |
| `inherit` | `boolean` |  |  | `true` |  |
| `componentName` | `string` |  |  |  | 可选组件标识（供兼容包装如 WatermarkContainer 保留 data-svadmin-component） |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'Watermark'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'Watermark'>>` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |
| `style` | `string` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onTamper` | `((detail: WatermarkTamperDetail) => void)` |  | 防篡改自愈触发时的安全审计回调（用于记录 DOM 移除或样式篡改事件） |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### WaterMark

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/Watermark.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `content` | `string \| string[]` |  |  | `'CONFIDENTIAL'` |  |
| `image` | `string` |  |  |  |  |
| `width` | `number` |  |  | `120` |  |
| `height` | `number` |  |  | `64` |  |
| `rotate` | `number` |  |  | `-22` |  |
| `zIndex` | `number` |  |  | `9` |  |
| `gap` | `[number, number]` |  |  | `[100, 100]` |  |
| `offset` | `[number, number]` |  |  | `[gap[0] / 2, gap[1] / 2]` |  |
| `opacity` | `number` |  |  | `0.12` |  |
| `font` | `WatermarkFont` |  |  | `{}` |  |
| `lineStyles` | `readonly WatermarkLineStyle[]` |  |  |  | 多行水印的逐行字体与颜色覆盖（按行索引与 content 数组对齐） |
| `fontSize` | `number` |  |  |  |  |
| `fontColor` | `string` |  |  |  |  |
| `darkColor` | `string` |  |  |  | Optional high-contrast ink used automatically when dark theme is active. |
| `antiTamper` | `boolean` |  |  | `true` |  |
| `tamperProof` | `boolean` |  |  | `true` | 篡改自愈开关（默认 'true'）：移除水印节点或修改其样式/类名/隐藏属性时立即修复。 |
| `inherit` | `boolean` |  |  | `true` |  |
| `componentName` | `string` |  |  |  | 可选组件标识（供兼容包装如 WatermarkContainer 保留 data-svadmin-component） |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'Watermark'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'Watermark'>>` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |
| `style` | `string` |  |  |  |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onTamper` | `((detail: WatermarkTamperDetail) => void)` |  | 防篡改自愈触发时的安全审计回调（用于记录 DOM 移除或样式篡改事件） |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### WatermarkContainer

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/WatermarkContainer.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `content` | `string \| string[]` |  |  | `'CONFIDENTIAL'` |  |
| `image` | `string` |  |  |  |  |
| `width` | `number` |  |  | `240` |  |
| `height` | `number` |  |  | `140` |  |
| `rotate` | `number` |  |  | `-22` |  |
| `fontSize` | `number` |  |  | `14` |  |
| `fontFamily` | `string` |  |  | `'sans-serif'` |  |
| `color` | `string` |  |  | `'rgba(128, 128, 128, 0.18)'` |  |
| `gapX` | `number` |  |  | `48` |  |
| `gapY` | `number` |  |  | `48` |  |
| `zIndex` | `number` |  |  | `9999` |  |
| `antiTamper` | `boolean` |  |  | `true` |  |
| `inherit` | `boolean` |  |  | `true` |  |
| `class` | `string` |  |  | `''` |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### WatermarkPolicyStudio

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/ScreenAntiLeakGuard.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `text` | `string` |  |  | `'机密数据 · 严禁拍照'` |  |
| `subtext` | `string` |  |  | `'保密审计中 · 泄漏追责'` |  |
| `rotate` | `number` |  |  | `-22` |  |
| `opacity` | `number` |  |  | `0.08` |  |
| `active` | `boolean` |  |  | `true` |  |
| `autoHeal` | `boolean` |  |  | `true` |  |
| `class` | `string` |  |  | `''` |  |

### WebhookEventSimulator

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/WebhookSimulator.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `defaultEndpoint` | `string` |  |  | `'https://api.merchant.com/webhooks/svadmin'` |  |
| `events` | `WebhookEventPreset[]` |  |  | `defaultPresets` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `ondeliver` | `((event: { eventType: string; endpoint: string; payload: string; headers: Record<string, string>; }) => Promise<WebhookDeliveryResult> \| WebhookDeliveryResult)` |  |  |

### WebhookSimulator

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/WebhookSimulator.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `defaultEndpoint` | `string` |  |  | `'https://api.merchant.com/webhooks/svadmin'` |  |
| `events` | `WebhookEventPreset[]` |  |  | `defaultPresets` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `ondeliver` | `((event: { eventType: string; endpoint: string; payload: string; headers: Record<string, string>; }) => Promise<WebhookDeliveryResult> \| WebhookDeliveryResult)` |  |  |

### WeekPicker

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/WeekPicker.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `value` | `unknown` |  | $bindable | `null` |  |
| `values` | `unknown` |  | $bindable | `[]` |  |

### WhatIsNewModal

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/FeatureAnnouncementModal.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |  |
| `version` | `string` |  |  | `'v0.5.15'` |  |
| `releaseDate` | `string` |  |  | `'2026-11-11'` |  |
| `title` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `features` | `FeatureCardItem[]` |  |  | `[ { id: '1', title: '多级审批流设计器', description: '纵向节点编排，支持会签、或签与多级路由分支。', tag: 'NEW' }, { id: '2', title: '全景微服务拓扑图', description: '0KB 纯原生 SVG 矢量绘制三层集群网关、服务与数据库。', tag: 'ENHANCED' }, { id: '3', title: '动态公式沙箱计算', description: '无 eval() 安全公式字段，支持四则运算与统计函数。', tag: 'SECURITY' }, { id: '4', title: '全键盘动作托盘', description: '按 ⌘. 瞬时呼出 Raycast 极速动作托盘，支持拼音模糊检索。', tag: 'PRODUCTIVITY' }, ]` |  |
| `storageKey` | `string` |  |  | `'svadmin_dismissed_version'` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onExplore` | `(() => void)` |  |  |
| `onClose` | `(() => void)` |  |  |

### WidgetContainer

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/WidgetContainer.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` | 是 |  |  | 小部件卡片主标题 |
| `description` | `string` |  |  |  | 辅助说明或指标口径描述 |
| `lastUpdated` | `Date \| string \| number` |  |  |  | 数据最后同步时间（Date / 字符串 / 时间戳） |
| `loading` | `boolean` |  |  | `false` | 是否处于加载骨架屏态 |
| `empty` | `boolean` |  |  | `false` | 是否为空状态 |
| `emptyText` | `string` |  |  |  | 空状态自定义文案 |
| `error` | `string \| Error \| null` |  |  |  | 查询异常错误信息或错误对象 |
| `refreshing` | `boolean` |  |  | `false` | 刷新按钮是否处于正在加载动画态 |
| `allowFullscreen` | `boolean` |  |  | `true` | 是否允许全屏放大查看，默认 true |
| `allowRefresh` | `boolean` |  |  | `true` | 是否允许手动刷新，默认 true |
| `filterField` | `string` |  |  |  | 联动筛选字段名（接入 DashboardFilterBus 时点击可触发跨部件筛选） |
| `filterValue` | `string \| number \| boolean` |  |  |  | 联动筛选字段值 |
| `filterLabel` | `string` |  |  |  | 联动筛选显示文案 |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onrefresh` | `(() => Promise<void> \| void)` |  | 手动点击刷新按钮回调 |
| `onretry` | `(() => Promise<void> \| void)` |  | 错误重试点击回调 |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  | 右上角操作区扩展插槽 |
| `children` | `Snippet` |  | 卡片正文主体插槽 |

### WordCloudChart

- 包入口：`@svadmin/charts` · 源码：`packages/charts/src/components/WordCloudChart.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `words` | `WordCloudDatum[]` |  |  | `[]` |  |
| `height` | `number` |  |  | `240` |  |
| `rotations` | `readonly number[]` |  |  | `[0]` |  |
| `locale` | `string` |  |  |  |  |
| `dir` | `ChartDir` |  |  |  |  |
| `showTooltip` | `boolean` |  |  | `true` |  |
| `showExport` | `boolean` |  |  | `false` |  |
| `showDataTable` | `boolean` |  |  | `false` |  |
| `exportFilename` | `string` |  |  | `'word-cloud-chart'` |  |
| `loading` | `boolean` |  |  | `false` |  |
| `error` | `string \| boolean \| Error \| null` |  |  | `null` |  |
| `emptyText` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onretry` | `() => void` |  |  |
| `onSelect` | `(word: WordCloudDatum) => void` |  |  |

### WorkflowDesigner

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/WorkflowDesigner.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `nodes` | `WorkflowNode[]` |  |  | `[ { id: '1', type: 'start', title: '发起人', content: '所有人' }, { id: '2', type: 'approver', title: '直属主管审批', content: '主管审批' }, { id: '3', type: 'notifier', title: '抄送人', content: '抄送发起人' }, ]` | List of workflow steps in linear or branching order |
| `readonly` | `boolean` |  |  | `false` | Whether the designer is in view-only / execution status mode |
| `nodeTypes` | `Partial<Record<WorkflowNode['type'], WorkflowNodeRenderer>>` |  |  |  | Optional renderer per node type; defaults to the built-in node card. |
| `class` | `string` |  |  | `''` | Additional CSS classes |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onnodeclick` | `(node: WorkflowNode) => void` |  | Callback when a node card is clicked for editing |
| `onaddnode` | `(targetNodeId: string, type: 'approver' \| 'condition' \| 'notifier') => void` |  | Callback when an add node button is clicked |
| `ondeletenode` | `(nodeId: string) => void` |  | Callback when a node is removed |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `extra` | `Snippet` |  | Extra header or toolbar slot |

### WorkflowExecutionTracker

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/WorkflowExecutionTracker.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `instanceId` | `string` | 是 |  |  |  |
| `flowName` | `string` |  |  | `'费用报销与采购付款审批流'` |  |
| `steps` | `ExecutionStep[]` |  |  | `[]` |  |
| `class` | `string` |  |  | `''` |  |

### WorkflowGraphDesigner

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/WorkflowGraphDesigner.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `initialNodes` | `WorkflowGraphNode[]` |  |  | `defaultStarterNodes` | 初始节点流程列表 |
| `readOnly` | `boolean` |  |  | `false` | 是否只读展示 |
| `showMinimap` | `boolean` |  |  | `true` | 显示小地图 |
| `enableExport` | `boolean` |  |  | `true` | 允许 SVG 导出 |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onnodeschange` | `((nodes: WorkflowGraphNode[]) => void)` |  | 节点变动回调 |
| `onselectnode` | `((node: WorkflowGraphNode) => void)` |  | 点击选中节点回调 |

### WorkflowInstanceTracker

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/WorkflowExecutionTracker.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `instanceId` | `string` | 是 |  |  |  |
| `flowName` | `string` |  |  | `'费用报销与采购付款审批流'` |  |
| `steps` | `ExecutionStep[]` |  |  | `[]` |  |
| `class` | `string` |  |  | `''` |  |

### WorkflowNodeInspector

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/WorkflowNodeInspector.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |  |
| `node` | `WorkflowNodeData` |  | $bindable | `{ id: 'node-appr-01', name: '部门主管审批节点', type: 'approver', approverType: 'manager', targetRole: '直属部门经理', approvalMode: 'all_agree', passPercentage: 100, timeoutHours: 24, timeoutAction: 'remind', ccChannels: ['dingtalk', 'wecom', 'email'], }` |  |
| `title` | `string` |  |  | `'流程节点属性检查器 (Node Inspector)'` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onSaveNode` | `((node: WorkflowNodeData) => void)` |  |  |
| `onClose` | `(() => void)` |  |  |

### WorkflowProcessCard

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/WorkflowProcessCard.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` | 是 |  |  | Workflow title, e.g. 'Contract Approval Flow' |
| `ticketNo` | `string` |  |  |  | Process instance ID or ticket code |
| `initiator` | `string` |  |  |  | Initiator name |
| `status` | `ApprovalStatus \| 'draft'` |  |  | `'running'` | Current process overall state |
| `steps` | `ApprovalStep[]` |  |  | `[]` | Steps list |
| `class` | `string` |  |  | `''` | Additional CSS classes |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `extra` | `Snippet` |  | Actions slot in footer or header |

### WorkflowStepper

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/WorkflowStepper.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `steps` | `WorkflowStepItem[]` | 是 |  |  |  |
| `activeId` | `string` |  | $bindable | `undefined` |  |
| `direction` | `'horizontal' \| 'vertical'` |  |  | `'vertical'` |  |
| `title` | `string` |  |  |  |  |
| `showProgress` | `boolean` |  |  | `true` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onSelect` | `((step: WorkflowStepItem) => void)` |  |  |
| `onRetry` | `((step: WorkflowStepItem) => void)` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `stepDetail` | `Snippet<[WorkflowStepItem]>` |  |  |

### WorkplaceTemplate

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/templates/WorkplaceTemplate.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` | 是 |  |  |  |
| `eyebrow` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `kpis` | `TemplateKpiItem[]` |  |  |  |  |
| `projects` | `ProjectSummary[]` |  |  |  |  |
| `activities` | `TimelineItem[]` |  |  |  |  |
| `shortcutItems` | `Array<{ label: string; href?: string; onClick?: () => void }>` |  |  |  |  |
| `announcementItems` | `Array<{ id?: string; title: string; tag?: string; href?: string; onClick?: () => void }>` |  |  |  |  |
| `pageId` | `string` |  |  | `'workplace'` |  |
| `width` | `'narrow' \| 'default' \| 'wide'` |  |  | `'default'` |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |
| `metrics` | `Snippet` |  |  |
| `primary` | `Snippet` |  |  |
| `secondary` | `Snippet` |  |  |
| `contentPercentage` | `Snippet` |  |  |
| `media` | `Snippet` |  |  |
| `shortcuts` | `Snippet` |  |  |
| `announcements` | `Snippet` |  |  |
| `docs` | `Snippet` |  |  |
| `footer` | `Snippet` |  |  |

### WorkShiftCalendar

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/ShiftScheduler.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `staffList` | `StaffMember[]` |  |  | `[]` | 参与排班人员列表 |
| `shiftTypes` | `ShiftType[]` |  |  | `[]` | 可选班次类型定义 |
| `assignments` | `ShiftAssignment[]` |  |  |  | 初始排班结果 |
| `startDate` | `string` |  |  |  | 起始基准日期 (YYYY-MM-DD)，默认今天所在的周一 |
| `maxWeeklyHours` | `number` |  |  | `40` | 每周最大合规出勤工时上限，默认 40 |
| `maxConsecutiveDays` | `number` |  |  | `6` | 最大连续上班天数上限，默认 6 |
| `disabled` | `boolean` |  |  | `false` | 是否只读禁用 |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onchange` | `((assignments: ShiftAssignment[]) => void)` |  | 排班变动回调 |

### WorkspaceActionBar

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/content/WorkspaceActionBar.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` | 是 |  |  |  |
| `description` | `string` |  |  |  |  |
| `status` | `string` |  |  |  |  |
| `statusTone` | `WorkspaceActionBarTone` |  |  | `'warning'` |  |
| `class` | `string` |  |  | `''` |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `primaryAction` | `Snippet` | 是 |  |
| `secondaryActions` | `Snippet` |  |  |

### WorkspaceContextSwitcher

- 包入口：`@svadmin/ui-enterprise` · 源码：`packages/ui-enterprise/src/components/TenantContextSwitcher.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `currentTenantId` | `string` |  | $bindable | `'tenant-corp-01'` |  |
| `tenants` | `TenantItem[]` |  |  | `[ { id: 'tenant-corp-01', name: '星谷数智总集团', code: 'HQ-GLOBAL', type: 'group', tier: 'enterprise', memberCount: 1280, status: 'active' }, { id: 'tenant-east-02', name: '华东大区创新科技中心', code: 'DIV-EAST', type: 'subsidiary', tier: 'enterprise', memberCount: 420, status: 'active' }, { id: 'tenant-cloud-03', name: 'SupaCloud 云原生实验室', code: 'LAB-CLOUD', type: 'workspace', tier: 'pro', memberCount: 65, status: 'active' }, { id: 'tenant-sandbox-04', name: '金融合规验收隔离沙箱', code: 'FIN-SANDBOX', type: 'subsidiary', tier: 'pro', memberCount: 18, status: 'trial' }, ]` |  |
| `recentTenantIds` | `string[]` |  |  | `['tenant-corp-01', 'tenant-east-02']` |  |
| `userRole` | `string` |  |  | `'全局系统主管'` |  |
| `isSwitching` | `boolean` |  |  | `false` |  |
| `allowCreate` | `boolean` |  |  | `true` |  |
| `placeholder` | `string` |  |  | `'选择工作区/租户'` |  |
| `searchPlaceholder` | `string` |  |  | `'搜索租户名称或编号…'` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onTenantSelect` | `((tenant: TenantItem) => void \| Promise<void>)` |  |  |
| `onCreateTenant` | `(() => void)` |  |  |
| `onManageWorkspaces` | `(() => void)` |  |  |

### WorkspaceInspector

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/content/WorkspaceInspector.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` | 是 |  |  |  |
| `description` | `string` |  |  |  |  |
| `open` | `boolean` |  |  | `true` |  |
| `openLabel` | `string` |  |  | `'Open inspector'` |  |
| `closeLabel` | `string` |  |  | `'Close inspector'` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `ontoggle` | `(open: boolean) => void` |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `children` | `Snippet` | 是 |  |
| `footer` | `Snippet` |  |  |

### WorkspaceLayout

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/content/WorkspaceLayout.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `secondaryWidth` | `string` |  |  | `'22rem'` |  |
| `secondaryCollapsed` | `boolean` |  |  | `false` |  |
| `secondaryCollapsedWidth` | `string` |  |  | `'3rem'` |  |
| `mobileOrder` | `'primary-first' \| 'secondary-first'` |  |  | `'primary-first'` |  |
| `label` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |
| `classNames` | `ProductWorkspaceClassNames` |  |  |  |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `primary` | `Snippet` | 是 |  |
| `secondary` | `Snippet` |  |  |
| `summary` | `Snippet` |  |  |

### WorkspaceSplitPane

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/content/WorkspaceSplitPane.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `secondaryWidth` | `string` |  |  | `'42%'` |  |
| `reverse` | `boolean` |  |  | `false` |  |
| `class` | `string` |  |  | `''` |  |

#### 插槽（Snippets）

| 插槽 | 类型签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `primary` | `Snippet` | 是 |  |
| `secondary` | `Snippet` | 是 |  |

### WorkspaceStageStepper

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/content/WorkspaceStageStepper.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `stages` | `WorkspaceStage[]` | 是 |  |  |  |
| `activeId` | `string` | 是 |  |  |  |
| `ariaLabel` | `string` |  |  | `'Workflow stages'` |  |
| `statusLabels` | `Partial<Record<WorkspaceStageStatus, string>>` |  |  | `{}` |  |
| `getStageAriaLabel` | `(stage: WorkspaceStage) => string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onselect` | `(stage: WorkspaceStage) => void` |  |  |

### WorkspaceTabBar

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/content/WorkspaceTabBar.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `items` | `WorkspaceTabItem[]` | 是 |  |  |  |
| `activeId` | `string` | 是 |  |  |  |
| `variant` | `'segmented' \| 'pill' \| 'underline'` |  |  | `'segmented'` |  |
| `ariaLabel` | `string` |  |  | `'Workspace tabs'` |  |
| `class` | `string` |  |  | `''` |  |

#### 事件与回调（Events & Callbacks）

| 事件/回调 | 签名 | 必填 | 说明 |
| --- | --- | --- | --- |
| `onselect` | `(item: WorkspaceTabItem) => void` |  |  |

### YearPicker

- 包入口：`@svadmin/ui` · 源码：`packages/ui/src/components/YearPicker.svelte`

#### 属性（Props）

| 属性 | TypeScript 类型 | 必填 | 双向绑定 | 默认值 | 说明 |
| --- | --- | --- | --- | --- | --- |
| `value` | `unknown` |  | $bindable | `null` |  |
| `values` | `unknown` |  | $bindable | `[]` |  |


## 组件级设计令牌全量速查（47 组 · 184 项）

所有令牌均定义在 `packages/ui/src/styles/component-tokens.css` 并映射至语义基元，可通过 `ConfigProvider.themeConfig.components` 或 CSS 自定义属性覆盖。

### Button

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `radius` | `--svadmin-button-radius` | `var(--border-radius-small, 2px)` | 按钮圆角 |
| `height` | `--svadmin-button-height` | `var(--svadmin-control-h)` | 默认按钮高度 |
| `paddingInline` | `--svadmin-button-padding-inline` | `15px` | 默认按钮左右内边距 |
| `fontWeight` | `--svadmin-button-font-weight` | `400` | 按钮字重 |
| `primaryBg` | `--svadmin-button-primary-bg` | `var(--primary)` | 主按钮背景色 |
| `primaryHoverBg` | `--svadmin-button-primary-hover-bg` | `var(--primary-5, var(--primary))` | 主按钮悬停背景色 |
| `primaryActiveBg` | `--svadmin-button-primary-active-bg` | `var(--primary-7, var(--primary))` | 主按钮按下背景色 |

### Input

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `bg` | `--svadmin-input-bg` | `var(--svadmin-fill-2, var(--muted))` | 输入框默认填充底色 |
| `hoverBg` | `--svadmin-input-hover-bg` | `var(--svadmin-fill-3, var(--border))` | 输入框悬停底色 |
| `activeBg` | `--svadmin-input-active-bg` | `var(--card)` | 输入框聚焦底色 |
| `borderColor` | `--svadmin-input-border-color` | `transparent` | 输入框默认边框色 |
| `activeBorderColor` | `--svadmin-input-active-border-color` | `var(--ring)` | 输入框聚焦边框色 |
| `radius` | `--svadmin-input-radius` | `var(--border-radius-small, 2px)` | 输入框圆角 |
| `height` | `--svadmin-input-height` | `var(--svadmin-control-h)` | 默认输入框高度 |

### Select

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `bg` | `--svadmin-select-bg` | `var(--svadmin-fill-2, var(--muted))` | 选择器默认底色 |
| `hoverBg` | `--svadmin-select-hover-bg` | `var(--svadmin-fill-3, var(--border))` | 选择器悬停底色 |
| `radius` | `--svadmin-select-radius` | `var(--border-radius-small, 2px)` | 选择器圆角 |
| `optionHeight` | `--svadmin-select-option-height` | `2.25rem` | 下拉选项行高 |
| `optionHoverBg` | `--svadmin-select-option-hover-bg` | `var(--muted)` | 下拉选项悬停底色 |
| `optionSelectedBg` | `--svadmin-select-option-selected-bg` | `var(--accent)` | 下拉选项选中底色 |

### Table

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `headerBg` | `--svadmin-table-header-bg` | `var(--muted)` | 表头背景色 |
| `headerColor` | `--svadmin-table-header-color` | `var(--foreground)` | 表头文字色 |
| `headerHeight` | `--svadmin-table-header-height` | `var(--svadmin-table-head-h)` | 表头行高 |
| `rowHeight` | `--svadmin-table-row-height` | `var(--svadmin-row-h)` | 表格数据行高 |
| `rowBg` | `--svadmin-table-row-bg` | `var(--card)` | 表格数据行背景色 |
| `rowHoverBg` | `--svadmin-table-row-hover-bg` | `var(--svadmin-fill-1, var(--background))` | 表格行悬停背景色 |
| `rowSelectedBg` | `--svadmin-table-row-selected-bg` | `var(--accent)` | 表格选中行背景色 |
| `borderColor` | `--svadmin-table-border-color` | `var(--border)` | 表格分割线颜色 |
| `cellFontSize` | `--svadmin-table-cell-font-size` | `var(--svadmin-text-body)` | 表格单元格字号 |

### Card

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `bg` | `--svadmin-card-bg` | `var(--card)` | 卡片背景色 |
| `borderColor` | `--svadmin-card-border-color` | `var(--border)` | 卡片边框色 |
| `radius` | `--svadmin-card-radius` | `var(--radius)` | 卡片圆角 |
| `padding` | `--svadmin-card-padding` | `1rem` | 卡片内边距 |
| `shadow` | `--svadmin-card-shadow` | `none` | 卡片默认阴影 |

### Tabs

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `inkBarColor` | `--svadmin-tabs-ink-bar-color` | `var(--primary)` | 线性标签激活指示条颜色 |
| `itemColor` | `--svadmin-tabs-item-color` | `var(--muted-foreground)` | 未激活标签文字色 |
| `itemActiveColor` | `--svadmin-tabs-item-active-color` | `var(--primary)` | 激活标签文字色 |
| `barBorderColor` | `--svadmin-tabs-bar-border-color` | `var(--border)` | 标签栏底部分割线颜色 |
| `itemHeight` | `--svadmin-tabs-item-height` | `var(--svadmin-control-h)` | 标签项高度 |

### Menu

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `bg` | `--svadmin-menu-bg` | `var(--sidebar)` | 菜单背景色 |
| `itemColor` | `--svadmin-menu-item-color` | `var(--sidebar-foreground)` | 菜单项文字色 |
| `itemHoverBg` | `--svadmin-menu-item-hover-bg` | `var(--svadmin-fill-2, var(--muted))` | 菜单项悬停背景色 |
| `itemActiveBg` | `--svadmin-menu-item-active-bg` | `var(--svadmin-fill-2, var(--muted))` | 激活菜单项背景色 |
| `itemActiveColor` | `--svadmin-menu-item-active-color` | `var(--primary)` | 激活菜单项文字与图标色 |
| `itemHeight` | `--svadmin-menu-item-height` | `2.5rem` | 纵向菜单项高度 |
| `itemRadius` | `--svadmin-menu-item-radius` | `var(--border-radius-small, 2px)` | 菜单项圆角 |

### Modal

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `bg` | `--svadmin-modal-bg` | `var(--color-bg-modal, var(--card))` | 弹窗背景色 |
| `radius` | `--svadmin-modal-radius` | `var(--radius-md)` | 弹窗圆角 |
| `shadow` | `--svadmin-modal-shadow` | `var(--shadow-overlay)` | 弹窗阴影 |

### Drawer

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `bg` | `--svadmin-drawer-bg` | `var(--card)` | 抽屉面板背景色 |
| `shadow` | `--svadmin-drawer-shadow` | `var(--shadow-overlay)` | 抽屉阴影 |

### Tag

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `radius` | `--svadmin-tag-radius` | `var(--border-radius-small, 2px)` | 标签圆角 |
| `height` | `--svadmin-tag-height` | `1.5rem` | 默认标签高度 |

### Pagination

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `itemSize` | `--svadmin-pagination-item-size` | `var(--svadmin-control-h)` | 分页按钮尺寸 |
| `itemRadius` | `--svadmin-pagination-item-radius` | `var(--border-radius-small, 2px)` | 分页按钮圆角 |
| `itemActiveBg` | `--svadmin-pagination-item-active-bg` | `var(--primary-light-1, var(--accent))` | 当前页码背景色 |
| `itemActiveColor` | `--svadmin-pagination-item-active-color` | `var(--primary)` | 当前页码文字色 |

### Form

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `labelColor` | `--svadmin-form-label-color` | `var(--foreground)` | 表单标签文字色 |
| `labelFontSize` | `--svadmin-form-label-font-size` | `var(--svadmin-text-body)` | 表单标签字号 |

### DatePicker

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `triggerBg` | `--svadmin-date-picker-trigger-bg` | `var(--svadmin-fill-2, var(--muted))` | 日期选择器触发器背景色 |
| `triggerHoverBg` | `--svadmin-date-picker-trigger-hover-bg` | `var(--svadmin-fill-3, var(--border))` | 日期选择器触发器悬停背景色 |
| `triggerRadius` | `--svadmin-date-picker-trigger-radius` | `var(--border-radius-small, 2px)` | 日期选择器触发器圆角 |
| `cellActiveBg` | `--svadmin-date-picker-cell-active-bg` | `var(--primary)` | 日历选中单元格背景色 |

### Cascader

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `triggerBg` | `--svadmin-cascader-trigger-bg` | `var(--svadmin-fill-2, var(--muted))` | 级联选择器触发器背景色 |
| `triggerRadius` | `--svadmin-cascader-trigger-radius` | `var(--border-radius-small, 2px)` | 级联选择器触发器圆角 |
| `optionHoverBg` | `--svadmin-cascader-option-hover-bg` | `var(--muted)` | 级联选项悬停背景色 |
| `tagBg` | `--svadmin-cascader-tag-bg` | `var(--muted)` | 级联多选标签背景色 |

### Tree

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `nodeHeight` | `--svadmin-tree-node-height` | `2rem` | 树节点默认行高 |
| `nodeHoverBg` | `--svadmin-tree-node-hover-bg` | `var(--svadmin-fill-2, var(--muted))` | 树节点悬停背景色 |
| `nodeSelectedBg` | `--svadmin-tree-node-selected-bg` | `var(--svadmin-fill-2, var(--muted))` | 树节点选中背景色 |
| `nodeSelectedColor` | `--svadmin-tree-node-selected-color` | `var(--primary)` | 树节点选中文字色 |

### Transfer

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `panelBg` | `--svadmin-transfer-panel-bg` | `var(--card)` | 穿梭框面板背景色 |
| `panelBorderColor` | `--svadmin-transfer-panel-border-color` | `var(--border)` | 穿梭框面板边框色 |
| `panelHeight` | `--svadmin-transfer-panel-height` | `18rem` | 穿梭框面板高度 |
| `itemSelectedBg` | `--svadmin-transfer-item-selected-bg` | `color-mix(in oklch, var(--primary) 10%, transparent)` | 穿梭框选中项背景色 |

### Steps

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `iconSize` | `--svadmin-steps-icon-size` | `1.75rem` | 步骤节点图标尺寸 |
| `processBg` | `--svadmin-steps-process-bg` | `var(--primary)` | 进行中步骤节点背景色 |
| `finishBg` | `--svadmin-steps-finish-bg` | `var(--primary-light-1, var(--accent))` | 已完成步骤节点背景色 |
| `connectorColor` | `--svadmin-steps-connector-color` | `var(--border)` | 步骤连线默认颜色 |

### Collapse

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `bg` | `--svadmin-collapse-bg` | `var(--card)` | 折叠面板容器背景色 |
| `borderColor` | `--svadmin-collapse-border-color` | `var(--border)` | 折叠面板边框与分割线颜色 |
| `headerBg` | `--svadmin-collapse-header-bg` | `var(--card)` | 折叠项标题栏背景色 |
| `headerHoverBg` | `--svadmin-collapse-header-hover-bg` | `var(--svadmin-fill-2, var(--muted))` | 折叠项标题栏悬停背景色 |

### Timeline

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `dotColor` | `--svadmin-timeline-dot-color` | `var(--primary)` | 时间轴节点默认圆点色 |
| `lineColor` | `--svadmin-timeline-line-color` | `var(--border)` | 时间轴连线默认颜色 |

### Tooltip

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `bg` | `--svadmin-tooltip-bg` | `var(--color-tooltip-bg, var(--svadmin-ink))` | 文字气泡背景色 |
| `radius` | `--svadmin-tooltip-radius` | `var(--border-radius-small, 2px)` | 文字气泡圆角 |

### Alert

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `radius` | `--svadmin-alert-radius` | `var(--border-radius-small, 2px)` | 警告提示圆角 |
| `paddingBlock` | `--svadmin-alert-padding-block` | `8px` | 警告提示上下内边距 |
| `paddingInline` | `--svadmin-alert-padding-inline` | `15px` | 警告提示左右内边距 |
| `infoBg` | `--svadmin-alert-info-bg` | `var(--primary-light-1, var(--accent))` | 信息提示默认背景色 |

### Badge

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `radius` | `--svadmin-badge-radius` | `var(--radius-sm)` | 徽标圆角 |
| `height` | `--svadmin-badge-height` | `1.25rem` | 徽标默认最小高度 |
| `paddingInline` | `--svadmin-badge-padding-inline` | `0.625rem` | 徽标左右内边距 |
| `fontSize` | `--svadmin-badge-font-size` | `0.75rem` | 徽标字号 |

### Switch

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `uncheckedBg` | `--svadmin-switch-unchecked-bg` | `var(--svadmin-fill-4, var(--input))` | 开关未选中轨道背景色 |
| `checkedBg` | `--svadmin-switch-checked-bg` | `var(--primary)` | 开关选中轨道背景色 |
| `thumbBg` | `--svadmin-switch-thumb-bg` | `var(--color-bg-white, var(--color-white, var(--card)))` | 开关圆点背景色 |

### Slider

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `railBg` | `--svadmin-slider-rail-bg` | `var(--svadmin-fill-3, var(--muted))` | 滑动输入条底轨背景色 |
| `trackBg` | `--svadmin-slider-track-bg` | `var(--primary)` | 滑动输入条已选区间色 |
| `thumbSize` | `--svadmin-slider-thumb-size` | `14px` | 滑动输入条滑块尺寸 |
| `thumbBorderColor` | `--svadmin-slider-thumb-border-color` | `var(--primary)` | 滑动输入条滑块边框色 |

### Progress

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `height` | `--svadmin-progress-height` | `4px` | 线形进度条高度 |
| `trackBg` | `--svadmin-progress-track-bg` | `var(--svadmin-fill-3, var(--border))` | 进度条轨道底色 |
| `fillBg` | `--svadmin-progress-fill-bg` | `var(--primary)` | 进度条默认填充色 |
| `infoColor` | `--svadmin-progress-info-color` | `var(--muted-foreground)` | 进度条数值文字颜色 |

### Popover

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `bg` | `--svadmin-popover-bg` | `var(--popover)` | 气泡卡片背景色 |
| `borderColor` | `--svadmin-popover-border-color` | `var(--border)` | 气泡卡片边框色 |
| `radius` | `--svadmin-popover-radius` | `var(--radius)` | 气泡卡片圆角 |
| `shadow` | `--svadmin-popover-shadow` | `var(--svadmin-shadow-popup, var(--svadmin-shadow-overlay))` | 气泡卡片阴影 |

### Dropdown

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `bg` | `--svadmin-dropdown-bg` | `var(--popover)` | 下拉菜单背景色 |
| `borderColor` | `--svadmin-dropdown-border-color` | `var(--svadmin-fill-3, var(--border))` | 下拉菜单边框色 |
| `radius` | `--svadmin-dropdown-radius` | `var(--radius)` | 下拉菜单圆角 |
| `itemHoverBg` | `--svadmin-dropdown-item-hover-bg` | `var(--svadmin-select-option-hover-bg, var(--muted))` | 下拉菜单项悬停底色 |
| `shadow` | `--svadmin-dropdown-shadow` | `var(--svadmin-shadow-popup, var(--svadmin-shadow-overlay))` | 下拉菜单阴影 |

### Upload

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `dropzoneBg` | `--svadmin-upload-dropzone-bg` | `var(--svadmin-fill-1, var(--muted))` | 上传拖拽区默认背景色 |
| `dropzoneHoverBg` | `--svadmin-upload-dropzone-hover-bg` | `var(--svadmin-fill-3, var(--muted))` | 上传拖拽区悬停背景色 |
| `dropzoneBorderColor` | `--svadmin-upload-dropzone-border-color` | `var(--border)` | 上传拖拽区边框色 |
| `radius` | `--svadmin-upload-radius` | `var(--border-radius-small, 2px)` | 上传区域与文件项圆角 |
| `itemBg` | `--svadmin-upload-item-bg` | `var(--svadmin-fill-1, var(--muted))` | 上传文件列表项背景色 |

### Notification

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `bg` | `--svadmin-notification-bg` | `var(--card)` | 通知提醒卡片背景色 |
| `borderColor` | `--svadmin-notification-border-color` | `var(--border)` | 通知提醒卡片边框色 |
| `radius` | `--svadmin-notification-radius` | `var(--radius)` | 通知提醒卡片圆角 |
| `width` | `--svadmin-notification-width` | `340px` | 通知提醒卡片宽度 |
| `padding` | `--svadmin-notification-padding` | `20px` | 通知提醒卡片内边距 |

### Descriptions

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `labelColor` | `--svadmin-descriptions-label-color` | `var(--muted-foreground)` | 描述列表标签文字颜色 |
| `contentColor` | `--svadmin-descriptions-content-color` | `var(--foreground)` | 描述列表内容文字颜色 |
| `borderColor` | `--svadmin-descriptions-border-color` | `var(--border)` | 带边框描述列表分割线颜色 |
| `headerBg` | `--svadmin-descriptions-header-bg` | `color-mix(in oklch, var(--muted) 40%, transparent)` | 带边框描述列表标签单元格背景色 |

### Avatar

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `bg` | `--svadmin-avatar-bg` | `var(--svadmin-fill-4, var(--muted))` | 头像占位默认背景色 |
| `color` | `--svadmin-avatar-color` | `var(--foreground)` | 头像占位默认文字颜色 |
| `size` | `--svadmin-avatar-size` | `2.5rem` | 默认尺寸头像宽高 |
| `squareRadius` | `--svadmin-avatar-square-radius` | `var(--radius-md)` | 方形头像圆角 |

### Breadcrumb

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `itemColor` | `--svadmin-breadcrumb-item-color` | `var(--muted-foreground)` | 面包屑常规项文字颜色 |
| `lastItemColor` | `--svadmin-breadcrumb-last-item-color` | `var(--foreground)` | 面包屑当前页文字颜色 |
| `linkHoverBg` | `--svadmin-breadcrumb-link-hover-bg` | `var(--svadmin-fill-2, var(--muted))` | 面包屑链接悬停背景色 |
| `linkHoverColor` | `--svadmin-breadcrumb-link-hover-color` | `var(--link-6, var(--primary))` | 面包屑链接悬停文字颜色 |
| `fontSize` | `--svadmin-breadcrumb-font-size` | `var(--svadmin-text-body)` | 面包屑字号 |

### Rate

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `starColor` | `--svadmin-rate-star-color` | `var(--color-gold-6, var(--warning))` | 评分高亮星标颜色 |
| `starBg` | `--svadmin-rate-star-bg` | `var(--muted-foreground)` | 评分未选中星标颜色 |
| `starSize` | `--svadmin-rate-star-size` | `32px` | 评分默认星标按钮尺寸 |
| `starGap` | `--svadmin-rate-star-gap` | `2px` | 评分星标间距 |

### Statistic

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `titleColor` | `--svadmin-statistic-title-color` | `var(--muted-foreground)` | 统计数值标题文字颜色 |
| `titleFontSize` | `--svadmin-statistic-title-font-size` | `var(--svadmin-text-body)` | 统计数值标题字号 |
| `valueColor` | `--svadmin-statistic-value-color` | `var(--foreground)` | 统计数值正文颜色 |
| `valueFontSize` | `--svadmin-statistic-value-font-size` | `1.625rem` | 统计数值正文字号 |

### Skeleton

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `bg` | `--svadmin-skeleton-bg` | `var(--svadmin-fill-2, var(--muted))` | 骨架屏基础占位背景色 |
| `shimmerColor` | `--svadmin-skeleton-shimmer-color` | `var(--svadmin-fill-3, var(--border))` | 骨架屏流光高亮颜色 |
| `radius` | `--svadmin-skeleton-radius` | `var(--border-radius-small, 2px)` | 骨架屏圆角 |

### ProTable

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `toolbarBg` | `--svadmin-pro-table-toolbar-bg` | `var(--card)` | 高级表格工具栏背景色 |
| `toolbarPadding` | `--svadmin-pro-table-toolbar-padding` | `0.75rem 1rem` | 高级表格工具栏内边距 |
| `filterBarBg` | `--svadmin-pro-table-filter-bar-bg` | `var(--svadmin-fill-1, var(--muted))` | 高级表格筛选栏背景色 |
| `batchBarBg` | `--svadmin-pro-table-batch-bar-bg` | `var(--accent)` | 高级表格批量操作栏背景色 |

### ProForm

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `groupBg` | `--svadmin-pro-form-group-bg` | `var(--card)` | 高级表单分组背景色 |
| `groupGap` | `--svadmin-pro-form-group-gap` | `1rem` | 高级表单分组间距 |
| `footerBarBg` | `--svadmin-pro-form-footer-bar-bg` | `var(--card)` | 高级表单底部操作栏背景色 |

### ProCard

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `headerBg` | `--svadmin-pro-card-header-bg` | `transparent` | 高级卡片头部背景色 |
| `splitColor` | `--svadmin-pro-card-split-color` | `var(--border)` | 高级卡片分栏分割线颜色 |
| `checkedBorderColor` | `--svadmin-pro-card-checked-border-color` | `var(--primary)` | 可选卡片选中边框色 |

### PageContainer

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `headerBg` | `--svadmin-page-container-header-bg` | `var(--card)` | 页面容器页头背景色 |
| `contentPadding` | `--svadmin-page-container-content-padding` | `1.25rem` | 页面容器内容区内边距 |
| `footerToolbarShadow` | `--svadmin-page-container-footer-toolbar-shadow` | `var(--shadow-overlay)` | 页面容器底部固定栏阴影 |

### ApprovalCenter

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `nodeBg` | `--svadmin-approval-center-node-bg` | `var(--card)` | 审批流节点背景色 |
| `nodePendingColor` | `--svadmin-approval-center-node-pending-color` | `var(--warning)` | 待审批节点状态主色 |
| `nodeApprovedColor` | `--svadmin-approval-center-node-approved-color` | `var(--success)` | 已通过节点状态主色 |

### KanbanBoard

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `laneBg` | `--svadmin-kanban-board-lane-bg` | `var(--svadmin-fill-1, var(--muted))` | 看板泳道背景色 |
| `cardBg` | `--svadmin-kanban-board-card-bg` | `var(--card)` | 看板任务卡片背景色 |
| `laneWidth` | `--svadmin-kanban-board-lane-width` | `18rem` | 看板泳道默认宽度 |

### GanttChart

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `barBg` | `--svadmin-gantt-chart-bar-bg` | `var(--primary)` | 甘特图任务条主填充色 |
| `milestoneColor` | `--svadmin-gantt-chart-milestone-color` | `var(--warning)` | 甘特图里程碑颜色 |
| `gridLineColor` | `--svadmin-gantt-chart-grid-line-color` | `var(--border)` | 甘特图时间网格线颜色 |

### PivotTable

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `cornerBg` | `--svadmin-pivot-table-corner-bg` | `var(--muted)` | 透视表角标区背景色 |
| `subtotalBg` | `--svadmin-pivot-table-subtotal-bg` | `var(--svadmin-fill-1, var(--muted))` | 透视表小计与总计背景色 |

### Surface

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `canvasBg` | `--svadmin-surface-canvas-bg` | `var(--background)` | 生成式画布容器背景色 |
| `widgetBg` | `--svadmin-surface-widget-bg` | `var(--card)` | 生成式画布组件卡片背景色 |
| `widgetRadius` | `--svadmin-surface-widget-radius` | `var(--radius)` | 生成式画布组件圆角 |

### Splitter

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `barBg` | `--svadmin-splitter-bar-bg` | `var(--border)` | 分隔面板拖拽条默认颜色 |
| `barHoverBg` | `--svadmin-splitter-bar-hover-bg` | `var(--primary)` | 分隔面板拖拽条悬停高亮色 |
| `barSize` | `--svadmin-splitter-bar-size` | `4px` | 分隔面板拖拽条厚度 |

### Tour

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `bg` | `--svadmin-tour-bg` | `var(--popover)` | 漫游式引导卡片背景色 |
| `maskColor` | `--svadmin-tour-mask-color` | `var(--svadmin-mask, rgba(0, 0, 0, 0.45))` | 漫游式引导遮罩颜色 |
| `radius` | `--svadmin-tour-radius` | `var(--radius-md)` | 漫游式引导卡片圆角 |

### Watermark

| Token Key | CSS 变量 | 回退默认值 | 说明 |
| --- | --- | --- | --- |
| `fontColor` | `--svadmin-watermark-font-color` | `rgba(128, 128, 128, 0.16)` | 水印文字颜色 |
| `fontSize` | `--svadmin-watermark-font-size` | `14px` | 水印文字字号 |


## 公共包全量导出索引

### @svadmin/ui（592 个组件导出）

`AboutSettings` · `Access` · `AccountCenterTemplate` · `ActivityFeed` · `ActivityTimeline` · `AdminApp` · `AdminLockController` · `AdvancedDetailTemplate` · `AdvancedFormTemplate` · `AdvancedProfileTemplate` · `AdvancedQueryBuilder` · `Affix` · `AnalysisTemplate` · `Anchor` · `AnchorLink` · `AnimatedCounter` · `AnomalyBadge` · `AntiTamperWatermark` · `ApiKeyList` · `ApiSettings` · `App` · `AppFooter` · `AppLayout` · `AppListSwitcher` · `AppShellPage` · `AppearanceSettings` · `AuditLogDrawer` · `AuditLogViewer` · `AuditSection` · `AuditTimeline` · `AuthPageShell` · `Authenticated` · `AutoComplete` · `AutoForm` · `AutoSaveIndicator` · `AutoTable` · `Avatar` · `AvatarField` · `AvatarGroup` · `BETA_SCHEMA_LAYOUT_TYPES` · `BackTop` · `Badge` · `BadgeRibbon` · `Barcode` · `BasicDetailTemplate` · `BasicFormTemplate` · `BasicListTemplate` · `BasicProfileTemplate` · `BatchActionBar` · `BatchEditModal` · `BatchEditorModal` · `BetaSchemaForm` · `BooleanField` · `Breadcrumbs` · `Button` · `ButtonGroup` · `COLUMN_LAYOUT_STORAGE_PREFIX` · `COMPONENT_TOKEN_REGISTRY` · `Calendar` · `Can` · `CanAccess` · `CancelTaskButton` · `CardGrid` · `CardListTemplate` · `CardMeta` · `Carousel` · `Cascader` · `CascaderPanel` · `CatchAllNavigate` · `ChartContainer` · `CheckCard` · `CheckCardGroup` · `CheckableTag` · `Checkbox` · `CheckboxGroup` · `CloneButton` · `CodeField` · `Col` · `Collapse` · `CollapseItemPanel` · `ColorPicker` · `ColumnFilterBuilder` · `ColumnHeaderFilter` · `ColumnSettings` · `ColumnVisibilityDrawer` · `ComboboxField` · `Command` · `CommandPalette` · `Comment` · `CommentThread` · `CompanyProfilePage` · `ConcurrentConflictModal` · `ConfigErrorScreen` · `ConfigProvider` · `ConfigurationPage` · `ConfirmDialog` · `ConfirmDialogHost` · `ContentPageHeader` · `ContentPageShell` · `ContextMenu` · `CopyButton` · `CopyField` · `CopyableText` · `Countdown` · `CoverageMatrix` · `CreateButton` · `CreateInferencer` · `CreatePage` · `CurrencyField` · `CursorListFooter` · `DARK_QUERY` · `DEFAULT_BATCH_PASTE_SEPARATORS` · `DEFAULT_COLUMN_MAX_WIDTH` · `DEFAULT_COLUMN_MIN_WIDTH` · `DEFAULT_CUSTOM_BRAND_COLOR` · `DEFAULT_ISO_DATE_ADAPTER` · `DEFAULT_NEUTRAL_TINT` · `DEFAULT_OVERLAY_ZINDEX_BASE` · `DashboardMetricGrid` · `DashboardPage` · `DashboardView` · `DataPanel` · `DataState` · `DataTable` · `DataTableShell` · `DateField` · `DatePicker` · `DateRangeField` · `DateRangeInput` · `DateRangePicker` · `DateTimeInput` · `DateTimePicker` · `DateTimeRangePicker` · `DeleteButton` · `DescriptionList` · `Descriptions` · `DetailDrawer` · `DevTools` · `DevframePanel` · `DiffViewer` · `DigitRangeField` · `DigitRangeInput` · `DirectoryTree` · `Divider` · `DoubleCheckModal` · `DragSortTable` · `DraggableGrid` · `DraggableHeader` · `DraggableRowTable` · `Drawer` · `DrawerForm` · `DropdownButton` · `DynamicFormList` · `EditButton` · `EditInferencer` · `EditPage` · `EditableProTable` · `EditableTable` · `EditableTabs` · `EllipsisText` · `EmailField` · `Empty` · `EmptyState` · `ErrorBoundary` · `ErrorComponent` · `ErrorPage` · `ErrorSummary` · `EvidenceCard` · `ExceptionTemplate` · `ExportButton` · `FONT_FAMILY_MAP` · `FeedbackNotice` · `FieldRenderer` · `FileBrowser` · `FileField` · `FileList` · `FileUpload` · `FilterBuilder` · `FilterDropdown` · `FilterTagBar` · `FilterToolbar` · `Flex` · `FloatButton` · `FloatButtonBackTop` · `FloatButtonGroup` · `FooterToolbar` · `ForgotPasswordPage` · `Form` · `FormDependency` · `FormDirtyDiffModal` · `FormEditableTableField` · `FormItem` · `FormList` · `FormProvider` · `FullScreenButton` · `FullscreenButton` · `GetStartedPage` · `GlobalNoticeDrawer` · `GlobalShortcuts` · `Grid` · `GridCell` · `GridItem` · `GroupFormTemplate` · `GroupedTable` · `Header` · `HighlightText` · `INTENT_PRELOAD_BUDGET` · `Icon` · `Image` · `ImageCropModal` · `ImageCropper` · `ImageField` · `ImagePreview` · `ImagePreviewGroup` · `ImportButton` · `ImportDropzone` · `ImportMembersPage` · `ImportWizard` · `InferencerPanel` · `InfiniteList` · `InlineEdit` · `Input` · `InputGroup` · `InputNumber` · `InputPair` · `InputPassword` · `InputSearch` · `InputTag` · `InputTextArea` · `IntegrationCard` · `IntegrationsSettings` · `ItemList` · `JsonField` · `JsonSchemaForm` · `JsonViewer` · `KeyboardShortcuts` · `KeyboardShortcutsModal` · `KpiCard` · `Label` · `Layout` · `LayoutContent` · `LayoutFooter` · `LayoutHeader` · `LayoutKeepAliveViewport` · `LayoutPrimitive` · `LayoutSider` · `LayoutTabBar` · `LightFilter` · `Link` · `List` · `ListButton` · `ListFooter` · `ListInferencer` · `ListItem` · `ListItemMeta` · `ListPage` · `ListPagination` · `LiveIndicator` · `LockScreen` · `LoginForm` · `LoginFormPage` · `LoginPage` · `LoginTemplate` · `MINI_DENSITY_METRICS` · `MOBILE_QUERY` · `MarkdownField` · `Marquee` · `Masonry` · `MasterDetailView` · `MediaLibraryModal` · `MediaPlayer` · `MediaThumbnail` · `MemberList` · `MembersStarterPage` · `Mention` · `Mentions` · `MentionsInput` · `Menu` · `MenuItem` · `MenuItemGroup` · `MenuManagementTemplate` · `Message` · `MetricBlock` · `MetricGrid` · `MetricStrip` · `Modal` · `ModalContextHolder` · `ModalForm` · `ModalStepsForm` · `MoneyInput` · `MonitorTemplate` · `MonthPicker` · `MultiDimensionAnalysisTemplate` · `MultiSelectField` · `MultiTabKeepAlive` · `NUMERIC_INPUT_LOCALES` · `NativeCustomizableSelect` · `NavigateToResource` · `NetworkTable` · `NetworkUserCard` · `Notification` · `NotificationCenter` · `NotificationDrawer` · `NotificationDrawerItem` · `NotificationHost` · `NotificationsSettings` · `NumberField` · `NumberInput` · `NumericInput` · `OKLCH_QUICK_SEEDS` · `OVERLAY_ZINDEX_CONTEXT_KEY` · `OfflineBanner` · `OfflineSyncBanner` · `OtpInput` · `Overflow` · `OverflowList` · `PHONE_DIAL_CODES` · `PRESET_TAG_COLOR_CLASSES` · `PageContainer` · `PageHeader` · `PagePattern` · `PageSection` · `PageSkeleton` · `PageToolbar` · `Paragraph` · `PasswordInput` · `PercentField` · `PercentInput` · `PermissionMatrix` · `PhoneField` · `PhoneInput` · `PivotExportButton` · `Popconfirm` · `PresenceAvatarGroup` · `PresenceAvatars` · `ProCard` · `ProCardDivider` · `ProCardGroup` · `ProCardTabPane` · `ProDescriptionDictValue` · `ProDescriptions` · `ProDescriptionsItem` · `ProField` · `ProForm` · `ProFormCaptcha` · `ProFormCascader` · `ProFormCheckbox` · `ProFormColorPicker` · `ProFormDatePicker` · `ProFormDateRangePicker` · `ProFormDateTimePicker` · `ProFormDateTimeRangePicker` · `ProFormDependency` · `ProFormDigit` · `ProFormDigitRange` · `ProFormFieldOption` · `ProFormFieldSet` · `ProFormFieldShell` · `ProFormGroup` · `ProFormList` · `ProFormMoney` · `ProFormPassword` · `ProFormRadio` · `ProFormRate` · `ProFormSegmented` · `ProFormSelect` · `ProFormSlider` · `ProFormSwitch` · `ProFormText` · `ProFormTextArea` · `ProFormTimePicker` · `ProFormTimeRangePicker` · `ProFormTreeSelect` · `ProFormUploadButton` · `ProFormUploadDragger` · `ProList` · `ProListCardGridConfig` · `ProSkeleton` · `ProTable` · `ProfileCard` · `ProfilePage` · `ProfileTemplate` · `ProfileVariantSections` · `Progress` · `ProjectCard` · `ProjectsGrid` · `PublicProfilePage` · `QRCode` · `QuarterPicker` · `QueryBuilder` · `QueryFilter` · `REDUCED_MOTION_QUERY` · `Radio` · `RadioGroup` · `RadioItem` · `RangePicker` · `RangeSlider` · `Rate` · `RatingField` · `RecordDetailDrawer` · `RefreshButton` · `RegisterPage` · `RegisterResultPage` · `RelationField` · `RelationPicker` · `ResizableGrid` · `ResizeBox` · `ResourceAccessGuard` · `ResourceInferencer` · `ResourceOperationsPage` · `ResourceOverview` · `ResponsiveOverflowTagsPopover` · `Result` · `ResultPage` · `ResultTemplate` · `RetryTaskButton` · `Ribbon` · `RichSelect` · `RichTextField` · `RolesSettings` · `RouteAccessGuard` · `Row` · `RowActions` · `SEMANTIC_ANATOMY_SLOT_CATALOG` · `SEMANTIC_ANATOMY_SLOT_SCHEMA` · `SUPPORTED_COMPONENT_LOCALES` · `SafeDeleteConfirm` · `SaveButton` · `SavedViewsMenu` · `SchemaQuickFields` · `ScreenLock` · `ScrollArea` · `ScrollableTable` · `Scrollbar` · `SearchListTemplate` · `SearchTableTemplate` · `SearchTableToolbar` · `SectionHeader` · `SecurityEventTable` · `SecurityLogPage` · `SecuritySettings` · `Segmented` · `SegmentedControl` · `SegmentedOption` · `Select` · `SelectField` · `Separator` · `SettingsEnterprisePage` · `SettingsFieldRow` · `SettingsGroup` · `SettingsPage` · `SettingsPlainPage` · `SettingsSidebarPage` · `ShowButton` · `ShowInferencer` · `ShowPage` · `Sidebar` · `Skeleton` · `SkeletonAvatar` · `SkeletonAvatarPart` · `SkeletonButton` · `SkeletonButtonPart` · `SkeletonForm` · `SkeletonFormPart` · `SkeletonImage` · `SkeletonInput` · `SkeletonInputPart` · `SkeletonNode` · `SkeletonTable` · `SkeletonTablePart` · `Slider` · `SliderCaptcha` · `Space` · `SpaceCompact` · `Spin` · `Split` · `SplitGroup` · `SplitNavigationRail` · `SplitPaneLayout` · `Splitter` · `SplitterPanel` · `Statistic` · `StatisticCard` · `StatisticCardGroup` · `StatisticTimer` · `StatsCard` · `StatusBadge` · `StatusIllustration` · `StatusPill` · `StatusTabs` · `StepForm` · `StepFormTemplate` · `StepWizard` · `Steps` · `StepsForm` · `StepsFormIndicators` · `StepsFormStepForm` · `SubMenu` · `SvadminLogo` · `Switch` · `SystemErrorState` · `TABLET_QUERY` · `TOUCH_QUERY` · `TabBar` · `TableDualSummaryFooter` · `TableSavedViewsBar` · `TableSummary` · `TableToolbar` · `TableTransfer` · `Tag` · `TagField` · `TagSelect` · `TagsInput` · `TaskDetails` · `TaskList` · `TaskProgressBar` · `TaskQueueDrawer` · `TaskStatusBadge` · `TeamCard` · `TeamCrewTablePage` · `TeamMembersPage` · `TeamsShowcase` · `TemplatePageShell` · `TenantSwitcher` · `Text` · `TextDiffViewer` · `TextField` · `Textarea` · `ThemeDesignLabPanel` · `ThemeProvider` · `ThemeSettingsDrawer` · `ThemeStudio` · `ThemedTitle` · `TimePicker` · `TimePickerPanel` · `TimeRangePicker` · `Timeline` · `TimelineItemNode` · `Title` · `Toast` · `TooltipButton` · `TooltipSingletonGroup` · `TopProgressBar` · `Tour` · `TourGuide` · `Transfer` · `Tree` · `TreeSelect` · `TreeTable` · `TreeTransfer` · `Trend` · `TrendIndicator` · `Trigger` · `TwoFactorAuthPage` · `TwoFactorStepper` · `Typography` · `TypographyEllipsis` · `TypographyParagraph` · `TypographyText` · `UndoableNotification` · `UnsavedChangesGuard` · `UnsavedChangesModal` · `UnsavedChangesPrompt` · `UpdatePasswordPage` · `Upload` · `UploadField` · `UrlField` · `UserCardsNFTPage` · `UserInfoTemplate` · `UserProfilePage` · `UserSettingsTemplate` · `VerificationCode` · `VersionDiffViewer` · `VideoPlayer` · `ViewModeToggle` · `VirtualList` · `VirtualTable` · `VirtualTreeSelect` · `WaterMark` · `Watermark` · `WatermarkContainer` · `WeekPicker` · `WorkflowStepper` · `WorkplaceTemplate` · `WorkspaceActionBar` · `WorkspaceInspector` · `WorkspaceLayout` · `WorkspaceSplitPane` · `WorkspaceStageStepper` · `WorkspaceTabBar` · `YearPicker` · `ZERO_FOUC_DEFAULT_STORAGE_KEY`

### @svadmin/ui-enterprise（251 个企业级导出）

`AbacPolicyMatrix` · `AccessRevocationMatrix` · `ActionPalette` · `AdminCopilotWidget` · `AlertBanner` · `AlertIncidentTimeline` · `AnnouncementBanner` · `ApiPlayground` · `ApiRouteRuleCard` · `ApprovalActionCard` · `ApprovalCenter` · `ApprovalChainBuilder` · `ApprovalNodeDrawer` · `ApprovalTimeline` · `ApprovalTimelineStatus` · `ApproverNodeConfig` · `AsyncExportModal` · `AttributeBasedAccessControlMatrix` · `AudioFeedbackProvider` · `AudioVisualInspector` · `AuditSnapshotCapture` · `AuditTrailInspector` · `BackgroundTaskDrawer` · `BatchImportDropzone` · `BatchImportPipeline` · `BillingInvoiceDrawer` · `BpmnWorkflowDesigner` · `CannedResponsePicker` · `CanvasAnnotation` · `CascadingAssigner` · `ChartAnnotationOverlay` · `CircuitBreakerCard` · `ClusterHealthMatrix` · `ClusterTopologyGraph` · `ClusterTrafficVisualizer` · `ColumnMappingBuilder` · `ColumnMappingTable` · `ComplianceEvidenceCard` · `ComplianceWordFilter` · `ContentModerationCenter` · `ContentReviewWorkbench` · `ContractClauseDiffViewer` · `ContractSigningPad` · `ConversionFunnel` · `CopilotFloatWidget` · `CronExpressionBuilder` · `CronSchedulerMatrix` · `CrossAppStateBus` · `CrossTableSummary` · `DashboardGridLayout` · `DashboardLayoutStorage` · `DashboardPresetManager` · `DashboardWidget` · `DataArchiveStudio` · `DataFreshnessIndicator` · `DataImportDropzone` · `DataImportPipeline` · `DataLineageGraph` · `DataMaskCenter` · `DataMaskPolicyEngine` · `DataRetentionPolicyEditor` · `DataScopeRuleEditor` · `DataScreenContainer` · `DatabaseQueryRunner` · `DecisionTable` · `DiagnosticInspector` · `DocumentPrintPreview` · `DocumentPrintStudio` · `DualApprovalGate` · `DynamicSplitter` · `DynamicWidgetGrid` · `ElectronicSealInspector` · `ElectronicSealStamp` · `ElectronicSealValidationType` · `EmbeddedSandbox` · `EmployeeOffboardingAuditor` · `EntityComparisonDrawer` · `EnvVariableEditor` · `ExcelExportButton` · `ExcelImportWizard` · `ExifMetadataAuditor` · `ExportCenterModal` · `ExportSecurityWatermark` · `FeatureAnnouncementModal` · `FeatureFlagStudio` · `FieldLineageTracker` · `FieldMappingBuilder` · `FieldMappingTable` · `FormulaField` · `FreshnessPill` · `FullscreenDashboardLayout` · `GanttChart` · `GatewayHttpMethod` · `GatewayRouteEditor` · `GeoScatterMap` · `GlobalCommandOmnibar` · `GrayReleaseManager` · `HandoverChecklistDrawer` · `HealthServiceStatus` · `HmacSignatureCalculator` · `HotkeysGuideModal` · `HotkeysHelpModal` · `HttpQuickRunner` · `I18nLanguagePackEditor` · `I18nStudio` · `IconApprove` · `IconAudit` · `IconBilling` · `IconCluster` · `IconMonitor` · `IconReject` · `IconSeal` · `IconSecurity` · `IconTenant` · `IconWorkflow` · `IdentityProviderManager` · `ImportDataValidator` · `ImportPreviewValidator` · `IncidentWarRoomDrawer` · `InvoiceDetailDrawer` · `IpAccessControlDrawer` · `IpAccessRuleEditor` · `IpWhitelistDrawer` · `KanbanBoard` · `LegalClauseComparator` · `LiveStreamLogViewer` · `LocalStorageAdapter` · `LogicalRuleTree` · `MaskedText` · `MasterSubTableDrawer` · `MediaAuthenticityAuditCard` · `MediaCardSelect` · `MediaGallery` · `MediaInspectionCard` · `MemoryStorageAdapter` · `MetricEventAnnotation` · `MetricsDeltaPill` · `MicroAppBridge` · `MicroAppBridgeMessage` · `MicroAppFrame` · `MicroAppRouteSync` · `MicroAppSandbox` · `MicroAppStateBusIndicator` · `MockDataInterceptor` · `MockHttpMethod` · `MultiModalMediaGallery` · `MultiQuotaProgress` · `NestedRecordExplorer` · `NumberRoll` · `OfflineGuard` · `OfflineMockStudio` · `OmnibarCommandPalette` · `OrgChart` · `OrgTreePicker` · `PdfDocumentViewer` · `PeriodComparisonCard` · `PermissionAuditDiffModal` · `PermissionSimulator` · `PipelineFunnelChart` · `PivotDrilldownModal` · `PivotMatrix` · `PivotTable` · `PlanUsageQuotaBar` · `PricingCard` · `PricingMatrixTable` · `PricingTable` · `PrintPreviewModal` · `PrintTemplateDesigner` · `PrintableBill` · `PrintableReportLayout` · `PrivilegeDeprovisionCard` · `PrivilegeElevationModal` · `QueryAiExplainer` · `QuickActionDrawer` · `QuickReplyDrawer` · `QuotaEnforcementGuard` · `QuotaProgressBar` · `RateLimitPolicyPanel` · `RealtimeMonitorView` · `RecordAnnotationBox` · `RecordCompareModal` · `RegionDistributionMap` · `RemoteKVAdapter` · `ReportPrintLayout` · `ResizableSplitter` · `ResourceCapacityPredictor` · `RolePermissionComparator` · `RolePermissionSandbox` · `RoleSwitcher` · `RowLevelSecurityEditor` · `RuleExpressionBuilder` · `SankeyChart` · `ScheduledJobManager` · `SchemaVisualModeler` · `ScreenAntiLeakGuard` · `SecretVaultManager` · `SecureDataExporter` · `SecurityAuditTimeline` · `SensitiveDataMask` · `SensitiveWordAuditor` · `ServerStatusGrid` · `ServiceDeskTicketCard` · `ServiceHealthGrid` · `SessionTimeoutGuard` · `ShiftScheduler` · `SignatureDebugger` · `SignaturePad` · `SnapshotTimelineReplay` · `SpreadsheetView` · `SqlConsole` · `SqlRuleAiExplainer` · `SslCertificateMonitorCard` · `SsoConnectionStudio` · `StampAuthenticityCard` · `StepUpAuthModal` · `SubAppRuntimeSandbox` · `SubAppUrlSynchronizer` · `SupportTicketCard` · `SystemCapacityForecastCard` · `SystemHealthCheckDashboard` · `TableAggregationFooter` · `TableClipboardManager` · `TableColumnSumSummary` · `TailLogConsole` · `TaskCenter` · `TenantContextSwitcher` · `TenantQuotasMatrix` · `ThreadedCommentDrawer` · `TierFeatureComparison` · `TimeTravelDiff` · `TlsCertExpiryRadar` · `TrafficTopologyInspector` · `TranslationManager` · `TreeTransfer` · `TreeTransferSelect` · `TwoPersonRuleModal` · `UsageCard` · `VirtualCardGrid` · `WatermarkPolicyStudio` · `WebhookEventSimulator` · `WebhookSimulator` · `WhatIsNewModal` · `WidgetContainer` · `WorkShiftCalendar` · `WorkflowDesigner` · `WorkflowExecutionTracker` · `WorkflowGraphDesigner` · `WorkflowInstanceTracker` · `WorkflowNodeInspector` · `WorkflowProcessCard` · `WorkspaceContextSwitcher`

### @svadmin/charts（72 个图表导出）

`AreaChart` · `BarChart` · `BidirectionalBarChart` · `BoxPlotChart` · `BubbleChart` · `BulletChart` · `CANVAS_FAST_PATH_THRESHOLD` · `CHART_BRUSH_CONTEXT_KEY` · `CHART_CONFIG_CONTEXT_KEY` · `CHART_PALETTE` · `CHART_SYNC_REGISTRY_CONTEXT_KEY` · `CHINA_BOUNDS` · `CHINA_GEO_FEATURES` · `CalendarHeatmapChart` · `CandlestickChart` · `Chart` · `ChartContainer` · `ChartInteractiveOverlay` · `ChartLegendContent` · `ChartTooltipContent` · `ChordChart` · `ComboChart` · `DARK_DATA_PALETTE_20` · `DARK_SAFE_CHART_PALETTE` · `DecompositionTreeChart` · `DonutChart` · `DualAxesChart` · `FacetChart` · `FunnelChart` · `GaugeChart` · `GeoMapChart` · `GraphChart` · `HeatmapChart` · `HistogramChart` · `LIGHT_DATA_PALETTE_20` · `LayerCandlestickChart` · `LayerDualAxesChart` · `LayerFunnelChart` · `LayerGaugeChart` · `LayerHeatmapChart` · `LayerRadarChart` · `LayerSankeyChart` · `LayerScatterChart` · `LayerTreemapChart` · `LineChart` · `LiquidChart` · `MarimekkoChart` · `OrganizationGraph` · `ParallelChart` · `PictorialBarChart` · `PieChart` · `RadarChart` · `RadialBarChart` · `RingProgress` · `RoseChart` · `SankeyChart` · `ScatterChart` · `SpeedometerGauge` · `StockChart` · `SunburstChart` · `TinyArea` · `TinyColumn` · `TinyLine` · `TinyProgress` · `TinySparkline` · `TreemapChart` · `VennChart` · `ViolinChart` · `WORLD_BOUNDS` · `WORLD_GEO_FEATURES` · `WaterfallChart` · `WordCloudChart`
