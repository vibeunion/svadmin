/**
 * Zero-Circular-Dependency Global Live OpenUI Renderer Lookup (`@svadmin/ai-elements`).
 *
 * Reads the workspace-registered live OpenUI renderer published by
 * `installLiveOpenUISurfaceBridge()` (`@svadmin/surface/svelte`) via
 * `Symbol.for('svadmin.openui.liveRenderer')`, allowing `<Response>` and `<CopilotPanel>`
 * to mount real interactive `<SurfaceRenderer>` charts, filters, and tables automatically
 * whenever `@svadmin/surface/svelte` is installed in the host workspace.
 */

import type { Component } from 'svelte';

export const LIVE_OPENUI_RENDERER_GLOBAL_KEY = Symbol.for('svadmin.openui.liveRenderer');

export interface RegisteredLiveOpenUIRenderer {
  readonly component: Component<Record<string, unknown>>;
  readonly baseProps: Readonly<Record<string, unknown>>;
  readonly revision: number;
}

export function getDefaultOpenUISurfaceRenderer(): RegisteredLiveOpenUIRenderer | null {
  const raw = (globalThis as Record<symbol, unknown>)[LIVE_OPENUI_RENDERER_GLOBAL_KEY];
  if (
    !raw ||
    typeof raw !== 'object' ||
    typeof (raw as Record<string, unknown>)['component'] !== 'function'
  ) {
    return null;
  }
  return raw as RegisteredLiveOpenUIRenderer;
}

export function registerDefaultOpenUISurfaceRenderer(
  component: Component<Record<string, unknown>> | null,
  baseProps: Readonly<Record<string, unknown>> = {},
): () => void {
  if (!component) {
    Reflect.deleteProperty(globalThis, LIVE_OPENUI_RENDERER_GLOBAL_KEY);
    return () => {};
  }
  const rev = Date.now();
  const entry: RegisteredLiveOpenUIRenderer = Object.freeze({
    component,
    baseProps: Object.freeze({ ...baseProps }),
    revision: rev,
  });
  (globalThis as Record<symbol, unknown>)[LIVE_OPENUI_RENDERER_GLOBAL_KEY] = entry;
  return () => {
    const cur = getDefaultOpenUISurfaceRenderer();
    if (cur?.revision === rev) {
      Reflect.deleteProperty(globalThis, LIVE_OPENUI_RENDERER_GLOBAL_KEY);
    }
  };
}

export function clearDefaultOpenUISurfaceRenderer(): void {
  Reflect.deleteProperty(globalThis, LIVE_OPENUI_RENDERER_GLOBAL_KEY);
}
