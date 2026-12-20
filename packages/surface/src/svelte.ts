export { default as SurfaceRenderer } from './components/SurfaceRenderer.svelte';
export type { SurfaceRendererError, SurfaceRendererProps } from './components/SurfaceRenderer.svelte';
export { default as SurfaceEditPreview } from './components/SurfaceEditPreview.svelte';
export type { SurfaceEditPreviewProps } from './components/SurfaceEditPreview.svelte';
export type { SurfacePendingWidget } from './dsl.js';
export type { SurfaceDroppedWidget } from './dsl-resilience.js';
export type { PartialStreamingWidgetSnapshot } from './streaming-partial.js';
export type {
  SurfaceMutationApprovalDecision,
  SurfaceMutationApprovalRequest,
  SurfaceMutationBinding,
  SurfaceMutationResult,
} from './mutations.js';
export type { SurfaceParamActionBinding, SurfaceParamBindingsSpec, SurfaceParamValues } from './reactive-params.js';
export type { SurfaceMessages } from './localization.js';
export {
  DEFAULT_SURFACE_CATALOG_VERSION,
  STYLED_SURFACE_CATALOG_VERSION,
  styledSurfaceCatalog,
  defaultSurfaceCatalog,
  defineSurfaceCatalog,
} from './catalog.js';
export type {
  SurfaceRenderCatalog,
  SurfaceWidgetRegistration,
  SurfaceWidgetRendererProps,
} from './catalog.js';
