/**
 * Context-Driven Dynamic Overlay Z-Index Hierarchy Stack (`@svadmin/ui`).
 *
 * Ensures nested portals (e.g. a `RichSelect`, `Cascader`, `DatePicker`, or `Tooltip`
 * opened inside a `Drawer` that was itself opened from a `Modal`) monotonically increment
 * above their parent container without relying on DOM ancestry or static magic numbers.
 */

import { getContext, setContext } from 'svelte';

export type OverlayLayerKind = 'modal' | 'drawer' | 'popover' | 'dropdown' | 'tooltip' | 'popup';

export interface OverlayZIndexContextValue {
  readonly getZIndex: () => number;
  readonly layerKind: OverlayLayerKind;
}

export const OVERLAY_ZINDEX_CONTEXT_KEY = Symbol('svadmin-overlay-z-index-stack');

export const DEFAULT_OVERLAY_ZINDEX_BASE = 1000;

const LAYER_STEP_OFFSET: Readonly<Record<OverlayLayerKind, number>> = {
  modal: 50,
  drawer: 50,
  popover: 30,
  dropdown: 30,
  popup: 30,
  tooltip: 60,
};

/**
 * Pure calculation of the next z-index given an optional parent container z-index,
 * global `ConfigProvider` base z-index, and overlay layer kind.
 */
export function computeNextOverlayZIndex(options: {
  readonly parentZIndex?: number | undefined;
  readonly configBaseZIndex?: number | undefined;
  readonly explicitZIndex?: number | undefined;
  readonly kind?: OverlayLayerKind | undefined;
}): number {
  if (typeof options.explicitZIndex === 'number' && Number.isFinite(options.explicitZIndex)) {
    return options.explicitZIndex;
  }
  const kind = options.kind ?? 'popup';
  const step = LAYER_STEP_OFFSET[kind] ?? 30;
  const base =
    typeof options.parentZIndex === 'number' && Number.isFinite(options.parentZIndex)
      ? options.parentZIndex
      : typeof options.configBaseZIndex === 'number' && Number.isFinite(options.configBaseZIndex)
        ? options.configBaseZIndex
        : DEFAULT_OVERLAY_ZINDEX_BASE;
  return base + step;
}

export function useParentOverlayZIndex(): number | undefined {
  try {
    const ctx = getContext<OverlayZIndexContextValue | undefined>(OVERLAY_ZINDEX_CONTEXT_KEY);
    return ctx?.getZIndex();
  } catch {
    return undefined;
  }
}

/**
 * Reads the current parent overlay z-index from Svelte context, computes the next stacked
 * z-index for `kind`, and registers this layer as the new parent z-index for any nested popups.
 */
export function provideStackedOverlayZIndex(options: {
  readonly getExplicitZIndex?: () => number | undefined;
  readonly getConfigBaseZIndex?: () => number | undefined;
  readonly kind?: OverlayLayerKind | undefined;
}): () => number {
  const parentGetter = (() => {
    try {
      return getContext<OverlayZIndexContextValue | undefined>(OVERLAY_ZINDEX_CONTEXT_KEY);
    } catch {
      return undefined;
    }
  })();

  const kind = options.kind ?? 'popup';
  const resolveCurrent = (): number =>
    computeNextOverlayZIndex({
      parentZIndex: parentGetter?.getZIndex(),
      configBaseZIndex: options.getConfigBaseZIndex?.(),
      explicitZIndex: options.getExplicitZIndex?.(),
      kind,
    });

  try {
    setContext<OverlayZIndexContextValue>(OVERLAY_ZINDEX_CONTEXT_KEY, {
      getZIndex: resolveCurrent,
      layerKind: kind,
    });
  } catch {
    // Called outside component initialization (e.g. unit test helper)
  }

  return resolveCurrent;
}
