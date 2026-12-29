<script lang="ts">
  import type { SurfaceWidgetRendererProps } from '../render-catalog.js';
  import {
    computeQdrantHnswQuantizationRecallSummary,
    computeRedpandaTieredStorageRaftCacheSummary,
    computeStarrocksLakehouseCnSpillSummary,
    computeTailscaleSshRecorderPostureSummary,
    type QdrantHnswQuantizationRecallCardWidgetProps,
    type RedpandaTieredStorageRaftCacheCardWidgetProps,
    type StarrocksLakehouseCnSpillCardWidgetProps,
    type TailscaleSshRecorderPostureCardWidgetProps,
  } from '../qdrant-redpanda-tailscale-starrocks-definitions.js';

  let {
    widgetId = '',
    widgetType = '',
    props,
    onSubmitValues,
  }: SurfaceWidgetRendererProps = $props();

  let selectedCollectionId = $state('');
  let collectionFilter = $state<'all' | 'recall-risk' | 'fast'>('all');
  let selectedClusterId = $state('');
  let clusterFilter = $state<'all' | 'raft-risk' | 'synced'>('all');
  let selectedTailnetId = $state('');
  let tailnetFilter = $state<'all' | 'bypass-risk' | 'verified'>('all');
  let selectedWarehouseId = $state('');
  let warehouseFilter = $state<'all' | 'spill-risk' | 'hot'>('all');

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

{#if widgetType === 'qdrant-hnsw-quantization-recall-card'}
  {@const p = props as unknown as QdrantHnswQuantizationRecallCardWidgetProps}
  {@const collections = Array.isArray(p.collections) ? p.collections : []}
  {@const sum = computeQdrantHnswQuantizationRecallSummary(collections)}
  {@const visible =
    collectionFilter === 'all'
      ? collections
      : collectionFilter === 'recall-risk'
        ? collections.filter(
            (c) =>
              c.posture === 'recall-collapse-or-unindexed-payload-oom-risk' ||
              c.recallAt10Pct < 88 ||
              c.unindexedPayloadScanPct >= 25,
          )
        : collections.filter((c) => c.posture === 'quantized-hnsw-high-recall-indexed-fast')}
  <section
    data-surface-widget="qdrant-hnsw-quantization-recall-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-xs text-muted-foreground">
        recallRisk {sum.recallOrOomRiskCount}/{sum.collectionCount} · minRecall {sum.minRecallAt10Pct}% · maxScan {sum.maxUnindexedPayloadScanPct}%
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-1.5" role="tablist">
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'recall-risk', 'fast'] as const as tab (tab)}
          <button
            type="button"
            role="tab"
            aria-selected={collectionFilter === tab}
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase {collectionFilter === tab ? 'border-primary bg-primary/12 text-primary' : 'border-border bg-muted/40 text-muted-foreground'}"
            onclick={() => {
              collectionFilter = tab;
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
          onclick={() => emitParam(p.actionParam ?? p.param, selectedCollectionId || 'reindex-qdrant-hnsw-payload')}
        >
          {p.actionLabel}
        </button>
      {/if}
    </div>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visible as col (col.id)}
        <li class="flex flex-wrap items-center justify-between gap-2 rounded-[2px] border border-border bg-muted/25 px-2.5 py-1.5 text-xs">
          <button
            type="button"
            class="cursor-pointer border-0 bg-transparent p-0 text-start font-mono text-xs font-medium text-foreground hover:text-primary"
            onclick={() => {
              selectedCollectionId = col.id;
              emitParam(p.param, col.id);
            }}
          >
            {col.clusterCollectionShardGroup}
          </button>
          <div class="flex items-center gap-2 font-mono text-[11px]">
            <span class="text-muted-foreground">recall {col.recallAt10Pct}% · ramSave {col.quantizedRamSavingsPct}% · scan {col.unindexedPayloadScanPct}%</span>
            <span class="rounded-[2px] px-1.5 py-0.5 uppercase {toneBadge(col.posture, 'quantized-hnsw-high-recall-indexed-fast', 'rescore-oversampling-or-ram-drift-watch')}">
              {col.posture}
            </span>
          </div>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'redpanda-tiered-storage-raft-cache-card'}
  {@const p = props as unknown as RedpandaTieredStorageRaftCacheCardWidgetProps}
  {@const clusters = Array.isArray(p.clusters) ? p.clusters : []}
  {@const sum = computeRedpandaTieredStorageRaftCacheSummary(clusters)}
  {@const visible =
    clusterFilter === 'all'
      ? clusters
      : clusterFilter === 'raft-risk'
        ? clusters.filter(
            (r) =>
              r.posture === 'tiered-backlog-disk-full-or-raft-stall-risk' ||
              r.cloudUploadLagSec >= 600 ||
              r.raftWriteBlockedPerMin >= 10,
          )
        : clusters.filter((r) => r.posture === 'tiered-s3-synced-nvme-cache-raft-fast')}
  <section
    data-surface-widget="redpanda-tiered-storage-raft-cache-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-xs text-muted-foreground">
        raftRisk {sum.raftOrBacklogRiskCount}/{sum.clusterCount} · maxLag {sum.maxCloudUploadLagSec}s · blocked {sum.totalRaftWriteBlockedPerMin}/m
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-1.5" role="tablist">
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'raft-risk', 'synced'] as const as tab (tab)}
          <button
            type="button"
            role="tab"
            aria-selected={clusterFilter === tab}
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase {clusterFilter === tab ? 'border-primary bg-primary/12 text-primary' : 'border-border bg-muted/40 text-muted-foreground'}"
            onclick={() => {
              clusterFilter = tab;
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
          onclick={() => emitParam(p.actionParam ?? p.param, selectedClusterId || 'drain-redpanda-tiered-upload')}
        >
          {p.actionLabel}
        </button>
      {/if}
    </div>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visible as cl (cl.id)}
        <li class="flex flex-wrap items-center justify-between gap-2 rounded-[2px] border border-border bg-muted/25 px-2.5 py-1.5 text-xs">
          <button
            type="button"
            class="cursor-pointer border-0 bg-transparent p-0 text-start font-mono text-xs font-medium text-foreground hover:text-primary"
            onclick={() => {
              selectedClusterId = cl.id;
              emitParam(p.param, cl.id);
            }}
          >
            {cl.clusterTopicPartitionRack}
          </button>
          <div class="flex items-center gap-2 font-mono text-[11px]">
            <span class="text-muted-foreground">lag {cl.cloudUploadLagSec}s · cache {cl.localNvmeCacheHitPct}% · blocked {cl.raftWriteBlockedPerMin}/m</span>
            <span class="rounded-[2px] px-1.5 py-0.5 uppercase {toneBadge(cl.posture, 'tiered-s3-synced-nvme-cache-raft-fast', 'upload-lag-or-cache-eviction-watch')}">
              {cl.posture}
            </span>
          </div>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'tailscale-ssh-recorder-posture-card'}
  {@const p = props as unknown as TailscaleSshRecorderPostureCardWidgetProps}
  {@const tailnets = Array.isArray(p.tailnets) ? p.tailnets : []}
  {@const sum = computeTailscaleSshRecorderPostureSummary(tailnets)}
  {@const visible =
    tailnetFilter === 'all'
      ? tailnets
      : tailnetFilter === 'bypass-risk'
        ? tailnets.filter(
            (t) =>
              t.posture === 'failopen-unrecorded-or-posture-bypass-risk' ||
              t.unrecordedFailOpenSessions > 0 ||
              t.devicePostureRejectsPerMin >= 25,
          )
        : tailnets.filter((t) => t.posture === 'failclosed-recorder-check-posture-verified')}
  <section
    data-surface-widget="tailscale-ssh-recorder-posture-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-xs text-muted-foreground">
        bypassRisk {sum.unrecordedOrBypassRiskCount}/{sum.tailnetRuleCount} · unrecorded {sum.totalUnrecordedFailOpenSessions} · postureRej {sum.totalDevicePostureRejectsPerMin}/m
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-1.5" role="tablist">
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'bypass-risk', 'verified'] as const as tab (tab)}
          <button
            type="button"
            role="tab"
            aria-selected={tailnetFilter === tab}
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase {tailnetFilter === tab ? 'border-primary bg-primary/12 text-primary' : 'border-border bg-muted/40 text-muted-foreground'}"
            onclick={() => {
              tailnetFilter = tab;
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
          onclick={() => emitParam(p.actionParam ?? p.param, selectedTailnetId || 'enforce-tailscale-failclosed-ssh')}
        >
          {p.actionLabel}
        </button>
      {/if}
    </div>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visible as tn (tn.id)}
        <li class="flex flex-wrap items-center justify-between gap-2 rounded-[2px] border border-border bg-muted/25 px-2.5 py-1.5 text-xs">
          <button
            type="button"
            class="cursor-pointer border-0 bg-transparent p-0 text-start font-mono text-xs font-medium text-foreground hover:text-primary"
            onclick={() => {
              selectedTailnetId = tn.id;
              emitParam(p.param, tn.id);
            }}
          >
            {tn.tailnetBastionRuleTarget}
          </button>
          <div class="flex items-center gap-2 font-mono text-[11px]">
            <span class="text-muted-foreground">unrec {tn.unrecordedFailOpenSessions} · postureRej {tn.devicePostureRejectsPerMin}/m · reauth {tn.checkReauthOverdueSessions}</span>
            <span class="rounded-[2px] px-1.5 py-0.5 uppercase {toneBadge(tn.posture, 'failclosed-recorder-check-posture-verified', 'check-reauth-due-or-recorder-latency-watch')}">
              {tn.posture}
            </span>
          </div>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'starrocks-lakehouse-cn-spill-card'}
  {@const p = props as unknown as StarrocksLakehouseCnSpillCardWidgetProps}
  {@const warehouses = Array.isArray(p.warehouses) ? p.warehouses : []}
  {@const sum = computeStarrocksLakehouseCnSpillSummary(warehouses)}
  {@const visible =
    warehouseFilter === 'all'
      ? warehouses
      : warehouseFilter === 'spill-risk'
        ? warehouses.filter(
            (w) =>
              w.posture === 'cn-spill-thrash-or-object-io-saturation-risk' ||
              w.datacacheHitPct < 60 ||
              w.diskSpillGbPerMin >= 40,
          )
        : warehouses.filter((w) => w.posture === 'cn-datacache-hot-zero-spill-fast')}
  <section
    data-surface-widget="starrocks-lakehouse-cn-spill-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-xs text-muted-foreground">
        spillRisk {sum.spillOrIoSaturationRiskCount}/{sum.warehouseCount} · minCache {sum.minDatacacheHitPct}% · spill {sum.totalDiskSpillGbPerMin}GB/m
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-1.5" role="tablist">
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'spill-risk', 'hot'] as const as tab (tab)}
          <button
            type="button"
            role="tab"
            aria-selected={warehouseFilter === tab}
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase {warehouseFilter === tab ? 'border-primary bg-primary/12 text-primary' : 'border-border bg-muted/40 text-muted-foreground'}"
            onclick={() => {
              warehouseFilter = tab;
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
          onclick={() => emitParam(p.actionParam ?? p.param, selectedWarehouseId || 'scale-starrocks-cn-warehouse')}
        >
          {p.actionLabel}
        </button>
      {/if}
    </div>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visible as wh (wh.id)}
        <li class="flex flex-wrap items-center justify-between gap-2 rounded-[2px] border border-border bg-muted/25 px-2.5 py-1.5 text-xs">
          <button
            type="button"
            class="cursor-pointer border-0 bg-transparent p-0 text-start font-mono text-xs font-medium text-foreground hover:text-primary"
            onclick={() => {
              selectedWarehouseId = wh.id;
              emitParam(p.param, wh.id);
            }}
          >
            {wh.warehouseCatalogCnGroup}
          </button>
          <div class="flex items-center gap-2 font-mono text-[11px]">
            <span class="text-muted-foreground">cache {wh.datacacheHitPct}% · spill {wh.diskSpillGbPerMin}GB/m · s3io {wh.remoteIoQueueLatencyMs}ms</span>
            <span class="rounded-[2px] px-1.5 py-0.5 uppercase {toneBadge(wh.posture, 'cn-datacache-hot-zero-spill-fast', 'moderate-spill-or-remote-scan-watch')}">
              {wh.posture}
            </span>
          </div>
        </li>
      {/each}
    </ul>
  </section>
{/if}
