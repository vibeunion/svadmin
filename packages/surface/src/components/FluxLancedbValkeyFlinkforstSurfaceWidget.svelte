<script lang="ts">
  import type { SurfaceWidgetRendererProps } from '../render-catalog.js';
  import {
    computeFlinkForstDisaggregatedWatermarkIdlenessSummary,
    computeFluxOciCosignDriftRemediationSummary,
    computeLancedbV2FragmentCompactionRetentionSummary,
    computeValkeyEvictionDefragReplbufferAclSummary,
    type FlinkForstDisaggregatedWatermarkIdlenessCardWidgetProps,
    type FluxOciCosignDriftRemediationCardWidgetProps,
    type LancedbV2FragmentCompactionRetentionCardWidgetProps,
    type ValkeyEvictionDefragReplbufferAclCardWidgetProps,
  } from '../flux-lancedb-valkey-flinkforst-definitions.js';

  let {
    widgetId = '',
    widgetType = '',
    props,
    onSubmitValues,
  }: SurfaceWidgetRendererProps = $props();

  let selectedFluxId = $state('');
  let fluxFilter = $state<'all' | 'drift-risk' | 'verified'>('all');
  let selectedLanceId = $state('');
  let lanceFilter = $state<'all' | 'gc-risk' | 'compacted'>('all');
  let selectedValkeyId = $state('');
  let valkeyFilter = $state<'all' | 'oom-risk' | 'healthy'>('all');
  let selectedFlinkId = $state('');
  let flinkFilter = $state<'all' | 'watermark-risk' | 'healthy'>('all');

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

{#if widgetType === 'flux-oci-cosign-drift-remediation-card'}
  {@const p = props as unknown as FluxOciCosignDriftRemediationCardWidgetProps}
  {@const reconcilers = Array.isArray(p.reconcilers) ? p.reconcilers : []}
  {@const summary = computeFluxOciCosignDriftRemediationSummary(reconcilers)}
  {@const visible = reconcilers.filter((it) =>
    fluxFilter === 'all'
      ? true
      : fluxFilter === 'drift-risk'
        ? it.posture !== 'oci-cosign-pinned-drift-remediation-healthy'
        : it.posture === 'oci-cosign-pinned-drift-remediation-healthy',
  )}
  <section
    data-surface-widget="flux-oci-cosign-drift-remediation-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[4px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-[11px] text-muted-foreground">
        reconcilers={summary.reconcilerCount} · risk={summary.unverifiedOrOomRiskCount} · drift={summary.totalDriftedResourceCount}
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-1">
        {#each ['all', 'drift-risk', 'verified'] as const as mode (mode)}
          <button
            type="button"
            class="cursor-pointer rounded-[2px] border border-border px-2 py-0.5 text-[11px] {fluxFilter === mode ? 'bg-primary text-primary-foreground' : 'bg-muted/50 text-muted-foreground'}"
            onclick={() => (fluxFilter = mode)}
          >
            {mode}
          </button>
        {/each}
      </div>
      {#if p.actionParam}
        <button
          type="button"
          data-testid="flux-oci-drift-card-action-btn"
          class="cursor-pointer rounded-[2px] bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground"
          onclick={() => emitParam(p.actionParam, selectedFluxId || reconcilers[0]?.id || 'reconcile-flux-oci')}
        >
          {p.actionLabel ?? 'Reconcile OCI & Drift'}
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
              selectedFluxId = item.id;
              emitParam(p.param, item.id);
            }}
          >
            <span class="font-mono font-medium text-foreground">{item.clusterNamespaceWorkload}</span>
            <span class="flex items-center gap-2 font-mono text-[11px]">
              <span class="text-muted-foreground">lag={item.reconcileLagSeconds}s · drift={item.driftedResourceCount} · mem={item.controllerMemoryUsagePct}%</span>
              <span class="rounded-[2px] px-1.5 py-0.5 font-semibold {toneBadge(item.posture, 'oci-cosign-pinned-drift-remediation-healthy', 'keyless-root-warn-drift-or-concurrency-watch')}">{item.posture}</span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'lancedb-v2-fragment-compaction-retention-card'}
  {@const p = props as unknown as LancedbV2FragmentCompactionRetentionCardWidgetProps}
  {@const datasets = Array.isArray(p.datasets) ? p.datasets : []}
  {@const summary = computeLancedbV2FragmentCompactionRetentionSummary(datasets)}
  {@const visible = datasets.filter((it) =>
    lanceFilter === 'all'
      ? true
      : lanceFilter === 'gc-risk'
        ? it.posture !== 'v2-compacted-verified-gc-hnsw-healthy'
        : it.posture === 'v2-compacted-verified-gc-hnsw-healthy',
  )}
  <section
    data-surface-widget="lancedb-v2-fragment-compaction-retention-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[4px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-[11px] text-muted-foreground">
        datasets={summary.datasetCount} · risk={summary.iopsStormOrUnverifiedGcRiskCount} · maxFrags={summary.maxUncompactedSmallFragmentCount}
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-1">
        {#each ['all', 'gc-risk', 'compacted'] as const as mode (mode)}
          <button
            type="button"
            class="cursor-pointer rounded-[2px] border border-border px-2 py-0.5 text-[11px] {lanceFilter === mode ? 'bg-primary text-primary-foreground' : 'bg-muted/50 text-muted-foreground'}"
            onclick={() => (lanceFilter = mode)}
          >
            {mode}
          </button>
        {/each}
      </div>
      {#if p.actionParam}
        <button
          type="button"
          data-testid="lancedb-compaction-card-action-btn"
          class="cursor-pointer rounded-[2px] bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground"
          onclick={() => emitParam(p.actionParam, selectedLanceId || datasets[0]?.id || 'compact-lance-fragments')}
        >
          {p.actionLabel ?? 'Compact V2 Fragments'}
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
              selectedLanceId = item.id;
              emitParam(p.param, item.id);
            }}
          >
            <span class="font-mono font-medium text-foreground">{item.tableUriPartitionShard}</span>
            <span class="flex items-center gap-2 font-mono text-[11px]">
              <span class="text-muted-foreground">frags={item.uncompactedSmallFragmentCount} · tomb={item.deletionTombstoneRatioPct}% · occ={item.occCommitConflictRatePct}%</span>
              <span class="rounded-[2px] px-1.5 py-0.5 font-semibold {toneBadge(item.posture, 'v2-compacted-verified-gc-hnsw-healthy', 'small-fragment-backlog-or-tombstone-watch')}">{item.posture}</span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'valkey-eviction-defrag-replbuffer-acl-card'}
  {@const p = props as unknown as ValkeyEvictionDefragReplbufferAclCardWidgetProps}
  {@const shards = Array.isArray(p.shards) ? p.shards : []}
  {@const summary = computeValkeyEvictionDefragReplbufferAclSummary(shards)}
  {@const visible = shards.filter((it) =>
    valkeyFilter === 'all'
      ? true
      : valkeyFilter === 'oom-risk'
        ? it.posture !== 'lfu-defrag-bounded-replbuffer-acl-healthy'
        : it.posture === 'lfu-defrag-bounded-replbuffer-acl-healthy',
  )}
  <section
    data-surface-widget="valkey-eviction-defrag-replbuffer-acl-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[4px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-[11px] text-muted-foreground">
        shards={summary.shardCount} · risk={summary.stallOrResyncLoopRiskCount} · maxMem={summary.maxUsedMemoryRatioPct}%
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-1">
        {#each ['all', 'oom-risk', 'healthy'] as const as mode (mode)}
          <button
            type="button"
            class="cursor-pointer rounded-[2px] border border-border px-2 py-0.5 text-[11px] {valkeyFilter === mode ? 'bg-primary text-primary-foreground' : 'bg-muted/50 text-muted-foreground'}"
            onclick={() => (valkeyFilter = mode)}
          >
            {mode}
          </button>
        {/each}
      </div>
      {#if p.actionParam}
        <button
          type="button"
          data-testid="valkey-replbuffer-card-action-btn"
          class="cursor-pointer rounded-[2px] bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground"
          onclick={() => emitParam(p.actionParam, selectedValkeyId || shards[0]?.id || 'tune-valkey-replbuffer')}
        >
          {p.actionLabel ?? 'Harden Valkey Buffer'}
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
              selectedValkeyId = item.id;
              emitParam(p.param, item.id);
            }}
          >
            <span class="font-mono font-medium text-foreground">{item.shardPrimaryReplicaPair}</span>
            <span class="flex items-center gap-2 font-mono text-[11px]">
              <span class="text-muted-foreground">mem={item.usedMemoryRatioPct}% · frag={item.memFragmentationRatio}x · repl={item.replicaBufferUtilizationPct}%</span>
              <span class="rounded-[2px] px-1.5 py-0.5 font-semibold {toneBadge(item.posture, 'lfu-defrag-bounded-replbuffer-acl-healthy', 'memory-pressure-frag-ratio-or-replbuffer-watch')}">{item.posture}</span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'flink-forst-disaggregated-watermark-idleness-card'}
  {@const p = props as unknown as FlinkForstDisaggregatedWatermarkIdlenessCardWidgetProps}
  {@const operators = Array.isArray(p.operators) ? p.operators : []}
  {@const summary = computeFlinkForstDisaggregatedWatermarkIdlenessSummary(operators)}
  {@const visible = operators.filter((it) =>
    flinkFilter === 'all'
      ? true
      : flinkFilter === 'watermark-risk'
        ? it.posture !== 'forst-ssd-cache-idle-watermark-unaligned-healthy'
        : it.posture === 'forst-ssd-cache-idle-watermark-unaligned-healthy',
  )}
  <section
    data-surface-widget="flink-forst-disaggregated-watermark-idleness-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[4px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-[11px] text-muted-foreground">
        ops={summary.operatorCount} · risk={summary.frozenWatermarkOrOomRiskCount} · minHit={summary.minForstBlockCacheHitRatePct}%
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-1">
        {#each ['all', 'watermark-risk', 'healthy'] as const as mode (mode)}
          <button
            type="button"
            class="cursor-pointer rounded-[2px] border border-border px-2 py-0.5 text-[11px] {flinkFilter === mode ? 'bg-primary text-primary-foreground' : 'bg-muted/50 text-muted-foreground'}"
            onclick={() => (flinkFilter = mode)}
          >
            {mode}
          </button>
        {/each}
      </div>
      {#if p.actionParam}
        <button
          type="button"
          data-testid="flink-forst-watermark-card-action-btn"
          class="cursor-pointer rounded-[2px] bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground"
          onclick={() => emitParam(p.actionParam, selectedFlinkId || operators[0]?.id || 'enable-watermark-idleness')}
        >
          {p.actionLabel ?? 'Unfreeze Idle Watermark'}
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
              selectedFlinkId = item.id;
              emitParam(p.param, item.id);
            }}
          >
            <span class="font-mono font-medium text-foreground">{item.jobOperatorSubtaskGroup}</span>
            <span class="flex items-center gap-2 font-mono text-[11px]">
              <span class="text-muted-foreground">hit={item.forstBlockCacheHitRatePct}% · idle={item.idlePartitionFrozenWatermarkSec}s · align={item.checkpointAlignmentDurationMs}ms</span>
              <span class="rounded-[2px] px-1.5 py-0.5 font-semibold {toneBadge(item.posture, 'forst-ssd-cache-idle-watermark-unaligned-healthy', 'forst-cache-dip-or-checkpoint-alignment-watch')}">{item.posture}</span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{/if}
