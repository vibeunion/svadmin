<script lang="ts">
  import type { SurfaceWidgetRendererProps } from '../render-catalog.js';
  import {
    computeAmoroSelfOptimizingEvaluatorLagSummary,
    computeGreptimedbMito2RegionPuffinIndexSummary,
    computeKvrocksRocksdbCompactionWalLagSummary,
    computeVolcanoGangQueueHypernodeTopologySummary,
    type AmoroSelfOptimizingEvaluatorLagCardWidgetProps,
    type GreptimedbMito2RegionPuffinIndexCardWidgetProps,
    type KvrocksRocksdbCompactionWalLagCardWidgetProps,
    type VolcanoGangQueueHypernodeTopologyCardWidgetProps,
  } from '../kvrocks-volcano-amoro-greptimedb-definitions.js';

  let {
    widgetId = '',
    widgetType = '',
    props,
    onSubmitValues,
  }: SurfaceWidgetRendererProps = $props();

  let selectedKvrocksId = $state('');
  let kvrocksFilter = $state<'all' | 'l0-risk' | 'healthy'>('all');
  let selectedVolcanoId = $state('');
  let volcanoFilter = $state<'all' | 'gang-risk' | 'healthy'>('all');
  let selectedAmoroId = $state('');
  let amoroFilter = $state<'all' | 'delete-risk' | 'healthy'>('all');
  let selectedGreptimeId = $state('');
  let greptimeFilter = $state<'all' | 'mito-risk' | 'healthy'>('all');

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

{#if widgetType === 'kvrocks-rocksdb-compaction-wal-lag-card'}
  {@const p = props as unknown as KvrocksRocksdbCompactionWalLagCardWidgetProps}
  {@const shards = Array.isArray(p.shards) ? p.shards : []}
  {@const summary = computeKvrocksRocksdbCompactionWalLagSummary(shards)}
  {@const visible = shards.filter((it) =>
    kvrocksFilter === 'all'
      ? true
      : kvrocksFilter === 'l0-risk'
        ? it.posture !== 'rocksdb-l0-bounded-wal-psync-healthy'
        : it.posture === 'rocksdb-l0-bounded-wal-psync-healthy',
  )}
  <section
    data-surface-widget="kvrocks-rocksdb-compaction-wal-lag-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[4px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-[11px] text-muted-foreground">
        shards={summary.shardCount} · risk={summary.writeStopOrFullResyncRiskCount} · maxL0={summary.maxLevel0SstFileCount} · pending={summary.totalPendingCompactionGiB}GiB
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-1">
        {#each ['all', 'l0-risk', 'healthy'] as const as mode (mode)}
          <button
            type="button"
            class="cursor-pointer rounded-[2px] border border-border px-2 py-0.5 text-[11px] {kvrocksFilter === mode ? 'bg-primary text-primary-foreground' : 'bg-muted/50 text-muted-foreground'}"
            onclick={() => (kvrocksFilter = mode)}
          >
            {mode}
          </button>
        {/each}
      </div>
      {#if p.actionParam}
        <button
          type="button"
          data-testid="kvrocks-compaction-card-action-btn"
          class="cursor-pointer rounded-[2px] bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground"
          onclick={() => emitParam(p.actionParam, selectedKvrocksId || shards[0]?.id || 'throttle-slot-migrate')}
        >
          {p.actionLabel ?? 'Throttle Slot Migrate'}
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
              selectedKvrocksId = item.id;
              emitParam(p.param, item.id);
            }}
          >
            <span class="font-mono font-medium text-foreground">{item.shardNodeSlotRange}</span>
            <span class="flex items-center gap-2 font-mono text-[11px]">
              <span class="text-muted-foreground">L0={item.level0SstFileCount} · pending={item.pendingCompactionGiB}GiB · walLag={item.walSequenceLagPct}%</span>
              <span class="rounded-[2px] px-1.5 py-0.5 font-semibold {toneBadge(item.posture, 'rocksdb-l0-bounded-wal-psync-healthy', 'l0-slowdown-or-slot-migrate-throttle-watch')}">{item.posture}</span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'volcano-gang-queue-hypernode-topology-card'}
  {@const p = props as unknown as VolcanoGangQueueHypernodeTopologyCardWidgetProps}
  {@const podGroups = Array.isArray(p.podGroups) ? p.podGroups : []}
  {@const summary = computeVolcanoGangQueueHypernodeTopologySummary(podGroups)}
  {@const visible = podGroups.filter((it) =>
    volcanoFilter === 'all'
      ? true
      : volcanoFilter === 'gang-risk'
        ? it.posture !== 'gang-quorum-hard-hypernode-binpack-healthy'
        : it.posture === 'gang-quorum-hard-hypernode-binpack-healthy',
  )}
  <section
    data-surface-widget="volcano-gang-queue-hypernode-topology-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[4px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-[11px] text-muted-foreground">
        podGroups={summary.podGroupCount} · risk={summary.deadlockOrPreemptionThrashCount} · evictions={summary.totalHourlyPreemptionEvictions}
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-1">
        {#each ['all', 'gang-risk', 'healthy'] as const as mode (mode)}
          <button
            type="button"
            class="cursor-pointer rounded-[2px] border border-border px-2 py-0.5 text-[11px] {volcanoFilter === mode ? 'bg-primary text-primary-foreground' : 'bg-muted/50 text-muted-foreground'}"
            onclick={() => (volcanoFilter = mode)}
          >
            {mode}
          </button>
        {/each}
      </div>
      {#if p.actionParam}
        <button
          type="button"
          data-testid="volcano-hypernode-card-action-btn"
          class="cursor-pointer rounded-[2px] bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground"
          onclick={() => emitParam(p.actionParam, selectedVolcanoId || podGroups[0]?.id || 'pin-hypernode-tier1')}
        >
          {p.actionLabel ?? 'Pin HyperNode Tier'}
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
              selectedVolcanoId = item.id;
              emitParam(p.param, item.id);
            }}
          >
            <span class="font-mono font-medium text-foreground">{item.queuePodGroupHyperNode}</span>
            <span class="flex items-center gap-2 font-mono text-[11px]">
              <span class="text-muted-foreground">wait={item.inqueueWaitSeconds}s · spill={item.crossSpineTierSpillPct}% · preempt={item.hourlyPreemptionEvictions}</span>
              <span class="rounded-[2px] px-1.5 py-0.5 font-semibold {toneBadge(item.posture, 'gang-quorum-hard-hypernode-binpack-healthy', 'inqueue-wait-or-soft-cross-tier-spill-watch')}">{item.posture}</span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'amoro-self-optimizing-evaluator-lag-card'}
  {@const p = props as unknown as AmoroSelfOptimizingEvaluatorLagCardWidgetProps}
  {@const tables = Array.isArray(p.tables) ? p.tables : []}
  {@const summary = computeAmoroSelfOptimizingEvaluatorLagSummary(tables)}
  {@const visible = tables.filter((it) =>
    amoroFilter === 'all'
      ? true
      : amoroFilter === 'delete-risk'
        ? it.posture !== 'layered-minor-major-full-optimizing-healthy'
        : it.posture === 'layered-minor-major-full-optimizing-healthy',
  )}
  <section
    data-surface-widget="amoro-self-optimizing-evaluator-lag-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[4px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-[11px] text-muted-foreground">
        tables={summary.tableCount} · risk={summary.danglingDeleteOrHaltedOptimizerCount} · failures={summary.totalConsecutiveOptimizerFailures}
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-1">
        {#each ['all', 'delete-risk', 'healthy'] as const as mode (mode)}
          <button
            type="button"
            class="cursor-pointer rounded-[2px] border border-border px-2 py-0.5 text-[11px] {amoroFilter === mode ? 'bg-primary text-primary-foreground' : 'bg-muted/50 text-muted-foreground'}"
            onclick={() => (amoroFilter = mode)}
          >
            {mode}
          </button>
        {/each}
      </div>
      {#if p.actionParam}
        <button
          type="button"
          data-testid="amoro-optimizing-card-action-btn"
          class="cursor-pointer rounded-[2px] bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground"
          onclick={() => emitParam(p.actionParam, selectedAmoroId || tables[0]?.id || 'trigger-full-optimizing')}
        >
          {p.actionLabel ?? 'Trigger Full Optimizing'}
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
              selectedAmoroId = item.id;
              emitParam(p.param, item.id);
            }}
          >
            <span class="font-mono font-medium text-foreground">{item.optimizerGroupCatalogTable}</span>
            <span class="flex items-center gap-2 font-mono text-[11px]">
              <span class="text-muted-foreground">small={item.smallFragmentFileCount} · danglingDel={item.danglingDeleteRatioPct}% · fail={item.consecutiveOptimizerFailures}</span>
              <span class="rounded-[2px] px-1.5 py-0.5 font-semibold {toneBadge(item.posture, 'layered-minor-major-full-optimizing-healthy', 'pending-equality-delete-or-quota-queue-watch')}">{item.posture}</span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'greptimedb-mito2-region-puffin-index-card'}
  {@const p = props as unknown as GreptimedbMito2RegionPuffinIndexCardWidgetProps}
  {@const regions = Array.isArray(p.regions) ? p.regions : []}
  {@const summary = computeGreptimedbMito2RegionPuffinIndexSummary(regions)}
  {@const visible = regions.filter((it) =>
    greptimeFilter === 'all'
      ? true
      : greptimeFilter === 'mito-risk'
        ? it.posture !== 'mito2-twcs-puffin-cache-healthy'
        : it.posture === 'mito2-twcs-puffin-cache-healthy',
  )}
  <section
    data-surface-widget="greptimedb-mito2-region-puffin-index-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[4px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-[11px] text-muted-foreground">
        regions={summary.regionCount} · risk={summary.writeRejectOrPuffinThrashCount} · windows={summary.totalPendingCompactionWindows}
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-1">
        {#each ['all', 'mito-risk', 'healthy'] as const as mode (mode)}
          <button
            type="button"
            class="cursor-pointer rounded-[2px] border border-border px-2 py-0.5 text-[11px] {greptimeFilter === mode ? 'bg-primary text-primary-foreground' : 'bg-muted/50 text-muted-foreground'}"
            onclick={() => (greptimeFilter = mode)}
          >
            {mode}
          </button>
        {/each}
      </div>
      {#if p.actionParam}
        <button
          type="button"
          data-testid="greptime-mito-card-action-btn"
          class="cursor-pointer rounded-[2px] bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground"
          onclick={() => emitParam(p.actionParam, selectedGreptimeId || regions[0]?.id || 'flush-mito2-puffin')}
        >
          {p.actionLabel ?? 'Flush Mito2 Region'}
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
              selectedGreptimeId = item.id;
              emitParam(p.param, item.id);
            }}
          >
            <span class="font-mono font-medium text-foreground">{item.datanodeTableRegionGroup}</span>
            <span class="flex items-center gap-2 font-mono text-[11px]">
              <span class="text-muted-foreground">buf={item.writeBufferUsagePct}% · puffinMiss={item.puffinIndexCacheMissPct}% · twcs={item.twcsPendingCompactionWindows}</span>
              <span class="rounded-[2px] px-1.5 py-0.5 font-semibold {toneBadge(item.posture, 'mito2-twcs-puffin-cache-healthy', 'async-index-staging-or-write-buffer-watch')}">{item.posture}</span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{/if}
