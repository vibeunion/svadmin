<script lang="ts">
  import type { SurfaceWidgetRendererProps } from '../render-catalog.js';
  import {
    computeCrossplaneCompositionFunctionPipelineDriftSummary,
    computeDaprActorPlacementWorkflowOutboxSummary,
    computeQuickwitTantivySplitIndexerMergeSummary,
    computeSeatunnelZetaCheckpointSplitBackpressureSummary,
    type CrossplaneCompositionFunctionPipelineDriftCardWidgetProps,
    type DaprActorPlacementWorkflowOutboxCardWidgetProps,
    type QuickwitTantivySplitIndexerMergeCardWidgetProps,
    type SeatunnelZetaCheckpointSplitBackpressureCardWidgetProps,
  } from '../seatunnel-crossplane-dapr-quickwit-definitions.js';

  let {
    widgetId = '',
    widgetType = '',
    props,
    onSubmitValues,
  }: SurfaceWidgetRendererProps = $props();

  let selectedSeatunnelId = $state('');
  let seatunnelFilter = $state<'all' | 'ckpt-risk' | 'healthy'>('all');
  let selectedCrossplaneId = $state('');
  let crossplaneFilter = $state<'all' | 'drift-risk' | 'healthy'>('all');
  let selectedDaprId = $state('');
  let daprFilter = $state<'all' | 'drain-risk' | 'healthy'>('all');
  let selectedQuickwitId = $state('');
  let quickwitFilter = $state<'all' | 'split-risk' | 'healthy'>('all');

  function normalizeParamKey(raw: unknown): string {
    if (typeof raw !== 'string') return '';
    return raw.trim().replace(/^\$/u, '');
  }

  function emitParam(
    paramRaw: unknown,
    nextVal: string | number | boolean | null,
  ): void {
    const key = normalizeParamKey(paramRaw);
    if (!key) return;
    onSubmitValues?.({ [key]: nextVal });
  }

  function toneBadge(posture: string, ok: string, warn: string): string {
    if (posture === ok) return 'bg-success/15 text-success';
    if (posture === warn) return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  const title = $derived(
    typeof props['title'] === 'string' && props['title'].trim().length > 0
      ? props['title']
      : widgetType,
  );
</script>

{#if widgetType === 'seatunnel-zeta-checkpoint-split-backpressure-card'}
  {@const p = props as unknown as SeatunnelZetaCheckpointSplitBackpressureCardWidgetProps}
  {@const pipelines = Array.isArray(p.pipelines) ? p.pipelines : []}
  {@const summary = computeSeatunnelZetaCheckpointSplitBackpressureSummary(pipelines)}
  {@const visible = pipelines.filter((it) =>
    seatunnelFilter === 'all'
      ? true
      : seatunnelFilter === 'ckpt-risk'
        ? it.posture !== 'zeta-checkpoint-cdc-split-healthy'
        : it.posture === 'zeta-checkpoint-cdc-split-healthy',
  )}
  <section
    data-surface-widget="seatunnel-zeta-checkpoint-split-backpressure-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[4px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-[11px] text-muted-foreground">
        jobs={summary.pipelineCount} · risk={summary.barrierStallOrSplitBrainRiskCount} · maxCkpt={summary.maxCheckpointDurationRatioPct}% · splits={summary.totalPendingCdcSplits}
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-1">
        {#each ['all', 'ckpt-risk', 'healthy'] as const as mode (mode)}
          <button
            type="button"
            class="cursor-pointer rounded-[2px] border border-border px-2 py-0.5 text-[11px] {seatunnelFilter === mode ? 'bg-primary text-primary-foreground' : 'bg-muted/50 text-muted-foreground'}"
            onclick={() => (seatunnelFilter = mode)}
          >
            {mode}
          </button>
        {/each}
      </div>
      {#if p.actionLabel}
        <button
          type="button"
          class="cursor-pointer rounded-[2px] bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground"
          onclick={() => emitParam(p.actionParam, selectedSeatunnelId || (pipelines[0]?.id ?? 'trigger'))}
        >
          {p.actionLabel}
        </button>
      {/if}
    </div>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visible as item (item.id)}
        <li>
          <button
            type="button"
            class="flex w-full cursor-pointer flex-wrap items-center justify-between gap-2 rounded-[2px] border border-border bg-muted/30 px-2.5 py-1.5 text-start text-xs hover:bg-muted"
            onclick={() => {
              selectedSeatunnelId = item.id;
              emitParam(p.param, item.id);
            }}
          >
            <span class="font-mono font-medium text-foreground">{item.jobClusterPipeline}</span>
            <span class="flex items-center gap-2 font-mono text-[11px]">
              <span>ckpt={item.checkpointDurationRatioPct}% · splits={item.pendingCdcSplits} · lag={item.cdcBinlogLagSec}s</span>
              <span class="rounded-[2px] px-1.5 py-0.5 font-semibold {toneBadge(item.posture, 'zeta-checkpoint-cdc-split-healthy', 'checkpoint-timeout-ratio-or-split-queue-watch')}">{item.posture}</span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'crossplane-composition-function-pipeline-drift-card'}
  {@const p = props as unknown as CrossplaneCompositionFunctionPipelineDriftCardWidgetProps}
  {@const compositions = Array.isArray(p.compositions) ? p.compositions : []}
  {@const summary = computeCrossplaneCompositionFunctionPipelineDriftSummary(compositions)}
  {@const visible = compositions.filter((it) =>
    crossplaneFilter === 'all'
      ? true
      : crossplaneFilter === 'drift-risk'
        ? it.posture !== 'pipeline-reconcile-orphan-safe-healthy'
        : it.posture === 'pipeline-reconcile-orphan-safe-healthy',
  )}
  <section
    data-surface-widget="crossplane-composition-function-pipeline-drift-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[4px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-[11px] text-muted-foreground">
        xrs={summary.compositionCount} · risk={summary.orphanOverrideOrFinalizerRiskCount} · maxFnP99={summary.maxFunctionPipelineP99Ms}ms · drift={summary.totalPendingDriftManagedResources}
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-1">
        {#each ['all', 'drift-risk', 'healthy'] as const as mode (mode)}
          <button
            type="button"
            class="cursor-pointer rounded-[2px] border border-border px-2 py-0.5 text-[11px] {crossplaneFilter === mode ? 'bg-primary text-primary-foreground' : 'bg-muted/50 text-muted-foreground'}"
            onclick={() => (crossplaneFilter = mode)}
          >
            {mode}
          </button>
        {/each}
      </div>
      {#if p.actionLabel}
        <button
          type="button"
          class="cursor-pointer rounded-[2px] bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground"
          onclick={() => emitParam(p.actionParam, selectedCrossplaneId || (compositions[0]?.id ?? 'trigger'))}
        >
          {p.actionLabel}
        </button>
      {/if}
    </div>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visible as item (item.id)}
        <li>
          <button
            type="button"
            class="flex w-full cursor-pointer flex-wrap items-center justify-between gap-2 rounded-[2px] border border-border bg-muted/30 px-2.5 py-1.5 text-start text-xs hover:bg-muted"
            onclick={() => {
              selectedCrossplaneId = item.id;
              emitParam(p.param, item.id);
            }}
          >
            <span class="font-mono font-medium text-foreground">{item.xrCompositionRevision}</span>
            <span class="flex items-center gap-2 font-mono text-[11px]">
              <span>fnP99={item.functionPipelineP99Ms}ms · drift={item.pendingDriftManagedResources} · throttle={item.kubeApiThrottlePct}%</span>
              <span class="rounded-[2px] px-1.5 py-0.5 font-semibold {toneBadge(item.posture, 'pipeline-reconcile-orphan-safe-healthy', 'manual-revision-drift-or-qps-watch')}">{item.posture}</span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'dapr-actor-placement-workflow-outbox-card'}
  {@const p = props as unknown as DaprActorPlacementWorkflowOutboxCardWidgetProps}
  {@const runtimes = Array.isArray(p.runtimes) ? p.runtimes : []}
  {@const summary = computeDaprActorPlacementWorkflowOutboxSummary(runtimes)}
  {@const visible = runtimes.filter((it) =>
    daprFilter === 'all'
      ? true
      : daprFilter === 'drain-risk'
        ? it.posture !== 'placement-drain-outbox-circuit-healthy'
        : it.posture === 'placement-drain-outbox-circuit-healthy',
  )}
  <section
    data-surface-widget="dapr-actor-placement-workflow-outbox-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[4px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-[11px] text-muted-foreground">
        actors={summary.runtimeCount} · risk={summary.placementResetOrOutboxRiskCount} · maxDrain={summary.maxRebalanceDrainDurationSec}s · outbox={summary.totalPendingOutboxEvents}
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-1">
        {#each ['all', 'drain-risk', 'healthy'] as const as mode (mode)}
          <button
            type="button"
            class="cursor-pointer rounded-[2px] border border-border px-2 py-0.5 text-[11px] {daprFilter === mode ? 'bg-primary text-primary-foreground' : 'bg-muted/50 text-muted-foreground'}"
            onclick={() => (daprFilter = mode)}
          >
            {mode}
          </button>
        {/each}
      </div>
      {#if p.actionLabel}
        <button
          type="button"
          class="cursor-pointer rounded-[2px] bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground"
          onclick={() => emitParam(p.actionParam, selectedDaprId || (runtimes[0]?.id ?? 'trigger'))}
        >
          {p.actionLabel}
        </button>
      {/if}
    </div>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visible as item (item.id)}
        <li>
          <button
            type="button"
            class="flex w-full cursor-pointer flex-wrap items-center justify-between gap-2 rounded-[2px] border border-border bg-muted/30 px-2.5 py-1.5 text-start text-xs hover:bg-muted"
            onclick={() => {
              selectedDaprId = item.id;
              emitParam(p.param, item.id);
            }}
          >
            <span class="font-mono font-medium text-foreground">{item.appActorRuntimeNamespace}</span>
            <span class="flex items-center gap-2 font-mono text-[11px]">
              <span>drain={item.rebalanceDrainDurationSec}s · outbox={item.pendingOutboxEvents} · halfOpen={item.halfOpenCircuitBreakers}</span>
              <span class="rounded-[2px] px-1.5 py-0.5 font-semibold {toneBadge(item.posture, 'placement-drain-outbox-circuit-healthy', 'reentrancy-depth-or-halfopen-probe-watch')}">{item.posture}</span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'quickwit-tantivy-split-indexer-merge-card'}
  {@const p = props as unknown as QuickwitTantivySplitIndexerMergeCardWidgetProps}
  {@const indexes = Array.isArray(p.indexes) ? p.indexes : []}
  {@const summary = computeQuickwitTantivySplitIndexerMergeSummary(indexes)}
  {@const visible = indexes.filter((it) =>
    quickwitFilter === 'all'
      ? true
      : quickwitFilter === 'split-risk'
        ? it.posture !== 'tantivy-split-merge-wal-grace-healthy'
        : it.posture === 'tantivy-split-merge-wal-grace-healthy',
  )}
  <section
    data-surface-widget="quickwit-tantivy-split-indexer-merge-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[4px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-[11px] text-muted-foreground">
        indexes={summary.indexCount} · risk={summary.walTruncationOrMergeBacklogRiskCount} · maxWalDisk={summary.maxIngestDiskQueueUsagePct}% · splits={summary.totalImmatureSplitsCount}
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-1">
        {#each ['all', 'split-risk', 'healthy'] as const as mode (mode)}
          <button
            type="button"
            class="cursor-pointer rounded-[2px] border border-border px-2 py-0.5 text-[11px] {quickwitFilter === mode ? 'bg-primary text-primary-foreground' : 'bg-muted/50 text-muted-foreground'}"
            onclick={() => (quickwitFilter = mode)}
          >
            {mode}
          </button>
        {/each}
      </div>
      {#if p.actionLabel}
        <button
          type="button"
          class="cursor-pointer rounded-[2px] bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground"
          onclick={() => emitParam(p.actionParam, selectedQuickwitId || (indexes[0]?.id ?? 'trigger'))}
        >
          {p.actionLabel}
        </button>
      {/if}
    </div>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visible as item (item.id)}
        <li>
          <button
            type="button"
            class="flex w-full cursor-pointer flex-wrap items-center justify-between gap-2 rounded-[2px] border border-border bg-muted/30 px-2.5 py-1.5 text-start text-xs hover:bg-muted"
            onclick={() => {
              selectedQuickwitId = item.id;
              emitParam(p.param, item.id);
            }}
          >
            <span class="font-mono font-medium text-foreground">{item.indexSourceQueuePartition}</span>
            <span class="flex items-center gap-2 font-mono text-[11px]">
              <span>splits={item.immatureSplitsCount} · walDisk={item.ingestDiskQueueUsagePct}% · cacheMiss={item.footerFastFieldCacheMissPct}%</span>
              <span class="rounded-[2px] px-1.5 py-0.5 font-semibold {toneBadge(item.posture, 'tantivy-split-merge-wal-grace-healthy', 'split-maturation-or-cache-miss-watch')}">{item.posture}</span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{/if}
