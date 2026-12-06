import { untrack } from 'svelte';

export type BreakpointKey = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'xxl';
export type BreakpointMap = Record<BreakpointKey, boolean>;

const BREAKPOINT_QUERIES: Readonly<Record<BreakpointKey, string>> = {
  xs: '(max-width: 639.98px)',
  sm: '(min-width: 640px)',
  md: '(min-width: 768px)',
  lg: '(min-width: 1024px)',
  xl: '(min-width: 1280px)',
  xxl: '(min-width: 1536px)',
};

function readBreakpointsSnapshot(): BreakpointMap {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return { xs: false, sm: true, md: true, lg: true, xl: false, xxl: false };
  }
  return {
    xs: window.matchMedia(BREAKPOINT_QUERIES.xs).matches,
    sm: window.matchMedia(BREAKPOINT_QUERIES.sm).matches,
    md: window.matchMedia(BREAKPOINT_QUERIES.md).matches,
    lg: window.matchMedia(BREAKPOINT_QUERIES.lg).matches,
    xl: window.matchMedia(BREAKPOINT_QUERIES.xl).matches,
    xxl: window.matchMedia(BREAKPOINT_QUERIES.xxl).matches,
  };
}

export function useBreakpoint(): { readonly current: BreakpointMap } & BreakpointMap {
  let state = $state<BreakpointMap>(untrack(() => readBreakpointsSnapshot()));

  $effect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const entries = (Object.keys(BREAKPOINT_QUERIES) as BreakpointKey[]).map((key) => {
      const mql = window.matchMedia(BREAKPOINT_QUERIES[key]);
      const handler = () => {
        state = { ...state, [key]: mql.matches };
      };
      mql.addEventListener?.('change', handler);
      return { mql, handler };
    });
    state = readBreakpointsSnapshot();
    return () => {
      for (const { mql, handler } of entries) {
        mql.removeEventListener?.('change', handler);
      }
    };
  });

  return {
    get current() { return state; },
    get xs() { return state.xs; },
    get sm() { return state.sm; },
    get md() { return state.md; },
    get lg() { return state.lg; },
    get xl() { return state.xl; },
    get xxl() { return state.xxl; },
  };
}
