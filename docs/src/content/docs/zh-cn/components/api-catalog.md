---
title: 组件 API 全量索引
description: 从 component-registry 与 design-contract 自动生成的标准组件 Props、状态矩阵与 Svelte 5 用法示例。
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
| width | enum |  | default | narrow, default, wide |  |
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
| width | enum |  | default | narrow, default, wide |  |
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

## 公共包全量导出索引

### @svadmin/ui（455 个组件导出）

`AboutSettings` · `ActivityFeed` · `ActivityTimeline` · `AdminApp` · `AdminLockController` · `AdvancedQueryBuilder` · `Affix` · `Anchor` · `AnimatedCounter` · `AnomalyBadge` · `AntiTamperWatermark` · `ApiKeyList` · `ApiSettings` · `App` · `AppFooter` · `AppShellPage` · `AppearanceSettings` · `AreaChart` · `AuditSection` · `AuditTimeline` · `AuthPageShell` · `Authenticated` · `AutoComplete` · `AutoForm` · `AutoSaveIndicator` · `AutoTable` · `Avatar` · `AvatarField` · `AvatarGroup` · `BackTop` · `Badge` · `BadgeRibbon` · `BarChart` · `BatchActionBar` · `BatchEditModal` · `BatchEditorModal` · `BooleanField` · `Breadcrumbs` · `Button` · `ButtonGroup` · `Calendar` · `Can` · `CanAccess` · `CardGrid` · `CardMeta` · `Carousel` · `Cascader` · `CatchAllNavigate` · `ChartContainer` · `CheckCard` · `CheckCardGroup` · `CheckableTag` · `Checkbox` · `CheckboxGroup` · `CloneButton` · `CodeField` · `Col` · `Collapse` · `ColorPicker` · `ColumnFilterBuilder` · `ColumnHeaderFilter` · `ColumnSettings` · `ColumnVisibilityDrawer` · `ComboboxField` · `Command` · `CommandPalette` · `Comment` · `CommentThread` · `CompanyProfilePage` · `ConfigErrorScreen` · `ConfigProvider` · `ConfigurationPage` · `ConfirmDialog` · `ConfirmDialogHost` · `ContentPageHeader` · `ContentPageShell` · `ContextMenu` · `CopyButton` · `CopyField` · `CopyableText` · `Countdown` · `CoverageMatrix` · `CreateButton` · `CreateInferencer` · `CreatePage` · `CurrencyField` · `CursorListFooter` · `DARK_QUERY` · `DEFAULT_CUSTOM_BRAND_COLOR` · `DashboardMetricGrid` · `DashboardPage` · `DashboardView` · `DataPanel` · `DataState` · `DataTableShell` · `DateField` · `DatePicker` · `DateRangeField` · `DateRangeInput` · `DateRangePicker` · `DateTimeInput` · `DateTimePicker` · `DateTimeRangePicker` · `DeleteButton` · `DescriptionList` · `Descriptions` · `DetailDrawer` · `DevTools` · `DevframePanel` · `DiffViewer` · `DigitRangeField` · `DigitRangeInput` · `DirectoryTree` · `Divider` · `DonutChart` · `DraggableGrid` · `DraggableHeader` · `DraggableRowTable` · `DrawerForm` · `DropdownButton` · `DynamicFormList` · `EditButton` · `EditInferencer` · `EditPage` · `EditableTable` · `EditableTabs` · `EllipsisText` · `EmailField` · `Empty` · `EmptyState` · `ErrorBoundary` · `ErrorComponent` · `ErrorPage` · `ErrorSummary` · `EvidenceCard` · `ExportButton` · `FONT_FAMILY_MAP` · `FeedbackNotice` · `FieldRenderer` · `FileBrowser` · `FileField` · `FileList` · `FileUpload` · `FilterBuilder` · `FilterDropdown` · `FilterTagBar` · `FilterToolbar` · `Flex` · `FloatButton` · `FloatButtonBackTop` · `FloatButtonGroup` · `FooterToolbar` · `ForgotPasswordPage` · `Form` · `FormDependency` · `FormItem` · `FullScreenButton` · `FullscreenButton` · `FunnelChart` · `GaugeChart` · `GetStartedPage` · `GlobalNoticeDrawer` · `GlobalShortcuts` · `Grid` · `GridCell` · `GroupedTable` · `Header` · `HeatmapChart` · `HighlightText` · `INTENT_PRELOAD_BUDGET` · `Icon` · `Image` · `ImageCropper` · `ImageField` · `ImagePreview` · `ImagePreviewGroup` · `ImportButton` · `ImportDropzone` · `ImportMembersPage` · `ImportWizard` · `InferencerPanel` · `InfiniteList` · `InlineEdit` · `Input` · `InputGroup` · `InputNumber` · `InputSearch` · `InputTag` · `IntegrationCard` · `IntegrationsSettings` · `ItemList` · `JsonField` · `JsonSchemaForm` · `JsonViewer` · `KeyboardShortcuts` · `KeyboardShortcutsModal` · `KpiCard` · `Label` · `Layout` · `LayoutContent` · `LayoutFooter` · `LayoutHeader` · `LayoutKeepAliveViewport` · `LayoutSider` · `LayoutTabBar` · `LightFilter` · `LineChart` · `Link` · `List` · `ListButton` · `ListFooter` · `ListInferencer` · `ListPage` · `ListPagination` · `LiveIndicator` · `LockScreen` · `LoginPage` · `MOBILE_QUERY` · `MarkdownField` · `Marquee` · `Masonry` · `MasterDetailView` · `MediaLibraryModal` · `MediaPlayer` · `MediaThumbnail` · `MemberList` · `MembersStarterPage` · `Mention` · `Mentions` · `MentionsInput` · `Menu` · `Message` · `MetricBlock` · `MetricGrid` · `MetricStrip` · `ModalForm` · `ModalStepsForm` · `MoneyInput` · `MultiSelectField` · `MultiTabKeepAlive` · `NUMERIC_INPUT_LOCALES` · `NavigateToResource` · `NetworkTable` · `NetworkUserCard` · `Notification` · `NotificationCenter` · `NotificationDrawer` · `NotificationDrawerItem` · `NotificationHost` · `NotificationsSettings` · `NumberField` · `NumberInput` · `NumericInput` · `OfflineBanner` · `OfflineSyncBanner` · `OtpInput` · `Overflow` · `OverflowList` · `PHONE_DIAL_CODES` · `PageContainer` · `PageHeader` · `PagePattern` · `PageSection` · `PageSkeleton` · `PageToolbar` · `Paragraph` · `PasswordInput` · `PercentField` · `PercentInput` · `PhoneField` · `PhoneInput` · `PieChart` · `PivotExportButton` · `Popconfirm` · `PresenceAvatarGroup` · `PresenceAvatars` · `ProCard` · `ProCardDivider` · `ProCardGroup` · `ProCardTabPane` · `ProDescriptions` · `ProFormCaptcha` · `ProFormFieldSet` · `ProFormGroup` · `ProList` · `ProSkeleton` · `ProfileCard` · `ProfilePage` · `ProfileVariantSections` · `Progress` · `ProjectCard` · `ProjectsGrid` · `PublicProfilePage` · `QRCode` · `QueryBuilder` · `QueryFilter` · `REDUCED_MOTION_QUERY` · `RadarChart` · `Radio` · `RadioGroup` · `RadioItem` · `RangeSlider` · `Rate` · `RatingField` · `RecordDetailDrawer` · `RefreshButton` · `RegisterPage` · `RelationField` · `RelationPicker` · `ResizableGrid` · `ResizeBox` · `ResourceAccessGuard` · `ResourceInferencer` · `ResourceOperationsPage` · `ResourceOverview` · `Result` · `ResultPage` · `Ribbon` · `RichSelect` · `RichTextField` · `RoseChart` · `RouteAccessGuard` · `Row` · `RowActions` · `SaveButton` · `SavedViewsMenu` · `ScatterChart` · `ScreenLock` · `ScrollableTable` · `SearchTableToolbar` · `SectionHeader` · `SecurityEventTable` · `SecurityLogPage` · `SecuritySettings` · `Segmented` · `SegmentedControl` · `SegmentedOption` · `Select` · `SelectField` · `Separator` · `SettingsEnterprisePage` · `SettingsFieldRow` · `SettingsGroup` · `SettingsPage` · `SettingsPlainPage` · `SettingsSidebarPage` · `ShowButton` · `ShowInferencer` · `ShowPage` · `Sidebar` · `Skeleton` · `SkeletonAvatar` · `SkeletonAvatarPart` · `SkeletonButton` · `SkeletonButtonPart` · `SkeletonForm` · `SkeletonFormPart` · `SkeletonInput` · `SkeletonInputPart` · `SkeletonTable` · `SkeletonTablePart` · `Slider` · `SliderCaptcha` · `Space` · `SpaceCompact` · `SpeedometerGauge` · `Spin` · `Split` · `SplitNavigationRail` · `SplitPaneLayout` · `Splitter` · `SplitterPanel` · `Statistic` · `StatisticCard` · `StatisticCardGroup` · `StatisticTimer` · `StatsCard` · `StatusBadge` · `StatusPill` · `StatusTabs` · `StepForm` · `StepWizard` · `Steps` · `StepsForm` · `SvadminLogo` · `Switch` · `SystemErrorState` · `TABLET_QUERY` · `TOUCH_QUERY` · `TabBar` · `TableSummary` · `TableToolbar` · `Tag` · `TagField` · `TagsInput` · `TeamCard` · `TeamCrewTablePage` · `TeamMembersPage` · `TeamsShowcase` · `Text` · `TextDiffViewer` · `TextField` · `Textarea` · `ThemeSettingsDrawer` · `ThemedTitle` · `TimePicker` · `TimePickerPanel` · `TimeRangePicker` · `Timeline` · `Title` · `Toast` · `TooltipButton` · `TopProgressBar` · `Tour` · `TourGuide` · `Transfer` · `Tree` · `TreeSelect` · `TreeTable` · `Trend` · `TrendIndicator` · `TwoFactorAuthPage` · `TwoFactorStepper` · `Typography` · `TypographyEllipsis` · `TypographyParagraph` · `TypographyText` · `UndoableNotification` · `UnsavedChangesGuard` · `UnsavedChangesModal` · `UnsavedChangesPrompt` · `UpdatePasswordPage` · `Upload` · `UploadField` · `UrlField` · `UserCardsNFTPage` · `UserProfilePage` · `VerificationCode` · `VersionDiffViewer` · `VideoPlayer` · `ViewModeToggle` · `VirtualList` · `VirtualTable` · `VirtualTreeSelect` · `WaterMark` · `WaterfallChart` · `Watermark` · `WatermarkContainer` · `WorkflowStepper` · `WorkspaceActionBar` · `WorkspaceInspector` · `WorkspaceLayout` · `WorkspaceSplitPane` · `WorkspaceStageStepper` · `WorkspaceTabBar`

### @svadmin/charts（15 个图表导出）

`BoxPlotChart` · `BubbleChart` · `BulletChart` · `CalendarHeatmapChart` · `CandlestickChart` · `ChordChart` · `DualAxesChart` · `GraphChart` · `HistogramChart` · `LiquidChart` · `RadialBarChart` · `SankeyChart` · `SunburstChart` · `TreemapChart` · `WordCloudChart`
