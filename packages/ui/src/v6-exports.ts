/**
 * SVAdmin V6 统一导出聚合层（保持 `packages/ui/src/index.ts` 在 800 行硬性架构红线以下）。
 */
export {
  default as ThemeStudio,
  type ThemeStudioProps,
} from './components/ThemeStudio.svelte';
export {
  DEFAULT_NEUTRAL_TINT,
  DEFAULT_UI_PREFERENCES,
  OKLCH_QUICK_SEEDS,
  UI_PREFERENCES_STORAGE_KEY,
  synthesizeActiveUiBrandTheme,
  type OklchQuickSeed,
} from './ui-preferences.svelte.js';
export {
  default as NativeCustomizableSelect,
  type CustomizableSelectOption,
  type NativeCustomizableSelectProps,
} from './components/NativeCustomizableSelect.svelte';
export {
  default as FormDirtyDiffModal,
  type FormDirtyDiffModalProps,
} from './components/FormDirtyDiffModal.svelte';
export {
  activateFieldAncestorContainers,
  computeFormDirtyDiff,
  formatDirtyAuditValue,
  resolveConfirmDirtyDiffOptions,
  revealAndFocusFirstInvalidField,
  type ComputeFormDirtyDiffOptions,
  type ConfirmDirtyDiffOptions,
  type ConfirmDirtyDiffProp,
  type FormDirtyChangeKind,
  type FormDirtyFieldChange,
  type ResolvedConfirmDirtyDiffOptions,
  type RevealInvalidFieldOptions,
} from './components/form-governance.js';
export {
  dispatchInvokerCommandFallback,
  invoker,
  shouldUseNativeInvokerForTarget,
  supportsNativeInvokerCommands,
  type InvokerActionOptions,
  type InvokerCommandEventDetail,
  type InvokerCommandType,
} from './invoker-commands.js';
export {
  buildCssAnchorPositionStyles,
  buildTopLayerTransitionStyle,
  isCoarseTouchOnlyPointer,
  resolvePositionTryFallbacks,
  resolveSafePopoverType,
  sanitizeCssAnchorToken,
  supportsCssAnchorPositioning,
  supportsCssPositionTryFallbacks,
  supportsInterestInvoker,
  supportsNativeBaseSelect,
  supportsPopoverHint,
  type AnchorPlacementPosition,
  type CssAnchorPositionOptions,
  type NativePopoverMode,
} from './anchor-positioning.js';
export {
  applyTsvMatrixToEditableRows,
  coerceEditablePastedCellValue,
  isEditableCellInRange,
  normalizeEditableCellRange,
  parseTsvClipboardMatrix,
  serializeEditableRangeToTsv,
  type EditableCellCoord,
  type EditableCellRange,
} from './components/editable-table-helpers.js';
export {
  importFullComponentTokensDTCG,
  type ImportedDtcgTokensResult,
} from './theme-token-export.js';
export {
  buildScopedThemeStyle,
  deriveComponentStateVars,
  deriveThemeTokens,
  generatePerceptualRamp,
  hexToOklch,
  oklchToHex,
  type ComponentSeedInput,
  type DeriveThemeTokensOptions,
  type DerivedThemeTokens,
  type OklchColor,
  type TenStepRamp,
  type ThemeAlgorithmName,
  type ThemeSeedInput,
} from './theme-token-algorithm.js';
export {
  SUPPORTED_COMPONENT_LOCALES,
  isRtlLocale,
  normalizeLocaleTag,
  registerComponentLocalePack,
  resolveLocaleDirection,
  type ComponentLocalePack,
  type LocaleDirection,
  type SupportedComponentLocale,
} from './locales/runtime-registry.js';
export {
  computeNextFocusgroupIndex,
  focusgroup,
  formatNativeFocusgroupAttr,
  supportsNativeFocusgroup,
  type FocusgroupOptions,
  type FocusgroupOrientation,
} from './focusgroup.js';
export {
  isElementTextTruncated,
  resolveUnifiedTableCapabilities,
  tableOverflowDelegate,
  type TableOverflowDelegateOptions,
  type UnifiedTableCapabilityInput,
  type UnifiedTableExecutionPlan,
} from './table-ergonomics.js';
export {
  applyFormInboundConverters,
  applyFormSubmitTransforms,
  type ProFieldTransformMap,
  type ProFieldValueCodec,
} from './components/auto-form-pro-utils.js';
export {
  SEMANTIC_ANATOMY_SLOT_CATALOG,
  buildInteractiveComponentDocPayload,
  createInteractiveDocCatalogManifest,
  listInteractiveComponentDocPayloads,
  type InteractiveComponentDocPayload,
  type InteractiveDocCatalogManifest,
  type PlaygroundControlSpec,
  type PlaygroundControlWidget,
} from './doc-catalog-manifest.js';
export {
  exportFigmaVariablesDualMode,
  figmaRgbaToCssColor,
  hexToFigmaRgba,
  importFigmaVariablesDualMode,
  renderDualModeThemeCss,
  type ExportFigmaVariablesOptions,
  type FigmaModeValue,
  type FigmaRgbaValue,
  type FigmaVariableAliasValue,
  type FigmaVariableCollection,
  type FigmaVariableEntry,
  type FigmaVariableModeSpec,
  type FigmaVariableResolvedType,
  type FigmaVariablesDocument,
  type ImportedFigmaVariablesResult,
} from './figma-variables-bridge.js';
export {
  buildBrowserThemePackageFiles,
  computeFiveStatePreviewMatrix,
  type BrowserThemePackageBundle,
  type ComponentPseudoStateName,
  type FiveStateThemeMatrix,
  type PseudoStatePreviewSpec,
  type SurfaceElevationLayerSpec,
} from './theme-package-bundler.js';
export { default as ThemeDesignLabPanel } from './components/ThemeDesignLabPanel.svelte';
export {
  computeResponsiveVisibleTagCount,
  estimateTagChipWidthPx,
  observeContainerInlineWidth,
  type ResponsiveTagMeasureOptions,
} from './responsive-tag-collapse.js';
export {
  auditBlockPeerDependencies,
  mergeRemoteBlockRegistries,
  parseRemoteBlockRegistryManifest,
  satisfiesSimpleSemverRange,
  type BlockPeerCompatibilityReport,
  type RemoteBlockDescriptor,
  type RemoteBlockFileEntry,
  type RemoteBlockRegistryManifest,
} from './block-remote-registry.js';
export {
  DEFAULT_ADMIN_LAYOUT_PRESET,
  resolveAdminThemeConfig,
} from './default-theme.js';
export {
  ZERO_FOUC_DEFAULT_COLOR_KEY,
  ZERO_FOUC_DEFAULT_STORAGE_KEY,
  ZERO_FOUC_DEFAULT_THEME_KEY,
  ZERO_FOUC_LEGACY_STORAGE_KEY,
  buildZeroFoucThemeScript,
  injectZeroFoucThemeScriptIntoHtml,
  type ZeroFoucThemeScriptOptions,
} from './zero-fouc-theme.js';
export {
  collectPaginatedTableExport,
  formatTableExportCell,
  formatTableExportRows,
  protectSpreadsheetCell,
  resolveVisibleExportColumns,
  serializeTableExportCsv,
  serializeTableExportTsv,
  type CollectPaginatedExportOptions,
  type FormatTableExportOptions,
  type PaginatedExportPageResult,
  type ResolvedExportColumn,
  type TableExportFieldSpec,
  type TableExportOptionEntry,
  type TableExportValueEnumEntry,
} from './table-export.js';
export {
  applyTreeCheckedStrategy,
  expandTreeCheckedKeys,
  type TreeCheckedStrategy,
  type TreeCheckedStrategyOptions,
} from './tree-checked-strategy.js';
export {
  formatMiddleEllipsis,
  splitPreservedSuffix,
  type MiddleEllipsisFormatResult,
} from './middle-ellipsis.js';
export {
  createDragSafeBackdropGuard,
  type BackdropPointerLikeEvent,
  type DragSafeBackdropGuard,
  type DragSafeBackdropGuardOptions,
} from './backdrop-dismiss-guard.js';
export type { FormListActionGuard } from './components/DynamicFormList.svelte';
export {
  buildStyledMultiSheetXlsxBytes,
  downloadTableExportXlsx,
  serializeTableExportXlsx,
  toExcelCellRef,
  toExcelColumnLetter,
  type BuildMultiSheetXlsxOptions,
  type TableXlsxMergeRange,
  type TableXlsxSheetSpec,
} from './table-xlsx-export.js';
export {
  buildCollapsibleRowGroups,
  composeTableCellSpanResolvers,
  createAutoRowSpanResolver,
  type AutoRowSpanOptions,
  type BuildCollapsibleRowGroupsOptions,
  type CollapsibleRowGroupsResult,
  type TableGroupAggregationOp,
  type TableGroupAggregationSpec,
  type TableGroupRowMeta,
} from './table-row-span-grouping.js';
export {
  DEFAULT_BATCH_PASTE_SEPARATORS,
  parseBatchPastedSelectTokens,
  type BatchPasteSelectOptions,
  type BatchPasteSelectResult,
} from './components/select-utils.js';
export {
  createBusinessDateRangePresets,
  extractZonedCivilParts,
  getTimeZoneOffsetMinutes,
  isValidIanaTimeZone,
  utcIsoToZonedDateTime,
  zonedDateTimeToUtcIso,
  type BusinessDateRangePresetsOptions,
  type ZonedCivilParts,
} from './date-timezone-presets.js';
export {
  collectScrollAncestors,
  computeOverlayPlacement,
  createHoverSafeTriangleController,
  isPointInHoverSafeTriangle,
  observeDualOverlayGeometry,
  resolveShadowAwarePopupContainer,
  type ComputeOverlayPlacementInput,
  type ComputedOverlayPlacement,
  type DualOverlayGeometryOptions,
  type HoverSafeTriangleController,
  type OverlayBoxRect,
  type OverlayPlacementAlign,
  type OverlayPlacementSide,
  type OverlayPoint,
} from './overlay-geometry.js';
export {
  DEFAULT_OVERLAY_ZINDEX_BASE,
  OVERLAY_ZINDEX_CONTEXT_KEY,
  computeNextOverlayZIndex,
  computeNextOverlayZIndex as resolveNextOverlayZIndex,
  provideStackedOverlayZIndex,
  useParentOverlayZIndex,
  type OverlayLayerKind,
  type OverlayZIndexContextValue,
} from './z-index-context.js';
export {
  createFieldValidationDebouncer,
  partitionBlockingAndWarningRules,
  scrollAndFocusInvalidFormField,
  type FieldValidationDebouncer,
  type FormScrollToFirstErrorObject,
  type FormScrollToFirstErrorOption,
  type FormValidateFieldsOptions,
} from './form-validation-ergonomics.js';
export {
  auditColorPairContrast,
  auditTenStepRampContrast,
  auditTenStepRampContrast as auditRampContrast,
  clampOklchForTargetContrast,
  classifyWcagGrade,
  computeApcaLc,
  computeRelativeLuminance,
  computeWcagContrastRatio,
  formatHexAsRgbTriplet,
  parseHexToRgbTuple,
  selectOptimalContrastForeground,
  type ColorContrastAudit,
  type RampStepContrastItem,
  type WcagContrastGrade,
} from './theme-contrast-guard.js';
export { reorderSelectedTagValues } from './components/rich-select-helpers.js';
export {
  computeEditableRowScrollOffset,
  computeEditableVirtualWindow,
  validateAllEditableTableRows,
  type EditableVirtualWindowInput,
  type EditableVirtualWindowResult,
  type ValidateAllEditableRowsOptions,
  type ValidateAllEditableRowsReport,
} from './editable-table-virtual.js';
export {
  computeTableRangeAggregations,
  normalizeTableCellRange,
  serializeTableRangeClipboard,
  type NormalizedTableCellRange,
  type SerializeTableRangeOptions,
  type TableRangeAggregationSummary,
  type TableRangeColumnMeta,
} from './table-range-selection.js';
export {
  addDecimalStrings,
  clampDecimalString,
  compareDecimalStrings,
  formatDecimalFixed,
  isValidDecimalString,
  multiplyDecimalStrings,
  normalizeDecimalString,
  subtractDecimalStrings,
} from './decimal-precision.js';
export {
  createChunkedUploadTask,
  extractClipboardUploadFiles,
  extractDroppedDirectoryFiles,
  type ChunkedUploadProgressSnapshot,
  type ChunkedUploadTaskController,
  type ChunkedUploadTaskOptions,
  type ChunkedUploadTaskStatus,
  type DirectoryDroppedFile,
} from './file-upload-advanced.js';
export {
  getBatchedResizeObserverStats,
  observeBatchedResize,
  type BatchedResizeCallback,
} from './raf-resize-batcher.js';
export {
  autoMeasureColumnWidths,
  buildGroupedSubtotalRows,
  createCursorPaginationController,
  decodeCompressedTableViewPermalink,
  encodeCompressedTableViewPermalink,
  type AutoMeasureColumnSpec,
  type AutoMeasureColumnWidthsOptions,
  type CursorPaginationController,
  type CursorPaginationSnapshot,
  type GroupedTableVirtualRow,
  type ShareableTableViewState,
} from './table-deep-ergonomics.js';
export {
  serializeStreamingCsvChunks,
  streamParseCsvChunks,
  type StreamParseCsvOptions,
  type StreamingCsvProgress,
  type StreamingTableColumnSchema,
} from './table-worker.js';
export {
  createAsyncValidationCoordinator,
  createStableFormListKeyTracker,
  detectFormDependencyCycles,
  remapIndexedFieldErrorsOnMove,
  remapIndexedFieldErrorsOnRemove,
  type AsyncFieldValidationOutcome,
  type FormDependencyCycleReport,
} from './form-list-dag-guard.js';
export {
  computeDigitPreservingCaretOffset,
  evaluateNumericWheelGuard,
  isCrossMidnightRangeTimeAllowed,
  isIntermediateNumericDraft,
  parsePastedDateOrRangeText,
  stepDateTimeSpinbuttonSegment,
  type CrossMidnightRangeTimeInput,
  type DateTimeSpinbuttonSegment,
  type NumericWheelDecision,
  type ParsedClipboardDatePayload,
} from './micro-ergonomics-guards.js';
export {
  auditForcedColorsStylesheetContract,
  auditMarkupAriaContracts,
  type A11yContractAuditReport,
  type A11yContractRuleId,
  type A11yContractViolation,
} from './a11y-rtl-contract-audit.js';
export * from './horizon9-exports.js';

export {
  createMultiTabRouteSnapshotRegistry,
  reorderWorkspaceTabs,
  type MultiTabRouteSnapshotRegistry,
  type MultiTabRouteSnapshotRegistryOptions,
  type MultiTabRouteStateSnapshot,
  type MultiTabTableStateSnapshot,
} from "./components/multi-tab-route-registry.js";
export * from './horizon16-exports.js';
export * from './horizon17-exports.js';
export {
  default as TableDropdown,
  type TableDropdownMenuItem,
  type TableDropdownProps,
} from './components/TableDropdown.svelte';
export {
  default as ProFormOtp,
  default as ProFormVerificationCode,
} from './components/pro-form/ProFormOtp.svelte';
export {
  default as ProFormTags,
  default as ProFormInputTag,
} from './components/pro-form/ProFormTags.svelte';
export { default as ProFormTransfer } from './components/pro-form/ProFormTransfer.svelte';
export {
  isReducedMotionActive,
  resolveWaveEnabled,
  waveFeedback,
  type WaveConfigOption,
  type WaveFeedbackOptions,
} from "./wave-feedback.js";
