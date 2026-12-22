/**
 * OpenUI Surgical Code-Canvas Patcher & W3C `traceparent` Telemetry Subpath
 * (`@svadmin/surface/devtools` — Horizon-11 `h11-2`).
 */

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
