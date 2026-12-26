<script lang="ts">
  import type { SurfaceWidgetRendererProps } from '../render-catalog.js';
  import {
    computeCorednsUpstreamServfailSummary,
    computeDaprActorPlacementSummary,
    computeLancedbIvfPqRecallSummary,
    computeRedpandaRackPartitionSummary,
    type CorednsUpstreamServfailCardWidgetProps,
    type DaprActorPlacementSkewCardWidgetProps,
    type LancedbIvfPqRecallDriftCardWidgetProps,
    type RedpandaRackPartitionSkewCardWidgetProps,
  } from '../dapr-lancedb-redpanda-coredns-definitions.js';

  let {
    widgetId = '',
    widgetType = '',
    props,
    onSubmitValues,
  }: SurfaceWidgetRendererProps = $props();

  let selectedActorId = $state('');
  let actorFilter = $state<'all' | 'hotspot' | 'balanced'>('all');
  let selectedTableId = $state('');
  let tableFilter = $state<'all' | 'degraded' | 'locked'>('all');
  let selectedTopicId = $state('');
  let topicFilter = $state<'all' | 'violated' | 'balanced'>('all');
  let selectedZoneId = $state('');
  let zoneFilter = $state<'all' | 'storm' | 'healthy'>('all');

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

{#if widgetType === 'dapr-actor-placement-skew-card'}
  {@const p = props as unknown as DaprActorPlacementSkewCardWidgetProps}
  {@const actors = Array.isArray(p.actors) ? p.actors : []}
  {@const sum = computeDaprActorPlacementSummary(actors)}
  {@const visible =
    actorFilter === 'all'
      ? actors
      : actorFilter === 'hotspot'
        ? actors.filter(
            (a) =>
              a.posture === 'turn-queue-hotspot-risk' ||
              a.vnodeSkewPct >= 25 ||
              a.turnQueueDepth >= 200,
          )
        : actors.filter((a) => a.posture === 'vnode-ring-balanced')}
  <section
    data-surface-widget="dapr-actor-placement-skew-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-xs text-muted-foreground">
        hotspots {sum.hotspotActorCount}/{sum.actorCount} · skew {sum.peakVnodeSkewPct}% · queue {sum.totalTurnQueueDepth}
      </span>
    </header>
    <div class="flex flex-wrap items-center gap-1.5" role="tablist">
      {#each ['all', 'hotspot', 'balanced'] as const as tab (tab)}
        <button
          type="button"
          role="tab"
          aria-selected={actorFilter === tab}
          class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase {actorFilter === tab ? 'border-primary bg-primary/12 text-primary' : 'border-border bg-muted/40 text-muted-foreground'}"
          onclick={() => (actorFilter = tab)}
        >
          {tab}
        </button>
      {/each}
      {#if p.actionLabel && p.actionParam}
        <button
          type="button"
          data-testid="dapr-actor-action-btn"
          class="ms-auto h-6 cursor-pointer rounded-[2px] border border-primary bg-primary px-2.5 text-[11px] font-medium text-primary-foreground"
          onclick={() => emitParam(p.actionParam, selectedActorId || 'rebalance-ring')}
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
            data-testid="dapr-actor-item-{item.id}"
            class="flex w-full cursor-pointer items-center justify-between gap-2 rounded-[2px] border px-2.5 py-1.5 text-start text-xs {selectedActorId === item.id ? 'border-primary bg-primary/8' : 'border-border bg-background hover:bg-muted/30'}"
            onclick={() => {
              selectedActorId = item.id;
              emitParam(p.param, item.actorType);
            }}
          >
            <span class="font-mono font-medium text-foreground">{item.actorType}</span>
            <span class="flex items-center gap-2 font-mono text-[11px] text-muted-foreground">
              <span>skew {item.vnodeSkewPct}% · lock {item.rebalanceLockMs}ms · q {item.turnQueueDepth}</span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {toneBadge(item.posture, 'vnode-ring-balanced', 'rebalance-lock-watch')}">
                {item.posture}
              </span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'lancedb-ivf-pq-recall-drift-card'}
  {@const p = props as unknown as LancedbIvfPqRecallDriftCardWidgetProps}
  {@const tables = Array.isArray(p.tables) ? p.tables : []}
  {@const sum = computeLancedbIvfPqRecallSummary(tables)}
  {@const visible =
    tableFilter === 'all'
      ? tables
      : tableFilter === 'degraded'
        ? tables.filter(
            (t) =>
              t.posture === 'ann-recall-degraded-risk' ||
              t.recallAt10Pct < 90 ||
              t.unindexedFragments >= 64,
          )
        : tables.filter((t) => t.posture === 'ivfpq-recall-locked')}
  <section
    data-surface-widget="lancedb-ivf-pq-recall-drift-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-xs text-muted-foreground">
        degraded {sum.degradedTableCount}/{sum.tableCount} · minRecall {sum.minRecallAt10Pct}% · frags {sum.totalUnindexedFragments}
      </span>
    </header>
    <div class="flex flex-wrap items-center gap-1.5" role="tablist">
      {#each ['all', 'degraded', 'locked'] as const as tab (tab)}
        <button
          type="button"
          role="tab"
          aria-selected={tableFilter === tab}
          class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase {tableFilter === tab ? 'border-primary bg-primary/12 text-primary' : 'border-border bg-muted/40 text-muted-foreground'}"
          onclick={() => (tableFilter = tab)}
        >
          {tab}
        </button>
      {/each}
      {#if p.actionLabel && p.actionParam}
        <button
          type="button"
          data-testid="lancedb-recall-action-btn"
          class="ms-auto h-6 cursor-pointer rounded-[2px] border border-primary bg-primary px-2.5 text-[11px] font-medium text-primary-foreground"
          onclick={() => emitParam(p.actionParam, selectedTableId || 'compact-fragments')}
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
            data-testid="lancedb-recall-item-{item.id}"
            class="flex w-full cursor-pointer items-center justify-between gap-2 rounded-[2px] border px-2.5 py-1.5 text-start text-xs {selectedTableId === item.id ? 'border-primary bg-primary/8' : 'border-border bg-background hover:bg-muted/30'}"
            onclick={() => {
              selectedTableId = item.id;
              emitParam(p.param, item.datasetTable);
            }}
          >
            <span class="font-mono font-medium text-foreground">{item.datasetTable}</span>
            <span class="flex items-center gap-2 font-mono text-[11px] text-muted-foreground">
              <span>recall {item.recallAt10Pct}% · frags {item.unindexedFragments} · p99 {item.p99QueryMs}ms</span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {toneBadge(item.posture, 'ivfpq-recall-locked', 'unindexed-fragment-watch')}">
                {item.posture}
              </span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'redpanda-rack-partition-skew-card'}
  {@const p = props as unknown as RedpandaRackPartitionSkewCardWidgetProps}
  {@const topics = Array.isArray(p.topics) ? p.topics : []}
  {@const sum = computeRedpandaRackPartitionSummary(topics)}
  {@const visible =
    topicFilter === 'all'
      ? topics
      : topicFilter === 'violated'
        ? topics.filter(
            (tp) =>
              tp.posture === 'rack-violation-or-stall-risk' ||
              tp.rackViolations > 0 ||
              tp.leaderSkewPct >= 30,
          )
        : topics.filter((tp) => tp.posture === 'rack-quorum-balanced')}
  <section
    data-surface-widget="redpanda-rack-partition-skew-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-xs text-muted-foreground">
        violated {sum.violatedTopicCount}/{sum.topicCount} · rackErr {sum.totalRackViolations} · tierLag {sum.totalTieredUploadLagMb}MB
      </span>
    </header>
    <div class="flex flex-wrap items-center gap-1.5" role="tablist">
      {#each ['all', 'violated', 'balanced'] as const as tab (tab)}
        <button
          type="button"
          role="tab"
          aria-selected={topicFilter === tab}
          class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase {topicFilter === tab ? 'border-primary bg-primary/12 text-primary' : 'border-border bg-muted/40 text-muted-foreground'}"
          onclick={() => (topicFilter = tab)}
        >
          {tab}
        </button>
      {/each}
      {#if p.actionLabel && p.actionParam}
        <button
          type="button"
          data-testid="redpanda-rack-action-btn"
          class="ms-auto h-6 cursor-pointer rounded-[2px] border border-primary bg-primary px-2.5 text-[11px] font-medium text-primary-foreground"
          onclick={() => emitParam(p.actionParam, selectedTopicId || 'transfer-leadership')}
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
            data-testid="redpanda-rack-item-{item.id}"
            class="flex w-full cursor-pointer items-center justify-between gap-2 rounded-[2px] border px-2.5 py-1.5 text-start text-xs {selectedTopicId === item.id ? 'border-primary bg-primary/8' : 'border-border bg-background hover:bg-muted/30'}"
            onclick={() => {
              selectedTopicId = item.id;
              emitParam(p.param, item.clusterTopic);
            }}
          >
            <span class="font-mono font-medium text-foreground">{item.clusterTopic}</span>
            <span class="flex items-center gap-2 font-mono text-[11px] text-muted-foreground">
              <span>skew {item.leaderSkewPct}% · rack {item.rackViolations} · tier {item.tieredUploadLagMb}MB</span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {toneBadge(item.posture, 'rack-quorum-balanced', 'tiered-upload-lag-watch')}">
                {item.posture}
              </span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'coredns-upstream-servfail-card'}
  {@const p = props as unknown as CorednsUpstreamServfailCardWidgetProps}
  {@const zones = Array.isArray(p.zones) ? p.zones : []}
  {@const sum = computeCorednsUpstreamServfailSummary(zones)}
  {@const visible =
    zoneFilter === 'all'
      ? zones
      : zoneFilter === 'storm'
        ? zones.filter(
            (z) =>
              z.posture === 'servfail-storm-or-drop-risk' ||
              z.servfailRatePct >= 2 ||
              z.ndotsAmpRatio >= 4,
          )
        : zones.filter((z) => z.posture === 'resolver-cache-healthy')}
  <section
    data-surface-widget="coredns-upstream-servfail-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-xs text-muted-foreground">
        storms {sum.stormZoneCount}/{sum.zoneCount} · peakServfail {sum.peakServfailRatePct}% · minHit {sum.minCacheHitPct}%
      </span>
    </header>
    <div class="flex flex-wrap items-center gap-1.5" role="tablist">
      {#each ['all', 'storm', 'healthy'] as const as tab (tab)}
        <button
          type="button"
          role="tab"
          aria-selected={zoneFilter === tab}
          class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase {zoneFilter === tab ? 'border-primary bg-primary/12 text-primary' : 'border-border bg-muted/40 text-muted-foreground'}"
          onclick={() => (zoneFilter = tab)}
        >
          {tab}
        </button>
      {/each}
      {#if p.actionLabel && p.actionParam}
        <button
          type="button"
          data-testid="coredns-servfail-action-btn"
          class="ms-auto h-6 cursor-pointer rounded-[2px] border border-primary bg-primary px-2.5 text-[11px] font-medium text-primary-foreground"
          onclick={() => emitParam(p.actionParam, selectedZoneId || 'enable-autopath-cache')}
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
            data-testid="coredns-servfail-item-{item.id}"
            class="flex w-full cursor-pointer items-center justify-between gap-2 rounded-[2px] border px-2.5 py-1.5 text-start text-xs {selectedZoneId === item.id ? 'border-primary bg-primary/8' : 'border-border bg-background hover:bg-muted/30'}"
            onclick={() => {
              selectedZoneId = item.id;
              emitParam(p.param, item.zoneForwarder);
            }}
          >
            <span class="font-mono font-medium text-foreground">{item.zoneForwarder}</span>
            <span class="flex items-center gap-2 font-mono text-[11px] text-muted-foreground">
              <span>servfail {item.servfailRatePct}% · ndots {item.ndotsAmpRatio}x · hit {item.cacheHitPct}%</span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {toneBadge(item.posture, 'resolver-cache-healthy', 'ndots-amplification-watch')}">
                {item.posture}
              </span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{/if}
