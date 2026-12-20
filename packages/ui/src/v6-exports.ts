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
  resolvePositionTryFallbacks,
  sanitizeCssAnchorToken,
  supportsCssAnchorPositioning,
  supportsCssPositionTryFallbacks,
  type AnchorPlacementPosition,
  type CssAnchorPositionOptions,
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
