/**
 * Reactive `Query()` Pushdown, Polling & Client Analytics Subpath (`@svadmin/surface/query` — Horizon-11 `h11-2`).
 */

export {
  buildStableQueryCacheKey,
  createReactiveQueryPushdownManager,
  stableQueryStringify,
  type ReactiveQueryDescriptor,
  type ReactiveQueryPushdownOptions,
  type ReactiveQuerySnapshot,
  type ReactiveQueryStatus,
} from './openui-query-pushdown.js';
export {
  buildLiveSurfaceQueryDescriptors,
  createLiveSurfaceQueryBridge,
  extractOpenUIQueryDeclarations,
  resolveQueryArgsWithParams,
  type CreateLiveSurfaceQueryBridgeOptions,
  type HostSurfaceQueryConfig,
  type ParsedOpenUIQueryOptions,
} from './openui-live-query-bridge.js';
export {
  ANALYTICS_INTENT_KEYWORDS,
  BUILTIN_ANALYTICS_FUNCTIONS,
  evaluateOpenUIGroupBy,
  evaluateOpenUIHashJoin,
  evaluateOpenUIPivot,
  shouldExposeAnalyticsFunctions,
  type AnalyticsAggregateOp,
} from './openui-analytics-functions.js';
