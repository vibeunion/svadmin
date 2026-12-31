<script lang="ts">
  import type { SurfaceWidgetRendererProps } from '../render-catalog.js';
  import {
    computeCassandraSaiUcsTombstoneSummary,
    computeDruidMsqDartSegmentCacheSummary,
    computeKubevirtLiveMigrationDirtyRateNumaSummary,
    computeQuestdbWalSequencerO3CommitSummary,
    type CassandraSaiUcsTombstoneCardWidgetProps,
    type DruidMsqDartSegmentCacheCardWidgetProps,
    type KubevirtLiveMigrationDirtyRateNumaCardWidgetProps,
    type QuestdbWalSequencerO3CommitCardWidgetProps,
  } from '../cassandra-kubevirt-druid-questdb-definitions.js';

  let {
    widgetId = '',
    widgetType = '',
    props,
    onSubmitValues,
  }: SurfaceWidgetRendererProps = $props();

  let selectedCassandraId = $state('');
  let cassandraFilter = $state<'all' | 'tombstone-risk' | 'healthy'>('all');
  let selectedKubevirtId = $state('');
  let kubevirtFilter = $state<'all' | 'dirty-risk' | 'healthy'>('all');
  let selectedDruidId = $state('');
  let druidFilter = $state<'all' | 'dart-risk' | 'healthy'>('all');
  let selectedQuestdbId = $state('');
  let questdbFilter = $state<'all' | 'wal-risk' | 'healthy'>('all');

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

{#if widgetType === 'cassandra-sai-ucs-tombstone-card'}
  {@const p = props as unknown as CassandraSaiUcsTombstoneCardWidgetProps}
  {@const tables = Array.isArray(p.tables) ? p.tables : []}
  {@const summary = computeCassandraSaiUcsTombstoneSummary(tables)}
  {@const visible = tables.filter((it) =>
    cassandraFilter === 'all'
      ? true
      : cassandraFilter === 'tombstone-risk'
        ? it.posture !== 'sai-ucs-bti-tombstone-bounded-healthy'
        : it.posture === 'sai-ucs-bti-tombstone-bounded-healthy',
  )}
  <section
    data-surface-widget="cassandra-sai-ucs-tombstone-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[4px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-[11px] text-muted-foreground">
        tables={summary.tableCount} · risk={summary.tombstoneOrSaiFanoutRiskCount} · maxSAI={summary.maxSaiQueriedSstableIndexes} · maxTomb={summary.maxTombstonesScanned}
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-1">
        {#each ['all', 'tombstone-risk', 'healthy'] as const as mode (mode)}
          <button
            type="button"
            class="cursor-pointer rounded-[2px] border border-border px-2 py-0.5 text-[11px] {cassandraFilter === mode ? 'bg-primary text-primary-foreground' : 'bg-muted/50 text-muted-foreground'}"
            onclick={() => (cassandraFilter = mode)}
          >
            {mode}
          </button>
        {/each}
      </div>
      {#if p.actionParam}
        <button
          type="button"
          data-testid="cassandra-sai-ucs-card-action-btn"
          class="cursor-pointer rounded-[2px] bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground"
          onclick={() => emitParam(p.actionParam, selectedCassandraId || tables[0]?.id || 'trigger-ucs-major-compaction')}
        >
          {p.actionLabel ?? 'Trigger UCS Compaction'}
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
              selectedCassandraId = item.id;
              emitParam(p.param, item.id);
            }}
          >
            <span class="font-mono font-medium text-foreground">{item.keyspaceTableRack}</span>
            <span class="flex items-center gap-2 font-mono text-[11px]">
              <span class="text-muted-foreground">sai={item.saiQueriedSstableIndexes} · tomb={item.maxTombstonesScannedPerQuery} · ucs={item.pendingUcsCompactionTasks}</span>
              <span class="rounded-[2px] px-1.5 py-0.5 font-semibold {toneBadge(item.posture, 'sai-ucs-bti-tombstone-bounded-healthy', 'sai-sstable-fanout-or-ucs-shard-watch')}">{item.posture}</span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'kubevirt-live-migration-dirty-rate-numa-card'}
  {@const p = props as unknown as KubevirtLiveMigrationDirtyRateNumaCardWidgetProps}
  {@const vmis = Array.isArray(p.vmis) ? p.vmis : []}
  {@const summary = computeKubevirtLiveMigrationDirtyRateNumaSummary(vmis)}
  {@const visible = vmis.filter((it) =>
    kubevirtFilter === 'all'
      ? true
      : kubevirtFilter === 'dirty-risk'
        ? it.posture !== 'precopy-converging-numa-pinned-healthy'
        : it.posture === 'precopy-converging-numa-pinned-healthy',
  )}
  <section
    data-surface-widget="kubevirt-live-migration-dirty-rate-numa-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[4px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-[11px] text-muted-foreground">
        vmis={summary.vmiCount} · risk={summary.divergenceOrExcessiveMigrationRiskCount} · maxDirty={summary.maxDirtyRateMiBps}MiB/s · mig24h={summary.totalMigrationsLast24h}
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-1">
        {#each ['all', 'dirty-risk', 'healthy'] as const as mode (mode)}
          <button
            type="button"
            class="cursor-pointer rounded-[2px] border border-border px-2 py-0.5 text-[11px] {kubevirtFilter === mode ? 'bg-primary text-primary-foreground' : 'bg-muted/50 text-muted-foreground'}"
            onclick={() => (kubevirtFilter = mode)}
          >
            {mode}
          </button>
        {/each}
      </div>
      {#if p.actionParam}
        <button
          type="button"
          data-testid="kubevirt-migration-card-action-btn"
          class="cursor-pointer rounded-[2px] bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground"
          onclick={() => emitParam(p.actionParam, selectedKubevirtId || vmis[0]?.id || 'enable-autoconverge-throttle')}
        >
          {p.actionLabel ?? 'Enable AutoConverge'}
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
              selectedKubevirtId = item.id;
              emitParam(p.param, item.id);
            }}
          >
            <span class="font-mono font-medium text-foreground">{item.namespaceVmiNodePair}</span>
            <span class="flex items-center gap-2 font-mono text-[11px]">
              <span class="text-muted-foreground">dirty={item.memoryDirtyRateMiBps}MiB/s · bw={item.migrationThroughputMiBps}MiB/s · 24h={item.migrationsLast24h}</span>
              <span class="rounded-[2px] px-1.5 py-0.5 font-semibold {toneBadge(item.posture, 'precopy-converging-numa-pinned-healthy', 'autoconverge-throttle-or-bandwidth-watch')}">{item.posture}</span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'druid-msq-dart-segment-cache-card'}
  {@const p = props as unknown as DruidMsqDartSegmentCacheCardWidgetProps}
  {@const datasources = Array.isArray(p.datasources) ? p.datasources : []}
  {@const summary = computeDruidMsqDartSegmentCacheSummary(datasources)}
  {@const visible = datasources.filter((it) =>
    druidFilter === 'all'
      ? true
      : druidFilter === 'dart-risk'
        ? it.posture !== 'msq-durable-dart-merge-buffers-healthy'
        : it.posture === 'msq-durable-dart-merge-buffers-healthy',
  )}
  <section
    data-surface-widget="druid-msq-dart-segment-cache-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[4px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-[11px] text-muted-foreground">
        ds={summary.datasourceCount} · risk={summary.deadlockOrHandoffRiskCount} · maxBuf={summary.maxMergeBufferUtilizationPct}% · maxLag={summary.maxSegmentHandoffLagSec}s
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-1">
        {#each ['all', 'dart-risk', 'healthy'] as const as mode (mode)}
          <button
            type="button"
            class="cursor-pointer rounded-[2px] border border-border px-2 py-0.5 text-[11px] {druidFilter === mode ? 'bg-primary text-primary-foreground' : 'bg-muted/50 text-muted-foreground'}"
            onclick={() => (druidFilter = mode)}
          >
            {mode}
          </button>
        {/each}
      </div>
      {#if p.actionParam}
        <button
          type="button"
          data-testid="druid-msq-dart-card-action-btn"
          class="cursor-pointer rounded-[2px] bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground"
          onclick={() => emitParam(p.actionParam, selectedDruidId || datasources[0]?.id || 'cap-dart-controller-queries')}
        >
          {p.actionLabel ?? 'Cap Dart Concurrency'}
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
              selectedDruidId = item.id;
              emitParam(p.param, item.id);
            }}
          >
            <span class="font-mono font-medium text-foreground">{item.datasourceWorkerHistoricalGroup}</span>
            <span class="flex items-center gap-2 font-mono text-[11px]">
              <span class="text-muted-foreground">mergeBuf={item.dartMergeBufferUtilizationPct}% · lag={item.segmentHandoffLagSec}s · buckets={item.msqPendingPartitionBuckets}</span>
              <span class="rounded-[2px] px-1.5 py-0.5 font-semibold {toneBadge(item.posture, 'msq-durable-dart-merge-buffers-healthy', 'shuffle-spill-or-segment-handoff-watch')}">{item.posture}</span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'questdb-wal-sequencer-o3-commit-card'}
  {@const p = props as unknown as QuestdbWalSequencerO3CommitCardWidgetProps}
  {@const walTables = Array.isArray(p.walTables) ? p.walTables : []}
  {@const summary = computeQuestdbWalSequencerO3CommitSummary(walTables)}
  {@const visible = walTables.filter((it) =>
    questdbFilter === 'all'
      ? true
      : questdbFilter === 'wal-risk'
        ? it.posture !== 'wal-sequencer-o3-parquet-tier-healthy'
        : it.posture === 'wal-sequencer-o3-parquet-tier-healthy',
  )}
  <section
    data-surface-widget="questdb-wal-sequencer-o3-commit-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[4px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-[11px] text-muted-foreground">
        walTables={summary.walTableCount} · risk={summary.suspendedOrO3SplitRiskCount} · maxRows={summary.maxUncommittedWalRows} · maxLag={summary.maxWalApplyLagMs}ms
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-1">
        {#each ['all', 'wal-risk', 'healthy'] as const as mode (mode)}
          <button
            type="button"
            class="cursor-pointer rounded-[2px] border border-border px-2 py-0.5 text-[11px] {questdbFilter === mode ? 'bg-primary text-primary-foreground' : 'bg-muted/50 text-muted-foreground'}"
            onclick={() => (questdbFilter = mode)}
          >
            {mode}
          </button>
        {/each}
      </div>
      {#if p.actionParam}
        <button
          type="button"
          data-testid="questdb-wal-o3-card-action-btn"
          class="cursor-pointer rounded-[2px] bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground"
          onclick={() => emitParam(p.actionParam, selectedQuestdbId || walTables[0]?.id || 'resume-wal-sequencer')}
        >
          {p.actionLabel ?? 'Resume WAL Sequencer'}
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
              selectedQuestdbId = item.id;
              emitParam(p.param, item.id);
            }}
          >
            <span class="font-mono font-medium text-foreground">{item.tablePartitionTierGroup}</span>
            <span class="flex items-center gap-2 font-mono text-[11px]">
              <span class="text-muted-foreground">rows={item.uncommittedWalRows} · splits={item.o3PartitionSplitsPerHour}/h · lag={item.walApplyLagMs}ms</span>
              <span class="rounded-[2px] px-1.5 py-0.5 font-semibold {toneBadge(item.posture, 'wal-sequencer-o3-parquet-tier-healthy', 'uncommitted-rows-or-o3-split-watch')}">{item.posture}</span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{/if}
