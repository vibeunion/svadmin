<script lang="ts">
  import type { SurfaceWidgetRendererProps } from '../render-catalog.js';
  import {
    computeDragonflyTieringSummary,
    computePulsarBacklogQuotaSummary,
    computeSlurmGpuPreemptionSummary,
    computeTikvRegionHotspotSummary,
    type DragonflyMemoryTieringDriftCardWidgetProps,
    type PulsarTopicBacklogQuotaCardWidgetProps,
    type SlurmGpuPartitionPreemptionCardWidgetProps,
    type TikvRegionSplitHotspotCardWidgetProps,
  } from '../tikv-pulsar-dragonfly-slurm-definitions.js';

  let {
    widgetId = '',
    widgetType = '',
    props,
    onSubmitValues,
  }: SurfaceWidgetRendererProps = $props();

  let selectedRegionId = $state('');
  let regionFilter = $state<'all' | 'hotspot' | 'balanced'>('all');
  let selectedTopicId = $state('');
  let topicFilter = $state<'all' | 'hold' | 'caughtup'>('all');
  let selectedShardId = $state('');
  let shardFilter = $state<'all' | 'evicting' | 'balanced'>('all');
  let selectedPartitionId = $state('');
  let partitionFilter = $state<'all' | 'storm' | 'steady'>('all');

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

{#if widgetType === 'tikv-region-split-hotspot-card'}
  {@const p = props as unknown as TikvRegionSplitHotspotCardWidgetProps}
  {@const regions = Array.isArray(p.regions) ? p.regions : []}
  {@const sum = computeTikvRegionHotspotSummary(regions)}
  {@const visible =
    regionFilter === 'all'
      ? regions
      : regionFilter === 'hotspot'
        ? regions.filter(
            (r) =>
              r.posture === 'raftstore-write-stall-or-hotspot-risk' ||
              r.raftApplyLagMs >= 120 ||
              r.pendingCompactionGb >= 40,
          )
        : regions.filter((r) => r.posture === 'raft-regions-balanced')}
  <section
    data-surface-widget="tikv-region-split-hotspot-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-xs text-muted-foreground">
        hotspot {sum.hotspotRiskCount}/{sum.regionCount} · peakQps {sum.peakHotPeerQps} · applyLag {sum.peakRaftApplyLagMs}ms
      </span>
    </header>
    <div class="flex flex-wrap items-center gap-1.5" role="tablist">
      {#each ['all', 'hotspot', 'balanced'] as const as tab (tab)}
        <button
          type="button"
          role="tab"
          aria-selected={regionFilter === tab}
          class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase {regionFilter === tab ? 'border-primary bg-primary/12 text-primary' : 'border-border bg-muted/40 text-muted-foreground'}"
          onclick={() => (regionFilter = tab)}
        >
          {tab}
        </button>
      {/each}
      {#if p.actionLabel && p.actionParam}
        <button
          type="button"
          data-testid="tikv-hotspot-action-btn"
          class="ms-auto h-6 cursor-pointer rounded-[2px] border border-primary bg-primary px-2.5 text-[11px] font-medium text-primary-foreground"
          onclick={() => emitParam(p.actionParam, selectedRegionId || 'split-scatter-hot-region')}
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
            data-testid="tikv-hotspot-item-{item.id}"
            class="flex w-full cursor-pointer items-center justify-between gap-2 rounded-[2px] border px-2.5 py-1.5 text-start text-xs {selectedRegionId === item.id ? 'border-primary bg-primary/8' : 'border-border bg-background hover:bg-muted/30'}"
            onclick={() => {
              selectedRegionId = item.id;
              emitParam(p.param, item.storeRegionRange);
            }}
          >
            <span class="font-mono font-medium text-foreground">{item.storeRegionRange}</span>
            <span class="flex items-center gap-2 font-mono text-[11px] text-muted-foreground">
              <span>{item.hotPeerQps}qps · apply {item.raftApplyLagMs}ms · compact {item.pendingCompactionGb}GB</span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {toneBadge(item.posture, 'raft-regions-balanced', 'split-qps-imbalance-watch')}">
                {item.posture}
              </span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'pulsar-topic-backlog-quota-card'}
  {@const p = props as unknown as PulsarTopicBacklogQuotaCardWidgetProps}
  {@const topics = Array.isArray(p.topics) ? p.topics : []}
  {@const sum = computePulsarBacklogQuotaSummary(topics)}
  {@const visible =
    topicFilter === 'all'
      ? topics
      : topicFilter === 'hold'
        ? topics.filter(
            (t) =>
              t.posture === 'producer-hold-or-eviction-risk' ||
              t.backlogQuotaUsedPct >= 85 ||
              t.oldestUnackedSec >= 900,
          )
        : topics.filter((t) => t.posture === 'cursor-caught-up')}
  <section
    data-surface-widget="pulsar-topic-backlog-quota-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-xs text-muted-foreground">
        holdRisk {sum.producerHoldRiskCount}/{sum.topicCount} · peakQuota {sum.peakQuotaUsedPct}% · unacked {sum.peakOldestUnackedSec}s
      </span>
    </header>
    <div class="flex flex-wrap items-center gap-1.5" role="tablist">
      {#each ['all', 'hold', 'caughtup'] as const as tab (tab)}
        <button
          type="button"
          role="tab"
          aria-selected={topicFilter === tab}
          class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase {topicFilter === tab ? 'border-primary bg-primary/12 text-primary' : 'border-border bg-muted/40 text-muted-foreground'}"
          onclick={() => (topicFilter = tab)}
        >
          {tab}
        </button>
      {/each}
      {#if p.actionLabel && p.actionParam}
        <button
          type="button"
          data-testid="pulsar-backlog-action-btn"
          class="ms-auto h-6 cursor-pointer rounded-[2px] border border-primary bg-primary px-2.5 text-[11px] font-medium text-primary-foreground"
          onclick={() => emitParam(p.actionParam, selectedTopicId || 'skip-or-offload-ledger')}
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
            data-testid="pulsar-backlog-item-{item.id}"
            class="flex w-full cursor-pointer items-center justify-between gap-2 rounded-[2px] border px-2.5 py-1.5 text-start text-xs {selectedTopicId === item.id ? 'border-primary bg-primary/8' : 'border-border bg-background hover:bg-muted/30'}"
            onclick={() => {
              selectedTopicId = item.id;
              emitParam(p.param, item.topicSubscription);
            }}
          >
            <span class="font-mono font-medium text-foreground">{item.topicSubscription}</span>
            <span class="flex items-center gap-2 font-mono text-[11px] text-muted-foreground">
              <span>quota {item.backlogQuotaUsedPct}% · unacked {item.oldestUnackedSec}s · dlq {item.dlqRatePerMin}/m</span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {toneBadge(item.posture, 'cursor-caught-up', 'retention-quota-watch')}">
                {item.posture}
              </span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'dragonfly-memory-tiering-drift-card'}
  {@const p = props as unknown as DragonflyMemoryTieringDriftCardWidgetProps}
  {@const shards = Array.isArray(p.shards) ? p.shards : []}
  {@const sum = computeDragonflyTieringSummary(shards)}
  {@const visible =
    shardFilter === 'all'
      ? shards
      : shardFilter === 'evicting'
        ? shards.filter(
            (s) =>
              s.posture === 'oom-eviction-or-shard-skew-risk' ||
              s.evictionsPerSec > 0 ||
              s.ramUsedPct >= 90,
          )
        : shards.filter((s) => s.posture === 'dash-shards-balanced')}
  <section
    data-surface-widget="dragonfly-memory-tiering-drift-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-xs text-muted-foreground">
        evictRisk {sum.evictionRiskCount}/{sum.shardCount} · peakRam {sum.peakRamUsedPct}% · ssdP99 {sum.peakSsdReadP99Ms}ms
      </span>
    </header>
    <div class="flex flex-wrap items-center gap-1.5" role="tablist">
      {#each ['all', 'evicting', 'balanced'] as const as tab (tab)}
        <button
          type="button"
          role="tab"
          aria-selected={shardFilter === tab}
          class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase {shardFilter === tab ? 'border-primary bg-primary/12 text-primary' : 'border-border bg-muted/40 text-muted-foreground'}"
          onclick={() => (shardFilter = tab)}
        >
          {tab}
        </button>
      {/each}
      {#if p.actionLabel && p.actionParam}
        <button
          type="button"
          data-testid="dragonfly-tier-action-btn"
          class="ms-auto h-6 cursor-pointer rounded-[2px] border border-primary bg-primary px-2.5 text-[11px] font-medium text-primary-foreground"
          onclick={() => emitParam(p.actionParam, selectedShardId || 'rebalance-dash-tiering')}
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
            data-testid="dragonfly-tier-item-{item.id}"
            class="flex w-full cursor-pointer items-center justify-between gap-2 rounded-[2px] border px-2.5 py-1.5 text-start text-xs {selectedShardId === item.id ? 'border-primary bg-primary/8' : 'border-border bg-background hover:bg-muted/30'}"
            onclick={() => {
              selectedShardId = item.id;
              emitParam(p.param, item.shardThread);
            }}
          >
            <span class="font-mono font-medium text-foreground">{item.shardThread}</span>
            <span class="flex items-center gap-2 font-mono text-[11px] text-muted-foreground">
              <span>ram {item.ramUsedPct}% · ssd {item.ssdTierReadP99Ms}ms · evict {item.evictionsPerSec}/s</span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {toneBadge(item.posture, 'dash-shards-balanced', 'ssd-tiering-io-watch')}">
                {item.posture}
              </span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'slurm-gpu-partition-preemption-card'}
  {@const p = props as unknown as SlurmGpuPartitionPreemptionCardWidgetProps}
  {@const partitions = Array.isArray(p.partitions) ? p.partitions : []}
  {@const sum = computeSlurmGpuPreemptionSummary(partitions)}
  {@const visible =
    partitionFilter === 'all'
      ? partitions
      : partitionFilter === 'storm'
        ? partitions.filter(
            (pt) =>
              pt.posture === 'nvlink-drain-or-preemption-storm-risk' ||
              pt.drainedNodes >= 2 ||
              pt.preemptionsPerHour >= 15,
          )
        : partitions.filter((pt) => pt.posture === 'qos-partition-steady')}
  <section
    data-surface-widget="slurm-gpu-partition-preemption-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-xs text-muted-foreground">
        risk {sum.stormOrDrainRiskCount}/{sum.partitionCount} · queuedGpus {sum.totalQueuedGpus} · drained {sum.totalDrainedNodes}
      </span>
    </header>
    <div class="flex flex-wrap items-center gap-1.5" role="tablist">
      {#each ['all', 'storm', 'steady'] as const as tab (tab)}
        <button
          type="button"
          role="tab"
          aria-selected={partitionFilter === tab}
          class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase {partitionFilter === tab ? 'border-primary bg-primary/12 text-primary' : 'border-border bg-muted/40 text-muted-foreground'}"
          onclick={() => (partitionFilter = tab)}
        >
          {tab}
        </button>
      {/each}
      {#if p.actionLabel && p.actionParam}
        <button
          type="button"
          data-testid="slurm-gpu-action-btn"
          class="ms-auto h-6 cursor-pointer rounded-[2px] border border-primary bg-primary px-2.5 text-[11px] font-medium text-primary-foreground"
          onclick={() => emitParam(p.actionParam, selectedPartitionId || 'cordon-xid-drained-nodes')}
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
            data-testid="slurm-gpu-item-{item.id}"
            class="flex w-full cursor-pointer items-center justify-between gap-2 rounded-[2px] border px-2.5 py-1.5 text-start text-xs {selectedPartitionId === item.id ? 'border-primary bg-primary/8' : 'border-border bg-background hover:bg-muted/30'}"
            onclick={() => {
              selectedPartitionId = item.id;
              emitParam(p.param, item.partitionQos);
            }}
          >
            <span class="font-mono font-medium text-foreground">{item.partitionQos}</span>
            <span class="flex items-center gap-2 font-mono text-[11px] text-muted-foreground">
              <span>queued {item.queuedGpuCount} · preempt {item.preemptionsPerHour}/h · drain {item.drainedNodes}</span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {toneBadge(item.posture, 'qos-partition-steady', 'backfill-queue-watch')}">
                {item.posture}
              </span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{/if}
