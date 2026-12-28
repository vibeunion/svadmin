<script lang="ts">
  import type { SurfaceWidgetRendererProps } from '../render-catalog.js';
  import {
    computeAirflowDagSchedulerSlaZombieSummary,
    computeDebeziumCdcWalBacklogDriftSummary,
    computeLokiIngesterStreamCardinalitySummary,
    computeVeleroCsiBackupRestoreRpoSummary,
    type AirflowDagSchedulerSlaZombieCardWidgetProps,
    type DebeziumCdcWalBacklogDriftCardWidgetProps,
    type LokiIngesterStreamCardinalityCardWidgetProps,
    type VeleroCsiBackupRestoreRpoCardWidgetProps,
  } from '../debezium-velero-loki-airflow-definitions.js';

  let {
    widgetId = '',
    widgetType = '',
    props,
    onSubmitValues,
  }: SurfaceWidgetRendererProps = $props();

  let selectedConnectorId = $state('');
  let connectorFilter = $state<'all' | 'drift' | 'healthy'>('all');
  let selectedScheduleId = $state('');
  let scheduleFilter = $state<'all' | 'breached' | 'fresh'>('all');
  let selectedTenantId = $state('');
  let tenantFilter = $state<'all' | 'explosion' | 'bounded'>('all');
  let selectedDagId = $state('');
  let dagFilter = $state<'all' | 'zombie' | 'healthy'>('all');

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

{#if widgetType === 'debezium-cdc-wal-backlog-drift-card'}
  {@const p = props as unknown as DebeziumCdcWalBacklogDriftCardWidgetProps}
  {@const connectors = Array.isArray(p.connectors) ? p.connectors : []}
  {@const sum = computeDebeziumCdcWalBacklogDriftSummary(connectors)}
  {@const visible =
    connectorFilter === 'all'
      ? connectors
      : connectorFilter === 'drift'
        ? connectors.filter(
            (c) =>
              c.posture === 'orphaned-slot-wal-exhaustion-or-dlq-risk' ||
              c.retainedWalGib >= 32 ||
              c.dlqEventsPerMin >= 10,
          )
        : connectors.filter((c) => c.posture === 'outbox-lsn-flushed-heartbeat-healthy')}
  <section
    data-surface-widget="debezium-cdc-wal-backlog-drift-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-xs text-muted-foreground">
        risk {sum.walOrDlqRiskCount}/{sum.connectorCount} · wal {sum.totalRetainedWalGib}GiB · maxLag {sum.maxReplicationLagSec}s
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-1.5" role="tablist">
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'drift', 'healthy'] as const as tab (tab)}
          <button
            type="button"
            role="tab"
            aria-selected={connectorFilter === tab}
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase {connectorFilter === tab ? 'border-primary bg-primary/12 text-primary' : 'border-border bg-muted/40 text-muted-foreground'}"
            onclick={() => (connectorFilter = tab)}
          >
            {tab}
          </button>
        {/each}
      </div>
      {#if p.actionParam}
        <button
          type="button"
          class="h-6 cursor-pointer rounded-[2px] border border-primary bg-primary/10 px-2.5 font-mono text-[11px] font-medium text-primary"
          onclick={() => emitParam(p.actionParam, 'emit-outbox-wal-heartbeat')}
        >
          {p.actionLabel ?? 'Emit WAL Heartbeat'}
        </button>
      {/if}
    </div>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visible as item (item.id)}
        <li>
          <button
            type="button"
            aria-pressed={selectedConnectorId === item.id}
            class="flex w-full cursor-pointer flex-wrap items-center justify-between gap-2 rounded-[2px] border px-2.5 py-1.5 text-start text-xs {selectedConnectorId === item.id ? 'border-primary bg-primary/8' : 'border-border bg-muted/20'}"
            onclick={() => {
              selectedConnectorId = item.id;
              emitParam(p.param, item.connectorSlotTopic);
            }}
          >
            <span class="font-mono font-medium text-foreground">{item.connectorSlotTopic}</span>
            <span class="flex items-center gap-2 font-mono text-[11px] text-muted-foreground">
              <span>wal {item.retainedWalGib}GiB · lag {item.replicationLagSec}s · dlq {item.dlqEventsPerMin}/m</span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {toneBadge(item.posture, 'outbox-lsn-flushed-heartbeat-healthy', 'snapshot-backfill-or-wal-lag-watch')}">
                {item.posture}
              </span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'velero-csi-backup-restore-rpo-card'}
  {@const p = props as unknown as VeleroCsiBackupRestoreRpoCardWidgetProps}
  {@const schedules = Array.isArray(p.schedules) ? p.schedules : []}
  {@const sum = computeVeleroCsiBackupRestoreRpoSummary(schedules)}
  {@const visible =
    scheduleFilter === 'all'
      ? schedules
      : scheduleFilter === 'breached'
        ? schedules.filter(
            (s) =>
              s.posture === 'rpo-breached-or-partial-failure-risk' ||
              s.failedVolumesCount > 0 ||
              s.lastSuccessAgeMinutes >= 180,
          )
        : schedules.filter((s) => s.posture === 'kopia-csi-uploaded-object-lock-fresh')}
  <section
    data-surface-widget="velero-csi-backup-restore-rpo-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-xs text-muted-foreground">
        rpoRisk {sum.rpoBreachOrFailRiskCount}/{sum.scheduleCount} · maxAge {sum.maxLastSuccessAgeMinutes}m · upload {sum.totalPendingDataUploadGib}GiB
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-1.5" role="tablist">
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'breached', 'fresh'] as const as tab (tab)}
          <button
            type="button"
            role="tab"
            aria-selected={scheduleFilter === tab}
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase {scheduleFilter === tab ? 'border-primary bg-primary/12 text-primary' : 'border-border bg-muted/40 text-muted-foreground'}"
            onclick={() => (scheduleFilter = tab)}
          >
            {tab}
          </button>
        {/each}
      </div>
      {#if p.actionParam}
        <button
          type="button"
          class="h-6 cursor-pointer rounded-[2px] border border-primary bg-primary/10 px-2.5 font-mono text-[11px] font-medium text-primary"
          onclick={() => emitParam(p.actionParam, 'trigger-kopia-csi-backup')}
        >
          {p.actionLabel ?? 'Trigger Kopia CSI Backup'}
        </button>
      {/if}
    </div>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visible as item (item.id)}
        <li>
          <button
            type="button"
            aria-pressed={selectedScheduleId === item.id}
            class="flex w-full cursor-pointer flex-wrap items-center justify-between gap-2 rounded-[2px] border px-2.5 py-1.5 text-start text-xs {selectedScheduleId === item.id ? 'border-primary bg-primary/8' : 'border-border bg-muted/20'}"
            onclick={() => {
              selectedScheduleId = item.id;
              emitParam(p.param, item.clusterScheduleBsl);
            }}
          >
            <span class="font-mono font-medium text-foreground">{item.clusterScheduleBsl}</span>
            <span class="flex items-center gap-2 font-mono text-[11px] text-muted-foreground">
              <span>age {item.lastSuccessAgeMinutes}m · upload {item.pendingDataUploadGib}GiB · failed {item.failedVolumesCount}</span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {toneBadge(item.posture, 'kopia-csi-uploaded-object-lock-fresh', 'datamover-upload-queue-or-rpo-watch')}">
                {item.posture}
              </span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'loki-ingester-stream-cardinality-card'}
  {@const p = props as unknown as LokiIngesterStreamCardinalityCardWidgetProps}
  {@const tenants = Array.isArray(p.tenants) ? p.tenants : []}
  {@const sum = computeLokiIngesterStreamCardinalitySummary(tenants)}
  {@const visible =
    tenantFilter === 'all'
      ? tenants
      : tenantFilter === 'explosion'
        ? tenants.filter(
            (t) =>
              t.posture === 'cardinality-explosion-or-rate-drop-risk' ||
              t.activeStreamsCount >= 80_000 ||
              t.droppedLinesPerSec >= 50 ||
              t.ingesterMemoryUsedPct >= 90,
          )
        : tenants.filter((t) => t.posture === 'structured-metadata-streams-bounded')}
  <section
    data-surface-widget="loki-ingester-stream-cardinality-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-xs text-muted-foreground">
        dropRisk {sum.explosionOrDropRiskCount}/{sum.tenantCount} · streams {sum.totalActiveStreams} · maxMem {sum.maxIngesterMemoryPct}%
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-1.5" role="tablist">
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'explosion', 'bounded'] as const as tab (tab)}
          <button
            type="button"
            role="tab"
            aria-selected={tenantFilter === tab}
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase {tenantFilter === tab ? 'border-primary bg-primary/12 text-primary' : 'border-border bg-muted/40 text-muted-foreground'}"
            onclick={() => (tenantFilter = tab)}
          >
            {tab}
          </button>
        {/each}
      </div>
      {#if p.actionParam}
        <button
          type="button"
          class="h-6 cursor-pointer rounded-[2px] border border-primary bg-primary/10 px-2.5 font-mono text-[11px] font-medium text-primary"
          onclick={() => emitParam(p.actionParam, 'demote-labels-structured-metadata')}
        >
          {p.actionLabel ?? 'Demote High-Card Labels'}
        </button>
      {/if}
    </div>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visible as item (item.id)}
        <li>
          <button
            type="button"
            aria-pressed={selectedTenantId === item.id}
            class="flex w-full cursor-pointer flex-wrap items-center justify-between gap-2 rounded-[2px] border px-2.5 py-1.5 text-start text-xs {selectedTenantId === item.id ? 'border-primary bg-primary/8' : 'border-border bg-muted/20'}"
            onclick={() => {
              selectedTenantId = item.id;
              emitParam(p.param, item.tenantNamespaceStream);
            }}
          >
            <span class="font-mono font-medium text-foreground">{item.tenantNamespaceStream}</span>
            <span class="flex items-center gap-2 font-mono text-[11px] text-muted-foreground">
              <span>streams {item.activeStreamsCount} · drop {item.droppedLinesPerSec}/s · mem {item.ingesterMemoryUsedPct}%</span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {toneBadge(item.posture, 'structured-metadata-streams-bounded', 'high-stream-churn-or-chunk-flush-watch')}">
                {item.posture}
              </span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'airflow-dag-scheduler-sla-zombie-card'}
  {@const p = props as unknown as AirflowDagSchedulerSlaZombieCardWidgetProps}
  {@const dags = Array.isArray(p.dags) ? p.dags : []}
  {@const sum = computeAirflowDagSchedulerSlaZombieSummary(dags)}
  {@const visible =
    dagFilter === 'all'
      ? dags
      : dagFilter === 'zombie'
        ? dags.filter(
            (d) =>
              d.posture === 'zombie-tasks-or-sla-breach-risk' ||
              d.zombieTasksCount > 0 ||
              d.schedulerLoopLagSec >= 30,
          )
        : dags.filter((d) => d.posture === 'scheduler-heartbeat-fresh-sla-on-time')}
  <section
    data-surface-widget="airflow-dag-scheduler-sla-zombie-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-xs text-muted-foreground">
        slaRisk {sum.zombieOrSlaRiskCount}/{sum.dagCount} · zombies {sum.totalZombieTasks} · maxLoop {sum.maxSchedulerLoopLagSec}s
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-1.5" role="tablist">
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'zombie', 'healthy'] as const as tab (tab)}
          <button
            type="button"
            role="tab"
            aria-selected={dagFilter === tab}
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase {dagFilter === tab ? 'border-primary bg-primary/12 text-primary' : 'border-border bg-muted/40 text-muted-foreground'}"
            onclick={() => (dagFilter = tab)}
          >
            {tab}
          </button>
        {/each}
      </div>
      {#if p.actionParam}
        <button
          type="button"
          class="h-6 cursor-pointer rounded-[2px] border border-primary bg-primary/10 px-2.5 font-mono text-[11px] font-medium text-primary"
          onclick={() => emitParam(p.actionParam, 'reap-zombie-task-instances')}
        >
          {p.actionLabel ?? 'Reap Zombie Tasks'}
        </button>
      {/if}
    </div>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visible as item (item.id)}
        <li>
          <button
            type="button"
            aria-pressed={selectedDagId === item.id}
            class="flex w-full cursor-pointer flex-wrap items-center justify-between gap-2 rounded-[2px] border px-2.5 py-1.5 text-start text-xs {selectedDagId === item.id ? 'border-primary bg-primary/8' : 'border-border bg-muted/20'}"
            onclick={() => {
              selectedDagId = item.id;
              emitParam(p.param, item.dagBundlePoolQueue);
            }}
          >
            <span class="font-mono font-medium text-foreground">{item.dagBundlePoolQueue}</span>
            <span class="flex items-center gap-2 font-mono text-[11px] text-muted-foreground">
              <span>zombies {item.zombieTasksCount} · loop {item.schedulerLoopLagSec}s · pool {item.poolUtilizationPct}%</span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {toneBadge(item.posture, 'scheduler-heartbeat-fresh-sla-on-time', 'dag-parse-lag-or-pool-queue-watch')}">
                {item.posture}
              </span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{/if}
