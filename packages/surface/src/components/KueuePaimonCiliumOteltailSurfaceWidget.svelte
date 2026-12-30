<script lang="ts">
  import type { SurfaceWidgetRendererProps } from '../render-catalog.js';
  import {
    computeCiliumWireguardStrictmodeDnsProxySummary,
    computeKueueMultikueueTasDispatcherLagSummary,
    computeOtelTailSamplingTraceidRoutingSummary,
    computePaimonDeletionVectorLookupCacheSummary,
    type CiliumWireguardStrictmodeDnsProxyCardWidgetProps,
    type KueueMultikueueTasDispatcherLagCardWidgetProps,
    type OtelTailSamplingTraceidRoutingCardWidgetProps,
    type PaimonDeletionVectorLookupCacheCardWidgetProps,
  } from '../kueue-paimon-cilium-oteltail-definitions.js';

  let {
    widgetId = '',
    widgetType = '',
    props,
    onSubmitValues,
  }: SurfaceWidgetRendererProps = $props();

  let selectedKueueId = $state('');
  let kueueFilter = $state<'all' | 'tas-risk' | 'healthy'>('all');
  let selectedPaimonId = $state('');
  let paimonFilter = $state<'all' | 'lsm-risk' | 'healthy'>('all');
  let selectedCiliumId = $state('');
  let ciliumFilter = $state<'all' | 'wg-risk' | 'strict'>('all');
  let selectedOtelId = $state('');
  let otelFilter = $state<'all' | 'tail-risk' | 'routed'>('all');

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

{#if widgetType === 'kueue-multikueue-tas-dispatcher-lag-card'}
  {@const p = props as unknown as KueueMultikueueTasDispatcherLagCardWidgetProps}
  {@const clusters = Array.isArray(p.clusters) ? p.clusters : []}
  {@const summary = computeKueueMultikueueTasDispatcherLagSummary(clusters)}
  {@const visible = clusters.filter((it) =>
    kueueFilter === 'all'
      ? true
      : kueueFilter === 'tas-risk'
        ? it.posture !== 'multikueue-incremental-tas-hotswap-healthy'
        : it.posture === 'multikueue-incremental-tas-hotswap-healthy',
  )}
  <section
    data-surface-widget="kueue-multikueue-tas-dispatcher-lag-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[4px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-[11px] text-muted-foreground">
        clusters={summary.clusterCount} · risk={summary.workerDisconnectOrTasDeadlockRiskCount} · maxLag={summary.maxDispatchSyncLagMs}ms
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-1">
        {#each ['all', 'tas-risk', 'healthy'] as const as mode (mode)}
          <button
            type="button"
            class="cursor-pointer rounded-[2px] border border-border px-2 py-0.5 text-[11px] {kueueFilter === mode ? 'bg-primary text-primary-foreground' : 'bg-muted/50 text-muted-foreground'}"
            onclick={() => (kueueFilter = mode)}
          >
            {mode}
          </button>
        {/each}
      </div>
      {#if p.actionParam}
        <button
          type="button"
          data-testid="kueue-multikueue-card-action-btn"
          class="cursor-pointer rounded-[2px] bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground"
          onclick={() => emitParam(p.actionParam, selectedKueueId || clusters[0]?.id || 'rebalance-multikueue')}
        >
          {p.actionLabel ?? 'Rebalance MultiKueue'}
        </button>
      {/if}
    </div>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visible as item (item.id)}
        <li>
          <button
            type="button"
            data-cluster-id={item.id}
            class="flex w-full cursor-pointer flex-wrap items-center justify-between gap-2 rounded-[2px] border px-2.5 py-1.5 text-start text-xs transition-colors {selectedKueueId === item.id ? 'border-ring bg-accent/40' : 'border-border bg-muted/25 hover:bg-muted/55'}"
            onclick={() => {
              selectedKueueId = item.id;
              emitParam(p.param, item.id);
            }}
          >
            <span class="font-mono font-medium text-foreground">{item.managerQueueWorkerCluster}</span>
            <span class="flex items-center gap-2 font-mono text-[11px] text-muted-foreground">
              <span>lag={item.dispatchSyncLagMs}ms</span>
              <span>quota={item.quotaOversubscriptionRatioPct}%</span>
              <span>tasSwap={item.tasPendingReplacementPods}</span>
              <span class="rounded-[2px] px-1.5 py-0.5 font-semibold {toneBadge(item.posture, 'multikueue-incremental-tas-hotswap-healthy', 'dispatch-step-delay-or-quota-skew-watch')}">{item.posture}</span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'paimon-deletion-vector-lookup-cache-card'}
  {@const p = props as unknown as PaimonDeletionVectorLookupCacheCardWidgetProps}
  {@const buckets = Array.isArray(p.buckets) ? p.buckets : []}
  {@const summary = computePaimonDeletionVectorLookupCacheSummary(buckets)}
  {@const visible = buckets.filter((it) =>
    paimonFilter === 'all'
      ? true
      : paimonFilter === 'lsm-risk'
        ? it.posture !== 'dv-mow-bounded-lsm-lookup-cache-healthy'
        : it.posture === 'dv-mow-bounded-lsm-lookup-cache-healthy',
  )}
  <section
    data-surface-widget="paimon-deletion-vector-lookup-cache-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[4px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-[11px] text-muted-foreground">
        buckets={summary.bucketCount} · risk={summary.stopTriggerOrDiskExhaustionRiskCount} · maxRuns={summary.maxActiveSortedRunCount}
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-1">
        {#each ['all', 'lsm-risk', 'healthy'] as const as mode (mode)}
          <button
            type="button"
            class="cursor-pointer rounded-[2px] border border-border px-2 py-0.5 text-[11px] {paimonFilter === mode ? 'bg-primary text-primary-foreground' : 'bg-muted/50 text-muted-foreground'}"
            onclick={() => (paimonFilter = mode)}
          >
            {mode}
          </button>
        {/each}
      </div>
      {#if p.actionParam}
        <button
          type="button"
          data-testid="paimon-dv-card-action-btn"
          class="cursor-pointer rounded-[2px] bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground"
          onclick={() => emitParam(p.actionParam, selectedPaimonId || buckets[0]?.id || 'compact-paimon-dv')}
        >
          {p.actionLabel ?? 'Compact Sorted Runs'}
        </button>
      {/if}
    </div>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visible as item (item.id)}
        <li>
          <button
            type="button"
            data-bucket-id={item.id}
            class="flex w-full cursor-pointer flex-wrap items-center justify-between gap-2 rounded-[2px] border px-2.5 py-1.5 text-start text-xs transition-colors {selectedPaimonId === item.id ? 'border-ring bg-accent/40' : 'border-border bg-muted/25 hover:bg-muted/55'}"
            onclick={() => {
              selectedPaimonId = item.id;
              emitParam(p.param, item.id);
            }}
          >
            <span class="font-mono font-medium text-foreground">{item.catalogDatabaseBucketTable}</span>
            <span class="flex items-center gap-2 font-mono text-[11px] text-muted-foreground">
              <span>runs={item.activeSortedRunCount}</span>
              <span>dv={item.dvBitmapCardinalityRatioPct}%</span>
              <span>disk={item.lookupLocalDiskUsagePct}%</span>
              <span class="rounded-[2px] px-1.5 py-0.5 font-semibold {toneBadge(item.posture, 'dv-mow-bounded-lsm-lookup-cache-healthy', 'sorted-run-climb-or-lookup-disk-spill-watch')}">{item.posture}</span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'cilium-wireguard-strictmode-dns-proxy-card'}
  {@const p = props as unknown as CiliumWireguardStrictmodeDnsProxyCardWidgetProps}
  {@const segments = Array.isArray(p.segments) ? p.segments : []}
  {@const summary = computeCiliumWireguardStrictmodeDnsProxySummary(segments)}
  {@const visible = segments.filter((it) =>
    ciliumFilter === 'all'
      ? true
      : ciliumFilter === 'wg-risk'
        ? it.posture !== 'wireguard-strict-bidirectional-dns-fast-healthy'
        : it.posture === 'wireguard-strict-bidirectional-dns-fast-healthy',
  )}
  <section
    data-surface-widget="cilium-wireguard-strictmode-dns-proxy-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[4px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-[11px] text-muted-foreground">
        segments={summary.segmentCount} · risk={summary.unencryptedOrDnsTimeoutRiskCount} · dnsP99={summary.maxDnsProxyP99LatencyMs}ms
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-1">
        {#each ['all', 'wg-risk', 'strict'] as const as mode (mode)}
          <button
            type="button"
            class="cursor-pointer rounded-[2px] border border-border px-2 py-0.5 text-[11px] {ciliumFilter === mode ? 'bg-primary text-primary-foreground' : 'bg-muted/50 text-muted-foreground'}"
            onclick={() => (ciliumFilter = mode)}
          >
            {mode}
          </button>
        {/each}
      </div>
      {#if p.actionParam}
        <button
          type="button"
          data-testid="cilium-wireguard-card-action-btn"
          class="cursor-pointer rounded-[2px] bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground"
          onclick={() => emitParam(p.actionParam, selectedCiliumId || segments[0]?.id || 'enforce-wg-strict')}
        >
          {p.actionLabel ?? 'Enforce WG strictMode'}
        </button>
      {/if}
    </div>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visible as item (item.id)}
        <li>
          <button
            type="button"
            data-segment-id={item.id}
            class="flex w-full cursor-pointer flex-wrap items-center justify-between gap-2 rounded-[2px] border px-2.5 py-1.5 text-start text-xs transition-colors {selectedCiliumId === item.id ? 'border-ring bg-accent/40' : 'border-border bg-muted/25 hover:bg-muted/55'}"
            onclick={() => {
              selectedCiliumId = item.id;
              emitParam(p.param, item.id);
            }}
          >
            <span class="font-mono font-medium text-foreground">{item.nodeTunnelPeerSegment}</span>
            <span class="flex items-center gap-2 font-mono text-[11px] text-muted-foreground">
              <span>drops={item.unencryptedStrictDropCount}</span>
              <span>dnsP99={item.dnsProxyP99LatencyMs}ms</span>
              <span>fqdn={item.fqdnZombieCacheUtilizationPct}%</span>
              <span class="rounded-[2px] px-1.5 py-0.5 font-semibold {toneBadge(item.posture, 'wireguard-strict-bidirectional-dns-fast-healthy', 'egress-only-strict-or-dns-proxy-delay-watch')}">{item.posture}</span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'otel-tail-sampling-traceid-routing-card'}
  {@const p = props as unknown as OtelTailSamplingTraceidRoutingCardWidgetProps}
  {@const pipelines = Array.isArray(p.pipelines) ? p.pipelines : []}
  {@const summary = computeOtelTailSamplingTraceidRoutingSummary(pipelines)}
  {@const visible = pipelines.filter((it) =>
    otelFilter === 'all'
      ? true
      : otelFilter === 'tail-risk'
        ? it.posture !== 'traceid-routed-bounded-buffer-memory-healthy'
        : it.posture === 'traceid-routed-bounded-buffer-memory-healthy',
  )}
  <section
    data-surface-widget="otel-tail-sampling-traceid-routing-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[4px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-[11px] text-muted-foreground">
        pipelines={summary.pipelineCount} · risk={summary.splitBrainOrOomRefusalRiskCount} · buf={summary.maxActiveTraceBufferOccupancyPct}%
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-1">
        {#each ['all', 'tail-risk', 'routed'] as const as mode (mode)}
          <button
            type="button"
            class="cursor-pointer rounded-[2px] border border-border px-2 py-0.5 text-[11px] {otelFilter === mode ? 'bg-primary text-primary-foreground' : 'bg-muted/50 text-muted-foreground'}"
            onclick={() => (otelFilter = mode)}
          >
            {mode}
          </button>
        {/each}
      </div>
      {#if p.actionParam}
        <button
          type="button"
          data-testid="otel-tailsampling-card-action-btn"
          class="cursor-pointer rounded-[2px] bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground"
          onclick={() => emitParam(p.actionParam, selectedOtelId || pipelines[0]?.id || 'rebalance-traceid-ring')}
        >
          {p.actionLabel ?? 'Rebalance TraceID Ring'}
        </button>
      {/if}
    </div>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visible as item (item.id)}
        <li>
          <button
            type="button"
            data-pipeline-id={item.id}
            class="flex w-full cursor-pointer flex-wrap items-center justify-between gap-2 rounded-[2px] border px-2.5 py-1.5 text-start text-xs transition-colors {selectedOtelId === item.id ? 'border-ring bg-accent/40' : 'border-border bg-muted/25 hover:bg-muted/55'}"
            onclick={() => {
              selectedOtelId = item.id;
              emitParam(p.param, item.id);
            }}
          >
            <span class="font-mono font-medium text-foreground">{item.collectorTierPipelineGroup}</span>
            <span class="flex items-center gap-2 font-mono text-[11px] text-muted-foreground">
              <span>buf={item.activeTraceBufferOccupancyPct}%</span>
              <span>orphan={item.droppedOrOrphanSpanRatePct}%</span>
              <span>heap={item.memoryLimiterHeapUsagePct}%</span>
              <span class="rounded-[2px] px-1.5 py-0.5 font-semibold {toneBadge(item.posture, 'traceid-routed-bounded-buffer-memory-healthy', 'trace-cache-occupancy-or-soft-limit-watch')}">{item.posture}</span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{/if}
