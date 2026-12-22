<script lang="ts">
  import { styledSurfaceCatalog, type SurfaceRenderCatalog } from '../catalog.js';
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
  import {
    createOpenUIRevisionStack,
    type OpenUIRevisionEntry,
    type RuntimeActionSlotPolicy,
    type SanitizeOpenUIUrlOptions,
  } from '../openui-security-eval.js';
  import { checkOpenUIActionCommitSafety } from '../openui-stream-hardening.js';
  import { parseStreamingOpenUISurface, type StreamingOpenUISurfaceSnapshot } from '../openui-streaming.js';
  import type { SurfaceParamValues } from '../reactive-params.js';
  import type { JsonObject, JsonPrimitive, SurfaceDataProvider, SurfacePolicy } from '../types.js';
  import SurfaceRenderer, { type SurfaceRendererError } from './SurfaceRenderer.svelte';

  const DEFAULT_RICH_CATALOG = styledSurfaceCatalog;

  export interface LiveOpenUISurfaceBridgeProps {
    readonly dsl: string;
    readonly baseProgram?: string;
    readonly streaming?: boolean;
    readonly policy: SurfacePolicy;
    readonly catalog?: SurfaceRenderCatalog;
    readonly dataProvider?: SurfaceDataProvider;
    readonly toolProvider?: OpenUIToolProvider;
    readonly actionSlots?: Readonly<Record<string, OpenUIActionSlotContract | RuntimeActionSlotPolicy>>;
    readonly urlPolicy?: SanitizeOpenUIUrlOptions;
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
    readonly showEjectAction?: boolean;
    readonly showRevisionBar?: boolean;
    readonly onRevisionRollback?: (entry: OpenUIRevisionEntry) => void;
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
    urlPolicy,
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
    showRevisionBar = true,
    onRevisionRollback,
    onEjectSvelte,
    onError,
    locale,
    class: className = '',
  }: LiveOpenUISurfaceBridgeProps = $props();

  let rendererRef = $state<{ refresh?: (sourceId?: string) => Promise<void> } | null>(null);
  let internalParams = $state<Record<string, JsonPrimitive>>({});
  let ejectedArtifact = $state<CompiledSurfaceSvelteArtifact | null>(null);
  let showEjectedPreview = $state(false);
  let overrideProgram = $state<string | null>(null);
  let revisionHistory = $state<readonly OpenUIRevisionEntry[]>([]);
  let activeRevisionNum = $state<number>(0);
  const revisionStack = createOpenUIRevisionStack();
  const executedActionFingerprints = new Set<string>();
  let lastStableSnapshot = $state<StreamingOpenUISurfaceSnapshot | null>(null);

  const computedEffectiveProgram = $derived.by<string>(() => {
    const trimmedDsl = dsl.trim();
    if (!trimmedDsl) return baseProgram.trim();
    if (baseProgram.trim() && !/^\s*root\s*=\s*Surface\s*\(/mu.test(trimmedDsl)) {
      return mergeOpenUIStatements(baseProgram, trimmedDsl).mergedProgram;
    }
    return trimmedDsl;
  });

  $effect(() => {
    // Reset rollback override whenever upstream `dsl` or `baseProgram` advances to a new turn
    void dsl;
    void baseProgram;
    overrideProgram = null;
  });

  const effectiveProgram = $derived(overrideProgram ?? computedEffectiveProgram);

  const rawSnapshot = $derived.by<StreamingOpenUISurfaceSnapshot>(() => {
    const empty: StreamingOpenUISurfaceSnapshot = {
      complete: !streaming,
      spec: null,
      paramBindings: { params: [] },
      pendingWidgets: [],
      partialWidget: null,
      unresolvedRefs: [],
      validatedActions: [],
      chartDataRefsResolved: false,
    };
    if (!effectiveProgram) return empty;
    try {
      return parseStreamingOpenUISurface(
        effectiveProgram,
        { catalog, policy, ...(actionSlots ? { actionSlots } : {}) },
        false,
      );
    } catch {
      const repaired = sanitizeOpenUIProgramLines(effectiveProgram, { catalog });
      try {
        return parseStreamingOpenUISurface(
          repaired.program,
          { catalog, policy, ...(actionSlots ? { actionSlots } : {}) },
          false,
        );
      } catch {
        return empty;
      }
    }
  });

  // Anti-flicker commit gate: hold previous stable chart snapshot while streaming chart refs are still unresolved
  $effect(() => {
    if (!streaming || rawSnapshot.chartDataRefsResolved || !lastStableSnapshot?.spec) {
      if (rawSnapshot.spec) {
        lastStableSnapshot = rawSnapshot;
      }
    }
  });

  const streamSnapshot = $derived<StreamingOpenUISurfaceSnapshot>(
    streaming && !rawSnapshot.chartDataRefsResolved && lastStableSnapshot?.spec
      ? {
          ...lastStableSnapshot,
          pendingWidgets: rawSnapshot.pendingWidgets,
          partialWidget: rawSnapshot.partialWidget,
        }
      : rawSnapshot,
  );

  // Track completed programs in the user-facing revision stack
  $effect(() => {
    if (streaming || !effectiveProgram || !rawSnapshot.spec || overrideProgram !== null) return;
    const trimmedDsl = dsl.trim();
    const isDelta = Boolean(baseProgram.trim() && trimmedDsl && !/^\s*root\s*=\s*Surface\s*\(/mu.test(trimmedDsl));
    if (isDelta && revisionStack.getHistory().length === 0) {
      revisionStack.commitFull(baseProgram.trim(), { label: 'r1 base', params: internalParams });
    }
    const entry = isDelta
      ? revisionStack.commitDelta(trimmedDsl, { params: internalParams })
      : revisionStack.commitFull(effectiveProgram, { params: internalParams });
    revisionHistory = revisionStack.getHistory();
    activeRevisionNum = entry.revision;
  });

  export function rollbackRevision(targetRevision: number): OpenUIRevisionEntry | null {
    const restored = revisionStack.rollbackTo(targetRevision, { preserveCurrentDrafts: true });
    if (!restored) return null;
    overrideProgram = restored.program;
    activeRevisionNum = restored.revision;
    handleParamChange({ ...restored.savedParams, ...internalParams });
    onRevisionRollback?.(restored);
    return restored;
  }

  const mergedMutationBindings = $derived.by<Readonly<Record<string, SurfaceMutationBinding>> | undefined>(() => {
    const combined = { ...(streamSnapshot.mutationBindings ?? {}), ...(mutationBindings ?? {}) };
    return Object.keys(combined).length > 0 ? combined : undefined;
  });

  const activeParams = $derived<SurfaceParamValues>({
    ...Object.fromEntries(streamSnapshot.paramBindings.params.map((p) => [p.name, p.defaultValue])),
    ...internalParams,
    ...(paramValues ?? {}),
  });

  function handleParamChange(next: SurfaceParamValues): void {
    internalParams = { ...next };
    if (paramValues !== undefined) paramValues = next;
    onParamChange?.(next);
  }

  export async function dispatchOpenUIAction(
    invocation: OpenUIActionInvocation,
    slotName?: string,
  ): Promise<void> {
    await dispatchOpenUIActionSequence([invocation], slotName);
  }

  const actionCommitSafety = $derived(
    checkOpenUIActionCommitSafety({
      streaming,
      partialWidgetActive: Boolean(streamSnapshot.partialWidget),
      unresolvedRefs: streamSnapshot.unresolvedRefs,
    }),
  );

  export async function dispatchOpenUIActionSequence(
    steps: readonly OpenUIActionInvocation[],
    slotName?: string,
  ): Promise<void> {
    if (steps.length === 0 || !actionCommitSafety.canCommit) return;
    const paramDefs = new Map(streamSnapshot.paramBindings.params.map((p) => [p.name, p]));
    const knownSourceIds = new Set((streamSnapshot.spec?.dataSources ?? []).map((s) => s.id));
    const slotPolicy = slotName && actionSlots?.[slotName] ? (actionSlots[slotName] as RuntimeActionSlotPolicy) : undefined;
    const chainRes = await executeOpenUIActionChain({
      steps,
      paramDefs,
      initialParams: activeParams,
      ...(toolProvider ? { toolProvider } : {}),
      knownSourceIds,
      ...(approvalRequiredTargets ? { approvalRequiredTargets } : {}),
      ...(slotName ? { slotName } : {}),
      ...(slotPolicy ? { runtimeSlotPolicy: slotPolicy } : {}),
      ...(urlPolicy ? { urlPolicy } : {}),
      ...(onControlledActionApproval ? { onRequestApproval: onControlledActionApproval } : {}),
      ...(onToAssistant ? { onToAssistant } : {}),
      onOpenUrl: (safeUrl, rel) => {
        if (typeof window !== 'undefined' && typeof window.open === 'function') {
          window.open(safeUrl, '_blank', rel.replace(/\s+/gu, ','));
        }
      },
    });
    for (const runOut of chainRes.runResults) onClientRunResult?.(runOut);
    handleParamChange(chainRes.nextParams);
    if (chainRes.invalidatedSourceIds.length > 0 && rendererRef?.refresh) {
      for (const sid of chainRes.invalidatedSourceIds) await rendererRef.refresh(sid);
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
    if (pendingSteps.length > 0) void dispatchOpenUIActionSequence(pendingSteps);
  });
</script>

<div
  class="svadmin-live-openui-bridge {className}"
  data-testid="live-openui-surface-bridge"
  data-streaming={streaming ? 'true' : 'false'}
  data-action-commit-locked={actionCommitSafety.canCommit ? undefined : 'true'}
>
  {#if streamSnapshot.spec || streamSnapshot.partialWidget}
    {#if (showEjectAction || (showRevisionBar && revisionHistory.length > 1)) && !streaming && streamSnapshot.spec}
      <div class="svadmin-live-openui-bridge__toolbar" data-testid="live-openui-bridge-toolbar">
        {#if showRevisionBar && revisionHistory.length > 1}
          <div class="svadmin-live-openui-bridge__revisions" role="group" aria-label="Surface revisions" data-testid="live-openui-revision-bar">
            {#each revisionHistory as rev (rev.revision)}
              <button
                type="button"
                class="svadmin-live-openui-bridge__rev-chip {activeRevisionNum === rev.revision ? 'is-active' : ''}"
                data-testid="live-openui-rev-{rev.revision}"
                title={rev.label}
                onclick={() => rollbackRevision(rev.revision)}
              >
                r{rev.revision}
              </button>
            {/each}
          </div>
        {/if}
        <span class="svadmin-live-openui-bridge__meta">
          {streamSnapshot.spec.widgets.length} widgets
        </span>
        {#if showEjectAction}
          <button
            type="button"
            class="svadmin-live-openui-bridge__eject-btn"
            data-testid="live-openui-eject-svelte"
            onclick={() => ejectToSvelteComponent()}
          >
            {showEjectedPreview && ejectedArtifact ? `Hide ${ejectedArtifact.fileName}` : 'Eject .svelte'}
          </button>
        {/if}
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
      pendingPropSlots={streaming ? (streamSnapshot.pendingPropSlots ?? null) : null}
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
    flex-wrap: wrap;
    align-items: center;
    justify-content: flex-end;
    gap: 0.5rem;
    margin-bottom: 0.375rem;
  }
  .svadmin-live-openui-bridge__revisions {
    display: inline-flex;
    align-items: center;
    gap: 0.25rem;
    margin-right: auto;
  }
  .svadmin-live-openui-bridge__rev-chip {
    padding: 0.1rem 0.4rem;
    border: 1px solid var(--border);
    border-radius: 999px;
    background: var(--card);
    color: var(--muted-foreground);
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 0.6875rem;
    cursor: pointer;
  }
  .svadmin-live-openui-bridge__rev-chip.is-active {
    border-color: var(--primary);
    color: var(--primary);
    font-weight: 600;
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
