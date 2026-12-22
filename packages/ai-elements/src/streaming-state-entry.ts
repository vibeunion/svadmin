/**
 * Lightweight Streaming Tool-Call State Machine & Dual-Timeout Transport Subpath
 * (`@svadmin/ai-elements/streaming-state` — Horizon-11 `h11-2`).
 */

export {
  createInitialStreamedSurfaceTurnState,
  reduceStreamedSurfaceTurn,
  type ArtifactLifecycleStatusPill,
  type StreamedSurfaceTurnState,
  type StreamedToolCallRecord,
  type StreamedToolTurnEvent,
  type StreamingToolTurnOptions,
} from './openui-tool-stream-state.js';
export {
  StreamRequestTimeoutError,
  createDefaultSseTransformStream,
  createStreamRequest,
  resolveStreamTraceContext,
  type CreateStreamRequestOptions,
  type StreamRequestHandle,
  type StreamRequestTelemetryMetrics,
  type StreamRequestTimeoutPhase,
  type StreamSseFrame,
  type StreamTelemetryStatus,
} from './stream-request.js';
