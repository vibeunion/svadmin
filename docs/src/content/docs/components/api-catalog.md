---
title: Component API Catalog
description: Auto-generated Props reference, TypeScript $props() API tables, events, snippets, state matrix, and Svelte 5 snippets.
---

# Generated component reference

Generated from `packages/ui/src/component-registry.ts` and `packages/ui/src/design-contract.ts`.
Do not edit by hand. Refresh with `bun scripts/component-docs.ts --write`.

## Design contract

| Contract | svadmin/design-v1 |
| Page families | list, form, detail, workspace, dashboard |
| Page states | ready, loading, empty, filtered-empty, error, forbidden |
| Metric tones | neutral, success, warning, danger, info |

## PagePattern

`@svadmin/ui/components/PagePattern.svelte`

### Props

| Prop | Kind | Required | Default | Values | Description |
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

### State matrix

| State | Component |
| --- | --- |
| ready | page-pattern |
| loading | page-pattern |
| empty | page-pattern |
| filtered-empty | page-pattern |
| error | page-pattern |
| forbidden | page-pattern |

### Copy as Svelte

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

### Props

| Prop | Kind | Required | Default | Values | Description |
| --- | --- | --- | --- | --- | --- |
| title | string |  |  |  |  |
| eyebrow | string |  |  |  |  |
| description | string |  |  |  |  |
| pageId | string |  |  |  |  |
| width | enum |  | default | narrow, default, wide, full |  |
| density | enum |  | comfortable | comfortable, compact | Deprecated compatibility prop; use the shared baseline. |
| headingLevel | enum |  | h1 | h1, h2 |  |
| class | string |  |  |  |  |

### State matrix

| State | Component |
| --- | --- |
| default | content-page-shell |

### Copy as Svelte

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

### Props

| Prop | Kind | Required | Default | Values | Description |
| --- | --- | --- | --- | --- | --- |
| title | string | yes |  |  |  |
| eyebrow | string |  |  |  |  |
| description | string |  |  |  |  |
| breadcrumbs | string[] |  |  |  |  |
| class | string |  |  |  |  |

### State matrix

| State | Component |
| --- | --- |
| default | content-page-header |

### Copy as Svelte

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

### Props

| Prop | Kind | Required | Default | Values | Description |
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

### State matrix

| State | Component |
| --- | --- |
| default | metric-block |
| loading | metric-block |

### Copy as Svelte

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

### Props

| Prop | Kind | Required | Default | Values | Description |
| --- | --- | --- | --- | --- | --- |
| label | string | yes |  |  |  |
| description | string |  |  |  |  |
| separated | boolean |  | false |  |  |
| class | string |  |  |  |  |

### State matrix

| State | Component |
| --- | --- |
| default | settings-field-row |
| separated | settings-field-row |

### Copy as Svelte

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

### Props

| Prop | Kind | Required | Default | Values | Description |
| --- | --- | --- | --- | --- | --- |
| title | string | yes |  |  |  |
| description | string |  |  |  |  |
| class | string |  |  |  |  |
| bodyClass | string |  |  |  |  |

### State matrix

| State | Component |
| --- | --- |
| default | settings-group |

### Copy as Svelte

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

### Props

| Prop | Kind | Required | Default | Values | Description |
| --- | --- | --- | --- | --- | --- |
| secondaryWidth | string |  | 22rem |  |  |
| secondaryCollapsed | boolean |  | false |  |  |
| secondaryCollapsedWidth | string |  | 3rem |  |  |
| mobileOrder | enum |  | primary-first | primary-first, secondary-first |  |
| class | string |  |  |  |  |

### State matrix

| State | Component |
| --- | --- |
| default | workspace-layout |
| secondary-collapsed | workspace-layout |

### Copy as Svelte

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

### Props

| Prop | Kind | Required | Default | Values | Description |
| --- | --- | --- | --- | --- | --- |
| variant | enum |  | default | default, outline, secondary, ghost, destructive, link, dashed, text |  |
| size | enum |  | default | default, xs, sm, lg, icon, icon-xs, icon-sm, icon-lg |  |
| disabled | boolean |  | false |  |  |
| disabledReason | string |  |  |  |  |

### State matrix

| State | Component |
| --- | --- |
| default | button |
| disabled | button |
| focus-visible | button |

### Copy as Svelte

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

### Props

| Prop | Kind | Required | Default | Values | Description |
| --- | --- | --- | --- | --- | --- |
| variant | enum |  | default | default, secondary, destructive, subtle, subtle-success, subtle-warning, subtle-destructive, subtle-pill, outline, ghost, link |  |
| size | enum |  | default | default, compact |  |

### State matrix

| State | Component |
| --- | --- |
| default | badge |

### Copy as Svelte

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

### Props

| Prop | Kind | Required | Default | Values | Description |
| --- | --- | --- | --- | --- | --- |

### State matrix

| State | Component |
| --- | --- |
| default | textarea |
| disabled | textarea |
| focus-visible | textarea |
| aria-invalid | textarea |

### Copy as Svelte

```svelte
<textarea />
```
## SectionHeader

`@svadmin/ui/components/content/SectionHeader.svelte`

### Props

| Prop | Kind | Required | Default | Values | Description |
| --- | --- | --- | --- | --- | --- |
| title | string | yes |  |  |  |
| description | string |  |  |  |  |
| id | string |  |  |  |  |
| class | string |  |  |  |  |

### State matrix

| State | Component |
| --- | --- |
| default | section-header |

### Copy as Svelte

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

### Props

| Prop | Kind | Required | Default | Values | Description |
| --- | --- | --- | --- | --- | --- |
| class | string |  |  |  |  |

### State matrix

| State | Component |
| --- | --- |
| default | page-toolbar |

### Copy as Svelte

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

### Props

| Prop | Kind | Required | Default | Values | Description |
| --- | --- | --- | --- | --- | --- |
| status | enum | yes |  | success, warning, danger, info, neutral |  |
| label | string |  |  |  | Defaults to status |
| class | string |  |  |  |  |

### State matrix

| State | Component |
| --- | --- |
| default | status-badge |

### Copy as Svelte

```svelte
<StatusBadge
  status="success"
 />
```
## card

`@svadmin/ui/components/ui/card/card.svelte`

### Props

| Prop | Kind | Required | Default | Values | Description |
| --- | --- | --- | --- | --- | --- |
| size | enum |  | default | default, sm |  |
| hoverable | boolean |  | false |  |  |
| bordered | boolean |  | true |  |  |
| loading | boolean |  | false |  |  |
| class | string |  |  |  |  |

### State matrix

| State | Component |
| --- | --- |
| default | card |
| hoverable | card |
| loading | card |

### Copy as Svelte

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

### Props

| Prop | Kind | Required | Default | Values | Description |
| --- | --- | --- | --- | --- | --- |
| variant | enum |  | default | default, destructive, warning, success |  |
| banner | boolean |  | false |  |  |
| closable | boolean |  | false |  |  |
| showIcon | boolean |  | false |  |  |
| center | boolean |  | false |  |  |
| class | string |  |  |  |  |

### State matrix

| State | Component |
| --- | --- |
| default | alert |
| banner | alert |
| closable | alert |

### Copy as Svelte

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

### Props

| Prop | Kind | Required | Default | Values | Description |
| --- | --- | --- | --- | --- | --- |
| position | enum |  | top | top, bottom, left, right |  |
| orientation | enum |  | horizontal | horizontal, vertical |  |
| variant | enum |  | default | default, line, card, card-gutter, rounded, capsule, text |  |
| size | enum |  | default | mini, small, default, large |  |
| class | string |  |  |  |  |

### State matrix

| State | Component |
| --- | --- |
| default | tabs |
| active | tabs |
| disabled | tabs |

### Copy as Svelte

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

### Props

| Prop | Kind | Required | Default | Values | Description |
| --- | --- | --- | --- | --- | --- |
| size | enum |  |  | sm, md, lg |  |
| loading | boolean |  | false |  |  |
| fullscreenable | boolean |  | false |  |  |
| draggable | boolean |  | false |  |  |
| class | string |  |  |  |  |

### State matrix

| State | Component |
| --- | --- |
| open | dialog |
| closed | dialog |
| loading | dialog |
| fullscreen | dialog |

### Copy as Svelte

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

### Props

| Prop | Kind | Required | Default | Values | Description |
| --- | --- | --- | --- | --- | --- |
| open | boolean |  | false |  |  |
| side | enum |  | right | left, right, top, bottom |  |
| resizable | boolean |  | false |  |  |
| loading | boolean |  | false |  |  |
| class | string |  |  |  |  |

### State matrix

| State | Component |
| --- | --- |
| open | sheet |
| closed | sheet |
| loading | sheet |

### Copy as Svelte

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

### Props

| Prop | Kind | Required | Default | Values | Description |
| --- | --- | --- | --- | --- | --- |
| size | enum |  | default | mini, small, compact, sm, default, large, lg |  |
| status | enum |  | normal | normal, success, warning, error, loading |  |
| allowClear | boolean |  | false |  |  |
| showCount | boolean |  | false |  |  |
| class | string |  |  |  |  |

### State matrix

| State | Component |
| --- | --- |
| default | input |
| focus | input |
| disabled | input |
| loading | input |
| error | input |
| warning | input |
| success | input |

### Copy as Svelte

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

### Props

| Prop | Kind | Required | Default | Values | Description |
| --- | --- | --- | --- | --- | --- |
| size | enum |  | default | mini, small, default, large, compact |  |
| status | enum |  | normal | normal, warning, error |  |
| borderless | boolean |  | false |  |  |
| class | string |  |  |  |  |

### State matrix

| State | Component |
| --- | --- |
| default | select |
| disabled | select |
| error | select |

### Copy as Svelte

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

### Props

| Prop | Kind | Required | Default | Values | Description |
| --- | --- | --- | --- | --- | --- |
| current | number |  | 0 |  |  |
| direction | enum |  | horizontal | horizontal, vertical |  |
| type | enum |  | default | default, line, dot, arrow, navigation, inline |  |
| size | enum |  | default | mini, small, default, large |  |
| status | enum |  | process | wait, process, finish, error |  |
| lineless | boolean |  | false |  |  |
| class | string |  |  |  |  |

### State matrix

| State | Component |
| --- | --- |
| wait | steps |
| process | steps |
| finish | steps |
| error | steps |
| disabled | steps |

### Copy as Svelte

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

### Props

| Prop | Kind | Required | Default | Values | Description |
| --- | --- | --- | --- | --- | --- |
| multiple | boolean |  | true |  |  |
| accordion | boolean |  | false |  |  |
| bordered | boolean |  | true |  |  |
| ghost | boolean |  | false |  |  |
| size | enum |  | default | mini, small, default, large |  |
| class | string |  |  |  |  |

### State matrix

| State | Component |
| --- | --- |
| open | collapse |
| closed | collapse |
| disabled | collapse |

### Copy as Svelte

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

### Props

| Prop | Kind | Required | Default | Values | Description |
| --- | --- | --- | --- | --- | --- |
| mode | enum |  | vertical | vertical, horizontal, alternate, right |  |
| labelPosition | enum |  | same | same, relative |  |
| reverse | boolean |  | false |  |  |
| lineType | enum |  | solid | solid, dashed, dotted |  |
| class | string |  |  |  |  |

### State matrix

| State | Component |
| --- | --- |
| default | timeline |
| active | timeline |
| pending | timeline |

### Copy as Svelte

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

### Props

| Prop | Kind | Required | Default | Values | Description |
| --- | --- | --- | --- | --- | --- |
| size | enum |  | default | mini, small, default, large |  |
| checkable | boolean |  | false |  |  |
| selectable | boolean |  | true |  |  |
| multiple | boolean |  | false |  |  |
| showLine | boolean |  | false |  |  |
| draggable | boolean |  | false |  |  |
| class | string |  |  |  |  |

### State matrix

| State | Component |
| --- | --- |
| default | tree |
| selected | tree |
| checked | tree |
| expanded | tree |
| disabled | tree |

### Copy as Svelte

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

### Props

| Prop | Kind | Required | Default | Values | Description |
| --- | --- | --- | --- | --- | --- |
| picker | enum |  | date | date, week, month, year, quarter |  |
| size | enum |  | default | mini, small, default, large |  |
| status | enum |  | normal | normal, warning, error |  |
| allowClear | boolean |  | true |  |  |
| multiple | boolean |  | false |  |  |
| class | string |  |  |  |  |

### State matrix

| State | Component |
| --- | --- |
| default | date-picker |
| open | date-picker |
| disabled | date-picker |
| error | date-picker |
| warning | date-picker |

### Copy as Svelte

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

### Props

| Prop | Kind | Required | Default | Values | Description |
| --- | --- | --- | --- | --- | --- |
| mode | enum |  | default | default, panel |  |
| size | enum |  | default | mini, small, default, large |  |
| status | enum |  | normal | normal, warning, error |  |
| multiple | boolean |  | false |  |  |
| showSearch | boolean |  | false |  |  |
| allowClear | boolean |  | true |  |  |
| class | string |  |  |  |  |

### State matrix

| State | Component |
| --- | --- |
| default | cascader |
| open | cascader |
| disabled | cascader |
| error | cascader |
| warning | cascader |

### Copy as Svelte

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

## Props API Summary (Auto-Parsed from TypeScript `$props()`, 789 Components)

Generated automatically by `scripts/component-docs.ts` via TypeScript AST inspection of `interface Props`, JSDoc comments, utility type expansion (`Pick`/`Partial`/`Omit`), events/callbacks, and Svelte 5 snippets.

### AbacPolicyMatrix

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/AbacPolicyMatrix.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `rules` | `AbacPolicyRule[]` |  | $bindable | `[ { id: 'abac-01', name: '财务经理大额资金调拨审批放行', description: '财务部职级 >= M2 且交易金额 <= 5,000,000 时直接放行', effect: 'allow', resource: 'TreasuryPayment', action: 'write', subjects: [ { field: 'department', operator: 'eq', value: '财务部' }, { field: 'level', operator: 'gte', value: 'M2' }, ], resources: [ { field: 'amount', operator: 'lte', value: '5000000' }, ], environmentNote: '企业内部专用专线 IP 访问', priority: 100, enabled: true, }, { id: 'abac-02', name: '普通业务专员薪酬资产动态脱敏', description: '非人力核心岗位调阅员工列表时，隐藏银行账号与薪资金额', effect: 'mask', resource: 'EmployeeCompensation', action: 'read', subjects: [ { field: 'role', operator: 'in', value: '业务专员,客户运营' }, ], resources: [ { field: 'classification', operator: 'eq', value: '核心隐私' }, ], environmentNote: '全时段适用', priority: 85, enabled: true, }, { id: 'abac-03', name: '非工作时段核心审计库防篡改阻断', description: '夜间 22:00 - 次日 08:00 严禁任何物理删除与结构变更操作', effect: 'deny', resource: 'AuditArchiveStore', action: 'delete', subjects: [ { field: 'role', operator: 'in', value: '全部人员' }, ], resources: [ { field: 'system_tier', operator: 'eq', value: '等保三级库' }, ], environmentNote: '非工作时段触发强制拦截', priority: 95, enabled: true, }, { id: 'abac-04', name: '大批量跨租户数据导出强制 MFA', description: '单次导出超 10,000 条数据必须触发二次 OTP 身份挑战验证', effect: 'require_mfa', resource: 'BatchDataExport', action: 'export', subjects: [ { field: 'role', operator: 'eq', value: '数据管理员' }, ], resources: [ { field: 'record_count', operator: 'gte', value: '10000' }, ], environmentNote: '需绑定双因子 TOTP 令牌', priority: 90, enabled: true, }, ]` |  |
| `title` | `string` |  |  | `'企业级 ABAC 动态访问控制策略矩阵 (Policy Matrix)'` |  |
| `description` | `string` |  |  | `'综合主体属性（部门/职级）、客体属性（数据密级/金额）与环境约束动态判定访问权限'` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onToggleRule` | `((ruleId: string, enabled: boolean) => void)` |  |  |
| `onAddRule` | `(() => void)` |  |  |
| `onDeleteRule` | `((ruleId: string) => void)` |  |  |

### AboutSettings

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/AboutSettings.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `version` | `string` |  |  |  |  |
| `headingLevel` | `'h1' \| 'h2'` |  |  | `'h1'` |  |

### Access

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Access.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `accessible` | `boolean` |  |  |  | Whether the protected content is accessible to the current user |
| `access` | `string \| readonly string[]` |  |  |  | Optional useAccess() key or array of keys shorthand |
| `accessAll` | `readonly string[]` |  |  |  |  |
| `accessAny` | `readonly string[]` |  |  |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `fallback` | `Snippet` |  | Optional fallback rendered when accessible is false |
| `children` | `Snippet` |  | Protected content rendered when accessible is true |

### AccessRevocationMatrix

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/AccessRevocationMatrix.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `employeeId` | `string` | yes |  |  |  |
| `employeeName` | `string` | yes |  |  |  |
| `systems` | `TargetSystemAccess[]` |  |  | `[]` |  |
| `batchRevoking` | `boolean` |  |  | `false` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onRevokeSingle` | `(systemId: string) => void` |  |  |
| `onRevokeBatch` | `(systemIds: string[]) => void` |  |  |
| `onRetryFailed` | `(systemId: string) => void` |  |  |
| `onAuditLogExport` | `() => void` |  |  |

### AccountCenterTemplate

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/templates/AccountCenterTemplate.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `profile` | `AccountCenterProfile` | yes |  |  |  |
| `tags` | `string[]` |  | $bindable | `[]` |  |
| `articles` | `AccountCenterArticle[]` |  |  | `[]` |  |
| `applications` | `AccountCenterApplication[]` |  |  | `[]` |  |
| `projects` | `ProjectSummary[]` |  |  | `[]` |  |
| `activeTab` | `'articles' \| 'applications' \| 'projects'` |  | $bindable | `'articles'` |  |
| `pageId` | `string` |  |  | `'account-center'` |  |
| `width` | `'narrow' \| 'default' \| 'wide'` |  |  | `'wide'` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onTagsChange` | `(tags: string[]) => void` |  |  |
| `onArticleAction` | `(action: 'like' \| 'star' \| 'comment', article: AccountCenterArticle) => void` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |
| `articlesSlot` | `Snippet` |  |  |
| `applicationsSlot` | `Snippet` |  |  |
| `projectsSlot` | `Snippet` |  |  |

### ActionPalette

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/ActionPalette.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |  |
| `selectedRecords` | `Record<string, unknown>[]` |  |  | `[]` |  |
| `actions` | `PaletteActionItem[]` |  |  | `[ { id: 'assign', label: '批量指派负责人', category: '流转', shortcut: 'A', requiresParam: true, paramPlaceholder: '输入被指派人姓名/工号' }, { id: 'expedite', label: '标记加急处理', category: '操作', shortcut: 'E', description: '提升工单与审批优先级' }, { id: 'verify', label: '核验通过', category: '审核', shortcut: 'V', description: '批量移入已核验状态' }, { id: 'reject', label: '批量驳回', category: '审核', shortcut: 'R', danger: true, requiresParam: true, paramPlaceholder: '填写驳回原因' }, { id: 'tag', label: '添加业务标签', category: '操作', shortcut: 'T', requiresParam: true, paramPlaceholder: '标签名称' }, ]` |  |
| `placeholder` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onExecuteAction` | `((actionId: string, param?: string) => void)` |  |  |
| `onClose` | `(() => void)` |  |  |

### ActivityFeed

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ActivityFeed.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `activities` | `ActivityItem[]` |  |  | `[]` |  |
| `title` | `string` |  |  | `'Activity & Timeline Stream'` |  |
| `emptyLabel` | `string` |  |  | `'No recent activities'` |  |
| `countLabel` | `string` |  |  |  |  |
| `allowComment` | `boolean` |  |  | `true` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onaddcomment` | `(comment: string) => void \| Promise<void>` |  |  |

### ActivityTimeline

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/profile/ActivityTimeline.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `activities` | `ActivityItem[]` |  |  | `[]` |  |
| `showAutoRefresh` | `boolean` |  |  | `true` |  |

### AdminApp

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/AdminApp.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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
| `resources` | `ResourceDefinition[]` | yes |  |  |  |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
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

#### Snippets

| Snippet | Type | Required | Description |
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

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/AdminCopilotWidget.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` |  |  | `'智能业务表格副驾驶'` | 浮窗卡片主标题 |
| `botName` | `string` |  |  | `'SVAdmin Copilot'` | 机器人助手名称，默认 "SVAdmin Copilot" |
| `placeholder` | `string` |  |  | `'输入自然语言，例如：“筛选华东大区大额已支付订单”...'` | 输入框占位提示文本 |
| `suggestedPrompts` | `string[]` |  |  | `[ '筛选出本周华东大区大额订单', '有哪些高危待复核的异常单据？', '帮我汇总当月各团队销售达成率', ]` | 快捷预设提示词气泡列表 |
| `defaultOpen` | `boolean` |  |  | `false` | 是否默认展开浮窗 |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onapplyfilter` | `((filter: CopilotFilterSuggestion) => void)` |  | 点击应用推荐筛选条件到当前页面的回调 |
| `onsendmessage` | `((query: string) => Promise<string \| CopilotMessage> \| string \| CopilotMessage)` |  | 发送提问消息回调，支持返回回复文本或完整消息对象 |

### AdminLockController

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/AdminLockController.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `locked` | `boolean` |  | $bindable | `false` |  |
| `idleTimeoutMinutes` | `number` |  |  | `0` |  |
| `warningSeconds` | `number` |  |  | `60` |  |
| `user` | `LockScreenUser` |  |  |  |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onUnlock` | `((password: string) => Promise<boolean> \| boolean)` |  |  |
| `onLock` | `(() => void)` |  |  |

### AdvancedDetailTemplate

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/templates/AdvancedDetailTemplate.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` | yes |  |  |  |
| `eyebrow` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `kpis` | `Array<{ label: string; value: string \| number; detail?: string; trend?: string; trendTone?: MetricTrendTone }>` |  |  |  |  |
| `sections` | `Array<{ title?: string; items: DescriptionItem[]; columns?: 1 \| 2 \| 3 \| 4 }>` |  |  |  |  |
| `fields` | `DescriptionItem[]` |  |  |  |  |
| `activityItems` | `TimelineItem[]` |  |  |  |  |
| `relatedMembers` | `MemberSummary[]` |  |  |  |  |
| `pageId` | `string` |  |  | `'advanced-detail'` |  |
| `width` | `'narrow' \| 'default' \| 'wide'` |  |  | `'wide'` |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |
| `metrics` | `Snippet` |  |  |
| `details` | `Snippet` |  |  |
| `activity` | `Snippet` |  |  |
| `related` | `Snippet` |  |  |
| `footer` | `Snippet` |  |  |

### AdvancedFormTemplate

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/templates/AdvancedFormTemplate.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` | yes |  |  |  |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onsubmit` | `(values: Record<string, unknown>) => void \| Promise<void>` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |
| `form` | `Snippet` |  |  |
| `summary` | `Snippet` |  |  |
| `activity` | `Snippet` |  |  |
| `footer` | `Snippet` |  |  |

### AdvancedProfileTemplate

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/templates/AdvancedProfileTemplate.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` | yes |  |  |  |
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

#### Snippets

| Snippet | Type | Required | Description |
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

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/QueryBuilder.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `fields` | `QueryField[]` |  |  | `[]` |  |
| `initialValue` | `QueryGroup` |  |  |  |  |
| `maxDepth` | `number` |  |  | `3` |  |
| `readOnly` | `boolean` |  |  | `false` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `((value: QueryGroup) => void)` |  |  |

### Affix

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Affix.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `top` | `number` |  |  |  |  |
| `offsetTop` | `number` |  |  |  |  |
| `bottom` | `number` |  |  |  |  |
| `offsetBottom` | `number` |  |  |  |  |
| `target` | `string \| (() => HTMLElement \| Window \| null)` |  |  | `'window'` |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'Affix'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'Affix'>>` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |
| `style` | `string` |  |  |  |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `((stuck: boolean) => void)` |  |  |
| `onChange` | `((stuck: boolean) => void)` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` | yes |  |

### AlertBanner

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/AnnouncementBanner.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `oncountdownend` | `(() => void)` |  | 倒计时结束时回调 |
| `onaction` | `(() => void)` |  | 快捷操作按钮点击回调 |
| `onclose` | `(() => void)` |  | 关闭横幅回调 |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  | 自定义右侧操作区插槽 |

### AlertIncidentTimeline

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/IncidentWarRoomDrawer.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |  |
| `incidentId` | `string` |  |  | `'INC-2026-902'` |  |
| `title` | `string` |  |  | `'生产主数据库连接池耗尽告警'` |  |
| `severity` | `IncidentSeverity` |  |  | `'P0'` |  |
| `impactUsers` | `number` |  |  | `18400` |  |
| `startedAt` | `string` |  |  | `'10分钟前'` |  |
| `timeline` | `IncidentTimelineEvent[]` |  |  | `[ { id: '1', timestamp: '14:20', author: 'Prometheus AlertManager', stage: 'alert', note: '检测到 DB 连接数达到 98% 告警阈值' }, { id: '2', timestamp: '14:24', author: '值班架构师 (Ada)', stage: 'triage', note: '确认慢查询导致连接无法释放，准备开启网关降级' }, { id: '3', timestamp: '14:28', author: '运维工程师 (Lin)', stage: 'mitigated', note: '已执行只读从库流量分流，主库连接数回落至 42%' }, ]` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onAddNote` | `((note: string) => void)` |  |  |
| `onTriggerMitigation` | `((actionName: string) => void)` |  |  |
| `onResolveIncident` | `((id: string) => void)` |  |  |

### AnalysisTemplate

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/templates/AnalysisTemplate.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` | yes |  |  |  |
| `description` | `string` |  |  |  |  |
| `kpis` | `Array<{ label: string; value: string \| number; detail?: string; trend?: string; trendTone?: MetricTrendTone }>` |  |  |  |  |
| `breakdownItems` | `Array<{ label: string; value: string \| number; percent?: number; detail?: string }>` |  |  |  |  |
| `recordItems` | `DescriptionItem[]` |  |  |  |  |
| `pageId` | `string` |  |  | `'analysis'` |  |
| `width` | `'narrow' \| 'default' \| 'wide'` |  |  | `'wide'` |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |
| `filters` | `Snippet` |  |  |
| `metrics` | `Snippet` |  |  |
| `charts` | `Snippet` |  |  |
| `records` | `Snippet` |  |  |
| `footer` | `Snippet` |  |  |

### Anchor

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Anchor.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onselect` | `(id: string) => void` |  |  |
| `onSelect` | `(id: string) => void` |  |  |
| `onChange` | `(id: string) => void` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### AnchorLink

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/AnchorLink.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `href` | `string` |  |  |  |  |
| `id` | `string` |  |  |  |  |
| `title` | `string` |  |  |  |  |
| `label` | `string` |  |  |  |  |
| `level` | `number` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### AnimatedCounter

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/AnimatedCounter.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `value` | `number \| string` | yes |  |  | The target number to animate to |
| `duration` | `number` |  |  | `600` | Animation duration in milliseconds |
| `class` | `string` |  |  | `''` | CSS class for the container |

### AnnouncementBanner

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/AnnouncementBanner.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `oncountdownend` | `(() => void)` |  | 倒计时结束时回调 |
| `onaction` | `(() => void)` |  | 快捷操作按钮点击回调 |
| `onclose` | `(() => void)` |  | 关闭横幅回调 |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  | 自定义右侧操作区插槽 |

### AnomalyBadge

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/AnomalyBadge.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `value` | `number` | yes |  |  | The actual current value |
| `baseline` | `number` | yes |  |  | The baseline/expected value to compare against |
| `threshold` | `number` |  |  | `0.2` | Threshold percentage to trigger an anomaly (e.g. 0.2 means 20% diff) |
| `formatter` | `(val: number) => string` |  |  | `(v) => v.toString()` | Optional label formatting |
| `lowerIsBetter` | `boolean` |  |  | `false` | If true, lower is better (e.g. latency). Default false (higher is better e.g. revenue). |
| `class` | `string` |  |  | `''` |  |

### AntiTamperWatermark

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/WatermarkContainer.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### ApiKeyList

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/ApiKeyList.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `oncopy` | `(key: ApiKeySummary) => void` |  |  |
| `onrevoke` | `(key: ApiKeySummary) => void` |  |  |

### ApiPlayground

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/ApiPlayground.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `defaultMethod` | `HttpMethod` |  |  | `'GET'` |  |
| `defaultUrl` | `string` |  |  | `'/api/v1/users?limit=10'` |  |
| `defaultHeaders` | `Record<string, string>` |  |  | `{ 'Content-Type': 'application/json', Authorization: 'Bearer sk_live_demo' }` |  |
| `defaultBody` | `string` |  |  | `''` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onrequest` | `((req: { method: HttpMethod; url: string; headers: Record<string, string>; body?: string; }) => Promise<ApiResponse> \| ApiResponse)` |  |  |

### ApiRouteRuleCard

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/GatewayRouteEditor.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `route` | `GatewayRouteConfig` |  |  | `defaultRoute` |  |
| `title` | `string` |  |  | `'微服务 API 网关路由编排'` |  |
| `subtitle` | `string` |  |  | `'配置端点路径匹配、目标微服务集群分发与金丝雀灰度流量分流'` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onsave` | `(route: GatewayRouteConfig) => void \| Promise<void>` |  |  |
| `ontest` | `(testPath: string) => boolean \| Promise<boolean>` |  |  |
| `ondelete` | `() => void` |  |  |

### App

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/App.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `class` | `string` |  |  | `''` |  |
| `mountToast` | `boolean` |  |  | `true` |  |
| `mountNotification` | `boolean` |  |  | `true` |  |
| `messageConfig` | `ToastGlobalConfig` |  |  |  |  |
| `notificationConfig` | `NotificationGlobalConfig` |  |  |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### AppearanceSettings

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/AppearanceSettings.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `headingLevel` | `'h1' \| 'h2'` |  |  | `'h1'` |  |

### AppFooter

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/AppFooter.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `copyright` | `string` |  |  |  | Bottom-line copyright text. |
| `links` | `FooterLink[]` |  |  | `[]` | Flat links rendered in the bottom bar. |
| `columns` | `FooterColumn[]` |  |  | `[]` | Link columns rendered above the bottom bar. |
| `ariaLabel` | `string` |  |  | `'Footer'` |  |
| `class` | `string` |  |  | `''` |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### AppListSwitcher

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/AppListSwitcher.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `appList` | `readonly AppListItem[]` | yes |  |  |  |
| `title` | `string` |  |  |  |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onNavigate` | `((path: string) => void)` |  |  |

### ApprovalActionCard

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/ApprovalActionCard.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` |  |  |  |  |
| `status` | `ApprovalStatus` |  |  | `'pending'` |  |
| `applicant` | `ApplicantInfo` |  |  |  |  |
| `disabled` | `boolean` |  |  | `false` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onapprove` | `(comment?: string) => void \| Promise<void>` |  |  |
| `onreject` | `(reason: string) => void \| Promise<void>` |  |  |
| `ontransfer` | `(targetUser: string, note?: string) => void \| Promise<void>` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### ApprovalCenter

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/ApprovalCenter.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `provider` | `ApprovalProvider` | yes |  |  |  |
| `requestContext` | `EnterpriseProviderRequestContext` |  |  |  |  |
| `pageSize` | `number` |  |  | `20` |  |
| `title` | `string` |  |  |  |  |

### ApprovalChainBuilder

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/ApprovalChainBuilder.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `nodes` | `ApprovalChainNode[]` |  |  | `[ { id: 'start', type: 'start', title: '发起人', roleName: '全体员工' }, { id: 'mgr', type: 'approver', title: '直属部门主管', roleName: '部门负责人', mode: 'one' }, { id: 'fin', type: 'approver', title: '财务复核', roleName: '财务审批组', mode: 'all' }, { id: 'cc', type: 'cc', title: '抄送节点', roleName: '人事与审计归档' }, ]` |  |
| `title` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onChange` | `((nodes: ApprovalChainNode[]) => void)` |  |  |

### ApprovalNodeDrawer

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/WorkflowNodeInspector.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |  |
| `node` | `WorkflowNodeData` |  | $bindable | `{ id: 'node-appr-01', name: '部门主管审批节点', type: 'approver', approverType: 'manager', targetRole: '直属部门经理', approvalMode: 'all_agree', passPercentage: 100, timeoutHours: 24, timeoutAction: 'remind', ccChannels: ['dingtalk', 'wecom', 'email'], }` |  |
| `title` | `string` |  |  | `'流程节点属性检查器 (Node Inspector)'` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onSaveNode` | `((node: WorkflowNodeData) => void)` |  |  |
| `onClose` | `(() => void)` |  |  |

### ApprovalTimeline

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/ApprovalTimeline.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `steps` | `ApprovalStep[]` |  |  | `[]` | List of approval workflow steps |
| `cardMode` | `boolean` |  |  | `true` | Whether to render step comments in bordered cards |
| `current` | `number` |  |  |  | Current active step index (0-based) |
| `class` | `string` |  |  | `''` | Additional CSS classes |

### ApproverNodeConfig

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/ApprovalChainBuilder.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `nodes` | `ApprovalChainNode[]` |  |  | `[ { id: 'start', type: 'start', title: '发起人', roleName: '全体员工' }, { id: 'mgr', type: 'approver', title: '直属部门主管', roleName: '部门负责人', mode: 'one' }, { id: 'fin', type: 'approver', title: '财务复核', roleName: '财务审批组', mode: 'all' }, { id: 'cc', type: 'cc', title: '抄送节点', roleName: '人事与审计归档' }, ]` |  |
| `title` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onChange` | `((nodes: ApprovalChainNode[]) => void)` |  |  |

### AppShellPage

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/AppShellPage.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` | yes |  |
| `sidebar` | `Snippet` |  |  |
| `sidebarFooter` | `Snippet` |  |  |
| `topbarStart` | `Snippet` |  |  |
| `topbar` | `Snippet` |  |  |
| `topbarEnd` | `Snippet` |  |  |
| `aside` | `Snippet` |  |  |
| `footer` | `Snippet` |  |  |

### AreaChart

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/AreaChart.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onBrushChange` | `(range: [number, number] \| null) => void` |  |  |
| `onretry` | `() => void` |  |  |
| `onSelect` | `(payload: AreaSelectPayload) => void` |  |  |

### AsyncExportModal

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/AsyncExportModal.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onexport` | `((config: ExportConfig) => Promise<ExportResult> \| ExportResult)` |  | 异步导出执行函数 |
| `onclose` | `(() => void)` |  | 弹窗关闭回调 |
| `ondownload` | `((result: ExportResult) => void)` |  | 点击下载文件回调 |

### AttributeBasedAccessControlMatrix

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/AbacPolicyMatrix.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `rules` | `AbacPolicyRule[]` |  | $bindable | `[ { id: 'abac-01', name: '财务经理大额资金调拨审批放行', description: '财务部职级 >= M2 且交易金额 <= 5,000,000 时直接放行', effect: 'allow', resource: 'TreasuryPayment', action: 'write', subjects: [ { field: 'department', operator: 'eq', value: '财务部' }, { field: 'level', operator: 'gte', value: 'M2' }, ], resources: [ { field: 'amount', operator: 'lte', value: '5000000' }, ], environmentNote: '企业内部专用专线 IP 访问', priority: 100, enabled: true, }, { id: 'abac-02', name: '普通业务专员薪酬资产动态脱敏', description: '非人力核心岗位调阅员工列表时，隐藏银行账号与薪资金额', effect: 'mask', resource: 'EmployeeCompensation', action: 'read', subjects: [ { field: 'role', operator: 'in', value: '业务专员,客户运营' }, ], resources: [ { field: 'classification', operator: 'eq', value: '核心隐私' }, ], environmentNote: '全时段适用', priority: 85, enabled: true, }, { id: 'abac-03', name: '非工作时段核心审计库防篡改阻断', description: '夜间 22:00 - 次日 08:00 严禁任何物理删除与结构变更操作', effect: 'deny', resource: 'AuditArchiveStore', action: 'delete', subjects: [ { field: 'role', operator: 'in', value: '全部人员' }, ], resources: [ { field: 'system_tier', operator: 'eq', value: '等保三级库' }, ], environmentNote: '非工作时段触发强制拦截', priority: 95, enabled: true, }, { id: 'abac-04', name: '大批量跨租户数据导出强制 MFA', description: '单次导出超 10,000 条数据必须触发二次 OTP 身份挑战验证', effect: 'require_mfa', resource: 'BatchDataExport', action: 'export', subjects: [ { field: 'role', operator: 'eq', value: '数据管理员' }, ], resources: [ { field: 'record_count', operator: 'gte', value: '10000' }, ], environmentNote: '需绑定双因子 TOTP 令牌', priority: 90, enabled: true, }, ]` |  |
| `title` | `string` |  |  | `'企业级 ABAC 动态访问控制策略矩阵 (Policy Matrix)'` |  |
| `description` | `string` |  |  | `'综合主体属性（部门/职级）、客体属性（数据密级/金额）与环境约束动态判定访问权限'` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onToggleRule` | `((ruleId: string, enabled: boolean) => void)` |  |  |
| `onAddRule` | `(() => void)` |  |  |
| `onDeleteRule` | `((ruleId: string) => void)` |  |  |

### AudioFeedbackProvider

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/AudioFeedbackProvider.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `defaultMuted` | `boolean` |  |  | `false` |  |
| `defaultVolume` | `number` |  |  | `0.7` |  |
| `showControls` | `boolean` |  |  | `false` |  |
| `class` | `string` |  |  | `''` |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### AudioVisualInspector

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/AudioVisualInspector.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `media` | `AudioVisualMediaMeta` | yes |  |  | 音视频媒体元数据 |
| `waveformData` | `number[]` |  |  |  | 模拟或真实的波形幅度数据（0~100 的数值数组，若未提供则自动生成模拟波形） |
| `violations` | `ViolationMarker[]` |  |  | `[]` | 违规标记点列表 |
| `maxScore` | `number` |  |  | `100` | 初始满分值，默认 100 |
| `currentTime` | `number` |  | $bindable | `0` | 当前播放进度秒数（受控） |
| `isPlaying` | `boolean` |  |  | `false` |  |
| `isMuted` | `boolean` |  |  | `false` |  |
| `playbackRate` | `number` |  |  | `1` |  |
| `readonly` | `boolean` |  |  | `false` | 是否只读模式（不可修改评分与批注） |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onPlayChange` | `(playing: boolean) => void` |  |  |
| `onMuteChange` | `(muted: boolean) => void` |  |  |
| `onPlaybackRateChange` | `(rate: number) => void` |  |  |
| `onResultChange` | `(result: InspectionOverallResult, score: number) => void` |  | 综合判定结果变更回调 |
| `onSeek` | `(timestampSeconds: number) => void` |  | 标记点击或跳转时间回调 |
| `onAddViolation` | `(timestampSeconds: number, title: string, level: InspectionViolationLevel) => void` |  | 添加违规标记回调 |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  | 自定义操作栏插槽 |

### AuditLogDrawer

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/AuditLogDrawer.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |  |
| `resource` | `string` | yes |  |  |  |
| `recordId` | `string \| number` |  |  |  |  |
| `loadEntries` | `AuditLogDrawerLoader` |  |  |  | Optional loader; defaults to the AdminContext auditLogProvider. |
| `title` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |

### AuditSection

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/AuditSection.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` | yes |  |  |  |
| `description` | `string` |  |  |  |  |
| `eyebrow` | `string` |  |  |  |  |
| `accent` | `AuditAccent` |  |  | `'primary'` |  |
| `class` | `string` |  |  | `''` |  |
| `state` | `AuditDataState` |  |  | `'ready'` |  |
| `message` | `string` |  |  |  |  |
| `retry` | `(() => void)` |  |  |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |
| `children` | `Snippet` |  |  |

### AuditSnapshotCapture

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/AuditSnapshotCapture.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onexport` | `(format: 'png' \| 'svg' \| 'json') => void` |  |  |
| `onverifyHash` | `() => void` |  |  |

### AuditTimeline

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/AuditTimeline.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `action` | `Snippet` |  |  |

### AuditTrailInspector

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/AuditTrailInspector.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `events` | `AuditEventItem[]` |  |  | `[ { id: 'evt-aud-1091', timestamp: '2026-11-12 10:24:18', actor: { id: 'usr-981', name: '李思远 (运营主管)', email: 'siyuan.li@example.com', ip: '192.168.10.42', role: 'SecOps Auditor' }, action: 'tenant_switch', actionLabel: '切换工作区租户', resource: 'TenantContext', resourceId: 'tenant-east-02', tenantId: 'tenant-east-02', tenantName: '华东大区创新科技中心', severity: 'info', status: 'success', traceId: 'trc-9821-fa44-a1', details: { previousTenant: 'tenant-corp-01', switchedAt: '2026-11-12T10:24:18Z' }, }, { id: 'evt-aud-1090', timestamp: '2026-11-12 09:58:30', actor: { id: 'usr-412', name: '赵宏 (财务总监)', email: 'hong.zhao@example.com', ip: '10.8.0.12', role: 'Finance Admin' }, action: 'permission_grant', actionLabel: '跨组织提权审批', resource: 'RolePermission', resourceId: 'role-treasury-lead', tenantId: 'tenant-corp-01', tenantName: '星谷数智总集团', severity: 'critical', status: 'success', traceId: 'trc-8820-cb91-e4', changes: [ { field: 'payments:execute', label: '资金支付执行权', before: false, after: true }, { field: 'export:unmasked', label: '银行流水明细导出', before: 'masked', after: 'full_plaintext' }, ], }, { id: 'evt-aud-1089', timestamp: '2026-11-12 09:12:05', actor: { id: 'usr-unknown', name: '未知外网主机', email: 'guest@external.net', ip: '203.0.113.88', role: 'Anonymous' }, action: 'bulk_delete', actionLabel: '尝试物理清空审计库', resource: 'AuditArchiveStore', resourceId: 'store-db-archive-2025', tenantId: 'tenant-corp-01', tenantName: '星谷数智总集团', severity: 'critical', status: 'blocked', traceId: 'trc-blk-3310-xx', details: { reason: '触发不可逆双人复核门禁与防篡改规则拦截', blockCode: 'GATE_DUAL_AUTH_REQUIRED' }, }, { id: 'evt-aud-1088', timestamp: '2026-11-12 08:30:00', actor: { id: 'usr-104', name: '王敏 (数据专员)', email: 'min.wang@example.com', ip: '192.168.1.105', role: 'Data Operator' }, action: 'data_export', actionLabel: '大批量工单全字段导出', resource: 'WorkOrderBatch', resourceId: 'batch-202611-q4', tenantId: 'tenant-east-02', tenantName: '华东大区创新科技中心', severity: 'warning', status: 'success', traceId: 'trc-exp-7712-bb', details: { recordCount: 14200, format: 'XLSX_SECURE', watermarkAttached: true }, }, ]` |  |
| `isLoading` | `boolean` |  |  | `false` |  |
| `title` | `string` |  |  | `'全局操作审计追踪中心 (Audit Trail)'` |  |
| `description` | `string` |  |  | `'实时捕获跨租户切换、高危指令、权限提权与数据流转审计事件'` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onRefresh` | `(() => void \| Promise<void>)` |  |  |
| `onExport` | `((events: AuditEventItem[]) => void)` |  |  |
| `onViewDetail` | `((event: AuditEventItem) => void)` |  |  |

### Authenticated

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Authenticated.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `redirectTo` | `string` |  |  | `'/login'` |  |
| `appendCurrentPathToQuery` | `boolean` |  |  | `true` |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |
| `fallback` | `Snippet` |  |  |
| `loading` | `Snippet` |  |  |

### AuthPageShell

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/AuthPageShell.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `brand` | `string` | yes |  |  |  |
| `title` | `string` | yes |  |  |  |
| `description` | `string` |  |  |  |  |
| `showAside` | `boolean` |  |  | `true` |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` | yes |  |
| `footer` | `Snippet` |  |  |
| `brandMark` | `Snippet` |  |  |

### AutoComplete

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/AutoComplete.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onChange` | `(value: string \| number \| null) => void` |  |  |
| `onSelect` | `(value: string \| number \| null) => void` |  |  |
| `onchange` | `(value: string \| number \| null) => void` |  |  |
| `onSearch` | `\| ((value: string) => Filter[]) \| ((value: string) => readonly (string \| AutoCompleteOption)[]) \| ((value: string) => Promise<readonly (string \| AutoCompleteOption)[]>) \| ((value: string) => Promise<void>) \| ((value: string) => void)` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `renderOption` | `Snippet<[AutoCompleteOption, boolean]>` |  |  |

### AutoForm

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/AutoForm.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `resourceName` | `string` | yes |  |  |  |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onSuccess` | `() => void` |  |  |
| `onCancel` | `() => void` |  |  |
| `onNavigationGuardReady` | `(guard: (fn: () => void) => void) => void` |  |  |
| `onDirtyChange` | `(dirty: boolean) => void` |  | 可选：当当前表单作用域的真实未保存状态变化时通知宿主。 状态只由 'form.isTainted()' 与上传阻塞派生，不根据 DOM 事件或值比较猜测。 |
| `onDraftChange` | `(draft: Record<string, unknown>) => void` |  | 仅在宿主显式订阅时输出可分离的字段草稿；不可恢复状态下输出 undefined。 |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `fieldRenderer` | `Snippet<[{ field: FieldDefinition; value: unknown; onchange: (v: unknown) => void }]>` |  |  |
| `formActions` | `Snippet<[{ isLoading: boolean; isDisabled: boolean; onSubmit: () => void }]>` |  |  |
| `headerContent` | `Snippet` |  |  |
| `groupExtra` | `Snippet<[{ group: FormLayoutGroup; index: number }]>` |  |  |

### AutoSaveIndicator

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/AutoSaveIndicator.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `status` | `'idle' \| 'loading' \| 'success' \| 'error'` |  |  | `'idle'` | The current auto-save status |
| `error` | `string` |  |  |  | Optional error message |

### AutoTable

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/AutoTable.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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
| `pagination` | `false \| AutoTablePaginationConfig` |  |  |  | Externally controlled pagination or pagination config |
| `sorters` | `Sort[]` |  |  |  | Externally controlled sorters |
| `initialListState` | `ListStateSnapshot` |  |  |  | 初次挂载时恢复的查询快照；优先级低于受控分页/排序和已启用的 URL 状态。 |
| `summaryColumns` | `readonly AutoTableSummaryColumn[]` |  |  |  | 声明式汇总列定义（未传 summary snippet 时生效）。 |
| `summaryFixed` | `boolean \| 'top' \| 'bottom'` |  |  |  | 汇总行吸顶/吸底固定策略（'true' 等同 ''bottom''）。 |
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
| `resizableColumns` | `boolean` |  |  |  | 启用表头拖拽调整列宽与双击重置宽度。 |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onLoad` | `((dataSource: Record<string, unknown>[]) => void)` |  | request 加载完成回调。 |
| `onRequestError` | `((error: Error) => void)` |  | request 失败或 success === false 时回调。 |
| `onExpandedRowsChange` | `(keys: (string \| number)[]) => void` |  | 展开状态变化回调，参数为记录 ID。 |
| `onListStateChange` | `((state: ListStateSnapshot) => void)` |  | 查询快照变化回调；搜索在 debounce 应用后才触发。 |
| `onColumnPinningChange` | `((pinning: SavedListViewColumnPinning) => void)` |  |  |
| `onSelectionChange` | `((selectedIds: Array<string \| number>, selection: BatchSelection) => void)` |  |  |
| `onRowReorder` | `((fromIndex: number, toIndex: number, rows: Record<string, unknown>[]) => void \| Promise<void>)` |  |  |
| `onToolbarTabChange` | `((key: string) => void)` |  |  |
| `onRowClick` | `((record: Record<string, unknown>, index: number, event: MouseEvent) => void)` |  | 行点击事件（自动忽略内部按钮/输入控件点击）。 |
| `onRowDoubleClick` | `((record: Record<string, unknown>, index: number, event: MouseEvent) => void)` |  | 行双击事件（自动忽略内部按钮/输入控件点击）。 |
| `onCellCopy` | `((tsv: string, range: GridCellRange) => void)` |  | Ctrl/Cmd+C 触发单元格选区 TSV 复制时的回调。 |

#### Snippets

| Snippet | Type | Required | Description |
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

#### Component Tokens

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `headerBg` | `--svadmin-table-header-bg` | `var(--muted)` | Table header cell background |
| `headerColor` | `--svadmin-table-header-color` | `var(--foreground)` | Table header text color |
| `headerHeight` | `--svadmin-table-header-height` | `var(--svadmin-table-head-h)` | Table header row height |
| `rowHeight` | `--svadmin-table-row-height` | `var(--svadmin-row-h)` | Table body row height |
| `rowBg` | `--svadmin-table-row-bg` | `var(--card)` | Table body cell background |
| `rowHoverBg` | `--svadmin-table-row-hover-bg` | `var(--svadmin-fill-1, var(--background))` | Table row hover background |
| `rowSelectedBg` | `--svadmin-table-row-selected-bg` | `var(--accent)` | Selected table row background |
| `borderColor` | `--svadmin-table-border-color` | `var(--border)` | Table cell divider color |
| `cellFontSize` | `--svadmin-table-cell-font-size` | `var(--svadmin-text-body)` | Table body cell font size |

### AvatarField

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/fields/AvatarField.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/PresenceAvatarGroup.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onuserclick` | `((user: PresenceUser) => void)` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

#### Component Tokens

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `bg` | `--svadmin-avatar-bg` | `var(--svadmin-fill-4, var(--muted))` | Avatar fallback surface background |
| `color` | `--svadmin-avatar-color` | `var(--foreground)` | Avatar fallback text color |
| `size` | `--svadmin-avatar-size` | `2.5rem` | Default avatar dimension |
| `squareRadius` | `--svadmin-avatar-square-radius` | `var(--radius-md)` | Square avatar border radius |

### BackgroundTaskDrawer

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/TaskCenter.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |  |
| `tasks` | `BackgroundTask[]` |  |  | `[]` |  |
| `title` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `emptyText` | `string` |  |  |  |  |
| `showTrigger` | `boolean` |  |  | `false` |  |
| `triggerText` | `string` |  |  |  |  |
| `class` | `string` |  |  |  |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onclose` | `() => void` |  |  |
| `ondownload` | `(task: BackgroundTask) => void` |  |  |
| `onretry` | `(task: BackgroundTask) => void \| Promise<void>` |  |  |
| `oncancel` | `(task: BackgroundTask) => void \| Promise<void>` |  |  |
| `onclearcompleted` | `() => void \| Promise<void>` |  |  |
| `onrefresh` | `() => void \| Promise<void>` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### BackTop

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/BackTop.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onclick` | `() => void` |  |  |
| `onClick` | `() => void` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### BadgeRibbon

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Ribbon.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `text` | `string \| Snippet` |  |  |  | Text or content snippet displayed in the ribbon |
| `color` | `'primary' \| 'success' \| 'warning' \| 'destructive' \| 'info' \| 'purple' \| 'pink' \| string` |  |  | `'primary'` | Preset color theme or custom CSS color string |
| `placement` | `RibbonPlacement` |  |  | `'end'` | Placement position of ribbon on container |
| `class` | `string` |  |  | `''` | Additional CSS classes for root container |
| `ribbonClass` | `string` |  |  | `''` | Additional CSS classes for ribbon badge |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` |  | Wrapped child element or card |

### BarChart

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/BarChart.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onBrushChange` | `((range: [number, number] \| null) => void)` |  |  |
| `onretry` | `(() => void)` |  |  |
| `onSelect` | `((payload: BarSelectPayload) => void)` |  |  |

### Barcode

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Barcode.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `value` | `string` | yes |  |  |  |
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

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/templates/BasicDetailTemplate.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` | yes |  |  |  |
| `eyebrow` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `fields` | `DescriptionItem[]` |  |  |  |  |
| `sections` | `DetailSection[]` |  |  |  |  |
| `summaryItems` | `DescriptionItem[]` |  |  |  |  |
| `historyItems` | `TimelineItem[]` |  |  |  |  |
| `pageId` | `string` |  |  | `'detail'` |  |
| `width` | `'narrow' \| 'default' \| 'wide'` |  |  | `'default'` |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |
| `steps` | `Snippet` |  |  |
| `details` | `Snippet` |  |  |
| `summary` | `Snippet` |  |  |
| `comparison` | `Snippet` |  |  |
| `history` | `Snippet` |  |  |
| `footer` | `Snippet` |  |  |

### BasicFormTemplate

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/templates/BasicFormTemplate.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` | yes |  |  |  |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onsubmit` | `(values: Record<string, unknown>) => void \| Promise<void>` |  |  |
| `oncancel` | `() => void` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |
| `form` | `Snippet` |  |  |
| `footer` | `Snippet` |  |  |

### BasicListTemplate

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/templates/BasicListTemplate.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` | yes |  |  |  |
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

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |
| `metrics` | `Snippet` |  |  |
| `toolbar` | `Snippet` |  |  |
| `items` | `Snippet` |  |  |
| `footer` | `Snippet` |  |  |

### BasicProfileTemplate

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/templates/BasicProfileTemplate.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` | yes |  |  |  |
| `eyebrow` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `profileData` | `UserInfoProfileData` |  |  |  |  |
| `fields` | `DescriptionItem[]` |  |  |  |  |
| `projectItems` | `ProjectSummary[]` |  |  |  |  |
| `activityItems` | `TimelineItem[]` |  |  |  |  |
| `pageId` | `string` |  |  | `'basic-profile'` |  |
| `width` | `'narrow' \| 'default' \| 'wide'` |  |  | `'default'` |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |
| `profile` | `Snippet` |  |  |
| `activity` | `Snippet` |  |  |
| `projects` | `Snippet` |  |  |
| `footer` | `Snippet` |  |  |

### BatchActionBar

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/BatchActionBar.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onclear` | `() => void` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |
| `children` | `Snippet` |  |  |

### BatchEditModal

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/BatchEditModal.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  |  | `false` |  |
| `selectedCount` | `number` |  |  | `0` |  |
| `resourceName` | `string` |  |  | `'数据记录'` |  |
| `fields` | `BatchFieldOption[]` |  |  | `[]` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onconfirm` | `((changes: BatchEditChange[]) => Promise<void> \| void)` |  |  |
| `onclose` | `(() => void)` |  |  |

### BatchEditorModal

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/BatchEditModal.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  |  | `false` |  |
| `selectedCount` | `number` |  |  | `0` |  |
| `resourceName` | `string` |  |  | `'数据记录'` |  |
| `fields` | `BatchFieldOption[]` |  |  | `[]` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onconfirm` | `((changes: BatchEditChange[]) => Promise<void> \| void)` |  |  |
| `onclose` | `(() => void)` |  |  |

### BatchImportDropzone

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/DataImportDropzone.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `acceptExtensions` | `string[]` |  |  | `['.xlsx', '.xls', '.csv']` | 允许的文件扩展名白名单，默认 ['.xlsx', '.xls', '.csv'] |
| `maxSizeMb` | `number` |  |  | `30` | 单个文件最大大小 (MB)，默认 30MB |
| `templateUrl` | `string` |  |  |  | 模板文件下载链接 |
| `templateName` | `string` |  |  | `'数据导入标准模板'` | 模板文件名称，如 "员工导入标准模板.xlsx" |
| `resourceName` | `string` |  |  | `'业务数据'` | 导入模块名称，如 "财务流水" 或 "客户清单" |
| `loading` | `boolean` |  |  | `false` | 是否正在解析或上传中 |
| `progress` | `number` |  |  |  | 上传或解析进度百分比 (0~100) |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onfileselect` | `((file: File) => void)` |  | 选择或拖拽文件成功后的回调 |
| `ondownloadtemplate` | `(() => void)` |  | 下载模板回调 |

### BatchImportPipeline

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/DataImportPipeline.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `targetFields` | `TargetField[]` |  |  | `[]` | 目标系统数据结构 |
| `validationRules` | `ValidationRule[]` |  |  | `[]` | 校验规则列表 |
| `initialRows` | `Record<string, unknown>[]` |  |  | `[]` | 外部直接传入的初始原始数据行（可选） |
| `title` | `string` |  |  | `'批量数据智能导入流水线'` | 业务模块标题，如 "用户档案导入" |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onimport` | `((validRows: Record<string, unknown>[]) => Promise<{ successCount: number; failCount: number }> \| { successCount: number; failCount: number })` |  | 最终提交导入回调 |

### BetaSchemaForm

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/BetaSchemaForm.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `columns` | `readonly BetaSchemaColumn[] \| readonly (readonly BetaSchemaColumn[])[]` | yes |  |  |  |
| `layoutType` | `SchemaFormLayoutType` |  |  | `'Form'` |  |
| `steps` | `readonly BetaSchemaStepConfig[]` |  |  |  |  |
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
| `syncToUrl` | `boolean` |  |  | `false` |  |
| `syncToUrlAsImportant` | `boolean` |  |  | `false` |  |
| `submitText` | `string` |  |  |  |  |
| `submitter` | `ProFormSubmitterConfig \| false` |  |  |  |  |
| `title` | `string` |  |  |  |  |
| `open` | `boolean` |  | $bindable | `false` |  |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onStepChange` | `((step: number) => void)` |  |  |
| `onFinish` | `((data: Record<string, unknown>) => unknown)` |  |  |
| `onsubmit` | `((data: Record<string, unknown>) => unknown)` |  |  |
| `onRequestError` | `((error: unknown) => void)` |  |  |
| `onValuesChange` | `((changed: Record<string, unknown>, allValues: Record<string, unknown>) => void)` |  |  |
| `onReset` | `(() => void)` |  |  |
| `onvalidationerror` | `((issues: SchemaFormIssue[]) => void)` |  |  |
| `onopenchange` | `((open: boolean) => void)` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `stepsRender` | `Snippet<[{ steps: SchemaStepRenderItem[]; current: number; goto: (index: number) => void }]>` |  |  |
| `trigger` | `Snippet<[{ open: () => void }]>` |  |  |

### BidirectionalBarChart

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/BidirectionalBarChart.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onretry` | `(() => void)` |  |  |

### BillingInvoiceDrawer

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/BillingInvoiceDrawer.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  |  | `false` |  |
| `invoice` | `InvoiceData \| null` | yes |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onclose` | `(() => void)` |  |  |
| `onrequestinvoice` | `(() => void)` |  |  |
| `ondownload` | `((url: string) => void)` |  |  |

### BooleanField

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/fields/BooleanField.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `value` | `boolean \| null` | yes |  |  |  |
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

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/BoxPlotChart.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onretry` | `() => void` |  |  |
| `onSelect` | `(stat: BoxPlotStats) => void` |  |  |

### BpmnWorkflowDesigner

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/WorkflowGraphDesigner.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `initialNodes` | `WorkflowGraphNode[]` |  |  | `defaultStarterNodes` | 初始节点流程列表 |
| `readOnly` | `boolean` |  |  | `false` | 是否只读展示 |
| `showMinimap` | `boolean` |  |  | `true` | 显示小地图 |
| `enableExport` | `boolean` |  |  | `true` | 允许 SVG 导出 |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onnodeschange` | `((nodes: WorkflowGraphNode[]) => void)` |  | 节点变动回调 |
| `onselectnode` | `((node: WorkflowGraphNode) => void)` |  | 点击选中节点回调 |

### Breadcrumbs

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Breadcrumbs.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `items` | `BreadcrumbItem[]` |  |  |  |  |
| `routes` | `BreadcrumbItem[]` |  |  |  |  |
| `menu` | `MenuItem[]` |  |  |  |  |
| `separator` | `'slash' \| 'arrow' \| string \| Snippet` |  |  | `'slash'` |  |
| `maxItems` | `number` |  |  | `0` |  |
| `maxCount` | `number` |  |  |  |  |
| `class` | `string` |  |  | `'svadmin-breadcrumbs--spaced'` |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `itemRender` | `Snippet<[{ item: Crumb; index: number; isLast: boolean }]>` |  |  |

#### Component Tokens

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `itemColor` | `--svadmin-breadcrumb-item-color` | `var(--muted-foreground)` | Breadcrumb ancestor item text color |
| `lastItemColor` | `--svadmin-breadcrumb-last-item-color` | `var(--foreground)` | Breadcrumb active current-page text color |
| `linkHoverBg` | `--svadmin-breadcrumb-link-hover-bg` | `var(--svadmin-fill-2, var(--muted))` | Breadcrumb link hover background |
| `linkHoverColor` | `--svadmin-breadcrumb-link-hover-color` | `var(--link-6, var(--primary))` | Breadcrumb link hover text color |
| `fontSize` | `--svadmin-breadcrumb-font-size` | `var(--svadmin-text-body)` | Breadcrumb font size |

### BubbleChart

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/BubbleChart.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onBrushSelect` | `(points: BubbleDatum[]) => void` |  |  |
| `onretry` | `() => void` |  |  |

### BulletChart

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/BulletChart.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onretry` | `() => void` |  |  |
| `onSelect` | `(item: BulletDatum, index: number) => void` |  |  |

### ButtonGroup

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ButtonGroup.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `size` | `'mini' \| 'small' \| 'sm' \| 'default' \| 'large' \| 'lg'` |  |  | `'default'` |  |
| `variant` | `string` |  |  | `'outline'` |  |
| `direction` | `'horizontal' \| 'vertical'` |  |  | `'horizontal'` |  |
| `status` | `'normal' \| 'warning' \| 'danger' \| 'success'` |  |  | `'normal'` |  |
| `disabled` | `boolean` |  |  | `false` |  |
| `shape` | `'square' \| 'round' \| 'circle'` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### Calendar

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Calendar.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onPanelChange` | `((date: string, mode: 'month' \| 'year') => void)` |  |  |
| `onchange` | `(value: string) => void` |  |  |
| `onChange` | `(value: string) => void` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `dateCellRender` | `Snippet<[{ date: Date; iso: string; events: CalendarEvent[]; selected: boolean; today: boolean; outside: boolean }]>` |  |  |
| `monthCellRender` | `Snippet<[{ year: number; month: number; events: CalendarEvent[] }]>` |  |  |
| `headerRender` | `Snippet<[{ value: string; viewYear: number; viewMonth: number; mode: 'month' \| 'year'; onChange: (date: Date) => void; onTypeChange: (nextMode: 'month' \| 'year') => void }]>` |  |  |

### CalendarHeatmapChart

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/CalendarHeatmapChart.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onretry` | `() => void` |  |  |
| `onSelect` | `(datum: CalendarHeatmapDatum) => void` |  |  |

### Can

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/CanAccess.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `resource` | `string` | yes |  |  |  |
| `action` | `Action` | yes |  |  |  |
| `params` | `Record<string, unknown>` |  |  |  |  |
| `meta` | `Record<string, unknown>` |  |  |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` | yes |  |
| `fallback` | `Snippet` |  |  |

### CanAccess

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/CanAccess.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `resource` | `string` | yes |  |  |  |
| `action` | `Action` | yes |  |  |  |
| `params` | `Record<string, unknown>` |  |  |  |  |
| `meta` | `Record<string, unknown>` |  |  |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` | yes |  |
| `fallback` | `Snippet` |  |  |

### CancelTaskButton

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/CancelTaskButton.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `taskId` | `string` | yes |  |  |  |
| `taskProvider` | `import('@svadmin/core').TaskProvider` |  |  |  |  |
| `disabled` | `boolean` |  |  | `false` |  |
| `variant` | `import('./ui/button/index.js').ButtonVariant` |  |  | `'outline'` |  |
| `size` | `import('./ui/button/index.js').ButtonSize` |  |  | `'sm'` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onSuccess` | `() => void` |  |  |
| `onError` | `(error: unknown) => void` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `import('svelte').Snippet` |  |  |

### CandlestickChart

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/CandlestickChart.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onretry` | `() => void` |  |  |
| `onSelect` | `(datum: CandlestickDatum, index: number) => void` |  |  |

### CannedResponsePicker

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/CannedResponsePicker.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `templates` | `CannedTemplate[]` |  |  | `[]` | 预设话术模版列表 |
| `contextVariables` | `Record<string, string>` |  |  | `{}` | 外部注入的上下文变量，如 { customer_name: '张三', ticket_id: 'TCK-8848' } |
| `compact` | `boolean` |  |  | `false` | 是否紧凑模式 |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onselect` | `((renderedText: string, template: CannedTemplate) => void)` |  | 选定话术后的回填回调 |

### CanvasAnnotation

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/CanvasAnnotation.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `imageUrl` | `string` |  |  | `''` |  |
| `width` | `number` |  |  | `700` |  |
| `height` | `number` |  |  | `450` |  |
| `activeTool` | `AnnotationTool` |  | $bindable | `'pen'` |  |
| `strokeWidth` | `number` |  |  | `3` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `(dataUrl: string) => void` |  |  |
| `onexport` | `(dataUrl: string) => void` |  |  |

### CardListTemplate

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/templates/CardListTemplate.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` | yes |  |  |  |
| `description` | `string` |  |  |  |  |
| `cards` | `TemplateCardItem[]` |  |  | `[]` |  |
| `addCardLabel` | `string` |  |  |  |  |
| `pageId` | `string` |  |  | `'card-list'` |  |
| `width` | `'narrow' \| 'default' \| 'wide'` |  |  | `'wide'` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onAddCard` | `() => void` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |
| `tabs` | `Snippet` |  |  |
| `filters` | `Snippet` |  |  |
| `addCard` | `Snippet` |  |  |
| `items` | `Snippet` |  |  |
| `footer` | `Snippet` |  |  |

### Carousel

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Carousel.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `count` | `number` | yes |  |  |  |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `afterChange` | `(current: number) => void` |  |  |
| `onchange` | `(index: number) => void` |  |  |
| `onChange` | `(index: number) => void` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet<[number]>` |  |  |

### Cascader

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Cascader.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `(value: PathValue \| PathValue[], selectedOptions: OptionItem[] \| OptionItem[][]) => void` |  |  |
| `onChange` | `(value: PathValue \| PathValue[], selectedOptions: OptionItem[] \| OptionItem[][]) => void` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `tagRender` | `Snippet<[{ label: string; value: PathValue; closable: boolean; onClose: () => void }]>` |  |  |

#### Component Tokens

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `triggerBg` | `--svadmin-cascader-trigger-bg` | `var(--svadmin-fill-2, var(--muted))` | Cascader trigger background |
| `triggerRadius` | `--svadmin-cascader-trigger-radius` | `var(--border-radius-small, 2px)` | Cascader trigger border radius |
| `optionHoverBg` | `--svadmin-cascader-option-hover-bg` | `var(--muted)` | Cascader option hover background |
| `tagBg` | `--svadmin-cascader-tag-bg` | `var(--muted)` | Cascader multi-select tag background |

### CascaderPanel

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/CascaderPanel.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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
| `loadedChildren` | `SvelteMap<string, LoadedChildren>` |  |  |  |  |
| `panelRef` | `HTMLDivElement \| null` |  | $bindable | `null` |  |
| `virtual` | `boolean` |  |  |  | 大数据列开启虚拟滚动（默认单列达到 virtualThreshold 自动开启，传 false 可强制关闭） |
| `virtualThreshold` | `number` |  |  | `80` |  |
| `virtualItemHeight` | `number` |  |  | `32` |  |
| `optionClass` | `string` |  |  |  |  |
| `optionStyle` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |
| `style` | `string` |  |  |  |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'Cascader'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'Cascader'>>` |  |  |  |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `((value: PathValue \| PathValue[], selectedOptions: OptionItem[] \| OptionItem[][]) => void)` |  |  |
| `onChange` | `((value: PathValue \| PathValue[], selectedOptions: OptionItem[] \| OptionItem[][]) => void)` |  |  |
| `onclose` | `(() => void)` |  |  |
| `onEscapeClose` | `(() => void)` |  |  |
| `onResolvedOptions` | `((options: OptionItem[]) => void)` |  |  |

### CascadingAssigner

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/TreeTransferSelect.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `treeData` | `TreeTransferSelectNode[]` |  |  | `[]` |  |
| `targetKeys` | `string[]` |  | $bindable | `[]` |  |
| `sourceTitle` | `string` |  |  |  |  |
| `targetTitle` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onChange` | `((targetKeys: string[], targetNodes: TreeTransferSelectNode[]) => void)` |  |  |

### Chart

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/Chart.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `type` | `UnifiedChartKind` | yes |  |  |  |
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

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/ChartAnnotationOverlay.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `annotations` | `ChartAnnotationItem[]` |  |  |  |  |
| `series` | `Array<number \| AnnotationSeriesPoint>` |  |  | `DEFAULT_SERIES` |  |
| `unit` | `string` |  |  | `''` |  |
| `activeId` | `string \| null` |  | $bindable | `'ann-3'` |  |
| `showLines` | `boolean` |  |  | `true` |  |
| `title` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onAnnotationClick` | `((item: ChartAnnotationItem) => void)` |  |  |

### ChartContainer

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/ChartContainer.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `id` | `string` |  |  |  |  |
| `title` | `string` | yes |  |  |  |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onBrushChange` | `((range: [number, number] \| null) => void)` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |
| `children` | `Snippet` |  |  |

### ChartInteractiveOverlay

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/ChartInteractiveOverlay.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onZoomChange` | `((next: [number, number]) => void)` |  |  |

### ChartLegendContent

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/ChartLegendContent.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onToggle` | `((key: string) => void)` |  |  |
| `onSolo` | `((key: string) => void)` |  |  |
| `onInvert` | `(() => void)` |  |  |

### ChartTooltipContent

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/ChartTooltipContent.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/CheckableTag.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `checked` | `boolean` |  | $bindable | `false` |  |
| `disabled` | `boolean` |  |  | `false` |  |
| `size` | `'mini' \| 'small' \| 'default' \| 'large' \| 'compact'` |  |  | `'default'` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `((checked: boolean) => void)` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

#### Component Tokens

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `radius` | `--svadmin-tag-radius` | `var(--border-radius-small, 2px)` | Tag border radius |
| `height` | `--svadmin-tag-height` | `1.5rem` | Default tag height |

### CheckboxGroup

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/CheckboxGroup.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `((value: T[]) => void)` |  |  |
| `onChange` | `((value: T[]) => void)` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `import('svelte').Snippet` |  |  |

### CheckCard

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/CheckCard.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `(checked: boolean) => void` |  | Callback when checked state changes |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `extra` | `Snippet` |  | Extra content in the header |
| `children` | `Snippet` |  | Card body content |

### CheckCardGroup

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/CheckCardGroup.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `((value: unknown) => void)` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### ChordChart

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/ChordChart.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onretry` | `() => void` |  |  |

### CircuitBreakerCard

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/RateLimitPolicyPanel.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `config` | `Partial<RateLimitPolicyConfig>` |  |  | `{}` |  |
| `title` | `string` |  |  | `'API 限流熔断与自愈治理看板'` |  |
| `subtitle` | `string` |  |  | `'集成令牌桶 QPS 限流算法、熔断器三态健康流转机及降级兜底响应策略'` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onsave` | `(config: RateLimitPolicyConfig) => void \| Promise<void>` |  |  |
| `onresetCircuitBreaker` | `() => void` |  |  |

### CloneButton

- Package: `@svadmin/ui/pro` · Source: `packages/ui/src/components/buttons/CloneButton.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `resource` | `string` | yes |  |  |  |
| `recordItemId` | `string \| number` | yes |  |  |  |
| `label` | `string` |  |  |  |  |
| `hideText` | `boolean` |  |  | `false` |  |
| `accessControl` | `ButtonAccessControl` |  |  | `{ enabled: true, hideIfUnauthorized: true }` |  |
| `class` | `string` |  |  | `''` |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### ClusterHealthMatrix

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/ServerStatusGrid.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` |  |  | `'服务集群健康度全景网格'` |  |
| `nodes` | `ServerNode[]` |  |  | `[]` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onselectnode` | `((node: ServerNode) => void)` |  |  |

### ClusterTopologyGraph

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/ClusterTopologyGraph.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `nodes` | `ClusterTopologyNode[]` |  |  | `[ { id: 'gw', label: 'API Gateway', type: 'gateway', health: 'healthy', qps: 14200, latencyMs: 8, instances: 4 }, { id: 'auth-svc', label: 'Auth Service', type: 'service', health: 'healthy', qps: 4500, latencyMs: 14, instances: 3 }, { id: 'order-svc', label: 'Order Service', type: 'service', health: 'degraded', qps: 6200, latencyMs: 84, errorRate: 2.1, instances: 6 }, { id: 'pay-svc', label: 'Payment Gateway', type: 'service', health: 'healthy', qps: 1800, latencyMs: 32, instances: 2 }, { id: 'pg-main', label: 'PostgreSQL Primary', type: 'database', health: 'healthy', qps: 8200, latencyMs: 4, instances: 1 }, { id: 'redis-cache', label: 'Redis Cluster', type: 'cache', health: 'healthy', qps: 22000, latencyMs: 1, instances: 6 }, ]` |  |
| `edges` | `ClusterTopologyEdge[]` |  |  | `[ { source: 'gw', target: 'auth-svc', qps: 4500 }, { source: 'gw', target: 'order-svc', qps: 6200 }, { source: 'order-svc', target: 'pay-svc', qps: 1800 }, { source: 'order-svc', target: 'pg-main', qps: 8200 }, { source: 'auth-svc', target: 'redis-cache', qps: 12000 }, ]` |  |
| `title` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onNodeSelect` | `((node: ClusterTopologyNode) => void)` |  |  |
| `onRestartNode` | `((node: ClusterTopologyNode) => void)` |  |  |

### ClusterTrafficVisualizer

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/TrafficTopologyInspector.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `nodes` | `TopologyNode[]` |  |  | `[]` | 拓扑节点列表 |
| `edges` | `TopologyEdge[]` |  |  | `[]` | 节点间流量调用关系边 |
| `title` | `string` |  |  | `'多云微服务实时流量拓扑与链路监控'` | 标题 |
| `readonly` | `boolean` |  |  | `false` | 是否只读（不可切换节点旁路切流） |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onToggleBypass` | `(nodeId: string, bypassed: boolean) => void` |  | 节点旁路切流切换回调 |
| `onSelectNode` | `(nodeId: string) => void` |  | 选中节点回调 |
| `onRefresh` | `() => void \| Promise<void>` |  | 刷新拓扑数据回调 |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  | 自定义操作插槽 |

### CodeField

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/fields/CodeField.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Col.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### Collapse

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Collapse.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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
| `showExpandIcon` | `boolean` |  |  | `true` | 是否显示展开图标。 |
| `nativeDetails` | `boolean` |  |  | `false` | 启用 W3C Open UI 原生 '<details name="...">' 互斥手风琴与 'interpolate-size: allow-keywords' 平滑尺寸插值。 |
| `exclusiveGroupName` | `string` |  |  |  | 自定义原生互斥折叠分组名（默认在 'accordion' 模式下自动派生）。 |
| `class` | `string` |  |  | `''` |  |
| `style` | `string` |  |  |  |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'Collapse'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'Collapse'>>` |  |  |  |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `(openIds: (string \| number)[]) => void` |  |  |
| `onChange` | `(openIds: (string \| number)[]) => void` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `expandIcon` | `Snippet` |  | 自定义展开图标，替代默认 ChevronDown。 |
| `children` | `Snippet` |  |  |

#### Component Tokens

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `bg` | `--svadmin-collapse-bg` | `var(--card)` | Collapse container background |
| `borderColor` | `--svadmin-collapse-border-color` | `var(--border)` | Collapse divider & border color |
| `headerBg` | `--svadmin-collapse-header-bg` | `var(--card)` | Collapse item header background |
| `headerHoverBg` | `--svadmin-collapse-header-hover-bg` | `var(--svadmin-fill-2, var(--muted))` | Collapse item header hover background |

### CollapseItemPanel

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/CollapseItem.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `((open: boolean) => void)` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `extra` | `Snippet` |  |  |
| `expandIcon` | `Snippet` |  |  |
| `children` | `Snippet` |  |  |

### ColorPicker

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ColorPicker.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onopenchange` | `((open: boolean) => void)` |  |  |
| `onOpenChange` | `((open: boolean) => void)` |  |  |
| `onchange` | `((value: string) => void)` |  |  |
| `onChange` | `((value: string) => void)` |  |  |
| `onChangeComplete` | `((value: string) => void)` |  |  |
| `onchangecomplete` | `((value: string) => void)` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `panelRender` | `Snippet<[Snippet]>` |  |  |

### ColumnFilterBuilder

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ColumnFilterBuilder.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |  |
| `fields` | `FieldDefinition[]` | yes |  |  |  |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onApply` | `((filters: Filter[]) => void)` |  |  |
| `onReset` | `(() => void)` |  |  |

### ColumnHeaderFilter

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ColumnHeaderFilter.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `field` | `FieldDefinition` | yes |  |  |  |
| `currentValue` | `unknown` |  |  |  |  |
| `currentOperator` | `CrudOperator` |  |  | `'contains'` |  |
| `filterSearch` | `boolean` |  |  |  | 在选项超过阈值或显式开启时显示选项搜索框 |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onapply` | `(operator: CrudOperator, value: unknown) => void` |  |  |
| `onclear` | `() => void` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `filterDropdown` | `Snippet<[ColumnHeaderFilterDropdownContext]>` |  | 自定义筛选下拉弹层（透传 value/operator/apply/clear/close） |

### ColumnMappingBuilder

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/FieldMappingBuilder.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `sourceFields` | `SourceField[]` |  |  | `[]` | 外部源字段列表（如来自 CSV 表头或三方接口） |
| `targetFields` | `TargetField[]` |  |  | `[]` | 本系统目标字段要求规范 |
| `value` | `FieldMappingRule[]` |  |  |  | 当前映射规则列表 |
| `sourceSampleRows` | `Record<string, unknown>[]` |  |  | `[]` | 选填源数据样本行，用于实时推演目标值 |
| `disabled` | `boolean` |  |  | `false` | 是否只读禁用 |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `((rules: FieldMappingRule[]) => void)` |  | 映射变更事件 |

### ColumnMappingTable

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/ColumnMappingTable.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `targetFields` | `TargetFieldConfig[]` |  |  | `[]` | 目标系统字段规范 |
| `sourceColumns` | `string[]` |  |  | `[]` | 源文件解析出的表头列名 |
| `sampleData` | `Record<string, unknown[]>` |  |  | `{}` | 每列前若干行样本数据，辅助操作员核对 |
| `initialMapping` | `Record<string, string>` |  |  |  | 初始映射关系 (targetFieldKey -> sourceColumnName) |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onmappingchange` | `((mapping: Record<string, string>) => void)` |  | 映射关系发生变更时的回调 |

### ColumnSettings

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ColumnSettings.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `columns` | `ColumnItem[]` |  | $bindable | `[]` |  |
| `presets` | `ColumnPreset[]` |  |  | `[]` |  |
| `storageKey` | `string` |  |  |  |  |
| `persistenceType` | `'localStorage' \| 'sessionStorage'` |  |  | `'localStorage'` |  |
| `title` | `string` |  |  |  |  |
| `triggerVariant` | `'outline' \| 'ghost' \| 'secondary'` |  |  | `'outline'` |  |
| `triggerSize` | `'default' \| 'sm' \| 'icon' \| 'icon-sm'` |  |  | `'sm'` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `(columns: ColumnItem[]) => void` |  |  |
| `onreset` | `() => void` |  |  |

### ColumnVisibilityDrawer

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ColumnVisibilityDrawer.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `((columns: ColumnItem[]) => void)` |  |  |
| `onreset` | `(() => void)` |  |  |

### ComboboxField

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ComboboxField.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `((value: string \| number \| null \| (string \| number)[]) => void)` |  |  |
| `onCreate` | `((input: string) => void \| Promise<void>)` |  |  |
| `onBatchPaste` | `((result: { matchedValues: (string \| number)[]; addedValues: string[]; unmatchedTokens: string[] }) => void)` |  |  |
| `onSearch` | `((value: string) => Filter[])` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `footer` | `Snippet` |  |  |
| `renderOption` | `Snippet<[ComboboxOption, boolean]>` |  |  |
| `renderTag` | `Snippet<[{ value: string \| number; label: string; onClose: () => void }]>` |  |  |

### ComboChart

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/ComboChart.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onBrushChange` | `(range: [number, number] \| null) => void` |  |  |
| `onretry` | `() => void` |  |  |
| `onSelect` | `(payload: ComboSelectPayload) => void` |  |  |

### CommandPalette

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/CommandPalette.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |  |
| `placeholder` | `string` |  |  |  | 自定义搜索占位提示 |
| `standalone` | `boolean` |  |  | `false` | 独立模式：不自动渲染默认首页/主题切换等框架级命令，仅展示传入的 menu/pageRoutes/items/onSearch |
| `items` | `CommandPaletteCustomItem[]` |  |  | `[]` | 可选自定义命令项列表（统一替代独立 OmnibarCommandPalette 的静态命令能力） |
| `searchDebounceMs` | `number` |  |  | `180` | 远程检索防抖毫秒数，默认 180ms |
| `menu` | `MenuItem[]` |  |  | `[]` | 菜单树：自动展平纳入命令面板搜索 |
| `pageRoutes` | `readonly CommandPaletteRouteItem[]` |  |  | `[]` | 显式注册页面路由：纳入命令面板搜索 |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onAskAI` | `(query: string) => void` |  | Callback fired when user selects "Ask AI" with a query string |
| `onSearch` | `(query: string, signal: AbortSignal) => Promise<CommandPaletteCustomItem[]>` |  | 可选异步远程实体检索回调（支持防抖与 AbortSignal 取消） |
| `onSelectItem` | `(item: CommandPaletteCustomItem) => void` |  | 选中自定义命令项时回调 |

### Comment

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/CommentThread.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `comments` | `CommentItem[]` | yes |  |  |  |
| `placeholder` | `string` |  |  |  |  |
| `submitText` | `string` |  |  |  |  |
| `emptyText` | `string` |  |  |  |  |
| `submitting` | `boolean` |  |  | `false` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onsubmit` | `(content: string) => void \| Promise<void>` |  |  |

### CommentThread

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/CommentThread.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `comments` | `CommentItem[]` | yes |  |  |  |
| `placeholder` | `string` |  |  |  |  |
| `submitText` | `string` |  |  |  |  |
| `emptyText` | `string` |  |  |  |  |
| `submitting` | `boolean` |  |  | `false` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onsubmit` | `(content: string) => void \| Promise<void>` |  |  |

### ComplianceEvidenceCard

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/AuditSnapshotCapture.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onexport` | `(format: 'png' \| 'svg' \| 'json') => void` |  |  |
| `onverifyHash` | `() => void` |  |  |

### ComplianceWordFilter

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/SensitiveWordAuditor.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `words` | `SensitiveWordItem[]` |  |  | `[]` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onSaveWords` | `(words: SensitiveWordItem[]) => void` |  |  |

### ConcurrentConflictModal

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ConcurrentConflictModal.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |  |
| `title` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `conflictFields` | `ConflictFieldDiff[]` |  |  | `[]` |  |
| `modifiedBy` | `string` |  |  |  |  |
| `modifiedAt` | `string \| number` |  |  |  |  |
| `loading` | `boolean` |  |  | `false` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onoverwrite` | `(() => void \| Promise<void>)` |  |  |
| `ondiscard` | `(() => void)` |  |  |
| `onresolve` | `((mergedData: Record<string, unknown>) => void \| Promise<void>)` |  |  |
| `oncancel` | `(() => void)` |  |  |

### ConfigErrorScreen

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ConfigErrorScreen.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` |  |  |  |  |
| `missingVars` | `{ key: string; description?: string }[]` |  |  | `[]` |  |
| `envTemplate` | `string` |  |  | `''` |  |

### ConfigProvider

当前组件是否位于 ConfigProvider 内。只能在组件初始化时调用。

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ConfigProvider.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `theme` | `'light' \| 'dark' \| 'system'` |  |  | `undefined` |  |
| `colorPreset` | `string` |  |  | `undefined` |  |
| `themeConfig` | `ThemeConfigOverride` |  |  | `undefined` |  |
| `density` | `'default' \| 'compact' \| 'comfortable'` |  |  | `undefined` |  |
| `motion` | `boolean` |  |  | `undefined` |  |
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

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `renderEmpty` | `Snippet` |  |  |
| `children` | `Snippet` |  |  |

### ConfigurationPage

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ConfigurationPage.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` | yes |  |  |  |
| `description` | `string` |  |  |  |  |
| `eyebrow` | `string` |  |  |  |  |
| `width` | `'narrow' \| 'default' \| 'wide'` |  |  | `'default'` |  |
| `class` | `string` |  |  | `''` |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |
| `footer` | `Snippet` |  |  |
| `children` | `Snippet` | yes |  |

### ConfirmDialog

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ConfirmDialog.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `afterClose` | `(() => void)` |  |  |
| `onconfirm` | `() => void` | yes |  |
| `onalternate` | `(() => void)` |  |  |
| `oncancel` | `() => void` | yes |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `icon` | `Snippet` |  |  |
| `children` | `Snippet` |  |  |

### ContentModerationCenter

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/ContentModerationCenter.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `tickets` | `ModerationTicket[]` |  |  | `[]` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onApprove` | `(ticket: ModerationTicket) => void` |  |  |
| `onReject` | `(ticket: ModerationTicket) => void` |  |  |
| `onMaskPublish` | `(ticket: ModerationTicket) => void` |  |  |

### ContentPageHeader

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/ContentPageHeader.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` | yes |  |  |  |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onback` | `() => void` |  |  |
| `onBack` | `() => void` |  |  |
| `ontabchange` | `(key: string) => void` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |

### ContentPageShell

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/ContentPageShell.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onback` | `() => void` |  |  |
| `onBack` | `() => void` |  |  |
| `ontabchange` | `(key: string) => void` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |
| `toolbar` | `Snippet` |  |  |
| `children` | `Snippet` | yes |  |

### ContentReviewWorkbench

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/ContentModerationCenter.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `tickets` | `ModerationTicket[]` |  |  | `[]` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onApprove` | `(ticket: ModerationTicket) => void` |  |  |
| `onReject` | `(ticket: ModerationTicket) => void` |  |  |
| `onMaskPublish` | `(ticket: ModerationTicket) => void` |  |  |

### ContextMenu

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ContextMenu.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onselect` | `(item: ContextMenuItem) => void` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### ContractClauseDiffViewer

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/ContractClauseDiffViewer.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `originalVersionLabel` | `string` |  |  | `'基线条款 (v1.0)'` | 原始版本标识，如 "v1.0 (基线版本)" |
| `proposedVersionLabel` | `string` |  |  | `'修订条款 (v2.0)'` | 修订版本标识，如 "v2.0 (法务修订版)" |
| `clauses` | `ContractClause[]` |  |  | `[]` | 条款列表 |
| `viewMode` | `'split' \| 'unified'` |  | $bindable | `'split'` | 对比视图模式：'split' (双侧对比) \| 'unified' (单侧合并) |
| `filter` | `'all' \| 'changed' \| 'high_risk'` |  | $bindable | `'all'` | 过滤模式：'all' \| 'changed' \| 'high_risk' |
| `selectedClauseId` | `string` |  | $bindable | `''` | 当前高亮选中的条款 ID |
| `readonly` | `boolean` |  |  | `false` | 只读模式 |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onDecisionChange` | `(clauseId: string, decision: ClauseDecisionStatus) => void` |  | 决策变更回调 |
| `onBatchDecision` | `(decision: ClauseDecisionStatus) => void` |  | 批量决策回调 |
| `onAddAnnotation` | `(clauseId: string, content: string) => void` |  | 新增批注回调 |
| `onSelectClause` | `(clauseId: string) => void` |  | 选中条款变更回调 |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  | 自定义头部操作区插槽 |

### ContractSigningPad

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/ElectronicSealStamp.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/ConversionFunnel.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onSelectStage` | `((stage: FunnelStageItem) => void)` |  |  |

### CopilotFloatWidget

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/AdminCopilotWidget.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` |  |  | `'智能业务表格副驾驶'` | 浮窗卡片主标题 |
| `botName` | `string` |  |  | `'SVAdmin Copilot'` | 机器人助手名称，默认 "SVAdmin Copilot" |
| `placeholder` | `string` |  |  | `'输入自然语言，例如：“筛选华东大区大额已支付订单”...'` | 输入框占位提示文本 |
| `suggestedPrompts` | `string[]` |  |  | `[ '筛选出本周华东大区大额订单', '有哪些高危待复核的异常单据？', '帮我汇总当月各团队销售达成率', ]` | 快捷预设提示词气泡列表 |
| `defaultOpen` | `boolean` |  |  | `false` | 是否默认展开浮窗 |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onapplyfilter` | `((filter: CopilotFilterSuggestion) => void)` |  | 点击应用推荐筛选条件到当前页面的回调 |
| `onsendmessage` | `((query: string) => Promise<string \| CopilotMessage> \| string \| CopilotMessage)` |  | 发送提问消息回调，支持返回回复文本或完整消息对象 |

### CopyableText

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/CopyableText.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `text` | `string` | yes |  |  |  |
| `copyValue` | `string` |  |  |  |  |
| `tooltip` | `string` |  |  |  |  |
| `copiedTooltip` | `string` |  |  |  |  |
| `masked` | `boolean` |  |  | `false` |  |
| `maskVisibleLength` | `number` |  |  | `4` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `oncopied` | `(value: string) => void` |  |  |

### CopyButton

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/CopyButton.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `oncopy` | `((value: string) => void)` |  |  |

### CopyField

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/fields/CopyField.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `oncopy` | `(value: string) => void` |  |  |

### Countdown

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Countdown.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `target` | `Date \| string \| number` |  |  |  |  |
| `value` | `Date \| string \| number` |  |  |  |  |
| `duration` | `number` |  |  |  |  |
| `now` | `number` |  |  |  |  |
| `start` | `boolean` |  |  | `true` |  |
| `title` | `string \| Snippet` |  |  |  |  |
| `format` | `string` |  |  | `'full'` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onfinish` | `() => void` |  |  |

### CoverageMatrix

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/CoverageMatrix.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `columns` | `readonly CoverageMatrixColumn[]` | yes |  |  |  |
| `rows` | `readonly CoverageMatrixRow[]` | yes |  |  |  |
| `class` | `string` |  |  | `''` |  |
| `caption` | `string` | yes |  |  |  |
| `rowLabel` | `string` |  |  | `''` |  |
| `state` | `AuditDataState` |  |  | `'ready'` |  |
| `message` | `string` |  |  |  |  |
| `retry` | `(() => void)` |  |  |  |  |

### CreateButton

- Package: `@svadmin/ui/pro` · Source: `packages/ui/src/components/buttons/CreateButton.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `resource` | `string` | yes |  |  |  |
| `label` | `string` |  |  |  |  |
| `hideText` | `boolean` |  |  | `false` |  |
| `accessControl` | `ButtonAccessControl` |  |  | `{ enabled: true, hideIfUnauthorized: true }` |  |
| `class` | `string` |  |  | `''` |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### CreateInferencer

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/CreateInferencer.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `resourceName` | `string` | yes |  |  |  |
| `class` | `string` |  |  | `''` |  |

### CreatePage

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/CreatePage.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `resourceName` | `string` | yes |  |  |  |
| `rendering` | `ResourceRendering` |  |  |  |  |
| `title` | `string` |  |  |  |  |
| `columns` | `1 \| 2 \| 3 \| 4` |  |  | `1` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onSuccess` | `() => void` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `headerActions` | `Snippet` |  |  |
| `formActions` | `Snippet<[{ isLoading: boolean; onSubmit: () => void }]>` |  |  |

### CronExpressionBuilder

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/CronExpressionBuilder.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `value` | `string` |  | $bindable | `'* * * * *'` | Bound cron string, e.g. "0 9 * * 1-5" (5-part format) |
| `class` | `string` |  |  | `''` | Extra class names |
| `showPreview` | `boolean` |  |  | `true` | Whether to show next execution preview (default: true) |
| `presets` | `CronPreset[]` |  |  | `defaultPresets` | Preset shortcuts |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `((cron: string) => void)` |  | Change callback |

### CronSchedulerMatrix

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/ScheduledJobManager.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `jobs` | `ScheduledJobItem[]` |  |  | `[ { id: 'job-settle', name: '夜间财务自动化对账清算', cron: '0 2 * * *', nextRunText: '04:12:30 后触发', lastRunText: '今日 02:00 (成功)', status: 'active', durationMs: 1420 }, { id: 'job-backup', name: '全量分布式冷备份快照', cron: '0 4 * * 0', nextRunText: '3天后触发', lastRunText: '上周日 04:00 (成功)', status: 'active', durationMs: 84000 }, { id: 'job-es-sync', name: '搜索引擎全量增量索引同步', cron: '*/30 * * * *', nextRunText: '12分钟后触发', lastRunText: '18分钟前 (成功)', status: 'active', durationMs: 380 }, { id: 'job-report', name: '周报分析预聚合计算', cron: '0 8 * * 1', nextRunText: '暂停中', lastRunText: '前天 08:00 (失败)', status: 'paused' }, ]` |  |
| `title` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onTriggerJob` | `((job: ScheduledJobItem) => void \| Promise<void>)` |  |  |
| `onToggleJobStatus` | `((job: ScheduledJobItem, newStatus: ScheduledJobStatus) => void)` |  |  |
| `onViewLogs` | `((job: ScheduledJobItem) => void)` |  |  |

### CrossAppStateBus

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/MicroAppStateBusIndicator.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `channel` | `string` |  |  | `'svadmin_microapp_global_bus'` |  |
| `appId` | `string` |  |  | `'host_admin_root'` |  |
| `title` | `string` |  |  | `'微前端全局响应式状态总线 (MicroApp State Bus)'` |  |
| `description` | `string` |  |  | `'跨技术栈父子应用双向状态同步、租户上下文广播与事件流转中枢'` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onBroadcast` | `((msg: MicroAppStateMessage) => void)` |  |  |

### CrossTableSummary

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/PivotMatrix.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onCellClick` | `((params: { rowKey: string; colKey: string; value: number; records: Record<string, unknown>[] }) => void)` |  |  |

### CurrencyField

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/fields/CurrencyField.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/CursorListFooter.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `label` | `string` | yes |  |  |  |
| `page` | `number` | yes |  |  |  |
| `loadedCount` | `number` | yes |  |  |  |
| `hasPrevious` | `boolean` | yes |  |  |  |
| `hasNext` | `boolean` | yes |  |  |  |
| `loading` | `boolean` |  |  | `false` |  |
| `note` | `string` |  |  | `''` |  |
| `sectionId` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onPrevious` | `() => void` | yes |  |
| `onNext` | `() => void` | yes |  |

### DashboardGridLayout

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/DashboardGridLayout.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `items` | `DashboardGridItem[]` |  | $bindable | `undefined` |  |
| `isEditable` | `boolean` |  | $bindable | `false` |  |
| `title` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |
| `initialFilters` | `Record<string, DashboardFilterEntry>` |  |  |  |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onLayoutChange` | `((items: DashboardGridItem[]) => void)` |  |  |
| `onAddWidget` | `((type: DashboardGridItem['widgetType']) => void)` |  |  |
| `onRemoveWidget` | `((id: string) => void)` |  |  |
| `onResetLayout` | `(() => void)` |  |  |
| `onFilterChange` | `((filters: Record<string, DashboardFilterEntry>) => void)` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `renderWidget` | `Snippet<[{ item: DashboardGridItem }]>` |  |  |
| `children` | `Snippet<[{ item: DashboardGridItem }]>` |  |  |

### DashboardLayoutStorage

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/DashboardLayoutStorage.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `currentPresetId` | `string` |  | $bindable | `'preset-exec-01'` |  |
| `presets` | `DashboardPreset[]` |  | $bindable | `undefined` |  |
| `currentLayout` | `DashboardGridItem[]` |  |  | `[]` |  |
| `storageKey` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onSelectPreset` | `((preset: DashboardPreset) => void)` |  |  |
| `onSaveCurrentAsPreset` | `((name: string, description?: string) => void)` |  |  |
| `onDeletePreset` | `((presetId: string) => void)` |  |  |
| `onExportLayout` | `(() => void)` |  |  |
| `onImportPresets` | `((presets: DashboardPreset[]) => void)` |  |  |

### DashboardMetricGrid

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/MetricGrid.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  | Custom slot for top-right actions (filters, refresh, timer) |
| `children` | `Snippet` |  | Custom slot for grid contents (GaugeCharts, StatisticCards, etc.) |
| `emptyContent` | `Snippet` |  | Custom slot for empty state presentation |

### DashboardPage

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/DashboardPage.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` | yes |  |  |  |
| `description` | `string` |  |  |  |  |
| `eyebrow` | `string` |  |  |  |  |
| `pageId` | `string` |  |  | `'dashboard'` |  |
| `headingLevel` | `'h1' \| 'h2'` |  |  | `'h1'` |  |
| `secondaryWidth` | `string` |  |  |  |  |
| `secondaryCollapsed` | `boolean` |  |  |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |
| `toolbar` | `Snippet` |  |  |
| `metrics` | `Snippet` |  |  |
| `secondary` | `Snippet` |  |  |
| `children` | `Snippet` | yes |  |

### DashboardPresetManager

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/DashboardLayoutStorage.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `currentPresetId` | `string` |  | $bindable | `'preset-exec-01'` |  |
| `presets` | `DashboardPreset[]` |  | $bindable | `undefined` |  |
| `currentLayout` | `DashboardGridItem[]` |  |  | `[]` |  |
| `storageKey` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onSelectPreset` | `((preset: DashboardPreset) => void)` |  |  |
| `onSaveCurrentAsPreset` | `((name: string, description?: string) => void)` |  |  |
| `onDeletePreset` | `((presetId: string) => void)` |  |  |
| `onExportLayout` | `(() => void)` |  |  |
| `onImportPresets` | `((presets: DashboardPreset[]) => void)` |  |  |

### DashboardView

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/DashboardView.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `provider` | `DashboardProvider` | yes |  |  |  |
| `dashboardId` | `string` | yes |  |  |  |
| `requestContext` | `EnterpriseProviderRequestContext` |  |  |  |  |
| `filters` | `readonly { field: string; value: string \| number \| boolean \| null }[]` |  |  | `[]` |  |
| `timeRange` | `DashboardTimeRange` |  |  |  |  |
| `title` | `string` |  |  |  |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onDrillDown` | `((input: DashboardDrilldown) => void \| Promise<void>)` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `renderChart` | `Snippet<[DashboardChartWidget]>` |  |  |

### DashboardWidget

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/WidgetContainer.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` | yes |  |  | 小部件卡片主标题 |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onrefresh` | `(() => Promise<void> \| void)` |  | 手动点击刷新按钮回调 |
| `onretry` | `(() => Promise<void> \| void)` |  | 错误重试点击回调 |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  | 右上角操作区扩展插槽 |
| `children` | `Snippet` |  | 卡片正文主体插槽 |

### DataArchiveStudio

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/DataRetentionPolicyEditor.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `policies` | `RetentionPolicy[]` |  |  | `[]` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onSave` | `(policies: RetentionPolicy[]) => void` |  |  |
| `onRunManualArchive` | `(policy: RetentionPolicy) => void` |  |  |

### DatabaseQueryRunner

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/SqlConsole.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `initialSql` | `string` |  |  | `'SELECT id, order_no, amount, status FROM orders WHERE amount > 1000 ORDER BY id DESC LIMIT 10;'` |  |
| `title` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `templates` | `Array<{ label: string; sql: string }>` |  |  | `[ { label: '订单大额筛选', sql: 'SELECT id, order_no, amount, status FROM orders WHERE amount > 1000 ORDER BY id DESC LIMIT 10;' }, { label: '状态分组汇总统计', sql: 'SELECT status, COUNT(*) AS total_count, SUM(amount) AS total_amount FROM orders GROUP BY status;' }, { label: '用户与权限探查', sql: 'SELECT u.id, u.name, u.role, u.created_at FROM users u ORDER BY u.id ASC LIMIT 20;' }, ]` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onExecuteQuery` | `((sql: string) => Promise<SqlQueryResult> \| SqlQueryResult)` |  |  |

### DataFreshnessIndicator

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/DataFreshnessIndicator.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `lastUpdated` | `Date \| string \| number` | yes |  |  | 上次同步时间点 |
| `staleThresholdMs` | `number` |  |  | `60000` | 过期告警阈值（毫秒），默认 60000 (1分钟) |
| `pollInterval` | `PollInterval` |  |  | `30` | 自动轮询周期（秒），0 表示手动刷新 |
| `loading` | `boolean` |  |  | `false` | 是否处于数据同步中 |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onintervalchange` | `((interval: PollInterval) => void)` |  | 切换轮询周期回调 |
| `onsyncnow` | `(() => Promise<void> \| void)` |  | 手动立即同步回调 |

### DataImportDropzone

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/DataImportDropzone.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `acceptExtensions` | `string[]` |  |  | `['.xlsx', '.xls', '.csv']` | 允许的文件扩展名白名单，默认 ['.xlsx', '.xls', '.csv'] |
| `maxSizeMb` | `number` |  |  | `30` | 单个文件最大大小 (MB)，默认 30MB |
| `templateUrl` | `string` |  |  |  | 模板文件下载链接 |
| `templateName` | `string` |  |  | `'数据导入标准模板'` | 模板文件名称，如 "员工导入标准模板.xlsx" |
| `resourceName` | `string` |  |  | `'业务数据'` | 导入模块名称，如 "财务流水" 或 "客户清单" |
| `loading` | `boolean` |  |  | `false` | 是否正在解析或上传中 |
| `progress` | `number` |  |  |  | 上传或解析进度百分比 (0~100) |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onfileselect` | `((file: File) => void)` |  | 选择或拖拽文件成功后的回调 |
| `ondownloadtemplate` | `(() => void)` |  | 下载模板回调 |

### DataImportPipeline

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/DataImportPipeline.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `targetFields` | `TargetField[]` |  |  | `[]` | 目标系统数据结构 |
| `validationRules` | `ValidationRule[]` |  |  | `[]` | 校验规则列表 |
| `initialRows` | `Record<string, unknown>[]` |  |  | `[]` | 外部直接传入的初始原始数据行（可选） |
| `title` | `string` |  |  | `'批量数据智能导入流水线'` | 业务模块标题，如 "用户档案导入" |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onimport` | `((validRows: Record<string, unknown>[]) => Promise<{ successCount: number; failCount: number }> \| { successCount: number; failCount: number })` |  | 最终提交导入回调 |

### DataLineageGraph

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/DataLineageGraph.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` |  |  | `'数据全链路血缘溯源拓扑图'` |  |
| `nodes` | `LineageNode[]` |  |  | `defaultStarterNodes` |  |
| `edges` | `LineageEdge[]` |  |  | `defaultStarterEdges` |  |
| `selectedNodeId` | `string` |  |  | `undefined` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onselectnode` | `((node: LineageNode) => void)` |  |  |

### DataMaskCenter

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/DataMaskPolicyEngine.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `policies` | `MaskingPolicyItem[]` |  |  | `defaultPolicies` |  |
| `availableRoles` | `{ id: string; name: string }[]` |  |  | `defaultRoles` |  |
| `title` | `string` |  |  | `'企业级动态数据脱敏策略中心'` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onSavePolicies` | `((policies: MaskingPolicyItem[]) => void)` |  |  |
| `onTestRule` | `((sample: string, rule: MaskingRuleType) => string)` |  |  |

### DataMaskPolicyEngine

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/DataMaskPolicyEngine.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `policies` | `MaskingPolicyItem[]` |  |  | `defaultPolicies` |  |
| `availableRoles` | `{ id: string; name: string }[]` |  |  | `defaultRoles` |  |
| `title` | `string` |  |  | `'企业级动态数据脱敏策略中心'` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onSavePolicies` | `((policies: MaskingPolicyItem[]) => void)` |  |  |
| `onTestRule` | `((sample: string, rule: MaskingRuleType) => string)` |  |  |

### DataPanel

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/DataPanel.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` |  |  |  | Panel heading. Omit it for an untitled surface. |
| `description` | `string` |  |  |  |  |
| `padding` | `'default' \| 'compact' \| 'none'` |  |  | `'default'` | 'none' removes body padding so a table or list can meet the panel edge. |
| `headingLevel` | `'h2' \| 'h3' \| 'h4'` |  |  | `'h2'` |  |
| `collapsible` | `boolean` |  |  | `false` |  |
| `defaultOpen` | `boolean` |  |  | `true` |  |
| `open` | `boolean` |  | $bindable | `undefined` |  |
| `class` | `string` |  |  | `''` |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |
| `summary` | `Snippet` |  |  |
| `children` | `Snippet` | yes |  |
| `footer` | `Snippet` |  |  |

### DataRetentionPolicyEditor

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/DataRetentionPolicyEditor.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `policies` | `RetentionPolicy[]` |  |  | `[]` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onSave` | `(policies: RetentionPolicy[]) => void` |  |  |
| `onRunManualArchive` | `(policy: RetentionPolicy) => void` |  |  |

### DataScopeRuleEditor

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/DataScopeRuleEditor.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `roleName` | `string` |  |  | `'华东大区销售经理'` |  |
| `resources` | `Array<{ key: string; label: string }>` |  |  | `[ { key: 'orders', label: '财务与交易订单' }, { key: 'customers', label: '客户资产档案' }, { key: 'contracts', label: '商务合同管理' }, ]` |  |
| `initialRules` | `DataScopeRule[]` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `((rules: DataScopeRule[]) => void)` |  |  |

### DataScreenContainer

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/DataScreenContainer.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `width` | `number` |  |  | `1920` |  |
| `height` | `number` |  |  | `1080` |  |
| `title` | `string` |  |  |  |  |
| `subtitle` | `string` |  |  |  |  |
| `showFullscreenButton` | `boolean` |  |  | `true` |  |
| `showTechBorders` | `boolean` |  |  | `true` |  |
| `class` | `string` |  |  | `''` |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `header` | `Snippet` |  |  |
| `children` | `Snippet` |  |  |

### DataState

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/DataState.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `state` | `DataStateKind` | yes |  |  |  |
| `title` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `retry` | `() => void` |  |  |  |  |
| `retryLabel` | `string` |  |  |  |  |
| `loadingLabel` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `action` | `Snippet` |  |  |

### DataTable

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/DataTable.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onRow` | `((record: T, index: number) => { onclick?: (event: MouseEvent) => void; ondblclick?: (event: MouseEvent) => void })` |  |  |
| `onChange` | `(( pagination: { current: number; pageSize: number }, filters: Record<string, (string \| number \| boolean)[]>, sorter: DataTableSorterState, ) => void)` |  |  |
| `onchange` | `(( pagination: { current: number; pageSize: number }, filters: Record<string, (string \| number \| boolean)[]>, sorter: DataTableSorterState, ) => void)` |  |  |

#### Component Tokens

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `headerBg` | `--svadmin-table-header-bg` | `var(--muted)` | Table header cell background |
| `headerColor` | `--svadmin-table-header-color` | `var(--foreground)` | Table header text color |
| `headerHeight` | `--svadmin-table-header-height` | `var(--svadmin-table-head-h)` | Table header row height |
| `rowHeight` | `--svadmin-table-row-height` | `var(--svadmin-row-h)` | Table body row height |
| `rowBg` | `--svadmin-table-row-bg` | `var(--card)` | Table body cell background |
| `rowHoverBg` | `--svadmin-table-row-hover-bg` | `var(--svadmin-fill-1, var(--background))` | Table row hover background |
| `rowSelectedBg` | `--svadmin-table-row-selected-bg` | `var(--accent)` | Selected table row background |
| `borderColor` | `--svadmin-table-border-color` | `var(--border)` | Table cell divider color |
| `cellFontSize` | `--svadmin-table-cell-font-size` | `var(--svadmin-text-body)` | Table body cell font size |

### DataTableShell

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/DataTableShell.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` |  |  |  | Optional table heading. Omit it when the page already owns the heading. |
| `count` | `number` |  |  |  | Optional record count rendered beside the heading. |
| `caption` | `string` | yes |  |  | Accessible name for the table region. |
| `stickyActions` | `boolean` |  |  | `false` | Keep the last column visible while the table scrolls horizontally. |
| `class` | `string` |  |  | `''` |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `toolbar` | `Snippet` |  | Toolbar content rendered opposite the heading. |
| `footer` | `Snippet` |  | Optional footer content (e.g., ListPagination or CursorListFooter) rendered inside the shell below the table viewport. |
| `children` | `Snippet` | yes |  |

### DateField

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/fields/DateField.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `value` | `string \| number \| Date \| null` | yes |  |  |  |
| `locale` | `string` |  |  |  |  |
| `format` | `DateFieldFormat` |  |  | `'date'` |  |
| `options` | `Intl.DateTimeFormatOptions` |  |  |  |  |
| `nullLabel` | `string` |  |  | `'—'` |  |
| `class` | `string` |  |  | `''` |  |

### DatePicker

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/DatePicker.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'DatePicker'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'DatePicker'>>` |  |  |  |  |
| `disabled` | `unknown` |  |  |  |  |
| `class` | `unknown` |  |  |  |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onChange` | `((value: string \| null) => void)` |  |  |
| `onchange` | `((value: string \| null) => void)` |  |  |
| `onOpenChange` | `((open: boolean) => void)` |  |  |
| `onopenchange` | `((open: boolean) => void)` |  |  |
| `onclear` | `(() => void)` |  |  |
| `onChangeMultiple` | `((dates: string[]) => void)` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `extra` | `Snippet` |  |  |
| `cellRender` | `Snippet<[{ date: string; day: number; outside?: boolean }]>` |  |  |

#### Component Tokens

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `triggerBg` | `--svadmin-date-picker-trigger-bg` | `var(--svadmin-fill-2, var(--muted))` | DatePicker trigger background |
| `triggerHoverBg` | `--svadmin-date-picker-trigger-hover-bg` | `var(--svadmin-fill-3, var(--border))` | DatePicker trigger hover background |
| `triggerRadius` | `--svadmin-date-picker-trigger-radius` | `var(--border-radius-small, 2px)` | DatePicker trigger border radius |
| `cellActiveBg` | `--svadmin-date-picker-cell-active-bg` | `var(--primary)` | Selected calendar cell background |

### DateRangeField

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/fields/DateRangeField.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/DateRangeInput.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onCanonicalUtcChange` | `((range: { start: CanonicalZonedInstant \| null; end: CanonicalZonedInstant \| null }) => void)` |  |  |
| `onChange` | `((value: DateRangeInputValue) => void)` |  |  |
| `onchange` | `((value: DateRangeInputValue) => void)` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `cellRender` | `Snippet<[{ date: string; day: number; outside?: boolean }]>` |  |  |
| `extra` | `Snippet` |  |  |

### DateRangePicker

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/DateRangePicker.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `value` | `unknown` |  | $bindable | `{ start: null, end: null }` |  |
| `onchange` | `unknown` |  |  |  |  |
| `onChange` | `unknown` |  |  |  |  |

#### Component Tokens

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `triggerBg` | `--svadmin-date-picker-trigger-bg` | `var(--svadmin-fill-2, var(--muted))` | DatePicker trigger background |
| `triggerHoverBg` | `--svadmin-date-picker-trigger-hover-bg` | `var(--svadmin-fill-3, var(--border))` | DatePicker trigger hover background |
| `triggerRadius` | `--svadmin-date-picker-trigger-radius` | `var(--border-radius-small, 2px)` | DatePicker trigger border radius |
| `cellActiveBg` | `--svadmin-date-picker-cell-active-bg` | `var(--primary)` | Selected calendar cell background |

### DateTimeInput

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/DateTimeInput.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onChange` | `((value: string \| null) => void)` |  |  |
| `onchange` | `((value: string \| null) => void)` |  |  |

### DateTimePicker

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/DateTimePicker.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `(value: string \| null) => void` |  |  |
| `onChange` | `(value: string \| null) => void` |  |  |
| `onOpenChange` | `(open: boolean) => void` |  |  |
| `onclear` | `() => void` |  |  |

#### Component Tokens

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `triggerBg` | `--svadmin-date-picker-trigger-bg` | `var(--svadmin-fill-2, var(--muted))` | DatePicker trigger background |
| `triggerHoverBg` | `--svadmin-date-picker-trigger-hover-bg` | `var(--svadmin-fill-3, var(--border))` | DatePicker trigger hover background |
| `triggerRadius` | `--svadmin-date-picker-trigger-radius` | `var(--border-radius-small, 2px)` | DatePicker trigger border radius |
| `cellActiveBg` | `--svadmin-date-picker-cell-active-bg` | `var(--primary)` | Selected calendar cell background |

### DateTimeRangePicker

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/DateTimeRangePicker.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `value` | `unknown` |  | $bindable | `{ start: null, end: null }` |  |
| `showTime` | `unknown` |  |  | `true` |  |

#### Component Tokens

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `triggerBg` | `--svadmin-date-picker-trigger-bg` | `var(--svadmin-fill-2, var(--muted))` | DatePicker trigger background |
| `triggerHoverBg` | `--svadmin-date-picker-trigger-hover-bg` | `var(--svadmin-fill-3, var(--border))` | DatePicker trigger hover background |
| `triggerRadius` | `--svadmin-date-picker-trigger-radius` | `var(--border-radius-small, 2px)` | DatePicker trigger border radius |
| `cellActiveBg` | `--svadmin-date-picker-cell-active-bg` | `var(--primary)` | Selected calendar cell background |

### DecisionTable

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/DecisionTable.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` |  |  | `'Business Decision Table'` |  |
| `columns` | `DecisionColumn[]` |  |  | `[ { key: 'tier', label: 'Customer Tier', type: 'condition' }, { key: 'amount', label: 'Order Amount', type: 'condition' }, { key: 'discount', label: 'Discount %', type: 'action' }, { key: 'approval', label: 'Require Approval', type: 'action' }, ]` |  |
| `rules` | `DecisionRule[]` |  | $bindable | `[ { id: 'r1', description: 'VIP high volume', values: { tier: 'VIP', amount: '>= 10000', discount: '20%', approval: 'No' } }, { id: 'r2', description: 'VIP standard', values: { tier: 'VIP', amount: '< 10000', discount: '15%', approval: 'No' } }, { id: 'r3', description: 'Standard high volume', values: { tier: 'Standard', amount: '>= 10000', discount: '10%', approval: 'Yes' } }, { id: 'r4', description: 'Default fallback', values: { tier: '-', amount: '-', discount: '0%', approval: 'No' } }, ]` |  |
| `hitPolicy` | `'FIRST' \| 'COLLECT' \| 'UNIQUE'` |  |  | `'FIRST'` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `(rules: DecisionRule[]) => void` |  |  |

### DecompositionTreeChart

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/DecompositionTreeChart.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onretry` | `(() => void)` |  |  |
| `onSelectNode` | `((node: DecompositionNode) => void)` |  |  |
| `onSelect` | `((node: DecompositionNode) => void)` |  |  |

### DeleteButton

- Package: `@svadmin/ui/pro` · Source: `packages/ui/src/components/buttons/DeleteButton.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `resource` | `string` | yes |  |  |  |
| `recordItemId` | `string \| number` | yes |  |  |  |
| `label` | `string` |  |  |  |  |
| `hideText` | `boolean` |  |  | `false` |  |
| `accessControl` | `ButtonAccessControl` |  |  | `{ enabled: true, hideIfUnauthorized: true }` |  |
| `undoable` | `boolean` |  |  | `false` |  |
| `undoableTimeout` | `number` |  |  |  |  |
| `variables` | `unknown` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onSuccess` | `() => void` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### DescriptionList

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/DescriptionList.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `extra` | `Snippet` |  |  |

#### Component Tokens

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `labelColor` | `--svadmin-descriptions-label-color` | `var(--muted-foreground)` | Descriptions field label text color |
| `contentColor` | `--svadmin-descriptions-content-color` | `var(--foreground)` | Descriptions field value text color |
| `borderColor` | `--svadmin-descriptions-border-color` | `var(--border)` | Bordered descriptions cell divider color |
| `headerBg` | `--svadmin-descriptions-header-bg` | `color-mix(in oklch, var(--muted) 40%, transparent)` | Bordered descriptions label cell background |

### Descriptions

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/DescriptionList.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `extra` | `Snippet` |  |  |

#### Component Tokens

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `labelColor` | `--svadmin-descriptions-label-color` | `var(--muted-foreground)` | Descriptions field label text color |
| `contentColor` | `--svadmin-descriptions-content-color` | `var(--foreground)` | Descriptions field value text color |
| `borderColor` | `--svadmin-descriptions-border-color` | `var(--border)` | Bordered descriptions cell divider color |
| `headerBg` | `--svadmin-descriptions-header-bg` | `color-mix(in oklch, var(--muted) 40%, transparent)` | Bordered descriptions label cell background |

### DetailDrawer

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/DetailDrawer.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onClose` | `() => void` |  |  |
| `onCloseRequest` | `(close: () => void) => void` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |
| `footer` | `Snippet` |  |  |
| `extra` | `Snippet` |  |  |

### DevTools

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/DevTools.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `docked` | `boolean` |  |  | `false` |  |
| `enabled` | `boolean` |  |  | `DEV` |  |

### DiagnosticInspector

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/SystemHealthCheckDashboard.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `services` | `HealthServiceCheck[]` |  |  | `defaultServices` |  |
| `systemVersion` | `string` |  |  | `'v2.8.4-enterprise'` |  |
| `environment` | `string` |  |  | `'production-east-01'` |  |
| `title` | `string` |  |  | `'企业系统链路健康与运维自检大盘'` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onRunAllChecks` | `(() => Promise<void>)` |  |  |
| `onCheckSingle` | `((serviceId: string) => Promise<void>)` |  |  |
| `onExportReport` | `((report: Record<string, unknown>) => void)` |  |  |

### DiffViewer

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/TextDiffViewer.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/fields/DigitRangeField.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `value` | `[number \| null, number \| null] \| null` |  |  |  |  |

### DigitRangeInput

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/DigitRangeInput.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `((value: DigitRangeValue) => void)` |  |  |

### DirectoryTree

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/DirectoryTree.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onselect` | `(keys: string[], selectedNodes: TreeNode[]) => void` |  |  |
| `oncheck` | `(keys: string[]) => void` |  |  |
| `onexpand` | `(keys: string[]) => void` |  |  |
| `ondoubleclick` | `(node: TreeNode) => void` |  |  |

#### Component Tokens

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `nodeHeight` | `--svadmin-tree-node-height` | `2rem` | Default tree node row height |
| `nodeHoverBg` | `--svadmin-tree-node-hover-bg` | `var(--svadmin-fill-2, var(--muted))` | Tree node hover background |
| `nodeSelectedBg` | `--svadmin-tree-node-selected-bg` | `var(--svadmin-fill-2, var(--muted))` | Selected tree node background |
| `nodeSelectedColor` | `--svadmin-tree-node-selected-color` | `var(--primary)` | Selected tree node text color |

### Divider

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Divider.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `type` | `'horizontal' \| 'vertical'` |  |  |  | Direction of the divider |
| `direction` | `'horizontal' \| 'vertical'` |  |  |  | Direction of the divider (orientation alias) |
| `orientation` | `'left' \| 'center' \| 'right' \| 'start' \| 'end'` |  |  | `'center'` | Alignment of the text title inside the horizontal divider |
| `orientationMargin` | `number \| string` |  |  |  | Margin between text and closest edge when orientation is left/right |
| `dashed` | `boolean` |  |  | `false` | Whether the divider line is dashed |
| `plain` | `boolean` |  |  | `true` | Whether to use plain style text without extra bolding |
| `class` | `string` |  |  | `''` | Custom CSS class names |
| `style` | `string` |  |  |  | Custom inline styles |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` |  | Slot for divider text/content |

### DocumentPrintPreview

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/PrintPreviewModal.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |  |
| `config` | `PrintTemplateConfig` | yes |  |  |  |
| `data` | `Record<string, unknown>` |  |  | `{}` |  |
| `items` | `Array<Record<string, unknown>>` |  |  | `[]` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onClose` | `() => void` |  |  |

### DocumentPrintStudio

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/PrintTemplateDesigner.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `config` | `Partial<PrintTemplateConfig>` |  |  | `{}` |  |
| `sampleData` | `Record<string, unknown>` |  |  | `{}` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onSave` | `(config: PrintTemplateConfig) => void` |  |  |
| `onPreview` | `(config: PrintTemplateConfig) => void` |  |  |

### DonutChart

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/DonutChart.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `data` | `Slice[]` | yes |  |  |  |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onretry` | `(() => void)` |  |  |
| `onSelect` | `(slice: Slice, index: number) => void` |  |  |

### DoubleCheckModal

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/SafeDeleteConfirm.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |  |
| `targetName` | `string` | yes |  |  |  |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onconfirm` | `(() => void \| Promise<void>)` |  |  |
| `oncancel` | `(() => void)` |  |  |

### DraggableGrid

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/DraggableGrid.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `modules` | `GridModule[]` |  | $bindable | `[]` |  |
| `class` | `string` |  |  | `''` |  |
| `columns` | `string` |  |  | `'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'` |  |
| `gap` | `string` |  |  | `'gap-4'` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onOrderSave` | `(orderedIds: string[]) => void` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `renderItem` | `Snippet<[{ module: GridModule; index: number; dragging: boolean }]>` | yes |  |

### DraggableHeader

DraggableHeader — Wraps table header cells with HTML5 Drag and Drop to enable column reorder. The parent owns persistence and restoration. Usage: <DraggableHeader columns={columns} onReorder={handleReorder}> {#snippet header(column, index)} <th>...</th> {/snippet} </DraggableHeader>

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/DraggableHeader.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `columns` | `TColumn[]` | yes |  |  |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onReorder` | `(newOrder: TColumn[]) => void` | yes |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `header` | `Snippet<[TColumn, number, DragHeaderProps]>` | yes |  |

### DraggableRowTable

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/DraggableRowTable.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `columns` | `DraggableTableColumn[]` | yes |  |  |  |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onreorder` | `(reorderedItems: Record<string, unknown>[]) => void` |  |  |
| `onReorder` | `(reorderedItems: Record<string, unknown>[]) => void` |  |  |
| `onRowReorder` | `(fromIndex: number, toIndex: number, reorderedItems: Record<string, unknown>[]) => void \| Promise<void>` |  |  |
| `onBlockedReorder` | `(fromIndex: number, toIndex: number, reason: 'cross-parent' \| 'tree-parent') => void` |  |  |
| `onSelectionChange` | `(keys: (string \| number)[]) => void` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `dragSortHandlerRender` | `Snippet<[{ rowData: Record<string, unknown>; index: number; id: string \| number }]>` |  |  |

### DragSortTable

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/DraggableRowTable.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `columns` | `DraggableTableColumn[]` | yes |  |  |  |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onreorder` | `(reorderedItems: Record<string, unknown>[]) => void` |  |  |
| `onReorder` | `(reorderedItems: Record<string, unknown>[]) => void` |  |  |
| `onRowReorder` | `(fromIndex: number, toIndex: number, reorderedItems: Record<string, unknown>[]) => void \| Promise<void>` |  |  |
| `onBlockedReorder` | `(fromIndex: number, toIndex: number, reason: 'cross-parent' \| 'tree-parent') => void` |  |  |
| `onSelectionChange` | `(keys: (string \| number)[]) => void` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `dragSortHandlerRender` | `Snippet<[{ rowData: Record<string, unknown>; index: number; id: string \| number }]>` |  |  |

### DrawerForm

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/DrawerForm.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `defaultVisible ?? defaultOpen ?? false` |  |
| `visible` | `boolean` |  | $bindable | `undefined` |  |
| `defaultOpen` | `boolean` |  |  |  |  |
| `defaultVisible` | `boolean` |  |  |  |  |
| `title` | `string` | yes |  |  |  |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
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

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `triggerSnippet` | `Snippet` |  |  |
| `children` | `Snippet` |  |  |

#### Component Tokens

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `bg` | `--svadmin-drawer-bg` | `var(--card)` | Drawer panel surface background |
| `shadow` | `--svadmin-drawer-shadow` | `var(--shadow-overlay)` | Drawer panel elevation shadow |

### DropdownButton

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/DropdownButton.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `items` | `DropdownButtonItem[]` |  |  | `[]` |  |
| `variant` | `ButtonVariant` |  |  | `'outline'` |  |
| `size` | `ButtonSize` |  |  | `'default'` |  |
| `trigger` | `'click' \| 'hover'` |  |  | `'click'` |  |
| `popupMaxHeight` | `number \| string` |  |  |  |  |
| `disabled` | `boolean` |  |  | `false` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onclick` | `(event: MouseEvent) => void` |  |  |
| `onselect` | `((key: string) => void)` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `icon` | `Snippet` |  |  |
| `children` | `Snippet` |  |  |
| `overlay` | `Snippet` |  |  |

#### Component Tokens

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `bg` | `--svadmin-dropdown-bg` | `var(--popover)` | Dropdown menu surface background |
| `borderColor` | `--svadmin-dropdown-border-color` | `var(--svadmin-fill-3, var(--border))` | Dropdown menu border color |
| `radius` | `--svadmin-dropdown-radius` | `var(--radius)` | Dropdown menu border radius |
| `itemHoverBg` | `--svadmin-dropdown-item-hover-bg` | `var(--svadmin-select-option-hover-bg, var(--muted))` | Dropdown item hover background |
| `shadow` | `--svadmin-dropdown-shadow` | `var(--svadmin-shadow-popup, var(--svadmin-shadow-overlay))` | Dropdown menu elevation shadow |

### DualApprovalGate

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/DualApprovalGate.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |  |
| `actionId` | `string` |  |  |  | Stable business action identifier supplied by the host/RPC layer. |
| `actionTitle` | `string` | yes |  |  |  |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onReviewRequest` | `((request: DualApprovalRequest) => Promise<void> \| void)` |  | Submit a review intent; the host must update approvalState from the FA RPC result. |
| `onRemoteReviewRequest` | `((request: DualApprovalRequest) => Promise<void> \| void)` |  | Request creation of a remote review link; the host supplies the resulting URL. |
| `onRejected` | `((reason?: string) => void)` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `trigger` | `Snippet<[{ openModal: () => void }]>` |  |  |
| `children` | `Snippet` |  |  |

### DualAxesChart

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/DualAxesChart.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onBrushChange` | `(range: [number, number] \| null) => void` |  |  |
| `onretry` | `() => void` |  |  |
| `onSelect` | `(payload: DualAxesSelectPayload) => void` |  |  |

### DynamicFormList

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/DynamicFormList.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onAfterAdd` | `((item: T, items: T[]) => void)` |  |  |
| `onBeforeRemove` | `((index: number, item: T) => boolean \| Promise<boolean>)` |  |  |
| `onchange` | `((items: T[]) => void)` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `itemRender` | `Snippet<[{ item: T; index: number; body: Snippet; action: Snippet }]>` |  |  |
| `itemContainerRender` | `Snippet<[{ item: T; index: number; content: Snippet }]>` |  |  |
| `children` | `Snippet<[{ item: T; index: number; remove: () => void; moveUp: () => void; moveDown: () => void; duplicate: () => void; isFirst: boolean; isLast: boolean; }]>` |  |  |
| `headerExtra` | `Snippet<[{ count: number; add: (item?: T) => void }]>` |  |  |

### DynamicSplitter

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/ResizableSplitter.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `direction` | `'horizontal' \| 'vertical'` |  |  | `'horizontal'` |  |
| `initialSizes` | `[number, number]` |  |  | `[50, 50]` |  |
| `minSizes` | `[number, number]` |  |  | `[15, 15]` |  |
| `maxSizes` | `[number, number]` |  |  | `[85, 85]` |  |
| `storageKey` | `string` |  |  |  |  |
| `collapsible` | `boolean` |  |  | `true` |  |
| `gutterSize` | `number` |  |  | `8` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onResize` | `(sizes: [number, number]) => void` |  |  |
| `onCollapse` | `(collapsedPane: 'first' \| 'second' \| null) => void` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `firstPane` | `Snippet` |  |  |
| `secondPane` | `Snippet` |  |  |

### DynamicWidgetGrid

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/DashboardGridLayout.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `items` | `DashboardGridItem[]` |  | $bindable | `undefined` |  |
| `isEditable` | `boolean` |  | $bindable | `false` |  |
| `title` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |
| `initialFilters` | `Record<string, DashboardFilterEntry>` |  |  |  |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onLayoutChange` | `((items: DashboardGridItem[]) => void)` |  |  |
| `onAddWidget` | `((type: DashboardGridItem['widgetType']) => void)` |  |  |
| `onRemoveWidget` | `((id: string) => void)` |  |  |
| `onResetLayout` | `(() => void)` |  |  |
| `onFilterChange` | `((filters: Record<string, DashboardFilterEntry>) => void)` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `renderWidget` | `Snippet<[{ item: DashboardGridItem }]>` |  |  |
| `children` | `Snippet<[{ item: DashboardGridItem }]>` |  |  |

### EditableProTable

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/EditableTable.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` |  |  |  |  |
| `columns` | `EditableTableColumn[]` | yes |  |  |  |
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
| `virtual` | `boolean` |  |  |  | 开启大数据量虚拟滚动窗口裁剪（支持 1,000~10,000+ 行可编辑数据）。 |
| `virtualRowHeight` | `number` |  |  |  | 虚拟滚动单行基准高度（px，默认 '44'）。 |
| `virtualViewportHeight` | `number` |  |  |  | 虚拟滚动视口高度（px，默认 '420'）。 |
| `virtualOverscan` | `number` |  |  |  | 虚拟滚动上下预渲染缓冲行数（默认 '4'）。 |
| `editor` | `EditableTableEditor` |  |  |  |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'EditableTable'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'EditableTable'>>` |  |  |  |  |
| `style` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `(data: Record<string, unknown>[]) => void` |  |  |
| `onsave` | `(data: Record<string, unknown>[]) => void \| Promise<void>` |  |  |
| `onRowSave` | `(rowKey: string \| number, row: Record<string, unknown>, index: number) => void \| Promise<void>` |  |  |
| `onRowCancel` | `(rowKey: string \| number, row: Record<string, unknown>, index: number) => void` |  |  |
| `onRowReorder` | `(fromIndex: number, toIndex: number, data: Record<string, unknown>[]) => void \| Promise<void>` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `actionRender` | `Snippet<[EditableActionRenderContext]>` |  |  |
| `summary` | `Snippet<[{ data: Record<string, unknown>[]; columns: EditableTableColumn[] }]>` |  |  |

### EditableTable

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/EditableTable.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` |  |  |  |  |
| `columns` | `EditableTableColumn[]` | yes |  |  |  |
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
| `virtual` | `boolean` |  |  |  | 开启大数据量虚拟滚动窗口裁剪（支持 1,000~10,000+ 行可编辑数据）。 |
| `virtualRowHeight` | `number` |  |  |  | 虚拟滚动单行基准高度（px，默认 '44'）。 |
| `virtualViewportHeight` | `number` |  |  |  | 虚拟滚动视口高度（px，默认 '420'）。 |
| `virtualOverscan` | `number` |  |  |  | 虚拟滚动上下预渲染缓冲行数（默认 '4'）。 |
| `editor` | `EditableTableEditor` |  |  |  |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'EditableTable'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'EditableTable'>>` |  |  |  |  |
| `style` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `(data: Record<string, unknown>[]) => void` |  |  |
| `onsave` | `(data: Record<string, unknown>[]) => void \| Promise<void>` |  |  |
| `onRowSave` | `(rowKey: string \| number, row: Record<string, unknown>, index: number) => void \| Promise<void>` |  |  |
| `onRowCancel` | `(rowKey: string \| number, row: Record<string, unknown>, index: number) => void` |  |  |
| `onRowReorder` | `(fromIndex: number, toIndex: number, data: Record<string, unknown>[]) => void \| Promise<void>` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `actionRender` | `Snippet<[EditableActionRenderContext]>` |  |  |
| `summary` | `Snippet<[{ data: Record<string, unknown>[]; columns: EditableTableColumn[] }]>` |  |  |

#### Component Tokens

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `headerBg` | `--svadmin-table-header-bg` | `var(--muted)` | Table header cell background |
| `headerColor` | `--svadmin-table-header-color` | `var(--foreground)` | Table header text color |
| `headerHeight` | `--svadmin-table-header-height` | `var(--svadmin-table-head-h)` | Table header row height |
| `rowHeight` | `--svadmin-table-row-height` | `var(--svadmin-row-h)` | Table body row height |
| `rowBg` | `--svadmin-table-row-bg` | `var(--card)` | Table body cell background |
| `rowHoverBg` | `--svadmin-table-row-hover-bg` | `var(--svadmin-fill-1, var(--background))` | Table row hover background |
| `rowSelectedBg` | `--svadmin-table-row-selected-bg` | `var(--accent)` | Selected table row background |
| `borderColor` | `--svadmin-table-border-color` | `var(--border)` | Table cell divider color |
| `cellFontSize` | `--svadmin-table-cell-font-size` | `var(--svadmin-text-body)` | Table body cell font size |

### EditableTabs

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/EditableTabs.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onChange` | `(value: string) => void` |  |  |
| `onchange` | `(value: string) => void` |  |  |
| `onadd` | `() => EditableTabItem` |  |  |
| `onremove` | `(value: string) => void` |  |  |
| `onitemschange` | `(items: EditableTabItem[]) => void` |  |  |
| `onReorder` | `(items: EditableTabItem[]) => void` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `panel` | `Snippet<[string]>` |  |  |
| `extra` | `Snippet` |  |  |

### EditButton

- Package: `@svadmin/ui/pro` · Source: `packages/ui/src/components/buttons/EditButton.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `resource` | `string` | yes |  |  |  |
| `recordItemId` | `string \| number` | yes |  |  |  |
| `label` | `string` |  |  |  |  |
| `hideText` | `boolean` |  |  | `false` |  |
| `accessControl` | `ButtonAccessControl` |  |  | `{ enabled: true, hideIfUnauthorized: true }` |  |
| `class` | `string` |  |  | `''` |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### EditInferencer

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/EditInferencer.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `resourceName` | `string` | yes |  |  |  |
| `id` | `string \| number` |  |  |  | Optional explicit id; defaults to the value parsed from the URL. |
| `class` | `string` |  |  | `''` |  |

### EditPage

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/EditPage.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `resourceName` | `string` | yes |  |  |  |
| `rendering` | `ResourceRendering` |  |  |  |  |
| `id` | `string \| number` | yes |  |  |  |
| `title` | `string` |  |  |  |  |
| `columns` | `1 \| 2 \| 3 \| 4` |  |  | `1` |  |
| `canDelete` | `boolean` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onSuccess` | `() => void` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `headerActions` | `Snippet` |  |  |
| `formActions` | `Snippet<[{ isLoading: boolean; onSubmit: () => void }]>` |  |  |

### ElectronicSealInspector

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/ElectronicSealInspector.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `seal` | `ElectronicSealInfo` | yes |  |  | 电子印章与防伪校验数据 |
| `collapsible` | `boolean` |  |  | `true` | 是否可折叠详情卡片 |
| `defaultExpanded` | `boolean` |  |  | `true` | 默认是否展开证书与审计日志 |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onExportReport` | `(seal: ElectronicSealInfo) => void` |  | 验真报告导出回调 |
| `onRevalidate` | `(sealId: string) => void \| Promise<void>` |  | 重新触发验真回调 |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  | 自定义操作区插槽 |

### ElectronicSealStamp

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/ElectronicSealStamp.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/EllipsisText.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `(expanded: boolean) => void` |  |  |
| `onExpand` | `(expanded: boolean) => void` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### EmailField

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/fields/EmailField.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `value` | `string \| null` | yes |  |  |  |

### EmbeddedSandbox

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/MicroAppFrame.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `src` | `string` | yes |  |  | Target URL to load inside the frame |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onready` | `() => void` |  |  |
| `onerror` | `(error: Error) => void` |  |  |
| `onmessage` | `(message: MicroAppMessage) => void` |  |  |

### EmployeeOffboardingAuditor

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/EmployeeOffboardingAuditor.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `employee` | `OffboardingEmployee` | yes |  |  |  |
| `items` | `OffboardingItem[]` |  |  | `[]` |  |
| `signoffStatus` | `SignoffStatus` |  |  | `{ hrApproved: false, managerApproved: false, itApproved: false, financeApproved: false, }` |  |
| `canSignoff` | `boolean` |  |  | `true` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onItemStatusChange` | `(item: OffboardingItem, newStatus: OffboardingItemStatus, reason?: string) => void` |  |  |
| `onSignoff` | `(role: 'hr' \| 'manager' \| 'it' \| 'finance') => void` |  |  |
| `onExportAuditReport` | `() => void` |  |  |

### Empty

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/EmptyState.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `icon` | `Snippet` |  |  |
| `extra` | `Snippet` |  |  |
| `children` | `Snippet` |  |  |

### EmptyState

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/EmptyState.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `icon` | `Snippet` |  |  |
| `extra` | `Snippet` |  |  |
| `children` | `Snippet` |  |  |

### EntityComparisonDrawer

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/RecordCompareModal.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onclose` | `(() => void)` |  | Callback when user closes the modal |
| `onsync` | `((sourceRecord: Record<string, unknown>, targetRecord: Record<string, unknown>, fieldKey: string) => void)` |  | Callback when user clicks sync button from benchmark to target record |

### EnvVariableEditor

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/EnvVariableEditor.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `environment` | `string` |  |  | `'production'` |  |
| `initialVariables` | `EnvVariableItem[]` |  |  | `[ { key: 'DATABASE_URL', value: 'postgresql://postgres:secret@db.internal:5432/app', isSecret: true }, { key: 'STRIPE_SECRET_KEY', value: 'mock_secret_key_demo_placeholder', isSecret: true }, { key: 'NEXT_PUBLIC_APP_URL', value: 'https://svadmin.example.com', isSecret: false }, { key: 'PORT', value: '3000', isSecret: false }, ]` |  |
| `title` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onSaveEnv` | `((variables: Record<string, string>, environment: string) => void)` |  |  |

### ErrorBoundary

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ErrorBoundary.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `inline` | `boolean` |  |  | `false` | Render compact container for route-level containment instead of full viewport height |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` | yes |  |
| `fallback` | `Snippet<[{ error: Error; reset: () => void }]>` |  | Optional custom error UI snippet |

### ErrorComponent

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ErrorComponent.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `error` | `Error \| null` |  |  |  | Kept for host compatibility; diagnostics are never rendered by default. |
| `title` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `retry` | `() => void` |  |  |  |  |

### ErrorPage

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ErrorPage.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `status` | `'404' \| '500'` |  |  | `'404'` |  |
| `title` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |

### ErrorSummary

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ErrorSummary.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `errors` | `FormErrorEntry[]` |  |  | `[]` |  |
| `title` | `string` |  |  |  |  |
| `id` | `string` |  |  |  |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onfocusfield` | `(fieldKey: string) => void` |  |  |

### EvidenceCard

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/EvidenceCard.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` | yes |  |  |  |
| `status` | `string` | yes |  |  |  |
| `statusTone` | `StatusPillTone` |  |  | `'neutral'` |  |
| `description` | `string` |  |  |  |  |
| `source` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### ExcelExportButton

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/ExcelExportButton.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `columns` | `ExcelExportColumn[]` |  |  | `[]` |  |
| `dataSource` | `Record<string, unknown>[] \| (() => Promise<Record<string, unknown>[]>)` | yes |  |  |  |
| `filename` | `string` |  |  | `'export'` |  |
| `format` | `'csv' \| 'tsv' \| 'xlsx' \| 'pdf'` |  |  | `'csv'` |  |
| `disabled` | `boolean` |  |  | `false` |  |
| `variant` | `'default' \| 'outline' \| 'secondary' \| 'ghost'` |  |  | `'outline'` |  |
| `size` | `'default' \| 'sm' \| 'lg'` |  |  | `'default'` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onexport` | `((count: number) => void)` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### ExcelImportWizard

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/ExcelImportWizard.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `fields` | `ExcelImportField[]` |  |  | `[]` |  |
| `title` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `templateUrl` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onimport` | `((result: { validRows: Record<string, unknown>[]; errorRows: { row: number; errors: Record<string, string>; data: Record<string, unknown> }[]; }) => Promise<void> \| void)` |  |  |
| `oncancel` | `(() => void)` |  |  |

### ExceptionTemplate

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/templates/ExceptionTemplate.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `status` | `403 \| 404 \| 500` | yes |  |  |  |
| `title` | `string` |  |  |  |  |
| `subtitle` | `string` |  |  |  |  |
| `homeLabel` | `string` |  |  |  |  |
| `backLabel` | `string` |  |  |  |  |
| `pageId` | `string` |  |  | `'exception'` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onHome` | `() => void` |  |  |
| `onBack` | `() => void` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |

### ExifMetadataAuditor

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/MediaAuthenticityAuditCard.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `data` | `MediaAuthenticityData` | yes |  |  | 多媒体防伪与 EXIF 审计数据 |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onRecheck` | `(mediaId: string) => void \| Promise<void>` |  | 重新触发防伪复核回调 |
| `onExportEvidence` | `(data: MediaAuthenticityData) => void` |  | 导出防伪存证凭据回调 |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  | 自定义操作栏插槽 |

### ExportButton

- Package: `@svadmin/ui/pro` · Source: `packages/ui/src/components/buttons/ExportButton.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `resource` | `string` | yes |  |  |  |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onTaskSubmitted` | `(taskId: string) => void \| Promise<void>` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### ExportCenterModal

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/AsyncExportModal.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onexport` | `((config: ExportConfig) => Promise<ExportResult> \| ExportResult)` |  | 异步导出执行函数 |
| `onclose` | `(() => void)` |  | 弹窗关闭回调 |
| `ondownload` | `((result: ExportResult) => void)` |  | 点击下载文件回调 |

### ExportSecurityWatermark

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/SecureDataExporter.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `data` | `Record<string, unknown>[]` |  |  | `[]` |  |
| `columns` | `ExportColumnDef[]` |  |  | `[]` |  |
| `fileName` | `string` |  |  | `'export_records'` |  |
| `operatorId` | `string` |  |  | `'USER-9527'` |  |
| `operatorName` | `string` |  |  | `'张财务 (Finance Lead)'` |  |
| `title` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onExportAuditRecord` | `((audit: ExportAuditPayload) => void \| Promise<void>)` |  |  |

### FacetChart

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/FacetChart.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onretry` | `(() => void)` |  |  |

### FeatureAnnouncementModal

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/FeatureAnnouncementModal.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |  |
| `version` | `string` |  |  | `'v0.5.15'` |  |
| `releaseDate` | `string` |  |  | `'2026-11-11'` |  |
| `title` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `features` | `FeatureCardItem[]` |  |  | `[ { id: '1', title: '多级审批流设计器', description: '纵向节点编排，支持会签、或签与多级路由分支。', tag: 'NEW' }, { id: '2', title: '全景微服务拓扑图', description: '0KB 纯原生 SVG 矢量绘制三层集群网关、服务与数据库。', tag: 'ENHANCED' }, { id: '3', title: '动态公式沙箱计算', description: '无 eval() 安全公式字段，支持四则运算与统计函数。', tag: 'SECURITY' }, { id: '4', title: '全键盘动作托盘', description: '按 ⌘. 瞬时呼出 Raycast 极速动作托盘，支持拼音模糊检索。', tag: 'PRODUCTIVITY' }, ]` |  |
| `storageKey` | `string` |  |  | `'svadmin_dismissed_version'` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onExplore` | `(() => void)` |  |  |
| `onClose` | `(() => void)` |  |  |

### FeatureFlagStudio

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/FeatureFlagStudio.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `flags` | `FeatureFlag[]` |  |  | `[]` |  |
| `registry` | `FeatureFlagRegistry` |  |  | `createFeatureFlagRegistry()` |  |
| `class` | `string` |  |  | `''` |  |
| `showSimulator` | `boolean` |  |  | `true` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onChange` | `(flag: FeatureFlag) => void` |  |  |
| `onKillSwitchTriggered` | `(flag: FeatureFlag) => void` |  |  |

### FeedbackNotice

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/FeedbackNotice.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `message` | `string` | yes |  |  |  |
| `tone` | `FeedbackNoticeTone` |  |  | `'info'` |  |
| `priority` | `FeedbackNoticePriority` |  |  | `'contextual'` |  |
| `class` | `string` |  |  | `''` |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `action` | `Snippet` |  |  |

### FieldLineageTracker

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/DataLineageGraph.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` |  |  | `'数据全链路血缘溯源拓扑图'` |  |
| `nodes` | `LineageNode[]` |  |  | `defaultStarterNodes` |  |
| `edges` | `LineageEdge[]` |  |  | `defaultStarterEdges` |  |
| `selectedNodeId` | `string` |  |  | `undefined` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onselectnode` | `((node: LineageNode) => void)` |  |  |

### FieldMappingBuilder

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/FieldMappingBuilder.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `sourceFields` | `SourceField[]` |  |  | `[]` | 外部源字段列表（如来自 CSV 表头或三方接口） |
| `targetFields` | `TargetField[]` |  |  | `[]` | 本系统目标字段要求规范 |
| `value` | `FieldMappingRule[]` |  |  |  | 当前映射规则列表 |
| `sourceSampleRows` | `Record<string, unknown>[]` |  |  | `[]` | 选填源数据样本行，用于实时推演目标值 |
| `disabled` | `boolean` |  |  | `false` | 是否只读禁用 |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `((rules: FieldMappingRule[]) => void)` |  | 映射变更事件 |

### FieldMappingTable

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/ColumnMappingTable.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `targetFields` | `TargetFieldConfig[]` |  |  | `[]` | 目标系统字段规范 |
| `sourceColumns` | `string[]` |  |  | `[]` | 源文件解析出的表头列名 |
| `sampleData` | `Record<string, unknown[]>` |  |  | `{}` | 每列前若干行样本数据，辅助操作员核对 |
| `initialMapping` | `Record<string, string>` |  |  |  | 初始映射关系 (targetFieldKey -> sourceColumnName) |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onmappingchange` | `((mapping: Record<string, string>) => void)` |  | 映射关系发生变更时的回调 |

### FieldRenderer

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/FieldRenderer.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `field` | `FieldDefinition` | yes |  |  |  |
| `value` | `unknown` | yes |  |  |  |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `(val: unknown) => void` | yes |  |
| `onUploadStateChange` | `(state: { busy: boolean; unresolved: boolean }) => void` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### FileBrowser

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/FileBrowser.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/fields/FileField.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `value` | `string \| null` | yes |  |  |  |
| `title` | `string` |  |  |  |  |

### FileList

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/FileList.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/FilterBuilder.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onApply` | `(filters: Filter[]) => void` |  |  |
| `onReset` | `() => void` |  |  |
| `onInvalid` | `(issues: FilterEditorIssue[]) => void` |  |  |

### FilterDropdown

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/FilterDropdown.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onapply` | `(value: unknown) => void` |  |  |
| `onreset` | `() => void` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |
| `trigger` | `Snippet` |  |  |

### FilterTagBar

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/FilterTagBar.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `filters` | `FilterTagItem[]` |  |  | `[]` |  |
| `storageKey` | `string` |  |  | `'svadmin_saved_filter_views'` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onremove` | `((filterId: string) => void)` |  |  |
| `onclear` | `(() => void)` |  |  |
| `onapplypreset` | `((preset: SavedPresetView) => void)` |  |  |

### FilterToolbar

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/FilterToolbar.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `query` | `string` |  | $bindable | `''` |  |
| `placeholder` | `string` |  |  |  |  |
| `clearLabel` | `string` |  |  |  |  |
| `advancedLabel` | `string` |  |  |  |  |
| `showSearch` | `boolean` |  |  | `true` |  |
| `activeFilterCount` | `number` |  |  | `0` |  |
| `advancedOpen` | `boolean` |  | $bindable | `false` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onClear` | `(() => void)` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `filters` | `Snippet` |  |  |
| `actions` | `Snippet` |  |  |
| `advanced` | `Snippet` |  |  |

### Flex

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Flex.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### FloatButtonBackTop

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/FloatButtonBackTop.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `visibilityHeight` | `number` |  |  | `200` |  |
| `target` | `string \| HTMLElement \| Window` |  |  |  |  |
| `tooltip` | `string` |  |  |  |  |
| `duration` | `number` |  |  | `300` |  |
| `position` | `'bottom-right' \| 'bottom-left' \| 'top-right' \| 'top-left'` |  |  | `'bottom-right'` |  |
| `shape` | `'circle' \| 'square'` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onclick` | `() => void` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `icon` | `Snippet` |  |  |

### FloatButtonGroup

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/FloatButtonGroup.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onopenchange` | `(open: boolean) => void` |  | Callback when open state changes |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `icon` | `Snippet` |  | Custom main icon snippet |
| `closeIcon` | `Snippet` |  | Custom close icon snippet |
| `children` | `Snippet` |  | Child buttons slot |

### FooterToolbar

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/FooterToolbar.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `fixed` | `boolean` |  |  | `true` |  |
| `errors` | `FooterToolbarErrorItem[]` |  |  | `[]` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onErrorClick` | `((field: string) => void)` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `extra` | `Snippet` |  |  |
| `children` | `Snippet` |  |  |
| `renderContent` | `Snippet<[{ left: Snippet; right: Snippet; errors: FooterToolbarErrorItem[] }]>` |  |  |

### ForgotPasswordPage

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ForgotPasswordPage.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` |  |  | `'Admin'` |  |

### Form

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Form.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onValuesChange` | `(changedValues: Record<string, unknown>, allValues: Record<string, unknown>) => void` |  |  |
| `onFieldsChange` | `(changedFields: FormFieldData[], allFields: FormFieldData[]) => void` |  |  |
| `onsubmit` | `(values: Record<string, unknown>) => void \| Promise<void>` |  |  |
| `onFinish` | `(values: Record<string, unknown>) => void \| Promise<void>` |  |  |
| `onsubmitFailed` | `(errors: Record<string, string>) => void` |  |  |
| `onFinishFailed` | `(errors: Record<string, string>) => void` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `footer` | `Snippet` |  |  |
| `children` | `Snippet` |  |  |

#### Component Tokens

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `labelColor` | `--svadmin-form-label-color` | `var(--foreground)` | Form field label text color |
| `labelFontSize` | `--svadmin-form-label-font-size` | `var(--svadmin-text-body)` | Form field label font size |

### FormDependency

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/FormDependency.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `name` | `ProFormFieldName \| readonly ProFormFieldName[]` | yes |  |  | Field name, nested NamePath, or list of NamePaths to observe |
| `values` | `Record<string, unknown>` |  |  |  | Form values dictionary containing monitored field keys; falls back to AutoForm context when omitted. |
| `clearOnChange` | `readonly ProFormFieldName[]` |  |  |  | Field keys to automatically clear when watched dependencies change |
| `loadOptions` | `((watched: Record<string, unknown>, signal: AbortSignal) => Promise<unknown[]>)` |  |  |  | 异步选项加载器：自动处理防抖、AbortSignal 与防竞态 |
| `debounce` | `number` |  |  | `0` | 依赖变更后触发异步加载的防抖间隔（毫秒） |
| `ignoreFormListField` | `boolean` |  |  | `false` | 在 'ProFormList' 行作用域内是否忽略行级局部上下文、直接监听顶层全局表单字段（默认 'false'） |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onClearFields` | `(keys: string[]) => void` |  | Optional handler when clearOnChange triggers outside AutoForm context |
| `onDependencyChange` | `((watched: Record<string, unknown>, previous: Record<string, unknown>) => void)` |  | 监听字段发生变化时回调（不含首次挂载） |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet<[Record<string, unknown>, FormDependencyAsyncState]>` |  | Render snippet invoked with the watched subset of values and optional async state |

### FormDirtyDiffModal

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/FormDirtyDiffModal.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |  |
| `id` | `string` |  |  |  |  |
| `title` | `string` |  |  |  |  |
| `changes` | `readonly FormDirtyFieldChange[]` | yes |  |  |  |
| `locale` | `'zh-CN' \| 'en-US' \| string` |  |  | `'zh-CN'` |  |
| `confirmLoading` | `boolean` |  |  | `false` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onConfirm` | `(() => void \| Promise<void>)` |  |  |
| `onCancel` | `(() => void)` |  |  |
| `onRevertField` | `((field: string, beforeValue: unknown) => void)` |  |  |

### FormItem

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/FormItem.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet<[{ value: unknown; valueProps: Record<string, unknown>; error: string; invalid: boolean; disabled: boolean; size: 'mini' \| 'small' \| 'default' \| 'large'; inputId: string; describedBy: string; setValue: (next: unknown) => void; validate: () => Promise<string>; }]>` |  |  |

### FormList

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/FormList.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `items` | `unknown` |  | $bindable | `undefined` |  |
| `value` | `unknown` |  | $bindable | `undefined` |  |

### FormProvider

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/FormProvider.svelte`

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onFormChange` | `(name: string, info: FormChangeInfo) => void` |  |  |
| `onFormFinish` | `(name: string, info: FormFinishInfo) => void \| Promise<void>` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### FormulaField

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/FormulaField.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `label` | `string` |  |  |  |  |
| `formula` | `string` | yes |  |  |  |
| `scope` | `FormulaScope` |  |  | `{}` |  |
| `precision` | `number` |  |  | `2` |  |
| `prefix` | `string` |  |  | `''` |  |
| `suffix` | `string` |  |  | `''` |  |
| `placeholder` | `string` |  |  | `'0.00'` |  |
| `showFormulaTooltip` | `boolean` |  |  | `true` |  |
| `allowManualOverride` | `boolean` |  |  | `false` |  |
| `manualValue` | `(number \| string)` |  | $bindable | `undefined` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `((computedValue: number \| null, isManual: boolean) => void)` |  |  |

### FreshnessPill

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/DataFreshnessIndicator.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `lastUpdated` | `Date \| string \| number` | yes |  |  | 上次同步时间点 |
| `staleThresholdMs` | `number` |  |  | `60000` | 过期告警阈值（毫秒），默认 60000 (1分钟) |
| `pollInterval` | `PollInterval` |  |  | `30` | 自动轮询周期（秒），0 表示手动刷新 |
| `loading` | `boolean` |  |  | `false` | 是否处于数据同步中 |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onintervalchange` | `((interval: PollInterval) => void)` |  | 切换轮询周期回调 |
| `onsyncnow` | `(() => Promise<void> \| void)` |  | 手动立即同步回调 |

### FullscreenButton

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/FullscreenButton.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `target` | `HTMLElement` |  |  |  |  |
| `title` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `((isFullscreen: boolean) => void)` |  |  |

### FullScreenButton

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/FullscreenButton.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `target` | `HTMLElement` |  |  |  |  |
| `title` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `((isFullscreen: boolean) => void)` |  |  |

### FullscreenDashboardLayout

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/DataScreenContainer.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `width` | `number` |  |  | `1920` |  |
| `height` | `number` |  |  | `1080` |  |
| `title` | `string` |  |  |  |  |
| `subtitle` | `string` |  |  |  |  |
| `showFullscreenButton` | `boolean` |  |  | `true` |  |
| `showTechBorders` | `boolean` |  |  | `true` |  |
| `class` | `string` |  |  | `''` |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `header` | `Snippet` |  |  |
| `children` | `Snippet` |  |  |

### FunnelChart

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/FunnelChart.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onretry` | `() => void` |  |  |
| `onSelect` | `(stage: Stage, index: number) => void` |  |  |

### GanttChart

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/GanttChart.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onselecttask` | `(task: GanttTask) => void` |  |  |
| `onreschedule` | `(params: { task: GanttTask; startDay: number; durationDays: number }) => void` |  |  |
| `onRetry` | `() => void` |  |  |

### GatewayRouteEditor

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/GatewayRouteEditor.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `route` | `GatewayRouteConfig` |  |  | `defaultRoute` |  |
| `title` | `string` |  |  | `'微服务 API 网关路由编排'` |  |
| `subtitle` | `string` |  |  | `'配置端点路径匹配、目标微服务集群分发与金丝雀灰度流量分流'` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onsave` | `(route: GatewayRouteConfig) => void \| Promise<void>` |  |  |
| `ontest` | `(testPath: string) => boolean \| Promise<boolean>` |  |  |
| `ondelete` | `() => void` |  |  |

### GaugeChart

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/GaugeChart.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `value` | `number` | yes |  |  | Current numeric metric value |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onretry` | `(() => void)` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `footer` | `Snippet` |  | Optional bottom actions or extra details slot |

### GeoMapChart

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/GeoMapChart.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onretry` | `(() => void)` |  |  |
| `onRegionClick` | `(region: GeoRegionDatum) => void` |  |  |
| `onSelect` | `(region: GeoRegionDatum) => void` |  |  |

### GeoScatterMap

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/GeoScatterMap.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onretry` | `(() => void)` |  |  |
| `onSelectRegion` | `((region: GeoRegionData) => void)` |  |  |

### GlobalCommandOmnibar

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/OmnibarCommandPalette.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |  |
| `shortcutKey` | `string` |  |  | `'k'` |  |
| `placeholder` | `string` |  |  | `'输入命令、查找页面或搜索实体资源… (⌘K)'` |  |
| `emptyText` | `string` |  |  | `'未找到匹配的命令或资源'` |  |
| `items` | `CommandPaletteItem[]` |  |  | `[ { id: 'nav-dashboard', title: '运营与财务仪表盘', category: 'navigation', categoryLabel: '系统导航', description: '高管大屏与实时多维指标看板', shortcut: 'G D' }, { id: 'nav-users', title: '用户与组织架构管理', category: 'navigation', categoryLabel: '系统导航', description: '多租户员工、部门与岗位授权', shortcut: 'G U' }, { id: 'nav-audit', title: '安全审计与合规追溯', category: 'navigation', categoryLabel: '系统导航', description: '数据变更前/后对比与高危命令日志', shortcut: 'G A' }, { id: 'act-new-order', title: '新建采购审批流', category: 'actions', categoryLabel: '快捷操作', description: '发起大额资金划转与双人复核工单', shortcut: '⌘ N', badge: '审批' }, { id: 'act-export', title: '导出全量报表数据', category: 'actions', categoryLabel: '快捷操作', description: '按脱敏合规格式生成 CSV / XLSX', shortcut: '⌘ E' }, { id: 'res-order-88', title: '订单 #ORD-2026-9882 (未结算)', category: 'resources', categoryLabel: '业务实体', description: '金额 ¥48,200 · 客户: 华东智能电网', badge: '进行中' }, { id: 'res-cust-12', title: '客户: 智汇能源物联科技有限公司', category: 'resources', categoryLabel: '业务实体', description: '战略级签约企业 · 租户代码: CUST-ZH01' }, { id: 'ai-explain', title: 'AI 智能规则解读', category: 'ai', categoryLabel: '智能助手', description: '将当前复杂 SQL 或筛选表达式解释为白话', badge: 'AI' }, ]` |  |
| `recentItemIds` | `string[]` |  |  |  |  |
| `enableAiSuggestions` | `boolean` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onSelect` | `((item: CommandPaletteItem) => void)` |  |  |
| `onClose` | `(() => void)` |  |  |

### GlobalNoticeDrawer

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/NotificationDrawer.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |  |
| `items` | `NotificationItem[]` |  | $bindable | `[]` |  |
| `dndEnabled` | `boolean` |  | $bindable | `false` |  |
| `hasMore` | `boolean` |  |  | `false` |  |
| `loadingMore` | `boolean` |  |  | `false` |  |
| `loadMore` | `() => void \| Promise<void>` |  |  |  |  |
| `loadMoreText` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onClose` | `() => void \| Promise<void>` |  |  |
| `onItemClick` | `(item: NotificationItem) => void \| Promise<void>` |  |  |
| `onMarkAllRead` | `() => void \| Promise<void>` |  |  |
| `onClearRead` | `() => void \| Promise<void>` |  |  |
| `onToggleDnd` | `(enabled: boolean) => void \| Promise<void>` |  |  |
| `onAction` | `(actionId: string, item: NotificationItem) => void \| Promise<void>` |  |  |
| `onError` | `(error: unknown) => void` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `customItem` | `Snippet<[{ item: NotificationItem; index: number }]>` |  |  |

### GlobalShortcuts

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/GlobalShortcuts.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |  |
| `shortcuts` | `ShortcutItem[]` |  |  | `[]` |  |
| `enableBuiltins` | `boolean` |  |  | `true` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onAction` | `(shortcutId: string) => void` |  |  |

### GraphChart

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/GraphChart.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `data` | `GraphData` | yes |  |  |  |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onretry` | `() => void` |  |  |
| `onselect` | `(node: GraphNode) => void` |  |  |
| `onSelect` | `(node: GraphNode) => void` |  |  |

### GrayReleaseManager

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/FeatureFlagStudio.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `flags` | `FeatureFlag[]` |  |  | `[]` |  |
| `registry` | `FeatureFlagRegistry` |  |  | `createFeatureFlagRegistry()` |  |
| `class` | `string` |  |  | `''` |  |
| `showSimulator` | `boolean` |  |  | `true` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onChange` | `(flag: FeatureFlag) => void` |  |  |
| `onKillSwitchTriggered` | `(flag: FeatureFlag) => void` |  |  |

### Grid

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Grid.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### GridCell

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/GridCell.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `span` | `ResponsiveGridNumber` |  |  | `1` |  |
| `rowSpan` | `number` |  |  | `1` |  |
| `offset` | `ResponsiveGridNumber` |  |  | `0` |  |
| `suffix` | `boolean` |  |  | `false` |  |
| `class` | `string` |  |  | `''` |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### GridItem

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/GridCell.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `span` | `ResponsiveGridNumber` |  |  | `1` |  |
| `rowSpan` | `number` |  |  | `1` |  |
| `offset` | `ResponsiveGridNumber` |  |  | `0` |  |
| `suffix` | `boolean` |  |  | `false` |  |
| `class` | `string` |  |  | `''` |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### GroupedTable

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/GroupedTable.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `columns` | `TableColumn<T>[]` | yes |  |  |  |
| `rows` | `T[]` | yes |  |  |  |
| `rowKey` | `(row: T, index: number) => string \| number` |  |  |  |  |
| `caption` | `string` |  |  |  |  |
| `emptyText` | `string` |  |  |  |  |
| `striped` | `boolean` |  |  | `false` |  |
| `bordered` | `boolean` |  |  | `false` |  |
| `stickyHeader` | `boolean` |  |  | `false` |  |
| `class` | `string` |  |  |  |  |

### GroupFormTemplate

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/templates/GroupFormTemplate.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` | yes |  |  |  |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onsubmit` | `(values: Record<string, unknown>) => void \| Promise<void>` |  |  |
| `oncancel` | `() => void` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |
| `form` | `Snippet` |  |  |
| `summary` | `Snippet` |  |  |
| `footer` | `Snippet` |  |  |

### HandoverChecklistDrawer

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/EmployeeOffboardingAuditor.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `employee` | `OffboardingEmployee` | yes |  |  |  |
| `items` | `OffboardingItem[]` |  |  | `[]` |  |
| `signoffStatus` | `SignoffStatus` |  |  | `{ hrApproved: false, managerApproved: false, itApproved: false, financeApproved: false, }` |  |
| `canSignoff` | `boolean` |  |  | `true` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onItemStatusChange` | `(item: OffboardingItem, newStatus: OffboardingItemStatus, reason?: string) => void` |  |  |
| `onSignoff` | `(role: 'hr' \| 'manager' \| 'it' \| 'finance') => void` |  |  |
| `onExportAuditReport` | `() => void` |  |  |

### Header

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Header.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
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

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `headerContentRender` | `Snippet` |  |  |
| `topNavigation` | `Snippet` |  |  |
| `children` | `Snippet` |  |  |
| `rightActions` | `Snippet` |  |  |
| `actionsRender` | `Snippet` |  |  |
| `rightContentRender` | `Snippet` |  |  |

### HeatmapChart

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/HeatmapChart.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onretry` | `() => void` |  |  |
| `onSelect` | `(cell: Cell) => void` |  |  |

### HighlightText

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/HighlightText.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `text` | `string` | yes |  |  |  |
| `query` | `string \| readonly string[]` |  |  |  | One term or a list of terms to highlight. |
| `keyword` | `string \| readonly string[]` |  |  |  | Keyword alias for query |
| `keywords` | `string \| readonly string[]` |  |  |  | Keywords alias for query |
| `caseSensitive` | `boolean` |  |  | `false` |  |
| `wholeWord` | `boolean` |  |  | `false` |  |
| `class` | `string` |  |  | `''` |  |
| `highlightClass` | `string` |  |  | `''` | Overrides the '<mark>' styling without leaving the semantic token system. |
| `highlightClassName` | `string` |  |  | `''` | Alias for highlightClass |

### HistogramChart

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/HistogramChart.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onretry` | `() => void` |  |  |

### HmacSignatureCalculator

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/HmacSignatureCalculator.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `defaultSecret` | `string` |  |  | `'whsec_test_secret_key_8848'` |  |
| `defaultBody` | `string` |  |  | `'{"event":"order.paid","amount":100}'` |  |
| `algorithm` | `HmacAlgorithm` |  |  | `'SHA-256'` |  |
| `class` | `string` |  |  | `''` |  |

### HotkeysGuideModal

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/HotkeysHelpModal.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |  |
| `hotkeys` | `HotkeysHelpEntry[]` |  |  | `[ { id: '1', name: '打开全局命令栏', keys: ['Meta', 'K'], category: '全局导航', description: '快速搜索系统资源与功能' }, { id: '2', name: '唤醒快捷键指引', keys: ['?'], category: '全局导航', description: '查看系统所有快捷键' }, { id: '3', name: '返回上一级 / 关闭', keys: ['Escape'], category: '全局导航', description: '关闭弹窗或取消当前焦点' }, { id: '4', name: '刷新表格数据', keys: ['Meta', 'R'], category: '表格与视图', description: '重新加载当前视图记录' }, { id: '5', name: '批量选中所有行', keys: ['Meta', 'A'], category: '表格与视图', description: '全选表格当前页数据' }, { id: '6', name: '保存表单 / 提交', keys: ['Meta', 'S'], category: '表单与编辑', description: '保存当前正在编辑的记录' }, { id: '7', name: '撤销编辑', keys: ['Meta', 'Z'], category: '表单与编辑', description: '恢复至上一步状态' }, { id: '8', name: '重做编辑', keys: ['Meta', 'Shift', 'Z'], category: '表单与编辑', description: '重做已被撤销的操作' }, ]` |  |
| `title` | `string` |  |  | `'快捷键指引 (Keyboard Shortcuts)'` |  |
| `description` | `string` |  |  | `'使用键盘快捷键可以极大提升日常操作与数据录入效能'` |  |
| `enableGlobalTrigger` | `boolean` |  |  | `true` |  |
| `platform` | `'auto' \| 'mac' \| 'windows'` |  |  | `'auto'` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onOpenChange` | `(open: boolean) => void` |  |  |

### HotkeysHelpModal

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/HotkeysHelpModal.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |  |
| `hotkeys` | `HotkeysHelpEntry[]` |  |  | `[ { id: '1', name: '打开全局命令栏', keys: ['Meta', 'K'], category: '全局导航', description: '快速搜索系统资源与功能' }, { id: '2', name: '唤醒快捷键指引', keys: ['?'], category: '全局导航', description: '查看系统所有快捷键' }, { id: '3', name: '返回上一级 / 关闭', keys: ['Escape'], category: '全局导航', description: '关闭弹窗或取消当前焦点' }, { id: '4', name: '刷新表格数据', keys: ['Meta', 'R'], category: '表格与视图', description: '重新加载当前视图记录' }, { id: '5', name: '批量选中所有行', keys: ['Meta', 'A'], category: '表格与视图', description: '全选表格当前页数据' }, { id: '6', name: '保存表单 / 提交', keys: ['Meta', 'S'], category: '表单与编辑', description: '保存当前正在编辑的记录' }, { id: '7', name: '撤销编辑', keys: ['Meta', 'Z'], category: '表单与编辑', description: '恢复至上一步状态' }, { id: '8', name: '重做编辑', keys: ['Meta', 'Shift', 'Z'], category: '表单与编辑', description: '重做已被撤销的操作' }, ]` |  |
| `title` | `string` |  |  | `'快捷键指引 (Keyboard Shortcuts)'` |  |
| `description` | `string` |  |  | `'使用键盘快捷键可以极大提升日常操作与数据录入效能'` |  |
| `enableGlobalTrigger` | `boolean` |  |  | `true` |  |
| `platform` | `'auto' \| 'mac' \| 'windows'` |  |  | `'auto'` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onOpenChange` | `(open: boolean) => void` |  |  |

### HttpQuickRunner

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/ApiPlayground.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `defaultMethod` | `HttpMethod` |  |  | `'GET'` |  |
| `defaultUrl` | `string` |  |  | `'/api/v1/users?limit=10'` |  |
| `defaultHeaders` | `Record<string, string>` |  |  | `{ 'Content-Type': 'application/json', Authorization: 'Bearer sk_live_demo' }` |  |
| `defaultBody` | `string` |  |  | `''` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onrequest` | `((req: { method: HttpMethod; url: string; headers: Record<string, string>; body?: string; }) => Promise<ApiResponse> \| ApiResponse)` |  |  |

### I18nLanguagePackEditor

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/I18nLanguagePackEditor.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `targetLocale` | `string` |  |  | `'zh-CN'` |  |
| `initialEntries` | `I18nEntry[]` |  |  | `[ { key: 'common.save', namespace: 'common', defaultValue: 'Save', currentValue: '保存' }, { key: 'common.cancel', namespace: 'common', defaultValue: 'Cancel', currentValue: '取消' }, { key: 'common.delete', namespace: 'common', defaultValue: 'Delete', currentValue: '删除' }, { key: 'table.actions', namespace: 'table', defaultValue: 'Actions', currentValue: '操作' }, { key: 'table.filter', namespace: 'table', defaultValue: 'Filter', currentValue: '筛选' }, { key: 'auth.login', namespace: 'auth', defaultValue: 'Sign in', currentValue: '登录系统' }, ]` |  |
| `title` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onSavePatch` | `((locale: string, patch: Record<string, string>) => void)` |  |  |

### I18nStudio

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/I18nStudio.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `dictionaries` | `Record<string, Record<string, string>>` |  |  | `{}` | Map of locale to translation dictionary records |
| `sourceLocale` | `string` |  |  | `'zh-CN'` | Active source locale for reference (default: 'zh-CN') |
| `targetLocale` | `string` |  |  | `'en-US'` | Active target locale being translated (default: 'en-US') |
| `locales` | `string[]` |  |  | `['zh-CN', 'en-US', 'ja-JP', 'fr-FR']` | Supported locales list |
| `allowLiveApply` | `boolean` |  |  | `true` | Whether to allow hot-reloading translations directly into current runtime memory |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onSave` | `(dictionaries: Record<string, Record<string, string>>) => void \| Promise<void>` |  | Callback when user saves all translation modifications |
| `onApplyLive` | `(locale: string, dict: Record<string, string>) => void` |  | Callback when user live-applies translations |
| `onExport` | `(locale: string, dict: Record<string, string>) => void` |  | Callback when user exports dictionary |
| `onImport` | `(locale: string, dict: Record<string, string>) => void` |  | Callback when user imports dictionary |

### Icon

'<Icon name>' renders, in order: a registered component, a sprite symbol, or a remote SVG. Sprite output is server-rendered '<svg><use>', so SSR and CSP behave like any other inline SVG (no runtime style injection).

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Icon.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `name` | `string` | yes |  |  |  |
| `size` | `number \| string` |  |  | `16` |  |
| `label` | `string` |  |  |  | Accessible name; omit for decorative icons. |
| `class` | `string` |  |  |  |  |

### IconApprove

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/icons/IconApprove.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `size` | `number \| string` |  |  | `16` | Icon width and height in px or string |
| `color` | `string` |  |  | `'currentColor'` | Fill or stroke color |
| `strokeWidth` | `number` |  |  | `2` | Stroke width in px |
| `spin` | `boolean` |  |  | `false` | Whether the icon has continuous rotation |
| `class` | `string` |  |  | `''` | Additional CSS class names |
| `style` | `string` |  |  | `''` | Inline style string |

### IconAudit

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/icons/IconAudit.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `size` | `number \| string` |  |  | `16` | Icon width and height in px or string |
| `color` | `string` |  |  | `'currentColor'` | Fill or stroke color |
| `strokeWidth` | `number` |  |  | `2` | Stroke width in px |
| `spin` | `boolean` |  |  | `false` | Whether the icon has continuous rotation |
| `class` | `string` |  |  | `''` | Additional CSS class names |
| `style` | `string` |  |  | `''` | Inline style string |

### IconBilling

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/icons/IconBilling.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `size` | `number \| string` |  |  | `16` | Icon width and height in px or string |
| `color` | `string` |  |  | `'currentColor'` | Fill or stroke color |
| `strokeWidth` | `number` |  |  | `2` | Stroke width in px |
| `spin` | `boolean` |  |  | `false` | Whether the icon has continuous rotation |
| `class` | `string` |  |  | `''` | Additional CSS class names |
| `style` | `string` |  |  | `''` | Inline style string |

### IconCluster

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/icons/IconCluster.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `size` | `number \| string` |  |  | `16` | Icon width and height in px or string |
| `color` | `string` |  |  | `'currentColor'` | Fill or stroke color |
| `strokeWidth` | `number` |  |  | `2` | Stroke width in px |
| `spin` | `boolean` |  |  | `false` | Whether the icon has continuous rotation |
| `class` | `string` |  |  | `''` | Additional CSS class names |
| `style` | `string` |  |  | `''` | Inline style string |

### IconMonitor

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/icons/IconMonitor.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `size` | `number \| string` |  |  | `16` | Icon width and height in px or string |
| `color` | `string` |  |  | `'currentColor'` | Fill or stroke color |
| `strokeWidth` | `number` |  |  | `2` | Stroke width in px |
| `spin` | `boolean` |  |  | `false` | Whether the icon has continuous rotation |
| `class` | `string` |  |  | `''` | Additional CSS class names |
| `style` | `string` |  |  | `''` | Inline style string |

### IconReject

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/icons/IconReject.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `size` | `number \| string` |  |  | `16` | Icon width and height in px or string |
| `color` | `string` |  |  | `'currentColor'` | Fill or stroke color |
| `strokeWidth` | `number` |  |  | `2` | Stroke width in px |
| `spin` | `boolean` |  |  | `false` | Whether the icon has continuous rotation |
| `class` | `string` |  |  | `''` | Additional CSS class names |
| `style` | `string` |  |  | `''` | Inline style string |

### IconSeal

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/icons/IconSeal.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `size` | `number \| string` |  |  | `16` | Icon width and height in px or string |
| `color` | `string` |  |  | `'currentColor'` | Fill or stroke color |
| `strokeWidth` | `number` |  |  | `2` | Stroke width in px |
| `spin` | `boolean` |  |  | `false` | Whether the icon has continuous rotation |
| `class` | `string` |  |  | `''` | Additional CSS class names |
| `style` | `string` |  |  | `''` | Inline style string |

### IconSecurity

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/icons/IconSecurity.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `size` | `number \| string` |  |  | `16` | Icon width and height in px or string |
| `color` | `string` |  |  | `'currentColor'` | Fill or stroke color |
| `strokeWidth` | `number` |  |  | `2` | Stroke width in px |
| `spin` | `boolean` |  |  | `false` | Whether the icon has continuous rotation |
| `class` | `string` |  |  | `''` | Additional CSS class names |
| `style` | `string` |  |  | `''` | Inline style string |

### IconTenant

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/icons/IconTenant.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `size` | `number \| string` |  |  | `16` | Icon width and height in px or string |
| `color` | `string` |  |  | `'currentColor'` | Fill or stroke color |
| `strokeWidth` | `number` |  |  | `2` | Stroke width in px |
| `spin` | `boolean` |  |  | `false` | Whether the icon has continuous rotation |
| `class` | `string` |  |  | `''` | Additional CSS class names |
| `style` | `string` |  |  | `''` | Inline style string |

### IconWorkflow

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/icons/IconWorkflow.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `size` | `number \| string` |  |  | `16` | Icon width and height in px or string |
| `color` | `string` |  |  | `'currentColor'` | Fill or stroke color |
| `strokeWidth` | `number` |  |  | `2` | Stroke width in px |
| `spin` | `boolean` |  |  | `false` | Whether the icon has continuous rotation |
| `class` | `string` |  |  | `''` | Additional CSS class names |
| `style` | `string` |  |  | `''` | Inline style string |

### IdentityProviderManager

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/SsoConnectionStudio.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `connections` | `SsoConnection[]` |  |  | `[]` |  |
| `class` | `string` |  |  | `''` |  |
| `spEntityId` | `string` |  |  | `'https://auth.svadmin.internal/saml/metadata'` |  |
| `spAcsUrl` | `string` |  |  | `'https://auth.svadmin.internal/saml/acs'` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onSave` | `(conn: SsoConnection) => void` |  |  |
| `onDelete` | `(id: string) => void` |  |  |
| `onTest` | `(conn: SsoConnection) => Promise<{ success: boolean; message: string }>` |  |  |

### Image

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Image.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onclick` | `(event: MouseEvent) => void` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |
| `error` | `Snippet` |  |  |
| `children` | `Snippet` |  |  |

### ImageCropper

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ImageCropper.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `imageUrl` | `string` | yes |  |  |  |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `oncrop` | `(croppedDataUrl: string) => void` |  |  |
| `oncancel` | `() => void` |  |  |

### ImageField

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/fields/ImageField.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `value` | `string \| null` | yes |  |  |  |
| `alt` | `string` |  |  | `''` |  |
| `title` | `string` |  |  |  |  |
| `width` | `number` |  |  | `80` |  |
| `height` | `number` |  |  | `80` |  |
| `previewable` | `boolean` |  |  | `true` |  |
| `emptyLabel` | `string` |  |  | `'No image'` |  |
| `class` | `string` |  |  | `''` |  |

### ImagePreview

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ImagePreview.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `src` | `string` | yes |  |  |  |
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

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |

### ImagePreviewGroup

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ImagePreviewGroup.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `images` | `PreviewImage[]` |  |  | `[]` |  |
| `open` | `boolean` |  | $bindable | `false` |  |
| `current` | `number` |  |  |  |  |
| `scales` | `number[]` |  |  |  |  |
| `maskClosable` | `boolean` |  |  |  |  |
| `closable` | `boolean` |  |  |  |  |
| `actionsLayout` | `string[]` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onChange` | `((current: number, prevCurrent: number) => void)` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `actions` | `Snippet<[{ index: number; total: number }]>` |  |  |
| `children` | `Snippet` |  |  |

### ImportButton

- Package: `@svadmin/ui/pro` · Source: `packages/ui/src/components/buttons/ImportButton.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `resource` | `string` | yes |  |  |  |
| `label` | `string` |  |  |  |  |
| `hideText` | `boolean` |  |  | `false` |  |
| `mapData` | `(row: Record<string, unknown>) => unknown` |  |  |  |  |
| `accessControl` | `ButtonAccessControl` |  |  | `{ enabled: true, hideIfUnauthorized: true }` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onFinish` | `(result: ImportResult<ContractSchemas>) => void \| Promise<void>` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### ImportDataValidator

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/ImportPreviewValidator.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `columns` | `Array<{ key: string; label: string }>` |  |  | `[]` | 预览列定义 |
| `rows` | `Array<Record<string, unknown>>` |  |  | `[]` | 解析出的各行数据数组 |
| `errors` | `RowValidationError[]` |  |  | `[]` | 校验错误列表 |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onrowchange` | `((rowIndex: number, field: string, newValue: string) => void)` |  | 行内修改单元格回调 |
| `onremoverow` | `((rowIndex: number) => void)` |  | 删除某行回调 |
| `onsubmit` | `((validRows: Array<Record<string, unknown>>) => Promise<void> \| void)` |  | 提交导入回调 |

### ImportDropzone

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/ImportDropzone.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `accept` | `string` |  |  | `'.csv,.xlsx'` |  |
| `multiple` | `boolean` |  |  | `false` |  |
| `loading` | `boolean` |  |  | `false` |  |
| `status` | `string` |  |  | `''` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onimport` | `(files: FileList \| null) => void` |  |  |

### ImportMembersPage

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/account/ImportMembersPage.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `resourceName` | `string` |  |  | `'users'` |  |

### ImportPreviewValidator

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/ImportPreviewValidator.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `columns` | `Array<{ key: string; label: string }>` |  |  | `[]` | 预览列定义 |
| `rows` | `Array<Record<string, unknown>>` |  |  | `[]` | 解析出的各行数据数组 |
| `errors` | `RowValidationError[]` |  |  | `[]` | 校验错误列表 |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onrowchange` | `((rowIndex: number, field: string, newValue: string) => void)` |  | 行内修改单元格回调 |
| `onremoverow` | `((rowIndex: number) => void)` |  | 删除某行回调 |
| `onsubmit` | `((validRows: Array<Record<string, unknown>>) => Promise<void> \| void)` |  | 提交导入回调 |

### ImportWizard

Core 的 HttpError.message 只用于诊断；界面仅按安全 code 选择本地化文案。

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ImportWizard.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `resourceName` | `string` | yes |  |  |  |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onTaskSubmitted` | `(taskId: string) => void` |  |  |
| `onSuccess` | `(result: { succeeded: number; failed: number }) => void` |  |  |
| `onPreview` | `(result: ImportPreviewResult) => void` |  | 预览结果回调；接收隔离的只读快照，失败原因与失败报告一样只含安全通用文本。 |

### IncidentWarRoomDrawer

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/IncidentWarRoomDrawer.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |  |
| `incidentId` | `string` |  |  | `'INC-2026-902'` |  |
| `title` | `string` |  |  | `'生产主数据库连接池耗尽告警'` |  |
| `severity` | `IncidentSeverity` |  |  | `'P0'` |  |
| `impactUsers` | `number` |  |  | `18400` |  |
| `startedAt` | `string` |  |  | `'10分钟前'` |  |
| `timeline` | `IncidentTimelineEvent[]` |  |  | `[ { id: '1', timestamp: '14:20', author: 'Prometheus AlertManager', stage: 'alert', note: '检测到 DB 连接数达到 98% 告警阈值' }, { id: '2', timestamp: '14:24', author: '值班架构师 (Ada)', stage: 'triage', note: '确认慢查询导致连接无法释放，准备开启网关降级' }, { id: '3', timestamp: '14:28', author: '运维工程师 (Lin)', stage: 'mitigated', note: '已执行只读从库流量分流，主库连接数回落至 42%' }, ]` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onAddNote` | `((note: string) => void)` |  |  |
| `onTriggerMitigation` | `((actionName: string) => void)` |  |  |
| `onResolveIncident` | `((id: string) => void)` |  |  |

### InfiniteList

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/InfiniteList.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `resource` | `string` | yes |  |  |  |
| `pageSize` | `number` |  |  | `20` |  |
| `sorters` | `Sort[]` |  |  |  |  |
| `filters` | `Filter[]` |  |  |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet<[{ item: BaseRecord & { id: string \| number }; index: number }]>` | yes | Render each item |
| `empty` | `Snippet` |  | Custom empty state |
| `loadingSkeleton` | `Snippet` |  | Custom loading skeleton |

### InlineEdit

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/InlineEdit.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `resourceName` | `string` | yes |  |  |  |
| `recordId` | `string \| number` | yes |  |  |  |
| `field` | `FieldDefinition` | yes |  |  |  |
| `value` | `unknown` | yes |  |  |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onSave` | `(newValue: unknown) => void` |  | Callback after successful save |

### InputGroup

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/InputGroup.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `addBefore` | `string \| Snippet` |  |  |  | Leading addon rendered before the control (design-system 'addBefore' slot). |
| `addAfter` | `string \| Snippet` |  |  |  | Trailing addon rendered after the control (design-system 'addAfter' slot). |
| `size` | `'mini' \| 'small' \| 'default' \| 'large' \| 'compact'` |  |  | `'default'` |  |
| `compact` | `boolean` |  |  | `false` |  |
| `invalid` | `boolean` |  |  | `false` |  |
| `disabled` | `boolean` |  |  | `false` |  |
| `class` | `string` |  |  | `''` |  |
| `label` | `string` |  |  |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` | yes |  |

### InputNumber

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/NumberInput.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onstringchange` | `((value: string \| null) => void)` |  |  |
| `onchange` | `((value: number \| null) => void)` |  |  |

### InputPair

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/InputPair.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `((values: InputPairValue) => void)` |  |  |
| `onChange` | `((values: InputPairValue) => void)` |  |  |
| `onclear` | `(() => void)` |  |  |
| `onfocus` | `((event: FocusEvent, index: 0 \| 1) => void)` |  |  |
| `onblur` | `((event: FocusEvent, index: 0 \| 1) => void)` |  |  |

### InputPassword

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/InputPassword.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `id` | `string` |  |  | `'svadmin-input-password-${uid}'` |  |
| `visibility` | `boolean` |  | $bindable | `undefined` |  |
| `defaultValue` | `unknown` |  |  | `''` |  |
| `value` | `unknown` |  | $bindable | `untrack(() => defaultValue)` |  |

### InputSearch

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/InputSearch.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onsearch` | `((value: string) => void)` |  |  |
| `onchange` | `(value: string) => void` |  |  |
| `oninput` | `(event: Event) => void` |  |  |

### InputTag

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/TagsInput.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `value` | `string[]` |  | $bindable |  |  |
| `defaultValue` | `string[]` |  |  | `[]` |  |
| `name` | `string` |  |  |  |  |
| `placeholder` | `string` |  |  |  |  |
| `separator` | `string` |  |  | `','` |  |
| `tokenSeparators` | `string[]` |  |  |  |  |
| `splitOnPaste` | `boolean \| RegExp \| string[]` |  |  | `true` |  |
| `dragToSort` | `boolean` |  |  | `false` |  |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `((value: string[], meta: TagsInputChangeMeta) => void)` |  |  |
| `onChange` | `((value: string[], meta: TagsInputChangeMeta) => void)` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `renderTag` | `Snippet<[{ value: string; index: number; closable: boolean; onClose: () => void }]>` |  |  |

### InputTextArea

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/InputTextArea.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `ref` | `unknown` |  | $bindable | `null` |  |
| `value` | `unknown` |  | $bindable |  |  |

### IntegrationCard

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/IntegrationCard.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `integration` | `IntegrationSummary` | yes |  |  |  |
| `actionLabel` | `string` |  |  |  |  |
| `disabled` | `boolean` |  |  | `false` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onconnect` | `() => void` |  |  |

### IntegrationsSettings

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/IntegrationsSettings.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `headingLevel` | `'h1' \| 'h2'` |  |  | `'h1'` |  |
| `integrations` | `Integration[]` |  |  |  |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onConnectionChange` | `(id: string, connected: boolean) => void \| Promise<void>` |  |  |

### InvoiceDetailDrawer

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/BillingInvoiceDrawer.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  |  | `false` |  |
| `invoice` | `InvoiceData \| null` | yes |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onclose` | `(() => void)` |  |  |
| `onrequestinvoice` | `(() => void)` |  |  |
| `ondownload` | `((url: string) => void)` |  |  |

### IpAccessControlDrawer

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/IpWhitelistDrawer.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `rules` | `IpAccessRule[]` |  | $bindable | `[]` |  |
| `mode` | `IpAccessMode` |  | $bindable | `'WHITELIST'` |  |
| `currentClientIp` | `string` |  |  | `''` |  |
| `resolveClientIp` | `() => Promise<string>` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |
| `open` | `boolean` |  | $bindable | `false` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onChange` | `(rules: IpAccessRule[]) => void \| Promise<void>` |  |  |
| `onAddMyIp` | `(ip: string) => void \| Promise<void>` |  |  |
| `onClose` | `() => void` |  |  |
| `onModeChange` | `(mode: IpAccessMode) => void \| Promise<void>` |  |  |

### IpAccessRuleEditor

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/IpAccessRuleEditor.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `rules` | `IpAccessRule[]` |  | $bindable | `[]` |  |
| `mode` | `IpAccessMode` |  |  | `'WHITELIST'` |  |
| `currentClientIp` | `string` |  |  | `''` |  |
| `resolveClientIp` | `() => Promise<string>` |  |  |  |  |
| `busy` | `boolean` |  | $bindable | `false` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onChange` | `(rules: IpAccessRule[]) => void \| Promise<void>` |  |  |
| `onAddMyIp` | `(ip: string) => void \| Promise<void>` |  |  |

### IpWhitelistDrawer

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/IpWhitelistDrawer.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `rules` | `IpAccessRule[]` |  | $bindable | `[]` |  |
| `mode` | `IpAccessMode` |  | $bindable | `'WHITELIST'` |  |
| `currentClientIp` | `string` |  |  | `''` |  |
| `resolveClientIp` | `() => Promise<string>` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |
| `open` | `boolean` |  | $bindable | `false` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onChange` | `(rules: IpAccessRule[]) => void \| Promise<void>` |  |  |
| `onAddMyIp` | `(ip: string) => void \| Promise<void>` |  |  |
| `onClose` | `() => void` |  |  |
| `onModeChange` | `(mode: IpAccessMode) => void \| Promise<void>` |  |  |

### ItemList

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ItemList.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onMetaAction` | `((action: { key: string; label: string }, item: ListItem) => void)` |  |  |
| `onReachBottom` | `() => void` |  |  |
| `onSelectionChange` | `(keys: string[]) => void` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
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

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/fields/JsonField.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `value` | `unknown` | yes |  |  |  |

### JsonSchemaForm

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/JsonSchemaForm.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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
| `syncToUrl` | `boolean` |  |  | `false` |  |
| `syncToUrlAsImportant` | `boolean` |  |  | `false` |  |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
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

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `stepsRender` | `Snippet<[{ steps: SchemaStepRenderItem[]; current: number; goto: (index: number) => void }]>` |  |  |
| `trigger` | `Snippet<[{ open: () => void }]>` |  |  |

### JsonViewer

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/JsonViewer.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `data` | `unknown` | yes |  |  | 待解析展示的数据，可为对象、数组或合法的 JSON 字符串 |
| `initialDepth` | `number` |  |  | `2` | 初始展开深度，默认 2 |
| `copyable` | `boolean` |  |  | `true` | 是否显示一键复制完整 JSON 按钮，默认 true |
| `searchable` | `boolean` |  |  | `true` | 是否显示关键词搜索过滤栏，默认 true |
| `size` | `'sm' \| 'md'` |  |  | `'sm'` | 字体大小：'sm' \| 'md'，默认 'sm' |
| `maxHeight` | `string` |  |  | `'max-h-[32rem]'` | 自定义最大高度类名，如 'max-h-96' |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onCopyPath` | `((path: string, value: unknown) => void)` |  | 复制指定属性路径时的回调 |

### KanbanBoard

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/KanbanBoard.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `oncardmove` | `((cardId: string, targetColumnId: string, targetIndex: number) => KanbanCard \| Promise<KanbanCard>)` |  |  |
| `oncardmoveerror` | `((error: unknown) => void)` |  |  |
| `oncardclick` | `(card: KanbanCard) => void` |  |  |
| `oncardadd` | `(columnId: string, title: string) => KanbanCard \| Promise<KanbanCard>` |  |  |
| `onRetry` | `() => void` |  |  |

### KeyboardShortcuts

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/KeyboardShortcuts.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |  |

### KeyboardShortcutsModal

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/KeyboardShortcutsModal.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |  |
| `shortcuts` | `KeyboardShortcutEntry[]` |  |  | `[]` |  |
| `includeBuiltins` | `boolean` |  |  | `true` |  |
| `includeRegistered` | `boolean` |  |  | `true` |  |
| `enableGlobalTrigger` | `boolean` |  |  | `true` |  |
| `title` | `string` |  |  |  |  |
| `subtitle` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onAction` | `((shortcutId: string) => void)` |  |  |

### KpiCard

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/KpiCard.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` | yes |  |  | KPI 标题 / 指标名称，如 "季度总营收"、"API 响应成功率" |
| `value` | `number \| string` | yes |  |  | 主指标数值，如 1284500 或 "99.98%" |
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

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `extra` | `Snippet` |  | 自定义卡片右上角操作区或底部插槽 |
| `children` | `Snippet` |  |  |

### Layout

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Layout.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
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

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` | yes |  |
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

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/LayoutContent.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `class` | `string` |  |  | `''` |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### LayoutFooter

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/LayoutFooter.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `class` | `string` |  |  | `''` |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### LayoutHeader

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/LayoutHeader.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `class` | `string` |  |  | `''` |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### LayoutKeepAliveViewport

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/LayoutKeepAliveViewport.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `id` | `string` |  |  | `'svadmin-main-content'` |  |
| `keepAlive` | `boolean` |  |  | `false` |  |
| `unfixedLayout` | `boolean` |  |  | `false` |  |
| `flushHeader` | `boolean` |  |  | `false` |  |
| `activePath` | `string` | yes |  |  |  |
| `activePaths` | `readonly string[]` |  |  |  |  |
| `refreshEpochs` | `Readonly<Record<string, number>>` |  |  | `{}` |  |
| `maxCached` | `number` |  |  | `12` |  |
| `pageTransition` | `boolean` |  |  | `true` |  |
| `pageTransitionPreset` | `PageTransitionPreset` |  |  | `'slide'` |  |
| `tabStateAdapter` | `WorkspaceTabStateAdapter` |  |  |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `renderRoute` | `Snippet<[string]>` |  |  |
| `children` | `Snippet` | yes |  |

### LayoutSider

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/LayoutSider.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onCollapse` | `(collapsed: boolean) => void` |  |  |
| `onBreakpoint` | `(broken: boolean) => void` |  |  |
| `onWidthChange` | `(nextWidth: number) => void` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `trigger` | `Snippet<[{ collapsed: boolean }]>` |  |  |
| `children` | `Snippet` |  |  |

### LayoutTabBar

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/LayoutTabBar.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `currentPath` | `string` | yes |  |  |  |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onAdapterReady` | `((adapter: WorkspaceTabStateAdapter) => void)` |  |  |
| `onrefresh` | `((path: string) => void)` |  |  |
| `onclose` | `((closedPaths: string[]) => void)` |  |  |
| `onTabsChange` | `((paths: string[], keepAlivePaths?: string[]) => void)` |  |  |
| `onToggleMaximize` | `(() => void)` |  |  |

### LegalClauseComparator

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/ContractClauseDiffViewer.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `originalVersionLabel` | `string` |  |  | `'基线条款 (v1.0)'` | 原始版本标识，如 "v1.0 (基线版本)" |
| `proposedVersionLabel` | `string` |  |  | `'修订条款 (v2.0)'` | 修订版本标识，如 "v2.0 (法务修订版)" |
| `clauses` | `ContractClause[]` |  |  | `[]` | 条款列表 |
| `viewMode` | `'split' \| 'unified'` |  | $bindable | `'split'` | 对比视图模式：'split' (双侧对比) \| 'unified' (单侧合并) |
| `filter` | `'all' \| 'changed' \| 'high_risk'` |  | $bindable | `'all'` | 过滤模式：'all' \| 'changed' \| 'high_risk' |
| `selectedClauseId` | `string` |  | $bindable | `''` | 当前高亮选中的条款 ID |
| `readonly` | `boolean` |  |  | `false` | 只读模式 |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onDecisionChange` | `(clauseId: string, decision: ClauseDecisionStatus) => void` |  | 决策变更回调 |
| `onBatchDecision` | `(decision: ClauseDecisionStatus) => void` |  | 批量决策回调 |
| `onAddAnnotation` | `(clauseId: string, content: string) => void` |  | 新增批注回调 |
| `onSelectClause` | `(clauseId: string) => void` |  | 选中条款变更回调 |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  | 自定义头部操作区插槽 |

### LightFilter

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/LightFilter.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `(values: Record<string, unknown>) => void` |  | Callback when filter values change |
| `onreset` | `() => void` |  | Callback when all filters are reset |

### LineChart

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/LineChart.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onBrushChange` | `((range: [number, number] \| null) => void)` |  |  |
| `onretry` | `(() => void)` |  |  |
| `onSelect` | `((payload: LineSelectPayload) => void)` |  |  |

### Link

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Link.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `disabled` | `boolean` |  |  | `false` |  |
| `loading` | `boolean` |  |  | `false` |  |
| `status` | `LinkStatus` |  |  | `"default"` |  |
| `hoverable` | `boolean` |  |  | `true` |  |
| `icon` | `boolean \| Snippet` |  |  | `false` |  |
| `href` | `unknown` |  |  |  |  |
| `class` | `unknown` |  |  |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### LiquidChart

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/LiquidChart.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onretry` | `() => void` |  |  |

### List

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ItemList.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onMetaAction` | `((action: { key: string; label: string }, item: ListItem) => void)` |  |  |
| `onReachBottom` | `() => void` |  |  |
| `onSelectionChange` | `(keys: string[]) => void` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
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

- Package: `@svadmin/ui/pro` · Source: `packages/ui/src/components/buttons/ListButton.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `resource` | `string` | yes |  |  |  |
| `hideText` | `boolean` |  |  | `false` |  |
| `label` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onBeforeNavigate` | `(navigate: () => void) => void` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### ListFooter

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ListFooter.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `label` | `string` | yes |  |  |  |
| `total` | `number` | yes |  |  |  |
| `loadedCount` | `number` |  |  | `total` |  |
| `page` | `number` | yes |  |  |  |
| `totalPages` | `number` | yes |  |  |  |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onPageChange` | `(page: number) => void` | yes |  |
| `onPageSizeChange` | `((pageSize: number) => void)` |  |  |

### ListInferencer

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ListInferencer.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `resourceName` | `string` | yes |  |  |  |
| `class` | `string` |  |  | `''` |  |

### ListItemMeta

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ListItemMeta.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `avatar` | `string \| Snippet` |  |  |  |  |
| `title` | `string \| Snippet` |  |  |  |  |
| `description` | `string \| Snippet` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

### ListPage

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ListPage.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `resourceName` | `string` | yes |  |  |  |
| `rendering` | `ResourceRendering` |  |  |  |  |
| `title` | `string` |  |  |  |  |
| `canCreate` | `boolean` |  |  |  |  |
| `selectable` | `boolean` |  |  |  | Passthrough: enable row selection checkboxes |
| `allowSelectAllMatching` | `boolean` |  |  |  |  |
| `savedViewProvider` | `SavedListViewProvider` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### Snippets

| Snippet | Type | Required | Description |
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

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ListPagination.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `page` | `number` |  |  |  |  |
| `current` | `number` |  |  |  |  |
| `defaultCurrent` | `number` |  |  |  |  |
| `totalPages` | `number` |  |  |  |  |
| `total` | `number` | yes |  |  |  |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onPageChange` | `(page: number) => void` |  |  |
| `onChange` | `((page: number, pageSize?: number) => void)` |  |  |
| `onPageSizeChange` | `((pageSize: number) => void)` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `itemRender` | `Snippet<[{ page: number; type: 'page' \| 'prev' \| 'next' \| 'jump-prev' \| 'jump-next'; originalElement: string }]>` |  |  |

#### Component Tokens

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `itemSize` | `--svadmin-pagination-item-size` | `var(--svadmin-control-h)` | Pagination button size |
| `itemRadius` | `--svadmin-pagination-item-radius` | `var(--border-radius-small, 2px)` | Pagination button border radius |
| `itemActiveBg` | `--svadmin-pagination-item-active-bg` | `var(--primary-light-1, var(--accent))` | Active page item background |
| `itemActiveColor` | `--svadmin-pagination-item-active-color` | `var(--primary)` | Active page item text color |

### LiveIndicator

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/LiveIndicator.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `status` | `'connecting' \| 'connected' \| 'disconnected'` |  |  | `'disconnected'` |  |
| `resource` | `string` |  |  | `''` |  |
| `lastEvent` | `{ type: string; timestamp?: number } \| null` |  |  | `null` |  |
| `showDetails` | `boolean` |  |  | `false` |  |

### LiveStreamLogViewer

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/LiveStreamLogViewer.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` |  |  | `'实时流式日志终端'` |  |
| `logs` | `LogEntry[]` |  |  | `defaultStarterLogs` |  |
| `streaming` | `boolean` |  |  | `true` |  |
| `autoScroll` | `boolean` |  |  | `true` |  |
| `maxEntries` | `number` |  |  | `500` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onclear` | `(() => void)` |  |  |
| `ontogglestream` | `((active: boolean) => void)` |  |  |

### LockScreen

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/LockScreen.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `locked` | `boolean` |  | $bindable | `false` |  |
| `user` | `LockScreenUser` |  |  | `{ name: 'Admin', role: 'Administrator' }` |  |
| `idleTimeout` | `number` |  |  | `0` |  |
| `showTrigger` | `boolean` |  |  | `false` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onUnlock` | `(password: string) => Promise<boolean> \| boolean` |  |  |
| `onLock` | `() => void` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### LogicalRuleTree

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/RuleExpressionBuilder.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `fields` | `RuleFieldOption[]` |  |  | `[ { key: 'order.amount', label: '订单金额', type: 'number' }, { key: 'user.level', label: '会员等级', type: 'string' }, { key: 'user.riskScore', label: '风险评分', type: 'number' }, { key: 'order.status', label: '订单状态', type: 'string' }, ]` |  |
| `rootGroup` | `RuleGroupNode` |  |  | `{ id: 'root', type: 'group', combinator: 'and', not: false, children: [ { id: 'r1', type: 'leaf', field: 'order.amount', operator: 'gt', value: '5000' }, { id: 'r2', type: 'leaf', field: 'user.level', operator: 'in', value: 'VIP, SVIP' }, ], }` |  |
| `title` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onChange` | `((root: RuleGroupNode, naturalText: string) => void)` |  |  |

### LoginForm

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/LoginForm.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onTabChange` | `((key: LoginFormTabKey) => void)` |  |  |
| `onOAuthLogin` | `((providerKey: string) => void \| Promise<void>)` |  |  |
| `onGetCaptcha` | `((phone?: string) => void \| Promise<void>)` |  |  |
| `onRefreshQrCode` | `(() => void)` |  |  |
| `onSliderCaptchaSuccess` | `((result: SliderCaptchaResult) => void)` |  |  |
| `onFinish` | `\| ((values: Record<string, unknown>) => boolean \| Promise<boolean>) \| ((values: Record<string, unknown>) => void) \| ((values: Record<string, unknown>) => Promise<void>)` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |
| `children` | `Snippet` |  |  |

### LoginFormPage

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/LoginFormPage.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onTabChange` | `((key: LoginFormTabKey) => void)` |  |  |
| `onOAuthLogin` | `((providerKey: string) => void \| Promise<void>)` |  |  |
| `onGetCaptcha` | `((phone?: string) => void \| Promise<void>)` |  |  |
| `onRefreshQrCode` | `(() => void)` |  |  |
| `onSliderCaptchaSuccess` | `((result: SliderCaptchaResult) => void)` |  |  |
| `onFinish` | `\| ((values: Record<string, unknown>) => boolean \| Promise<boolean>) \| ((values: Record<string, unknown>) => void) \| ((values: Record<string, unknown>) => Promise<void>)` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |
| `children` | `Snippet` |  |  |

### LoginPage

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/LoginPage.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onSuccess` | `() => void` |  |  |
| `onSendCode` | `(phone: string) => Promise<void> \| void` |  |  |
| `onPhoneLogin` | `(payload: { phone: string; code: string; rememberMe: boolean }) => Promise<void> \| void` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `captcha` | `Snippet` |  |  |
| `qrContent` | `Snippet` |  |  |
| `hero` | `Snippet` |  |  |

### LoginTemplate

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/templates/LoginTemplate.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onForgotPassword` | `() => void` |  |  |
| `onRegister` | `() => void` |  |  |
| `onSendCode` | `(phone: string) => void \| Promise<void>` |  |  |
| `onRefreshQrCode` | `() => void` |  |  |
| `onsubmit` | `(payload: LoginTemplateSubmitPayload) => void \| Promise<void>` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `captcha` | `Snippet` |  |  |
| `hero` | `Snippet` |  |  |
| `footer` | `Snippet` |  |  |
| `brandMark` | `Snippet` |  |  |

### MarimekkoChart

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/MarimekkoChart.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onretry` | `(() => void)` |  |  |

### MarkdownField

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/fields/MarkdownField.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `value` | `string \| null` |  |  |  |  |
| `class` | `string` |  |  | `""` |  |

### Marquee

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Marquee.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### MaskedText

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/SensitiveDataMask.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `value` | `string \| number \| null` |  |  | `''` |  |
| `type` | `MaskType` |  |  | `'phone'` |  |
| `maskPattern` | `((val: string) => string)` |  |  |  |  |
| `allowUnmask` | `boolean` |  |  | `true` |  |
| `defaultMasked` | `boolean` |  |  | `true` |  |
| `allowCopy` | `boolean` |  |  | `true` |  |
| `copyMode` | `CopyMode` |  |  | `'raw'` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onReveal` | `(() => boolean \| Promise<boolean>)` |  |  |
| `onUnmask` | `(() => void \| Promise<void>)` |  |  |
| `onCopy` | `((copiedText: string) => void)` |  |  |

### Masonry

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Masonry.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `items` | `readonly T[]` | yes |  |  |  |
| `columns` | `number \| MasonryBreakpoints` |  |  | `{ xs: 1, sm: 2, md: 3, lg: 4 }` |  |
| `gutter` | `number \| [number, number]` |  |  | `16` |  |
| `itemKey` | `(item: T, index: number) => string \| number` |  |  |  |  |
| `estimateHeight` | `(item: T, index: number) => number` |  |  |  |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'Masonry'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'Masonry'>>` |  |  |  |  |
| `style` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `item` | `Snippet<[T, number]>` | yes |  |

### MasterDetailView

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/MasterDetailView.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `items` | `Record<string, unknown>[]` |  |  | `[]` |  |
| `selectedId` | `string \| number` |  | $bindable | `items[0]?.['id'] as (string \| number \| undefined)` |  |
| `idKey` | `string` |  |  | `'id'` |  |
| `titleKey` | `string` |  |  | `'title'` |  |
| `subtitleKey` | `string` |  |  | `'subtitle'` |  |
| `listWidth` | `string` |  |  | `'w-72 sm:w-80'` |  |
| `emptyText` | `string` |  |  | `'No items found'` |  |
| `class` | `string` |  |  | `''` |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `itemSnippet` | `Snippet<[Record<string, unknown>, boolean]>` |  |  |
| `detailSnippet` | `Snippet<[Record<string, unknown>]>` |  |  |

### MasterSubTableDrawer

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/MasterSubTableDrawer.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |  |
| `masterRecord` | `Record<string, unknown>` |  |  | `{}` |  |
| `masterFields` | `MasterFieldMeta[]` |  |  | `[ { key: 'orderNo', label: '主订单编号' }, { key: 'customer', label: '客户姓名' }, { key: 'status', label: '审批状态' }, { key: 'totalAmount', label: '核算总金额' }, ]` |  |
| `subColumns` | `SubTableColumnMeta[]` |  |  | `[ { key: 'sku', label: '商品SKU' }, { key: 'name', label: '品名' }, { key: 'quantity', label: '采购数量', align: 'right' }, { key: 'unitPrice', label: '单价', align: 'right' }, { key: 'subtotal', label: '小计', align: 'right' }, ]` |  |
| `subItems` | `Array<Record<string, unknown>>` |  | $bindable | `[ { sku: 'HW-01', name: '万兆光模块', quantity: 20, unitPrice: '¥380.00', subtotal: '¥7,600.00' }, { sku: 'HW-02', name: '机架式光缆熔接盒', quantity: 4, unitPrice: '¥850.00', subtotal: '¥3,400.00' }, ]` |  |
| `title` | `string` |  |  |  |  |
| `subTitle` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onAddSubItem` | `(() => void)` |  |  |
| `onDeleteSubItem` | `((index: number, item: Record<string, unknown>) => void)` |  |  |
| `onSave` | `((subItems: Array<Record<string, unknown>>) => void)` |  |  |

### MediaAuthenticityAuditCard

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/MediaAuthenticityAuditCard.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `data` | `MediaAuthenticityData` | yes |  |  | 多媒体防伪与 EXIF 审计数据 |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onRecheck` | `(mediaId: string) => void \| Promise<void>` |  | 重新触发防伪复核回调 |
| `onExportEvidence` | `(data: MediaAuthenticityData) => void` |  | 导出防伪存证凭据回调 |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  | 自定义操作栏插槽 |

### MediaCardSelect

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/VirtualCardGrid.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `items` | `T[]` |  |  | `[]` |  |
| `columns` | `number` |  |  | `4` |  |
| `cardHeight` | `number` |  |  | `180` |  |
| `selectedIds` | `string[]` |  | $bindable | `[]` |  |
| `multiSelect` | `boolean` |  |  | `true` |  |
| `overscan` | `number` |  |  | `2` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onSelectionChange` | `((selectedIds: string[], selectedItems: T[]) => void)` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `cardSnippet` | `Snippet<[{ item: T; isSelected: boolean; toggle: () => void }]>` |  |  |

### MediaGallery

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/MediaGallery.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onItemClick` | `(item: MediaGalleryItem, index: number) => void` |  |  |
| `onDownload` | `(item: MediaGalleryItem) => void` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `customThumbnail` | `Snippet<[{ item: MediaGalleryItem; index: number }]>` |  |  |

### MediaInspectionCard

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/AudioVisualInspector.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `media` | `AudioVisualMediaMeta` | yes |  |  | 音视频媒体元数据 |
| `waveformData` | `number[]` |  |  |  | 模拟或真实的波形幅度数据（0~100 的数值数组，若未提供则自动生成模拟波形） |
| `violations` | `ViolationMarker[]` |  |  | `[]` | 违规标记点列表 |
| `maxScore` | `number` |  |  | `100` | 初始满分值，默认 100 |
| `currentTime` | `number` |  | $bindable | `0` | 当前播放进度秒数（受控） |
| `isPlaying` | `boolean` |  |  | `false` |  |
| `isMuted` | `boolean` |  |  | `false` |  |
| `playbackRate` | `number` |  |  | `1` |  |
| `readonly` | `boolean` |  |  | `false` | 是否只读模式（不可修改评分与批注） |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onPlayChange` | `(playing: boolean) => void` |  |  |
| `onMuteChange` | `(muted: boolean) => void` |  |  |
| `onPlaybackRateChange` | `(rate: number) => void` |  |  |
| `onResultChange` | `(result: InspectionOverallResult, score: number) => void` |  | 综合判定结果变更回调 |
| `onSeek` | `(timestampSeconds: number) => void` |  | 标记点击或跳转时间回调 |
| `onAddViolation` | `(timestampSeconds: number, title: string, level: InspectionViolationLevel) => void` |  | 添加违规标记回调 |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  | 自定义操作栏插槽 |

### MediaLibraryModal

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/MediaLibraryModal.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |  |
| `title` | `string` |  |  | `'Media Asset Library'` |  |
| `multiple` | `boolean` |  |  | `false` |  |
| `selectedUrls` | `string[]` |  | $bindable | `[]` |  |
| `mediaItems` | `MediaItem[]` |  |  | `[]` |  |
| `categories` | `string[]` |  |  | `['All', 'Images', 'Documents', 'Banners']` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onselect` | `(urls: string[]) => void` |  |  |
| `onupload` | `(files: File[]) => void \| Promise<void>` |  |  |

### MediaPlayer

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/MediaPlayer.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `src` | `string` | yes |  |  |  |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `ontimeupdate` | `(event: Event) => void` |  |  |
| `onended` | `(event: Event) => void` |  |  |
| `onerror` | `(message: string) => void` |  |  |

### MediaThumbnail

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/MediaThumbnail.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onopen` | `() => void` |  |  |

### MemberList

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/MemberList.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onaction` | `(member: MemberSummary) => void` |  |  |

### MembersStarterPage

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/account/MembersStarterPage.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `memberProvider` | `MemberDirectoryProvider` |  |  |  |  |

### Mention

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/MentionsInput.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onSearch` | `\| ((query: string, prefix: string) => MentionOption[] \| Promise<MentionOption[]>) \| ((query: string, prefix: string) => Promise<void>) \| ((query: string, prefix: string) => void)` |  |  |
| `onchange` | `(value: string) => void` |  |  |
| `onChange` | `(value: string) => void` |  |  |

### Mentions

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/MentionsInput.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onSearch` | `\| ((query: string, prefix: string) => MentionOption[] \| Promise<MentionOption[]>) \| ((query: string, prefix: string) => Promise<void>) \| ((query: string, prefix: string) => void)` |  |  |
| `onchange` | `(value: string) => void` |  |  |
| `onChange` | `(value: string) => void` |  |  |

### MentionsInput

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/MentionsInput.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onSearch` | `\| ((query: string, prefix: string) => MentionOption[] \| Promise<MentionOption[]>) \| ((query: string, prefix: string) => Promise<void>) \| ((query: string, prefix: string) => void)` |  |  |
| `onchange` | `(value: string) => void` |  |  |
| `onChange` | `(value: string) => void` |  |  |

### Menu

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Menu.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onselect` | `(item: MenuEntry) => void` |  |  |
| `onopenchange` | `(keys: string[]) => void` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `icon` | `Snippet<[MenuEntry]>` |  |  |
| `children` | `Snippet` |  |  |

#### Component Tokens

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `bg` | `--svadmin-menu-bg` | `var(--sidebar)` | Sidebar / menu container background |
| `itemColor` | `--svadmin-menu-item-color` | `var(--sidebar-foreground)` | Menu item text color |
| `itemHoverBg` | `--svadmin-menu-item-hover-bg` | `var(--svadmin-fill-2, var(--muted))` | Menu item hover background |
| `itemActiveBg` | `--svadmin-menu-item-active-bg` | `var(--svadmin-fill-2, var(--muted))` | Active menu item background |
| `itemActiveColor` | `--svadmin-menu-item-active-color` | `var(--primary)` | Active menu item text & icon color |
| `itemHeight` | `--svadmin-menu-item-height` | `2.5rem` | Vertical menu item height |
| `itemRadius` | `--svadmin-menu-item-radius` | `var(--border-radius-small, 2px)` | Menu item border radius |

### MenuItem

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/MenuItem.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onclick` | `((event: MouseEvent) => void)` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `icon` | `Snippet` |  |  |
| `children` | `Snippet` |  |  |

### MenuItemGroup

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/MenuItemGroup.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `title` | `string \| Snippet` |  |  |  |  |
| `label` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### MenuManagementTemplate

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/templates/MenuManagementTemplate.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `items` | `MenuManagementItem[]` |  | $bindable | `[]` |  |
| `pageId` | `string` |  |  | `'menu-management'` |  |
| `width` | `'narrow' \| 'default' \| 'wide'` |  |  | `'wide'` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onSave` | `((item: MenuManagementItem, meta: MenuManagementSaveMeta) => void \| Promise<void>)` |  |  |
| `onDelete` | `((item: MenuManagementItem) => void \| Promise<void>)` |  |  |
| `onToggleVisible` | `((item: MenuManagementItem, visible: boolean) => void \| Promise<void>)` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |

### MetricBlock

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/MetricBlock.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `label` | `string` | yes |  |  |  |
| `value` | `string \| number` | yes |  |  |  |
| `detail` | `string` |  |  |  |  |
| `trend` | `string` |  |  |  |  |
| `trendTone` | `MetricTrendTone` |  |  | `'neutral'` |  |
| `loading` | `boolean` |  |  | `false` |  |
| `href` | `string` |  |  |  |  |
| `valueTitle` | `string` |  |  |  |  |
| `detailTitle` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |
| `classNames` | `MetricBlockClassNames` |  |  |  |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onclick` | `(event: MouseEvent) => void` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `icon` | `Snippet` |  |  |

### MetricEventAnnotation

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/ChartAnnotationOverlay.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `annotations` | `ChartAnnotationItem[]` |  |  |  |  |
| `series` | `Array<number \| AnnotationSeriesPoint>` |  |  | `DEFAULT_SERIES` |  |
| `unit` | `string` |  |  | `''` |  |
| `activeId` | `string \| null` |  | $bindable | `'ann-3'` |  |
| `showLines` | `boolean` |  |  | `true` |  |
| `title` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onAnnotationClick` | `((item: ChartAnnotationItem) => void)` |  |  |

### MetricGrid

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/MetricGrid.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  | Custom slot for top-right actions (filters, refresh, timer) |
| `children` | `Snippet` |  | Custom slot for grid contents (GaugeCharts, StatisticCards, etc.) |
| `emptyContent` | `Snippet` |  | Custom slot for empty state presentation |

### MetricsDeltaPill

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/PeriodComparisonCard.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` | yes |  |  |  |
| `currentValue` | `number` | yes |  |  |  |
| `previousValue` | `number` | yes |  |  |  |
| `currentLabel` | `string` |  |  |  |  |
| `previousLabel` | `string` |  |  |  |  |
| `periodName` | `string` |  |  |  |  |
| `prefix` | `string` |  |  | `''` |  |
| `suffix` | `string` |  |  | `''` |  |
| `reverseColor` | `boolean` |  |  | `false` |  |
| `precision` | `number` |  |  | `1` |  |
| `class` | `string` |  |  | `''` |  |

### MetricStrip

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/MetricStrip.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `items` | `MetricStripItem[]` |  |  | `[]` |  |
| `columns` | `2 \| 3 \| 4 \| 5 \| 6 \| 'auto'` |  |  | `'auto'` |  |
| `ariaLabel` | `string` |  |  | `'Metrics overview'` |  |
| `class` | `string` |  |  | `''` |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### MicroApp

- Package: `@svadmin/ui/pro` · Source: `packages/ui/src/components/MicroApp.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `entry` | `string` | yes |  |  |  |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onMount` | `((handle: MountedRemoteMicroApp) => void)` |  |  |
| `onUnmount` | `(() => void)` |  |  |
| `onError` | `((error: Error) => void)` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `loadingFallback` | `Snippet` |  |  |
| `errorFallback` | `Snippet<[{ error: Error; retry: () => void }]>` |  |  |

### MicroAppBridge

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/MicroAppBridge.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `channel` | `string` |  |  | `'svadmin_microapp'` |  |
| `allowedOrigins` | `string[]` |  |  | `['*']` |  |
| `appId` | `string` |  |  | `'main-bridge'` |  |
| `class` | `string` |  |  | `''` |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### MicroAppFrame

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/MicroAppFrame.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `src` | `string` | yes |  |  | Target URL to load inside the frame |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onready` | `() => void` |  |  |
| `onerror` | `(error: Error) => void` |  |  |
| `onmessage` | `(message: MicroAppMessage) => void` |  |  |

### MicroAppRouteSync

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/MicroAppRouteSync.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `hostBaseUrl` | `string` |  |  | `'https://admin.example.com/portal/bi-workspace'` |  |
| `queryKey` | `string` |  |  | `'subAppRoute'` |  |
| `initialRoute` | `string` |  |  | `'/reports/quarterly-gmv/details'` |  |
| `appName` | `string` |  |  |  |  |
| `title` | `string` |  |  | `'微前端父子应用路由双向无感同步器 (Route Sync)'` |  |
| `description` | `string` |  |  | `'实时协调宿主浏览器 URL 与子应用内部单页路由，消除页面刷新 404 与前进后退断裂'` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onRouteChange` | `((route: string, syncedUrl: string) => void)` |  |  |

### MicroAppSandbox

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/MicroAppSandbox.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `src` | `string` |  |  | `'https://sub-bi.example.internal/embed'` |  |
| `appName` | `string` |  |  | `'企业商业智能 (BI) 报表子应用'` |  |
| `appId` | `string` |  |  | `'app-bi-micro-01'` |  |
| `token` | `string` |  |  | `'Bearer subapp-mock-jwt-token-9821'` |  |
| `theme` | `'light' \| 'dark' \| 'system'` |  |  | `'dark'` |  |
| `locale` | `string` |  |  | `'zh-CN'` |  |
| `height` | `string \| number` |  |  | `420` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onLoad` | `(() => void)` |  |  |
| `onError` | `((error: string) => void)` |  |  |
| `onReload` | `(() => void)` |  |  |

### MicroAppStateBusIndicator

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/MicroAppStateBusIndicator.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `channel` | `string` |  |  | `'svadmin_microapp_global_bus'` |  |
| `appId` | `string` |  |  | `'host_admin_root'` |  |
| `title` | `string` |  |  | `'微前端全局响应式状态总线 (MicroApp State Bus)'` |  |
| `description` | `string` |  |  | `'跨技术栈父子应用双向状态同步、租户上下文广播与事件流转中枢'` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onBroadcast` | `((msg: MicroAppStateMessage) => void)` |  |  |

### MockDataInterceptor

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/MockDataInterceptor.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `rules` | `MockRuleItem[]` |  |  | `defaultRules` |  |
| `isInterceptorActive` | `boolean` |  |  | `true` |  |
| `title` | `string` |  |  | `'前端请求拦截与离线 Mock 沙箱控制台'` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onToggleActive` | `((active: boolean) => void)` |  |  |
| `onSaveRules` | `((rules: MockRuleItem[]) => void)` |  |  |
| `onTestMock` | `((rule: MockRuleItem) => Promise<{ status: number; duration: number; data: unknown }>)` |  |  |

### ModalForm

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ModalForm.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `defaultVisible ?? defaultOpen ?? false` |  |
| `visible` | `boolean` |  | $bindable | `undefined` |  |
| `defaultOpen` | `boolean` |  |  |  |  |
| `defaultVisible` | `boolean` |  |  |  |  |
| `title` | `string` | yes |  |  |  |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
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

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `triggerSnippet` | `Snippet` |  |  |
| `children` | `Snippet` |  |  |

#### Component Tokens

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `bg` | `--svadmin-modal-bg` | `var(--color-bg-modal, var(--card))` | Modal dialog surface background |
| `radius` | `--svadmin-modal-radius` | `var(--radius-md)` | Modal dialog border radius |
| `shadow` | `--svadmin-modal-shadow` | `var(--shadow-overlay)` | Modal elevation shadow |

### ModalStepsForm

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ModalStepsForm.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `defaultOpen` |  |
| `defaultOpen` | `boolean` |  |  | `false` |  |
| `title` | `string` | yes |  |  |  |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onFinish` | `\| ((values: Record<string, unknown>) => boolean \| Promise<boolean>) \| ((values: Record<string, unknown>) => void) \| ((values: Record<string, unknown>) => Promise<void>)` |  |  |
| `onStepFinish` | `((stepIndex: number, values: Record<string, unknown>) => Promise<boolean> \| boolean)` |  |  |
| `onSuccess` | `(() => void)` |  |  |
| `onStepChange` | `((step: number) => void)` |  |  |
| `onOpenChange` | `((open: boolean) => void)` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `stepsRender` | `Snippet<[{ steps: StepDef[]; current: number; goto: (index: number) => void }]>` |  |  |
| `stepFormRender` | `Snippet<[{ step: StepDef; index: number; values: Record<string, unknown>; setValue: (key: string, val: unknown) => void; fields: FieldDefinition[] }]>` |  |  |
| `triggerSnippet` | `Snippet` |  |  |
| `children` | `Snippet` |  |  |

### MoneyInput

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/MoneyInput.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `((value: number \| null) => void)` |  |  |

### MonitorTemplate

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/templates/MonitorTemplate.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` | yes |  |  |  |
| `description` | `string` |  |  |  |  |
| `kpis` | `Array<{ label: string; value: string \| number; detail?: string; trend?: string; trendTone?: MetricTrendTone }>` |  |  |  |  |
| `alertItems` | `Array<{ id?: string; title: string; description?: string; tone?: Status; time?: string }>` |  |  |  |  |
| `activityItems` | `TimelineItem[]` |  |  |  |  |
| `statusItems` | `DescriptionItem[]` |  |  |  |  |
| `pageId` | `string` |  |  | `'monitor'` |  |
| `width` | `'narrow' \| 'default' \| 'wide'` |  |  | `'wide'` |  |

#### Snippets

| Snippet | Type | Required | Description |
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

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/MonthPicker.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `value` | `unknown` |  | $bindable | `null` |  |
| `values` | `unknown` |  | $bindable | `[]` |  |

### MultiDimensionAnalysisTemplate

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/templates/MultiDimensionAnalysisTemplate.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` | yes |  |  |  |
| `description` | `string` |  |  |  |  |
| `kpis` | `Array<{ label: string; value: string \| number; detail?: string; trend?: string; trendTone?: MetricTrendTone }>` |  |  |  |  |
| `dimensionItems` | `MultiDimensionBreakdownItem[]` |  |  |  |  |
| `insightItems` | `MultiDimensionInsightItem[]` |  |  |  |  |
| `dimensionLabels` | `Array<{ key: string; label: string }>` |  |  |  |  |
| `activeDimension` | `string` |  | $bindable | `undefined` |  |
| `pageId` | `string` |  |  | `'multi-dimension-analysis'` |  |
| `width` | `'narrow' \| 'default' \| 'wide'` |  |  | `'wide'` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onDimensionChange` | `(key: string) => void` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |
| `dimensions` | `Snippet` |  |  |
| `metrics` | `Snippet` |  |  |
| `chart` | `Snippet` |  |  |
| `breakdown` | `Snippet` |  |  |
| `insights` | `Snippet` |  |  |
| `footer` | `Snippet` |  |  |

### MultiModalMediaGallery

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/MediaGallery.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onItemClick` | `(item: MediaGalleryItem, index: number) => void` |  |  |
| `onDownload` | `(item: MediaGalleryItem) => void` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `customThumbnail` | `Snippet<[{ item: MediaGalleryItem; index: number }]>` |  |  |

### MultiQuotaProgress

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/PlanUsageQuotaBar.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `planName` | `string` |  |  | `'企业旗舰版 (Enterprise)'` | 套餐名称，如 "企业尊享版" 或 "Team Scale" |
| `planBadge` | `string` |  |  | `'活跃订阅中'` | 套餐徽标文本，如 "SLA 99.99%" |
| `quotas` | `QuotaItem[]` |  |  | `[]` | 配额用量维度列表 |
| `resetDateText` | `string` |  |  |  | 下次配额重置时间文案，如 "2026-12-01 自动重置" |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onupgrade` | `(() => void)` |  | 点击升级套餐回调 |

### MultiSelectField

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/fields/MultiSelectField.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `value` | `(string \| number)[] \| null` | yes |  |  |  |
| `options` | `{ label: string; value: string \| number }[]` |  |  |  |  |
| `maxTagCount` | `number` |  |  |  |  |

### MultiTabKeepAlive

原子打开入口：maxTabs 只在这里准入，宿主直接改 tabs 或下调 maxTabs 不会触发删除。 淘汰需要 onbeforeclose 确认；任一守卫拒绝、抛错、卸载或状态变化都保持 tabs 不变。

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/MultiTabKeepAlive.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `tabs` | `WorkspaceTab[]` |  | $bindable | `[]` |  |
| `activeTabId` | `string` |  | $bindable | `''` |  |
| `maxTabs` | `number` |  |  |  | 可选上限，仅统计非固定标签；不提供则不设隐式默认值。 |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'MultiTab'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'MultiTab'>>` |  |  |  |  |
| `style` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onselect` | `((tab: WorkspaceTab) => void)` |  |  |
| `onclose` | `((tabId: string) => void)` |  |  |
| `onbeforeclose` | `((tab: WorkspaceTab) => boolean \| Promise<boolean>)` |  | 关闭保护：返回 false（或抛错）时保留标签；异步确认期间不提前移除。 仅对可关闭且未固定的标签调用。 |
| `oncloseothers` | `((tabId: string) => void)` |  |  |
| `oncloseall` | `(() => void)` |  |  |
| `onrefresh` | `((tab: WorkspaceTab) => void)` |  |  |
| `onTabLimitReached` | `((detail: WorkspaceTabLimitReachedDetail) => void)` |  | 打开准入失败且未改动 tabs 时报告，由宿主决定提示或拒绝。 |

### NativeCustomizableSelect

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/NativeCustomizableSelect.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `options` | `readonly CustomizableSelectOption[]` | yes |  |  |  |
| `value` | `string` |  | $bindable | `''` |  |
| `name` | `string` |  |  |  |  |
| `id` | `string` |  |  |  |  |
| `placeholder` | `string` |  |  |  |  |
| `disabled` | `boolean` |  |  | `false` |  |
| `required` | `boolean` |  |  | `false` |  |
| `ariaLabel` | `string` |  |  |  |  |
| `class` | `string` |  |  |  |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `((value: string) => void)` |  |  |

### NestedRecordExplorer

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/MasterSubTableDrawer.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |  |
| `masterRecord` | `Record<string, unknown>` |  |  | `{}` |  |
| `masterFields` | `MasterFieldMeta[]` |  |  | `[ { key: 'orderNo', label: '主订单编号' }, { key: 'customer', label: '客户姓名' }, { key: 'status', label: '审批状态' }, { key: 'totalAmount', label: '核算总金额' }, ]` |  |
| `subColumns` | `SubTableColumnMeta[]` |  |  | `[ { key: 'sku', label: '商品SKU' }, { key: 'name', label: '品名' }, { key: 'quantity', label: '采购数量', align: 'right' }, { key: 'unitPrice', label: '单价', align: 'right' }, { key: 'subtotal', label: '小计', align: 'right' }, ]` |  |
| `subItems` | `Array<Record<string, unknown>>` |  | $bindable | `[ { sku: 'HW-01', name: '万兆光模块', quantity: 20, unitPrice: '¥380.00', subtotal: '¥7,600.00' }, { sku: 'HW-02', name: '机架式光缆熔接盒', quantity: 4, unitPrice: '¥850.00', subtotal: '¥3,400.00' }, ]` |  |
| `title` | `string` |  |  |  |  |
| `subTitle` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onAddSubItem` | `(() => void)` |  |  |
| `onDeleteSubItem` | `((index: number, item: Record<string, unknown>) => void)` |  |  |
| `onSave` | `((subItems: Array<Record<string, unknown>>) => void)` |  |  |

### NetworkTable

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/NetworkTable.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `rows` | `T[]` |  |  | `[]` |  |
| `columns` | `NetworkColumn<T>[]` | yes |  |  |  |
| `state` | `BlockingDataStateKind` |  |  |  |  |
| `stateTitle` | `string` |  |  |  |  |
| `stateDescription` | `string` |  |  |  |  |
| `emptyTitle` | `string` |  |  |  |  |
| `emptyDescription` | `string` |  |  |  |  |
| `retry` | `() => void` |  |  |  |  |
| `retryLabel` | `string` |  |  |  |  |
| `loadingLabel` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `row` | `Snippet<[T]>` |  |  |

### NetworkUserCard

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/NetworkUserCard.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `user` | `NetworkUser` | yes |  |  |  |
| `tags` | `string[]` |  |  | `[]` |  |
| `metrics` | `NetworkMetric[]` |  |  | `[]` |  |
| `verified` | `boolean` |  |  | `false` |  |
| `verifiedLabel` | `string` |  |  | `'Verified'` |  |
| `connected` | `boolean` |  |  | `false` |  |
| `connectLabel` | `string` |  |  | `'Connect'` |  |
| `connectedLabel` | `string` |  |  | `'Connected'` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onconnect` | `() => void` |  |  |
| `onmessage` | `() => void` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `footer` | `Snippet` |  |  |

### NotificationCenter

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/NotificationCenter.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onopendrawer` | `(() => void)` |  |  |
| `onread` | `((item: NotificationItem) => void \| Promise<void>)` |  |  |
| `onreadall` | `(() => void \| Promise<void>)` |  |  |
| `onclear` | `(() => void \| Promise<void>)` |  |  |
| `onopen` | `((item: NotificationItem) => void \| Promise<void>)` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

#### Component Tokens

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `bg` | `--svadmin-notification-bg` | `var(--card)` | Notification card surface background |
| `borderColor` | `--svadmin-notification-border-color` | `var(--border)` | Notification card border color |
| `radius` | `--svadmin-notification-radius` | `var(--radius)` | Notification card border radius |
| `width` | `--svadmin-notification-width` | `340px` | Notification card width |
| `padding` | `--svadmin-notification-padding` | `20px` | Notification card padding |

### NotificationDrawer

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/NotificationDrawer.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |  |
| `items` | `NotificationItem[]` |  | $bindable | `[]` |  |
| `dndEnabled` | `boolean` |  | $bindable | `false` |  |
| `hasMore` | `boolean` |  |  | `false` |  |
| `loadingMore` | `boolean` |  |  | `false` |  |
| `loadMore` | `() => void \| Promise<void>` |  |  |  |  |
| `loadMoreText` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onClose` | `() => void \| Promise<void>` |  |  |
| `onItemClick` | `(item: NotificationItem) => void \| Promise<void>` |  |  |
| `onMarkAllRead` | `() => void \| Promise<void>` |  |  |
| `onClearRead` | `() => void \| Promise<void>` |  |  |
| `onToggleDnd` | `(enabled: boolean) => void \| Promise<void>` |  |  |
| `onAction` | `(actionId: string, item: NotificationItem) => void \| Promise<void>` |  |  |
| `onError` | `(error: unknown) => void` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `customItem` | `Snippet<[{ item: NotificationItem; index: number }]>` |  |  |

### NotificationsSettings

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/NotificationsSettings.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `preferencesProvider` | `NotificationPreferencesProvider` |  |  |  |  |
| `headingLevel` | `'h1' \| 'h2'` |  |  | `'h1'` |  |

### NumberField

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/fields/NumberField.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `value` | `number \| string \| null` | yes |  |  |  |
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

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/NumberInput.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onstringchange` | `((value: string \| null) => void)` |  |  |
| `onchange` | `((value: number \| null) => void)` |  |  |

### NumberRoll

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/NumberRoll.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `value` | `number` | yes |  |  |  |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `oncomplete` | `() => void` |  |  |

### NumericInput

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/NumericInput.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `value` | `number \| null` |  | $bindable | `null` |  |
| `mode` | `NumericInputMode` |  |  | `'number'` |  |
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
| `controlsMode` | `NumericInputControlsMode` |  |  | `'embed'` |  |
| `formatter` | `((value: string) => string)` |  |  |  |  |
| `parser` | `((displayValue: string) => string)` |  |  |  |  |
| `prefix` | `string` |  |  |  |  |
| `suffix` | `string` |  |  |  |  |
| `stringMode` | `boolean` |  |  | `false` |  |
| `stringValue` | `string \| null` |  | $bindable | `null` |  |
| `id` | `string` |  |  |  |  |
| `name` | `string` |  |  |  |  |
| `placeholder` | `string` |  |  |  |  |
| `size` | `'mini' \| 'small' \| 'default' \| 'large'` |  |  |  |  |
| `readonly` | `boolean` |  |  | `false` |  |
| `variant` | `ControlVariant` |  |  |  |  |
| `disabled` | `boolean` |  |  |  |  |
| `required` | `boolean` |  |  | `false` |  |
| `invalid` | `boolean` |  |  | `false` |  |
| `describedby` | `string` |  |  |  |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'NumberInput'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'NumberInput'>>` |  |  |  |  |
| `style` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onstringchange` | `((value: string \| null) => void)` |  |  |
| `onchange` | `((value: number \| null) => void)` |  |  |

### OfflineBanner

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/OfflineSyncBanner.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `isOnline` | `boolean` |  | $bindable | `true` |  |
| `pendingMutations` | `PendingMutation[]` |  | $bindable | `[]` |  |
| `autoSync` | `boolean` |  |  | `true` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onsync` | `(mutations: PendingMutation[]) => void \| Promise<void>` |  |  |
| `onretry` | `(mutationId: string) => void` |  |  |

### OfflineGuard

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/OfflineGuard.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `online` | `boolean` |  |  |  | Controlled online state |
| `mode` | `'disable' \| 'overlay'` |  |  | `'disable'` | Guard protection mode: 'disable' reduces opacity and blocks pointer events; 'overlay' renders a translucent card overlay. Defaults to 'disable'. |
| `message` | `string` |  |  | `'Actions temporarily restricted while offline to prevent data loss'` | Custom offline alert message displayed when blocked |
| `class` | `string` |  |  |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |
| `fallback` | `Snippet` |  |  |

### OfflineMockStudio

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/MockDataInterceptor.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `rules` | `MockRuleItem[]` |  |  | `defaultRules` |  |
| `isInterceptorActive` | `boolean` |  |  | `true` |  |
| `title` | `string` |  |  | `'前端请求拦截与离线 Mock 沙箱控制台'` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onToggleActive` | `((active: boolean) => void)` |  |  |
| `onSaveRules` | `((rules: MockRuleItem[]) => void)` |  |  |
| `onTestMock` | `((rule: MockRuleItem) => Promise<{ status: number; duration: number; data: unknown }>)` |  |  |

### OfflineSyncBanner

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/OfflineSyncBanner.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `isOnline` | `boolean` |  | $bindable | `true` |  |
| `pendingMutations` | `PendingMutation[]` |  | $bindable | `[]` |  |
| `autoSync` | `boolean` |  |  | `true` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onsync` | `(mutations: PendingMutation[]) => void \| Promise<void>` |  |  |
| `onretry` | `(mutationId: string) => void` |  |  |

### OmnibarCommandPalette

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/OmnibarCommandPalette.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |  |
| `shortcutKey` | `string` |  |  | `'k'` |  |
| `placeholder` | `string` |  |  | `'输入命令、查找页面或搜索实体资源… (⌘K)'` |  |
| `emptyText` | `string` |  |  | `'未找到匹配的命令或资源'` |  |
| `items` | `CommandPaletteItem[]` |  |  | `[ { id: 'nav-dashboard', title: '运营与财务仪表盘', category: 'navigation', categoryLabel: '系统导航', description: '高管大屏与实时多维指标看板', shortcut: 'G D' }, { id: 'nav-users', title: '用户与组织架构管理', category: 'navigation', categoryLabel: '系统导航', description: '多租户员工、部门与岗位授权', shortcut: 'G U' }, { id: 'nav-audit', title: '安全审计与合规追溯', category: 'navigation', categoryLabel: '系统导航', description: '数据变更前/后对比与高危命令日志', shortcut: 'G A' }, { id: 'act-new-order', title: '新建采购审批流', category: 'actions', categoryLabel: '快捷操作', description: '发起大额资金划转与双人复核工单', shortcut: '⌘ N', badge: '审批' }, { id: 'act-export', title: '导出全量报表数据', category: 'actions', categoryLabel: '快捷操作', description: '按脱敏合规格式生成 CSV / XLSX', shortcut: '⌘ E' }, { id: 'res-order-88', title: '订单 #ORD-2026-9882 (未结算)', category: 'resources', categoryLabel: '业务实体', description: '金额 ¥48,200 · 客户: 华东智能电网', badge: '进行中' }, { id: 'res-cust-12', title: '客户: 智汇能源物联科技有限公司', category: 'resources', categoryLabel: '业务实体', description: '战略级签约企业 · 租户代码: CUST-ZH01' }, { id: 'ai-explain', title: 'AI 智能规则解读', category: 'ai', categoryLabel: '智能助手', description: '将当前复杂 SQL 或筛选表达式解释为白话', badge: 'AI' }, ]` |  |
| `recentItemIds` | `string[]` |  |  |  |  |
| `enableAiSuggestions` | `boolean` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onSelect` | `((item: CommandPaletteItem) => void)` |  |  |
| `onClose` | `(() => void)` |  |  |

### OrganizationGraph

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/OrganizationGraph.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onretry` | `(() => void)` |  |  |
| `onSelect` | `(node: OrgNode) => void` |  |  |

### OrgChart

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/OrgChart.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `data` | `OrgNode \| OrgNode[]` | yes |  |  | Root organization node or list of root nodes |
| `direction` | `'vertical' \| 'horizontal'` |  |  | `'vertical'` | Orientation: 'vertical' (top-to-bottom) or 'horizontal' (left-to-right) |
| `class` | `string` |  |  | `''` | Extra classes |
| `enableZoomPan` | `boolean` |  |  | `true` | Enable interactive zoom and pan toolbar |
| `enableExport` | `boolean` |  |  | `true` | Enable SVG export |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onnodeclick` | `((node: OrgNode) => void)` |  | Node click event callback |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet<[OrgNode]>` |  | Custom node content slot |

### OrgTreePicker

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/OrgTreePicker.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `departments` | `OrgDepartment[]` |  |  | `[]` | Departments hierarchy tree |
| `members` | `OrgMember[]` |  |  | `[]` | Flat list of organization members |
| `selectedUserIds` | `string[]` |  | $bindable | `[]` | Bound list of selected user IDs |
| `multiple` | `boolean` |  |  | `true` | Whether multiple users can be selected (default: true) |
| `maxCount` | `number` |  |  |  | Maximum allowed selections |
| `class` | `string` |  |  | `''` | Additional CSS classes |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `((selectedIds: string[], selectedMembers: OrgMember[]) => void)` |  | Callback when selection changes |

### OtpInput

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/OtpInput.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `(value: string) => void` |  |  |
| `oncomplete` | `(value: string) => void \| Promise<void>` |  |  |
| `onFinish` | `(value: string) => void \| Promise<void>` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `separatorRender` | `Snippet<[{ index: number; character: string }]>` |  |  |

### Overflow

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Overflow.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `items` | `T[]` | yes |  |  |  |
| `max` | `number` |  |  | `3` |  |
| `moreLabel` | `string` |  |  | `'More'` |  |
| `class` | `string` |  |  |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet<[T, number]>` | yes |  |

### OverflowList

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/OverflowList.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `items` | `readonly T[]` | yes |  |  |  |
| `maxVisible` | `number` |  |  |  |  |
| `collapseFrom` | `'end' \| 'start'` |  |  | `'end'` |  |
| `from` | `'end' \| 'start'` |  |  |  |  |
| `margin` | `number` |  |  | `4` |  |
| `min` | `number` |  |  | `1` |  |
| `overflowLabel` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `item` | `Snippet<[T, number]>` | yes |  |
| `overflow` | `Snippet<[T[]]>` |  |  |

### PageContainer

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/PageContainer.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onback` | `() => void` |  | Callback when back button is clicked |
| `onBack` | `() => void` |  | Alias for onback |
| `ontabchange` | `(key: string) => void` |  | Callback triggered when a tab is selected |
| `onTabChange` | `(key: string) => void` |  | Alias for ontabchange |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `breadcrumbRender` | `Snippet<[{ items: PageContainerBreadcrumb[] }]>` |  | Custom breadcrumb renderer |
| `children` | `Snippet` |  | Main content body |
| `extra` | `Snippet` |  | Extra actions slot placed on top right |
| `footer` | `Snippet` |  | Footer slot below page body or sticky FooterToolbar when stickyFooter=true |
| `tabBarExtraContent` | `Snippet` |  | Extra content aligned right in the header tab strip |

### PageHeader

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/PageHeader.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `title` | `string \| Snippet` | yes |  |  |  |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onBack` | `() => void` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |
| `extra` | `Snippet` |  |  |
| `tags` | `Snippet` |  |  |
| `back` | `Snippet` |  |  |
| `breadcrumb` | `Snippet` |  |  |
| `footer` | `Snippet` |  |  |

### PagePattern

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/PagePattern.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `kind` | `PagePatternKind` | yes |  |  |  |
| `title` | `string` | yes |  |  |  |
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

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |
| `toolbar` | `Snippet` |  |  |
| `metrics` | `Snippet` |  |  |
| `secondary` | `Snippet` |  |  |
| `children` | `Snippet` | yes |  |
| `footer` | `Snippet` |  |  |
| `stateAction` | `Snippet` |  |  |

### PageSection

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/PageSection.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` | yes |  |  |  |
| `description` | `string` |  |  |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |
| `children` | `Snippet` | yes |  |

### PageSkeleton

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/PageSkeleton.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `type` | `'list' \| 'show' \| 'form'` |  |  | `'list'` |  |
| `rows` | `number` |  |  | `5` |  |
| `ariaLabel` | `string` |  |  | `'Loading page'` |  |
| `class` | `string` |  |  | `''` |  |

#### Component Tokens

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `bg` | `--svadmin-skeleton-bg` | `var(--svadmin-fill-2, var(--muted))` | Skeleton placeholder base background |
| `shimmerColor` | `--svadmin-skeleton-shimmer-color` | `var(--svadmin-fill-3, var(--border))` | Skeleton animated shimmer highlight color |
| `radius` | `--svadmin-skeleton-radius` | `var(--border-radius-small, 2px)` | Skeleton block border radius |

### PageToolbar

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/PageToolbar.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `class` | `string` |  |  | `''` |  |
| `classNames` | `ProductToolbarClassNames` |  |  |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `leading` | `Snippet` |  |  |
| `trailing` | `Snippet` |  |  |
| `children` | `Snippet` |  |  |

### Paragraph

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/TypographyText.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `((text: string) => void)` |  |  |
| `oncopied` | `((text: string) => void)` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### ParallelChart

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/ParallelChart.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onretry` | `() => void` |  |  |
| `onSelect` | `(datum: ParallelDatum, index: number) => void` |  |  |

### PasswordInput

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/PasswordInput.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `id` | `string` | yes |  |  |  |
| `name` | `string` |  |  |  |  |
| `label` | `string` |  |  | `'Password'` |  |
| `value` | `string` |  | $bindable | `untrack(() => defaultValue)` |  |
| `defaultValue` | `string` |  |  | `''` |  |
| `placeholder` | `string` |  |  | `'••••••••'` |  |
| `autocomplete` | `FullAutoFill` |  |  | `'current-password'` |  |
| `showStrength` | `boolean` |  |  | `false` |  |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onvisibilitychange` | `(visible: boolean) => void` |  |  |
| `onchange` | `(value: string) => void` |  |  |

### PdfDocumentViewer

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/PdfDocumentViewer.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onpagechange` | `(page: number) => void` |  |  |
| `ondownload` | `() => void` |  |  |
| `onprint` | `() => void` |  |  |
| `onerror` | `(cause: unknown) => void` |  | Called when the optional EmbedPDF renderer fails to initialize and falls back. |

### PercentField

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/fields/PercentField.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `value` | `number \| string \| null` |  |  |  |  |
| `precision` | `number` |  |  | `1` |  |
| `scale` | `'100' \| '1'` |  |  | `'100'` |  |
| `showProgress` | `boolean` |  |  | `false` |  |
| `tone` | `PercentTone` |  |  | `'neutral'` |  |
| `nullLabel` | `string` |  |  | `'—'` |  |
| `class` | `string` |  |  | `''` |  |

### PercentInput

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/PercentInput.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `((value: number \| null) => void)` |  |  |

### PeriodComparisonCard

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/PeriodComparisonCard.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` | yes |  |  |  |
| `currentValue` | `number` | yes |  |  |  |
| `previousValue` | `number` | yes |  |  |  |
| `currentLabel` | `string` |  |  |  |  |
| `previousLabel` | `string` |  |  |  |  |
| `periodName` | `string` |  |  |  |  |
| `prefix` | `string` |  |  | `''` |  |
| `suffix` | `string` |  |  | `''` |  |
| `reverseColor` | `boolean` |  |  | `false` |  |
| `precision` | `number` |  |  | `1` |  |
| `class` | `string` |  |  | `''` |  |

### PermissionAuditDiffModal

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/RolePermissionComparator.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `roleId` | `string` |  |  | `'finance_auditor'` |  |
| `roleName` | `string` |  |  | `'财务审核专员'` |  |
| `changes` | `ResourcePermissionDiff[]` |  |  | `[ { resource: 'financial_ledger', resourceLabel: '财务账目明细', action: 'export', previousAllowed: false, currentAllowed: true, isHighRisk: true }, { resource: 'financial_ledger', resourceLabel: '财务账目明细', action: 'delete', previousAllowed: false, currentAllowed: true, isHighRisk: true }, { resource: 'customer_contact', resourceLabel: '客户联系方式', action: 'read', previousAllowed: true, currentAllowed: true }, { resource: 'customer_contact', resourceLabel: '客户联系方式', action: 'update', previousAllowed: false, currentAllowed: true }, ]` |  |
| `title` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onConfirmChanges` | `((payload: PermissionChangeAuditPayload) => void \| Promise<void>)` |  |  |

### PermissionMatrix

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/PermissionMatrix.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `roles` | `RoleInfo[]` |  |  | `[]` |  |
| `resources` | `ResourceInfo[]` |  |  | `[]` |  |
| `actions` | `ActionInfo[]` |  |  | `[]` |  |
| `isGranted` | `(role: string, resource: string, action: string) => boolean` | yes |  |  |  |
| `selectedRole` | `string` |  | $bindable | `''` |  |
| `loading` | `boolean` |  |  | `false` |  |
| `message` | `string` |  |  | `''` |  |
| `messageType` | `'success' \| 'error' \| 'warning'` |  |  | `'success'` |  |
| `conflictCount` | `number` |  |  | `0` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onToggle` | `(role: string, resource: string, action: string, grant: boolean) => void` | yes |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `sidebarExtra` | `Snippet` |  |  |
| `headerExtra` | `Snippet` |  |  |
| `tableContent` | `Snippet` |  |  |

### PermissionSimulator

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/PermissionSimulator.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `users` | `SimulationTargetUser[]` |  |  | `[ { id: 'usr-fin-01', name: '李思远 (财务主管)', department: '财务结算中心', level: 'M2', securityClearance: 'L3', roles: ['财务经理', '资金调度员'], simulatedIp: '192.168.10.42 (内网专用专线)', isWorkingHours: true, }, { id: 'usr-dev-02', name: '王小磊 (初级开发工程师)', department: '技术工程部', level: 'P5', securityClearance: 'L1', roles: ['研发人员'], simulatedIp: '10.8.0.55 (本地测试网段)', isWorkingHours: true, }, { id: 'usr-sec-03', name: '赵宏 (合规安全总监)', department: '信息安全合规处', level: 'D1', securityClearance: 'L4', roles: ['合规审计员', '安全网关主管'], simulatedIp: '192.168.1.1 (机房管理骨干网)', isWorkingHours: false, }, ]` |  |
| `selectedUserId` | `string` |  | $bindable | `'usr-fin-01'` |  |
| `title` | `string` |  |  | `'角色与多维属性权限模拟沙箱 (Permission Simulator)'` |  |
| `description` | `string` |  |  | `'无需换号登录，直接以指定员工身份模拟其可访问菜单、高危动作裁决与行级数据范围'` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onSimulate` | `((user: SimulationTargetUser) => void)` |  |  |

### PhoneField

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/fields/PhoneField.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `value` | `string \| number \| null` |  |  |  |  |
| `href` | `string` |  |  |  |  |
| `showIcon` | `boolean` |  |  | `true` |  |
| `clickable` | `boolean` |  |  | `true` |  |
| `copyable` | `boolean` |  |  | `false` |  |
| `nullLabel` | `string` |  |  | `'—'` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `oncopy` | `(value: string) => void` |  |  |

### PhoneInput

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/PhoneInput.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `(payload: { country: string; nationalNumber: string; e164: string }) => void` |  |  |

### PictorialBarChart

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/PictorialBarChart.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onretry` | `() => void` |  |  |
| `onSelect` | `(payload: PictorialBarSelectPayload) => void` |  |  |

### PieChart

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/PieChart.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onretry` | `(() => void)` |  |  |
| `onSelect` | `((slice: Slice, index: number) => void)` |  |  |

### PipelineFunnelChart

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/ConversionFunnel.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onSelectStage` | `((stage: FunnelStageItem) => void)` |  |  |

### PivotDrilldownModal

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/PivotDrilldownModal.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |  |
| `title` | `string` |  |  |  |  |
| `filters` | `PivotDrilldownFilter[]` |  |  | `[]` |  |
| `columns` | `PivotDrilldownColumn[]` |  |  | `[]` |  |
| `records` | `Record<string, unknown>[]` |  |  | `[]` |  |
| `exportable` | `boolean` |  |  | `true` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onclose` | `(() => void)` |  |  |

### PivotExportButton

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/PivotExportButton.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `query` | `PivotQuery` | yes |  |  |  |
| `scopeKey` | `string` | yes |  |  |  |
| `taskName` | `string` | yes |  |  |  |
| `taskProvider` | `TaskProvider` |  |  |  |  |
| `idempotencyKey` | `string` |  |  |  |  |
| `initialTaskId` | `string` |  |  |  |  |
| `format` | `ExportFormat` |  |  | `'csv'` |  |
| `disabled` | `boolean` |  |  | `false` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onTaskSubmitted` | `(id: string) => void \| Promise<void>` |  |  |

### PivotMatrix

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/PivotMatrix.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onCellClick` | `((params: { rowKey: string; colKey: string; value: number; records: Record<string, unknown>[] }) => void)` |  |  |

### PivotTable

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/PivotTable.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `data` | `Record<string, unknown>[]` |  |  | `[]` |  |
| `rowField` | `string` | yes |  |  |  |
| `rowFields` | `string[]` |  |  |  |  |
| `rowLabel` | `string` |  |  | `rowField` |  |
| `columnField` | `string` | yes |  |  |  |
| `columnLabel` | `string` |  |  | `columnField` |  |
| `valueField` | `string` | yes |  |  |  |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onRetry` | `() => void` |  |  |
| `onDrillDown` | `(input: PivotDrilldown) => void \| Promise<void>` |  |  |

### PlanUsageQuotaBar

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/PlanUsageQuotaBar.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `planName` | `string` |  |  | `'企业旗舰版 (Enterprise)'` | 套餐名称，如 "企业尊享版" 或 "Team Scale" |
| `planBadge` | `string` |  |  | `'活跃订阅中'` | 套餐徽标文本，如 "SLA 99.99%" |
| `quotas` | `QuotaItem[]` |  |  | `[]` | 配额用量维度列表 |
| `resetDateText` | `string` |  |  |  | 下次配额重置时间文案，如 "2026-12-01 自动重置" |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onupgrade` | `(() => void)` |  | 点击升级套餐回调 |

### Popconfirm

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Popconfirm.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `title` | `string \| Snippet` | yes |  |  |  |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onVisibleChange` | `(visible: boolean) => void` |  |  |
| `onConfirm` | `((() => Promise<unknown>) \| (() => void))` |  |  |
| `onOk` | `(() => Promise<unknown>) \| (() => void)` |  |  |
| `onCancel` | `() => void` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `icon` | `Snippet` |  |  |
| `children` | `Snippet` | yes |  |

### PresenceAvatarGroup

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/PresenceAvatarGroup.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onuserclick` | `((user: PresenceUser) => void)` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### PresenceAvatars

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/PresenceAvatarGroup.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onuserclick` | `((user: PresenceUser) => void)` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### PricingCard

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/PricingCard.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` | yes |  |  | Tier name, e.g., 'Starter', 'Professional', 'Enterprise' |
| `description` | `string` |  |  |  | Short summary or audience description |
| `price` | `string \| number` | yes |  |  | Display price, e.g. '$29' or 29 |
| `interval` | `string` |  |  | `'/mo'` | Billing interval suffix, e.g. '/month', '/yr' or 'per seat' |
| `badge` | `string` |  |  |  | Optional tag/badge text, e.g. 'Recommended', 'Most Popular' |
| `highlighted` | `boolean` |  |  | `false` | Whether this card is highlighted as the primary tier |
| `features` | `(PricingFeature \| string)[]` |  |  | `[]` | List of features for this tier |
| `buttonText` | `string` |  |  | `'Get Started'` | Primary CTA button label |
| `disabled` | `boolean` |  |  | `false` | Primary CTA button disabled state |
| `buttonVariant` | `'default' \| 'outline' \| 'secondary'` |  |  | `'default'` | CTA variant style |
| `class` | `string` |  |  | `''` | Additional CSS classes |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onselect` | `(() => void)` |  | Click callback when CTA is activated |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `action` | `Snippet` |  | Custom CTA snippet slot |
| `headerExtra` | `Snippet` |  | Custom header or badge slot |

### PricingMatrixTable

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/TierFeatureComparison.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `tiers` | `PricingTier[]` |  |  | `[]` |  |
| `groups` | `FeatureGroup[]` |  |  | `[]` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onselecttier` | `((tierKey: string) => void)` |  |  |

### PricingTable

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/PricingTable.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `plans` | `PricingPlan[]` |  |  | `[]` | Available subscription plans |
| `cycle` | `'monthly' \| 'yearly'` |  | $bindable | `'monthly'` | Current billing cycle (can be bound with bind:cycle) |
| `yearlyDiscountBadge` | `string` |  |  | `'Save 20%'` | Badge or highlight on the yearly toggle |
| `comparisonGroups` | `FeatureComparisonGroup[]` |  |  | `[]` | Optional detailed feature comparison matrix |
| `class` | `string` |  |  | `''` | Additional CSS classes |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onselectplan` | `(plan: PricingPlan, cycle: 'monthly' \| 'yearly') => void` |  | Callback when a plan CTA is clicked |

### PrintableBill

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/PrintableBill.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` |  |  | `'INVOICE / RECEIPT'` |  |
| `billNumber` | `string` | yes |  |  |  |
| `date` | `string` | yes |  |  |  |
| `companyName` | `string` |  |  | `'Enterprise Admin Co., Ltd.'` |  |
| `companyAddress` | `string` |  |  |  |  |
| `customerName` | `string` | yes |  |  |  |
| `customerAddress` | `string` |  |  |  |  |
| `items` | `BillItem[]` |  |  | `[]` |  |
| `notes` | `string` |  |  |  |  |
| `issuer` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onprint` | `() => void` |  |  |

### PrintableReportLayout

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/PrintableReportLayout.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` | yes |  |  |  |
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

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |
| `header` | `Snippet` |  |  |
| `footer` | `Snippet` |  |  |
| `children` | `Snippet` |  |  |

### PrintPreviewModal

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/PrintPreviewModal.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |  |
| `config` | `PrintTemplateConfig` | yes |  |  |  |
| `data` | `Record<string, unknown>` |  |  | `{}` |  |
| `items` | `Array<Record<string, unknown>>` |  |  | `[]` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onClose` | `() => void` |  |  |

### PrintTemplateDesigner

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/PrintTemplateDesigner.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `config` | `Partial<PrintTemplateConfig>` |  |  | `{}` |  |
| `sampleData` | `Record<string, unknown>` |  |  | `{}` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onSave` | `(config: PrintTemplateConfig) => void` |  |  |
| `onPreview` | `(config: PrintTemplateConfig) => void` |  |  |

### PrivilegeDeprovisionCard

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/AccessRevocationMatrix.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `employeeId` | `string` | yes |  |  |  |
| `employeeName` | `string` | yes |  |  |  |
| `systems` | `TargetSystemAccess[]` |  |  | `[]` |  |
| `batchRevoking` | `boolean` |  |  | `false` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onRevokeSingle` | `(systemId: string) => void` |  |  |
| `onRevokeBatch` | `(systemIds: string[]) => void` |  |  |
| `onRetryFailed` | `(systemId: string) => void` |  |  |
| `onAuditLogExport` | `() => void` |  |  |

### PrivilegeElevationModal

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/StepUpAuthModal.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onverify` | `(payload: { method: StepUpAuthMethod; code: string; supervisorToken?: string }) => Promise<boolean> \| boolean` |  |  |
| `oncancel` | `() => void` |  |  |
| `onlockout` | `() => void` |  |  |

### ProCard

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ProCard.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `oncollapse` | `(collapsed: boolean) => void` |  | Callback when collapsed state toggles |
| `ontabchange` | `(key: string) => void` |  | Callback when active tab changes |
| `oncheckedchange` | `(checked: boolean) => void` |  | Callback when selectable checked state toggles |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `extra` | `Snippet` |  | Extra actions or elements in the top right of the header |
| `actions` | `Snippet` |  | Bottom actions slot |
| `cover` | `Snippet` |  | Cover media slot displayed at top |
| `children` | `Snippet` |  | Body content slot |

#### Component Tokens

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `bg` | `--svadmin-card-bg` | `var(--card)` | Card surface background |
| `borderColor` | `--svadmin-card-border-color` | `var(--border)` | Card border color |
| `radius` | `--svadmin-card-radius` | `var(--radius)` | Card border radius |
| `padding` | `--svadmin-card-padding` | `1rem` | Card body padding |
| `shadow` | `--svadmin-card-shadow` | `none` | Card resting box shadow |

### ProCardDivider

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ProCardDivider.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `type` | `'horizontal' \| 'vertical'` |  |  | `'horizontal'` |  |
| `class` | `string` |  |  | `''` |  |

### ProCardGroup

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ProCardGroup.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `title` | `string \| Snippet` |  |  |  |  |
| `gutter` | `number \| [number, number]` |  |  | `16` |  |
| `direction` | `'row' \| 'column'` |  |  | `'row'` |  |
| `split` | `'vertical' \| 'horizontal'` |  |  |  |  |
| `ghost` | `boolean` |  |  | `false` |  |
| `bordered` | `boolean` |  |  | `true` |  |
| `class` | `string` |  |  | `''` |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `extra` | `Snippet` |  |  |
| `children` | `Snippet` |  |  |

### ProCardTabPane

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ProCardTabPane.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onClose` | `((key: string) => void)` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### ProDescriptionDictValue

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ProDescriptionDictValue.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `dict` | `string` | yes |  |  |  |
| `value` | `unknown` | yes |  |  |  |
| `displayMode` | `'tag' \| 'badge' \| 'text'` |  |  | `'tag'` |  |
| `fallback` | `string` |  |  | `'-'` |  |
| `ellipsis` | `boolean` |  |  | `false` |  |

### ProDescriptions

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ProDescriptions.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onedit` | `(key: string, value: unknown) => void \| Promise<void>` |  | Callback triggered when a field value is saved |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `extra` | `Snippet` |  | Extra actions slot on the top right |
| `children` | `Snippet` |  | Children slot |

#### Component Tokens

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `labelColor` | `--svadmin-descriptions-label-color` | `var(--muted-foreground)` | Descriptions field label text color |
| `contentColor` | `--svadmin-descriptions-content-color` | `var(--foreground)` | Descriptions field value text color |
| `borderColor` | `--svadmin-descriptions-border-color` | `var(--border)` | Bordered descriptions cell divider color |
| `headerBg` | `--svadmin-descriptions-header-bg` | `color-mix(in oklch, var(--muted) 40%, transparent)` | Bordered descriptions label cell background |

### ProDescriptionsItem

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ProDescriptionsItem.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `itemKey` | `string` |  |  |  |  |
| `label` | `string` | yes |  |  |  |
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

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `render` | `Snippet<[{ value: unknown; item: ProDescriptionItem; record: Record<string, unknown> }]>` |  |  |
| `children` | `Snippet` |  |  |

### ProField

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ProField.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `((val: unknown) => void)` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `render` | `Snippet<[{ text: unknown; mode: 'read' \| 'edit'; props: Record<string, unknown> }]>` |  |  |
| `renderFormItem` | `Snippet<[{ text: unknown; mode: 'read' \| 'edit'; value: unknown; onchange: (next: unknown) => void; props: Record<string, unknown> }]>` |  |  |
| `children` | `Snippet` |  |  |

### ProfileCard

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/profile/ProfileCard.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `variant` | `'default' \| 'company' \| 'gamer'` |  |  | `'default'` |  |
| `name` | `string` | yes |  |  |  |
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

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ProfilePage.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `headingLevel` | `'h1' \| 'h2'` |  |  | `'h1'` |  |

### ProfileTemplate

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/templates/ProfileTemplate.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` | yes |  |  |  |
| `description` | `string` |  |  |  |  |
| `profileData` | `UserInfoProfileData` |  |  |  |  |
| `summaryItems` | `DescriptionItem[]` |  |  |  |  |
| `activityItems` | `TimelineItem[]` |  |  |  |  |
| `projectItems` | `ProjectSummary[]` |  |  |  |  |
| `pageId` | `string` |  |  | `'profile'` |  |
| `width` | `'narrow' \| 'default' \| 'wide'` |  |  | `'wide'` |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |
| `profile` | `Snippet` |  |  |
| `activity` | `Snippet` |  |  |
| `projects` | `Snippet` |  |  |

### ProfileVariantSections

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/profile/ProfileVariantSections.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `variant` | `ProfileVariant` |  |  | `'default'` |  |

### ProForm

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/pro-form/ProForm.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onRequestError` | `((error: unknown) => void)` |  |  |
| `onFinish` | `\| ((values: Record<string, unknown>) => boolean \| Promise<boolean>) \| ((values: Record<string, unknown>) => void) \| ((values: Record<string, unknown>) => Promise<void>)` |  |  |
| `onFinishFailed` | `((errorInfo: ProFormFinishFailedInfo) => void)` |  |  |
| `onsubmit` | `\| ((values: Record<string, unknown>) => boolean \| Promise<boolean>) \| ((values: Record<string, unknown>) => void) \| ((values: Record<string, unknown>) => Promise<void>)` |  |  |
| `onValuesChange` | `((changed: Record<string, unknown>, allValues: Record<string, unknown>) => void)` |  |  |
| `onReset` | `(() => void)` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

#### Component Tokens

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `labelColor` | `--svadmin-form-label-color` | `var(--foreground)` | Form field label text color |
| `labelFontSize` | `--svadmin-form-label-font-size` | `var(--svadmin-text-body)` | Form field label font size |

### ProFormCaptcha

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ProFormCaptcha.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onGetCaptcha` | `((phone?: string) => Promise<void> \| void)` |  |  |
| `onchange` | `((value: string) => void)` |  |  |

### ProFormCascader

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/pro-form/ProFormCascader.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `((value: CascaderValue) => void)` |  |  |

### ProFormCheckbox

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/pro-form/ProFormCheckbox.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `((value: CheckboxValue) => void)` |  |  |

### ProFormColorPicker

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/pro-form/ProFormColorPicker.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `((value: string) => void)` |  |  |

### ProFormDatePicker

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/pro-form/ProFormDatePicker.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `((value: string \| null) => void)` |  |  |

### ProFormDateRangePicker

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/pro-form/ProFormDateRangePicker.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `((value: ProFormDateRangeValue) => void)` |  |  |

### ProFormDateTimePicker

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/pro-form/ProFormDateTimePicker.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `((value: string \| null) => void)` |  |  |

### ProFormDateTimeRangePicker

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/pro-form/ProFormDateTimeRangePicker.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `((value: ProFormDateTimeRangeValue) => void)` |  |  |

### ProFormDependency

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/pro-form/ProFormDependency.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `name` | `ProFormFieldName \| readonly ProFormFieldName[]` | yes |  |  |  |
| `values` | `Record<string, unknown>` |  |  |  |  |
| `clearOnChange` | `readonly ProFormFieldName[]` |  |  |  |  |
| `loadOptions` | `((watched: Record<string, unknown>, signal: AbortSignal) => Promise<unknown[]>)` |  |  |  |  |
| `debounce` | `number` |  |  |  |  |
| `ignoreFormListField` | `boolean` |  |  |  | 在 'ProFormList' 行内设为 'true' 时跨出行作用域监听顶层表单字段 |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onClearFields` | `((keys: string[]) => void)` |  |  |
| `onDependencyChange` | `((watched: Record<string, unknown>, previous: Record<string, unknown>) => void)` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet<[Record<string, unknown>, FormDependencyAsyncState]>` |  |  |

### ProFormDigit

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/pro-form/ProFormDigit.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `((value: number \| null) => void)` |  |  |

### ProFormDigitRange

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/pro-form/ProFormDigitRange.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `((value: DigitRangeValue) => void)` |  |  |

### ProFormFieldSet

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ProFormFieldSet.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `(value: unknown) => void` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet<[unknown]>` |  |  |

### ProFormFieldShell

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/pro-form/ProFormFieldShell.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet<[{ controlId: string; disabled: boolean; readonly: boolean; invalid: boolean; resolvedOptions: readonly FieldOption[]; fieldProps: Record<string, unknown>; }]>` | yes |  |
| `renderReadonly` | `Snippet<[{ value: unknown; resolvedOptions: readonly FieldOption[] }]>` |  |  |

### ProFormGroup

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ProFormGroup.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `extra` | `Snippet` |  |  |
| `children` | `Snippet` |  |  |

### ProFormList

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/pro-form/ProFormList.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onAfterAdd` | `((item: T, items: T[]) => void)` |  |  |
| `onBeforeRemove` | `((index: number, item: T) => boolean \| Promise<boolean>)` |  |  |
| `onchange` | `((items: T[]) => void)` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `itemRender` | `Snippet<[{ item: T; index: number; body: Snippet; action: Snippet }]>` |  |  |
| `itemContainerRender` | `Snippet<[{ item: T; index: number; content: Snippet }]>` |  |  |
| `children` | `Snippet<[{ item: T; index: number; remove: () => void; moveUp: () => void; moveDown: () => void; duplicate: () => void; isFirst: boolean; isLast: boolean; }]>` |  |  |

### ProFormMoney

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/pro-form/ProFormMoney.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `((value: number \| null) => void)` |  |  |

### ProFormPassword

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/pro-form/ProFormPassword.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `((value: string) => void)` |  |  |

### ProFormRadio

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/pro-form/ProFormRadio.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `((value: string) => void)` |  |  |

### ProFormRate

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/pro-form/ProFormRate.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `((value: number) => void)` |  |  |

### ProFormSegmented

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/pro-form/ProFormSegmented.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `name` | `ProFormFieldName` |  |  |  |  |
| `label` | `string` |  |  |  |  |
| `ariaLabel` | `string` |  |  |  |  |
| `tooltip` | `string` |  |  |  |  |
| `value` | `string` |  | $bindable | `undefined` |  |
| `options` | `readonly SegmentedControlItem<string>[]` | yes |  |  |  |
| `block` | `boolean` |  |  | `false` |  |
| `required` | `boolean` |  |  |  |  |
| `rules` | `readonly FormRule[]` |  |  |  |  |
| `readonly` | `boolean` |  |  |  |  |
| `disabled` | `boolean` |  |  |  |  |
| `hidden` | `boolean` |  |  |  |  |
| `width` | `ProFormFieldWidth` |  |  |  |  |
| `colProps` | `ProFormColProps` |  |  |  |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `((value: string) => void)` |  |  |

### ProFormSelect

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/pro-form/ProFormSelect.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `((value: RichSelectValue) => void)` |  |  |

### ProFormSlider

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/pro-form/ProFormSlider.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `((value: number) => void)` |  |  |

### ProFormSwitch

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/pro-form/ProFormSwitch.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `((checked: boolean) => void)` |  |  |

### ProFormText

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/pro-form/ProFormText.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `((value: string) => void)` |  |  |

### ProFormTextArea

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/pro-form/ProFormTextArea.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `((value: string) => void)` |  |  |

### ProFormTimePicker

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/pro-form/ProFormTimePicker.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `((value: string \| null) => void)` |  |  |

### ProFormTimeRangePicker

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/pro-form/ProFormTimeRangePicker.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `((value: TimeRangeValue) => void)` |  |  |

### ProFormTreeSelect

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/pro-form/ProFormTreeSelect.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `((value: TreeValue) => void)` |  |  |

### ProFormUploadButton

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/pro-form/ProFormUploadButton.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `((items: UploadItem[]) => void)` |  |  |

### ProFormUploadDragger

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/pro-form/ProFormUploadDragger.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `((items: UploadItem[]) => void)` |  |  |

### ProjectCard

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/ProjectCard.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `project` | `ProjectSummary` | yes |  |  |  |
| `progressLabel` | `string` |  |  |  |  |
| `statusLabel` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onclick` | `() => void` |  |  |

### ProjectsGrid

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/profile/ProjectsGrid.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `columns` | `2 \| 3` |  |  | `2` |  |
| `projects` | `ProjectSummary[]` |  |  | `[]` |  |

### ProList

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ItemList.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onMetaAction` | `((action: { key: string; label: string }, item: ListItem) => void)` |  |  |
| `onReachBottom` | `() => void` |  |  |
| `onSelectionChange` | `(keys: string[]) => void` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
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

### ProSkeleton

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ProSkeleton.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` |  | Content to render when loading is false |

#### Component Tokens

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `bg` | `--svadmin-skeleton-bg` | `var(--svadmin-fill-2, var(--muted))` | Skeleton placeholder base background |
| `shimmerColor` | `--svadmin-skeleton-shimmer-color` | `var(--svadmin-fill-3, var(--border))` | Skeleton animated shimmer highlight color |
| `radius` | `--svadmin-skeleton-radius` | `var(--border-radius-small, 2px)` | Skeleton block border radius |

### ProTable

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/AutoTable.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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
| `pagination` | `false \| AutoTablePaginationConfig` |  |  |  | Externally controlled pagination or pagination config |
| `sorters` | `Sort[]` |  |  |  | Externally controlled sorters |
| `initialListState` | `ListStateSnapshot` |  |  |  | 初次挂载时恢复的查询快照；优先级低于受控分页/排序和已启用的 URL 状态。 |
| `summaryColumns` | `readonly AutoTableSummaryColumn[]` |  |  |  | 声明式汇总列定义（未传 summary snippet 时生效）。 |
| `summaryFixed` | `boolean \| 'top' \| 'bottom'` |  |  |  | 汇总行吸顶/吸底固定策略（'true' 等同 ''bottom''）。 |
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
| `resizableColumns` | `boolean` |  |  |  | 启用表头拖拽调整列宽与双击重置宽度。 |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onLoad` | `((dataSource: Record<string, unknown>[]) => void)` |  | request 加载完成回调。 |
| `onRequestError` | `((error: Error) => void)` |  | request 失败或 success === false 时回调。 |
| `onExpandedRowsChange` | `(keys: (string \| number)[]) => void` |  | 展开状态变化回调，参数为记录 ID。 |
| `onListStateChange` | `((state: ListStateSnapshot) => void)` |  | 查询快照变化回调；搜索在 debounce 应用后才触发。 |
| `onColumnPinningChange` | `((pinning: SavedListViewColumnPinning) => void)` |  |  |
| `onSelectionChange` | `((selectedIds: Array<string \| number>, selection: BatchSelection) => void)` |  |  |
| `onRowReorder` | `((fromIndex: number, toIndex: number, rows: Record<string, unknown>[]) => void \| Promise<void>)` |  |  |
| `onToolbarTabChange` | `((key: string) => void)` |  |  |
| `onRowClick` | `((record: Record<string, unknown>, index: number, event: MouseEvent) => void)` |  | 行点击事件（自动忽略内部按钮/输入控件点击）。 |
| `onRowDoubleClick` | `((record: Record<string, unknown>, index: number, event: MouseEvent) => void)` |  | 行双击事件（自动忽略内部按钮/输入控件点击）。 |
| `onCellCopy` | `((tsv: string, range: GridCellRange) => void)` |  | Ctrl/Cmd+C 触发单元格选区 TSV 复制时的回调。 |

#### Snippets

| Snippet | Type | Required | Description |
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

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/profile/PublicProfilePage.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `variant` | `ProfileVariant` |  |  | `'default'` |  |
| `initialTab` | `ProfileTab` |  |  | `'projects'` |  |
| `columns` | `2 \| 3` |  |  | `2` |  |
| `showSections` | `boolean` |  |  | `false` |  |

### QRCode

Renders a QR code from the Svelte ecosystem 'qrcode' package as a crisp SVG or HiDPI Canvas, with status overlays and one-click SVG/PNG export.

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/QRCode.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `value` | `string` | yes |  |  | Content to encode. Empty content renders a neutral placeholder. |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onDownload` | `(dataUrl: string, fileName: string) => void` |  | Callback invoked with the generated data URL whenever download runs. |
| `onRefresh` | `() => void` |  | Callback when user clicks the refresh button in expired status (alias) |
| `onrefresh` | `() => void` |  | Callback when user clicks the refresh button in expired status |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `statusRender` | `Snippet<[{ status: QRCodeStatus; locale?: string }]>` |  | Custom status overlay renderer |

### QuarterPicker

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/QuarterPicker.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `value` | `unknown` |  | $bindable | `null` |  |
| `values` | `unknown` |  | $bindable | `[]` |  |

### QueryAiExplainer

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/QueryAiExplainer.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `queryText` | `string` | yes |  |  | 待解析的原始 SQL / 复杂表达式 |
| `contextName` | `string` |  |  | `'业务数据表'` | 数据表或业务实体名称，如 "订单中心财务流水" |
| `explanation` | `string` |  |  |  | 外部直接传入的已解析业务解释 |
| `loading` | `boolean` |  |  | `false` | 是否正在调用 AI 解释中 |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onexplain` | `((query: string) => Promise<string> \| string)` |  | 点击重新请求 AI 解析回调 |

### QueryBuilder

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/QueryBuilder.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `fields` | `QueryField[]` |  |  | `[]` |  |
| `initialValue` | `QueryGroup` |  |  |  |  |
| `maxDepth` | `number` |  |  | `3` |  |
| `readOnly` | `boolean` |  |  | `false` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `((value: QueryGroup) => void)` |  |  |

### QueryFilter

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/QueryFilter.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `oncollapse` | `((collapsed: boolean) => void)` |  | Callback triggered when collapsed state changes |
| `onsubmit` | `((event?: SubmitEvent, values?: Record<string, unknown>) => void)` |  | Callback triggered when search/filter form is submitted |
| `onSearch` | `((event?: SubmitEvent, values?: Record<string, unknown>) => void)` |  | Callback alias for onsubmit |
| `onFinishFailed` | `((info: ProFormFinishFailedInfo) => void)` |  | Callback triggered when validation fails |
| `onreset` | `(() => void)` |  | Callback triggered when reset button is clicked |
| `onReset` | `(() => void)` |  | Callback alias for onreset |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` |  | Content slot containing form filter items |
| `extra` | `Snippet` |  | Custom extra action buttons slot next to search/reset |
| `collapseRender` | `Snippet<[{ collapsed: boolean; toggle: () => void }]>` |  | Custom collapse toggle render snippet. |
| `footerRender` | `Snippet<[{ collapsed: boolean; loading: boolean; toggle: () => void; reset: () => void }]>` |  | Custom footer / action bar render snippet. |

#### Component Tokens

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `labelColor` | `--svadmin-form-label-color` | `var(--foreground)` | Form field label text color |
| `labelFontSize` | `--svadmin-form-label-font-size` | `var(--svadmin-text-body)` | Form field label font size |

### QuickActionDrawer

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/ActionPalette.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |  |
| `selectedRecords` | `Record<string, unknown>[]` |  |  | `[]` |  |
| `actions` | `PaletteActionItem[]` |  |  | `[ { id: 'assign', label: '批量指派负责人', category: '流转', shortcut: 'A', requiresParam: true, paramPlaceholder: '输入被指派人姓名/工号' }, { id: 'expedite', label: '标记加急处理', category: '操作', shortcut: 'E', description: '提升工单与审批优先级' }, { id: 'verify', label: '核验通过', category: '审核', shortcut: 'V', description: '批量移入已核验状态' }, { id: 'reject', label: '批量驳回', category: '审核', shortcut: 'R', danger: true, requiresParam: true, paramPlaceholder: '填写驳回原因' }, { id: 'tag', label: '添加业务标签', category: '操作', shortcut: 'T', requiresParam: true, paramPlaceholder: '标签名称' }, ]` |  |
| `placeholder` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onExecuteAction` | `((actionId: string, param?: string) => void)` |  |  |
| `onClose` | `(() => void)` |  |  |

### QuickReplyDrawer

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/CannedResponsePicker.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `templates` | `CannedTemplate[]` |  |  | `[]` | 预设话术模版列表 |
| `contextVariables` | `Record<string, string>` |  |  | `{}` | 外部注入的上下文变量，如 { customer_name: '张三', ticket_id: 'TCK-8848' } |
| `compact` | `boolean` |  |  | `false` | 是否紧凑模式 |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onselect` | `((renderedText: string, template: CannedTemplate) => void)` |  | 选定话术后的回填回调 |

### QuotaEnforcementGuard

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/TenantQuotasMatrix.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `tenantName` | `string` |  |  | `'Acme Global Group'` |  |
| `planName` | `string` |  |  | `'Enterprise Pro'` |  |
| `quotas` | `TenantQuotaItem[]` |  |  | `[ { id: 'api_calls', resourceName: '每月 API 调用次数', used: 980000, limit: 1000000, unit: '次', icon: 'api' }, { id: 'cloud_storage', resourceName: '分布式对象存储容量', used: 485, limit: 500, unit: 'GB', icon: 'storage' }, { id: 'team_seats', resourceName: '企业已分配席位', used: 48, limit: 50, unit: '人', icon: 'seats' }, { id: 'gpu_compute', resourceName: 'AI 算力点数消耗', used: 12000, limit: 12000, unit: '点', icon: 'compute' }, ]` |  |
| `title` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onUpgradePlan` | `(() => void)` |  |  |
| `onRequestQuotaIncrease` | `((quota: TenantQuotaItem) => void)` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### QuotaProgressBar

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/QuotaProgressBar.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `label` | `string` | yes |  |  | Usage metric label (e.g., 'API Requests', 'Storage') |
| `used` | `number` | yes |  |  | Current used amount |
| `total` | `number` | yes |  |  | Total allocated quota limit |
| `unit` | `string` |  |  | `''` | Metric unit suffix (e.g. 'GB', 'calls', 'seats') |
| `warningThreshold` | `number` |  |  | `0.8` | Ratio for warning state (0-1). Defaults to 0.8 (80%) |
| `criticalThreshold` | `number` |  |  | `0.95` | Ratio for critical state (0-1). Defaults to 0.95 (95%) |
| `showPercent` | `boolean` |  |  | `true` | Whether to display the percentage badge. Defaults to true |
| `formatter` | `((val: number) => string)` |  |  | `(val) => formatAdminNumber(val, { locale: null })` | Optional custom number formatter |
| `description` | `string` |  |  |  | Optional extra description or action |
| `compact` | `boolean` |  |  | `false` | Compact inline single-line display |
| `class` | `string` |  |  | `''` | Additional CSS classes |

### RadarChart

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/RadarChart.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `indicators` | `Indicator[]` | yes |  |  |  |
| `series` | `Series[]` | yes |  |  |  |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onretry` | `(() => void)` |  |  |
| `onSelect` | `(payload: { series: string; indicator: string; value: number; index: number }) => void` |  |  |

### RadialBarChart

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/RadialBarChart.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onretry` | `() => void` |  |  |

### Radio

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/RadioGroup.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `(value: T) => void` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### RadioGroup

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/RadioGroup.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `(value: T) => void` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### RadioItem

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/RadioItem.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `value` | `string \| number` |  |  |  |  |
| `checked` | `boolean` |  | $bindable | `false` |  |
| `disabled` | `boolean` |  |  | `false` |  |
| `name` | `string` |  |  |  |  |
| `label` | `string` |  |  |  |  |
| `card` | `boolean` |  |  | `false` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `(checked: boolean, value?: string \| number) => void` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### RangePicker

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/RangePicker.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `value` | `unknown` |  | $bindable | `{ start: null, end: null }` |  |

### RangeSlider

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/RangeSlider.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onChange` | `((value: RangeSliderValue) => void)` |  |  |
| `onchange` | `((value: RangeSliderValue) => void)` |  |  |
| `onChangeComplete` | `((value: RangeSliderValue) => void)` |  |  |

#### Component Tokens

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `railBg` | `--svadmin-slider-rail-bg` | `var(--svadmin-fill-3, var(--muted))` | Slider resting rail background |
| `trackBg` | `--svadmin-slider-track-bg` | `var(--primary)` | Slider active range background |
| `thumbSize` | `--svadmin-slider-thumb-size` | `14px` | Slider thumb diameter |
| `thumbBorderColor` | `--svadmin-slider-thumb-border-color` | `var(--primary)` | Slider thumb border color |

### Rate

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Rate.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `((value: number) => void)` |  |  |
| `onChange` | `((value: number) => void)` |  |  |
| `onHoverChange` | `((value: number) => void)` |  |  |

#### Component Tokens

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `starColor` | `--svadmin-rate-star-color` | `var(--color-gold-6, var(--warning))` | Filled rating star color |
| `starBg` | `--svadmin-rate-star-bg` | `var(--muted-foreground)` | Unfilled rating star color |
| `starSize` | `--svadmin-rate-star-size` | `32px` | Default rating star button dimension |
| `starGap` | `--svadmin-rate-star-gap` | `2px` | Spacing between rating stars |

### RateLimitPolicyPanel

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/RateLimitPolicyPanel.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `config` | `Partial<RateLimitPolicyConfig>` |  |  | `{}` |  |
| `title` | `string` |  |  | `'API 限流熔断与自愈治理看板'` |  |
| `subtitle` | `string` |  |  | `'集成令牌桶 QPS 限流算法、熔断器三态健康流转机及降级兜底响应策略'` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onsave` | `(config: RateLimitPolicyConfig) => void \| Promise<void>` |  |  |
| `onresetCircuitBreaker` | `() => void` |  |  |

### RatingField

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/fields/RatingField.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `value` | `number \| string \| null` |  |  |  |  |
| `max` | `number` |  |  | `5` |  |
| `showValue` | `boolean` |  |  | `false` |  |
| `size` | `RatingSize` |  |  | `'default'` |  |
| `nullLabel` | `string` |  |  | `'—'` |  |
| `class` | `string` |  |  | `''` |  |

#### Component Tokens

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `starColor` | `--svadmin-rate-star-color` | `var(--color-gold-6, var(--warning))` | Filled rating star color |
| `starBg` | `--svadmin-rate-star-bg` | `var(--muted-foreground)` | Unfilled rating star color |
| `starSize` | `--svadmin-rate-star-size` | `32px` | Default rating star button dimension |
| `starGap` | `--svadmin-rate-star-gap` | `2px` | Spacing between rating stars |

### RealtimeMonitorView

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/RealtimeMonitorView.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onswitchtoggle` | `(key: string, enabled: boolean) => void` |  | Callback when emergency switch is toggled |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `extra` | `Snippet` |  | Custom extra actions in the header |

### RecordAnnotationBox

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/ThreadedCommentDrawer.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |  |
| `recordId` | `string \| number` |  |  |  |  |
| `recordTitle` | `string` |  |  |  |  |
| `comments` | `ThreadedComment[]` |  |  | `[ { id: 'c1', author: '张合规 (Auditor)', content: '请核实该记录附带的发票抬头与税号是否与企业开票资料完全一致。', createdAt: '10 分钟前', isResolved: false, reactions: { '👍': 2 }, replies: [ { id: 'c1-1', author: '李财务 (Finance)', content: '已核验完毕，金税四期电子发票已在线核销通过。', createdAt: '2 分钟前', parentId: 'c1', reactions: { '✅': 1 }, }, ], }, ]` |  |
| `title` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onAddComment` | `((content: string, parentId?: string) => void)` |  |  |
| `onToggleReaction` | `((commentId: string, emoji: string) => void)` |  |  |
| `onToggleResolved` | `((commentId: string, resolved: boolean) => void)` |  |  |
| `onDeleteComment` | `((commentId: string) => void)` |  |  |

### RecordCompareModal

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/RecordCompareModal.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onclose` | `(() => void)` |  | Callback when user closes the modal |
| `onsync` | `((sourceRecord: Record<string, unknown>, targetRecord: Record<string, unknown>, fieldKey: string) => void)` |  | Callback when user clicks sync button from benchmark to target record |

### RecordDetailDrawer

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/RecordDetailDrawer.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `resourceName` | `string` | yes |  |  |  |
| `rendering` | `ResourceRendering` |  |  |  |  |
| `open` | `boolean` |  | $bindable | `false` |  |
| `recordId` | `string \| number` |  |  |  |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onClose` | `() => void` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `extraSections` | `Snippet` |  |  |

### RefreshButton

- Package: `@svadmin/ui/pro` · Source: `packages/ui/src/components/buttons/RefreshButton.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `resource` | `string` | yes |  |  |  |
| `label` | `string` |  |  |  |  |
| `hideText` | `boolean` |  |  | `false` |  |
| `class` | `string` |  |  | `''` |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### RegionDistributionMap

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/GeoScatterMap.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onretry` | `(() => void)` |  |  |
| `onSelectRegion` | `((region: GeoRegionData) => void)` |  |  |

### RegisterPage

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/RegisterPage.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onSuccess` | `(identifier?: string) => void` |  |  |
| `onSendCode` | `(target: string) => void \| Promise<void>` |  |  |
| `onLogin` | `() => void` |  |  |

### RegisterResultPage

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/RegisterResultPage.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` |  |  | `'Admin'` |  |
| `email` | `string` |  |  |  |  |
| `heading` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `mailboxUrl` | `string` |  |  |  |  |
| `resendCooldownSeconds` | `number` |  |  | `60` |  |
| `showAside` | `boolean` |  |  | `true` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onResend` | `(email: string) => void \| Promise<void>` |  |  |
| `onOpenMailbox` | `(email: string) => void` |  |  |
| `onBackToLogin` | `() => void` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |

### RelationField

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/fields/RelationField.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `value` | `string \| number \| null` | yes |  |  |  |
| `resourceName` | `string` |  |  |  |  |
| `displayValue` | `string` |  |  |  |  |

### RelationPicker

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/RelationPicker.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `resource` | `KnownResources` | yes |  |  |  |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `(value: string \| number \| null \| (string \| number)[]) => void` |  |  |

### ReportPrintLayout

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/PrintableReportLayout.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` | yes |  |  |  |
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

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |
| `header` | `Snippet` |  |  |
| `footer` | `Snippet` |  |  |
| `children` | `Snippet` |  |  |

### ResizableGrid

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ResizableGrid.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `(items: GridItem[]) => void` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `item` | `Snippet<[GridItem]>` |  | Renders each cell's content. Falls back to 'children'. |
| `children` | `Snippet` |  |  |

### ResizableSplitter

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/ResizableSplitter.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `direction` | `'horizontal' \| 'vertical'` |  |  | `'horizontal'` |  |
| `initialSizes` | `[number, number]` |  |  | `[50, 50]` |  |
| `minSizes` | `[number, number]` |  |  | `[15, 15]` |  |
| `maxSizes` | `[number, number]` |  |  | `[85, 85]` |  |
| `storageKey` | `string` |  |  |  |  |
| `collapsible` | `boolean` |  |  | `true` |  |
| `gutterSize` | `number` |  |  | `8` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onResize` | `(sizes: [number, number]) => void` |  |  |
| `onCollapse` | `(collapsedPane: 'first' \| 'second' \| null) => void` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `firstPane` | `Snippet` |  |  |
| `secondPane` | `Snippet` |  |  |

### ResizeBox

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ResizeBox.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onMovingStart` | `() => void` |  |  |
| `onMoving` | `(size: { width: number; height: number }) => void` |  |  |
| `onMovingEnd` | `() => void` |  |  |
| `onResizeObserved` | `(size: { width: number; height: number }) => void` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `resizeIcons` | `Snippet<[{ direction: 'left' \| 'right' \| 'top' \| 'bottom' \| 'corner' }]>` |  |  |
| `resizeTriggers` | `Snippet<[{ direction: 'left' \| 'right' \| 'top' \| 'bottom' \| 'corner' }]>` |  |  |
| `children` | `Snippet` |  |  |

### ResourceAccessGuard

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ResourceAccessGuard.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `resourceName` | `string` | yes |  |  |  |
| `action` | `Action` | yes |  |  |  |
| `id` | `string \| number` |  |  |  |  |
| `requireSourceRead` | `boolean` |  |  | `false` |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` | yes |  |

### ResourceCapacityPredictor

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/SystemCapacityForecastCard.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `resourceName` | `string` |  |  |  |  |
| `currentUsage` | `number` |  |  | `920` |  |
| `hardLimit` | `number` |  |  | `1000` |  |
| `unit` | `string` |  |  | `'GB'` |  |
| `historicalPoints` | `CapacityMetricPoint[]` |  |  | `defaultStarterPoints` |  |
| `estimatedDaysRemaining` | `number` |  |  | `14` |  |
| `growthRateDaily` | `number` |  |  | `1.8` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onrequestupgrade` | `(() => void)` |  |  |

### ResourceInferencer

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ResourceInferencer.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `resourceName` | `string` | yes |  |  |  |
| `class` | `string` |  |  | `''` |  |

### ResourceOperationsPage

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ResourceOperationsPage.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `resourceName` | `string` | yes |  |  |  |
| `rendering` | `ResourceRendering` |  |  |  |  |
| `eyebrow` | `string` | yes |  |  |  |
| `title` | `string` | yes |  |  |  |
| `description` | `string` | yes |  |  |  |
| `actionLabel` | `string` | yes |  |  |  |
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

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ResourceOverview.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` |  |  |  |  |

### Result

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Result.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `status` | `ResultStatus` |  |  | `"info"` |  |
| `title` | `string \| Snippet` |  |  |  |  |
| `subtitle` | `string \| Snippet` |  |  |  |  |
| `subTitle` | `string \| Snippet` |  |  |  |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<"Result">>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<"Result">>` |  |  |  |  |
| `style` | `string` |  |  |  |  |
| `class` | `string` |  |  | `""` |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `icon` | `Snippet` |  |  |
| `extra` | `Snippet` |  |  |
| `children` | `Snippet` |  |  |

### ResultPage

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ResultPage.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `status` | `ResultStatus` |  |  | `'success'` | 业务结果或异常状态类型，默认 'success' |
| `title` | `string` | yes |  |  | 大号主标题，如 "订单提交成功" 或 "无权访问此页面" |
| `description` | `string` |  |  |  | 详细描述说明或提示信息 |
| `primaryActionText` | `string` |  |  |  | 主要操作按钮文案（如 "返回工作台"、"重新提交"） |
| `secondaryActionText` | `string` |  |  |  | 次要操作按钮文案（如 "查看详情"、"返回上一页"） |
| `layout` | `'page' \| 'card'` |  |  | `'card'` | 布局形态：'page'（页面级全宽居中）或 'card'（卡片容器内嵌），默认 'card' |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onPrimaryAction` | `(() => void)` |  | 主要操作按钮点击回调 |
| `onSecondaryAction` | `(() => void)` |  | 次要操作按钮点击回调 |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  | 自定义操作按钮区域插槽 |
| `children` | `Snippet` |  | 关联业务信息或补充详情插槽（如订单明细卡片、审批人流水等） |

### ResultTemplate

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/templates/ResultTemplate.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `status` | `ResultStatus` | yes |  |  |  |
| `title` | `string` | yes |  |  |  |
| `subtitle` | `string` |  |  |  |  |
| `detailItems` | `DescriptionItem[]` |  |  |  |  |
| `failureReasons` | `Array<ResultFailureReason \| string>` |  |  |  |  |
| `failureReasonsTitle` | `string` |  |  |  |  |
| `primaryAction` | `{ label: string; onclick: () => void }` |  |  |  |  |
| `secondaryAction` | `{ label: string; onclick: () => void }` |  |  |  |  |
| `pageId` | `string` |  |  | `'result'` |  |
| `class` | `string` |  |  | `''` |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |
| `details` | `Snippet` |  |  |

### RetryTaskButton

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/RetryTaskButton.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `taskId` | `string` | yes |  |  |  |
| `taskProvider` | `import('@svadmin/core').TaskProvider` |  |  |  |  |
| `disabled` | `boolean` |  |  | `false` |  |
| `variant` | `import('./ui/button/index.js').ButtonVariant` |  |  | `'outline'` |  |
| `size` | `import('./ui/button/index.js').ButtonSize` |  |  | `'sm'` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onSuccess` | `() => void` |  |  |
| `onError` | `(error: unknown) => void` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `import('svelte').Snippet` |  |  |

### Ribbon

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Ribbon.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `text` | `string \| Snippet` |  |  |  | Text or content snippet displayed in the ribbon |
| `color` | `'primary' \| 'success' \| 'warning' \| 'destructive' \| 'info' \| 'purple' \| 'pink' \| string` |  |  | `'primary'` | Preset color theme or custom CSS color string |
| `placement` | `RibbonPlacement` |  |  | `'end'` | Placement position of ribbon on container |
| `class` | `string` |  |  | `''` | Additional CSS classes for root container |
| `ribbonClass` | `string` |  |  | `''` | Additional CSS classes for ribbon badge |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` |  | Wrapped child element or card |

### RichSelect

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/RichSelect.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `id` | `string` |  |  |  |  |
| `value` | `RichSelectValue` |  | $bindable |  |  |
| `defaultValue` | `RichSelectValue` |  |  |  |  |
| `options` | `readonly SelectOptionInput[]` |  |  |  |  |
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
| `placeholder` | `string` |  |  |  |  |
| `emptyText` | `string` |  |  |  |  |
| `notFoundContent` | `string` |  |  |  |  |
| `ariaLabel` | `string` |  |  |  |  |
| `open` | `boolean` |  | $bindable | `undefined` |  |
| `defaultOpen` | `boolean` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'Select'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'Select'>>` |  |  |  |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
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

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `prefix` | `Snippet` |  |  |
| `suffixIcon` | `Snippet` |  |  |
| `header` | `Snippet` |  |  |
| `footer` | `Snippet` |  |  |
| `dropdownRender` | `Snippet<[Snippet]>` |  |  |
| `renderOption` | `Snippet<[SelectOptionItem, boolean]>` |  |  |
| `renderTag` | `Snippet<[{ value: string \| number; label: string; closable: boolean; onClose: () => void }]>` |  |  |

#### Component Tokens

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `bg` | `--svadmin-select-bg` | `var(--svadmin-fill-2, var(--muted))` | Select trigger background |
| `hoverBg` | `--svadmin-select-hover-bg` | `var(--svadmin-fill-3, var(--border))` | Select trigger hover background |
| `radius` | `--svadmin-select-radius` | `var(--border-radius-small, 2px)` | Select trigger border radius |
| `optionHeight` | `--svadmin-select-option-height` | `2.25rem` | Dropdown option row height |
| `optionHoverBg` | `--svadmin-select-option-hover-bg` | `var(--muted)` | Dropdown option hover background |
| `optionSelectedBg` | `--svadmin-select-option-selected-bg` | `var(--accent)` | Dropdown option selected background |

### RichTextField

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/fields/RichTextField.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `value` | `string \| null` | yes |  |  |  |
| `maxLength` | `number` |  |  | `200` |  |

### RingProgress

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/RingProgress.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onretry` | `(() => void)` |  |  |

### RolePermissionComparator

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/RolePermissionComparator.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `roleId` | `string` |  |  | `'finance_auditor'` |  |
| `roleName` | `string` |  |  | `'财务审核专员'` |  |
| `changes` | `ResourcePermissionDiff[]` |  |  | `[ { resource: 'financial_ledger', resourceLabel: '财务账目明细', action: 'export', previousAllowed: false, currentAllowed: true, isHighRisk: true }, { resource: 'financial_ledger', resourceLabel: '财务账目明细', action: 'delete', previousAllowed: false, currentAllowed: true, isHighRisk: true }, { resource: 'customer_contact', resourceLabel: '客户联系方式', action: 'read', previousAllowed: true, currentAllowed: true }, { resource: 'customer_contact', resourceLabel: '客户联系方式', action: 'update', previousAllowed: false, currentAllowed: true }, ]` |  |
| `title` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onConfirmChanges` | `((payload: PermissionChangeAuditPayload) => void \| Promise<void>)` |  |  |

### RolePermissionSandbox

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/PermissionSimulator.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `users` | `SimulationTargetUser[]` |  |  | `[ { id: 'usr-fin-01', name: '李思远 (财务主管)', department: '财务结算中心', level: 'M2', securityClearance: 'L3', roles: ['财务经理', '资金调度员'], simulatedIp: '192.168.10.42 (内网专用专线)', isWorkingHours: true, }, { id: 'usr-dev-02', name: '王小磊 (初级开发工程师)', department: '技术工程部', level: 'P5', securityClearance: 'L1', roles: ['研发人员'], simulatedIp: '10.8.0.55 (本地测试网段)', isWorkingHours: true, }, { id: 'usr-sec-03', name: '赵宏 (合规安全总监)', department: '信息安全合规处', level: 'D1', securityClearance: 'L4', roles: ['合规审计员', '安全网关主管'], simulatedIp: '192.168.1.1 (机房管理骨干网)', isWorkingHours: false, }, ]` |  |
| `selectedUserId` | `string` |  | $bindable | `'usr-fin-01'` |  |
| `title` | `string` |  |  | `'角色与多维属性权限模拟沙箱 (Permission Simulator)'` |  |
| `description` | `string` |  |  | `'无需换号登录，直接以指定员工身份模拟其可访问菜单、高危动作裁决与行级数据范围'` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onSimulate` | `((user: SimulationTargetUser) => void)` |  |  |

### RoleSwitcher

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/RoleSwitcher.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `roles` | `RoleItem[]` |  |  | `[ { key: 'super_admin', label: '超级管理员', description: '系统最高权限，具备所有模块的写操作、系统审计与多租户管理权限', permissions: ['system:write', 'user:admin', 'audit:export', 'tenant:full'], tenant: '全平台 (Root)', badge: '全量', }, { key: 'operator', label: '运营专家', description: '负责业务数据运营、活动流转与内容审核，不可修改核心系统配置', permissions: ['order:read', 'order:audit', 'marketing:write', 'content:publish'], tenant: '华东大区运营中心', }, { key: 'developer', label: '研发技术专员', description: '拥有 API 网关配置、自动化脚本调试与系统监控诊断权限', permissions: ['gateway:config', 'monitor:read', 'devtools:debug'], tenant: '技术工程部', }, { key: 'auditor', label: '合规审计员', description: '仅具备全局只读与全量不可篡改审计日志导出检索权限', permissions: ['audit:read', 'audit:export', 'log:immutable'], tenant: '风险与合规法务组', badge: '只读', }, { key: 'guest', label: '访客体验角色', description: '仅用于公共视图预览，受限于最低数据展示策略', permissions: ['public:view'], tenant: '演示沙盒环境', disabled: false, }, ]` | List of available mock roles |
| `activeRole` | `string` |  |  | `'super_admin'` | Currently active role key |
| `title` | `string` |  |  | `'角色与权限模拟器'` | Title shown in the role switcher drawer/popover |
| `triggerText` | `string` |  |  |  | Trigger button label override |
| `compact` | `boolean` |  |  | `false` | Compact mode (icon or minimal badge only) |
| `class` | `string` |  |  | `''` | Additional CSS classes |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onroleswitch` | `(role: RoleItem) => void` |  | Callback when a role is selected |
| `onreset` | `() => void` |  | Callback when reset to standard role |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `extra` | `Snippet` |  | Custom extra action in footer |

### RoseChart

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/RoseChart.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onretry` | `(() => void)` |  |  |
| `onSelect` | `(slice: Slice, index: number) => void` |  |  |

### RouteAccessGuard

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/RouteAccessGuard.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `resource` | `string` |  |  |  |  |
| `action` | `Action` |  |  | `'list'` |  |
| `id` | `string \| number` |  |  |  |  |
| `access` | `string \| readonly string[]` |  |  |  |  |
| `accessAll` | `readonly string[]` |  |  |  |  |
| `accessAny` | `readonly string[]` |  |  |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` | yes |  |

### Row

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Row.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `gutter` | `GutterInput \| [GutterInput, GutterInput]` |  |  | `'md'` |  |
| `align` | `'start' \| 'center' \| 'end' \| 'stretch' \| 'top' \| 'middle' \| 'bottom'` |  |  | `'stretch'` |  |
| `justify` | `'start' \| 'center' \| 'end' \| 'between' \| 'around' \| 'space-between' \| 'space-around'` |  |  | `'start'` |  |
| `wrap` | `boolean` |  |  | `true` |  |
| `class` | `string` |  |  | `''` |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### RowActions

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/RowActions.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `actions` | `RowActionItem[]` |  |  | `[]` |  |
| `maxVisible` | `number` |  |  | `2` |  |
| `moreLabel` | `string` |  |  |  |  |
| `ref` | `unknown` |  | $bindable | `null` |  |
| `class` | `unknown` |  |  |  |  |
| `onkeydown` | `unknown` |  |  |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |
| `moreContent` | `Snippet` |  |  |

### RowLevelSecurityEditor

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/DataScopeRuleEditor.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `roleName` | `string` |  |  | `'华东大区销售经理'` |  |
| `resources` | `Array<{ key: string; label: string }>` |  |  | `[ { key: 'orders', label: '财务与交易订单' }, { key: 'customers', label: '客户资产档案' }, { key: 'contracts', label: '商务合同管理' }, ]` |  |
| `initialRules` | `DataScopeRule[]` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `((rules: DataScopeRule[]) => void)` |  |  |

### RuleExpressionBuilder

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/RuleExpressionBuilder.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `fields` | `RuleFieldOption[]` |  |  | `[ { key: 'order.amount', label: '订单金额', type: 'number' }, { key: 'user.level', label: '会员等级', type: 'string' }, { key: 'user.riskScore', label: '风险评分', type: 'number' }, { key: 'order.status', label: '订单状态', type: 'string' }, ]` |  |
| `rootGroup` | `RuleGroupNode` |  |  | `{ id: 'root', type: 'group', combinator: 'and', not: false, children: [ { id: 'r1', type: 'leaf', field: 'order.amount', operator: 'gt', value: '5000' }, { id: 'r2', type: 'leaf', field: 'user.level', operator: 'in', value: 'VIP, SVIP' }, ], }` |  |
| `title` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onChange` | `((root: RuleGroupNode, naturalText: string) => void)` |  |  |

### SafeDeleteConfirm

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/SafeDeleteConfirm.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |  |
| `targetName` | `string` | yes |  |  |  |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onconfirm` | `(() => void \| Promise<void>)` |  |  |
| `oncancel` | `(() => void)` |  |  |

### SankeyChart

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/SankeyChart.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `nodes` | `SankeyNode[]` |  |  | `[]` |  |
| `links` | `SankeyLink[]` |  |  | `[]` |  |
| `title` | `string` |  |  |  |  |
| `height` | `number` |  |  | `300` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onSelectNode` | `((node: SankeyNode) => void)` |  |  |

### SaveButton

- Package: `@svadmin/ui/pro` · Source: `packages/ui/src/components/buttons/SaveButton.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `loading` | `boolean` |  |  | `false` |  |
| `label` | `string` |  |  |  |  |
| `hideText` | `boolean` |  |  | `false` |  |
| `type` | `'submit' \| 'button'` |  |  | `'submit'` |  |
| `class` | `string` |  |  | `''` |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### SavedViewsMenu

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/SavedViewsMenu.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `savedViews` | `SavedViewsController` | yes |  |  | 由 createSavedListViews 创建；菜单只负责交互，查询与持久化仍由宿主控制。 |
| `disabled` | `boolean` |  |  | `false` |  |
| `class` | `string` |  |  | `''` |  |

### ScatterChart

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/ScatterChart.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onBrushSelect` | `(points: ScatterPoint[]) => void` |  |  |
| `onretry` | `() => void` |  |  |
| `onSelect` | `(point: ScatterPoint, index: number) => void` |  |  |

### ScheduledJobManager

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/ScheduledJobManager.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `jobs` | `ScheduledJobItem[]` |  |  | `[ { id: 'job-settle', name: '夜间财务自动化对账清算', cron: '0 2 * * *', nextRunText: '04:12:30 后触发', lastRunText: '今日 02:00 (成功)', status: 'active', durationMs: 1420 }, { id: 'job-backup', name: '全量分布式冷备份快照', cron: '0 4 * * 0', nextRunText: '3天后触发', lastRunText: '上周日 04:00 (成功)', status: 'active', durationMs: 84000 }, { id: 'job-es-sync', name: '搜索引擎全量增量索引同步', cron: '*/30 * * * *', nextRunText: '12分钟后触发', lastRunText: '18分钟前 (成功)', status: 'active', durationMs: 380 }, { id: 'job-report', name: '周报分析预聚合计算', cron: '0 8 * * 1', nextRunText: '暂停中', lastRunText: '前天 08:00 (失败)', status: 'paused' }, ]` |  |
| `title` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onTriggerJob` | `((job: ScheduledJobItem) => void \| Promise<void>)` |  |  |
| `onToggleJobStatus` | `((job: ScheduledJobItem, newStatus: ScheduledJobStatus) => void)` |  |  |
| `onViewLogs` | `((job: ScheduledJobItem) => void)` |  |  |

### SchemaVisualModeler

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/SchemaVisualModeler.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `resourceName` | `string` |  |  | `'Customer'` |  |
| `initialFields` | `SchemaFieldModel[]` |  |  | `[ { key: 'id', label: 'ID', type: 'number', required: true, filterable: true, sortable: true }, { key: 'name', label: 'Name', type: 'text', required: true, filterable: true, sortable: true }, { key: 'email', label: 'Email', type: 'text', required: false, filterable: true, sortable: false }, ]` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onSaveSchema` | `((resourceName: string, fields: SchemaFieldModel[]) => void)` |  |  |

### ScreenAntiLeakGuard

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/ScreenAntiLeakGuard.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `text` | `string` |  |  | `'机密数据 · 严禁拍照'` |  |
| `subtext` | `string` |  |  | `'保密审计中 · 泄漏追责'` |  |
| `rotate` | `number` |  |  | `-22` |  |
| `opacity` | `number` |  |  | `0.08` |  |
| `active` | `boolean` |  |  | `true` |  |
| `autoHeal` | `boolean` |  |  | `true` |  |
| `class` | `string` |  |  | `''` |  |

### ScreenLock

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/LockScreen.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `locked` | `boolean` |  | $bindable | `false` |  |
| `user` | `LockScreenUser` |  |  | `{ name: 'Admin', role: 'Administrator' }` |  |
| `idleTimeout` | `number` |  |  | `0` |  |
| `showTrigger` | `boolean` |  |  | `false` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onUnlock` | `(password: string) => Promise<boolean> \| boolean` |  |  |
| `onLock` | `() => void` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### ScrollableTable

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ScrollableTable.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `class` | `string` |  |  | `''` |  |
| `scrollMode` | `ScrollMode` |  |  | `'page'` | 'contained' limits vertical height and keeps the table header visible. |
| `scrollbarPlacement` | `ScrollbarPlacement` |  |  | `'bottom'` | Place the mirrored horizontal scrollbar above or below the viewport. |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` | yes |  |

### SearchListTemplate

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/templates/SearchListTemplate.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` | yes |  |  |  |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onParamsChange` | `((params: SearchListRequestParams) => void)` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |
| `filters` | `Snippet` |  |  |
| `tabs` | `Snippet` |  |  |
| `items` | `Snippet` |  |  |
| `footer` | `Snippet` |  |  |

### SearchTableTemplate

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/templates/SearchTableTemplate.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` | yes |  |  |  |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onRefresh` | `() => void` |  |  |
| `onSelectionChange` | `(keys: string[]) => void` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |
| `filters` | `Snippet` |  |  |
| `bulkActions` | `Snippet` |  |  |
| `metrics` | `Snippet` |  |  |
| `table` | `Snippet` |  |  |
| `pagination` | `Snippet` |  |  |
| `footer` | `Snippet` |  |  |

### SearchTableToolbar

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/TableToolbar.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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
| `class` | `string` |  |  | `""` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onrefresh` | `() => void` |  |  |
| `ondensitychange` | `(density: "default" \| "compact") => void` |  |  |
| `oncolumnschange` | `(columns: ColumnItem[]) => void` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |
| `extra` | `Snippet` |  |  |
| `children` | `Snippet` |  |  |

### SecretVaultManager

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/EnvVariableEditor.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `environment` | `string` |  |  | `'production'` |  |
| `initialVariables` | `EnvVariableItem[]` |  |  | `[ { key: 'DATABASE_URL', value: 'postgresql://postgres:secret@db.internal:5432/app', isSecret: true }, { key: 'STRIPE_SECRET_KEY', value: 'mock_secret_key_demo_placeholder', isSecret: true }, { key: 'NEXT_PUBLIC_APP_URL', value: 'https://svadmin.example.com', isSecret: false }, { key: 'PORT', value: '3000', isSecret: false }, ]` |  |
| `title` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onSaveEnv` | `((variables: Record<string, string>, environment: string) => void)` |  |  |

### SectionHeader

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/SectionHeader.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` | yes |  |  |  |
| `description` | `string` |  |  |  |  |
| `id` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |
| `classNames` | `ProductSectionClassNames` |  |  |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |

### SecureDataExporter

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/SecureDataExporter.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `data` | `Record<string, unknown>[]` |  |  | `[]` |  |
| `columns` | `ExportColumnDef[]` |  |  | `[]` |  |
| `fileName` | `string` |  |  | `'export_records'` |  |
| `operatorId` | `string` |  |  | `'USER-9527'` |  |
| `operatorName` | `string` |  |  | `'张财务 (Finance Lead)'` |  |
| `title` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onExportAuditRecord` | `((audit: ExportAuditPayload) => void \| Promise<void>)` |  |  |

### SecurityAuditTimeline

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/AuditTrailInspector.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `events` | `AuditEventItem[]` |  |  | `[ { id: 'evt-aud-1091', timestamp: '2026-11-12 10:24:18', actor: { id: 'usr-981', name: '李思远 (运营主管)', email: 'siyuan.li@example.com', ip: '192.168.10.42', role: 'SecOps Auditor' }, action: 'tenant_switch', actionLabel: '切换工作区租户', resource: 'TenantContext', resourceId: 'tenant-east-02', tenantId: 'tenant-east-02', tenantName: '华东大区创新科技中心', severity: 'info', status: 'success', traceId: 'trc-9821-fa44-a1', details: { previousTenant: 'tenant-corp-01', switchedAt: '2026-11-12T10:24:18Z' }, }, { id: 'evt-aud-1090', timestamp: '2026-11-12 09:58:30', actor: { id: 'usr-412', name: '赵宏 (财务总监)', email: 'hong.zhao@example.com', ip: '10.8.0.12', role: 'Finance Admin' }, action: 'permission_grant', actionLabel: '跨组织提权审批', resource: 'RolePermission', resourceId: 'role-treasury-lead', tenantId: 'tenant-corp-01', tenantName: '星谷数智总集团', severity: 'critical', status: 'success', traceId: 'trc-8820-cb91-e4', changes: [ { field: 'payments:execute', label: '资金支付执行权', before: false, after: true }, { field: 'export:unmasked', label: '银行流水明细导出', before: 'masked', after: 'full_plaintext' }, ], }, { id: 'evt-aud-1089', timestamp: '2026-11-12 09:12:05', actor: { id: 'usr-unknown', name: '未知外网主机', email: 'guest@external.net', ip: '203.0.113.88', role: 'Anonymous' }, action: 'bulk_delete', actionLabel: '尝试物理清空审计库', resource: 'AuditArchiveStore', resourceId: 'store-db-archive-2025', tenantId: 'tenant-corp-01', tenantName: '星谷数智总集团', severity: 'critical', status: 'blocked', traceId: 'trc-blk-3310-xx', details: { reason: '触发不可逆双人复核门禁与防篡改规则拦截', blockCode: 'GATE_DUAL_AUTH_REQUIRED' }, }, { id: 'evt-aud-1088', timestamp: '2026-11-12 08:30:00', actor: { id: 'usr-104', name: '王敏 (数据专员)', email: 'min.wang@example.com', ip: '192.168.1.105', role: 'Data Operator' }, action: 'data_export', actionLabel: '大批量工单全字段导出', resource: 'WorkOrderBatch', resourceId: 'batch-202611-q4', tenantId: 'tenant-east-02', tenantName: '华东大区创新科技中心', severity: 'warning', status: 'success', traceId: 'trc-exp-7712-bb', details: { recordCount: 14200, format: 'XLSX_SECURE', watermarkAttached: true }, }, ]` |  |
| `isLoading` | `boolean` |  |  | `false` |  |
| `title` | `string` |  |  | `'全局操作审计追踪中心 (Audit Trail)'` |  |
| `description` | `string` |  |  | `'实时捕获跨租户切换、高危指令、权限提权与数据流转审计事件'` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onRefresh` | `(() => void \| Promise<void>)` |  |  |
| `onExport` | `((events: AuditEventItem[]) => void)` |  |  |
| `onViewDetail` | `((event: AuditEventItem) => void)` |  |  |

### SecurityEventTable

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/SecurityEventTable.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/SecuritySettings.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `headingLevel` | `'h1' \| 'h2'` |  |  | `'h1'` |  |

### Segmented

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/SegmentedControl.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `options` | `readonly SegmentedControlItem<T>[]` | yes |  |  |  |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onChange` | `(value: T) => void` |  |  |
| `onchange` | `(value: T) => void` |  |  |

### SegmentedControl

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/SegmentedControl.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `options` | `readonly SegmentedControlItem<T>[]` | yes |  |  |  |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onChange` | `(value: T) => void` |  |  |
| `onchange` | `(value: T) => void` |  |  |

### SelectField

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/fields/SelectField.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `value` | `string \| number \| null` | yes |  |  |  |
| `options` | `{ label: string; value: string \| number }[]` |  |  |  |  |

### SensitiveDataMask

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/SensitiveDataMask.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `value` | `string \| number \| null` |  |  | `''` |  |
| `type` | `MaskType` |  |  | `'phone'` |  |
| `maskPattern` | `((val: string) => string)` |  |  |  |  |
| `allowUnmask` | `boolean` |  |  | `true` |  |
| `defaultMasked` | `boolean` |  |  | `true` |  |
| `allowCopy` | `boolean` |  |  | `true` |  |
| `copyMode` | `CopyMode` |  |  | `'raw'` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onReveal` | `(() => boolean \| Promise<boolean>)` |  |  |
| `onUnmask` | `(() => void \| Promise<void>)` |  |  |
| `onCopy` | `((copiedText: string) => void)` |  |  |

### SensitiveWordAuditor

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/SensitiveWordAuditor.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `words` | `SensitiveWordItem[]` |  |  | `[]` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onSaveWords` | `(words: SensitiveWordItem[]) => void` |  |  |

### ServerStatusGrid

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/ServerStatusGrid.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` |  |  | `'服务集群健康度全景网格'` |  |
| `nodes` | `ServerNode[]` |  |  | `[]` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onselectnode` | `((node: ServerNode) => void)` |  |  |

### ServiceDeskTicketCard

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/ServiceDeskTicketCard.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `ticketId` | `string` | yes |  |  | 工单唯一编号，如 "TCK-20261114-8848" |
| `title` | `string` | yes |  |  | 工单主题标题 |
| `description` | `string` |  |  |  | 工单概要详情或描述 |
| `priority` | `TicketPriority` |  |  | `'P2'` | 工单优先级 |
| `status` | `TicketStatus` |  |  | `'in_progress'` | 工单流转状态 |
| `categoryTags` | `string[]` |  |  | `[]` | 业务分类/服务目录标签，如 ["财务开票", "企业发票"] |
| `reporter` | `TicketActor` | yes |  |  | 提单人信息 |
| `assignee` | `TicketActor` |  |  |  | 当前指派处理人 |
| `collaborators` | `TicketActor[]` |  |  | `[]` | 协同参与者列表 |
| `sla` | `SlaInfo` |  |  |  | SLA 承诺信息 |
| `createdAt` | `string` |  |  | `'刚刚'` | 创建时间说明或 ISO 字符串 |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onclick` | `(() => void)` |  | 点击卡片查看详情回调 |
| `onreassign` | `(() => void)` |  | 快捷转派处理人回调 |
| `onresolve` | `(() => void)` |  | 快捷结单回调 |
| `onurge` | `(() => void)` |  | 快捷催办回调 |

### ServiceHealthGrid

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/ClusterTopologyGraph.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `nodes` | `ClusterTopologyNode[]` |  |  | `[ { id: 'gw', label: 'API Gateway', type: 'gateway', health: 'healthy', qps: 14200, latencyMs: 8, instances: 4 }, { id: 'auth-svc', label: 'Auth Service', type: 'service', health: 'healthy', qps: 4500, latencyMs: 14, instances: 3 }, { id: 'order-svc', label: 'Order Service', type: 'service', health: 'degraded', qps: 6200, latencyMs: 84, errorRate: 2.1, instances: 6 }, { id: 'pay-svc', label: 'Payment Gateway', type: 'service', health: 'healthy', qps: 1800, latencyMs: 32, instances: 2 }, { id: 'pg-main', label: 'PostgreSQL Primary', type: 'database', health: 'healthy', qps: 8200, latencyMs: 4, instances: 1 }, { id: 'redis-cache', label: 'Redis Cluster', type: 'cache', health: 'healthy', qps: 22000, latencyMs: 1, instances: 6 }, ]` |  |
| `edges` | `ClusterTopologyEdge[]` |  |  | `[ { source: 'gw', target: 'auth-svc', qps: 4500 }, { source: 'gw', target: 'order-svc', qps: 6200 }, { source: 'order-svc', target: 'pay-svc', qps: 1800 }, { source: 'order-svc', target: 'pg-main', qps: 8200 }, { source: 'auth-svc', target: 'redis-cache', qps: 12000 }, ]` |  |
| `title` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onNodeSelect` | `((node: ClusterTopologyNode) => void)` |  |  |
| `onRestartNode` | `((node: ClusterTopologyNode) => void)` |  |  |

### SessionTimeoutGuard

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/SessionTimeoutGuard.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `timeoutMinutes` | `number` |  |  | `15` | Inactivity threshold in minutes (default: 15) |
| `warningSeconds` | `number` |  |  | `60` | Warning countdown window in seconds (default: 60) |
| `enabled` | `boolean` |  |  | `true` | Whether monitoring is actively enabled (default: true) |
| `title` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `extendText` | `string` |  |  |  |  |
| `lockText` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onTimeout` | `(() => void)` |  |  |
| `onExtend` | `(() => void)` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |
| `modal` | `Snippet<[{ remainingSeconds: number; extend: () => void; lockNow: () => void }]>` |  |  |

### SettingsFieldRow

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/SettingsFieldRow.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `label` | `string` | yes |  |  |  |
| `description` | `string` |  |  |  |  |
| `controlId` | `string` |  |  |  |  |
| `separated` | `boolean` |  |  | `false` |  |
| `class` | `string` |  |  | `''` |  |
| `classNames` | `ProductSettingsRowClassNames` |  |  |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `control` | `Snippet` | yes |  |

### SettingsGroup

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/SettingsGroup.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` | yes |  |  |  |
| `description` | `string` |  |  |  |  |
| `headingLevel` | `'h2' \| 'h3'` |  |  | `'h2'` |  |
| `class` | `string` |  |  | `''` |  |
| `bodyClass` | `string` |  |  | `''` |  |
| `classNames` | `ProductSettingsClassNames` |  |  |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |
| `children` | `Snippet` | yes |  |

### SettingsPage

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/SettingsPage.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `preferencesProvider` | `import('./NotificationsSettings.svelte').NotificationPreferencesProvider` |  |  |  |  |
| `customSections` | `SettingsSection[]` |  |  |  |  |

#### Snippets

| Snippet | Type | Required | Description |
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

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/account/SettingsPlainPage.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `preferencesProvider` | `import('../NotificationsSettings.svelte').NotificationPreferencesProvider` |  |  |  |  |

### ShiftScheduler

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/ShiftScheduler.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `staffList` | `StaffMember[]` |  |  | `[]` | 参与排班人员列表 |
| `shiftTypes` | `ShiftType[]` |  |  | `[]` | 可选班次类型定义 |
| `assignments` | `ShiftAssignment[]` |  |  |  | 初始排班结果 |
| `startDate` | `string` |  |  |  | 起始基准日期 (YYYY-MM-DD)，默认今天所在的周一 |
| `maxWeeklyHours` | `number` |  |  | `40` | 每周最大合规出勤工时上限，默认 40 |
| `maxConsecutiveDays` | `number` |  |  | `6` | 最大连续上班天数上限，默认 6 |
| `disabled` | `boolean` |  |  | `false` | 是否只读禁用 |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `((assignments: ShiftAssignment[]) => void)` |  | 排班变动回调 |

### ShowButton

- Package: `@svadmin/ui/pro` · Source: `packages/ui/src/components/buttons/ShowButton.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `resource` | `string` | yes |  |  |  |
| `recordItemId` | `string \| number` | yes |  |  |  |
| `label` | `string` |  |  |  |  |
| `hideText` | `boolean` |  |  | `false` |  |
| `accessControl` | `ButtonAccessControl` |  |  | `{ enabled: true, hideIfUnauthorized: true }` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onBeforeNavigate` | `(navigate: () => void) => void` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### ShowInferencer

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ShowInferencer.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `resourceName` | `string` | yes |  |  |  |
| `rendering` | `ResourceRendering` |  |  |  |  |
| `id` | `string \| number` |  |  |  | Optional explicit id; defaults to the value parsed from the URL. |
| `class` | `string` |  |  | `''` |  |

### ShowPage

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ShowPage.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `resourceName` | `string` | yes |  |  |  |
| `rendering` | `ResourceRendering` |  |  |  |  |
| `id` | `string \| number` | yes |  |  |  |
| `layout` | `'list' \| 'grid'` |  |  | `'list'` |  |
| `columns` | `1 \| 2 \| 3 \| 4` |  |  | `2` |  |
| `bordered` | `boolean` |  |  | `false` |  |
| `class` | `string` |  |  | `''` |  |
| `returnTo` | `string` |  |  |  | 宿主明确提供来源时优先使用，拒绝外部地址。 |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onBack` | `() => void` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `headerActions` | `Snippet` |  |  |
| `children` | `Snippet` |  |  |

### Sidebar

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Sidebar.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `collapsed` | `boolean` | yes |  |  |  |
| `identity` | `Identity \| null` | yes |  |  |  |
| `title` | `string` | yes |  |  |  |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onToggle` | `() => void` | yes |  |
| `onLogout` | `() => void` | yes |  |
| `onUserClick` | `(() => void)` |  |  |
| `onTenantSwitch` | `((tenantId: string) => void)` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `menuHeader` | `Snippet<[{ collapsed: boolean }]>` |  |  |
| `menuFooter` | `Snippet<[{ collapsed: boolean }]>` |  |  |
| `menuExtraRender` | `Snippet<[{ collapsed: boolean }]>` |  |  |

#### Component Tokens

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `bg` | `--svadmin-menu-bg` | `var(--sidebar)` | Sidebar / menu container background |
| `itemColor` | `--svadmin-menu-item-color` | `var(--sidebar-foreground)` | Menu item text color |
| `itemHoverBg` | `--svadmin-menu-item-hover-bg` | `var(--svadmin-fill-2, var(--muted))` | Menu item hover background |
| `itemActiveBg` | `--svadmin-menu-item-active-bg` | `var(--svadmin-fill-2, var(--muted))` | Active menu item background |
| `itemActiveColor` | `--svadmin-menu-item-active-color` | `var(--primary)` | Active menu item text & icon color |
| `itemHeight` | `--svadmin-menu-item-height` | `2.5rem` | Vertical menu item height |
| `itemRadius` | `--svadmin-menu-item-radius` | `var(--border-radius-small, 2px)` | Menu item border radius |

### SignatureDebugger

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/HmacSignatureCalculator.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `defaultSecret` | `string` |  |  | `'whsec_test_secret_key_8848'` |  |
| `defaultBody` | `string` |  |  | `'{"event":"order.paid","amount":100}'` |  |
| `algorithm` | `HmacAlgorithm` |  |  | `'SHA-256'` |  |
| `class` | `string` |  |  | `''` |  |

### SignaturePad

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/SignaturePad.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `value` | `string` |  | $bindable | `''` |  |
| `width` | `number` |  |  | `500` |  |
| `height` | `number` |  |  | `200` |  |
| `strokeColor` | `string` |  |  | `'currentColor'` |  |
| `strokeWidth` | `number` |  |  | `2.5` |  |
| `disabled` | `boolean` |  |  | `false` |  |
| `withTimestamp` | `boolean` |  |  | `false` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `(dataUrl: string) => void` |  |  |
| `onsave` | `(dataUrl: string) => void` |  |  |

### SkeletonImage

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/SkeletonImage.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `size` | `'small' \| 'default' \| 'large' \| number` |  |  | `'default'` |  |
| `shape` | `'square' \| 'circle'` |  |  | `'square'` |  |
| `active` | `boolean` |  |  |  |  |
| `animation` | `boolean` |  |  | `true` |  |
| `class` | `string` |  |  | `''` |  |
| `ref` | `unknown` |  | $bindable | `null` |  |
| `style` | `unknown` |  |  |  |  |

### SkeletonNode

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/SkeletonNode.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `size` | `'small' \| 'default' \| 'large' \| number` |  |  | `'default'` |  |
| `shape` | `'square' \| 'round' \| 'circle'` |  |  | `'square'` |  |
| `active` | `boolean` |  |  |  |  |
| `animation` | `boolean` |  |  | `true` |  |
| `class` | `string` |  |  | `''` |  |
| `ref` | `unknown` |  | $bindable | `null` |  |
| `style` | `unknown` |  |  |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### Slider

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Slider.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onRangeChange` | `((value: RangeSliderValue) => void)` |  |  |

#### Component Tokens

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `railBg` | `--svadmin-slider-rail-bg` | `var(--svadmin-fill-3, var(--muted))` | Slider resting rail background |
| `trackBg` | `--svadmin-slider-track-bg` | `var(--primary)` | Slider active range background |
| `thumbSize` | `--svadmin-slider-thumb-size` | `14px` | Slider thumb diameter |
| `thumbBorderColor` | `--svadmin-slider-thumb-border-color` | `var(--primary)` | Slider thumb border color |

### SliderCaptcha

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/SliderCaptcha.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onsuccess` | `((result: SliderCaptchaResult) => void)` |  |  |
| `onverify` | `((verified: boolean) => void)` |  |  |
| `onfail` | `(() => void)` |  |  |
| `onrefresh` | `(() => void)` |  |  |

### SnapshotTimelineReplay

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/SnapshotTimelineReplay.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `revisions` | `SnapshotRevision[]` |  |  | `[]` |  |
| `title` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onApplyRollback` | `((revision: SnapshotRevision) => void)` |  |  |

### Space

官方间距：mini / small / medium / large = 4 / 8 / 16 / 24。 xs / sm / lg / xl 保留。lg 仍是 16px，不改成官方 large 的 24px。 12px 的 md 已删除。

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Space.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `direction` | `'horizontal' \| 'vertical'` |  |  | `'horizontal'` |  |
| `size` | `SpaceSize \| [SpaceSize, SpaceSize]` |  |  | `'sm'` |  |
| `align` | `'start' \| 'center' \| 'end' \| 'baseline' \| 'stretch' \| 'top' \| 'middle' \| 'bottom'` |  |  | `'center'` |  |
| `justify` | `'start' \| 'center' \| 'end' \| 'between' \| 'around' \| 'evenly' \| 'space-between' \| 'space-around' \| 'space-evenly'` |  |  | `'start'` |  |
| `wrap` | `boolean` |  |  | `false` |  |
| `inline` | `boolean` |  |  | `false` |  |
| `class` | `string` |  |  | `''` |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `split` | `Snippet` |  |  |
| `children` | `Snippet` |  |  |

### SpaceCompact

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/SpaceCompact.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `direction` | `'horizontal' \| 'vertical'` |  |  | `'horizontal'` |  |
| `block` | `boolean` |  |  | `false` |  |
| `size` | `'mini' \| 'small' \| 'default' \| 'large'` |  |  | `'default'` |  |
| `focusGroup` | `boolean` |  |  | `true` |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'SpaceCompact'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'SpaceCompact'>>` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |
| `style` | `unknown` |  |  |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### SpeedometerGauge

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/GaugeChart.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `value` | `number` | yes |  |  | Current numeric metric value |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onretry` | `(() => void)` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `footer` | `Snippet` |  | Optional bottom actions or extra details slot |

### Spin

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Spin.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `icon` | `Snippet` |  |  |
| `element` | `Snippet` |  |  |
| `children` | `Snippet` |  |  |

### Split

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/SplitPaneLayout.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `direction` | `'horizontal' \| 'vertical'` |  |  | `'horizontal'` |  |
| `initialRatio` | `number` |  |  | `0.3` |  |
| `minRatio` | `number` |  |  | `0.15` |  |
| `maxRatio` | `number` |  |  | `0.85` |  |
| `class` | `string` |  |  | `''` |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `pane1` | `Snippet` |  |  |
| `pane2` | `Snippet` |  |  |

### SplitGroup

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/SplitGroup.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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
| `class` | `string` |  |  | `''` |  |
| `style` | `string` |  |  |  |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `((ratios: number[]) => void)` |  |  |
| `onChange` | `((ratios: number[]) => void)` |  |  |
| `onResizeEnd` | `((ratios: number[]) => void)` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `pane` | `Snippet<[{ pane: SplitGroupPaneSpecModel; index: number; ratio: number }]>` |  |  |
| `first` | `Snippet<[{ ratio: number }]>` |  |  |
| `second` | `Snippet<[{ ratio: number }]>` |  |  |
| `third` | `Snippet<[{ ratio: number }]>` |  |  |

### SplitNavigationRail

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/SplitNavigationRail.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `items` | `MenuItem[]` | yes |  |  |  |
| `activeRootName` | `string \| null` |  |  | `null` |  |
| `label` | `string` |  |  | `'Primary navigation'` |  |
| `collapsed` | `boolean` |  | $bindable | `true` |  |
| `flyoutOnHover` | `boolean` |  |  | `true` |  |
| `showFlyoutToggle` | `boolean` |  |  | `true` |  |
| `showGroupTitles` | `boolean` |  |  | `true` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onSelectRoot` | `(item: MenuItem) => void` | yes |  |
| `onSelectItem` | `((item: MenuItem, root: MenuItem) => void)` |  |  |

### SplitPaneLayout

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/SplitPaneLayout.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `direction` | `'horizontal' \| 'vertical'` |  |  | `'horizontal'` |  |
| `initialRatio` | `number` |  |  | `0.3` |  |
| `minRatio` | `number` |  |  | `0.15` |  |
| `maxRatio` | `number` |  |  | `0.85` |  |
| `class` | `string` |  |  | `''` |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `pane1` | `Snippet` |  |  |
| `pane2` | `Snippet` |  |  |

### Splitter

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Splitter.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `layout` | `'horizontal' \| 'vertical'` |  |  | `'horizontal'` |  |
| `lazy` | `boolean` |  |  | `false` |  |
| `storageKey` | `string` |  |  |  | Optional localStorage key to persist and restore split panel percentages across sessions. |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'Splitter'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'Splitter'>>` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |
| `style` | `string` |  |  |  |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onResize` | `((sizes: number[]) => void)` |  |  |
| `onResizeEnd` | `((sizes: number[]) => void)` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### SplitterPanel

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/SplitterPanel.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `size` | `number` |  | $bindable |  |  |
| `defaultSize` | `number` |  |  |  |  |
| `min` | `number` |  |  | `10` |  |
| `max` | `number` |  |  | `90` |  |
| `collapsible` | `boolean` |  |  | `false` |  |
| `resizable` | `boolean` |  |  | `true` |  |
| `class` | `string` |  |  | `''` |  |
| `style` | `string` |  |  |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### SpreadsheetView

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/SpreadsheetView.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `sheets` | `SheetData[]` |  | $bindable | `createDefaultSpreadsheetSheets()` |  |
| `activeSheetId` | `string` |  | $bindable | `'sheet1'` |  |
| `scopeKey` | `string` |  |  |  |  |
| `readonly` | `boolean` |  |  | `false` |  |
| `xlsxexporter` | `(workbook: SpreadsheetWorkbook) => Promise<Uint8Array>` |  |  |  |  |
| `xlsximporter` | `(bytes: Uint8Array, limits: SpreadsheetLimits, signal: AbortSignal) => Promise<unknown>` |  |  |  |  |
| `limits` | `Partial<SpreadsheetLimits>` |  |  | `{}` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `(sheets: SheetData[]) => void` |  |  |
| `onexport` | `(csv: string) => void` |  |  |
| `onworkbookexport` | `(json: string) => void` |  |  |
| `onxlsxexport` | `(bytes: Uint8Array) => void \| Promise<void>` |  |  |

### SqlConsole

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/SqlConsole.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `initialSql` | `string` |  |  | `'SELECT id, order_no, amount, status FROM orders WHERE amount > 1000 ORDER BY id DESC LIMIT 10;'` |  |
| `title` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `templates` | `Array<{ label: string; sql: string }>` |  |  | `[ { label: '订单大额筛选', sql: 'SELECT id, order_no, amount, status FROM orders WHERE amount > 1000 ORDER BY id DESC LIMIT 10;' }, { label: '状态分组汇总统计', sql: 'SELECT status, COUNT(*) AS total_count, SUM(amount) AS total_amount FROM orders GROUP BY status;' }, { label: '用户与权限探查', sql: 'SELECT u.id, u.name, u.role, u.created_at FROM users u ORDER BY u.id ASC LIMIT 20;' }, ]` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onExecuteQuery` | `((sql: string) => Promise<SqlQueryResult> \| SqlQueryResult)` |  |  |

### SqlRuleAiExplainer

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/QueryAiExplainer.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `queryText` | `string` | yes |  |  | 待解析的原始 SQL / 复杂表达式 |
| `contextName` | `string` |  |  | `'业务数据表'` | 数据表或业务实体名称，如 "订单中心财务流水" |
| `explanation` | `string` |  |  |  | 外部直接传入的已解析业务解释 |
| `loading` | `boolean` |  |  | `false` | 是否正在调用 AI 解释中 |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onexplain` | `((query: string) => Promise<string> \| string)` |  | 点击重新请求 AI 解析回调 |

### SslCertificateMonitorCard

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/SslCertificateMonitorCard.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `certificate` | `SslCertificateData` | yes |  |  | SSL/TLS 证书监控数据 |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onTriggerAutoRenew` | `(certId: string) => void \| Promise<void>` |  | 自动续期触发回调 |
| `onRecheckChain` | `(certId: string) => void \| Promise<void>` |  | 重新扫描证书链状态回调 |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  | 自定义操作栏插槽 |

### SsoConnectionStudio

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/SsoConnectionStudio.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `connections` | `SsoConnection[]` |  |  | `[]` |  |
| `class` | `string` |  |  | `''` |  |
| `spEntityId` | `string` |  |  | `'https://auth.svadmin.internal/saml/metadata'` |  |
| `spAcsUrl` | `string` |  |  | `'https://auth.svadmin.internal/saml/acs'` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onSave` | `(conn: SsoConnection) => void` |  |  |
| `onDelete` | `(id: string) => void` |  |  |
| `onTest` | `(conn: SsoConnection) => Promise<{ success: boolean; message: string }>` |  |  |

### StampAuthenticityCard

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/ElectronicSealInspector.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `seal` | `ElectronicSealInfo` | yes |  |  | 电子印章与防伪校验数据 |
| `collapsible` | `boolean` |  |  | `true` | 是否可折叠详情卡片 |
| `defaultExpanded` | `boolean` |  |  | `true` | 默认是否展开证书与审计日志 |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onExportReport` | `(seal: ElectronicSealInfo) => void` |  | 验真报告导出回调 |
| `onRevalidate` | `(sealId: string) => void \| Promise<void>` |  | 重新触发验真回调 |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  | 自定义操作区插槽 |

### Statistic

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Statistic.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `title` | `string \| Snippet` |  |  |  |  |
| `tip` | `string \| Snippet` |  |  |  |  |
| `tooltip` | `string \| Snippet` |  |  |  |  |
| `value` | `number \| string` | yes |  |  |  |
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

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `formatter` | `Snippet<[{ value: number \| string; formatted: string }]>` |  |  |
| `children` | `Snippet` |  |  |

#### Component Tokens

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `titleColor` | `--svadmin-statistic-title-color` | `var(--muted-foreground)` | Statistic label text color |
| `titleFontSize` | `--svadmin-statistic-title-font-size` | `var(--svadmin-text-body)` | Statistic label font size |
| `valueColor` | `--svadmin-statistic-value-color` | `var(--foreground)` | Statistic value text color |
| `valueFontSize` | `--svadmin-statistic-value-font-size` | `1.625rem` | Statistic value font size |

### StatisticCard

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/StatisticCard.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `icon` | `Snippet` |  | Optional decorative icon slot |
| `extra` | `Snippet` |  | Custom extra action in header |
| `chart` | `Snippet` |  | Embedded chart or sparkline slot |
| `footer` | `Snippet` |  | Bottom footer summary slot |
| `children` | `Snippet` |  | Card content slot |

#### Component Tokens

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `titleColor` | `--svadmin-statistic-title-color` | `var(--muted-foreground)` | Statistic label text color |
| `titleFontSize` | `--svadmin-statistic-title-font-size` | `var(--svadmin-text-body)` | Statistic label font size |
| `valueColor` | `--svadmin-statistic-value-color` | `var(--foreground)` | Statistic value text color |
| `valueFontSize` | `--svadmin-statistic-value-font-size` | `1.625rem` | Statistic value font size |

### StatisticCardGroup

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/StatisticCardGroup.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` |  |  |  |  |
| `direction` | `'row' \| 'column'` |  |  | `'row'` |  |
| `bordered` | `boolean` |  |  | `true` |  |
| `divided` | `boolean` |  |  | `true` |  |
| `class` | `string` |  |  | `''` |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `extra` | `Snippet` |  |  |
| `children` | `Snippet` |  |  |

### StatisticTimer

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/StatisticTimer.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `type` | `'countdown' \| 'countup'` |  |  | `'countdown'` |  |
| `value` | `number \| Date` |  |  | `0` |  |
| `format` | `string` |  |  | `'HH:mm:ss'` |  |
| `title` | `string \| Snippet` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onfinish` | `() => void` |  |  |
| `onchange` | `(remainingMs: number) => void` |  |  |
| `onChange` | `(remainingMs: number) => void` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `prefix` | `Snippet` |  |  |
| `suffix` | `Snippet` |  |  |

### StatsCard

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/StatsCard.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `label` | `string` | yes |  |  |  |
| `value` | `string \| number` | yes |  |  |  |
| `icon` | `import('svelte').Component<{ class?: string }>` |  |  |  |  |
| `trend` | `{ value: number; label?: string }` |  |  |  |  |
| `loading` | `boolean` |  |  | `false` |  |
| `color` | `ColorVariant` |  |  | `'primary'` |  |
| `variant` | `StyleVariant` |  |  | `'default'` |  |
| `class` | `string` |  |  | `''` |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `footer` | `Snippet` |  | Optional footer snippet for additional content below the value |

#### Component Tokens

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `titleColor` | `--svadmin-statistic-title-color` | `var(--muted-foreground)` | Statistic label text color |
| `titleFontSize` | `--svadmin-statistic-title-font-size` | `var(--svadmin-text-body)` | Statistic label font size |
| `valueColor` | `--svadmin-statistic-value-color` | `var(--foreground)` | Statistic value text color |
| `valueFontSize` | `--svadmin-statistic-value-font-size` | `1.625rem` | Statistic value font size |

### StatusBadge

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/StatusBadge.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `status` | `Status` | yes |  |  |  |
| `label` | `string` |  |  | `status` |  |
| `class` | `string` |  |  | `''` |  |
| `classNames` | `ProductStatusClassNames` |  |  |  |  |

### StatusIllustration

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/illustrations/StatusIllustration.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `kind` | `StatusIllustrationKind` |  |  | `'empty'` |  |
| `size` | `number` |  |  | `88` |  |
| `class` | `string` |  |  | `''` |  |

### StatusPill

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/StatusPill.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `label` | `string` | yes |  |  |  |
| `tone` | `StatusPillTone` |  |  | `'neutral'` |  |
| `class` | `string` |  |  | `''` |  |

### StatusTabs

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/StatusTabs.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `items` | `StatusTabItem[]` |  |  | `[]` |  |
| `value` | `string` |  | $bindable | `items[0]?.key ?? ''` |  |
| `variant` | `'pills' \| 'underline' \| 'segmented'` |  |  | `'pills'` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `(key: string) => void` |  |  |

### StepForm

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/StepForm.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `steps` | `FormStep[]` | yes |  |  |  |
| `currentStep` | `number` |  | $bindable | `0` |  |
| `submitText` | `string` |  |  |  |  |
| `nextText` | `string` |  |  |  |  |
| `prevText` | `string` |  |  |  |  |
| `isSubmitting` | `boolean` |  |  | `false` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onstepchange` | `(newStep: number, prevStep: number) => boolean \| Promise<boolean>` |  |  |
| `onfinish` | `() => void \| Promise<void>` |  |  |
| `oncancel` | `() => void` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |
| `stepContent` | `Snippet<[number]>` |  |  |

### StepFormTemplate

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/templates/StepFormTemplate.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` | yes |  |  |  |
| `description` | `string` |  |  |  |  |
| `steps` | `FormStep[]` | yes |  |  |  |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onstepchange` | `(newStep: number, prevStep: number) => boolean \| Promise<boolean>` |  |  |
| `onfinish` | `() => void \| Promise<void>` |  |  |
| `oncancel` | `() => void` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |
| `children` | `Snippet` |  |  |
| `stepContent` | `Snippet<[number]>` |  |  |

### StepsForm

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/StepsForm.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onFinish` | `\| ((values: Record<string, unknown>) => boolean \| Promise<boolean>) \| ((values: Record<string, unknown>) => void) \| ((values: Record<string, unknown>) => Promise<void>)` |  |  |
| `onSuccess` | `(() => void)` |  |  |
| `onStepChange` | `((step: number) => void)` |  |  |
| `onStepFinish` | `(stepIndex: number, values: Record<string, unknown>) => Promise<boolean> \| boolean` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `stepsRender` | `Snippet<[{ steps: StepDef[]; current: number; goto: (index: number) => void }]>` |  |  |
| `stepFormRender` | `Snippet<[{ step: StepDef; index: number; values: Record<string, unknown>; setValue: (key: string, val: unknown) => void; fields: FieldDefinition[] }]>` |  |  |
| `children` | `Snippet` |  |  |

#### Component Tokens

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `iconSize` | `--svadmin-steps-icon-size` | `1.75rem` | Step indicator circle size |
| `processBg` | `--svadmin-steps-process-bg` | `var(--primary)` | Active process step indicator background |
| `finishBg` | `--svadmin-steps-finish-bg` | `var(--primary-light-1, var(--accent))` | Finished step indicator background |
| `connectorColor` | `--svadmin-steps-connector-color` | `var(--border)` | Resting step connector line color |

### StepsFormIndicators

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/pro-form/StepsFormIndicators.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `steps` | `StepDef[]` | yes |  |  |  |
| `currentStep` | `number` | yes |  |  |  |
| `disabled` | `boolean` |  |  | `false` |  |
| `stepsProps` | `StepsFormStepsProps` |  |  |  |  |
| `stepPropsList` | `readonly (StepsFormStepProps)[]` |  |  |  |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onSelectStep` | `(idx: number) => void` | yes |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `stepsRender` | `Snippet<[{ steps: StepDef[]; current: number; goto: (index: number) => void }]>` |  |  |

### StepsFormStepForm

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/pro-form/StepsFormStepForm.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `name` | `string` |  |  |  |  |
| `title` | `string` | yes |  |  |  |
| `description` | `string` |  |  |  |  |
| `stepProps` | `StepsFormStepProps` |  |  |  |  |
| `initialValues` | `Record<string, unknown>` |  |  |  |  |
| `layout` | `'vertical' \| 'horizontal' \| 'inline'` |  |  |  |  |
| `grid` | `boolean` |  |  |  |  |
| `rowProps` | `ProFormRowProps` |  |  |  |  |
| `colProps` | `ProFormColProps` |  |  |  |  |
| `destroyInactiveStep` | `boolean` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onFinish` | `\| ((values: Record<string, unknown>) => boolean \| Promise<boolean>) \| ((values: Record<string, unknown>) => void) \| ((values: Record<string, unknown>) => Promise<void>)` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### StepUpAuthModal

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/StepUpAuthModal.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onverify` | `(payload: { method: StepUpAuthMethod; code: string; supervisorToken?: string }) => Promise<boolean> \| boolean` |  |  |
| `oncancel` | `() => void` |  |  |
| `onlockout` | `() => void` |  |  |

### StepWizard

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/StepWizard.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `steps` | `StepWizardItem[]` | yes |  |  |  |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onStepChange` | `((newStep: number, prevStep: number) => void)` |  |  |
| `onFinish` | `((draft: Record<string, unknown>) => Promise<void> \| void)` |  |  |
| `onCancel` | `(() => void)` |  |  |
| `onDraftRestore` | `((restored: { currentStep: number; draft: Record<string, unknown> }) => void)` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `stepContent` | `Snippet<[{ step: StepWizardItem; index: number; draft: Record<string, unknown>; setDraft: (patch: Record<string, unknown>) => void }]>` |  |  |
| `children` | `Snippet` |  |  |

### StockChart

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/StockChart.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onBrushChange` | `(range: [number, number] \| null) => void` |  |  |
| `onretry` | `() => void` |  |  |
| `onSelect` | `(datum: StockDatum, index: number) => void` |  |  |

### SubAppRuntimeSandbox

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/MicroAppSandbox.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `src` | `string` |  |  | `'https://sub-bi.example.internal/embed'` |  |
| `appName` | `string` |  |  | `'企业商业智能 (BI) 报表子应用'` |  |
| `appId` | `string` |  |  | `'app-bi-micro-01'` |  |
| `token` | `string` |  |  | `'Bearer subapp-mock-jwt-token-9821'` |  |
| `theme` | `'light' \| 'dark' \| 'system'` |  |  | `'dark'` |  |
| `locale` | `string` |  |  | `'zh-CN'` |  |
| `height` | `string \| number` |  |  | `420` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onLoad` | `(() => void)` |  |  |
| `onError` | `((error: string) => void)` |  |  |
| `onReload` | `(() => void)` |  |  |

### SubAppUrlSynchronizer

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/MicroAppRouteSync.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `hostBaseUrl` | `string` |  |  | `'https://admin.example.com/portal/bi-workspace'` |  |
| `queryKey` | `string` |  |  | `'subAppRoute'` |  |
| `initialRoute` | `string` |  |  | `'/reports/quarterly-gmv/details'` |  |
| `appName` | `string` |  |  |  |  |
| `title` | `string` |  |  | `'微前端父子应用路由双向无感同步器 (Route Sync)'` |  |
| `description` | `string` |  |  | `'实时协调宿主浏览器 URL 与子应用内部单页路由，消除页面刷新 404 与前进后退断裂'` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onRouteChange` | `((route: string, syncedUrl: string) => void)` |  |  |

### SubMenu

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/SubMenu.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `id` | `string` |  |  |  |  |
| `key` | `string` |  |  |  |  |
| `name` | `string` |  |  |  |  |
| `title` | `string \| Snippet` |  |  |  |  |
| `label` | `string` |  |  |  |  |
| `disabled` | `boolean` |  |  | `false` |  |
| `defaultOpen` | `boolean` |  |  | `false` |  |
| `class` | `string` |  |  | `''` |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `icon` | `Snippet` |  |  |
| `expandIcon` | `Snippet` |  |  |
| `children` | `Snippet` |  |  |

### SunburstChart

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/SunburstChart.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `data` | `SunburstNode` | yes |  |  |  |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onretry` | `() => void` |  |  |
| `onselect` | `(node: SunburstNode) => void` |  |  |

### SupportTicketCard

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/ServiceDeskTicketCard.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `ticketId` | `string` | yes |  |  | 工单唯一编号，如 "TCK-20261114-8848" |
| `title` | `string` | yes |  |  | 工单主题标题 |
| `description` | `string` |  |  |  | 工单概要详情或描述 |
| `priority` | `TicketPriority` |  |  | `'P2'` | 工单优先级 |
| `status` | `TicketStatus` |  |  | `'in_progress'` | 工单流转状态 |
| `categoryTags` | `string[]` |  |  | `[]` | 业务分类/服务目录标签，如 ["财务开票", "企业发票"] |
| `reporter` | `TicketActor` | yes |  |  | 提单人信息 |
| `assignee` | `TicketActor` |  |  |  | 当前指派处理人 |
| `collaborators` | `TicketActor[]` |  |  | `[]` | 协同参与者列表 |
| `sla` | `SlaInfo` |  |  |  | SLA 承诺信息 |
| `createdAt` | `string` |  |  | `'刚刚'` | 创建时间说明或 ISO 字符串 |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onclick` | `(() => void)` |  | 点击卡片查看详情回调 |
| `onreassign` | `(() => void)` |  | 快捷转派处理人回调 |
| `onresolve` | `(() => void)` |  | 快捷结单回调 |
| `onurge` | `(() => void)` |  | 快捷催办回调 |

### SvadminLogo

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/SvadminLogo.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `size` | `number` |  |  | `34` |  |
| `onDark` | `boolean` |  |  | `false` |  |

### SystemCapacityForecastCard

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/SystemCapacityForecastCard.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `resourceName` | `string` |  |  |  |  |
| `currentUsage` | `number` |  |  | `920` |  |
| `hardLimit` | `number` |  |  | `1000` |  |
| `unit` | `string` |  |  | `'GB'` |  |
| `historicalPoints` | `CapacityMetricPoint[]` |  |  | `defaultStarterPoints` |  |
| `estimatedDaysRemaining` | `number` |  |  | `14` |  |
| `growthRateDaily` | `number` |  |  | `1.8` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onrequestupgrade` | `(() => void)` |  |  |

### SystemErrorState

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/SystemErrorState.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `status` | `'404' \| '500'` |  |  | `'404'` |  |
| `title` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `action` | `Snippet` |  |  |

### SystemHealthCheckDashboard

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/SystemHealthCheckDashboard.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `services` | `HealthServiceCheck[]` |  |  | `defaultServices` |  |
| `systemVersion` | `string` |  |  | `'v2.8.4-enterprise'` |  |
| `environment` | `string` |  |  | `'production-east-01'` |  |
| `title` | `string` |  |  | `'企业系统链路健康与运维自检大盘'` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onRunAllChecks` | `(() => Promise<void>)` |  |  |
| `onCheckSingle` | `((serviceId: string) => Promise<void>)` |  |  |
| `onExportReport` | `((report: Record<string, unknown>) => void)` |  |  |

### TabBar

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/WorkspaceTabBar.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `items` | `WorkspaceTabItem[]` | yes |  |  |  |
| `activeId` | `string` | yes |  |  |  |
| `variant` | `'segmented' \| 'pill' \| 'underline'` |  |  | `'segmented'` |  |
| `ariaLabel` | `string` |  |  | `'Workspace tabs'` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onselect` | `(item: WorkspaceTabItem) => void` |  |  |

### TableAggregationFooter

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/TableAggregationFooter.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `columns` | `AggregationColumnConfig[]` |  |  | `[]` |  |
| `pageRows` | `Record<string, unknown>[]` |  |  | `[]` |  |
| `selectedRows` | `Record<string, unknown>[]` |  |  | `[]` |  |
| `overallTotal` | `Record<string, number \| string>` |  |  | `{}` |  |
| `titleColumnKey` | `string` |  |  |  |  |
| `title` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

### TableClipboardManager

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/TableClipboardManager.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `columns` | `ColumnDef[]` | yes |  |  |  |
| `selectedRows` | `Record<string, unknown>[]` |  |  | `[]` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onPasteConfirmed` | `((rows: Record<string, unknown>[], mode: 'append' \| 'overwrite') => void)` |  |  |
| `onUndo` | `(() => void)` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### TableColumnSumSummary

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/TableAggregationFooter.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `columns` | `AggregationColumnConfig[]` |  |  | `[]` |  |
| `pageRows` | `Record<string, unknown>[]` |  |  | `[]` |  |
| `selectedRows` | `Record<string, unknown>[]` |  |  | `[]` |  |
| `overallTotal` | `Record<string, number \| string>` |  |  | `{}` |  |
| `titleColumnKey` | `string` |  |  |  |  |
| `title` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

### TableSummary

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/TableSummary.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `columns` | `TableSummaryColumn[]` | yes |  |  |  |
| `data` | `Record<string, unknown>[]` |  |  | `[]` |  |
| `aggregations` | `Record<string, AggregationType>` |  |  | `{}` |  |
| `title` | `string` |  |  | `'Total'` |  |
| `titleColumnKey` | `string` |  |  |  |  |
| `prefix` | `Record<string, string>` |  |  | `{}` |  |
| `suffix` | `Record<string, string>` |  |  | `{}` |  |
| `precision` | `Record<string, number>` |  |  | `{}` |  |
| `class` | `string` |  |  | `''` |  |

### TableToolbar

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/TableToolbar.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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
| `class` | `string` |  |  | `""` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onrefresh` | `() => void` |  |  |
| `ondensitychange` | `(density: "default" \| "compact") => void` |  |  |
| `oncolumnschange` | `(columns: ColumnItem[]) => void` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |
| `extra` | `Snippet` |  |  |
| `children` | `Snippet` |  |  |

### TableTransfer

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/TableTransfer.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onChange` | `( nextTargetKeys: (string \| number)[], direction: 'left' \| 'right', moveKeys: (string \| number)[], ) => void` |  |  |
| `onchange` | `( nextTargetKeys: (string \| number)[], direction: 'left' \| 'right', moveKeys: (string \| number)[], ) => void` |  |  |

#### Component Tokens

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `panelBg` | `--svadmin-transfer-panel-bg` | `var(--card)` | Transfer list panel background |
| `panelBorderColor` | `--svadmin-transfer-panel-border-color` | `var(--border)` | Transfer list panel border color |
| `panelHeight` | `--svadmin-transfer-panel-height` | `18rem` | Transfer list panel height |
| `itemSelectedBg` | `--svadmin-transfer-item-selected-bg` | `color-mix(in oklch, var(--primary) 10%, transparent)` | Selected transfer row background |

### Tag

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Tag.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `variant` | `BadgeVariant` |  |  | `"secondary"` |  |
| `color` | `TagColor` |  |  |  |  |
| `size` | `TagSize` |  |  |  |  |
| `shape` | `TagShape` |  |  | `"square"` |  |
| `bordered` | `boolean` |  |  | `true` |  |
| `closable` | `boolean` |  |  | `false` |  |
| `checkable` | `boolean` |  |  | `false` |  |
| `checked` | `boolean` |  |  |  |  |
| `defaultChecked` | `boolean` |  |  | `false` |  |
| `visible` | `boolean` |  |  |  |  |
| `defaultVisible` | `boolean` |  |  | `true` |  |
| `disabled` | `boolean` |  |  | `false` |  |
| `loading` | `boolean` |  |  | `false` |  |
| `closeLabel` | `string` |  |  | `"Remove tag"` |  |
| `class` | `string` |  |  |  |  |
| `style` | `string` |  |  |  |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<"Tag">>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<"Tag">>` |  |  |  |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onclose` | `(event: MouseEvent) => void` |  |  |
| `onClose` | `(event: MouseEvent) => void` |  |  |
| `afterClose` | `() => void` |  |  |
| `onchange` | `(checked: boolean) => void` |  |  |
| `onChange` | `(checked: boolean) => void` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `icon` | `Snippet` |  |  |
| `children` | `Snippet` |  |  |

#### Component Tokens

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `radius` | `--svadmin-tag-radius` | `var(--border-radius-small, 2px)` | Tag border radius |
| `height` | `--svadmin-tag-height` | `1.5rem` | Default tag height |

### TagField

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/fields/TagField.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `value` | `string \| string[] \| null` | yes |  |  |  |
| `colorMap` | `Record<string, TagTone \| string>` |  |  |  |  |
| `tone` | `TagTone` |  |  |  |  |
| `variant` | `'secondary' \| 'outline' \| 'default' \| 'destructive'` |  |  | `'secondary'` |  |
| `size` | `'sm' \| 'default'` |  |  | `'default'` |  |
| `clickable` | `boolean` |  |  | `false` |  |
| `nullLabel` | `string` |  |  | `'—'` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onclick` | `(tag: string) => void` |  |  |

### TagSelect

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/TagSelect.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `options` | `readonly TagSelectOption[]` | yes |  |  |  |
| `value` | `string[]` |  | $bindable | `[]` |  |
| `label` | `string` |  |  |  |  |
| `expandable` | `boolean` |  |  | `true` |  |
| `defaultExpanded` | `boolean` |  |  | `false` |  |
| `hideCheckAll` | `boolean` |  |  | `false` |  |
| `allLabel` | `string` |  |  |  |  |
| `expandText` | `string` |  |  |  |  |
| `collapseText` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `(nextValue: string[]) => void` |  |  |

### TagsInput

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/TagsInput.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `value` | `string[]` |  | $bindable |  |  |
| `defaultValue` | `string[]` |  |  | `[]` |  |
| `name` | `string` |  |  |  |  |
| `placeholder` | `string` |  |  |  |  |
| `separator` | `string` |  |  | `','` |  |
| `tokenSeparators` | `string[]` |  |  |  |  |
| `splitOnPaste` | `boolean \| RegExp \| string[]` |  |  | `true` |  |
| `dragToSort` | `boolean` |  |  | `false` |  |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `((value: string[], meta: TagsInputChangeMeta) => void)` |  |  |
| `onChange` | `((value: string[], meta: TagsInputChangeMeta) => void)` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `renderTag` | `Snippet<[{ value: string; index: number; closable: boolean; onClose: () => void }]>` |  |  |

### TailLogConsole

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/LiveStreamLogViewer.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` |  |  | `'实时流式日志终端'` |  |
| `logs` | `LogEntry[]` |  |  | `defaultStarterLogs` |  |
| `streaming` | `boolean` |  |  | `true` |  |
| `autoScroll` | `boolean` |  |  | `true` |  |
| `maxEntries` | `number` |  |  | `500` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onclear` | `(() => void)` |  |  |
| `ontogglestream` | `((active: boolean) => void)` |  |  |

### TaskCenter

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/TaskCenter.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |  |
| `tasks` | `BackgroundTask[]` |  |  | `[]` |  |
| `title` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `emptyText` | `string` |  |  |  |  |
| `showTrigger` | `boolean` |  |  | `false` |  |
| `triggerText` | `string` |  |  |  |  |
| `class` | `string` |  |  |  |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onclose` | `() => void` |  |  |
| `ondownload` | `(task: BackgroundTask) => void` |  |  |
| `onretry` | `(task: BackgroundTask) => void \| Promise<void>` |  |  |
| `oncancel` | `(task: BackgroundTask) => void \| Promise<void>` |  |  |
| `onclearcompleted` | `() => void \| Promise<void>` |  |  |
| `onrefresh` | `() => void \| Promise<void>` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### TaskDetails

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/TaskDetails.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `task` | `TaskRecord` |  |  |  |  |
| `taskId` | `string` |  |  |  |  |
| `taskProvider` | `TaskProvider<TaskRecord>` |  |  | `getTaskProvider({ optional: true }) ?? undefined` |  |
| `title` | `string` |  |  |  |  |
| `useProviderData` | `boolean` |  |  | `!task && !!taskId` |  |
| `queryOptions` | `{ enabled?: boolean; staleTime?: number; gcTime?: number; refetchOnWindowFocus?: boolean; refetchInterval?: number \| false; refetchIntervalInBackground?: boolean; }` |  |  |  |  |

### TaskList

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/TaskList.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onSelect` | `(task: TaskRecord) => void` |  |  |

### TaskProgressBar

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/TaskProgressBar.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `value` | `number` |  |  | `0` |  |
| `label` | `string` |  |  | `'Progress'` |  |
| `showLabel` | `boolean` |  |  | `true` |  |

### TaskQueueDrawer

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/TaskQueueDrawer.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |  |
| `taskProvider` | `TaskProvider<TaskRecord>` |  |  |  |  |
| `title` | `string` |  |  |  |  |
| `initialTab` | `TaskTab` |  |  | `'tasks'` |  |

### TaskStatusBadge

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/TaskStatusBadge.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `status` | `string` |  |  | `'pending'` |  |
| `showIcon` | `boolean` |  |  | `true` |  |
| `class` | `string` |  |  | `''` |  |

### TeamCard

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/TeamCard.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `team` | `TeamSummary` | yes |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onjoin` | `() => void` |  |  |
| `onclick` | `() => void` |  |  |

### TeamMembersPage

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/account/TeamMembersPage.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `memberProvider` | `MemberDirectoryProvider` |  |  |  |  |

### TeamsShowcase

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/profile/TeamsShowcase.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `teams` | `Team[]` |  |  | `[]` |  |

### TemplatePageShell

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/templates/TemplatePageShell.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` | yes |  |  |  |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onback` | `(() => void)` |  |  |
| `onBack` | `(() => void)` |  |  |
| `ontabchange` | `((key: string) => void)` |  |  |
| `onTabChange` | `((key: string) => void)` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |
| `metrics` | `Snippet` |  |  |
| `toolbar` | `Snippet` |  |  |
| `primary` | `Snippet` |  |  |
| `secondary` | `Snippet` |  |  |
| `footer` | `Snippet` |  |  |

### TenantContextSwitcher

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/TenantContextSwitcher.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onTenantSelect` | `((tenant: TenantItem) => void \| Promise<void>)` |  |  |
| `onCreateTenant` | `(() => void)` |  |  |
| `onManageWorkspaces` | `(() => void)` |  |  |

### TenantQuotasMatrix

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/TenantQuotasMatrix.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `tenantName` | `string` |  |  | `'Acme Global Group'` |  |
| `planName` | `string` |  |  | `'Enterprise Pro'` |  |
| `quotas` | `TenantQuotaItem[]` |  |  | `[ { id: 'api_calls', resourceName: '每月 API 调用次数', used: 980000, limit: 1000000, unit: '次', icon: 'api' }, { id: 'cloud_storage', resourceName: '分布式对象存储容量', used: 485, limit: 500, unit: 'GB', icon: 'storage' }, { id: 'team_seats', resourceName: '企业已分配席位', used: 48, limit: 50, unit: '人', icon: 'seats' }, { id: 'gpu_compute', resourceName: 'AI 算力点数消耗', used: 12000, limit: 12000, unit: '点', icon: 'compute' }, ]` |  |
| `title` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onUpgradePlan` | `(() => void)` |  |  |
| `onRequestQuotaIncrease` | `((quota: TenantQuotaItem) => void)` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### TenantSwitcher

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/TenantSwitcher.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `tenants` | `Tenant[]` |  |  | `[]` |  |
| `currentTenantId` | `string` |  | $bindable | `undefined as string \| undefined` |  |
| `collapsed` | `boolean` |  |  | `false` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onSwitch` | `(tenantId: string) => void` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `headerSnippet` | `Snippet` |  |  |

### Text

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Text.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `type` | `'default' \| 'secondary' \| 'success' \| 'warning' \| 'danger' \| 'primary'` |  |  | `'default'` |  |
| `text` | `unknown` |  | $bindable | `''` |  |
| `editing` | `unknown` |  | $bindable | `false` |  |
| `class` | `unknown` |  |  | `''` |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `unknown` |  |  |

### TextDiffViewer

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/TextDiffViewer.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/fields/TextField.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `value` | `string \| null` | yes |  |  |  |
| `maxLength` | `number` |  |  |  |  |

#### Component Tokens

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `bg` | `--svadmin-input-bg` | `var(--svadmin-fill-2, var(--muted))` | Default filled input background |
| `hoverBg` | `--svadmin-input-hover-bg` | `var(--svadmin-fill-3, var(--border))` | Input hover background |
| `activeBg` | `--svadmin-input-active-bg` | `var(--card)` | Input focus background |
| `borderColor` | `--svadmin-input-border-color` | `transparent` | Input resting border color |
| `activeBorderColor` | `--svadmin-input-active-border-color` | `var(--ring)` | Input focused border color |
| `radius` | `--svadmin-input-radius` | `var(--border-radius-small, 2px)` | Input border radius |
| `height` | `--svadmin-input-height` | `var(--svadmin-control-h)` | Default input height |

### ThemeDesignLabPanel

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ThemeDesignLabPanel.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `brandColor` | `string` |  |  | `'#2563eb'` |  |
| `darkMode` | `boolean` |  |  | `false` |  |
| `compactMode` | `boolean` |  |  | `false` |  |
| `autoClampContrast` | `boolean` |  |  | `false` |  |
| `borderRadiusPx` | `number` |  |  | `6` |  |
| `fontSizePx` | `number` |  |  | `14` |  |
| `semanticSuccessColor` | `string` |  |  |  |  |
| `semanticWarningColor` | `string` |  |  |  |  |
| `semanticDestructiveColor` | `string` |  |  |  |  |
| `semanticInfoColor` | `string` |  |  |  |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onApplyImportedTokens` | `(patch: Partial<ThemeTokenExportInput>) => void` |  |  |

### ThemedTitle

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ThemedTitle.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `collapsed` | `boolean` |  |  | `false` |  |
| `icon` | `string` |  |  |  |  |
| `text` | `string` |  |  |  |  |
| `wrapperStyles` | `string` |  |  | `''` |  |

### ThemeProvider

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ThemeProvider.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `theme` | `'light' \| 'dark' \| 'system'` |  |  |  |  |
| `colorPreset` | `string` |  |  |  |  |
| `themeConfig` | `ThemeConfigOverride` |  |  | `undefined` |  |
| `density` | `'default' \| 'compact' \| 'comfortable'` |  |  |  |  |
| `motion` | `boolean` |  |  |  |  |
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

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `renderEmpty` | `Snippet` |  |  |
| `children` | `Snippet` |  |  |

### ThemeSettingsDrawer

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ThemeSettingsDrawer.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |  |
| `showTrigger` | `boolean` |  |  | `true` |  |
| `showSettingsTrigger` | `boolean` |  |  | `false` |  |
| `showHeader` | `boolean` |  | $bindable | `true` |  |
| `showMenu` | `boolean` |  | $bindable | `true` |  |
| `title` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `triggerLabel` | `string` |  |  |  |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onShowHeaderChange` | `(value: boolean) => void` |  |  |
| `onShowMenuChange` | `(value: boolean) => void` |  |  |

### ThemeStudio

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ThemeStudio.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `initialSeedColor` | `string` |  |  | `DEFAULT_THEME_STUDIO_SEED` |  |
| `initialName` | `string` |  |  | `'enterprise-cobalt'` |  |
| `initialDensity` | `ThemeDensityAlgorithm` |  |  | `'default'` |  |
| `initialRadiusPx` | `number` |  |  | `6` |  |
| `initialNeutralTint` | `number` |  |  | `0.012` |  |
| `locale` | `'zh-CN' \| 'en-US' \| string` |  |  | `'zh-CN'` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onApplyVariables` | `((variables: Readonly<Record<string, string>>, mode: 'light' \| 'dark') => void)` |  |  |

### ThreadedCommentDrawer

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/ThreadedCommentDrawer.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |  |
| `recordId` | `string \| number` |  |  |  |  |
| `recordTitle` | `string` |  |  |  |  |
| `comments` | `ThreadedComment[]` |  |  | `[ { id: 'c1', author: '张合规 (Auditor)', content: '请核实该记录附带的发票抬头与税号是否与企业开票资料完全一致。', createdAt: '10 分钟前', isResolved: false, reactions: { '👍': 2 }, replies: [ { id: 'c1-1', author: '李财务 (Finance)', content: '已核验完毕，金税四期电子发票已在线核销通过。', createdAt: '2 分钟前', parentId: 'c1', reactions: { '✅': 1 }, }, ], }, ]` |  |
| `title` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onAddComment` | `((content: string, parentId?: string) => void)` |  |  |
| `onToggleReaction` | `((commentId: string, emoji: string) => void)` |  |  |
| `onToggleResolved` | `((commentId: string, resolved: boolean) => void)` |  |  |
| `onDeleteComment` | `((commentId: string) => void)` |  |  |

### TierFeatureComparison

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/TierFeatureComparison.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `tiers` | `PricingTier[]` |  |  | `[]` |  |
| `groups` | `FeatureGroup[]` |  |  | `[]` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onselecttier` | `((tierKey: string) => void)` |  |  |

### Timeline

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Timeline.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `pendingDot` | `Snippet` |  |  |
| `dot` | `Snippet<[TimelineEntry]>` |  |  |
| `children` | `Snippet<[TimelineEntry]> \| Snippet` |  |  |

#### Component Tokens

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `dotColor` | `--svadmin-timeline-dot-color` | `var(--primary)` | Default timeline node dot color |
| `lineColor` | `--svadmin-timeline-line-color` | `var(--border)` | Default timeline axis line color |

### TimelineItem

- Package: `@svadmin/ui/primitives` · Source: `packages/ui/src/components/TimelineItem.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `dot` | `Snippet` |  |  |
| `children` | `Snippet` |  |  |

### TimelineItemNode

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/TimelineItem.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `dot` | `Snippet` |  |  |
| `children` | `Snippet` |  |  |

### TimePicker

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/TimePicker.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `((value: string \| null) => void)` |  |  |
| `onChange` | `((value: string \| null) => void)` |  |  |

### TimePickerPanel

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/TimePickerPanel.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `((value: string) => void)` |  |  |
| `onconfirm` | `((value: string) => void)` |  |  |

### TimeRangePicker

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/TimeRangePicker.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `((value: TimeRangeValue) => void)` |  |  |
| `onChange` | `((value: TimeRangeValue) => void)` |  |  |

### TimeTravelDiff

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/SnapshotTimelineReplay.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `revisions` | `SnapshotRevision[]` |  |  | `[]` |  |
| `title` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onApplyRollback` | `((revision: SnapshotRevision) => void)` |  |  |

### TinyArea

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/TinyArea.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onretry` | `(() => void)` |  |  |

### TinyColumn

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/TinyColumn.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onretry` | `(() => void)` |  |  |

### TinyLine

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/TinyLine.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onretry` | `(() => void)` |  |  |

### TinyProgress

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/TinyProgress.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onretry` | `(() => void)` |  |  |

### TinySparkline

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/TinySparkline.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onretry` | `(() => void)` |  |  |

### Title

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Typography.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `((text: string) => void)` |  |  |
| `oncopied` | `(text: string) => void` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### TlsCertExpiryRadar

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/SslCertificateMonitorCard.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `certificate` | `SslCertificateData` | yes |  |  | SSL/TLS 证书监控数据 |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onTriggerAutoRenew` | `(certId: string) => void \| Promise<void>` |  | 自动续期触发回调 |
| `onRecheckChain` | `(certId: string) => void \| Promise<void>` |  | 重新扫描证书链状态回调 |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  | 自定义操作栏插槽 |

### Toast

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Toast.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `placement` | `'top' \| 'bottom'` |  |  |  |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'Toast'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'Toast'>>` |  |  |  |  |

### TooltipButton

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/TooltipButton.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `tooltip` | `string` | yes |  |  |  |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onclick` | `(e: MouseEvent) => void` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` | yes |  |

#### Component Tokens

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `bg` | `--svadmin-tooltip-bg` | `var(--color-tooltip-bg, var(--svadmin-ink))` | Tooltip surface background |
| `radius` | `--svadmin-tooltip-radius` | `var(--border-radius-small, 2px)` | Tooltip border radius |

### TopProgressBar

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/TopProgressBar.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `value` | `number \| null` |  |  |  | 0–100 progress. Leave undefined for an idle/hidden bar. |
| `indeterminate` | `boolean` |  |  | `false` | Renders an animated unknown-progress bar regardless of 'value'. |
| `height` | `number` |  |  | `3` | Bar thickness in pixels. |
| `fixed` | `boolean` |  |  | `true` | Pins the bar to the top edge of the viewport. |
| `ariaLabel` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

### Tour

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Tour.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `steps` | `TourStep[]` | yes |  |  |  |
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
| `storageKey` | `string` |  |  |  |  |
| `portal` | `boolean \| HTMLElement \| string` |  |  | `true` |  |
| `arrow` | `boolean` |  |  | `true` |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'Tour'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'Tour'>>` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |
| `style` | `string` |  |  |  |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onFinish` | `() => void` |  |  |
| `onfinish` | `() => void` |  |  |
| `onClose` | `() => void` |  |  |
| `onclose` | `() => void` |  |  |
| `onChange` | `(index: number) => void` |  |  |
| `onstepchange` | `(index: number) => void` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet<[TourStep, number]>` |  |  |

### TourGuide

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Tour.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `steps` | `TourStep[]` | yes |  |  |  |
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
| `storageKey` | `string` |  |  |  |  |
| `portal` | `boolean \| HTMLElement \| string` |  |  | `true` |  |
| `arrow` | `boolean` |  |  | `true` |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'Tour'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'Tour'>>` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |
| `style` | `string` |  |  |  |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onFinish` | `() => void` |  |  |
| `onfinish` | `() => void` |  |  |
| `onClose` | `() => void` |  |  |
| `onclose` | `() => void` |  |  |
| `onChange` | `(index: number) => void` |  |  |
| `onstepchange` | `(index: number) => void` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet<[TourStep, number]>` |  |  |

### TrafficTopologyInspector

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/TrafficTopologyInspector.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `nodes` | `TopologyNode[]` |  |  | `[]` | 拓扑节点列表 |
| `edges` | `TopologyEdge[]` |  |  | `[]` | 节点间流量调用关系边 |
| `title` | `string` |  |  | `'多云微服务实时流量拓扑与链路监控'` | 标题 |
| `readonly` | `boolean` |  |  | `false` | 是否只读（不可切换节点旁路切流） |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onToggleBypass` | `(nodeId: string, bypassed: boolean) => void` |  | 节点旁路切流切换回调 |
| `onSelectNode` | `(nodeId: string) => void` |  | 选中节点回调 |
| `onRefresh` | `() => void \| Promise<void>` |  | 刷新拓扑数据回调 |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  | 自定义操作插槽 |

### Transfer

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Transfer.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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
| `filterOption` | `((query: string, item: TransferItem) => boolean)` |  |  |  |  |
| `class` | `string` |  |  |  |  |
| `style` | `string` |  |  |  |  |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'Transfer'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'Transfer'>>` |  |  |  |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onSelectChange` | `(( sourceSelectedKeys: (string \| number)[], targetSelectedKeys: (string \| number)[] ) => void)` |  |  |
| `onSearch` | `((direction: 'left' \| 'right', value: string) => void)` |  |  |
| `onChange` | `(( nextTargetKeys: (string \| number)[], direction: 'left' \| 'right', moveKeys: (string \| number)[] ) => void)` |  |  |
| `onchange` | `(( nextTargetKeys: (string \| number)[], direction: 'left' \| 'right', moveKeys: (string \| number)[] ) => void)` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `footer` | `Snippet<[{ direction: 'left' \| 'right' }]>` |  |  |
| `children` | `Snippet<[TransferBodyContext]>` |  |  |
| `listBody` | `Snippet<[TransferBodyContext]>` |  |  |
| `renderItem` | `Snippet<[{ item: TransferItem; direction: 'left' \| 'right' }]>` |  |  |

#### Component Tokens

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `panelBg` | `--svadmin-transfer-panel-bg` | `var(--card)` | Transfer list panel background |
| `panelBorderColor` | `--svadmin-transfer-panel-border-color` | `var(--border)` | Transfer list panel border color |
| `panelHeight` | `--svadmin-transfer-panel-height` | `18rem` | Transfer list panel height |
| `itemSelectedBg` | `--svadmin-transfer-item-selected-bg` | `color-mix(in oklch, var(--primary) 10%, transparent)` | Selected transfer row background |

### TranslationManager

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/I18nStudio.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `dictionaries` | `Record<string, Record<string, string>>` |  |  | `{}` | Map of locale to translation dictionary records |
| `sourceLocale` | `string` |  |  | `'zh-CN'` | Active source locale for reference (default: 'zh-CN') |
| `targetLocale` | `string` |  |  | `'en-US'` | Active target locale being translated (default: 'en-US') |
| `locales` | `string[]` |  |  | `['zh-CN', 'en-US', 'ja-JP', 'fr-FR']` | Supported locales list |
| `allowLiveApply` | `boolean` |  |  | `true` | Whether to allow hot-reloading translations directly into current runtime memory |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onSave` | `(dictionaries: Record<string, Record<string, string>>) => void \| Promise<void>` |  | Callback when user saves all translation modifications |
| `onApplyLive` | `(locale: string, dict: Record<string, string>) => void` |  | Callback when user live-applies translations |
| `onExport` | `(locale: string, dict: Record<string, string>) => void` |  | Callback when user exports dictionary |
| `onImport` | `(locale: string, dict: Record<string, string>) => void` |  | Callback when user imports dictionary |

### Tree

归一化后 id / label 一定存在，后续索引与渲染都按这个类型收窄。

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Tree.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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
| `draggable` | `boolean` |  |  | `false` |  |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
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
| `ondoubleclick` | `((node: TreeNode) => void)` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `icon` | `Snippet<[{ node: TreeNode; expanded: boolean }]>` |  |  |
| `titleRender` | `Snippet<[TreeNode]>` |  |  |
| `extra` | `Snippet<[TreeNode]>` |  |  |

#### Component Tokens

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `nodeHeight` | `--svadmin-tree-node-height` | `2rem` | Default tree node row height |
| `nodeHoverBg` | `--svadmin-tree-node-hover-bg` | `var(--svadmin-fill-2, var(--muted))` | Tree node hover background |
| `nodeSelectedBg` | `--svadmin-tree-node-selected-bg` | `var(--svadmin-fill-2, var(--muted))` | Selected tree node background |
| `nodeSelectedColor` | `--svadmin-tree-node-selected-color` | `var(--primary)` | Selected tree node text color |

### TreemapChart

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/TreemapChart.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `data` | `TreemapNode` | yes |  |  |  |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onretry` | `() => void` |  |  |
| `onselect` | `(node: TreemapNode) => void` |  |  |
| `onSelect` | `(node: TreemapNode) => void` |  |  |

### TreeSelect

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/TreeSelect.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `id` | `string` |  |  |  |  |
| `ariaLabel` | `string` |  |  |  |  |
| `describedby` | `string` |  |  |  |  |
| `invalid` | `boolean` |  |  | `false` |  |
| `options` | `TreeSelectOption[]` |  | $bindable | `[]` |  |
| `treeData` | `TreeSelectOption[]` |  |  |  |  |
| `data` | `TreeSelectOption[]` |  |  |  |  |
| `treeDataSimpleMode` | `TreeDataSimpleMode` |  |  |  |  |
| `multiple` | `boolean` |  |  | `false` |  |
| `treeCheckable` | `boolean` |  |  | `false` |  |
| `maxTagCount` | `number` |  |  |  |  |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onMaxCountExceed` | `((attemptedKeys: (string \| number)[], maxCount: number) => void)` |  |  |
| `onSearch` | `((query: string) => void \| Promise<void>)` |  |  |
| `onTreeExpand` | `((keys: (string \| number)[]) => void)` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `tagRender` | `Snippet<[{ value: string \| number; label: string; closable: boolean; onClose: () => void }]>` |  |  |

#### Component Tokens

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `nodeHeight` | `--svadmin-tree-node-height` | `2rem` | Default tree node row height |
| `nodeHoverBg` | `--svadmin-tree-node-hover-bg` | `var(--svadmin-fill-2, var(--muted))` | Tree node hover background |
| `nodeSelectedBg` | `--svadmin-tree-node-selected-bg` | `var(--svadmin-fill-2, var(--muted))` | Selected tree node background |
| `nodeSelectedColor` | `--svadmin-tree-node-selected-color` | `var(--primary)` | Selected tree node text color |

### TreeTable

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/TreeTable.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onselect` | `(selectedKeys: (string \| number)[]) => void` |  |  |
| `onRetry` | `() => void` |  |  |
| `onsortchange` | `(sort: TreeTableSort) => void` |  |  |
| `onpagechange` | `(page: number) => void` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `rowActions` | `Snippet<[{ record: Record<string, unknown>; id: string \| number }]>` |  |  |
| `customCell` | `Snippet<[{ column: TreeTableColumn; record: Record<string, unknown>; value: unknown }]>` |  |  |

#### Component Tokens

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `headerBg` | `--svadmin-table-header-bg` | `var(--muted)` | Table header cell background |
| `headerColor` | `--svadmin-table-header-color` | `var(--foreground)` | Table header text color |
| `headerHeight` | `--svadmin-table-header-height` | `var(--svadmin-table-head-h)` | Table header row height |
| `rowHeight` | `--svadmin-table-row-height` | `var(--svadmin-row-h)` | Table body row height |
| `rowBg` | `--svadmin-table-row-bg` | `var(--card)` | Table body cell background |
| `rowHoverBg` | `--svadmin-table-row-hover-bg` | `var(--svadmin-fill-1, var(--background))` | Table row hover background |
| `rowSelectedBg` | `--svadmin-table-row-selected-bg` | `var(--accent)` | Selected table row background |
| `borderColor` | `--svadmin-table-border-color` | `var(--border)` | Table cell divider color |
| `cellFontSize` | `--svadmin-table-cell-font-size` | `var(--svadmin-text-body)` | Table body cell font size |

### TreeTransfer

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/TreeTransfer.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onChange` | `(( nextTargetKeys: (string \| number)[], direction: 'left' \| 'right', moveKeys: (string \| number)[], ) => void)` |  |  |
| `onchange` | `(( nextTargetKeys: (string \| number)[], direction: 'left' \| 'right', moveKeys: (string \| number)[], ) => void)` |  |  |

#### Component Tokens

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `panelBg` | `--svadmin-transfer-panel-bg` | `var(--card)` | Transfer list panel background |
| `panelBorderColor` | `--svadmin-transfer-panel-border-color` | `var(--border)` | Transfer list panel border color |
| `panelHeight` | `--svadmin-transfer-panel-height` | `18rem` | Transfer list panel height |
| `itemSelectedBg` | `--svadmin-transfer-item-selected-bg` | `color-mix(in oklch, var(--primary) 10%, transparent)` | Selected transfer row background |

### TreeTransferSelect

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/TreeTransferSelect.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `treeData` | `TreeTransferSelectNode[]` |  |  | `[]` |  |
| `targetKeys` | `string[]` |  | $bindable | `[]` |  |
| `sourceTitle` | `string` |  |  |  |  |
| `targetTitle` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onChange` | `((targetKeys: string[], targetNodes: TreeTransferSelectNode[]) => void)` |  |  |

### Trend

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/TrendIndicator.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/TrendIndicator.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Trigger.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `trigger` | `TriggerAction \| TriggerAction[]` |  |  | `'hover'` |  |
| `popupVisible` | `boolean` |  | $bindable | `undefined` |  |
| `defaultPopupVisible` | `boolean` |  |  | `false` |  |
| `position` | `TriggerPosition` |  |  | `'bottom'` |  |
| `popupAlign` | `TriggerPopupAlign` |  |  |  |  |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onVisibleChange` | `((visible: boolean) => void)` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `popup` | `Snippet` |  |  |
| `children` | `Snippet` |  |  |

### TwoFactorAuthPage

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/TwoFactorAuthPage.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `enrollmentProvider` | `MfaEnrollmentProvider` |  |  |  |  |

### TwoFactorStepper

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/TwoFactorStepper.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `current` | `number` | yes |  |  |  |
| `steps` | `string[]` |  |  | `['Setup', 'Verify', 'Recovery']` |  |
| `class` | `string` |  |  | `''` |  |

### TwoPersonRuleModal

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/DualApprovalGate.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |  |
| `actionId` | `string` |  |  |  | Stable business action identifier supplied by the host/RPC layer. |
| `actionTitle` | `string` | yes |  |  |  |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onReviewRequest` | `((request: DualApprovalRequest) => Promise<void> \| void)` |  | Submit a review intent; the host must update approvalState from the FA RPC result. |
| `onRemoteReviewRequest` | `((request: DualApprovalRequest) => Promise<void> \| void)` |  | Request creation of a remote review link; the host supplies the resulting URL. |
| `onRejected` | `((reason?: string) => void)` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `trigger` | `Snippet<[{ openModal: () => void }]>` |  |  |
| `children` | `Snippet` |  |  |

### TypographyEllipsis

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/TypographyEllipsis.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onExpand` | `((expanded: boolean) => void)` |  |  |
| `onEllipsis` | `((overflowing: boolean) => void)` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### TypographyParagraph

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/TypographyParagraph.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `((text: string) => void)` |  |  |
| `oncopied` | `(text: string) => void` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### TypographyText

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/TypographyText.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `((text: string) => void)` |  |  |
| `oncopied` | `((text: string) => void)` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### UndoableNotification

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/UndoableNotification.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `message` | `string` | yes |  |  |  |
| `duration` | `number` |  |  | `5000` |  |
| `embedded` | `boolean` |  |  | `false` |  |
| `managedExternally` | `boolean` |  |  | `false` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onUndo` | `() => void` | yes |  |
| `onTimeout` | `() => void` | yes |  |

### UnsavedChangesGuard

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/UnsavedChangesGuard.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `isDirty` | `boolean` |  |  | `false` | Controlled dirty flag indicating whether current form has unsaved modifications |
| `enabled` | `boolean` |  |  | `true` | Whether protection is actively enabled (default: true) |
| `title` | `string` |  |  | `'Unsaved Changes'` | Modal dialog title (default: 'Unsaved Changes') |
| `message` | `string` |  |  | `'You have unsaved changes that will be lost if you leave this page. Are you sure you want to discard them?'` | Modal dialog description / warning text |
| `stayText` | `string` |  |  | `'Stay on Page'` | Stay button label (default: 'Stay on Page') |
| `leaveText` | `string` |  |  | `'Discard & Leave'` | Leave button label (default: 'Discard & Leave') |
| `class` | `string` |  |  | `''` | Extra classes for wrapper |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onleave` | `(() => void)` |  | Callback when user confirms discard |
| `onstay` | `(() => void)` |  | Callback when user cancels and stays |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` |  | Page or form content |
| `modal` | `Snippet<[{ proceed: () => void; cancel: () => void; isBlocked: boolean }]>` |  | Custom modal replacement snippet |

### UnsavedChangesModal

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/UnsavedChangesGuard.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `isDirty` | `boolean` |  |  | `false` | Controlled dirty flag indicating whether current form has unsaved modifications |
| `enabled` | `boolean` |  |  | `true` | Whether protection is actively enabled (default: true) |
| `title` | `string` |  |  | `'Unsaved Changes'` | Modal dialog title (default: 'Unsaved Changes') |
| `message` | `string` |  |  | `'You have unsaved changes that will be lost if you leave this page. Are you sure you want to discard them?'` | Modal dialog description / warning text |
| `stayText` | `string` |  |  | `'Stay on Page'` | Stay button label (default: 'Stay on Page') |
| `leaveText` | `string` |  |  | `'Discard & Leave'` | Leave button label (default: 'Discard & Leave') |
| `class` | `string` |  |  | `''` | Extra classes for wrapper |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onleave` | `(() => void)` |  | Callback when user confirms discard |
| `onstay` | `(() => void)` |  | Callback when user cancels and stays |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` |  | Page or form content |
| `modal` | `Snippet<[{ proceed: () => void; cancel: () => void; isBlocked: boolean }]>` |  | Custom modal replacement snippet |

### UnsavedChangesPrompt

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/UnsavedChangesPrompt.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `dirty` | `boolean` | yes |  |  |  |
| `message` | `string` |  |  |  |  |

### UpdatePasswordPage

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/UpdatePasswordPage.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` |  |  | `'Admin'` |  |

### UploadField

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/fields/UploadField.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `(value: string \| string[] \| null) => void` |  |  |

#### Component Tokens

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `dropzoneBg` | `--svadmin-upload-dropzone-bg` | `var(--svadmin-fill-1, var(--muted))` | Upload drag dropzone resting background |
| `dropzoneHoverBg` | `--svadmin-upload-dropzone-hover-bg` | `var(--svadmin-fill-3, var(--muted))` | Upload drag dropzone hover background |
| `dropzoneBorderColor` | `--svadmin-upload-dropzone-border-color` | `var(--border)` | Upload drag dropzone dashed border color |
| `radius` | `--svadmin-upload-radius` | `var(--border-radius-small, 2px)` | Upload dropzone & file row border radius |
| `itemBg` | `--svadmin-upload-item-bg` | `var(--svadmin-fill-1, var(--muted))` | Uploaded file list row background |

### UrlField

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/fields/UrlField.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `value` | `string \| null` | yes |  |  |  |
| `label` | `string` |  |  |  |  |
| `target` | `string` |  |  | `'_blank'` |  |
| `maxDisplayLength` | `number` |  |  | `40` |  |
| `showIcon` | `boolean` |  |  | `true` |  |
| `nullLabel` | `string` |  |  | `'—'` |  |
| `class` | `string` |  |  | `''` |  |

### UsageCard

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/UsageCard.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` |  |  | `'Plan Usage & Quotas'` | Card title, e.g. 'Plan & Usage' |
| `tier` | `string` |  |  | `'Pro Plan'` | Current plan tier name, e.g. 'Pro Plan' |
| `renewalDate` | `string` |  |  |  | Next billing or renewal date string |
| `metrics` | `UsageMetric[]` |  |  | `[]` | Metrics to track |
| `upgradeText` | `string` |  |  | `'Upgrade Plan'` | Upgrade button text |
| `class` | `string` |  |  | `''` | Additional CSS classes |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onupgrade` | `() => void` |  | Callback on upgrade button click |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `extra` | `Snippet` |  | Custom extra action in header |

### UserInfoTemplate

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/templates/UserInfoTemplate.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` | yes |  |  |  |
| `description` | `string` |  |  |  |  |
| `profile` | `UserInfoProfileData` |  |  |  |  |
| `projectItems` | `ProjectSummary[]` |  |  |  |  |
| `newsItems` | `TimelineItem[]` |  |  |  |  |
| `teamMembers` | `MemberSummary[]` |  |  |  |  |
| `pageId` | `string` |  |  | `'user-info'` |  |
| `width` | `'narrow' \| 'default' \| 'wide'` |  |  | `'wide'` |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |
| `header` | `Snippet` |  |  |
| `projects` | `Snippet` |  |  |
| `news` | `Snippet` |  |  |
| `team` | `Snippet` |  |  |
| `footer` | `Snippet` |  |  |

### UserSettingsTemplate

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/templates/UserSettingsTemplate.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` | yes |  |  |  |
| `description` | `string` |  |  |  |  |
| `profile` | `UserSettingsProfileSummary` |  |  |  |  |
| `active` | `'basic' \| 'security' \| 'verification'` |  | $bindable | `'basic'` |  |
| `tabLabels` | `{ basic?: string; security?: string; verification?: string; }` |  |  |  |  |
| `pageId` | `string` |  |  | `'user-settings'` |  |
| `width` | `'narrow' \| 'default' \| 'wide'` |  |  | `'default'` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onCertificationSubmit` | `(payload: UserSettingsCertificationPayload) => void \| Promise<void>` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  |  |
| `header` | `Snippet` |  |  |
| `basic` | `Snippet` | yes |  |
| `security` | `Snippet` | yes |  |
| `verification` | `Snippet` |  |  |
| `footer` | `Snippet` |  |  |

### VennChart

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/VennChart.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onretry` | `(() => void)` |  |  |
| `onSelect` | `(item: VennSetDatum) => void` |  |  |

### VerificationCode

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/OtpInput.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `(value: string) => void` |  |  |
| `oncomplete` | `(value: string) => void \| Promise<void>` |  |  |
| `onFinish` | `(value: string) => void \| Promise<void>` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `separatorRender` | `Snippet<[{ index: number; character: string }]>` |  |  |

### VersionDiffViewer

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/VersionDiffViewer.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `oldValue` | `Record<string, unknown>` |  |  | `{}` |  |
| `newValue` | `Record<string, unknown>` |  |  | `{}` |  |
| `oldTitle` | `string` |  |  | `'Previous Version'` |  |
| `newTitle` | `string` |  |  | `'Current Version'` |  |
| `viewMode` | `'split' \| 'unified'` |  |  | `'split'` |  |
| `fieldLabels` | `Record<string, string>` |  |  | `{}` |  |
| `class` | `string` |  |  | `''` |  |

### VideoPlayer

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/VideoPlayer.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `src` | `string` | yes |  |  |  |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onready` | `(element: HTMLElement) => void` |  |  |
| `onerror` | `(message: string) => void` |  |  |

### ViewModeToggle

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ViewModeToggle.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `value` | `'table' \| 'cards'` |  | $bindable | `'table'` |  |
| `tableLabel` | `string` |  |  | `'Table view'` |  |
| `cardsLabel` | `string` |  |  | `'Card view'` |  |
| `disabled` | `boolean` |  |  | `false` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `(value: 'table' \| 'cards') => void` |  |  |

### ViolinChart

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/ViolinChart.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onretry` | `(() => void)` |  |  |

### VirtualCardGrid

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/VirtualCardGrid.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `items` | `T[]` |  |  | `[]` |  |
| `columns` | `number` |  |  | `4` |  |
| `cardHeight` | `number` |  |  | `180` |  |
| `selectedIds` | `string[]` |  | $bindable | `[]` |  |
| `multiSelect` | `boolean` |  |  | `true` |  |
| `overscan` | `number` |  |  | `2` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onSelectionChange` | `((selectedIds: string[], selectedItems: T[]) => void)` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `cardSnippet` | `Snippet<[{ item: T; isSelected: boolean; toggle: () => void }]>` |  |  |

### VirtualList

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/VirtualList.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onendreached` | `() => void` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet<[T, number]>` |  |  |
| `empty` | `Snippet` |  |  |

### VirtualTable

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/VirtualTable.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `items` | `Record<string, unknown>[]` |  |  | `[]` |  |
| `columns` | `VirtualTableColumn[]` | yes |  |  |  |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onCellCopy` | `((tsv: string, range: GridCellRange) => void)` |  |  |
| `onRetry` | `() => void` |  |  |
| `onSelectionChange` | `(keys: (string \| number)[]) => void` |  |  |
| `onSortChange` | `(sort: VirtualTableSortState) => void` |  |  |
| `onColumnResize` | `(key: string, width: number) => void` |  |  |
| `onExpandedRowsChange` | `((keys: (string \| number)[]) => void)` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `rowSnippet` | `Snippet<[Record<string, unknown>, number]>` |  |  |

#### Component Tokens

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `headerBg` | `--svadmin-table-header-bg` | `var(--muted)` | Table header cell background |
| `headerColor` | `--svadmin-table-header-color` | `var(--foreground)` | Table header text color |
| `headerHeight` | `--svadmin-table-header-height` | `var(--svadmin-table-head-h)` | Table header row height |
| `rowHeight` | `--svadmin-table-row-height` | `var(--svadmin-row-h)` | Table body row height |
| `rowBg` | `--svadmin-table-row-bg` | `var(--card)` | Table body cell background |
| `rowHoverBg` | `--svadmin-table-row-hover-bg` | `var(--svadmin-fill-1, var(--background))` | Table row hover background |
| `rowSelectedBg` | `--svadmin-table-row-selected-bg` | `var(--accent)` | Selected table row background |
| `borderColor` | `--svadmin-table-border-color` | `var(--border)` | Table cell divider color |
| `cellFontSize` | `--svadmin-table-cell-font-size` | `var(--svadmin-text-body)` | Table body cell font size |

### VirtualTreeSelect

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/VirtualTreeSelect.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `((val: string \| number \| (string \| number)[]) => void)` |  |  |

### WaterfallChart

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/WaterfallChart.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onretry` | `(() => void)` |  |  |
| `onSelect` | `(item: Item, index: number) => void` |  |  |

### Watermark

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Watermark.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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
| `inherit` | `boolean` |  |  | `true` |  |
| `componentName` | `string` |  |  |  | 可选组件标识（供兼容包装如 WatermarkContainer 保留 data-svadmin-component） |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'Watermark'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'Watermark'>>` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |
| `style` | `string` |  |  |  |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onTamper` | `((detail: WatermarkTamperDetail) => void)` |  | 防篡改自愈触发时的安全审计回调（用于记录 DOM 移除或样式篡改事件） |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### WaterMark

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Watermark.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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
| `inherit` | `boolean` |  |  | `true` |  |
| `componentName` | `string` |  |  |  | 可选组件标识（供兼容包装如 WatermarkContainer 保留 data-svadmin-component） |
| `classNames` | `SemanticSlotResolver<SemanticSlotsFor<'Watermark'>>` |  |  |  |  |
| `styles` | `SemanticSlotResolver<SemanticSlotsFor<'Watermark'>>` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |
| `style` | `string` |  |  |  |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onTamper` | `((detail: WatermarkTamperDetail) => void)` |  | 防篡改自愈触发时的安全审计回调（用于记录 DOM 移除或样式篡改事件） |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### WatermarkContainer

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/WatermarkContainer.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` |  |  |

### WatermarkPolicyStudio

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/ScreenAntiLeakGuard.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `text` | `string` |  |  | `'机密数据 · 严禁拍照'` |  |
| `subtext` | `string` |  |  | `'保密审计中 · 泄漏追责'` |  |
| `rotate` | `number` |  |  | `-22` |  |
| `opacity` | `number` |  |  | `0.08` |  |
| `active` | `boolean` |  |  | `true` |  |
| `autoHeal` | `boolean` |  |  | `true` |  |
| `class` | `string` |  |  | `''` |  |

### WebhookEventSimulator

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/WebhookSimulator.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `defaultEndpoint` | `string` |  |  | `'https://api.merchant.com/webhooks/svadmin'` |  |
| `events` | `WebhookEventPreset[]` |  |  | `defaultPresets` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `ondeliver` | `((event: { eventType: string; endpoint: string; payload: string; headers: Record<string, string>; }) => Promise<WebhookDeliveryResult> \| WebhookDeliveryResult)` |  |  |

### WebhookSimulator

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/WebhookSimulator.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `defaultEndpoint` | `string` |  |  | `'https://api.merchant.com/webhooks/svadmin'` |  |
| `events` | `WebhookEventPreset[]` |  |  | `defaultPresets` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `ondeliver` | `((event: { eventType: string; endpoint: string; payload: string; headers: Record<string, string>; }) => Promise<WebhookDeliveryResult> \| WebhookDeliveryResult)` |  |  |

### WeekPicker

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/WeekPicker.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `value` | `unknown` |  | $bindable | `null` |  |
| `values` | `unknown` |  | $bindable | `[]` |  |

### WhatIsNewModal

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/FeatureAnnouncementModal.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |  |
| `version` | `string` |  |  | `'v0.5.15'` |  |
| `releaseDate` | `string` |  |  | `'2026-11-11'` |  |
| `title` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `features` | `FeatureCardItem[]` |  |  | `[ { id: '1', title: '多级审批流设计器', description: '纵向节点编排，支持会签、或签与多级路由分支。', tag: 'NEW' }, { id: '2', title: '全景微服务拓扑图', description: '0KB 纯原生 SVG 矢量绘制三层集群网关、服务与数据库。', tag: 'ENHANCED' }, { id: '3', title: '动态公式沙箱计算', description: '无 eval() 安全公式字段，支持四则运算与统计函数。', tag: 'SECURITY' }, { id: '4', title: '全键盘动作托盘', description: '按 ⌘. 瞬时呼出 Raycast 极速动作托盘，支持拼音模糊检索。', tag: 'PRODUCTIVITY' }, ]` |  |
| `storageKey` | `string` |  |  | `'svadmin_dismissed_version'` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onExplore` | `(() => void)` |  |  |
| `onClose` | `(() => void)` |  |  |

### WidgetContainer

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/WidgetContainer.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` | yes |  |  | 小部件卡片主标题 |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onrefresh` | `(() => Promise<void> \| void)` |  | 手动点击刷新按钮回调 |
| `onretry` | `(() => Promise<void> \| void)` |  | 错误重试点击回调 |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `actions` | `Snippet` |  | 右上角操作区扩展插槽 |
| `children` | `Snippet` |  | 卡片正文主体插槽 |

### WordCloudChart

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/WordCloudChart.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onretry` | `() => void` |  |  |
| `onSelect` | `(word: WordCloudDatum) => void` |  |  |

### WorkflowDesigner

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/WorkflowDesigner.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `nodes` | `WorkflowNode[]` |  |  | `[ { id: '1', type: 'start', title: '发起人', content: '所有人' }, { id: '2', type: 'approver', title: '直属主管审批', content: '主管审批' }, { id: '3', type: 'notifier', title: '抄送人', content: '抄送发起人' }, ]` | List of workflow steps in linear or branching order |
| `readonly` | `boolean` |  |  | `false` | Whether the designer is in view-only / execution status mode |
| `nodeTypes` | `Partial<Record<WorkflowNode['type'], WorkflowNodeRenderer>>` |  |  |  | Optional renderer per node type; defaults to the built-in node card. |
| `class` | `string` |  |  | `''` | Additional CSS classes |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onnodeclick` | `(node: WorkflowNode) => void` |  | Callback when a node card is clicked for editing |
| `onaddnode` | `(targetNodeId: string, type: 'approver' \| 'condition' \| 'notifier') => void` |  | Callback when an add node button is clicked |
| `ondeletenode` | `(nodeId: string) => void` |  | Callback when a node is removed |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `extra` | `Snippet` |  | Extra header or toolbar slot |

### WorkflowExecutionTracker

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/WorkflowExecutionTracker.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `instanceId` | `string` | yes |  |  |  |
| `flowName` | `string` |  |  | `'费用报销与采购付款审批流'` |  |
| `steps` | `ExecutionStep[]` |  |  | `[]` |  |
| `class` | `string` |  |  | `''` |  |

### WorkflowGraphDesigner

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/WorkflowGraphDesigner.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `initialNodes` | `WorkflowGraphNode[]` |  |  | `defaultStarterNodes` | 初始节点流程列表 |
| `readOnly` | `boolean` |  |  | `false` | 是否只读展示 |
| `showMinimap` | `boolean` |  |  | `true` | 显示小地图 |
| `enableExport` | `boolean` |  |  | `true` | 允许 SVG 导出 |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onnodeschange` | `((nodes: WorkflowGraphNode[]) => void)` |  | 节点变动回调 |
| `onselectnode` | `((node: WorkflowGraphNode) => void)` |  | 点击选中节点回调 |

### WorkflowInstanceTracker

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/WorkflowExecutionTracker.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `instanceId` | `string` | yes |  |  |  |
| `flowName` | `string` |  |  | `'费用报销与采购付款审批流'` |  |
| `steps` | `ExecutionStep[]` |  |  | `[]` |  |
| `class` | `string` |  |  | `''` |  |

### WorkflowNodeInspector

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/WorkflowNodeInspector.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |  |
| `node` | `WorkflowNodeData` |  | $bindable | `{ id: 'node-appr-01', name: '部门主管审批节点', type: 'approver', approverType: 'manager', targetRole: '直属部门经理', approvalMode: 'all_agree', passPercentage: 100, timeoutHours: 24, timeoutAction: 'remind', ccChannels: ['dingtalk', 'wecom', 'email'], }` |  |
| `title` | `string` |  |  | `'流程节点属性检查器 (Node Inspector)'` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onSaveNode` | `((node: WorkflowNodeData) => void)` |  |  |
| `onClose` | `(() => void)` |  |  |

### WorkflowProcessCard

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/WorkflowProcessCard.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` | yes |  |  | Workflow title, e.g. 'Contract Approval Flow' |
| `ticketNo` | `string` |  |  |  | Process instance ID or ticket code |
| `initiator` | `string` |  |  |  | Initiator name |
| `status` | `ApprovalStatus \| 'draft'` |  |  | `'running'` | Current process overall state |
| `steps` | `ApprovalStep[]` |  |  | `[]` | Steps list |
| `class` | `string` |  |  | `''` | Additional CSS classes |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `extra` | `Snippet` |  | Actions slot in footer or header |

### WorkflowStepper

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/WorkflowStepper.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `steps` | `WorkflowStepItem[]` | yes |  |  |  |
| `activeId` | `string` |  | $bindable | `undefined` |  |
| `direction` | `'horizontal' \| 'vertical'` |  |  | `'vertical'` |  |
| `title` | `string` |  |  |  |  |
| `showProgress` | `boolean` |  |  | `true` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onSelect` | `((step: WorkflowStepItem) => void)` |  |  |
| `onRetry` | `((step: WorkflowStepItem) => void)` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `stepDetail` | `Snippet<[WorkflowStepItem]>` |  |  |

### WorkplaceTemplate

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/templates/WorkplaceTemplate.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` | yes |  |  |  |
| `eyebrow` | `string` |  |  |  |  |
| `description` | `string` |  |  |  |  |
| `kpis` | `TemplateKpiItem[]` |  |  |  |  |
| `projects` | `ProjectSummary[]` |  |  |  |  |
| `activities` | `TimelineItem[]` |  |  |  |  |
| `shortcutItems` | `Array<{ label: string; href?: string; onClick?: () => void }>` |  |  |  |  |
| `announcementItems` | `Array<{ id?: string; title: string; tag?: string; href?: string; onClick?: () => void }>` |  |  |  |  |
| `pageId` | `string` |  |  | `'workplace'` |  |
| `width` | `'narrow' \| 'default' \| 'wide'` |  |  | `'default'` |  |

#### Snippets

| Snippet | Type | Required | Description |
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

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/ShiftScheduler.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `staffList` | `StaffMember[]` |  |  | `[]` | 参与排班人员列表 |
| `shiftTypes` | `ShiftType[]` |  |  | `[]` | 可选班次类型定义 |
| `assignments` | `ShiftAssignment[]` |  |  |  | 初始排班结果 |
| `startDate` | `string` |  |  |  | 起始基准日期 (YYYY-MM-DD)，默认今天所在的周一 |
| `maxWeeklyHours` | `number` |  |  | `40` | 每周最大合规出勤工时上限，默认 40 |
| `maxConsecutiveDays` | `number` |  |  | `6` | 最大连续上班天数上限，默认 6 |
| `disabled` | `boolean` |  |  | `false` | 是否只读禁用 |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onchange` | `((assignments: ShiftAssignment[]) => void)` |  | 排班变动回调 |

### WorkspaceActionBar

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/WorkspaceActionBar.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` | yes |  |  |  |
| `description` | `string` |  |  |  |  |
| `status` | `string` |  |  |  |  |
| `statusTone` | `WorkspaceActionBarTone` |  |  | `'warning'` |  |
| `class` | `string` |  |  | `''` |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `primaryAction` | `Snippet` | yes |  |
| `secondaryActions` | `Snippet` |  |  |

### WorkspaceContextSwitcher

- Package: `@svadmin/ui-enterprise` · Source: `packages/ui-enterprise/src/components/TenantContextSwitcher.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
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

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onTenantSelect` | `((tenant: TenantItem) => void \| Promise<void>)` |  |  |
| `onCreateTenant` | `(() => void)` |  |  |
| `onManageWorkspaces` | `(() => void)` |  |  |

### WorkspaceInspector

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/WorkspaceInspector.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `title` | `string` | yes |  |  |  |
| `description` | `string` |  |  |  |  |
| `open` | `boolean` |  |  | `true` |  |
| `openLabel` | `string` |  |  | `'Open inspector'` |  |
| `closeLabel` | `string` |  |  | `'Close inspector'` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `ontoggle` | `(open: boolean) => void` |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `children` | `Snippet` | yes |  |
| `footer` | `Snippet` |  |  |

### WorkspaceLayout

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/WorkspaceLayout.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `secondaryWidth` | `string` |  |  | `'22rem'` |  |
| `secondaryCollapsed` | `boolean` |  |  | `false` |  |
| `secondaryCollapsedWidth` | `string` |  |  | `'3rem'` |  |
| `mobileOrder` | `'primary-first' \| 'secondary-first'` |  |  | `'primary-first'` |  |
| `label` | `string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |
| `classNames` | `ProductWorkspaceClassNames` |  |  |  |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `primary` | `Snippet` | yes |  |
| `secondary` | `Snippet` |  |  |
| `summary` | `Snippet` |  |  |

### WorkspaceSplitPane

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/WorkspaceSplitPane.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `secondaryWidth` | `string` |  |  | `'42%'` |  |
| `reverse` | `boolean` |  |  | `false` |  |
| `class` | `string` |  |  | `''` |  |

#### Snippets

| Snippet | Type | Required | Description |
| --- | --- | --- | --- |
| `primary` | `Snippet` | yes |  |
| `secondary` | `Snippet` | yes |  |

### WorkspaceStageStepper

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/WorkspaceStageStepper.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `stages` | `WorkspaceStage[]` | yes |  |  |  |
| `activeId` | `string` | yes |  |  |  |
| `ariaLabel` | `string` |  |  | `'Workflow stages'` |  |
| `statusLabels` | `Partial<Record<WorkspaceStageStatus, string>>` |  |  | `{}` |  |
| `getStageAriaLabel` | `(stage: WorkspaceStage) => string` |  |  |  |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onselect` | `(stage: WorkspaceStage) => void` |  |  |

### WorkspaceTabBar

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/WorkspaceTabBar.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `items` | `WorkspaceTabItem[]` | yes |  |  |  |
| `activeId` | `string` | yes |  |  |  |
| `variant` | `'segmented' \| 'pill' \| 'underline'` |  |  | `'segmented'` |  |
| `ariaLabel` | `string` |  |  | `'Workspace tabs'` |  |
| `class` | `string` |  |  | `''` |  |

#### Events & Callbacks

| Event / Callback | Signature | Required | Description |
| --- | --- | --- | --- |
| `onselect` | `(item: WorkspaceTabItem) => void` |  |  |

### YearPicker

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/YearPicker.svelte`

#### Props

| Prop | Type | Required | Bindable | Default | Description |
| --- | --- | --- | --- | --- | --- |
| `value` | `unknown` |  | $bindable | `null` |  |
| `values` | `unknown` |  | $bindable | `[]` |  |


## Component Design Tokens (47 groups · 184 tokens)

All tokens are defined in `packages/ui/src/styles/component-tokens.css`, backed by semantic primitives, and overridable via `ConfigProvider.themeConfig.components` or CSS custom properties.

### Button

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `radius` | `--svadmin-button-radius` | `var(--border-radius-small, 2px)` | Button border radius |
| `height` | `--svadmin-button-height` | `var(--svadmin-control-h)` | Default button height |
| `paddingInline` | `--svadmin-button-padding-inline` | `15px` | Horizontal padding of default button |
| `fontWeight` | `--svadmin-button-font-weight` | `400` | Button label font weight |
| `primaryBg` | `--svadmin-button-primary-bg` | `var(--primary)` | Primary button background |
| `primaryHoverBg` | `--svadmin-button-primary-hover-bg` | `var(--primary-5, var(--primary))` | Primary button hover background |
| `primaryActiveBg` | `--svadmin-button-primary-active-bg` | `var(--primary-7, var(--primary))` | Primary button active background |

### Input

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `bg` | `--svadmin-input-bg` | `var(--svadmin-fill-2, var(--muted))` | Default filled input background |
| `hoverBg` | `--svadmin-input-hover-bg` | `var(--svadmin-fill-3, var(--border))` | Input hover background |
| `activeBg` | `--svadmin-input-active-bg` | `var(--card)` | Input focus background |
| `borderColor` | `--svadmin-input-border-color` | `transparent` | Input resting border color |
| `activeBorderColor` | `--svadmin-input-active-border-color` | `var(--ring)` | Input focused border color |
| `radius` | `--svadmin-input-radius` | `var(--border-radius-small, 2px)` | Input border radius |
| `height` | `--svadmin-input-height` | `var(--svadmin-control-h)` | Default input height |

### Select

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `bg` | `--svadmin-select-bg` | `var(--svadmin-fill-2, var(--muted))` | Select trigger background |
| `hoverBg` | `--svadmin-select-hover-bg` | `var(--svadmin-fill-3, var(--border))` | Select trigger hover background |
| `radius` | `--svadmin-select-radius` | `var(--border-radius-small, 2px)` | Select trigger border radius |
| `optionHeight` | `--svadmin-select-option-height` | `2.25rem` | Dropdown option row height |
| `optionHoverBg` | `--svadmin-select-option-hover-bg` | `var(--muted)` | Dropdown option hover background |
| `optionSelectedBg` | `--svadmin-select-option-selected-bg` | `var(--accent)` | Dropdown option selected background |

### Table

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `headerBg` | `--svadmin-table-header-bg` | `var(--muted)` | Table header cell background |
| `headerColor` | `--svadmin-table-header-color` | `var(--foreground)` | Table header text color |
| `headerHeight` | `--svadmin-table-header-height` | `var(--svadmin-table-head-h)` | Table header row height |
| `rowHeight` | `--svadmin-table-row-height` | `var(--svadmin-row-h)` | Table body row height |
| `rowBg` | `--svadmin-table-row-bg` | `var(--card)` | Table body cell background |
| `rowHoverBg` | `--svadmin-table-row-hover-bg` | `var(--svadmin-fill-1, var(--background))` | Table row hover background |
| `rowSelectedBg` | `--svadmin-table-row-selected-bg` | `var(--accent)` | Selected table row background |
| `borderColor` | `--svadmin-table-border-color` | `var(--border)` | Table cell divider color |
| `cellFontSize` | `--svadmin-table-cell-font-size` | `var(--svadmin-text-body)` | Table body cell font size |

### Card

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `bg` | `--svadmin-card-bg` | `var(--card)` | Card surface background |
| `borderColor` | `--svadmin-card-border-color` | `var(--border)` | Card border color |
| `radius` | `--svadmin-card-radius` | `var(--radius)` | Card border radius |
| `padding` | `--svadmin-card-padding` | `1rem` | Card body padding |
| `shadow` | `--svadmin-card-shadow` | `none` | Card resting box shadow |

### Tabs

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `inkBarColor` | `--svadmin-tabs-ink-bar-color` | `var(--primary)` | Active line-tab indicator color |
| `itemColor` | `--svadmin-tabs-item-color` | `var(--muted-foreground)` | Inactive tab text color |
| `itemActiveColor` | `--svadmin-tabs-item-active-color` | `var(--primary)` | Active tab text color |
| `barBorderColor` | `--svadmin-tabs-bar-border-color` | `var(--border)` | Bottom track divider color |
| `itemHeight` | `--svadmin-tabs-item-height` | `var(--svadmin-control-h)` | Tab trigger height |

### Menu

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `bg` | `--svadmin-menu-bg` | `var(--sidebar)` | Sidebar / menu container background |
| `itemColor` | `--svadmin-menu-item-color` | `var(--sidebar-foreground)` | Menu item text color |
| `itemHoverBg` | `--svadmin-menu-item-hover-bg` | `var(--svadmin-fill-2, var(--muted))` | Menu item hover background |
| `itemActiveBg` | `--svadmin-menu-item-active-bg` | `var(--svadmin-fill-2, var(--muted))` | Active menu item background |
| `itemActiveColor` | `--svadmin-menu-item-active-color` | `var(--primary)` | Active menu item text & icon color |
| `itemHeight` | `--svadmin-menu-item-height` | `2.5rem` | Vertical menu item height |
| `itemRadius` | `--svadmin-menu-item-radius` | `var(--border-radius-small, 2px)` | Menu item border radius |

### Modal

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `bg` | `--svadmin-modal-bg` | `var(--color-bg-modal, var(--card))` | Modal dialog surface background |
| `radius` | `--svadmin-modal-radius` | `var(--radius-md)` | Modal dialog border radius |
| `shadow` | `--svadmin-modal-shadow` | `var(--shadow-overlay)` | Modal elevation shadow |

### Drawer

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `bg` | `--svadmin-drawer-bg` | `var(--card)` | Drawer panel surface background |
| `shadow` | `--svadmin-drawer-shadow` | `var(--shadow-overlay)` | Drawer panel elevation shadow |

### Tag

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `radius` | `--svadmin-tag-radius` | `var(--border-radius-small, 2px)` | Tag border radius |
| `height` | `--svadmin-tag-height` | `1.5rem` | Default tag height |

### Pagination

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `itemSize` | `--svadmin-pagination-item-size` | `var(--svadmin-control-h)` | Pagination button size |
| `itemRadius` | `--svadmin-pagination-item-radius` | `var(--border-radius-small, 2px)` | Pagination button border radius |
| `itemActiveBg` | `--svadmin-pagination-item-active-bg` | `var(--primary-light-1, var(--accent))` | Active page item background |
| `itemActiveColor` | `--svadmin-pagination-item-active-color` | `var(--primary)` | Active page item text color |

### Form

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `labelColor` | `--svadmin-form-label-color` | `var(--foreground)` | Form field label text color |
| `labelFontSize` | `--svadmin-form-label-font-size` | `var(--svadmin-text-body)` | Form field label font size |

### DatePicker

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `triggerBg` | `--svadmin-date-picker-trigger-bg` | `var(--svadmin-fill-2, var(--muted))` | DatePicker trigger background |
| `triggerHoverBg` | `--svadmin-date-picker-trigger-hover-bg` | `var(--svadmin-fill-3, var(--border))` | DatePicker trigger hover background |
| `triggerRadius` | `--svadmin-date-picker-trigger-radius` | `var(--border-radius-small, 2px)` | DatePicker trigger border radius |
| `cellActiveBg` | `--svadmin-date-picker-cell-active-bg` | `var(--primary)` | Selected calendar cell background |

### Cascader

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `triggerBg` | `--svadmin-cascader-trigger-bg` | `var(--svadmin-fill-2, var(--muted))` | Cascader trigger background |
| `triggerRadius` | `--svadmin-cascader-trigger-radius` | `var(--border-radius-small, 2px)` | Cascader trigger border radius |
| `optionHoverBg` | `--svadmin-cascader-option-hover-bg` | `var(--muted)` | Cascader option hover background |
| `tagBg` | `--svadmin-cascader-tag-bg` | `var(--muted)` | Cascader multi-select tag background |

### Tree

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `nodeHeight` | `--svadmin-tree-node-height` | `2rem` | Default tree node row height |
| `nodeHoverBg` | `--svadmin-tree-node-hover-bg` | `var(--svadmin-fill-2, var(--muted))` | Tree node hover background |
| `nodeSelectedBg` | `--svadmin-tree-node-selected-bg` | `var(--svadmin-fill-2, var(--muted))` | Selected tree node background |
| `nodeSelectedColor` | `--svadmin-tree-node-selected-color` | `var(--primary)` | Selected tree node text color |

### Transfer

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `panelBg` | `--svadmin-transfer-panel-bg` | `var(--card)` | Transfer list panel background |
| `panelBorderColor` | `--svadmin-transfer-panel-border-color` | `var(--border)` | Transfer list panel border color |
| `panelHeight` | `--svadmin-transfer-panel-height` | `18rem` | Transfer list panel height |
| `itemSelectedBg` | `--svadmin-transfer-item-selected-bg` | `color-mix(in oklch, var(--primary) 10%, transparent)` | Selected transfer row background |

### Steps

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `iconSize` | `--svadmin-steps-icon-size` | `1.75rem` | Step indicator circle size |
| `processBg` | `--svadmin-steps-process-bg` | `var(--primary)` | Active process step indicator background |
| `finishBg` | `--svadmin-steps-finish-bg` | `var(--primary-light-1, var(--accent))` | Finished step indicator background |
| `connectorColor` | `--svadmin-steps-connector-color` | `var(--border)` | Resting step connector line color |

### Collapse

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `bg` | `--svadmin-collapse-bg` | `var(--card)` | Collapse container background |
| `borderColor` | `--svadmin-collapse-border-color` | `var(--border)` | Collapse divider & border color |
| `headerBg` | `--svadmin-collapse-header-bg` | `var(--card)` | Collapse item header background |
| `headerHoverBg` | `--svadmin-collapse-header-hover-bg` | `var(--svadmin-fill-2, var(--muted))` | Collapse item header hover background |

### Timeline

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `dotColor` | `--svadmin-timeline-dot-color` | `var(--primary)` | Default timeline node dot color |
| `lineColor` | `--svadmin-timeline-line-color` | `var(--border)` | Default timeline axis line color |

### Tooltip

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `bg` | `--svadmin-tooltip-bg` | `var(--color-tooltip-bg, var(--svadmin-ink))` | Tooltip surface background |
| `radius` | `--svadmin-tooltip-radius` | `var(--border-radius-small, 2px)` | Tooltip border radius |

### Alert

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `radius` | `--svadmin-alert-radius` | `var(--border-radius-small, 2px)` | Alert banner border radius |
| `paddingBlock` | `--svadmin-alert-padding-block` | `8px` | Alert vertical padding |
| `paddingInline` | `--svadmin-alert-padding-inline` | `15px` | Alert horizontal padding |
| `infoBg` | `--svadmin-alert-info-bg` | `var(--primary-light-1, var(--accent))` | Default info alert background |

### Badge

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `radius` | `--svadmin-badge-radius` | `var(--radius-sm)` | Badge pill border radius |
| `height` | `--svadmin-badge-height` | `1.25rem` | Default badge min-height |
| `paddingInline` | `--svadmin-badge-padding-inline` | `0.625rem` | Default badge horizontal padding |
| `fontSize` | `--svadmin-badge-font-size` | `0.75rem` | Default badge font size |

### Switch

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `uncheckedBg` | `--svadmin-switch-unchecked-bg` | `var(--svadmin-fill-4, var(--input))` | Unchecked switch track background |
| `checkedBg` | `--svadmin-switch-checked-bg` | `var(--primary)` | Checked switch track background |
| `thumbBg` | `--svadmin-switch-thumb-bg` | `var(--color-bg-white, var(--color-white, var(--card)))` | Switch thumb knob background |

### Slider

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `railBg` | `--svadmin-slider-rail-bg` | `var(--svadmin-fill-3, var(--muted))` | Slider resting rail background |
| `trackBg` | `--svadmin-slider-track-bg` | `var(--primary)` | Slider active range background |
| `thumbSize` | `--svadmin-slider-thumb-size` | `14px` | Slider thumb diameter |
| `thumbBorderColor` | `--svadmin-slider-thumb-border-color` | `var(--primary)` | Slider thumb border color |

### Progress

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `height` | `--svadmin-progress-height` | `4px` | Linear progress track height |
| `trackBg` | `--svadmin-progress-track-bg` | `var(--svadmin-fill-3, var(--border))` | Progress background track color |
| `fillBg` | `--svadmin-progress-fill-bg` | `var(--primary)` | Default progress indicator fill color |
| `infoColor` | `--svadmin-progress-info-color` | `var(--muted-foreground)` | Progress percentage label text color |

### Popover

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `bg` | `--svadmin-popover-bg` | `var(--popover)` | Popover panel surface background |
| `borderColor` | `--svadmin-popover-border-color` | `var(--border)` | Popover panel border color |
| `radius` | `--svadmin-popover-radius` | `var(--radius)` | Popover panel border radius |
| `shadow` | `--svadmin-popover-shadow` | `var(--svadmin-shadow-popup, var(--svadmin-shadow-overlay))` | Popover panel elevation shadow |

### Dropdown

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `bg` | `--svadmin-dropdown-bg` | `var(--popover)` | Dropdown menu surface background |
| `borderColor` | `--svadmin-dropdown-border-color` | `var(--svadmin-fill-3, var(--border))` | Dropdown menu border color |
| `radius` | `--svadmin-dropdown-radius` | `var(--radius)` | Dropdown menu border radius |
| `itemHoverBg` | `--svadmin-dropdown-item-hover-bg` | `var(--svadmin-select-option-hover-bg, var(--muted))` | Dropdown item hover background |
| `shadow` | `--svadmin-dropdown-shadow` | `var(--svadmin-shadow-popup, var(--svadmin-shadow-overlay))` | Dropdown menu elevation shadow |

### Upload

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `dropzoneBg` | `--svadmin-upload-dropzone-bg` | `var(--svadmin-fill-1, var(--muted))` | Upload drag dropzone resting background |
| `dropzoneHoverBg` | `--svadmin-upload-dropzone-hover-bg` | `var(--svadmin-fill-3, var(--muted))` | Upload drag dropzone hover background |
| `dropzoneBorderColor` | `--svadmin-upload-dropzone-border-color` | `var(--border)` | Upload drag dropzone dashed border color |
| `radius` | `--svadmin-upload-radius` | `var(--border-radius-small, 2px)` | Upload dropzone & file row border radius |
| `itemBg` | `--svadmin-upload-item-bg` | `var(--svadmin-fill-1, var(--muted))` | Uploaded file list row background |

### Notification

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `bg` | `--svadmin-notification-bg` | `var(--card)` | Notification card surface background |
| `borderColor` | `--svadmin-notification-border-color` | `var(--border)` | Notification card border color |
| `radius` | `--svadmin-notification-radius` | `var(--radius)` | Notification card border radius |
| `width` | `--svadmin-notification-width` | `340px` | Notification card width |
| `padding` | `--svadmin-notification-padding` | `20px` | Notification card padding |

### Descriptions

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `labelColor` | `--svadmin-descriptions-label-color` | `var(--muted-foreground)` | Descriptions field label text color |
| `contentColor` | `--svadmin-descriptions-content-color` | `var(--foreground)` | Descriptions field value text color |
| `borderColor` | `--svadmin-descriptions-border-color` | `var(--border)` | Bordered descriptions cell divider color |
| `headerBg` | `--svadmin-descriptions-header-bg` | `color-mix(in oklch, var(--muted) 40%, transparent)` | Bordered descriptions label cell background |

### Avatar

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `bg` | `--svadmin-avatar-bg` | `var(--svadmin-fill-4, var(--muted))` | Avatar fallback surface background |
| `color` | `--svadmin-avatar-color` | `var(--foreground)` | Avatar fallback text color |
| `size` | `--svadmin-avatar-size` | `2.5rem` | Default avatar dimension |
| `squareRadius` | `--svadmin-avatar-square-radius` | `var(--radius-md)` | Square avatar border radius |

### Breadcrumb

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `itemColor` | `--svadmin-breadcrumb-item-color` | `var(--muted-foreground)` | Breadcrumb ancestor item text color |
| `lastItemColor` | `--svadmin-breadcrumb-last-item-color` | `var(--foreground)` | Breadcrumb active current-page text color |
| `linkHoverBg` | `--svadmin-breadcrumb-link-hover-bg` | `var(--svadmin-fill-2, var(--muted))` | Breadcrumb link hover background |
| `linkHoverColor` | `--svadmin-breadcrumb-link-hover-color` | `var(--link-6, var(--primary))` | Breadcrumb link hover text color |
| `fontSize` | `--svadmin-breadcrumb-font-size` | `var(--svadmin-text-body)` | Breadcrumb font size |

### Rate

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `starColor` | `--svadmin-rate-star-color` | `var(--color-gold-6, var(--warning))` | Filled rating star color |
| `starBg` | `--svadmin-rate-star-bg` | `var(--muted-foreground)` | Unfilled rating star color |
| `starSize` | `--svadmin-rate-star-size` | `32px` | Default rating star button dimension |
| `starGap` | `--svadmin-rate-star-gap` | `2px` | Spacing between rating stars |

### Statistic

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `titleColor` | `--svadmin-statistic-title-color` | `var(--muted-foreground)` | Statistic label text color |
| `titleFontSize` | `--svadmin-statistic-title-font-size` | `var(--svadmin-text-body)` | Statistic label font size |
| `valueColor` | `--svadmin-statistic-value-color` | `var(--foreground)` | Statistic value text color |
| `valueFontSize` | `--svadmin-statistic-value-font-size` | `1.625rem` | Statistic value font size |

### Skeleton

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `bg` | `--svadmin-skeleton-bg` | `var(--svadmin-fill-2, var(--muted))` | Skeleton placeholder base background |
| `shimmerColor` | `--svadmin-skeleton-shimmer-color` | `var(--svadmin-fill-3, var(--border))` | Skeleton animated shimmer highlight color |
| `radius` | `--svadmin-skeleton-radius` | `var(--border-radius-small, 2px)` | Skeleton block border radius |

### ProTable

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `toolbarBg` | `--svadmin-pro-table-toolbar-bg` | `var(--card)` | ProTable toolbar surface background |
| `toolbarPadding` | `--svadmin-pro-table-toolbar-padding` | `0.75rem 1rem` | ProTable toolbar padding |
| `filterBarBg` | `--svadmin-pro-table-filter-bar-bg` | `var(--svadmin-fill-1, var(--muted))` | ProTable query filter bar background |
| `batchBarBg` | `--svadmin-pro-table-batch-bar-bg` | `var(--accent)` | ProTable batch selection bar background |

### ProForm

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `groupBg` | `--svadmin-pro-form-group-bg` | `var(--card)` | ProForm section group background |
| `groupGap` | `--svadmin-pro-form-group-gap` | `1rem` | ProForm field group spacing |
| `footerBarBg` | `--svadmin-pro-form-footer-bar-bg` | `var(--card)` | ProForm sticky footer toolbar background |

### ProCard

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `headerBg` | `--svadmin-pro-card-header-bg` | `transparent` | ProCard header background |
| `splitColor` | `--svadmin-pro-card-split-color` | `var(--border)` | ProCard split divider color |
| `checkedBorderColor` | `--svadmin-pro-card-checked-border-color` | `var(--primary)` | CheckCard selected border color |

### PageContainer

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `headerBg` | `--svadmin-page-container-header-bg` | `var(--card)` | PageContainer header background |
| `contentPadding` | `--svadmin-page-container-content-padding` | `1.25rem` | PageContainer body content padding |
| `footerToolbarShadow` | `--svadmin-page-container-footer-toolbar-shadow` | `var(--shadow-overlay)` | PageContainer fixed footer toolbar elevation shadow |

### ApprovalCenter

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `nodeBg` | `--svadmin-approval-center-node-bg` | `var(--card)` | Approval workflow node background |
| `nodePendingColor` | `--svadmin-approval-center-node-pending-color` | `var(--warning)` | Pending approval status accent color |
| `nodeApprovedColor` | `--svadmin-approval-center-node-approved-color` | `var(--success)` | Approved node status accent color |

### KanbanBoard

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `laneBg` | `--svadmin-kanban-board-lane-bg` | `var(--svadmin-fill-1, var(--muted))` | Kanban swimlane column background |
| `cardBg` | `--svadmin-kanban-board-card-bg` | `var(--card)` | Kanban task card surface background |
| `laneWidth` | `--svadmin-kanban-board-lane-width` | `18rem` | Default Kanban lane width |

### GanttChart

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `barBg` | `--svadmin-gantt-chart-bar-bg` | `var(--primary)` | Gantt task bar primary fill color |
| `milestoneColor` | `--svadmin-gantt-chart-milestone-color` | `var(--warning)` | Gantt milestone diamond color |
| `gridLineColor` | `--svadmin-gantt-chart-grid-line-color` | `var(--border)` | Gantt timeline grid divider color |

### PivotTable

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `cornerBg` | `--svadmin-pivot-table-corner-bg` | `var(--muted)` | PivotTable dimension corner cell background |
| `subtotalBg` | `--svadmin-pivot-table-subtotal-bg` | `var(--svadmin-fill-1, var(--muted))` | PivotTable subtotal & grand total cell background |

### Surface

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `canvasBg` | `--svadmin-surface-canvas-bg` | `var(--background)` | Generative Surface root canvas background |
| `widgetBg` | `--svadmin-surface-widget-bg` | `var(--card)` | Generative Surface widget card background |
| `widgetRadius` | `--svadmin-surface-widget-radius` | `var(--radius)` | Generative Surface widget card border radius |

### Splitter

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `barBg` | `--svadmin-splitter-bar-bg` | `var(--border)` | Splitter resize gutter bar color |
| `barHoverBg` | `--svadmin-splitter-bar-hover-bg` | `var(--primary)` | Splitter resize gutter hover/active color |
| `barSize` | `--svadmin-splitter-bar-size` | `4px` | Splitter resize gutter thickness |

### Tour

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `bg` | `--svadmin-tour-bg` | `var(--popover)` | Tour guide step card background |
| `maskColor` | `--svadmin-tour-mask-color` | `var(--svadmin-mask, rgba(0, 0, 0, 0.45))` | Tour spotlight overlay mask color |
| `radius` | `--svadmin-tour-radius` | `var(--radius-md)` | Tour guide card border radius |

### Watermark

| Token Key | CSS Variable | Fallback Default | Description |
| --- | --- | --- | --- |
| `fontColor` | `--svadmin-watermark-font-color` | `rgba(128, 128, 128, 0.16)` | Watermark text stamp color |
| `fontSize` | `--svadmin-watermark-font-size` | `14px` | Watermark text font size |


## Public Package Export Index

### @svadmin/ui (576 component exports)

`AboutSettings` · `Access` · `AccountCenterTemplate` · `ActivityFeed` · `ActivityTimeline` · `AdminApp` · `AdminLockController` · `AdvancedDetailTemplate` · `AdvancedFormTemplate` · `AdvancedProfileTemplate` · `AdvancedQueryBuilder` · `Affix` · `AnalysisTemplate` · `Anchor` · `AnchorLink` · `AnimatedCounter` · `AnomalyBadge` · `AntiTamperWatermark` · `ApiKeyList` · `ApiSettings` · `App` · `AppFooter` · `AppLayout` · `AppListSwitcher` · `AppShellPage` · `AppearanceSettings` · `AuditLogDrawer` · `AuditLogViewer` · `AuditSection` · `AuditTimeline` · `AuthPageShell` · `Authenticated` · `AutoComplete` · `AutoForm` · `AutoSaveIndicator` · `AutoTable` · `Avatar` · `AvatarField` · `AvatarGroup` · `BackTop` · `Badge` · `BadgeRibbon` · `Barcode` · `BasicDetailTemplate` · `BasicFormTemplate` · `BasicListTemplate` · `BasicProfileTemplate` · `BatchActionBar` · `BatchEditModal` · `BatchEditorModal` · `BetaSchemaForm` · `BooleanField` · `Breadcrumbs` · `Button` · `ButtonGroup` · `COMPONENT_TOKEN_REGISTRY` · `Calendar` · `Can` · `CanAccess` · `CancelTaskButton` · `CardGrid` · `CardListTemplate` · `CardMeta` · `Carousel` · `Cascader` · `CascaderPanel` · `CatchAllNavigate` · `ChartContainer` · `CheckCard` · `CheckCardGroup` · `CheckableTag` · `Checkbox` · `CheckboxGroup` · `CloneButton` · `CodeField` · `Col` · `Collapse` · `CollapseItemPanel` · `ColorPicker` · `ColumnFilterBuilder` · `ColumnHeaderFilter` · `ColumnSettings` · `ColumnVisibilityDrawer` · `ComboboxField` · `Command` · `CommandPalette` · `Comment` · `CommentThread` · `CompanyProfilePage` · `ConcurrentConflictModal` · `ConfigErrorScreen` · `ConfigProvider` · `ConfigurationPage` · `ConfirmDialog` · `ConfirmDialogHost` · `ContentPageHeader` · `ContentPageShell` · `ContextMenu` · `CopyButton` · `CopyField` · `CopyableText` · `Countdown` · `CoverageMatrix` · `CreateButton` · `CreateInferencer` · `CreatePage` · `CurrencyField` · `CursorListFooter` · `DARK_QUERY` · `DEFAULT_BATCH_PASTE_SEPARATORS` · `DEFAULT_CUSTOM_BRAND_COLOR` · `DEFAULT_ISO_DATE_ADAPTER` · `DEFAULT_NEUTRAL_TINT` · `DEFAULT_OVERLAY_ZINDEX_BASE` · `DashboardMetricGrid` · `DashboardPage` · `DashboardView` · `DataPanel` · `DataState` · `DataTable` · `DataTableShell` · `DateField` · `DatePicker` · `DateRangeField` · `DateRangeInput` · `DateRangePicker` · `DateTimeInput` · `DateTimePicker` · `DateTimeRangePicker` · `DeleteButton` · `DescriptionList` · `Descriptions` · `DetailDrawer` · `DevTools` · `DevframePanel` · `DiffViewer` · `DigitRangeField` · `DigitRangeInput` · `DirectoryTree` · `Divider` · `DoubleCheckModal` · `DragSortTable` · `DraggableGrid` · `DraggableHeader` · `DraggableRowTable` · `Drawer` · `DrawerForm` · `DropdownButton` · `DynamicFormList` · `EditButton` · `EditInferencer` · `EditPage` · `EditableProTable` · `EditableTable` · `EditableTabs` · `EllipsisText` · `EmailField` · `Empty` · `EmptyState` · `ErrorBoundary` · `ErrorComponent` · `ErrorPage` · `ErrorSummary` · `EvidenceCard` · `ExceptionTemplate` · `ExportButton` · `FONT_FAMILY_MAP` · `FeedbackNotice` · `FieldRenderer` · `FileBrowser` · `FileField` · `FileList` · `FileUpload` · `FilterBuilder` · `FilterDropdown` · `FilterTagBar` · `FilterToolbar` · `Flex` · `FloatButton` · `FloatButtonBackTop` · `FloatButtonGroup` · `FooterToolbar` · `ForgotPasswordPage` · `Form` · `FormDependency` · `FormDirtyDiffModal` · `FormItem` · `FormList` · `FormProvider` · `FullScreenButton` · `FullscreenButton` · `GetStartedPage` · `GlobalNoticeDrawer` · `GlobalShortcuts` · `Grid` · `GridCell` · `GridItem` · `GroupFormTemplate` · `GroupedTable` · `Header` · `HighlightText` · `INTENT_PRELOAD_BUDGET` · `Icon` · `Image` · `ImageCropper` · `ImageField` · `ImagePreview` · `ImagePreviewGroup` · `ImportButton` · `ImportDropzone` · `ImportMembersPage` · `ImportWizard` · `InferencerPanel` · `InfiniteList` · `InlineEdit` · `Input` · `InputGroup` · `InputNumber` · `InputPair` · `InputPassword` · `InputSearch` · `InputTag` · `InputTextArea` · `IntegrationCard` · `IntegrationsSettings` · `ItemList` · `JsonField` · `JsonSchemaForm` · `JsonViewer` · `KeyboardShortcuts` · `KeyboardShortcutsModal` · `KpiCard` · `Label` · `Layout` · `LayoutContent` · `LayoutFooter` · `LayoutHeader` · `LayoutKeepAliveViewport` · `LayoutPrimitive` · `LayoutSider` · `LayoutTabBar` · `LightFilter` · `Link` · `List` · `ListButton` · `ListFooter` · `ListInferencer` · `ListItem` · `ListItemMeta` · `ListPage` · `ListPagination` · `LiveIndicator` · `LockScreen` · `LoginForm` · `LoginFormPage` · `LoginPage` · `LoginTemplate` · `MOBILE_QUERY` · `MarkdownField` · `Marquee` · `Masonry` · `MasterDetailView` · `MediaLibraryModal` · `MediaPlayer` · `MediaThumbnail` · `MemberList` · `MembersStarterPage` · `Mention` · `Mentions` · `MentionsInput` · `Menu` · `MenuItem` · `MenuItemGroup` · `MenuManagementTemplate` · `Message` · `MetricBlock` · `MetricGrid` · `MetricStrip` · `Modal` · `ModalForm` · `ModalStepsForm` · `MoneyInput` · `MonitorTemplate` · `MonthPicker` · `MultiDimensionAnalysisTemplate` · `MultiSelectField` · `MultiTabKeepAlive` · `NUMERIC_INPUT_LOCALES` · `NativeCustomizableSelect` · `NavigateToResource` · `NetworkTable` · `NetworkUserCard` · `Notification` · `NotificationCenter` · `NotificationDrawer` · `NotificationDrawerItem` · `NotificationHost` · `NotificationsSettings` · `NumberField` · `NumberInput` · `NumericInput` · `OKLCH_QUICK_SEEDS` · `OVERLAY_ZINDEX_CONTEXT_KEY` · `OfflineBanner` · `OfflineSyncBanner` · `OtpInput` · `Overflow` · `OverflowList` · `PHONE_DIAL_CODES` · `PageContainer` · `PageHeader` · `PagePattern` · `PageSection` · `PageSkeleton` · `PageToolbar` · `Paragraph` · `PasswordInput` · `PercentField` · `PercentInput` · `PermissionMatrix` · `PhoneField` · `PhoneInput` · `PivotExportButton` · `Popconfirm` · `PresenceAvatarGroup` · `PresenceAvatars` · `ProCard` · `ProCardDivider` · `ProCardGroup` · `ProCardTabPane` · `ProDescriptionDictValue` · `ProDescriptions` · `ProDescriptionsItem` · `ProField` · `ProForm` · `ProFormCaptcha` · `ProFormCascader` · `ProFormCheckbox` · `ProFormColorPicker` · `ProFormDatePicker` · `ProFormDateRangePicker` · `ProFormDateTimePicker` · `ProFormDateTimeRangePicker` · `ProFormDependency` · `ProFormDigit` · `ProFormDigitRange` · `ProFormFieldOption` · `ProFormFieldSet` · `ProFormFieldShell` · `ProFormGroup` · `ProFormList` · `ProFormMoney` · `ProFormPassword` · `ProFormRadio` · `ProFormRate` · `ProFormSegmented` · `ProFormSelect` · `ProFormSlider` · `ProFormSwitch` · `ProFormText` · `ProFormTextArea` · `ProFormTimePicker` · `ProFormTimeRangePicker` · `ProFormTreeSelect` · `ProFormUploadButton` · `ProFormUploadDragger` · `ProList` · `ProSkeleton` · `ProTable` · `ProfileCard` · `ProfilePage` · `ProfileTemplate` · `ProfileVariantSections` · `Progress` · `ProjectCard` · `ProjectsGrid` · `PublicProfilePage` · `QRCode` · `QuarterPicker` · `QueryBuilder` · `QueryFilter` · `REDUCED_MOTION_QUERY` · `Radio` · `RadioGroup` · `RadioItem` · `RangePicker` · `RangeSlider` · `Rate` · `RatingField` · `RecordDetailDrawer` · `RefreshButton` · `RegisterPage` · `RegisterResultPage` · `RelationField` · `RelationPicker` · `ResizableGrid` · `ResizeBox` · `ResourceAccessGuard` · `ResourceInferencer` · `ResourceOperationsPage` · `ResourceOverview` · `Result` · `ResultPage` · `ResultTemplate` · `RetryTaskButton` · `Ribbon` · `RichSelect` · `RichTextField` · `RolesSettings` · `RouteAccessGuard` · `Row` · `RowActions` · `SEMANTIC_ANATOMY_SLOT_CATALOG` · `SUPPORTED_COMPONENT_LOCALES` · `SafeDeleteConfirm` · `SaveButton` · `SavedViewsMenu` · `ScreenLock` · `ScrollArea` · `ScrollableTable` · `Scrollbar` · `SearchListTemplate` · `SearchTableTemplate` · `SearchTableToolbar` · `SectionHeader` · `SecurityEventTable` · `SecurityLogPage` · `SecuritySettings` · `Segmented` · `SegmentedControl` · `SegmentedOption` · `Select` · `SelectField` · `Separator` · `SettingsEnterprisePage` · `SettingsFieldRow` · `SettingsGroup` · `SettingsPage` · `SettingsPlainPage` · `SettingsSidebarPage` · `ShowButton` · `ShowInferencer` · `ShowPage` · `Sidebar` · `Skeleton` · `SkeletonAvatar` · `SkeletonAvatarPart` · `SkeletonButton` · `SkeletonButtonPart` · `SkeletonForm` · `SkeletonFormPart` · `SkeletonImage` · `SkeletonInput` · `SkeletonInputPart` · `SkeletonNode` · `SkeletonTable` · `SkeletonTablePart` · `Slider` · `SliderCaptcha` · `Space` · `SpaceCompact` · `Spin` · `Split` · `SplitGroup` · `SplitNavigationRail` · `SplitPaneLayout` · `Splitter` · `SplitterPanel` · `Statistic` · `StatisticCard` · `StatisticCardGroup` · `StatisticTimer` · `StatsCard` · `StatusBadge` · `StatusIllustration` · `StatusPill` · `StatusTabs` · `StepForm` · `StepFormTemplate` · `StepWizard` · `Steps` · `StepsForm` · `StepsFormIndicators` · `StepsFormStepForm` · `SubMenu` · `SvadminLogo` · `Switch` · `SystemErrorState` · `TABLET_QUERY` · `TOUCH_QUERY` · `TabBar` · `TableSummary` · `TableToolbar` · `TableTransfer` · `Tag` · `TagField` · `TagSelect` · `TagsInput` · `TaskDetails` · `TaskList` · `TaskProgressBar` · `TaskQueueDrawer` · `TaskStatusBadge` · `TeamCard` · `TeamCrewTablePage` · `TeamMembersPage` · `TeamsShowcase` · `TemplatePageShell` · `TenantSwitcher` · `Text` · `TextDiffViewer` · `TextField` · `Textarea` · `ThemeDesignLabPanel` · `ThemeProvider` · `ThemeSettingsDrawer` · `ThemeStudio` · `ThemedTitle` · `TimePicker` · `TimePickerPanel` · `TimeRangePicker` · `Timeline` · `TimelineItemNode` · `Title` · `Toast` · `TooltipButton` · `TopProgressBar` · `Tour` · `TourGuide` · `Transfer` · `Tree` · `TreeSelect` · `TreeTable` · `TreeTransfer` · `Trend` · `TrendIndicator` · `Trigger` · `TwoFactorAuthPage` · `TwoFactorStepper` · `Typography` · `TypographyEllipsis` · `TypographyParagraph` · `TypographyText` · `UndoableNotification` · `UnsavedChangesGuard` · `UnsavedChangesModal` · `UnsavedChangesPrompt` · `UpdatePasswordPage` · `Upload` · `UploadField` · `UrlField` · `UserCardsNFTPage` · `UserInfoTemplate` · `UserProfilePage` · `UserSettingsTemplate` · `VerificationCode` · `VersionDiffViewer` · `VideoPlayer` · `ViewModeToggle` · `VirtualList` · `VirtualTable` · `VirtualTreeSelect` · `WaterMark` · `Watermark` · `WatermarkContainer` · `WeekPicker` · `WorkflowStepper` · `WorkplaceTemplate` · `WorkspaceActionBar` · `WorkspaceInspector` · `WorkspaceLayout` · `WorkspaceSplitPane` · `WorkspaceStageStepper` · `WorkspaceTabBar` · `YearPicker` · `ZERO_FOUC_DEFAULT_STORAGE_KEY`

### @svadmin/ui-enterprise (251 enterprise exports)

`AbacPolicyMatrix` · `AccessRevocationMatrix` · `ActionPalette` · `AdminCopilotWidget` · `AlertBanner` · `AlertIncidentTimeline` · `AnnouncementBanner` · `ApiPlayground` · `ApiRouteRuleCard` · `ApprovalActionCard` · `ApprovalCenter` · `ApprovalChainBuilder` · `ApprovalNodeDrawer` · `ApprovalTimeline` · `ApprovalTimelineStatus` · `ApproverNodeConfig` · `AsyncExportModal` · `AttributeBasedAccessControlMatrix` · `AudioFeedbackProvider` · `AudioVisualInspector` · `AuditSnapshotCapture` · `AuditTrailInspector` · `BackgroundTaskDrawer` · `BatchImportDropzone` · `BatchImportPipeline` · `BillingInvoiceDrawer` · `BpmnWorkflowDesigner` · `CannedResponsePicker` · `CanvasAnnotation` · `CascadingAssigner` · `ChartAnnotationOverlay` · `CircuitBreakerCard` · `ClusterHealthMatrix` · `ClusterTopologyGraph` · `ClusterTrafficVisualizer` · `ColumnMappingBuilder` · `ColumnMappingTable` · `ComplianceEvidenceCard` · `ComplianceWordFilter` · `ContentModerationCenter` · `ContentReviewWorkbench` · `ContractClauseDiffViewer` · `ContractSigningPad` · `ConversionFunnel` · `CopilotFloatWidget` · `CronExpressionBuilder` · `CronSchedulerMatrix` · `CrossAppStateBus` · `CrossTableSummary` · `DashboardGridLayout` · `DashboardLayoutStorage` · `DashboardPresetManager` · `DashboardWidget` · `DataArchiveStudio` · `DataFreshnessIndicator` · `DataImportDropzone` · `DataImportPipeline` · `DataLineageGraph` · `DataMaskCenter` · `DataMaskPolicyEngine` · `DataRetentionPolicyEditor` · `DataScopeRuleEditor` · `DataScreenContainer` · `DatabaseQueryRunner` · `DecisionTable` · `DiagnosticInspector` · `DocumentPrintPreview` · `DocumentPrintStudio` · `DualApprovalGate` · `DynamicSplitter` · `DynamicWidgetGrid` · `ElectronicSealInspector` · `ElectronicSealStamp` · `ElectronicSealValidationType` · `EmbeddedSandbox` · `EmployeeOffboardingAuditor` · `EntityComparisonDrawer` · `EnvVariableEditor` · `ExcelExportButton` · `ExcelImportWizard` · `ExifMetadataAuditor` · `ExportCenterModal` · `ExportSecurityWatermark` · `FeatureAnnouncementModal` · `FeatureFlagStudio` · `FieldLineageTracker` · `FieldMappingBuilder` · `FieldMappingTable` · `FormulaField` · `FreshnessPill` · `FullscreenDashboardLayout` · `GanttChart` · `GatewayHttpMethod` · `GatewayRouteEditor` · `GeoScatterMap` · `GlobalCommandOmnibar` · `GrayReleaseManager` · `HandoverChecklistDrawer` · `HealthServiceStatus` · `HmacSignatureCalculator` · `HotkeysGuideModal` · `HotkeysHelpModal` · `HttpQuickRunner` · `I18nLanguagePackEditor` · `I18nStudio` · `IconApprove` · `IconAudit` · `IconBilling` · `IconCluster` · `IconMonitor` · `IconReject` · `IconSeal` · `IconSecurity` · `IconTenant` · `IconWorkflow` · `IdentityProviderManager` · `ImportDataValidator` · `ImportPreviewValidator` · `IncidentWarRoomDrawer` · `InvoiceDetailDrawer` · `IpAccessControlDrawer` · `IpAccessRuleEditor` · `IpWhitelistDrawer` · `KanbanBoard` · `LegalClauseComparator` · `LiveStreamLogViewer` · `LocalStorageAdapter` · `LogicalRuleTree` · `MaskedText` · `MasterSubTableDrawer` · `MediaAuthenticityAuditCard` · `MediaCardSelect` · `MediaGallery` · `MediaInspectionCard` · `MemoryStorageAdapter` · `MetricEventAnnotation` · `MetricsDeltaPill` · `MicroAppBridge` · `MicroAppBridgeMessage` · `MicroAppFrame` · `MicroAppRouteSync` · `MicroAppSandbox` · `MicroAppStateBusIndicator` · `MockDataInterceptor` · `MockHttpMethod` · `MultiModalMediaGallery` · `MultiQuotaProgress` · `NestedRecordExplorer` · `NumberRoll` · `OfflineGuard` · `OfflineMockStudio` · `OmnibarCommandPalette` · `OrgChart` · `OrgTreePicker` · `PdfDocumentViewer` · `PeriodComparisonCard` · `PermissionAuditDiffModal` · `PermissionSimulator` · `PipelineFunnelChart` · `PivotDrilldownModal` · `PivotMatrix` · `PivotTable` · `PlanUsageQuotaBar` · `PricingCard` · `PricingMatrixTable` · `PricingTable` · `PrintPreviewModal` · `PrintTemplateDesigner` · `PrintableBill` · `PrintableReportLayout` · `PrivilegeDeprovisionCard` · `PrivilegeElevationModal` · `QueryAiExplainer` · `QuickActionDrawer` · `QuickReplyDrawer` · `QuotaEnforcementGuard` · `QuotaProgressBar` · `RateLimitPolicyPanel` · `RealtimeMonitorView` · `RecordAnnotationBox` · `RecordCompareModal` · `RegionDistributionMap` · `RemoteKVAdapter` · `ReportPrintLayout` · `ResizableSplitter` · `ResourceCapacityPredictor` · `RolePermissionComparator` · `RolePermissionSandbox` · `RoleSwitcher` · `RowLevelSecurityEditor` · `RuleExpressionBuilder` · `SankeyChart` · `ScheduledJobManager` · `SchemaVisualModeler` · `ScreenAntiLeakGuard` · `SecretVaultManager` · `SecureDataExporter` · `SecurityAuditTimeline` · `SensitiveDataMask` · `SensitiveWordAuditor` · `ServerStatusGrid` · `ServiceDeskTicketCard` · `ServiceHealthGrid` · `SessionTimeoutGuard` · `ShiftScheduler` · `SignatureDebugger` · `SignaturePad` · `SnapshotTimelineReplay` · `SpreadsheetView` · `SqlConsole` · `SqlRuleAiExplainer` · `SslCertificateMonitorCard` · `SsoConnectionStudio` · `StampAuthenticityCard` · `StepUpAuthModal` · `SubAppRuntimeSandbox` · `SubAppUrlSynchronizer` · `SupportTicketCard` · `SystemCapacityForecastCard` · `SystemHealthCheckDashboard` · `TableAggregationFooter` · `TableClipboardManager` · `TableColumnSumSummary` · `TailLogConsole` · `TaskCenter` · `TenantContextSwitcher` · `TenantQuotasMatrix` · `ThreadedCommentDrawer` · `TierFeatureComparison` · `TimeTravelDiff` · `TlsCertExpiryRadar` · `TrafficTopologyInspector` · `TranslationManager` · `TreeTransfer` · `TreeTransferSelect` · `TwoPersonRuleModal` · `UsageCard` · `VirtualCardGrid` · `WatermarkPolicyStudio` · `WebhookEventSimulator` · `WebhookSimulator` · `WhatIsNewModal` · `WidgetContainer` · `WorkShiftCalendar` · `WorkflowDesigner` · `WorkflowExecutionTracker` · `WorkflowGraphDesigner` · `WorkflowInstanceTracker` · `WorkflowNodeInspector` · `WorkflowProcessCard` · `WorkspaceContextSwitcher`

### @svadmin/charts (70 chart exports)

`AreaChart` · `BarChart` · `BidirectionalBarChart` · `BoxPlotChart` · `BubbleChart` · `BulletChart` · `CANVAS_FAST_PATH_THRESHOLD` · `CHART_BRUSH_CONTEXT_KEY` · `CHART_CONFIG_CONTEXT_KEY` · `CHART_PALETTE` · `CHART_SYNC_REGISTRY_CONTEXT_KEY` · `CHINA_BOUNDS` · `CHINA_GEO_FEATURES` · `CalendarHeatmapChart` · `CandlestickChart` · `Chart` · `ChartContainer` · `ChartInteractiveOverlay` · `ChartLegendContent` · `ChartTooltipContent` · `ChordChart` · `ComboChart` · `DARK_SAFE_CHART_PALETTE` · `DecompositionTreeChart` · `DonutChart` · `DualAxesChart` · `FacetChart` · `FunnelChart` · `GaugeChart` · `GeoMapChart` · `GraphChart` · `HeatmapChart` · `HistogramChart` · `LayerCandlestickChart` · `LayerDualAxesChart` · `LayerFunnelChart` · `LayerGaugeChart` · `LayerHeatmapChart` · `LayerRadarChart` · `LayerSankeyChart` · `LayerScatterChart` · `LayerTreemapChart` · `LineChart` · `LiquidChart` · `MarimekkoChart` · `OrganizationGraph` · `ParallelChart` · `PictorialBarChart` · `PieChart` · `RadarChart` · `RadialBarChart` · `RingProgress` · `RoseChart` · `SankeyChart` · `ScatterChart` · `SpeedometerGauge` · `StockChart` · `SunburstChart` · `TinyArea` · `TinyColumn` · `TinyLine` · `TinyProgress` · `TinySparkline` · `TreemapChart` · `VennChart` · `ViolinChart` · `WORLD_BOUNDS` · `WORLD_GEO_FEATURES` · `WaterfallChart` · `WordCloudChart`
