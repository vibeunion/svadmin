/**
 * Opt-In DevTools, Telemetry & Benchmark Evaluator Entry (`@svadmin/surface/devtools` — Horizon-11 `h11-2` & Horizon-12 `h12-10`).
 *
 * Keeps benchmark suites, OpenTelemetry trace spans, canvas patchers, and the `<OpenUIDevtools>`
 * & `<OpenUIStreamSelfHealPlayground>` components out of production runtime bundles unless explicitly imported.
 */

export {
  evaluateOpenUIProgramCompleteness,
  runOpenUIBenchSuite,
  scanOpenUIStreamPrefixConsistency,
  type OpenUIBenchCase,
  type OpenUIBenchFailureCategory,
  type OpenUIBenchSuiteSummary,
  type OpenUIProgramEvalReport,
  type StreamPrefixConsistencyReport,
} from './openui-bench-evaluator.js';
export {
  attachOpenTelemetrySurfaceBridge,
  createSurfaceTelemetryBus,
  extractPendingWidgetPropSlots,
  formatW3CTraceparent,
  getSurfaceTelemetryBus,
  packSurfaceGridOrphanSpans,
  patchOpenUIStatementInPlace,
  updateOpenUIWidgetPropInSource,
  type InPlaceOpenUIPatchResult,
  type MinimalOpenTelemetrySpanLike,
  type MinimalOpenTelemetryTracerLike,
  type OrphanPackableWidget,
  type PendingWidgetPropSlotsSnapshot,
  type SurfaceTelemetryBus,
  type SurfaceTelemetrySpanEvent,
  type SurfaceTelemetrySpanKind,
} from './openui-telemetry-canvas.js';
export { default as OpenUIDevtools } from './components/OpenUIDevtools.svelte';
export type {
  OpenUIDevtoolsMutationEvent,
  OpenUIDevtoolsProps,
  OpenUIDevtoolsTab,
} from './components/OpenUIDevtools.svelte';
export { default as OpenUIStreamSelfHealPlayground } from './components/OpenUIStreamSelfHealPlayground.svelte';
export type {
  OpenUIStreamSelfHealPlaygroundProps,
  PlaygroundThemePane,
} from './components/OpenUIStreamSelfHealPlayground.svelte';
