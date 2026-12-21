/**
 * Zero-Glue Global Live OpenUI Surface Renderer Registration Bridge (`@svadmin/surface/svelte`).
 *
 * Publishes a configured `<LiveOpenUISurfaceBridge>` mount descriptor onto
 * `Symbol.for('svadmin.openui.liveRenderer')` so `<Response>` and `<CopilotPanel>` in
 * `@svadmin/ai-elements` automatically upgrade `openui` / `openui-lang` fences from
 * lightweight preview cards to real interactive `<SurfaceRenderer>` widgets without
 * creating a circular package dependency between `@svadmin/ai-elements` and `@svadmin/surface`.
 */

import type { Component } from 'svelte';
import type { SurfaceRenderCatalog } from './catalog.js';
import LiveOpenUISurfaceBridge from './components/LiveOpenUISurfaceBridge.svelte';
import type { OpenUIActionSlotContract } from './openui-compact.js';
import type { ExecutedClientRunAction, OpenUIToolProvider } from './openui-multiturn.js';
import type { JsonObject, SurfaceDataProvider, SurfacePolicy } from './types.js';

export const LIVE_OPENUI_RENDERER_GLOBAL_KEY = Symbol.for('svadmin.openui.liveRenderer');

export interface InstalledLiveOpenUIBridgeEntry {
  readonly component: Component<Record<string, unknown>>;
  readonly baseProps: Readonly<Record<string, unknown>>;
  readonly revision: number;
}

export interface InstallLiveOpenUISurfaceBridgeOptions {
  readonly policy: SurfacePolicy;
  readonly catalog?: SurfaceRenderCatalog;
  readonly dataProvider?: SurfaceDataProvider;
  readonly toolProvider?: OpenUIToolProvider;
  readonly actionSlots?: Readonly<Record<string, OpenUIActionSlotContract>>;
  readonly onClientRunResult?: (outcome: ExecutedClientRunAction) => void;
  readonly onToAssistant?: (prompt: string, contextPayload?: JsonObject) => void;
  readonly locale?: string;
}

let bridgeRevision = 0;

/**
 * Installs `<LiveOpenUISurfaceBridge>` as the workspace-wide default renderer for
 * streaming and completed `openui` fences inside `@svadmin/ai-elements` `<Response>` / `<CopilotPanel>`.
 * Returns an unsubscribe cleanup callback.
 */
export function installLiveOpenUISurfaceBridge(
  options: InstallLiveOpenUISurfaceBridgeOptions,
): () => void {
  bridgeRevision += 1;
  const currentRev = bridgeRevision;
  const entry: InstalledLiveOpenUIBridgeEntry = Object.freeze({
    component: LiveOpenUISurfaceBridge as unknown as Component<Record<string, unknown>>,
    baseProps: Object.freeze({
      policy: options.policy,
      ...(options.catalog ? { catalog: options.catalog } : {}),
      ...(options.dataProvider ? { dataProvider: options.dataProvider } : {}),
      ...(options.toolProvider ? { toolProvider: options.toolProvider } : {}),
      ...(options.actionSlots ? { actionSlots: options.actionSlots } : {}),
      ...(options.onClientRunResult ? { onClientRunResult: options.onClientRunResult } : {}),
      ...(options.onToAssistant ? { onToAssistant: options.onToAssistant } : {}),
      ...(options.locale ? { locale: options.locale } : {}),
    }),
    revision: currentRev,
  });

  (globalThis as Record<symbol, unknown>)[LIVE_OPENUI_RENDERER_GLOBAL_KEY] = entry;

  return () => {
    const active = (globalThis as Record<symbol, unknown>)[LIVE_OPENUI_RENDERER_GLOBAL_KEY] as
      | InstalledLiveOpenUIBridgeEntry
      | undefined;
    if (active?.revision === currentRev) {
      Reflect.deleteProperty(globalThis, LIVE_OPENUI_RENDERER_GLOBAL_KEY);
    }
  };
}

export function uninstallLiveOpenUISurfaceBridge(): void {
  Reflect.deleteProperty(globalThis, LIVE_OPENUI_RENDERER_GLOBAL_KEY);
}
