---
title: Component API Catalog
description: Auto-generated Props reference, state matrix, and Svelte 5 snippets from the component registry.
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

## Public Package Export Index

### @svadmin/ui (480 component exports)

`AboutSettings` · `ActivityFeed` · `ActivityTimeline` · `AdminApp` · `AdminLockController` · `AdvancedDetailTemplate` · `AdvancedFormTemplate` · `AdvancedProfileTemplate` · `AdvancedQueryBuilder` · `Affix` · `AnalysisTemplate` · `Anchor` · `AnimatedCounter` · `AnomalyBadge` · `AntiTamperWatermark` · `ApiKeyList` · `ApiSettings` · `App` · `AppFooter` · `AppShellPage` · `AppearanceSettings` · `AuditLogDrawer` · `AuditLogViewer` · `AuditSection` · `AuditTimeline` · `AuthPageShell` · `Authenticated` · `AutoComplete` · `AutoForm` · `AutoSaveIndicator` · `AutoTable` · `Avatar` · `AvatarField` · `AvatarGroup` · `BackTop` · `Badge` · `BadgeRibbon` · `Barcode` · `BasicDetailTemplate` · `BasicFormTemplate` · `BasicListTemplate` · `BasicProfileTemplate` · `BatchActionBar` · `BatchEditModal` · `BatchEditorModal` · `BooleanField` · `Breadcrumbs` · `Button` · `ButtonGroup` · `Calendar` · `Can` · `CanAccess` · `CancelTaskButton` · `CardGrid` · `CardListTemplate` · `CardMeta` · `Carousel` · `Cascader` · `CatchAllNavigate` · `ChartContainer` · `CheckCard` · `CheckCardGroup` · `CheckableTag` · `Checkbox` · `CheckboxGroup` · `CloneButton` · `CodeField` · `Col` · `Collapse` · `ColorPicker` · `ColumnFilterBuilder` · `ColumnHeaderFilter` · `ColumnSettings` · `ColumnVisibilityDrawer` · `ComboboxField` · `Command` · `CommandPalette` · `Comment` · `CommentThread` · `CompanyProfilePage` · `ConcurrentConflictModal` · `ConfigErrorScreen` · `ConfigProvider` · `ConfigurationPage` · `ConfirmDialog` · `ConfirmDialogHost` · `ContentPageHeader` · `ContentPageShell` · `ContextMenu` · `CopyButton` · `CopyField` · `CopyableText` · `Countdown` · `CoverageMatrix` · `CreateButton` · `CreateInferencer` · `CreatePage` · `CurrencyField` · `CursorListFooter` · `DARK_QUERY` · `DEFAULT_CUSTOM_BRAND_COLOR` · `DashboardMetricGrid` · `DashboardPage` · `DashboardView` · `DataPanel` · `DataState` · `DataTableShell` · `DateField` · `DatePicker` · `DateRangeField` · `DateRangeInput` · `DateRangePicker` · `DateTimeInput` · `DateTimePicker` · `DateTimeRangePicker` · `DeleteButton` · `DescriptionList` · `Descriptions` · `DetailDrawer` · `DevTools` · `DevframePanel` · `DiffViewer` · `DigitRangeField` · `DigitRangeInput` · `DirectoryTree` · `Divider` · `DoubleCheckModal` · `DraggableGrid` · `DraggableHeader` · `DraggableRowTable` · `DrawerForm` · `DropdownButton` · `DynamicFormList` · `EditButton` · `EditInferencer` · `EditPage` · `EditableTable` · `EditableTabs` · `EllipsisText` · `EmailField` · `Empty` · `EmptyState` · `ErrorBoundary` · `ErrorComponent` · `ErrorPage` · `ErrorSummary` · `EvidenceCard` · `ExceptionTemplate` · `ExportButton` · `FONT_FAMILY_MAP` · `FeedbackNotice` · `FieldRenderer` · `FileBrowser` · `FileField` · `FileList` · `FileUpload` · `FilterBuilder` · `FilterDropdown` · `FilterTagBar` · `FilterToolbar` · `Flex` · `FloatButton` · `FloatButtonBackTop` · `FloatButtonGroup` · `FooterToolbar` · `ForgotPasswordPage` · `Form` · `FormDependency` · `FormItem` · `FullScreenButton` · `FullscreenButton` · `GetStartedPage` · `GlobalNoticeDrawer` · `GlobalShortcuts` · `Grid` · `GridCell` · `GroupFormTemplate` · `GroupedTable` · `Header` · `HighlightText` · `INTENT_PRELOAD_BUDGET` · `Icon` · `Image` · `ImageCropper` · `ImageField` · `ImagePreview` · `ImagePreviewGroup` · `ImportButton` · `ImportDropzone` · `ImportMembersPage` · `ImportWizard` · `InferencerPanel` · `InfiniteList` · `InlineEdit` · `Input` · `InputGroup` · `InputNumber` · `InputSearch` · `InputTag` · `IntegrationCard` · `IntegrationsSettings` · `ItemList` · `JsonField` · `JsonSchemaForm` · `JsonViewer` · `KeyboardShortcuts` · `KeyboardShortcutsModal` · `KpiCard` · `Label` · `Layout` · `LayoutContent` · `LayoutFooter` · `LayoutHeader` · `LayoutKeepAliveViewport` · `LayoutSider` · `LayoutTabBar` · `LightFilter` · `Link` · `List` · `ListButton` · `ListFooter` · `ListInferencer` · `ListPage` · `ListPagination` · `LiveIndicator` · `LockScreen` · `LoginPage` · `MOBILE_QUERY` · `MarkdownField` · `Marquee` · `Masonry` · `MasterDetailView` · `MediaLibraryModal` · `MediaPlayer` · `MediaThumbnail` · `MemberList` · `MembersStarterPage` · `Mention` · `Mentions` · `MentionsInput` · `Menu` · `Message` · `MetricBlock` · `MetricGrid` · `MetricStrip` · `ModalForm` · `ModalStepsForm` · `MoneyInput` · `MonitorTemplate` · `MultiDimensionAnalysisTemplate` · `MultiSelectField` · `MultiTabKeepAlive` · `NUMERIC_INPUT_LOCALES` · `NavigateToResource` · `NetworkTable` · `NetworkUserCard` · `Notification` · `NotificationCenter` · `NotificationDrawer` · `NotificationDrawerItem` · `NotificationHost` · `NotificationsSettings` · `NumberField` · `NumberInput` · `NumericInput` · `OfflineBanner` · `OfflineSyncBanner` · `OtpInput` · `Overflow` · `OverflowList` · `PHONE_DIAL_CODES` · `PageContainer` · `PageHeader` · `PagePattern` · `PageSection` · `PageSkeleton` · `PageToolbar` · `Paragraph` · `PasswordInput` · `PercentField` · `PercentInput` · `PermissionMatrix` · `PhoneField` · `PhoneInput` · `PivotExportButton` · `Popconfirm` · `PresenceAvatarGroup` · `PresenceAvatars` · `ProCard` · `ProCardDivider` · `ProCardGroup` · `ProCardTabPane` · `ProDescriptions` · `ProFormCaptcha` · `ProFormFieldSet` · `ProFormGroup` · `ProList` · `ProSkeleton` · `ProfileCard` · `ProfilePage` · `ProfileTemplate` · `ProfileVariantSections` · `Progress` · `ProjectCard` · `ProjectsGrid` · `PublicProfilePage` · `QRCode` · `QueryBuilder` · `QueryFilter` · `REDUCED_MOTION_QUERY` · `Radio` · `RadioGroup` · `RadioItem` · `RangeSlider` · `Rate` · `RatingField` · `RecordDetailDrawer` · `RefreshButton` · `RegisterPage` · `RelationField` · `RelationPicker` · `ResizableGrid` · `ResizeBox` · `ResourceAccessGuard` · `ResourceInferencer` · `ResourceOperationsPage` · `ResourceOverview` · `Result` · `ResultPage` · `ResultTemplate` · `RetryTaskButton` · `Ribbon` · `RichSelect` · `RichTextField` · `RolesSettings` · `RouteAccessGuard` · `Row` · `RowActions` · `SafeDeleteConfirm` · `SaveButton` · `SavedViewsMenu` · `ScreenLock` · `ScrollableTable` · `SearchListTemplate` · `SearchTableTemplate` · `SearchTableToolbar` · `SectionHeader` · `SecurityEventTable` · `SecurityLogPage` · `SecuritySettings` · `Segmented` · `SegmentedControl` · `SegmentedOption` · `Select` · `SelectField` · `Separator` · `SettingsEnterprisePage` · `SettingsFieldRow` · `SettingsGroup` · `SettingsPage` · `SettingsPlainPage` · `SettingsSidebarPage` · `ShowButton` · `ShowInferencer` · `ShowPage` · `Sidebar` · `Skeleton` · `SkeletonAvatar` · `SkeletonAvatarPart` · `SkeletonButton` · `SkeletonButtonPart` · `SkeletonForm` · `SkeletonFormPart` · `SkeletonInput` · `SkeletonInputPart` · `SkeletonTable` · `SkeletonTablePart` · `Slider` · `SliderCaptcha` · `Space` · `SpaceCompact` · `Spin` · `Split` · `SplitNavigationRail` · `SplitPaneLayout` · `Splitter` · `SplitterPanel` · `Statistic` · `StatisticCard` · `StatisticCardGroup` · `StatisticTimer` · `StatsCard` · `StatusBadge` · `StatusPill` · `StatusTabs` · `StepForm` · `StepFormTemplate` · `StepWizard` · `Steps` · `StepsForm` · `SvadminLogo` · `Switch` · `SystemErrorState` · `TABLET_QUERY` · `TOUCH_QUERY` · `TabBar` · `TableSummary` · `TableToolbar` · `Tag` · `TagField` · `TagsInput` · `TaskDetails` · `TaskList` · `TaskProgressBar` · `TaskQueueDrawer` · `TaskStatusBadge` · `TeamCard` · `TeamCrewTablePage` · `TeamMembersPage` · `TeamsShowcase` · `TemplatePageShell` · `TenantSwitcher` · `Text` · `TextDiffViewer` · `TextField` · `Textarea` · `ThemeSettingsDrawer` · `ThemedTitle` · `TimePicker` · `TimePickerPanel` · `TimeRangePicker` · `Timeline` · `Title` · `Toast` · `TooltipButton` · `TopProgressBar` · `Tour` · `TourGuide` · `Transfer` · `Tree` · `TreeSelect` · `TreeTable` · `Trend` · `TrendIndicator` · `TwoFactorAuthPage` · `TwoFactorStepper` · `Typography` · `TypographyEllipsis` · `TypographyParagraph` · `TypographyText` · `UndoableNotification` · `UnsavedChangesGuard` · `UnsavedChangesModal` · `UnsavedChangesPrompt` · `UpdatePasswordPage` · `Upload` · `UploadField` · `UrlField` · `UserCardsNFTPage` · `UserInfoTemplate` · `UserProfilePage` · `UserSettingsTemplate` · `VerificationCode` · `VersionDiffViewer` · `VideoPlayer` · `ViewModeToggle` · `VirtualList` · `VirtualTable` · `VirtualTreeSelect` · `WaterMark` · `Watermark` · `WatermarkContainer` · `WorkflowStepper` · `WorkplaceTemplate` · `WorkspaceActionBar` · `WorkspaceInspector` · `WorkspaceLayout` · `WorkspaceSplitPane` · `WorkspaceStageStepper` · `WorkspaceTabBar`

### @svadmin/ui-enterprise (251 enterprise exports)

`AbacPolicyMatrix` · `AccessRevocationMatrix` · `ActionPalette` · `AdminCopilotWidget` · `AlertBanner` · `AlertIncidentTimeline` · `AnnouncementBanner` · `ApiPlayground` · `ApiRouteRuleCard` · `ApprovalActionCard` · `ApprovalCenter` · `ApprovalChainBuilder` · `ApprovalNodeDrawer` · `ApprovalTimeline` · `ApprovalTimelineStatus` · `ApproverNodeConfig` · `AsyncExportModal` · `AttributeBasedAccessControlMatrix` · `AudioFeedbackProvider` · `AudioVisualInspector` · `AuditSnapshotCapture` · `AuditTrailInspector` · `BackgroundTaskDrawer` · `BatchImportDropzone` · `BatchImportPipeline` · `BillingInvoiceDrawer` · `BpmnWorkflowDesigner` · `CannedResponsePicker` · `CanvasAnnotation` · `CascadingAssigner` · `ChartAnnotationOverlay` · `CircuitBreakerCard` · `ClusterHealthMatrix` · `ClusterTopologyGraph` · `ClusterTrafficVisualizer` · `ColumnMappingBuilder` · `ColumnMappingTable` · `ComplianceEvidenceCard` · `ComplianceWordFilter` · `ContentModerationCenter` · `ContentReviewWorkbench` · `ContractClauseDiffViewer` · `ContractSigningPad` · `ConversionFunnel` · `CopilotFloatWidget` · `CronExpressionBuilder` · `CronSchedulerMatrix` · `CrossAppStateBus` · `CrossTableSummary` · `DashboardGridLayout` · `DashboardLayoutStorage` · `DashboardPresetManager` · `DashboardWidget` · `DataArchiveStudio` · `DataFreshnessIndicator` · `DataImportDropzone` · `DataImportPipeline` · `DataLineageGraph` · `DataMaskCenter` · `DataMaskPolicyEngine` · `DataRetentionPolicyEditor` · `DataScopeRuleEditor` · `DataScreenContainer` · `DatabaseQueryRunner` · `DecisionTable` · `DiagnosticInspector` · `DocumentPrintPreview` · `DocumentPrintStudio` · `DualApprovalGate` · `DynamicSplitter` · `DynamicWidgetGrid` · `ElectronicSealInspector` · `ElectronicSealStamp` · `ElectronicSealValidationType` · `EmbeddedSandbox` · `EmployeeOffboardingAuditor` · `EntityComparisonDrawer` · `EnvVariableEditor` · `ExcelExportButton` · `ExcelImportWizard` · `ExifMetadataAuditor` · `ExportCenterModal` · `ExportSecurityWatermark` · `FeatureAnnouncementModal` · `FeatureFlagStudio` · `FieldLineageTracker` · `FieldMappingBuilder` · `FieldMappingTable` · `FormulaField` · `FreshnessPill` · `FullscreenDashboardLayout` · `GanttChart` · `GatewayHttpMethod` · `GatewayRouteEditor` · `GeoScatterMap` · `GlobalCommandOmnibar` · `GrayReleaseManager` · `HandoverChecklistDrawer` · `HealthServiceStatus` · `HmacSignatureCalculator` · `HotkeysGuideModal` · `HotkeysHelpModal` · `HttpQuickRunner` · `I18nLanguagePackEditor` · `I18nStudio` · `IconApprove` · `IconAudit` · `IconBilling` · `IconCluster` · `IconMonitor` · `IconReject` · `IconSeal` · `IconSecurity` · `IconTenant` · `IconWorkflow` · `IdentityProviderManager` · `ImportDataValidator` · `ImportPreviewValidator` · `IncidentWarRoomDrawer` · `InvoiceDetailDrawer` · `IpAccessControlDrawer` · `IpAccessRuleEditor` · `IpWhitelistDrawer` · `KanbanBoard` · `LegalClauseComparator` · `LiveStreamLogViewer` · `LocalStorageAdapter` · `LogicalRuleTree` · `MaskedText` · `MasterSubTableDrawer` · `MediaAuthenticityAuditCard` · `MediaCardSelect` · `MediaGallery` · `MediaInspectionCard` · `MemoryStorageAdapter` · `MetricEventAnnotation` · `MetricsDeltaPill` · `MicroAppBridge` · `MicroAppBridgeMessage` · `MicroAppFrame` · `MicroAppRouteSync` · `MicroAppSandbox` · `MicroAppStateBusIndicator` · `MockDataInterceptor` · `MockHttpMethod` · `MultiModalMediaGallery` · `MultiQuotaProgress` · `NestedRecordExplorer` · `NumberRoll` · `OfflineGuard` · `OfflineMockStudio` · `OmnibarCommandPalette` · `OrgChart` · `OrgTreePicker` · `PdfDocumentViewer` · `PeriodComparisonCard` · `PermissionAuditDiffModal` · `PermissionSimulator` · `PipelineFunnelChart` · `PivotDrilldownModal` · `PivotMatrix` · `PivotTable` · `PlanUsageQuotaBar` · `PricingCard` · `PricingMatrixTable` · `PricingTable` · `PrintPreviewModal` · `PrintTemplateDesigner` · `PrintableBill` · `PrintableReportLayout` · `PrivilegeDeprovisionCard` · `PrivilegeElevationModal` · `QueryAiExplainer` · `QuickActionDrawer` · `QuickReplyDrawer` · `QuotaEnforcementGuard` · `QuotaProgressBar` · `RateLimitPolicyPanel` · `RealtimeMonitorView` · `RecordAnnotationBox` · `RecordCompareModal` · `RegionDistributionMap` · `RemoteKVAdapter` · `ReportPrintLayout` · `ResizableSplitter` · `ResourceCapacityPredictor` · `RolePermissionComparator` · `RolePermissionSandbox` · `RoleSwitcher` · `RowLevelSecurityEditor` · `RuleExpressionBuilder` · `SankeyChart` · `ScheduledJobManager` · `SchemaVisualModeler` · `ScreenAntiLeakGuard` · `SecretVaultManager` · `SecureDataExporter` · `SecurityAuditTimeline` · `SensitiveDataMask` · `SensitiveWordAuditor` · `ServerStatusGrid` · `ServiceDeskTicketCard` · `ServiceHealthGrid` · `SessionTimeoutGuard` · `ShiftScheduler` · `SignatureDebugger` · `SignaturePad` · `SnapshotTimelineReplay` · `SpreadsheetView` · `SqlConsole` · `SqlRuleAiExplainer` · `SslCertificateMonitorCard` · `SsoConnectionStudio` · `StampAuthenticityCard` · `StepUpAuthModal` · `SubAppRuntimeSandbox` · `SubAppUrlSynchronizer` · `SupportTicketCard` · `SystemCapacityForecastCard` · `SystemHealthCheckDashboard` · `TableAggregationFooter` · `TableClipboardManager` · `TableColumnSumSummary` · `TailLogConsole` · `TaskCenter` · `TenantContextSwitcher` · `TenantQuotasMatrix` · `ThreadedCommentDrawer` · `TierFeatureComparison` · `TimeTravelDiff` · `TlsCertExpiryRadar` · `TrafficTopologyInspector` · `TranslationManager` · `TreeTransfer` · `TreeTransferSelect` · `TwoPersonRuleModal` · `UsageCard` · `VirtualCardGrid` · `WatermarkPolicyStudio` · `WebhookEventSimulator` · `WebhookSimulator` · `WhatIsNewModal` · `WidgetContainer` · `WorkShiftCalendar` · `WorkflowDesigner` · `WorkflowExecutionTracker` · `WorkflowGraphDesigner` · `WorkflowInstanceTracker` · `WorkflowNodeInspector` · `WorkflowProcessCard` · `WorkspaceContextSwitcher`

### @svadmin/charts (29 chart exports)

`AreaChart` · `BarChart` · `BoxPlotChart` · `BubbleChart` · `BulletChart` · `CHART_PALETTE` · `CalendarHeatmapChart` · `CandlestickChart` · `ChordChart` · `DonutChart` · `DualAxesChart` · `FunnelChart` · `GaugeChart` · `GraphChart` · `HeatmapChart` · `HistogramChart` · `LineChart` · `LiquidChart` · `PieChart` · `RadarChart` · `RadialBarChart` · `RoseChart` · `SankeyChart` · `ScatterChart` · `SpeedometerGauge` · `SunburstChart` · `TreemapChart` · `WaterfallChart` · `WordCloudChart`
