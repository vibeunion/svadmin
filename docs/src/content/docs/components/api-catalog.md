---
title: Component API Catalog
description: Auto-generated Props reference, TypeScript $props() API tables, state matrix, and Svelte 5 snippets.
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
| width | enum |  | default | narrow, default, wide |  |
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
| width | enum |  | default | narrow, default, wide |  |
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

## Props API Summary (Auto-Parsed from TypeScript `$props()`, 537 Components)

Generated automatically by `scripts/component-docs.ts` via TypeScript AST inspection of `interface Props`, exported prop types, and `$props()` defaults.

### AboutSettings

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/AboutSettings.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `version` | `string` |  |  |  |
| `headingLevel` | `'h1' \| 'h2'` |  |  | `'h1'` |

### Access

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Access.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `accessible` | `boolean` | yes |  |  |
| `fallback` | `Snippet` |  |  |  |
| `children` | `Snippet` |  |  |  |

### AccountCenterTemplate

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/templates/AccountCenterTemplate.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `title` | `string` |  |  |  |
| `description` | `string` |  |  |  |
| `profile` | `AccountCenterProfile` | yes |  |  |
| `tags` | `string[]` |  | $bindable | `[]` |
| `articles` | `AccountCenterArticle[]` |  |  | `[]` |
| `applications` | `AccountCenterApplication[]` |  |  | `[]` |
| `projects` | `ProjectSummary[]` |  |  | `[]` |
| `activeTab` | `'articles' \| 'applications' \| 'projects'` |  | $bindable | `'articles'` |
| `onTagsChange` | `(tags: string[]) => void` |  |  |  |
| `actions` | `Snippet` |  |  |  |
| `articlesSlot` | `Snippet` |  |  |  |
| `applicationsSlot` | `Snippet` |  |  |  |
| `projectsSlot` | `Snippet` |  |  |  |
| `pageId` | `string` |  |  | `'account-center'` |
| `width` | `'narrow' \| 'default' \| 'wide'` |  |  | `'wide'` |

### ActivityFeed

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ActivityFeed.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `activities` | `ActivityItem[]` |  |  | `[]` |
| `title` | `string` |  |  | `'Activity & Timeline Stream'` |
| `emptyLabel` | `string` |  |  | `'No recent activities'` |
| `countLabel` | `string` |  |  |  |
| `onaddcomment` | `(comment: string) => void \| Promise<void>` |  |  |  |
| `allowComment` | `boolean` |  |  | `true` |
| `class` | `string` |  |  | `''` |

### ActivityTimeline

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/profile/ActivityTimeline.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `activities` | `ActivityItem[]` |  |  | `[]` |
| `showAutoRefresh` | `boolean` |  |  | `true` |

### AdminApp

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/AdminApp.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `mfaEnrollmentProvider` | `MfaEnrollmentProvider` |  |  |  |
| `notificationPreferencesProvider` | `NotificationPreferencesProvider` |  |  |  |
| `memberDirectoryProvider` | `MemberDirectoryProvider` |  |  |  |
| `dataProvider` | `DataProviderInput` |  |  |  |
| `providerBundle` | `AdminProviderBundle` |  |  |  |
| `providers` | `AdminProviderBundle` |  |  |  |
| `authProvider` | `AuthProvider` |  |  |  |
| `accessControlProvider` | `AccessControlProvider` |  |  |  |
| `liveProvider` | `LiveProvider` |  |  |  |
| `auditLogProvider` | `AuditLogProvider` |  |  |  |
| `notificationProvider` | `NotificationProvider` |  |  |  |
| `chatProvider` | `ChatProvider` |  |  |  |
| `agentProvider` | `AgentProvider` |  |  |  |
| `taskProvider` | `TaskProvider` |  |  |  |
| `routerProvider` | `RouterProvider` |  |  |  |
| `tenantAdapter` | `TenantAdapter` |  |  |  |
| `organizationProvider` | `OrganizationProvider` |  |  |  |
| `identityGovernanceProvider` | `IdentityGovernanceProvider` |  |  |  |
| `sessionProvider` | `SessionProvider` |  |  |  |
| `credentialProvider` | `CredentialProvider` |  |  |  |
| `storageProvider` | `StorageProvider` |  |  |  |
| `getInitialState` | `() => Promise<Record<string, unknown>> \| Record<string, unknown>` |  |  |  |
| `initialStateLoadingFallback` | `Snippet` |  |  |  |
| `getDict` | `DictProvider` |  |  |  |
| `access` | `AccessFactory<Record<string, boolean>, Record<string, unknown>>` |  |  |  |
| `models` | `Record<string, ModelFactory \| unknown>` |  |  |  |
| `tenant` | `TenantContext` |  |  |  |
| `resources` | `ResourceDefinition[]` | yes |  |  |
| `locale` | `string` |  | $bindable |  |
| `i18nProvider` | `I18nProvider` |  |  |  |
| `title` | `string` |  |  | `'Admin'` |
| `defaultTheme` | `ThemeMode` |  |  |  |
| `themeConfig` | `ThemeConfig` |  |  |  |
| `dashboard` | `Snippet` |  |  |  |
| `loginPage` | `Snippet` |  |  |  |
| `loginDefaults` | `{ identifier?: string; password?: string; hint?: string; layout?: 'centered' \| 'split'; brandTitle?: string...` |  |  |  |
| `loginLayout` | `'centered' \| 'split'` |  |  |  |
| `loginBrandTitle` | `string` |  |  |  |
| `loginBrandDescription` | `string` |  |  |  |
| `loginProps` | `Record<string, unknown>` |  |  |  |
| `components` | `Partial<ComponentRegistry>` |  |  |  |
| `resourcePages` | `Record<string, { list?: Component<{ resourceName: string }>; create?: Component<{ resourceName: string; mod...` |  |  |  |
| `menu` | `MenuItem[]` |  |  |  |
| `pageRoutes` | `readonly AdminPageRoute[]` |  |  |  |
| `queryClient` | `QueryClient` |  |  |  |
| `queryClientDefaultOptions` | `DefaultOptions` |  |  |  |
| `keepAliveTabs` | `boolean` |  |  |  |
| `initialPreferences` | `Partial<UiPreferences>` |  |  |  |
| `menuLoader` | `() => Promise<MenuItem[]> \| MenuItem[]` |  |  |  |
| `enableLockScreen` | `boolean` |  |  | `false` |
| `lockIdleMinutes` | `number` |  |  | `0` |
| `onUnlock` | `(password: string) => Promise<boolean> \| boolean` |  |  |  |
| `isolateRouteErrors` | `boolean` |  |  | `true` |
| `routeErrorFallback` | `Snippet<[{ error: Error; reset: () => void }]>` |  |  |  |
| `aiAssistant` | `unknown` |  |  |  |
| `notifications` | `unknown` |  |  |  |
| `notificationUnreadCount` | `unknown` |  |  |  |
| `notificationHasMore` | `unknown` |  |  |  |
| `notificationLoadingMore` | `unknown` |  |  |  |
| `onnotificationloadmore` | `unknown` |  |  |  |
| `onnotificationread` | `unknown` |  |  |  |
| `onnotificationreadall` | `unknown` |  |  |  |
| `onnotificationopen` | `unknown` |  |  |  |
| `appList` | `unknown` |  |  |  |
| `appListTitle` | `unknown` |  |  |  |
| `siteUrl` | `unknown` |  |  |  |
| `routeMode` | `unknown` |  |  |  |
| `footer` | `unknown` |  |  |  |
| `watermark` | `unknown` |  |  |  |
| `waterMarkProps` | `unknown` |  |  |  |
| `showTabs` | `unknown` |  |  |  |
| `pageTransitionPreset` | `unknown` |  |  |  |
| `beforeTabClose` | `unknown` |  |  |  |
| `maxKeepAliveTabs` | `unknown` |  |  |  |
| `maxTopNavItems` | `unknown` |  |  |  |
| `splitMenus` | `unknown` |  |  |  |
| `tabStorageKey` | `unknown` |  |  |  |
| `tabStorage` | `unknown` |  |  |  |
| `onTabRefresh` | `unknown` |  |  |  |
| `showFullscreen` | `unknown` |  |  |  |
| `searchableSidebar` | `unknown` |  |  |  |
| `siderMenuType` | `unknown` |  |  |  |
| `flatMenu` | `unknown` |  |  |  |
| `collapsedButtonRender` | `unknown` |  |  |  |
| `menuHeader` | `unknown` |  |  |  |
| `menuFooter` | `unknown` |  |  |  |
| `menuExtraRender` | `unknown` |  |  |  |
| `headerTitleRender` | `unknown` |  |  |  |
| `headerContentRender` | `unknown` |  |  |  |
| `avatarProps` | `unknown` |  |  |  |
| `breadcrumbRender` | `unknown` |  |  |  |
| `pageTitleRender` | `unknown` |  |  |  |
| `headerActions` | `unknown` |  |  |  |
| `actionsRender` | `unknown` |  |  |  |
| `rightContentRender` | `unknown` |  |  |  |

### AdminLockController

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/AdminLockController.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `locked` | `boolean` |  | $bindable | `false` |
| `idleTimeoutMinutes` | `number` |  |  | `0` |
| `warningSeconds` | `number` |  |  | `60` |
| `user` | `LockScreenUser` |  |  |  |
| `onUnlock` | `((password: string) => Promise<boolean> \| boolean)` |  |  |  |
| `onLock` | `(() => void)` |  |  |  |

### AdvancedDetailTemplate

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/templates/AdvancedDetailTemplate.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `title` | `string` | yes |  |  |
| `eyebrow` | `string` |  |  |  |
| `description` | `string` |  |  |  |
| `actions` | `Snippet` |  |  |  |
| `metrics` | `Snippet` |  |  |  |
| `details` | `Snippet` |  |  |  |
| `activity` | `Snippet` |  |  |  |
| `related` | `Snippet` |  |  |  |
| `footer` | `Snippet` |  |  |  |
| `kpis` | `Array<{ label: string; value: string \| number; detail?: string; trend?: string; trendTone?: MetricTrendTone }>` |  |  |  |
| `sections` | `Array<{ title?: string; items: DescriptionItem[]; columns?: number }>` |  |  |  |
| `fields` | `DescriptionItem[]` |  |  |  |
| `activityItems` | `TimelineItem[]` |  |  |  |
| `relatedMembers` | `MemberSummary[]` |  |  |  |
| `pageId` | `string` |  |  | `'advanced-detail'` |
| `width` | `'narrow' \| 'default' \| 'wide'` |  |  | `'wide'` |

### AdvancedFormTemplate

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/templates/AdvancedFormTemplate.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `title` | `string` | yes |  |  |
| `description` | `string` |  |  |  |
| `actions` | `Snippet` |  |  |  |
| `form` | `Snippet` | yes |  |  |
| `summary` | `Snippet` |  |  |  |
| `activity` | `Snippet` |  |  |  |
| `footer` | `Snippet` |  |  |  |
| `pageId` | `string` |  |  | `'advanced-form'` |
| `width` | `'narrow' \| 'default' \| 'wide'` |  |  | `'wide'` |

### AdvancedProfileTemplate

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/templates/AdvancedProfileTemplate.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `title` | `string` | yes |  |  |
| `eyebrow` | `string` |  |  |  |
| `description` | `string` |  |  |  |
| `actions` | `Snippet` |  |  |  |
| `metrics` | `Snippet` |  |  |  |
| `profile` | `Snippet` | yes |  |  |
| `tabs` | `Snippet` |  |  |  |
| `projects` | `Snippet` |  |  |  |
| `permissions` | `Snippet` |  |  |  |
| `activity` | `Snippet` |  |  |  |
| `footer` | `Snippet` |  |  |  |
| `pageId` | `string` |  |  | `'advanced-profile'` |
| `width` | `'narrow' \| 'default' \| 'wide'` |  |  | `'wide'` |

### AdvancedQueryBuilder

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/QueryBuilder.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `fields` | `QueryField[]` |  |  | `[]` |
| `initialValue` | `QueryGroup` |  |  |  |
| `maxDepth` | `number` |  |  | `3` |
| `readOnly` | `boolean` |  |  | `false` |
| `onchange` | `((value: QueryGroup) => void)` |  |  |  |
| `class` | `string` |  |  | `''` |

### Affix

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Affix.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `top` | `number` |  |  |  |
| `offsetTop` | `number` |  |  |  |
| `bottom` | `number` |  |  |  |
| `offsetBottom` | `number` |  |  |  |
| `target` | `string \| (() => HTMLElement \| Window \| null)` |  |  | `'window'` |
| `children` | `Snippet` | yes |  |  |
| `class` | `string` |  |  | `''` |
| `style` | `string` |  |  |  |
| `onchange` | `((stuck: boolean) => void)` |  |  |  |
| `onChange` | `((stuck: boolean) => void)` |  |  |  |

### AnalysisTemplate

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/templates/AnalysisTemplate.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `title` | `string` | yes |  |  |
| `description` | `string` |  |  |  |
| `actions` | `Snippet` |  |  |  |
| `filters` | `Snippet` |  |  |  |
| `metrics` | `Snippet` |  |  |  |
| `charts` | `Snippet` |  |  |  |
| `records` | `Snippet` |  |  |  |
| `footer` | `Snippet` |  |  |  |
| `kpis` | `Array<{ label: string; value: string \| number; detail?: string; trend?: string; trendTone?: MetricTrendTone }>` |  |  |  |
| `breakdownItems` | `Array<{ label: string; value: string \| number; percent?: number; detail?: string }>` |  |  |  |
| `recordItems` | `DescriptionItem[]` |  |  |  |
| `pageId` | `string` |  |  | `'analysis'` |
| `width` | `'narrow' \| 'default' \| 'wide'` |  |  | `'wide'` |

### Anchor

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Anchor.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `items` | `AnchorItem[]` |  |  | `[]` |
| `direction` | `'vertical' \| 'horizontal'` |  |  | `'vertical'` |
| `offset` | `number` |  |  | `96` |
| `targetOffset` | `number` |  |  |  |
| `boundary` | `number \| 'start' \| 'end' \| 'center' \| 'nearest'` |  |  | `'start'` |
| `lineless` | `boolean` |  |  | `false` |
| `affix` | `boolean` |  |  | `false` |
| `changeHash` | `boolean` |  |  | `false` |
| `label` | `string` |  |  | `'On this page'` |
| `getContainer` | `(() => HTMLElement \| Window \| null)` |  |  |  |
| `class` | `string` |  |  | `''` |
| `children` | `Snippet` |  |  |  |
| `onselect` | `(id: string) => void` |  |  |  |
| `onSelect` | `(id: string) => void` |  |  |  |
| `onChange` | `(id: string) => void` |  |  |  |

### AnchorLink

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/AnchorLink.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `href` | `string` |  |  |  |
| `id` | `string` |  |  |  |
| `title` | `string` |  |  |  |
| `label` | `string` |  |  |  |
| `level` | `number` |  |  |  |
| `class` | `string` |  |  | `''` |
| `children` | `Snippet` |  |  |  |

### AnimatedCounter

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/AnimatedCounter.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `value` | `number \| string` | yes |  |  |
| `duration` | `number` |  |  | `600` |
| `class` | `string` |  |  | `''` |

### AnomalyBadge

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/AnomalyBadge.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `value` | `number` | yes |  |  |
| `baseline` | `number` | yes |  |  |
| `threshold` | `number` |  |  | `0.2` |
| `formatter` | `(val: number) => string` |  |  | `(v) => v.toString()` |
| `lowerIsBetter` | `boolean` |  |  | `false` |
| `class` | `string` |  |  | `''` |

### AntiTamperWatermark

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/WatermarkContainer.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `content` | `string \| string[]` |  |  | `'CONFIDENTIAL'` |
| `image` | `string` |  |  |  |
| `width` | `number` |  |  | `240` |
| `height` | `number` |  |  | `140` |
| `rotate` | `number` |  |  | `-22` |
| `fontSize` | `number` |  |  | `14` |
| `fontFamily` | `string` |  |  | `'sans-serif'` |
| `color` | `string` |  |  | `'rgba(128, 128, 128, 0.18)'` |
| `gapX` | `number` |  |  | `48` |
| `gapY` | `number` |  |  | `48` |
| `zIndex` | `number` |  |  | `9999` |
| `antiTamper` | `boolean` |  |  | `true` |
| `inherit` | `boolean` |  |  | `true` |
| `class` | `string` |  |  | `''` |
| `children` | `Snippet` |  |  |  |

### ApiKeyList

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/ApiKeyList.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `keys` | `ApiKeySummary[]` |  |  | `[]` |
| `state` | `BlockingDataStateKind` |  |  |  |
| `stateTitle` | `string` |  |  |  |
| `stateDescription` | `string` |  |  |  |
| `retry` | `() => void` |  |  |  |
| `retryLabel` | `string` |  |  |  |
| `loadingLabel` | `string` |  |  |  |
| `copiedKeyId` | `string \| null` |  |  | `null` |
| `oncopy` | `(key: ApiKeySummary) => void` |  |  |  |
| `onrevoke` | `(key: ApiKeySummary) => void` |  |  |  |
| `class` | `string` |  |  | `''` |

### App

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/App.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `class` | `string` |  |  | `''` |
| `mountToast` | `boolean` |  |  | `true` |
| `mountNotification` | `boolean` |  |  | `true` |
| `children` | `unknown` |  |  |  |

### AppearanceSettings

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/AppearanceSettings.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `headingLevel` | `'h1' \| 'h2'` |  |  | `'h1'` |

### AppFooter

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/AppFooter.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `copyright` | `string` |  |  |  |
| `links` | `FooterLink[]` |  |  | `[]` |
| `columns` | `FooterColumn[]` |  |  | `[]` |
| `ariaLabel` | `string` |  |  | `'Footer'` |
| `class` | `string` |  |  | `''` |
| `children` | `Snippet` |  |  |  |

### AppListSwitcher

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/AppListSwitcher.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `appList` | `readonly AppListItem[]` | yes |  |  |
| `title` | `string` |  |  |  |
| `onNavigate` | `((path: string) => void)` |  |  |  |

### AppShellPage

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/AppShellPage.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `children` | `Snippet` | yes |  |  |
| `sidebar` | `Snippet` |  |  |  |
| `sidebarFooter` | `Snippet` |  |  |  |
| `topbarStart` | `Snippet` |  |  |  |
| `topbar` | `Snippet` |  |  |  |
| `topbarEnd` | `Snippet` |  |  |  |
| `aside` | `Snippet` |  |  |  |
| `footer` | `Snippet` |  |  |  |
| `width` | `Width` |  |  | `'default'` |
| `collapsed` | `boolean` |  |  | `false` |
| `mobileOpen` | `boolean` |  | $bindable | `false` |
| `label` | `string` |  |  |  |
| `skipLabel` | `string` |  |  |  |
| `contentId` | `string` |  |  |  |
| `class` | `string` |  |  | `''` |

### AreaChart

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/AreaChart.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `data` | `AreaPoint[]` |  |  | `[]` |
| `categories` | `string[]` |  |  | `[]` |
| `series` | `AreaSeriesItem[]` |  |  |  |
| `height` | `number` |  |  | `200` |
| `strokeWidth` | `number` |  |  | `2` |
| `fill` | `boolean` |  |  | `true` |
| `smooth` | `boolean` |  |  | `false` |
| `markLine` | `MarkLineSpec[]` |  |  | `[]` |
| `markArea` | `MarkAreaSpec[]` |  |  | `[]` |
| `markPoint` | `MarkPointSpec[]` |  |  | `[]` |
| `locale` | `string` |  |  |  |
| `decimateThreshold` | `number` |  |  | `500` |
| `showZoomControls` | `boolean` |  |  | `false` |
| `slider` | `boolean` |  |  |  |
| `brush` | `boolean` |  |  | `false` |
| `brushRange` | `[number, number] \| null` |  |  |  |
| `onBrushChange` | `(range: [number, number] \| null) => void` |  |  |  |
| `yDomain` | `readonly [number, number]` |  |  |  |
| `showLegend` | `boolean` |  |  | `true` |
| `showTooltip` | `boolean` |  |  | `true` |
| `showExport` | `boolean` |  |  | `false` |
| `exportFilename` | `string` |  |  | `'area-chart'` |
| `loading` | `boolean` |  |  | `false` |
| `error` | `string \| boolean \| Error \| null` |  |  | `null` |
| `emptyText` | `string` |  |  |  |
| `onSelect` | `(payload: AreaSelectPayload) => void` |  |  |  |
| `class` | `string` |  |  | `''` |

### AuditLogDrawer

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/AuditLogDrawer.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |
| `resource` | `string` | yes |  |  |
| `recordId` | `string \| number` |  |  |  |
| `loadEntries` | `AuditLogDrawerLoader` |  |  |  |
| `title` | `string` |  |  |  |
| `description` | `string` |  |  |  |

### AuditSection

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/AuditSection.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `title` | `string` | yes |  |  |
| `description` | `string` |  |  |  |
| `eyebrow` | `string` |  |  |  |
| `accent` | `AuditAccent` |  |  | `'primary'` |
| `actions` | `Snippet` |  |  |  |
| `children` | `Snippet` |  |  |  |
| `class` | `string` |  |  | `''` |
| `state` | `AuditDataState` |  |  | `'ready'` |
| `message` | `string` |  |  |  |
| `retry` | `(() => void)` |  |  |  |

### AuditTimeline

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/AuditTimeline.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `items` | `TimelineItem[]` |  |  | `[]` |
| `emptyTitle` | `string` |  |  |  |
| `emptyDescription` | `string` |  |  |  |
| `state` | `BlockingDataStateKind` |  |  |  |
| `stateTitle` | `string` |  |  |  |
| `stateDescription` | `string` |  |  |  |
| `retry` | `(() => void)` |  |  |  |
| `retryLabel` | `string` |  |  |  |
| `loadingLabel` | `string` |  |  |  |
| `action` | `Snippet` |  |  |  |
| `class` | `string` |  |  | `''` |

### Authenticated

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Authenticated.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `fallback` | `Snippet` |  |  |  |
| `loading` | `Snippet` |  |  |  |
| `redirectTo` | `string` |  |  | `'/login'` |
| `appendCurrentPathToQuery` | `boolean` |  |  | `true` |
| `children` | `unknown` |  |  |  |

### AuthPageShell

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/AuthPageShell.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `brand` | `string` | yes |  |  |
| `title` | `string` | yes |  |  |
| `description` | `string` |  |  |  |
| `children` | `Snippet` | yes |  |  |
| `footer` | `Snippet` |  |  |  |
| `brandMark` | `Snippet` |  |  |  |
| `showAside` | `boolean` |  |  | `true` |

### AutoComplete

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/AutoComplete.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `resource` | `string` |  |  |  |
| `options` | `readonly (string \| AutoCompleteOption)[]` |  |  |  |
| `allowClear` | `boolean` |  |  | `true` |
| `freeSolo` | `boolean` |  |  |  |
| `strict` | `boolean` |  |  | `false` |
| `filterOption` | `((query: string, option: AutoCompleteOption) => boolean)` |  |  |  |
| `value` | `string \| number \| null` |  | $bindable | `null` |
| `defaultValue` | `string \| number \| null` |  |  |  |
| `onChange` | `(value: string \| number \| null) => void` |  |  |  |
| `onSelect` | `(value: string \| number \| null) => void` |  |  |  |
| `onchange` | `(value: string \| number \| null) => void` |  |  |  |
| `optionLabel` | `string` |  |  | `'title'` |
| `optionValue` | `string` |  |  | `'id'` |
| `placeholder` | `string` |  |  |  |
| `loading` | `boolean` |  |  | `false` |
| `size` | `AutoCompleteSize` |  |  |  |
| `variant` | `ControlVariant` |  |  |  |
| `status` | `AutoCompleteStatus` |  |  | `'normal'` |
| `renderOption` | `Snippet<[AutoCompleteOption, boolean]>` |  |  |  |
| `onSearch` | `\| ((value: string) => Filter[]) \| ((value: string) => readonly (string \| AutoCompleteOption)[]) \| ((value: ...` |  |  |  |
| `fetchSize` | `number` |  |  | `50` |
| `requestTimeout` | `number` |  |  |  |
| `debounce` | `number` |  |  | `300` |
| `virtualized` | `boolean` |  |  | `true` |
| `itemHeight` | `number` |  |  | `36` |
| `viewportHeight` | `number` |  |  | `280` |
| `disabled` | `boolean` |  |  | `false` |
| `id` | `string` |  |  |  |
| `class` | `string` |  |  |  |
| `aria-label` | `string` |  |  |  |
| `aria-describedby` | `string` |  |  |  |
| `aria-invalid` | `boolean \| 'true' \| 'false'` |  |  |  |
| `'aria-label'` | `unknown` |  |  |  |
| `'aria-describedby'` | `unknown` |  |  |  |
| `'aria-invalid'` | `unknown` |  |  |  |

### AutoForm

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/AutoForm.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `resourceName` | `string` | yes |  |  |
| `rendering` | `ResourceRendering` |  |  |  |
| `id` | `string \| number` |  |  |  |
| `mode` | `'create' \| 'edit' \| 'clone' \| 'show'` |  |  | `'create'` |
| `columns` | `1 \| 2 \| 3 \| 4` |  |  | `1` |
| `showHeader` | `boolean` |  |  | `true` |
| `fieldRenderer` | `Snippet<[{ field: FieldDefinition; value: unknown; onchange: (v: unknown) => void }]>` |  |  |  |
| `fields` | `Record< string, Snippet<[{ field: FieldDefinition; value: unknown; onchange: (v: unknown) => void; disabled...` |  |  |  |
| `formActions` | `Snippet<[{ isLoading: boolean; isDisabled: boolean; onSubmit: () => void }]>` |  |  |  |
| `headerContent` | `Snippet` |  |  |  |
| `onSuccess` | `() => void` |  |  |  |
| `redirect` | `'list' \| false` |  |  | `'list'` |
| `onCancel` | `() => void` |  |  |  |
| `onNavigationGuardReady` | `(guard: (fn: () => void) => void) => void` |  |  |  |
| `onDirtyChange` | `(dirty: boolean) => void` |  |  |  |
| `showErrorSummary` | `boolean` |  |  | `true` |
| `upload` | `UploadHandler` |  |  |  |
| `cancelUpload` | `UploadCancelHandler` |  |  |  |
| `draftFields` | `readonly string[]` |  |  |  |
| `onDraftChange` | `(draft: Record<string, unknown>) => void` |  |  |  |
| `autoSave` | `AutoSaveOptions` |  |  |  |
| `layout` | `'vertical' \| 'horizontal' \| 'inline'` |  |  |  |
| `labelWidth` | `number \| string` |  |  |  |
| `labelCol` | `number` |  |  |  |
| `labelAlign` | `'left' \| 'right'` |  |  |  |
| `scrollToFirstError` | `boolean` |  |  |  |
| `readonlyMode` | `'disabled' \| 'descriptions'` |  |  | `'disabled'` |
| `validate` | `(values: Record<string, unknown>) => Record<string, string> \| null` |  |  |  |
| `convertValues` | `(values: Record<string, unknown>) => Record<string, unknown>` |  |  |  |
| `transformValues` | `(values: Record<string, unknown>) => Record<string, unknown>` |  |  |  |
| `collapsibleGroups` | `boolean` |  |  | `false` |
| `defaultCollapsedGroups` | `string[]` |  |  | `[]` |
| `groupExtra` | `Snippet<[{ group: FormLayoutGroup; index: number }]>` |  |  |  |
| `grid` | `boolean` |  |  | `false` |
| `rowProps` | `ProFormRowProps` |  |  |  |
| `colProps` | `ProFormColProps` |  |  |  |
| `request` | `() => Promise<Record<string, unknown>>` |  |  |  |
| `omitNil` | `boolean` |  |  | `false` |
| `syncToUrl` | `boolean` |  |  | `false` |
| `submitter` | `ProFormSubmitterConfig \| false` |  |  |  |

### AutoSaveIndicator

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/AutoSaveIndicator.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `status` | `'idle' \| 'loading' \| 'success' \| 'error'` |  |  | `'idle'` |
| `error` | `string` |  |  |  |

### AutoTable

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/AutoTable.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `resourceName` | `string` |  |  | `'table'` |
| `fieldDefs` | `AutoTableColumnField[]` |  |  |  |
| `request` | `AutoTableRequestFn` |  |  |  |
| `syncWithLocation` | `boolean` |  |  | `true` |
| `rendering` | `ResourceRendering` |  |  |  |
| `gridBody` | `Snippet<[AutoTableGridState]>` |  |  |  |
| `selectable` | `boolean` |  |  | `true` |
| `allowSelectAllMatching` | `boolean` |  |  | `false` |
| `density` | `'compact' \| 'default' \| 'comfortable'` |  |  |  |
| `showHeader` | `boolean` |  |  | `true` |
| `title` | `string` |  |  |  |
| `showFilterTags` | `boolean` |  |  | `true` |
| `showDensitySwitcher` | `boolean` |  |  | `true` |
| `showRefresh` | `boolean` |  |  | `true` |
| `showFullscreen` | `boolean` |  |  | `true` |
| `headerActions` | `Snippet` |  |  |  |
| `columns` | `Record<string, Snippet<[{ value: unknown; record: Record<string, unknown> }]>>` |  |  |  |
| `defaultCellRenderer` | `Snippet<[{ field: FieldDefinition; value: unknown; record: Record<string, unknown> }]>` |  |  |  |
| `rowActions` | `Snippet<[{ record: Record<string, unknown>; id: string \| number }]>` |  |  |  |
| `emptyState` | `Snippet` |  |  |  |
| `expandedRowRender` | `Snippet<[{ record: Record<string, unknown> }]>` |  |  |  |
| `expandedRowKeys` | `(string \| number)[]` |  |  |  |
| `defaultExpandedRowKeys` | `(string \| number)[]` |  |  |  |
| `onExpandedRowsChange` | `(keys: (string \| number)[]) => void` |  |  |  |
| `pagination` | `{ current: number; pageSize: number }` |  |  |  |
| `sorters` | `Sort[]` |  |  |  |
| `initialListState` | `ListStateSnapshot` |  |  |  |
| `onListStateChange` | `((state: ListStateSnapshot) => void)` |  |  |  |
| `batchActions` | `Snippet<[{ selectedIds: (string \| number)[]; selection: BatchSelection }]>` |  |  |  |
| `summary` | `Snippet<[{ data: BaseRecord[]; total: number; visibleColumnsCount: number }]>` |  |  |  |
| `summaryColumns` | `readonly AutoTableSummaryColumn[]` |  |  |  |
| `childrenColumnName` | `string` |  |  |  |
| `defaultExpandAllRows` | `boolean` |  |  | `false` |
| `virtual` | `boolean` |  |  | `false` |
| `virtualRowHeight` | `number` |  |  | `44` |
| `virtualViewportHeight` | `number` |  |  | `480` |
| `deleteVariables` | `unknown` |  |  |  |
| `savedViewProvider` | `SavedListViewProvider` |  |  |  |
| `applyRemoteDefaultView` | `boolean` |  |  | `false` |
| `exportTaskName` | `string` |  |  |  |
| `exportTaskProvider` | `TaskProvider` |  |  |  |
| `exportTaskIdempotencyKey` | `string` |  |  |  |
| `exportFormat` | `ExportFormat` |  |  | `'csv'` |
| `exportMaxItemCount` | `number` |  |  |  |
| `detailWorkspace` | `DetailWorkspaceSectionsConfig` |  |  |  |
| `columnPinning` | `SavedListViewColumnPinning` |  |  |  |
| `defaultColumnPinning` | `SavedListViewColumnPinning` |  |  |  |
| `onColumnPinningChange` | `((pinning: SavedListViewColumnPinning) => void)` |  |  |  |
| `resizableColumns` | `boolean` |  |  |  |
| `columnGroups` | `AutoTableColumnGroup[]` |  |  |  |
| `cellSpan` | `((ctx: AutoTableCellSpanContext) => AutoTableCellSpanResult)` |  |  |  |
| `selectionMode` | `'checkbox' \| 'radio'` |  |  | `'checkbox'` |
| `getRowSelectable` | `((record: Record<string, unknown>) => boolean)` |  |  |  |
| `rowDisabledReason` | `((record: Record<string, unknown>) => string)` |  |  |  |
| `onSelectionChange` | `((selectedIds: Array<string \| number>, selection: BatchSelection) => void)` |  |  |  |
| `filterMode` | `'popover' \| 'bar' \| 'light'` |  |  |  |
| `pollingInterval` | `number` |  |  |  |
| `polling` | `number \| ((dataSource: readonly Record<string, unknown>[]) => number)` |  |  |  |
| `pollingInBackground` | `boolean` |  |  | `false` |
| `draggableRows` | `boolean` |  |  | `false` |
| `dragSortKey` | `string` |  |  |  |
| `onRowReorder` | `((fromIndex: number, toIndex: number, rows: Record<string, unknown>[]) => void \| Promise<void>)` |  |  |  |
| `actionRef` | `((actions: AutoTableActionRef) => void)` |  |  |  |
| `formRef` | `((form: AutoTableFormRef) => void)` |  |  |  |
| `revalidateOnFocus` | `boolean` |  |  | `false` |
| `tableExtraRender` | `Snippet<[{ data: Record<string, unknown>[]; total: number; selectedIds: Array<string \| number> }]>` |  |  |  |
| `ghost` | `boolean` |  |  | `false` |
| `beforeSearchSubmit` | `((params: Record<string, unknown>) => Record<string, unknown>)` |  |  |  |
| `viewMode` | `'table' \| 'card'` |  | $bindable | `'table'` |
| `allowViewSwitch` | `boolean` |  |  | `false` |
| `cardRender` | `Snippet<[{ record: Record<string, unknown>; id: string \| number; selected: boolean; toggleSelect: () => voi...` |  |  |  |
| `stickyHeader` | `boolean` |  |  | `false` |
| `toolbarTabs` | `readonly AutoTableToolbarTab[]` |  |  |  |
| `activeToolbarTab` | `string` |  | $bindable | `undefined` |
| `onToolbarTabChange` | `((key: string) => void)` |  |  |  |
| `headerFilter` | `boolean` |  |  | `false` |
| `multiSort` | `boolean` |  |  | `false` |
| `rowClassName` | `((record: Record<string, unknown>, index: number) => string)` |  |  |  |
| `onRowClick` | `((record: Record<string, unknown>, index: number, event: MouseEvent) => void)` |  |  |  |
| `onRowDoubleClick` | `((record: Record<string, unknown>, index: number, event: MouseEvent) => void)` |  |  |  |
| `bordered` | `boolean` |  |  | `false` |
| `size` | `'mini' \| 'small' \| 'default' \| 'large' \| 'middle'` |  |  |  |
| `stripe` | `boolean` |  |  | `false` |
| `params` | `Record<string, unknown>` |  |  |  |
| `manualRequest` | `boolean` |  |  | `false` |
| `debounceTime` | `number` |  |  |  |
| `tableAlertRender` | `Snippet<[{ selectedRowKeys: Array<string \| number>; selectedRows: Record<string, unknown>[]; onCleanSelecte...` |  |  |  |
| `tableAlertOptionRender` | `Snippet<[{ selectedRowKeys: Array<string \| number>; onCleanSelected: () => void }]>` |  |  |  |
| `search` | `AutoTableSearchConfig \| false` |  |  |  |
| `columnsState` | `AutoTableColumnsStateConfig` |  |  |  |
| `toolbar` | `AutoTableToolbarConfig` |  |  |  |
| `editable` | `AutoTableEditableConfig` |  |  |  |

### AvatarField

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/fields/AvatarField.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `src` | `string \| null` |  |  |  |
| `name` | `string \| null` |  |  |  |
| `subtitle` | `string \| null` |  |  |  |
| `status` | `AvatarStatus` |  |  |  |
| `size` | `AvatarSize` |  |  | `'sm'` |
| `shape` | `'circle' \| 'square'` |  |  | `'circle'` |
| `showName` | `boolean` |  |  | `false` |
| `nullLabel` | `string` |  |  | `'—'` |
| `class` | `string` |  |  | `''` |

### AvatarGroup

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/PresenceAvatarGroup.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `users` | `PresenceUser[]` |  |  | `[]` |
| `maxVisible` | `number` |  |  |  |
| `maxCount` | `number` |  |  |  |
| `maxPopoverTrigger` | `'hover' \| 'click'` |  |  | `'hover'` |
| `shape` | `'circle' \| 'square'` |  |  | `'circle'` |
| `label` | `string` |  |  |  |
| `size` | `'sm' \| 'md' \| 'lg' \| 'mini' \| 'small' \| 'default' \| 'large'` |  |  | `'md'` |
| `showStatusDot` | `boolean` |  |  | `true` |
| `class` | `string` |  |  | `''` |
| `onuserclick` | `((user: PresenceUser) => void)` |  |  |  |
| `children` | `Snippet` |  |  |  |

### BackTop

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/BackTop.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `threshold` | `number` |  |  | `200` |
| `visibleHeight` | `number` |  |  |  |
| `target` | `string \| HTMLElement \| Window \| (() => HTMLElement \| Window \| null)` |  |  |  |
| `label` | `string` |  |  |  |
| `class` | `string` |  |  | `""` |
| `style` | `string` |  |  |  |
| `duration` | `number` |  |  | `450` |
| `children` | `Snippet` |  |  |  |
| `onclick` | `() => void` |  |  |  |
| `onClick` | `() => void` |  |  |  |

### BadgeRibbon

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Ribbon.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `text` | `string \| Snippet` |  |  |  |
| `color` | `'primary' \| 'success' \| 'warning' \| 'destructive' \| 'info' \| 'purple' \| 'pink' \| string` |  |  | `'primary'` |
| `placement` | `RibbonPlacement` |  |  | `'end'` |
| `class` | `string` |  |  | `''` |
| `ribbonClass` | `string` |  |  | `''` |
| `children` | `Snippet` |  |  |  |

### BarChart

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/BarChart.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `data` | `DataPoint[]` |  |  | `[]` |
| `categories` | `string[]` |  |  | `[]` |
| `series` | `BarSeriesItem[]` |  |  |  |
| `height` | `number` |  |  | `220` |
| `stacked` | `boolean` |  |  | `false` |
| `percent` | `boolean` |  |  | `false` |
| `orientation` | `'vertical' \| 'horizontal'` |  |  | `'vertical'` |
| `showBackground` | `boolean` |  |  | `false` |
| `markLine` | `MarkLineSpec[]` |  |  | `[]` |
| `markArea` | `MarkAreaSpec[]` |  |  | `[]` |
| `locale` | `string` |  |  |  |
| `showValues` | `boolean` |  |  | `true` |
| `showLabels` | `boolean` |  |  |  |
| `showLegend` | `boolean` |  |  | `true` |
| `showTooltip` | `boolean` |  |  | `true` |
| `showZoomControls` | `boolean` |  |  | `false` |
| `slider` | `boolean` |  |  |  |
| `brush` | `boolean` |  |  | `false` |
| `brushRange` | `[number, number] \| null` |  |  |  |
| `onBrushChange` | `((range: [number, number] \| null) => void)` |  |  |  |
| `yDomain` | `readonly [number, number]` |  |  |  |
| `showExport` | `boolean` |  |  | `false` |
| `exportFilename` | `string` |  |  | `'bar-chart'` |
| `loading` | `boolean` |  |  | `false` |
| `error` | `string \| boolean \| Error \| null` |  |  | `null` |
| `emptyText` | `string` |  |  |  |
| `onSelect` | `((payload: BarSelectPayload) => void)` |  |  |  |
| `class` | `string` |  |  | `''` |

### Barcode

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Barcode.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `value` | `string` | yes |  |  |
| `format` | `BarcodeFormat` |  |  | `'CODE128'` |
| `width` | `number` |  |  | `2` |
| `height` | `number` |  |  | `60` |
| `showText` | `boolean` |  |  | `true` |
| `text` | `string` |  |  |  |
| `showActions` | `boolean` |  |  | `false` |
| `bordered` | `boolean` |  |  | `true` |
| `color` | `string` |  |  |  |
| `margin` | `number` |  |  | `8` |
| `class` | `string` |  |  | `''` |

### BasicDetailTemplate

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/templates/BasicDetailTemplate.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `title` | `string` | yes |  |  |
| `eyebrow` | `string` |  |  |  |
| `description` | `string` |  |  |  |
| `actions` | `Snippet` |  |  |  |
| `steps` | `Snippet` |  |  |  |
| `details` | `Snippet` |  |  |  |
| `summary` | `Snippet` |  |  |  |
| `comparison` | `Snippet` |  |  |  |
| `history` | `Snippet` |  |  |  |
| `footer` | `Snippet` |  |  |  |
| `fields` | `DescriptionItem[]` |  |  |  |
| `sections` | `DetailSection[]` |  |  |  |
| `summaryItems` | `DescriptionItem[]` |  |  |  |
| `historyItems` | `TimelineItem[]` |  |  |  |
| `pageId` | `string` |  |  | `'detail'` |
| `width` | `'narrow' \| 'default' \| 'wide'` |  |  | `'default'` |

### BasicFormTemplate

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/templates/BasicFormTemplate.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `title` | `string` | yes |  |  |
| `description` | `string` |  |  |  |
| `actions` | `Snippet` |  |  |  |
| `form` | `Snippet` |  |  |  |
| `footer` | `Snippet` |  |  |  |
| `fields` | `FieldDefinition[]` |  |  | `[]` |
| `values` | `Record<string, unknown>` |  | $bindable | `{}` |
| `onsubmit` | `(values: Record<string, unknown>) => void \| Promise<void>` |  |  |  |
| `oncancel` | `() => void` |  |  |  |
| `submitText` | `string` |  |  | `'Submit'` |
| `cancelText` | `string` |  |  | `'Cancel'` |
| `pageId` | `string` |  |  | `'basic-form'` |
| `width` | `'narrow' \| 'default' \| 'wide'` |  |  | `'narrow'` |

### BasicListTemplate

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/templates/BasicListTemplate.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `title` | `string` | yes |  |  |
| `description` | `string` |  |  |  |
| `actions` | `Snippet` |  |  |  |
| `toolbar` | `Snippet` |  |  |  |
| `items` | `Snippet` |  |  |  |
| `footer` | `Snippet` |  |  |  |
| `listItems` | `ListItem[]` |  |  |  |
| `rows` | `ListItem[]` |  |  |  |
| `pageId` | `string` |  |  | `'basic-list'` |
| `width` | `'narrow' \| 'default' \| 'wide'` |  |  | `'wide'` |

### BasicProfileTemplate

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/templates/BasicProfileTemplate.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `title` | `string` | yes |  |  |
| `eyebrow` | `string` |  |  |  |
| `description` | `string` |  |  |  |
| `actions` | `Snippet` |  |  |  |
| `profile` | `Snippet` | yes |  |  |
| `activity` | `Snippet` |  |  |  |
| `projects` | `Snippet` |  |  |  |
| `footer` | `Snippet` |  |  |  |
| `pageId` | `string` |  |  | `'basic-profile'` |
| `width` | `'narrow' \| 'default' \| 'wide'` |  |  | `'default'` |

### BatchActionBar

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/BatchActionBar.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `selectedCount` | `number` |  |  | `0` |
| `totalCount` | `number` |  |  |  |
| `selectedLabel` | `string` |  |  |  |
| `clearLabel` | `string` |  |  |  |
| `ariaLabel` | `string` |  |  |  |
| `pending` | `boolean` |  |  | `false` |
| `pendingLabel` | `string` |  |  |  |
| `forceVisible` | `boolean` |  |  | `false` |
| `variant` | `'default' \| 'floating' \| 'subtle'` |  |  | `'default'` |
| `onclear` | `() => void` |  |  |  |
| `actions` | `Snippet` |  |  |  |
| `children` | `Snippet` |  |  |  |
| `class` | `string` |  |  | `''` |

### BatchEditModal

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/BatchEditModal.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `open` | `boolean` |  |  | `false` |
| `selectedCount` | `number` |  |  | `0` |
| `resourceName` | `string` |  |  | `'数据记录'` |
| `fields` | `BatchFieldOption[]` |  |  | `[]` |
| `onconfirm` | `((changes: BatchEditChange[]) => Promise<void> \| void)` |  |  |  |
| `onclose` | `(() => void)` |  |  |  |
| `class` | `string` |  |  | `''` |

### BatchEditorModal

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/BatchEditModal.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `open` | `boolean` |  |  | `false` |
| `selectedCount` | `number` |  |  | `0` |
| `resourceName` | `string` |  |  | `'数据记录'` |
| `fields` | `BatchFieldOption[]` |  |  | `[]` |
| `onconfirm` | `((changes: BatchEditChange[]) => Promise<void> \| void)` |  |  |  |
| `onclose` | `(() => void)` |  |  |  |
| `class` | `string` |  |  | `''` |

### BetaSchemaForm

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/BetaSchemaForm.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `columns` | `readonly BetaSchemaColumn[] \| readonly (readonly BetaSchemaColumn[])[]` | yes |  |  |
| `layoutType` | `SchemaFormLayoutType` |  |  | `'Form'` |
| `steps` | `readonly BetaSchemaStepConfig[]` |  |  |  |
| `shouldUpdate` | `boolean \| ((newValues: Record<string, unknown>, oldValues: Record<string, unknown>) => boolean)` |  |  | `true` |
| `rowProps` | `ProFormRowProps` |  |  |  |
| `colProps` | `ProFormColProps` |  |  |  |
| `grid` | `boolean` |  |  | `false` |
| `initialValues` | `Record<string, unknown>` |  |  |  |
| `value` | `Record<string, unknown>` |  | $bindable | `{}` |
| `values` | `Record<string, unknown>` |  | $bindable | `undefined` |
| `onFinish` | `((data: Record<string, unknown>) => void \| Promise<void>)` |  |  |  |
| `onsubmit` | `((data: Record<string, unknown>) => void \| Promise<void>)` |  |  |  |
| `onValuesChange` | `((changed: Record<string, unknown>, allValues: Record<string, unknown>) => void)` |  |  |  |
| `onvalidationerror` | `((issues: SchemaFormIssue[]) => void)` |  |  |  |
| `submitText` | `string` |  |  |  |
| `submitter` | `ProFormSubmitterConfig \| false` |  |  |  |
| `title` | `string` |  |  |  |
| `open` | `boolean` |  | $bindable | `false` |
| `triggerText` | `string` |  |  |  |
| `trigger` | `Snippet<[{ open: () => void }]>` |  |  |  |
| `onopenchange` | `((open: boolean) => void)` |  |  |  |
| `layout` | `'vertical' \| 'horizontal' \| 'inline'` |  |  | `'vertical'` |
| `labelWidth` | `number \| string` |  |  |  |
| `labelAlign` | `'left' \| 'right'` |  |  | `'left'` |
| `disabled` | `boolean` |  |  | `false` |
| `readonly` | `boolean` |  |  | `false` |
| `locale` | `string` |  |  |  |
| `cols` | `1 \| 2 \| 3 \| 4` |  |  | `3` |
| `defaultCollapsed` | `boolean` |  |  | `true` |
| `collapsed` | `boolean` |  | $bindable |  |
| `defaultColsNumber` | `number` |  |  |  |
| `optionRender` | `false \| Snippet` |  |  |  |
| `scrollToFirstError` | `boolean` |  |  | `true` |
| `idPrefix` | `string` |  |  |  |
| `class` | `string` |  |  | `''` |

### BidirectionalBarChart

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/BidirectionalBarChart.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `data` | `BidirectionalBarDatum[]` |  |  | `[]` |
| `leftLabel` | `string` |  |  | `'Outbound'` |
| `rightLabel` | `string` |  |  | `'Inbound'` |
| `height` | `number` |  |  | `220` |
| `showTooltip` | `boolean` |  |  | `true` |
| `locale` | `string` |  |  |  |
| `class` | `string` |  |  | `''` |

### BooleanField

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/fields/BooleanField.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `value` | `boolean \| null` | yes |  |  |
| `mode` | `'icon' \| 'badge' \| 'tag' \| 'text'` |  |  | `'icon'` |
| `trueIcon` | `string` |  |  | `'✓'` |
| `falseIcon` | `string` |  |  | `'✗'` |
| `trueLabel` | `string` |  |  |  |
| `falseLabel` | `string` |  |  |  |
| `nullLabel` | `string` |  |  | `'—'` |
| `trueTone` | `BooleanTone` |  |  | `'success'` |
| `falseTone` | `BooleanTone` |  |  | `'danger'` |
| `class` | `string` |  |  | `''` |

### BoxPlotChart

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/BoxPlotChart.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `data` | `BoxPlotGroup[]` | yes |  |  |
| `height` | `number` |  |  | `280` |
| `width` | `number` |  |  | `480` |
| `showOutliers` | `boolean` |  |  | `true` |
| `showTooltip` | `boolean` |  |  | `true` |
| `locale` | `string` |  |  |  |
| `format` | `(value: number) => string` |  |  |  |
| `class` | `string` |  |  | `''` |

### Breadcrumbs

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Breadcrumbs.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `items` | `BreadcrumbItem[]` |  |  |  |
| `routes` | `BreadcrumbItem[]` |  |  |  |
| `menu` | `MenuItem[]` |  |  |  |
| `separator` | `'slash' \| 'arrow' \| string` |  |  | `'slash'` |
| `maxItems` | `number` |  |  | `0` |
| `maxCount` | `number` |  |  |  |
| `class` | `string` |  |  | `'svadmin-breadcrumbs--spaced'` |

### BubbleChart

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/BubbleChart.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `data` | `BubbleDatum[]` |  |  | `[]` |
| `width` | `number` |  |  | `480` |
| `height` | `number` |  |  | `240` |
| `locale` | `string` |  |  |  |
| `showLegend` | `boolean` |  |  | `true` |
| `showTooltip` | `boolean` |  |  | `true` |
| `class` | `string` |  |  | `''` |

### BulletChart

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/BulletChart.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `data` | `BulletDatum[]` |  |  | `[]` |
| `locale` | `string` |  |  |  |
| `showTooltip` | `boolean` |  |  | `true` |
| `showLegend` | `boolean` |  |  | `true` |
| `loading` | `boolean` |  |  | `false` |
| `error` | `string \| boolean \| Error \| null` |  |  | `null` |
| `emptyText` | `string` |  |  |  |
| `onSelect` | `(item: BulletDatum, index: number) => void` |  |  |  |
| `class` | `string` |  |  | `''` |

### ButtonGroup

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ButtonGroup.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `size` | `'mini' \| 'small' \| 'sm' \| 'default' \| 'large' \| 'lg'` |  |  | `'default'` |
| `variant` | `string` |  |  | `'outline'` |
| `direction` | `'horizontal' \| 'vertical'` |  |  | `'horizontal'` |
| `status` | `'normal' \| 'warning' \| 'danger' \| 'success'` |  |  | `'normal'` |
| `disabled` | `boolean` |  |  | `false` |
| `shape` | `'square' \| 'round' \| 'circle'` |  |  |  |
| `class` | `string` |  |  | `''` |
| `children` | `unknown` |  |  |  |

### Calendar

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Calendar.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `value` | `string` |  | $bindable | `''` |
| `defaultValue` | `string` |  |  |  |
| `events` | `CalendarEvent[]` |  |  | `[]` |
| `locale` | `string` |  |  |  |
| `weekStartsOn` | `0 \| 1 \| 6` |  |  |  |
| `min` | `string` |  |  |  |
| `max` | `string` |  |  |  |
| `card` | `boolean` |  |  | `false` |
| `panel` | `boolean` |  |  |  |
| `mode` | `'month' \| 'year'` |  | $bindable | `'month'` |
| `showModeSwitch` | `boolean` |  |  | `true` |
| `disabledDate` | `(date: Date, iso: string) => boolean` |  |  |  |
| `showTodayButton` | `boolean` |  |  | `true` |
| `headerType` | `'button' \| 'select'` |  |  | `'button'` |
| `disabled` | `boolean` |  |  | `false` |
| `class` | `string` |  |  | `''` |
| `dateCellRender` | `Snippet<[{ date: Date; iso: string; events: CalendarEvent[]; selected: boolean; today: boolean; outside: bo...` |  |  |  |
| `monthCellRender` | `Snippet<[{ year: number; month: number; events: CalendarEvent[] }]>` |  |  |  |
| `headerRender` | `Snippet<[{ value: string; viewYear: number; viewMonth: number; mode: 'month' \| 'year'; onChange: (date: Dat...` |  |  |  |
| `onPanelChange` | `((date: string, mode: 'month' \| 'year') => void)` |  |  |  |
| `onchange` | `(value: string) => void` |  |  |  |
| `onChange` | `(value: string) => void` |  |  |  |

### CalendarHeatmapChart

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/CalendarHeatmapChart.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `data` | `CalendarHeatmapDatum[]` |  |  | `[]` |
| `weeks` | `number` |  |  | `12` |
| `startDate` | `string \| Date` |  |  |  |
| `endDate` | `string \| Date` |  |  |  |
| `showEmptyDays` | `boolean` |  |  | `false` |
| `locale` | `string` |  |  |  |
| `showTooltip` | `boolean` |  |  | `true` |
| `showLegend` | `boolean` |  |  | `true` |
| `showExport` | `boolean` |  |  | `false` |
| `exportFilename` | `string` |  |  | `'calendar-heatmap'` |
| `loading` | `boolean` |  |  | `false` |
| `error` | `string \| boolean \| Error \| null` |  |  | `null` |
| `emptyText` | `string` |  |  |  |
| `onSelect` | `(datum: CalendarHeatmapDatum) => void` |  |  |  |
| `class` | `string` |  |  | `''` |

### Can

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/CanAccess.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `resource` | `string` | yes |  |  |
| `action` | `Action` | yes |  |  |
| `params` | `Record<string, unknown>` |  |  |  |
| `meta` | `Record<string, unknown>` |  |  |  |
| `fallback` | `Snippet` |  |  |  |
| `children` | `unknown` |  |  |  |

### CanAccess

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/CanAccess.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `resource` | `string` | yes |  |  |
| `action` | `Action` | yes |  |  |
| `params` | `Record<string, unknown>` |  |  |  |
| `meta` | `Record<string, unknown>` |  |  |  |
| `fallback` | `Snippet` |  |  |  |
| `children` | `unknown` |  |  |  |

### CancelTaskButton

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/CancelTaskButton.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `taskId` | `string` | yes |  |  |
| `taskProvider` | `import('@svadmin/core').TaskProvider` |  |  |  |
| `onSuccess` | `() => void` |  |  |  |
| `onError` | `(error: unknown) => void` |  |  |  |
| `disabled` | `boolean` |  |  | `false` |
| `variant` | `import('./ui/button/index.js').ButtonVariant` |  |  | `'outline'` |
| `size` | `import('./ui/button/index.js').ButtonSize` |  |  | `'sm'` |
| `children` | `unknown` |  |  |  |

### CandlestickChart

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/CandlestickChart.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `data` | `CandlestickDatum[]` |  |  | `[]` |
| `width` | `number` |  |  | `480` |
| `height` | `number` |  |  | `240` |
| `locale` | `string` |  |  |  |
| `showTooltip` | `boolean` |  |  | `true` |
| `showLegend` | `boolean` |  |  | `true` |
| `class` | `string` |  |  | `''` |

### CardListTemplate

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/templates/CardListTemplate.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `title` | `string` | yes |  |  |
| `description` | `string` |  |  |  |
| `actions` | `Snippet` |  |  |  |
| `tabs` | `Snippet` |  |  |  |
| `filters` | `Snippet` |  |  |  |
| `addCard` | `Snippet` |  |  |  |
| `items` | `Snippet` |  |  |  |
| `footer` | `Snippet` |  |  |  |
| `cards` | `TemplateCardItem[]` |  |  | `[]` |
| `onAddCard` | `() => void` |  |  |  |
| `addCardLabel` | `string` |  |  | `'Add item'` |
| `pageId` | `string` |  |  | `'card-list'` |
| `width` | `'narrow' \| 'default' \| 'wide'` |  |  | `'wide'` |

### Carousel

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Carousel.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `count` | `number` | yes |  |  |
| `index` | `number` |  | $bindable | `0` |
| `current` | `number` |  |  |  |
| `defaultCurrent` | `number` |  |  |  |
| `initialSlide` | `number` |  |  |  |
| `autoPlay` | `boolean \| { interval?: number; hoverToPause?: boolean }` |  |  | `false` |
| `interval` | `number` |  |  | `5000` |
| `moveSpeed` | `number` |  |  | `280` |
| `timingFunc` | `string` |  |  |  |
| `loop` | `boolean` |  |  | `true` |
| `arrowType` | `"always" \| "hover" \| "never"` |  |  | `"hover"` |
| `showArrow` | `"always" \| "hover" \| "never"` |  |  |  |
| `indicatorType` | `"dot" \| "line" \| "slider" \| "never"` |  |  | `"dot"` |
| `indicatorPosition` | `"inner" \| "outer"` |  |  | `"inner"` |
| `dotPosition` | `"top" \| "bottom" \| "left" \| "right"` |  |  | `"bottom"` |
| `effect` | `"scrollx" \| "fade"` |  |  |  |
| `animation` | `"slide" \| "fade" \| "card"` |  |  |  |
| `direction` | `"horizontal" \| "vertical"` |  |  | `"horizontal"` |
| `trigger` | `"click" \| "hover"` |  |  | `"click"` |
| `ariaLabel` | `string` |  |  | `"Carousel"` |
| `children` | `Snippet<[number]>` |  |  |  |
| `class` | `string` |  |  | `""` |
| `beforeChange` | `(current: number, next: number) => void` |  |  |  |
| `afterChange` | `(current: number) => void` |  |  |  |
| `onchange` | `(index: number) => void` |  |  |  |
| `onChange` | `(index: number) => void` |  |  |  |

### Cascader

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Cascader.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `id` | `string` |  |  |  |
| `ariaLabel` | `string` |  |  |  |
| `describedby` | `string` |  |  |  |
| `invalid` | `boolean` |  |  | `false` |
| `mode` | `'default' \| 'panel'` |  |  | `'default'` |
| `options` | `OptionItem[]` |  | $bindable | `[]` |
| `data` | `OptionItem[]` |  |  |  |
| `value` | `PathValue \| PathValue[]` |  | $bindable | `undefined` |
| `separator` | `string` |  |  | `' / '` |
| `placeholder` | `string` |  |  |  |
| `changeOnSelect` | `boolean` |  |  | `false` |
| `expandTrigger` | `'click' \| 'hover'` |  |  | `'click'` |
| `disabled` | `boolean` |  |  | `false` |
| `allowClear` | `boolean` |  |  | `true` |
| `multiple` | `boolean` |  |  | `false` |
| `showCheckboxes` | `boolean` |  |  |  |
| `checkable` | `boolean` |  |  | `false` |
| `checkStrictly` | `boolean` |  |  | `false` |
| `showCheckedStrategy` | `CheckedStrategy` |  |  | `'all'` |
| `showSearch` | `boolean` |  |  | `false` |
| `searchPlaceholder` | `string` |  |  |  |
| `maxTagCount` | `number` |  |  | `2` |
| `displayRender` | `((labels: string[], selectedOptions: OptionItem[][]) => string)` |  |  |  |
| `loadChildren` | `((node: OptionItem) => Promise<OptionItem[]>)` |  |  |  |
| `size` | `'mini' \| 'small' \| 'default' \| 'large'` |  |  |  |
| `variant` | `ControlVariant` |  |  |  |
| `fieldNames` | `TreeFieldNames` |  |  |  |
| `class` | `string` |  |  |  |
| `defaultValue` | `PathValue \| PathValue[]` |  |  |  |
| `onchange` | `(value: PathValue \| PathValue[], selectedOptions: OptionItem[] \| OptionItem[][]) => void` |  |  |  |
| `onChange` | `(value: PathValue \| PathValue[], selectedOptions: OptionItem[] \| OptionItem[][]) => void` |  |  |  |

### CascaderPanel

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/CascaderPanel.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `id` | `string` |  |  |  |
| `options` | `OptionItem[]` |  |  | `[]` |
| `data` | `OptionItem[]` |  |  |  |
| `value` | `PathValue \| PathValue[]` |  | $bindable | `undefined` |
| `defaultValue` | `PathValue \| PathValue[]` |  |  |  |
| `activePath` | `(string \| number)[]` |  | $bindable | `[]` |
| `open` | `boolean` |  |  | `true` |
| `separator` | `string` |  |  | `' / '` |
| `changeOnSelect` | `boolean` |  |  | `false` |
| `expandTrigger` | `'click' \| 'hover'` |  |  | `'click'` |
| `disabled` | `boolean` |  |  | `false` |
| `multiple` | `boolean` |  |  | `false` |
| `showCheckboxes` | `boolean` |  |  |  |
| `checkable` | `boolean` |  |  | `false` |
| `checkStrictly` | `boolean` |  |  | `false` |
| `showCheckedStrategy` | `CheckedStrategy` |  |  | `'all'` |
| `showSearch` | `boolean` |  |  | `false` |
| `searchPlaceholder` | `string` |  |  |  |
| `searchTerm` | `string` |  | $bindable | `''` |
| `fieldNames` | `TreeFieldNames` |  |  |  |
| `loadChildren` | `((node: OptionItem) => Promise<OptionItem[]>)` |  |  |  |
| `loadedChildren` | `SvelteMap<string, LoadedChildren>` |  |  |  |
| `panelRef` | `HTMLDivElement \| null` |  | $bindable | `null` |
| `class` | `string` |  |  | `''` |
| `onchange` | `((value: PathValue \| PathValue[], selectedOptions: OptionItem[] \| OptionItem[][]) => void)` |  |  |  |
| `onChange` | `((value: PathValue \| PathValue[], selectedOptions: OptionItem[] \| OptionItem[][]) => void)` |  |  |  |
| `onclose` | `(() => void)` |  |  |  |
| `onEscapeClose` | `(() => void)` |  |  |  |
| `onResolvedOptions` | `((options: OptionItem[]) => void)` |  |  |  |

### ChartContainer

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/ChartContainer.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `title` | `string` | yes |  |  |
| `description` | `string` |  |  |  |
| `actions` | `Snippet` |  |  |  |
| `children` | `Snippet` |  |  |  |
| `class` | `string` |  |  | `''` |
| `state` | `AuditDataState` |  |  | `'ready'` |
| `message` | `string` |  |  |  |
| `retry` | `(() => void)` |  |  |  |
| `data` | `Record<string, unknown>[]` |  |  | `[]` |
| `columns` | `ChartColumn[]` |  |  |  |
| `exportFilename` | `string` |  |  | `'chart-export'` |
| `showExportSvg` | `boolean` |  |  | `true` |
| `showExportPng` | `boolean` |  |  | `false` |
| `showExportCsv` | `boolean` |  |  | `true` |
| `showDataTable` | `boolean` |  |  | `true` |
| `showBrush` | `boolean` |  |  | `true` |
| `brushRange` | `[number, number] \| null` |  | $bindable | `null` |
| `onBrushChange` | `((range: [number, number] \| null) => void)` |  |  |  |

### ChartInteractiveOverlay

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/ChartInteractiveOverlay.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `visible` | `boolean` |  |  | `false` |
| `x` | `number` |  |  | `0` |
| `y` | `number` |  |  | `0` |
| `containerWidth` | `number` |  |  | `480` |
| `title` | `string` |  |  | `''` |
| `items` | `OverlaySeriesValue[]` |  |  | `[]` |
| `locale` | `string` |  |  |  |
| `showZoomControls` | `boolean` |  |  | `false` |
| `totalCount` | `number` |  |  | `0` |
| `zoomRange` | `[number, number]` |  |  | `[0, 0]` |
| `onZoomChange` | `((next: [number, number]) => void)` |  |  |  |

### ChartLegendContent

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/ChartLegendContent.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `payload` | `ChartLegendItem[]` |  |  |  |
| `verticalAlign` | `'top' \| 'bottom'` |  |  | `'bottom'` |
| `nameKey` | `string` |  |  |  |
| `hideIcon` | `boolean` |  |  | `false` |
| `hiddenKeys` | `ReadonlySet<string> \| readonly string[]` |  |  |  |
| `onToggle` | `((key: string) => void)` |  |  |  |
| `class` | `string` |  |  | `''` |

### ChartTooltipContent

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/ChartTooltipContent.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `active` | `boolean` |  |  | `true` |
| `payload` | `ChartTooltipPayloadItem[]` |  |  | `[]` |
| `label` | `string \| number` |  |  |  |
| `indicator` | `'dot' \| 'line' \| 'dashed'` |  |  | `'dot'` |
| `hideLabel` | `boolean` |  |  | `false` |
| `hideIndicator` | `boolean` |  |  | `false` |
| `labelKey` | `string` |  |  |  |
| `nameKey` | `string` |  |  |  |
| `labelFormatter` | `((label: string \| number, payload: ChartTooltipPayloadItem[]) => string)` |  |  |  |
| `formatter` | `((value: unknown, name: string, item: ChartTooltipPayloadItem, index: number) => string)` |  |  |  |
| `locale` | `string` |  |  |  |
| `class` | `string` |  |  | `''` |

### CheckableTag

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/CheckableTag.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `checked` | `boolean` |  | $bindable | `false` |
| `disabled` | `boolean` |  |  | `false` |
| `size` | `'mini' \| 'small' \| 'default' \| 'large' \| 'compact'` |  |  | `'default'` |
| `class` | `string` |  |  | `''` |
| `onchange` | `((checked: boolean) => void)` |  |  |  |
| `children` | `unknown` |  |  |  |

### CheckboxGroup

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/CheckboxGroup.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `options` | `readonly CheckboxGroupOption<T>[]` |  |  | `[]` |
| `value` | `T[]` |  | $bindable | `[]` |
| `name` | `string` |  |  |  |
| `legend` | `string` |  |  |  |
| `ariaLabel` | `string` |  |  |  |
| `direction` | `'horizontal' \| 'vertical'` |  |  | `'horizontal'` |
| `variant` | `'default' \| 'card'` |  |  | `'default'` |
| `card` | `boolean` |  |  | `false` |
| `showSelectAll` | `boolean` |  |  | `false` |
| `selectAllLabel` | `string` |  |  | `'Select all'` |
| `disabled` | `boolean` |  |  | `false` |
| `required` | `boolean` |  |  | `false` |
| `invalid` | `boolean` |  |  | `false` |
| `describedby` | `string` |  |  |  |
| `class` | `string` |  |  | `''` |
| `children` | `import('svelte').Snippet` |  |  |  |
| `onchange` | `((value: T[]) => void)` |  |  |  |
| `onChange` | `((value: T[]) => void)` |  |  |  |

### CheckCard

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/CheckCard.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `checked` | `boolean` |  |  |  |
| `defaultChecked` | `boolean` |  |  | `false` |
| `value` | `unknown` |  |  |  |
| `title` | `string \| Snippet` |  |  |  |
| `description` | `string \| Snippet` |  |  |  |
| `disabled` | `boolean` |  |  | `false` |
| `loading` | `boolean` |  |  | `false` |
| `size` | `'default' \| 'small'` |  |  | `'default'` |
| `bordered` | `boolean` |  |  | `true` |
| `cover` | `string \| Snippet` |  |  |  |
| `avatar` | `Snippet` |  |  |  |
| `extra` | `Snippet` |  |  |  |
| `children` | `Snippet` |  |  |  |
| `onchange` | `(checked: boolean) => void` |  |  |  |
| `class` | `string` |  |  | `''` |

### CheckCardGroup

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/CheckCardGroup.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `value` | `unknown` |  | $bindable | `undefined` |
| `defaultValue` | `unknown` |  |  |  |
| `multiple` | `boolean` |  |  | `false` |
| `options` | `readonly CheckCardOption[]` |  |  |  |
| `columns` | `1 \| 2 \| 3 \| 4` |  |  | `2` |
| `disabled` | `boolean` |  |  | `false` |
| `loading` | `boolean` |  |  | `false` |
| `size` | `'default' \| 'small'` |  |  | `'default'` |
| `onchange` | `((value: unknown) => void)` |  |  |  |
| `children` | `Snippet` |  |  |  |
| `class` | `string` |  |  | `''` |

### ChordChart

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/ChordChart.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `nodes` | `string[]` |  |  | `[]` |
| `links` | `ChordLink[]` |  |  | `[]` |
| `size` | `number` |  |  | `240` |
| `showTooltip` | `boolean` |  |  | `true` |
| `showLegend` | `boolean` |  |  | `true` |
| `class` | `string` |  |  | `''` |

### CloneButton

- Package: `@svadmin/ui/pro` · Source: `packages/ui/src/components/buttons/CloneButton.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `resource` | `string` | yes |  |  |
| `recordItemId` | `string \| number` | yes |  |  |
| `label` | `string` |  |  |  |
| `hideText` | `boolean` |  |  | `false` |
| `accessControl` | `ButtonAccessControl` |  |  | `{ enabled: true, hideIfUnauthorized: true }` |
| `class` | `string` |  |  | `''` |
| `children` | `unknown` |  |  |  |

### CodeField

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/fields/CodeField.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `value` | `string \| number \| boolean \| Record<string, unknown> \| unknown[] \| null` |  |  |  |
| `language` | `string` |  |  |  |
| `copyable` | `boolean` |  |  | `true` |
| `title` | `string` |  |  | `'Copy code'` |
| `copiedTitle` | `string` |  |  | `'Copied!'` |
| `nullLabel` | `string` |  |  | `'—'` |
| `maxHeight` | `string` |  |  | `'max-h-48'` |
| `class` | `string` |  |  | `''` |

### Col

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Col.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `span` | `number` |  |  | `24` |
| `offset` | `number` |  |  | `0` |
| `push` | `number` |  |  | `0` |
| `pull` | `number` |  |  | `0` |
| `flex` | `string \| number` |  |  |  |
| `xs` | `ColBreakpointProp` |  |  |  |
| `xsOffset` | `number` |  |  |  |
| `sm` | `ColBreakpointProp` |  |  |  |
| `smOffset` | `number` |  |  |  |
| `md` | `ColBreakpointProp` |  |  |  |
| `mdOffset` | `number` |  |  |  |
| `lg` | `ColBreakpointProp` |  |  |  |
| `lgOffset` | `number` |  |  |  |
| `xl` | `ColBreakpointProp` |  |  |  |
| `xlOffset` | `number` |  |  |  |
| `xxl` | `ColBreakpointProp` |  |  |  |
| `xxlOffset` | `number` |  |  |  |
| `order` | `number` |  |  |  |
| `class` | `string` |  |  | `''` |
| `children` | `Snippet` |  |  |  |

### Collapse

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Collapse.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `items` | `CollapseItem[]` |  |  | `[]` |
| `openIds` | `(string \| number)[]` |  | $bindable | `[]` |
| `activeKey` | `string \| number \| (string \| number)[]` |  |  |  |
| `defaultActiveKey` | `string \| number \| (string \| number)[]` |  |  |  |
| `multiple` | `boolean` |  |  | `true` |
| `accordion` | `boolean` |  |  | `false` |
| `bordered` | `boolean` |  |  | `true` |
| `ghost` | `boolean` |  |  | `false` |
| `collapsible` | `'header' \| 'icon' \| 'disabled'` |  |  | `'header'` |
| `expandIconPosition` | `'left' \| 'right'` |  |  | `'right'` |
| `size` | `'mini' \| 'small' \| 'default' \| 'large'` |  |  | `'default'` |
| `destroyOnHide` | `boolean` |  |  | `false` |
| `destroyInactivePanel` | `boolean` |  |  |  |
| `lazyload` | `boolean` |  |  | `false` |
| `showExpandIcon` | `boolean` |  |  | `true` |
| `expandIcon` | `Snippet` |  |  |  |
| `class` | `string` |  |  | `''` |
| `children` | `Snippet` |  |  |  |
| `onchange` | `(openIds: (string \| number)[]) => void` |  |  |  |
| `onChange` | `(openIds: (string \| number)[]) => void` |  |  |  |

### CollapseItemPanel

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/CollapseItem.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `id` | `string \| number` |  |  |  |
| `key` | `string \| number` |  |  |  |
| `name` | `string \| number` |  |  |  |
| `header` | `string \| Snippet` |  |  |  |
| `title` | `string` |  |  |  |
| `description` | `string` |  |  |  |
| `disabled` | `boolean` |  |  | `false` |
| `destroyOnHide` | `boolean` |  |  |  |
| `showExpandIcon` | `boolean` |  |  |  |
| `defaultOpen` | `boolean` |  |  | `false` |
| `open` | `boolean` |  | $bindable | `undefined` |
| `extra` | `Snippet` |  |  |  |
| `expandIcon` | `Snippet` |  |  |  |
| `class` | `string` |  |  | `''` |
| `children` | `Snippet` |  |  |  |
| `onchange` | `((open: boolean) => void)` |  |  |  |

### ColorPicker

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ColorPicker.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `value` | `string` |  | $bindable | `''` |
| `defaultValue` | `string` |  |  |  |
| `name` | `string` |  |  |  |
| `id` | `string` |  |  |  |
| `size` | `ColorPickerSize` |  |  |  |
| `variant` | `ControlVariant` |  |  |  |
| `showText` | `boolean` |  |  | `false` |
| `panel` | `boolean` |  |  | `true` |
| `showAlpha` | `boolean` |  |  | `false` |
| `disabledAlpha` | `boolean` |  |  | `false` |
| `format` | `ColorFormat` |  | $bindable | `'hex'` |
| `mode` | `ColorPickerMode` |  | $bindable | `'single'` |
| `allowModeSwitch` | `boolean` |  |  | `false` |
| `allowClear` | `boolean` |  |  | `false` |
| `presetColors` | `string[]` |  |  |  |
| `presets` | `readonly ColorPickerPresetGroup[]` |  |  |  |
| `historyColors` | `string[]` |  |  |  |
| `locale` | `string` |  |  |  |
| `disabled` | `boolean` |  |  |  |
| `required` | `boolean` |  |  | `false` |
| `invalid` | `boolean` |  |  | `false` |
| `describedby` | `string` |  |  |  |
| `open` | `boolean` |  | $bindable | `false` |
| `onopenchange` | `((open: boolean) => void)` |  |  |  |
| `onOpenChange` | `((open: boolean) => void)` |  |  |  |
| `ariaLabel` | `string` |  |  |  |
| `class` | `string` |  |  | `''` |
| `onchange` | `((value: string) => void)` |  |  |  |
| `onChange` | `((value: string) => void)` |  |  |  |
| `onChangeComplete` | `((value: string) => void)` |  |  |  |
| `onchangecomplete` | `((value: string) => void)` |  |  |  |

### ColumnFilterBuilder

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ColumnFilterBuilder.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |
| `fields` | `FieldDefinition[]` | yes |  |  |
| `filters` | `Filter[]` |  | $bindable | `[]` |
| `logicalOperator` | `('and' \| 'or')` |  | $bindable | `'and'` |
| `allowedOperators` | `readonly CrudOperator[]` |  |  |  |
| `allowedLogicalOperators` | `readonly ('and' \| 'or')[]` |  |  | `['and', 'or']` |
| `title` | `string` |  |  |  |
| `description` | `string` |  |  |  |
| `triggerVariant` | `('outline' \| 'ghost' \| 'secondary')` |  |  | `'outline'` |
| `triggerSize` | `('default' \| 'sm' \| 'icon')` |  |  | `'sm'` |
| `showTrigger` | `boolean` |  |  | `false` |
| `class` | `string` |  |  | `''` |
| `onApply` | `((filters: Filter[]) => void)` |  |  |  |
| `onReset` | `(() => void)` |  |  |  |

### ColumnHeaderFilter

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ColumnHeaderFilter.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `field` | `FieldDefinition` | yes |  |  |
| `currentValue` | `unknown` |  |  |  |
| `currentOperator` | `CrudOperator` |  |  | `'contains'` |
| `onapply` | `(operator: CrudOperator, value: unknown) => void` |  |  |  |
| `onclear` | `() => void` |  |  |  |
| `class` | `string` |  |  | `''` |

### ColumnSettings

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ColumnSettings.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `columns` | `ColumnItem[]` |  | $bindable | `[]` |
| `onchange` | `(columns: ColumnItem[]) => void` |  |  |  |
| `onreset` | `() => void` |  |  |  |
| `presets` | `ColumnPreset[]` |  |  | `[]` |
| `storageKey` | `string` |  |  |  |
| `title` | `string` |  |  |  |
| `triggerVariant` | `'outline' \| 'ghost' \| 'secondary'` |  |  | `'outline'` |
| `triggerSize` | `'default' \| 'sm' \| 'icon' \| 'icon-sm'` |  |  | `'sm'` |
| `class` | `string` |  |  | `''` |

### ColumnVisibilityDrawer

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ColumnVisibilityDrawer.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |
| `columns` | `ColumnItem[]` |  | $bindable | `[]` |
| `presets` | `ColumnPreset[]` |  |  | `[]` |
| `storageKey` | `string` |  |  |  |
| `title` | `string` |  |  |  |
| `description` | `string` |  |  |  |
| `allowCustomPresets` | `boolean` |  |  | `true` |
| `class` | `string` |  |  | `''` |
| `onchange` | `((columns: ColumnItem[]) => void)` |  |  |  |
| `onreset` | `(() => void)` |  |  |  |

### ComboboxField

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ComboboxField.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `resource` | `string` |  |  | `''` |
| `options` | `ComboboxOption[]` |  |  |  |
| `value` | `string \| number \| null \| (string \| number)[]` |  |  | `null` |
| `onchange` | `((value: string \| number \| null \| (string \| number)[]) => void)` |  |  |  |
| `optionLabel` | `string` |  |  | `'title'` |
| `optionValue` | `string` |  |  | `'id'` |
| `placeholder` | `string` |  |  |  |
| `searchable` | `boolean` |  |  | `true` |
| `multiple` | `boolean` |  |  | `false` |
| `maxTagCount` | `number` |  |  |  |
| `allowCreate` | `boolean` |  |  | `false` |
| `allowClear` | `boolean` |  |  | `true` |
| `size` | `'mini' \| 'small' \| 'default' \| 'large' \| 'compact'` |  |  |  |
| `variant` | `ControlVariant` |  |  |  |
| `status` | `'normal' \| 'error' \| 'warning' \| 'success'` |  |  | `'normal'` |
| `portal` | `boolean` |  |  | `true` |
| `renderOption` | `Snippet<[ComboboxOption, boolean]>` |  |  |  |
| `renderTag` | `Snippet<[{ value: string \| number; label: string; onClose: () => void }]>` |  |  |  |
| `onCreate` | `((input: string) => void \| Promise<void>)` |  |  |  |
| `onSearch` | `((value: string) => Filter[])` |  |  |  |
| `fetchSize` | `number` |  |  | `50` |
| `requestTimeout` | `number` |  |  |  |
| `virtualized` | `boolean` |  |  | `true` |
| `itemHeight` | `number` |  |  | `36` |
| `viewportHeight` | `number` |  |  | `280` |
| `id` | `string` |  |  |  |
| `class` | `string` |  |  |  |
| `disabled` | `unknown` |  |  | `false` |

### ComboChart

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/ComboChart.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `categories` | `string[]` |  |  | `[]` |
| `series` | `ComboSeriesItem[]` |  |  | `[]` |
| `height` | `number` |  |  | `240` |
| `stacked` | `boolean` |  |  | `false` |
| `leftAxisTitle` | `string` |  |  |  |
| `rightAxisTitle` | `string` |  |  |  |
| `leftFormat` | `(value: number) => string` |  |  |  |
| `rightFormat` | `(value: number) => string` |  |  |  |
| `markLine` | `MarkLineSpec[]` |  |  | `[]` |
| `markArea` | `MarkAreaSpec[]` |  |  | `[]` |
| `showLegend` | `boolean` |  |  | `true` |
| `showTooltip` | `boolean` |  |  | `true` |
| `showZoomControls` | `boolean` |  |  | `false` |
| `slider` | `boolean` |  |  |  |
| `brush` | `boolean` |  |  | `false` |
| `showExport` | `boolean` |  |  | `false` |
| `exportFilename` | `string` |  |  | `'combo-chart'` |
| `loading` | `boolean` |  |  | `false` |
| `error` | `string \| boolean \| Error \| null` |  |  | `null` |
| `emptyText` | `string` |  |  |  |
| `locale` | `string` |  |  |  |
| `onSelect` | `(payload: ComboSelectPayload) => void` |  |  |  |
| `class` | `string` |  |  | `''` |

### CommandPalette

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/CommandPalette.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |
| `onAskAI` | `(query: string) => void` |  |  |  |
| `items` | `CommandPaletteCustomItem[]` |  |  | `[]` |
| `onSelectItem` | `(item: CommandPaletteCustomItem) => void` |  |  |  |
| `menu` | `MenuItem[]` |  |  | `[]` |
| `pageRoutes` | `readonly CommandPaletteRouteItem[]` |  |  | `[]` |

### Comment

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/CommentThread.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `comments` | `CommentItem[]` | yes |  |  |
| `placeholder` | `string` |  |  | `'Write a comment…'` |
| `submitText` | `string` |  |  | `'Comment'` |
| `emptyText` | `string` |  |  | `'No comments yet'` |
| `submitting` | `boolean` |  |  | `false` |
| `class` | `string` |  |  | `''` |
| `onsubmit` | `(content: string) => void \| Promise<void>` |  |  |  |

### CommentThread

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/CommentThread.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `comments` | `CommentItem[]` | yes |  |  |
| `placeholder` | `string` |  |  | `'Write a comment…'` |
| `submitText` | `string` |  |  | `'Comment'` |
| `emptyText` | `string` |  |  | `'No comments yet'` |
| `submitting` | `boolean` |  |  | `false` |
| `class` | `string` |  |  | `''` |
| `onsubmit` | `(content: string) => void \| Promise<void>` |  |  |  |

### ConcurrentConflictModal

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ConcurrentConflictModal.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |
| `title` | `string` |  |  |  |
| `description` | `string` |  |  |  |
| `conflictFields` | `ConflictFieldDiff[]` |  |  | `[]` |
| `modifiedBy` | `string` |  |  |  |
| `modifiedAt` | `string \| number` |  |  |  |
| `loading` | `boolean` |  |  | `false` |
| `class` | `string` |  |  | `''` |
| `onoverwrite` | `(() => void \| Promise<void>)` |  |  |  |
| `ondiscard` | `(() => void)` |  |  |  |
| `onresolve` | `((mergedData: Record<string, unknown>) => void \| Promise<void>)` |  |  |  |
| `oncancel` | `(() => void)` |  |  |  |

### ConfigErrorScreen

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ConfigErrorScreen.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `title` | `string` |  |  |  |
| `missingVars` | `{ key: string; description?: string }[]` |  |  | `[]` |
| `envTemplate` | `string` |  |  | `''` |

### ConfigProvider

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ConfigProvider.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `class` | `string` |  |  | `''` |
| `children` | `Snippet` |  |  |  |
| `theme` | `unknown` |  |  | `'system'` |
| `colorPreset` | `unknown` |  |  | `''` |
| `themeConfig` | `unknown` |  |  | `DEFAULT_THEME_CONFIG` |
| `density` | `unknown` |  |  | `'default'` |
| `direction` | `unknown` |  |  | `undefined` |
| `locale` | `unknown` |  |  | `undefined` |
| `componentSize` | `unknown` |  |  | `undefined` |
| `size` | `unknown` |  |  | `undefined` |
| `zIndex` | `unknown` |  |  | `1000` |
| `variant` | `unknown` |  |  | `'outlined'` |
| `componentDefaults` | `unknown` |  |  | `undefined` |
| `componentConfig` | `unknown` |  |  | `undefined` |
| `empty` | `unknown` |  |  | `DEFAULT_EMPTY_STATE` |
| `renderEmpty` | `unknown` |  |  | `undefined` |
| `pagination` | `unknown` |  |  | `DEFAULT_PAGINATION` |
| `tablePagination` | `unknown` |  |  | `undefined` |
| `effectGlobalNotice` | `unknown` |  |  | `true` |
| `focusLock` | `unknown` |  |  | `true` |
| `getPopupContainer` | `unknown` |  |  | `defaultGetPopupContainer` |
| `cssOverrides` | `unknown` |  |  | `DEFAULT_CSS_OVERRIDES` |
| `autoInsertSpaceInButton` | `unknown` |  |  | `false` |
| `localeMessages` | `unknown` |  |  | `DEFAULT_LOCALE_MESSAGES` |
| `valueTypeMap` | `unknown` |  |  | `DEFAULT_VALUE_TYPE_MAP` |

### ConfigurationPage

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ConfigurationPage.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `title` | `string` | yes |  |  |
| `description` | `string` |  |  |  |
| `eyebrow` | `string` |  |  |  |
| `actions` | `Snippet` |  |  |  |
| `footer` | `Snippet` |  |  |  |
| `children` | `Snippet` | yes |  |  |
| `width` | `'narrow' \| 'default' \| 'wide'` |  |  | `'default'` |
| `class` | `string` |  |  | `''` |

### ConfirmDialog

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ConfirmDialog.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |
| `title` | `string` |  |  |  |
| `message` | `string` |  |  | `''` |
| `content` | `string \| Snippet` |  |  |  |
| `confirmText` | `string` |  |  |  |
| `okText` | `string` |  |  |  |
| `cancelText` | `string` |  |  |  |
| `variant` | `'primary' \| 'danger' \| 'warning' \| 'info' \| 'success'` |  |  | `'danger'` |
| `showCancel` | `boolean` |  |  | `true` |
| `confirming` | `boolean` |  |  | `false` |
| `loading` | `boolean` |  |  |  |
| `confirmLoading` | `boolean` |  |  |  |
| `confirmDisabled` | `boolean` |  |  | `false` |
| `closable` | `boolean` |  |  | `false` |
| `maskClosable` | `boolean` |  |  | `false` |
| `width` | `number \| string` |  |  |  |
| `icon` | `Snippet` |  |  |  |
| `okButtonProps` | `Record<string, unknown>` |  |  |  |
| `cancelButtonProps` | `Record<string, unknown>` |  |  |  |
| `footer` | `Snippet \| null` |  |  |  |
| `centered` | `boolean` |  |  | `true` |
| `error` | `string` |  |  | `''` |
| `onconfirm` | `() => void` | yes |  |  |
| `oncancel` | `() => void` | yes |  |  |
| `children` | `unknown` |  |  |  |

### ContentPageHeader

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/ContentPageHeader.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `title` | `string` | yes |  |  |
| `eyebrow` | `string` |  |  |  |
| `description` | `string` |  |  |  |
| `breadcrumbs` | `string[]` |  |  | `[]` |
| `actions` | `Snippet` |  |  |  |
| `density` | `'compact' \| 'comfortable'` |  |  | `'comfortable'` |
| `headingLevel` | `'h1' \| 'h2'` |  |  | `'h1'` |
| `class` | `string` |  |  | `''` |

### ContentPageShell

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/ContentPageShell.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `title` | `string` |  |  |  |
| `eyebrow` | `string` |  |  |  |
| `description` | `string` |  |  |  |
| `actions` | `Snippet` |  |  |  |
| `toolbar` | `Snippet` |  |  |  |
| `children` | `Snippet` | yes |  |  |
| `pageId` | `string` |  |  | `'content'` |
| `width` | `'narrow' \| 'default' \| 'wide'` |  |  | `'default'` |
| `density` | `'compact' \| 'comfortable'` |  |  | `'comfortable'` |
| `headingLevel` | `'h1' \| 'h2'` |  |  | `'h1'` |
| `class` | `string` |  |  | `''` |

### ContextMenu

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ContextMenu.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `items` | `ContextMenuItem[]` |  |  | `[]` |
| `disabled` | `boolean` |  |  | `false` |
| `portal` | `boolean` |  |  | `true` |
| `openDelay` | `number` |  |  | `80` |
| `closeDelay` | `number` |  |  | `120` |
| `class` | `string` |  |  | `''` |
| `onselect` | `(item: ContextMenuItem) => void` |  |  |  |
| `children` | `Snippet` |  |  |  |

### CopyableText

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/CopyableText.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `text` | `string` | yes |  |  |
| `copyValue` | `string` |  |  |  |
| `tooltip` | `string` |  |  |  |
| `copiedTooltip` | `string` |  |  |  |
| `masked` | `boolean` |  |  | `false` |
| `maskVisibleLength` | `number` |  |  | `4` |
| `oncopied` | `(value: string) => void` |  |  |  |
| `class` | `string` |  |  | `''` |

### CopyButton

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/CopyButton.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `value` | `string \| number \| null` |  |  |  |
| `description` | `string` |  |  | `'内容'` |
| `label` | `string` |  |  | `undefined` |
| `copiedLabel` | `string` |  |  | `undefined` |
| `errorLabel` | `string` |  |  | `'复制失败，请检查剪贴板权限。'` |
| `title` | `string` |  |  | `undefined` |
| `copiedTitle` | `string` |  |  | `undefined` |
| `errorTitle` | `string` |  |  | `undefined` |
| `disabled` | `boolean` |  |  | `false` |
| `resetDelayMs` | `number` |  |  | `1500` |
| `oncopy` | `((value: string) => void)` |  |  |  |
| `class` | `string` |  |  | `''` |

### CopyField

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/fields/CopyField.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `value` | `string \| number \| null` |  |  |  |
| `displayValue` | `string` |  |  |  |
| `masked` | `boolean` |  |  | `false` |
| `monospace` | `boolean` |  |  | `true` |
| `copyable` | `boolean` |  |  | `true` |
| `title` | `string` |  |  | `'Copy'` |
| `copiedTitle` | `string` |  |  | `'Copied!'` |
| `nullLabel` | `string` |  |  | `'—'` |
| `oncopy` | `(value: string) => void` |  |  |  |
| `class` | `string` |  |  | `''` |

### Countdown

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Countdown.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `target` | `Date \| string \| number` |  |  |  |
| `value` | `Date \| string \| number` |  |  |  |
| `duration` | `number` |  |  |  |
| `now` | `number` |  |  |  |
| `start` | `boolean` |  |  | `true` |
| `title` | `string \| Snippet` |  |  |  |
| `format` | `string` |  |  | `'full'` |
| `onfinish` | `() => void` |  |  |  |
| `class` | `string` |  |  | `''` |

### CoverageMatrix

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/CoverageMatrix.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `columns` | `readonly CoverageMatrixColumn[]` | yes |  |  |
| `rows` | `readonly CoverageMatrixRow[]` | yes |  |  |
| `class` | `string` |  |  | `''` |
| `caption` | `string` | yes |  |  |
| `rowLabel` | `string` |  |  | `''` |
| `state` | `AuditDataState` |  |  | `'ready'` |
| `message` | `string` |  |  |  |
| `retry` | `(() => void)` |  |  |  |

### CreateButton

- Package: `@svadmin/ui/pro` · Source: `packages/ui/src/components/buttons/CreateButton.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `resource` | `string` | yes |  |  |
| `label` | `string` |  |  |  |
| `hideText` | `boolean` |  |  | `false` |
| `accessControl` | `ButtonAccessControl` |  |  | `{ enabled: true, hideIfUnauthorized: true }` |
| `class` | `string` |  |  | `''` |
| `children` | `unknown` |  |  |  |

### CreateInferencer

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/CreateInferencer.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `resourceName` | `string` | yes |  |  |
| `class` | `string` |  |  | `''` |

### CreatePage

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/CreatePage.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `resourceName` | `string` | yes |  |  |
| `rendering` | `ResourceRendering` |  |  |  |
| `title` | `string` |  |  |  |
| `columns` | `1 \| 2 \| 3 \| 4` |  |  | `1` |
| `headerActions` | `Snippet` |  |  |  |
| `formActions` | `Snippet<[{ isLoading: boolean; onSubmit: () => void }]>` |  |  |  |
| `onSuccess` | `() => void` |  |  |  |
| `class` | `string` |  |  | `''` |

### CurrencyField

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/fields/CurrencyField.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `value` | `number \| string \| null` |  |  |  |
| `currency` | `string` |  |  | `'USD'` |
| `locale` | `string` |  |  | `'en-US'` |
| `precision` | `number` |  |  | `2` |
| `compact` | `boolean` |  |  | `false` |
| `symbol` | `string` |  |  |  |
| `colored` | `boolean` |  |  | `false` |
| `tone` | `CurrencyTone` |  |  | `'neutral'` |
| `nullLabel` | `string` |  |  | `'—'` |
| `tabular` | `boolean` |  |  | `true` |
| `class` | `string` |  |  | `''` |

### CursorListFooter

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/CursorListFooter.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `label` | `string` | yes |  |  |
| `page` | `number` | yes |  |  |
| `loadedCount` | `number` | yes |  |  |
| `hasPrevious` | `boolean` | yes |  |  |
| `hasNext` | `boolean` | yes |  |  |
| `loading` | `boolean` |  |  | `false` |
| `note` | `string` |  |  | `''` |
| `sectionId` | `string` |  |  |  |
| `onPrevious` | `() => void` | yes |  |  |
| `onNext` | `() => void` | yes |  |  |
| `class` | `string` |  |  | `''` |

### DashboardMetricGrid

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/MetricGrid.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `cols` | `1 \| 2 \| 3 \| 4 \| 5 \| 6 \| 'auto'` |  |  | `'auto'` |
| `gap` | `'sm' \| 'md' \| 'lg'` |  |  | `'md'` |
| `title` | `string` |  |  |  |
| `description` | `string` |  |  |  |
| `loading` | `boolean` |  |  | `false` |
| `skeletonCount` | `number` |  |  | `4` |
| `empty` | `boolean` |  |  | `false` |
| `emptyMessage` | `string` |  |  | `'No metrics available'` |
| `class` | `string` |  |  | `''` |
| `actions` | `Snippet` |  |  |  |
| `children` | `Snippet` |  |  |  |
| `emptyContent` | `Snippet` |  |  |  |

### DashboardPage

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/DashboardPage.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `title` | `string` | yes |  |  |
| `description` | `string` |  |  |  |
| `eyebrow` | `string` |  |  |  |
| `actions` | `Snippet` |  |  |  |
| `toolbar` | `Snippet` |  |  |  |
| `metrics` | `Snippet` |  |  |  |
| `secondary` | `Snippet` |  |  |  |
| `pageId` | `string` |  |  | `'dashboard'` |
| `headingLevel` | `'h1' \| 'h2'` |  |  | `'h1'` |
| `secondaryWidth` | `string` |  |  |  |
| `secondaryCollapsed` | `boolean` |  |  |  |
| `children` | `unknown` |  |  |  |

### DashboardView

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/DashboardView.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `provider` | `DashboardProvider` | yes |  |  |
| `dashboardId` | `string` | yes |  |  |
| `requestContext` | `EnterpriseProviderRequestContext` |  |  |  |
| `filters` | `readonly { field: string; value: string \| number \| boolean \| null }[]` |  |  | `[]` |
| `timeRange` | `DashboardTimeRange` |  |  |  |
| `onDrillDown` | `((input: DashboardDrilldown) => void \| Promise<void>)` |  |  |  |
| `title` | `string` |  |  |  |

### DataPanel

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/DataPanel.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `title` | `string` |  |  |  |
| `description` | `string` |  |  |  |
| `actions` | `Snippet` |  |  |  |
| `summary` | `Snippet` |  |  |  |
| `children` | `Snippet` | yes |  |  |
| `footer` | `Snippet` |  |  |  |
| `padding` | `'default' \| 'compact' \| 'none'` |  |  | `'default'` |
| `headingLevel` | `'h2' \| 'h3' \| 'h4'` |  |  | `'h2'` |
| `collapsible` | `boolean` |  |  | `false` |
| `defaultOpen` | `boolean` |  |  | `true` |
| `open` | `boolean` |  | $bindable | `undefined` |
| `class` | `string` |  |  | `''` |

### DataState

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/DataState.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `state` | `DataStateKind` | yes |  |  |
| `title` | `string` |  |  |  |
| `description` | `string` |  |  |  |
| `retry` | `() => void` |  |  |  |
| `retryLabel` | `string` |  |  |  |
| `loadingLabel` | `string` |  |  |  |
| `action` | `Snippet` |  |  |  |
| `class` | `string` |  |  | `''` |

### DataTable

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/DataTable.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `columns` | `DataTableColumn<T>[]` |  |  | `[]` |
| `data` | `T[]` |  |  |  |
| `dataSource` | `T[]` |  |  |  |
| `rowKey` | `string \| ((record: T) => string \| number)` |  |  | `'id'` |
| `loading` | `boolean` |  |  | `false` |
| `bordered` | `boolean \| DataTableBorderedConfig` |  |  | `false` |
| `stripe` | `boolean` |  |  | `false` |
| `hover` | `boolean` |  |  | `true` |
| `size` | `DataTableSize` |  |  | `'default'` |
| `pagination` | `false \| DataTablePaginationConfig` |  |  |  |
| `rowSelection` | `DataTableRowSelection<T>` |  |  |  |
| `expandable` | `DataTableExpandable<T>` |  |  |  |
| `childrenColumnName` | `string` |  |  | `'children'` |
| `indentSize` | `number` |  |  | `16` |
| `resizable` | `boolean` |  |  | `false` |
| `virtual` | `boolean` |  |  | `false` |
| `virtualHeight` | `number` |  |  |  |
| `rowHeight` | `number` |  |  | `44` |
| `spanMethod` | `((info: { record: T; column: DataTableColumn<T>; rowIndex: number; colIndex: number }) => DataTableCellAttr...` |  |  |  |
| `scroll` | `DataTableScrollConfig` |  |  |  |
| `showHeader` | `boolean` |  |  | `true` |
| `locale` | `DataTableLocale` |  |  |  |
| `empty` | `string \| Snippet` |  |  |  |
| `summary` | `Snippet<[{ data: T[] }]>` |  |  |  |
| `rowClass` | `((record: T, index: number) => string)` |  |  |  |
| `onRow` | `((record: T, index: number) => { onclick?: (event: MouseEvent) => void; ondblclick?: (event: MouseEvent) =>...` |  |  |  |
| `onChange` | `(( pagination: { current: number; pageSize: number }, filters: Record<string, (string \| number \| boolean)[]...` |  |  |  |
| `onchange` | `(( pagination: { current: number; pageSize: number }, filters: Record<string, (string \| number \| boolean)[]...` |  |  |  |
| `class` | `string` |  |  | `''` |

### DataTableShell

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/DataTableShell.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `title` | `string` |  |  |  |
| `count` | `number` |  |  |  |
| `caption` | `string` | yes |  |  |
| `stickyActions` | `boolean` |  |  | `false` |
| `toolbar` | `Snippet` |  |  |  |
| `footer` | `Snippet` |  |  |  |
| `children` | `Snippet` | yes |  |  |
| `class` | `string` |  |  | `''` |

### DateField

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/fields/DateField.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `value` | `string \| number \| Date \| null` | yes |  |  |
| `locale` | `string` |  |  | `'en-US'` |
| `format` | `DateFieldFormat` |  |  | `'date'` |
| `options` | `Intl.DateTimeFormatOptions` |  |  |  |
| `nullLabel` | `string` |  |  | `'—'` |
| `class` | `string` |  |  | `''` |

### DatePicker

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/DatePicker.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `value` | `string \| null` |  | $bindable | `null` |
| `values` | `string[]` |  | $bindable | `[]` |
| `multiple` | `boolean` |  |  | `false` |
| `panel` | `boolean` |  |  | `true` |
| `picker` | `DatePickerMode` |  |  | `'date'` |
| `presets` | `DatePreset[]` |  |  | `[]` |
| `shortcuts` | `DatePreset[]` |  |  |  |
| `shortcutsPosition` | `'left' \| 'right' \| 'bottom'` |  |  | `'bottom'` |
| `format` | `string` |  |  |  |
| `inputReadOnly` | `boolean` |  |  | `true` |
| `showNowBtn` | `boolean` |  |  | `false` |
| `dayStartOfWeek` | `0 \| 1` |  |  |  |
| `extra` | `Snippet` |  |  |  |
| `placeholder` | `string` |  |  |  |
| `locale` | `string` |  |  |  |
| `allowClear` | `boolean` |  |  |  |
| `size` | `'mini' \| 'small' \| 'default' \| 'large'` |  |  |  |
| `variant` | `ControlVariant` |  |  |  |
| `status` | `'error' \| 'warning' \| 'normal'` |  |  | `'normal'` |
| `defaultValue` | `string \| null` |  |  |  |
| `showTime` | `boolean \| DatePickerShowTimeConfig` |  |  | `false` |
| `disabledTime` | `((date: Date) => DatePickerDisabledTimeResult)` |  |  |  |
| `needConfirm` | `boolean` |  |  | `false` |
| `open` | `boolean` |  |  |  |
| `defaultOpen` | `boolean` |  |  | `false` |
| `cellRender` | `Snippet<[{ date: string; day: number; outside?: boolean }]>` |  |  |  |
| `onChange` | `((value: string \| null) => void)` |  |  |  |
| `onchange` | `((value: string \| null) => void)` |  |  |  |
| `onOpenChange` | `((open: boolean) => void)` |  |  |  |
| `onopenchange` | `((open: boolean) => void)` |  |  |  |
| `onclear` | `(() => void)` |  |  |  |
| `onChangeMultiple` | `((dates: string[]) => void)` |  |  |  |
| `disabled` | `unknown` |  |  |  |
| `class` | `unknown` |  |  |  |

### DateRangeField

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/fields/DateRangeField.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `value` | `DateRangeValue` |  |  |  |
| `startDate` | `string \| number \| Date \| null` |  |  |  |
| `endDate` | `string \| number \| Date \| null` |  |  |  |
| `separator` | `string` |  |  | `'~'` |
| `locale` | `string` |  |  | `'en-US'` |
| `format` | `DateRangeFormat` |  |  | `'date'` |
| `options` | `Intl.DateTimeFormatOptions` |  |  |  |
| `nullLabel` | `string` |  |  | `'—'` |
| `showIcon` | `boolean` |  |  | `false` |
| `class` | `string` |  |  | `''` |

### DateRangeInput

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/DateRangeInput.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `panel` | `boolean` |  |  | `true` |
| `showTime` | `boolean` |  |  | `false` |
| `showSecond` | `boolean` |  |  | `false` |
| `picker` | `DateRangePickerMode` |  |  | `'date'` |
| `allowEmpty` | `boolean \| [boolean, boolean]` |  |  | `false` |
| `needConfirm` | `boolean` |  |  | `false` |
| `cellRender` | `Snippet<[{ date: string; day: number; outside?: boolean }]>` |  |  |  |
| `locale` | `string` |  |  |  |
| `value` | `DateRangeInputValue \| null` |  | $bindable | `{ start: null, end: null }` |
| `mode` | `DateTimeInputMode` |  |  | `'date'` |
| `valueMode` | `DateTimeValueMode` |  |  | `'civil'` |
| `timeZone` | `string` |  |  |  |
| `disambiguation` | `DateTimeDisambiguation` |  |  | `'reject'` |
| `min` | `string` |  |  |  |
| `max` | `string` |  |  |  |
| `step` | `number` |  |  |  |
| `disabledDate` | `((date: string) => boolean)` |  |  |  |
| `disabledTime` | `((which: 'start' \| 'end') => DisabledTimeConfig)` |  |  |  |
| `presets` | `DateRangePreset[]` |  |  | `[]` |
| `shortcutsPosition` | `'left' \| 'right' \| 'bottom'` |  |  | `'left'` |
| `dayStartOfWeek` | `0 \| 1` |  |  | `1` |
| `extra` | `Snippet` |  |  |  |
| `startId` | `string` |  |  |  |
| `endId` | `string` |  |  |  |
| `startName` | `string` |  |  |  |
| `endName` | `string` |  |  |  |
| `disabled` | `boolean` |  |  | `false` |
| `required` | `boolean` |  |  | `false` |
| `invalid` | `boolean` |  |  | `false` |
| `describedby` | `string` |  |  |  |
| `startAriaLabel` | `string` |  |  |  |
| `endAriaLabel` | `string` |  |  |  |
| `separator` | `string` |  |  |  |
| `placeholder` | `[string, string] \| string` |  |  |  |
| `allowClear` | `boolean` |  |  | `true` |
| `size` | `'mini' \| 'small' \| 'default' \| 'large'` |  |  | `'default'` |
| `status` | `'error' \| 'warning' \| 'normal'` |  |  | `'normal'` |
| `class` | `string` |  |  | `''` |
| `defaultValue` | `DateRangeInputValue \| null` |  |  |  |
| `onChange` | `((value: DateRangeInputValue) => void)` |  |  |  |
| `onchange` | `((value: DateRangeInputValue) => void)` |  |  |  |

### DateRangePicker

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/DateRangePicker.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `value` | `unknown` |  | $bindable | `{ start: null, end: null }` |

### DateTimeInput

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/DateTimeInput.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `value` | `string \| null` |  | $bindable | `null` |
| `mode` | `DateTimeInputMode` |  |  | `'date'` |
| `min` | `string` |  |  |  |
| `max` | `string` |  |  |  |
| `minInstant` | `string` |  |  |  |
| `maxInstant` | `string` |  |  |  |
| `step` | `number` |  |  |  |
| `disabledDate` | `((date: string) => boolean)` |  |  |  |
| `id` | `string` |  |  |  |
| `name` | `string` |  |  |  |
| `disabled` | `boolean` |  |  | `false` |
| `required` | `boolean` |  |  | `false` |
| `invalid` | `boolean` |  |  | `false` |
| `describedby` | `string` |  |  |  |
| `ariaLabel` | `string` |  |  |  |
| `size` | `'mini' \| 'small' \| 'default' \| 'large'` |  |  | `'default'` |
| `status` | `'error' \| 'warning' \| 'normal'` |  |  |  |
| `variant` | `ControlVariant` |  |  |  |
| `class` | `string` |  |  | `''` |
| `defaultValue` | `string \| null` |  |  |  |
| `onChange` | `((value: string \| null) => void)` |  |  |  |
| `onchange` | `((value: string \| null) => void)` |  |  |  |
| `timeZone` | `string` |  |  |  |
| `valueMode` | `DateTimeValueMode` |  |  | `'civil'` |
| `disambiguation` | `DateTimeDisambiguation` |  |  | `'reject'` |

### DateTimePicker

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/DateTimePicker.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `value` | `string \| null` |  | $bindable | `null` |
| `panel` | `boolean` |  |  | `false` |
| `showSecond` | `boolean` |  |  | `false` |
| `hourStep` | `number` |  |  | `1` |
| `minuteStep` | `number` |  |  | `1` |
| `secondStep` | `number` |  |  | `1` |
| `use12Hours` | `boolean` |  |  | `false` |
| `locale` | `string` |  |  |  |
| `allowClear` | `boolean` |  |  | `true` |
| `placeholder` | `string` |  |  |  |
| `open` | `boolean` |  |  |  |
| `defaultOpen` | `boolean` |  |  | `false` |
| `onchange` | `(value: string \| null) => void` |  |  |  |
| `onChange` | `(value: string \| null) => void` |  |  |  |
| `onOpenChange` | `(open: boolean) => void` |  |  |  |
| `onclear` | `() => void` |  |  |  |
| `disabled` | `unknown` |  |  | `false` |
| `class` | `unknown` |  |  | `''` |

### DateTimeRangePicker

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/DateTimeRangePicker.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `value` | `unknown` |  | $bindable | `{ start: null, end: null }` |
| `showTime` | `unknown` |  |  | `true` |

### DecompositionTreeChart

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/DecompositionTreeChart.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `root` | `DecompositionNode` | yes |  |  |
| `locale` | `string` |  |  |  |
| `loading` | `boolean` |  |  | `false` |
| `error` | `string \| boolean \| Error \| null` |  |  | `null` |
| `showExport` | `boolean` |  |  | `false` |
| `exportFilename` | `string` |  |  | `'decomposition-tree'` |
| `onSelectNode` | `((node: DecompositionNode) => void)` |  |  |  |
| `onSelect` | `((node: DecompositionNode) => void)` |  |  |  |
| `class` | `string` |  |  | `''` |

### DeleteButton

- Package: `@svadmin/ui/pro` · Source: `packages/ui/src/components/buttons/DeleteButton.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `resource` | `string` | yes |  |  |
| `recordItemId` | `string \| number` | yes |  |  |
| `label` | `string` |  |  |  |
| `hideText` | `boolean` |  |  | `false` |
| `accessControl` | `ButtonAccessControl` |  |  | `{ enabled: true, hideIfUnauthorized: true }` |
| `onSuccess` | `() => void` |  |  |  |
| `undoable` | `boolean` |  |  | `false` |
| `undoableTimeout` | `number` |  |  |  |
| `variables` | `unknown` |  |  |  |
| `class` | `string` |  |  | `''` |
| `children` | `unknown` |  |  |  |

### DescriptionList

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/DescriptionList.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `title` | `string` |  |  |  |
| `extra` | `Snippet` |  |  |  |
| `items` | `DescriptionItem[]` |  |  |  |
| `data` | `DescriptionItem[]` |  |  |  |
| `columns` | `ResponsiveColumn` |  |  | `1` |
| `column` | `ResponsiveColumn` |  |  |  |
| `layout` | `"vertical" \| "horizontal" \| "inline-horizontal" \| "inline-vertical"` |  |  | `"vertical"` |
| `size` | `"small" \| "default" \| "large"` |  |  | `"default"` |
| `bordered` | `boolean` |  |  | `false` |
| `colon` | `boolean` |  |  | `false` |
| `labelStyle` | `string` |  |  |  |
| `valueStyle` | `string` |  |  |  |
| `contentStyle` | `string` |  |  |  |
| `class` | `string` |  |  | `""` |

### Descriptions

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/DescriptionList.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `title` | `string` |  |  |  |
| `extra` | `Snippet` |  |  |  |
| `items` | `DescriptionItem[]` |  |  |  |
| `data` | `DescriptionItem[]` |  |  |  |
| `columns` | `ResponsiveColumn` |  |  | `1` |
| `column` | `ResponsiveColumn` |  |  |  |
| `layout` | `"vertical" \| "horizontal" \| "inline-horizontal" \| "inline-vertical"` |  |  | `"vertical"` |
| `size` | `"small" \| "default" \| "large"` |  |  | `"default"` |
| `bordered` | `boolean` |  |  | `false` |
| `colon` | `boolean` |  |  | `false` |
| `labelStyle` | `string` |  |  |  |
| `valueStyle` | `string` |  |  |  |
| `contentStyle` | `string` |  |  |  |
| `class` | `string` |  |  | `""` |

### DetailDrawer

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/DetailDrawer.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |
| `title` | `string` |  |  | `""` |
| `titleId` | `string` |  |  |  |
| `description` | `string` |  |  | `""` |
| `descriptionId` | `string` |  |  |  |
| `closeLabel` | `string` |  |  |  |
| `statusLabel` | `string` |  |  | `""` |
| `statusTone` | `'neutral' \| 'success' \| 'warning' \| 'danger' \| 'info'` |  |  | `'neutral'` |
| `side` | `"left" \| "right"` |  |  | `"right"` |
| `width` | `string` |  |  | `"max-w-md w-full sm:max-w-lg"` |
| `onClose` | `() => void` |  |  |  |
| `onCloseRequest` | `(close: () => void) => void` |  |  |  |
| `footer` | `Snippet` |  |  |  |
| `extra` | `Snippet` |  |  |  |
| `ref` | `unknown` |  | $bindable | `null` |
| `class` | `unknown` |  |  |  |
| `"aria-label"` | `unknown` |  |  |  |
| `"aria-labelledby"` | `unknown` |  |  |  |
| `"aria-describedby"` | `unknown` |  |  |  |
| `children` | `unknown` |  |  |  |

### DevTools

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/DevTools.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `docked` | `boolean` |  |  | `false` |

### DiffViewer

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/TextDiffViewer.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `oldText` | `string` |  |  | `''` |
| `newText` | `string` |  |  | `''` |
| `oldTitle` | `string` |  |  | `'变更前 (Baseline)'` |
| `newTitle` | `string` |  |  | `'变更后 (Current)'` |
| `viewMode` | `DiffViewMode` |  |  | `'split'` |
| `showHeader` | `boolean` |  |  | `true` |
| `collapseUnchanged` | `boolean` |  |  | `false` |
| `contextLines` | `number` |  |  | `3` |
| `fontFamily` | `('mono' \| 'sans')` |  |  | `'mono'` |
| `maxHeight` | `string` |  |  |  |
| `class` | `string` |  |  | `''` |

### DigitRangeField

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/fields/DigitRangeField.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `value` | `[number \| null, number \| null] \| null` |  |  |  |

### DigitRangeInput

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/DigitRangeInput.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `value` | `DigitRangeValue \| null` |  | $bindable | `[null, null]` |
| `id` | `string` |  |  |  |
| `name` | `string` |  |  |  |
| `min` | `number` |  |  |  |
| `max` | `number` |  |  |  |
| `step` | `number` |  |  |  |
| `disabled` | `boolean` |  |  | `false` |
| `invalid` | `boolean` |  |  | `false` |
| `describedby` | `string` |  |  |  |
| `startPlaceholder` | `string` |  |  | `'Min'` |
| `endPlaceholder` | `string` |  |  | `'Max'` |
| `class` | `string` |  |  | `''` |
| `onchange` | `((value: DigitRangeValue) => void)` |  |  |  |

### DirectoryTree

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/DirectoryTree.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `nodes` | `TreeNode[]` |  |  | `[]` |
| `selectedKeys` | `string[]` |  | $bindable | `[]` |
| `expandedKeys` | `string[]` |  | $bindable | `undefined` |
| `checkedKeys` | `string[]` |  | $bindable | `[]` |
| `searchValue` | `string` |  | $bindable | `''` |
| `defaultExpandedKeys` | `string[]` |  |  |  |
| `defaultExpandAll` | `boolean` |  |  | `false` |
| `multiple` | `boolean` |  |  | `false` |
| `checkable` | `boolean` |  |  | `false` |
| `searchable` | `boolean` |  |  | `false` |
| `showLine` | `boolean` |  |  | `false` |
| `blockNode` | `boolean` |  |  | `true` |
| `expandAction` | `false \| 'click' \| 'doubleClick'` |  |  | `'click'` |
| `fieldNames` | `TreeFieldNames` |  |  |  |
| `class` | `string` |  |  | `''` |
| `onselect` | `(keys: string[], selectedNodes: TreeNode[]) => void` |  |  |  |
| `oncheck` | `(keys: string[]) => void` |  |  |  |
| `onexpand` | `(keys: string[]) => void` |  |  |  |
| `ondoubleclick` | `(node: TreeNode) => void` |  |  |  |

### Divider

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Divider.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `type` | `'horizontal' \| 'vertical'` |  |  |  |
| `direction` | `'horizontal' \| 'vertical'` |  |  |  |
| `orientation` | `'left' \| 'center' \| 'right'` |  |  | `'center'` |
| `orientationMargin` | `number \| string` |  |  |  |
| `dashed` | `boolean` |  |  | `false` |
| `plain` | `boolean` |  |  | `true` |
| `class` | `string` |  |  | `''` |
| `style` | `string` |  |  |  |
| `children` | `Snippet` |  |  |  |

### DonutChart

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/DonutChart.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `data` | `Slice[]` | yes |  |  |
| `size` | `number` |  |  | `200` |
| `donut` | `number` |  |  | `0.65` |
| `showTooltip` | `boolean` |  |  | `true` |
| `showLegend` | `boolean` |  |  | `true` |
| `showExport` | `boolean` |  |  | `false` |
| `exportFilename` | `string` |  |  | `'donut-chart'` |
| `loading` | `boolean` |  |  | `false` |
| `error` | `string \| boolean \| Error \| null` |  |  | `null` |
| `emptyText` | `string` |  |  |  |
| `locale` | `string` |  |  |  |
| `onSelect` | `(slice: Slice, index: number) => void` |  |  |  |
| `class` | `string` |  |  | `''` |

### DoubleCheckModal

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/SafeDeleteConfirm.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |
| `targetName` | `string` | yes |  |  |
| `title` | `string` |  |  |  |
| `description` | `string` |  |  |  |
| `impactList` | `ImpactItem[]` |  |  | `[]` |
| `preventPaste` | `boolean` |  |  | `true` |
| `countdown` | `number` |  |  | `3` |
| `confirmText` | `string` |  |  |  |
| `cancelText` | `string` |  |  |  |
| `loading` | `boolean` |  |  | `false` |
| `danger` | `boolean` |  |  | `true` |
| `class` | `string` |  |  | `''` |
| `onconfirm` | `(() => void \| Promise<void>)` |  |  |  |
| `oncancel` | `(() => void)` |  |  |  |

### DraggableGrid

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/DraggableGrid.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `modules` | `GridModule[]` |  | $bindable | `[]` |
| `onOrderSave` | `(orderedIds: string[]) => void` |  |  |  |
| `renderItem` | `Snippet<[{ module: GridModule; index: number; dragging: boolean }]>` | yes |  |  |
| `class` | `string` |  |  | `''` |
| `columns` | `string` |  |  | `'grid-cols-1 md:grid-cols-2 lg:grid-cols-3'` |
| `gap` | `string` |  |  | `'gap-4'` |

### DraggableHeader

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/DraggableHeader.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `columns` | `TColumn[]` | yes |  |  |
| `onReorder` | `(newOrder: TColumn[]) => void` | yes |  |  |
| `header` | `Snippet<[TColumn, number, DragHeaderProps]>` | yes |  |  |

### DraggableRowTable

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/DraggableRowTable.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `columns` | `DraggableTableColumn[]` | yes |  |  |
| `items` | `Record<string, unknown>[]` |  | $bindable | `[]` |
| `dataSource` | `Record<string, unknown>[]` |  |  |  |
| `rowKey` | `string` |  |  | `'id'` |
| `selectable` | `boolean` |  |  | `false` |
| `selectedKeys` | `(string \| number)[]` |  | $bindable | `[]` |
| `disabled` | `boolean` |  |  | `false` |
| `emptyText` | `string` |  |  |  |
| `onreorder` | `(reorderedItems: Record<string, unknown>[]) => void` |  |  |  |
| `onReorder` | `(reorderedItems: Record<string, unknown>[]) => void` |  |  |  |
| `onSelectionChange` | `(keys: (string \| number)[]) => void` |  |  |  |
| `class` | `string` |  |  | `''` |

### DrawerForm

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/DrawerForm.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `defaultVisible ?? defaultOpen ?? false` |
| `visible` | `boolean` |  | $bindable | `undefined` |
| `defaultOpen` | `boolean` |  |  |  |
| `defaultVisible` | `boolean` |  |  |  |
| `title` | `string` | yes |  |  |
| `description` | `string` |  |  |  |
| `triggerText` | `string` |  |  | `'Open Drawer'` |
| `triggerVariant` | `'default' \| 'outline' \| 'secondary' \| 'ghost' \| 'destructive'` |  |  | `'default'` |
| `triggerSize` | `'default' \| 'sm' \| 'lg' \| 'icon'` |  |  | `'sm'` |
| `submitText` | `string` |  |  | `'Save'` |
| `okText` | `string` |  |  |  |
| `cancelText` | `string` |  |  | `'Cancel'` |
| `showSaveAndContinue` | `boolean` |  |  | `false` |
| `saveAndContinueText` | `string` |  |  |  |
| `resetOnOpen` | `boolean` |  |  | `false` |
| `autoFocusFirst` | `boolean` |  |  | `false` |
| `resourceName` | `string` |  |  |  |
| `action` | `'create' \| 'edit'` |  |  | `'create'` |
| `recordId` | `string \| number` |  |  |  |
| `schemaColumns` | `1 \| 2 \| 3 \| 4` |  |  | `1` |
| `onFormSuccess` | `(() => void)` |  |  |  |
| `side` | `'left' \| 'right'` |  |  |  |
| `placement` | `'left' \| 'right'` |  |  |  |
| `widthClass` | `string` |  |  | `'sm:max-w-md w-full'` |
| `width` | `number \| string` |  |  |  |
| `maskClosable` | `boolean` |  |  |  |
| `isSubmitting` | `boolean` |  |  | `false` |
| `confirmLoading` | `boolean` |  |  | `false` |
| `disabled` | `boolean` |  |  | `false` |
| `destroyOnClose` | `boolean` |  |  |  |
| `footer` | `Snippet \| false` |  |  |  |
| `submitter` | `ProFormSubmitterConfig \| false` |  |  |  |
| `initialValues` | `Record<string, unknown>` |  |  | `{}` |
| `request` | `() => Promise<Record<string, unknown>>` |  |  |  |
| `omitNil` | `boolean` |  |  | `false` |
| `grid` | `boolean` |  |  | `false` |
| `rowProps` | `ProFormRowProps` |  |  |  |
| `colProps` | `ProFormColProps` |  |  |  |
| `onFinish` | `\| ((values: Record<string, unknown>) => boolean \| Promise<boolean>) \| ((values: Record<string, unknown>) =>...` |  |  |  |
| `onsubmit` | `\| ((values?: Record<string, unknown>) => boolean \| Promise<boolean>) \| ((values?: Record<string, unknown>) ...` |  |  |  |
| `onOk` | `\| ((values?: Record<string, unknown>) => boolean \| Promise<boolean>) \| ((values?: Record<string, unknown>) ...` |  |  |  |
| `onSaveAndContinue` | `(() => void \| Promise<void>)` |  |  |  |
| `onReset` | `(() => void)` |  |  |  |
| `oncancel` | `(() => void)` |  |  |  |
| `onCancel` | `(() => void)` |  |  |  |
| `onOpenChange` | `((open: boolean) => void)` |  |  |  |
| `onVisibleChange` | `((visible: boolean) => void)` |  |  |  |
| `class` | `string` |  |  | `''` |
| `triggerSnippet` | `Snippet` |  |  |  |
| `children` | `Snippet` |  |  |  |

### DropdownButton

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/DropdownButton.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `items` | `DropdownButtonItem[]` |  |  | `[]` |
| `variant` | `ButtonVariant` |  |  | `'outline'` |
| `size` | `ButtonSize` |  |  | `'default'` |
| `trigger` | `'click' \| 'hover'` |  |  | `'click'` |
| `popupMaxHeight` | `number \| string` |  |  |  |
| `disabled` | `boolean` |  |  | `false` |
| `icon` | `Snippet` |  |  |  |
| `class` | `string` |  |  | `''` |
| `overlay` | `Snippet` |  |  |  |
| `onclick` | `(event: MouseEvent) => void` |  |  |  |
| `onselect` | `((key: string) => void)` |  |  |  |
| `children` | `unknown` |  |  |  |

### DualAxesChart

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/DualAxesChart.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `data` | `DualAxesDatum[]` |  |  | `[]` |
| `categories` | `string[]` |  |  | `[]` |
| `barSeries` | `DualAxesSeriesItem[]` |  |  |  |
| `lineSeries` | `DualAxesSeriesItem[]` |  |  |  |
| `width` | `number` |  |  | `480` |
| `height` | `number` |  |  | `240` |
| `barLabel` | `string` |  |  |  |
| `lineLabel` | `string` |  |  |  |
| `leftAxisTitle` | `string` |  |  |  |
| `rightAxisTitle` | `string` |  |  |  |
| `leftFormat` | `(value: number) => string` |  |  |  |
| `rightFormat` | `(value: number) => string` |  |  |  |
| `locale` | `string` |  |  |  |
| `showTooltip` | `boolean` |  |  | `true` |
| `showLegend` | `boolean` |  |  | `true` |
| `showZoomControls` | `boolean` |  |  | `false` |
| `slider` | `boolean` |  |  |  |
| `brush` | `boolean` |  |  | `false` |
| `showExport` | `boolean` |  |  | `false` |
| `exportFilename` | `string` |  |  | `'dual-axes-chart'` |
| `loading` | `boolean` |  |  | `false` |
| `error` | `string \| boolean \| Error \| null` |  |  | `null` |
| `emptyText` | `string` |  |  |  |
| `onSelect` | `(payload: DualAxesSelectPayload) => void` |  |  |  |
| `class` | `string` |  |  | `''` |

### DynamicFormList

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/DynamicFormList.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `name` | `string` |  |  |  |
| `items` | `T[]` |  | $bindable | `[]` |
| `label` | `string` |  |  |  |
| `description` | `string` |  |  |  |
| `rules` | `FormRule[]` |  |  | `[]` |
| `required` | `boolean` |  |  | `false` |
| `addButtonLabel` | `string` |  |  |  |
| `minItems` | `number` |  |  | `0` |
| `maxItems` | `number` |  |  | `Infinity` |
| `defaultItem` | `T` |  |  |  |
| `createItem` | `(() => T)` |  |  |  |
| `disabled` | `boolean` |  |  | `false` |
| `draggable` | `boolean` |  |  | `false` |
| `variant` | `'card' \| 'inline'` |  |  | `'card'` |
| `emptyText` | `string` |  |  |  |
| `alwaysShowItemLabel` | `boolean` |  |  | `false` |
| `onAfterAdd` | `((item: T, items: T[]) => void)` |  |  |  |
| `onBeforeRemove` | `((index: number, item: T) => boolean \| Promise<boolean>)` |  |  |  |
| `guardRemove` | `((index: number, item: T) => boolean \| Promise<boolean>)` |  |  |  |
| `itemRender` | `Snippet<[{ item: T; index: number; body: Snippet; action: Snippet }]>` |  |  |  |
| `itemContainerRender` | `Snippet<[{ item: T; index: number; content: Snippet }]>` |  |  |  |
| `creatorButtonProps` | `{ creatorButtonText?: string; position?: 'top' \| 'bottom'; disabled?: boolean } \| false` |  |  |  |
| `copyIconProps` | `{ tooltipText?: string; disabled?: boolean } \| false` |  |  |  |
| `deleteIconProps` | `{ tooltipText?: string; disabled?: boolean } \| false` |  |  |  |
| `actionRef` | `((actions: { add: (item?: T) => void; remove: (index: number) => void; move: (from: number, to: number) => ...` |  |  |  |
| `onchange` | `(items: T[]) => void` |  |  |  |
| `children` | `Snippet<[{ item: T; index: number; remove: () => void; moveUp: () => void; moveDown: () => void; duplicate:...` |  |  |  |
| `headerExtra` | `Snippet<[{ count: number; add: (item?: T) => void }]>` |  |  |  |

### EditableTable

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/EditableTable.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `columns` | `EditableTableColumn[]` | yes |  |  |
| `data` | `Record<string, unknown>[]` |  | $bindable | `[]` |
| `rowKey` | `string` |  |  | `'id'` |
| `allowAdd` | `boolean` |  |  | `true` |
| `allowDelete` | `boolean` |  |  | `true` |
| `editableMode` | `'always' \| 'single' \| 'multiple'` |  |  | `'always'` |
| `editableKeys` | `Array<string \| number>` |  | $bindable | `[]` |
| `recordCreatorProps` | `EditableRecordCreatorProps \| false` |  |  |  |
| `draggableRows` | `boolean` |  |  | `false` |
| `onchange` | `(data: Record<string, unknown>[]) => void` |  |  |  |
| `onsave` | `(data: Record<string, unknown>[]) => void \| Promise<void>` |  |  |  |
| `onRowSave` | `(rowKey: string \| number, row: Record<string, unknown>, index: number) => void \| Promise<void>` |  |  |  |
| `onRowCancel` | `(rowKey: string \| number, row: Record<string, unknown>, index: number) => void` |  |  |  |
| `editor` | `EditableTableEditor` |  |  |  |
| `class` | `string` |  |  | `''` |

### EditableTabs

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/EditableTabs.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `items` | `EditableTabItem[]` |  | $bindable | `[]` |
| `value` | `string` |  | $bindable | `''` |
| `variant` | `TabsVariant` |  |  | `'line'` |
| `orientation` | `'horizontal' \| 'vertical'` |  |  | `'horizontal'` |
| `scrollable` | `boolean` |  |  | `true` |
| `addable` | `boolean` |  |  | `true` |
| `addLabel` | `string` |  |  | `'Add tab'` |
| `maxItems` | `number` |  |  | `20` |
| `draggable` | `boolean` |  |  | `false` |
| `panel` | `Snippet<[string]>` |  |  |  |
| `extra` | `Snippet` |  |  |  |
| `class` | `string` |  |  | `''` |
| `onadd` | `() => EditableTabItem` |  |  |  |
| `onremove` | `(value: string) => void` |  |  |  |
| `onitemschange` | `(items: EditableTabItem[]) => void` |  |  |  |
| `onReorder` | `(items: EditableTabItem[]) => void` |  |  |  |

### EditButton

- Package: `@svadmin/ui/pro` · Source: `packages/ui/src/components/buttons/EditButton.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `resource` | `string` | yes |  |  |
| `recordItemId` | `string \| number` | yes |  |  |
| `label` | `string` |  |  |  |
| `hideText` | `boolean` |  |  | `false` |
| `accessControl` | `ButtonAccessControl` |  |  | `{ enabled: true, hideIfUnauthorized: true }` |
| `class` | `string` |  |  | `''` |
| `children` | `unknown` |  |  |  |

### EditInferencer

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/EditInferencer.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `resourceName` | `string` | yes |  |  |
| `id` | `string \| number` |  |  |  |
| `class` | `string` |  |  | `''` |

### EditPage

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/EditPage.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `resourceName` | `string` | yes |  |  |
| `rendering` | `ResourceRendering` |  |  |  |
| `id` | `string \| number` | yes |  |  |
| `title` | `string` |  |  |  |
| `columns` | `1 \| 2 \| 3 \| 4` |  |  | `1` |
| `canDelete` | `boolean` |  |  |  |
| `headerActions` | `Snippet` |  |  |  |
| `formActions` | `Snippet<[{ isLoading: boolean; onSubmit: () => void }]>` |  |  |  |
| `onSuccess` | `() => void` |  |  |  |
| `class` | `string` |  |  | `''` |

### EllipsisText

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/EllipsisText.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `text` | `string` |  |  | `''` |
| `maxLines` | `number` |  |  | `3` |
| `rows` | `number` |  |  |  |
| `expandable` | `boolean` |  |  | `true` |
| `defaultExpanded` | `boolean` |  |  | `false` |
| `expanded` | `boolean` |  |  |  |
| `expandText` | `string` |  |  |  |
| `collapseText` | `string` |  |  |  |
| `tooltip` | `boolean \| string` |  |  | `false` |
| `suffix` | `string` |  |  |  |
| `class` | `string` |  |  | `''` |
| `children` | `Snippet` |  |  |  |
| `onchange` | `(expanded: boolean) => void` |  |  |  |
| `onExpand` | `(expanded: boolean) => void` |  |  |  |

### EmailField

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/fields/EmailField.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `value` | `string \| null` | yes |  |  |

### Empty

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/EmptyState.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `title` | `string` |  |  |  |
| `description` | `string \| boolean \| Snippet` |  |  |  |
| `image` | `string` |  |  |  |
| `imgSrc` | `string` |  |  |  |
| `imageAlt` | `string` |  |  |  |
| `imgStyle` | `string` |  |  |  |
| `icon` | `Snippet` |  |  |  |
| `extra` | `Snippet` |  |  |  |
| `layout` | `"vertical" \| "horizontal"` |  |  | `"vertical"` |
| `class` | `string` |  |  | `""` |
| `children` | `unknown` |  |  |  |

### EmptyState

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/EmptyState.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `title` | `string` |  |  |  |
| `description` | `string \| boolean \| Snippet` |  |  |  |
| `image` | `string` |  |  |  |
| `imgSrc` | `string` |  |  |  |
| `imageAlt` | `string` |  |  |  |
| `imgStyle` | `string` |  |  |  |
| `icon` | `Snippet` |  |  |  |
| `extra` | `Snippet` |  |  |  |
| `layout` | `"vertical" \| "horizontal"` |  |  | `"vertical"` |
| `class` | `string` |  |  | `""` |
| `children` | `unknown` |  |  |  |

### ErrorBoundary

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ErrorBoundary.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `fallback` | `Snippet<[{ error: Error; reset: () => void }]>` |  |  |  |
| `inline` | `boolean` |  |  | `false` |
| `children` | `unknown` |  |  |  |

### ErrorComponent

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ErrorComponent.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `error` | `Error \| null` |  |  |  |
| `title` | `string` |  |  |  |
| `description` | `string` |  |  |  |
| `retry` | `() => void` |  |  |  |

### ErrorPage

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ErrorPage.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `status` | `'404' \| '500'` |  |  | `'404'` |
| `title` | `string` |  |  |  |
| `description` | `string` |  |  |  |

### ErrorSummary

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ErrorSummary.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `errors` | `FormErrorEntry[]` |  |  | `[]` |
| `title` | `string` |  |  |  |
| `id` | `string` |  |  |  |
| `onfocusfield` | `(fieldKey: string) => void` |  |  |  |

### EvidenceCard

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/EvidenceCard.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `title` | `string` | yes |  |  |
| `status` | `string` | yes |  |  |
| `statusTone` | `StatusPillTone` |  |  | `'neutral'` |
| `description` | `string` |  |  |  |
| `source` | `string` |  |  |  |
| `children` | `Snippet` |  |  |  |
| `class` | `string` |  |  | `''` |

### ExceptionTemplate

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/templates/ExceptionTemplate.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `status` | `403 \| 404 \| 500` | yes |  |  |
| `title` | `string` |  |  |  |
| `subtitle` | `string` |  |  |  |
| `actions` | `Snippet` |  |  |  |
| `homeLabel` | `string` |  |  |  |
| `backLabel` | `string` |  |  |  |
| `onHome` | `() => void` |  |  |  |
| `onBack` | `() => void` |  |  |  |
| `pageId` | `string` |  |  | `'exception'` |

### ExportButton

- Package: `@svadmin/ui/pro` · Source: `packages/ui/src/components/buttons/ExportButton.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `resource` | `string` | yes |  |  |
| `label` | `string` |  |  |  |
| `hideText` | `boolean` |  |  | `false` |
| `accessControl` | `ButtonAccessControl` |  |  | `{ enabled: true, hideIfUnauthorized: true }` |
| `taskName` | `string` |  |  |  |
| `taskProvider` | `TaskProvider` |  |  |  |
| `taskIdempotencyKey` | `string` |  |  |  |
| `initialTaskId` | `string` |  |  |  |
| `onTaskSubmitted` | `(taskId: string) => void \| Promise<void>` |  |  |  |
| `filters` | `Filter[]` |  |  |  |
| `sorters` | `Sort[]` |  |  |  |
| `maxItemCount` | `number` |  |  |  |
| `format` | `ExportFormat` |  |  | `'csv'` |
| `meta` | `Record<string, unknown>` |  |  |  |
| `class` | `string` |  |  | `''` |
| `children` | `unknown` |  |  |  |

### FacetChart

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/FacetChart.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `data` | `FacetPanelDatum[]` |  |  | `[]` |
| `type` | `'line' \| 'bar'` |  |  | `'bar'` |
| `columns` | `1 \| 2 \| 3 \| 4` |  |  | `2` |
| `height` | `number` |  |  | `170` |
| `shareY` | `boolean` |  |  | `true` |
| `locale` | `string` |  |  |  |
| `loading` | `boolean` |  |  | `false` |
| `error` | `string \| boolean \| Error \| null` |  |  | `null` |
| `emptyText` | `string` |  |  |  |
| `class` | `string` |  |  | `''` |

### FeedbackNotice

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/FeedbackNotice.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `message` | `string` | yes |  |  |
| `tone` | `FeedbackNoticeTone` |  |  | `'info'` |
| `priority` | `FeedbackNoticePriority` |  |  | `'contextual'` |
| `action` | `Snippet` |  |  |  |
| `class` | `string` |  |  | `''` |

### FieldRenderer

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/FieldRenderer.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `field` | `FieldDefinition` | yes |  |  |
| `value` | `unknown` | yes |  |  |
| `onchange` | `(val: unknown) => void` | yes |  |  |
| `disabled` | `boolean` |  |  | `false` |
| `readonly` | `boolean` |  |  | `false` |
| `invalid` | `boolean` |  |  | `false` |
| `errorId` | `string` |  |  |  |
| `id` | `string` |  |  |  |
| `nativeSubmit` | `boolean` |  |  | `true` |
| `upload` | `UploadHandler` |  |  |  |
| `cancelUpload` | `UploadCancelHandler` |  |  |  |
| `onUploadStateChange` | `(state: { busy: boolean; unresolved: boolean }) => void` |  |  |  |
| `fileReferenceMode` | `boolean` |  |  | `false` |
| `fileScopeKey` | `string \| number \| object` |  |  |  |
| `fieldProps` | `Record<string, unknown>` |  |  |  |
| `request` | `RemoteOptionsRequest` |  |  |  |
| `params` | `Record<string, unknown>` |  |  |  |
| `dependencies` | `readonly string[]` |  |  |  |
| `debounceTime` | `number` |  |  | `0` |
| `children` | `unknown` |  |  |  |

### FileBrowser

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/FileBrowser.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `data` | `FileBrowserData` |  |  |  |
| `init` | `FileBrowserInit` |  |  |  |
| `menuOptions` | `FileBrowserMenuOptions` |  |  |  |
| `mode` | `string` |  |  | `'table'` |
| `icons` | `((file: Record<string, unknown>, size: 'big' \| 'small') => string \| false) \| 'simple'` |  |  | `'simple'` |
| `readonly` | `boolean` |  |  | `true` |
| `words` | `Record<string, unknown>` |  |  |  |
| `fonts` | `boolean` |  |  | `false` |
| `class` | `string` |  |  | `''` |

### FileField

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/fields/FileField.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `value` | `string \| null` | yes |  |  |
| `title` | `string` |  |  |  |

### FileList

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/FileList.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `files` | `FileItem[]` |  |  | `[]` |
| `state` | `BlockingDataStateKind` |  |  |  |
| `stateTitle` | `string` |  |  |  |
| `stateDescription` | `string` |  |  |  |
| `emptyTitle` | `string` |  |  |  |
| `emptyDescription` | `string` |  |  |  |
| `retry` | `() => void` |  |  |  |
| `retryLabel` | `string` |  |  |  |
| `loadingLabel` | `string` |  |  |  |
| `ondownload` | `FileActionHandler` |  |  |  |
| `onpreview` | `FileActionHandler` |  |  |  |
| `onremove` | `FileActionHandler` |  |  |  |
| `class` | `string` |  |  | `''` |

### FileUpload

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/FileUpload.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `id` | `string` |  |  |  |
| `name` | `string` |  |  |  |
| `accept` | `string` |  |  | `''` |
| `multiple` | `boolean` |  |  | `false` |
| `maxFiles` | `number` |  |  |  |
| `limit` | `number` |  |  |  |
| `showUploadList` | `ShowUploadListConfig` |  |  | `true` |
| `maxSize` | `number` |  |  |  |
| `disabled` | `boolean` |  |  | `false` |
| `required` | `boolean` |  |  | `false` |
| `ariaLabel` | `string` |  |  |  |
| `invalid` | `boolean` |  |  | `false` |
| `describedby` | `string` |  |  |  |
| `fileList` | `UploadItem[]` |  | $bindable |  |
| `defaultFileList` | `UploadItem[]` |  |  |  |
| `autoUpload` | `boolean` |  |  | `true` |
| `action` | `string` |  |  |  |
| `headers` | `Record<string, string>` |  |  |  |
| `data` | `Record<string, string \| Blob> \| ((file: File) => Record<string, string \| Blob>)` |  |  |  |
| `withCredentials` | `boolean` |  |  | `false` |
| `upload` | `UploadHandler` |  |  |  |
| `customRequest` | `CustomRequestHandler` |  |  |  |
| `cancelUpload` | `UploadCancelHandler` |  |  |  |
| `onchange` | `((items: UploadItem[]) => void)` |  |  |  |
| `onChange` | `((items: UploadItem[]) => void)` |  |  |  |
| `onReject` | `((file: File, reason: string) => void)` |  |  |  |
| `onDownload` | `((item: UploadItem) => void)` |  |  |  |
| `beforeRemove` | `((item: UploadItem) => boolean \| Promise<boolean>)` |  |  |  |
| `listType` | `'text' \| 'picture' \| 'picture-list' \| 'picture-card'` |  |  | `'text'` |
| `allowPaste` | `boolean` |  |  | `false` |
| `sortable` | `boolean` |  |  | `false` |
| `onPreview` | `((item: UploadItem) => void)` |  |  |  |
| `crop` | `boolean \| { aspectRatio?: number; shape?: 'rect' \| 'round' }` |  |  | `false` |
| `drag` | `boolean` |  |  | `true` |
| `onCrop` | `((file: File) => Promise<File \| null> \| File \| null)` |  |  |  |
| `beforeUpload` | `BeforeUploadHandler` |  |  |  |
| `directory` | `boolean` |  |  | `false` |
| `chunkSize` | `number` |  |  |  |
| `uploadChunk` | `ChunkUploadHandler` |  |  |  |
| `tip` | `Snippet \| string` |  |  |  |
| `renderUploadItem` | `Snippet<[{ item: UploadItem; actions: { preview: () => void; remove: () => void; download: () => void; retr...` |  |  |  |
| `children` | `Snippet` |  |  |  |
| `class` | `string` |  |  | `''` |

### FilterBuilder

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/FilterBuilder.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `fields` | `FieldDefinition[]` |  |  | `[]` |
| `filters` | `Filter[]` |  | $bindable | `[]` |
| `logicalOperator` | `'and' \| 'or'` |  | $bindable | `'and'` |
| `allowedOperators` | `readonly CrudOperator[]` |  |  | `undefined` |
| `fieldOperators` | `Readonly<Record<string, readonly CrudOperator[]>>` |  |  | `undefined` |
| `allowedLogicalOperators` | `readonly ('and' \| 'or')[]` |  |  | `['and', 'or']` |
| `allowGroups` | `boolean` |  |  | `true` |
| `disabled` | `boolean` |  |  | `false` |
| `class` | `string` |  |  |  |
| `onApply` | `(filters: Filter[]) => void` |  |  |  |
| `onReset` | `() => void` |  |  |  |
| `onInvalid` | `(issues: FilterEditorIssue[]) => void` |  |  |  |

### FilterDropdown

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/FilterDropdown.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `title` | `string` |  |  | `'Filter'` |
| `open` | `boolean` |  | $bindable | `false` |
| `active` | `boolean` |  |  |  |
| `value` | `unknown` |  | $bindable | `undefined` |
| `options` | `OptionItem[]` |  |  |  |
| `placeholder` | `string` |  |  | `'Search…'` |
| `applyLabel` | `string` |  |  | `'Apply'` |
| `resetLabel` | `string` |  |  | `'Reset'` |
| `align` | `'left' \| 'right'` |  |  | `'right'` |
| `onapply` | `(value: unknown) => void` |  |  |  |
| `onreset` | `() => void` |  |  |  |
| `children` | `Snippet` |  |  |  |
| `trigger` | `Snippet` |  |  |  |
| `class` | `string` |  |  | `''` |

### FilterTagBar

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/FilterTagBar.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `filters` | `FilterTagItem[]` |  |  | `[]` |
| `storageKey` | `string` |  |  | `'svadmin_saved_filter_views'` |
| `onremove` | `((filterId: string) => void)` |  |  |  |
| `onclear` | `(() => void)` |  |  |  |
| `onapplypreset` | `((preset: SavedPresetView) => void)` |  |  |  |
| `class` | `string` |  |  | `''` |

### FilterToolbar

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/FilterToolbar.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `query` | `string` |  | $bindable | `''` |
| `placeholder` | `string` |  |  |  |
| `clearLabel` | `string` |  |  |  |
| `advancedLabel` | `string` |  |  |  |
| `showSearch` | `boolean` |  |  | `true` |
| `activeFilterCount` | `number` |  |  | `0` |
| `advancedOpen` | `boolean` |  | $bindable | `false` |
| `onClear` | `(() => void)` |  |  |  |
| `filters` | `Snippet` |  |  |  |
| `actions` | `Snippet` |  |  |  |
| `advanced` | `Snippet` |  |  |  |
| `class` | `string` |  |  | `''` |

### Flex

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Flex.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `vertical` | `boolean` |  |  | `false` |
| `direction` | `'row' \| 'column' \| 'row-reverse' \| 'column-reverse'` |  |  |  |
| `wrap` | `boolean \| 'nowrap' \| 'wrap' \| 'wrap-reverse'` |  |  | `false` |
| `justify` | `\| 'start' \| 'center' \| 'end' \| 'between' \| 'around' \| 'evenly' \| 'flex-start' \| 'flex-end' \| 'space-between...` |  |  | `'normal'` |
| `align` | `\| 'start' \| 'center' \| 'end' \| 'baseline' \| 'stretch' \| 'flex-start' \| 'flex-end' \| 'normal'` |  |  | `'normal'` |
| `gap` | `FlexGap` |  |  | `'none'` |
| `flex` | `string \| number` |  |  |  |
| `inline` | `boolean` |  |  | `false` |
| `as` | `'div' \| 'section' \| 'nav' \| 'header' \| 'footer' \| 'main' \| 'ul' \| 'span'` |  |  | `'div'` |
| `class` | `string` |  |  | `''` |
| `children` | `Snippet` |  |  |  |

### FloatButton

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/FloatButton.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `icon` | `Snippet` |  |  |  |
| `label` | `string` |  |  |  |
| `description` | `string` |  |  |  |
| `href` | `string` |  |  |  |
| `target` | `string` |  |  |  |
| `position` | `'bottom-right' \| 'bottom-left' \| 'top-right' \| 'top-left'` |  |  | `'bottom-right'` |
| `shape` | `'circle' \| 'square'` |  |  |  |
| `type` | `'default' \| 'primary'` |  |  | `'default'` |
| `badge` | `string \| number` |  |  |  |
| `tooltip` | `string` |  |  |  |
| `disabled` | `boolean` |  |  | `false` |
| `ariaLabel` | `string` |  |  |  |
| `class` | `string` |  |  | `''` |
| `onclick` | `(event: MouseEvent) => void` |  |  |  |

### FloatButtonBackTop

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/FloatButtonBackTop.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `visibilityHeight` | `number` |  |  | `200` |
| `target` | `string \| HTMLElement \| Window` |  |  |  |
| `tooltip` | `string` |  |  | `'Back to top'` |
| `duration` | `number` |  |  | `300` |
| `position` | `'bottom-right' \| 'bottom-left' \| 'top-right' \| 'top-left'` |  |  | `'bottom-right'` |
| `shape` | `'circle' \| 'square'` |  |  |  |
| `class` | `string` |  |  | `''` |
| `icon` | `Snippet` |  |  |  |
| `onclick` | `() => void` |  |  |  |

### FloatButtonGroup

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/FloatButtonGroup.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `trigger` | `'click' \| 'hover'` |  |  | `'click'` |
| `open` | `boolean` |  | $bindable | `defaultOpen` |
| `defaultOpen` | `boolean` |  |  | `false` |
| `shape` | `FloatButtonShape` |  |  | `'circle'` |
| `position` | `FloatButtonPosition` |  |  | `'bottom-right'` |
| `placement` | `FloatButtonPlacement` |  |  |  |
| `type` | `'default' \| 'primary'` |  |  | `'primary'` |
| `icon` | `Snippet` |  |  |  |
| `closeIcon` | `Snippet` |  |  |  |
| `tooltip` | `string` |  |  |  |
| `ariaLabel` | `string` |  |  | `'Floating Action Menu'` |
| `class` | `string` |  |  | `''` |
| `children` | `Snippet` |  |  |  |
| `onopenchange` | `(open: boolean) => void` |  |  |  |

### FooterToolbar

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/FooterToolbar.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `extra` | `Snippet` |  |  |  |
| `children` | `Snippet` |  |  |  |
| `renderContent` | `Snippet<[{ left: Snippet; right: Snippet; errors: FooterToolbarErrorItem[] }]>` |  |  |  |
| `fixed` | `boolean` |  |  | `true` |
| `errors` | `FooterToolbarErrorItem[]` |  |  | `[]` |
| `onErrorClick` | `((field: string) => void)` |  |  |  |
| `class` | `string` |  |  | `''` |

### ForgotPasswordPage

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ForgotPasswordPage.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `title` | `string` |  |  | `'Admin'` |

### Form

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Form.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `form` | `FormInstance` |  |  |  |
| `model` | `Record<string, unknown>` |  | $bindable | `{}` |
| `initialValues` | `Record<string, unknown>` |  |  |  |
| `rules` | `Record<string, FormRule[]>` |  |  | `{}` |
| `layout` | `FormLayout` |  |  |  |
| `labelCol` | `ResponsiveFormColSpec` |  |  |  |
| `wrapperCol` | `ResponsiveFormColSpec` |  |  |  |
| `labelAlign` | `'left' \| 'right'` |  |  |  |
| `requiredSymbol` | `FormRequiredSymbol` |  |  |  |
| `requiredMark` | `FormRequiredSymbol` |  |  |  |
| `colon` | `boolean` |  |  | `true` |
| `feedback` | `boolean` |  |  | `false` |
| `hasFeedback` | `boolean` |  |  |  |
| `feedbackIcons` | `FormFeedbackIcons` |  |  |  |
| `validateMessages` | `FormValidateMessages` |  |  |  |
| `preserve` | `boolean` |  |  | `true` |
| `validateTrigger` | `FormValidateTrigger \| FormValidateTrigger[]` |  |  | `'submit'` |
| `scrollToFirstError` | `Parameters<HTMLElement['scrollIntoView']>[0]` |  |  |  |
| `variant` | `ControlVariant` |  |  |  |
| `size` | `'mini' \| 'small' \| 'default' \| 'large'` |  |  | `'default'` |
| `disabled` | `boolean` |  |  | `false` |
| `autoLabelWidth` | `boolean` |  |  | `false` |
| `class` | `string` |  |  | `''` |
| `children` | `Snippet` |  |  |  |
| `onValuesChange` | `(changedValues: Record<string, unknown>, allValues: Record<string, unknown>) => void` |  |  |  |
| `onFieldsChange` | `(changedFields: FormFieldData[], allFields: FormFieldData[]) => void` |  |  |  |
| `onsubmit` | `(values: Record<string, unknown>) => void \| Promise<void>` |  |  |  |
| `onFinish` | `(values: Record<string, unknown>) => void \| Promise<void>` |  |  |  |
| `onsubmitFailed` | `(errors: Record<string, string>) => void` |  |  |  |
| `onFinishFailed` | `(errors: Record<string, string>) => void` |  |  |  |

### FormDependency

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/FormDependency.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `name` | `string \| string[]` | yes |  |  |
| `values` | `Record<string, unknown>` |  |  |  |
| `clearOnChange` | `string[]` |  |  |  |
| `onClearFields` | `(keys: string[]) => void` |  |  |  |
| `loadOptions` | `((watched: Record<string, unknown>, signal: AbortSignal) => Promise<unknown[]>)` |  |  |  |
| `debounce` | `number` |  |  | `0` |
| `onDependencyChange` | `((watched: Record<string, unknown>, previous: Record<string, unknown>) => void)` |  |  |  |
| `children` | `Snippet<[Record<string, unknown>, FormDependencyAsyncState]>` |  |  |  |

### FormItem

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/FormItem.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `id` | `string` |  |  |  |
| `field` | `FormNamePath` |  |  |  |
| `name` | `FormNamePath` |  |  |  |
| `label` | `string \| Snippet` |  |  |  |
| `tooltip` | `string \| { title?: string } \| Snippet` |  |  |  |
| `initialValue` | `unknown` |  |  |  |
| `rules` | `FormRule[]` |  |  | `[]` |
| `required` | `boolean` |  |  | `false` |
| `colon` | `boolean` |  |  |  |
| `dependencies` | `FormNamePath[]` |  |  | `[]` |
| `validateTrigger` | `FormValidateTrigger \| FormValidateTrigger[]` |  |  |  |
| `help` | `string \| Snippet` |  |  |  |
| `extra` | `string \| Snippet` |  |  |  |
| `validateStatus` | `'success' \| 'warning' \| 'error' \| 'validating'` |  |  |  |
| `feedback` | `boolean` |  |  |  |
| `hasFeedback` | `boolean` |  |  |  |
| `feedbackIcons` | `FormFeedbackIcons` |  |  |  |
| `preserve` | `boolean` |  |  |  |
| `disabled` | `boolean` |  |  |  |
| `labelCol` | `ResponsiveFormColSpec` |  |  |  |
| `wrapperCol` | `ResponsiveFormColSpec` |  |  |  |
| `noStyle` | `boolean` |  |  | `false` |
| `class` | `string` |  |  | `''` |
| `children` | `Snippet<[{ value: unknown; error: string; invalid: boolean; disabled: boolean; size: 'mini' \| 'small' \| 'de...` |  |  |  |

### FormList

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/FormList.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `items` | `unknown` |  | $bindable | `undefined` |
| `value` | `unknown` |  | $bindable | `undefined` |

### FullscreenButton

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/FullscreenButton.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `target` | `HTMLElement` |  |  |  |
| `title` | `string` |  |  |  |
| `class` | `string` |  |  | `''` |
| `onchange` | `((isFullscreen: boolean) => void)` |  |  |  |

### FullScreenButton

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/FullscreenButton.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `target` | `HTMLElement` |  |  |  |
| `title` | `string` |  |  |  |
| `class` | `string` |  |  | `''` |
| `onchange` | `((isFullscreen: boolean) => void)` |  |  |  |

### FunnelChart

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/FunnelChart.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `data` | `Stage[]` |  |  | `[]` |
| `width` | `number` |  |  | `320` |
| `stageHeight` | `number` |  |  | `52` |
| `gap` | `number` |  |  | `6` |
| `showValue` | `boolean` |  |  | `true` |
| `showTooltip` | `boolean` |  |  | `true` |
| `showExport` | `boolean` |  |  | `false` |
| `exportFilename` | `string` |  |  | `'funnel-chart'` |
| `loading` | `boolean` |  |  | `false` |
| `error` | `string \| boolean \| Error \| null` |  |  | `null` |
| `emptyText` | `string` |  |  |  |
| `locale` | `string` |  |  |  |
| `onSelect` | `(stage: Stage, index: number) => void` |  |  |  |
| `class` | `string` |  |  | `''` |

### GaugeChart

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/GaugeChart.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `value` | `number` | yes |  |  |
| `min` | `number` |  |  | `0` |
| `max` | `number` |  |  | `100` |
| `unit` | `string` |  |  | `''` |
| `label` | `string` |  |  |  |
| `subtext` | `string` |  |  |  |
| `type` | `GaugeType` |  |  | `'half'` |
| `mode` | `GaugeMode` |  |  | `'progress'` |
| `thresholds` | `GaugeThreshold[]` |  |  |  |
| `target` | `number` |  |  |  |
| `targetLabel` | `string` |  |  |  |
| `ticks` | `number \| number[]` |  |  | `5` |
| `showTicks` | `boolean` |  |  | `true` |
| `showTickLabels` | `boolean` |  |  | `true` |
| `size` | `'sm' \| 'md' \| 'lg' \| number` |  |  | `'md'` |
| `thickness` | `number` |  |  | `14` |
| `strokeWidth` | `number` |  |  |  |
| `format` | `((val: number) => string)` |  |  |  |
| `formatter` | `((val: number) => string)` |  |  |  |
| `color` | `string` |  |  |  |
| `showBadge` | `boolean` |  |  | `true` |
| `bordered` | `boolean` |  |  | `true` |
| `showTooltip` | `boolean` |  |  | `true` |
| `class` | `string` |  |  | `''` |
| `locale` | `string` |  |  |  |
| `loading` | `boolean` |  |  | `false` |
| `error` | `string \| boolean \| Error \| null` |  |  | `null` |
| `footer` | `Snippet` |  |  |  |

### GeoMapChart

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/GeoMapChart.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `regions` | `GeoRegionDatum[]` |  |  | `[]` |
| `points` | `GeoBubbleDatum[]` |  |  | `[]` |
| `map` | `'custom' \| 'world' \| 'china'` |  |  | `'custom'` |
| `features` | `readonly GeoFeaturePolygon[]` |  |  |  |
| `geojson` | `GeoJsonFeatureCollection` |  |  |  |
| `projection` | `GeoProjectionType` |  |  | `'equirectangular'` |
| `viewBox` | `string` |  |  | `'0 0 400 240'` |
| `height` | `number` |  |  | `260` |
| `locale` | `string` |  |  |  |
| `showTooltip` | `boolean` |  |  | `true` |
| `showExport` | `boolean` |  |  | `false` |
| `exportFilename` | `string` |  |  | `'geo-map'` |
| `loading` | `boolean` |  |  | `false` |
| `error` | `string \| boolean \| Error \| null` |  |  | `null` |
| `emptyText` | `string` |  |  |  |
| `onRegionClick` | `(region: GeoRegionDatum) => void` |  |  |  |
| `onSelect` | `(region: GeoRegionDatum) => void` |  |  |  |
| `class` | `string` |  |  | `''` |

### GlobalNoticeDrawer

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/NotificationDrawer.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |
| `items` | `NotificationItem[]` |  | $bindable | `[]` |
| `dndEnabled` | `boolean` |  | $bindable | `false` |
| `hasMore` | `boolean` |  |  | `false` |
| `loadingMore` | `boolean` |  |  | `false` |
| `loadMore` | `() => void \| Promise<void>` |  |  |  |
| `loadMoreText` | `string` |  |  |  |
| `class` | `string` |  |  | `''` |
| `onClose` | `() => void \| Promise<void>` |  |  |  |
| `onItemClick` | `(item: NotificationItem) => void \| Promise<void>` |  |  |  |
| `onMarkAllRead` | `() => void \| Promise<void>` |  |  |  |
| `onClearRead` | `() => void \| Promise<void>` |  |  |  |
| `onToggleDnd` | `(enabled: boolean) => void \| Promise<void>` |  |  |  |
| `onAction` | `(actionId: string, item: NotificationItem) => void \| Promise<void>` |  |  |  |
| `onError` | `(error: unknown) => void` |  |  |  |
| `customItem` | `Snippet<[{ item: NotificationItem; index: number }]>` |  |  |  |

### GlobalShortcuts

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/GlobalShortcuts.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |
| `shortcuts` | `ShortcutItem[]` |  |  | `[]` |
| `enableBuiltins` | `boolean` |  |  | `true` |
| `class` | `string` |  |  | `''` |
| `onAction` | `(shortcutId: string) => void` |  |  |  |

### GraphChart

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/GraphChart.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `data` | `GraphData` | yes |  |  |
| `height` | `number` |  |  | `300` |
| `width` | `number` |  |  | `520` |
| `linkDistance` | `number` |  |  | `90` |
| `charge` | `number` |  |  | `-220` |
| `directed` | `boolean` |  |  | `true` |
| `showEdgeLabels` | `boolean` |  |  | `false` |
| `showTooltip` | `boolean` |  |  | `true` |
| `showExport` | `boolean` |  |  | `false` |
| `exportFilename` | `string` |  |  | `'graph-chart'` |
| `loading` | `boolean` |  |  | `false` |
| `error` | `string \| boolean \| Error \| null` |  |  | `null` |
| `emptyText` | `string` |  |  |  |
| `locale` | `string` |  |  |  |
| `format` | `(value: number) => string` |  |  |  |
| `class` | `string` |  |  | `''` |
| `onselect` | `(node: GraphNode) => void` |  |  |  |
| `onSelect` | `(node: GraphNode) => void` |  |  |  |

### Grid

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Grid.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `columns` | `number \| 'auto'` |  |  | `'auto'` |
| `cols` | `number \| ResponsiveCols` |  |  |  |
| `collapsed` | `boolean` |  |  | `false` |
| `collapsedRows` | `number` |  |  | `1` |
| `minItemWidth` | `string` |  |  | `'12rem'` |
| `smColumns` | `number \| 'auto'` |  |  |  |
| `mdColumns` | `number \| 'auto'` |  |  |  |
| `lgColumns` | `number \| 'auto'` |  |  |  |
| `xlColumns` | `number \| 'auto'` |  |  |  |
| `gap` | `Gap` |  |  | `'md'` |
| `rowGap` | `Gap` |  |  |  |
| `colGap` | `Gap` |  |  |  |
| `align` | `'start' \| 'center' \| 'end' \| 'stretch'` |  |  | `'stretch'` |
| `class` | `string` |  |  | `''` |
| `children` | `Snippet` |  |  |  |

### GridCell

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/GridCell.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `span` | `ResponsiveGridNumber` |  |  | `1` |
| `rowSpan` | `number` |  |  | `1` |
| `offset` | `ResponsiveGridNumber` |  |  | `0` |
| `suffix` | `boolean` |  |  | `false` |
| `class` | `string` |  |  | `''` |
| `children` | `Snippet` |  |  |  |

### GridItem

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/GridCell.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `span` | `ResponsiveGridNumber` |  |  | `1` |
| `rowSpan` | `number` |  |  | `1` |
| `offset` | `ResponsiveGridNumber` |  |  | `0` |
| `suffix` | `boolean` |  |  | `false` |
| `class` | `string` |  |  | `''` |
| `children` | `Snippet` |  |  |  |

### GroupedTable

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/GroupedTable.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `columns` | `TableColumn<T>[]` | yes |  |  |
| `rows` | `T[]` | yes |  |  |
| `rowKey` | `(row: T, index: number) => string \| number` |  |  |  |
| `caption` | `string` |  |  |  |
| `emptyText` | `string` |  |  |  |
| `striped` | `boolean` |  |  | `false` |
| `bordered` | `boolean` |  |  | `false` |
| `stickyHeader` | `boolean` |  |  | `false` |
| `class` | `string` |  |  |  |

### GroupFormTemplate

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/templates/GroupFormTemplate.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `title` | `string` | yes |  |  |
| `description` | `string` |  |  |  |
| `actions` | `Snippet` |  |  |  |
| `form` | `Snippet` | yes |  |  |
| `summary` | `Snippet` |  |  |  |
| `footer` | `Snippet` |  |  |  |
| `pageId` | `string` |  |  | `'group-form'` |
| `width` | `'narrow' \| 'default' \| 'wide'` |  |  | `'default'` |

### Header

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Header.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `title` | `string` |  |  | `'Admin'` |
| `showThemeToggle` | `boolean` |  |  | `false` |
| `showThemeSettings` | `boolean` |  |  | `true` |
| `showFullscreen` | `boolean` |  |  | `false` |
| `showNotifications` | `boolean` |  |  | `true` |
| `notificationItems` | `NotificationItem[]` |  |  |  |
| `notificationUnreadCount` | `number` |  |  |  |
| `notificationHasMore` | `boolean` |  |  | `false` |
| `notificationLoadingMore` | `boolean` |  |  | `false` |
| `onnotificationloadmore` | `() => void \| Promise<void>` |  |  |  |
| `onnotificationread` | `(item: NotificationItem) => void \| Promise<void>` |  |  |  |
| `onnotificationreadall` | `() => void \| Promise<void>` |  |  |  |
| `onnotificationopen` | `(item: NotificationItem) => void \| Promise<void>` |  |  |  |
| `showBreadcrumbs` | `boolean` |  |  | `true` |
| `breadcrumbRender` | `Snippet<[{ path: string }]> \| false` |  |  |  |
| `headerTitleRender` | `Snippet<[{ title: string }]> \| string` |  |  |  |
| `headerContentRender` | `Snippet` |  |  |  |
| `avatarProps` | `LayoutAvatarProps` |  |  |  |
| `appList` | `readonly AppListItem[]` |  |  |  |
| `appListTitle` | `string` |  |  |  |
| `showSearch` | `boolean` |  |  | `true` |
| `onSearchClick` | `() => void` |  |  |  |
| `rightActions` | `Snippet` |  |  |  |
| `actionsRender` | `Snippet` |  |  |  |
| `rightContentRender` | `Snippet` |  |  |  |
| `siteUrl` | `string` |  |  |  |
| `menu` | `MenuItem[]` |  |  |  |
| `showLock` | `boolean` |  |  | `false` |
| `onlock` | `() => void` |  |  |  |
| `showLocaleSwitcher` | `boolean` |  |  | `true` |
| `identity` | `Identity \| null` |  |  | `null` |
| `onLogout` | `() => void` |  |  |  |
| `onNavigate` | `(path: string) => void` |  |  |  |
| `children` | `unknown` |  |  |  |

### HeatmapChart

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/HeatmapChart.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `data` | `Cell[]` |  |  | `[]` |
| `xLabels` | `string[]` |  |  |  |
| `yLabels` | `string[]` |  |  |  |
| `cellSize` | `number` |  |  | `36` |
| `gap` | `number` |  |  | `4` |
| `max` | `number` |  |  |  |
| `format` | `(value: number) => string` |  |  |  |
| `showTooltip` | `boolean` |  |  | `true` |
| `showExport` | `boolean` |  |  | `false` |
| `exportFilename` | `string` |  |  | `'heatmap-chart'` |
| `loading` | `boolean` |  |  | `false` |
| `error` | `string \| boolean \| Error \| null` |  |  | `null` |
| `emptyText` | `string` |  |  |  |
| `locale` | `string` |  |  |  |
| `onSelect` | `(cell: Cell) => void` |  |  |  |
| `class` | `string` |  |  | `''` |

### HighlightText

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/HighlightText.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `text` | `string` | yes |  |  |
| `query` | `string \| readonly string[]` |  |  |  |
| `keyword` | `string \| readonly string[]` |  |  |  |
| `keywords` | `string \| readonly string[]` |  |  |  |
| `caseSensitive` | `boolean` |  |  | `false` |
| `wholeWord` | `boolean` |  |  | `false` |
| `class` | `string` |  |  | `''` |
| `highlightClass` | `string` |  |  | `''` |
| `highlightClassName` | `string` |  |  | `''` |

### HistogramChart

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/HistogramChart.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `values` | `number[]` |  |  | `[]` |
| `bins` | `number` |  |  | `6` |
| `width` | `number` |  |  | `480` |
| `height` | `number` |  |  | `220` |
| `locale` | `string` |  |  |  |
| `showTooltip` | `boolean` |  |  | `true` |
| `class` | `string` |  |  | `''` |

### Icon

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Icon.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `name` | `string` | yes |  |  |
| `size` | `number \| string` |  |  | `16` |
| `label` | `string` |  |  |  |
| `class` | `string` |  |  |  |

### Image

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Image.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `src` | `string` |  |  |  |
| `alt` | `string` |  |  | `''` |
| `title` | `string` |  |  |  |
| `description` | `string` |  |  |  |
| `width` | `string \| number` |  |  |  |
| `height` | `string \| number` |  |  |  |
| `fit` | `'cover' \| 'contain' \| 'fill' \| 'none'` |  |  | `'cover'` |
| `rounded` | `boolean` |  |  | `false` |
| `preview` | `boolean` |  |  | `false` |
| `loader` | `boolean \| Snippet` |  |  | `false` |
| `previewSrc` | `string` |  |  |  |
| `footerPosition` | `'inner' \| 'outer'` |  |  | `'outer'` |
| `actions` | `Snippet` |  |  |  |
| `fallback` | `string` |  |  | `'Image unavailable'` |
| `placeholder` | `string \| Snippet` |  |  |  |
| `error` | `Snippet` |  |  |  |
| `class` | `string` |  |  | `''` |
| `children` | `Snippet` |  |  |  |
| `onclick` | `(event: MouseEvent) => void` |  |  |  |

### ImageCropper

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ImageCropper.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `imageUrl` | `string` | yes |  |  |
| `aspectRatio` | `number` |  |  | `1` |
| `zoom` | `number` |  | $bindable | `1` |
| `rotation` | `number` |  | $bindable | `0` |
| `oncrop` | `(croppedDataUrl: string) => void` |  |  |  |
| `oncancel` | `() => void` |  |  |  |
| `class` | `string` |  |  | `''` |

### ImageField

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/fields/ImageField.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `value` | `string \| null` | yes |  |  |
| `alt` | `string` |  |  | `''` |
| `title` | `string` |  |  |  |
| `width` | `number` |  |  | `80` |
| `height` | `number` |  |  | `80` |
| `previewable` | `boolean` |  |  | `true` |
| `emptyLabel` | `string` |  |  | `'No image'` |
| `class` | `string` |  |  | `''` |

### ImagePreview

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ImagePreview.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `src` | `string` | yes |  |  |
| `alt` | `string` |  |  | `''` |
| `images` | `PreviewImage[]` |  |  | `[]` |
| `initialIndex` | `number` |  |  | `0` |
| `hideTrigger` | `boolean` |  |  | `false` |
| `open` | `boolean` |  | $bindable | `false` |
| `actions` | `Snippet` |  |  |  |
| `actionsLayout` | `string[]` |  |  |  |
| `scales` | `number[]` |  |  |  |
| `scaleStep` | `number` |  |  | `0.25` |
| `minScale` | `number` |  |  | `0.5` |
| `maxScale` | `number` |  |  | `3` |
| `maskClosable` | `boolean` |  |  | `true` |
| `closable` | `boolean` |  |  | `true` |
| `class` | `string` |  |  | `''` |

### ImagePreviewGroup

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ImagePreviewGroup.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `images` | `PreviewImage[]` |  |  | `[]` |
| `open` | `boolean` |  | $bindable | `false` |
| `scales` | `number[]` |  |  |  |
| `maskClosable` | `boolean` |  |  |  |
| `closable` | `boolean` |  |  |  |
| `actions` | `Snippet` |  |  |  |
| `actionsLayout` | `string[]` |  |  |  |
| `children` | `Snippet` |  |  |  |
| `class` | `string` |  |  | `''` |

### ImportButton

- Package: `@svadmin/ui/pro` · Source: `packages/ui/src/components/buttons/ImportButton.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `resource` | `string` | yes |  |  |
| `label` | `string` |  |  |  |
| `children` | `Snippet` |  |  |  |
| `hideText` | `boolean` |  |  | `false` |
| `onFinish` | `(result: ImportResult<ContractSchemas>) => void \| Promise<void>` |  |  |  |
| `mapData` | `(row: Record<string, unknown>) => unknown` |  |  |  |
| `accessControl` | `ButtonAccessControl` |  |  | `{ enabled: true, hideIfUnauthorized: true }` |
| `class` | `string` |  |  | `''` |

### ImportDropzone

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/ImportDropzone.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `accept` | `string` |  |  | `'.csv,.xlsx'` |
| `multiple` | `boolean` |  |  | `false` |
| `loading` | `boolean` |  |  | `false` |
| `status` | `string` |  |  | `''` |
| `onimport` | `(files: FileList \| null) => void` |  |  |  |
| `class` | `string` |  |  | `''` |

### ImportMembersPage

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/account/ImportMembersPage.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `resourceName` | `string` |  |  | `'users'` |

### ImportWizard

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ImportWizard.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `resourceName` | `string` | yes |  |  |
| `open` | `boolean` |  | $bindable | `false` |
| `batchSize` | `number` |  |  | `20` |
| `maxRows` | `number` |  |  | `IMPORT_LIMITS.maxRows` |
| `maxBytes` | `number` |  |  | `IMPORT_LIMITS.maxBytes` |
| `taskName` | `string` |  |  |  |
| `retryTaskName` | `string` |  |  |  |
| `taskProvider` | `TaskProvider` |  |  |  |
| `taskArtifactProvider` | `ImportArtifactProvider` |  |  |  |
| `taskIdempotencyKey` | `string` |  |  |  |
| `initialTaskId` | `string` |  |  |  |
| `onTaskSubmitted` | `(taskId: string) => void` |  |  |  |
| `onSuccess` | `(result: { succeeded: number; failed: number }) => void` |  |  |  |
| `dryRun` | `boolean` |  |  | `false` |
| `onPreview` | `(result: ImportPreviewResult) => void` |  |  |  |

### InfiniteList

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/InfiniteList.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `resource` | `string` | yes |  |  |
| `pageSize` | `number` |  |  | `20` |
| `sorters` | `Sort[]` |  |  |  |
| `filters` | `Filter[]` |  |  |  |
| `children` | `Snippet<[{ item: BaseRecord & { id: string \| number }; index: number }]>` | yes |  |  |
| `empty` | `Snippet` |  |  |  |
| `loadingSkeleton` | `Snippet` |  |  |  |

### InlineEdit

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/InlineEdit.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `resourceName` | `string` | yes |  |  |
| `recordId` | `string \| number` | yes |  |  |
| `field` | `FieldDefinition` | yes |  |  |
| `value` | `unknown` | yes |  |  |
| `onSave` | `(newValue: unknown) => void` |  |  |  |

### InputGroup

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/InputGroup.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `addBefore` | `string \| Snippet` |  |  |  |
| `addAfter` | `string \| Snippet` |  |  |  |
| `size` | `'mini' \| 'small' \| 'default' \| 'large' \| 'compact'` |  |  | `'default'` |
| `compact` | `boolean` |  |  | `false` |
| `invalid` | `boolean` |  |  | `false` |
| `disabled` | `boolean` |  |  | `false` |
| `class` | `string` |  |  | `''` |
| `label` | `string` |  |  |  |
| `children` | `Snippet` | yes |  |  |

### InputNumber

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/NumberInput.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `value` | `number \| null` |  | $bindable | `null` |
| `locale` | `NumericInputLocale` |  |  |  |
| `min` | `number` |  |  |  |
| `max` | `number` |  |  |  |
| `step` | `number` |  |  |  |
| `precision` | `number` |  |  |  |
| `controls` | `boolean` |  |  |  |
| `controlsMode` | `NumericInputControlsMode` |  |  |  |
| `formatter` | `((value: string) => string)` |  |  |  |
| `parser` | `((displayValue: string) => string)` |  |  |  |
| `prefix` | `string` |  |  |  |
| `suffix` | `string` |  |  |  |
| `stringMode` | `boolean` |  |  |  |
| `stringValue` | `string \| null` |  | $bindable | `null` |
| `onstringchange` | `((value: string \| null) => void)` |  |  |  |
| `id` | `string` |  |  |  |
| `name` | `string` |  |  |  |
| `placeholder` | `string` |  |  |  |
| `size` | `'mini' \| 'small' \| 'default' \| 'large'` |  |  |  |
| `readonly` | `boolean` |  |  |  |
| `variant` | `ControlVariant` |  |  |  |
| `disabled` | `boolean` |  |  |  |
| `required` | `boolean` |  |  |  |
| `invalid` | `boolean` |  |  |  |
| `describedby` | `string` |  |  |  |
| `class` | `string` |  |  |  |
| `onchange` | `((value: number \| null) => void)` |  |  |  |

### InputPair

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/InputPair.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `id` | `string` |  |  |  |
| `values` | `InputPairValue` |  | $bindable | `undefined` |
| `defaultValue` | `InputPairValue` |  |  |  |
| `separator` | `string` |  |  | `'~'` |
| `placeholder` | `[string, string]` |  |  |  |
| `disabled` | `boolean \| [boolean, boolean]` |  |  | `false` |
| `readOnly` | `boolean \| [boolean, boolean]` |  |  | `false` |
| `size` | `InputPairSize` |  |  |  |
| `allowClear` | `boolean` |  |  |  |
| `status` | `InputPairStatus` |  |  | `'normal'` |
| `invalid` | `boolean` |  |  | `false` |
| `variant` | `ControlVariant` |  |  |  |
| `name` | `[string, string]` |  |  |  |
| `ariaLabel` | `string \| [string, string]` |  |  |  |
| `describedby` | `string` |  |  |  |
| `prefix` | `Snippet \| string` |  |  |  |
| `suffix` | `Snippet \| string` |  |  |  |
| `class` | `string` |  |  | `''` |
| `onchange` | `((values: InputPairValue) => void)` |  |  |  |
| `onChange` | `((values: InputPairValue) => void)` |  |  |  |
| `onclear` | `(() => void)` |  |  |  |
| `onfocus` | `((event: FocusEvent, index: 0 \| 1) => void)` |  |  |  |
| `onblur` | `((event: FocusEvent, index: 0 \| 1) => void)` |  |  |  |

### InputPassword

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/InputPassword.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `id` | `string` |  |  | `'svadmin-input-password-${uid}'` |
| `visibility` | `boolean` |  | $bindable | `undefined` |
| `defaultValue` | `unknown` |  |  | `''` |
| `value` | `unknown` |  | $bindable | `untrack(() => defaultValue)` |

### InputSearch

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/InputSearch.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `value` | `string` |  | $bindable | `''` |
| `placeholder` | `string` |  |  | `''` |
| `disabled` | `boolean` |  |  | `false` |
| `loading` | `boolean` |  |  | `false` |
| `allowClear` | `boolean` |  |  | `false` |
| `enterButton` | `boolean \| string` |  |  | `false` |
| `size` | `'sm' \| 'md' \| 'lg'` |  |  | `'md'` |
| `class` | `string` |  |  | `''` |
| `onsearch` | `((value: string) => void)` |  |  |  |
| `onchange` | `(value: string) => void` |  |  |  |
| `oninput` | `(event: Event) => void` |  |  |  |

### InputTag

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/TagsInput.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `value` | `string[]` |  | $bindable |  |
| `defaultValue` | `string[]` |  |  | `[]` |
| `name` | `string` |  |  |  |
| `placeholder` | `string` |  |  | `'Add a tag'` |
| `separator` | `string` |  |  | `','` |
| `tokenSeparators` | `string[]` |  |  |  |
| `dragToSort` | `boolean` |  |  | `false` |
| `saveOnBlur` | `boolean` |  |  | `false` |
| `validate` | `((input: string, values: string[]) => boolean \| string)` |  |  |  |
| `renderTag` | `Snippet<[{ value: string; index: number; closable: boolean; onClose: () => void }]>` |  |  |  |
| `prefix` | `string \| Snippet` |  |  |  |
| `suffix` | `string \| Snippet` |  |  |  |
| `addBefore` | `string \| Snippet` |  |  |  |
| `addAfter` | `string \| Snippet` |  |  |  |
| `maxItems` | `number` |  |  |  |
| `maxTagCount` | `number` |  |  |  |
| `allowClear` | `boolean` |  |  | `false` |
| `disabled` | `boolean` |  |  |  |
| `readonly` | `boolean` |  |  | `false` |
| `size` | `'mini' \| 'small' \| 'default' \| 'large'` |  |  |  |
| `status` | `'error' \| 'warning' \| 'normal'` |  |  | `'normal'` |
| `required` | `boolean` |  |  | `false` |
| `invalid` | `boolean` |  |  | `false` |
| `ariaInvalid` | `boolean \| 'true' \| 'false'` |  |  |  |
| `aria-invalid` | `boolean \| 'true' \| 'false'` |  |  |  |
| `describedby` | `string` |  |  |  |
| `ariaLabel` | `string` |  |  |  |
| `class` | `string` |  |  | `''` |
| `onchange` | `((value: string[]) => void)` |  |  |  |
| `'aria-invalid'` | `unknown` |  |  |  |

### InputTextArea

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/InputTextArea.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `ref` | `unknown` |  | $bindable | `null` |
| `value` | `unknown` |  | $bindable |  |

### IntegrationCard

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/IntegrationCard.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `integration` | `IntegrationSummary` | yes |  |  |
| `onconnect` | `() => void` |  |  |  |
| `actionLabel` | `string` |  |  |  |
| `disabled` | `boolean` |  |  | `false` |
| `class` | `string` |  |  | `''` |

### IntegrationsSettings

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/IntegrationsSettings.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `headingLevel` | `'h1' \| 'h2'` |  |  | `'h1'` |
| `integrations` | `Integration[]` |  |  |  |
| `onConnectionChange` | `(id: string, connected: boolean) => void \| Promise<void>` |  |  |  |

### ItemList

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ItemList.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `items` | `ListItem[]` |  |  | `[]` |
| `dataSource` | `ListItem[]` |  |  |  |
| `resource` | `string` |  |  |  |
| `request` | `(params: { page: number; pageSize: number; search: string }) => Promise<{ data: Array<ListItem \| Record<str...` |  |  |  |
| `metas` | `ProListMetas` |  |  |  |
| `bordered` | `boolean` |  |  | `false` |
| `split` | `boolean` |  |  | `true` |
| `loading` | `boolean` |  |  | `false` |
| `scrollLoading` | `boolean` |  |  | `false` |
| `hoverable` | `boolean` |  |  | `false` |
| `size` | `'small' \| 'default' \| 'large'` |  |  | `'default'` |
| `emptyText` | `string` |  |  |  |
| `rowKey` | `string` |  |  | `'id'` |
| `titleField` | `string` |  |  | `'title'` |
| `descriptionField` | `string` |  |  | `'description'` |
| `grid` | `boolean \| ProListGridConfig` |  | $bindable | `false` |
| `allowViewSwitch` | `boolean` |  |  | `false` |
| `searchable` | `boolean` |  |  | `false` |
| `searchPlaceholder` | `string` |  |  |  |
| `selectable` | `boolean` |  |  | `false` |
| `selectedKeys` | `string[]` |  | $bindable | `[]` |
| `expandable` | `boolean` |  |  | `false` |
| `expandedKeys` | `string[]` |  | $bindable | `[]` |
| `pagination` | `boolean \| { pageSize?: number }` |  |  | `false` |
| `virtualList` | `boolean \| { itemHeight?: number; height?: number }` |  |  | `false` |
| `virtual` | `boolean` |  |  | `false` |
| `itemHeight` | `number` |  |  |  |
| `viewportHeight` | `number` |  |  |  |
| `toolbar` | `ProListToolbarConfig` |  |  |  |
| `itemCardProps` | `ProListCardProps \| ((item: ListItem, index: number) => ProListCardProps)` |  |  |  |
| `rowSelection` | `ProListRowSelection` |  |  |  |
| `onMetaAction` | `((action: { key: string; label: string }, item: ListItem) => void)` |  |  |  |
| `itemLayout` | `'horizontal' \| 'vertical'` |  |  | `'horizontal'` |
| `showActions` | `'hover' \| 'always'` |  |  | `'always'` |
| `showExtra` | `'hover' \| 'always'` |  |  | `'always'` |
| `editable` | `{ onSave?: (key: string, row: Record<string, unknown>, origin: Record<string, unknown>) => Promise<void> \| ...` |  |  |  |
| `actionRef` | `((actions: { reload: () => void; reset: () => void }) => void)` |  |  |  |
| `loadMore` | `Snippet` |  |  |  |
| `onReachBottom` | `() => void` |  |  |  |
| `header` | `Snippet` |  |  |  |
| `footer` | `Snippet` |  |  |  |
| `batchActions` | `Snippet<[{ selectedKeys: string[]; clear: () => void }]>` |  |  |  |
| `actions` | `Snippet<[ListItem]>` |  |  |  |
| `extraSlot` | `Snippet<[ListItem]>` |  |  |  |
| `expandedRowRender` | `Snippet<[ListItem]>` |  |  |  |
| `onSelectionChange` | `(keys: string[]) => void` |  |  |  |
| `renderItem` | `Snippet<[ListItem]>` |  |  |  |
| `children` | `Snippet \| Snippet<[ListItem]>` |  |  |  |
| `class` | `string` |  |  | `''` |

### JsonField

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/fields/JsonField.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `value` | `unknown` | yes |  |  |

### JsonSchemaForm

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/JsonSchemaForm.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `schema` | `JsonSchema` |  |  |  |
| `columns` | `readonly BetaSchemaColumn[] \| readonly (readonly BetaSchemaColumn[])[]` |  |  |  |
| `steps` | `readonly BetaSchemaStepConfig[]` |  |  |  |
| `value` | `Record<string, unknown>` |  | $bindable | `{}` |
| `onsubmit` | `((data: Record<string, unknown>) => void \| Promise<void>)` |  |  |  |
| `onValuesChange` | `((changed: Record<string, unknown>, allValues: Record<string, unknown>) => void)` |  |  |  |
| `submitText` | `string` |  |  | `'Submit Form'` |
| `disabled` | `boolean` |  |  | `false` |
| `readonly` | `boolean` |  |  | `false` |
| `locale` | `string` |  |  |  |
| `onerror` | `(error: unknown) => void` |  |  |  |
| `onvalidationerror` | `(issues: SchemaFormIssue[]) => void` |  |  |  |
| `onschemaerror` | `(issues: SchemaFormIssue[]) => void` |  |  |  |
| `referenceDocuments` | `SchemaFormReferenceDocuments` |  |  | `{}` |
| `idPrefix` | `string` |  |  |  |
| `layout` | `'vertical' \| 'horizontal' \| 'inline'` |  |  | `'vertical'` |
| `layoutType` | `SchemaFormLayoutType` |  |  | `'Form'` |
| `open` | `boolean` |  | $bindable | `false` |
| `title` | `string` |  |  |  |
| `triggerText` | `string` |  |  |  |
| `trigger` | `Snippet<[{ open: () => void }]>` |  |  |  |
| `onopenchange` | `(open: boolean) => void` |  |  |  |
| `labelWidth` | `number \| string` |  |  |  |
| `labelAlign` | `'left' \| 'right'` |  |  | `'left'` |
| `scrollToFirstError` | `boolean` |  |  | `true` |
| `grid` | `boolean` |  |  | `false` |
| `rowProps` | `ProFormRowProps` |  |  |  |
| `colProps` | `ProFormColProps` |  |  |  |
| `cols` | `1 \| 2 \| 3 \| 4` |  |  | `3` |
| `defaultCollapsed` | `boolean` |  |  | `true` |
| `collapsed` | `boolean` |  | $bindable |  |
| `defaultColsNumber` | `number` |  |  |  |
| `optionRender` | `false \| Snippet` |  |  |  |
| `shouldUpdate` | `boolean \| ((newValues: Record<string, unknown>, oldValues: Record<string, unknown>) => boolean)` |  |  | `true` |
| `class` | `string` |  |  | `''` |

### JsonViewer

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/JsonViewer.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `data` | `unknown` | yes |  |  |
| `initialDepth` | `number` |  |  | `2` |
| `copyable` | `boolean` |  |  | `true` |
| `searchable` | `boolean` |  |  | `true` |
| `size` | `'sm' \| 'md'` |  |  | `'sm'` |
| `maxHeight` | `string` |  |  | `'max-h-[32rem]'` |
| `onCopyPath` | `((path: string, value: unknown) => void)` |  |  |  |
| `class` | `string` |  |  | `''` |

### KeyboardShortcuts

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/KeyboardShortcuts.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |

### KeyboardShortcutsModal

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/KeyboardShortcutsModal.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |
| `shortcuts` | `KeyboardShortcutEntry[]` |  |  | `[]` |
| `includeBuiltins` | `boolean` |  |  | `true` |
| `includeRegistered` | `boolean` |  |  | `true` |
| `enableGlobalTrigger` | `boolean` |  |  | `true` |
| `title` | `string` |  |  |  |
| `subtitle` | `string` |  |  |  |
| `class` | `string` |  |  | `''` |
| `onAction` | `((shortcutId: string) => void)` |  |  |  |

### KpiCard

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/KpiCard.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `title` | `string` | yes |  |  |
| `value` | `number \| string` | yes |  |  |
| `prefix` | `string` |  |  | `''` |
| `suffix` | `string` |  |  | `''` |
| `subtitle` | `string` |  |  |  |
| `subtitleLines` | `number` |  |  |  |
| `prevValue` | `number` |  |  |  |
| `trendPrefix` | `string` |  |  | `'环比'` |
| `reverseTrendColor` | `boolean` |  |  | `false` |
| `targetProgress` | `{ current: number; target: number; label?: string }` |  |  |  |
| `sparklineData` | `number[]` |  |  |  |
| `sparklineTone` | `'primary' \| 'success' \| 'warning' \| 'destructive'` |  |  | `'primary'` |
| `loading` | `boolean` |  |  | `false` |
| `alertStatus` | `'normal' \| 'warning' \| 'danger'` |  |  | `'normal'` |
| `alertMessage` | `string` |  |  |  |
| `badge` | `string` |  |  |  |
| `extra` | `Snippet` |  |  |  |
| `children` | `Snippet` |  |  |  |
| `class` | `string` |  |  | `''` |

### Layout

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Layout.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `children` | `Snippet` | yes |  |  |
| `title` | `string` |  |  | `'Admin'` |
| `menu` | `MenuItem[]` |  |  |  |
| `siteUrl` | `string` |  |  |  |
| `routeMode` | `'hash' \| 'path' \| 'auto'` |  |  | `'auto'` |
| `aiAssistant` | `Snippet<[LayoutAIAssistantProps]>` |  |  |  |
| `notifications` | `NotificationItem[]` |  |  |  |
| `notificationUnreadCount` | `number` |  |  |  |
| `notificationHasMore` | `boolean` |  |  | `false` |
| `notificationLoadingMore` | `boolean` |  |  | `false` |
| `onnotificationloadmore` | `() => void \| Promise<void>` |  |  |  |
| `onnotificationread` | `(item: NotificationItem) => void \| Promise<void>` |  |  |  |
| `onnotificationreadall` | `() => void \| Promise<void>` |  |  |  |
| `onnotificationopen` | `(item: NotificationItem) => void \| Promise<void>` |  |  |  |
| `appList` | `readonly AppListItem[]` |  |  |  |
| `appListTitle` | `string` |  |  |  |
| `pageRoutes` | `readonly CommandPaletteRouteItem[]` |  |  | `[]` |
| `commandItems` | `CommandPaletteCustomItem[]` |  |  | `[]` |
| `showFullscreen` | `boolean` |  |  | `false` |
| `showBreadcrumbs` | `boolean` |  |  | `true` |
| `showThemeSettings` | `boolean` |  |  | `true` |
| `showLock` | `boolean` |  |  | `false` |
| `onlock` | `() => void` |  |  |  |
| `showTabs` | `boolean` |  |  |  |
| `keepAlive` | `boolean` |  |  | `false` |
| `maxKeepAliveTabs` | `number` |  |  | `12` |
| `maxTopNavItems` | `number` |  |  |  |
| `splitMenus` | `boolean` |  |  | `false` |
| `maximized` | `boolean` |  | $bindable | `false` |
| `pageTransitionPreset` | `PageTransitionPreset` |  |  |  |
| `beforeTabClose` | `(paths: string[]) => boolean \| Promise<boolean>` |  |  |  |
| `tabStorageKey` | `string` |  |  |  |
| `tabStorage` | `'session' \| 'local'` |  |  |  |
| `renderRoute` | `Snippet<[string]>` |  |  |  |
| `menuLoading` | `boolean` |  |  | `false` |
| `onTabRefresh` | `(path: string) => void` |  |  |  |
| `footer` | `Snippet \| boolean` |  |  |  |
| `watermark` | `string \| boolean` |  |  |  |
| `waterMarkProps` | `LayoutWaterMarkProps` |  |  |  |
| `searchableSidebar` | `boolean` |  |  |  |
| `siderMenuType` | `'sub' \| 'group'` |  |  | `'sub'` |
| `flatMenu` | `boolean` |  |  | `false` |
| `layout` | `boolean` |  |  | `true` |
| `activePath` | `string` |  |  |  |
| `authRechecking` | `boolean` |  |  | `false` |
| `authRecheckingLabel` | `string` |  |  |  |
| `collapsedButtonRender` | `Snippet<[{ collapsed: boolean; toggle: () => void }]> \| false` |  |  |  |
| `menuHeader` | `Snippet<[{ collapsed: boolean }]>` |  |  |  |
| `menuFooter` | `Snippet<[{ collapsed: boolean }]>` |  |  |  |
| `menuExtraRender` | `Snippet<[{ collapsed: boolean }]>` |  |  |  |
| `headerTitleRender` | `Snippet<[{ title: string }]> \| string` |  |  |  |
| `headerContentRender` | `Snippet` |  |  |  |
| `avatarProps` | `LayoutAvatarProps` |  |  |  |
| `breadcrumbRender` | `Snippet<[{ path: string }]> \| false` |  |  |  |
| `pageTitleRender` | `Snippet<[{ title: string; path: string }]> \| false` |  |  |  |
| `headerActions` | `Snippet` |  |  |  |
| `actionsRender` | `Snippet` |  |  |  |
| `rightContentRender` | `Snippet` |  |  |  |
| `class` | `string` |  |  | `''` |

### LayoutContent

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/LayoutContent.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `class` | `string` |  |  | `''` |
| `children` | `unknown` |  |  |  |

### LayoutFooter

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/LayoutFooter.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `class` | `string` |  |  | `''` |
| `children` | `unknown` |  |  |  |

### LayoutHeader

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/LayoutHeader.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `class` | `string` |  |  | `''` |
| `children` | `unknown` |  |  |  |

### LayoutKeepAliveViewport

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/LayoutKeepAliveViewport.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `id` | `string` |  |  | `'svadmin-main-content'` |
| `keepAlive` | `boolean` |  |  | `false` |
| `activePath` | `string` | yes |  |  |
| `activePaths` | `readonly string[]` |  |  |  |
| `refreshEpochs` | `Readonly<Record<string, number>>` |  |  | `{}` |
| `maxCached` | `number` |  |  | `12` |
| `pageTransition` | `boolean` |  |  | `true` |
| `pageTransitionPreset` | `PageTransitionPreset` |  |  | `'slide'` |
| `renderRoute` | `Snippet<[string]>` |  |  |  |
| `children` | `Snippet` | yes |  |  |

### LayoutSider

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/LayoutSider.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `collapsed` | `boolean` |  | $bindable | `false` |
| `width` | `number \| string` |  | $bindable | `220` |
| `collapsedWidth` | `number \| string` |  |  | `64` |
| `minWidth` | `number` |  |  | `140` |
| `maxWidth` | `number` |  |  | `480` |
| `collapsible` | `boolean` |  |  | `false` |
| `breakpoint` | `SiderBreakpoint` |  |  |  |
| `theme` | `'light' \| 'dark'` |  |  | `'light'` |
| `resizeDirections` | `('left' \| 'right')[]` |  |  |  |
| `reverseArrow` | `boolean` |  |  | `false` |
| `trigger` | `Snippet<[{ collapsed: boolean }]>` |  |  |  |
| `class` | `string` |  |  | `''` |
| `onCollapse` | `(collapsed: boolean) => void` |  |  |  |
| `onBreakpoint` | `(broken: boolean) => void` |  |  |  |
| `onWidthChange` | `(nextWidth: number) => void` |  |  |  |
| `children` | `unknown` |  |  |  |

### LayoutTabBar

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/LayoutTabBar.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `currentPath` | `string` | yes |  |  |
| `menu` | `MenuItem[]` |  |  | `[]` |
| `maxTabs` | `number` |  |  | `12` |
| `maximized` | `boolean` |  |  | `false` |
| `tabStorageKey` | `string` |  |  |  |
| `tabStorage` | `'session' \| 'local'` |  |  | `'session'` |
| `beforeClose` | `((paths: string[]) => boolean \| Promise<boolean>)` |  |  |  |
| `onrefresh` | `((path: string) => void)` |  |  |  |
| `onclose` | `((closedPaths: string[]) => void)` |  |  |  |
| `onTabsChange` | `((paths: string[]) => void)` |  |  |  |
| `onToggleMaximize` | `(() => void)` |  |  |  |

### LightFilter

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/LightFilter.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `items` | `LightFilterItem[]` |  |  | `[]` |
| `data` | `LightFilterItem[]` |  |  |  |
| `values` | `Record<string, unknown>` |  | $bindable |  |
| `value` | `Record<string, unknown>` |  | $bindable |  |
| `defaultValue` | `Record<string, unknown>` |  |  | `{}` |
| `onchange` | `(values: Record<string, unknown>) => void` |  |  |  |
| `onreset` | `() => void` |  |  |  |
| `bordered` | `boolean` |  |  | `false` |
| `size` | `'small' \| 'default'` |  |  |  |
| `disabled` | `boolean` |  |  |  |
| `maxDisplayCount` | `number` |  |  | `5` |
| `collapse` | `boolean` |  |  | `false` |
| `collapseLabel` | `string` |  |  |  |
| `footerRender` | `import('svelte').Snippet<[{ reset: () => void; close?: () => void }]>` |  |  |  |
| `extra` | `import('svelte').Snippet` |  |  |  |
| `class` | `string` |  |  | `''` |

### LineChart

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/LineChart.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `data` | `DataPoint[]` |  |  | `[]` |
| `categories` | `string[]` |  |  | `[]` |
| `series` | `LineSeriesItem[]` |  |  |  |
| `height` | `number` |  |  | `200` |
| `color` | `string` |  |  | `'var(--primary)'` |
| `showDots` | `boolean` |  |  | `true` |
| `fill` | `boolean` |  |  | `true` |
| `smooth` | `boolean` |  |  | `false` |
| `markLine` | `MarkLineSpec[]` |  |  | `[]` |
| `markArea` | `MarkAreaSpec[]` |  |  | `[]` |
| `markPoint` | `MarkPointSpec[]` |  |  | `[]` |
| `locale` | `string` |  |  |  |
| `decimateThreshold` | `number` |  |  | `500` |
| `showZoomControls` | `boolean` |  |  | `false` |
| `slider` | `boolean` |  |  |  |
| `brush` | `boolean` |  |  | `false` |
| `brushRange` | `[number, number] \| null` |  |  |  |
| `onBrushChange` | `((range: [number, number] \| null) => void)` |  |  |  |
| `yDomain` | `readonly [number, number]` |  |  |  |
| `showLegend` | `boolean` |  |  | `true` |
| `showTooltip` | `boolean` |  |  | `true` |
| `showExport` | `boolean` |  |  | `false` |
| `exportFilename` | `string` |  |  | `'line-chart'` |
| `loading` | `boolean` |  |  | `false` |
| `error` | `string \| boolean \| Error \| null` |  |  | `null` |
| `emptyText` | `string` |  |  |  |
| `onSelect` | `((payload: LineSelectPayload) => void)` |  |  |  |
| `class` | `string` |  |  | `''` |

### Link

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Link.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `disabled` | `boolean` |  |  | `false` |
| `loading` | `boolean` |  |  | `false` |
| `status` | `LinkStatus` |  |  | `"default"` |
| `hoverable` | `boolean` |  |  | `true` |
| `icon` | `boolean \| Snippet` |  |  | `false` |
| `href` | `unknown` |  |  |  |
| `class` | `unknown` |  |  |  |
| `children` | `unknown` |  |  |  |

### LiquidChart

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/LiquidChart.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `percent` | `number` |  |  | `0.5` |
| `size` | `number` |  |  | `160` |
| `label` | `string` |  |  |  |
| `locale` | `string` |  |  |  |
| `animate` | `boolean` |  |  | `true` |
| `showTooltip` | `boolean` |  |  | `true` |
| `loading` | `boolean` |  |  | `false` |
| `error` | `string \| boolean \| Error \| null` |  |  | `null` |
| `class` | `string` |  |  | `''` |

### List

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ItemList.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `items` | `ListItem[]` |  |  | `[]` |
| `dataSource` | `ListItem[]` |  |  |  |
| `resource` | `string` |  |  |  |
| `request` | `(params: { page: number; pageSize: number; search: string }) => Promise<{ data: Array<ListItem \| Record<str...` |  |  |  |
| `metas` | `ProListMetas` |  |  |  |
| `bordered` | `boolean` |  |  | `false` |
| `split` | `boolean` |  |  | `true` |
| `loading` | `boolean` |  |  | `false` |
| `scrollLoading` | `boolean` |  |  | `false` |
| `hoverable` | `boolean` |  |  | `false` |
| `size` | `'small' \| 'default' \| 'large'` |  |  | `'default'` |
| `emptyText` | `string` |  |  |  |
| `rowKey` | `string` |  |  | `'id'` |
| `titleField` | `string` |  |  | `'title'` |
| `descriptionField` | `string` |  |  | `'description'` |
| `grid` | `boolean \| ProListGridConfig` |  | $bindable | `false` |
| `allowViewSwitch` | `boolean` |  |  | `false` |
| `searchable` | `boolean` |  |  | `false` |
| `searchPlaceholder` | `string` |  |  |  |
| `selectable` | `boolean` |  |  | `false` |
| `selectedKeys` | `string[]` |  | $bindable | `[]` |
| `expandable` | `boolean` |  |  | `false` |
| `expandedKeys` | `string[]` |  | $bindable | `[]` |
| `pagination` | `boolean \| { pageSize?: number }` |  |  | `false` |
| `virtualList` | `boolean \| { itemHeight?: number; height?: number }` |  |  | `false` |
| `virtual` | `boolean` |  |  | `false` |
| `itemHeight` | `number` |  |  |  |
| `viewportHeight` | `number` |  |  |  |
| `toolbar` | `ProListToolbarConfig` |  |  |  |
| `itemCardProps` | `ProListCardProps \| ((item: ListItem, index: number) => ProListCardProps)` |  |  |  |
| `rowSelection` | `ProListRowSelection` |  |  |  |
| `onMetaAction` | `((action: { key: string; label: string }, item: ListItem) => void)` |  |  |  |
| `itemLayout` | `'horizontal' \| 'vertical'` |  |  | `'horizontal'` |
| `showActions` | `'hover' \| 'always'` |  |  | `'always'` |
| `showExtra` | `'hover' \| 'always'` |  |  | `'always'` |
| `editable` | `{ onSave?: (key: string, row: Record<string, unknown>, origin: Record<string, unknown>) => Promise<void> \| ...` |  |  |  |
| `actionRef` | `((actions: { reload: () => void; reset: () => void }) => void)` |  |  |  |
| `loadMore` | `Snippet` |  |  |  |
| `onReachBottom` | `() => void` |  |  |  |
| `header` | `Snippet` |  |  |  |
| `footer` | `Snippet` |  |  |  |
| `batchActions` | `Snippet<[{ selectedKeys: string[]; clear: () => void }]>` |  |  |  |
| `actions` | `Snippet<[ListItem]>` |  |  |  |
| `extraSlot` | `Snippet<[ListItem]>` |  |  |  |
| `expandedRowRender` | `Snippet<[ListItem]>` |  |  |  |
| `onSelectionChange` | `(keys: string[]) => void` |  |  |  |
| `renderItem` | `Snippet<[ListItem]>` |  |  |  |
| `children` | `Snippet \| Snippet<[ListItem]>` |  |  |  |
| `class` | `string` |  |  | `''` |

### ListButton

- Package: `@svadmin/ui/pro` · Source: `packages/ui/src/components/buttons/ListButton.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `resource` | `string` | yes |  |  |
| `hideText` | `boolean` |  |  | `false` |
| `label` | `string` |  |  |  |
| `onBeforeNavigate` | `(navigate: () => void) => void` |  |  |  |
| `class` | `string` |  |  | `''` |
| `children` | `unknown` |  |  |  |

### ListFooter

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ListFooter.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `label` | `string` | yes |  |  |
| `total` | `number` | yes |  |  |
| `loadedCount` | `number` |  |  | `total` |
| `page` | `number` | yes |  |  |
| `totalPages` | `number` | yes |  |  |
| `rangeStart` | `number` |  |  | `0` |
| `rangeEnd` | `number` |  |  | `0` |
| `pageSize` | `number` |  |  |  |
| `pageSizeOptions` | `readonly number[]` |  |  |  |
| `pageSizeLabel` | `string` |  |  |  |
| `showSummary` | `boolean` |  |  | `false` |
| `truncated` | `boolean` |  |  | `false` |
| `maxRecords` | `number` |  |  | `1000` |
| `note` | `string` |  |  | `''` |
| `sectionId` | `string` |  |  |  |
| `onPageChange` | `(page: number) => void` | yes |  |  |
| `onPageSizeChange` | `((pageSize: number) => void)` |  |  |  |
| `class` | `string` |  |  | `''` |

### ListInferencer

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ListInferencer.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `resourceName` | `string` | yes |  |  |
| `class` | `string` |  |  | `''` |

### ListItemMeta

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ListItemMeta.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `avatar` | `string \| Snippet` |  |  |  |
| `title` | `string \| Snippet` |  |  |  |
| `description` | `string \| Snippet` |  |  |  |
| `class` | `string` |  |  | `''` |

### ListPage

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ListPage.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `resourceName` | `string` | yes |  |  |
| `rendering` | `ResourceRendering` |  |  |  |
| `title` | `string` |  |  |  |
| `canCreate` | `boolean` |  |  |  |
| `selectable` | `boolean` |  |  |  |
| `allowSelectAllMatching` | `boolean` |  |  |  |
| `savedViewProvider` | `SavedListViewProvider` |  |  |  |
| `headerActions` | `Snippet` |  |  |  |
| `statusTabs` | `Snippet` |  |  |  |
| `filterToolbar` | `Snippet` |  |  |  |
| `batchActions` | `Snippet<[{ selectedIds: (string \| number)[]; selection: BatchSelection }]>` |  |  |  |
| `cellRenderer` | `Snippet<[{ field: FieldDefinition; value: unknown; record: Record<string, unknown> }]>` |  |  |  |
| `rowActions` | `Snippet<[{ record: Record<string, unknown>; id: string \| number }]>` |  |  |  |
| `emptyState` | `Snippet` |  |  |  |
| `expandedRowRender` | `Snippet<[{ record: Record<string, unknown> }]>` |  |  |  |
| `class` | `string` |  |  | `''` |

### ListPagination

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ListPagination.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `page` | `number` |  |  |  |
| `current` | `number` |  |  |  |
| `defaultCurrent` | `number` |  |  |  |
| `totalPages` | `number` |  |  |  |
| `total` | `number` | yes |  |  |
| `label` | `string` |  |  | `''` |
| `rangeStart` | `number` |  |  | `0` |
| `rangeEnd` | `number` |  |  | `0` |
| `pageSize` | `number` |  |  |  |
| `defaultPageSize` | `number` |  |  |  |
| `pageSizeOptions` | `readonly number[]` |  |  |  |
| `pageSizeLabel` | `string` |  |  |  |
| `showSummary` | `boolean` |  |  |  |
| `showTotal` | `boolean \| ((total: number, range: [number, number]) => string)` |  |  |  |
| `hideOnSinglePage` | `boolean` |  |  | `false` |
| `sizeCanChange` | `boolean` |  |  | `false` |
| `bufferSize` | `number` |  |  | `1` |
| `simple` | `boolean` |  |  |  |
| `showJumper` | `boolean` |  |  |  |
| `disabled` | `boolean` |  |  | `false` |
| `size` | `'mini' \| 'small' \| 'default' \| 'large'` |  |  |  |
| `onPageChange` | `(page: number) => void` |  |  |  |
| `onChange` | `((page: number, pageSize?: number) => void)` |  |  |  |
| `onPageSizeChange` | `((pageSize: number) => void)` |  |  |  |
| `class` | `string` |  |  | `''` |

### LiveIndicator

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/LiveIndicator.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `status` | `'connecting' \| 'connected' \| 'disconnected'` |  |  | `'disconnected'` |
| `resource` | `string` |  |  | `''` |
| `lastEvent` | `{ type: string; timestamp?: number } \| null` |  |  | `null` |
| `showDetails` | `boolean` |  |  | `false` |

### LockScreen

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/LockScreen.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `locked` | `boolean` |  | $bindable | `false` |
| `user` | `LockScreenUser` |  |  | `{ name: 'Admin', role: 'Administrator' }` |
| `idleTimeout` | `number` |  |  | `0` |
| `showTrigger` | `boolean` |  |  | `false` |
| `onUnlock` | `(password: string) => Promise<boolean> \| boolean` |  |  |  |
| `onLock` | `() => void` |  |  |  |
| `class` | `string` |  |  | `''` |
| `children` | `Snippet` |  |  |  |

### LoginForm

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/LoginForm.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `logo` | `string \| Snippet` |  |  |  |
| `title` | `string \| Snippet` |  |  | `'Admin'` |
| `subTitle` | `string` |  |  |  |
| `message` | `string \| Snippet` |  |  |  |
| `actions` | `Snippet` |  |  |  |
| `submitText` | `string` |  |  |  |
| `submitter` | `ProFormSubmitterConfig \| false` |  |  |  |
| `initialValues` | `Record<string, unknown>` |  |  | `{}` |
| `disabled` | `boolean` |  |  | `false` |
| `containerStyle` | `string` |  |  |  |
| `contentStyle` | `string` |  |  |  |
| `formRef` | `((form: ProFormInstance) => void)` |  |  |  |
| `tabs` | `boolean \| readonly LoginFormTab[]` |  |  |  |
| `activeTab` | `LoginFormTabKey` |  | $bindable | `undefined` |
| `onTabChange` | `((key: LoginFormTabKey) => void)` |  |  |  |
| `oauthProviders` | `readonly LoginFormOAuthProvider[]` |  |  |  |
| `ssoProviders` | `readonly LoginFormOAuthProvider[]` |  |  |  |
| `onOAuthLogin` | `((providerKey: string) => void \| Promise<void>)` |  |  |  |
| `onGetCaptcha` | `((phone?: string) => void \| Promise<void>)` |  |  |  |
| `qrCodeValue` | `string` |  |  | `'svadmin://login'` |
| `qrCodeStatus` | `QRCodeStatus` |  |  | `'active'` |
| `onRefreshQrCode` | `(() => void)` |  |  |  |
| `onFinish` | `\| ((values: Record<string, unknown>) => boolean \| Promise<boolean>) \| ((values: Record<string, unknown>) =>...` |  |  |  |
| `class` | `string` |  |  | `''` |
| `children` | `Snippet` |  |  |  |

### LoginFormPage

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/LoginFormPage.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `logo` | `string \| Snippet` |  |  |  |
| `title` | `string \| Snippet` |  |  |  |
| `subTitle` | `string` |  |  |  |
| `message` | `string \| Snippet` |  |  |  |
| `actions` | `Snippet` |  |  |  |
| `submitText` | `string` |  |  |  |
| `submitter` | `ProFormSubmitterConfig \| false` |  |  |  |
| `initialValues` | `Record<string, unknown>` |  |  |  |
| `disabled` | `boolean` |  |  |  |
| `containerStyle` | `string` |  |  |  |
| `contentStyle` | `string` |  |  |  |
| `formRef` | `((form: ProFormInstance) => void)` |  |  |  |
| `tabs` | `boolean \| readonly LoginFormTab[]` |  |  |  |
| `activeTab` | `LoginFormTabKey` |  | $bindable |  |
| `onTabChange` | `((key: LoginFormTabKey) => void)` |  |  |  |
| `oauthProviders` | `readonly LoginFormOAuthProvider[]` |  |  |  |
| `ssoProviders` | `readonly LoginFormOAuthProvider[]` |  |  |  |
| `onOAuthLogin` | `((providerKey: string) => void \| Promise<void>)` |  |  |  |
| `onGetCaptcha` | `((phone?: string) => void \| Promise<void>)` |  |  |  |
| `qrCodeValue` | `string` |  |  |  |
| `qrCodeStatus` | `QRCodeStatus` |  |  |  |
| `onRefreshQrCode` | `(() => void)` |  |  |  |
| `onFinish` | `\| ((values: Record<string, unknown>) => boolean \| Promise<boolean>) \| ((values: Record<string, unknown>) =>...` |  |  |  |
| `class` | `string` |  |  | `''` |
| `children` | `Snippet` |  |  |  |
| `backgroundImageUrl` | `string` |  |  |  |
| `backgroundVideoUrl` | `string` |  |  |  |
| `mainStyle` | `string` |  |  |  |
| `activityConfig` | `LoginFormActivityConfig` |  |  |  |

### LoginPage

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/LoginPage.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `title` | `string` |  |  | `'Admin'` |
| `onSuccess` | `() => void` |  |  |  |
| `socialProviders` | `SocialProvider[]` |  |  | `[]` |
| `defaultIdentifier` | `string` |  |  | `''` |
| `defaultPassword` | `string` |  |  | `''` |
| `loginHint` | `string` |  |  |  |
| `identifierLabel` | `string` |  |  |  |
| `identifierPlaceholder` | `string` |  |  |  |
| `passwordLabel` | `string` |  |  |  |
| `loginButtonLabel` | `string` |  |  |  |
| `modes` | `readonly LoginMode[]` |  |  | `['account']` |
| `activeMode` | `LoginMode` |  | $bindable | `undefined` |
| `layout` | `'centered' \| 'split'` |  |  | `'centered'` |
| `brandTitle` | `string` |  |  |  |
| `brandDescription` | `string` |  |  |  |
| `showRememberMe` | `boolean` |  |  | `false` |
| `rememberMe` | `boolean` |  | $bindable | `false` |
| `forgotPasswordHref` | `string` |  |  |  |
| `registerHref` | `string` |  |  |  |
| `onSendCode` | `(phone: string) => Promise<void> \| void` |  |  |  |
| `codeCooldownSeconds` | `number` |  |  | `60` |
| `onPhoneLogin` | `(payload: { phone: string; code: string; rememberMe: boolean }) => Promise<void> \| void` |  |  |  |
| `captcha` | `Snippet` |  |  |  |
| `qrContent` | `Snippet` |  |  |  |
| `enableSliderCaptcha` | `boolean` |  |  | `false` |
| `tenants` | `ReadonlyArray<{ id: string; name: string; label?: string }>` |  |  | `[]` |
| `selectedTenant` | `string` |  | $bindable | `undefined` |
| `banners` | `ReadonlyArray<{ title: string; subtitle?: string; badge?: string; image?: string }>` |  |  | `[]` |
| `hero` | `Snippet` |  |  |  |

### LoginTemplate

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/templates/LoginTemplate.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `layout` | `'split' \| 'centered'` |  |  | `'split'` |
| `brandTitle` | `string` |  |  | `'SVAdmin'` |
| `brandDescription` | `string` |  |  |  |
| `title` | `string` |  |  |  |
| `subtitle` | `string` |  |  |  |
| `modes` | `readonly LoginTemplateMode[]` |  |  | `['account', 'phone']` |
| `activeMode` | `LoginTemplateMode` |  | $bindable | `'account'` |
| `defaultIdentifier` | `string` |  |  | `''` |
| `defaultPassword` | `string` |  |  | `''` |
| `loginHint` | `string` |  |  |  |
| `demoCredentials` | `{ identifier?: string; password?: string; hint?: string; }` |  |  |  |
| `showRememberMe` | `boolean` |  |  | `true` |
| `rememberMe` | `boolean` |  | $bindable | `false` |
| `forgotPasswordHref` | `string` |  |  |  |
| `registerHref` | `string` |  |  |  |
| `onForgotPassword` | `() => void` |  |  |  |
| `onRegister` | `() => void` |  |  |  |
| `enableSliderCaptcha` | `boolean` |  |  | `false` |
| `captcha` | `Snippet` |  |  |  |
| `codeCooldownSeconds` | `number` |  |  | `60` |
| `onSendCode` | `(phone: string) => void \| Promise<void>` |  |  |  |
| `onsubmit` | `(payload: LoginTemplateSubmitPayload) => void \| Promise<void>` |  |  |  |
| `socialProviders` | `readonly LoginTemplateSocialProvider[]` |  |  | `[]` |
| `submitting` | `boolean` |  |  | `false` |
| `error` | `string` |  |  | `''` |
| `hero` | `Snippet` |  |  |  |
| `footer` | `Snippet` |  |  |  |
| `brandMark` | `Snippet` |  |  |  |
| `class` | `string` |  |  | `''` |

### MarimekkoChart

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/MarimekkoChart.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `data` | `MarimekkoColumnDatum[]` |  |  | `[]` |
| `height` | `number` |  |  | `240` |
| `locale` | `string` |  |  |  |
| `showTooltip` | `boolean` |  |  | `true` |
| `class` | `string` |  |  | `''` |

### MarkdownField

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/fields/MarkdownField.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `value` | `string \| null` |  |  |  |
| `class` | `string` |  |  | `""` |

### Marquee

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Marquee.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `text` | `string` |  |  |  |
| `children` | `Snippet` |  |  |  |
| `duration` | `number` |  |  | `14` |
| `direction` | `'left' \| 'right'` |  |  | `'left'` |
| `vertical` | `boolean` |  |  | `false` |
| `repeat` | `number` |  |  | `2` |
| `pauseOnHover` | `boolean` |  |  | `true` |
| `fade` | `boolean` |  |  | `true` |
| `ariaLabel` | `string` |  |  |  |
| `class` | `string` |  |  | `''` |

### Masonry

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Masonry.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `items` | `readonly T[]` | yes |  |  |
| `columns` | `number \| MasonryBreakpoints` |  |  | `{ xs: 1, sm: 2, md: 3, lg: 4 }` |
| `gutter` | `number \| [number, number]` |  |  | `16` |
| `itemKey` | `(item: T, index: number) => string \| number` |  |  |  |
| `estimateHeight` | `(item: T, index: number) => number` |  |  |  |
| `item` | `Snippet<[T, number]>` | yes |  |  |
| `class` | `string` |  |  | `''` |

### MasterDetailView

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/MasterDetailView.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `items` | `Record<string, unknown>[]` |  |  | `[]` |
| `selectedId` | `string \| number` |  | $bindable | `items[0]?.['id'] as (string \| number \| undefined)` |
| `idKey` | `string` |  |  | `'id'` |
| `titleKey` | `string` |  |  | `'title'` |
| `subtitleKey` | `string` |  |  | `'subtitle'` |
| `listWidth` | `string` |  |  | `'w-72 sm:w-80'` |
| `emptyText` | `string` |  |  | `'No items found'` |
| `itemSnippet` | `Snippet<[Record<string, unknown>, boolean]>` |  |  |  |
| `detailSnippet` | `Snippet<[Record<string, unknown>]>` |  |  |  |
| `class` | `string` |  |  | `''` |

### MediaLibraryModal

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/MediaLibraryModal.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |
| `title` | `string` |  |  | `'Media Asset Library'` |
| `multiple` | `boolean` |  |  | `false` |
| `selectedUrls` | `string[]` |  | $bindable | `[]` |
| `mediaItems` | `MediaItem[]` |  |  | `[]` |
| `categories` | `string[]` |  |  | `['All', 'Images', 'Documents', 'Banners']` |
| `onselect` | `(urls: string[]) => void` |  |  |  |
| `onupload` | `(files: File[]) => void \| Promise<void>` |  |  |  |
| `class` | `string` |  |  | `''` |

### MediaPlayer

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/MediaPlayer.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `src` | `string` | yes |  |  |
| `media` | `'video' \| 'audio'` |  |  | `'video'` |
| `poster` | `string` |  |  |  |
| `title` | `string` |  |  |  |
| `description` | `string` |  |  |  |
| `controls` | `boolean` |  |  | `true` |
| `autoplay` | `boolean` |  |  | `false` |
| `loop` | `boolean` |  |  | `false` |
| `muted` | `boolean` |  |  | `false` |
| `playsinline` | `boolean` |  |  | `true` |
| `preload` | `'none' \| 'metadata' \| 'auto'` |  |  | `'metadata'` |
| `aspectRatio` | `string` |  |  | `'16 / 9'` |
| `format` | `'auto' \| 'native' \| 'hls'` |  |  | `'auto'` |
| `hlsConfig` | `Record<string, unknown>` |  |  |  |
| `class` | `string` |  |  | `''` |
| `ontimeupdate` | `(event: Event) => void` |  |  |  |
| `onended` | `(event: Event) => void` |  |  |  |
| `onerror` | `(message: string) => void` |  |  |  |

### MediaThumbnail

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/MediaThumbnail.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `src` | `string \| null` |  |  | `null` |
| `alt` | `string` |  |  | `''` |
| `title` | `string` |  |  | `''` |
| `fileName` | `string` |  |  | `''` |
| `mimeType` | `string` |  |  | `''` |
| `size` | `MediaThumbnailSize` |  |  | `'md'` |
| `fit` | `MediaThumbnailFit` |  |  | `'contain'` |
| `aspectRatio` | `string` |  |  |  |
| `showOverlay` | `boolean` |  |  | `true` |
| `overlayText` | `string` |  |  | `'View'` |
| `emptyLabel` | `string` |  |  | `'No media'` |
| `loadingLabel` | `string` |  |  | `'Loading media'` |
| `errorLabel` | `string` |  |  |  |
| `onopen` | `() => void` |  |  |  |
| `class` | `string` |  |  | `''` |

### MemberList

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/MemberList.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `members` | `MemberSummary[]` |  |  | `[]` |
| `state` | `BlockingDataStateKind` |  |  |  |
| `stateTitle` | `string` |  |  |  |
| `stateDescription` | `string` |  |  |  |
| `emptyTitle` | `string` |  |  |  |
| `emptyDescription` | `string` |  |  |  |
| `retry` | `() => void` |  |  |  |
| `retryLabel` | `string` |  |  |  |
| `loadingLabel` | `string` |  |  |  |
| `onaction` | `(member: MemberSummary) => void` |  |  |  |
| `class` | `string` |  |  | `''` |

### MembersStarterPage

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/account/MembersStarterPage.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `memberProvider` | `MemberDirectoryProvider` |  |  |  |

### Mention

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/MentionsInput.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `value` | `string` |  | $bindable | `''` |
| `defaultValue` | `string` |  |  |  |
| `placeholder` | `string` |  |  |  |
| `triggers` | `string[]` |  |  | `['@', '#']` |
| `prefix` | `string \| string[]` |  |  |  |
| `prefixOptions` | `Record<string, MentionOption[]>` |  |  |  |
| `users` | `MentionOption[]` |  |  | `[]` |
| `tags` | `MentionOption[]` |  |  | `[]` |
| `options` | `MentionOption[]` |  |  |  |
| `split` | `string` |  |  | `' '` |
| `rows` | `number` |  |  | `3` |
| `autoSize` | `boolean \| { minRows?: number; maxRows?: number }` |  |  | `false` |
| `disabled` | `boolean` |  |  | `false` |
| `loading` | `boolean` |  |  | `false` |
| `notFoundContent` | `string` |  |  |  |
| `debounceMs` | `number` |  |  | `200` |
| `onSearch` | `\| ((query: string, prefix: string) => MentionOption[] \| Promise<MentionOption[]>) \| ((query: string, prefix...` |  |  |  |
| `onchange` | `(value: string) => void` |  |  |  |
| `onChange` | `(value: string) => void` |  |  |  |
| `class` | `string` |  |  | `''` |

### Mentions

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/MentionsInput.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `value` | `string` |  | $bindable | `''` |
| `defaultValue` | `string` |  |  |  |
| `placeholder` | `string` |  |  |  |
| `triggers` | `string[]` |  |  | `['@', '#']` |
| `prefix` | `string \| string[]` |  |  |  |
| `prefixOptions` | `Record<string, MentionOption[]>` |  |  |  |
| `users` | `MentionOption[]` |  |  | `[]` |
| `tags` | `MentionOption[]` |  |  | `[]` |
| `options` | `MentionOption[]` |  |  |  |
| `split` | `string` |  |  | `' '` |
| `rows` | `number` |  |  | `3` |
| `autoSize` | `boolean \| { minRows?: number; maxRows?: number }` |  |  | `false` |
| `disabled` | `boolean` |  |  | `false` |
| `loading` | `boolean` |  |  | `false` |
| `notFoundContent` | `string` |  |  |  |
| `debounceMs` | `number` |  |  | `200` |
| `onSearch` | `\| ((query: string, prefix: string) => MentionOption[] \| Promise<MentionOption[]>) \| ((query: string, prefix...` |  |  |  |
| `onchange` | `(value: string) => void` |  |  |  |
| `onChange` | `(value: string) => void` |  |  |  |
| `class` | `string` |  |  | `''` |

### MentionsInput

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/MentionsInput.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `value` | `string` |  | $bindable | `''` |
| `defaultValue` | `string` |  |  |  |
| `placeholder` | `string` |  |  |  |
| `triggers` | `string[]` |  |  | `['@', '#']` |
| `prefix` | `string \| string[]` |  |  |  |
| `prefixOptions` | `Record<string, MentionOption[]>` |  |  |  |
| `users` | `MentionOption[]` |  |  | `[]` |
| `tags` | `MentionOption[]` |  |  | `[]` |
| `options` | `MentionOption[]` |  |  |  |
| `split` | `string` |  |  | `' '` |
| `rows` | `number` |  |  | `3` |
| `autoSize` | `boolean \| { minRows?: number; maxRows?: number }` |  |  | `false` |
| `disabled` | `boolean` |  |  | `false` |
| `loading` | `boolean` |  |  | `false` |
| `notFoundContent` | `string` |  |  |  |
| `debounceMs` | `number` |  |  | `200` |
| `onSearch` | `\| ((query: string, prefix: string) => MentionOption[] \| Promise<MentionOption[]>) \| ((query: string, prefix...` |  |  |  |
| `onchange` | `(value: string) => void` |  |  |  |
| `onChange` | `(value: string) => void` |  |  |  |
| `class` | `string` |  |  | `''` |

### Menu

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Menu.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `items` | `MenuEntry[]` |  |  | `[]` |
| `mode` | `'vertical' \| 'horizontal' \| 'pop' \| 'popButton'` |  |  | `'vertical'` |
| `theme` | `'light' \| 'dark'` |  |  | `'light'` |
| `accordion` | `boolean` |  |  | `false` |
| `selected` | `string` |  | $bindable |  |
| `openKeys` | `string[]` |  | $bindable | `[]` |
| `collapsed` | `boolean` |  |  | `false` |
| `levelIndent` | `number` |  |  | `16` |
| `maxVisibleItems` | `number` |  |  |  |
| `ellipsis` | `boolean` |  |  | `false` |
| `autoScrollIntoView` | `boolean` |  |  | `false` |
| `autoOpen` | `boolean` |  |  | `false` |
| `autoOpenSelected` | `boolean` |  |  | `false` |
| `hoverOpenDelay` | `number` |  |  | `90` |
| `hoverCloseDelay` | `number` |  |  | `140` |
| `label` | `string` |  |  | `'Menu'` |
| `class` | `string` |  |  | `''` |
| `icon` | `Snippet<[MenuEntry]>` |  |  |  |
| `children` | `Snippet` |  |  |  |
| `onselect` | `(item: MenuEntry) => void` |  |  |  |
| `onopenchange` | `(keys: string[]) => void` |  |  |  |

### MenuItem

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/MenuItem.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `id` | `string` |  |  |  |
| `key` | `string` |  |  |  |
| `name` | `string` |  |  |  |
| `title` | `string` |  |  |  |
| `label` | `string` |  |  |  |
| `href` | `string` |  |  |  |
| `disabled` | `boolean` |  |  | `false` |
| `badge` | `string \| number` |  |  |  |
| `icon` | `Snippet` |  |  |  |
| `class` | `string` |  |  | `''` |
| `onclick` | `((event: MouseEvent) => void)` |  |  |  |
| `children` | `Snippet` |  |  |  |

### MenuItemGroup

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/MenuItemGroup.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `title` | `string \| Snippet` |  |  |  |
| `label` | `string` |  |  |  |
| `class` | `string` |  |  | `''` |
| `children` | `Snippet` |  |  |  |

### MetricBlock

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/MetricBlock.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `label` | `string` | yes |  |  |
| `value` | `string \| number` | yes |  |  |
| `detail` | `string` |  |  |  |
| `trend` | `string` |  |  |  |
| `trendTone` | `MetricTrendTone` |  |  | `'neutral'` |
| `icon` | `Snippet` |  |  |  |
| `loading` | `boolean` |  |  | `false` |
| `href` | `string` |  |  |  |
| `onclick` | `(event: MouseEvent) => void` |  |  |  |
| `valueTitle` | `string` |  |  |  |
| `detailTitle` | `string` |  |  |  |
| `class` | `string` |  |  | `''` |

### MetricGrid

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/MetricGrid.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `cols` | `1 \| 2 \| 3 \| 4 \| 5 \| 6 \| 'auto'` |  |  | `'auto'` |
| `gap` | `'sm' \| 'md' \| 'lg'` |  |  | `'md'` |
| `title` | `string` |  |  |  |
| `description` | `string` |  |  |  |
| `loading` | `boolean` |  |  | `false` |
| `skeletonCount` | `number` |  |  | `4` |
| `empty` | `boolean` |  |  | `false` |
| `emptyMessage` | `string` |  |  | `'No metrics available'` |
| `class` | `string` |  |  | `''` |
| `actions` | `Snippet` |  |  |  |
| `children` | `Snippet` |  |  |  |
| `emptyContent` | `Snippet` |  |  |  |

### MetricStrip

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/MetricStrip.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `items` | `MetricStripItem[]` |  |  | `[]` |
| `columns` | `2 \| 3 \| 4 \| 5 \| 6 \| 'auto'` |  |  | `'auto'` |
| `ariaLabel` | `string` |  |  | `'Metrics overview'` |
| `class` | `string` |  |  | `''` |
| `children` | `Snippet` |  |  |  |

### Modal

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Modal.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |
| `visible` | `boolean` |  |  |  |
| `title` | `string \| Snippet` |  |  |  |
| `okText` | `string` |  |  |  |
| `cancelText` | `string` |  |  |  |
| `confirmLoading` | `boolean` |  |  | `false` |
| `loading` | `boolean` |  |  | `false` |
| `okType` | `'primary' \| 'danger'` |  |  | `'primary'` |
| `okButtonProps` | `Record<string, unknown>` |  |  |  |
| `cancelButtonProps` | `Record<string, unknown>` |  |  |  |
| `width` | `number \| string` |  |  |  |
| `size` | `'sm' \| 'md' \| 'lg'` |  |  |  |
| `footer` | `Snippet \| null \| false` |  |  |  |
| `draggable` | `boolean` |  |  | `false` |
| `fullscreen` | `boolean` |  | $bindable | `false` |
| `fullscreenable` | `boolean` |  |  | `false` |
| `maskClosable` | `boolean` |  |  | `true` |
| `mask` | `boolean` |  |  | `true` |
| `escToClose` | `boolean` |  |  | `true` |
| `closable` | `boolean` |  |  | `true` |
| `destroyOnClose` | `boolean` |  |  |  |
| `unmountOnExit` | `boolean` |  |  |  |
| `centered` | `boolean` |  |  | `true` |
| `top` | `number \| string` |  |  |  |
| `class` | `string` |  |  | `''` |
| `children` | `Snippet` |  |  |  |
| `onOk` | `\| ((event?: MouseEvent) => Promise<unknown>) \| ((event?: MouseEvent) => void)` |  |  |  |
| `onok` | `\| ((event?: MouseEvent) => Promise<unknown>) \| ((event?: MouseEvent) => void)` |  |  |  |
| `onCancel` | `((event?: MouseEvent \| KeyboardEvent) => void)` |  |  |  |
| `oncancel` | `((event?: MouseEvent \| KeyboardEvent) => void)` |  |  |  |
| `onOpenChange` | `((open: boolean) => void)` |  |  |  |
| `onVisibleChange` | `((visible: boolean) => void)` |  |  |  |
| `afterOpen` | `(() => void)` |  |  |  |
| `afterClose` | `(() => void)` |  |  |  |

### ModalForm

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ModalForm.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `defaultVisible ?? defaultOpen ?? false` |
| `visible` | `boolean` |  | $bindable | `undefined` |
| `defaultOpen` | `boolean` |  |  |  |
| `defaultVisible` | `boolean` |  |  |  |
| `title` | `string` | yes |  |  |
| `description` | `string` |  |  |  |
| `triggerText` | `string` |  |  | `'Open Form'` |
| `triggerVariant` | `'default' \| 'outline' \| 'secondary' \| 'ghost' \| 'destructive'` |  |  | `'default'` |
| `triggerSize` | `'default' \| 'sm' \| 'lg' \| 'icon'` |  |  | `'sm'` |
| `submitText` | `string` |  |  |  |
| `okText` | `string` |  |  |  |
| `cancelText` | `string` |  |  |  |
| `showSaveAndContinue` | `boolean` |  |  | `false` |
| `saveAndContinueText` | `string` |  |  |  |
| `resetOnOpen` | `boolean` |  |  | `false` |
| `autoFocusFirst` | `boolean` |  |  | `false` |
| `resourceName` | `string` |  |  |  |
| `action` | `'create' \| 'edit'` |  |  | `'create'` |
| `recordId` | `string \| number` |  |  |  |
| `schemaColumns` | `1 \| 2 \| 3 \| 4` |  |  | `1` |
| `onFormSuccess` | `(() => void)` |  |  |  |
| `widthClass` | `string` |  |  | `''` |
| `width` | `number \| string` |  |  |  |
| `size` | `'sm' \| 'md' \| 'lg'` |  |  |  |
| `maskClosable` | `boolean` |  |  |  |
| `draggable` | `boolean` |  |  | `false` |
| `fullscreenable` | `boolean` |  |  | `false` |
| `fullscreen` | `boolean` |  | $bindable | `false` |
| `isSubmitting` | `boolean` |  |  | `false` |
| `confirmLoading` | `boolean` |  |  | `false` |
| `disabled` | `boolean` |  |  | `false` |
| `destroyOnClose` | `boolean` |  |  |  |
| `footer` | `Snippet \| false` |  |  |  |
| `submitter` | `ProFormSubmitterConfig \| false` |  |  |  |
| `initialValues` | `Record<string, unknown>` |  |  | `{}` |
| `request` | `() => Promise<Record<string, unknown>>` |  |  |  |
| `omitNil` | `boolean` |  |  | `false` |
| `grid` | `boolean` |  |  | `false` |
| `rowProps` | `ProFormRowProps` |  |  |  |
| `colProps` | `ProFormColProps` |  |  |  |
| `onFinish` | `\| ((values: Record<string, unknown>) => boolean \| Promise<boolean>) \| ((values: Record<string, unknown>) =>...` |  |  |  |
| `onsubmit` | `\| ((values?: Record<string, unknown>) => boolean \| Promise<boolean>) \| ((values?: Record<string, unknown>) ...` |  |  |  |
| `onOk` | `\| ((values?: Record<string, unknown>) => boolean \| Promise<boolean>) \| ((values?: Record<string, unknown>) ...` |  |  |  |
| `onSaveAndContinue` | `(() => void \| Promise<void>)` |  |  |  |
| `onReset` | `(() => void)` |  |  |  |
| `oncancel` | `(() => void)` |  |  |  |
| `onCancel` | `(() => void)` |  |  |  |
| `onOpenChange` | `((open: boolean) => void)` |  |  |  |
| `onVisibleChange` | `((visible: boolean) => void)` |  |  |  |
| `class` | `string` |  |  | `''` |
| `triggerSnippet` | `Snippet` |  |  |  |
| `children` | `Snippet` |  |  |  |

### ModalStepsForm

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ModalStepsForm.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `defaultOpen` |
| `defaultOpen` | `boolean` |  |  | `false` |
| `title` | `string` | yes |  |  |
| `description` | `string` |  |  |  |
| `triggerText` | `string` |  |  | `'Open Wizard'` |
| `triggerVariant` | `'default' \| 'outline' \| 'secondary' \| 'ghost' \| 'destructive'` |  |  | `'default'` |
| `triggerSize` | `'default' \| 'sm' \| 'lg' \| 'icon'` |  |  | `'sm'` |
| `resourceName` | `string` |  |  |  |
| `id` | `string \| number` |  |  |  |
| `mode` | `'create' \| 'edit'` |  |  | `'create'` |
| `steps` | `StepDef[]` | yes |  |  |
| `initialValues` | `Record<string, unknown>` |  |  |  |
| `widthClass` | `string` |  |  | `'sm:max-w-2xl'` |
| `draggable` | `boolean` |  |  | `false` |
| `fullscreenable` | `boolean` |  |  | `false` |
| `fullscreen` | `boolean` |  | $bindable | `false` |
| `submitter` | `Snippet<[{ step: number; total: number; prev: () => void; next: () => void; submit: () => void; submitting:...` |  |  |  |
| `stepsRender` | `Snippet<[{ steps: StepDef[]; current: number; goto: (index: number) => void }]>` |  |  |  |
| `stepFormRender` | `Snippet<[{ step: StepDef; index: number; values: Record<string, unknown>; setValue: (key: string, val: unkn...` |  |  |  |
| `onFinish` | `\| ((values: Record<string, unknown>) => boolean \| Promise<boolean>) \| ((values: Record<string, unknown>) =>...` |  |  |  |
| `onStepFinish` | `((stepIndex: number, values: Record<string, unknown>) => Promise<boolean> \| boolean)` |  |  |  |
| `onSuccess` | `(() => void)` |  |  |  |
| `onStepChange` | `((step: number) => void)` |  |  |  |
| `onOpenChange` | `((open: boolean) => void)` |  |  |  |
| `triggerSnippet` | `Snippet` |  |  |  |
| `class` | `string` |  |  | `''` |

### MoneyInput

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/MoneyInput.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `value` | `number \| null` |  | $bindable | `null` |
| `minorUnits` | `boolean` |  |  | `false` |
| `locale` | `NumericInputLocale` |  |  |  |
| `currency` | `string` |  |  |  |
| `min` | `number` |  |  |  |
| `max` | `number` |  |  |  |
| `step` | `number` |  |  |  |
| `precision` | `number` |  |  |  |
| `id` | `string` |  |  |  |
| `name` | `string` |  |  |  |
| `placeholder` | `string` |  |  |  |
| `disabled` | `boolean` |  |  |  |
| `required` | `boolean` |  |  |  |
| `invalid` | `boolean` |  |  |  |
| `describedby` | `string` |  |  |  |
| `class` | `string` |  |  |  |
| `onchange` | `((value: number \| null) => void)` |  |  |  |

### MonitorTemplate

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/templates/MonitorTemplate.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `title` | `string` | yes |  |  |
| `description` | `string` |  |  |  |
| `actions` | `Snippet` |  |  |  |
| `metrics` | `Snippet` |  |  |  |
| `alerts` | `Snippet` |  |  |  |
| `activity` | `Snippet` |  |  |  |
| `chart` | `Snippet` |  |  |  |
| `chat` | `Snippet` |  |  |  |
| `status` | `Snippet` |  |  |  |
| `quickOperations` | `Snippet` |  |  |  |
| `information` | `Snippet` |  |  |  |
| `kpis` | `Array<{ label: string; value: string \| number; detail?: string; trend?: string; trendTone?: MetricTrendTone }>` |  |  |  |
| `alertItems` | `Array<{ id?: string; title: string; description?: string; tone?: Status; time?: string }>` |  |  |  |
| `activityItems` | `TimelineItem[]` |  |  |  |
| `statusItems` | `DescriptionItem[]` |  |  |  |
| `pageId` | `string` |  |  | `'monitor'` |
| `width` | `'narrow' \| 'default' \| 'wide'` |  |  | `'wide'` |

### MonthPicker

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/MonthPicker.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `value` | `unknown` |  | $bindable | `null` |
| `values` | `unknown` |  | $bindable | `[]` |

### MultiDimensionAnalysisTemplate

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/templates/MultiDimensionAnalysisTemplate.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `title` | `string` | yes |  |  |
| `description` | `string` |  |  |  |
| `actions` | `Snippet` |  |  |  |
| `dimensions` | `Snippet` |  |  |  |
| `metrics` | `Snippet` |  |  |  |
| `chart` | `Snippet` | yes |  |  |
| `breakdown` | `Snippet` |  |  |  |
| `insights` | `Snippet` |  |  |  |
| `footer` | `Snippet` |  |  |  |
| `pageId` | `string` |  |  | `'multi-dimension-analysis'` |
| `width` | `'narrow' \| 'default' \| 'wide'` |  |  | `'wide'` |

### MultiSelectField

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/fields/MultiSelectField.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `value` | `(string \| number)[] \| null` | yes |  |  |
| `options` | `{ label: string; value: string \| number }[]` |  |  |  |
| `maxTagCount` | `number` |  |  |  |

### MultiTabKeepAlive

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/MultiTabKeepAlive.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `tabs` | `WorkspaceTab[]` |  | $bindable | `[]` |
| `activeTabId` | `string` |  | $bindable | `''` |
| `maxTabs` | `number` |  |  |  |
| `onselect` | `((tab: WorkspaceTab) => void)` |  |  |  |
| `onclose` | `((tabId: string) => void)` |  |  |  |
| `onbeforeclose` | `((tab: WorkspaceTab) => boolean \| Promise<boolean>)` |  |  |  |
| `oncloseothers` | `((tabId: string) => void)` |  |  |  |
| `oncloseall` | `(() => void)` |  |  |  |
| `onrefresh` | `((tab: WorkspaceTab) => void)` |  |  |  |
| `onTabLimitReached` | `((detail: WorkspaceTabLimitReachedDetail) => void)` |  |  |  |
| `class` | `string` |  |  | `''` |

### NetworkTable

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/NetworkTable.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `rows` | `T[]` |  |  | `[]` |
| `columns` | `NetworkColumn<T>[]` | yes |  |  |
| `row` | `Snippet<[T]>` |  |  |  |
| `state` | `BlockingDataStateKind` |  |  |  |
| `stateTitle` | `string` |  |  |  |
| `stateDescription` | `string` |  |  |  |
| `emptyTitle` | `string` |  |  |  |
| `emptyDescription` | `string` |  |  |  |
| `retry` | `() => void` |  |  |  |
| `retryLabel` | `string` |  |  |  |
| `loadingLabel` | `string` |  |  |  |
| `class` | `string` |  |  | `''` |

### NetworkUserCard

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/NetworkUserCard.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `user` | `NetworkUser` | yes |  |  |
| `tags` | `string[]` |  |  | `[]` |
| `metrics` | `NetworkMetric[]` |  |  | `[]` |
| `verified` | `boolean` |  |  | `false` |
| `verifiedLabel` | `string` |  |  | `'Verified'` |
| `connected` | `boolean` |  |  | `false` |
| `connectLabel` | `string` |  |  | `'Connect'` |
| `connectedLabel` | `string` |  |  | `'Connected'` |
| `onconnect` | `() => void` |  |  |  |
| `onmessage` | `() => void` |  |  |  |
| `footer` | `Snippet` |  |  |  |
| `class` | `string` |  |  | `''` |

### NotificationCenter

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/NotificationCenter.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `items` | `NotificationItem[]` |  |  |  |
| `title` | `string` |  |  |  |
| `emptyText` | `string` |  |  |  |
| `markAllText` | `string` |  |  |  |
| `unreadCount` | `number` |  |  |  |
| `showFilters` | `boolean` |  |  | `false` |
| `showTabBadges` | `boolean` |  |  | `false` |
| `categories` | `string[]` |  |  |  |
| `category` | `string` |  | $bindable | `'all'` |
| `allLabel` | `string` |  |  |  |
| `loading` | `boolean` |  |  | `false` |
| `hasMore` | `boolean` |  |  | `false` |
| `loadingMore` | `boolean` |  |  | `false` |
| `loadMore` | `(() => void \| Promise<void>)` |  |  |  |
| `loadMoreText` | `string` |  |  |  |
| `open` | `boolean` |  | $bindable | `false` |
| `showDrawerButton` | `boolean` |  |  | `false` |
| `onopendrawer` | `(() => void)` |  |  |  |
| `children` | `Snippet` |  |  |  |
| `onread` | `((item: NotificationItem) => void \| Promise<void>)` |  |  |  |
| `onreadall` | `(() => void \| Promise<void>)` |  |  |  |
| `onclear` | `(() => void \| Promise<void>)` |  |  |  |
| `clearText` | `string` |  |  |  |
| `onopen` | `((item: NotificationItem) => void \| Promise<void>)` |  |  |  |
| `class` | `string` |  |  | `''` |

### NotificationDrawer

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/NotificationDrawer.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |
| `items` | `NotificationItem[]` |  | $bindable | `[]` |
| `dndEnabled` | `boolean` |  | $bindable | `false` |
| `hasMore` | `boolean` |  |  | `false` |
| `loadingMore` | `boolean` |  |  | `false` |
| `loadMore` | `() => void \| Promise<void>` |  |  |  |
| `loadMoreText` | `string` |  |  |  |
| `class` | `string` |  |  | `''` |
| `onClose` | `() => void \| Promise<void>` |  |  |  |
| `onItemClick` | `(item: NotificationItem) => void \| Promise<void>` |  |  |  |
| `onMarkAllRead` | `() => void \| Promise<void>` |  |  |  |
| `onClearRead` | `() => void \| Promise<void>` |  |  |  |
| `onToggleDnd` | `(enabled: boolean) => void \| Promise<void>` |  |  |  |
| `onAction` | `(actionId: string, item: NotificationItem) => void \| Promise<void>` |  |  |  |
| `onError` | `(error: unknown) => void` |  |  |  |
| `customItem` | `Snippet<[{ item: NotificationItem; index: number }]>` |  |  |  |

### NotificationsSettings

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/NotificationsSettings.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `preferencesProvider` | `NotificationPreferencesProvider` |  |  |  |
| `headingLevel` | `'h1' \| 'h2'` |  |  | `'h1'` |

### NumberField

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/fields/NumberField.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `value` | `number \| string \| null` | yes |  |  |
| `locale` | `string` |  |  | `'en-US'` |
| `currency` | `string` |  |  |  |
| `unit` | `string` |  |  |  |
| `prefix` | `string` |  |  |  |
| `precision` | `number` |  |  |  |
| `compact` | `boolean` |  |  | `false` |
| `signed` | `boolean` |  |  | `false` |
| `tabular` | `boolean` |  |  | `true` |
| `options` | `Intl.NumberFormatOptions` |  |  | `{}` |
| `nullLabel` | `string` |  |  | `'—'` |
| `class` | `string` |  |  | `''` |

### NumberInput

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/NumberInput.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `value` | `number \| null` |  | $bindable | `null` |
| `locale` | `NumericInputLocale` |  |  |  |
| `min` | `number` |  |  |  |
| `max` | `number` |  |  |  |
| `step` | `number` |  |  |  |
| `precision` | `number` |  |  |  |
| `controls` | `boolean` |  |  |  |
| `controlsMode` | `NumericInputControlsMode` |  |  |  |
| `formatter` | `((value: string) => string)` |  |  |  |
| `parser` | `((displayValue: string) => string)` |  |  |  |
| `prefix` | `string` |  |  |  |
| `suffix` | `string` |  |  |  |
| `stringMode` | `boolean` |  |  |  |
| `stringValue` | `string \| null` |  | $bindable | `null` |
| `onstringchange` | `((value: string \| null) => void)` |  |  |  |
| `id` | `string` |  |  |  |
| `name` | `string` |  |  |  |
| `placeholder` | `string` |  |  |  |
| `size` | `'mini' \| 'small' \| 'default' \| 'large'` |  |  |  |
| `readonly` | `boolean` |  |  |  |
| `variant` | `ControlVariant` |  |  |  |
| `disabled` | `boolean` |  |  |  |
| `required` | `boolean` |  |  |  |
| `invalid` | `boolean` |  |  |  |
| `describedby` | `string` |  |  |  |
| `class` | `string` |  |  |  |
| `onchange` | `((value: number \| null) => void)` |  |  |  |

### NumericInput

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/NumericInput.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `value` | `number \| null` |  | $bindable | `null` |
| `mode` | `NumericInputMode` |  |  | `'number'` |
| `currency` | `string` |  |  |  |
| `scale` | `'100' \| '1'` |  |  | `'100'` |
| `locale` | `NumericInputLocale` |  |  |  |
| `min` | `number` |  |  |  |
| `max` | `number` |  |  |  |
| `step` | `number` |  |  |  |
| `precision` | `number` |  |  |  |
| `controls` | `boolean` |  |  | `false` |
| `controlsMode` | `NumericInputControlsMode` |  |  | `'embed'` |
| `formatter` | `((value: string) => string)` |  |  |  |
| `parser` | `((displayValue: string) => string)` |  |  |  |
| `prefix` | `string` |  |  |  |
| `suffix` | `string` |  |  |  |
| `stringMode` | `boolean` |  |  | `false` |
| `stringValue` | `string \| null` |  | $bindable | `null` |
| `onstringchange` | `((value: string \| null) => void)` |  |  |  |
| `id` | `string` |  |  |  |
| `name` | `string` |  |  |  |
| `placeholder` | `string` |  |  |  |
| `size` | `'mini' \| 'small' \| 'default' \| 'large'` |  |  |  |
| `readonly` | `boolean` |  |  | `false` |
| `variant` | `ControlVariant` |  |  |  |
| `disabled` | `boolean` |  |  |  |
| `required` | `boolean` |  |  | `false` |
| `invalid` | `boolean` |  |  | `false` |
| `describedby` | `string` |  |  |  |
| `class` | `string` |  |  | `''` |
| `onchange` | `((value: number \| null) => void)` |  |  |  |

### OfflineBanner

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/OfflineSyncBanner.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `isOnline` | `boolean` |  | $bindable | `true` |
| `pendingMutations` | `PendingMutation[]` |  | $bindable | `[]` |
| `autoSync` | `boolean` |  |  | `true` |
| `onsync` | `(mutations: PendingMutation[]) => void \| Promise<void>` |  |  |  |
| `onretry` | `(mutationId: string) => void` |  |  |  |
| `class` | `string` |  |  | `''` |

### OfflineSyncBanner

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/OfflineSyncBanner.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `isOnline` | `boolean` |  | $bindable | `true` |
| `pendingMutations` | `PendingMutation[]` |  | $bindable | `[]` |
| `autoSync` | `boolean` |  |  | `true` |
| `onsync` | `(mutations: PendingMutation[]) => void \| Promise<void>` |  |  |  |
| `onretry` | `(mutationId: string) => void` |  |  |  |
| `class` | `string` |  |  | `''` |

### OrganizationGraph

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/OrganizationGraph.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `data` | `OrgNode \| null` |  |  | `null` |
| `direction` | `'vertical' \| 'horizontal'` |  |  | `'vertical'` |
| `collapsible` | `boolean` |  |  | `true` |
| `height` | `number` |  |  | `300` |
| `showTooltip` | `boolean` |  |  | `true` |
| `showExport` | `boolean` |  |  | `false` |
| `exportFilename` | `string` |  |  | `'organization-graph'` |
| `loading` | `boolean` |  |  | `false` |
| `error` | `string \| boolean \| Error \| null` |  |  | `null` |
| `emptyText` | `string` |  |  |  |
| `locale` | `string` |  |  |  |
| `onSelect` | `(node: OrgNode) => void` |  |  |  |
| `class` | `string` |  |  | `''` |

### OtpInput

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/OtpInput.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `length` | `number` |  |  | `6` |
| `value` | `string \| string[]` |  | $bindable |  |
| `defaultValue` | `string \| string[]` |  |  | `''` |
| `type` | `'number' \| 'text' \| 'alphanumeric'` |  |  | `'alphanumeric'` |
| `mask` | `boolean \| string` |  |  | `false` |
| `disabled` | `boolean` |  |  | `false` |
| `readonly` | `boolean` |  |  | `false` |
| `error` | `boolean` |  |  | `false` |
| `status` | `'error' \| 'warning' \| 'normal'` |  |  | `'normal'` |
| `variant` | `'outlined' \| 'filled' \| 'borderless' \| 'underlined'` |  |  | `'outlined'` |
| `autoFocus` | `boolean` |  |  | `false` |
| `size` | `'mini' \| 'small' \| 'default' \| 'large' \| 'sm' \| 'md' \| 'lg'` |  |  | `'md'` |
| `separator` | `string \| ((index: number) => string)` |  |  |  |
| `formatter` | `(char: string) => string` |  |  |  |
| `class` | `string` |  |  | `''` |
| `aria-label` | `string` |  |  |  |
| `onchange` | `(value: string) => void` |  |  |  |
| `oncomplete` | `(value: string) => void` |  |  |  |
| `onFinish` | `(value: string) => void` |  |  |  |
| `'aria-label'` | `unknown` |  |  | `'OTP verification code input'` |

### Overflow

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Overflow.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `items` | `T[]` | yes |  |  |
| `max` | `number` |  |  | `3` |
| `moreLabel` | `string` |  |  | `'More'` |
| `children` | `Snippet<[T, number]>` | yes |  |  |
| `class` | `string` |  |  |  |

### OverflowList

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/OverflowList.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `items` | `readonly T[]` | yes |  |  |
| `maxVisible` | `number` |  |  |  |
| `collapseFrom` | `'end' \| 'start'` |  |  | `'end'` |
| `item` | `Snippet<[T, number]>` | yes |  |  |
| `overflow` | `Snippet<[T[]]>` |  |  |  |
| `overflowLabel` | `string` |  |  |  |
| `class` | `string` |  |  | `''` |

### PageContainer

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/PageContainer.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `title` | `string \| Snippet` |  |  |  |
| `subTitle` | `string \| Snippet` |  |  |  |
| `breadcrumbs` | `PageContainerBreadcrumb[]` |  |  |  |
| `breadcrumb` | `PageContainerBreadcrumb[]` |  |  |  |
| `backIcon` | `boolean` |  |  | `false` |
| `onback` | `() => void` |  |  |  |
| `onBack` | `() => void` |  |  |  |
| `tags` | `PageContainerTag[]` |  |  |  |
| `tabs` | `PageContainerTab[]` |  |  |  |
| `tabList` | `PageContainerTab[]` |  |  |  |
| `activeTab` | `string` |  | $bindable |  |
| `tabActiveKey` | `string` |  | $bindable |  |
| `defaultActiveTab` | `string` |  |  |  |
| `defaultTabActiveKey` | `string` |  |  |  |
| `ontabchange` | `(key: string) => void` |  |  |  |
| `onTabChange` | `(key: string) => void` |  |  |  |
| `ghost` | `boolean` |  |  | `false` |
| `contentWidth` | `'fluid' \| 'fixed'` |  |  | `'fluid'` |
| `fixedHeader` | `boolean` |  |  | `false` |
| `stickyHeader` | `boolean` |  |  | `false` |
| `content` | `string \| Snippet` |  |  |  |
| `children` | `Snippet` |  |  |  |
| `header` | `Snippet` |  |  |  |
| `extra` | `Snippet` |  |  |  |
| `footer` | `Snippet` |  |  |  |
| `stickyFooter` | `boolean` |  |  | `false` |
| `loading` | `boolean` |  |  | `false` |
| `loadingType` | `'list' \| 'result' \| 'descriptions' \| 'table' \| 'form' \| 'cards'` |  |  | `'table'` |
| `tabBarExtraContent` | `Snippet` |  |  |  |
| `watermark` | `boolean \| { content?: string \| string[]; opacity?: number; gap?: [number, number] }` |  |  | `false` |
| `affixProps` | `{ offsetTop?: number }` |  |  |  |
| `waterMarkProps` | `{ content?: string \| string[]; opacity?: number; gap?: [number, number] }` |  |  |  |
| `tabProps` | `{ size?: 'sm' \| 'md' }` |  |  |  |
| `class` | `string` |  |  | `''` |

### PageHeader

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/PageHeader.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `title` | `string \| Snippet` | yes |  |  |
| `description` | `string \| Snippet` |  |  |  |
| `subTitle` | `string \| Snippet` |  |  |  |
| `actions` | `Snippet` |  |  |  |
| `extra` | `Snippet` |  |  |  |
| `tags` | `Snippet` |  |  |  |
| `back` | `Snippet` |  |  |  |
| `backIcon` | `Snippet \| boolean` |  |  |  |
| `breadcrumb` | `Snippet` |  |  |  |
| `footer` | `Snippet` |  |  |  |
| `onBack` | `() => void` |  |  |  |
| `backLabel` | `string` |  |  |  |
| `showBreadcrumbs` | `boolean` |  |  | `true` |
| `headerStyle` | `string` |  |  |  |
| `class` | `string` |  |  | `''` |

### PagePattern

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/PagePattern.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `kind` | `PagePatternKind` | yes |  |  |
| `title` | `string` | yes |  |  |
| `description` | `string` |  |  |  |
| `eyebrow` | `string` |  |  |  |
| `actions` | `Snippet` |  |  |  |
| `toolbar` | `Snippet` |  |  |  |
| `metrics` | `Snippet` |  |  |  |
| `secondary` | `Snippet` |  |  |  |
| `children` | `Snippet` | yes |  |  |
| `footer` | `Snippet` |  |  |  |
| `width` | `'narrow' \| 'default' \| 'wide'` |  |  |  |
| `density` | `'compact' \| 'comfortable'` |  |  | `'comfortable'` |
| `pageId` | `string` |  |  |  |
| `state` | `PagePatternState` |  |  | `'ready'` |
| `stateTitle` | `string` |  |  |  |
| `stateDescription` | `string` |  |  |  |
| `retry` | `() => void` |  |  |  |
| `stateAction` | `Snippet` |  |  |  |
| `class` | `string` |  |  | `''` |

### PageSection

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/PageSection.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `title` | `string` | yes |  |  |
| `description` | `string` |  |  |  |
| `actions` | `Snippet` |  |  |  |
| `children` | `unknown` |  |  |  |

### PageSkeleton

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/PageSkeleton.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `type` | `'list' \| 'show' \| 'form'` |  |  | `'list'` |
| `rows` | `number` |  |  | `5` |
| `ariaLabel` | `string` |  |  | `'Loading page'` |
| `class` | `string` |  |  | `''` |

### PageToolbar

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/PageToolbar.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `leading` | `Snippet` |  |  |  |
| `trailing` | `Snippet` |  |  |  |
| `children` | `Snippet` |  |  |  |
| `class` | `string` |  |  | `''` |

### Paragraph

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/TypographyText.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `text` | `string` |  | $bindable | `''` |
| `type` | `TypographyType` |  |  | `'default'` |
| `strong` | `boolean` |  |  | `false` |
| `bold` | `boolean` |  |  | `false` |
| `disabled` | `boolean` |  |  | `false` |
| `italic` | `boolean` |  |  | `false` |
| `underline` | `boolean` |  |  | `false` |
| `delete` | `boolean` |  |  | `false` |
| `mark` | `boolean` |  |  | `false` |
| `code` | `boolean` |  |  | `false` |
| `keyboard` | `boolean` |  |  | `false` |
| `blockquote` | `boolean` |  |  | `false` |
| `spacing` | `'default' \| 'close'` |  |  | `'default'` |
| `copyable` | `boolean \| TypographyCopyableConfig` |  |  | `false` |
| `copyLabel` | `string` |  |  |  |
| `copyDescription` | `string` |  |  |  |
| `ellipsis` | `boolean \| TypographyEllipsisConfig` |  |  | `false` |
| `editable` | `boolean \| TypographyEditableConfig` |  |  | `false` |
| `editing` | `boolean` |  | $bindable | `false` |
| `multiline` | `boolean` |  |  | `false` |
| `editLabel` | `string` |  |  |  |
| `saveLabel` | `string` |  |  |  |
| `cancelLabel` | `string` |  |  |  |
| `class` | `string` |  |  | `''` |
| `children` | `Snippet` |  |  |  |
| `onchange` | `((text: string) => void)` |  |  |  |
| `oncopied` | `((text: string) => void)` |  |  |  |

### ParallelChart

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/ParallelChart.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `data` | `ParallelDatum[]` |  |  | `[]` |
| `dimensions` | `ParallelDimension[]` |  |  |  |
| `height` | `number` |  |  | `260` |
| `smooth` | `boolean` |  |  | `false` |
| `showLegend` | `boolean` |  |  | `true` |
| `showTooltip` | `boolean` |  |  | `true` |
| `showExport` | `boolean` |  |  | `false` |
| `exportFilename` | `string` |  |  | `'parallel-chart'` |
| `loading` | `boolean` |  |  | `false` |
| `error` | `string \| boolean \| Error \| null` |  |  | `null` |
| `emptyText` | `string` |  |  |  |
| `locale` | `string` |  |  |  |
| `onSelect` | `(datum: ParallelDatum, index: number) => void` |  |  |  |
| `class` | `string` |  |  | `''` |

### PasswordInput

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/PasswordInput.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `id` | `string` | yes |  |  |
| `name` | `string` |  |  |  |
| `label` | `string` |  |  | `'Password'` |
| `value` | `string` |  | $bindable | `untrack(() => defaultValue)` |
| `defaultValue` | `string` |  |  | `''` |
| `placeholder` | `string` |  |  | `'••••••••'` |
| `autocomplete` | `FullAutoFill` |  |  | `'current-password'` |
| `showStrength` | `boolean` |  |  | `false` |
| `disabled` | `boolean` |  |  | `false` |
| `showLabel` | `boolean` |  |  | `true` |
| `visibilityToggle` | `boolean` |  |  | `true` |
| `visibility` | `boolean` |  | $bindable |  |
| `defaultVisibility` | `boolean` |  |  | `false` |
| `size` | `'mini' \| 'small' \| 'default' \| 'large'` |  |  | `'default'` |
| `status` | `'error' \| 'warning' \| 'normal'` |  |  | `'normal'` |
| `class` | `string` |  |  | `''` |
| `ariaInvalid` | `'true' \| 'false'` |  |  |  |
| `ariaDescribedby` | `string` |  |  |  |
| `onvisibilitychange` | `(visible: boolean) => void` |  |  |  |
| `onchange` | `(value: string) => void` |  |  |  |

### PercentField

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/fields/PercentField.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `value` | `number \| string \| null` |  |  |  |
| `precision` | `number` |  |  | `1` |
| `scale` | `'100' \| '1'` |  |  | `'100'` |
| `showProgress` | `boolean` |  |  | `false` |
| `tone` | `PercentTone` |  |  | `'neutral'` |
| `nullLabel` | `string` |  |  | `'—'` |
| `class` | `string` |  |  | `''` |

### PercentInput

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/PercentInput.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `value` | `number \| null` |  | $bindable | `null` |
| `locale` | `NumericInputLocale` |  |  |  |
| `scale` | `'100' \| '1'` |  |  |  |
| `min` | `number` |  |  |  |
| `max` | `number` |  |  |  |
| `step` | `number` |  |  |  |
| `precision` | `number` |  |  |  |
| `id` | `string` |  |  |  |
| `name` | `string` |  |  |  |
| `placeholder` | `string` |  |  |  |
| `disabled` | `boolean` |  |  |  |
| `required` | `boolean` |  |  |  |
| `invalid` | `boolean` |  |  |  |
| `describedby` | `string` |  |  |  |
| `class` | `string` |  |  |  |
| `onchange` | `((value: number \| null) => void)` |  |  |  |

### PermissionMatrix

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/PermissionMatrix.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `roles` | `RoleInfo[]` |  |  | `[]` |
| `resources` | `ResourceInfo[]` |  |  | `[]` |
| `actions` | `ActionInfo[]` |  |  | `[]` |
| `isGranted` | `(role: string, resource: string, action: string) => boolean` | yes |  |  |
| `selectedRole` | `string` |  | $bindable | `''` |
| `loading` | `boolean` |  |  | `false` |
| `message` | `string` |  |  | `''` |
| `messageType` | `'success' \| 'error' \| 'warning'` |  |  | `'success'` |
| `conflictCount` | `number` |  |  | `0` |
| `sidebarExtra` | `Snippet` |  |  |  |
| `headerExtra` | `Snippet` |  |  |  |
| `tableContent` | `Snippet` |  |  |  |
| `onToggle` | `(role: string, resource: string, action: string, grant: boolean) => void` | yes |  |  |

### PhoneField

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/fields/PhoneField.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `value` | `string \| number \| null` |  |  |  |
| `href` | `string` |  |  |  |
| `showIcon` | `boolean` |  |  | `true` |
| `clickable` | `boolean` |  |  | `true` |
| `copyable` | `boolean` |  |  | `false` |
| `nullLabel` | `string` |  |  | `'—'` |
| `oncopy` | `(value: string) => void` |  |  |  |
| `class` | `string` |  |  | `''` |

### PhoneInput

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/PhoneInput.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `country` | `string` |  | $bindable | `'CN'` |
| `nationalNumber` | `string` |  | $bindable | `''` |
| `countries` | `readonly PhoneDialCode[]` |  |  | `PHONE_DIAL_CODES` |
| `id` | `string` |  |  |  |
| `name` | `string` |  |  |  |
| `placeholder` | `string` |  |  | `'Phone number'` |
| `disabled` | `boolean` |  |  | `false` |
| `readonly` | `boolean` |  |  | `false` |
| `required` | `boolean` |  |  | `false` |
| `invalid` | `boolean` |  |  | `false` |
| `describedby` | `string` |  |  |  |
| `ariaLabel` | `string` |  |  | `'Phone number'` |
| `class` | `string` |  |  | `''` |
| `onchange` | `(payload: { country: string; nationalNumber: string; e164: string }) => void` |  |  |  |

### PieChart

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/PieChart.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `data` | `Slice[]` |  |  | `[]` |
| `size` | `number` |  |  | `200` |
| `donut` | `number` |  |  | `0.6` |
| `showTooltip` | `boolean` |  |  | `true` |
| `showLegend` | `boolean` |  |  | `true` |
| `showExport` | `boolean` |  |  | `false` |
| `exportFilename` | `string` |  |  | `'pie-chart'` |
| `loading` | `boolean` |  |  | `false` |
| `error` | `string \| boolean \| Error \| null` |  |  | `null` |
| `emptyText` | `string` |  |  |  |
| `locale` | `string` |  |  |  |
| `onSelect` | `((slice: Slice, index: number) => void)` |  |  |  |
| `componentName` | `string` |  |  | `'PieChart'` |
| `class` | `string` |  |  | `''` |

### PivotExportButton

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/PivotExportButton.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `query` | `PivotQuery` | yes |  |  |
| `scopeKey` | `string` | yes |  |  |
| `taskName` | `string` | yes |  |  |
| `taskProvider` | `TaskProvider` |  |  |  |
| `idempotencyKey` | `string` |  |  |  |
| `initialTaskId` | `string` |  |  |  |
| `format` | `ExportFormat` |  |  | `'csv'` |
| `disabled` | `boolean` |  |  | `false` |
| `onTaskSubmitted` | `(id: string) => void \| Promise<void>` |  |  |  |

### Popconfirm

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Popconfirm.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `title` | `string \| Snippet` | yes |  |  |
| `content` | `string \| Snippet` |  |  |  |
| `okText` | `string` |  |  |  |
| `cancelText` | `string` |  |  |  |
| `okType` | `"primary" \| "danger"` |  |  | `"primary"` |
| `risk` | `"light" \| "irreversible"` |  |  | `"light"` |
| `placement` | `PopconfirmPlacement` |  |  | `"top"` |
| `icon` | `Snippet` |  |  |  |
| `okLoading` | `boolean` |  |  | `false` |
| `disabled` | `boolean` |  |  | `false` |
| `locale` | `string` |  |  |  |
| `popupVisible` | `boolean` |  |  |  |
| `visible` | `boolean` |  |  |  |
| `defaultPopupVisible` | `boolean` |  |  | `false` |
| `defaultVisible` | `boolean` |  |  |  |
| `okButtonProps` | `Record<string, unknown>` |  |  |  |
| `cancelButtonProps` | `Record<string, unknown>` |  |  |  |
| `onVisibleChange` | `(visible: boolean) => void` |  |  |  |
| `onConfirm` | `((() => Promise<unknown>) \| (() => void))` |  |  |  |
| `onOk` | `(() => Promise<unknown>) \| (() => void)` |  |  |  |
| `onCancel` | `() => void` |  |  |  |
| `children` | `unknown` |  |  |  |

### PresenceAvatarGroup

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/PresenceAvatarGroup.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `users` | `PresenceUser[]` |  |  | `[]` |
| `maxVisible` | `number` |  |  |  |
| `maxCount` | `number` |  |  |  |
| `maxPopoverTrigger` | `'hover' \| 'click'` |  |  | `'hover'` |
| `shape` | `'circle' \| 'square'` |  |  | `'circle'` |
| `label` | `string` |  |  |  |
| `size` | `'sm' \| 'md' \| 'lg' \| 'mini' \| 'small' \| 'default' \| 'large'` |  |  | `'md'` |
| `showStatusDot` | `boolean` |  |  | `true` |
| `class` | `string` |  |  | `''` |
| `onuserclick` | `((user: PresenceUser) => void)` |  |  |  |
| `children` | `Snippet` |  |  |  |

### PresenceAvatars

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/PresenceAvatarGroup.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `users` | `PresenceUser[]` |  |  | `[]` |
| `maxVisible` | `number` |  |  |  |
| `maxCount` | `number` |  |  |  |
| `maxPopoverTrigger` | `'hover' \| 'click'` |  |  | `'hover'` |
| `shape` | `'circle' \| 'square'` |  |  | `'circle'` |
| `label` | `string` |  |  |  |
| `size` | `'sm' \| 'md' \| 'lg' \| 'mini' \| 'small' \| 'default' \| 'large'` |  |  | `'md'` |
| `showStatusDot` | `boolean` |  |  | `true` |
| `class` | `string` |  |  | `''` |
| `onuserclick` | `((user: PresenceUser) => void)` |  |  |  |
| `children` | `Snippet` |  |  |  |

### ProCard

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ProCard.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `title` | `string \| Snippet` |  |  |  |
| `subTitle` | `string \| Snippet` |  |  |  |
| `tooltip` | `string` |  |  |  |
| `extra` | `Snippet` |  |  |  |
| `actions` | `Snippet` |  |  |  |
| `cover` | `Snippet` |  |  |  |
| `headerStyle` | `string` |  |  |  |
| `bodyStyle` | `string` |  |  |  |
| `bordered` | `boolean` |  |  | `true` |
| `headerBordered` | `boolean` |  |  | `false` |
| `hoverable` | `boolean` |  |  | `false` |
| `ghost` | `boolean` |  |  | `false` |
| `collapsible` | `boolean` |  |  | `false` |
| `collapsed` | `boolean` |  |  |  |
| `defaultCollapsed` | `boolean` |  |  | `false` |
| `oncollapse` | `(collapsed: boolean) => void` |  |  |  |
| `split` | `'vertical' \| 'horizontal'` |  |  |  |
| `tabs` | `ProCardTab[] \| ProCardTabsConfig` |  |  |  |
| `tabsType` | `'line' \| 'card'` |  |  | `'card'` |
| `tabPosition` | `'top' \| 'bottom'` |  |  | `'top'` |
| `activeTabKey` | `string` |  | $bindable |  |
| `ontabchange` | `(key: string) => void` |  |  |  |
| `wrap` | `boolean` |  |  | `false` |
| `size` | `'default' \| 'small'` |  |  | `'default'` |
| `type` | `'default' \| 'inner'` |  |  | `'default'` |
| `loading` | `boolean` |  |  | `false` |
| `colSpan` | `number \| string \| ProCardColSpanBreakpoints` |  |  |  |
| `gutter` | `number \| [number, number]` |  |  |  |
| `direction` | `'row' \| 'column'` |  |  | `'column'` |
| `layout` | `'default' \| 'center'` |  |  | `'default'` |
| `checked` | `boolean` |  |  |  |
| `oncheckedchange` | `(checked: boolean) => void` |  |  |  |
| `headerClass` | `string` |  |  | `''` |
| `bodyClass` | `string` |  |  | `''` |
| `class` | `string` |  |  | `''` |
| `style` | `string` |  |  |  |
| `children` | `Snippet` |  |  |  |

### ProCardDivider

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ProCardDivider.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `type` | `'horizontal' \| 'vertical'` |  |  | `'horizontal'` |
| `class` | `string` |  |  | `''` |

### ProCardGroup

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ProCardGroup.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `title` | `string \| Snippet` |  |  |  |
| `extra` | `Snippet` |  |  |  |
| `gutter` | `number \| [number, number]` |  |  | `16` |
| `direction` | `'row' \| 'column'` |  |  | `'row'` |
| `split` | `'vertical' \| 'horizontal'` |  |  |  |
| `ghost` | `boolean` |  |  | `false` |
| `bordered` | `boolean` |  |  | `true` |
| `class` | `string` |  |  | `''` |
| `children` | `Snippet` |  |  |  |

### ProCardTabPane

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ProCardTabPane.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `tab` | `string` |  |  |  |
| `key` | `string` |  |  |  |
| `tabKey` | `string` |  |  |  |
| `active` | `boolean` |  |  |  |
| `disabled` | `boolean` |  |  | `false` |
| `class` | `string` |  |  | `''` |
| `children` | `unknown` |  |  |  |

### ProDescriptionDictValue

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ProDescriptionDictValue.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `dict` | `string` | yes |  |  |
| `value` | `unknown` | yes |  |  |
| `displayMode` | `'tag' \| 'badge' \| 'text'` |  |  | `'tag'` |
| `fallback` | `string` |  |  | `'-'` |
| `ellipsis` | `boolean` |  |  | `false` |

### ProDescriptions

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ProDescriptions.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `title` | `string \| Snippet` |  |  |  |
| `resource` | `string` |  |  |  |
| `id` | `string \| number` |  |  |  |
| `request` | `(params?: Record<string, unknown>) => Promise<{ data?: Record<string, unknown>; items?: ProDescriptionItem[...` |  |  |  |
| `params` | `Record<string, unknown>` |  |  |  |
| `actionRef` | `(actions: { reload: () => Promise<void> }) => void` |  |  |  |
| `emptyText` | `string` |  |  |  |
| `bordered` | `boolean` |  |  | `true` |
| `columns` | `1 \| 2 \| 3 \| 4 \| ProDescriptionsBreakpoints \| ProDescriptionItem[]` |  |  |  |
| `column` | `1 \| 2 \| 3 \| 4 \| ProDescriptionsBreakpoints` |  |  |  |
| `size` | `'mini' \| 'small' \| 'default' \| 'large'` |  |  | `'default'` |
| `layout` | `'horizontal' \| 'vertical'` |  |  | `'horizontal'` |
| `items` | `ProDescriptionItem[]` |  | $bindable |  |
| `data` | `ProDescriptionItem[]` |  |  |  |
| `record` | `Record<string, unknown>` |  |  |  |
| `dataSource` | `Record<string, unknown>` |  |  |  |
| `colon` | `boolean` |  |  | `false` |
| `editable` | `boolean` |  |  | `false` |
| `validateEdit` | `((key: string, value: unknown) => string \| Promise<string>)` |  |  |  |
| `onedit` | `(key: string, value: unknown) => void \| Promise<void>` |  |  |  |
| `extra` | `Snippet` |  |  |  |
| `children` | `Snippet` |  |  |  |
| `class` | `string` |  |  | `''` |

### ProField

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ProField.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `mode` | `'read' \| 'edit'` |  |  | `'read'` |
| `valueType` | `string` |  |  | `'text'` |
| `valueEnum` | `ValueEnumMap` |  |  |  |
| `options` | `readonly RemoteFieldOption[]` |  |  |  |
| `text` | `unknown` |  |  |  |
| `value` | `unknown` |  | $bindable |  |
| `fieldProps` | `Record<string, unknown>` |  |  |  |
| `formItemProps` | `Record<string, unknown>` |  |  |  |
| `request` | `RemoteOptionsRequest` |  |  |  |
| `params` | `Record<string, unknown>` |  |  |  |
| `dependencies` | `readonly string[]` |  |  |  |
| `debounceTime` | `number` |  |  | `0` |
| `emptyText` | `string` |  |  | `'—'` |
| `readonly` | `boolean` |  |  | `false` |
| `disabled` | `boolean` |  |  | `false` |
| `invalid` | `boolean` |  |  | `false` |
| `id` | `string` |  |  |  |
| `name` | `string` |  |  |  |
| `label` | `string` |  |  |  |
| `render` | `Snippet<[{ text: unknown; mode: 'read' \| 'edit'; props: Record<string, unknown> }]>` |  |  |  |
| `renderFormItem` | `Snippet<[{ text: unknown; mode: 'read' \| 'edit'; value: unknown; onchange: (next: unknown) => void; props: ...` |  |  |  |
| `onchange` | `((val: unknown) => void)` |  |  |  |
| `class` | `string` |  |  | `''` |

### ProfileCard

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/profile/ProfileCard.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `variant` | `'default' \| 'company' \| 'gamer'` |  |  | `'default'` |
| `name` | `string` | yes |  |  |
| `tagline` | `string` |  |  | `''` |
| `avatar` | `string` |  |  |  |
| `coverImage` | `string` |  |  |  |
| `location` | `string` |  |  |  |
| `website` | `string` |  |  |  |
| `joinedDate` | `string` |  |  |  |
| `stats` | `ProfileStats[]` |  |  | `[]` |
| `tags` | `string[]` |  |  | `[]` |
| `followers` | `number` |  |  | `0` |
| `following` | `number` |  |  | `0` |
| `industry` | `string` |  |  |  |
| `employees` | `number` |  |  |  |
| `founded` | `string` |  |  |  |
| `gamerTag` | `string` |  |  |  |
| `level` | `number` |  |  |  |
| `rank` | `string` |  |  |  |

### ProfilePage

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ProfilePage.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `headingLevel` | `'h1' \| 'h2'` |  |  | `'h1'` |

### ProfileTemplate

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/templates/ProfileTemplate.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `title` | `string` | yes |  |  |
| `description` | `string` |  |  |  |
| `actions` | `Snippet` |  |  |  |
| `profile` | `Snippet` | yes |  |  |
| `activity` | `Snippet` |  |  |  |
| `projects` | `Snippet` |  |  |  |
| `pageId` | `string` |  |  | `'profile'` |
| `width` | `'narrow' \| 'default' \| 'wide'` |  |  | `'wide'` |

### ProfileVariantSections

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/profile/ProfileVariantSections.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `variant` | `ProfileVariant` |  |  | `'default'` |

### ProForm

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/pro-form/ProForm.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `initialValues` | `Record<string, unknown>` |  |  | `{}` |
| `values` | `Record<string, unknown>` |  | $bindable | `{}` |
| `request` | `(() => Promise<Record<string, unknown>>)` |  |  |  |
| `readonly` | `boolean` |  |  | `false` |
| `disabled` | `boolean` |  |  | `false` |
| `size` | `'mini' \| 'small' \| 'default' \| 'large'` |  |  | `'default'` |
| `layout` | `'vertical' \| 'horizontal' \| 'inline'` |  |  | `'vertical'` |
| `grid` | `boolean` |  |  | `false` |
| `rowProps` | `ProFormRowProps` |  |  |  |
| `colProps` | `ProFormColProps` |  |  |  |
| `omitNil` | `boolean` |  |  | `true` |
| `syncToUrl` | `boolean` |  |  | `false` |
| `syncToInitialValues` | `boolean` |  |  | `false` |
| `validateTrigger` | `'change' \| 'blur' \| 'submit' \| ReadonlyArray<'change' \| 'blur' \| 'submit'>` |  |  | `['change', 'blur', 'submit']` |
| `submitter` | `ProFormSubmitterConfig \| false` |  |  |  |
| `formRef` | `((form: ProFormInstance) => void)` |  |  |  |
| `onFinish` | `\| ((values: Record<string, unknown>) => boolean \| Promise<boolean>) \| ((values: Record<string, unknown>) =>...` |  |  |  |
| `onFinishFailed` | `((errorInfo: ProFormFinishFailedInfo) => void)` |  |  |  |
| `onsubmit` | `\| ((values: Record<string, unknown>) => boolean \| Promise<boolean>) \| ((values: Record<string, unknown>) =>...` |  |  |  |
| `onValuesChange` | `((changed: Record<string, unknown>, allValues: Record<string, unknown>) => void)` |  |  |  |
| `onReset` | `(() => void)` |  |  |  |
| `class` | `string` |  |  | `''` |
| `children` | `Snippet` |  |  |  |

### ProFormCaptcha

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ProFormCaptcha.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `value` | `string` |  | $bindable | `''` |
| `phoneName` | `string` |  |  |  |
| `countDown` | `number` |  |  | `60` |
| `onGetCaptcha` | `((phone?: string) => Promise<void> \| void)` |  |  |  |
| `captchaTextRender` | `((timing: boolean, count: number) => string)` |  |  |  |
| `size` | `'mini' \| 'small' \| 'default' \| 'large'` |  |  |  |
| `disabled` | `boolean` |  |  |  |
| `readonly` | `boolean` |  |  |  |
| `required` | `boolean` |  |  | `false` |
| `rules` | `readonly FormRule[]` |  |  | `[]` |
| `label` | `string` |  |  |  |
| `placeholder` | `string` |  |  | `'Enter verification code'` |
| `name` | `string` |  |  |  |
| `id` | `string` |  |  |  |
| `class` | `string` |  |  | `''` |
| `onchange` | `((value: string) => void)` |  |  |  |

### ProFormCascader

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/pro-form/ProFormCascader.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `name` | `string` |  |  |  |
| `label` | `string` |  |  |  |
| `tooltip` | `string` |  |  |  |
| `placeholder` | `string` |  |  |  |
| `value` | `CascaderValue` |  | $bindable | `undefined` |
| `options` | `CascaderOption[]` |  |  | `[]` |
| `multiple` | `boolean` |  |  | `false` |
| `changeOnSelect` | `boolean` |  |  | `false` |
| `showSearch` | `boolean` |  |  | `true` |
| `allowClear` | `boolean` |  |  | `true` |
| `required` | `boolean` |  |  |  |
| `rules` | `readonly FormRule[]` |  |  |  |
| `readonly` | `boolean` |  |  |  |
| `disabled` | `boolean` |  |  |  |
| `hidden` | `boolean` |  |  |  |
| `width` | `ProFormFieldWidth` |  |  |  |
| `colProps` | `ProFormColProps` |  |  |  |
| `onchange` | `((value: CascaderValue) => void)` |  |  |  |

### ProFormCheckbox

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/pro-form/ProFormCheckbox.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `name` | `string` |  |  |  |
| `label` | `string` |  |  |  |
| `tooltip` | `string` |  |  |  |
| `value` | `CheckboxValue` |  | $bindable | `[]` |
| `options` | `readonly CheckboxGroupOption<string \| number>[]` |  |  |  |
| `valueEnum` | `ValueEnumMap` |  |  |  |
| `dict` | `string` |  |  |  |
| `request` | `(() => Promise<readonly FieldOption[]>)` |  |  |  |
| `direction` | `'horizontal' \| 'vertical'` |  |  | `'horizontal'` |
| `showSelectAll` | `boolean` |  |  | `false` |
| `required` | `boolean` |  |  |  |
| `rules` | `readonly FormRule[]` |  |  |  |
| `readonly` | `boolean` |  |  |  |
| `disabled` | `boolean` |  |  |  |
| `hidden` | `boolean` |  |  |  |
| `width` | `ProFormFieldWidth` |  |  |  |
| `colProps` | `ProFormColProps` |  |  |  |
| `onchange` | `((value: CheckboxValue) => void)` |  |  |  |

### ProFormColorPicker

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/pro-form/ProFormColorPicker.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `name` | `string` |  |  |  |
| `label` | `string` |  |  |  |
| `tooltip` | `string` |  |  |  |
| `value` | `string` |  | $bindable | `DEFAULT_CUSTOM_BRAND_COLOR` |
| `showText` | `boolean` |  |  | `true` |
| `showAlpha` | `boolean` |  |  | `false` |
| `required` | `boolean` |  |  |  |
| `rules` | `readonly FormRule[]` |  |  |  |
| `readonly` | `boolean` |  |  |  |
| `disabled` | `boolean` |  |  |  |
| `hidden` | `boolean` |  |  |  |
| `width` | `ProFormFieldWidth` |  |  |  |
| `colProps` | `ProFormColProps` |  |  |  |
| `onchange` | `((value: string) => void)` |  |  |  |

### ProFormDatePicker

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/pro-form/ProFormDatePicker.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `name` | `string` |  |  |  |
| `label` | `string` |  |  |  |
| `tooltip` | `string` |  |  |  |
| `placeholder` | `string` |  |  |  |
| `value` | `string \| null` |  | $bindable | `null` |
| `picker` | `DatePickerMode` |  |  | `'date'` |
| `format` | `string` |  |  |  |
| `required` | `boolean` |  |  |  |
| `rules` | `readonly FormRule[]` |  |  |  |
| `readonly` | `boolean` |  |  |  |
| `disabled` | `boolean` |  |  |  |
| `hidden` | `boolean` |  |  |  |
| `width` | `ProFormFieldWidth` |  |  |  |
| `colProps` | `ProFormColProps` |  |  |  |
| `convertValue` | `ProFormValueHook` |  |  |  |
| `transform` | `ProFormValueHook` |  |  |  |
| `onchange` | `((value: string \| null) => void)` |  |  |  |

### ProFormDateRangePicker

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/pro-form/ProFormDateRangePicker.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `name` | `string` |  |  |  |
| `label` | `string` |  |  |  |
| `tooltip` | `string` |  |  |  |
| `value` | `DateRangeInputValue` |  | $bindable | `{ start: null, end: null }` |
| `required` | `boolean` |  |  |  |
| `rules` | `readonly FormRule[]` |  |  |  |
| `readonly` | `boolean` |  |  |  |
| `disabled` | `boolean` |  |  |  |
| `hidden` | `boolean` |  |  |  |
| `width` | `ProFormFieldWidth` |  |  |  |
| `colProps` | `ProFormColProps` |  |  |  |
| `convertValue` | `ProFormValueHook` |  |  |  |
| `transform` | `ProFormValueHook` |  |  |  |
| `onchange` | `((value: DateRangeInputValue) => void)` |  |  |  |

### ProFormDateTimePicker

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/pro-form/ProFormDateTimePicker.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `name` | `string` |  |  |  |
| `label` | `string` |  |  |  |
| `tooltip` | `string` |  |  |  |
| `placeholder` | `string` |  |  |  |
| `value` | `string \| null` |  | $bindable | `null` |
| `showSecond` | `boolean` |  |  | `false` |
| `required` | `boolean` |  |  |  |
| `rules` | `readonly FormRule[]` |  |  |  |
| `readonly` | `boolean` |  |  |  |
| `disabled` | `boolean` |  |  |  |
| `hidden` | `boolean` |  |  |  |
| `width` | `ProFormFieldWidth` |  |  |  |
| `colProps` | `ProFormColProps` |  |  |  |
| `onchange` | `((value: string \| null) => void)` |  |  |  |

### ProFormDateTimeRangePicker

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/pro-form/ProFormDateTimeRangePicker.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `name` | `string` |  |  |  |
| `label` | `string` |  |  |  |
| `tooltip` | `string` |  |  |  |
| `value` | `DateRangeInputValue` |  | $bindable | `{ start: null, end: null }` |
| `showTime` | `boolean` |  |  | `true` |
| `required` | `boolean` |  |  |  |
| `rules` | `readonly FormRule[]` |  |  |  |
| `readonly` | `boolean` |  |  |  |
| `disabled` | `boolean` |  |  |  |
| `hidden` | `boolean` |  |  |  |
| `width` | `ProFormFieldWidth` |  |  |  |
| `colProps` | `ProFormColProps` |  |  |  |
| `convertValue` | `ProFormValueHook` |  |  |  |
| `transform` | `ProFormValueHook` |  |  |  |
| `onchange` | `((value: DateRangeInputValue) => void)` |  |  |  |

### ProFormDependency

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/pro-form/ProFormDependency.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `name` | `string \| string[]` | yes |  |  |
| `values` | `Record<string, unknown>` |  |  |  |
| `clearOnChange` | `string[]` |  |  |  |
| `onClearFields` | `((keys: string[]) => void)` |  |  |  |
| `loadOptions` | `((watched: Record<string, unknown>, signal: AbortSignal) => Promise<unknown[]>)` |  |  |  |
| `debounce` | `number` |  |  |  |
| `onDependencyChange` | `((watched: Record<string, unknown>, previous: Record<string, unknown>) => void)` |  |  |  |
| `children` | `Snippet<[Record<string, unknown>, FormDependencyAsyncState]>` |  |  |  |

### ProFormDigit

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/pro-form/ProFormDigit.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `name` | `string` |  |  |  |
| `label` | `string` |  |  |  |
| `tooltip` | `string` |  |  |  |
| `placeholder` | `string` |  |  |  |
| `value` | `number \| null` |  | $bindable | `null` |
| `min` | `number` |  |  |  |
| `max` | `number` |  |  |  |
| `step` | `number` |  |  |  |
| `precision` | `number` |  |  |  |
| `required` | `boolean` |  |  |  |
| `rules` | `readonly FormRule[]` |  |  |  |
| `readonly` | `boolean` |  |  |  |
| `disabled` | `boolean` |  |  |  |
| `hidden` | `boolean` |  |  |  |
| `width` | `ProFormFieldWidth` |  |  |  |
| `colProps` | `ProFormColProps` |  |  |  |
| `convertValue` | `ProFormValueHook` |  |  |  |
| `transform` | `ProFormValueHook` |  |  |  |
| `onchange` | `((value: number \| null) => void)` |  |  |  |

### ProFormDigitRange

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/pro-form/ProFormDigitRange.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `name` | `string` |  |  |  |
| `label` | `string` |  |  |  |
| `tooltip` | `string` |  |  |  |
| `value` | `DigitRangeValue \| null` |  | $bindable | `[null, null]` |
| `min` | `number` |  |  |  |
| `max` | `number` |  |  |  |
| `step` | `number` |  |  |  |
| `required` | `boolean` |  |  |  |
| `rules` | `readonly FormRule[]` |  |  |  |
| `readonly` | `boolean` |  |  |  |
| `disabled` | `boolean` |  |  |  |
| `hidden` | `boolean` |  |  |  |
| `width` | `ProFormFieldWidth` |  |  |  |
| `colProps` | `ProFormColProps` |  |  |  |
| `onchange` | `((value: DigitRangeValue) => void)` |  |  |  |

### ProFormFieldSet

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ProFormFieldSet.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `label` | `string` |  |  |  |
| `type` | `'group' \| 'space'` |  |  | `'space'` |
| `direction` | `'horizontal' \| 'vertical'` |  |  | `'horizontal'` |
| `size` | `number \| 'small' \| 'middle' \| 'large'` |  |  |  |
| `disabled` | `boolean` |  |  |  |
| `readonly` | `boolean` |  |  |  |
| `wrap` | `boolean` |  |  | `true` |
| `name` | `string` |  |  |  |
| `value` | `unknown` |  | $bindable |  |
| `transform` | `(value: unknown) => unknown` |  |  |  |
| `onchange` | `(value: unknown) => void` |  |  |  |
| `class` | `string` |  |  | `''` |
| `children` | `Snippet<[unknown]>` |  |  |  |

### ProFormFieldShell

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/pro-form/ProFormFieldShell.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `name` | `string` |  |  |  |
| `label` | `string` |  |  |  |
| `tooltip` | `string` |  |  |  |
| `extra` | `string \| Snippet` |  |  |  |
| `help` | `string` |  |  |  |
| `required` | `boolean` |  |  | `false` |
| `rules` | `readonly FormRule[]` |  |  | `[]` |
| `readonly` | `boolean` |  |  |  |
| `disabled` | `boolean` |  |  |  |
| `hidden` | `boolean` |  |  | `false` |
| `width` | `ProFormFieldWidth` |  |  |  |
| `colProps` | `ProFormColProps` |  |  |  |
| `value` | `unknown` |  |  |  |
| `valueType` | `FieldDefinition['type']` |  |  |  |
| `convertValue` | `ProFormValueHook` |  |  |  |
| `transform` | `ProFormValueHook` |  |  |  |
| `options` | `readonly FieldOption[]` |  |  |  |
| `valueEnum` | `ValueEnumMap` |  |  |  |
| `dict` | `string` |  |  |  |
| `request` | `RemoteOptionsRequest` |  |  |  |
| `params` | `Record<string, unknown>` |  |  |  |
| `dependencies` | `readonly string[]` |  |  |  |
| `debounceTime` | `number` |  |  | `0` |
| `clearOnDependencyChange` | `boolean` |  |  |  |
| `fieldProps` | `Record<string, unknown>` |  |  |  |
| `class` | `string` |  |  | `''` |
| `children` | `Snippet<[{ controlId: string; disabled: boolean; readonly: boolean; invalid: boolean; resolvedOptions: read...` | yes |  |  |
| `renderReadonly` | `Snippet<[{ value: unknown; resolvedOptions: readonly FieldOption[] }]>` |  |  |  |

### ProFormGroup

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ProFormGroup.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `title` | `string` |  |  |  |
| `subTitle` | `string` |  |  |  |
| `grid` | `boolean` |  |  |  |
| `rowProps` | `ProFormRowProps` |  |  |  |
| `colProps` | `ProFormColProps` |  |  |  |
| `disabled` | `boolean` |  |  |  |
| `readonly` | `boolean` |  |  |  |
| `size` | `'mini' \| 'small' \| 'default' \| 'large'` |  |  |  |
| `collapsible` | `boolean` |  |  | `false` |
| `defaultCollapsed` | `boolean` |  |  | `false` |
| `extra` | `Snippet` |  |  |  |
| `children` | `Snippet` |  |  |  |
| `class` | `string` |  |  | `''` |

### ProFormList

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/pro-form/ProFormList.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `name` | `string` |  |  |  |
| `items` | `T[]` |  | $bindable | `undefined` |
| `value` | `T[]` |  | $bindable | `undefined` |
| `initialValue` | `T[]` |  |  |  |
| `label` | `string` |  |  |  |
| `description` | `string` |  |  |  |
| `rules` | `FormRule[]` |  |  | `[]` |
| `required` | `boolean` |  |  | `false` |
| `min` | `number` |  |  |  |
| `max` | `number` |  |  |  |
| `minItems` | `number` |  |  |  |
| `maxItems` | `number` |  |  |  |
| `defaultItem` | `T` |  |  |  |
| `createItem` | `(() => T)` |  |  |  |
| `disabled` | `boolean` |  |  | `false` |
| `readonly` | `boolean` |  |  | `false` |
| `draggable` | `boolean` |  |  | `false` |
| `variant` | `'card' \| 'inline'` |  |  | `'card'` |
| `emptyText` | `string` |  |  |  |
| `alwaysShowItemLabel` | `boolean` |  |  | `false` |
| `creatorButtonProps` | `{ creatorButtonText?: string; position?: 'top' \| 'bottom'; disabled?: boolean } \| false` |  |  |  |
| `copyIconProps` | `{ tooltipText?: string; disabled?: boolean } \| false` |  |  |  |
| `deleteIconProps` | `{ tooltipText?: string; disabled?: boolean } \| false` |  |  |  |
| `onAfterAdd` | `((item: T, items: T[]) => void)` |  |  |  |
| `onBeforeRemove` | `((index: number, item: T) => boolean \| Promise<boolean>)` |  |  |  |
| `itemRender` | `Snippet<[{ item: T; index: number; body: Snippet; action: Snippet }]>` |  |  |  |
| `itemContainerRender` | `Snippet<[{ item: T; index: number; content: Snippet }]>` |  |  |  |
| `actionRef` | `((actions: { add: (item?: T) => void; remove: (index: number) => void; move: (from: number, to: number) => ...` |  |  |  |
| `onchange` | `((items: T[]) => void)` |  |  |  |
| `children` | `Snippet<[{ item: T; index: number; remove: () => void; moveUp: () => void; moveDown: () => void; duplicate:...` |  |  |  |

### ProFormMoney

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/pro-form/ProFormMoney.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `name` | `string` |  |  |  |
| `label` | `string` |  |  |  |
| `tooltip` | `string` |  |  |  |
| `placeholder` | `string` |  |  |  |
| `value` | `number \| null` |  | $bindable | `null` |
| `currency` | `string` |  |  | `'USD'` |
| `minorUnits` | `boolean` |  |  | `false` |
| `min` | `number` |  |  |  |
| `max` | `number` |  |  |  |
| `precision` | `number` |  |  |  |
| `required` | `boolean` |  |  |  |
| `rules` | `readonly FormRule[]` |  |  |  |
| `readonly` | `boolean` |  |  |  |
| `disabled` | `boolean` |  |  |  |
| `hidden` | `boolean` |  |  |  |
| `width` | `ProFormFieldWidth` |  |  |  |
| `colProps` | `ProFormColProps` |  |  |  |
| `convertValue` | `ProFormValueHook` |  |  |  |
| `transform` | `ProFormValueHook` |  |  |  |
| `onchange` | `((value: number \| null) => void)` |  |  |  |

### ProFormPassword

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/pro-form/ProFormPassword.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `name` | `string` |  |  |  |
| `label` | `string` |  |  |  |
| `tooltip` | `string` |  |  |  |
| `placeholder` | `string` |  |  |  |
| `value` | `string` |  | $bindable | `''` |
| `required` | `boolean` |  |  |  |
| `rules` | `readonly FormRule[]` |  |  |  |
| `readonly` | `boolean` |  |  |  |
| `disabled` | `boolean` |  |  |  |
| `hidden` | `boolean` |  |  |  |
| `width` | `ProFormFieldWidth` |  |  |  |
| `colProps` | `ProFormColProps` |  |  |  |
| `showStrength` | `boolean` |  |  | `false` |
| `onchange` | `((value: string) => void)` |  |  |  |

### ProFormRadio

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/pro-form/ProFormRadio.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `name` | `string` |  |  |  |
| `label` | `string` |  |  |  |
| `tooltip` | `string` |  |  |  |
| `value` | `string \| null` |  | $bindable | `null` |
| `options` | `readonly RadioGroupOption<string>[]` |  |  |  |
| `valueEnum` | `ValueEnumMap` |  |  |  |
| `dict` | `string` |  |  |  |
| `request` | `(() => Promise<readonly FieldOption[]>)` |  |  |  |
| `radioType` | `'default' \| 'button' \| 'card'` |  |  | `'default'` |
| `direction` | `'horizontal' \| 'vertical'` |  |  | `'horizontal'` |
| `required` | `boolean` |  |  |  |
| `rules` | `readonly FormRule[]` |  |  |  |
| `readonly` | `boolean` |  |  |  |
| `disabled` | `boolean` |  |  |  |
| `hidden` | `boolean` |  |  |  |
| `width` | `ProFormFieldWidth` |  |  |  |
| `colProps` | `ProFormColProps` |  |  |  |
| `onchange` | `((value: string) => void)` |  |  |  |

### ProFormRate

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/pro-form/ProFormRate.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `name` | `string` |  |  |  |
| `label` | `string` |  |  |  |
| `tooltip` | `string` |  |  |  |
| `value` | `number` |  | $bindable | `0` |
| `count` | `number` |  |  | `5` |
| `allowHalf` | `boolean` |  |  | `false` |
| `required` | `boolean` |  |  |  |
| `rules` | `readonly FormRule[]` |  |  |  |
| `readonly` | `boolean` |  |  |  |
| `disabled` | `boolean` |  |  |  |
| `hidden` | `boolean` |  |  |  |
| `width` | `ProFormFieldWidth` |  |  |  |
| `colProps` | `ProFormColProps` |  |  |  |
| `onchange` | `((value: number) => void)` |  |  |  |

### ProFormSegmented

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/pro-form/ProFormSegmented.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `name` | `string` |  |  |  |
| `label` | `string` |  |  |  |
| `tooltip` | `string` |  |  |  |
| `value` | `string` |  | $bindable | `undefined` |
| `options` | `readonly SegmentedControlItem<string>[]` | yes |  |  |
| `block` | `boolean` |  |  | `false` |
| `required` | `boolean` |  |  |  |
| `rules` | `readonly FormRule[]` |  |  |  |
| `readonly` | `boolean` |  |  |  |
| `disabled` | `boolean` |  |  |  |
| `hidden` | `boolean` |  |  |  |
| `width` | `ProFormFieldWidth` |  |  |  |
| `colProps` | `ProFormColProps` |  |  |  |
| `onchange` | `((value: string) => void)` |  |  |  |

### ProFormSelect

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/pro-form/ProFormSelect.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `name` | `string` |  |  |  |
| `label` | `string` |  |  |  |
| `tooltip` | `string` |  |  |  |
| `placeholder` | `string` |  |  |  |
| `value` | `RichSelectValue` |  | $bindable | `undefined` |
| `options` | `readonly SelectOptionInput[]` |  |  |  |
| `valueEnum` | `ValueEnumMap` |  |  |  |
| `dict` | `string` |  |  |  |
| `request` | `RemoteOptionsRequest` |  |  |  |
| `params` | `Record<string, unknown>` |  |  |  |
| `dependencies` | `readonly string[]` |  |  |  |
| `debounceTime` | `number` |  |  | `0` |
| `clearOnDependencyChange` | `boolean` |  |  |  |
| `fieldProps` | `Record<string, unknown>` |  |  |  |
| `mode` | `RichSelectMode` |  |  |  |
| `multiple` | `boolean` |  |  | `false` |
| `showSearch` | `boolean` |  |  | `false` |
| `allowClear` | `boolean` |  |  | `true` |
| `required` | `boolean` |  |  |  |
| `rules` | `readonly FormRule[]` |  |  |  |
| `readonly` | `boolean` |  |  |  |
| `disabled` | `boolean` |  |  |  |
| `hidden` | `boolean` |  |  |  |
| `width` | `ProFormFieldWidth` |  |  |  |
| `colProps` | `ProFormColProps` |  |  |  |
| `convertValue` | `ProFormValueHook` |  |  |  |
| `transform` | `ProFormValueHook` |  |  |  |
| `onchange` | `((value: RichSelectValue) => void)` |  |  |  |

### ProFormSlider

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/pro-form/ProFormSlider.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `name` | `string` |  |  |  |
| `label` | `string` |  |  |  |
| `tooltip` | `string` |  |  |  |
| `value` | `number` |  | $bindable | `0` |
| `min` | `number` |  |  | `0` |
| `max` | `number` |  |  | `100` |
| `step` | `number` |  |  | `1` |
| `marks` | `Record<number, string>` |  |  |  |
| `required` | `boolean` |  |  |  |
| `rules` | `readonly FormRule[]` |  |  |  |
| `readonly` | `boolean` |  |  |  |
| `disabled` | `boolean` |  |  |  |
| `hidden` | `boolean` |  |  |  |
| `width` | `ProFormFieldWidth` |  |  |  |
| `colProps` | `ProFormColProps` |  |  |  |
| `onchange` | `((value: number) => void)` |  |  |  |

### ProFormSwitch

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/pro-form/ProFormSwitch.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `name` | `string` |  |  |  |
| `label` | `string` |  |  |  |
| `tooltip` | `string` |  |  |  |
| `checked` | `boolean` |  | $bindable | `false` |
| `checkedChildren` | `string` |  |  |  |
| `unCheckedChildren` | `string` |  |  |  |
| `required` | `boolean` |  |  |  |
| `rules` | `readonly FormRule[]` |  |  |  |
| `readonly` | `boolean` |  |  |  |
| `disabled` | `boolean` |  |  |  |
| `hidden` | `boolean` |  |  |  |
| `width` | `ProFormFieldWidth` |  |  |  |
| `colProps` | `ProFormColProps` |  |  |  |
| `onchange` | `((checked: boolean) => void)` |  |  |  |

### ProFormText

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/pro-form/ProFormText.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `name` | `string` |  |  |  |
| `label` | `string` |  |  |  |
| `tooltip` | `string` |  |  |  |
| `placeholder` | `string` |  |  | `''` |
| `value` | `string` |  | $bindable | `''` |
| `required` | `boolean` |  |  |  |
| `rules` | `readonly FormRule[]` |  |  |  |
| `readonly` | `boolean` |  |  |  |
| `disabled` | `boolean` |  |  |  |
| `hidden` | `boolean` |  |  |  |
| `width` | `ProFormFieldWidth` |  |  |  |
| `colProps` | `ProFormColProps` |  |  |  |
| `allowClear` | `boolean` |  |  | `false` |
| `maxLength` | `number` |  |  |  |
| `showWordLimit` | `boolean` |  |  | `false` |
| `convertValue` | `ProFormValueHook` |  |  |  |
| `transform` | `ProFormValueHook` |  |  |  |
| `onchange` | `((value: string) => void)` |  |  |  |

### ProFormTextArea

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/pro-form/ProFormTextArea.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `name` | `string` |  |  |  |
| `label` | `string` |  |  |  |
| `tooltip` | `string` |  |  |  |
| `placeholder` | `string` |  |  | `''` |
| `value` | `string` |  | $bindable | `''` |
| `rows` | `number` |  |  | `3` |
| `maxLength` | `number` |  |  |  |
| `showWordLimit` | `boolean` |  |  | `false` |
| `autoSize` | `boolean \| { minRows?: number; maxRows?: number }` |  |  | `false` |
| `required` | `boolean` |  |  |  |
| `rules` | `readonly FormRule[]` |  |  |  |
| `readonly` | `boolean` |  |  |  |
| `disabled` | `boolean` |  |  |  |
| `hidden` | `boolean` |  |  |  |
| `width` | `ProFormFieldWidth` |  |  |  |
| `colProps` | `ProFormColProps` |  |  |  |
| `onchange` | `((value: string) => void)` |  |  |  |

### ProFormTimePicker

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/pro-form/ProFormTimePicker.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `name` | `string` |  |  |  |
| `label` | `string` |  |  |  |
| `tooltip` | `string` |  |  |  |
| `placeholder` | `string` |  |  |  |
| `value` | `string \| null` |  | $bindable | `null` |
| `showSecond` | `boolean` |  |  | `true` |
| `use12Hours` | `boolean` |  |  | `false` |
| `required` | `boolean` |  |  |  |
| `rules` | `readonly FormRule[]` |  |  |  |
| `readonly` | `boolean` |  |  |  |
| `disabled` | `boolean` |  |  |  |
| `hidden` | `boolean` |  |  |  |
| `width` | `ProFormFieldWidth` |  |  |  |
| `colProps` | `ProFormColProps` |  |  |  |
| `onchange` | `((value: string \| null) => void)` |  |  |  |

### ProFormTimeRangePicker

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/pro-form/ProFormTimeRangePicker.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `name` | `string` |  |  |  |
| `label` | `string` |  |  |  |
| `tooltip` | `string` |  |  |  |
| `value` | `TimeRangeValue \| null` |  | $bindable | `{ start: null, end: null }` |
| `showSecond` | `boolean` |  |  | `true` |
| `use12Hours` | `boolean` |  |  | `false` |
| `required` | `boolean` |  |  |  |
| `rules` | `readonly FormRule[]` |  |  |  |
| `readonly` | `boolean` |  |  |  |
| `disabled` | `boolean` |  |  |  |
| `hidden` | `boolean` |  |  |  |
| `width` | `ProFormFieldWidth` |  |  |  |
| `colProps` | `ProFormColProps` |  |  |  |
| `convertValue` | `ProFormValueHook` |  |  |  |
| `transform` | `ProFormValueHook` |  |  |  |
| `onchange` | `((value: TimeRangeValue) => void)` |  |  |  |

### ProFormTreeSelect

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/pro-form/ProFormTreeSelect.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `name` | `string` |  |  |  |
| `label` | `string` |  |  |  |
| `tooltip` | `string` |  |  |  |
| `placeholder` | `string` |  |  |  |
| `value` | `TreeValue` |  | $bindable | `undefined` |
| `treeData` | `TreeSelectOption[]` |  |  |  |
| `options` | `TreeSelectOption[]` |  |  |  |
| `multiple` | `boolean` |  |  | `false` |
| `treeCheckable` | `boolean` |  |  | `false` |
| `showSearch` | `boolean` |  |  | `true` |
| `allowClear` | `boolean` |  |  | `true` |
| `required` | `boolean` |  |  |  |
| `rules` | `readonly FormRule[]` |  |  |  |
| `readonly` | `boolean` |  |  |  |
| `disabled` | `boolean` |  |  |  |
| `hidden` | `boolean` |  |  |  |
| `width` | `ProFormFieldWidth` |  |  |  |
| `colProps` | `ProFormColProps` |  |  |  |
| `onchange` | `((value: TreeValue) => void)` |  |  |  |

### ProFormUploadButton

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/pro-form/ProFormUploadButton.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `name` | `string` |  |  |  |
| `label` | `string` |  |  |  |
| `tooltip` | `string` |  |  |  |
| `fileList` | `UploadItem[]` |  | $bindable | `[]` |
| `accept` | `string` |  |  | `''` |
| `multiple` | `boolean` |  |  | `false` |
| `maxFiles` | `number` |  |  |  |
| `upload` | `UploadHandler` |  |  |  |
| `action` | `string` |  |  |  |
| `required` | `boolean` |  |  |  |
| `rules` | `readonly FormRule[]` |  |  |  |
| `readonly` | `boolean` |  |  |  |
| `disabled` | `boolean` |  |  |  |
| `hidden` | `boolean` |  |  |  |
| `width` | `ProFormFieldWidth` |  |  |  |
| `colProps` | `ProFormColProps` |  |  |  |
| `onchange` | `((items: UploadItem[]) => void)` |  |  |  |

### ProFormUploadDragger

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/pro-form/ProFormUploadDragger.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `name` | `string` |  |  |  |
| `label` | `string` |  |  |  |
| `tooltip` | `string` |  |  |  |
| `fileList` | `UploadItem[]` |  | $bindable | `[]` |
| `accept` | `string` |  |  | `''` |
| `multiple` | `boolean` |  |  | `true` |
| `maxFiles` | `number` |  |  |  |
| `upload` | `UploadHandler` |  |  |  |
| `action` | `string` |  |  |  |
| `required` | `boolean` |  |  |  |
| `rules` | `readonly FormRule[]` |  |  |  |
| `readonly` | `boolean` |  |  |  |
| `disabled` | `boolean` |  |  |  |
| `hidden` | `boolean` |  |  |  |
| `width` | `ProFormFieldWidth` |  |  |  |
| `colProps` | `ProFormColProps` |  |  |  |
| `onchange` | `((items: UploadItem[]) => void)` |  |  |  |

### ProjectCard

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/ProjectCard.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `project` | `ProjectSummary` | yes |  |  |
| `progressLabel` | `string` |  |  |  |
| `statusLabel` | `string` |  |  |  |
| `onclick` | `() => void` |  |  |  |
| `class` | `string` |  |  | `''` |

### ProjectsGrid

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/profile/ProjectsGrid.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `columns` | `2 \| 3` |  |  | `2` |
| `projects` | `ProjectSummary[]` |  |  | `[]` |

### ProList

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ItemList.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `items` | `ListItem[]` |  |  | `[]` |
| `dataSource` | `ListItem[]` |  |  |  |
| `resource` | `string` |  |  |  |
| `request` | `(params: { page: number; pageSize: number; search: string }) => Promise<{ data: Array<ListItem \| Record<str...` |  |  |  |
| `metas` | `ProListMetas` |  |  |  |
| `bordered` | `boolean` |  |  | `false` |
| `split` | `boolean` |  |  | `true` |
| `loading` | `boolean` |  |  | `false` |
| `scrollLoading` | `boolean` |  |  | `false` |
| `hoverable` | `boolean` |  |  | `false` |
| `size` | `'small' \| 'default' \| 'large'` |  |  | `'default'` |
| `emptyText` | `string` |  |  |  |
| `rowKey` | `string` |  |  | `'id'` |
| `titleField` | `string` |  |  | `'title'` |
| `descriptionField` | `string` |  |  | `'description'` |
| `grid` | `boolean \| ProListGridConfig` |  | $bindable | `false` |
| `allowViewSwitch` | `boolean` |  |  | `false` |
| `searchable` | `boolean` |  |  | `false` |
| `searchPlaceholder` | `string` |  |  |  |
| `selectable` | `boolean` |  |  | `false` |
| `selectedKeys` | `string[]` |  | $bindable | `[]` |
| `expandable` | `boolean` |  |  | `false` |
| `expandedKeys` | `string[]` |  | $bindable | `[]` |
| `pagination` | `boolean \| { pageSize?: number }` |  |  | `false` |
| `virtualList` | `boolean \| { itemHeight?: number; height?: number }` |  |  | `false` |
| `virtual` | `boolean` |  |  | `false` |
| `itemHeight` | `number` |  |  |  |
| `viewportHeight` | `number` |  |  |  |
| `toolbar` | `ProListToolbarConfig` |  |  |  |
| `itemCardProps` | `ProListCardProps \| ((item: ListItem, index: number) => ProListCardProps)` |  |  |  |
| `rowSelection` | `ProListRowSelection` |  |  |  |
| `onMetaAction` | `((action: { key: string; label: string }, item: ListItem) => void)` |  |  |  |
| `itemLayout` | `'horizontal' \| 'vertical'` |  |  | `'horizontal'` |
| `showActions` | `'hover' \| 'always'` |  |  | `'always'` |
| `showExtra` | `'hover' \| 'always'` |  |  | `'always'` |
| `editable` | `{ onSave?: (key: string, row: Record<string, unknown>, origin: Record<string, unknown>) => Promise<void> \| ...` |  |  |  |
| `actionRef` | `((actions: { reload: () => void; reset: () => void }) => void)` |  |  |  |
| `loadMore` | `Snippet` |  |  |  |
| `onReachBottom` | `() => void` |  |  |  |
| `header` | `Snippet` |  |  |  |
| `footer` | `Snippet` |  |  |  |
| `batchActions` | `Snippet<[{ selectedKeys: string[]; clear: () => void }]>` |  |  |  |
| `actions` | `Snippet<[ListItem]>` |  |  |  |
| `extraSlot` | `Snippet<[ListItem]>` |  |  |  |
| `expandedRowRender` | `Snippet<[ListItem]>` |  |  |  |
| `onSelectionChange` | `(keys: string[]) => void` |  |  |  |
| `renderItem` | `Snippet<[ListItem]>` |  |  |  |
| `children` | `Snippet \| Snippet<[ListItem]>` |  |  |  |
| `class` | `string` |  |  | `''` |

### ProSkeleton

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ProSkeleton.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `type` | `ProSkeletonType` |  |  | `'table'` |
| `active` | `boolean` |  |  | `true` |
| `animation` | `boolean` |  |  |  |
| `loading` | `boolean` |  |  | `true` |
| `rows` | `number` |  |  | `5` |
| `columns` | `number` |  |  | `4` |
| `avatar` | `boolean` |  |  | `false` |
| `statistic` | `number` |  |  | `0` |
| `class` | `string` |  |  | `''` |
| `ariaLabel` | `string` |  |  | `'Loading content'` |
| `children` | `Snippet` |  |  |  |

### PublicProfilePage

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/profile/PublicProfilePage.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `variant` | `ProfileVariant` |  |  | `'default'` |
| `initialTab` | `ProfileTab` |  |  | `'projects'` |
| `columns` | `2 \| 3` |  |  | `2` |
| `showSections` | `boolean` |  |  | `false` |

### QRCode

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/QRCode.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `value` | `string` | yes |  |  |
| `type` | `'svg' \| 'canvas'` |  |  | `'svg'` |
| `size` | `number` |  |  | `160` |
| `bordered` | `boolean` |  |  | `true` |
| `icon` | `string` |  |  |  |
| `image` | `string` |  |  |  |
| `iconSize` | `number` |  |  |  |
| `margin` | `number` |  |  | `4` |
| `errorCorrectionLevel` | `'L' \| 'M' \| 'Q' \| 'H'` |  |  | `'M'` |
| `errorLevel` | `'L' \| 'M' \| 'Q' \| 'H'` |  |  |  |
| `color` | `string` |  |  | `'var(--foreground, black)'` |
| `background` | `string` |  |  | `'var(--background, white)'` |
| `status` | `QRCodeStatus` |  |  | `'normal'` |
| `statusText` | `string` |  |  |  |
| `onRefresh` | `() => void` |  |  |  |
| `onrefresh` | `() => void` |  |  |  |
| `locale` | `string` |  |  |  |
| `ariaLabel` | `string` |  |  | `'QR code'` |
| `class` | `string` |  |  | `''` |

### QuarterPicker

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/QuarterPicker.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `value` | `unknown` |  | $bindable | `null` |
| `values` | `unknown` |  | $bindable | `[]` |

### QueryBuilder

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/QueryBuilder.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `fields` | `QueryField[]` |  |  | `[]` |
| `initialValue` | `QueryGroup` |  |  |  |
| `maxDepth` | `number` |  |  | `3` |
| `readOnly` | `boolean` |  |  | `false` |
| `onchange` | `((value: QueryGroup) => void)` |  |  |  |
| `class` | `string` |  |  | `''` |

### QueryFilter

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/QueryFilter.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `cols` | `1 \| 2 \| 3 \| 4` |  |  | `3` |
| `defaultCollapsed` | `boolean` |  |  | `true` |
| `collapsed` | `boolean` |  | $bindable |  |
| `oncollapse` | `((collapsed: boolean) => void)` |  |  |  |
| `onsubmit` | `((event?: SubmitEvent) => void)` |  |  |  |
| `onSearch` | `((event?: SubmitEvent) => void)` |  |  |  |
| `onreset` | `(() => void)` |  |  |  |
| `onReset` | `(() => void)` |  |  |  |
| `searchBtnText` | `string` |  |  |  |
| `searchText` | `string` |  |  |  |
| `resetBtnText` | `string` |  |  |  |
| `resetText` | `string` |  |  |  |
| `collapseText` | `string` |  |  |  |
| `expandText` | `string` |  |  |  |
| `locale` | `string` |  |  |  |
| `loading` | `boolean` |  |  | `false` |
| `searchLoading` | `boolean` |  |  | `false` |
| `disabled` | `boolean` |  |  |  |
| `size` | `'mini' \| 'small' \| 'default' \| 'large'` |  |  |  |
| `initialValues` | `Record<string, unknown>` |  |  | `{}` |
| `formRef` | `((form: ProFormInstance) => void)` |  |  |  |
| `showCollapseButton` | `boolean` |  |  | `true` |
| `showResetButton` | `boolean` |  |  | `true` |
| `layout` | `'horizontal' \| 'vertical' \| 'inline'` |  |  | `'horizontal'` |
| `children` | `Snippet` |  |  |  |
| `extra` | `Snippet` |  |  |  |
| `preserve` | `boolean` |  |  | `true` |
| `collapseRender` | `Snippet<[{ collapsed: boolean; toggle: () => void }]>` |  |  |  |
| `optionRender` | `false \| Snippet` |  |  |  |
| `labelWidth` | `number \| string` |  |  |  |
| `defaultColsNumber` | `number` |  |  |  |
| `footerRender` | `Snippet<[{ collapsed: boolean; loading: boolean; toggle: () => void; reset: () => void }]>` |  |  |  |
| `class` | `string` |  |  | `''` |

### RadarChart

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/RadarChart.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `indicators` | `Indicator[]` | yes |  |  |
| `series` | `Series[]` | yes |  |  |
| `size` | `number` |  |  | `260` |
| `levels` | `number` |  |  | `4` |
| `max` | `number` |  |  |  |
| `showLegend` | `boolean` |  |  | `true` |
| `showTooltip` | `boolean` |  |  | `true` |
| `showExport` | `boolean` |  |  | `false` |
| `exportFilename` | `string` |  |  | `'radar-chart'` |
| `loading` | `boolean` |  |  | `false` |
| `error` | `string \| boolean \| Error \| null` |  |  | `null` |
| `emptyText` | `string` |  |  |  |
| `locale` | `string` |  |  |  |
| `onSelect` | `(payload: { series: string; indicator: string; value: number; index: number }) => void` |  |  |  |
| `class` | `string` |  |  | `''` |

### RadialBarChart

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/RadialBarChart.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `data` | `RadialBarDatum[]` |  |  | `[]` |
| `size` | `number` |  |  | `220` |
| `locale` | `string` |  |  |  |
| `showTooltip` | `boolean` |  |  | `true` |
| `showLegend` | `boolean` |  |  | `true` |
| `class` | `string` |  |  | `''` |

### Radio

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/RadioGroup.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `options` | `readonly RadioGroupOption<T>[]` |  |  | `[]` |
| `value` | `T \| null` |  | $bindable | `null` |
| `name` | `string` |  |  |  |
| `legend` | `string` |  |  |  |
| `ariaLabel` | `string` |  |  |  |
| `direction` | `'horizontal' \| 'vertical'` |  |  | `'vertical'` |
| `type` | `'radio' \| 'button' \| 'card'` |  |  | `'radio'` |
| `optionType` | `'default' \| 'button' \| 'card'` |  |  |  |
| `variant` | `'default' \| 'button' \| 'card'` |  |  |  |
| `card` | `boolean` |  |  | `false` |
| `size` | `'mini' \| 'small' \| 'default' \| 'large'` |  |  | `'default'` |
| `disabled` | `boolean` |  |  | `false` |
| `required` | `boolean` |  |  | `false` |
| `invalid` | `boolean` |  |  | `false` |
| `describedby` | `string` |  |  |  |
| `class` | `string` |  |  | `''` |
| `children` | `Snippet` |  |  |  |
| `onchange` | `(value: T) => void` |  |  |  |

### RadioGroup

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/RadioGroup.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `options` | `readonly RadioGroupOption<T>[]` |  |  | `[]` |
| `value` | `T \| null` |  | $bindable | `null` |
| `name` | `string` |  |  |  |
| `legend` | `string` |  |  |  |
| `ariaLabel` | `string` |  |  |  |
| `direction` | `'horizontal' \| 'vertical'` |  |  | `'vertical'` |
| `type` | `'radio' \| 'button' \| 'card'` |  |  | `'radio'` |
| `optionType` | `'default' \| 'button' \| 'card'` |  |  |  |
| `variant` | `'default' \| 'button' \| 'card'` |  |  |  |
| `card` | `boolean` |  |  | `false` |
| `size` | `'mini' \| 'small' \| 'default' \| 'large'` |  |  | `'default'` |
| `disabled` | `boolean` |  |  | `false` |
| `required` | `boolean` |  |  | `false` |
| `invalid` | `boolean` |  |  | `false` |
| `describedby` | `string` |  |  |  |
| `class` | `string` |  |  | `''` |
| `children` | `Snippet` |  |  |  |
| `onchange` | `(value: T) => void` |  |  |  |

### RadioItem

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/RadioItem.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `value` | `string \| number` |  |  |  |
| `checked` | `boolean` |  | $bindable | `false` |
| `disabled` | `boolean` |  |  | `false` |
| `name` | `string` |  |  |  |
| `label` | `string` |  |  |  |
| `card` | `boolean` |  |  | `false` |
| `class` | `string` |  |  | `''` |
| `onchange` | `(checked: boolean, value?: string \| number) => void` |  |  |  |
| `children` | `unknown` |  |  |  |

### RangePicker

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/RangePicker.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `value` | `unknown` |  | $bindable | `{ start: null, end: null }` |

### RangeSlider

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/RangeSlider.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `value` | `RangeSliderValue` |  | $bindable |  |
| `defaultValue` | `RangeSliderValue` |  |  | `{ min: 0, max: 100 }` |
| `min` | `number` |  |  | `0` |
| `max` | `number` |  |  | `100` |
| `step` | `number \| null` |  |  | `1` |
| `minName` | `string` |  |  |  |
| `maxName` | `string` |  |  |  |
| `disabled` | `boolean` |  |  | `false` |
| `invalid` | `boolean` |  |  | `false` |
| `describedby` | `string` |  |  |  |
| `ariaLabel` | `string` |  |  |  |
| `showValue` | `boolean` |  |  | `false` |
| `tooltipVisible` | `boolean` |  |  | `undefined` |
| `formatTooltip` | `((value: number) => string)` |  |  |  |
| `vertical` | `boolean` |  |  | `false` |
| `showTicks` | `boolean` |  |  | `false` |
| `showInput` | `boolean` |  |  | `false` |
| `draggableTrack` | `boolean` |  |  | `false` |
| `reverse` | `boolean` |  |  | `false` |
| `marks` | `Record<number, string>` |  |  |  |
| `class` | `string` |  |  | `''` |
| `onChange` | `((value: RangeSliderValue) => void)` |  |  |  |
| `onchange` | `((value: RangeSliderValue) => void)` |  |  |  |

### Rate

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Rate.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `value` | `number` |  | $bindable | `0` |
| `defaultValue` | `number` |  |  |  |
| `count` | `number` |  |  | `5` |
| `character` | `string \| Snippet<[{ index: number; value: number }]> \| Snippet` |  |  |  |
| `allowClear` | `boolean` |  |  | `true` |
| `allowHalf` | `boolean` |  |  | `false` |
| `readonly` | `boolean` |  |  | `false` |
| `readOnly` | `boolean` |  |  |  |
| `size` | `'mini' \| 'small' \| 'default' \| 'large' \| number` |  |  | `'default'` |
| `name` | `string` |  |  |  |
| `disabled` | `boolean` |  |  | `false` |
| `required` | `boolean` |  |  | `false` |
| `invalid` | `boolean` |  |  | `false` |
| `describedby` | `string` |  |  |  |
| `ariaLabel` | `string` |  |  | `'Rating'` |
| `tooltips` | `string[]` |  |  |  |
| `grading` | `boolean` |  |  | `false` |
| `color` | `string \| Record<number, string>` |  |  |  |
| `class` | `string` |  |  | `''` |
| `onchange` | `((value: number) => void)` |  |  |  |
| `onChange` | `((value: number) => void)` |  |  |  |
| `onHoverChange` | `((value: number) => void)` |  |  |  |

### RatingField

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/fields/RatingField.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `value` | `number \| string \| null` |  |  |  |
| `max` | `number` |  |  | `5` |
| `showValue` | `boolean` |  |  | `false` |
| `size` | `RatingSize` |  |  | `'default'` |
| `nullLabel` | `string` |  |  | `'—'` |
| `class` | `string` |  |  | `''` |

### RecordDetailDrawer

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/RecordDetailDrawer.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `resourceName` | `string` | yes |  |  |
| `rendering` | `ResourceRendering` |  |  |  |
| `open` | `boolean` |  | $bindable | `false` |
| `recordId` | `string \| number` |  |  |  |
| `onClose` | `() => void` |  |  |  |
| `extraSections` | `Snippet` |  |  |  |

### RefreshButton

- Package: `@svadmin/ui/pro` · Source: `packages/ui/src/components/buttons/RefreshButton.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `resource` | `string` | yes |  |  |
| `label` | `string` |  |  |  |
| `hideText` | `boolean` |  |  | `false` |
| `class` | `string` |  |  | `''` |
| `children` | `unknown` |  |  |  |

### RegisterPage

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/RegisterPage.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `title` | `string` |  |  | `'Admin'` |
| `onSuccess` | `(identifier?: string) => void` |  |  |  |
| `resultPath` | `string` |  |  | `'/register-result'` |

### RegisterResultPage

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/RegisterResultPage.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `title` | `string` |  |  | `'Admin'` |
| `email` | `string` |  |  |  |
| `heading` | `string` |  |  |  |
| `description` | `string` |  |  |  |
| `mailboxUrl` | `string` |  |  |  |
| `resendCooldownSeconds` | `number` |  |  | `60` |
| `showAside` | `boolean` |  |  | `true` |
| `onResend` | `(email: string) => void \| Promise<void>` |  |  |  |
| `onOpenMailbox` | `(email: string) => void` |  |  |  |
| `onBackToLogin` | `() => void` |  |  |  |
| `actions` | `Snippet` |  |  |  |

### RelationField

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/fields/RelationField.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `value` | `string \| number \| null` | yes |  |  |
| `resourceName` | `string` |  |  |  |
| `displayValue` | `string` |  |  |  |

### RelationPicker

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/RelationPicker.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `resource` | `KnownResources` | yes |  |  |
| `value` | `string \| number \| null \| (string \| number)[]` |  |  | `null` |
| `onchange` | `(value: string \| number \| null \| (string \| number)[]) => void` |  |  |  |
| `optionLabel` | `string` |  |  | `'title'` |
| `placeholder` | `string` |  |  |  |
| `title` | `string` |  |  |  |
| `multiple` | `boolean` |  |  | `false` |
| `searchable` | `boolean` |  |  | `true` |
| `fetchSize` | `number` |  |  | `20` |
| `sorters` | `{ field: string; order: 'asc' \| 'desc' }[]` |  |  | `[]` |
| `filters` | `Filter[]` |  |  | `[]` |
| `disabled` | `boolean` |  |  | `false` |
| `allowClear` | `boolean` |  |  | `true` |

### ResizableGrid

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ResizableGrid.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `items` | `GridItem[]` |  | $bindable | `[]` |
| `cols` | `number` |  |  | `12` |
| `rowHeight` | `number` |  |  | `80` |
| `gap` | `number` |  |  | `12` |
| `minW` | `number` |  |  | `1` |
| `minH` | `number` |  |  | `1` |
| `editable` | `boolean` |  |  | `true` |
| `ariaLabel` | `string` |  |  | `'Grid layout'` |
| `class` | `string` |  |  | `''` |
| `item` | `Snippet<[GridItem]>` |  |  |  |
| `children` | `Snippet` |  |  |  |
| `onchange` | `(items: GridItem[]) => void` |  |  |  |

### ResizeBox

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ResizeBox.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `width` | `number` |  | $bindable |  |
| `height` | `number` |  | $bindable |  |
| `minWidth` | `number` |  |  |  |
| `minHeight` | `number` |  |  |  |
| `maxWidth` | `number` |  |  |  |
| `maxHeight` | `number` |  |  |  |
| `min` | `number \| [number, number]` |  |  |  |
| `max` | `number \| [number, number]` |  |  |  |
| `direction` | `'both' \| 'horizontal' \| 'vertical'` |  |  | `'both'` |
| `directions` | `Array<'left' \| 'right' \| 'top' \| 'bottom'>` |  |  |  |
| `disabled` | `boolean` |  |  | `false` |
| `label` | `string` |  |  | `'Resize panel'` |
| `onMovingStart` | `() => void` |  |  |  |
| `onMoving` | `(size: { width: number; height: number }) => void` |  |  |  |
| `onMovingEnd` | `() => void` |  |  |  |
| `resizeIcons` | `Snippet<[{ direction: 'left' \| 'right' \| 'top' \| 'bottom' \| 'corner' }]>` |  |  |  |
| `resizeTriggers` | `Snippet<[{ direction: 'left' \| 'right' \| 'top' \| 'bottom' \| 'corner' }]>` |  |  |  |
| `class` | `string` |  |  | `''` |
| `children` | `Snippet` |  |  |  |

### ResourceAccessGuard

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ResourceAccessGuard.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `resourceName` | `string` | yes |  |  |
| `action` | `Action` | yes |  |  |
| `id` | `string \| number` |  |  |  |
| `requireSourceRead` | `boolean` |  |  | `false` |
| `children` | `Snippet` | yes |  |  |

### ResourceInferencer

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ResourceInferencer.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `resourceName` | `string` | yes |  |  |
| `class` | `string` |  |  | `''` |

### ResourceOperationsPage

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ResourceOperationsPage.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `resourceName` | `string` | yes |  |  |
| `rendering` | `ResourceRendering` |  |  |  |
| `eyebrow` | `string` | yes |  |  |
| `title` | `string` | yes |  |  |
| `description` | `string` | yes |  |  |
| `actionLabel` | `string` | yes |  |  |
| `icon` | `Component<{ class?: string }>` |  |  |  |
| `metrics` | `SummaryMetric[]` |  |  | `[]` |
| `lanes` | `StatusLane[]` |  |  | `[]` |
| `highlights` | `HighlightItem[]` |  |  | `[]` |
| `tableLabel` | `string` |  |  | `'Records'` |
| `tableDescription` | `string` |  |  |  |
| `emptyLanesText` | `string` |  |  | `'No grouped records yet.'` |
| `highlightsLabel` | `string` |  |  | `'Focus queue'` |
| `workspaceStyle` | `WorkspaceStyle` |  |  | `'operations'` |
| `tableProps` | `Omit<ComponentProps<typeof AutoTable>, 'resourceName'>` |  |  | `{}` |

### ResourceOverview

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ResourceOverview.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `title` | `string` |  |  |  |

### Result

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Result.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `status` | `ResultStatus` |  |  | `"info"` |
| `title` | `string \| Snippet` |  |  |  |
| `subtitle` | `string \| Snippet` |  |  | `""` |
| `subTitle` | `string \| Snippet` |  |  |  |
| `icon` | `Snippet` |  |  |  |
| `extra` | `Snippet` |  |  |  |
| `children` | `unknown` |  |  |  |

### ResultPage

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ResultPage.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `status` | `ResultStatus` |  |  | `'success'` |
| `title` | `string` | yes |  |  |
| `description` | `string` |  |  |  |
| `primaryActionText` | `string` |  |  |  |
| `onPrimaryAction` | `(() => void)` |  |  |  |
| `secondaryActionText` | `string` |  |  |  |
| `onSecondaryAction` | `(() => void)` |  |  |  |
| `layout` | `'page' \| 'card'` |  |  | `'card'` |
| `actions` | `Snippet` |  |  |  |
| `children` | `Snippet` |  |  |  |
| `class` | `string` |  |  | `''` |

### ResultTemplate

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/templates/ResultTemplate.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `status` | `ResultStatus` | yes |  |  |
| `title` | `string` | yes |  |  |
| `subtitle` | `string` |  |  |  |
| `actions` | `Snippet` |  |  |  |
| `details` | `Snippet` |  |  |  |
| `detailItems` | `DescriptionItem[]` |  |  |  |
| `primaryAction` | `{ label: string; onclick: () => void }` |  |  |  |
| `secondaryAction` | `{ label: string; onclick: () => void }` |  |  |  |
| `pageId` | `string` |  |  | `'result'` |
| `class` | `string` |  |  | `''` |

### RetryTaskButton

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/RetryTaskButton.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `taskId` | `string` | yes |  |  |
| `taskProvider` | `import('@svadmin/core').TaskProvider` |  |  |  |
| `onSuccess` | `() => void` |  |  |  |
| `onError` | `(error: unknown) => void` |  |  |  |
| `disabled` | `boolean` |  |  | `false` |
| `variant` | `import('./ui/button/index.js').ButtonVariant` |  |  | `'outline'` |
| `size` | `import('./ui/button/index.js').ButtonSize` |  |  | `'sm'` |
| `children` | `unknown` |  |  |  |

### Ribbon

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Ribbon.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `text` | `string \| Snippet` |  |  |  |
| `color` | `'primary' \| 'success' \| 'warning' \| 'destructive' \| 'info' \| 'purple' \| 'pink' \| string` |  |  | `'primary'` |
| `placement` | `RibbonPlacement` |  |  | `'end'` |
| `class` | `string` |  |  | `''` |
| `ribbonClass` | `string` |  |  | `''` |
| `children` | `Snippet` |  |  |  |

### RichSelect

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/RichSelect.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `id` | `string` |  |  |  |
| `value` | `string \| number \| SelectLabeledValue \| null \| (string \| number \| SelectLabeledValue)[]` |  | $bindable |  |
| `defaultValue` | `string \| number \| SelectLabeledValue \| null \| (string \| number \| SelectLabeledValue)[]` |  |  |  |
| `options` | `readonly SelectOptionInput[]` |  |  | `[]` |
| `fieldNames` | `SelectFieldNames` |  |  |  |
| `mode` | `RichSelectMode` |  |  |  |
| `multiple` | `boolean` |  |  | `false` |
| `maxTagCount` | `number \| 'responsive'` |  |  |  |
| `maxTagPlaceholder` | `((omittedValues: SelectOptionItem[]) => string)` |  |  |  |
| `tokenSeparators` | `string[]` |  |  |  |
| `labelInValue` | `boolean` |  |  | `false` |
| `virtual` | `boolean` |  |  |  |
| `virtualList` | `boolean` |  |  | `false` |
| `virtualItemHeight` | `number` |  |  |  |
| `itemHeight` | `number` |  |  |  |
| `allowCreate` | `boolean` |  |  | `false` |
| `showSearch` | `boolean` |  |  | `false` |
| `optionFilterProp` | `string` |  |  |  |
| `filterOption` | `boolean \| ((query: string, option: SelectOptionItem) => boolean)` |  |  | `true` |
| `allowClear` | `boolean` |  |  | `false` |
| `loading` | `boolean` |  |  | `false` |
| `disabled` | `boolean` |  |  |  |
| `size` | `RichSelectSize` |  |  |  |
| `variant` | `ControlVariant` |  |  |  |
| `status` | `RichSelectStatus` |  |  | `'normal'` |
| `placeholder` | `string` |  |  |  |
| `emptyText` | `string` |  |  |  |
| `ariaLabel` | `string` |  |  |  |
| `open` | `boolean` |  | $bindable | `undefined` |
| `defaultOpen` | `boolean` |  |  | `false` |
| `class` | `string` |  |  | `''` |
| `header` | `Snippet` |  |  |  |
| `footer` | `Snippet` |  |  |  |
| `dropdownRender` | `Snippet<[Snippet]>` |  |  |  |
| `renderOption` | `Snippet<[SelectOptionItem, boolean]>` |  |  |  |
| `renderTag` | `Snippet<[{ value: string \| number; label: string; closable: boolean; onClose: () => void }]>` |  |  |  |
| `onchange` | `((value: RichSelectValue) => void)` |  |  |  |
| `onChange` | `((value: RichSelectValue) => void)` |  |  |  |
| `onsearch` | `((query: string) => void)` |  |  |  |
| `onSearch` | `((query: string) => void)` |  |  |  |
| `onclear` | `(() => void)` |  |  |  |
| `onCreate` | `((value: string) => void)` |  |  |  |
| `onDropdownVisibleChange` | `((open: boolean) => void)` |  |  |  |
| `onOpenChange` | `((open: boolean) => void)` |  |  |  |
| `onPopupScroll` | `((event: Event) => void)` |  |  |  |

### RichTextField

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/fields/RichTextField.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `value` | `string \| null` | yes |  |  |
| `maxLength` | `number` |  |  | `200` |

### RingProgress

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/RingProgress.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `percent` | `number` |  |  | `0.65` |
| `size` | `number` |  |  | `48` |
| `color` | `string` |  |  | `'var(--primary)'` |
| `strokeWidth` | `number` |  |  | `2.5` |
| `class` | `string` |  |  | `''` |

### RoseChart

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/RoseChart.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `data` | `Slice[]` |  |  | `[]` |
| `size` | `number` |  |  | `220` |
| `innerRadius` | `number` |  |  | `24` |
| `showLegend` | `boolean` |  |  | `true` |
| `showTooltip` | `boolean` |  |  | `true` |
| `showExport` | `boolean` |  |  | `false` |
| `exportFilename` | `string` |  |  | `'rose-chart'` |
| `loading` | `boolean` |  |  | `false` |
| `error` | `string \| boolean \| Error \| null` |  |  | `null` |
| `emptyText` | `string` |  |  |  |
| `locale` | `string` |  |  |  |
| `onSelect` | `(slice: Slice, index: number) => void` |  |  |  |
| `class` | `string` |  |  | `''` |

### RouteAccessGuard

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/RouteAccessGuard.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `resource` | `string` |  |  |  |
| `action` | `Action` |  |  | `'list'` |
| `id` | `string \| number` |  |  |  |
| `access` | `string \| readonly string[]` |  |  |  |
| `accessAll` | `readonly string[]` |  |  |  |
| `accessAny` | `readonly string[]` |  |  |  |
| `children` | `Snippet` | yes |  |  |

### Row

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Row.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `gutter` | `GutterInput \| [GutterInput, GutterInput]` |  |  | `'md'` |
| `align` | `'start' \| 'center' \| 'end' \| 'stretch' \| 'top' \| 'middle' \| 'bottom'` |  |  | `'stretch'` |
| `justify` | `'start' \| 'center' \| 'end' \| 'between' \| 'around' \| 'space-between' \| 'space-around'` |  |  | `'start'` |
| `wrap` | `boolean` |  |  | `true` |
| `class` | `string` |  |  | `''` |
| `children` | `Snippet` |  |  |  |

### RowActions

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/RowActions.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `actions` | `RowActionItem[]` |  |  | `[]` |
| `maxVisible` | `number` |  |  | `2` |
| `moreLabel` | `string` |  |  | `'More actions'` |
| `moreContent` | `Snippet` |  |  |  |
| `ref` | `unknown` |  | $bindable | `null` |
| `class` | `unknown` |  |  |  |
| `onkeydown` | `unknown` |  |  |  |
| `children` | `unknown` |  |  |  |

### SafeDeleteConfirm

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/SafeDeleteConfirm.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |
| `targetName` | `string` | yes |  |  |
| `title` | `string` |  |  |  |
| `description` | `string` |  |  |  |
| `impactList` | `ImpactItem[]` |  |  | `[]` |
| `preventPaste` | `boolean` |  |  | `true` |
| `countdown` | `number` |  |  | `3` |
| `confirmText` | `string` |  |  |  |
| `cancelText` | `string` |  |  |  |
| `loading` | `boolean` |  |  | `false` |
| `danger` | `boolean` |  |  | `true` |
| `class` | `string` |  |  | `''` |
| `onconfirm` | `(() => void \| Promise<void>)` |  |  |  |
| `oncancel` | `(() => void)` |  |  |  |

### SankeyChart

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/SankeyChart.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `data` | `SankeyData` | yes |  |  |
| `height` | `number` |  |  | `280` |
| `width` | `number` |  |  | `480` |
| `nodeWidth` | `number` |  |  | `10` |
| `nodePadding` | `number` |  |  | `12` |
| `showTooltip` | `boolean` |  |  | `true` |
| `showExport` | `boolean` |  |  | `false` |
| `exportFilename` | `string` |  |  | `'sankey-chart'` |
| `loading` | `boolean` |  |  | `false` |
| `error` | `string \| boolean \| Error \| null` |  |  | `null` |
| `emptyText` | `string` |  |  |  |
| `locale` | `string` |  |  |  |
| `format` | `(value: number) => string` |  |  |  |
| `onSelect` | `(node: SankeyNode) => void` |  |  |  |
| `class` | `string` |  |  | `''` |

### SaveButton

- Package: `@svadmin/ui/pro` · Source: `packages/ui/src/components/buttons/SaveButton.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `loading` | `boolean` |  |  | `false` |
| `label` | `string` |  |  |  |
| `hideText` | `boolean` |  |  | `false` |
| `type` | `'submit' \| 'button'` |  |  | `'submit'` |
| `class` | `string` |  |  | `''` |
| `children` | `unknown` |  |  |  |

### SavedViewsMenu

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/SavedViewsMenu.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `savedViews` | `SavedViewsController` | yes |  |  |
| `disabled` | `boolean` |  |  | `false` |
| `class` | `string` |  |  | `''` |

### ScatterChart

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/ScatterChart.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `data` | `ScatterPoint[]` |  |  | `[]` |
| `height` | `number` |  |  | `220` |
| `pointRadius` | `number` |  |  | `4` |
| `xLabel` | `string` |  |  |  |
| `yLabel` | `string` |  |  |  |
| `locale` | `string` |  |  |  |
| `showTooltip` | `boolean` |  |  | `true` |
| `showLegend` | `boolean` |  |  | `true` |
| `showExport` | `boolean` |  |  | `false` |
| `exportFilename` | `string` |  |  | `'scatter-chart'` |
| `loading` | `boolean` |  |  | `false` |
| `error` | `string \| boolean \| Error \| null` |  |  | `null` |
| `emptyText` | `string` |  |  |  |
| `onSelect` | `(point: ScatterPoint, index: number) => void` |  |  |  |
| `class` | `string` |  |  | `''` |

### ScreenLock

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/LockScreen.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `locked` | `boolean` |  | $bindable | `false` |
| `user` | `LockScreenUser` |  |  | `{ name: 'Admin', role: 'Administrator' }` |
| `idleTimeout` | `number` |  |  | `0` |
| `showTrigger` | `boolean` |  |  | `false` |
| `onUnlock` | `(password: string) => Promise<boolean> \| boolean` |  |  |  |
| `onLock` | `() => void` |  |  |  |
| `class` | `string` |  |  | `''` |
| `children` | `Snippet` |  |  |  |

### ScrollableTable

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ScrollableTable.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `children` | `Snippet` | yes |  |  |
| `class` | `string` |  |  | `''` |
| `scrollMode` | `ScrollMode` |  |  | `'page'` |
| `scrollbarPlacement` | `ScrollbarPlacement` |  |  | `'bottom'` |

### SearchListTemplate

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/templates/SearchListTemplate.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `title` | `string` | yes |  |  |
| `description` | `string` |  |  |  |
| `actions` | `Snippet` |  |  |  |
| `filters` | `Snippet` |  |  |  |
| `tabs` | `Snippet` |  |  |  |
| `items` | `Snippet` |  |  |  |
| `footer` | `Snippet` |  |  |  |
| `mode` | `SearchListMode` |  | $bindable | `'articles'` |
| `showModeTabs` | `boolean` |  |  | `false` |
| `tagOptions` | `readonly TagSelectOption[]` |  |  |  |
| `selectedTags` | `string[]` |  | $bindable | `[]` |
| `tagLabel` | `string` |  |  |  |
| `searchQuery` | `string` |  | $bindable | `''` |
| `searchPlaceholder` | `string` |  |  |  |
| `listItems` | `ListItem[]` |  |  |  |
| `articles` | `ListItem[]` |  |  | `[]` |
| `projects` | `ProjectSummary[]` |  |  | `[]` |
| `applications` | `SearchListApplicationItem[]` |  |  | `[]` |
| `pageId` | `string` |  |  | `'search-list'` |
| `width` | `'narrow' \| 'default' \| 'wide'` |  |  | `'wide'` |

### SearchTableTemplate

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/templates/SearchTableTemplate.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `title` | `string` | yes |  |  |
| `description` | `string` |  |  |  |
| `actions` | `Snippet` |  |  |  |
| `filters` | `Snippet` |  |  |  |
| `bulkActions` | `Snippet` |  |  |  |
| `metrics` | `Snippet` |  |  |  |
| `table` | `Snippet` |  |  |  |
| `pagination` | `Snippet` |  |  |  |
| `footer` | `Snippet` |  |  |  |
| `kpis` | `Array<{ label: string; value: string \| number; detail?: string; trend?: string; trendTone?: MetricTrendTone }>` |  |  |  |
| `columns` | `TableCol[]` |  |  |  |
| `rows` | `Array<Record<string, unknown>>` |  |  | `[]` |
| `filterItems` | `LightFilterItem[]` |  |  |  |
| `filterValues` | `Record<string, unknown>` |  | $bindable | `{}` |
| `pageId` | `string` |  |  | `'search-table'` |
| `width` | `'narrow' \| 'default' \| 'wide'` |  |  | `'wide'` |

### SearchTableToolbar

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/TableToolbar.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `title` | `string` |  |  |  |
| `description` | `string` |  |  |  |
| `columns` | `ColumnItem[]` |  | $bindable | `[]` |
| `density` | `"default" \| "compact"` |  | $bindable | `"default"` |
| `loading` | `boolean` |  |  | `false` |
| `storageKey` | `string` |  |  |  |
| `columnPresets` | `ColumnPreset[]` |  |  | `[]` |
| `fullscreenTarget` | `HTMLElement \| null` |  |  |  |
| `showRefresh` | `boolean` |  |  | `true` |
| `showDensity` | `boolean` |  |  | `true` |
| `showColumns` | `boolean` |  |  | `true` |
| `showFullscreen` | `boolean` |  |  | `true` |
| `onrefresh` | `() => void` |  |  |  |
| `ondensitychange` | `(density: "default" \| "compact") => void` |  |  |  |
| `oncolumnschange` | `(columns: ColumnItem[]) => void` |  |  |  |
| `actions` | `Snippet` |  |  |  |
| `extra` | `Snippet` |  |  |  |
| `children` | `Snippet` |  |  |  |
| `class` | `string` |  |  | `""` |

### SectionHeader

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/SectionHeader.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `title` | `string` | yes |  |  |
| `description` | `string` |  |  |  |
| `actions` | `Snippet` |  |  |  |
| `id` | `string` |  |  |  |
| `class` | `string` |  |  | `''` |

### SecurityEventTable

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/SecurityEventTable.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `events` | `SecurityEvent[]` |  |  | `[]` |
| `state` | `BlockingDataStateKind` |  |  |  |
| `stateTitle` | `string` |  |  |  |
| `stateDescription` | `string` |  |  |  |
| `emptyTitle` | `string` |  |  |  |
| `emptyDescription` | `string` |  |  |  |
| `retry` | `() => void` |  |  |  |
| `retryLabel` | `string` |  |  |  |
| `loadingLabel` | `string` |  |  |  |
| `class` | `string` |  |  | `''` |

### SecuritySettings

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/SecuritySettings.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `headingLevel` | `'h1' \| 'h2'` |  |  | `'h1'` |

### Segmented

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/SegmentedControl.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `options` | `readonly SegmentedControlItem<T>[]` | yes |  |  |
| `value` | `T` |  | $bindable |  |
| `defaultValue` | `T` |  |  |  |
| `size` | `'mini' \| 'small' \| 'default' \| 'large'` |  |  | `'default'` |
| `disabled` | `boolean` |  |  | `false` |
| `block` | `boolean` |  |  | `false` |
| `vertical` | `boolean` |  |  | `false` |
| `ariaLabel` | `string` | yes |  |  |
| `dir` | `'ltr' \| 'rtl'` |  |  |  |
| `class` | `string` |  |  | `''` |
| `onChange` | `(value: T) => void` |  |  |  |
| `onchange` | `(value: T) => void` |  |  |  |

### SegmentedControl

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/SegmentedControl.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `options` | `readonly SegmentedControlItem<T>[]` | yes |  |  |
| `value` | `T` |  | $bindable |  |
| `defaultValue` | `T` |  |  |  |
| `size` | `'mini' \| 'small' \| 'default' \| 'large'` |  |  | `'default'` |
| `disabled` | `boolean` |  |  | `false` |
| `block` | `boolean` |  |  | `false` |
| `vertical` | `boolean` |  |  | `false` |
| `ariaLabel` | `string` | yes |  |  |
| `dir` | `'ltr' \| 'rtl'` |  |  |  |
| `class` | `string` |  |  | `''` |
| `onChange` | `(value: T) => void` |  |  |  |
| `onchange` | `(value: T) => void` |  |  |  |

### SelectField

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/fields/SelectField.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `value` | `string \| number \| null` | yes |  |  |
| `options` | `{ label: string; value: string \| number }[]` |  |  |  |

### SettingsFieldRow

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/SettingsFieldRow.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `label` | `string` | yes |  |  |
| `description` | `string` |  |  |  |
| `control` | `Snippet` | yes |  |  |
| `controlId` | `string` |  |  |  |
| `separated` | `boolean` |  |  | `false` |
| `class` | `string` |  |  | `''` |

### SettingsGroup

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/SettingsGroup.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `title` | `string` | yes |  |  |
| `description` | `string` |  |  |  |
| `actions` | `Snippet` |  |  |  |
| `children` | `Snippet` | yes |  |  |
| `headingLevel` | `'h2' \| 'h3'` |  |  | `'h2'` |
| `class` | `string` |  |  | `''` |
| `bodyClass` | `string` |  |  | `''` |

### SettingsPage

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/SettingsPage.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `preferencesProvider` | `import('./NotificationsSettings.svelte').NotificationPreferencesProvider` |  |  |  |
| `customSections` | `SettingsSection[]` |  |  |  |
| `profile` | `Snippet` |  |  |  |
| `appearance` | `Snippet` |  |  |  |
| `roles` | `Snippet` |  |  |  |
| `security` | `Snippet` |  |  |  |
| `integrations` | `Snippet` |  |  |  |
| `notifications` | `Snippet` |  |  |  |
| `api` | `Snippet` |  |  |  |
| `audit` | `Snippet` |  |  |  |
| `about` | `Snippet` |  |  |  |
| `content` | `Snippet<[string]>` |  |  |  |

### SettingsPlainPage

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/account/SettingsPlainPage.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `preferencesProvider` | `import('../NotificationsSettings.svelte').NotificationPreferencesProvider` |  |  |  |

### ShowButton

- Package: `@svadmin/ui/pro` · Source: `packages/ui/src/components/buttons/ShowButton.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `resource` | `string` | yes |  |  |
| `recordItemId` | `string \| number` | yes |  |  |
| `label` | `string` |  |  |  |
| `hideText` | `boolean` |  |  | `false` |
| `accessControl` | `ButtonAccessControl` |  |  | `{ enabled: true, hideIfUnauthorized: true }` |
| `onBeforeNavigate` | `(navigate: () => void) => void` |  |  |  |
| `class` | `string` |  |  | `''` |
| `children` | `unknown` |  |  |  |

### ShowInferencer

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ShowInferencer.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `resourceName` | `string` | yes |  |  |
| `rendering` | `ResourceRendering` |  |  |  |
| `id` | `string \| number` |  |  |  |
| `class` | `string` |  |  | `''` |

### ShowPage

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ShowPage.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `resourceName` | `string` | yes |  |  |
| `rendering` | `ResourceRendering` |  |  |  |
| `id` | `string \| number` | yes |  |  |
| `layout` | `'list' \| 'grid'` |  |  | `'list'` |
| `columns` | `1 \| 2 \| 3 \| 4` |  |  | `2` |
| `bordered` | `boolean` |  |  | `false` |
| `headerActions` | `Snippet` |  |  |  |
| `children` | `Snippet` |  |  |  |
| `class` | `string` |  |  | `''` |
| `returnTo` | `string` |  |  |  |
| `onBack` | `() => void` |  |  |  |

### Sidebar

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Sidebar.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `collapsed` | `boolean` | yes |  |  |
| `identity` | `Identity \| null` | yes |  |  |
| `title` | `string` | yes |  |  |
| `onToggle` | `() => void` | yes |  |  |
| `onLogout` | `() => void` | yes |  |  |
| `menu` | `MenuItem[]` |  |  |  |
| `rawMenu` | `MenuItem[]` |  |  |  |
| `routeMode` | `'hash' \| 'path' \| 'auto'` |  |  | `'auto'` |
| `searchable` | `boolean` |  |  | `false` |
| `accordion` | `boolean` |  |  | `false` |
| `loading` | `boolean` |  |  | `false` |
| `resizable` | `boolean` |  |  | `true` |
| `siderMenuType` | `'sub' \| 'group'` |  |  | `'sub'` |
| `menuHeader` | `Snippet<[{ collapsed: boolean }]>` |  |  |  |
| `menuFooter` | `Snippet<[{ collapsed: boolean }]>` |  |  |  |
| `menuExtraRender` | `Snippet<[{ collapsed: boolean }]>` |  |  |  |
| `collapsedButtonRender` | `Snippet<[{ collapsed: boolean; toggle: () => void }]> \| false` |  |  |  |

### SkeletonImage

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/SkeletonImage.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `size` | `'small' \| 'default' \| 'large' \| number` |  |  | `'default'` |
| `shape` | `'square' \| 'circle'` |  |  | `'square'` |
| `active` | `boolean` |  |  |  |
| `animation` | `boolean` |  |  | `true` |
| `class` | `string` |  |  | `''` |
| `ref` | `unknown` |  | $bindable | `null` |
| `style` | `unknown` |  |  |  |

### SkeletonNode

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/SkeletonNode.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `size` | `'small' \| 'default' \| 'large' \| number` |  |  | `'default'` |
| `shape` | `'square' \| 'round' \| 'circle'` |  |  | `'square'` |
| `active` | `boolean` |  |  |  |
| `animation` | `boolean` |  |  | `true` |
| `class` | `string` |  |  | `''` |
| `ref` | `unknown` |  | $bindable | `null` |
| `style` | `unknown` |  |  |  |
| `children` | `unknown` |  |  |  |

### Slider

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Slider.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `value` | `number \| [number, number] \| RangeSliderValue` |  | $bindable |  |
| `defaultValue` | `number \| [number, number] \| RangeSliderValue` |  |  | `0` |
| `range` | `boolean` |  |  | `false` |
| `draggableTrack` | `boolean` |  |  | `false` |
| `vertical` | `boolean` |  |  | `false` |
| `showTicks` | `boolean` |  |  | `false` |
| `showInput` | `boolean` |  |  | `false` |
| `formatTooltip` | `((value: number) => string)` |  |  |  |
| `min` | `number` |  |  | `0` |
| `max` | `number` |  |  | `100` |
| `step` | `number \| null` |  |  | `1` |
| `id` | `string` |  |  |  |
| `name` | `string` |  |  |  |
| `disabled` | `boolean` |  |  | `false` |
| `required` | `boolean` |  |  | `false` |
| `invalid` | `boolean` |  |  | `false` |
| `describedby` | `string` |  |  |  |
| `ariaLabel` | `string` |  |  |  |
| `showValue` | `boolean` |  |  | `false` |
| `tooltipVisible` | `boolean` |  |  | `undefined` |
| `reverse` | `boolean` |  |  | `false` |
| `marks` | `Record<number, string>` |  |  |  |
| `class` | `string` |  |  | `''` |
| `onChange` | `((value: number) => void)` |  |  |  |
| `onchange` | `((value: number) => void)` |  |  |  |
| `onRangeChange` | `((value: RangeSliderValue) => void)` |  |  |  |

### SliderCaptcha

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/SliderCaptcha.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `width` | `number` |  |  | `320` |
| `height` | `number` |  |  | `160` |
| `puzzleSize` | `number` |  |  | `42` |
| `tolerance` | `number` |  |  | `5` |
| `minTimeMs` | `number` |  |  | `200` |
| `maxTimeMs` | `number` |  |  | `10000` |
| `bgImage` | `string` |  |  |  |
| `text` | `string` |  |  |  |
| `successText` | `string` |  |  |  |
| `failText` | `string` |  |  |  |
| `disabled` | `boolean` |  |  | `false` |
| `verified` | `boolean` |  | $bindable | `false` |
| `class` | `string` |  |  | `''` |
| `onsuccess` | `((result: SliderCaptchaResult) => void)` |  |  |  |
| `onverify` | `((verified: boolean) => void)` |  |  |  |
| `onfail` | `(() => void)` |  |  |  |
| `onrefresh` | `(() => void)` |  |  |  |

### Space

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Space.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `direction` | `'horizontal' \| 'vertical'` |  |  | `'horizontal'` |
| `size` | `SpaceSize \| [SpaceSize, SpaceSize]` |  |  | `'sm'` |
| `align` | `'start' \| 'center' \| 'end' \| 'baseline' \| 'stretch' \| 'top' \| 'middle' \| 'bottom'` |  |  | `'center'` |
| `justify` | `'start' \| 'center' \| 'end' \| 'between' \| 'around' \| 'evenly' \| 'space-between' \| 'space-around' \| 'space-ev...` |  |  | `'start'` |
| `wrap` | `boolean` |  |  | `false` |
| `inline` | `boolean` |  |  | `false` |
| `split` | `Snippet` |  |  |  |
| `class` | `string` |  |  | `''` |
| `children` | `Snippet` |  |  |  |

### SpaceCompact

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/SpaceCompact.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `direction` | `'horizontal' \| 'vertical'` |  |  | `'horizontal'` |
| `block` | `boolean` |  |  | `false` |
| `size` | `'mini' \| 'small' \| 'default' \| 'large'` |  |  | `'default'` |
| `class` | `string` |  |  | `''` |
| `children` | `Snippet` |  |  |  |

### SpeedometerGauge

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/GaugeChart.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `value` | `number` | yes |  |  |
| `min` | `number` |  |  | `0` |
| `max` | `number` |  |  | `100` |
| `unit` | `string` |  |  | `''` |
| `label` | `string` |  |  |  |
| `subtext` | `string` |  |  |  |
| `type` | `GaugeType` |  |  | `'half'` |
| `mode` | `GaugeMode` |  |  | `'progress'` |
| `thresholds` | `GaugeThreshold[]` |  |  |  |
| `target` | `number` |  |  |  |
| `targetLabel` | `string` |  |  |  |
| `ticks` | `number \| number[]` |  |  | `5` |
| `showTicks` | `boolean` |  |  | `true` |
| `showTickLabels` | `boolean` |  |  | `true` |
| `size` | `'sm' \| 'md' \| 'lg' \| number` |  |  | `'md'` |
| `thickness` | `number` |  |  | `14` |
| `strokeWidth` | `number` |  |  |  |
| `format` | `((val: number) => string)` |  |  |  |
| `formatter` | `((val: number) => string)` |  |  |  |
| `color` | `string` |  |  |  |
| `showBadge` | `boolean` |  |  | `true` |
| `bordered` | `boolean` |  |  | `true` |
| `showTooltip` | `boolean` |  |  | `true` |
| `class` | `string` |  |  | `''` |
| `locale` | `string` |  |  |  |
| `loading` | `boolean` |  |  | `false` |
| `error` | `string \| boolean \| Error \| null` |  |  | `null` |
| `footer` | `Snippet` |  |  |  |

### Spin

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Spin.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `loading` | `boolean` |  |  | `true` |
| `spinning` | `boolean` |  |  |  |
| `fullscreen` | `boolean` |  |  | `false` |
| `percent` | `number \| "auto"` |  |  |  |
| `tip` | `string \| Snippet` |  |  | `""` |
| `size` | `SpinSize` |  |  | `"default"` |
| `dot` | `boolean` |  |  | `false` |
| `icon` | `Snippet` |  |  |  |
| `element` | `Snippet` |  |  |  |
| `delay` | `number` |  |  | `0` |
| `class` | `string` |  |  | `""` |
| `children` | `Snippet` |  |  |  |

### Split

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/SplitPaneLayout.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `direction` | `'horizontal' \| 'vertical'` |  |  | `'horizontal'` |
| `initialRatio` | `number` |  |  | `0.3` |
| `minRatio` | `number` |  |  | `0.15` |
| `maxRatio` | `number` |  |  | `0.85` |
| `pane1` | `Snippet` |  |  |  |
| `pane2` | `Snippet` |  |  |  |
| `class` | `string` |  |  | `''` |

### SplitNavigationRail

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/SplitNavigationRail.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `items` | `MenuItem[]` | yes |  |  |
| `activeRootName` | `string \| null` |  |  | `null` |
| `onSelectRoot` | `(item: MenuItem) => void` | yes |  |  |
| `label` | `string` |  |  | `'Primary navigation'` |

### SplitPaneLayout

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/SplitPaneLayout.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `direction` | `'horizontal' \| 'vertical'` |  |  | `'horizontal'` |
| `initialRatio` | `number` |  |  | `0.3` |
| `minRatio` | `number` |  |  | `0.15` |
| `maxRatio` | `number` |  |  | `0.85` |
| `pane1` | `Snippet` |  |  |  |
| `pane2` | `Snippet` |  |  |  |
| `class` | `string` |  |  | `''` |

### Splitter

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Splitter.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `layout` | `'horizontal' \| 'vertical'` |  |  | `'horizontal'` |
| `lazy` | `boolean` |  |  | `false` |
| `onResize` | `((sizes: number[]) => void)` |  |  |  |
| `children` | `Snippet` |  |  |  |
| `class` | `string` |  |  | `''` |

### SplitterPanel

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/SplitterPanel.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `defaultSize` | `number` |  |  |  |
| `min` | `number` |  |  | `10` |
| `max` | `number` |  |  | `90` |
| `collapsible` | `boolean` |  |  | `false` |
| `children` | `Snippet` |  |  |  |
| `class` | `string` |  |  | `''` |

### Statistic

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Statistic.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `title` | `string \| Snippet` |  |  |  |
| `tip` | `string \| Snippet` |  |  |  |
| `tooltip` | `string \| Snippet` |  |  |  |
| `value` | `number \| string` | yes |  |  |
| `precision` | `number` |  |  | `0` |
| `prefix` | `string \| Snippet` |  |  |  |
| `suffix` | `string \| Snippet` |  |  |  |
| `extra` | `string \| Snippet` |  |  |  |
| `groupSeparator` | `boolean \| string` |  |  | `false` |
| `separator` | `string` |  |  |  |
| `decimalSeparator` | `string` |  |  | `'.'` |
| `trend` | `'up' \| 'down' \| 'neutral'` |  |  |  |
| `trendLabel` | `string` |  |  |  |
| `loading` | `boolean` |  |  | `false` |
| `countUp` | `boolean` |  |  | `false` |
| `countFrom` | `number` |  |  | `0` |
| `duration` | `number` |  |  | `600` |
| `valueStyle` | `string` |  |  |  |
| `class` | `string` |  |  | `''` |
| `formatter` | `Snippet<[{ value: number \| string; formatted: string }]>` |  |  |  |
| `children` | `Snippet` |  |  |  |

### StatisticCard

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/StatisticCard.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `title` | `string \| Snippet` |  |  |  |
| `tip` | `string` |  |  |  |
| `tooltip` | `string` |  |  |  |
| `value` | `string \| number` |  |  | `0` |
| `prefix` | `string` |  |  |  |
| `suffix` | `string` |  |  |  |
| `precision` | `number` |  |  |  |
| `loading` | `boolean` |  |  | `false` |
| `trends` | `StatisticTrendItem[]` |  |  | `[]` |
| `extra` | `Snippet` |  |  |  |
| `chart` | `Snippet` |  |  |  |
| `chartPlacement` | `'left' \| 'right' \| 'bottom'` |  |  | `'bottom'` |
| `colSpan` | `number \| string` |  |  |  |
| `footer` | `Snippet` |  |  |  |
| `children` | `Snippet` |  |  |  |
| `size` | `'default' \| 'small'` |  |  | `'default'` |
| `class` | `string` |  |  | `''` |

### StatisticCardGroup

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/StatisticCardGroup.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `title` | `string` |  |  |  |
| `direction` | `'row' \| 'column'` |  |  | `'row'` |
| `bordered` | `boolean` |  |  | `true` |
| `divided` | `boolean` |  |  | `true` |
| `extra` | `Snippet` |  |  |  |
| `children` | `Snippet` |  |  |  |
| `class` | `string` |  |  | `''` |

### StatisticTimer

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/StatisticTimer.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `type` | `'countdown' \| 'countup'` |  |  | `'countdown'` |
| `value` | `number \| Date` |  |  | `0` |
| `format` | `string` |  |  | `'HH:mm:ss'` |
| `title` | `string \| Snippet` |  |  |  |
| `prefix` | `Snippet` |  |  |  |
| `suffix` | `Snippet` |  |  |  |
| `class` | `string` |  |  | `''` |
| `onfinish` | `() => void` |  |  |  |
| `onchange` | `(remainingMs: number) => void` |  |  |  |
| `onChange` | `(remainingMs: number) => void` |  |  |  |

### StatsCard

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/StatsCard.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `label` | `string` | yes |  |  |
| `value` | `string \| number` | yes |  |  |
| `icon` | `import('svelte').Component<{ class?: string }>` |  |  |  |
| `trend` | `{ value: number; label?: string }` |  |  |  |
| `loading` | `boolean` |  |  | `false` |
| `color` | `ColorVariant` |  |  | `'primary'` |
| `variant` | `StyleVariant` |  |  | `'default'` |
| `footer` | `Snippet` |  |  |  |
| `class` | `string` |  |  | `''` |

### StatusBadge

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/StatusBadge.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `status` | `Status` | yes |  |  |
| `label` | `string` |  |  | `status` |
| `class` | `string` |  |  | `''` |

### StatusPill

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/StatusPill.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `label` | `string` | yes |  |  |
| `tone` | `StatusPillTone` |  |  | `'neutral'` |
| `class` | `string` |  |  | `''` |

### StatusTabs

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/StatusTabs.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `items` | `StatusTabItem[]` |  |  | `[]` |
| `value` | `string` |  | $bindable | `items[0]?.key ?? ''` |
| `variant` | `'pills' \| 'underline' \| 'segmented'` |  |  | `'pills'` |
| `onchange` | `(key: string) => void` |  |  |  |
| `class` | `string` |  |  | `''` |

### StepForm

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/StepForm.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `steps` | `FormStep[]` | yes |  |  |
| `currentStep` | `number` |  | $bindable | `0` |
| `onstepchange` | `(newStep: number, prevStep: number) => boolean \| Promise<boolean>` |  |  |  |
| `onfinish` | `() => void \| Promise<void>` |  |  |  |
| `oncancel` | `() => void` |  |  |  |
| `submitText` | `string` |  |  |  |
| `nextText` | `string` |  |  |  |
| `prevText` | `string` |  |  |  |
| `isSubmitting` | `boolean` |  |  | `false` |
| `class` | `string` |  |  | `''` |
| `children` | `Snippet` |  |  |  |
| `stepContent` | `Snippet<[number]>` |  |  |  |

### StepFormTemplate

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/templates/StepFormTemplate.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `title` | `string` | yes |  |  |
| `description` | `string` |  |  |  |
| `actions` | `Snippet` |  |  |  |
| `steps` | `FormStep[]` | yes |  |  |
| `currentStep` | `number` |  | $bindable | `0` |
| `children` | `Snippet` |  |  |  |
| `stepContent` | `Snippet<[number]>` |  |  |  |
| `stepFields` | `StepTemplateField[][]` |  |  |  |
| `values` | `Record<string, unknown>` |  | $bindable | `{}` |
| `onstepchange` | `(newStep: number, prevStep: number) => boolean \| Promise<boolean>` |  |  |  |
| `onfinish` | `() => void \| Promise<void>` |  |  |  |
| `oncancel` | `() => void` |  |  |  |
| `submitText` | `string` |  |  | `'Submit'` |
| `nextText` | `string` |  |  | `'Next step'` |
| `prevText` | `string` |  |  | `'Previous step'` |
| `isSubmitting` | `boolean` |  |  | `false` |
| `pageId` | `string` |  |  | `'step-form'` |
| `width` | `'narrow' \| 'default' \| 'wide'` |  |  | `'default'` |

### Steps

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Steps.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `current` | `number` |  |  | `0` |
| `items` | `StepItem[]` | yes |  |  |
| `direction` | `'horizontal' \| 'vertical'` |  |  | `'horizontal'` |
| `labelPlacement` | `'horizontal' \| 'vertical'` |  |  | `'horizontal'` |
| `type` | `'default' \| 'line' \| 'dot' \| 'arrow' \| 'navigation' \| 'inline'` |  |  | `'default'` |
| `size` | `'default' \| 'small' \| 'mini' \| 'large'` |  |  | `'default'` |
| `status` | `'wait' \| 'process' \| 'finish' \| 'error'` |  |  | `'process'` |
| `percent` | `number` |  |  |  |
| `lineless` | `boolean` |  |  | `false` |
| `clickable` | `boolean` |  |  | `false` |
| `changeable` | `boolean` |  |  | `false` |
| `class` | `string` |  |  | `''` |
| `onchange` | `(index: number) => void` |  |  |  |
| `onChange` | `(index: number) => void` |  |  |  |

### StepsForm

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/StepsForm.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `resourceName` | `string` |  |  |  |
| `id` | `string \| number` |  |  |  |
| `mode` | `'create' \| 'edit'` |  |  | `'create'` |
| `steps` | `StepDef[]` | yes |  |  |
| `current` | `number` |  | $bindable | `undefined` |
| `initialValues` | `Record<string, unknown>` |  |  | `{}` |
| `containerStyle` | `string` |  |  |  |
| `formMapRef` | `((ref: { getValues: () => Record<string, unknown>; setValues: (patch: Record<string, unknown>) => void; res...` |  |  |  |
| `stepsRender` | `Snippet<[{ steps: StepDef[]; current: number; goto: (index: number) => void }]>` |  |  |  |
| `stepFormRender` | `Snippet<[{ step: StepDef; index: number; values: Record<string, unknown>; setValue: (key: string, val: unkn...` |  |  |  |
| `onFinish` | `\| ((values: Record<string, unknown>) => boolean \| Promise<boolean>) \| ((values: Record<string, unknown>) =>...` |  |  |  |
| `onSuccess` | `(() => void)` |  |  |  |
| `onStepChange` | `((step: number) => void)` |  |  |  |
| `onStepFinish` | `(stepIndex: number, values: Record<string, unknown>) => Promise<boolean> \| boolean` |  |  |  |
| `submitter` | `Snippet<[{ step: number; total: number; prev: () => void; next: () => void; submit: () => void; submitting:...` |  |  |  |

### StepWizard

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/StepWizard.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `steps` | `StepWizardItem[]` | yes |  |  |
| `currentStep` | `number` |  | $bindable | `0` |
| `draft` | `Record<string, unknown>` |  | $bindable | `{}` |
| `direction` | `'horizontal' \| 'vertical'` |  |  | `'horizontal'` |
| `status` | `StepWizardStatus` |  |  | `'process'` |
| `clickable` | `boolean` |  |  | `true` |
| `storageKey` | `string` |  |  |  |
| `showProgress` | `boolean` |  |  | `true` |
| `beforeNext` | `\| ((stepIndex: number, step: StepWizardItem, draft: Record<string, unknown>) => Promise<boolean> \| boolean)` |  |  |  |
| `onStepChange` | `((newStep: number, prevStep: number) => void)` |  |  |  |
| `onFinish` | `((draft: Record<string, unknown>) => Promise<void> \| void)` |  |  |  |
| `onCancel` | `(() => void)` |  |  |  |
| `onDraftRestore` | `((restored: { currentStep: number; draft: Record<string, unknown> }) => void)` |  |  |  |
| `submitText` | `string` |  |  |  |
| `nextText` | `string` |  |  |  |
| `prevText` | `string` |  |  |  |
| `cancelText` | `string` |  |  |  |
| `isSubmitting` | `boolean` |  |  | `false` |
| `class` | `string` |  |  | `''` |
| `stepContent` | `Snippet<[{ step: StepWizardItem; index: number; draft: Record<string, unknown>; setDraft: (patch: Record<st...` |  |  |  |
| `children` | `Snippet` |  |  |  |

### StockChart

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/StockChart.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `data` | `StockDatum[]` |  |  | `[]` |
| `height` | `number` |  |  | `320` |
| `maPeriods` | `number[]` |  |  | `[5, 10, 20]` |
| `hollowBullish` | `boolean` |  |  | `true` |
| `showVolume` | `boolean` |  |  | `true` |
| `showTooltip` | `boolean` |  |  | `true` |
| `showZoomControls` | `boolean` |  |  | `true` |
| `slider` | `boolean` |  |  |  |
| `brush` | `boolean` |  |  | `false` |
| `showExport` | `boolean` |  |  | `false` |
| `exportFilename` | `string` |  |  | `'stock-chart'` |
| `loading` | `boolean` |  |  | `false` |
| `error` | `string \| boolean \| Error \| null` |  |  | `null` |
| `emptyText` | `string` |  |  |  |
| `locale` | `string` |  |  |  |
| `onSelect` | `(datum: StockDatum, index: number) => void` |  |  |  |
| `class` | `string` |  |  | `''` |

### SubMenu

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/SubMenu.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `id` | `string` |  |  |  |
| `key` | `string` |  |  |  |
| `name` | `string` |  |  |  |
| `title` | `string \| Snippet` |  |  |  |
| `label` | `string` |  |  |  |
| `disabled` | `boolean` |  |  | `false` |
| `defaultOpen` | `boolean` |  |  | `false` |
| `icon` | `Snippet` |  |  |  |
| `expandIcon` | `Snippet` |  |  |  |
| `class` | `string` |  |  | `''` |
| `children` | `Snippet` |  |  |  |

### SunburstChart

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/SunburstChart.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `data` | `SunburstNode` | yes |  |  |
| `height` | `number` |  |  | `280` |
| `width` | `number` |  |  | `480` |
| `maxDepth` | `number` |  |  | `3` |
| `showTooltip` | `boolean` |  |  | `true` |
| `locale` | `string` |  |  |  |
| `format` | `(value: number) => string` |  |  | `(value: number) => value.toLocaleString()` |
| `class` | `string` |  |  | `''` |
| `onselect` | `(node: SunburstNode) => void` |  |  |  |

### SvadminLogo

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/SvadminLogo.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `size` | `number` |  |  | `34` |
| `onDark` | `boolean` |  |  | `false` |

### SystemErrorState

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/SystemErrorState.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `status` | `'404' \| '500'` |  |  | `'404'` |
| `title` | `string` |  |  |  |
| `description` | `string` |  |  |  |
| `action` | `Snippet` |  |  |  |

### TabBar

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/WorkspaceTabBar.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `items` | `WorkspaceTabItem[]` | yes |  |  |
| `activeId` | `string` | yes |  |  |
| `onselect` | `(item: WorkspaceTabItem) => void` |  |  |  |
| `variant` | `'segmented' \| 'pill' \| 'underline'` |  |  | `'segmented'` |
| `ariaLabel` | `string` |  |  | `'Workspace tabs'` |
| `class` | `string` |  |  | `''` |

### TableSummary

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/TableSummary.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `columns` | `TableSummaryColumn[]` | yes |  |  |
| `data` | `Record<string, unknown>[]` |  |  | `[]` |
| `aggregations` | `Record<string, AggregationType>` |  |  | `{}` |
| `title` | `string` |  |  | `'Total'` |
| `titleColumnKey` | `string` |  |  |  |
| `prefix` | `Record<string, string>` |  |  | `{}` |
| `suffix` | `Record<string, string>` |  |  | `{}` |
| `precision` | `Record<string, number>` |  |  | `{}` |
| `class` | `string` |  |  | `''` |

### TableToolbar

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/TableToolbar.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `title` | `string` |  |  |  |
| `description` | `string` |  |  |  |
| `columns` | `ColumnItem[]` |  | $bindable | `[]` |
| `density` | `"default" \| "compact"` |  | $bindable | `"default"` |
| `loading` | `boolean` |  |  | `false` |
| `storageKey` | `string` |  |  |  |
| `columnPresets` | `ColumnPreset[]` |  |  | `[]` |
| `fullscreenTarget` | `HTMLElement \| null` |  |  |  |
| `showRefresh` | `boolean` |  |  | `true` |
| `showDensity` | `boolean` |  |  | `true` |
| `showColumns` | `boolean` |  |  | `true` |
| `showFullscreen` | `boolean` |  |  | `true` |
| `onrefresh` | `() => void` |  |  |  |
| `ondensitychange` | `(density: "default" \| "compact") => void` |  |  |  |
| `oncolumnschange` | `(columns: ColumnItem[]) => void` |  |  |  |
| `actions` | `Snippet` |  |  |  |
| `extra` | `Snippet` |  |  |  |
| `children` | `Snippet` |  |  |  |
| `class` | `string` |  |  | `""` |

### TableTransfer

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/TableTransfer.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `dataSource` | `TransferItem[]` |  |  | `[]` |
| `targetKeys` | `(string \| number)[]` |  | $bindable | `[]` |
| `defaultTargetKeys` | `(string \| number)[]` |  |  |  |
| `titles` | `[string, string]` |  |  | `['源列表', '目标列表']` |
| `columns` | `TableTransferColumn[]` |  |  | `[ { dataIndex: 'title', title: 'Name' }, { dataIndex: 'description', title: 'Description' }, ]` |
| `leftColumns` | `TableTransferColumn[]` |  |  |  |
| `rightColumns` | `TableTransferColumn[]` |  |  |  |
| `searchable` | `boolean` |  |  | `true` |
| `showSearch` | `boolean` |  |  |  |
| `oneWay` | `boolean` |  |  | `false` |
| `disabled` | `boolean` |  |  | `false` |
| `pagination` | `boolean \| { pageSize?: number }` |  |  | `false` |
| `class` | `string` |  |  | `''` |
| `onChange` | `( nextTargetKeys: (string \| number)[], direction: 'left' \| 'right', moveKeys: (string \| number)[], ) => void` |  |  |  |
| `onchange` | `( nextTargetKeys: (string \| number)[], direction: 'left' \| 'right', moveKeys: (string \| number)[], ) => void` |  |  |  |

### Tag

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Tag.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `variant` | `BadgeVariant` |  |  | `"secondary"` |
| `color` | `TagColor` |  |  |  |
| `size` | `TagSize` |  |  |  |
| `shape` | `TagShape` |  |  | `"square"` |
| `bordered` | `boolean` |  |  | `true` |
| `closable` | `boolean` |  |  | `false` |
| `checkable` | `boolean` |  |  | `false` |
| `checked` | `boolean` |  |  |  |
| `defaultChecked` | `boolean` |  |  | `false` |
| `visible` | `boolean` |  |  |  |
| `defaultVisible` | `boolean` |  |  | `true` |
| `disabled` | `boolean` |  |  | `false` |
| `loading` | `boolean` |  |  | `false` |
| `closeLabel` | `string` |  |  | `"Remove tag"` |
| `icon` | `Snippet` |  |  |  |
| `class` | `string` |  |  |  |
| `children` | `Snippet` |  |  |  |
| `onclose` | `(event: MouseEvent) => void` |  |  |  |
| `onClose` | `(event: MouseEvent) => void` |  |  |  |
| `afterClose` | `() => void` |  |  |  |
| `onchange` | `(checked: boolean) => void` |  |  |  |
| `onChange` | `(checked: boolean) => void` |  |  |  |

### TagField

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/fields/TagField.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `value` | `string \| string[] \| null` | yes |  |  |
| `colorMap` | `Record<string, TagTone \| string>` |  |  |  |
| `tone` | `TagTone` |  |  |  |
| `variant` | `'secondary' \| 'outline' \| 'default' \| 'destructive'` |  |  | `'secondary'` |
| `size` | `'sm' \| 'default'` |  |  | `'default'` |
| `clickable` | `boolean` |  |  | `false` |
| `onclick` | `(tag: string) => void` |  |  |  |
| `nullLabel` | `string` |  |  | `'—'` |
| `class` | `string` |  |  | `''` |

### TagSelect

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/TagSelect.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `options` | `readonly TagSelectOption[]` | yes |  |  |
| `value` | `string[]` |  | $bindable | `[]` |
| `label` | `string` |  |  |  |
| `expandable` | `boolean` |  |  | `true` |
| `defaultExpanded` | `boolean` |  |  | `false` |
| `hideCheckAll` | `boolean` |  |  | `false` |
| `allLabel` | `string` |  |  |  |
| `expandText` | `string` |  |  |  |
| `collapseText` | `string` |  |  |  |
| `onchange` | `(nextValue: string[]) => void` |  |  |  |
| `class` | `string` |  |  | `''` |

### TagsInput

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/TagsInput.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `value` | `string[]` |  | $bindable |  |
| `defaultValue` | `string[]` |  |  | `[]` |
| `name` | `string` |  |  |  |
| `placeholder` | `string` |  |  | `'Add a tag'` |
| `separator` | `string` |  |  | `','` |
| `tokenSeparators` | `string[]` |  |  |  |
| `dragToSort` | `boolean` |  |  | `false` |
| `saveOnBlur` | `boolean` |  |  | `false` |
| `validate` | `((input: string, values: string[]) => boolean \| string)` |  |  |  |
| `renderTag` | `Snippet<[{ value: string; index: number; closable: boolean; onClose: () => void }]>` |  |  |  |
| `prefix` | `string \| Snippet` |  |  |  |
| `suffix` | `string \| Snippet` |  |  |  |
| `addBefore` | `string \| Snippet` |  |  |  |
| `addAfter` | `string \| Snippet` |  |  |  |
| `maxItems` | `number` |  |  |  |
| `maxTagCount` | `number` |  |  |  |
| `allowClear` | `boolean` |  |  | `false` |
| `disabled` | `boolean` |  |  |  |
| `readonly` | `boolean` |  |  | `false` |
| `size` | `'mini' \| 'small' \| 'default' \| 'large'` |  |  |  |
| `status` | `'error' \| 'warning' \| 'normal'` |  |  | `'normal'` |
| `required` | `boolean` |  |  | `false` |
| `invalid` | `boolean` |  |  | `false` |
| `ariaInvalid` | `boolean \| 'true' \| 'false'` |  |  |  |
| `aria-invalid` | `boolean \| 'true' \| 'false'` |  |  |  |
| `describedby` | `string` |  |  |  |
| `ariaLabel` | `string` |  |  |  |
| `class` | `string` |  |  | `''` |
| `onchange` | `((value: string[]) => void)` |  |  |  |
| `'aria-invalid'` | `unknown` |  |  |  |

### TaskDetails

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/TaskDetails.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `task` | `TaskRecord` |  |  |  |
| `taskId` | `string` |  |  |  |
| `taskProvider` | `TaskProvider<TaskRecord>` |  |  | `getTaskProvider({ optional: true }) ?? undefined` |
| `title` | `string` |  |  |  |
| `useProviderData` | `boolean` |  |  | `!task && !!taskId` |
| `queryOptions` | `{ enabled?: boolean; staleTime?: number; gcTime?: number; refetchOnWindowFocus?: boolean; refetchInterval?:...` |  |  |  |

### TaskList

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/TaskList.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `tasks` | `TaskRecord[]` |  |  |  |
| `taskProvider` | `TaskProvider<TaskRecord>` |  |  | `getTaskProvider({ optional: true }) ?? undefined` |
| `params` | `Record<string, unknown>` |  |  |  |
| `dlq` | `boolean` |  |  | `false` |
| `title` | `string` |  |  |  |
| `emptyText` | `string` |  |  |  |
| `showActions` | `boolean` |  |  | `true` |
| `showProgress` | `boolean` |  |  | `true` |
| `useProviderData` | `boolean` |  |  | `!tasks` |
| `queryOptions` | `{ enabled?: boolean; staleTime?: number; gcTime?: number; refetchOnWindowFocus?: boolean; refetchInterval?:...` |  |  |  |
| `onSelect` | `(task: TaskRecord) => void` |  |  |  |

### TaskProgressBar

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/TaskProgressBar.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `value` | `number` |  |  | `0` |
| `label` | `string` |  |  | `'Progress'` |
| `showLabel` | `boolean` |  |  | `true` |

### TaskQueueDrawer

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/TaskQueueDrawer.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |
| `taskProvider` | `TaskProvider<TaskRecord>` |  |  |  |
| `title` | `string` |  |  |  |
| `initialTab` | `TaskTab` |  |  | `'tasks'` |

### TaskStatusBadge

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/TaskStatusBadge.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `status` | `string` |  |  | `'pending'` |
| `showIcon` | `boolean` |  |  | `true` |
| `class` | `string` |  |  | `''` |

### TeamCard

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/TeamCard.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `team` | `TeamSummary` | yes |  |  |
| `onjoin` | `() => void` |  |  |  |
| `onclick` | `() => void` |  |  |  |
| `class` | `string` |  |  | `''` |

### TeamMembersPage

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/account/TeamMembersPage.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `memberProvider` | `MemberDirectoryProvider` |  |  |  |

### TeamsShowcase

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/profile/TeamsShowcase.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `teams` | `Team[]` |  |  | `[]` |

### TemplatePageShell

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/templates/TemplatePageShell.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `title` | `string` | yes |  |  |
| `eyebrow` | `string` |  |  |  |
| `description` | `string` |  |  |  |
| `actions` | `Snippet` |  |  |  |
| `metrics` | `Snippet` |  |  |  |
| `toolbar` | `Snippet` |  |  |  |
| `primary` | `Snippet` | yes |  |  |
| `secondary` | `Snippet` |  |  |  |
| `footer` | `Snippet` |  |  |  |
| `pageId` | `string` |  |  | `'template'` |
| `width` | `'narrow' \| 'default' \| 'wide'` |  |  | `'default'` |
| `primaryLabel` | `string` |  |  |  |
| `secondaryLabel` | `string` |  |  |  |
| `class` | `string` |  |  | `''` |

### TenantSwitcher

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/TenantSwitcher.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `tenants` | `Tenant[]` |  |  | `[]` |
| `currentTenantId` | `string` |  | $bindable | `undefined as string \| undefined` |
| `collapsed` | `boolean` |  |  | `false` |
| `onSwitch` | `(tenantId: string) => void` |  |  |  |
| `headerSnippet` | `Snippet` |  |  |  |

### Text

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Text.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `type` | `'default' \| 'secondary' \| 'success' \| 'warning' \| 'danger' \| 'primary'` |  |  | `'default'` |
| `text` | `unknown` |  | $bindable | `''` |
| `editing` | `unknown` |  | $bindable | `false` |
| `class` | `unknown` |  |  | `''` |
| `children` | `unknown` |  |  |  |

### TextDiffViewer

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/TextDiffViewer.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `oldText` | `string` |  |  | `''` |
| `newText` | `string` |  |  | `''` |
| `oldTitle` | `string` |  |  | `'变更前 (Baseline)'` |
| `newTitle` | `string` |  |  | `'变更后 (Current)'` |
| `viewMode` | `DiffViewMode` |  |  | `'split'` |
| `showHeader` | `boolean` |  |  | `true` |
| `collapseUnchanged` | `boolean` |  |  | `false` |
| `contextLines` | `number` |  |  | `3` |
| `fontFamily` | `('mono' \| 'sans')` |  |  | `'mono'` |
| `maxHeight` | `string` |  |  |  |
| `class` | `string` |  |  | `''` |

### TextField

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/fields/TextField.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `value` | `string \| null` | yes |  |  |
| `maxLength` | `number` |  |  |  |

### ThemedTitle

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ThemedTitle.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `collapsed` | `boolean` |  |  | `false` |
| `icon` | `string` |  |  |  |
| `text` | `string` |  |  |  |
| `wrapperStyles` | `string` |  |  | `''` |

### ThemeSettingsDrawer

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ThemeSettingsDrawer.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `open` | `boolean` |  | $bindable | `false` |
| `showTrigger` | `boolean` |  |  | `true` |
| `title` | `string` |  |  |  |
| `description` | `string` |  |  |  |
| `triggerLabel` | `string` |  |  |  |

### Timeline

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Timeline.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `items` | `TimelineEntry[]` |  |  | `[]` |
| `mode` | `'vertical' \| 'horizontal' \| 'alternate' \| 'right'` |  |  | `'vertical'` |
| `direction` | `'horizontal' \| 'vertical'` |  |  |  |
| `labelPosition` | `'same' \| 'relative'` |  |  | `'same'` |
| `reverse` | `boolean` |  |  | `false` |
| `pending` | `boolean \| string \| Snippet` |  |  |  |
| `pendingDot` | `Snippet` |  |  |  |
| `label` | `string` |  |  | `'Timeline'` |
| `lineType` | `'solid' \| 'dashed' \| 'dotted'` |  |  | `'solid'` |
| `class` | `string` |  |  | `''` |
| `dot` | `Snippet<[TimelineEntry]>` |  |  |  |
| `children` | `Snippet<[TimelineEntry]> \| Snippet` |  |  |  |

### TimelineItem

- Package: `@svadmin/ui/primitives` · Source: `packages/ui/src/components/TimelineItem.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `label` | `string` |  |  |  |
| `time` | `string` |  |  |  |
| `title` | `string` |  |  |  |
| `description` | `string` |  |  |  |
| `tone` | `'neutral' \| 'info' \| 'success' \| 'warning' \| 'danger'` |  |  | `'neutral'` |
| `active` | `boolean` |  |  | `false` |
| `dot` | `Snippet` |  |  |  |
| `dotColor` | `string` |  |  |  |
| `lineType` | `'solid' \| 'dashed' \| 'dotted'` |  |  |  |
| `lineColor` | `string` |  |  |  |
| `side` | `'left' \| 'right'` |  |  |  |
| `class` | `string` |  |  | `''` |
| `children` | `Snippet` |  |  |  |

### TimelineItemNode

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/TimelineItem.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `label` | `string` |  |  |  |
| `time` | `string` |  |  |  |
| `title` | `string` |  |  |  |
| `description` | `string` |  |  |  |
| `tone` | `'neutral' \| 'info' \| 'success' \| 'warning' \| 'danger'` |  |  | `'neutral'` |
| `active` | `boolean` |  |  | `false` |
| `dot` | `Snippet` |  |  |  |
| `dotColor` | `string` |  |  |  |
| `lineType` | `'solid' \| 'dashed' \| 'dotted'` |  |  |  |
| `lineColor` | `string` |  |  |  |
| `side` | `'left' \| 'right'` |  |  |  |
| `class` | `string` |  |  | `''` |
| `children` | `Snippet` |  |  |  |

### TimePicker

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/TimePicker.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `value` | `string \| null` |  | $bindable | `null` |
| `defaultValue` | `string \| null` |  |  |  |
| `panel` | `boolean` |  |  | `true` |
| `disableConfirm` | `boolean` |  |  | `false` |
| `allowClear` | `boolean` |  |  | `true` |
| `showSecond` | `boolean` |  |  |  |
| `format` | `string` |  |  |  |
| `placeholder` | `string` |  |  |  |
| `hourStep` | `number` |  |  | `1` |
| `minuteStep` | `number` |  |  | `1` |
| `secondStep` | `number` |  |  | `1` |
| `use12Hours` | `boolean` |  |  | `false` |
| `locale` | `string` |  |  |  |
| `disabledHours` | `(() => number[])` |  |  |  |
| `disabledMinutes` | `((selectedHour: number) => number[])` |  |  |  |
| `disabledSeconds` | `((selectedHour: number, selectedMinute: number) => number[])` |  |  |  |
| `onchange` | `((value: string \| null) => void)` |  |  |  |
| `onChange` | `((value: string \| null) => void)` |  |  |  |
| `disabled` | `unknown` |  |  |  |
| `class` | `unknown` |  |  | `''` |

### TimePickerPanel

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/TimePickerPanel.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `value` | `string \| null` |  |  |  |
| `showSecond` | `boolean` |  |  | `true` |
| `hourStep` | `number` |  |  | `1` |
| `minuteStep` | `number` |  |  | `1` |
| `secondStep` | `number` |  |  | `1` |
| `use12Hours` | `boolean` |  |  | `false` |
| `locale` | `string` |  |  |  |
| `disabledHours` | `(() => number[])` |  |  |  |
| `disabledMinutes` | `((selectedHour: number) => number[])` |  |  |  |
| `disabledSeconds` | `((selectedHour: number, selectedMinute: number) => number[])` |  |  |  |
| `hideFooter` | `boolean` |  |  | `false` |
| `onchange` | `((value: string) => void)` |  |  |  |
| `onconfirm` | `((value: string) => void)` |  |  |  |

### TimeRangePicker

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/TimeRangePicker.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `value` | `TimeRangeValue \| null` |  | $bindable | `null` |
| `panel` | `boolean` |  |  | `true` |
| `disableConfirm` | `boolean` |  |  | `false` |
| `showSecond` | `boolean` |  |  | `true` |
| `hourStep` | `number` |  |  | `1` |
| `minuteStep` | `number` |  |  | `1` |
| `secondStep` | `number` |  |  | `1` |
| `use12Hours` | `boolean` |  |  | `false` |
| `allowClear` | `boolean` |  |  | `true` |
| `disabled` | `boolean` |  |  | `false` |
| `disabledHours` | `() => number[]` |  |  |  |
| `disabledMinutes` | `(selectedHour: number) => number[]` |  |  |  |
| `disabledSeconds` | `(selectedHour: number, selectedMinute: number) => number[]` |  |  |  |
| `locale` | `string` |  |  |  |
| `class` | `string` |  |  | `''` |
| `onchange` | `((value: TimeRangeValue) => void)` |  |  |  |
| `onChange` | `((value: TimeRangeValue) => void)` |  |  |  |

### TinyArea

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/TinyArea.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `data` | `number[]` |  |  | `[]` |
| `width` | `number` |  |  | `140` |
| `height` | `number` |  |  | `36` |
| `color` | `string` |  |  | `'var(--primary)'` |
| `strokeWidth` | `number` |  |  | `1.75` |
| `class` | `string` |  |  | `''` |

### TinyColumn

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/TinyColumn.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `data` | `number[]` |  |  | `[]` |
| `width` | `number` |  |  | `140` |
| `height` | `number` |  |  | `36` |
| `color` | `string` |  |  | `'var(--primary)'` |
| `class` | `string` |  |  | `''` |

### TinyLine

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/TinyLine.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `data` | `number[]` |  |  | `[]` |
| `width` | `number` |  |  | `140` |
| `height` | `number` |  |  | `36` |
| `color` | `string` |  |  | `'var(--primary)'` |
| `strokeWidth` | `number` |  |  | `1.75` |
| `class` | `string` |  |  | `''` |

### TinyProgress

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/TinyProgress.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `percent` | `number` |  |  | `0.65` |
| `width` | `number` |  |  | `140` |
| `height` | `number` |  |  | `14` |
| `color` | `string` |  |  | `'var(--primary)'` |
| `trackColor` | `string` |  |  | `'var(--muted)'` |
| `showLabel` | `boolean` |  |  | `false` |
| `label` | `string` |  |  |  |
| `locale` | `string` |  |  |  |
| `loading` | `boolean` |  |  | `false` |
| `class` | `string` |  |  | `''` |

### TinySparkline

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/TinySparkline.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `variant` | `'line' \| 'area' \| 'column' \| 'ring'` |  |  | `'line'` |
| `data` | `number[]` |  |  | `[]` |
| `percent` | `number` |  |  | `0.65` |
| `width` | `number` |  |  | `140` |
| `height` | `number` |  |  | `36` |
| `color` | `string` |  |  | `'var(--primary)'` |
| `strokeWidth` | `number` |  |  | `1.75` |
| `componentName` | `string` |  |  |  |
| `class` | `string` |  |  | `''` |

### Title

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Typography.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `level` | `TitleLevel` |  |  | `1` |
| `heading` | `TitleLevel` |  |  |  |
| `text` | `string` |  | $bindable | `''` |
| `type` | `TypographyType` |  |  | `'default'` |
| `bold` | `boolean` |  |  | `false` |
| `disabled` | `boolean` |  |  | `false` |
| `italic` | `boolean` |  |  | `false` |
| `underline` | `boolean` |  |  | `false` |
| `delete` | `boolean` |  |  | `false` |
| `mark` | `boolean` |  |  | `false` |
| `code` | `boolean` |  |  | `false` |
| `blockquote` | `boolean` |  |  | `false` |
| `spacing` | `'default' \| 'close'` |  |  | `'default'` |
| `copyable` | `boolean` |  |  | `false` |
| `editable` | `boolean` |  |  | `false` |
| `ellipsis` | `boolean \| TypographyEllipsisConfig` |  |  | `false` |
| `class` | `string` |  |  | `''` |
| `onchange` | `((text: string) => void)` |  |  |  |
| `oncopied` | `(text: string) => void` |  |  |  |
| `children` | `unknown` |  |  |  |

### Toast

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Toast.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `placement` | `'top' \| 'bottom'` |  |  |  |

### TooltipButton

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/TooltipButton.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `tooltip` | `string` | yes |  |  |
| `href` | `string` |  |  |  |
| `target` | `string` |  |  |  |
| `rel` | `string` |  |  |  |
| `variant` | `'default' \| 'destructive' \| 'outline' \| 'secondary' \| 'ghost' \| 'link'` |  |  | `'ghost'` |
| `size` | `'default' \| 'sm' \| 'lg' \| 'icon' \| 'icon-sm'` |  |  | `'icon'` |
| `side` | `'top' \| 'right' \| 'bottom' \| 'left'` |  |  | `'top'` |
| `color` | `string` |  |  |  |
| `class` | `string` |  |  | `''` |
| `onclick` | `(e: MouseEvent) => void` |  |  |  |
| `type` | `ButtonProps['type']` |  |  | `'button'` |
| `children` | `Snippet` | yes |  |  |
| `disabled` | `unknown` |  |  | `false` |
| `tabindex` | `unknown` |  |  |  |

### TopProgressBar

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/TopProgressBar.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `value` | `number \| null` |  |  |  |
| `indeterminate` | `boolean` |  |  | `false` |
| `height` | `number` |  |  | `3` |
| `fixed` | `boolean` |  |  | `true` |
| `ariaLabel` | `string` |  |  |  |
| `class` | `string` |  |  | `''` |

### Tour

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Tour.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `steps` | `TourStep[]` | yes |  |  |
| `open` | `boolean` |  | $bindable | `false` |
| `visible` | `boolean` |  |  |  |
| `defaultVisible` | `boolean` |  |  |  |
| `current` | `number` |  | $bindable | `0` |
| `defaultCurrent` | `number` |  |  |  |
| `mask` | `boolean` |  |  | `true` |
| `type` | `'default' \| 'primary'` |  |  | `'default'` |
| `title` | `string` |  |  | `'Guided tour'` |
| `nextText` | `string` |  |  |  |
| `previousText` | `string` |  |  |  |
| `finishText` | `string` |  |  |  |
| `skipText` | `string` |  |  |  |
| `onFinish` | `() => void` |  |  |  |
| `onfinish` | `() => void` |  |  |  |
| `onClose` | `() => void` |  |  |  |
| `onclose` | `() => void` |  |  |  |
| `onChange` | `(index: number) => void` |  |  |  |
| `onstepchange` | `(index: number) => void` |  |  |  |
| `storageKey` | `string` |  |  |  |
| `portal` | `boolean \| HTMLElement \| string` |  |  | `true` |
| `arrow` | `boolean` |  |  | `true` |
| `class` | `string` |  |  | `''` |
| `children` | `Snippet<[TourStep, number]>` |  |  |  |

### TourGuide

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Tour.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `steps` | `TourStep[]` | yes |  |  |
| `open` | `boolean` |  | $bindable | `false` |
| `visible` | `boolean` |  |  |  |
| `defaultVisible` | `boolean` |  |  |  |
| `current` | `number` |  | $bindable | `0` |
| `defaultCurrent` | `number` |  |  |  |
| `mask` | `boolean` |  |  | `true` |
| `type` | `'default' \| 'primary'` |  |  | `'default'` |
| `title` | `string` |  |  | `'Guided tour'` |
| `nextText` | `string` |  |  |  |
| `previousText` | `string` |  |  |  |
| `finishText` | `string` |  |  |  |
| `skipText` | `string` |  |  |  |
| `onFinish` | `() => void` |  |  |  |
| `onfinish` | `() => void` |  |  |  |
| `onClose` | `() => void` |  |  |  |
| `onclose` | `() => void` |  |  |  |
| `onChange` | `(index: number) => void` |  |  |  |
| `onstepchange` | `(index: number) => void` |  |  |  |
| `storageKey` | `string` |  |  |  |
| `portal` | `boolean \| HTMLElement \| string` |  |  | `true` |
| `arrow` | `boolean` |  |  | `true` |
| `class` | `string` |  |  | `''` |
| `children` | `Snippet<[TourStep, number]>` |  |  |  |

### Transfer

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Transfer.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `id` | `string` |  |  |  |
| `labelledby` | `string` |  |  |  |
| `describedby` | `string` |  |  |  |
| `invalid` | `boolean` |  |  | `false` |
| `dataSource` | `TransferItem[]` |  |  | `[]` |
| `data` | `TransferItem[]` |  |  |  |
| `targetKeys` | `(string \| number)[]` |  | $bindable | `[]` |
| `defaultTargetKeys` | `(string \| number)[]` |  |  |  |
| `selectedKeys` | `(string \| number)[]` |  | $bindable |  |
| `titles` | `[string, string]` |  |  |  |
| `titleText` | `[string, string]` |  |  |  |
| `operations` | `[string, string]` |  |  |  |
| `showSelectAll` | `boolean` |  |  | `true` |
| `searchable` | `boolean` |  |  | `true` |
| `showSearch` | `boolean` |  |  |  |
| `oneWay` | `boolean` |  |  | `false` |
| `simple` | `boolean` |  |  | `false` |
| `disabled` | `boolean` |  |  | `false` |
| `pagination` | `boolean \| { pageSize?: number }` |  |  | `false` |
| `filterOption` | `((query: string, item: TransferItem) => boolean)` |  |  |  |
| `class` | `string` |  |  |  |
| `footer` | `Snippet<[{ direction: 'left' \| 'right' }]>` |  |  |  |
| `children` | `Snippet<[TransferBodyContext]>` |  |  |  |
| `listBody` | `Snippet<[TransferBodyContext]>` |  |  |  |
| `onSelectChange` | `(( sourceSelectedKeys: (string \| number)[], targetSelectedKeys: (string \| number)[] ) => void)` |  |  |  |
| `onSearch` | `((direction: 'left' \| 'right', value: string) => void)` |  |  |  |
| `onChange` | `(( nextTargetKeys: (string \| number)[], direction: 'left' \| 'right', moveKeys: (string \| number)[] ) => void)` |  |  |  |
| `onchange` | `(( nextTargetKeys: (string \| number)[], direction: 'left' \| 'right', moveKeys: (string \| number)[] ) => void)` |  |  |  |
| `renderItem` | `Snippet<[{ item: TransferItem; direction: 'left' \| 'right' }]>` |  |  |  |

### Tree

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Tree.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `nodes` | `TreeNode[]` |  | $bindable | `[]` |
| `data` | `TreeNode[]` |  |  |  |
| `treeData` | `TreeNode[]` |  |  |  |
| `size` | `'mini' \| 'small' \| 'default' \| 'large'` |  |  | `'default'` |
| `blockNode` | `boolean` |  |  | `false` |
| `expandedKeys` | `string[]` |  | $bindable | `undefined` |
| `defaultExpandedKeys` | `string[]` |  |  |  |
| `selectedKeys` | `string[]` |  | $bindable | `[]` |
| `defaultSelectedKeys` | `string[]` |  |  |  |
| `checkedKeys` | `string[]` |  | $bindable | `[]` |
| `defaultCheckedKeys` | `string[]` |  |  |  |
| `checkable` | `boolean` |  |  | `false` |
| `checkStrictly` | `boolean` |  |  | `false` |
| `checkedStrategy` | `'all' \| 'parent' \| 'child'` |  |  | `'all'` |
| `selectable` | `boolean` |  |  | `true` |
| `actionOnClick` | `'expand' \| 'check'` |  |  |  |
| `expandOnDoubleClick` | `boolean` |  |  | `false` |
| `multiple` | `boolean` |  |  | `false` |
| `defaultExpandAll` | `boolean` |  |  | `false` |
| `showLine` | `boolean` |  |  | `false` |
| `draggable` | `boolean` |  |  | `false` |
| `allowDrop` | `(info: TreeDragInfo) => boolean` |  |  |  |
| `disabled` | `boolean` |  |  | `false` |
| `searchValue` | `string` |  |  | `''` |
| `filterTreeNode` | `(node: TreeNode, query: string) => boolean` |  |  |  |
| `highlightSearch` | `boolean` |  |  | `true` |
| `virtualized` | `boolean` |  |  | `false` |
| `virtualThreshold` | `number` |  |  | `50` |
| `itemHeight` | `number` |  |  | `32` |
| `viewportHeight` | `number` |  |  | `320` |
| `fieldNames` | `TreeFieldNames` |  |  |  |
| `loadChildren` | `(node: TreeNode) => Promise<TreeNode[]>` |  |  |  |
| `loadMore` | `(node: TreeNode) => Promise<TreeNode[]>` |  |  |  |
| `icon` | `Snippet<[{ node: TreeNode; expanded: boolean }]>` |  |  |  |
| `titleRender` | `Snippet<[TreeNode]>` |  |  |  |
| `extra` | `Snippet<[TreeNode]>` |  |  |  |
| `emptyText` | `string` |  |  | `'No data'` |
| `class` | `string` |  |  | `''` |
| `onexpand` | `(keys: string[]) => void` |  |  |  |
| `onExpand` | `(keys: string[]) => void` |  |  |  |
| `onselect` | `(keys: string[], nodes: TreeNode[]) => void` |  |  |  |
| `onSelect` | `(keys: string[], nodes: TreeNode[]) => void` |  |  |  |
| `oncheck` | `(keys: string[], info: TreeCheckInfo) => void` |  |  |  |
| `onCheck` | `(keys: string[], info: TreeCheckInfo) => void` |  |  |  |
| `onload` | `(id: string, children: TreeNode[]) => void` |  |  |  |
| `onLoad` | `(id: string, children: TreeNode[]) => void` |  |  |  |
| `ondragend` | `(info: TreeDragInfo) => void` |  |  |  |
| `ondrop` | `(info: TreeDragInfo) => void` |  |  |  |
| `ondoubleclick` | `((node: TreeNode) => void)` |  |  |  |

### TreemapChart

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/TreemapChart.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `data` | `TreemapNode` | yes |  |  |
| `height` | `number` |  |  | `280` |
| `width` | `number` |  |  | `480` |
| `padding` | `number` |  |  | `2` |
| `colors` | `string[]` |  |  | `['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-4)', 'var(--chart-5)']` |
| `showTooltip` | `boolean` |  |  | `true` |
| `loading` | `boolean` |  |  | `false` |
| `error` | `string \| boolean \| Error \| null` |  |  | `null` |
| `emptyText` | `string` |  |  |  |
| `locale` | `string` |  |  |  |
| `format` | `(value: number) => string` |  |  | `(value: number) => value.toLocaleString()` |
| `class` | `string` |  |  | `''` |
| `onselect` | `(node: TreemapNode) => void` |  |  |  |
| `onSelect` | `(node: TreemapNode) => void` |  |  |  |

### TreeSelect

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/TreeSelect.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `id` | `unknown` |  |  |  |
| `ariaLabel` | `unknown` |  |  |  |
| `describedby` | `unknown` |  |  |  |
| `invalid` | `unknown` |  |  | `false` |
| `options` | `unknown` |  | $bindable | `[]` |
| `treeData` | `unknown` |  |  |  |
| `data` | `unknown` |  |  |  |
| `value` | `unknown` |  | $bindable | `undefined` |
| `defaultValue` | `unknown` |  |  |  |
| `multiple` | `unknown` |  |  | `false` |
| `treeCheckable` | `unknown` |  |  | `false` |
| `maxTagCount` | `unknown` |  |  |  |
| `checkStrictly` | `unknown` |  |  | `false` |
| `treeCheckStrictly` | `unknown` |  |  |  |
| `onSearch` | `unknown` |  |  |  |
| `placeholder` | `unknown` |  |  |  |
| `showCheckedStrategy` | `unknown` |  |  | `'child'` |
| `searchable` | `unknown` |  |  | `true` |
| `showSearch` | `unknown` |  |  |  |
| `onlyLeafSelectable` | `unknown` |  |  | `false` |
| `disabled` | `unknown` |  |  | `false` |
| `size` | `unknown` |  |  |  |
| `variant` | `unknown` |  |  |  |
| `fieldNames` | `unknown` |  |  |  |
| `allowClear` | `unknown` |  |  | `true` |
| `loadChildren` | `unknown` |  |  |  |
| `loadMore` | `unknown` |  |  |  |
| `virtualized` | `unknown` |  |  | `true` |
| `itemHeight` | `unknown` |  |  | `36` |
| `viewportHeight` | `unknown` |  |  | `280` |
| `class` | `unknown` |  |  |  |
| `onchange` | `unknown` |  |  |  |
| `onChange` | `unknown` |  |  |  |

### TreeTable

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/TreeTable.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `data` | `Record<string, unknown>[]` |  |  | `[]` |
| `columns` | `TreeTableColumn[]` |  |  | `[]` |
| `primaryKey` | `string` |  |  | `'id'` |
| `childrenKey` | `string` |  |  | `'children'` |
| `selectable` | `boolean` |  |  | `false` |
| `selectedKeys` | `(string \| number)[]` |  | $bindable | `[]` |
| `onselect` | `(selectedKeys: (string \| number)[]) => void` |  |  |  |
| `rowActions` | `Snippet<[{ record: Record<string, unknown>; id: string \| number }]>` |  |  |  |
| `customCell` | `Snippet<[{ column: TreeTableColumn; record: Record<string, unknown>; value: unknown }]>` |  |  |  |
| `scopeKey` | `string \| number` |  |  |  |
| `ariaLabel` | `string` |  |  |  |
| `loading` | `boolean` |  |  | `false` |
| `disabled` | `boolean` |  |  | `false` |
| `error` | `string` |  |  |  |
| `onRetry` | `() => void` |  |  |  |
| `filterText` | `string` |  | $bindable | `''` |
| `filterable` | `boolean` |  |  | `false` |
| `filterPlaceholder` | `string` |  |  |  |
| `filterKeys` | `string[]` |  |  |  |
| `sort` | `TreeTableSort` |  | $bindable |  |
| `onsortchange` | `(sort: TreeTableSort) => void` |  |  |  |
| `page` | `number` |  | $bindable | `1` |
| `pageSize` | `number` |  |  | `0` |
| `onpagechange` | `(page: number) => void` |  |  |  |
| `loadChildren` | `(record: Record<string, unknown>, id: TreeTableId) => Promise<Record<string, unknown>[]>` |  |  |  |
| `canLoadChildren` | `(record: Record<string, unknown>) => boolean` |  |  |  |
| `virtualized` | `boolean` |  |  | `false` |
| `height` | `number` |  |  | `360` |
| `rowHeight` | `number` |  |  | `40` |
| `overscan` | `number` |  |  | `4` |
| `class` | `string` |  |  | `''` |

### TreeTransfer

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/TreeTransfer.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `dataSource` | `TreeTransferItem[]` |  |  | `[]` |
| `data` | `TreeTransferItem[]` |  |  |  |
| `treeData` | `TreeTransferItem[]` |  |  |  |
| `targetKeys` | `(string \| number)[]` |  | $bindable | `[]` |
| `defaultTargetKeys` | `(string \| number)[]` |  |  |  |
| `titles` | `[string, string]` |  |  | `['源列表', '目标列表']` |
| `showSearch` | `boolean` |  |  | `false` |
| `searchPlaceholder` | `[string, string] \| string` |  |  |  |
| `disabled` | `boolean` |  |  | `false` |
| `oneWay` | `boolean` |  |  | `false` |
| `checkStrictly` | `boolean` |  |  | `false` |
| `targetMode` | `'list' \| 'tree'` |  |  | `'list'` |
| `emptyText` | `string` |  |  |  |
| `filterOption` | `((query: string, item: TreeTransferItem) => boolean)` |  |  |  |
| `class` | `string` |  |  | `''` |
| `onChange` | `(( nextTargetKeys: (string \| number)[], direction: 'left' \| 'right', moveKeys: (string \| number)[], ) => void)` |  |  |  |
| `onchange` | `(( nextTargetKeys: (string \| number)[], direction: 'left' \| 'right', moveKeys: (string \| number)[], ) => void)` |  |  |  |

### Trend

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/TrendIndicator.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `value` | `number \| string` |  |  |  |
| `prevValue` | `number` |  |  |  |
| `direction` | `'up' \| 'down' \| 'neutral'` |  |  |  |
| `prefix` | `string` |  |  |  |
| `suffix` | `string` |  |  | `'%'` |
| `precision` | `number` |  |  | `1` |
| `showSign` | `boolean` |  |  | `true` |
| `reverseColor` | `boolean` |  |  | `false` |
| `variant` | `'text' \| 'badge' \| 'solid' \| 'icon'` |  |  | `'text'` |
| `size` | `'sm' \| 'md' \| 'lg'` |  |  | `'md'` |
| `showIcon` | `boolean` |  |  | `true` |
| `class` | `string` |  |  | `''` |

### TrendIndicator

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/TrendIndicator.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `value` | `number \| string` |  |  |  |
| `prevValue` | `number` |  |  |  |
| `direction` | `'up' \| 'down' \| 'neutral'` |  |  |  |
| `prefix` | `string` |  |  |  |
| `suffix` | `string` |  |  | `'%'` |
| `precision` | `number` |  |  | `1` |
| `showSign` | `boolean` |  |  | `true` |
| `reverseColor` | `boolean` |  |  | `false` |
| `variant` | `'text' \| 'badge' \| 'solid' \| 'icon'` |  |  | `'text'` |
| `size` | `'sm' \| 'md' \| 'lg'` |  |  | `'md'` |
| `showIcon` | `boolean` |  |  | `true` |
| `class` | `string` |  |  | `''` |

### Trigger

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Trigger.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `trigger` | `TriggerAction \| TriggerAction[]` |  |  | `'hover'` |
| `popupVisible` | `boolean` |  | $bindable | `undefined` |
| `defaultPopupVisible` | `boolean` |  |  | `false` |
| `position` | `TriggerPosition` |  |  | `'bottom'` |
| `popupAlign` | `TriggerPopupAlign` |  |  |  |
| `mouseEnterDelay` | `number` |  |  | `100` |
| `mouseLeaveDelay` | `number` |  |  | `100` |
| `autoFitPopupWidth` | `boolean` |  |  | `false` |
| `autoFitPopupMinWidth` | `boolean` |  |  | `false` |
| `autoFitPosition` | `boolean` |  |  | `true` |
| `alignPoint` | `boolean` |  |  | `false` |
| `unmountOnExit` | `boolean` |  |  | `true` |
| `showArrow` | `boolean` |  |  | `false` |
| `disabled` | `boolean` |  |  | `false` |
| `clickOutsideToClose` | `boolean` |  |  | `true` |
| `escToClose` | `boolean` |  |  | `true` |
| `getPopupContainer` | `GetPopupContainer` |  |  |  |
| `zIndex` | `number` |  |  |  |
| `onVisibleChange` | `((visible: boolean) => void)` |  |  |  |
| `popup` | `Snippet` |  |  |  |
| `children` | `Snippet` |  |  |  |
| `class` | `string` |  |  | `''` |
| `popupClass` | `string` |  |  | `''` |

### TwoFactorAuthPage

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/TwoFactorAuthPage.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `enrollmentProvider` | `MfaEnrollmentProvider` |  |  |  |

### TwoFactorStepper

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/TwoFactorStepper.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `current` | `number` | yes |  |  |
| `steps` | `string[]` |  |  | `['Setup', 'Verify', 'Recovery']` |
| `class` | `string` |  |  | `''` |

### Typography

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Typography.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `level` | `TitleLevel` |  |  | `1` |
| `heading` | `TitleLevel` |  |  |  |
| `text` | `string` |  | $bindable | `''` |
| `type` | `TypographyType` |  |  | `'default'` |
| `bold` | `boolean` |  |  | `false` |
| `disabled` | `boolean` |  |  | `false` |
| `italic` | `boolean` |  |  | `false` |
| `underline` | `boolean` |  |  | `false` |
| `delete` | `boolean` |  |  | `false` |
| `mark` | `boolean` |  |  | `false` |
| `code` | `boolean` |  |  | `false` |
| `blockquote` | `boolean` |  |  | `false` |
| `spacing` | `'default' \| 'close'` |  |  | `'default'` |
| `copyable` | `boolean` |  |  | `false` |
| `editable` | `boolean` |  |  | `false` |
| `ellipsis` | `boolean \| TypographyEllipsisConfig` |  |  | `false` |
| `class` | `string` |  |  | `''` |
| `onchange` | `((text: string) => void)` |  |  |  |
| `oncopied` | `(text: string) => void` |  |  |  |
| `children` | `unknown` |  |  |  |

### TypographyEllipsis

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/TypographyEllipsis.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `rows` | `number` |  |  | `1` |
| `expandable` | `boolean` |  |  | `false` |
| `expanded` | `boolean` |  | $bindable | `false` |
| `expandText` | `string` |  |  |  |
| `collapseText` | `string` |  |  |  |
| `suffix` | `string` |  |  |  |
| `tooltip` | `string` |  |  |  |
| `expandLabel` | `string` |  |  |  |
| `class` | `string` |  |  | `''` |
| `onExpand` | `((expanded: boolean) => void)` |  |  |  |
| `children` | `Snippet` | yes |  |  |

### TypographyParagraph

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/TypographyParagraph.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `text` | `string` |  | $bindable | `''` |
| `type` | `TypographyType` |  |  | `'default'` |
| `bold` | `boolean` |  |  | `false` |
| `strong` | `boolean` |  |  | `false` |
| `italic` | `boolean` |  |  | `false` |
| `underline` | `boolean` |  |  | `false` |
| `delete` | `boolean` |  |  | `false` |
| `mark` | `boolean` |  |  | `false` |
| `code` | `boolean` |  |  | `false` |
| `blockquote` | `boolean` |  |  | `false` |
| `spacing` | `'default' \| 'close'` |  |  | `'default'` |
| `disabled` | `boolean` |  |  | `false` |
| `copyable` | `boolean \| TypographyCopyableConfig` |  |  | `false` |
| `ellipsis` | `boolean \| TypographyEllipsisConfig` |  |  | `false` |
| `editable` | `boolean \| TypographyEditableConfig` |  |  | `false` |
| `class` | `string` |  |  | `''` |
| `onchange` | `((text: string) => void)` |  |  |  |
| `oncopied` | `(text: string) => void` |  |  |  |
| `children` | `unknown` |  |  |  |

### TypographyText

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/TypographyText.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `text` | `string` |  | $bindable | `''` |
| `type` | `TypographyType` |  |  | `'default'` |
| `strong` | `boolean` |  |  | `false` |
| `bold` | `boolean` |  |  | `false` |
| `disabled` | `boolean` |  |  | `false` |
| `italic` | `boolean` |  |  | `false` |
| `underline` | `boolean` |  |  | `false` |
| `delete` | `boolean` |  |  | `false` |
| `mark` | `boolean` |  |  | `false` |
| `code` | `boolean` |  |  | `false` |
| `keyboard` | `boolean` |  |  | `false` |
| `blockquote` | `boolean` |  |  | `false` |
| `spacing` | `'default' \| 'close'` |  |  | `'default'` |
| `copyable` | `boolean \| TypographyCopyableConfig` |  |  | `false` |
| `copyLabel` | `string` |  |  |  |
| `copyDescription` | `string` |  |  |  |
| `ellipsis` | `boolean \| TypographyEllipsisConfig` |  |  | `false` |
| `editable` | `boolean \| TypographyEditableConfig` |  |  | `false` |
| `editing` | `boolean` |  | $bindable | `false` |
| `multiline` | `boolean` |  |  | `false` |
| `editLabel` | `string` |  |  |  |
| `saveLabel` | `string` |  |  |  |
| `cancelLabel` | `string` |  |  |  |
| `class` | `string` |  |  | `''` |
| `children` | `Snippet` |  |  |  |
| `onchange` | `((text: string) => void)` |  |  |  |
| `oncopied` | `((text: string) => void)` |  |  |  |

### UndoableNotification

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/UndoableNotification.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `message` | `string` | yes |  |  |
| `duration` | `number` |  |  | `5000` |
| `embedded` | `boolean` |  |  | `false` |
| `managedExternally` | `boolean` |  |  | `false` |
| `onUndo` | `() => void` | yes |  |  |
| `onTimeout` | `() => void` | yes |  |  |

### UnsavedChangesGuard

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/UnsavedChangesGuard.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `isDirty` | `boolean` |  |  | `false` |
| `enabled` | `boolean` |  |  | `true` |
| `title` | `string` |  |  | `'Unsaved Changes'` |
| `message` | `string` |  |  | `'You have unsaved changes that will be lost if you leave this page. Are you sure you want to discard them?'` |
| `stayText` | `string` |  |  | `'Stay on Page'` |
| `leaveText` | `string` |  |  | `'Discard & Leave'` |
| `onleave` | `(() => void)` |  |  |  |
| `onstay` | `(() => void)` |  |  |  |
| `class` | `string` |  |  | `''` |
| `children` | `Snippet` |  |  |  |
| `modal` | `Snippet<[{ proceed: () => void; cancel: () => void; isBlocked: boolean }]>` |  |  |  |

### UnsavedChangesModal

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/UnsavedChangesGuard.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `isDirty` | `boolean` |  |  | `false` |
| `enabled` | `boolean` |  |  | `true` |
| `title` | `string` |  |  | `'Unsaved Changes'` |
| `message` | `string` |  |  | `'You have unsaved changes that will be lost if you leave this page. Are you sure you want to discard them?'` |
| `stayText` | `string` |  |  | `'Stay on Page'` |
| `leaveText` | `string` |  |  | `'Discard & Leave'` |
| `onleave` | `(() => void)` |  |  |  |
| `onstay` | `(() => void)` |  |  |  |
| `class` | `string` |  |  | `''` |
| `children` | `Snippet` |  |  |  |
| `modal` | `Snippet<[{ proceed: () => void; cancel: () => void; isBlocked: boolean }]>` |  |  |  |

### UnsavedChangesPrompt

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/UnsavedChangesPrompt.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `dirty` | `boolean` | yes |  |  |
| `message` | `string` |  |  |  |

### UpdatePasswordPage

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/UpdatePasswordPage.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `title` | `string` |  |  | `'Admin'` |

### Upload

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/FileUpload.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `id` | `string` |  |  |  |
| `name` | `string` |  |  |  |
| `accept` | `string` |  |  | `''` |
| `multiple` | `boolean` |  |  | `false` |
| `maxFiles` | `number` |  |  |  |
| `limit` | `number` |  |  |  |
| `showUploadList` | `ShowUploadListConfig` |  |  | `true` |
| `maxSize` | `number` |  |  |  |
| `disabled` | `boolean` |  |  | `false` |
| `required` | `boolean` |  |  | `false` |
| `ariaLabel` | `string` |  |  |  |
| `invalid` | `boolean` |  |  | `false` |
| `describedby` | `string` |  |  |  |
| `fileList` | `UploadItem[]` |  | $bindable |  |
| `defaultFileList` | `UploadItem[]` |  |  |  |
| `autoUpload` | `boolean` |  |  | `true` |
| `action` | `string` |  |  |  |
| `headers` | `Record<string, string>` |  |  |  |
| `data` | `Record<string, string \| Blob> \| ((file: File) => Record<string, string \| Blob>)` |  |  |  |
| `withCredentials` | `boolean` |  |  | `false` |
| `upload` | `UploadHandler` |  |  |  |
| `customRequest` | `CustomRequestHandler` |  |  |  |
| `cancelUpload` | `UploadCancelHandler` |  |  |  |
| `onchange` | `((items: UploadItem[]) => void)` |  |  |  |
| `onChange` | `((items: UploadItem[]) => void)` |  |  |  |
| `onReject` | `((file: File, reason: string) => void)` |  |  |  |
| `onDownload` | `((item: UploadItem) => void)` |  |  |  |
| `beforeRemove` | `((item: UploadItem) => boolean \| Promise<boolean>)` |  |  |  |
| `listType` | `'text' \| 'picture' \| 'picture-list' \| 'picture-card'` |  |  | `'text'` |
| `allowPaste` | `boolean` |  |  | `false` |
| `sortable` | `boolean` |  |  | `false` |
| `onPreview` | `((item: UploadItem) => void)` |  |  |  |
| `crop` | `boolean \| { aspectRatio?: number; shape?: 'rect' \| 'round' }` |  |  | `false` |
| `drag` | `boolean` |  |  | `true` |
| `onCrop` | `((file: File) => Promise<File \| null> \| File \| null)` |  |  |  |
| `beforeUpload` | `BeforeUploadHandler` |  |  |  |
| `directory` | `boolean` |  |  | `false` |
| `chunkSize` | `number` |  |  |  |
| `uploadChunk` | `ChunkUploadHandler` |  |  |  |
| `tip` | `Snippet \| string` |  |  |  |
| `renderUploadItem` | `Snippet<[{ item: UploadItem; actions: { preview: () => void; remove: () => void; download: () => void; retr...` |  |  |  |
| `children` | `Snippet` |  |  |  |
| `class` | `string` |  |  | `''` |

### UploadField

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/fields/UploadField.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `value` | `string \| string[] \| null` |  | $bindable | `null` |
| `multiple` | `boolean` |  |  | `false` |
| `accept` | `string` |  |  | `'*/*'` |
| `maxSizeBytes` | `number` |  |  |  |
| `path` | `string` |  |  | `'uploads'` |
| `disabled` | `boolean` |  |  | `false` |
| `label` | `string` |  |  |  |
| `description` | `string` |  |  |  |
| `storage` | `StorageProvider` |  |  |  |
| `onchange` | `(value: string \| string[] \| null) => void` |  |  |  |

### UrlField

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/fields/UrlField.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `value` | `string \| null` | yes |  |  |
| `label` | `string` |  |  |  |
| `target` | `string` |  |  | `'_blank'` |
| `maxDisplayLength` | `number` |  |  | `40` |
| `showIcon` | `boolean` |  |  | `true` |
| `nullLabel` | `string` |  |  | `'—'` |
| `class` | `string` |  |  | `''` |

### UserInfoTemplate

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/templates/UserInfoTemplate.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `title` | `string` | yes |  |  |
| `description` | `string` |  |  |  |
| `actions` | `Snippet` |  |  |  |
| `header` | `Snippet` |  |  |  |
| `projects` | `Snippet` |  |  |  |
| `news` | `Snippet` |  |  |  |
| `team` | `Snippet` |  |  |  |
| `footer` | `Snippet` |  |  |  |
| `profile` | `UserInfoProfileData` |  |  |  |
| `projectItems` | `ProjectSummary[]` |  |  |  |
| `newsItems` | `TimelineItem[]` |  |  |  |
| `teamMembers` | `MemberSummary[]` |  |  |  |
| `pageId` | `string` |  |  | `'user-info'` |
| `width` | `'narrow' \| 'default' \| 'wide'` |  |  | `'wide'` |

### UserSettingsTemplate

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/templates/UserSettingsTemplate.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `title` | `string` | yes |  |  |
| `description` | `string` |  |  |  |
| `actions` | `Snippet` |  |  |  |
| `basic` | `Snippet` | yes |  |  |
| `security` | `Snippet` | yes |  |  |
| `verification` | `Snippet` |  |  |  |
| `footer` | `Snippet` |  |  |  |
| `active` | `'basic' \| 'security' \| 'verification'` |  | $bindable | `'basic'` |
| `tabLabels` | `{ basic?: string; security?: string; verification?: string; }` |  |  |  |
| `onCertificationSubmit` | `(payload: { entityType: 'personal' \| 'enterprise'; entityName: string; credentialNo: string }) => void \| Pr...` |  |  |  |
| `pageId` | `string` |  |  | `'user-settings'` |
| `width` | `'narrow' \| 'default' \| 'wide'` |  |  | `'default'` |

### VennChart

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/VennChart.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `sets` | `VennSetDatum[]` |  |  | `[]` |
| `height` | `number` |  |  | `260` |
| `showLabels` | `boolean` |  |  | `true` |
| `showLegend` | `boolean` |  |  | `true` |
| `showTooltip` | `boolean` |  |  | `true` |
| `showExport` | `boolean` |  |  | `false` |
| `exportFilename` | `string` |  |  | `'venn-chart'` |
| `loading` | `boolean` |  |  | `false` |
| `error` | `string \| boolean \| Error \| null` |  |  | `null` |
| `emptyText` | `string` |  |  |  |
| `locale` | `string` |  |  |  |
| `onSelect` | `(item: VennSetDatum) => void` |  |  |  |
| `class` | `string` |  |  | `''` |

### VerificationCode

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/OtpInput.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `length` | `number` |  |  | `6` |
| `value` | `string \| string[]` |  | $bindable |  |
| `defaultValue` | `string \| string[]` |  |  | `''` |
| `type` | `'number' \| 'text' \| 'alphanumeric'` |  |  | `'alphanumeric'` |
| `mask` | `boolean \| string` |  |  | `false` |
| `disabled` | `boolean` |  |  | `false` |
| `readonly` | `boolean` |  |  | `false` |
| `error` | `boolean` |  |  | `false` |
| `status` | `'error' \| 'warning' \| 'normal'` |  |  | `'normal'` |
| `variant` | `'outlined' \| 'filled' \| 'borderless' \| 'underlined'` |  |  | `'outlined'` |
| `autoFocus` | `boolean` |  |  | `false` |
| `size` | `'mini' \| 'small' \| 'default' \| 'large' \| 'sm' \| 'md' \| 'lg'` |  |  | `'md'` |
| `separator` | `string \| ((index: number) => string)` |  |  |  |
| `formatter` | `(char: string) => string` |  |  |  |
| `class` | `string` |  |  | `''` |
| `aria-label` | `string` |  |  |  |
| `onchange` | `(value: string) => void` |  |  |  |
| `oncomplete` | `(value: string) => void` |  |  |  |
| `onFinish` | `(value: string) => void` |  |  |  |
| `'aria-label'` | `unknown` |  |  | `'OTP verification code input'` |

### VersionDiffViewer

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/VersionDiffViewer.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `oldValue` | `Record<string, unknown>` |  |  | `{}` |
| `newValue` | `Record<string, unknown>` |  |  | `{}` |
| `oldTitle` | `string` |  |  | `'Previous Version'` |
| `newTitle` | `string` |  |  | `'Current Version'` |
| `viewMode` | `'split' \| 'unified'` |  |  | `'split'` |
| `fieldLabels` | `Record<string, string>` |  |  | `{}` |
| `class` | `string` |  |  | `''` |

### VideoPlayer

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/VideoPlayer.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `src` | `string` | yes |  |  |
| `poster` | `string` |  |  |  |
| `title` | `string` |  |  |  |
| `media` | `'video' \| 'audio'` |  |  | `'video'` |
| `autoplay` | `boolean` |  |  | `false` |
| `muted` | `boolean` |  |  | `false` |
| `loop` | `boolean` |  |  | `false` |
| `playsinline` | `boolean` |  |  | `true` |
| `tracks` | `VideoTrack[]` |  |  | `[]` |
| `aspectRatio` | `string` |  |  | `'16 / 9'` |
| `class` | `string` |  |  | `''` |
| `onready` | `(element: HTMLElement) => void` |  |  |  |
| `onerror` | `(message: string) => void` |  |  |  |

### ViewModeToggle

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/ViewModeToggle.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `value` | `'table' \| 'cards'` |  | $bindable | `'table'` |
| `tableLabel` | `string` |  |  | `'Table view'` |
| `cardsLabel` | `string` |  |  | `'Card view'` |
| `disabled` | `boolean` |  |  | `false` |
| `class` | `string` |  |  | `''` |
| `onchange` | `(value: 'table' \| 'cards') => void` |  |  |  |

### ViolinChart

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/ViolinChart.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `data` | `ViolinGroupDatum[]` |  |  | `[]` |
| `height` | `number` |  |  | `240` |
| `locale` | `string` |  |  |  |
| `showTooltip` | `boolean` |  |  | `true` |
| `class` | `string` |  |  | `''` |

### VirtualList

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/VirtualList.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `items` | `T[]` |  |  | `[]` |
| `itemHeight` | `number` |  |  | `48` |
| `height` | `number \| string` |  |  | `400` |
| `overscan` | `number` |  |  | `5` |
| `endReachedThreshold` | `number` |  |  | `50` |
| `class` | `string` |  |  | `''` |
| `keyField` | `string \| keyof T \| ((item: T, index: number) => string \| number)` |  |  |  |
| `onendreached` | `() => void` |  |  |  |
| `children` | `Snippet<[T, number]>` |  |  |  |
| `empty` | `Snippet` |  |  |  |

### VirtualTable

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/VirtualTable.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `items` | `Record<string, unknown>[]` |  |  | `[]` |
| `columns` | `VirtualTableColumn[]` | yes |  |  |
| `itemHeight` | `number` |  |  | `44` |
| `height` | `number` |  |  | `360` |
| `overscan` | `number` |  |  | `4` |
| `rowKey` | `string` |  |  | `'id'` |
| `scopeKey` | `string \| number` |  |  |  |
| `ariaLabel` | `string` |  |  |  |
| `loading` | `boolean` |  |  | `false` |
| `error` | `string` |  |  |  |
| `onRetry` | `() => void` |  |  |  |
| `class` | `string` |  |  | `''` |
| `rowSnippet` | `Snippet<[Record<string, unknown>, number]>` |  |  |  |

### VirtualTreeSelect

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/VirtualTreeSelect.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `options` | `VirtualTreeNode[]` |  |  | `[]` |
| `value` | `string \| number \| (string \| number)[]` |  | $bindable | `undefined` |
| `multiple` | `boolean` |  |  | `false` |
| `placeholder` | `string` |  |  | `'Please select…'` |
| `disabled` | `boolean` |  |  | `false` |
| `height` | `number` |  |  | `260` |
| `itemHeight` | `number` |  |  | `32` |
| `searchable` | `boolean` |  |  | `true` |
| `cascade` | `boolean` |  |  | `true` |
| `class` | `string` |  |  | `''` |
| `onchange` | `((val: string \| number \| (string \| number)[]) => void)` |  |  |  |

### WaterfallChart

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/WaterfallChart.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `data` | `Item[]` |  |  | `[]` |
| `width` | `number` |  |  | `360` |
| `height` | `number` |  |  | `220` |
| `locale` | `string` |  |  |  |
| `showLegend` | `boolean` |  |  | `true` |
| `showTooltip` | `boolean` |  |  | `true` |
| `showExport` | `boolean` |  |  | `false` |
| `exportFilename` | `string` |  |  | `'waterfall-chart'` |
| `loading` | `boolean` |  |  | `false` |
| `error` | `string \| boolean \| Error \| null` |  |  | `null` |
| `emptyText` | `string` |  |  |  |
| `onSelect` | `(item: Item, index: number) => void` |  |  |  |
| `class` | `string` |  |  | `''` |

### Watermark

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Watermark.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `content` | `string \| string[]` |  |  | `'CONFIDENTIAL'` |
| `image` | `string` |  |  |  |
| `width` | `number` |  |  | `120` |
| `height` | `number` |  |  | `64` |
| `rotate` | `number` |  |  | `-22` |
| `zIndex` | `number` |  |  | `9` |
| `gap` | `[number, number]` |  |  | `[100, 100]` |
| `offset` | `[number, number]` |  |  | `[gap[0] / 2, gap[1] / 2]` |
| `opacity` | `number` |  |  | `0.12` |
| `font` | `WatermarkFont` |  |  | `{}` |
| `fontSize` | `number` |  |  |  |
| `fontColor` | `string` |  |  |  |
| `antiTamper` | `boolean` |  |  | `true` |
| `inherit` | `boolean` |  |  | `true` |
| `componentName` | `string` |  |  |  |
| `class` | `string` |  |  | `''` |
| `style` | `string` |  |  |  |
| `children` | `Snippet` |  |  |  |

### WaterMark

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/Watermark.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `content` | `string \| string[]` |  |  | `'CONFIDENTIAL'` |
| `image` | `string` |  |  |  |
| `width` | `number` |  |  | `120` |
| `height` | `number` |  |  | `64` |
| `rotate` | `number` |  |  | `-22` |
| `zIndex` | `number` |  |  | `9` |
| `gap` | `[number, number]` |  |  | `[100, 100]` |
| `offset` | `[number, number]` |  |  | `[gap[0] / 2, gap[1] / 2]` |
| `opacity` | `number` |  |  | `0.12` |
| `font` | `WatermarkFont` |  |  | `{}` |
| `fontSize` | `number` |  |  |  |
| `fontColor` | `string` |  |  |  |
| `antiTamper` | `boolean` |  |  | `true` |
| `inherit` | `boolean` |  |  | `true` |
| `componentName` | `string` |  |  |  |
| `class` | `string` |  |  | `''` |
| `style` | `string` |  |  |  |
| `children` | `Snippet` |  |  |  |

### WatermarkContainer

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/WatermarkContainer.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `content` | `string \| string[]` |  |  | `'CONFIDENTIAL'` |
| `image` | `string` |  |  |  |
| `width` | `number` |  |  | `240` |
| `height` | `number` |  |  | `140` |
| `rotate` | `number` |  |  | `-22` |
| `fontSize` | `number` |  |  | `14` |
| `fontFamily` | `string` |  |  | `'sans-serif'` |
| `color` | `string` |  |  | `'rgba(128, 128, 128, 0.18)'` |
| `gapX` | `number` |  |  | `48` |
| `gapY` | `number` |  |  | `48` |
| `zIndex` | `number` |  |  | `9999` |
| `antiTamper` | `boolean` |  |  | `true` |
| `inherit` | `boolean` |  |  | `true` |
| `class` | `string` |  |  | `''` |
| `children` | `Snippet` |  |  |  |

### WeekPicker

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/WeekPicker.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `value` | `unknown` |  | $bindable | `null` |
| `values` | `unknown` |  | $bindable | `[]` |

### WordCloudChart

- Package: `@svadmin/charts` · Source: `packages/charts/src/components/WordCloudChart.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `words` | `WordCloudDatum[]` |  |  | `[]` |
| `height` | `number` |  |  | `240` |
| `locale` | `string` |  |  |  |
| `showTooltip` | `boolean` |  |  | `true` |
| `class` | `string` |  |  | `''` |

### WorkflowStepper

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/WorkflowStepper.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `steps` | `WorkflowStepItem[]` | yes |  |  |
| `activeId` | `string` |  | $bindable | `undefined` |
| `direction` | `'horizontal' \| 'vertical'` |  |  | `'vertical'` |
| `title` | `string` |  |  |  |
| `showProgress` | `boolean` |  |  | `true` |
| `onSelect` | `((step: WorkflowStepItem) => void)` |  |  |  |
| `onRetry` | `((step: WorkflowStepItem) => void)` |  |  |  |
| `stepDetail` | `Snippet<[WorkflowStepItem]>` |  |  |  |
| `class` | `string` |  |  | `''` |

### WorkplaceTemplate

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/templates/WorkplaceTemplate.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `title` | `string` | yes |  |  |
| `eyebrow` | `string` |  |  |  |
| `description` | `string` |  |  |  |
| `actions` | `Snippet` |  |  |  |
| `metrics` | `Snippet` |  |  |  |
| `primary` | `Snippet` |  |  |  |
| `secondary` | `Snippet` |  |  |  |
| `contentPercentage` | `Snippet` |  |  |  |
| `media` | `Snippet` |  |  |  |
| `shortcuts` | `Snippet` |  |  |  |
| `announcements` | `Snippet` |  |  |  |
| `docs` | `Snippet` |  |  |  |
| `footer` | `Snippet` |  |  |  |
| `kpis` | `TemplateKpiItem[]` |  |  |  |
| `projects` | `ProjectSummary[]` |  |  |  |
| `activities` | `TimelineItem[]` |  |  |  |
| `shortcutItems` | `Array<{ label: string; href?: string; onClick?: () => void }>` |  |  |  |
| `announcementItems` | `Array<{ id?: string; title: string; tag?: string; href?: string; onClick?: () => void }>` |  |  |  |
| `pageId` | `string` |  |  | `'workplace'` |
| `width` | `'narrow' \| 'default' \| 'wide'` |  |  | `'default'` |

### WorkspaceActionBar

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/WorkspaceActionBar.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `title` | `string` | yes |  |  |
| `description` | `string` |  |  |  |
| `status` | `string` |  |  |  |
| `statusTone` | `WorkspaceActionBarTone` |  |  | `'warning'` |
| `primaryAction` | `Snippet` | yes |  |  |
| `secondaryActions` | `Snippet` |  |  |  |
| `class` | `string` |  |  | `''` |

### WorkspaceInspector

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/WorkspaceInspector.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `title` | `string` | yes |  |  |
| `description` | `string` |  |  |  |
| `open` | `boolean` |  |  | `true` |
| `ontoggle` | `(open: boolean) => void` |  |  |  |
| `children` | `Snippet` | yes |  |  |
| `footer` | `Snippet` |  |  |  |
| `openLabel` | `string` |  |  | `'Open inspector'` |
| `closeLabel` | `string` |  |  | `'Close inspector'` |
| `class` | `string` |  |  | `''` |

### WorkspaceLayout

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/WorkspaceLayout.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `primary` | `Snippet` | yes |  |  |
| `secondary` | `Snippet` |  |  |  |
| `summary` | `Snippet` |  |  |  |
| `secondaryWidth` | `string` |  |  | `'22rem'` |
| `secondaryCollapsed` | `boolean` |  |  | `false` |
| `secondaryCollapsedWidth` | `string` |  |  | `'3rem'` |
| `mobileOrder` | `'primary-first' \| 'secondary-first'` |  |  | `'primary-first'` |
| `label` | `string` |  |  |  |
| `class` | `string` |  |  | `''` |

### WorkspaceSplitPane

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/WorkspaceSplitPane.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `primary` | `Snippet` | yes |  |  |
| `secondary` | `Snippet` | yes |  |  |
| `secondaryWidth` | `string` |  |  | `'42%'` |
| `reverse` | `boolean` |  |  | `false` |
| `class` | `string` |  |  | `''` |

### WorkspaceStageStepper

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/WorkspaceStageStepper.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `stages` | `WorkspaceStage[]` | yes |  |  |
| `activeId` | `string` | yes |  |  |
| `onselect` | `(stage: WorkspaceStage) => void` |  |  |  |
| `ariaLabel` | `string` |  |  | `'Workflow stages'` |
| `statusLabels` | `Partial<Record<WorkspaceStageStatus, string>>` |  |  | `{}` |
| `getStageAriaLabel` | `(stage: WorkspaceStage) => string` |  |  |  |
| `class` | `string` |  |  | `''` |

### WorkspaceTabBar

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/content/WorkspaceTabBar.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `items` | `WorkspaceTabItem[]` | yes |  |  |
| `activeId` | `string` | yes |  |  |
| `onselect` | `(item: WorkspaceTabItem) => void` |  |  |  |
| `variant` | `'segmented' \| 'pill' \| 'underline'` |  |  | `'segmented'` |
| `ariaLabel` | `string` |  |  | `'Workspace tabs'` |
| `class` | `string` |  |  | `''` |

### YearPicker

- Package: `@svadmin/ui` · Source: `packages/ui/src/components/YearPicker.svelte`

| Prop | Type | Required | Bindable | Default |
| --- | --- | --- | --- | --- |
| `value` | `unknown` |  | $bindable | `null` |
| `values` | `unknown` |  | $bindable | `[]` |

## Public Package Export Index

### @svadmin/ui (548 component exports)

`AboutSettings` · `Access` · `AccountCenterTemplate` · `ActivityFeed` · `ActivityTimeline` · `AdminApp` · `AdminLockController` · `AdvancedDetailTemplate` · `AdvancedFormTemplate` · `AdvancedProfileTemplate` · `AdvancedQueryBuilder` · `Affix` · `AnalysisTemplate` · `Anchor` · `AnchorLink` · `AnimatedCounter` · `AnomalyBadge` · `AntiTamperWatermark` · `ApiKeyList` · `ApiSettings` · `App` · `AppFooter` · `AppListSwitcher` · `AppShellPage` · `AppearanceSettings` · `AuditLogDrawer` · `AuditLogViewer` · `AuditSection` · `AuditTimeline` · `AuthPageShell` · `Authenticated` · `AutoComplete` · `AutoForm` · `AutoSaveIndicator` · `AutoTable` · `Avatar` · `AvatarField` · `AvatarGroup` · `BackTop` · `Badge` · `BadgeRibbon` · `Barcode` · `BasicDetailTemplate` · `BasicFormTemplate` · `BasicListTemplate` · `BasicProfileTemplate` · `BatchActionBar` · `BatchEditModal` · `BatchEditorModal` · `BetaSchemaForm` · `BooleanField` · `Breadcrumbs` · `Button` · `ButtonGroup` · `Calendar` · `Can` · `CanAccess` · `CancelTaskButton` · `CardGrid` · `CardListTemplate` · `CardMeta` · `Carousel` · `Cascader` · `CascaderPanel` · `CatchAllNavigate` · `ChartContainer` · `CheckCard` · `CheckCardGroup` · `CheckableTag` · `Checkbox` · `CheckboxGroup` · `CloneButton` · `CodeField` · `Col` · `Collapse` · `CollapseItemPanel` · `ColorPicker` · `ColumnFilterBuilder` · `ColumnHeaderFilter` · `ColumnSettings` · `ColumnVisibilityDrawer` · `ComboboxField` · `Command` · `CommandPalette` · `Comment` · `CommentThread` · `CompanyProfilePage` · `ConcurrentConflictModal` · `ConfigErrorScreen` · `ConfigProvider` · `ConfigurationPage` · `ConfirmDialog` · `ConfirmDialogHost` · `ContentPageHeader` · `ContentPageShell` · `ContextMenu` · `CopyButton` · `CopyField` · `CopyableText` · `Countdown` · `CoverageMatrix` · `CreateButton` · `CreateInferencer` · `CreatePage` · `CurrencyField` · `CursorListFooter` · `DARK_QUERY` · `DEFAULT_CUSTOM_BRAND_COLOR` · `DashboardMetricGrid` · `DashboardPage` · `DashboardView` · `DataPanel` · `DataState` · `DataTable` · `DataTableShell` · `DateField` · `DatePicker` · `DateRangeField` · `DateRangeInput` · `DateRangePicker` · `DateTimeInput` · `DateTimePicker` · `DateTimeRangePicker` · `DeleteButton` · `DescriptionList` · `Descriptions` · `DetailDrawer` · `DevTools` · `DevframePanel` · `DiffViewer` · `DigitRangeField` · `DigitRangeInput` · `DirectoryTree` · `Divider` · `DoubleCheckModal` · `DraggableGrid` · `DraggableHeader` · `DraggableRowTable` · `DrawerForm` · `DropdownButton` · `DynamicFormList` · `EditButton` · `EditInferencer` · `EditPage` · `EditableTable` · `EditableTabs` · `EllipsisText` · `EmailField` · `Empty` · `EmptyState` · `ErrorBoundary` · `ErrorComponent` · `ErrorPage` · `ErrorSummary` · `EvidenceCard` · `ExceptionTemplate` · `ExportButton` · `FONT_FAMILY_MAP` · `FeedbackNotice` · `FieldRenderer` · `FileBrowser` · `FileField` · `FileList` · `FileUpload` · `FilterBuilder` · `FilterDropdown` · `FilterTagBar` · `FilterToolbar` · `Flex` · `FloatButton` · `FloatButtonBackTop` · `FloatButtonGroup` · `FooterToolbar` · `ForgotPasswordPage` · `Form` · `FormDependency` · `FormItem` · `FormList` · `FullScreenButton` · `FullscreenButton` · `GetStartedPage` · `GlobalNoticeDrawer` · `GlobalShortcuts` · `Grid` · `GridCell` · `GridItem` · `GroupFormTemplate` · `GroupedTable` · `Header` · `HighlightText` · `INTENT_PRELOAD_BUDGET` · `Icon` · `Image` · `ImageCropper` · `ImageField` · `ImagePreview` · `ImagePreviewGroup` · `ImportButton` · `ImportDropzone` · `ImportMembersPage` · `ImportWizard` · `InferencerPanel` · `InfiniteList` · `InlineEdit` · `Input` · `InputGroup` · `InputNumber` · `InputPair` · `InputPassword` · `InputSearch` · `InputTag` · `InputTextArea` · `IntegrationCard` · `IntegrationsSettings` · `ItemList` · `JsonField` · `JsonSchemaForm` · `JsonViewer` · `KeyboardShortcuts` · `KeyboardShortcutsModal` · `KpiCard` · `Label` · `Layout` · `LayoutContent` · `LayoutFooter` · `LayoutHeader` · `LayoutKeepAliveViewport` · `LayoutSider` · `LayoutTabBar` · `LightFilter` · `Link` · `List` · `ListButton` · `ListFooter` · `ListInferencer` · `ListItem` · `ListItemMeta` · `ListPage` · `ListPagination` · `LiveIndicator` · `LockScreen` · `LoginForm` · `LoginFormPage` · `LoginPage` · `LoginTemplate` · `MOBILE_QUERY` · `MarkdownField` · `Marquee` · `Masonry` · `MasterDetailView` · `MediaLibraryModal` · `MediaPlayer` · `MediaThumbnail` · `MemberList` · `MembersStarterPage` · `Mention` · `Mentions` · `MentionsInput` · `Menu` · `MenuItem` · `MenuItemGroup` · `Message` · `MetricBlock` · `MetricGrid` · `MetricStrip` · `Modal` · `ModalForm` · `ModalStepsForm` · `MoneyInput` · `MonitorTemplate` · `MonthPicker` · `MultiDimensionAnalysisTemplate` · `MultiSelectField` · `MultiTabKeepAlive` · `NUMERIC_INPUT_LOCALES` · `NavigateToResource` · `NetworkTable` · `NetworkUserCard` · `Notification` · `NotificationCenter` · `NotificationDrawer` · `NotificationDrawerItem` · `NotificationHost` · `NotificationsSettings` · `NumberField` · `NumberInput` · `NumericInput` · `OfflineBanner` · `OfflineSyncBanner` · `OtpInput` · `Overflow` · `OverflowList` · `PHONE_DIAL_CODES` · `PageContainer` · `PageHeader` · `PagePattern` · `PageSection` · `PageSkeleton` · `PageToolbar` · `Paragraph` · `PasswordInput` · `PercentField` · `PercentInput` · `PermissionMatrix` · `PhoneField` · `PhoneInput` · `PivotExportButton` · `Popconfirm` · `PresenceAvatarGroup` · `PresenceAvatars` · `ProCard` · `ProCardDivider` · `ProCardGroup` · `ProCardTabPane` · `ProDescriptionDictValue` · `ProDescriptions` · `ProField` · `ProForm` · `ProFormCaptcha` · `ProFormCascader` · `ProFormCheckbox` · `ProFormColorPicker` · `ProFormDatePicker` · `ProFormDateRangePicker` · `ProFormDateTimePicker` · `ProFormDateTimeRangePicker` · `ProFormDependency` · `ProFormDigit` · `ProFormDigitRange` · `ProFormFieldOption` · `ProFormFieldSet` · `ProFormFieldShell` · `ProFormGroup` · `ProFormList` · `ProFormMoney` · `ProFormPassword` · `ProFormRadio` · `ProFormRate` · `ProFormSegmented` · `ProFormSelect` · `ProFormSlider` · `ProFormSwitch` · `ProFormText` · `ProFormTextArea` · `ProFormTimePicker` · `ProFormTimeRangePicker` · `ProFormTreeSelect` · `ProFormUploadButton` · `ProFormUploadDragger` · `ProList` · `ProSkeleton` · `ProfileCard` · `ProfilePage` · `ProfileTemplate` · `ProfileVariantSections` · `Progress` · `ProjectCard` · `ProjectsGrid` · `PublicProfilePage` · `QRCode` · `QuarterPicker` · `QueryBuilder` · `QueryFilter` · `REDUCED_MOTION_QUERY` · `Radio` · `RadioGroup` · `RadioItem` · `RangePicker` · `RangeSlider` · `Rate` · `RatingField` · `RecordDetailDrawer` · `RefreshButton` · `RegisterPage` · `RegisterResultPage` · `RelationField` · `RelationPicker` · `ResizableGrid` · `ResizeBox` · `ResourceAccessGuard` · `ResourceInferencer` · `ResourceOperationsPage` · `ResourceOverview` · `Result` · `ResultPage` · `ResultTemplate` · `RetryTaskButton` · `Ribbon` · `RichSelect` · `RichTextField` · `RolesSettings` · `RouteAccessGuard` · `Row` · `RowActions` · `SafeDeleteConfirm` · `SaveButton` · `SavedViewsMenu` · `ScreenLock` · `ScrollArea` · `ScrollableTable` · `Scrollbar` · `SearchListTemplate` · `SearchTableTemplate` · `SearchTableToolbar` · `SectionHeader` · `SecurityEventTable` · `SecurityLogPage` · `SecuritySettings` · `Segmented` · `SegmentedControl` · `SegmentedOption` · `Select` · `SelectField` · `Separator` · `SettingsEnterprisePage` · `SettingsFieldRow` · `SettingsGroup` · `SettingsPage` · `SettingsPlainPage` · `SettingsSidebarPage` · `ShowButton` · `ShowInferencer` · `ShowPage` · `Sidebar` · `Skeleton` · `SkeletonAvatar` · `SkeletonAvatarPart` · `SkeletonButton` · `SkeletonButtonPart` · `SkeletonForm` · `SkeletonFormPart` · `SkeletonImage` · `SkeletonInput` · `SkeletonInputPart` · `SkeletonNode` · `SkeletonTable` · `SkeletonTablePart` · `Slider` · `SliderCaptcha` · `Space` · `SpaceCompact` · `Spin` · `Split` · `SplitNavigationRail` · `SplitPaneLayout` · `Splitter` · `SplitterPanel` · `Statistic` · `StatisticCard` · `StatisticCardGroup` · `StatisticTimer` · `StatsCard` · `StatusBadge` · `StatusPill` · `StatusTabs` · `StepForm` · `StepFormTemplate` · `StepWizard` · `Steps` · `StepsForm` · `SubMenu` · `SvadminLogo` · `Switch` · `SystemErrorState` · `TABLET_QUERY` · `TOUCH_QUERY` · `TabBar` · `TableSummary` · `TableToolbar` · `TableTransfer` · `Tag` · `TagField` · `TagSelect` · `TagsInput` · `TaskDetails` · `TaskList` · `TaskProgressBar` · `TaskQueueDrawer` · `TaskStatusBadge` · `TeamCard` · `TeamCrewTablePage` · `TeamMembersPage` · `TeamsShowcase` · `TemplatePageShell` · `TenantSwitcher` · `Text` · `TextDiffViewer` · `TextField` · `Textarea` · `ThemeSettingsDrawer` · `ThemedTitle` · `TimePicker` · `TimePickerPanel` · `TimeRangePicker` · `Timeline` · `TimelineItemNode` · `Title` · `Toast` · `TooltipButton` · `TopProgressBar` · `Tour` · `TourGuide` · `Transfer` · `Tree` · `TreeSelect` · `TreeTable` · `TreeTransfer` · `Trend` · `TrendIndicator` · `Trigger` · `TwoFactorAuthPage` · `TwoFactorStepper` · `Typography` · `TypographyEllipsis` · `TypographyParagraph` · `TypographyText` · `UndoableNotification` · `UnsavedChangesGuard` · `UnsavedChangesModal` · `UnsavedChangesPrompt` · `UpdatePasswordPage` · `Upload` · `UploadField` · `UrlField` · `UserCardsNFTPage` · `UserInfoTemplate` · `UserProfilePage` · `UserSettingsTemplate` · `VerificationCode` · `VersionDiffViewer` · `VideoPlayer` · `ViewModeToggle` · `VirtualList` · `VirtualTable` · `VirtualTreeSelect` · `WaterMark` · `Watermark` · `WatermarkContainer` · `WeekPicker` · `WorkflowStepper` · `WorkplaceTemplate` · `WorkspaceActionBar` · `WorkspaceInspector` · `WorkspaceLayout` · `WorkspaceSplitPane` · `WorkspaceStageStepper` · `WorkspaceTabBar` · `YearPicker`

### @svadmin/ui-enterprise (251 enterprise exports)

`AbacPolicyMatrix` · `AccessRevocationMatrix` · `ActionPalette` · `AdminCopilotWidget` · `AlertBanner` · `AlertIncidentTimeline` · `AnnouncementBanner` · `ApiPlayground` · `ApiRouteRuleCard` · `ApprovalActionCard` · `ApprovalCenter` · `ApprovalChainBuilder` · `ApprovalNodeDrawer` · `ApprovalTimeline` · `ApprovalTimelineStatus` · `ApproverNodeConfig` · `AsyncExportModal` · `AttributeBasedAccessControlMatrix` · `AudioFeedbackProvider` · `AudioVisualInspector` · `AuditSnapshotCapture` · `AuditTrailInspector` · `BackgroundTaskDrawer` · `BatchImportDropzone` · `BatchImportPipeline` · `BillingInvoiceDrawer` · `BpmnWorkflowDesigner` · `CannedResponsePicker` · `CanvasAnnotation` · `CascadingAssigner` · `ChartAnnotationOverlay` · `CircuitBreakerCard` · `ClusterHealthMatrix` · `ClusterTopologyGraph` · `ClusterTrafficVisualizer` · `ColumnMappingBuilder` · `ColumnMappingTable` · `ComplianceEvidenceCard` · `ComplianceWordFilter` · `ContentModerationCenter` · `ContentReviewWorkbench` · `ContractClauseDiffViewer` · `ContractSigningPad` · `ConversionFunnel` · `CopilotFloatWidget` · `CronExpressionBuilder` · `CronSchedulerMatrix` · `CrossAppStateBus` · `CrossTableSummary` · `DashboardGridLayout` · `DashboardLayoutStorage` · `DashboardPresetManager` · `DashboardWidget` · `DataArchiveStudio` · `DataFreshnessIndicator` · `DataImportDropzone` · `DataImportPipeline` · `DataLineageGraph` · `DataMaskCenter` · `DataMaskPolicyEngine` · `DataRetentionPolicyEditor` · `DataScopeRuleEditor` · `DataScreenContainer` · `DatabaseQueryRunner` · `DecisionTable` · `DiagnosticInspector` · `DocumentPrintPreview` · `DocumentPrintStudio` · `DualApprovalGate` · `DynamicSplitter` · `DynamicWidgetGrid` · `ElectronicSealInspector` · `ElectronicSealStamp` · `ElectronicSealValidationType` · `EmbeddedSandbox` · `EmployeeOffboardingAuditor` · `EntityComparisonDrawer` · `EnvVariableEditor` · `ExcelExportButton` · `ExcelImportWizard` · `ExifMetadataAuditor` · `ExportCenterModal` · `ExportSecurityWatermark` · `FeatureAnnouncementModal` · `FeatureFlagStudio` · `FieldLineageTracker` · `FieldMappingBuilder` · `FieldMappingTable` · `FormulaField` · `FreshnessPill` · `FullscreenDashboardLayout` · `GanttChart` · `GatewayHttpMethod` · `GatewayRouteEditor` · `GeoScatterMap` · `GlobalCommandOmnibar` · `GrayReleaseManager` · `HandoverChecklistDrawer` · `HealthServiceStatus` · `HmacSignatureCalculator` · `HotkeysGuideModal` · `HotkeysHelpModal` · `HttpQuickRunner` · `I18nLanguagePackEditor` · `I18nStudio` · `IconApprove` · `IconAudit` · `IconBilling` · `IconCluster` · `IconMonitor` · `IconReject` · `IconSeal` · `IconSecurity` · `IconTenant` · `IconWorkflow` · `IdentityProviderManager` · `ImportDataValidator` · `ImportPreviewValidator` · `IncidentWarRoomDrawer` · `InvoiceDetailDrawer` · `IpAccessControlDrawer` · `IpAccessRuleEditor` · `IpWhitelistDrawer` · `KanbanBoard` · `LegalClauseComparator` · `LiveStreamLogViewer` · `LocalStorageAdapter` · `LogicalRuleTree` · `MaskedText` · `MasterSubTableDrawer` · `MediaAuthenticityAuditCard` · `MediaCardSelect` · `MediaGallery` · `MediaInspectionCard` · `MemoryStorageAdapter` · `MetricEventAnnotation` · `MetricsDeltaPill` · `MicroAppBridge` · `MicroAppBridgeMessage` · `MicroAppFrame` · `MicroAppRouteSync` · `MicroAppSandbox` · `MicroAppStateBusIndicator` · `MockDataInterceptor` · `MockHttpMethod` · `MultiModalMediaGallery` · `MultiQuotaProgress` · `NestedRecordExplorer` · `NumberRoll` · `OfflineGuard` · `OfflineMockStudio` · `OmnibarCommandPalette` · `OrgChart` · `OrgTreePicker` · `PdfDocumentViewer` · `PeriodComparisonCard` · `PermissionAuditDiffModal` · `PermissionSimulator` · `PipelineFunnelChart` · `PivotDrilldownModal` · `PivotMatrix` · `PivotTable` · `PlanUsageQuotaBar` · `PricingCard` · `PricingMatrixTable` · `PricingTable` · `PrintPreviewModal` · `PrintTemplateDesigner` · `PrintableBill` · `PrintableReportLayout` · `PrivilegeDeprovisionCard` · `PrivilegeElevationModal` · `QueryAiExplainer` · `QuickActionDrawer` · `QuickReplyDrawer` · `QuotaEnforcementGuard` · `QuotaProgressBar` · `RateLimitPolicyPanel` · `RealtimeMonitorView` · `RecordAnnotationBox` · `RecordCompareModal` · `RegionDistributionMap` · `RemoteKVAdapter` · `ReportPrintLayout` · `ResizableSplitter` · `ResourceCapacityPredictor` · `RolePermissionComparator` · `RolePermissionSandbox` · `RoleSwitcher` · `RowLevelSecurityEditor` · `RuleExpressionBuilder` · `SankeyChart` · `ScheduledJobManager` · `SchemaVisualModeler` · `ScreenAntiLeakGuard` · `SecretVaultManager` · `SecureDataExporter` · `SecurityAuditTimeline` · `SensitiveDataMask` · `SensitiveWordAuditor` · `ServerStatusGrid` · `ServiceDeskTicketCard` · `ServiceHealthGrid` · `SessionTimeoutGuard` · `ShiftScheduler` · `SignatureDebugger` · `SignaturePad` · `SnapshotTimelineReplay` · `SpreadsheetView` · `SqlConsole` · `SqlRuleAiExplainer` · `SslCertificateMonitorCard` · `SsoConnectionStudio` · `StampAuthenticityCard` · `StepUpAuthModal` · `SubAppRuntimeSandbox` · `SubAppUrlSynchronizer` · `SupportTicketCard` · `SystemCapacityForecastCard` · `SystemHealthCheckDashboard` · `TableAggregationFooter` · `TableClipboardManager` · `TableColumnSumSummary` · `TailLogConsole` · `TaskCenter` · `TenantContextSwitcher` · `TenantQuotasMatrix` · `ThreadedCommentDrawer` · `TierFeatureComparison` · `TimeTravelDiff` · `TlsCertExpiryRadar` · `TrafficTopologyInspector` · `TranslationManager` · `TreeTransfer` · `TreeTransferSelect` · `TwoPersonRuleModal` · `UsageCard` · `VirtualCardGrid` · `WatermarkPolicyStudio` · `WebhookEventSimulator` · `WebhookSimulator` · `WhatIsNewModal` · `WidgetContainer` · `WorkShiftCalendar` · `WorkflowDesigner` · `WorkflowExecutionTracker` · `WorkflowGraphDesigner` · `WorkflowInstanceTracker` · `WorkflowNodeInspector` · `WorkflowProcessCard` · `WorkspaceContextSwitcher`

### @svadmin/charts (57 chart exports)

`AreaChart` · `BarChart` · `BidirectionalBarChart` · `BoxPlotChart` · `BubbleChart` · `BulletChart` · `CANVAS_FAST_PATH_THRESHOLD` · `CHART_BRUSH_CONTEXT_KEY` · `CHART_CONFIG_CONTEXT_KEY` · `CHART_PALETTE` · `CHINA_BOUNDS` · `CHINA_GEO_FEATURES` · `CalendarHeatmapChart` · `CandlestickChart` · `ChartContainer` · `ChartInteractiveOverlay` · `ChartLegendContent` · `ChartTooltipContent` · `ChordChart` · `ComboChart` · `DecompositionTreeChart` · `DonutChart` · `DualAxesChart` · `FacetChart` · `FunnelChart` · `GaugeChart` · `GeoMapChart` · `GraphChart` · `HeatmapChart` · `HistogramChart` · `LineChart` · `LiquidChart` · `MarimekkoChart` · `OrganizationGraph` · `ParallelChart` · `PieChart` · `RadarChart` · `RadialBarChart` · `RingProgress` · `RoseChart` · `SankeyChart` · `ScatterChart` · `SpeedometerGauge` · `StockChart` · `SunburstChart` · `TinyArea` · `TinyColumn` · `TinyLine` · `TinyProgress` · `TinySparkline` · `TreemapChart` · `VennChart` · `ViolinChart` · `WORLD_BOUNDS` · `WORLD_GEO_FEATURES` · `WaterfallChart` · `WordCloudChart`
