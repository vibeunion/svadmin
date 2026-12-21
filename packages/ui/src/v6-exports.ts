/**
 * SVAdmin V6 统一导出聚合层（保持 `packages/ui/src/index.ts` 在 800 行硬性架构红线以下）。
 */
export {
  default as ThemeStudio,
  type ThemeStudioProps,
} from './components/ThemeStudio.svelte';
export {
  DEFAULT_NEUTRAL_TINT,
  OKLCH_QUICK_SEEDS,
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
  shouldUseNativeInvokerForTarget,
  supportsNativeInvokerCommands,
  type InvokerCommandEventDetail,
  type InvokerCommandType,
} from './invoker-commands.js';
export {
  buildCssAnchorPositionStyles,
  buildTopLayerTransitionStyle,
  resolvePositionTryFallbacks,
  resolveSafePopoverType,
  sanitizeCssAnchorToken,
  supportsCssAnchorPositioning,
  supportsCssPositionTryFallbacks,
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
