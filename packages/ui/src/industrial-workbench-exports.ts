/**
 * SVAdmin 工业级重度桌面工作台原语导出层（LIMS / FA / OCR / 受控留痕场景）。
 */
export {
  PROMPT_DIALOG_STORAGE_PREFIX,
  promptMemoryStorageKey,
  readRememberedPromptValue,
  writeRememberedPromptValue,
  type PromptMemoryStorageLike,
} from './confirm-dialog.svelte.js';
export { default as CatalogCombobox, type CatalogComboboxProps } from './components/CatalogCombobox.svelte';
export {
  filterCatalogOptions,
  formatCatalogOptionEcho,
  resolveCatalogEchoLabel,
  resolveCatalogEnterCommitCode,
  type CatalogComboboxOption,
  type CatalogRetainedOption,
} from './components/catalog-combobox-helpers.js';
export { default as SignaturePad, type SignaturePadProps } from './components/SignaturePad.svelte';
export {
  computeAlphaTrimBox,
  computeQuadraticStrokeSegments,
  type QuadraticSegment,
  type SignaturePoint,
  type SignatureStroke,
  type SignatureTrimBox,
} from './components/signature-pad-helpers.js';
export { default as ImageAnnotator, type ImageAnnotatorProps } from './components/ImageAnnotator.svelte';
export {
  clampUnitCoord,
  createNormalizedAnnotationShape,
  nextCalloutNumber,
  type ImageAnnotationShape,
  type ImageAnnotationTool,
} from './components/image-annotator-helpers.js';
export {
  default as DocumentVerifyWorkbench,
  type DocumentVerifyWorkbenchProps,
} from './components/DocumentVerifyWorkbench.svelte';
export {
  clampDocumentZoom,
  summarizeVerifyDiagnostics,
  type DocumentVerifyDiagnostic,
  type DocumentVerifyRegion,
} from './components/document-verify-helpers.js';
