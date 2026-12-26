<script lang="ts">
  import type { SurfaceWidgetRendererProps } from '../render-catalog.js';
  import {
    computeArgoRolloutsCanarySummary,
    computeBentoMlAdaptiveBatchSummary,
    computeTypesenseShardMemorySummary,
    computeVaultLeaseRenewalDriftSummary,
    type ArgoRolloutsCanaryAnalysisCardWidgetProps,
    type BentoMlAdaptiveBatchLatencyCardWidgetProps,
    type TypesenseShardMemoryDriftCardWidgetProps,
    type VaultLeaseRenewalDriftCardWidgetProps,
  } from '../typesense-bentoml-argo-vault-definitions.js';

  let {
    widgetId = '',
    widgetType = '',
    props,
    onSubmitValues,
  }: SurfaceWidgetRendererProps = $props();

  let selectedShardId = $state('');
  let shardFilter = $state<'all' | 'pressured' | 'healthy'>('all');
  let selectedRunnerId = $state('');
  let runnerFilter = $state<'all' | 'shedding' | 'optimal'>('all');
  let selectedRolloutId = $state('');
  let rolloutFilter = $state<'all' | 'aborted' | 'verified'>('all');
  let selectedMountId = $state('');
  let mountFilter = $state<'all' | 'expiring' | 'renewed'>('all');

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

{#if widgetType === 'typesense-shard-memory-drift-card'}
  {@const hasParam =
    typeof props['param'] === 'string' && props['param'].length > 0}
  {@const actionLabel =
    typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasActionParam =
    typeof props['actionParam'] === 'string' && props['actionParam'].length > 0}
  {@const shards = (Array.isArray(props['shards'])
    ? props['shards']
    : []) as TypesenseShardMemoryDriftCardWidgetProps['shards']}
  {@const summary = computeTypesenseShardMemorySummary(shards)}
  {@const visibleShards = shards.filter((s) =>
    shardFilter === 'all'
      ? true
      : shardFilter === 'healthy'
        ? s.posture === 'ram-index-headroom-healthy'
        : s.posture !== 'ram-index-headroom-healthy',
  )}

  <section
    class="flex flex-col gap-3 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
    data-surface-widget="typesense-shard-memory-drift-card"
    data-widget-id={widgetId}
    data-testid="surface-typesense-shard-memory-drift-card"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-col gap-0.5">
        <h3 class="m-0 text-sm font-semibold text-foreground">{title}</h3>
        <span class="font-mono text-xs text-muted-foreground">
          pressured {summary.pressuredShardCount}/{summary.shardCount} · peakRam {summary.peakRamUsedPct}% · queuedBatches {summary.totalQueuedWriteBatches}
        </span>
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'pressured', 'healthy'] as const as mode (mode)}
          <button
            type="button"
            data-testid="typesense-filter-{mode}"
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase transition-colors {shardFilter === mode
              ? 'border-primary bg-primary/12 text-primary'
              : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground'}"
            onclick={() => (shardFilter = mode)}
          >
            {mode}
          </button>
        {/each}
        {#if actionLabel && hasActionParam}
          <button
            type="button"
            data-testid="typesense-action-btn"
            class="h-6 cursor-pointer rounded-[2px] border border-primary bg-primary px-2.5 text-xs font-medium text-primary-foreground"
            onclick={() =>
              emitParam(
                props['actionParam'],
                selectedShardId || 'compact-typesense-shard',
              )}
          >
            {actionLabel}
          </button>
        {/if}
      </div>
    </header>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visibleShards as sh (sh.id)}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="typesense-item-{sh.id}"
            class="flex w-full items-center justify-between gap-2 rounded-[2px] border px-2.5 py-2 text-start text-xs transition-colors {selectedShardId === sh.id
              ? 'border-primary bg-primary/10'
              : 'border-border bg-background hover:bg-muted/40'} {hasParam
              ? 'cursor-pointer'
              : 'cursor-default'}"
            onclick={() => {
              selectedShardId = sh.id;
              emitParam(props['param'], sh.id);
            }}
          >
            <div class="flex min-w-0 flex-col gap-0.5">
              <span class="truncate font-mono font-medium text-foreground">
                {sh.collectionShard}
              </span>
              <span class="font-mono text-[11px] text-muted-foreground">
                ram {sh.ramUsedPct}% · queue {sh.queuedWriteBatches} · raftLag {sh.raftPeerLagDocs}
              </span>
            </div>
            <span
              class="shrink-0 rounded-[2px] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase {toneBadge(sh.posture, 'ram-index-headroom-healthy', 'out-of-memory-threshold-watch')}"
            >
              {sh.posture}
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'bentoml-adaptive-batch-latency-card'}
  {@const hasParam =
    typeof props['param'] === 'string' && props['param'].length > 0}
  {@const actionLabel =
    typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasActionParam =
    typeof props['actionParam'] === 'string' && props['actionParam'].length > 0}
  {@const runners = (Array.isArray(props['runners'])
    ? props['runners']
    : []) as BentoMlAdaptiveBatchLatencyCardWidgetProps['runners']}
  {@const summary = computeBentoMlAdaptiveBatchSummary(runners)}
  {@const visibleRunners = runners.filter((r) =>
    runnerFilter === 'all'
      ? true
      : runnerFilter === 'optimal'
        ? r.posture === 'adaptive-window-optimal'
        : r.posture !== 'adaptive-window-optimal',
  )}

  <section
    class="flex flex-col gap-3 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
    data-surface-widget="bentoml-adaptive-batch-latency-card"
    data-widget-id={widgetId}
    data-testid="surface-bentoml-adaptive-batch-latency-card"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-col gap-0.5">
        <h3 class="m-0 text-sm font-semibold text-foreground">{title}</h3>
        <span class="font-mono text-xs text-muted-foreground">
          shedding {summary.sheddingRunnerCount}/{summary.runnerCount} · peakWait {summary.peakBatchWaitMs}ms · shed {summary.totalShedPerMin}/m
        </span>
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'shedding', 'optimal'] as const as mode (mode)}
          <button
            type="button"
            data-testid="bentoml-filter-{mode}"
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase transition-colors {runnerFilter === mode
              ? 'border-primary bg-primary/12 text-primary'
              : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground'}"
            onclick={() => (runnerFilter = mode)}
          >
            {mode}
          </button>
        {/each}
        {#if actionLabel && hasActionParam}
          <button
            type="button"
            data-testid="bentoml-action-btn"
            class="h-6 cursor-pointer rounded-[2px] border border-primary bg-primary px-2.5 text-xs font-medium text-primary-foreground"
            onclick={() =>
              emitParam(
                props['actionParam'],
                selectedRunnerId || 'recalibrate-bento-cork',
              )}
          >
            {actionLabel}
          </button>
        {/if}
      </div>
    </header>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visibleRunners as rn (rn.id)}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="bentoml-item-{rn.id}"
            class="flex w-full items-center justify-between gap-2 rounded-[2px] border px-2.5 py-2 text-start text-xs transition-colors {selectedRunnerId === rn.id
              ? 'border-primary bg-primary/10'
              : 'border-border bg-background hover:bg-muted/40'} {hasParam
              ? 'cursor-pointer'
              : 'cursor-default'}"
            onclick={() => {
              selectedRunnerId = rn.id;
              emitParam(props['param'], rn.id);
            }}
          >
            <div class="flex min-w-0 flex-col gap-0.5">
              <span class="truncate font-mono font-medium text-foreground">
                {rn.runnerService}
              </span>
              <span class="font-mono text-[11px] text-muted-foreground">
                wait {rn.p99BatchWaitMs}ms · effBatch {rn.effectiveBatchSize} · shed {rn.shedRequestsPerMin}/m
              </span>
            </div>
            <span
              class="shrink-0 rounded-[2px] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase {toneBadge(rn.posture, 'adaptive-window-optimal', 'max-latency-padding-watch')}"
            >
              {rn.posture}
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'argo-rollouts-canary-analysis-card'}
  {@const hasParam =
    typeof props['param'] === 'string' && props['param'].length > 0}
  {@const actionLabel =
    typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasActionParam =
    typeof props['actionParam'] === 'string' && props['actionParam'].length > 0}
  {@const rollouts = (Array.isArray(props['rollouts'])
    ? props['rollouts']
    : []) as ArgoRolloutsCanaryAnalysisCardWidgetProps['rollouts']}
  {@const summary = computeArgoRolloutsCanarySummary(rollouts)}
  {@const visibleRollouts = rollouts.filter((ro) =>
    rolloutFilter === 'all'
      ? true
      : rolloutFilter === 'verified'
        ? ro.posture === 'canary-analysis-slo-verified'
        : ro.posture !== 'canary-analysis-slo-verified',
  )}

  <section
    class="flex flex-col gap-3 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
    data-surface-widget="argo-rollouts-canary-analysis-card"
    data-widget-id={widgetId}
    data-testid="surface-argo-rollouts-canary-analysis-card"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-col gap-0.5">
        <h3 class="m-0 text-sm font-semibold text-foreground">{title}</h3>
        <span class="font-mono text-xs text-muted-foreground">
          pausedOrAborted {summary.pausedOrAbortedCount}/{summary.rolloutCount} · failedRuns {summary.totalFailedAnalysisRuns} · peakErrDelta {summary.peakErrorRateDeltaPct}%
        </span>
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'aborted', 'verified'] as const as mode (mode)}
          <button
            type="button"
            data-testid="argo-filter-{mode}"
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase transition-colors {rolloutFilter === mode
              ? 'border-primary bg-primary/12 text-primary'
              : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground'}"
            onclick={() => (rolloutFilter = mode)}
          >
            {mode}
          </button>
        {/each}
        {#if actionLabel && hasActionParam}
          <button
            type="button"
            data-testid="argo-action-btn"
            class="h-6 cursor-pointer rounded-[2px] border border-primary bg-primary px-2.5 text-xs font-medium text-primary-foreground"
            onclick={() =>
              emitParam(
                props['actionParam'],
                selectedRolloutId || 'abort-argo-canary',
              )}
          >
            {actionLabel}
          </button>
        {/if}
      </div>
    </header>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visibleRollouts as ro (ro.id)}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="argo-item-{ro.id}"
            class="flex w-full items-center justify-between gap-2 rounded-[2px] border px-2.5 py-2 text-start text-xs transition-colors {selectedRolloutId === ro.id
              ? 'border-primary bg-primary/10'
              : 'border-border bg-background hover:bg-muted/40'} {hasParam
              ? 'cursor-pointer'
              : 'cursor-default'}"
            onclick={() => {
              selectedRolloutId = ro.id;
              emitParam(props['param'], ro.id);
            }}
          >
            <div class="flex min-w-0 flex-col gap-0.5">
              <span class="truncate font-mono font-medium text-foreground">
                {ro.rolloutName}
              </span>
              <span class="font-mono text-[11px] text-muted-foreground">
                weight {ro.canaryWeightPct}% · failedRuns {ro.failedAnalysisRuns} · errDelta +{ro.errorRateDeltaPct}%
              </span>
            </div>
            <span
              class="shrink-0 rounded-[2px] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase {toneBadge(ro.posture, 'canary-analysis-slo-verified', 'inconclusive-metric-pause-watch')}"
            >
              {ro.posture}
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'vault-lease-renewal-drift-card'}
  {@const hasParam =
    typeof props['param'] === 'string' && props['param'].length > 0}
  {@const actionLabel =
    typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasActionParam =
    typeof props['actionParam'] === 'string' && props['actionParam'].length > 0}
  {@const mounts = (Array.isArray(props['mounts'])
    ? props['mounts']
    : []) as VaultLeaseRenewalDriftCardWidgetProps['mounts']}
  {@const summary = computeVaultLeaseRenewalDriftSummary(mounts)}
  {@const visibleMounts = mounts.filter((m) =>
    mountFilter === 'all'
      ? true
      : mountFilter === 'renewed'
        ? m.posture === 'dynamic-lease-auto-renewed'
        : m.posture !== 'dynamic-lease-auto-renewed',
  )}

  <section
    class="flex flex-col gap-3 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
    data-surface-widget="vault-lease-renewal-drift-card"
    data-widget-id={widgetId}
    data-testid="surface-vault-lease-renewal-drift-card"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-col gap-0.5">
        <h3 class="m-0 text-sm font-semibold text-foreground">{title}</h3>
        <span class="font-mono text-xs text-muted-foreground">
          risk {summary.riskMountCount}/{summary.mountCount} · minTtl {summary.minRemainingTtlSec}s · revQueue {summary.totalPendingRevocations}
        </span>
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'expiring', 'renewed'] as const as mode (mode)}
          <button
            type="button"
            data-testid="vault-filter-{mode}"
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase transition-colors {mountFilter === mode
              ? 'border-primary bg-primary/12 text-primary'
              : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground'}"
            onclick={() => (mountFilter = mode)}
          >
            {mode}
          </button>
        {/each}
        {#if actionLabel && hasActionParam}
          <button
            type="button"
            data-testid="vault-action-btn"
            class="h-6 cursor-pointer rounded-[2px] border border-primary bg-primary px-2.5 text-xs font-medium text-primary-foreground"
            onclick={() =>
              emitParam(
                props['actionParam'],
                selectedMountId || 'rotate-vault-lease',
              )}
          >
            {actionLabel}
          </button>
        {/if}
      </div>
    </header>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visibleMounts as mt (mt.id)}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="vault-item-{mt.id}"
            class="flex w-full items-center justify-between gap-2 rounded-[2px] border px-2.5 py-2 text-start text-xs transition-colors {selectedMountId === mt.id
              ? 'border-primary bg-primary/10'
              : 'border-border bg-background hover:bg-muted/40'} {hasParam
              ? 'cursor-pointer'
              : 'cursor-default'}"
            onclick={() => {
              selectedMountId = mt.id;
              emitParam(props['param'], mt.id);
            }}
          >
            <div class="flex min-w-0 flex-col gap-0.5">
              <span class="truncate font-mono font-medium text-foreground">
                {mt.secretEngineMount}
              </span>
              <span class="font-mono text-[11px] text-muted-foreground">
                ttl {mt.remainingTtlSec}s · revQueue {mt.pendingRevocations} · jitterOk {String(mt.renewalJitterOk)}
              </span>
            </div>
            <span
              class="shrink-0 rounded-[2px] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase {toneBadge(mt.posture, 'dynamic-lease-auto-renewed', 'max-ttl-horizon-approaching-watch')}"
            >
              {mt.posture}
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{/if}
