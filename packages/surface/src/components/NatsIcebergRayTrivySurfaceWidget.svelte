<script lang="ts">
  import type { SurfaceWidgetRendererProps } from '../render-catalog.js';
  import {
    computeIcebergCompactionHealthSummary,
    computeNatsJetstreamConsumerLagSummary,
    computeRayClusterActorQuotaSummary,
    computeTrivyImageVulnGateSummary,
    type IcebergCompactionHealthCardWidgetProps,
    type NatsJetstreamConsumerLagCardWidgetProps,
    type RayClusterActorQuotaCardWidgetProps,
    type TrivyImageVulnGateCardWidgetProps,
  } from '../nats-iceberg-ray-trivy-definitions.js';

  let {
    widgetId = '',
    widgetType = '',
    props,
    onSubmitValues,
  }: SurfaceWidgetRendererProps = $props();

  let selectedConsumerId = $state('');
  let consumerFilter = $state<'all' | 'stalled' | 'nominal'>('all');
  let selectedTableId = $state('');
  let tableFilter = $state<'all' | 'amplified' | 'optimal'>('all');
  let selectedPoolId = $state('');
  let poolFilter = $state<'all' | 'spilling' | 'healthy'>('all');
  let selectedImageId = $state('');
  let imageFilter = $state<'all' | 'blocked' | 'clean'>('all');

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

{#if widgetType === 'nats-jetstream-consumer-lag-card'}
  {@const hasParam =
    typeof props['param'] === 'string' && props['param'].length > 0}
  {@const actionLabel =
    typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasActionParam =
    typeof props['actionParam'] === 'string' && props['actionParam'].length > 0}
  {@const consumers = (Array.isArray(props['consumers'])
    ? props['consumers']
    : []) as NatsJetstreamConsumerLagCardWidgetProps['consumers']}
  {@const summary = computeNatsJetstreamConsumerLagSummary(consumers)}
  {@const visibleConsumers = consumers.filter((c) =>
    consumerFilter === 'all'
      ? true
      : consumerFilter === 'nominal'
        ? c.posture === 'draining-nominal'
        : c.posture !== 'draining-nominal',
  )}

  <section
    class="flex flex-col gap-3 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
    data-surface-widget="nats-jetstream-consumer-lag-card"
    data-widget-id={widgetId}
    data-testid="surface-nats-jetstream-consumer-lag-card"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-col gap-0.5">
        <h3 class="m-0 text-sm font-semibold text-foreground">{title}</h3>
        <span class="font-mono text-xs text-muted-foreground">
          stalled {summary.stalledConsumerCount}/{summary.consumerCount} · ackPending {summary.totalAckPending} · redelivered {summary.totalRedelivered}
        </span>
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'stalled', 'nominal'] as const as mode (mode)}
          <button
            type="button"
            data-testid="nats-filter-{mode}"
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase transition-colors {consumerFilter === mode
              ? 'border-primary bg-primary/12 text-primary'
              : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground'}"
            onclick={() => (consumerFilter = mode)}
          >
            {mode}
          </button>
        {/each}
        {#if actionLabel && hasActionParam}
          <button
            type="button"
            data-testid="nats-action-btn"
            class="h-6 cursor-pointer rounded-[2px] border border-primary bg-primary px-2.5 text-xs font-medium text-primary-foreground"
            onclick={() =>
              emitParam(
                props['actionParam'],
                selectedConsumerId || 'drain-consumers',
              )}
          >
            {actionLabel}
          </button>
        {/if}
      </div>
    </header>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visibleConsumers as c (c.id)}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="nats-item-{c.id}"
            class="flex w-full items-center justify-between gap-2 rounded-[2px] border px-2.5 py-2 text-start text-xs transition-colors {selectedConsumerId === c.id
              ? 'border-primary bg-primary/10'
              : 'border-border bg-background hover:bg-muted/40'} {hasParam
              ? 'cursor-pointer'
              : 'cursor-default'}"
            onclick={() => {
              selectedConsumerId = c.id;
              emitParam(props['param'], c.id);
            }}
          >
            <div class="flex min-w-0 flex-col gap-0.5">
              <span class="truncate font-mono font-medium text-foreground">
                {c.streamConsumer}
              </span>
              <span class="font-mono text-[11px] text-muted-foreground">
                ackPending {c.ackPending}/{c.maxAckPending} · redelivered {c.redeliveredCount}
              </span>
            </div>
            <span
              class="shrink-0 rounded-[2px] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase {toneBadge(c.posture, 'draining-nominal', 'ack-floor-lag-watch')}"
            >
              {c.posture}
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'iceberg-compaction-health-card'}
  {@const hasParam =
    typeof props['param'] === 'string' && props['param'].length > 0}
  {@const actionLabel =
    typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasActionParam =
    typeof props['actionParam'] === 'string' && props['actionParam'].length > 0}
  {@const tables = (Array.isArray(props['tables'])
    ? props['tables']
    : []) as IcebergCompactionHealthCardWidgetProps['tables']}
  {@const summary = computeIcebergCompactionHealthSummary(tables)}
  {@const visibleTables = tables.filter((t) =>
    tableFilter === 'all'
      ? true
      : tableFilter === 'optimal'
        ? t.posture === 'compacted-optimal'
        : t.posture !== 'compacted-optimal',
  )}

  <section
    class="flex flex-col gap-3 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
    data-surface-widget="iceberg-compaction-health-card"
    data-widget-id={widgetId}
    data-testid="surface-iceberg-compaction-health-card"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-col gap-0.5">
        <h3 class="m-0 text-sm font-semibold text-foreground">{title}</h3>
        <span class="font-mono text-xs text-muted-foreground">
          amplified {summary.amplifiedTableCount}/{summary.tableCount} · deleteFiles {summary.totalDeleteFiles} · maxSmall {summary.maxSmallFileRatioPct}%
        </span>
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'amplified', 'optimal'] as const as mode (mode)}
          <button
            type="button"
            data-testid="iceberg-filter-{mode}"
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase transition-colors {tableFilter === mode
              ? 'border-primary bg-primary/12 text-primary'
              : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground'}"
            onclick={() => (tableFilter = mode)}
          >
            {mode}
          </button>
        {/each}
        {#if actionLabel && hasActionParam}
          <button
            type="button"
            data-testid="iceberg-action-btn"
            class="h-6 cursor-pointer rounded-[2px] border border-primary bg-primary px-2.5 text-xs font-medium text-primary-foreground"
            onclick={() =>
              emitParam(
                props['actionParam'],
                selectedTableId || 'binpack-rewrite',
              )}
          >
            {actionLabel}
          </button>
        {/if}
      </div>
    </header>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visibleTables as tbl (tbl.id)}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="iceberg-item-{tbl.id}"
            class="flex w-full items-center justify-between gap-2 rounded-[2px] border px-2.5 py-2 text-start text-xs transition-colors {selectedTableId === tbl.id
              ? 'border-primary bg-primary/10'
              : 'border-border bg-background hover:bg-muted/40'} {hasParam
              ? 'cursor-pointer'
              : 'cursor-default'}"
            onclick={() => {
              selectedTableId = tbl.id;
              emitParam(props['param'], tbl.id);
            }}
          >
            <div class="flex min-w-0 flex-col gap-0.5">
              <span class="truncate font-mono font-medium text-foreground">
                {tbl.tableName}
              </span>
              <span class="font-mono text-[11px] text-muted-foreground">
                smallFiles {tbl.smallFileRatioPct}% · deletes {tbl.deleteFileCount} · snapshots {tbl.uncollectedSnapshots}
              </span>
            </div>
            <span
              class="shrink-0 rounded-[2px] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase {toneBadge(tbl.posture, 'compacted-optimal', 'delete-file-debt-watch')}"
            >
              {tbl.posture}
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'ray-cluster-actor-quota-card'}
  {@const hasParam =
    typeof props['param'] === 'string' && props['param'].length > 0}
  {@const actionLabel =
    typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasActionParam =
    typeof props['actionParam'] === 'string' && props['actionParam'].length > 0}
  {@const pools = (Array.isArray(props['pools'])
    ? props['pools']
    : []) as RayClusterActorQuotaCardWidgetProps['pools']}
  {@const summary = computeRayClusterActorQuotaSummary(pools)}
  {@const visiblePools = pools.filter((p) =>
    poolFilter === 'all'
      ? true
      : poolFilter === 'healthy'
        ? p.posture === 'scheduled-healthy'
        : p.posture !== 'scheduled-healthy',
  )}

  <section
    class="flex flex-col gap-3 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
    data-surface-widget="ray-cluster-actor-quota-card"
    data-widget-id={widgetId}
    data-testid="surface-ray-cluster-actor-quota-card"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-col gap-0.5">
        <h3 class="m-0 text-sm font-semibold text-foreground">{title}</h3>
        <span class="font-mono text-xs text-muted-foreground">
          spilling {summary.spillingPoolCount}/{summary.poolCount} · pendingGpu {summary.totalPendingGpuTasks} · maxPlasma {summary.peakPlasmaFillPct}%
        </span>
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'spilling', 'healthy'] as const as mode (mode)}
          <button
            type="button"
            data-testid="ray-filter-{mode}"
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase transition-colors {poolFilter === mode
              ? 'border-primary bg-primary/12 text-primary'
              : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground'}"
            onclick={() => (poolFilter = mode)}
          >
            {mode}
          </button>
        {/each}
        {#if actionLabel && hasActionParam}
          <button
            type="button"
            data-testid="ray-action-btn"
            class="h-6 cursor-pointer rounded-[2px] border border-primary bg-primary px-2.5 text-xs font-medium text-primary-foreground"
            onclick={() =>
              emitParam(props['actionParam'], selectedPoolId || 'scale-ray-pool')}
          >
            {actionLabel}
          </button>
        {/if}
      </div>
    </header>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visiblePools as pl (pl.id)}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="ray-item-{pl.id}"
            class="flex w-full items-center justify-between gap-2 rounded-[2px] border px-2.5 py-2 text-start text-xs transition-colors {selectedPoolId === pl.id
              ? 'border-primary bg-primary/10'
              : 'border-border bg-background hover:bg-muted/40'} {hasParam
              ? 'cursor-pointer'
              : 'cursor-default'}"
            onclick={() => {
              selectedPoolId = pl.id;
              emitParam(props['param'], pl.id);
            }}
          >
            <div class="flex min-w-0 flex-col gap-0.5">
              <span class="truncate font-mono font-medium text-foreground">
                {pl.actorPool}
              </span>
              <span class="font-mono text-[11px] text-muted-foreground">
                gpus {pl.allocatedGpus} (pending {pl.pendingGpuTasks}) · plasma {pl.plasmaFillPct}% · spill {pl.spilledMbPerSec} MB/s
              </span>
            </div>
            <span
              class="shrink-0 rounded-[2px] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase {toneBadge(pl.posture, 'scheduled-healthy', 'placement-pending-watch')}"
            >
              {pl.posture}
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'trivy-image-vuln-gate-card'}
  {@const hasParam =
    typeof props['param'] === 'string' && props['param'].length > 0}
  {@const actionLabel =
    typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasActionParam =
    typeof props['actionParam'] === 'string' && props['actionParam'].length > 0}
  {@const images = (Array.isArray(props['images'])
    ? props['images']
    : []) as TrivyImageVulnGateCardWidgetProps['images']}
  {@const summary = computeTrivyImageVulnGateSummary(images)}
  {@const visibleImages = images.filter((img) =>
    imageFilter === 'all'
      ? true
      : imageFilter === 'clean'
        ? img.posture === 'gate-passed-clean'
        : img.posture !== 'gate-passed-clean',
  )}

  <section
    class="flex flex-col gap-3 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
    data-surface-widget="trivy-image-vuln-gate-card"
    data-widget-id={widgetId}
    data-testid="surface-trivy-image-vuln-gate-card"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-col gap-0.5">
        <h3 class="m-0 text-sm font-semibold text-foreground">{title}</h3>
        <span class="font-mono text-xs text-muted-foreground">
          blocked {summary.blockedImageCount}/{summary.imageCount} · criticalFixable {summary.totalCriticalFixable} · kev {summary.totalKevMatches}
        </span>
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'blocked', 'clean'] as const as mode (mode)}
          <button
            type="button"
            data-testid="trivy-filter-{mode}"
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase transition-colors {imageFilter === mode
              ? 'border-primary bg-primary/12 text-primary'
              : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground'}"
            onclick={() => (imageFilter = mode)}
          >
            {mode}
          </button>
        {/each}
        {#if actionLabel && hasActionParam}
          <button
            type="button"
            data-testid="trivy-action-btn"
            class="h-6 cursor-pointer rounded-[2px] border border-primary bg-primary px-2.5 text-xs font-medium text-primary-foreground"
            onclick={() =>
              emitParam(props['actionParam'], selectedImageId || 'block-images')}
          >
            {actionLabel}
          </button>
        {/if}
      </div>
    </header>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visibleImages as img (img.id)}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="trivy-item-{img.id}"
            class="flex w-full items-center justify-between gap-2 rounded-[2px] border px-2.5 py-2 text-start text-xs transition-colors {selectedImageId === img.id
              ? 'border-primary bg-primary/10'
              : 'border-border bg-background hover:bg-muted/40'} {hasParam
              ? 'cursor-pointer'
              : 'cursor-default'}"
            onclick={() => {
              selectedImageId = img.id;
              emitParam(props['param'], img.id);
            }}
          >
            <div class="flex min-w-0 flex-col gap-0.5">
              <span class="truncate font-mono font-medium text-foreground">
                {img.imageRef}
              </span>
              <span class="font-mono text-[11px] text-muted-foreground">
                critFixable {img.criticalFixable} · epss {img.maxEpssPct}% · kev {img.kevMatchedCount}
              </span>
            </div>
            <span
              class="shrink-0 rounded-[2px] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase {toneBadge(img.posture, 'gate-passed-clean', 'vex-triaged-watch')}"
            >
              {img.posture}
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{/if}
