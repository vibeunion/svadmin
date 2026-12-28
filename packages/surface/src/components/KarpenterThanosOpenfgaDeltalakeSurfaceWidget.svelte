<script lang="ts">
  import type { SurfaceWidgetRendererProps } from '../render-catalog.js';
  import {
    computeDeltalakeLiquidClusteringVacuumSummary,
    computeKarpenterNodepoolDisruptionBudgetSummary,
    computeOpenfgaZanzibarTupleCheckLatencySummary,
    computeThanosCompactorBlockDownsampleSummary,
    type DeltalakeLiquidClusteringVacuumCardWidgetProps,
    type KarpenterNodepoolDisruptionBudgetCardWidgetProps,
    type OpenfgaZanzibarTupleCheckLatencyCardWidgetProps,
    type ThanosCompactorBlockDownsampleCardWidgetProps,
  } from '../karpenter-thanos-openfga-deltalake-definitions.js';

  let {
    widgetId = '',
    widgetType = '',
    props,
    onSubmitValues,
  }: SurfaceWidgetRendererProps = $props();

  let selectedNodepoolId = $state('');
  let nodepoolFilter = $state<'all' | 'disruption-risk' | 'balanced'>('all');
  let selectedBucketId = $state('');
  let bucketFilter = $state<'all' | 'backlog-risk' | 'healthy'>('all');
  let selectedStoreId = $state('');
  let storeFilter = $state<'all' | 'fanout-risk' | 'fresh'>('all');
  let selectedTableId = $state('');
  let tableFilter = $state<'all' | 'vacuum-risk' | 'clustered'>('all');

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
    typeof props['title'] === 'string' ? props['title'] : '',
  );
</script>

{#if widgetType === 'karpenter-nodepool-disruption-budget-card'}
  {@const p = props as unknown as KarpenterNodepoolDisruptionBudgetCardWidgetProps}
  {@const nodepools = Array.isArray(p.nodepools) ? p.nodepools : []}
  {@const sum = computeKarpenterNodepoolDisruptionBudgetSummary(nodepools)}
  {@const visible =
    nodepoolFilter === 'all'
      ? nodepools
      : nodepoolFilter === 'disruption-risk'
        ? nodepools.filter(
            (np) =>
              np.posture === 'pdb-deadlock-or-spot-capacity-starvation-risk' ||
              np.underutilizedNodesPct >= 55 ||
              np.pdbBlockedEvictionsCount >= 10 ||
              np.spotInterruptionFallbackQueue >= 8,
          )
        : nodepools.filter((np) => np.posture === 'consolidation-pdb-spot-fallback-balanced')}
  <section
    data-surface-widget="karpenter-nodepool-disruption-budget-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-xs text-muted-foreground">
        disruptionRisk {sum.disruptionOrStarvationRiskCount}/{sum.nodepoolCount} · maxUnderutil {sum.maxUnderutilizedNodesPct}% · pdbBlocked {sum.totalPdbBlockedEvictions}
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-1.5" role="tablist">
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'disruption-risk', 'balanced'] as const as tab (tab)}
          <button
            type="button"
            role="tab"
            aria-selected={nodepoolFilter === tab}
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase {nodepoolFilter === tab ? 'border-primary bg-primary/12 text-primary' : 'border-border bg-muted/40 text-muted-foreground'}"
            onclick={() => {
              nodepoolFilter = tab;
            }}
          >
            {tab}
          </button>
        {/each}
      </div>
      {#if p.actionLabel}
        <button
          type="button"
          class="h-6 cursor-pointer rounded-[2px] border border-primary/40 bg-primary/10 px-2.5 font-mono text-[11px] font-medium text-primary hover:bg-primary/20"
          onclick={() => emitParam(p.actionParam ?? p.param, selectedNodepoolId || 'reconcile-karpenter-nodepools')}
        >
          {p.actionLabel}
        </button>
      {/if}
    </div>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visible as np (np.id)}
        <li class="flex flex-wrap items-center justify-between gap-2 rounded-[2px] border border-border bg-muted/25 px-2.5 py-1.5 text-xs">
          <button
            type="button"
            class="cursor-pointer border-0 bg-transparent p-0 text-start font-mono text-xs font-medium text-foreground hover:text-primary"
            onclick={() => {
              selectedNodepoolId = np.id;
              emitParam(p.param, np.id);
            }}
          >
            {np.clusterNodepoolInstanceFamily}
          </button>
          <div class="flex items-center gap-2 font-mono text-[11px]">
            <span class="text-muted-foreground">
              underutil {np.underutilizedNodesPct}% · pdbBlock {np.pdbBlockedEvictionsCount} · spotQueue {np.spotInterruptionFallbackQueue}
            </span>
            <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {toneBadge(np.posture, 'consolidation-pdb-spot-fallback-balanced', 'underutilized-backlog-or-spot-rebalance-watch')}">
              {np.posture}
            </span>
          </div>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'thanos-compactor-block-downsample-card'}
  {@const p = props as unknown as ThanosCompactorBlockDownsampleCardWidgetProps}
  {@const buckets = Array.isArray(p.buckets) ? p.buckets : []}
  {@const sum = computeThanosCompactorBlockDownsampleSummary(buckets)}
  {@const visible =
    bucketFilter === 'all'
      ? buckets
      : bucketFilter === 'backlog-risk'
        ? buckets.filter(
            (bk) =>
              bk.posture === 'compactor-halted-or-unbounded-block-risk' ||
              bk.overlappingHaltedBlocksCount > 0 ||
              bk.pendingRawBlocksCount >= 400 ||
              bk.downsampleLagHours >= 48,
          )
        : buckets.filter((bk) => bk.posture === 'tiered-downsampling-vertical-dedup-healthy')}
  <section
    data-surface-widget="thanos-compactor-block-downsample-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-xs text-muted-foreground">
        compactorRisk {sum.haltedOrBacklogRiskCount}/{sum.bucketCount} · maxRawBlocks {sum.maxPendingRawBlocksCount} · lag {sum.maxDownsampleLagHours}h
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-1.5" role="tablist">
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'backlog-risk', 'healthy'] as const as tab (tab)}
          <button
            type="button"
            role="tab"
            aria-selected={bucketFilter === tab}
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase {bucketFilter === tab ? 'border-primary bg-primary/12 text-primary' : 'border-border bg-muted/40 text-muted-foreground'}"
            onclick={() => {
              bucketFilter = tab;
            }}
          >
            {tab}
          </button>
        {/each}
      </div>
      {#if p.actionLabel}
        <button
          type="button"
          class="h-6 cursor-pointer rounded-[2px] border border-primary/40 bg-primary/10 px-2.5 font-mono text-[11px] font-medium text-primary hover:bg-primary/20"
          onclick={() => emitParam(p.actionParam ?? p.param, selectedBucketId || 'trigger-thanos-vertical-compaction')}
        >
          {p.actionLabel}
        </button>
      {/if}
    </div>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visible as bk (bk.id)}
        <li class="flex flex-wrap items-center justify-between gap-2 rounded-[2px] border border-border bg-muted/25 px-2.5 py-1.5 text-xs">
          <button
            type="button"
            class="cursor-pointer border-0 bg-transparent p-0 text-start font-mono text-xs font-medium text-foreground hover:text-primary"
            onclick={() => {
              selectedBucketId = bk.id;
              emitParam(p.param, bk.id);
            }}
          >
            {bk.bucketTenantCompactorShard}
          </button>
          <div class="flex items-center gap-2 font-mono text-[11px]">
            <span class="text-muted-foreground">
              rawBlocks {bk.pendingRawBlocksCount} · lag {bk.downsampleLagHours}h · overlapHalt {bk.overlappingHaltedBlocksCount}
            </span>
            <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {toneBadge(bk.posture, 'tiered-downsampling-vertical-dedup-healthy', 'raw-block-backlog-or-overlap-watch')}">
              {bk.posture}
            </span>
          </div>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'openfga-zanzibar-tuple-check-latency-card'}
  {@const p = props as unknown as OpenfgaZanzibarTupleCheckLatencyCardWidgetProps}
  {@const stores = Array.isArray(p.stores) ? p.stores : []}
  {@const sum = computeOpenfgaZanzibarTupleCheckLatencySummary(stores)}
  {@const visible =
    storeFilter === 'all'
      ? stores
      : storeFilter === 'fanout-risk'
        ? stores.filter(
            (st) =>
              st.posture === 'graph-fanout-timeout-or-stale-tuple-risk' ||
              st.checkLatencyP99Ms >= 250 ||
              st.maxGraphResolutionHops >= 25 ||
              st.changelogDispatchLagSec >= 60,
          )
        : stores.filter((st) => st.posture === 'bounded-graph-submillisecond-cache-fresh')}
  <section
    data-surface-widget="openfga-zanzibar-tuple-check-latency-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-xs text-muted-foreground">
        fanoutRisk {sum.fanoutOrStaleRiskCount}/{sum.storeCount} · checkP99 {sum.maxCheckLatencyP99Ms}ms · maxHops {sum.peakGraphResolutionHops}
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-1.5" role="tablist">
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'fanout-risk', 'fresh'] as const as tab (tab)}
          <button
            type="button"
            role="tab"
            aria-selected={storeFilter === tab}
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase {storeFilter === tab ? 'border-primary bg-primary/12 text-primary' : 'border-border bg-muted/40 text-muted-foreground'}"
            onclick={() => {
              storeFilter = tab;
            }}
          >
            {tab}
          </button>
        {/each}
      </div>
      {#if p.actionLabel}
        <button
          type="button"
          class="h-6 cursor-pointer rounded-[2px] border border-primary/40 bg-primary/10 px-2.5 font-mono text-[11px] font-medium text-primary hover:bg-primary/20"
          onclick={() => emitParam(p.actionParam ?? p.param, selectedStoreId || 'clamp-openfga-graph-depth')}
        >
          {p.actionLabel}
        </button>
      {/if}
    </div>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visible as st (st.id)}
        <li class="flex flex-wrap items-center justify-between gap-2 rounded-[2px] border border-border bg-muted/25 px-2.5 py-1.5 text-xs">
          <button
            type="button"
            class="cursor-pointer border-0 bg-transparent p-0 text-start font-mono text-xs font-medium text-foreground hover:text-primary"
            onclick={() => {
              selectedStoreId = st.id;
              emitParam(p.param, st.id);
            }}
          >
            {st.storeAuthorizationModelRelation}
          </button>
          <div class="flex items-center gap-2 font-mono text-[11px]">
            <span class="text-muted-foreground">
              checkP99 {st.checkLatencyP99Ms}ms · hops {st.maxGraphResolutionHops} · cacheLag {st.changelogDispatchLagSec}s
            </span>
            <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {toneBadge(st.posture, 'bounded-graph-submillisecond-cache-fresh', 'deep-hierarchy-or-cache-miss-watch')}">
              {st.posture}
            </span>
          </div>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'deltalake-liquid-clustering-vacuum-card'}
  {@const p = props as unknown as DeltalakeLiquidClusteringVacuumCardWidgetProps}
  {@const tables = Array.isArray(p.tables) ? p.tables : []}
  {@const sum = computeDeltalakeLiquidClusteringVacuumSummary(tables)}
  {@const visible =
    tableFilter === 'all'
      ? tables
      : tableFilter === 'vacuum-risk'
        ? tables.filter(
            (tb) =>
              tb.posture === 'small-file-explosion-or-short-vacuum-risk' ||
              tb.unclusteredDataPct >= 45 ||
              tb.deletionVectorBloatPct >= 30 ||
              tb.tombstoneVacuumAgeHours < 168,
          )
        : tables.filter((tb) => tb.posture === 'hilbert-z-clustered-dv-compacted-clean')}
  <section
    data-surface-widget="deltalake-liquid-clustering-vacuum-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-xs text-muted-foreground">
        vacuumRisk {sum.clusteringOrVacuumRiskCount}/{sum.tableCount} · maxUnclustered {sum.maxUnclusteredDataPct}% · maxDv {sum.maxDeletionVectorBloatPct}%
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-1.5" role="tablist">
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'vacuum-risk', 'clustered'] as const as tab (tab)}
          <button
            type="button"
            role="tab"
            aria-selected={tableFilter === tab}
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase {tableFilter === tab ? 'border-primary bg-primary/12 text-primary' : 'border-border bg-muted/40 text-muted-foreground'}"
            onclick={() => {
              tableFilter = tab;
            }}
          >
            {tab}
          </button>
        {/each}
      </div>
      {#if p.actionLabel}
        <button
          type="button"
          class="h-6 cursor-pointer rounded-[2px] border border-primary/40 bg-primary/10 px-2.5 font-mono text-[11px] font-medium text-primary hover:bg-primary/20"
          onclick={() => emitParam(p.actionParam ?? p.param, selectedTableId || 'optimize-deltalake-liquid-cluster')}
        >
          {p.actionLabel}
        </button>
      {/if}
    </div>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visible as tb (tb.id)}
        <li class="flex flex-wrap items-center justify-between gap-2 rounded-[2px] border border-border bg-muted/25 px-2.5 py-1.5 text-xs">
          <button
            type="button"
            class="cursor-pointer border-0 bg-transparent p-0 text-start font-mono text-xs font-medium text-foreground hover:text-primary"
            onclick={() => {
              selectedTableId = tb.id;
              emitParam(p.param, tb.id);
            }}
          >
            {tb.catalogSchemaDeltaTable}
          </button>
          <div class="flex items-center gap-2 font-mono text-[11px]">
            <span class="text-muted-foreground">
              unclustered {tb.unclusteredDataPct}% · dvBloat {tb.deletionVectorBloatPct}% · vacuum {tb.tombstoneVacuumAgeHours}h
            </span>
            <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {toneBadge(tb.posture, 'hilbert-z-clustered-dv-compacted-clean', 'unclustered-append-or-dv-growth-watch')}">
              {tb.posture}
            </span>
          </div>
        </li>
      {/each}
    </ul>
  </section>
{/if}
