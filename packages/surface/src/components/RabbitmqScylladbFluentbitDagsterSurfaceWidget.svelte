<script lang="ts">
  import type { SurfaceWidgetRendererProps } from '../render-catalog.js';
  import {
    computeDagsterAssetMaterializationSensorSummary,
    computeFluentbitBufferBackpressureDropSummary,
    computeRabbitmqQuorumQueueRaftDlxSummary,
    computeScylladbShardCompactionTombstoneSummary,
    type DagsterAssetMaterializationSensorCardWidgetProps,
    type FluentbitBufferBackpressureDropCardWidgetProps,
    type RabbitmqQuorumQueueRaftDlxCardWidgetProps,
    type ScylladbShardCompactionTombstoneCardWidgetProps,
  } from '../rabbitmq-scylladb-fluentbit-dagster-definitions.js';

  let {
    widgetId = '',
    widgetType = '',
    props,
    onSubmitValues,
  }: SurfaceWidgetRendererProps = $props();

  let selectedQueueId = $state('');
  let queueFilter = $state<'all' | 'dlx-risk' | 'synced'>('all');
  let selectedShardId = $state('');
  let shardFilter = $state<'all' | 'tombstone' | 'compacted'>('all');
  let selectedPipelineId = $state('');
  let pipelineFilter = $state<'all' | 'dropping' | 'draining'>('all');
  let selectedAssetId = $state('');
  let assetFilter = $state<'all' | 'stale' | 'fresh'>('all');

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

{#if widgetType === 'rabbitmq-quorum-queue-raft-dlx-card'}
  {@const p = props as unknown as RabbitmqQuorumQueueRaftDlxCardWidgetProps}
  {@const queues = Array.isArray(p.queues) ? p.queues : []}
  {@const sum = computeRabbitmqQuorumQueueRaftDlxSummary(queues)}
  {@const visible =
    queueFilter === 'all'
      ? queues
      : queueFilter === 'dlx-risk'
        ? queues.filter(
            (q) =>
              q.posture === 'quorum-minority-or-dlx-poison-storm-risk' ||
              q.raftCommitLatencyMs >= 150 ||
              q.deadLetteredPerMin >= 25,
          )
        : queues.filter((q) => q.posture === 'raft-quorum-synced-dlx-clean')}
  <section
    data-surface-widget="rabbitmq-quorum-queue-raft-dlx-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-xs text-muted-foreground">
        risk {sum.quorumOrDlxRiskCount}/{sum.queueCount} · unacked {sum.totalUnackedMessages} · maxRaft {sum.maxRaftCommitLatencyMs}ms
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-1.5" role="tablist">
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'dlx-risk', 'synced'] as const as tab (tab)}
          <button
            type="button"
            role="tab"
            aria-selected={queueFilter === tab}
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase {queueFilter === tab ? 'border-primary bg-primary/12 text-primary' : 'border-border bg-muted/40 text-muted-foreground'}"
            onclick={() => (queueFilter = tab)}
          >
            {tab}
          </button>
        {/each}
      </div>
      {#if p.actionParam}
        <button
          type="button"
          class="h-6 cursor-pointer rounded-[2px] border border-primary bg-primary/10 px-2.5 font-mono text-[11px] font-medium text-primary"
          onclick={() => emitParam(p.actionParam, 'rebalance-quorum-raft-leaders')}
        >
          {p.actionLabel ?? 'Rebalance Quorum Leaders'}
        </button>
      {/if}
    </div>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visible as item (item.id)}
        <li>
          <button
            type="button"
            aria-pressed={selectedQueueId === item.id}
            class="flex w-full cursor-pointer flex-wrap items-center justify-between gap-2 rounded-[2px] border px-2.5 py-1.5 text-start text-xs {selectedQueueId === item.id ? 'border-primary bg-primary/8' : 'border-border bg-muted/20'}"
            onclick={() => {
              selectedQueueId = item.id;
              emitParam(p.param, item.vhostQueueLeader);
            }}
          >
            <span class="font-mono font-medium text-foreground">{item.vhostQueueLeader}</span>
            <span class="flex items-center gap-2 font-mono text-[11px] text-muted-foreground">
              <span>unacked {item.unackedMessagesCount} · raft {item.raftCommitLatencyMs}ms · dlx {item.deadLetteredPerMin}/m</span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {toneBadge(item.posture, 'raft-quorum-synced-dlx-clean', 'follower-lag-or-retry-redelivery-watch')}">
                {item.posture}
              </span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'scylladb-shard-compaction-tombstone-card'}
  {@const p = props as unknown as ScylladbShardCompactionTombstoneCardWidgetProps}
  {@const shards = Array.isArray(p.shards) ? p.shards : []}
  {@const sum = computeScylladbShardCompactionTombstoneSummary(shards)}
  {@const visible =
    shardFilter === 'all'
      ? shards
      : shardFilter === 'tombstone'
        ? shards.filter(
            (s) =>
              s.posture === 'tombstone-scan-stall-or-shard-skew-risk' ||
              s.tombstonesPerReadP99 >= 25_000 ||
              s.pendingCompactionsPerShard >= 32 ||
              s.reactorUtilizationPct >= 92,
          )
        : shards.filter((s) => s.posture === 'per-shard-ics-compacted-low-tombstone')}
  <section
    data-surface-widget="scylladb-shard-compaction-tombstone-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-xs text-muted-foreground">
        skewRisk {sum.tombstoneOrSkewRiskCount}/{sum.shardCount} · maxTombP99 {sum.maxTombstonesPerReadP99} · maxReactor {sum.maxReactorUtilizationPct}%
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-1.5" role="tablist">
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'tombstone', 'compacted'] as const as tab (tab)}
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
      </div>
      {#if p.actionParam}
        <button
          type="button"
          class="h-6 cursor-pointer rounded-[2px] border border-primary bg-primary/10 px-2.5 font-mono text-[11px] font-medium text-primary"
          onclick={() => emitParam(p.actionParam, 'schedule-offstrategy-ics-compaction')}
        >
          {p.actionLabel ?? 'Run Off-Strategy ICS'}
        </button>
      {/if}
    </div>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visible as item (item.id)}
        <li>
          <button
            type="button"
            aria-pressed={selectedShardId === item.id}
            class="flex w-full cursor-pointer flex-wrap items-center justify-between gap-2 rounded-[2px] border px-2.5 py-1.5 text-start text-xs {selectedShardId === item.id ? 'border-primary bg-primary/8' : 'border-border bg-muted/20'}"
            onclick={() => {
              selectedShardId = item.id;
              emitParam(p.param, item.nodeShardKeyspaceTable);
            }}
          >
            <span class="font-mono font-medium text-foreground">{item.nodeShardKeyspaceTable}</span>
            <span class="flex items-center gap-2 font-mono text-[11px] text-muted-foreground">
              <span>pending {item.pendingCompactionsPerShard} · tombP99 {item.tombstonesPerReadP99} · reactor {item.reactorUtilizationPct}%</span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {toneBadge(item.posture, 'per-shard-ics-compacted-low-tombstone', 'sstable-backlog-or-cache-miss-watch')}">
                {item.posture}
              </span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'fluentbit-buffer-backpressure-drop-card'}
  {@const p = props as unknown as FluentbitBufferBackpressureDropCardWidgetProps}
  {@const pipelines = Array.isArray(p.pipelines) ? p.pipelines : []}
  {@const sum = computeFluentbitBufferBackpressureDropSummary(pipelines)}
  {@const visible =
    pipelineFilter === 'all'
      ? pipelines
      : pipelineFilter === 'dropping'
        ? pipelines.filter(
            (pl) =>
              pl.posture === 'backpressure-stall-or-record-drop-risk' ||
              pl.droppedRecordsPerSec > 0 ||
              pl.memBufUsedPct >= 92 ||
              pl.fsChunksBacklogCount >= 512,
          )
        : pipelines.filter((pl) => pl.posture === 'filesystem-chunks-draining-zero-drop')}
  <section
    data-surface-widget="fluentbit-buffer-backpressure-drop-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-xs text-muted-foreground">
        bpRisk {sum.backpressureOrDropRiskCount}/{sum.pipelineCount} · fsChunks {sum.totalFsChunksBacklog} · maxMemBuf {sum.maxMemBufUsedPct}%
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-1.5" role="tablist">
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'dropping', 'draining'] as const as tab (tab)}
          <button
            type="button"
            role="tab"
            aria-selected={pipelineFilter === tab}
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase {pipelineFilter === tab ? 'border-primary bg-primary/12 text-primary' : 'border-border bg-muted/40 text-muted-foreground'}"
            onclick={() => (pipelineFilter = tab)}
          >
            {tab}
          </button>
        {/each}
      </div>
      {#if p.actionParam}
        <button
          type="button"
          class="h-6 cursor-pointer rounded-[2px] border border-primary bg-primary/10 px-2.5 font-mono text-[11px] font-medium text-primary"
          onclick={() => emitParam(p.actionParam, 'drain-filesystem-backlog-chunks')}
        >
          {p.actionLabel ?? 'Drain FS Backlog Chunks'}
        </button>
      {/if}
    </div>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visible as item (item.id)}
        <li>
          <button
            type="button"
            aria-pressed={selectedPipelineId === item.id}
            class="flex w-full cursor-pointer flex-wrap items-center justify-between gap-2 rounded-[2px] border px-2.5 py-1.5 text-start text-xs {selectedPipelineId === item.id ? 'border-primary bg-primary/8' : 'border-border bg-muted/20'}"
            onclick={() => {
              selectedPipelineId = item.id;
              emitParam(p.param, item.daemonsetInputOutputRoute);
            }}
          >
            <span class="font-mono font-medium text-foreground">{item.daemonsetInputOutputRoute}</span>
            <span class="flex items-center gap-2 font-mono text-[11px] text-muted-foreground">
              <span>chunks {item.fsChunksBacklogCount} · memBuf {item.memBufUsedPct}% · drop {item.droppedRecordsPerSec}/s</span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {toneBadge(item.posture, 'filesystem-chunks-draining-zero-drop', 'chunk-backlog-or-output-retry-watch')}">
                {item.posture}
              </span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'dagster-asset-materialization-sensor-card'}
  {@const p = props as unknown as DagsterAssetMaterializationSensorCardWidgetProps}
  {@const assets = Array.isArray(p.assets) ? p.assets : []}
  {@const sum = computeDagsterAssetMaterializationSensorSummary(assets)}
  {@const visible =
    assetFilter === 'all'
      ? assets
      : assetFilter === 'stale'
        ? assets.filter(
            (a) =>
              a.posture === 'freshness-sla-breach-or-daemon-stall-risk' ||
              a.failedPartitionsCount > 0 ||
              a.freshnessLagMinutes >= 120 ||
              a.sensorTickDurationSec >= 45,
          )
        : assets.filter((a) => a.posture === 'asset-fresh-sensor-tick-bounded')}
  <section
    data-surface-widget="dagster-asset-materialization-sensor-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-xs text-muted-foreground">
        slaRisk {sum.freshnessOrStallRiskCount}/{sum.assetCount} · maxLag {sum.maxFreshnessLagMinutes}m · failedPart {sum.totalFailedPartitions}
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-1.5" role="tablist">
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'stale', 'fresh'] as const as tab (tab)}
          <button
            type="button"
            role="tab"
            aria-selected={assetFilter === tab}
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase {assetFilter === tab ? 'border-primary bg-primary/12 text-primary' : 'border-border bg-muted/40 text-muted-foreground'}"
            onclick={() => (assetFilter = tab)}
          >
            {tab}
          </button>
        {/each}
      </div>
      {#if p.actionParam}
        <button
          type="button"
          class="h-6 cursor-pointer rounded-[2px] border border-primary bg-primary/10 px-2.5 font-mono text-[11px] font-medium text-primary"
          onclick={() => emitParam(p.actionParam, 'backfill-failed-asset-partitions')}
        >
          {p.actionLabel ?? 'Backfill Asset Partitions'}
        </button>
      {/if}
    </div>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visible as item (item.id)}
        <li>
          <button
            type="button"
            aria-pressed={selectedAssetId === item.id}
            class="flex w-full cursor-pointer flex-wrap items-center justify-between gap-2 rounded-[2px] border px-2.5 py-1.5 text-start text-xs {selectedAssetId === item.id ? 'border-primary bg-primary/8' : 'border-border bg-muted/20'}"
            onclick={() => {
              selectedAssetId = item.id;
              emitParam(p.param, item.codeLocationAssetSensor);
            }}
          >
            <span class="font-mono font-medium text-foreground">{item.codeLocationAssetSensor}</span>
            <span class="flex items-center gap-2 font-mono text-[11px] text-muted-foreground">
              <span>lag {item.freshnessLagMinutes}m · tick {item.sensorTickDurationSec}s · failed {item.failedPartitionsCount}</span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {toneBadge(item.posture, 'asset-fresh-sensor-tick-bounded', 'upstream-stale-or-tick-slowdown-watch')}">
                {item.posture}
              </span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{/if}
