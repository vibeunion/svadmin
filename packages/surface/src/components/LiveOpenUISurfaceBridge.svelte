<script lang="ts">
  import type { SurfaceRenderCatalog } from '../catalog.js';
  import { compileSurfaceToSvelte, type CompiledSurfaceSvelteArtifact } from '../codegen.js';
  import type {
    SurfaceMutationApprovalDecision,
    SurfaceMutationApprovalRequest,
    SurfaceMutationBinding,
    SurfaceMutationResult,
  } from '../mutations.js';
  import type { OpenUIActionInvocation, OpenUIActionSlotContract } from '../openui-compact.js';
  import {
    executeOpenUIActionChain,
    type OpenUIControlledApprovalDecision,
    type OpenUIControlledApprovalRequest,
  } from '../openui-expressions.js';
  import {
    mergeOpenUIStatements,
    type ExecutedClientRunAction,
    type OpenUIToolProvider,
  } from '../openui-multiturn.js';
  import { sanitizeOpenUIProgramLines } from '../openui-reliability.js';
  import { parseStreamingOpenUISurface } from '../openui-streaming.js';
  import type { SurfaceParamValues } from '../reactive-params.js';
  import { createRichSurfaceCatalog } from '../rich.js';
  import type { JsonObject, JsonPrimitive, SurfaceDataProvider, SurfacePolicy } from '../types.js';
  import SurfaceRenderer, { type SurfaceRendererError } from './SurfaceRenderer.svelte';

  const DEFAULT_RICH_CATALOG = createRichSurfaceCatalog();

  export interface LiveOpenUISurfaceBridgeProps {
    /** Streaming or completed OpenUI Lang source text (supports full programs or multi-turn deltas). */
    readonly dsl: string;
    /** Optional prior turn's OpenUI program for automatic statement-level delta merging. */
    readonly baseProgram?: string;
    /** Whether tokens are still streaming (`true` keeps forward-ref skeletons & partial guards active). */
    readonly streaming?: boolean;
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
    readonly paramValues?: SurfaceParamValues;
    readonly onParamChange?: (nextValues: SurfaceParamValues) => void;
    readonly onClientRunResult?: (outcome: ExecutedClientRunAction) => void;
    readonly onToAssistant?: (prompt: string, contextPayload?: JsonObject) => void;
    /** Show 1-click "Eject .svelte" action bar when surface streaming completes. Default `true`. */
    readonly showEjectAction?: boolean;
    readonly onEjectSvelte?: (artifact: CompiledSurfaceSvelteArtifact) => void;
    readonly onError?: (error: SurfaceRendererError) => void;
    readonly locale?: string;
    readonly class?: string;
  }

  let {
    dsl,
    baseProgram = '',
    streaming = false,
    policy,
    catalog = DEFAULT_RICH_CATALOG,
    dataProvider,
    toolProvider,
    actionSlots,
    mutationBindings,
    onMutationApproval,
    onMutationResult,
    approvalRequiredTargets,
    onControlledActionApproval,
    paramValues = $bindable<SurfaceParamValues | undefined>(undefined),
    onParamChange,
    onClientRunResult,
    onToAssistant,
    showEjectAction = true,
    onEjectSvelte,
    onError,
    locale,
    class: className = '',
  }: LiveOpenUISurfaceBridgeProps = $props();

  let rendererRef = $state<{ refresh?: (sourceId?: string) => Promise<void> } | null>(null);
  let internalParams = $state<Record<string, JsonPrimitive>>({});
  let ejectedArtifact = $state<CompiledSurfaceSvelteArtifact | null>(null);
  let showEjectedPreview = $state(false);
  const executedActionFingerprints = new Set<string>();

  const effectiveProgram = $derived.by<string>(() => {
    const trimmedDsl = dsl.trim();
    if (!trimmedDsl) return baseProgram.trim();
    if (baseProgram.trim() && !/^\s*root\s*=\s*Surface\s*\(/mu.test(trimmedDsl)) {
      return mergeOpenUIStatements(baseProgram, trimmedDsl).mergedProgram;
    }
    return trimmedDsl;
  });

  const streamSnapshot = $derived.by(() => {
    if (!effectiveProgram) {
      return {
        complete: !streaming,
        spec: null,
        paramBindings: { params: [] },
        pendingWidgets: [],
        partialWidget: null,
        unresolvedRefs: [],
        validatedActions: [] as readonly OpenUIActionInvocation[],
        mutationBindings: undefined as Readonly<Record<string, SurfaceMutationBinding>> | undefined,
      };
    }
    try {
      return parseStreamingOpenUISurface(
        effectiveProgram,
        {
          catalog,
          policy,
          ...(actionSlots ? { actionSlots } : {}),
        },
        false,
      );
    } catch {
      const repaired = sanitizeOpenUIProgramLines(effectiveProgram, { catalog });
      try {
        return parseStreamingOpenUISurface(
          repaired.program,
          {
            catalog,
            policy,
            ...(actionSlots ? { actionSlots } : {}),
          },
          false,
        );
      } catch {
        return {
          complete: !streaming,
          spec: null,
          paramBindings: { params: [] },
          pendingWidgets: [],
          partialWidget: null,
          unresolvedRefs: [],
          validatedActions: [] as readonly OpenUIActionInvocation[],
          mutationBindings: undefined as Readonly<Record<string, SurfaceMutationBinding>> | undefined,
        };
      }
    }
  });

  const mergedMutationBindings = $derived.by<Readonly<Record<string, SurfaceMutationBinding>> | undefined>(() => {
    const fromDsl = streamSnapshot.mutationBindings ?? {};
    const fromProps = mutationBindings ?? {};
    const combined = { ...fromDsl, ...fromProps };
    return Object.keys(combined).length > 0 ? combined : undefined;
  });

  const activeParams = $derived<SurfaceParamValues>({
    ...Object.fromEntries(streamSnapshot.paramBindings.params.map((p) => [p.name, p.defaultValue])),
    ...internalParams,
    ...(paramValues ?? {}),
  });

  function handleParamChange(next: SurfaceParamValues): void {
    internalParams = { ...next };
    if (paramValues !== undefined) {
      paramValues = next;
    }
    onParamChange?.(next);
  }

  export async function dispatchOpenUIAction(invocation: OpenUIActionInvocation): Promise<void> {
    await dispatchOpenUIActionSequence([invocation]);
  }

  export async function dispatchOpenUIActionSequence(
    steps: readonly OpenUIActionInvocation[],
  ): Promise<void> {
    if (steps.length === 0) return;
    const paramDefs = new Map(streamSnapshot.paramBindings.params.map((p) => [p.name, p]));
    const knownSourceIds = new Set((streamSnapshot.spec?.dataSources ?? []).map((s) => s.id));
    const chainRes = await executeOpenUIActionChain({
      steps,
      paramDefs,
      initialParams: activeParams,
      ...(toolProvider ? { toolProvider } : {}),
      knownSourceIds,
      ...(approvalRequiredTargets ? { approvalRequiredTargets } : {}),
      ...(onControlledActionApproval ? { onRequestApproval: onControlledActionApproval } : {}),
      ...(onToAssistant ? { onToAssistant } : {}),
    });
    for (const runOut of chainRes.runResults) {
      onClientRunResult?.(runOut);
    }
    handleParamChange(chainRes.nextParams);
    if (chainRes.invalidatedSourceIds.length > 0 && rendererRef?.refresh) {
      for (const sid of chainRes.invalidatedSourceIds) {
        await rendererRef.refresh(sid);
      }
    }
  }

  export function ejectToSvelteComponent(): CompiledSurfaceSvelteArtifact | null {
    if (!streamSnapshot.spec) return null;
    const muts = mergedMutationBindings;
    const compiled = compileSurfaceToSvelte(streamSnapshot.spec, {
      paramBindings: streamSnapshot.paramBindings,
      ...(muts ? { mutations: muts } : {}),
    });
    ejectedArtifact = compiled;
    showEjectedPreview = !showEjectedPreview;
    onEjectSvelte?.(compiled);
    try {
      void globalThis.navigator?.clipboard?.writeText(compiled.svelteCode);
    } catch {
      // Clipboard unavailable in headless/SSR contexts
    }
    return compiled;
  }

  $effect(() => {
    if (streaming || streamSnapshot.validatedActions.length === 0) return;
    const pendingSteps: OpenUIActionInvocation[] = [];
    for (const inv of streamSnapshot.validatedActions) {
      const key = `${inv.action}:${JSON.stringify(inv.args)}`;
      if (executedActionFingerprints.has(key)) continue;
      executedActionFingerprints.add(key);
      pendingSteps.push(inv);
    }
    if (pendingSteps.length > 0) {
      void dispatchOpenUIActionSequence(pendingSteps);
    }
  });
</script>

<div
  class="svadmin-live-openui-bridge {className}"
  data-testid="live-openui-surface-bridge"
  data-streaming={streaming ? 'true' : 'false'}
>
  {#if streamSnapshot.spec || streamSnapshot.partialWidget}
    {#if showEjectAction && !streaming && streamSnapshot.spec}
      <div class="svadmin-live-openui-bridge__toolbar" data-testid="live-openui-bridge-toolbar">
        <span class="svadmin-live-openui-bridge__meta">
          {streamSnapshot.spec.widgets.length} widgets
        </span>
        <button
          type="button"
          class="svadmin-live-openui-bridge__eject-btn"
          data-testid="live-openui-eject-svelte"
          onclick={() => ejectToSvelteComponent()}
        >
          {showEjectedPreview && ejectedArtifact ? `Hide ${ejectedArtifact.fileName}` : 'Eject .svelte'}
        </button>
      </div>
    {/if}
    <SurfaceRenderer
      bind:this={rendererRef}
      spec={streamSnapshot.spec}
      {policy}
      {catalog}
      {...(dataProvider ? { dataProvider } : {})}
      pendingWidgets={streaming ? streamSnapshot.pendingWidgets : []}
      partialWidget={streaming ? streamSnapshot.partialWidget : null}
      paramBindings={streamSnapshot.paramBindings}
      paramValues={activeParams}
      onParamChange={handleParamChange}
      {...(mergedMutationBindings ? { mutationBindings: mergedMutationBindings } : {})}
      {...(onMutationApproval ? { onMutationApproval } : {})}
      {...(onMutationResult ? { onMutationResult } : {})}
      {...(onError ? { onError } : {})}
      {...(locale ? { locale } : {})}
    />
    {#if showEjectedPreview && ejectedArtifact}
      <pre class="svadmin-live-openui-bridge__ejected-code" data-testid="live-openui-ejected-code"><code>{ejectedArtifact.svelteCode}</code></pre>
    {/if}
  {:else}
    <div class="svadmin-live-openui-bridge__boot" role="status" aria-busy="true" data-testid="live-openui-bridge-boot">
      <span>Preparing interactive surface…</span>
    </div>
  {/if}
</div>

<style>
  .svadmin-live-openui-bridge { width: 100%; min-width: 0; }
  .svadmin-live-openui-bridge__toolbar {
    display: flex;
    align-items: center;
    justify-content: flex-end;
    gap: 0.5rem;
    margin-bottom: 0.375rem;
  }
  .svadmin-live-openui-bridge__meta {
    color: var(--muted-foreground);
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 0.6875rem;
  }
  .svadmin-live-openui-bridge__eject-btn {
    padding: 0.15rem 0.5rem;
    border: 1px solid var(--border);
    border-radius: 0.25rem;
    background: var(--card);
    color: var(--foreground);
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 0.6875rem;
    cursor: pointer;
  }
  .svadmin-live-openui-bridge__eject-btn:hover {
    border-color: var(--primary);
    color: var(--primary);
  }
  .svadmin-live-openui-bridge__ejected-code {
    margin-top: 0.5rem;
    max-height: 14rem;
    overflow: auto;
    padding: 0.625rem;
    border: 1px solid var(--border);
    border-radius: 0.375rem;
    background: var(--muted);
    color: var(--foreground);
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 0.6875rem;
    white-space: pre;
  }
  .svadmin-live-openui-bridge__boot {
    padding: 0.75rem 1rem;
    border: 1px dashed var(--border);
    border-radius: 0.5rem;
    background: var(--card);
    color: var(--muted-foreground);
    font-size: 0.75rem;
  }
</style>
