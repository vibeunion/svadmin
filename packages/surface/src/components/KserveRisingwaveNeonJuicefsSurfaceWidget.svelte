<script lang="ts">
  import type { SurfaceWidgetRendererProps } from '../render-catalog.js';
  import {
    computeJuicefsMetadataTikvBlockCacheSummary,
    computeKserveInferenceGraphCanaryGpuSummary,
    computeNeonPageserverWalSafekeeperLagSummary,
    computeRisingwaveStreamingBarrierStateLagSummary,
    type JuicefsMetadataTikvBlockCacheCardWidgetProps,
    type KserveInferenceGraphCanaryGpuCardWidgetProps,
    type NeonPageserverWalSafekeeperLagCardWidgetProps,
    type RisingwaveStreamingBarrierStateLagCardWidgetProps,
  } from '../kserve-risingwave-neon-juicefs-definitions.js';

  let {
    widgetId = '',
    widgetType = '',
    props,
    onSubmitValues,
  }: SurfaceWidgetRendererProps = $props();

  let selectedKserveId = $state('');
  let kserveFilter = $state<'all' | 'canary-risk' | 'healthy'>('all');
  let selectedRwId = $state('');
  let rwFilter = $state<'all' | 'barrier-risk' | 'healthy'>('all');
  let selectedNeonId = $state('');
  let neonFilter = $state<'all' | 'wal-risk' | 'fast'>('all');
  let selectedJfsId = $state('');
  let jfsFilter = $state<'all' | 'meta-risk' | 'warm'>('all');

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

{#if widgetType === 'kserve-inference-graph-canary-gpu-card'}
  {@const p = props as unknown as KserveInferenceGraphCanaryGpuCardWidgetProps}
  {@const services = Array.isArray(p.services) ? p.services : []}
  {@const sum = computeKserveInferenceGraphCanaryGpuSummary(services)}
  {@const visible =
    kserveFilter === 'all'
      ? services
      : kserveFilter === 'canary-risk'
        ? services.filter(
            (s) =>
              s.posture === 'canary-error-spike-or-cold-start-stall-risk' ||
              s.fallbackErrorRatePct >= 2.5 ||
              s.gpuKvQueueSaturationPct >= 92,
          )
        : services.filter((s) => s.posture === 'canary-slo-within-budget-healthy')}
  <section
    data-surface-widget="kserve-inference-graph-canary-gpu-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-xs text-muted-foreground">
        canaryRisk {sum.rollbackOrColdStartRiskCount}/{sum.serviceCount} · maxQueue {sum.maxGpuKvQueueSaturationPct}% · maxErr {sum.maxFallbackErrorRatePct}%
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-1.5" role="tablist">
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'canary-risk', 'healthy'] as const as tab (tab)}
          <button
            type="button"
            role="tab"
            aria-selected={kserveFilter === tab}
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase {kserveFilter === tab ? 'border-primary bg-primary/12 text-primary' : 'border-border bg-muted/40 text-muted-foreground'}"
            onclick={() => {
              kserveFilter = tab;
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
          onclick={() => emitParam(p.actionParam ?? p.param, selectedKserveId || 'rollback-kserve-canary')}
        >
          {p.actionLabel}
        </button>
      {/if}
    </div>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visible as svc (svc.id)}
        <li class="flex flex-wrap items-center justify-between gap-2 rounded-[2px] border border-border bg-muted/25 px-2.5 py-1.5 text-xs">
          <button
            type="button"
            class="cursor-pointer border-0 bg-transparent p-0 text-start font-mono text-xs font-medium text-foreground hover:text-primary"
            onclick={() => {
              selectedKserveId = svc.id;
              emitParam(p.param, svc.id);
            }}
          >
            {svc.namespaceIsvcCanaryRoute}
          </button>
          <div class="flex items-center gap-2 font-mono text-[11px]">
            <span class="text-muted-foreground">canary {svc.canaryTrafficWeightPct}% · gpuQ {svc.gpuKvQueueSaturationPct}% · err {svc.fallbackErrorRatePct}%</span>
            <span class="rounded-[2px] px-1.5 py-0.5 uppercase {toneBadge(svc.posture, 'canary-slo-within-budget-healthy', 'canary-queue-saturation-or-latency-watch')}">
              {svc.posture}
            </span>
          </div>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'risingwave-streaming-barrier-state-lag-card'}
  {@const p = props as unknown as RisingwaveStreamingBarrierStateLagCardWidgetProps}
  {@const pipelines = Array.isArray(p.pipelines) ? p.pipelines : []}
  {@const sum = computeRisingwaveStreamingBarrierStateLagSummary(pipelines)}
  {@const visible =
    rwFilter === 'all'
      ? pipelines
      : rwFilter === 'barrier-risk'
        ? pipelines.filter(
            (pl) =>
              pl.posture === 'barrier-checkpoint-stall-or-l0-write-stop-risk' ||
              pl.barrierIntervalLagMs >= 10000 ||
              pl.hummockL0SublevelCount >= 24,
          )
        : pipelines.filter((pl) => pl.posture === 'barrier-aligned-hummock-compacted-healthy')}
  <section
    data-surface-widget="risingwave-streaming-barrier-state-lag-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-xs text-muted-foreground">
        barrierRisk {sum.barrierStallOrWriteStopCount}/{sum.pipelineCount} · maxLag {sum.maxBarrierIntervalLagMs}ms · maxL0 {sum.maxHummockL0SublevelCount}
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-1.5" role="tablist">
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'barrier-risk', 'healthy'] as const as tab (tab)}
          <button
            type="button"
            role="tab"
            aria-selected={rwFilter === tab}
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase {rwFilter === tab ? 'border-primary bg-primary/12 text-primary' : 'border-border bg-muted/40 text-muted-foreground'}"
            onclick={() => {
              rwFilter = tab;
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
          onclick={() => emitParam(p.actionParam ?? p.param, selectedRwId || 'compact-risingwave-hummock')}
        >
          {p.actionLabel}
        </button>
      {/if}
    </div>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visible as pl (pl.id)}
        <li class="flex flex-wrap items-center justify-between gap-2 rounded-[2px] border border-border bg-muted/25 px-2.5 py-1.5 text-xs">
          <button
            type="button"
            class="cursor-pointer border-0 bg-transparent p-0 text-start font-mono text-xs font-medium text-foreground hover:text-primary"
            onclick={() => {
              selectedRwId = pl.id;
              emitParam(p.param, pl.id);
            }}
          >
            {pl.clusterMvFragmentGroup}
          </button>
          <div class="flex items-center gap-2 font-mono text-[11px]">
            <span class="text-muted-foreground">barrier {pl.barrierIntervalLagMs}ms · l0 {pl.hummockL0SublevelCount} · miss {pl.stateCacheMissPct}%</span>
            <span class="rounded-[2px] px-1.5 py-0.5 uppercase {toneBadge(pl.posture, 'barrier-aligned-hummock-compacted-healthy', 'backpressure-barrier-stretch-or-cache-miss-watch')}">
              {pl.posture}
            </span>
          </div>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'neon-pageserver-wal-safekeeper-lag-card'}
  {@const p = props as unknown as NeonPageserverWalSafekeeperLagCardWidgetProps}
  {@const timelines = Array.isArray(p.timelines) ? p.timelines : []}
  {@const sum = computeNeonPageserverWalSafekeeperLagSummary(timelines)}
  {@const visible =
    neonFilter === 'all'
      ? timelines
      : neonFilter === 'wal-risk'
        ? timelines.filter(
            (t) =>
              t.posture === 'getpage-timeout-or-safekeeper-quorum-lag-risk' ||
              t.safekeeperWalReplayLagMb >= 512 ||
              t.getpageP99LatencyMs >= 120,
          )
        : timelines.filter((t) => t.posture === 'quorum-wal-replayed-l0-compacted-fast')}
  <section
    data-surface-widget="neon-pageserver-wal-safekeeper-lag-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-xs text-muted-foreground">
        walRisk {sum.getpageTimeoutOrQuorumRiskCount}/{sum.timelineCount} · maxWal {sum.maxSafekeeperWalReplayLagMb}MB · getpageP99 {sum.maxGetpageP99LatencyMs}ms
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-1.5" role="tablist">
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'wal-risk', 'fast'] as const as tab (tab)}
          <button
            type="button"
            role="tab"
            aria-selected={neonFilter === tab}
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase {neonFilter === tab ? 'border-primary bg-primary/12 text-primary' : 'border-border bg-muted/40 text-muted-foreground'}"
            onclick={() => {
              neonFilter = tab;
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
          onclick={() => emitParam(p.actionParam ?? p.param, selectedNeonId || 'compact-neon-pageserver')}
        >
          {p.actionLabel}
        </button>
      {/if}
    </div>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visible as tl (tl.id)}
        <li class="flex flex-wrap items-center justify-between gap-2 rounded-[2px] border border-border bg-muted/25 px-2.5 py-1.5 text-xs">
          <button
            type="button"
            class="cursor-pointer border-0 bg-transparent p-0 text-start font-mono text-xs font-medium text-foreground hover:text-primary"
            onclick={() => {
              selectedNeonId = tl.id;
              emitParam(p.param, tl.id);
            }}
          >
            {tl.projectBranchTimelineShard}
          </button>
          <div class="flex items-center gap-2 font-mono text-[11px]">
            <span class="text-muted-foreground">walLag {tl.safekeeperWalReplayLagMb}MB · l0 {tl.l0ImageLayerPendingCount} · p99 {tl.getpageP99LatencyMs}ms</span>
            <span class="rounded-[2px] px-1.5 py-0.5 uppercase {toneBadge(tl.posture, 'quorum-wal-replayed-l0-compacted-fast', 'wal-ingest-backlog-or-cold-layer-fetch-watch')}">
              {tl.posture}
            </span>
          </div>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'juicefs-metadata-tikv-block-cache-card'}
  {@const p = props as unknown as JuicefsMetadataTikvBlockCacheCardWidgetProps}
  {@const volumes = Array.isArray(p.volumes) ? p.volumes : []}
  {@const sum = computeJuicefsMetadataTikvBlockCacheSummary(volumes)}
  {@const visible =
    jfsFilter === 'all'
      ? volumes
      : jfsFilter === 'meta-risk'
        ? volumes.filter(
            (v) =>
              v.posture === 'meta-txn-stall-or-unflushed-writeback-risk' ||
              v.metaTxnP99LatencyMs >= 45 ||
              v.stagingDirtyCachePct >= 85,
          )
        : volumes.filter((v) => v.posture === 'tikv-meta-fast-nvme-cache-warm')}
  <section
    data-surface-widget="juicefs-metadata-tikv-block-cache-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-xs text-muted-foreground">
        metaRisk {sum.metaStallOrDirtyWritebackRiskCount}/{sum.volumeCount} · metaP99 {sum.maxMetaTxnP99LatencyMs}ms · minHit {sum.minBlockCacheHitPct}%
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-1.5" role="tablist">
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'meta-risk', 'warm'] as const as tab (tab)}
          <button
            type="button"
            role="tab"
            aria-selected={jfsFilter === tab}
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase {jfsFilter === tab ? 'border-primary bg-primary/12 text-primary' : 'border-border bg-muted/40 text-muted-foreground'}"
            onclick={() => {
              jfsFilter = tab;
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
          onclick={() => emitParam(p.actionParam ?? p.param, selectedJfsId || 'flush-juicefs-staging')}
        >
          {p.actionLabel}
        </button>
      {/if}
    </div>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visible as vol (vol.id)}
        <li class="flex flex-wrap items-center justify-between gap-2 rounded-[2px] border border-border bg-muted/25 px-2.5 py-1.5 text-xs">
          <button
            type="button"
            class="cursor-pointer border-0 bg-transparent p-0 text-start font-mono text-xs font-medium text-foreground hover:text-primary"
            onclick={() => {
              selectedJfsId = vol.id;
              emitParam(p.param, vol.id);
            }}
          >
            {vol.volumeMetaEngineMountGroup}
          </button>
          <div class="flex items-center gap-2 font-mono text-[11px]">
            <span class="text-muted-foreground">metaP99 {vol.metaTxnP99LatencyMs}ms · dirty {vol.stagingDirtyCachePct}% · hit {vol.blockCacheHitPct}%</span>
            <span class="rounded-[2px] px-1.5 py-0.5 uppercase {toneBadge(vol.posture, 'tikv-meta-fast-nvme-cache-warm', 'staging-flush-backlog-or-cache-churn-watch')}">
              {vol.posture}
            </span>
          </div>
        </li>
      {/each}
    </ul>
  </section>
{/if}
