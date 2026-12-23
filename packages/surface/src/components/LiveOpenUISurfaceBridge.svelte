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
  import { onDestroy, type Snippet } from 'svelte';
  import {
    buildLiveSurfaceQueryDescriptors,
    createLiveSurfaceQueryBridge,
    type HostSurfaceQueryConfig,
  } from '../openui-live-query-bridge.js';
  import { setSurfaceQueryStateContext } from '../openui-query-context.js';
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
    readonly rootName?: string;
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
    readonly showQueryLoadingBanner?: boolean;
    readonly queryLoading?: Snippet<[{
      readonly loadingQueries: readonly ReactiveQuerySnapshot[];
      readonly isRetrying: boolean;
    }]>;
    readonly queryError?: Snippet<[{
      readonly failedQueries: readonly ReactiveQuerySnapshot[];
      readonly retry: (queryId: string) => Promise<void>;
      readonly retryAll: () => Promise<void>;
      readonly isRetrying: boolean;
    }]>;
    readonly onEjectSvelte?: (artifact: CompiledSurfaceSvelteArtifact) => void;
    readonly onError?: (error: SurfaceRendererError) => void;
    readonly locale?: string;
    readonly class?: string;
  }

  let {
    dsl = '',
    rootName,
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
    showQueryLoadingBanner = false,
    queryLoading,
    queryError,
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
  let staleQueryDataCache = $state<Record<string, unknown>>({});
  let retryingCount = $state(0);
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
    return resolveLiveOpenUIProgram({
      dsl: resolvedDsl,
      baseProgram,
      catalog,
      ...(rootName ? { rootName } : {}),
    });
  });

  $effect(() => {
    void dsl;
    void persistedMessage;
    void baseProgram;
    overrideProgram = null;
    liveFormValueOverrides = {};
    liveDirtyFieldOverrides = [];
    lastRevisionProgramKey = '';
  });

  const effectiveProgram = $derived(overrideProgram ?? computedEffectiveProgram);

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
    buildEffectiveOpenUIDataBySource(dataBySource, querySnapshots, staleQueryDataCache),
  );

  const rawSnapshot = $derived.by<StreamingOpenUISurfaceSnapshot>(() =>
    applyOpenUIEachExpansion(parsedLive.snapshot, {
      program: effectiveProgram,
      catalog,
      dataBySource: effectiveDataBySource,
      params: activeParams,
    }).snapshot,
  );

  $effect(() => {
    if (!streaming || rawSnapshot.chartDataRefsResolved || !lastStableSnapshot?.spec) {
      if (rawSnapshot.spec) lastStableSnapshot = rawSnapshot;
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

  export function updateLiveFormValues(
    fieldValues: Readonly<Record<string, JsonValue>>,
    touchedFields?: readonly string[],
  ): void {
    const changedKeys = Object.keys(fieldValues).filter((k) => liveFormValues[k] !== fieldValues[k]);
    liveFormValueOverrides = { ...liveFormValueOverrides, ...fieldValues };
    const dirtyCandidates = [...changedKeys, ...(touchedFields ?? [])];
    if (dirtyCandidates.length > 0) {
      liveDirtyFieldOverrides = [...new Set([...liveDirtyFieldOverrides, ...dirtyCandidates])];
    }
    const nextValues = { ...liveFormValues, ...fieldValues };
    const nextDirty = [...new Set([...liveDirtyFields, ...dirtyCandidates])];
    onFormValuesChange?.(nextValues, nextDirty);
  }

  function handleWidgetFormValuesChange(
    values: Record<string, JsonValue>,
    dirtyFields: readonly string[],
  ): void {
    updateLiveFormValues(values, dirtyFields);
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
      const nextStale = { ...staleQueryDataCache };
      let staleChanged = false;
      for (const [qid, qSnap] of Object.entries(snaps)) {
        if (qSnap.status !== 'error' && qSnap.data !== undefined && nextStale[qid] !== qSnap.data) {
          nextStale[qid] = qSnap.data;
          staleChanged = true;
        }
      }
      if (staleChanged) staleQueryDataCache = nextStale;
      onQuerySnapshotsChange?.(snaps);
    },
  });

  const loadingQueries = $derived(
    Object.values(querySnapshots).filter((q) => q.status === 'loading'),
  );
  const failedQueries = $derived(
    Object.values(querySnapshots).filter((q) => q.status === 'error'),
  );
  const isRetrying = $derived(retryingCount > 0);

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
    retryingCount += 1;
    try {
      await liveQueryBridge.retryQuery(queryId);
      if (rendererRef?.refresh) await rendererRef.refresh(queryId);
    } finally {
      retryingCount = Math.max(0, retryingCount - 1);
    }
  }

  export async function retryAllQueries(): Promise<void> {
    const ids = failedQueries.map((q) => q.id);
    if (ids.length === 0) {
      retryingCount += 1;
      try {
        await liveQueryBridge.refreshAll();
        if (rendererRef?.refresh) await rendererRef.refresh();
      } finally {
        retryingCount = Math.max(0, retryingCount - 1);
      }
      return;
    }
    await Promise.all(ids.map((id) => retryQuery(id)));
  }

  setSurfaceQueryStateContext({
    get isLoading() { return loadingQueries.length > 0; },
    get isRetrying() { return isRetrying; },
    get errors() { return failedQueries; },
    get loadingQueries() { return loadingQueries; },
    get snapshots() { return querySnapshots; },
    retry: retryQuery,
    retryAll: retryAllQueries,
  });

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

  const ejectBtnClass = 'svadmin-live-openui-bridge__eject-btn cursor-pointer rounded border border-border bg-card px-2 py-0.5 font-mono text-[11px] text-foreground transition-colors hover:border-primary hover:text-primary disabled:cursor-not-allowed disabled:opacity-60';
</script>

<div
  class="svadmin-live-openui-bridge w-full min-w-0 {className}"
  data-testid="live-openui-surface-bridge"
  data-streaming={streaming ? 'true' : 'false'}
  data-theme={theme}
  data-density={density}
  data-action-commit-locked={actionCommitSafety.canCommit ? undefined : 'true'}
>
  {#if streamSnapshot.spec || streamSnapshot.partialWidget}
    {#if (showEjectAction || (showRevisionBar && revisionHistory.length > 1)) && !streaming && streamSnapshot.spec}
      <div class="svadmin-live-openui-bridge__toolbar mb-1.5 flex flex-wrap items-center justify-end gap-2" data-testid="live-openui-bridge-toolbar">
        {#if showRevisionBar && revisionHistory.length > 1}
          <div class="svadmin-live-openui-bridge__revisions mr-auto inline-flex items-center gap-1" role="group" aria-label="Surface revisions" data-testid="live-openui-revision-bar">
            {#each revisionHistory as rev (rev.revision)}
              <button
                type="button"
                class="svadmin-live-openui-bridge__rev-chip cursor-pointer rounded-full border bg-card px-1.5 py-0.5 font-mono text-[11px] {activeRevisionNum === rev.revision ? 'is-active border-primary font-semibold text-primary' : 'border-border text-muted-foreground'}"
                data-testid="live-openui-rev-{rev.revision}"
                title={rev.label}
                onclick={() => rollbackRevision(rev.revision)}
              >
                r{rev.revision}
              </button>
            {/each}
          </div>
        {/if}
        <span class="svadmin-live-openui-bridge__meta font-mono text-[11px] text-muted-foreground">
          {streamSnapshot.spec.widgets.length} widgets
        </span>
        {#if showEjectAction}
          <button
            type="button"
            class={ejectBtnClass}
            data-testid="live-openui-eject-svelte"
            onclick={() => ejectToSvelteComponent()}
          >
            {showEjectedPreview && ejectedArtifact ? `Hide ${ejectedArtifact.fileName}` : 'Eject .svelte'}
          </button>
        {/if}
      </div>
    {/if}
    {#if loadingQueries.length > 0 && (queryLoading || showQueryLoadingBanner)}
      {#if queryLoading}
        {@render queryLoading({ loadingQueries, isRetrying })}
      {:else}
        <div class="mb-2 flex items-center justify-between rounded-md border border-border bg-muted/40 px-3 py-1.5 text-xs text-muted-foreground" role="status" aria-busy="true" data-testid="live-openui-query-loading-banner">
          <span>{isRetrying ? 'Retrying' : 'Loading'} {loadingQueries.length} query source{loadingQueries.length > 1 ? 's' : ''}…</span>
        </div>
      {/if}
    {/if}
    {#if failedQueries.length > 0}
      {#if queryError}
        {@render queryError({ failedQueries, retry: retryQuery, retryAll: retryAllQueries, isRetrying })}
      {:else}
        <div class="svadmin-live-openui-bridge__query-errors mb-2 flex flex-col gap-1.5 rounded-md border border-destructive bg-card px-3 py-2 text-xs text-destructive" role="alert" data-testid="live-openui-query-error-banner">
          {#if failedQueries.length > 1}
            <div class="flex items-center justify-between gap-2">
              <span class="font-medium">{failedQueries.length} queries failed</span>
              <button type="button" class={ejectBtnClass} data-testid="live-openui-query-retry-all" disabled={isRetrying} onclick={() => void retryAllQueries()}>Retry all</button>
            </div>
          {/if}
          {#each failedQueries as fq (fq.id)}
            <div class="svadmin-live-openui-bridge__query-error-row flex items-center justify-between gap-2" data-testid="live-openui-query-error-{fq.id}">
              <span>Query <code>{fq.id}</code> failed: {fq.error ?? 'Execution error'}</span>
              <button type="button" class={ejectBtnClass} data-testid="live-openui-query-retry-{fq.id}" disabled={isRetrying} onclick={() => void retryQuery(fq.id)}>Retry</button>
            </div>
          {/each}
        </div>
      {/if}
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
      initialFormValues={liveFormValues}
      onFormValuesChange={handleWidgetFormValuesChange}
      onInteraction={handleInteraction}
      {...(locale ? { locale } : {})}
    />
    {#if showEjectedPreview && ejectedArtifact}
      <pre class="svadmin-live-openui-bridge__ejected-code mt-2 max-h-56 overflow-auto rounded-md border border-border bg-muted p-2.5 font-mono text-[11px] whitespace-pre text-foreground" data-testid="live-openui-ejected-code"><code>{ejectedArtifact.svelteCode}</code></pre>
    {/if}
  {:else}
    <div class="svadmin-live-openui-bridge__boot rounded-lg border border-dashed border-border bg-card px-4 py-3 text-xs text-muted-foreground" role="status" aria-busy="true" data-testid="live-openui-bridge-boot">
      <span>Preparing interactive surface…</span>
    </div>
  {/if}
</div>
