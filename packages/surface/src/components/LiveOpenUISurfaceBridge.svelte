<script lang="ts">
  import type { SurfaceRenderCatalog } from '../catalog.js';
  import { createRichSurfaceCatalog } from '../rich.js';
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
  import { onDestroy } from 'svelte';
  import {
    buildLiveSurfaceQueryDescriptors,
    createLiveSurfaceQueryBridge,
    type HostSurfaceQueryConfig,
  } from '../openui-live-query-bridge.js';
  import type { ReactiveQuerySnapshot } from '../openui-query-pushdown.js';
  import {
    type ExecutedClientRunAction,
    type OpenUIToolProvider,
  } from '../openui-multiturn.js';
  import {
    createOpenUIRevisionStack,
    type OpenUIRevisionEntry,
    type RuntimeActionSlotPolicy,
    type SanitizeOpenUIUrlOptions,
  } from '../openui-security-eval.js';
  import { checkOpenUIActionCommitSafety } from '../openui-stream-hardening.js';
  import type { StreamingOpenUISurfaceSnapshot } from '../openui-streaming.js';
  import {
    buildOpenUIV1Message,
    parseOpenUIV1Message,
    type OpenUIV1PersistedContext,
  } from '../openui-v1-envelope.js';
  import {
    buildToAssistantActionPayload,
    hydrateOpenUILiveContext,
    serializeOpenUILiveContext,
    type OpenUILiveContext,
  } from '../openui-context-hydration.js';
  import {
    applyOpenUIEachExpansion,
    buildEffectiveOpenUIDataBySource,
    parseLiveOpenUIProgram,
    resolveLiveOpenUIProgram,
  } from '../openui-live-bridge-program.js';
  import {
    createOpenUIQualityTelemetry,
    type OpenUIQualityTelemetrySnapshot,
  } from '../openui-quality-telemetry.js';
  import type { SurfaceInteractionEvent } from '../interactions.js';
  import type { SurfaceParamValues } from '../reactive-params.js';
  import type { JsonObject, JsonPrimitive, JsonValue, SurfaceDataProvider, SurfacePolicy } from '../types.js';
  import SurfaceRenderer, { type SurfaceRendererError } from './SurfaceRenderer.svelte';

  const DEFAULT_RICH_CATALOG = createRichSurfaceCatalog();

  export interface LiveOpenUISurfaceBridgeProps {
    readonly dsl?: string;
    readonly persistedMessage?: string;
    readonly initialState?: SurfaceParamValues;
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
    readonly queryConfigs?: Readonly<Record<string, HostSurfaceQueryConfig>>;
    /** Host-supplied data keyed by source/query id for live `@Each` widget expansion. */
    readonly dataBySource?: Readonly<Record<string, unknown>>;
    /** Hydrated form field values (merged with persisted OpenUI 1.0 `context.formValues`). */
    readonly initialFormValues?: Readonly<Record<string, JsonValue>>;
    readonly onFormValuesChange?: (
      values: Readonly<Record<string, JsonValue>>,
      dirtyFields: readonly string[],
    ) => void;
    readonly theme?: 'light' | 'dark';
    readonly density?: 'compact' | 'default' | 'comfortable';
    readonly onTelemetry?: (snapshot: OpenUIQualityTelemetrySnapshot) => void;
    readonly onActionInvocation?: (
      steps: readonly OpenUIActionInvocation[],
      slotName?: string,
    ) => void;
    readonly searchDebounceMs?: number;
    readonly onQuerySnapshotsChange?: (snapshots: Readonly<Record<string, ReactiveQuerySnapshot>>) => void;
    readonly onEjectSvelte?: (artifact: CompiledSurfaceSvelteArtifact) => void;
    readonly onError?: (error: SurfaceRendererError) => void;
    readonly locale?: string;
    readonly class?: string;
  }

  let {
    dsl = '',
    persistedMessage,
    initialState,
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
    queryConfigs,
    dataBySource,
    initialFormValues,
    onFormValuesChange,
    theme,
    density,
    onTelemetry,
    onActionInvocation,
    searchDebounceMs = 250,
    onQuerySnapshotsChange,
    onRevisionRollback,
    onEjectSvelte,
    onError,
    locale,
    class: className = '',
  }: LiveOpenUISurfaceBridgeProps = $props();

  let rendererRef = $state<{ refresh?: (sourceId?: string) => Promise<void> } | null>(null);
  let internalParams = $state<Record<string, JsonPrimitive>>({});
  let liveFormValueOverrides = $state<Record<string, JsonValue>>({});
  let liveDirtyFieldOverrides = $state<readonly string[]>([]);
  let querySnapshots = $state<Readonly<Record<string, ReactiveQuerySnapshot>>>({});
  let ejectedArtifact = $state<CompiledSurfaceSvelteArtifact | null>(null);
  let showEjectedPreview = $state(false);
  let overrideProgram = $state<string | null>(null);
  let revisionHistory = $state<readonly OpenUIRevisionEntry[]>([]);
  let activeRevisionNum = $state<number>(0);
  const revisionStack = createOpenUIRevisionStack();
  const executedActionFingerprints = new Set<string>();
  let lastStableSnapshot = $state<StreamingOpenUISurfaceSnapshot | null>(null);
  let lastRevisionProgramKey = '';
  const qualityTelemetry = createOpenUIQualityTelemetry();
  let telemetryStarted = false;
  let lastTelemetryProgram = '';
  let lastTelemetryEmitKey = '';

  const parsedEnvelope = $derived(
    persistedMessage !== undefined ? parseOpenUIV1Message(persistedMessage, { streaming }) : null,
  );
  const hydratedContext = $derived(hydrateOpenUILiveContext(parsedEnvelope?.context));
  const hydratedInitialParams = $derived<SurfaceParamValues>({
    ...(parsedEnvelope?.initialState ?? {}),
    ...hydratedContext.stateParams,
    ...(initialState ?? {}),
  });

  const computedEffectiveProgram = $derived.by<string>(() => {
    const resolvedDsl = (dsl.trim() || parsedEnvelope?.dsl || '').trim();
    return resolveLiveOpenUIProgram({ dsl: resolvedDsl, baseProgram, catalog });
  });

  $effect(() => {
    // Reset rollback override whenever upstream `dsl`, `persistedMessage`, or `baseProgram` advances to a new turn
    void dsl;
    void persistedMessage;
    void baseProgram;
    overrideProgram = null;
    liveFormValueOverrides = {};
    liveDirtyFieldOverrides = [];
    lastRevisionProgramKey = '';
  });

  const effectiveProgram = $derived(overrideProgram ?? computedEffectiveProgram);

  // Stage 1: normalize arbitrary root + parse declarations/params without `@Each` expansion.
  const parsedLive = $derived.by(() =>
    parseLiveOpenUIProgram({
      program: effectiveProgram,
      catalog,
      policy,
      streaming,
      dataBySource: {},
      params: {},
      ...(actionSlots ? { actionSlots } : {}),
      expandEach: false,
    }),
  );

  const activeParams = $derived<SurfaceParamValues>({
    ...Object.fromEntries(parsedLive.snapshot.paramBindings.params.map((p) => [p.name, p.defaultValue])),
    ...hydratedInitialParams,
    ...internalParams,
    ...(paramValues ?? {}),
  });

  const effectiveDataBySource = $derived(
    buildEffectiveOpenUIDataBySource(dataBySource, querySnapshots),
  );

  // Stage 2: expand `@Each` widget subtrees against live merged data + active params.
  const rawSnapshot = $derived.by<StreamingOpenUISurfaceSnapshot>(() =>
    applyOpenUIEachExpansion(parsedLive.snapshot, {
      program: effectiveProgram,
      catalog,
      dataBySource: effectiveDataBySource,
      params: activeParams,
    }).snapshot,
  );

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
    const isDelta = Boolean(baseProgram.trim() && trimmedDsl && !/^\s*root\s*=/mu.test(trimmedDsl));
    const revisionKey = `${isDelta ? 'd' : 'f'}:${isDelta ? trimmedDsl : effectiveProgram}`;
    if (revisionKey === lastRevisionProgramKey) return;
    lastRevisionProgramKey = revisionKey;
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

  const liveFormValues = $derived<Record<string, JsonValue>>({
    ...(initialFormValues ?? {}),
    ...hydratedContext.formValues,
    ...liveFormValueOverrides,
  });
  const liveDirtyFields = $derived<readonly string[]>([
    ...new Set([...hydratedContext.dirtyFields, ...liveDirtyFieldOverrides]),
  ]);

  const currentLiveContext = $derived<OpenUILiveContext>({
    ...(hydratedContext.surfaceId ? { surfaceId: hydratedContext.surfaceId } : {}),
    formValues: liveFormValues,
    stateParams: activeParams,
    dirtyFields: liveDirtyFields,
    ...(activeRevisionNum > 0 ? { revision: activeRevisionNum } : {}),
  });

  export const hydratedLiveContext = Object.assign(
    (): OpenUILiveContext => currentLiveContext,
    {
      get surfaceId() { return currentLiveContext.surfaceId; },
      get formValues() { return currentLiveContext.formValues; },
      get stateParams() { return currentLiveContext.stateParams; },
      get dirtyFields() { return currentLiveContext.dirtyFields; },
      get revision() { return currentLiveContext.revision; },
    },
  );

  export function getHydratedLiveContext(): OpenUILiveContext {
    return currentLiveContext;
  }

  export function updateLiveFormValues(fieldValues: Readonly<Record<string, JsonValue>>): void {
    const changedKeys = Object.keys(fieldValues).filter((k) => liveFormValues[k] !== fieldValues[k]);
    liveFormValueOverrides = { ...liveFormValueOverrides, ...fieldValues };
    if (changedKeys.length > 0) {
      liveDirtyFieldOverrides = [...new Set([...liveDirtyFieldOverrides, ...changedKeys])];
    }
    const nextValues = { ...liveFormValues, ...fieldValues };
    const nextDirty = [...new Set([...liveDirtyFields, ...changedKeys])];
    onFormValuesChange?.(nextValues, nextDirty);
  }

  function handleInteraction(event: SurfaceInteractionEvent): void {
    if (event.type === 'submit-values') {
      updateLiveFormValues(event.values as Readonly<Record<string, JsonValue>>);
    }
  }

  export function serializePersistedMessage(
    assistantContent = parsedEnvelope?.content ?? '',
    extraContext?: Omit<OpenUIV1PersistedContext, 'params'>,
  ): string {
    const liveCtx = serializeOpenUILiveContext({
      ...(hydratedContext.surfaceId ? { surfaceId: hydratedContext.surfaceId } : {}),
      formValues: liveFormValues,
      stateParams: activeParams,
      dirtyFields: liveDirtyFields,
      ...(activeRevisionNum > 0 ? { revision: activeRevisionNum } : {}),
    });
    return buildOpenUIV1Message({
      content: assistantContent,
      ...(effectiveProgram ? { dsl: effectiveProgram } : {}),
      context: {
        ...(parsedEnvelope?.context ?? {}),
        ...(extraContext ?? {}),
        ...liveCtx,
      },
    });
  }

  export function getTelemetrySnapshot(): OpenUIQualityTelemetrySnapshot {
    return qualityTelemetry.getSnapshot();
  }

  function emitTelemetry(force = false): void {
    if (!onTelemetry) return;
    const snap = qualityTelemetry.getSnapshot();
    const key = `${snap.dslCharCount}:${snap.renderedWidgetCount}:${snap.actionClickCount}:${snap.totalStreamDurationMs ?? 'x'}`;
    if (!force && key === lastTelemetryEmitKey) return;
    lastTelemetryEmitKey = key;
    onTelemetry(snap);
  }

  $effect(() => {
    const program = effectiveProgram;
    if (!program) return;
    if (!telemetryStarted) {
      qualityTelemetry.markStreamStart();
      telemetryStarted = true;
    }
    if (lastTelemetryProgram !== program) {
      lastTelemetryProgram = program;
      qualityTelemetry.markChunk(
        program,
        rawSnapshot.spec,
        parsedLive.sanitizerRepairCount,
        parsedLive.unknownWidgetCount,
      );
    }
    if (rawSnapshot.spec && rawSnapshot.spec.widgets.length > 0) {
      qualityTelemetry.markFirstWidgetMounted();
    }
    if (!streaming && rawSnapshot.spec) {
      qualityTelemetry.markStreamComplete();
      emitTelemetry(true);
    }
  });
  const liveQueryBridge = createLiveSurfaceQueryBridge({
    getToolProvider: () => toolProvider,
    getDataProvider: () => dataProvider,
    get searchDebounceMs() { return searchDebounceMs; },
    onSourceRefreshed: (queryId) => {
      if (rendererRef?.refresh) void rendererRef.refresh(queryId);
    },
    onSnapshotChange: (snaps) => {
      querySnapshots = snaps;
      onQuerySnapshotsChange?.(snaps);
    },
  });

  const failedQueries = $derived(
    Object.values(querySnapshots).filter((q) => q.status === 'error'),
  );

  $effect(() => {
    if (streaming) return;
    const descriptors = buildLiveSurfaceQueryDescriptors({
      program: effectiveProgram,
      spec: streamSnapshot.spec,
      paramValues: activeParams,
      ...(queryConfigs ? { queryConfigs } : {}),
    });
    if (descriptors.length === 0) return;
    void liveQueryBridge.syncQueries(descriptors);
  });

  export async function retryQuery(queryId: string): Promise<void> {
    await liveQueryBridge.retryQuery(queryId);
    if (rendererRef?.refresh) await rendererRef.refresh(queryId);
  }

  onDestroy(() => {
    liveQueryBridge.dispose();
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
    onActionInvocation?.(steps, slotName);
    for (const step of steps) qualityTelemetry.recordActionInvocation(step.action);
    emitTelemetry(true);
    const paramDefs = new Map(streamSnapshot.paramBindings.params.map((p) => [p.name, p]));
    const knownSourceIds = new Set((streamSnapshot.spec?.dataSources ?? []).map((s) => s.id));
    const slotPolicy = slotName && actionSlots?.[slotName] ? (actionSlots[slotName] as RuntimeActionSlotPolicy) : undefined;
    const liveToAssistant = onToAssistant
      ? (prompt: string, ctx?: JsonObject): void => {
          const payload = buildToAssistantActionPayload({
            prompt,
            ...(ctx ? { extra: ctx } : {}),
            liveContext: {
              ...(hydratedContext.surfaceId ? { surfaceId: hydratedContext.surfaceId } : {}),
              formValues: liveFormValues,
              stateParams: activeParams,
              dirtyFields: liveDirtyFields,
            },
          });
          onToAssistant(prompt, {
            ...(ctx ?? {}),
            action: payload.action,
            type: payload.type,
            continue_conversation: true,
            context: payload.context as unknown as JsonObject,
            formValues: payload.context.formValues,
            stateParams: payload.context.stateParams,
            dirtyFields: [...payload.context.dirtyFields],
          });
        }
      : undefined;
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
      ...(liveToAssistant ? { onToAssistant: liveToAssistant } : {}),
      onOpenUrl: (safeUrl, rel) => {
        if (typeof window !== 'undefined' && typeof window.open === 'function') {
          window.open(safeUrl, '_blank', rel.replace(/\s+/gu, ','));
        }
      },
    });
    for (const runOut of chainRes.runResults) onClientRunResult?.(runOut);
    handleParamChange(chainRes.nextParams);
    emitTelemetry(true);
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
  data-theme={theme}
  data-density={density}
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
    {#if failedQueries.length > 0}
      <div class="svadmin-live-openui-bridge__query-errors" role="alert" data-testid="live-openui-query-error-banner">
        {#each failedQueries as fq (fq.id)}
          <div class="svadmin-live-openui-bridge__query-error-row" data-testid="live-openui-query-error-{fq.id}">
            <span>Query <code>{fq.id}</code> failed: {fq.error ?? 'Execution error'}</span>
            <button type="button" class="svadmin-live-openui-bridge__eject-btn" data-testid="live-openui-query-retry-{fq.id}" onclick={() => void retryQuery(fq.id)}>Retry</button>
          </div>
        {/each}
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
      onInteraction={handleInteraction}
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
  .svadmin-live-openui-bridge__query-errors {
    display: flex;
    flex-direction: column;
    gap: 0.375rem;
    margin-bottom: 0.5rem;
    padding: 0.5rem 0.75rem;
    border: 1px solid var(--destructive);
    border-radius: 0.375rem;
    background: var(--card);
    color: var(--destructive);
    font-size: 0.75rem;
  }
  .svadmin-live-openui-bridge__query-error-row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 0.5rem;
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
