<script lang="ts">
  import type { SurfaceRenderCatalog } from '../catalog.js';
  import { createRichSurfaceCatalog } from '../rich.js';
  import type { OpenUIActionInvocation, OpenUIActionSlotContract } from '../openui-compact.js';
  import {
    executeOpenUIClientRunAction,
    mergeOpenUIStatements,
    type ExecutedClientRunAction,
    type OpenUIToolProvider,
  } from '../openui-multiturn.js';
  import { sanitizeOpenUIProgramLines } from '../openui-reliability.js';
  import { parseStreamingOpenUISurface } from '../openui-streaming.js';
  import type { SurfaceParamValues } from '../reactive-params.js';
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
    readonly paramValues?: SurfaceParamValues;
    readonly onParamChange?: (nextValues: SurfaceParamValues) => void;
    readonly onClientRunResult?: (outcome: ExecutedClientRunAction) => void;
    readonly onToAssistant?: (prompt: string, contextPayload?: JsonObject) => void;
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
    paramValues = $bindable<SurfaceParamValues | undefined>(undefined),
    onParamChange,
    onClientRunResult,
    onToAssistant,
    onError,
    locale,
    class: className = '',
  }: LiveOpenUISurfaceBridgeProps = $props();

  let rendererRef = $state<{ refresh?: (sourceId?: string) => Promise<void> } | null>(null);
  let internalParams = $state<Record<string, JsonPrimitive>>({});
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
        };
      }
    }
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
    if (invocation.action === '@Run' && toolProvider) {
      const res = await executeOpenUIClientRunAction(invocation, toolProvider, activeParams);
      onClientRunResult?.(res);
      if (res.paramPatch) {
        handleParamChange({ ...activeParams, ...res.paramPatch });
      }
      if (res.invalidateSourceIds && rendererRef?.refresh) {
        for (const sid of res.invalidateSourceIds) {
          await rendererRef.refresh(sid);
        }
      }
    } else if (invocation.action === '@ToAssistant' && typeof invocation.args[0] === 'string') {
      const ctxArg = invocation.args[1];
      const ctxObj =
        ctxArg && typeof ctxArg === 'object' && !Array.isArray(ctxArg)
          ? (ctxArg as JsonObject)
          : undefined;
      onToAssistant?.(invocation.args[0], ctxObj);
    }
  }

  $effect(() => {
    if (streaming || streamSnapshot.validatedActions.length === 0) return;
    for (const inv of streamSnapshot.validatedActions) {
      const key = `${inv.action}:${JSON.stringify(inv.args)}`;
      if (executedActionFingerprints.has(key)) continue;
      executedActionFingerprints.add(key);
      void dispatchOpenUIAction(inv);
    }
  });
</script>

<div
  class="svadmin-live-openui-bridge {className}"
  data-testid="live-openui-surface-bridge"
  data-streaming={streaming ? 'true' : 'false'}
>
  {#if streamSnapshot.spec || streamSnapshot.partialWidget}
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
      {...(onError ? { onError } : {})}
      {...(locale ? { locale } : {})}
    />
  {:else}
    <div class="svadmin-live-openui-bridge__boot" role="status" aria-busy="true" data-testid="live-openui-bridge-boot">
      <span>Preparing interactive surface…</span>
    </div>
  {/if}
</div>

<style>
  .svadmin-live-openui-bridge { width: 100%; min-width: 0; }
  .svadmin-live-openui-bridge__boot {
    padding: 0.75rem 1rem;
    border: 1px dashed var(--border);
    border-radius: 0.5rem;
    background: var(--card);
    color: var(--muted-foreground);
    font-size: 0.75rem;
  }
</style>
