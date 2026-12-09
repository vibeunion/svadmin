import { getContext, setContext } from 'svelte';

export interface SplitterPanelRegistration {
  id: string;
  min: number;
  max: number;
  collapsible: boolean;
  defaultSize?: number | undefined;
}

export interface SplitterContextValue {
  readonly layout: 'horizontal' | 'vertical';
  readonly lazy: boolean;
  registerPanel: (panel: SplitterPanelRegistration) => number;
  unregisterPanel: (id: string) => void;
  getPanelSizePercent: (index: number) => number;
  isPanelCollapsed: (index: number) => boolean;
  isPanelCollapsible: (index: number) => boolean;
  panelCount: () => number;
  startDrag: (gutterIndex: number, event: PointerEvent) => void;
  stepResize: (gutterIndex: number, deltaPercent: number) => void;
  toggleCollapse: (panelIndex: number, neighborIndex?: number) => void;
}

export const SPLITTER_CONTEXT_KEY = Symbol('svadmin-splitter');

export function provideSplitterContext(ctx: SplitterContextValue): void {
  setContext(SPLITTER_CONTEXT_KEY, ctx);
}

export function useSplitterContext(): SplitterContextValue | undefined {
  return getContext<SplitterContextValue | undefined>(SPLITTER_CONTEXT_KEY);
}
