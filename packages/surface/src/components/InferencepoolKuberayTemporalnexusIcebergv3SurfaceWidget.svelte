<script lang="ts">
  import type { SurfaceWidgetRendererProps } from '../render-catalog.js';
  import {
    computeGatewayInferencepoolEppKvRoutingSummary,
    computeIcebergV3DeletionVectorManifestHealthSummary,
    computeKuberayServeGcsAutoscalingHealthSummary,
    computeTemporalStickyCacheNexusBacklogSummary,
    type GatewayInferencepoolEppKvRoutingCardWidgetProps,
    type IcebergV3DeletionVectorManifestHealthCardWidgetProps,
    type KuberayServeGcsAutoscalingHealthCardWidgetProps,
    type TemporalStickyCacheNexusBacklogCardWidgetProps,
  } from '../inferencepool-kuberay-temporalnexus-icebergv3-definitions.js';

  let {
    widgetId = '',
    widgetType = '',
    props,
    onSubmitValues,
  }: SurfaceWidgetRendererProps = $props();

  let selectedEppId = $state('');
  let eppFilter = $state<'all' | 'kv-risk' | 'healthy'>('all');
  let selectedRayId = $state('');
  let rayFilter = $state<'all' | 'gcs-risk' | 'damped'>('all');
  let selectedTmpId = $state('');
  let tmpFilter = $state<'all' | 'replay-risk' | 'warm'>('all');
  let selectedIceId = $state('');
  let iceFilter = $state<'all' | 'manifest-risk' | 'compacted'>('all');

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

{#if widgetType === 'gateway-inferencepool-epp-kv-routing-card'}
  {@const p = props as unknown as GatewayInferencepoolEppKvRoutingCardWidgetProps}
  {@const pools = Array.isArray(p.pools) ? p.pools : []}
  {@const summary = computeGatewayInferencepoolEppKvRoutingSummary(pools)}
  {@const visible = pools.filter((it) =>
    eppFilter === 'all'
      ? true
      : eppFilter === 'kv-risk'
        ? it.posture !== 'epp-kv-prefix-balanced-objective-slo-healthy'
        : it.posture === 'epp-kv-prefix-balanced-objective-slo-healthy',
  )}
  <section
    data-surface-widget="gateway-inferencepool-epp-kv-routing-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[4px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-[11px] text-muted-foreground">
        pools={summary.poolCount} · risk={summary.kvSaturatedOrHolStallRiskCount} · maxKv={summary.maxAvgKvCacheUtilizationPct}%
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-1">
        {#each ['all', 'kv-risk', 'healthy'] as const as mode (mode)}
          <button
            type="button"
            class="h-6 cursor-pointer rounded-[2px] border border-border px-2 text-[11px] {eppFilter === mode ? 'bg-primary/15 text-primary' : 'bg-muted/45 text-muted-foreground'}"
            onclick={() => (eppFilter = mode)}
          >
            {mode}
          </button>
        {/each}
      </div>
      {#if p.actionLabel}
        <button
          type="button"
          class="h-6 cursor-pointer rounded-[2px] border border-primary/40 bg-primary/12 px-2.5 text-[11px] font-medium text-primary hover:bg-primary/20"
          onclick={() => emitParam(p.actionParam ?? p.param, selectedEppId || 'rebalance-epp-kv-pool')}
        >
          {p.actionLabel}
        </button>
      {/if}
    </div>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visible as pool (pool.id)}
        <li class="flex flex-wrap items-center justify-between gap-2 rounded-[2px] border border-border bg-muted/25 px-2.5 py-1.5 text-xs">
          <button
            type="button"
            class="cursor-pointer border-0 bg-transparent p-0 text-start font-mono text-xs font-medium text-foreground hover:text-primary"
            onclick={() => {
              selectedEppId = pool.id;
              emitParam(p.param, pool.id);
            }}
          >
            {pool.poolObjectiveModelRoute}
          </button>
          <div class="flex items-center gap-2 font-mono text-[11px]">
            <span class="text-muted-foreground">kv {pool.avgKvCacheUtilizationPct}% · prefixHit {pool.prefixIndexerHitRatioPct}% · eppP99 {pool.eppSchedulerE2eP99Ms}ms</span>
            <span class="rounded-[2px] px-1.5 py-0.5 uppercase {toneBadge(pool.posture, 'epp-kv-prefix-balanced-objective-slo-healthy', 'kv-utilization-climb-or-pod-queue-skew-watch')}">
              {pool.posture}
            </span>
          </div>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'kuberay-serve-gcs-autoscaling-health-card'}
  {@const p = props as unknown as KuberayServeGcsAutoscalingHealthCardWidgetProps}
  {@const deployments = Array.isArray(p.deployments) ? p.deployments : []}
  {@const summary = computeKuberayServeGcsAutoscalingHealthSummary(deployments)}
  {@const visible = deployments.filter((it) =>
    rayFilter === 'all'
      ? true
      : rayFilter === 'gcs-risk'
        ? it.posture !== 'gcs-sentinel-quorum-healthy-damped-replicas'
        : it.posture === 'gcs-sentinel-quorum-healthy-damped-replicas',
  )}
  <section
    data-surface-widget="kuberay-serve-gcs-autoscaling-health-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[4px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-[11px] text-muted-foreground">
        deployments={summary.deploymentCount} · risk={summary.gcsOrReplicaChurnRiskCount} · maxRedis={summary.maxGcsRedisMemoryUsedPct}%
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-1">
        {#each ['all', 'gcs-risk', 'damped'] as const as mode (mode)}
          <button
            type="button"
            class="h-6 cursor-pointer rounded-[2px] border border-border px-2 text-[11px] {rayFilter === mode ? 'bg-primary/15 text-primary' : 'bg-muted/45 text-muted-foreground'}"
            onclick={() => (rayFilter = mode)}
          >
            {mode}
          </button>
        {/each}
      </div>
      {#if p.actionLabel}
        <button
          type="button"
          class="h-6 cursor-pointer rounded-[2px] border border-primary/40 bg-primary/12 px-2.5 text-[11px] font-medium text-primary hover:bg-primary/20"
          onclick={() => emitParam(p.actionParam ?? p.param, selectedRayId || 'stabilize-kuberay-gcs')}
        >
          {p.actionLabel}
        </button>
      {/if}
    </div>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visible as dep (dep.id)}
        <li class="flex flex-wrap items-center justify-between gap-2 rounded-[2px] border border-border bg-muted/25 px-2.5 py-1.5 text-xs">
          <button
            type="button"
            class="cursor-pointer border-0 bg-transparent p-0 text-start font-mono text-xs font-medium text-foreground hover:text-primary"
            onclick={() => {
              selectedRayId = dep.id;
              emitParam(p.param, dep.id);
            }}
          >
            {dep.rayServiceDeploymentCluster}
          </button>
          <div class="flex items-center gap-2 font-mono text-[11px]">
            <span class="text-muted-foreground">queued {dep.queuedQueriesCount} · starts {dep.replicaStartsPerMin}/m · gcsMem {dep.gcsRedisMemoryUsedPct}%</span>
            <span class="rounded-[2px] px-1.5 py-0.5 uppercase {toneBadge(dep.posture, 'gcs-sentinel-quorum-healthy-damped-replicas', 'queued-queries-climb-or-redis-backlog-watch')}">
              {dep.posture}
            </span>
          </div>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'temporal-sticky-cache-nexus-backlog-card'}
  {@const p = props as unknown as TemporalStickyCacheNexusBacklogCardWidgetProps}
  {@const taskQueues = Array.isArray(p.taskQueues) ? p.taskQueues : []}
  {@const summary = computeTemporalStickyCacheNexusBacklogSummary(taskQueues)}
  {@const visible = taskQueues.filter((it) =>
    tmpFilter === 'all'
      ? true
      : tmpFilter === 'replay-risk'
        ? it.posture !== 'sticky-cache-warm-nexus-codec-encrypted-healthy'
        : it.posture === 'sticky-cache-warm-nexus-codec-encrypted-healthy',
  )}
  <section
    data-surface-widget="temporal-sticky-cache-nexus-backlog-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[4px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-[11px] text-muted-foreground">
        queues={summary.taskQueueCount} · risk={summary.coldReplayOrReplicationRiskCount} · lockP99={summary.maxWorkflowLockUserLatencyP99Ms}ms
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-1">
        {#each ['all', 'replay-risk', 'warm'] as const as mode (mode)}
          <button
            type="button"
            class="h-6 cursor-pointer rounded-[2px] border border-border px-2 text-[11px] {tmpFilter === mode ? 'bg-primary/15 text-primary' : 'bg-muted/45 text-muted-foreground'}"
            onclick={() => (tmpFilter = mode)}
          >
            {mode}
          </button>
        {/each}
      </div>
      {#if p.actionLabel}
        <button
          type="button"
          class="h-6 cursor-pointer rounded-[2px] border border-primary/40 bg-primary/12 px-2.5 text-[11px] font-medium text-primary hover:bg-primary/20"
          onclick={() => emitParam(p.actionParam ?? p.param, selectedTmpId || 'resize-temporal-sticky-cache')}
        >
          {p.actionLabel}
        </button>
      {/if}
    </div>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visible as tq (tq.id)}
        <li class="flex flex-wrap items-center justify-between gap-2 rounded-[2px] border border-border bg-muted/25 px-2.5 py-1.5 text-xs">
          <button
            type="button"
            class="cursor-pointer border-0 bg-transparent p-0 text-start font-mono text-xs font-medium text-foreground hover:text-primary"
            onclick={() => {
              selectedTmpId = tq.id;
              emitParam(p.param, tq.id);
            }}
          >
            {tq.namespaceTaskQueueNexusEndpoint}
          </button>
          <div class="flex items-center gap-2 font-mono text-[11px]">
            <span class="text-muted-foreground">sticky {tq.stickyCacheSize} · evict {tq.forcedStickyEvictionsPerMin}/m · lockP99 {tq.workflowLockUserLatencyP99Ms}ms</span>
            <span class="rounded-[2px] px-1.5 py-0.5 uppercase {toneBadge(tq.posture, 'sticky-cache-warm-nexus-codec-encrypted-healthy', 'forced-sticky-eviction-or-lock-contention-watch')}">
              {tq.posture}
            </span>
          </div>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'iceberg-v3-deletion-vector-manifest-health-card'}
  {@const p = props as unknown as IcebergV3DeletionVectorManifestHealthCardWidgetProps}
  {@const tables = Array.isArray(p.tables) ? p.tables : []}
  {@const summary = computeIcebergV3DeletionVectorManifestHealthSummary(tables)}
  {@const visible = tables.filter((it) =>
    iceFilter === 'all'
      ? true
      : iceFilter === 'manifest-risk'
        ? it.posture !== 'v3-puffin-dv-compacted-manifests-bounded-healthy'
        : it.posture === 'v3-puffin-dv-compacted-manifests-bounded-healthy',
  )}
  <section
    data-surface-widget="iceberg-v3-deletion-vector-manifest-health-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[4px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-[11px] text-muted-foreground">
        tables={summary.tableCount} · risk={summary.manifestExplosionOrOrphanRiskCount} · maxManifests={summary.maxActiveManifestCount}
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-1">
        {#each ['all', 'manifest-risk', 'compacted'] as const as mode (mode)}
          <button
            type="button"
            class="h-6 cursor-pointer rounded-[2px] border border-border px-2 text-[11px] {iceFilter === mode ? 'bg-primary/15 text-primary' : 'bg-muted/45 text-muted-foreground'}"
            onclick={() => (iceFilter = mode)}
          >
            {mode}
          </button>
        {/each}
      </div>
      {#if p.actionLabel}
        <button
          type="button"
          class="h-6 cursor-pointer rounded-[2px] border border-primary/40 bg-primary/12 px-2.5 text-[11px] font-medium text-primary hover:bg-primary/20"
          onclick={() => emitParam(p.actionParam ?? p.param, selectedIceId || 'rewrite-iceberg-manifests')}
        >
          {p.actionLabel}
        </button>
      {/if}
    </div>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visible as tbl (tbl.id)}
        <li class="flex flex-wrap items-center justify-between gap-2 rounded-[2px] border border-border bg-muted/25 px-2.5 py-1.5 text-xs">
          <button
            type="button"
            class="cursor-pointer border-0 bg-transparent p-0 text-start font-mono text-xs font-medium text-foreground hover:text-primary"
            onclick={() => {
              selectedIceId = tbl.id;
              emitParam(p.param, tbl.id);
            }}
          >
            {tbl.catalogNamespaceTableSpec}
          </button>
          <div class="flex items-center gap-2 font-mono text-[11px]">
            <span class="text-muted-foreground">deletes {tbl.deleteFileOrVectorCount} · manifests {tbl.activeManifestCount} · orphanWindow {tbl.orphanRetentionDays}d</span>
            <span class="rounded-[2px] px-1.5 py-0.5 uppercase {toneBadge(tbl.posture, 'v3-puffin-dv-compacted-manifests-bounded-healthy', 'mor-delete-accumulation-or-manifest-drift-watch')}">
              {tbl.posture}
            </span>
          </div>
        </li>
      {/each}
    </ul>
  </section>
{/if}
