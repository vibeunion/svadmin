<script lang="ts">
  import type { SurfaceWidgetRendererProps } from '../render-catalog.js';
  import {
    computeKarpenterConsolidationSummary,
    computeOpaBundleDecisionSummary,
    computeTritonDynamicBatchSummary,
    computeWeaviateShardReplicationSummary,
    type KarpenterConsolidationDriftCardWidgetProps,
    type OpaBundleDecisionLatencyCardWidgetProps,
    type TritonDynamicBatchQueueCardWidgetProps,
    type WeaviateShardReplicationLagCardWidgetProps,
  } from '../weaviate-triton-karpenter-opa-definitions.js';

  let {
    widgetId = '',
    widgetType = '',
    props,
    onSubmitValues,
  }: SurfaceWidgetRendererProps = $props();

  let selectedShardId = $state('');
  let shardFilter = $state<'all' | 'degraded' | 'synced'>('all');
  let selectedInstanceId = $state('');
  let instanceFilter = $state<'all' | 'overloaded' | 'optimal'>('all');
  let selectedPoolId = $state('');
  let poolFilter = $state<'all' | 'drifted' | 'aligned'>('all');
  let selectedBundleId = $state('');
  let bundleFilter = $state<'all' | 'risk' | 'signed'>('all');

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

{#if widgetType === 'weaviate-shard-replication-lag-card'}
  {@const hasParam =
    typeof props['param'] === 'string' && props['param'].length > 0}
  {@const actionLabel =
    typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasActionParam =
    typeof props['actionParam'] === 'string' && props['actionParam'].length > 0}
  {@const shards = (Array.isArray(props['shards'])
    ? props['shards']
    : []) as WeaviateShardReplicationLagCardWidgetProps['shards']}
  {@const summary = computeWeaviateShardReplicationSummary(shards)}
  {@const visibleShards = shards.filter((s) =>
    shardFilter === 'all'
      ? true
      : shardFilter === 'synced'
        ? s.posture === 'raft-quorum-synced'
        : s.posture !== 'raft-quorum-synced',
  )}

  <section
    class="flex flex-col gap-3 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
    data-surface-widget="weaviate-shard-replication-lag-card"
    data-widget-id={widgetId}
    data-testid="surface-weaviate-shard-replication-lag-card"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-col gap-0.5">
        <h3 class="m-0 text-sm font-semibold text-foreground">{title}</h3>
        <span class="font-mono text-xs text-muted-foreground">
          degraded {summary.degradedQuorumCount}/{summary.shardCount} · peakLag {summary.peakReplicationLagMs}ms · pendingAsync {summary.totalPendingAsyncObjects}
        </span>
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'degraded', 'synced'] as const as mode (mode)}
          <button
            type="button"
            data-testid="weaviate-filter-{mode}"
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
            data-testid="weaviate-action-btn"
            class="h-6 cursor-pointer rounded-[2px] border border-primary bg-primary px-2.5 text-xs font-medium text-primary-foreground"
            onclick={() =>
              emitParam(
                props['actionParam'],
                selectedShardId || 'repair-weaviate-quorum',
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
            data-testid="weaviate-item-{sh.id}"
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
                {sh.tenantShard}
              </span>
              <span class="font-mono text-[11px] text-muted-foreground">
                lag {sh.replicationLagMs}ms · async {sh.pendingAsyncObjects} · replicas {sh.replicaFactorReady}
              </span>
            </div>
            <span
              class="shrink-0 rounded-[2px] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase {toneBadge(sh.posture, 'raft-quorum-synced', 'async-repair-lag-watch')}"
            >
              {sh.posture}
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'triton-dynamic-batch-queue-card'}
  {@const hasParam =
    typeof props['param'] === 'string' && props['param'].length > 0}
  {@const actionLabel =
    typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasActionParam =
    typeof props['actionParam'] === 'string' && props['actionParam'].length > 0}
  {@const instances = (Array.isArray(props['instances'])
    ? props['instances']
    : []) as TritonDynamicBatchQueueCardWidgetProps['instances']}
  {@const summary = computeTritonDynamicBatchSummary(instances)}
  {@const visibleInstances = instances.filter((inst) =>
    instanceFilter === 'all'
      ? true
      : instanceFilter === 'optimal'
        ? inst.posture === 'dynamic-batch-saturated-optimal'
        : inst.posture !== 'dynamic-batch-saturated-optimal',
  )}

  <section
    class="flex flex-col gap-3 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
    data-surface-widget="triton-dynamic-batch-queue-card"
    data-widget-id={widgetId}
    data-testid="surface-triton-dynamic-batch-queue-card"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-col gap-0.5">
        <h3 class="m-0 text-sm font-semibold text-foreground">{title}</h3>
        <span class="font-mono text-xs text-muted-foreground">
          overloaded {summary.overloadedInstanceCount}/{summary.instanceCount} · peakQ99 {summary.peakQueueDelayMs}ms · rejected {summary.totalRejectedPerMin}/m
        </span>
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'overloaded', 'optimal'] as const as mode (mode)}
          <button
            type="button"
            data-testid="triton-filter-{mode}"
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase transition-colors {instanceFilter === mode
              ? 'border-primary bg-primary/12 text-primary'
              : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground'}"
            onclick={() => (instanceFilter = mode)}
          >
            {mode}
          </button>
        {/each}
        {#if actionLabel && hasActionParam}
          <button
            type="button"
            data-testid="triton-action-btn"
            class="h-6 cursor-pointer rounded-[2px] border border-primary bg-primary px-2.5 text-xs font-medium text-primary-foreground"
            onclick={() =>
              emitParam(
                props['actionParam'],
                selectedInstanceId || 'tune-triton-batcher',
              )}
          >
            {actionLabel}
          </button>
        {/if}
      </div>
    </header>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visibleInstances as inst (inst.id)}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="triton-item-{inst.id}"
            class="flex w-full items-center justify-between gap-2 rounded-[2px] border px-2.5 py-2 text-start text-xs transition-colors {selectedInstanceId === inst.id
              ? 'border-primary bg-primary/10'
              : 'border-border bg-background hover:bg-muted/40'} {hasParam
              ? 'cursor-pointer'
              : 'cursor-default'}"
            onclick={() => {
              selectedInstanceId = inst.id;
              emitParam(props['param'], inst.id);
            }}
          >
            <div class="flex min-w-0 flex-col gap-0.5">
              <span class="truncate font-mono font-medium text-foreground">
                {inst.modelInstance}
              </span>
              <span class="font-mono text-[11px] text-muted-foreground">
                q99 {inst.p99QueueDelayMs}ms · fill {inst.avgBatchFillPct}% · rejected {inst.rejectedRequestsPerMin}/m
              </span>
            </div>
            <span
              class="shrink-0 rounded-[2px] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase {toneBadge(inst.posture, 'dynamic-batch-saturated-optimal', 'queue-delay-padding-watch')}"
            >
              {inst.posture}
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'karpenter-consolidation-drift-card'}
  {@const hasParam =
    typeof props['param'] === 'string' && props['param'].length > 0}
  {@const actionLabel =
    typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasActionParam =
    typeof props['actionParam'] === 'string' && props['actionParam'].length > 0}
  {@const nodePools = (Array.isArray(props['nodePools'])
    ? props['nodePools']
    : []) as KarpenterConsolidationDriftCardWidgetProps['nodePools']}
  {@const summary = computeKarpenterConsolidationSummary(nodePools)}
  {@const visiblePools = nodePools.filter((np) =>
    poolFilter === 'all'
      ? true
      : poolFilter === 'aligned'
        ? np.posture === 'nodepool-binpacked-aligned'
        : np.posture !== 'nodepool-binpacked-aligned',
  )}

  <section
    class="flex flex-col gap-3 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
    data-surface-widget="karpenter-consolidation-drift-card"
    data-widget-id={widgetId}
    data-testid="surface-karpenter-consolidation-drift-card"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-col gap-0.5">
        <h3 class="m-0 text-sm font-semibold text-foreground">{title}</h3>
        <span class="font-mono text-xs text-muted-foreground">
          blocked {summary.blockedPoolCount}/{summary.poolCount} · driftedNodes {summary.totalDriftedNodes} · pdbBlocked {summary.totalPdbBlockedEvictions}
        </span>
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'drifted', 'aligned'] as const as mode (mode)}
          <button
            type="button"
            data-testid="karpenter-filter-{mode}"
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
            data-testid="karpenter-action-btn"
            class="h-6 cursor-pointer rounded-[2px] border border-primary bg-primary px-2.5 text-xs font-medium text-primary-foreground"
            onclick={() =>
              emitParam(
                props['actionParam'],
                selectedPoolId || 'consolidate-karpenter-pool',
              )}
          >
            {actionLabel}
          </button>
        {/if}
      </div>
    </header>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visiblePools as np (np.id)}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="karpenter-item-{np.id}"
            class="flex w-full items-center justify-between gap-2 rounded-[2px] border px-2.5 py-2 text-start text-xs transition-colors {selectedPoolId === np.id
              ? 'border-primary bg-primary/10'
              : 'border-border bg-background hover:bg-muted/40'} {hasParam
              ? 'cursor-pointer'
              : 'cursor-default'}"
            onclick={() => {
              selectedPoolId = np.id;
              emitParam(props['param'], np.id);
            }}
          >
            <div class="flex min-w-0 flex-col gap-0.5">
              <span class="truncate font-mono font-medium text-foreground">
                {np.nodePoolName}
              </span>
              <span class="font-mono text-[11px] text-muted-foreground">
                drift {np.driftedNodeCount} · pdbBlocked {np.pdbBlockedEvictions} · cpu {np.cpuAllocationPct}%
              </span>
            </div>
            <span
              class="shrink-0 rounded-[2px] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase {toneBadge(np.posture, 'nodepool-binpacked-aligned', 'ami-drift-consolidation-watch')}"
            >
              {np.posture}
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'opa-bundle-decision-latency-card'}
  {@const hasParam =
    typeof props['param'] === 'string' && props['param'].length > 0}
  {@const actionLabel =
    typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasActionParam =
    typeof props['actionParam'] === 'string' && props['actionParam'].length > 0}
  {@const bundles = (Array.isArray(props['bundles'])
    ? props['bundles']
    : []) as OpaBundleDecisionLatencyCardWidgetProps['bundles']}
  {@const summary = computeOpaBundleDecisionSummary(bundles)}
  {@const visibleBundles = bundles.filter((b) =>
    bundleFilter === 'all'
      ? true
      : bundleFilter === 'signed'
        ? b.posture === 'wasm-bundle-signed-subms'
        : b.posture !== 'wasm-bundle-signed-subms',
  )}

  <section
    class="flex flex-col gap-3 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
    data-surface-widget="opa-bundle-decision-latency-card"
    data-widget-id={widgetId}
    data-testid="surface-opa-bundle-decision-latency-card"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-col gap-0.5">
        <h3 class="m-0 text-sm font-semibold text-foreground">{title}</h3>
        <span class="font-mono text-xs text-muted-foreground">
          risk {summary.riskBundleCount}/{summary.bundleCount} · peakP99 {summary.peakEvalMs}ms · unsigned {summary.unsignedBundleCount}
        </span>
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'risk', 'signed'] as const as mode (mode)}
          <button
            type="button"
            data-testid="opa-filter-{mode}"
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase transition-colors {bundleFilter === mode
              ? 'border-primary bg-primary/12 text-primary'
              : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground'}"
            onclick={() => (bundleFilter = mode)}
          >
            {mode}
          </button>
        {/each}
        {#if actionLabel && hasActionParam}
          <button
            type="button"
            data-testid="opa-action-btn"
            class="h-6 cursor-pointer rounded-[2px] border border-primary bg-primary px-2.5 text-xs font-medium text-primary-foreground"
            onclick={() =>
              emitParam(
                props['actionParam'],
                selectedBundleId || 'refresh-opa-bundle',
              )}
          >
            {actionLabel}
          </button>
        {/if}
      </div>
    </header>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visibleBundles as bd (bd.id)}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="opa-item-{bd.id}"
            class="flex w-full items-center justify-between gap-2 rounded-[2px] border px-2.5 py-2 text-start text-xs transition-colors {selectedBundleId === bd.id
              ? 'border-primary bg-primary/10'
              : 'border-border bg-background hover:bg-muted/40'} {hasParam
              ? 'cursor-pointer'
              : 'cursor-default'}"
            onclick={() => {
              selectedBundleId = bd.id;
              emitParam(props['param'], bd.id);
            }}
          >
            <div class="flex min-w-0 flex-col gap-0.5">
              <span class="truncate font-mono font-medium text-foreground">
                {bd.bundleRealm}
              </span>
              <span class="font-mono text-[11px] text-muted-foreground">
                p99 {bd.p99EvalMs}ms · age {bd.bundleAgeSec}s · signed {String(bd.signatureVerified)}
              </span>
            </div>
            <span
              class="shrink-0 rounded-[2px] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase {toneBadge(bd.posture, 'wasm-bundle-signed-subms', 'bundle-etag-staleness-watch')}"
            >
              {bd.posture}
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{/if}
