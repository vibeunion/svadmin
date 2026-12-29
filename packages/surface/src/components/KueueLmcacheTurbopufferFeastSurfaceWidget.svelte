<script lang="ts">
  import type { SurfaceWidgetRendererProps } from '../render-catalog.js';
  import {
    computeFeastOnlineFeatureStoreFreshnessDriftSummary,
    computeKueueClusterqueueGpuCohortPreemptionSummary,
    computeLmcacheDisaggregatedKvOffloadTransferSummary,
    computeTurbopufferObjectStorageAnnCacheTemperatureSummary,
    type FeastOnlineFeatureStoreFreshnessDriftCardWidgetProps,
    type KueueClusterqueueGpuCohortPreemptionCardWidgetProps,
    type LmcacheDisaggregatedKvOffloadTransferCardWidgetProps,
    type TurbopufferObjectStorageAnnCacheTemperatureCardWidgetProps,
  } from '../kueue-lmcache-turbopuffer-feast-definitions.js';

  let {
    widgetId = '',
    widgetType = '',
    props,
    onSubmitValues,
  }: SurfaceWidgetRendererProps = $props();

  let selectedKueueId = $state('');
  let kueueFilter = $state<'all' | 'cohort-risk' | 'balanced'>('all');
  let selectedLmcId = $state('');
  let lmcFilter = $state<'all' | 'stall-risk' | 'warm'>('all');
  let selectedTpufId = $state('');
  let tpufFilter = $state<'all' | 'cold-risk' | 'hot'>('all');
  let selectedFeastId = $state('');
  let feastFilter = $state<'all' | 'drift-risk' | 'fresh'>('all');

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

{#if widgetType === 'kueue-clusterqueue-gpu-cohort-preemption-card'}
  {@const p = props as unknown as KueueClusterqueueGpuCohortPreemptionCardWidgetProps}
  {@const queues = Array.isArray(p.queues) ? p.queues : []}
  {@const summary = computeKueueClusterqueueGpuCohortPreemptionSummary(queues)}
  {@const visible = queues.filter((it) =>
    kueueFilter === 'all'
      ? true
      : kueueFilter === 'cohort-risk'
        ? it.posture !== 'tas-gang-scheduled-fairshare-balanced'
        : it.posture === 'tas-gang-scheduled-fairshare-balanced',
  )}
  <section
    data-surface-widget="kueue-clusterqueue-gpu-cohort-preemption-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[4px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-[11px] text-muted-foreground">
        queues={summary.queueCount} · risk={summary.starvationOrGangTimeoutRiskCount} · maxBorrow={summary.maxBorrowedQuotaUtilizationPct}%
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-1">
        {#each ['all', 'cohort-risk', 'balanced'] as const as mode (mode)}
          <button
            type="button"
            class="h-6 cursor-pointer rounded-[2px] border border-border px-2 text-[11px] {kueueFilter === mode ? 'bg-primary/15 text-primary' : 'bg-muted/45 text-muted-foreground'}"
            onclick={() => (kueueFilter = mode)}
          >
            {mode}
          </button>
        {/each}
      </div>
      {#if p.actionLabel}
        <button
          type="button"
          class="h-6 cursor-pointer rounded-[2px] border border-primary/40 bg-primary/12 px-2.5 text-[11px] font-medium text-primary hover:bg-primary/20"
          onclick={() => emitParam(p.actionParam ?? p.param, selectedKueueId || 'rebalance-kueue-cohort')}
        >
          {p.actionLabel}
        </button>
      {/if}
    </div>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visible as q (q.id)}
        <li class="flex flex-wrap items-center justify-between gap-2 rounded-[2px] border border-border bg-muted/25 px-2.5 py-1.5 text-xs">
          <button
            type="button"
            class="cursor-pointer border-0 bg-transparent p-0 text-start font-mono text-xs font-medium text-foreground hover:text-primary"
            onclick={() => {
              selectedKueueId = q.id;
              emitParam(p.param, q.id);
            }}
          >
            {q.cohortClusterQueueFlavor}
          </button>
          <div class="flex items-center gap-2 font-mono text-[11px]">
            <span class="text-muted-foreground">borrow {q.borrowedQuotaUtilizationPct}% · gangWait {q.pendingGangWaitSec}s · evict {q.preemptionEvictionsPerMin}/m</span>
            <span class="rounded-[2px] px-1.5 py-0.5 uppercase {toneBadge(q.posture, 'tas-gang-scheduled-fairshare-balanced', 'cohort-borrowing-stretch-or-gang-wait-watch')}">
              {q.posture}
            </span>
          </div>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'lmcache-disaggregated-kv-offload-transfer-card'}
  {@const p = props as unknown as LmcacheDisaggregatedKvOffloadTransferCardWidgetProps}
  {@const channels = Array.isArray(p.channels) ? p.channels : []}
  {@const summary = computeLmcacheDisaggregatedKvOffloadTransferSummary(channels)}
  {@const visible = channels.filter((it) =>
    lmcFilter === 'all'
      ? true
      : lmcFilter === 'stall-risk'
        ? it.posture !== 'rdma-kv-offload-saturated-prefix-hit-warm'
        : it.posture === 'rdma-kv-offload-saturated-prefix-hit-warm',
  )}
  <section
    data-surface-widget="lmcache-disaggregated-kv-offload-transfer-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[4px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-[11px] text-muted-foreground">
        channels={summary.channelCount} · risk={summary.decodeStallRiskCount} · minHit={summary.minRemoteKvPrefixHitPct}%
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-1">
        {#each ['all', 'stall-risk', 'warm'] as const as mode (mode)}
          <button
            type="button"
            class="h-6 cursor-pointer rounded-[2px] border border-border px-2 text-[11px] {lmcFilter === mode ? 'bg-primary/15 text-primary' : 'bg-muted/45 text-muted-foreground'}"
            onclick={() => (lmcFilter = mode)}
          >
            {mode}
          </button>
        {/each}
      </div>
      {#if p.actionLabel}
        <button
          type="button"
          class="h-6 cursor-pointer rounded-[2px] border border-primary/40 bg-primary/12 px-2.5 text-[11px] font-medium text-primary hover:bg-primary/20"
          onclick={() => emitParam(p.actionParam ?? p.param, selectedLmcId || 'reroute-rdma-kv-pool')}
        >
          {p.actionLabel}
        </button>
      {/if}
    </div>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visible as ch (ch.id)}
        <li class="flex flex-wrap items-center justify-between gap-2 rounded-[2px] border border-border bg-muted/25 px-2.5 py-1.5 text-xs">
          <button
            type="button"
            class="cursor-pointer border-0 bg-transparent p-0 text-start font-mono text-xs font-medium text-foreground hover:text-primary"
            onclick={() => {
              selectedLmcId = ch.id;
              emitParam(p.param, ch.id);
            }}
          >
            {ch.prefillDecodePoolChannel}
          </button>
          <div class="flex items-center gap-2 font-mono text-[11px]">
            <span class="text-muted-foreground">{ch.rdmaTransferBandwidthGbps}Gbps · hit {ch.remoteKvPrefixHitPct}% · stallP99 {ch.decodeTransferStallP99Ms}ms</span>
            <span class="rounded-[2px] px-1.5 py-0.5 uppercase {toneBadge(ch.posture, 'rdma-kv-offload-saturated-prefix-hit-warm', 'pcie-offload-backpressure-or-prefix-miss-watch')}">
              {ch.posture}
            </span>
          </div>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'turbopuffer-object-storage-ann-cache-temperature-card'}
  {@const p = props as unknown as TurbopufferObjectStorageAnnCacheTemperatureCardWidgetProps}
  {@const namespaces = Array.isArray(p.namespaces) ? p.namespaces : []}
  {@const summary = computeTurbopufferObjectStorageAnnCacheTemperatureSummary(namespaces)}
  {@const visible = namespaces.filter((it) =>
    tpufFilter === 'all'
      ? true
      : tpufFilter === 'cold-risk'
        ? it.posture !== 'nvme-centroid-cache-hot-low-tail-latency'
        : it.posture === 'nvme-centroid-cache-hot-low-tail-latency',
  )}
  <section
    data-surface-widget="turbopuffer-object-storage-ann-cache-temperature-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[4px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-[11px] text-muted-foreground">
        namespaces={summary.namespaceCount} · risk={summary.coldFetchOrWalRiskCount} · maxColdP99={summary.maxColdObjectQueryP99Ms}ms
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-1">
        {#each ['all', 'cold-risk', 'hot'] as const as mode (mode)}
          <button
            type="button"
            class="h-6 cursor-pointer rounded-[2px] border border-border px-2 text-[11px] {tpufFilter === mode ? 'bg-primary/15 text-primary' : 'bg-muted/45 text-muted-foreground'}"
            onclick={() => (tpufFilter = mode)}
          >
            {mode}
          </button>
        {/each}
      </div>
      {#if p.actionLabel}
        <button
          type="button"
          class="h-6 cursor-pointer rounded-[2px] border border-primary/40 bg-primary/12 px-2.5 text-[11px] font-medium text-primary hover:bg-primary/20"
          onclick={() => emitParam(p.actionParam ?? p.param, selectedTpufId || 'prewarm-turbopuffer-centroids')}
        >
          {p.actionLabel}
        </button>
      {/if}
    </div>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visible as ns (ns.id)}
        <li class="flex flex-wrap items-center justify-between gap-2 rounded-[2px] border border-border bg-muted/25 px-2.5 py-1.5 text-xs">
          <button
            type="button"
            class="cursor-pointer border-0 bg-transparent p-0 text-start font-mono text-xs font-medium text-foreground hover:text-primary"
            onclick={() => {
              selectedTpufId = ns.id;
              emitParam(p.param, ns.id);
            }}
          >
            {ns.namespaceRegionStorageBucket}
          </button>
          <div class="flex items-center gap-2 font-mono text-[11px]">
            <span class="text-muted-foreground">nvmeHit {ns.nvmeCentroidCacheHitPct}% · coldP99 {ns.coldObjectQueryP99Ms}ms · wal {ns.unindexedWalTailRows}</span>
            <span class="rounded-[2px] px-1.5 py-0.5 uppercase {toneBadge(ns.posture, 'nvme-centroid-cache-hot-low-tail-latency', 'warm-tier-eviction-or-wal-tail-scan-watch')}">
              {ns.posture}
            </span>
          </div>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'feast-online-feature-store-freshness-drift-card'}
  {@const p = props as unknown as FeastOnlineFeatureStoreFreshnessDriftCardWidgetProps}
  {@const featureViews = Array.isArray(p.featureViews) ? p.featureViews : []}
  {@const summary = computeFeastOnlineFeatureStoreFreshnessDriftSummary(featureViews)}
  {@const visible = featureViews.filter((it) =>
    feastFilter === 'all'
      ? true
      : feastFilter === 'drift-risk'
        ? it.posture !== 'online-store-fresh-psi-stable-low-p99'
        : it.posture === 'online-store-fresh-psi-stable-low-p99',
  )}
  <section
    data-surface-widget="feast-online-feature-store-freshness-drift-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[4px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-[11px] text-muted-foreground">
        views={summary.featureViewCount} · risk={summary.staleOrPsiSkewRiskCount} · maxPsi={summary.maxPopulationStabilityPsiScore}
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-1">
        {#each ['all', 'drift-risk', 'fresh'] as const as mode (mode)}
          <button
            type="button"
            class="h-6 cursor-pointer rounded-[2px] border border-border px-2 text-[11px] {feastFilter === mode ? 'bg-primary/15 text-primary' : 'bg-muted/45 text-muted-foreground'}"
            onclick={() => (feastFilter = mode)}
          >
            {mode}
          </button>
        {/each}
      </div>
      {#if p.actionLabel}
        <button
          type="button"
          class="h-6 cursor-pointer rounded-[2px] border border-primary/40 bg-primary/12 px-2.5 text-[11px] font-medium text-primary hover:bg-primary/20"
          onclick={() => emitParam(p.actionParam ?? p.param, selectedFeastId || 'materialize-feast-online')}
        >
          {p.actionLabel}
        </button>
      {/if}
    </div>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visible as fv (fv.id)}
        <li class="flex flex-wrap items-center justify-between gap-2 rounded-[2px] border border-border bg-muted/25 px-2.5 py-1.5 text-xs">
          <button
            type="button"
            class="cursor-pointer border-0 bg-transparent p-0 text-start font-mono text-xs font-medium text-foreground hover:text-primary"
            onclick={() => {
              selectedFeastId = fv.id;
              emitParam(p.param, fv.id);
            }}
          >
            {fv.projectFeatureViewOnlineStore}
          </button>
          <div class="flex items-center gap-2 font-mono text-[11px]">
            <span class="text-muted-foreground">lag {fv.materializationFreshnessLagSec}s · psi {fv.populationStabilityPsiScore} · p99 {fv.entityReadP99Ms}ms</span>
            <span class="rounded-[2px] px-1.5 py-0.5 uppercase {toneBadge(fv.posture, 'online-store-fresh-psi-stable-low-p99', 'materialization-lag-or-moderate-psi-drift-watch')}">
              {fv.posture}
            </span>
          </div>
        </li>
      {/each}
    </ul>
  </section>
{/if}
