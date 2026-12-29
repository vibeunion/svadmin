<script lang="ts">
  import type { SurfaceWidgetRendererProps } from '../render-catalog.js';
  import {
    computeApacheHudiMorCompactionRliSummary,
    computeFoundationdbRatekeeperTlogLagSummary,
    computeTensorrtLlmInflightKvcacheBatchSummary,
    computeVespaProtonHnswFeedBlockSummary,
    type ApacheHudiMorCompactionRliCardWidgetProps,
    type FoundationdbRatekeeperTlogLagCardWidgetProps,
    type TensorrtLlmInflightKvcacheBatchCardWidgetProps,
    type VespaProtonHnswFeedBlockCardWidgetProps,
  } from '../trtllm-vespa-foundationdb-hudi-definitions.js';

  let {
    widgetId = '',
    widgetType = '',
    props,
    onSubmitValues,
  }: SurfaceWidgetRendererProps = $props();

  let selectedEngineId = $state('');
  let engineFilter = $state<'all' | 'oom-risk' | 'fast'>('all');
  let selectedVespaId = $state('');
  let vespaFilter = $state<'all' | 'feed-risk' | 'healthy'>('all');
  let selectedFdbId = $state('');
  let fdbFilter = $state<'all' | 'mvcc-risk' | 'healthy'>('all');
  let selectedHudiId = $state('');
  let hudiFilter = $state<'all' | 'rli-risk' | 'synced'>('all');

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

{#if widgetType === 'tensorrt-llm-inflight-kvcache-batch-card'}
  {@const p = props as unknown as TensorrtLlmInflightKvcacheBatchCardWidgetProps}
  {@const engines = Array.isArray(p.engines) ? p.engines : []}
  {@const sum = computeTensorrtLlmInflightKvcacheBatchSummary(engines)}
  {@const visible =
    engineFilter === 'all'
      ? engines
      : engineFilter === 'oom-risk'
        ? engines.filter(
            (e) =>
              e.posture === 'kvcache-oom-reject-or-lora-isolation-risk' ||
              e.kvCacheUsedPct >= 94 ||
              e.inflightEvictedReqsPerMin >= 15,
          )
        : engines.filter((e) => e.posture === 'fp8-inflight-batch-zero-evict-fast')}
  <section
    data-surface-widget="tensorrt-llm-inflight-kvcache-batch-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-xs text-muted-foreground">
        oomRisk {sum.oomOrEvictionRiskCount}/{sum.engineCount} · maxKv {sum.maxKvCacheUsedPct}% · ttftP99 {sum.maxTtftP99Ms}ms
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-1.5" role="tablist">
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'oom-risk', 'fast'] as const as tab (tab)}
          <button
            type="button"
            role="tab"
            aria-selected={engineFilter === tab}
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase {engineFilter === tab ? 'border-primary bg-primary/12 text-primary' : 'border-border bg-muted/40 text-muted-foreground'}"
            onclick={() => {
              engineFilter = tab;
            }}
          >
            {tab}
          </button>
        {/each}
      </div>
      {#if p.actionLabel}
        <button
          type="button"
          class="h-6 cursor-pointer rounded-[2px] border border-primary/40 bg-primary/10 px-2.5 font-mono text-[11px] font-medium text-primary hover:bg-primary/20"
          onclick={() => emitParam(p.actionParam ?? p.param, selectedEngineId || 'rebalance-trtllm-kvcache')}
        >
          {p.actionLabel}
        </button>
      {/if}
    </div>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visible as eng (eng.id)}
        <li class="flex flex-wrap items-center justify-between gap-2 rounded-[2px] border border-border bg-muted/25 px-2.5 py-1.5 text-xs">
          <button
            type="button"
            class="cursor-pointer border-0 bg-transparent p-0 text-start font-mono text-xs font-medium text-foreground hover:text-primary"
            onclick={() => {
              selectedEngineId = eng.id;
              emitParam(p.param, eng.id);
            }}
          >
            {eng.clusterEngineTpGroup}
          </button>
          <div class="flex items-center gap-2 font-mono text-[11px]">
            <span class="text-muted-foreground">kv {eng.kvCacheUsedPct}% · evict {eng.inflightEvictedReqsPerMin}/m · ttft {eng.ttftP99Ms}ms</span>
            <span class="rounded-[2px] px-1.5 py-0.5 uppercase {toneBadge(eng.posture, 'fp8-inflight-batch-zero-evict-fast', 'chunked-context-stall-or-kv-eviction-watch')}">
              {eng.posture}
            </span>
          </div>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'vespa-proton-hnsw-feed-block-card'}
  {@const p = props as unknown as VespaProtonHnswFeedBlockCardWidgetProps}
  {@const clusters = Array.isArray(p.clusters) ? p.clusters : []}
  {@const sum = computeVespaProtonHnswFeedBlockSummary(clusters)}
  {@const visible =
    vespaFilter === 'all'
      ? clusters
      : vespaFilter === 'feed-risk'
        ? clusters.filter(
            (c) =>
              c.posture === 'proton-feed-blocked-or-unfiltered-ann-risk' ||
              c.feedBlockedOpsPerMin > 0 ||
              c.protonMemoryUsedPct >= 88,
          )
        : clusters.filter((c) => c.posture === 'hybrid-hnsw-proton-headroom-healthy')}
  <section
    data-surface-widget="vespa-proton-hnsw-feed-block-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-xs text-muted-foreground">
        feedRisk {sum.feedBlockedOrAnnRiskCount}/{sum.clusterCount} · maxMem {sum.maxProtonMemoryUsedPct}% · blocked {sum.totalFeedBlockedOpsPerMin}/m
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-1.5" role="tablist">
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'feed-risk', 'healthy'] as const as tab (tab)}
          <button
            type="button"
            role="tab"
            aria-selected={vespaFilter === tab}
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase {vespaFilter === tab ? 'border-primary bg-primary/12 text-primary' : 'border-border bg-muted/40 text-muted-foreground'}"
            onclick={() => {
              vespaFilter = tab;
            }}
          >
            {tab}
          </button>
        {/each}
      </div>
      {#if p.actionLabel}
        <button
          type="button"
          class="h-6 cursor-pointer rounded-[2px] border border-primary/40 bg-primary/10 px-2.5 font-mono text-[11px] font-medium text-primary hover:bg-primary/20"
          onclick={() => emitParam(p.actionParam ?? p.param, selectedVespaId || 'flush-vespa-proton')}
        >
          {p.actionLabel}
        </button>
      {/if}
    </div>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visible as cl (cl.id)}
        <li class="flex flex-wrap items-center justify-between gap-2 rounded-[2px] border border-border bg-muted/25 px-2.5 py-1.5 text-xs">
          <button
            type="button"
            class="cursor-pointer border-0 bg-transparent p-0 text-start font-mono text-xs font-medium text-foreground hover:text-primary"
            onclick={() => {
              selectedVespaId = cl.id;
              emitParam(p.param, cl.id);
            }}
          >
            {cl.clusterContentSchemaGroup}
          </button>
          <div class="flex items-center gap-2 font-mono text-[11px]">
            <span class="text-muted-foreground">mem {cl.protonMemoryUsedPct}% · disk {cl.protonDiskUsedPct}% · blocked {cl.feedBlockedOpsPerMin}/m</span>
            <span class="rounded-[2px] px-1.5 py-0.5 uppercase {toneBadge(cl.posture, 'hybrid-hnsw-proton-headroom-healthy', 'proton-flush-pressure-or-ann-overscan-watch')}">
              {cl.posture}
            </span>
          </div>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'foundationdb-ratekeeper-tlog-lag-card'}
  {@const p = props as unknown as FoundationdbRatekeeperTlogLagCardWidgetProps}
  {@const clusters = Array.isArray(p.clusters) ? p.clusters : []}
  {@const sum = computeFoundationdbRatekeeperTlogLagSummary(clusters)}
  {@const visible =
    fdbFilter === 'all'
      ? clusters
      : fdbFilter === 'mvcc-risk'
        ? clusters.filter(
            (c) =>
              c.posture === 'mvcc-5s-freeze-or-coordinator-quorum-risk' ||
              c.worstMvccWindowAgeMs >= 4200 ||
              c.storageQueueLagMb >= 1536,
          )
        : clusters.filter((c) => c.posture === 'redwood-quorum-mvcc-window-healthy')}
  <section
    data-surface-widget="foundationdb-ratekeeper-tlog-lag-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-xs text-muted-foreground">
        mvccRisk {sum.mvccFreezeOrQuorumRiskCount}/{sum.clusterCount} · maxQueue {sum.maxStorageQueueLagMb}MB · mvccAge {sum.maxMvccWindowAgeMs}ms
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-1.5" role="tablist">
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'mvcc-risk', 'healthy'] as const as tab (tab)}
          <button
            type="button"
            role="tab"
            aria-selected={fdbFilter === tab}
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase {fdbFilter === tab ? 'border-primary bg-primary/12 text-primary' : 'border-border bg-muted/40 text-muted-foreground'}"
            onclick={() => {
              fdbFilter = tab;
            }}
          >
            {tab}
          </button>
        {/each}
      </div>
      {#if p.actionLabel}
        <button
          type="button"
          class="h-6 cursor-pointer rounded-[2px] border border-primary/40 bg-primary/10 px-2.5 font-mono text-[11px] font-medium text-primary hover:bg-primary/20"
          onclick={() => emitParam(p.actionParam ?? p.param, selectedFdbId || 'rebalance-fdb-storage-queue')}
        >
          {p.actionLabel}
        </button>
      {/if}
    </div>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visible as cl (cl.id)}
        <li class="flex flex-wrap items-center justify-between gap-2 rounded-[2px] border border-border bg-muted/25 px-2.5 py-1.5 text-xs">
          <button
            type="button"
            class="cursor-pointer border-0 bg-transparent p-0 text-start font-mono text-xs font-medium text-foreground hover:text-primary"
            onclick={() => {
              selectedFdbId = cl.id;
              emitParam(p.param, cl.id);
            }}
          >
            {cl.clusterHallStorageGroup}
          </button>
          <div class="flex items-center gap-2 font-mono text-[11px]">
            <span class="text-muted-foreground">queue {cl.storageQueueLagMb}MB · spill {cl.tlogSpillBytesMb}MB · mvcc {cl.worstMvccWindowAgeMs}ms</span>
            <span class="rounded-[2px] px-1.5 py-0.5 uppercase {toneBadge(cl.posture, 'redwood-quorum-mvcc-window-healthy', 'ratekeeper-throttle-or-tlog-spill-watch')}">
              {cl.posture}
            </span>
          </div>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'apache-hudi-mor-compaction-rli-card'}
  {@const p = props as unknown as ApacheHudiMorCompactionRliCardWidgetProps}
  {@const tables = Array.isArray(p.tables) ? p.tables : []}
  {@const sum = computeApacheHudiMorCompactionRliSummary(tables)}
  {@const visible =
    hudiFilter === 'all'
      ? tables
      : hudiFilter === 'rli-risk'
        ? tables.filter(
            (t) =>
              t.posture === 'uncompacted-log-explosion-or-rli-desync-risk' ||
              t.pendingCompactionCommits >= 20 ||
              t.rliMetadataLagCommits >= 5,
          )
        : tables.filter((t) => t.posture === 'mor-delta-compacted-rli-metadata-synced')}
  <section
    data-surface-widget="apache-hudi-mor-compaction-rli-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-xs text-muted-foreground">
        rliRisk {sum.compactionOrRliRiskCount}/{sum.tableCount} · maxPending {sum.maxPendingCompactionCommits} · rliLag {sum.maxRliMetadataLagCommits}
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-1.5" role="tablist">
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'rli-risk', 'synced'] as const as tab (tab)}
          <button
            type="button"
            role="tab"
            aria-selected={hudiFilter === tab}
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase {hudiFilter === tab ? 'border-primary bg-primary/12 text-primary' : 'border-border bg-muted/40 text-muted-foreground'}"
            onclick={() => {
              hudiFilter = tab;
            }}
          >
            {tab}
          </button>
        {/each}
      </div>
      {#if p.actionLabel}
        <button
          type="button"
          class="h-6 cursor-pointer rounded-[2px] border border-primary/40 bg-primary/10 px-2.5 font-mono text-[11px] font-medium text-primary hover:bg-primary/20"
          onclick={() => emitParam(p.actionParam ?? p.param, selectedHudiId || 'schedule-hudi-mor-compaction')}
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
              selectedHudiId = tbl.id;
              emitParam(p.param, tbl.id);
            }}
          >
            {tbl.catalogDatabaseHudiTable}
          </button>
          <div class="flex items-center gap-2 font-mono text-[11px]">
            <span class="text-muted-foreground">pending {tbl.pendingCompactionCommits} · delta {tbl.deltaLogToBaseRatioPct}% · rliLag {tbl.rliMetadataLagCommits}</span>
            <span class="rounded-[2px] px-1.5 py-0.5 uppercase {toneBadge(tbl.posture, 'mor-delta-compacted-rli-metadata-synced', 'delta-log-amplification-or-clean-lag-watch')}">
              {tbl.posture}
            </span>
          </div>
        </li>
      {/each}
    </ul>
  </section>
{/if}
