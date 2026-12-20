// R4 sub-component alias wrappers & clean direct exports
export { default as WeekPicker } from './components/WeekPicker.svelte';
export { default as MonthPicker } from './components/MonthPicker.svelte';
export { default as QuarterPicker } from './components/QuarterPicker.svelte';
export { default as YearPicker } from './components/YearPicker.svelte';
export { default as RangePicker } from './components/RangePicker.svelte';
export { default as FormList } from './components/FormList.svelte';
export { default as InputPassword } from './components/InputPassword.svelte';
export { default as InputTextArea } from './components/InputTextArea.svelte';
export { Modal } from './components/modal-compound.js';
export { default as BetaSchemaForm, type BetaSchemaFormProps } from './components/BetaSchemaForm.svelte';
export { default as ProField, type ProFieldProps } from './components/ProField.svelte';
export { default as RegisterResultPage } from './components/RegisterResultPage.svelte';
export { default as TagSelect, type TagSelectOption } from './components/TagSelect.svelte';
export { default as AppListSwitcher } from './components/AppListSwitcher.svelte';
export type { ProListGridConfig } from './components/ItemList.svelte';
export { default as ThemeProvider } from './components/ThemeProvider.svelte';
export { default as ProDescriptionsItem } from './components/ProDescriptionsItem.svelte';
export {
  default as MenuManagementTemplate,
  type MenuManagementItem,
  type MenuManagementSaveMeta,
} from './components/templates/MenuManagementTemplate.svelte';
export {
  provideKeepAliveContext,
  useOptionalKeepAliveContext,
  onActivated,
  onDeactivated,
  registerKeepAliveDraftAdapter,
  type KeepAliveFormDraftAdapter,
  type KeepAliveController,
} from './components/keep-alive-context.svelte.js';
export { default as StepsFormStepForm } from './components/pro-form/StepsFormStepForm.svelte';
export { default as StepsFormIndicators } from './components/pro-form/StepsFormIndicators.svelte';
export type { StepsFormStepsProps, StepsFormStepProps } from './components/pro-form/pro-form-context.svelte.js';
export { uploadFileInChunks } from './components/file-upload-chunked.js';
export type {
  ChunkProbeHandler,
  ChunkProbePayload,
  ChunkProbeResult,
  ChunkUploadHandler,
  ChunkUploadOptions,
  ChunkUploadPayload,
} from './components/file-upload-types.js';
export * from './semantic-anatomy.js';
export * from './virtual-window.js';
export type { FormChangeInfo, FormFinishInfo } from './components/form-provider-context.js';
export {
  parseTsvClipboardMatrix,
  coerceEditablePastedCellValue,
  applyTsvMatrixToEditableRows,
} from './components/editable-table-helpers.js';
export {
  startThemeViewTransition,
  supportsThemeViewTransition,
  type ThemeViewTransitionOptions,
} from './view-transition.js';
export {
  supportsCssAnchorPositioning,
  sanitizeCssAnchorToken,
  buildCssAnchorPositionStyles,
  type AnchorPlacementPosition,
} from './anchor-positioning.js';
