/**
 * Horizon-17 `h17-7`: Reactive Query State Context (`useSurfaceQueryState`) for `<LiveOpenUISurfaceBridge>`.
 */

import { getContext, hasContext, setContext } from 'svelte';
import type { ReactiveQuerySnapshot } from './openui-query-pushdown.js';

export interface SurfaceQueryStateContextValue {
  readonly isLoading: boolean;
  readonly isRetrying: boolean;
  readonly errors: readonly ReactiveQuerySnapshot[];
  readonly loadingQueries: readonly ReactiveQuerySnapshot[];
  readonly snapshots: Readonly<Record<string, ReactiveQuerySnapshot>>;
  readonly retry: (queryId: string) => Promise<void>;
  readonly retryAll: () => Promise<void>;
}

const SURFACE_QUERY_STATE_KEY = Symbol('svadmin-surface-query-state');

const DEFAULT_SURFACE_QUERY_STATE: SurfaceQueryStateContextValue = {
  isLoading: false,
  isRetrying: false,
  errors: [],
  loadingQueries: [],
  snapshots: {},
  retry: async () => {},
  retryAll: async () => {},
};

export function setSurfaceQueryStateContext(
  state: SurfaceQueryStateContextValue,
): SurfaceQueryStateContextValue {
  setContext(SURFACE_QUERY_STATE_KEY, state);
  return state;
}

export function useSurfaceQueryState(): SurfaceQueryStateContextValue {
  if (!hasContext(SURFACE_QUERY_STATE_KEY)) return DEFAULT_SURFACE_QUERY_STATE;
  return getContext<SurfaceQueryStateContextValue>(SURFACE_QUERY_STATE_KEY);
}
