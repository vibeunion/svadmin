<script lang="ts">
  import type { SurfaceWidgetRendererProps } from '../render-catalog.js';
  import {
    computeFluidTieredCacheFuseHealthSummary,
    computeFlussArrowTabletIsrTieringLagSummary,
    computeOpencostFocusIdleReconciliationSummary,
    computeVictorialogsStreamCardinalityBloomCacheSummary,
    type FluidTieredCacheFuseHealthCardWidgetProps,
    type FlussArrowTabletIsrTieringLagCardWidgetProps,
    type OpencostFocusIdleReconciliationCardWidgetProps,
    type VictorialogsStreamCardinalityBloomCacheCardWidgetProps,
  } from '../fluid-fluss-opencost-victorialogs-definitions.js';

  let {
    widgetId = '',
    widgetType = '',
    props,
    onSubmitValues,
  }: SurfaceWidgetRendererProps = $props();

  let selectedFluidId = $state('');
  let fluidFilter = $state<'all' | 'fuse-risk' | 'healthy'>('all');
  let selectedFlussId = $state('');
  let flussFilter = $state<'all' | 'isr-risk' | 'healthy'>('all');
  let selectedOpencostId = $state('');
  let opencostFilter = $state<'all' | 'skew-risk' | 'healthy'>('all');
  let selectedVictorialogsId = $state('');
  let victorialogsFilter = $state<'all' | 'stream-risk' | 'healthy'>('all');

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

{#if widgetType === 'fluid-tiered-cache-fuse-health-card'}
  {@const p = props as unknown as FluidTieredCacheFuseHealthCardWidgetProps}
  {@const datasets = Array.isArray(p.datasets) ? p.datasets : []}
  {@const summary = computeFluidTieredCacheFuseHealthSummary(datasets)}
  {@const visible = datasets.filter((it) =>
    fluidFilter === 'all'
      ? true
      : fluidFilter === 'fuse-risk'
        ? it.posture !== 'tieredstore-shm-safe-fuse-healthy'
        : it.posture === 'tieredstore-shm-safe-fuse-healthy',
  )}
  <section
    data-surface-widget="fluid-tiered-cache-fuse-health-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[4px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-[11px] text-muted-foreground">
        datasets={summary.datasetCount} · risk={summary.shmOomOrFuseErrorRiskCount} · maxShm={summary.maxMemQuotaRatioPct}% · fuseErrs={summary.totalFuseMountErrors}
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-1">
        {#each ['all', 'fuse-risk', 'healthy'] as const as mode (mode)}
          <button
            type="button"
            class="cursor-pointer rounded-[2px] border border-border px-2 py-0.5 text-[11px] {fluidFilter === mode ? 'bg-primary text-primary-foreground' : 'bg-muted/50 text-muted-foreground'}"
            onclick={() => (fluidFilter = mode)}
          >
            {mode}
          </button>
        {/each}
      </div>
      {#if p.actionParam}
        <button
          type="button"
          data-testid="fluid-tiered-cache-card-action-btn"
          class="cursor-pointer rounded-[2px] bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground"
          onclick={() => emitParam(p.actionParam, selectedFluidId || datasets[0]?.id || 'recover-fluid-fuse-mount')}
        >
          {p.actionLabel ?? 'Recover FUSE Mount'}
        </button>
      {/if}
    </div>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visible as item (item.id)}
        <li>
          <button
            type="button"
            class="flex w-full cursor-pointer flex-wrap items-center justify-between gap-2 rounded-[2px] border border-border bg-muted/25 px-2.5 py-1.5 text-start text-xs hover:bg-muted/60"
            onclick={() => {
              selectedFluidId = item.id;
              emitParam(p.param, item.id);
            }}
          >
            <span class="font-mono font-medium text-foreground">{item.datasetRuntimeNamespace}</span>
            <span class="flex items-center gap-2 font-mono text-[11px]">
              <span class="text-muted-foreground">shm={item.memQuotaRatioPct}% · hit={item.cacheHitRatioPct}% · fuseErr={item.fuseMountErrorCount}</span>
              <span class="rounded-[2px] px-1.5 py-0.5 font-semibold {toneBadge(item.posture, 'tieredstore-shm-safe-fuse-healthy', 'watermark-eviction-or-cache-miss-watch')}">{item.posture}</span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'fluss-arrow-tablet-isr-tiering-lag-card'}
  {@const p = props as unknown as FlussArrowTabletIsrTieringLagCardWidgetProps}
  {@const tablets = Array.isArray(p.tablets) ? p.tablets : []}
  {@const summary = computeFlussArrowTabletIsrTieringLagSummary(tablets)}
  {@const visible = tablets.filter((it) =>
    flussFilter === 'all'
      ? true
      : flussFilter === 'isr-risk'
        ? it.posture !== 'arrow-isr-quorum-lakehouse-tiering-healthy'
        : it.posture === 'arrow-isr-quorum-lakehouse-tiering-healthy',
  )}
  <section
    data-surface-widget="fluss-arrow-tablet-isr-tiering-lag-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[4px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-[11px] text-muted-foreground">
        groups={summary.tabletGroupCount} · risk={summary.underMinIsrOrTierStallRiskCount} · underISR={summary.totalUnderMinIsrTablets} · maxLakeLag={summary.maxLakehouseFreshnessLagSec}s
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-1">
        {#each ['all', 'isr-risk', 'healthy'] as const as mode (mode)}
          <button
            type="button"
            class="cursor-pointer rounded-[2px] border border-border px-2 py-0.5 text-[11px] {flussFilter === mode ? 'bg-primary text-primary-foreground' : 'bg-muted/50 text-muted-foreground'}"
            onclick={() => (flussFilter = mode)}
          >
            {mode}
          </button>
        {/each}
      </div>
      {#if p.actionParam}
        <button
          type="button"
          data-testid="fluss-arrow-tablet-card-action-btn"
          class="cursor-pointer rounded-[2px] bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground"
          onclick={() => emitParam(p.actionParam, selectedFlussId || tablets[0]?.id || 'rebalance-fluss-tablet-isr')}
        >
          {p.actionLabel ?? 'Rebalance Fluss ISR'}
        </button>
      {/if}
    </div>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visible as item (item.id)}
        <li>
          <button
            type="button"
            class="flex w-full cursor-pointer flex-wrap items-center justify-between gap-2 rounded-[2px] border border-border bg-muted/25 px-2.5 py-1.5 text-start text-xs hover:bg-muted/60"
            onclick={() => {
              selectedFlussId = item.id;
              emitParam(p.param, item.id);
            }}
          >
            <span class="font-mono font-medium text-foreground">{item.tableBucketTabletServer}</span>
            <span class="flex items-center gap-2 font-mono text-[11px]">
              <span class="text-muted-foreground">underISR={item.underMinIsrTablets} · tierLag={item.remoteTieringLagSec}s · lakeLag={item.lakehouseFreshnessLagSec}s</span>
              <span class="rounded-[2px] px-1.5 py-0.5 font-semibold {toneBadge(item.posture, 'arrow-isr-quorum-lakehouse-tiering-healthy', 'remote-log-tiering-or-freshness-watch')}">{item.posture}</span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'opencost-focus-idle-reconciliation-card'}
  {@const p = props as unknown as OpencostFocusIdleReconciliationCardWidgetProps}
  {@const allocations = Array.isArray(p.allocations) ? p.allocations : []}
  {@const summary = computeOpencostFocusIdleReconciliationSummary(allocations)}
  {@const visible = allocations.filter((it) =>
    opencostFilter === 'all'
      ? true
      : opencostFilter === 'skew-risk'
        ? it.posture !== '1m-node-idle-focus-reconciled-healthy'
        : it.posture === '1m-node-idle-focus-reconciled-healthy',
  )}
  <section
    data-surface-widget="opencost-focus-idle-reconciliation-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[4px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-[11px] text-muted-foreground">
        pools={summary.allocationCount} · risk={summary.skewOrGpuIdleBleedRiskCount} · maxSkew={summary.maxAbsShortPodSkewPct}% · maxFocusDrift={summary.maxFocusInvoiceDriftPct}%
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-1">
        {#each ['all', 'skew-risk', 'healthy'] as const as mode (mode)}
          <button
            type="button"
            class="cursor-pointer rounded-[2px] border border-border px-2 py-0.5 text-[11px] {opencostFilter === mode ? 'bg-primary text-primary-foreground' : 'bg-muted/50 text-muted-foreground'}"
            onclick={() => (opencostFilter = mode)}
          >
            {mode}
          </button>
        {/each}
      </div>
      {#if p.actionParam}
        <button
          type="button"
          data-testid="opencost-focus-idle-card-action-btn"
          class="cursor-pointer rounded-[2px] bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground"
          onclick={() => emitParam(p.actionParam, selectedOpencostId || allocations[0]?.id || 'reconcile-focus-idle-by-node')}
        >
          {p.actionLabel ?? 'Reconcile Node Idle'}
        </button>
      {/if}
    </div>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visible as item (item.id)}
        <li>
          <button
            type="button"
            class="flex w-full cursor-pointer flex-wrap items-center justify-between gap-2 rounded-[2px] border border-border bg-muted/25 px-2.5 py-1.5 text-start text-xs hover:bg-muted/60"
            onclick={() => {
              selectedOpencostId = item.id;
              emitParam(p.param, item.id);
            }}
          >
            <span class="font-mono font-medium text-foreground">{item.clusterNamespaceNodePool}</span>
            <span class="flex items-center gap-2 font-mono text-[11px]">
              <span class="text-muted-foreground">skew={item.shortPodSkewPct}% · gpuBleed={item.unisolatedGpuIdleBleedPct}% · focusDrift={item.focusInvoiceDriftPct}%</span>
              <span class="rounded-[2px] px-1.5 py-0.5 font-semibold {toneBadge(item.posture, '1m-node-idle-focus-reconciled-healthy', '5m-scrape-variance-or-cur-lag-watch')}">{item.posture}</span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'victorialogs-stream-cardinality-bloom-cache-card'}
  {@const p = props as unknown as VictorialogsStreamCardinalityBloomCacheCardWidgetProps}
  {@const streams = Array.isArray(p.streams) ? p.streams : []}
  {@const summary = computeVictorialogsStreamCardinalityBloomCacheSummary(streams)}
  {@const visible = streams.filter((it) =>
    victorialogsFilter === 'all'
      ? true
      : victorialogsFilter === 'stream-risk'
        ? it.posture !== 'low-cardinality-stream-bloom-cache-healthy'
        : it.posture === 'low-cardinality-stream-bloom-cache-healthy',
  )}
  <section
    data-surface-widget="victorialogs-stream-cardinality-bloom-cache-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[4px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-[11px] text-muted-foreground">
        tenants={summary.tenantStreamCount} · risk={summary.cardinalityExplosionOrDiskRiskCount} · maxStreams={summary.maxActiveStreamsPerTenant} · maxDisk={summary.maxRetentionDiskUsagePct}%
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-1">
        {#each ['all', 'stream-risk', 'healthy'] as const as mode (mode)}
          <button
            type="button"
            class="cursor-pointer rounded-[2px] border border-border px-2 py-0.5 text-[11px] {victorialogsFilter === mode ? 'bg-primary text-primary-foreground' : 'bg-muted/50 text-muted-foreground'}"
            onclick={() => (victorialogsFilter = mode)}
          >
            {mode}
          </button>
        {/each}
      </div>
      {#if p.actionParam}
        <button
          type="button"
          data-testid="victorialogs-stream-card-action-btn"
          class="cursor-pointer rounded-[2px] bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground"
          onclick={() => emitParam(p.actionParam, selectedVictorialogsId || streams[0]?.id || 'prune-high-cardinality-stream-fields')}
        >
          {p.actionLabel ?? 'Prune Stream Fields'}
        </button>
      {/if}
    </div>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visible as item (item.id)}
        <li>
          <button
            type="button"
            class="flex w-full cursor-pointer flex-wrap items-center justify-between gap-2 rounded-[2px] border border-border bg-muted/25 px-2.5 py-1.5 text-start text-xs hover:bg-muted/60"
            onclick={() => {
              selectedVictorialogsId = item.id;
              emitParam(p.param, item.id);
            }}
          >
            <span class="font-mono font-medium text-foreground">{item.tenantProjectPartition}</span>
            <span class="flex items-center gap-2 font-mono text-[11px]">
              <span class="text-muted-foreground">streams={item.activeStreamsPerTenant} · bloomMiss={item.bloomFilterMissPct}% · disk={item.retentionDiskUsagePct}%</span>
              <span class="rounded-[2px] px-1.5 py-0.5 font-semibold {toneBadge(item.posture, 'low-cardinality-stream-bloom-cache-healthy', 'bloom-miss-or-stream-growth-watch')}">{item.posture}</span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{/if}
