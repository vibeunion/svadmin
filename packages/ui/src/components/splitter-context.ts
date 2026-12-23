import { getContext, setContext } from 'svelte';
import type { SemanticSlotsFor } from '../semantic-anatomy.js';

export type SplitterCollapsibleConfig =
  | boolean
  | {
      readonly start?: boolean;
      readonly end?: boolean;
      readonly showCollapsibleIcon?: boolean | 'auto';
    };

export interface SplitterPanelRegistration {
  id: string;
  min: number;
  max: number;
  collapsible: boolean;
  collapseStart?: boolean;
  collapseEnd?: boolean;
  showCollapsibleIcon?: boolean | 'auto';
  resizable: boolean;
  defaultSize?: number | undefined;
  size?: number | undefined;
}

export type SplitterSemanticSlot = SemanticSlotsFor<'Splitter'>;

export interface SplitterContextValue {
  readonly layout: 'horizontal' | 'vertical';
  readonly lazy: boolean;
  registerPanel: (panel: SplitterPanelRegistration) => number;
  unregisterPanel: (id: string) => void;
  getPanelIndex: (id: string) => number;
  getPanelSizePercent: (index: number) => number;
  setPanelSize: (id: string, nextSize: number) => void;
  isPanelCollapsed: (index: number) => boolean;
  isPanelCollapsible: (index: number) => boolean;
  getPanelShowCollapsibleIcon: (index: number) => boolean | 'auto';
  isGutterResizable: (index: number) => boolean;
  panelCount: () => number;
  startDrag: (gutterIndex: number, event: PointerEvent) => void;
  stepResize: (gutterIndex: number, deltaPercent: number) => void;
  toggleCollapse: (panelIndex: number, neighborIndex?: number) => void;
  resetGutterPair: (gutterIndex: number) => void;
  getSlotClass?: (slot: SplitterSemanticSlot) => string;
  getSlotStyle?: (slot: SplitterSemanticSlot) => string | undefined;
}

export const SPLITTER_CONTEXT_KEY = Symbol('svadmin-splitter');

export function provideSplitterContext(ctx: SplitterContextValue): void {
  setContext(SPLITTER_CONTEXT_KEY, ctx);
}

export function useSplitterContext(): SplitterContextValue | undefined {
  return getContext<SplitterContextValue | undefined>(SPLITTER_CONTEXT_KEY);
}
