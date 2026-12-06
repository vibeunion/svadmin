// @svadmin/ui/enterprise — 垂直行业与企业级专项业务套件

// Role simulation, monitoring, approval & governance
export { default as RoleSwitcher } from '../components/RoleSwitcher.svelte';
export type { RoleSwitcherProps, RoleItem } from '../components/RoleSwitcher.svelte';
export { default as RealtimeMonitorView } from '../components/RealtimeMonitorView.svelte';
export type { RealtimeMonitorViewProps, MetricCardItem } from '../components/RealtimeMonitorView.svelte';
export { default as ApprovalActionCard } from '../components/ApprovalActionCard.svelte';
export type { ApprovalStatus } from '../components/ApprovalActionCard.svelte';
export { default as ApprovalCenter } from '../components/ApprovalCenter.svelte';
export { default as ApprovalTimeline, type ApprovalTimelineProps, type ApprovalStep, type ApprovalStatus as ApprovalTimelineStatus } from '../components/ApprovalTimeline.svelte';
export { default as WorkflowProcessCard } from '../components/WorkflowProcessCard.svelte';
export type { WorkflowProcessCardProps } from '../components/WorkflowProcessCard.svelte';
export { default as WorkflowDesigner } from '../components/WorkflowDesigner.svelte';
export type { WorkflowDesignerProps, WorkflowNode, WorkflowNodeRenderer } from '../components/WorkflowDesigner.svelte';
/** @deprecated 推荐线性审批流使用 `WorkflowDesigner`，复杂有向图编排使用 `@svadmin/flow`。 */
export { default as WorkflowGraphDesigner, default as BpmnWorkflowDesigner, type WorkflowGraphDesignerProps, type WorkflowGraphNode, type WorkflowNodeType } from '../components/WorkflowGraphDesigner.svelte';
export { default as WorkflowExecutionTracker, default as WorkflowInstanceTracker, type WorkflowExecutionTrackerProps, type ExecutionStep, type ExecutionStatus } from '../components/WorkflowExecutionTracker.svelte';
export { default as WorkflowNodeInspector, default as ApprovalNodeDrawer, type WorkflowNodeInspectorProps, type WorkflowNodeData } from '../components/WorkflowNodeInspector.svelte';
export { default as ApprovalChainBuilder, default as ApproverNodeConfig, type ApprovalChainBuilderProps, type ApprovalChainNode, type ApproverMode, type ApprovalNodeType } from '../components/ApprovalChainBuilder.svelte';
export {
  default as DualApprovalGate,
  default as TwoPersonRuleModal,
  type DualApprovalGateProps,
  type ApprovalMode,
  type DualApprovalState,
  type ReviewerVerificationPayload,
  type DualApprovalRequest,
  type DualApprovalAuditRecord,
} from '../components/DualApprovalGate.svelte';

// Enterprise business icons suite
export * from '../components/icons/index.js';

// Security, masking, RBAC/ABAC, audit & compliance
export { default as SensitiveDataMask } from '../components/SensitiveDataMask.svelte';
export type { MaskType, SensitiveDataMaskProps, CopyMode } from '../components/SensitiveDataMask.svelte';
export { default as MaskedText } from '../components/SensitiveDataMask.svelte';
export { default as PermissionMatrix } from '../components/PermissionMatrix.svelte';
export type { AdminProviderBundle, RoleInfo, ResourceInfo, ActionInfo } from '../types.js';
export { default as RolesSettings } from '../components/RolesSettings.svelte';
export { default as AuditLogViewer } from '../components/AuditLogViewer.svelte';
export { default as AuditLogDrawer } from '../components/AuditLogDrawer.svelte';
export type { AuditLogDrawerLoader } from '../components/AuditLogDrawer.svelte';
export { default as TenantSwitcher } from '../components/TenantSwitcher.svelte';
export type { Tenant } from '../types.js';
export { default as SafeDeleteConfirm, default as DoubleCheckModal, type SafeDeleteConfirmProps, type ImpactItem } from '../components/SafeDeleteConfirm.svelte';
export { default as SliderCaptcha, type SliderCaptchaProps, type SliderCaptchaResult } from '../components/SliderCaptcha.svelte';
export { default as ConcurrentConflictModal, type ConcurrentConflictModalProps, type ConflictFieldDiff } from '../components/ConcurrentConflictModal.svelte';
export { default as DataScopeRuleEditor, default as RowLevelSecurityEditor, type DataScopeRuleEditorProps, type DataScopeRule, type ScopeScopeType } from '../components/DataScopeRuleEditor.svelte';
export { default as ScreenAntiLeakGuard, default as WatermarkPolicyStudio, type ScreenAntiLeakGuardProps } from '../components/ScreenAntiLeakGuard.svelte';
export { default as AuditTrailInspector, default as SecurityAuditTimeline, type AuditTrailInspectorProps, type AuditEventItem, type AuditActor, type AuditFieldChange } from '../components/AuditTrailInspector.svelte';
export { default as AbacPolicyMatrix, default as AttributeBasedAccessControlMatrix, type AbacPolicyMatrixProps, type AbacPolicyRule, type AbacCondition } from '../components/AbacPolicyMatrix.svelte';
export { default as PermissionSimulator, default as RolePermissionSandbox, type PermissionSimulatorProps, type SimulationTargetUser, type SimulatedMenuNode, type SimulatedAction } from '../components/PermissionSimulator.svelte';
export { default as RolePermissionComparator, default as PermissionAuditDiffModal, type RolePermissionComparatorProps, type ResourcePermissionDiff, type PermissionChangeAuditPayload, type CrudAction } from '../components/RolePermissionComparator.svelte';
export { default as DataMaskPolicyEngine, default as DataMaskCenter, type DataMaskPolicyEngineProps, type MaskingPolicyItem, type MaskingRuleType, type MaskingLevel } from '../components/DataMaskPolicyEngine.svelte';
export { default as SecureDataExporter, default as ExportSecurityWatermark, type SecureDataExporterProps, type ExportColumnDef, type ExportAuditPayload } from '../components/SecureDataExporter.svelte';
export {
  default as IpAccessRuleEditor,
  validateIpRuleValue,
  type IpAccessRuleEditorProps,
  type IpAccessRule,
  type IpRuleType,
  type IpRuleAction,
} from '../components/IpAccessRuleEditor.svelte';
export {
  default as IpWhitelistDrawer,
  default as IpAccessControlDrawer,
  type IpWhitelistDrawerProps,
} from '../components/IpWhitelistDrawer.svelte';
export {
  default as StepUpAuthModal,
  default as PrivilegeElevationModal,
  type StepUpAuthMethod,
  type StepUpRiskLevel,
} from '../components/StepUpAuthModal.svelte';
export {
  default as AuditSnapshotCapture,
  default as ComplianceEvidenceCard,
  type AuditSnapshotDiffItem,
} from '../components/AuditSnapshotCapture.svelte';
export {
  default as EmployeeOffboardingAuditor,
  default as HandoverChecklistDrawer,
  type OffboardingEmployee,
  type OffboardingItem,
  type OffboardingCategory,
  type OffboardingItemStatus,
  type SignoffStatus,
} from '../components/EmployeeOffboardingAuditor.svelte';
export {
  default as AccessRevocationMatrix,
  default as PrivilegeDeprovisionCard,
  type TargetSystemAccess,
  type SystemType,
  type PrivilegeLevel,
  type RevocationStatus,
} from '../components/AccessRevocationMatrix.svelte';
export {
  default as DataRetentionPolicyEditor,
  default as DataArchiveStudio,
  type DataRetentionPolicyEditorProps,
} from '../components/DataRetentionPolicyEditor.svelte';
export {
  calculateRetentionMetrics,
  detectPolicyConflicts,
  type RetentionAction,
  type RetentionStatus,
  type RetentionPolicy,
  type RetentionSummaryMetrics,
} from '../components/retention-utils.js';
export {
  default as SensitiveWordAuditor,
  default as ComplianceWordFilter,
  type SensitiveWordAuditorProps,
} from '../components/SensitiveWordAuditor.svelte';
export {
  default as ContentModerationCenter,
  default as ContentReviewWorkbench,
  type ContentModerationCenterProps,
} from '../components/ContentModerationCenter.svelte';
export {
  scanContent,
  type ModerationCategory,
  type ModerationAction,
  type ModerationSeverity,
  type SensitiveWordItem,
  type ModerationMatch,
  type ModerationScanResult,
  type ModerationTicket,
} from '../components/moderation-utils.js';
export {
  default as SsoConnectionStudio,
  default as IdentityProviderManager,
  type SsoConnectionStudioProps,
  type SsoConnection,
  type SsoProtocol,
  type SsoStatus,
  type SsoClaimMapping,
} from '../components/SsoConnectionStudio.svelte';

// SaaS billing, tenant quotas & contracts
export { default as PricingCard } from '../components/PricingCard.svelte';
export type { PricingCardProps, PricingFeature } from '../components/PricingCard.svelte';
export { default as QuotaProgressBar } from '../components/QuotaProgressBar.svelte';
export type { QuotaProgressBarProps } from '../components/QuotaProgressBar.svelte';
export { default as PricingTable, type PricingTableProps, type PricingPlan, type FeatureComparisonRow, type FeatureComparisonGroup } from '../components/PricingTable.svelte';
export { default as UsageCard, type UsageCardProps, type UsageMetric } from '../components/UsageCard.svelte';
export { default as PlanUsageQuotaBar, default as MultiQuotaProgress, type PlanUsageQuotaBarProps, type QuotaItem } from '../components/PlanUsageQuotaBar.svelte';
export { default as TierFeatureComparison, default as PricingMatrixTable, type TierFeatureComparisonProps, type PricingTier, type FeatureGroup, type FeatureRow } from '../components/TierFeatureComparison.svelte';
export { default as BillingInvoiceDrawer, default as InvoiceDetailDrawer, type BillingInvoiceDrawerProps, type InvoiceData, type BillingItem } from '../components/BillingInvoiceDrawer.svelte';
export { default as TenantQuotasMatrix, default as QuotaEnforcementGuard, type TenantQuotasMatrixProps, type TenantQuotaItem } from '../components/TenantQuotasMatrix.svelte';
export { default as TenantContextSwitcher, default as WorkspaceContextSwitcher, type TenantContextSwitcherProps, type TenantItem, type TenantRole } from '../components/TenantContextSwitcher.svelte';
export {
  default as ContractClauseDiffViewer,
  default as LegalClauseComparator,
  type ContractClauseDiffViewerProps,
  type ContractClause,
  type ClauseChangeType,
  type ClauseRiskLevel,
  type ClauseDecisionStatus,
  type ClauseAnnotation,
} from '../components/ContractClauseDiffViewer.svelte';
export { default as ElectronicSealStamp, default as ContractSigningPad, type ElectronicSealStampProps, type SealType } from '../components/ElectronicSealStamp.svelte';
export {
  default as ElectronicSealInspector,
  default as StampAuthenticityCard,
  type ElectronicSealInspectorProps,
  type ElectronicSealInfo,
  type SealValidationStatus,
  type SealType as ElectronicSealValidationType,
  type SealCertificateInfo,
  type SealTimestampInfo,
  type SealVerificationLog,
} from '../components/ElectronicSealInspector.svelte';
export { default as PrintableBill } from '../components/PrintableBill.svelte';
export type { BillItem } from '../components/PrintableBill.svelte';
export { usePrintExport, printElement, type PrintExportOptions } from '../components/usePrintExport.svelte.js';
export { default as PrintableReportLayout, default as ReportPrintLayout, type PrintableReportLayoutProps, type ReportSignatureItem, type ReportMetadataItem } from '../components/PrintableReportLayout.svelte';
export {
  default as PrintTemplateDesigner,
  default as DocumentPrintStudio,
  type PrintTemplateDesignerProps,
} from '../components/PrintTemplateDesigner.svelte';
export {
  default as PrintPreviewModal,
  default as DocumentPrintPreview,
  type PrintPreviewModalProps,
} from '../components/PrintPreviewModal.svelte';
export {
  numberToChineseCurrency,
  type PaperSize,
  type PrintColumn,
  type PrintTemplateConfig,
} from '../components/print-utils.js';

// Data import/export pipelines, spreadsheet, pivot & analytics
export { default as ExcelImportWizard } from '../components/ExcelImportWizard.svelte';
export type { ExcelImportWizardProps, ExcelImportField } from '../components/ExcelImportWizard.svelte';
export { default as ExcelExportButton } from '../components/ExcelExportButton.svelte';
export type { ExcelExportButtonProps, ExcelExportColumn } from '../components/ExcelExportButton.svelte';
export { default as PivotDrilldownModal, type PivotDrilldownModalProps, type PivotDrilldownColumn, type PivotDrilldownFilter } from '../components/PivotDrilldownModal.svelte';
export { default as PivotTable } from '../components/PivotTable.svelte';
export type { AggregationFn } from '../components/PivotTable.svelte';
export { default as PivotMatrix, default as CrossTableSummary, type PivotMatrixProps, type PivotDimension, type PivotMeasure } from '../components/PivotMatrix.svelte';
export { default as SpreadsheetView } from '../components/SpreadsheetView.svelte';
export type { SheetData, SpreadsheetLimits } from '../components/SpreadsheetView.svelte';
export { default as DecisionTable } from '../components/DecisionTable.svelte';
export type { DecisionColumn, DecisionRule } from '../components/DecisionTable.svelte';
export { useTableClipboard, parseClipboardText, parseDelimitedText, matchColumnsToDefinitions, copyRowsToClipboard, type ColumnDef, type ColumnMapping, type ParsedClipboardTable } from '../components/useTableClipboard.svelte.js';
export { default as TableClipboardManager, type TableClipboardManagerProps } from '../components/TableClipboardManager.svelte';
export { default as DataImportDropzone, default as BatchImportDropzone, type DataImportDropzoneProps } from '../components/DataImportDropzone.svelte';
export { default as ColumnMappingTable, default as FieldMappingTable, type ColumnMappingTableProps, type TargetFieldConfig } from '../components/ColumnMappingTable.svelte';
export { default as FieldMappingBuilder, default as ColumnMappingBuilder, type FieldMappingBuilderProps, type SourceField, type TargetField, type FieldMappingRule, type TransformType } from '../components/FieldMappingBuilder.svelte';
export { default as ImportPreviewValidator, default as ImportDataValidator, type ImportPreviewValidatorProps, type RowValidationError } from '../components/ImportPreviewValidator.svelte';
export { default as DataImportPipeline, default as BatchImportPipeline, type DataImportPipelineProps, type ValidationRule, type PipelineValidationError } from '../components/DataImportPipeline.svelte';
export { default as AsyncExportModal, default as ExportCenterModal, type AsyncExportModalProps, type ExportConfig, type ExportResult, type ExportScope, type ExportFormat } from '../components/AsyncExportModal.svelte';
export { default as TableAggregationFooter, default as TableColumnSumSummary, type TableAggregationFooterProps, type AggregationColumnConfig, type AggregationOp } from '../components/TableAggregationFooter.svelte';
export { default as MasterSubTableDrawer, default as NestedRecordExplorer, type MasterSubTableDrawerProps, type MasterFieldMeta, type SubTableColumnMeta } from '../components/MasterSubTableDrawer.svelte';
export { default as RecordCompareModal, default as EntityComparisonDrawer, type RecordCompareModalProps, type CompareFieldConfig } from '../components/RecordCompareModal.svelte';
export { default as DataLineageGraph, default as FieldLineageTracker, type DataLineageGraphProps, type LineageNode, type LineageEdge, type LineageNodeType } from '../components/DataLineageGraph.svelte';
export { default as ConversionFunnel, default as PipelineFunnelChart, type ConversionFunnelProps, type FunnelStageItem } from '../components/ConversionFunnel.svelte';
export { default as SankeyChart, type SankeyChartProps, type SankeyNode, type SankeyLink } from '../components/SankeyChart.svelte';
export { default as GeoScatterMap, default as RegionDistributionMap, type GeoScatterMapProps, type GeoRegionData } from '../components/GeoScatterMap.svelte';
export { default as PeriodComparisonCard, default as MetricsDeltaPill, type PeriodComparisonCardProps } from '../components/PeriodComparisonCard.svelte';
export { default as DataScreenContainer, default as FullscreenDashboardLayout, type DataScreenContainerProps } from '../components/DataScreenContainer.svelte';
export { default as DashboardGridLayout, default as DynamicWidgetGrid, type DashboardGridLayoutProps, type DashboardGridItem } from '../components/DashboardGridLayout.svelte';
export { default as DashboardLayoutStorage, default as DashboardPresetManager, type DashboardLayoutStorageProps, type DashboardPreset } from '../components/DashboardLayoutStorage.svelte';
export { default as ChartAnnotationOverlay, default as MetricEventAnnotation, type ChartAnnotationOverlayProps, type ChartAnnotationItem } from '../components/ChartAnnotationOverlay.svelte';
export { default as WidgetContainer, default as DashboardWidget, type WidgetContainerProps } from '../components/WidgetContainer.svelte';
export { default as DataFreshnessIndicator, default as FreshnessPill, type DataFreshnessIndicatorProps, type FreshnessStatus, type PollInterval } from '../components/DataFreshnessIndicator.svelte';

// Ops, cluster, gateway, micro-app, developer tools & enterprise workspaces
export { default as ClusterTopologyGraph, default as ServiceHealthGrid, type ClusterTopologyGraphProps, type ClusterTopologyNode, type ClusterTopologyEdge, type ClusterNodeHealth, type ClusterNodeType } from '../components/ClusterTopologyGraph.svelte';
export { default as ServerStatusGrid, default as ClusterHealthMatrix, type ServerStatusGridProps, type ServerNode, type NodeHealthStatus } from '../components/ServerStatusGrid.svelte';
export {
  default as TrafficTopologyInspector,
  default as ClusterTrafficVisualizer,
  type TrafficTopologyInspectorProps,
  type TopologyNode,
  type TopologyEdge,
  type TopologyNodeStatus,
  type TopologyNodeType,
} from '../components/TrafficTopologyInspector.svelte';
export {
  default as SslCertificateMonitorCard,
  default as TlsCertExpiryRadar,
  type SslCertificateMonitorCardProps,
  type SslCertificateData,
  type CertSecurityLevel,
} from '../components/SslCertificateMonitorCard.svelte';
export {
  default as GatewayRouteEditor,
  default as ApiRouteRuleCard,
  type HttpMethod as GatewayHttpMethod,
  type HeaderMatchRule,
  type GatewayRouteConfig,
} from '../components/GatewayRouteEditor.svelte';
export {
  default as RateLimitPolicyPanel,
  default as CircuitBreakerCard,
  type CircuitBreakerState,
  type RateLimitDimension,
  type FallbackStrategy,
  type RateLimitPolicyConfig,
} from '../components/RateLimitPolicyPanel.svelte';
export { default as IncidentWarRoomDrawer, default as AlertIncidentTimeline, type IncidentWarRoomDrawerProps, type IncidentTimelineEvent, type IncidentSeverity } from '../components/IncidentWarRoomDrawer.svelte';
export { default as LiveStreamLogViewer, default as TailLogConsole, type LiveStreamLogViewerProps, type LogEntry, type LogLevel } from '../components/LiveStreamLogViewer.svelte';
export { default as SystemHealthCheckDashboard, default as DiagnosticInspector, type SystemHealthCheckDashboardProps, type HealthServiceCheck, type ServiceStatus as HealthServiceStatus } from '../components/SystemHealthCheckDashboard.svelte';
export { default as SystemCapacityForecastCard, default as ResourceCapacityPredictor, type SystemCapacityForecastCardProps, type CapacityMetricPoint } from '../components/SystemCapacityForecastCard.svelte';
export { default as ScheduledJobManager, default as CronSchedulerMatrix, type ScheduledJobManagerProps, type ScheduledJobItem, type ScheduledJobStatus } from '../components/ScheduledJobManager.svelte';
export { default as CronExpressionBuilder, type CronExpressionBuilderProps, type CronPreset } from '../components/CronExpressionBuilder.svelte';
export { default as SqlConsole, default as DatabaseQueryRunner, type SqlConsoleProps, type SqlQueryResult } from '../components/SqlConsole.svelte';
export { default as EnvVariableEditor, default as SecretVaultManager, type EnvVariableEditorProps, type EnvVariableItem } from '../components/EnvVariableEditor.svelte';
export { default as WebhookSimulator, default as WebhookEventSimulator, type WebhookSimulatorProps, type WebhookEventPreset, type WebhookDeliveryResult } from '../components/WebhookSimulator.svelte';
export { default as HmacSignatureCalculator, default as SignatureDebugger, type HmacSignatureCalculatorProps, type HmacAlgorithm } from '../components/HmacSignatureCalculator.svelte';
export { default as ApiPlayground, default as HttpQuickRunner, type ApiPlaygroundProps, type HttpMethod, type ApiResponse } from '../components/ApiPlayground.svelte';
export { default as MockDataInterceptor, default as OfflineMockStudio, type MockDataInterceptorProps, type MockRuleItem, type HttpMethod as MockHttpMethod } from '../components/MockDataInterceptor.svelte';
export { default as MicroAppFrame, default as EmbeddedSandbox, type MicroAppFrameProps, type MicroAppMessage } from '../components/MicroAppFrame.svelte';
export { useMicroAppEvent, type UseMicroAppEventOptions, type MicroAppMessage as MicroAppBridgeMessage } from '../components/useMicroAppEvent.svelte.js';
export { default as MicroAppBridge, type MicroAppBridgeProps } from '../components/MicroAppBridge.svelte';
export { default as MicroAppSandbox, default as SubAppRuntimeSandbox, type MicroAppSandboxProps } from '../components/MicroAppSandbox.svelte';
export { useMicroAppState, type UseMicroAppStateOptions, type MicroAppStateMessage } from '../components/useMicroAppState.svelte.js';
export { default as MicroAppStateBusIndicator, default as CrossAppStateBus, type MicroAppStateBusIndicatorProps } from '../components/MicroAppStateBusIndicator.svelte';
export { default as MicroAppRouteSync, default as SubAppUrlSynchronizer, type MicroAppRouteSyncProps } from '../components/MicroAppRouteSync.svelte';
export { default as FeatureFlagStudio, default as GrayReleaseManager, type FeatureFlagStudioProps } from '../components/FeatureFlagStudio.svelte';
export {
  useFeatureFlag,
  createFeatureFlagRegistry,
  evaluateFeatureFlag,
  registerFeatureFlags,
  setFeatureFlag,
  getFeatureFlag,
  clearFeatureFlags,
  hashStringToPercentage,
  type FeatureFlag,
  type FeatureFlagRule,
  type FeatureFlagContext,
  type FeatureFlagRegistry,
} from '../components/useFeatureFlag.svelte.js';

// Organization, collaboration, media, rules & enterprise widgets
export { default as TaskQueueDrawer } from '../components/TaskQueueDrawer.svelte';
export { default as TaskStatusBadge } from '../components/TaskStatusBadge.svelte';
export { default as TaskProgressBar } from '../components/TaskProgressBar.svelte';
export { default as TaskList } from '../components/TaskList.svelte';
export { default as TaskDetails } from '../components/TaskDetails.svelte';
export { default as RetryTaskButton } from '../components/RetryTaskButton.svelte';
export { default as CancelTaskButton } from '../components/CancelTaskButton.svelte';
export { default as TaskCenter, default as BackgroundTaskDrawer, type TaskCenterProps, type BackgroundTask, type BackgroundTaskStatus } from '../components/TaskCenter.svelte';
export { default as TreeTransfer } from '../components/TreeTransfer.svelte';
export type { TreeTransferProps, TreeTransferNode } from '../components/TreeTransfer.svelte';
export { default as TreeTransferSelect, default as CascadingAssigner, type TreeTransferSelectProps, type TreeTransferSelectNode } from '../components/TreeTransferSelect.svelte';
export { default as OrgTreePicker } from '../components/OrgTreePicker.svelte';
export type { OrgTreePickerProps, OrgDepartment, OrgMember } from '../components/OrgTreePicker.svelte';
export { default as OrgChart, type OrgChartProps, type OrgNode } from '../components/OrgChart.svelte';
export { default as ShiftScheduler, default as WorkShiftCalendar, type ShiftSchedulerProps, type ShiftType, type StaffMember, type ShiftAssignment, type ShiftConflictAlert } from '../components/ShiftScheduler.svelte';
export { default as ServiceDeskTicketCard, default as SupportTicketCard, type ServiceDeskTicketCardProps, type TicketPriority, type TicketStatus, type TicketActor, type SlaInfo } from '../components/ServiceDeskTicketCard.svelte';
export { default as CannedResponsePicker, default as QuickReplyDrawer, type CannedResponsePickerProps, type CannedTemplate } from '../components/CannedResponsePicker.svelte';
export { default as ThreadedCommentDrawer, default as RecordAnnotationBox, type ThreadedCommentDrawerProps, type ThreadedComment } from '../components/ThreadedCommentDrawer.svelte';
export { default as SnapshotTimelineReplay, default as TimeTravelDiff, type SnapshotTimelineReplayProps, type SnapshotRevision } from '../components/SnapshotTimelineReplay.svelte';
export { default as ActionPalette, default as QuickActionDrawer, type ActionPaletteProps, type PaletteActionItem } from '../components/ActionPalette.svelte';
/** @deprecated 建议迁移至 `CommandPalette`（已支持 `items` 自定义命令项）。 */
export { default as OmnibarCommandPalette, default as GlobalCommandOmnibar, type OmnibarCommandPaletteProps, type CommandPaletteItem } from '../components/OmnibarCommandPalette.svelte';
export { default as AdminCopilotWidget, default as CopilotFloatWidget, type AdminCopilotWidgetProps, type CopilotMessage, type CopilotFilterSuggestion } from '../components/AdminCopilotWidget.svelte';
export { default as QueryAiExplainer, default as SqlRuleAiExplainer, type QueryAiExplainerProps } from '../components/QueryAiExplainer.svelte';
export { default as RuleExpressionBuilder, default as LogicalRuleTree, type RuleExpressionBuilderProps, type RuleGroupNode, type RuleLeafNode, type RuleOperator, type RuleFieldOption } from '../components/RuleExpressionBuilder.svelte';
export { default as SchemaVisualModeler, type SchemaVisualModelerProps, type SchemaFieldModel } from '../components/SchemaVisualModeler.svelte';
export { useFormulaEngine, evaluateFormula, type FormulaScope } from '../components/useFormulaEngine.svelte.js';
export { default as FormulaField, type FormulaFieldProps } from '../components/FormulaField.svelte';
export { useDynamicLocale, applyLocalePatch, getLocalePatch, clearLocalePatches, translateDynamic } from '../components/useDynamicLocale.svelte.js';
export { default as I18nLanguagePackEditor, type I18nLanguagePackEditorProps, type I18nEntry } from '../components/I18nLanguagePackEditor.svelte';
export { default as I18nStudio, default as TranslationManager, type I18nStudioProps } from '../components/I18nStudio.svelte';
export { useAudioAlert, playAudioAlert, type AudioAlertType, type AudioAlertOptions } from '../components/useAudioAlert.svelte.js';
export { default as AudioFeedbackProvider, type AudioFeedbackProviderProps } from '../components/AudioFeedbackProvider.svelte';
export { useStorageCache, MemoryStorageAdapter, LocalStorageAdapter, RemoteKVAdapter, defaultMemoryStorage, type StorageAdapter, type UseStorageCacheOptions } from '../components/useStorageCache.svelte.js';
export { useNetworkStatus, type NetworkInformationLike, type NetworkStatusState, type UseNetworkStatusOptions } from '../components/useNetworkStatus.svelte.js';
export { default as OfflineGuard, type OfflineGuardProps } from '../components/OfflineGuard.svelte';
export { useUnsavedChanges, type UseUnsavedChangesOptions } from '../components/useUnsavedChanges.svelte.js';
export { useHotkeys, getRegisteredHotkeys, clearRegisteredHotkeys, parseHotkeyCombo, isMac, type UseHotkeysOptions, type HotkeyItem, type ParsedCombo } from '../components/useHotkeys.svelte.js';
export { useSessionTimeout, type UseSessionTimeoutOptions } from '../components/useSessionTimeout.svelte.js';
export { default as SessionTimeoutGuard, type SessionTimeoutGuardProps } from '../components/SessionTimeoutGuard.svelte';
export { default as FeatureAnnouncementModal, default as WhatIsNewModal, type FeatureAnnouncementModalProps, type FeatureCardItem } from '../components/FeatureAnnouncementModal.svelte';
export { default as HotkeysHelpModal, default as HotkeysGuideModal, type HotkeysHelpModalProps, type HotkeysHelpEntry } from '../components/HotkeysHelpModal.svelte';
export { default as AnnouncementBanner, default as AlertBanner, type AnnouncementBannerProps, type AnnouncementItem } from '../components/AnnouncementBanner.svelte';
export { default as MediaGallery, default as MultiModalMediaGallery, type MediaGalleryProps, type MediaGalleryItem } from '../components/MediaGallery.svelte';
export {
  default as AudioVisualInspector,
  default as MediaInspectionCard,
  type AudioVisualInspectorProps,
  type AudioVisualMediaMeta,
  type ViolationMarker,
  type InspectionViolationLevel,
  type InspectionOverallResult,
} from '../components/AudioVisualInspector.svelte';
export {
  default as MediaAuthenticityAuditCard,
  default as ExifMetadataAuditor,
  type MediaAuthenticityAuditCardProps,
  type MediaAuthenticityData,
  type MediaExifMeta,
  type MediaGpsLocation,
  type BlindWatermarkPayload,
  type MediaTamperRiskLevel,
} from '../components/MediaAuthenticityAuditCard.svelte';
export { default as VirtualCardGrid, default as MediaCardSelect, type VirtualCardGridProps } from '../components/VirtualCardGrid.svelte';
export { default as ResizableSplitter, default as DynamicSplitter, type ResizableSplitterProps } from '../components/ResizableSplitter.svelte';
export { default as Barcode, type BarcodeProps, type BarcodeFormat } from '../components/Barcode.svelte';
export { default as NumberRoll, type NumberRollProps } from '../components/NumberRoll.svelte';
export { default as CanvasAnnotation } from '../components/CanvasAnnotation.svelte';
export type { AnnotationTool } from '../components/CanvasAnnotation.svelte';
export { default as SignaturePad, type SignaturePadProps } from '../components/SignaturePad.svelte';
export { default as PdfDocumentViewer } from '../components/PdfDocumentViewer.svelte';
export type { DocumentStamp } from '../components/PdfDocumentViewer.svelte';
export { default as GanttChart } from '../components/GanttChart.svelte';
export type { GanttTask } from '../components/GanttChart.svelte';
export { default as KanbanBoard } from '../components/KanbanBoard.svelte';
export type { KanbanCard, KanbanColumn } from '../components/KanbanBoard.svelte';
