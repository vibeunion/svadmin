<script lang="ts">
  import type { SurfaceWidgetRendererProps } from '../render-catalog.js';
  import {
    computeDorisComputeVaultFileCacheSummary,
    computeOtelEbpfObiCapabilityTraceSummary,
    computeRisingwaveHummockL0CompactionStallSummary,
    computeStrimziKraftNodepoolQuorumSummary,
    type DorisComputeVaultFileCacheCardWidgetProps,
    type OtelEbpfObiCapabilityTraceCardWidgetProps,
    type RisingwaveHummockL0CompactionStallCardWidgetProps,
    type StrimziKraftNodepoolQuorumCardWidgetProps,
  } from '../doris-strimzi-obi-risingwave-definitions.js';

  let {
    widgetId = '',
    widgetType = '',
    props,
    onSubmitValues,
  }: SurfaceWidgetRendererProps = $props();

  let selectedDorisId = $state('');
  let dorisFilter = $state<'all' | 'cache-risk' | 'healthy'>('all');
  let selectedStrimziId = $state('');
  let strimziFilter = $state<'all' | 'quorum-risk' | 'healthy'>('all');
  let selectedObiId = $state('');
  let obiFilter = $state<'all' | 'ebpf-risk' | 'healthy'>('all');
  let selectedRwId = $state('');
  let rwFilter = $state<'all' | 'l0-risk' | 'healthy'>('all');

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

{#if widgetType === 'doris-compute-vault-file-cache-card'}
  {@const p = props as unknown as DorisComputeVaultFileCacheCardWidgetProps}
  {@const vaultClusters = Array.isArray(p.vaultClusters) ? p.vaultClusters : []}
  {@const summary = computeDorisComputeVaultFileCacheSummary(vaultClusters)}
  {@const visible = vaultClusters.filter((it) =>
    dorisFilter === 'all'
      ? true
      : dorisFilter === 'cache-risk'
        ? it.posture !== 'vault-filecache-fdb-healthy'
        : it.posture === 'vault-filecache-fdb-healthy',
  )}
  <section
    data-surface-widget="doris-compute-vault-file-cache-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[4px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-[11px] text-muted-foreground">
        vaults={summary.clusterCount} · risk={summary.thrashingOrColdStormRiskCount} · maxCache={summary.maxCacheDiskUtilPct}% · maxFdb={summary.maxFdbMetaLatencyMs}ms
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-1">
        {#each ['all', 'cache-risk', 'healthy'] as const as mode (mode)}
          <button
            type="button"
            class="cursor-pointer rounded-[2px] border border-border px-2 py-0.5 text-[11px] {dorisFilter === mode ? 'bg-primary text-primary-foreground' : 'bg-muted/50 text-muted-foreground'}"
            onclick={() => (dorisFilter = mode)}
          >
            {mode}
          </button>
        {/each}
      </div>
      {#if p.actionLabel}
        <button
          type="button"
          class="cursor-pointer rounded-[2px] bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground"
          onclick={() => emitParam(p.actionParam, selectedDorisId || (vaultClusters[0]?.id ?? 'warmup'))}
        >
          {p.actionLabel}
        </button>
      {/if}
    </div>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visible as item (item.id)}
        <li>
          <button
            type="button"
            class="flex w-full cursor-pointer flex-wrap items-center justify-between gap-2 rounded-[2px] border border-border bg-muted/30 px-2.5 py-1.5 text-start text-xs hover:bg-muted"
            onclick={() => {
              selectedDorisId = item.id;
              emitParam(p.param, item.id);
            }}
          >
            <span class="font-mono font-medium text-foreground">{item.computeGroupVaultName}</span>
            <span class="flex items-center gap-2 font-mono text-[11px]">
              <span>cache={item.cacheDiskUtilPct}% · fdb={item.fdbMetaLatencyMs}ms · miss={item.coldReadMissPct}%</span>
              <span class="rounded-[2px] px-1.5 py-0.5 font-semibold {toneBadge(item.posture, 'vault-filecache-fdb-healthy', 'pre-evict-hysteresis-or-static-key-watch')}">{item.posture}</span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'strimzi-kraft-nodepool-quorum-card'}
  {@const p = props as unknown as StrimziKraftNodepoolQuorumCardWidgetProps}
  {@const nodepools = Array.isArray(p.nodepools) ? p.nodepools : []}
  {@const summary = computeStrimziKraftNodepoolQuorumSummary(nodepools)}
  {@const visible = nodepools.filter((it) =>
    strimziFilter === 'all'
      ? true
      : strimziFilter === 'quorum-risk'
        ? it.posture !== 'kraft-dedicated-quorum-isr-healthy'
        : it.posture === 'kraft-dedicated-quorum-isr-healthy',
  )}
  <section
    data-surface-widget="strimzi-kraft-nodepool-quorum-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[4px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-[11px] text-muted-foreground">
        pools={summary.nodepoolCount} · risk={summary.quorumStarvationOrIsrLossRiskCount} · maxLag={summary.maxQuorumFetchLagMs}ms · underIsr={summary.totalUnderMinIsrPartitions}
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-1">
        {#each ['all', 'quorum-risk', 'healthy'] as const as mode (mode)}
          <button
            type="button"
            class="cursor-pointer rounded-[2px] border border-border px-2 py-0.5 text-[11px] {strimziFilter === mode ? 'bg-primary text-primary-foreground' : 'bg-muted/50 text-muted-foreground'}"
            onclick={() => (strimziFilter = mode)}
          >
            {mode}
          </button>
        {/each}
      </div>
      {#if p.actionLabel}
        <button
          type="button"
          class="cursor-pointer rounded-[2px] bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground"
          onclick={() => emitParam(p.actionParam, selectedStrimziId || (nodepools[0]?.id ?? 'rebalance'))}
        >
          {p.actionLabel}
        </button>
      {/if}
    </div>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visible as item (item.id)}
        <li>
          <button
            type="button"
            class="flex w-full cursor-pointer flex-wrap items-center justify-between gap-2 rounded-[2px] border border-border bg-muted/30 px-2.5 py-1.5 text-start text-xs hover:bg-muted"
            onclick={() => {
              selectedStrimziId = item.id;
              emitParam(p.param, item.id);
            }}
          >
            <span class="font-mono font-medium text-foreground">{item.clusterNodepoolRole}</span>
            <span class="flex items-center gap-2 font-mono text-[11px]">
              <span>lag={item.quorumFetchLagMs}ms · underIsr={item.underMinIsrPartitions} · moves={item.pendingRebalanceMovements}</span>
              <span class="rounded-[2px] px-1.5 py-0.5 font-semibold {toneBadge(item.posture, 'kraft-dedicated-quorum-isr-healthy', 'rolling-urp-or-rebalance-watch')}">{item.posture}</span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'otel-ebpf-obi-capability-trace-card'}
  {@const p = props as unknown as OtelEbpfObiCapabilityTraceCardWidgetProps}
  {@const collectors = Array.isArray(p.collectors) ? p.collectors : []}
  {@const summary = computeOtelEbpfObiCapabilityTraceSummary(collectors)}
  {@const visible = collectors.filter((it) =>
    obiFilter === 'all'
      ? true
      : obiFilter === 'ebpf-risk'
        ? it.posture !== 'least-priv-bpf-low-cardinality-healthy'
        : it.posture === 'least-priv-bpf-low-cardinality-healthy',
  )}
  <section
    data-surface-widget="otel-ebpf-obi-capability-trace-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[4px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-[11px] text-muted-foreground">
        daemons={summary.collectorCount} · risk={summary.ringbufDropOrCardinalityRiskCount} · maxDrop={summary.maxRingbufDropPct}% · maxRoutes={summary.maxActiveRouteCardinality}
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-1">
        {#each ['all', 'ebpf-risk', 'healthy'] as const as mode (mode)}
          <button
            type="button"
            class="cursor-pointer rounded-[2px] border border-border px-2 py-0.5 text-[11px] {obiFilter === mode ? 'bg-primary text-primary-foreground' : 'bg-muted/50 text-muted-foreground'}"
            onclick={() => (obiFilter = mode)}
          >
            {mode}
          </button>
        {/each}
      </div>
      {#if p.actionLabel}
        <button
          type="button"
          class="cursor-pointer rounded-[2px] bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground"
          onclick={() => emitParam(p.actionParam, selectedObiId || (collectors[0]?.id ?? 'clamp-routes'))}
        >
          {p.actionLabel}
        </button>
      {/if}
    </div>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visible as item (item.id)}
        <li>
          <button
            type="button"
            class="flex w-full cursor-pointer flex-wrap items-center justify-between gap-2 rounded-[2px] border border-border bg-muted/30 px-2.5 py-1.5 text-start text-xs hover:bg-muted"
            onclick={() => {
              selectedObiId = item.id;
              emitParam(p.param, item.id);
            }}
          >
            <span class="font-mono font-medium text-foreground">{item.nodeDaemonsetKernel}</span>
            <span class="flex items-center gap-2 font-mono text-[11px]">
              <span>drop={item.ringbufDropPct}% · routes={item.activeRouteCardinality} · w3c={item.traceparentCoveragePct}%</span>
              <span class="rounded-[2px] px-1.5 py-0.5 font-semibold {toneBadge(item.posture, 'least-priv-bpf-low-cardinality-healthy', 'heuristic-route-or-socket-filter-watch')}">{item.posture}</span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'risingwave-hummock-l0-compaction-stall-card'}
  {@const p = props as unknown as RisingwaveHummockL0CompactionStallCardWidgetProps}
  {@const databases = Array.isArray(p.databases) ? p.databases : []}
  {@const summary = computeRisingwaveHummockL0CompactionStallSummary(databases)}
  {@const visible = databases.filter((it) =>
    rwFilter === 'all'
      ? true
      : rwFilter === 'l0-risk'
        ? it.posture !== 'chandy-lamport-hummock-l0-healthy'
        : it.posture === 'chandy-lamport-hummock-l0-healthy',
  )}
  <section
    data-surface-widget="risingwave-hummock-l0-compaction-stall-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[4px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-[11px] text-muted-foreground">
        dbs={summary.databaseCount} · risk={summary.writeStallOrBarrierRiskCount} · maxL0={summary.maxL0OverlappingSubLevels}/128 · maxBarrier={summary.maxBarrierLatencyMs}ms
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-1">
        {#each ['all', 'l0-risk', 'healthy'] as const as mode (mode)}
          <button
            type="button"
            class="cursor-pointer rounded-[2px] border border-border px-2 py-0.5 text-[11px] {rwFilter === mode ? 'bg-primary text-primary-foreground' : 'bg-muted/50 text-muted-foreground'}"
            onclick={() => (rwFilter = mode)}
          >
            {mode}
          </button>
        {/each}
      </div>
      {#if p.actionLabel}
        <button
          type="button"
          class="cursor-pointer rounded-[2px] bg-primary px-2.5 py-1 text-xs font-medium text-primary-foreground"
          onclick={() => emitParam(p.actionParam, selectedRwId || (databases[0]?.id ?? 'scale-compactor'))}
        >
          {p.actionLabel}
        </button>
      {/if}
    </div>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visible as item (item.id)}
        <li>
          <button
            type="button"
            class="flex w-full cursor-pointer flex-wrap items-center justify-between gap-2 rounded-[2px] border border-border bg-muted/30 px-2.5 py-1.5 text-start text-xs hover:bg-muted"
            onclick={() => {
              selectedRwId = item.id;
              emitParam(p.param, item.id);
            }}
          >
            <span class="font-mono font-medium text-foreground">{item.databaseCompactorGroup}</span>
            <span class="flex items-center gap-2 font-mono text-[11px]">
              <span>l0={item.l0OverlappingSubLevels}/128 · barrier={item.barrierLatencyMs}ms · pending={item.pendingCompactionGb}GB</span>
              <span class="rounded-[2px] px-1.5 py-0.5 font-semibold {toneBadge(item.posture, 'chandy-lamport-hummock-l0-healthy', 'l0-sublevel-accumulation-or-barrier-watch')}">{item.posture}</span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{/if}
