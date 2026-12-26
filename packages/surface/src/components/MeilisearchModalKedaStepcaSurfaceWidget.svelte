<script lang="ts">
  import type { SurfaceWidgetRendererProps } from '../render-catalog.js';
  import {
    computeKedaScaledObjectLagSummary,
    computeMeilisearchIndexerTaskSummary,
    computeModalContainerColdStartSummary,
    computeStepcaAcmeRenewalDriftSummary,
    type KedaScaledObjectLagCardWidgetProps,
    type MeilisearchIndexerTaskLagCardWidgetProps,
    type ModalContainerColdStartCardWidgetProps,
    type StepcaAcmeRenewalDriftCardWidgetProps,
  } from '../meilisearch-modal-keda-stepca-definitions.js';

  let {
    widgetId = '',
    widgetType = '',
    props,
    onSubmitValues,
  }: SurfaceWidgetRendererProps = $props();

  let selectedIndexId = $state('');
  let indexFilter = $state<'all' | 'stalled' | 'drained'>('all');
  let selectedPoolId = $state('');
  let poolFilter = $state<'all' | 'cold' | 'warm'>('all');
  let selectedScalerId = $state('');
  let scalerFilter = $state<'all' | 'saturated' | 'proportional'>('all');
  let selectedProvId = $state('');
  let provFilter = $state<'all' | 'expiring' | 'rotated'>('all');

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

{#if widgetType === 'meilisearch-indexer-task-lag-card'}
  {@const hasParam =
    typeof props['param'] === 'string' && props['param'].length > 0}
  {@const actionLabel =
    typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasActionParam =
    typeof props['actionParam'] === 'string' && props['actionParam'].length > 0}
  {@const indexes = (Array.isArray(props['indexes'])
    ? props['indexes']
    : []) as MeilisearchIndexerTaskLagCardWidgetProps['indexes']}
  {@const summary = computeMeilisearchIndexerTaskSummary(indexes)}
  {@const visibleIndexes = indexes.filter((idx) =>
    indexFilter === 'all'
      ? true
      : indexFilter === 'drained'
        ? idx.posture === 'autobatch-queue-drained'
        : idx.posture !== 'autobatch-queue-drained',
  )}

  <section
    class="flex flex-col gap-3 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
    data-surface-widget="meilisearch-indexer-task-lag-card"
    data-widget-id={widgetId}
    data-testid="surface-meilisearch-indexer-task-lag-card"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-col gap-0.5">
        <h3 class="m-0 text-sm font-semibold text-foreground">{title}</h3>
        <span class="font-mono text-xs text-muted-foreground">
          stalled {summary.stalledIndexCount}/{summary.indexCount} · enqueued {summary.totalEnqueuedTasks} · peakAge {summary.peakOldestTaskAgeSec}s
        </span>
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'stalled', 'drained'] as const as mode (mode)}
          <button
            type="button"
            data-testid="meilisearch-filter-{mode}"
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase transition-colors {indexFilter === mode
              ? 'border-primary bg-primary/12 text-primary'
              : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground'}"
            onclick={() => (indexFilter = mode)}
          >
            {mode}
          </button>
        {/each}
        {#if actionLabel && hasActionParam}
          <button
            type="button"
            data-testid="meilisearch-action-btn"
            class="h-6 cursor-pointer rounded-[2px] border border-primary bg-primary px-2.5 text-xs font-medium text-primary-foreground"
            onclick={() =>
              emitParam(
                props['actionParam'],
                selectedIndexId || 'compact-meilisearch-lmdb',
              )}
          >
            {actionLabel}
          </button>
        {/if}
      </div>
    </header>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visibleIndexes as idx (idx.id)}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="meilisearch-item-{idx.id}"
            class="flex w-full items-center justify-between gap-2 rounded-[2px] border px-2.5 py-2 text-start text-xs transition-colors {selectedIndexId === idx.id
              ? 'border-primary bg-primary/10'
              : 'border-border bg-background hover:bg-muted/40'} {hasParam
              ? 'cursor-pointer'
              : 'cursor-default'}"
            onclick={() => {
              selectedIndexId = idx.id;
              emitParam(props['param'], idx.id);
            }}
          >
            <div class="flex min-w-0 flex-col gap-0.5">
              <span class="truncate font-mono font-medium text-foreground">
                {idx.indexUid}
              </span>
              <span class="font-mono text-[11px] text-muted-foreground">
                tasks {idx.enqueuedTasks} · oldest {idx.oldestTaskAgeSec}s · lmdb {idx.lmdbUsedPct}%
              </span>
            </div>
            <span
              class="shrink-0 rounded-[2px] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase {toneBadge(idx.posture, 'autobatch-queue-drained', 'lmdb-mmap-compaction-watch')}"
            >
              {idx.posture}
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'modal-container-cold-start-card'}
  {@const hasParam =
    typeof props['param'] === 'string' && props['param'].length > 0}
  {@const actionLabel =
    typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasActionParam =
    typeof props['actionParam'] === 'string' && props['actionParam'].length > 0}
  {@const pools = (Array.isArray(props['pools'])
    ? props['pools']
    : []) as ModalContainerColdStartCardWidgetProps['pools']}
  {@const summary = computeModalContainerColdStartSummary(pools)}
  {@const visiblePools = pools.filter((pl) =>
    poolFilter === 'all'
      ? true
      : poolFilter === 'warm'
        ? pl.posture === 'memory-snapshot-warm-pool'
        : pl.posture !== 'memory-snapshot-warm-pool',
  )}

  <section
    class="flex flex-col gap-3 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
    data-surface-widget="modal-container-cold-start-card"
    data-widget-id={widgetId}
    data-testid="surface-modal-container-cold-start-card"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-col gap-0.5">
        <h3 class="m-0 text-sm font-semibold text-foreground">{title}</h3>
        <span class="font-mono text-xs text-muted-foreground">
          coldSpike {summary.coldSpikePoolCount}/{summary.poolCount} · peakCold {summary.peakColdStartMs}ms · warmBuffers {summary.totalWarmBufferContainers}
        </span>
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'cold', 'warm'] as const as mode (mode)}
          <button
            type="button"
            data-testid="modal-filter-{mode}"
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
            data-testid="modal-action-btn"
            class="h-6 cursor-pointer rounded-[2px] border border-primary bg-primary px-2.5 text-xs font-medium text-primary-foreground"
            onclick={() =>
              emitParam(
                props['actionParam'],
                selectedPoolId || 'refresh-memory-snapshot',
              )}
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
            data-testid="modal-item-{pl.id}"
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
                {pl.functionPool}
              </span>
              <span class="font-mono text-[11px] text-muted-foreground">
                p95Cold {pl.p95ColdStartMs}ms · warm {pl.warmBufferContainers} · snapHit {pl.snapshotRestoreHitPct}%
              </span>
            </div>
            <span
              class="shrink-0 rounded-[2px] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase {toneBadge(pl.posture, 'memory-snapshot-warm-pool', 'image-layer-hydrate-watch')}"
            >
              {pl.posture}
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'keda-scaled-object-lag-card'}
  {@const hasParam =
    typeof props['param'] === 'string' && props['param'].length > 0}
  {@const actionLabel =
    typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasActionParam =
    typeof props['actionParam'] === 'string' && props['actionParam'].length > 0}
  {@const scalers = (Array.isArray(props['scalers'])
    ? props['scalers']
    : []) as KedaScaledObjectLagCardWidgetProps['scalers']}
  {@const summary = computeKedaScaledObjectLagSummary(scalers)}
  {@const visibleScalers = scalers.filter((sc) =>
    scalerFilter === 'all'
      ? true
      : scalerFilter === 'proportional'
        ? sc.posture === 'event-scaler-proportional'
        : sc.posture !== 'event-scaler-proportional',
  )}

  <section
    class="flex flex-col gap-3 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
    data-surface-widget="keda-scaled-object-lag-card"
    data-widget-id={widgetId}
    data-testid="surface-keda-scaled-object-lag-card"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-col gap-0.5">
        <h3 class="m-0 text-sm font-semibold text-foreground">{title}</h3>
        <span class="font-mono text-xs text-muted-foreground">
          saturated {summary.saturatedScalerCount}/{summary.scalerCount} · peakLag {summary.peakTriggerLag} · activeReplicas {summary.totalActiveReplicas}
        </span>
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'saturated', 'proportional'] as const as mode (mode)}
          <button
            type="button"
            data-testid="keda-filter-{mode}"
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase transition-colors {scalerFilter === mode
              ? 'border-primary bg-primary/12 text-primary'
              : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground'}"
            onclick={() => (scalerFilter = mode)}
          >
            {mode}
          </button>
        {/each}
        {#if actionLabel && hasActionParam}
          <button
            type="button"
            data-testid="keda-action-btn"
            class="h-6 cursor-pointer rounded-[2px] border border-primary bg-primary px-2.5 text-xs font-medium text-primary-foreground"
            onclick={() =>
              emitParam(
                props['actionParam'],
                selectedScalerId || 'raise-keda-max-replicas',
              )}
          >
            {actionLabel}
          </button>
        {/if}
      </div>
    </header>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visibleScalers as sc (sc.id)}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="keda-item-{sc.id}"
            class="flex w-full items-center justify-between gap-2 rounded-[2px] border px-2.5 py-2 text-start text-xs transition-colors {selectedScalerId === sc.id
              ? 'border-primary bg-primary/10'
              : 'border-border bg-background hover:bg-muted/40'} {hasParam
              ? 'cursor-pointer'
              : 'cursor-default'}"
            onclick={() => {
              selectedScalerId = sc.id;
              emitParam(props['param'], sc.id);
            }}
          >
            <div class="flex min-w-0 flex-col gap-0.5">
              <span class="truncate font-mono font-medium text-foreground">
                {sc.scaledObjectName}
              </span>
              <span class="font-mono text-[11px] text-muted-foreground">
                lag {sc.triggerLagMetric} · replicas {sc.activeReplicas}/{sc.maxReplicaCount}
              </span>
            </div>
            <span
              class="shrink-0 rounded-[2px] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase {toneBadge(sc.posture, 'event-scaler-proportional', 'cooldown-thrash-or-fallback-watch')}"
            >
              {sc.posture}
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'stepca-acme-renewal-drift-card'}
  {@const hasParam =
    typeof props['param'] === 'string' && props['param'].length > 0}
  {@const actionLabel =
    typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasActionParam =
    typeof props['actionParam'] === 'string' && props['actionParam'].length > 0}
  {@const provisioners = (Array.isArray(props['provisioners'])
    ? props['provisioners']
    : []) as StepcaAcmeRenewalDriftCardWidgetProps['provisioners']}
  {@const summary = computeStepcaAcmeRenewalDriftSummary(provisioners)}
  {@const visibleProvisioners = provisioners.filter((pv) =>
    provFilter === 'all'
      ? true
      : provFilter === 'rotated'
        ? pv.posture === 'short-lived-mtls-auto-rotated'
        : pv.posture !== 'short-lived-mtls-auto-rotated',
  )}

  <section
    class="flex flex-col gap-3 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
    data-surface-widget="stepca-acme-renewal-drift-card"
    data-widget-id={widgetId}
    data-testid="surface-stepca-acme-renewal-drift-card"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-col gap-0.5">
        <h3 class="m-0 text-sm font-semibold text-foreground">{title}</h3>
        <span class="font-mono text-xs text-muted-foreground">
          risk {summary.riskProvisionerCount}/{summary.provisionerCount} · minRem {summary.minCertRemainingHours}h · failed1h {summary.totalFailedAcmeOrders1h}
        </span>
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'expiring', 'rotated'] as const as mode (mode)}
          <button
            type="button"
            data-testid="stepca-filter-{mode}"
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase transition-colors {provFilter === mode
              ? 'border-primary bg-primary/12 text-primary'
              : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground'}"
            onclick={() => (provFilter = mode)}
          >
            {mode}
          </button>
        {/each}
        {#if actionLabel && hasActionParam}
          <button
            type="button"
            data-testid="stepca-action-btn"
            class="h-6 cursor-pointer rounded-[2px] border border-primary bg-primary px-2.5 text-xs font-medium text-primary-foreground"
            onclick={() =>
              emitParam(
                props['actionParam'],
                selectedProvId || 'force-acme-ari-renew',
              )}
          >
            {actionLabel}
          </button>
        {/if}
      </div>
    </header>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visibleProvisioners as pv (pv.id)}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="stepca-item-{pv.id}"
            class="flex w-full items-center justify-between gap-2 rounded-[2px] border px-2.5 py-2 text-start text-xs transition-colors {selectedProvId === pv.id
              ? 'border-primary bg-primary/10'
              : 'border-border bg-background hover:bg-muted/40'} {hasParam
              ? 'cursor-pointer'
              : 'cursor-default'}"
            onclick={() => {
              selectedProvId = pv.id;
              emitParam(props['param'], pv.id);
            }}
          >
            <div class="flex min-w-0 flex-col gap-0.5">
              <span class="truncate font-mono font-medium text-foreground">
                {pv.provisionerName}
              </span>
              <span class="font-mono text-[11px] text-muted-foreground">
                rem {pv.minCertRemainingHours}h · failed1h {pv.failedAcmeOrders1h} · ocspOk {String(pv.ocspStaplingHealthy)}
              </span>
            </div>
            <span
              class="shrink-0 rounded-[2px] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase {toneBadge(pv.posture, 'short-lived-mtls-auto-rotated', 'ari-window-challenge-watch')}"
            >
              {pv.posture}
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{/if}
