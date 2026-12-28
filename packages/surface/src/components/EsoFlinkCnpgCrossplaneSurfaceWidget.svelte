<script lang="ts">
  import type { SurfaceWidgetRendererProps } from '../render-catalog.js';
  import {
    computeCnpgWalArchiveQuorumSummary,
    computeCrossplaneCompositionDriftSummary,
    computeExternalSecretsSyncDriftSummary,
    computeFlinkRocksdbSavepointBarrierSummary,
    type CnpgWalArchiveQuorumCardWidgetProps,
    type CrossplaneCompositionDriftCardWidgetProps,
    type ExternalSecretsSyncDriftCardWidgetProps,
    type FlinkRocksdbSavepointBarrierCardWidgetProps,
  } from '../eso-flink-cnpg-crossplane-definitions.js';

  let {
    widgetId = '',
    widgetType = '',
    props,
    onSubmitValues,
  }: SurfaceWidgetRendererProps = $props();

  let selectedSecretId = $state('');
  let secretFilter = $state<'all' | 'stale' | 'fresh'>('all');
  let selectedPipelineId = $state('');
  let pipelineFilter = $state<'all' | 'stalled' | 'aligned'>('all');
  let selectedClusterId = $state('');
  let clusterFilter = $state<'all' | 'degraded' | 'quorum'>('all');
  let selectedCompId = $state('');
  let compFilter = $state<'all' | 'drifted' | 'synced'>('all');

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

{#if widgetType === 'external-secrets-sync-drift-card'}
  {@const p = props as unknown as ExternalSecretsSyncDriftCardWidgetProps}
  {@const secrets = Array.isArray(p.secrets) ? p.secrets : []}
  {@const sum = computeExternalSecretsSyncDriftSummary(secrets)}
  {@const visible =
    secretFilter === 'all'
      ? secrets
      : secretFilter === 'stale'
        ? secrets.filter(
            (s) =>
              s.posture === 'secret-sync-error-or-auth-expired-risk' ||
              s.failedSyncAttempts > 0 ||
              s.staleSecretAgeMin >= 120,
          )
        : secrets.filter((s) => s.posture === 'eso-secret-synced-lease-fresh')}
  <section
    data-surface-widget="external-secrets-sync-drift-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-xs text-muted-foreground">
        risk {sum.syncRiskCount}/{sum.secretCount} · maxAge {sum.maxStaleAgeMin}m · syncFail {sum.totalFailedSyncs}
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-1.5" role="tablist">
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'stale', 'fresh'] as const as tab (tab)}
          <button
            type="button"
            role="tab"
            aria-selected={secretFilter === tab}
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase {secretFilter === tab ? 'border-primary bg-primary/12 text-primary' : 'border-border bg-muted/40 text-muted-foreground'}"
            onclick={() => (secretFilter = tab)}
          >
            {tab}
          </button>
        {/each}
      </div>
      {#if p.actionParam}
        <button
          type="button"
          class="h-6 cursor-pointer rounded-[2px] border border-primary bg-primary/10 px-2.5 font-mono text-[11px] font-medium text-primary"
          onclick={() => emitParam(p.actionParam, 'force-eso-reconcile')}
        >
          {p.actionLabel ?? 'Force Reconcile'}
        </button>
      {/if}
    </div>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visible as item (item.id)}
        <li>
          <button
            type="button"
            aria-pressed={selectedSecretId === item.id}
            class="flex w-full cursor-pointer flex-wrap items-center justify-between gap-2 rounded-[2px] border px-2.5 py-1.5 text-start text-xs {selectedSecretId === item.id ? 'border-primary bg-primary/8' : 'border-border bg-muted/20'}"
            onclick={() => {
              selectedSecretId = item.id;
              emitParam(p.param, item.namespaceSecretStore);
            }}
          >
            <span class="font-mono font-medium text-foreground">{item.namespaceSecretStore}</span>
            <span class="flex items-center gap-2 font-mono text-[11px] text-muted-foreground">
              <span>age {item.staleSecretAgeMin}m · fail {item.failedSyncAttempts} · 429s {item.provider429PerMin}/m</span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {toneBadge(item.posture, 'eso-secret-synced-lease-fresh', 'refresh-lag-or-provider-429-watch')}">
                {item.posture}
              </span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'flink-rocksdb-savepoint-barrier-card'}
  {@const p = props as unknown as FlinkRocksdbSavepointBarrierCardWidgetProps}
  {@const pipelines = Array.isArray(p.pipelines) ? p.pipelines : []}
  {@const sum = computeFlinkRocksdbSavepointBarrierSummary(pipelines)}
  {@const visible =
    pipelineFilter === 'all'
      ? pipelines
      : pipelineFilter === 'stalled'
        ? pipelines.filter(
            (x) =>
              x.posture === 'checkpoint-timeout-or-backpressure-stall-risk' ||
              x.failedCheckpoints > 0 ||
              x.backpressureRatioPct >= 80,
          )
        : pipelines.filter((x) => x.posture === 'exactly-once-barriers-aligned-healthy')}
  <section
    data-surface-widget="flink-rocksdb-savepoint-barrier-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-xs text-muted-foreground">
        stalled {sum.stalledRiskCount}/{sum.pipelineCount} · maxBP {sum.maxBackpressurePct}% · ckptFail {sum.totalFailedCheckpoints}
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-1.5" role="tablist">
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'stalled', 'aligned'] as const as tab (tab)}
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
          onclick={() => emitParam(p.actionParam, 'trigger-savepoint')}
        >
          {p.actionLabel ?? 'Trigger Savepoint'}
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
              emitParam(p.param, item.jobOperatorPipeline);
            }}
          >
            <span class="font-mono font-medium text-foreground">{item.jobOperatorPipeline}</span>
            <span class="flex items-center gap-2 font-mono text-[11px] text-muted-foreground">
              <span>bp {item.backpressureRatioPct}% · ckptFail {item.failedCheckpoints} · state {item.stateSizeGib}GiB</span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {toneBadge(item.posture, 'exactly-once-barriers-aligned-healthy', 'barrier-skew-or-rocksdb-growth-watch')}">
                {item.posture}
              </span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'cnpg-wal-archive-quorum-card'}
  {@const p = props as unknown as CnpgWalArchiveQuorumCardWidgetProps}
  {@const clusters = Array.isArray(p.clusters) ? p.clusters : []}
  {@const sum = computeCnpgWalArchiveQuorumSummary(clusters)}
  {@const visible =
    clusterFilter === 'all'
      ? clusters
      : clusterFilter === 'degraded'
        ? clusters.filter(
            (c) =>
              c.posture === 'quorum-degraded-or-archive-stalled-risk' ||
              c.syncStandbysReady < 1 ||
              c.walArchiveBacklogFiles >= 64,
          )
        : clusters.filter((c) => c.posture === 'quorum-sync-wal-archived-healthy')}
  <section
    data-surface-widget="cnpg-wal-archive-quorum-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-xs text-muted-foreground">
        risk {sum.quorumOrArchiveRiskCount}/{sum.clusterCount} · walQueue {sum.totalWalBacklogFiles} · maxLag {sum.maxReplayLagMb}MB
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-1.5" role="tablist">
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'degraded', 'quorum'] as const as tab (tab)}
          <button
            type="button"
            role="tab"
            aria-selected={clusterFilter === tab}
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase {clusterFilter === tab ? 'border-primary bg-primary/12 text-primary' : 'border-border bg-muted/40 text-muted-foreground'}"
            onclick={() => (clusterFilter = tab)}
          >
            {tab}
          </button>
        {/each}
      </div>
      {#if p.actionParam}
        <button
          type="button"
          class="h-6 cursor-pointer rounded-[2px] border border-primary bg-primary/10 px-2.5 font-mono text-[11px] font-medium text-primary"
          onclick={() => emitParam(p.actionParam, 'verify-wal-backup')}
        >
          {p.actionLabel ?? 'Verify WAL Archive'}
        </button>
      {/if}
    </div>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visible as item (item.id)}
        <li>
          <button
            type="button"
            aria-pressed={selectedClusterId === item.id}
            class="flex w-full cursor-pointer flex-wrap items-center justify-between gap-2 rounded-[2px] border px-2.5 py-1.5 text-start text-xs {selectedClusterId === item.id ? 'border-primary bg-primary/8' : 'border-border bg-muted/20'}"
            onclick={() => {
              selectedClusterId = item.id;
              emitParam(p.param, item.clusterPrimaryStandby);
            }}
          >
            <span class="font-mono font-medium text-foreground">{item.clusterPrimaryStandby}</span>
            <span class="flex items-center gap-2 font-mono text-[11px] text-muted-foreground">
              <span>sync {item.syncStandbysReady} · wal {item.walArchiveBacklogFiles} · lag {item.replayLagMb}MB</span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {toneBadge(item.posture, 'quorum-sync-wal-archived-healthy', 'wal-queue-or-replica-replay-watch')}">
                {item.posture}
              </span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'crossplane-composition-drift-card'}
  {@const p = props as unknown as CrossplaneCompositionDriftCardWidgetProps}
  {@const comps = Array.isArray(p.compositions) ? p.compositions : []}
  {@const sum = computeCrossplaneCompositionDriftSummary(comps)}
  {@const visible =
    compFilter === 'all'
      ? comps
      : compFilter === 'drifted'
        ? comps.filter(
            (x) =>
              x.posture === 'managed-resource-drift-or-orphan-risk' ||
              x.driftedManagedResources > 0 ||
              x.providerApiErrors > 0,
          )
        : comps.filter((x) => x.posture === 'composition-synced-managed-ready')}
  <section
    data-surface-widget="crossplane-composition-drift-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-xs text-muted-foreground">
        drift {sum.driftOrErrorRiskCount}/{sum.compositionCount} · mrDrift {sum.totalDriftedManaged} · apiErr {sum.totalProviderErrors}
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-1.5" role="tablist">
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'drifted', 'synced'] as const as tab (tab)}
          <button
            type="button"
            role="tab"
            aria-selected={compFilter === tab}
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase {compFilter === tab ? 'border-primary bg-primary/12 text-primary' : 'border-border bg-muted/40 text-muted-foreground'}"
            onclick={() => (compFilter = tab)}
          >
            {tab}
          </button>
        {/each}
      </div>
      {#if p.actionParam}
        <button
          type="button"
          class="h-6 cursor-pointer rounded-[2px] border border-primary bg-primary/10 px-2.5 font-mono text-[11px] font-medium text-primary"
          onclick={() => emitParam(p.actionParam, 'reconcile-compositions')}
        >
          {p.actionLabel ?? 'Reconcile Compositions'}
        </button>
      {/if}
    </div>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visible as item (item.id)}
        <li>
          <button
            type="button"
            aria-pressed={selectedCompId === item.id}
            class="flex w-full cursor-pointer flex-wrap items-center justify-between gap-2 rounded-[2px] border px-2.5 py-1.5 text-start text-xs {selectedCompId === item.id ? 'border-primary bg-primary/8' : 'border-border bg-muted/20'}"
            onclick={() => {
              selectedCompId = item.id;
              emitParam(p.param, item.claimCompositionTarget);
            }}
          >
            <span class="font-mono font-medium text-foreground">{item.claimCompositionTarget}</span>
            <span class="flex items-center gap-2 font-mono text-[11px] text-muted-foreground">
              <span>mrDrift {item.driftedManagedResources} · apiErr {item.providerApiErrors} · age {item.reconcileAgeMin}m</span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {toneBadge(item.posture, 'composition-synced-managed-ready', 'reconcile-backoff-or-patch-watch')}">
                {item.posture}
              </span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{/if}
