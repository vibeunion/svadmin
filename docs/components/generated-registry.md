<!-- component-docs:start -->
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
<!-- component-docs:end -->
