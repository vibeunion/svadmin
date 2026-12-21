/**
 * Zero-Glue Global Live OpenUI Surface Renderer Registration Bridge (`@svadmin/surface/svelte`).
 */

import type { Component } from 'svelte';
import type { SurfaceRenderCatalog } from './catalog.js';
import type { CompiledSurfaceSvelteArtifact } from './codegen.js';
import LiveOpenUISurfaceBridge from './components/LiveOpenUISurfaceBridge.svelte';
import type {
  SurfaceMutationApprovalDecision,
  SurfaceMutationApprovalRequest,
  SurfaceMutationBinding,
  SurfaceMutationResult,
} from './mutations.js';
import type { OpenUIActionSlotContract } from './openui-compact.js';
import type {
  OpenUIControlledApprovalDecision,
  OpenUIControlledApprovalRequest,
} from './openui-expressions.js';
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
  readonly mutationBindings?: Readonly<Record<string, SurfaceMutationBinding>>;
  readonly onMutationApproval?: (
    request: SurfaceMutationApprovalRequest,
  ) => SurfaceMutationApprovalDecision | Promise<SurfaceMutationApprovalDecision>;
  readonly onMutationResult?: (widgetId: string, result: SurfaceMutationResult) => void;
  readonly approvalRequiredTargets?: ReadonlySet<string>;
  readonly onControlledActionApproval?: (
    request: OpenUIControlledApprovalRequest,
  ) => OpenUIControlledApprovalDecision | Promise<OpenUIControlledApprovalDecision>;
  readonly onClientRunResult?: (outcome: ExecutedClientRunAction) => void;
  readonly onToAssistant?: (prompt: string, contextPayload?: JsonObject) => void;
  readonly showEjectAction?: boolean;
  readonly onEjectSvelte?: (artifact: CompiledSurfaceSvelteArtifact) => void;
  readonly locale?: string;
}

let bridgeRevision = 0;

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
      ...(options.mutationBindings ? { mutationBindings: options.mutationBindings } : {}),
      ...(options.onMutationApproval ? { onMutationApproval: options.onMutationApproval } : {}),
      ...(options.onMutationResult ? { onMutationResult: options.onMutationResult } : {}),
      ...(options.approvalRequiredTargets ? { approvalRequiredTargets: options.approvalRequiredTargets } : {}),
      ...(options.onControlledActionApproval
        ? { onControlledActionApproval: options.onControlledActionApproval }
        : {}),
      ...(options.onClientRunResult ? { onClientRunResult: options.onClientRunResult } : {}),
      ...(options.onToAssistant ? { onToAssistant: options.onToAssistant } : {}),
      ...(options.showEjectAction !== undefined ? { showEjectAction: options.showEjectAction } : {}),
      ...(options.onEjectSvelte ? { onEjectSvelte: options.onEjectSvelte } : {}),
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
