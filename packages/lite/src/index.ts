// @svadmin/lite — Lightweight SSR Admin UI
// Server-rendered by default, with optional progressive enhancement.

// Server utilities (use in +page.server.ts / hooks.server.ts)
export {
  createListLoader,
  createDetailLoader,
  createCrudActions,
  createAuthGuard,
  createAuthActions,
  createLegacyRedirectHook,
  getLegacyRedirectLocation,
  isLegacyBrowser,
} from './server-adapter';
export type { LegacyRedirectOptions, ListLoaderResult } from './server-adapter';

// Optional browser capabilities. The SSR baseline does not import browser globals.
export {
  LITE_COMPATIBILITY_CATALOG,
  detectLiteCapabilities,
  resolveLiteCompatibility,
} from './compatibility';
export type {
  LiteCapability,
  LiteCapabilitySupport,
  LiteCompatibilityDescriptor,
  LiteCompatibilityResolution,
  LiteFallbackKind,
} from './compatibility';

// Schema generator (TypeBox schemas used by Lite actions and client forms)
export {
  fieldsToTypeBoxSchema,
  resourceToTypeBoxSchema,
  fieldToInputType,
  fieldToPlaceholder,
} from './schema-generator';

// UI Components (use in +page.svelte with csr = false)
export { getStatusBadgeClass, parseExplicitBoolean, isExplicitBooleanTrue } from './value-normalization';

export { default as LiteLayout } from './components/LiteLayout.svelte';
export { default as LiteTable } from './components/LiteTable.svelte';
export { default as LitePagination } from './components/LitePagination.svelte';
export { default as LiteForm } from './components/LiteForm.svelte';
export { default as LiteFileInput } from './components/LiteFileInput.svelte';
export { default as LiteFileUpload } from './components/LiteFileUpload.svelte';
export { default as LiteLogin } from './components/LiteLogin.svelte';
export { default as LiteShow } from './components/LiteShow.svelte';
export { default as LiteSearch } from './components/LiteSearch.svelte';
export { default as LiteCheckboxGroup, type LiteCheckboxGroupOption } from './components/LiteCheckboxGroup.svelte';
export { default as LiteAlert } from './components/LiteAlert.svelte';
export { default as LiteErrorSummary } from './components/LiteErrorSummary.svelte';
export type { LiteFormErrorEntry } from './components/LiteErrorSummary.svelte';
export { default as LitePermissionMatrix } from './components/LitePermissionMatrix.svelte';
export { default as LiteAuditLog } from './components/LiteAuditLog.svelte';
export { default as LiteArrayField } from './components/LiteArrayField.svelte';
export { default as LiteDynamicFormList } from './components/LiteDynamicFormList.svelte';
export { default as LiteTransfer } from './components/LiteTransfer.svelte';
export type { TransferItem } from './components/LiteTransfer.svelte';
export { default as LiteFilterBuilder } from './components/LiteFilterBuilder.svelte';
export type { FilterRuleItem } from './components/LiteFilterBuilder.svelte';
export { default as LiteBreadcrumbs } from './components/LiteBreadcrumbs.svelte';
export { default as LiteStatsCard } from './components/LiteStatsCard.svelte';
export { default as LiteMetricStrip } from './components/LiteMetricStrip.svelte';
export type {
  LiteMetricStripItem,
  LiteMetricTone,
  LiteMetricBadgeTone,
} from './components/LiteMetricStrip.svelte';
export { default as LiteBadge } from './components/LiteBadge.svelte';
export type { LiteBadgeVariant } from './components/LiteBadge.svelte';
export { default as LiteTag } from './components/LiteTag.svelte';
export { default as LiteConfirmDialog } from './components/LiteConfirmDialog.svelte';
export { default as LiteEmptyState } from './components/LiteEmptyState.svelte';
export { default as LiteTabs } from './components/LiteTabs.svelte';
export { default as LiteShowField } from './components/LiteShowField.svelte';
export { default as LiteMediaThumbnail } from './components/LiteMediaThumbnail.svelte';
export { default as LiteChatDialog } from './components/LiteChatDialog.svelte';
export { default as LiteWatermark } from './components/LiteWatermark.svelte';
export { default as LiteColumnSettings } from './components/LiteColumnSettings.svelte';
export { default as LiteImportWizard } from './components/LiteImportWizard.svelte';
export { default as LiteColumnHeaderFilter } from './components/LiteColumnHeaderFilter.svelte';
export { default as LiteTreeTable } from './components/LiteTreeTable.svelte';
export { default as LiteSensitiveDataMask } from './components/LiteSensitiveDataMask.svelte';
export { default as LiteApprovalActionCard } from './components/LiteApprovalActionCard.svelte';
export { default as LiteStepForm } from './components/LiteStepForm.svelte';
export { default as LiteModalForm } from './components/LiteModalForm.svelte';
export { default as LiteDrawerForm } from './components/LiteDrawerForm.svelte';
export { default as LiteTableSummary } from './components/LiteTableSummary.svelte';
export { default as LiteVersionDiffViewer } from './components/LiteVersionDiffViewer.svelte';
export { default as LiteVirtualTable } from './components/LiteVirtualTable.svelte';
export { default as LiteEditableTable } from './components/LiteEditableTable.svelte';
export { default as LiteDraggableRowTable } from './components/LiteDraggableRowTable.svelte';
export { default as LiteSplitPaneLayout } from './components/LiteSplitPaneLayout.svelte';
export { default as LiteMasterDetailView } from './components/LiteMasterDetailView.svelte';
export { default as LiteMediaLibraryModal } from './components/LiteMediaLibraryModal.svelte';
export { default as LiteImageCropper } from './components/LiteImageCropper.svelte';
export { default as LiteActivityFeed } from './components/LiteActivityFeed.svelte';
export { default as LitePresenceAvatarGroup } from './components/LitePresenceAvatarGroup.svelte';
export { default as LitePrintableBill } from './components/LitePrintableBill.svelte';
export { default as LiteJsonSchemaForm } from './components/LiteJsonSchemaForm.svelte';
export {
  decodeSchemaFormArrayAction,
  decodeSchemaFormData,
  decodeSchemaFormSubmission,
  encodeSchemaFormArrayAction,
  schemaFormActionName,
  schemaFormFieldName,
} from './schema-form-data';
export type { SchemaFormArrayAction, SchemaFormSchema } from './schema-form-data';
export { default as LiteMentionsInput } from './components/LiteMentionsInput.svelte';
export { default as LiteKanbanBoard } from './components/LiteKanbanBoard.svelte';
export { default as LitePivotTable } from './components/LitePivotTable.svelte';
export { default as LiteMultiTabKeepAlive } from './components/LiteMultiTabKeepAlive.svelte';
export { default as LiteGanttChart } from './components/LiteGanttChart.svelte';
export { default as LiteCanvasAnnotation } from './components/LiteCanvasAnnotation.svelte';
export type { AnnotationItem } from './components/LiteCanvasAnnotation.svelte';
export { default as LiteSignaturePad } from './components/LiteSignaturePad.svelte';
export { default as LitePdfDocumentViewer } from './components/LitePdfDocumentViewer.svelte';
export { default as LiteSpreadsheetView } from './components/LiteSpreadsheetView.svelte';
export { default as LiteDecisionTable } from './components/LiteDecisionTable.svelte';
export { default as LiteOfflineSyncBanner } from './components/LiteOfflineSyncBanner.svelte';

// Media, navigation and feedback primitives added to keep Lite aligned with
// the modern @svadmin/ui surface. These render static SSR HTML and never
// require hydration.
export { default as LiteImage } from './components/LiteImage.svelte';
export { default as LiteImagePreview } from './components/LiteImagePreview.svelte';
export { default as LiteVideoPlayer } from './components/LiteVideoPlayer.svelte';
// LiteQRCode is an opt-in subpath export because it statically imports the
// optional `qrcode` peer. Keeping it out of the root entry lets a consumer
// import '@svadmin/lite' without installing that peer:
//   import LiteQRCode from '@svadmin/lite/components/LiteQRCode.svelte';
export { default as LiteCalendar } from './components/LiteCalendar.svelte';
export { default as LiteCarousel } from './components/LiteCarousel.svelte';
export { default as LiteAnchor } from './components/LiteAnchor.svelte';
export { default as LiteAffix } from './components/LiteAffix.svelte';
export { default as LiteCollapse } from './components/LiteCollapse.svelte';
export { default as LiteCommentThread } from './components/LiteCommentThread.svelte';
export { default as LiteFloatButton } from './components/LiteFloatButton.svelte';
export { default as LiteSteps } from './components/LiteSteps.svelte';
export { default as LiteTimeline } from './components/LiteTimeline.svelte';
export { default as LiteStatistic } from './components/LiteStatistic.svelte';
export { default as LiteCountdown } from './components/LiteCountdown.svelte';
export { default as LiteTour } from './components/LiteTour.svelte';
export { default as LiteMenu } from './components/LiteMenu.svelte';
export { default as LiteSpace } from './components/LiteSpace.svelte';
export { default as LiteGrid } from './components/LiteGrid.svelte';
export { default as LiteLink } from './components/LiteLink.svelte';
export { default as LitePageHeader } from './components/LitePageHeader.svelte';
export { default as LiteStatusBadge } from './components/LiteStatusBadge.svelte';
export { default as LiteStatusTabs } from './components/LiteStatusTabs.svelte';
export { default as LiteNotificationCenter } from './components/LiteNotificationCenter.svelte';
export { default as LiteOtpInput } from './components/LiteOtpInput.svelte';
export { default as LiteTwoFactorStepper } from './components/LiteTwoFactorStepper.svelte';
export { default as LitePopconfirm } from './components/LitePopconfirm.svelte';
export { default as LiteDetailDrawer } from './components/LiteDetailDrawer.svelte';
export { default as LiteRowActions } from './components/LiteRowActions.svelte';
export { default as LiteItemList } from './components/LiteItemList.svelte';
export { default as LiteBackTop } from './components/LiteBackTop.svelte';
export { default as LiteResizeBox } from './components/LiteResizeBox.svelte';
export { default as LiteAutoComplete } from './components/LiteAutoComplete.svelte';
export { default as LiteResult } from './components/LiteResult.svelte';
export { default as LiteSkeleton } from './components/LiteSkeleton.svelte';
export { default as LiteSpin } from './components/LiteSpin.svelte';
export { default as LiteProgress } from './components/LiteProgress.svelte';
export { default as LiteTree } from './components/LiteTree.svelte';

// Recent enterprise UI parity fallbacks
export { default as LiteTrendIndicator } from './components/LiteTrendIndicator.svelte';
export { default as LiteMetricGrid } from './components/LiteMetricGrid.svelte';
export { default as LiteOrgChart } from './components/LiteOrgChart.svelte';
export { default as LiteCronExpressionBuilder } from './components/LiteCronExpressionBuilder.svelte';
export { default as LiteVirtualTreeSelect } from './components/LiteVirtualTreeSelect.svelte';
export { default as LiteConcurrentConflictModal } from './components/LiteConcurrentConflictModal.svelte';
export { default as LiteTaskCenter } from './components/LiteTaskCenter.svelte';
export { default as LiteMicroAppFrame } from './components/LiteMicroAppFrame.svelte';
export { default as LiteSafeDeleteConfirm } from './components/LiteSafeDeleteConfirm.svelte';
export type { LiteOrgNode } from './components/LiteOrgChart.svelte';
export type { LiteVirtualTreeNode } from './components/LiteVirtualTreeSelect.svelte';
export type { LiteConflictField } from './components/LiteConcurrentConflictModal.svelte';
export type { LiteTaskStatus, LiteBackgroundTask } from './components/LiteTaskCenter.svelte';
export type { LiteDeleteImpact } from './components/LiteSafeDeleteConfirm.svelte';

// Enterprise suites SSR parity fallbacks
export { default as LiteKpiCard } from './components/LiteKpiCard.svelte';
export { default as LiteJsonViewer } from './components/LiteJsonViewer.svelte';
export { default as LiteResultPage } from './components/LiteResultPage.svelte';
export { default as LiteWatermarkContainer } from './components/LiteWatermarkContainer.svelte';
export { default as LiteContextMenu } from './components/LiteContextMenu.svelte';
export { default as LiteUnsavedChangesGuard } from './components/LiteUnsavedChangesGuard.svelte';
export { default as LiteAnnouncementBanner } from './components/LiteAnnouncementBanner.svelte';
export { default as LiteTextDiffViewer } from './components/LiteTextDiffViewer.svelte';
export { default as LiteAsyncExportModal } from './components/LiteAsyncExportModal.svelte';
export type { LiteContextMenuItem } from './components/LiteContextMenu.svelte';
export { default as LiteStepWizard } from './components/LiteStepWizard.svelte';
export { default as LiteWorkflowStepper } from './components/LiteWorkflowStepper.svelte';
export { default as LiteDualApprovalGate } from './components/LiteDualApprovalGate.svelte';
export { default as LiteKeyboardShortcutsModal } from './components/LiteKeyboardShortcutsModal.svelte';
export type { LiteStepItem } from './components/LiteStepWizard.svelte';
export type { LiteWorkflowNode } from './components/LiteWorkflowStepper.svelte';
export type { LiteShortcutItem } from './components/LiteKeyboardShortcutsModal.svelte';
export { default as LiteFormulaField } from './components/LiteFormulaField.svelte';
export { default as LiteDataScreenContainer } from './components/LiteDataScreenContainer.svelte';
export { default as LiteThreadedCommentDrawer } from './components/LiteThreadedCommentDrawer.svelte';
export type { LiteComment } from './components/LiteThreadedCommentDrawer.svelte';

// Enterprise developer sandbox & SaaS billing suite parity fallbacks
export { default as LiteWebhookSimulator } from './components/LiteWebhookSimulator.svelte';
export { default as LiteHmacSignatureCalculator } from './components/LiteHmacSignatureCalculator.svelte';
export { default as LiteApiPlayground } from './components/LiteApiPlayground.svelte';
export { default as LitePlanUsageQuotaBar } from './components/LitePlanUsageQuotaBar.svelte';
export { default as LiteTierFeatureComparison } from './components/LiteTierFeatureComparison.svelte';
export { default as LiteBillingInvoiceDrawer } from './components/LiteBillingInvoiceDrawer.svelte';

// Enterprise wave 6 parity fallbacks
export { default as LiteSqlConsole } from './components/LiteSqlConsole.svelte';
export { default as LiteEnvVariableEditor } from './components/LiteEnvVariableEditor.svelte';
export { default as LiteScheduledJobManager } from './components/LiteScheduledJobManager.svelte';
export { default as LiteTenantQuotasMatrix } from './components/LiteTenantQuotasMatrix.svelte';
export { default as LiteTableAggregationFooter } from './components/LiteTableAggregationFooter.svelte';
export { default as LiteSecureDataExporter } from './components/LiteSecureDataExporter.svelte';
export { default as LiteDataImportDropzone } from './components/LiteDataImportDropzone.svelte';
export { default as LiteColumnMappingTable } from './components/LiteColumnMappingTable.svelte';
export { default as LiteImportPreviewValidator } from './components/LiteImportPreviewValidator.svelte';
export { default as LiteApprovalChainBuilder } from './components/LiteApprovalChainBuilder.svelte';
export { default as LitePeriodComparisonCard } from './components/LitePeriodComparisonCard.svelte';

// Enterprise wave 7 parity fallbacks
export { default as LitePivotMatrix } from './components/LitePivotMatrix.svelte';
export { default as LiteGeoScatterMap } from './components/LiteGeoScatterMap.svelte';
export { default as LiteDataMaskPolicyEngine } from './components/LiteDataMaskPolicyEngine.svelte';
export { default as LiteSystemHealthCheckDashboard } from './components/LiteSystemHealthCheckDashboard.svelte';

// Enterprise AI explainer parity fallback
export { default as LiteQueryAiExplainer } from './components/LiteQueryAiExplainer.svelte';

// Enterprise wave 10 parity fallbacks
export { default as LiteScreenAntiLeakGuard } from './components/LiteScreenAntiLeakGuard.svelte';
export { default as LiteDataLineageGraph } from './components/LiteDataLineageGraph.svelte';
export { default as LiteLiveStreamLogViewer } from './components/LiteLiveStreamLogViewer.svelte';
export { default as LiteElectronicSealStamp } from './components/LiteElectronicSealStamp.svelte';
export { default as LiteSystemCapacityForecastCard } from './components/LiteSystemCapacityForecastCard.svelte';

// Enterprise wave 11 parity fallbacks
export { default as LiteTenantContextSwitcher } from './components/LiteTenantContextSwitcher.svelte';
export { default as LiteOmnibarCommandPalette } from './components/LiteOmnibarCommandPalette.svelte';
export { default as LiteAuditTrailInspector } from './components/LiteAuditTrailInspector.svelte';


// Enterprise wave 12 parity fallbacks (Dashboard Grid Layout, Storage & Chart Annotation)
export { default as LiteDashboardGridLayout } from './components/LiteDashboardGridLayout.svelte';
export { default as LiteDashboardLayoutStorage } from './components/LiteDashboardLayoutStorage.svelte';
export { default as LiteChartAnnotationOverlay } from './components/LiteChartAnnotationOverlay.svelte';

// Enterprise wave 13 parity fallbacks (ABAC Policy Matrix, Permission Simulator & Workflow Node Inspector)
export { default as LiteAbacPolicyMatrix } from './components/LiteAbacPolicyMatrix.svelte';
export { default as LitePermissionSimulator } from './components/LitePermissionSimulator.svelte';
export { default as LiteWorkflowNodeInspector } from './components/LiteWorkflowNodeInspector.svelte';

// Enterprise wave 14 parity fallbacks (MicroApp Sandbox, State Bus & Route Sync)
export { default as LiteMicroAppSandbox } from './components/LiteMicroAppSandbox.svelte';
export { default as LiteMicroAppStateBusIndicator } from './components/LiteMicroAppStateBusIndicator.svelte';
export { default as LiteMicroAppRouteSync } from './components/LiteMicroAppRouteSync.svelte';

// Enterprise wave 4 parity fallbacks (complete coverage)
export { default as LitePrintableReportLayout } from './components/LitePrintableReportLayout.svelte';
export { default as LiteConversionFunnel } from './components/LiteConversionFunnel.svelte';
export { default as LiteSankeyChart } from './components/LiteSankeyChart.svelte';
export { default as LiteSchemaVisualModeler } from './components/LiteSchemaVisualModeler.svelte';
export { default as LiteMicroAppBridge } from './components/LiteMicroAppBridge.svelte';
export { default as LiteRuleExpressionBuilder } from './components/LiteRuleExpressionBuilder.svelte';
export { default as LiteClusterTopologyGraph } from './components/LiteClusterTopologyGraph.svelte';
export { default as LiteSnapshotTimelineReplay } from './components/LiteSnapshotTimelineReplay.svelte';
export { default as LiteActionPalette } from './components/LiteActionPalette.svelte';
export { default as LiteI18nLanguagePackEditor } from './components/LiteI18nLanguagePackEditor.svelte';
export { default as LiteProFormGroup } from './components/LiteProFormGroup.svelte';
export { default as LiteValueEnumBadge } from './components/LiteValueEnumBadge.svelte';

// Enterprise wave 15 parity fallbacks (audit, pricing, SSO, quotas & ops)
export { default as LiteAccessRevocationMatrix } from './components/LiteAccessRevocationMatrix.svelte';
export { default as LiteApprovalTimeline } from './components/LiteApprovalTimeline.svelte';
export { default as LiteAuditSnapshotCapture } from './components/LiteAuditSnapshotCapture.svelte';
export { default as LiteCannedResponsePicker } from './components/LiteCannedResponsePicker.svelte';
export { default as LiteContentModerationCenter } from './components/LiteContentModerationCenter.svelte';
export { default as LiteContractClauseDiffViewer } from './components/LiteContractClauseDiffViewer.svelte';
export { default as LiteDataFreshnessIndicator } from './components/LiteDataFreshnessIndicator.svelte';
export { default as LiteDataImportPipeline } from './components/LiteDataImportPipeline.svelte';
export { default as LiteDataRetentionPolicyEditor } from './components/LiteDataRetentionPolicyEditor.svelte';
export { default as LiteElectronicSealInspector } from './components/LiteElectronicSealInspector.svelte';
export { default as LiteExcelExportButton } from './components/LiteExcelExportButton.svelte';
export { default as LiteFieldMappingBuilder } from './components/LiteFieldMappingBuilder.svelte';
export { default as LiteHotkeysHelpModal } from './components/LiteHotkeysHelpModal.svelte';
export { default as LiteIpAccessRuleEditor } from './components/LiteIpAccessRuleEditor.svelte';
export { default as LiteMediaAuthenticityAuditCard } from './components/LiteMediaAuthenticityAuditCard.svelte';
export { default as LiteMediaGallery } from './components/LiteMediaGallery.svelte';
export { default as LiteNumberRoll } from './components/LiteNumberRoll.svelte';
export { default as LiteOrgTreePicker } from './components/LiteOrgTreePicker.svelte';
export { default as LitePricingCard } from './components/LitePricingCard.svelte';
export { default as LitePricingTable } from './components/LitePricingTable.svelte';
export { default as LitePrintPreviewModal } from './components/LitePrintPreviewModal.svelte';
export { default as LitePrintTemplateDesigner } from './components/LitePrintTemplateDesigner.svelte';
export { default as LiteQuotaProgressBar } from './components/LiteQuotaProgressBar.svelte';
export { default as LiteRateLimitPolicyPanel } from './components/LiteRateLimitPolicyPanel.svelte';
export { default as LiteRoleSwitcher } from './components/LiteRoleSwitcher.svelte';
export { default as LiteSensitiveWordAuditor } from './components/LiteSensitiveWordAuditor.svelte';
export { default as LiteServerStatusGrid } from './components/LiteServerStatusGrid.svelte';
export { default as LiteServiceDeskTicketCard } from './components/LiteServiceDeskTicketCard.svelte';
export { default as LiteShiftScheduler } from './components/LiteShiftScheduler.svelte';
export { default as LiteSslCertificateMonitorCard } from './components/LiteSslCertificateMonitorCard.svelte';
export { default as LiteSsoConnectionStudio } from './components/LiteSsoConnectionStudio.svelte';
export { default as LiteSsoSpMetadataPanel } from './components/LiteSsoSpMetadataPanel.svelte';
export { default as LiteTreeTransfer } from './components/LiteTreeTransfer.svelte';
export { default as LiteUsageCard } from './components/LiteUsageCard.svelte';
export { default as LiteWidgetContainer } from './components/LiteWidgetContainer.svelte';
export { default as LiteWorkflowProcessCard } from './components/LiteWorkflowProcessCard.svelte';

// Core layout, typography and toolbar primitives
export { default as LiteButtonGroup } from './components/LiteButtonGroup.svelte';
export { default as LiteCheckCard } from './components/LiteCheckCard.svelte';
export { default as LiteCheckCardGroup } from './components/LiteCheckCardGroup.svelte';
export { default as LiteDivider } from './components/LiteDivider.svelte';
export { default as LiteCol } from './components/LiteCol.svelte';
export { default as LiteRow } from './components/LiteRow.svelte';
export { default as LiteFlex } from './components/LiteFlex.svelte';
export { default as LiteFloatButtonGroup } from './components/LiteFloatButtonGroup.svelte';
export { default as LiteLayoutContent } from './components/LiteLayoutContent.svelte';
export { default as LiteLayoutFooter } from './components/LiteLayoutFooter.svelte';
export { default as LiteDescriptionList } from './components/LiteDescriptionList.svelte';
export { default as LiteSectionHeader } from './components/LiteSectionHeader.svelte';
export { default as LitePageSection } from './components/LitePageSection.svelte';
export { default as LitePageToolbar } from './components/LitePageToolbar.svelte';
export { default as LiteStatisticCardGroup } from './components/LiteStatisticCardGroup.svelte';
export { default as LiteTypography } from './components/LiteTypography.svelte';
export { default as LiteRibbon } from './components/LiteRibbon.svelte';
export { default as LiteInputGroup } from './components/LiteInputGroup.svelte';
export { default as LiteMarquee } from './components/LiteMarquee.svelte';
export { default as LiteTableToolbar } from './components/LiteTableToolbar.svelte';
export { default as LiteFilterTagBar } from './components/LiteFilterTagBar.svelte';
export { default as LiteTooltipButton } from './components/LiteTooltipButton.svelte';
export { default as LiteCopyableText } from './components/LiteCopyableText.svelte';
export { default as LiteDropdownButton } from './components/LiteDropdownButton.svelte';
export { default as LiteDirectoryTree } from './components/LiteDirectoryTree.svelte';

// Core native input primitives
export { default as LitePasswordInput } from './components/LitePasswordInput.svelte';
export { default as LiteMoneyInput } from './components/LiteMoneyInput.svelte';
export { default as LiteNumberInput } from './components/LiteNumberInput.svelte';
export { default as LitePercentInput } from './components/LitePercentInput.svelte';
export { default as LitePhoneInput } from './components/LitePhoneInput.svelte';
export { default as LiteDigitRangeInput } from './components/LiteDigitRangeInput.svelte';
export { default as LiteDateRangeInput } from './components/LiteDateRangeInput.svelte';
export { default as LiteDateTimeInput } from './components/LiteDateTimeInput.svelte';
export { default as LiteTimeInput } from './components/LiteTimeInput.svelte';
export { default as LiteTimeRangePicker } from './components/LiteTimeRangePicker.svelte';
export { default as LiteComboboxInput } from './components/LiteComboboxInput.svelte';
export { default as LiteRadioItem } from './components/LiteRadioItem.svelte';
export { default as LiteImportDropzone } from './components/LiteImportDropzone.svelte';
export { default as LiteFileList } from './components/LiteFileList.svelte';

// Table/form composition primitives
export { default as LiteDateTimeRangePicker } from './components/LiteDateTimeRangePicker.svelte';
export { default as LiteBatchActionBar } from './components/LiteBatchActionBar.svelte';
export { default as LiteBatchEditModal } from './components/LiteBatchEditModal.svelte';
export { default as LiteCursorListFooter } from './components/LiteCursorListFooter.svelte';
export { default as LiteDataState } from './components/LiteDataState.svelte';
export { default as LiteDataTableShell } from './components/LiteDataTableShell.svelte';
export { default as LiteFilterToolbar } from './components/LiteFilterToolbar.svelte';
export { default as LiteFooterToolbar } from './components/LiteFooterToolbar.svelte';
export { default as LiteFormItem } from './components/LiteFormItem.svelte';
export { default as LiteOverflow } from './components/LiteOverflow.svelte';
export { default as LiteProFormFieldSet } from './components/LiteProFormFieldSet.svelte';
export { default as LiteSavedViewsMenu } from './components/LiteSavedViewsMenu.svelte';
export { default as LiteSecurityEventTable } from './components/LiteSecurityEventTable.svelte';
export { default as LiteSplitNavigationRail } from './components/LiteSplitNavigationRail.svelte';

// Snapshot and shell surfaces for the final parity sweep
export { default as LiteSettingsPanel } from './components/LiteSettingsPanel.svelte';
export { default as LiteIcon } from './components/LiteIcon.svelte';
export { default as LiteAudioVisualInspector } from './components/LiteAudioVisualInspector.svelte';
export { default as LiteEmployeeOffboardingAuditor } from './components/LiteEmployeeOffboardingAuditor.svelte';
export { default as LiteFeatureFlagStudio } from './components/LiteFeatureFlagStudio.svelte';
export { default as LiteGatewayRouteEditor } from './components/LiteGatewayRouteEditor.svelte';
export { default as LiteI18nStudio } from './components/LiteI18nStudio.svelte';
export { default as LitePivotDrilldown } from './components/LitePivotDrilldown.svelte';
export { default as LiteRealtimeMonitorView } from './components/LiteRealtimeMonitorView.svelte';
export { default as LiteTrafficTopologyInspector } from './components/LiteTrafficTopologyInspector.svelte';
export { default as LiteWorkflowDesigner } from './components/LiteWorkflowDesigner.svelte';
export { default as LiteExcelImportWizard } from './components/LiteExcelImportWizard.svelte';

// Rich content rendering (SSR-safe Markdown + rich HTML allowlist)
export {
  configureMarkdownRenderer,
  escapeHtml,
  renderInlineMarkdown,
  renderMarkdown,
  renderRichContent,
  sanitizeRichTextHtml,
} from './rich-content';
export type { MarkdownRenderOptions } from './rich-content';

// Compatibility fallbacks for browser-only and third-party UI capabilities.
export * from './components/compatibility/index';

// Action Buttons
export * from './components/buttons/index';

// Fields
export * from './components/fields/index';

// Pages
export * from './components/pages/index';

// Layout & Navigation
export * from './components/layout/index';

// Advanced UX (gracefully degraded)
export * from './components/advanced/index';

// Widgets & Charts (SSR static alternatives)
export * from './components/widgets/index';
