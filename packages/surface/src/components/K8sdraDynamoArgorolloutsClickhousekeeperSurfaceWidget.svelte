<script lang="ts">
  import type { SurfaceWidgetRendererProps } from '../render-catalog.js';
  import {
    computeArgoRolloutsCanaryAnalysisRunHealthSummary,
    computeClickhouseKeeperRaftQuorumSnapshotSummary,
    computeK8sDraDeviceClassClaimAllocationSummary,
    computeNvidiaDynamoDisaggregatedKvTransferSummary,
    type ArgoRolloutsCanaryAnalysisRunHealthCardWidgetProps,
    type ClickhouseKeeperRaftQuorumSnapshotCardWidgetProps,
    type K8sDraDeviceClassClaimAllocationCardWidgetProps,
    type NvidiaDynamoDisaggregatedKvTransferCardWidgetProps,
  } from '../k8sdra-dynamo-argorollouts-clickhousekeeper-definitions.js';

  let {
    widgetId = '',
    widgetType = '',
    props,
    onSubmitValues,
  }: SurfaceWidgetRendererProps = $props();

  let selectedDraId = $state('');
  let draFilter = $state<'all' | 'dra-risk' | 'isolated'>('all');
  let selectedDynId = $state('');
  let dynFilter = $state<'all' | 'nixl-risk' | 'rdma'>('all');
  let selectedArgoId = $state('');
  let argoFilter = $state<'all' | 'gate-risk' | 'verified'>('all');
  let selectedChkId = $state('');
  let chkFilter = $state<'all' | 'raft-risk' | 'quorum'>('all');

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

{#if widgetType === 'k8s-dra-device-class-claim-allocation-card'}
  {@const p = props as unknown as K8sDraDeviceClassClaimAllocationCardWidgetProps}
  {@const slices = Array.isArray(p.slices) ? p.slices : []}
  {@const summary = computeK8sDraDeviceClassClaimAllocationSummary(slices)}
  {@const visible = slices.filter((it) =>
    draFilter === 'all'
      ? true
      : draFilter === 'dra-risk'
        ? it.posture !== 'dra-resourceslice-allocated-isolated-healthy'
        : it.posture === 'dra-resourceslice-allocated-isolated-healthy',
  )}
  <section
    data-surface-widget="k8s-dra-device-class-claim-allocation-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[4px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-[11px] text-muted-foreground">
        pools={summary.slicePoolCount} · risk={summary.taintEvictionOrConflictRiskCount} · pending={summary.maxPendingClaimsCount}
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-1">
        {#each ['all', 'dra-risk', 'isolated'] as const as mode (mode)}
          <button
            type="button"
            class="h-6 cursor-pointer rounded-[2px] border border-border px-2 text-[11px] {draFilter === mode ? 'bg-primary/15 text-primary' : 'bg-muted/45 text-muted-foreground'}"
            onclick={() => (draFilter = mode)}
          >
            {mode}
          </button>
        {/each}
      </div>
      {#if p.actionLabel}
        <button
          type="button"
          class="h-6 cursor-pointer rounded-[2px] border border-primary/40 bg-primary/12 px-2.5 text-[11px] font-medium text-primary hover:bg-primary/20"
          onclick={() => emitParam(p.actionParam ?? p.param, selectedDraId || 'reconcile-dra-slice-pool')}
        >
          {p.actionLabel}
        </button>
      {/if}
    </div>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visible as slice (slice.id)}
        <li class="flex flex-wrap items-center justify-between gap-2 rounded-[2px] border border-border bg-muted/25 px-2.5 py-1.5 text-xs">
          <button
            type="button"
            class="cursor-pointer border-0 bg-transparent p-0 text-start font-mono text-xs font-medium text-foreground hover:text-primary"
            onclick={() => {
              selectedDraId = slice.id;
              emitParam(p.param, slice.id);
            }}
          >
            {slice.deviceClassResourceSlicePool}
          </button>
          <div class="flex items-center gap-2 font-mono text-[11px]">
            <span class="text-muted-foreground">alloc {slice.allocatedDevicesRatioPct}% · pending {slice.pendingClaimsCount} · bindP99 {slice.claimAllocationP99Ms}ms</span>
            <span class="rounded-[2px] px-1.5 py-0.5 uppercase {toneBadge(slice.posture, 'dra-resourceslice-allocated-isolated-healthy', 'mps-shared-slice-or-pending-claim-queue-watch')}">
              {slice.posture}
            </span>
          </div>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'nvidia-dynamo-disaggregated-kv-transfer-card'}
  {@const p = props as unknown as NvidiaDynamoDisaggregatedKvTransferCardWidgetProps}
  {@const routes = Array.isArray(p.routes) ? p.routes : []}
  {@const summary = computeNvidiaDynamoDisaggregatedKvTransferSummary(routes)}
  {@const visible = routes.filter((it) =>
    dynFilter === 'all'
      ? true
      : dynFilter === 'nixl-risk'
        ? it.posture !== 'nixl-rdma-kv-overlap-balanced-slo-healthy'
        : it.posture === 'nixl-rdma-kv-overlap-balanced-slo-healthy',
  )}
  <section
    data-surface-widget="nvidia-dynamo-disaggregated-kv-transfer-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[4px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-[11px] text-muted-foreground">
        routes={summary.routeCount} · risk={summary.tcpFallbackOrRecomputeRiskCount} · minOverlap={summary.minPrefixOverlapHitRatePct}%
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-1">
        {#each ['all', 'nixl-risk', 'rdma'] as const as mode (mode)}
          <button
            type="button"
            class="h-6 cursor-pointer rounded-[2px] border border-border px-2 text-[11px] {dynFilter === mode ? 'bg-primary/15 text-primary' : 'bg-muted/45 text-muted-foreground'}"
            onclick={() => (dynFilter = mode)}
          >
            {mode}
          </button>
        {/each}
      </div>
      {#if p.actionLabel}
        <button
          type="button"
          class="h-6 cursor-pointer rounded-[2px] border border-primary/40 bg-primary/12 px-2.5 text-[11px] font-medium text-primary hover:bg-primary/20"
          onclick={() => emitParam(p.actionParam ?? p.param, selectedDynId || 'rebind-nixl-rdma-lane')}
        >
          {p.actionLabel}
        </button>
      {/if}
    </div>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visible as route (route.id)}
        <li class="flex flex-wrap items-center justify-between gap-2 rounded-[2px] border border-border bg-muted/25 px-2.5 py-1.5 text-xs">
          <button
            type="button"
            class="cursor-pointer border-0 bg-transparent p-0 text-start font-mono text-xs font-medium text-foreground hover:text-primary"
            onclick={() => {
              selectedDynId = route.id;
              emitParam(p.param, route.id);
            }}
          >
            {route.dynamoGraphPrefillDecodeRoute}
          </button>
          <div class="flex items-center gap-2 font-mono text-[11px]">
            <span class="text-muted-foreground">overlap {route.prefixOverlapHitRatePct}% · nixl {route.nixlTransferThroughputGbps}Gbps · ttftP99 {route.ttftP99Ms}ms</span>
            <span class="rounded-[2px] px-1.5 py-0.5 uppercase {toneBadge(route.posture, 'nixl-rdma-kv-overlap-balanced-slo-healthy', 'prefill-queue-climb-or-host-cache-spill-watch')}">
              {route.posture}
            </span>
          </div>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'argo-rollouts-canary-analysis-run-health-card'}
  {@const p = props as unknown as ArgoRolloutsCanaryAnalysisRunHealthCardWidgetProps}
  {@const runs = Array.isArray(p.analysisRuns) ? p.analysisRuns : []}
  {@const summary = computeArgoRolloutsCanaryAnalysisRunHealthSummary(runs)}
  {@const visible = runs.filter((it) =>
    argoFilter === 'all'
      ? true
      : argoFilter === 'gate-risk'
        ? it.posture !== 'canary-analysis-consecutive-success-verified'
        : it.posture === 'canary-analysis-consecutive-success-verified',
  )}
  <section
    data-surface-widget="argo-rollouts-canary-analysis-run-health-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[4px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-[11px] text-muted-foreground">
        runs={summary.analysisRunCount} · risk={summary.abortOrNanErrorRiskCount} · maxWeight={summary.maxCanaryTrafficWeightPct}%
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-1">
        {#each ['all', 'gate-risk', 'verified'] as const as mode (mode)}
          <button
            type="button"
            class="h-6 cursor-pointer rounded-[2px] border border-border px-2 text-[11px] {argoFilter === mode ? 'bg-primary/15 text-primary' : 'bg-muted/45 text-muted-foreground'}"
            onclick={() => (argoFilter = mode)}
          >
            {mode}
          </button>
        {/each}
      </div>
      {#if p.actionLabel}
        <button
          type="button"
          class="h-6 cursor-pointer rounded-[2px] border border-primary/40 bg-primary/12 px-2.5 text-[11px] font-medium text-primary hover:bg-primary/20"
          onclick={() => emitParam(p.actionParam ?? p.param, selectedArgoId || 'promote-or-abort-canary')}
        >
          {p.actionLabel}
        </button>
      {/if}
    </div>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visible as run (run.id)}
        <li class="flex flex-wrap items-center justify-between gap-2 rounded-[2px] border border-border bg-muted/25 px-2.5 py-1.5 text-xs">
          <button
            type="button"
            class="cursor-pointer border-0 bg-transparent p-0 text-start font-mono text-xs font-medium text-foreground hover:text-primary"
            onclick={() => {
              selectedArgoId = run.id;
              emitParam(p.param, run.id);
            }}
          >
            {run.rolloutNamespaceCanaryTarget}
          </button>
          <div class="flex items-center gap-2 font-mono text-[11px]">
            <span class="text-muted-foreground">weight {run.canaryTrafficWeightPct}% · fail/inc {run.failedOrInconclusiveCount} · streak {run.consecutiveSuccessCount}</span>
            <span class="rounded-[2px] px-1.5 py-0.5 uppercase {toneBadge(run.posture, 'canary-analysis-consecutive-success-verified', 'inconclusive-pause-or-canary-step-hold-watch')}">
              {run.posture}
            </span>
          </div>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'clickhouse-keeper-raft-quorum-snapshot-card'}
  {@const p = props as unknown as ClickhouseKeeperRaftQuorumSnapshotCardWidgetProps}
  {@const ensembles = Array.isArray(p.ensembles) ? p.ensembles : []}
  {@const summary = computeClickhouseKeeperRaftQuorumSnapshotSummary(ensembles)}
  {@const visible = ensembles.filter((it) =>
    chkFilter === 'all'
      ? true
      : chkFilter === 'raft-risk'
        ? it.posture !== 'nuraft-quorum-synced-snapshot-bounded-healthy'
        : it.posture === 'nuraft-quorum-synced-snapshot-bounded-healthy',
  )}
  <section
    data-surface-widget="clickhouse-keeper-raft-quorum-snapshot-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[4px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-[11px] text-muted-foreground">
        ensembles={summary.ensembleCount} · risk={summary.quorumOrLogBacklogRiskCount} · maxLag={summary.maxRaftLogReplicationLagEntries}
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-1">
        {#each ['all', 'raft-risk', 'quorum'] as const as mode (mode)}
          <button
            type="button"
            class="h-6 cursor-pointer rounded-[2px] border border-border px-2 text-[11px] {chkFilter === mode ? 'bg-primary/15 text-primary' : 'bg-muted/45 text-muted-foreground'}"
            onclick={() => (chkFilter = mode)}
          >
            {mode}
          </button>
        {/each}
      </div>
      {#if p.actionLabel}
        <button
          type="button"
          class="h-6 cursor-pointer rounded-[2px] border border-primary/40 bg-primary/12 px-2.5 text-[11px] font-medium text-primary hover:bg-primary/20"
          onclick={() => emitParam(p.actionParam ?? p.param, selectedChkId || 'compact-keeper-snapshot')}
        >
          {p.actionLabel}
        </button>
      {/if}
    </div>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visible as ens (ens.id)}
        <li class="flex flex-wrap items-center justify-between gap-2 rounded-[2px] border border-border bg-muted/25 px-2.5 py-1.5 text-xs">
          <button
            type="button"
            class="cursor-pointer border-0 bg-transparent p-0 text-start font-mono text-xs font-medium text-foreground hover:text-primary"
            onclick={() => {
              selectedChkId = ens.id;
              emitParam(p.param, ens.id);
            }}
          >
            {ens.keeperEnsembleShardCluster}
          </button>
          <div class="flex items-center gap-2 font-mono text-[11px]">
            <span class="text-muted-foreground">queued {ens.outstandingRequestsCount} · logLag {ens.raftLogReplicationLagEntries} · snap {ens.snapshotCreateDurationMs}ms</span>
            <span class="rounded-[2px] px-1.5 py-0.5 uppercase {toneBadge(ens.posture, 'nuraft-quorum-synced-snapshot-bounded-healthy', 'zxid-replication-lag-or-snapshot-io-watch')}">
              {ens.posture}
            </span>
          </div>
        </li>
      {/each}
    </ul>
  </section>
{/if}
