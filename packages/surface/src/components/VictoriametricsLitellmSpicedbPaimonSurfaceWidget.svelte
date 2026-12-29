<script lang="ts">
  import type { SurfaceWidgetRendererProps } from '../render-catalog.js';
  import {
    computeApachePaimonChangelogCompactionSummary,
    computeLitellmProxyRouterCooldownSpendSummary,
    computeSpicedbDispatchCacheQuantizationSummary,
    computeVictoriametricsVmstorageChurnIndexdbSummary,
    type ApachePaimonChangelogCompactionCardWidgetProps,
    type LitellmProxyRouterCooldownSpendCardWidgetProps,
    type SpicedbDispatchCacheQuantizationCardWidgetProps,
    type VictoriametricsVmstorageChurnIndexdbCardWidgetProps,
  } from '../victoriametrics-litellm-spicedb-paimon-definitions.js';

  let {
    widgetId = '',
    widgetType = '',
    props,
    onSubmitValues,
  }: SurfaceWidgetRendererProps = $props();

  let selectedClusterId = $state('');
  let clusterFilter = $state<'all' | 'churn-risk' | 'fast'>('all');
  let selectedRouterId = $state('');
  let routerFilter = $state<'all' | 'spend-risk' | 'healthy'>('all');
  let selectedNamespaceId = $state('');
  let namespaceFilter = $state<'all' | 'staleness-risk' | 'fenced'>('all');
  let selectedTableId = $state('');
  let tableFilter = $state<'all' | 'stall-risk' | 'compacted'>('all');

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

{#if widgetType === 'victoriametrics-vmstorage-churn-indexdb-card'}
  {@const p = props as unknown as VictoriametricsVmstorageChurnIndexdbCardWidgetProps}
  {@const clusters = Array.isArray(p.clusters) ? p.clusters : []}
  {@const sum = computeVictoriametricsVmstorageChurnIndexdbSummary(clusters)}
  {@const visible =
    clusterFilter === 'all'
      ? clusters
      : clusterFilter === 'churn-risk'
        ? clusters.filter(
            (cl) =>
              cl.posture === 'high-cardinality-oom-or-slow-insert-risk' ||
              cl.dailySeriesChurnPct >= 45 ||
              cl.indexdbCacheMissPct >= 35 ||
              cl.slowInsertsPerMin >= 120,
          )
        : clusters.filter((cl) => cl.posture === 'low-churn-indexdb-cached-fast')}
  <section
    data-surface-widget="victoriametrics-vmstorage-churn-indexdb-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-xs text-muted-foreground">
        churnRisk {sum.churnOrOomRiskCount}/{sum.clusterCount} · maxChurn {sum.maxDailySeriesChurnPct}% · indexdbMiss {sum.maxIndexdbCacheMissPct}%
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-1.5" role="tablist">
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'churn-risk', 'fast'] as const as tab (tab)}
          <button
            type="button"
            role="tab"
            aria-selected={clusterFilter === tab}
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase {clusterFilter === tab ? 'border-primary bg-primary/12 text-primary' : 'border-border bg-muted/40 text-muted-foreground'}"
            onclick={() => {
              clusterFilter = tab;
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
          onclick={() => emitParam(p.actionParam ?? p.param, selectedClusterId || 'enforce-vmstorage-cardinality-limiter')}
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
              selectedClusterId = cl.id;
              emitParam(p.param, cl.id);
            }}
          >
            {cl.clusterVmstorageTenantShard}
          </button>
          <div class="flex items-center gap-2 font-mono text-[11px]">
            <span class="text-muted-foreground">
              churn {cl.dailySeriesChurnPct}% · indexMiss {cl.indexdbCacheMissPct}% · slowIns {cl.slowInsertsPerMin}/m
            </span>
            <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {toneBadge(cl.posture, 'low-churn-indexdb-cached-fast', 'elevated-churn-or-indexdb-miss-watch')}">
              {cl.posture}
            </span>
          </div>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'litellm-proxy-router-cooldown-spend-card'}
  {@const p = props as unknown as LitellmProxyRouterCooldownSpendCardWidgetProps}
  {@const routers = Array.isArray(p.routers) ? p.routers : []}
  {@const sum = computeLitellmProxyRouterCooldownSpendSummary(routers)}
  {@const visible =
    routerFilter === 'all'
      ? routers
      : routerFilter === 'spend-risk'
        ? routers.filter(
            (rt) =>
              rt.posture === 'budget-exhaustion-or-all-deployments-cooled-risk' ||
              rt.dailySpendBurnPct >= 90 ||
              rt.cooldownDeploymentsCount >= 3 ||
              rt.fallbackLatencyP99Ms >= 8000,
          )
        : routers.filter((rt) => rt.posture === 'spend-bounded-deployments-healthy')}
  <section
    data-surface-widget="litellm-proxy-router-cooldown-spend-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-xs text-muted-foreground">
        spendRisk {sum.spendOrCooldownRiskCount}/{sum.routerCount} · maxBurn {sum.maxDailySpendBurnPct}% · cooled {sum.totalCooldownDeployments}
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-1.5" role="tablist">
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'spend-risk', 'healthy'] as const as tab (tab)}
          <button
            type="button"
            role="tab"
            aria-selected={routerFilter === tab}
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase {routerFilter === tab ? 'border-primary bg-primary/12 text-primary' : 'border-border bg-muted/40 text-muted-foreground'}"
            onclick={() => {
              routerFilter = tab;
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
          onclick={() => emitParam(p.actionParam ?? p.param, selectedRouterId || 'rebalance-litellm-router-pool')}
        >
          {p.actionLabel}
        </button>
      {/if}
    </div>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visible as rt (rt.id)}
        <li class="flex flex-wrap items-center justify-between gap-2 rounded-[2px] border border-border bg-muted/25 px-2.5 py-1.5 text-xs">
          <button
            type="button"
            class="cursor-pointer border-0 bg-transparent p-0 text-start font-mono text-xs font-medium text-foreground hover:text-primary"
            onclick={() => {
              selectedRouterId = rt.id;
              emitParam(p.param, rt.id);
            }}
          >
            {rt.routerModelGroupTenant}
          </button>
          <div class="flex items-center gap-2 font-mono text-[11px]">
            <span class="text-muted-foreground">
              burn {rt.dailySpendBurnPct}% · cooled {rt.cooldownDeploymentsCount} · fallbackP99 {rt.fallbackLatencyP99Ms}ms
            </span>
            <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {toneBadge(rt.posture, 'spend-bounded-deployments-healthy', 'budget-burn-or-partial-cooldown-watch')}">
              {rt.posture}
            </span>
          </div>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'spicedb-dispatch-cache-quantization-card'}
  {@const p = props as unknown as SpicedbDispatchCacheQuantizationCardWidgetProps}
  {@const namespaces = Array.isArray(p.namespaces) ? p.namespaces : []}
  {@const sum = computeSpicedbDispatchCacheQuantizationSummary(namespaces)}
  {@const visible =
    namespaceFilter === 'all'
      ? namespaces
      : namespaceFilter === 'staleness-risk'
        ? namespaces.filter(
            (ns) =>
              ns.posture === 'dispatch-storm-or-new-enemy-staleness-risk' ||
              ns.dispatchCacheHitPct < 55 ||
              ns.quantizationStalenessMs >= 30000 ||
              ns.caveatEvalLatencyP99Ms >= 150,
          )
        : namespaces.filter((ns) => ns.posture === 'high-cache-hit-zedtoken-fenced-fast')}
  <section
    data-surface-widget="spicedb-dispatch-cache-quantization-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-xs text-muted-foreground">
        dispatchRisk {sum.dispatchOrStalenessRiskCount}/{sum.namespaceCount} · minHit {sum.minDispatchCacheHitPct}% · caveatP99 {sum.maxCaveatEvalLatencyP99Ms}ms
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-1.5" role="tablist">
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'staleness-risk', 'fenced'] as const as tab (tab)}
          <button
            type="button"
            role="tab"
            aria-selected={namespaceFilter === tab}
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase {namespaceFilter === tab ? 'border-primary bg-primary/12 text-primary' : 'border-border bg-muted/40 text-muted-foreground'}"
            onclick={() => {
              namespaceFilter = tab;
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
          onclick={() => emitParam(p.actionParam ?? p.param, selectedNamespaceId || 'tighten-spicedb-zedtoken-quantization')}
        >
          {p.actionLabel}
        </button>
      {/if}
    </div>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visible as ns (ns.id)}
        <li class="flex flex-wrap items-center justify-between gap-2 rounded-[2px] border border-border bg-muted/25 px-2.5 py-1.5 text-xs">
          <button
            type="button"
            class="cursor-pointer border-0 bg-transparent p-0 text-start font-mono text-xs font-medium text-foreground hover:text-primary"
            onclick={() => {
              selectedNamespaceId = ns.id;
              emitParam(p.param, ns.id);
            }}
          >
            {ns.namespaceRelationCaveatRoute}
          </button>
          <div class="flex items-center gap-2 font-mono text-[11px]">
            <span class="text-muted-foreground">
              hit {ns.dispatchCacheHitPct}% · quant {ns.quantizationStalenessMs}ms · caveatP99 {ns.caveatEvalLatencyP99Ms}ms
            </span>
            <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {toneBadge(ns.posture, 'high-cache-hit-zedtoken-fenced-fast', 'cache-miss-or-quantization-window-watch')}">
              {ns.posture}
            </span>
          </div>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'apache-paimon-changelog-compaction-card'}
  {@const p = props as unknown as ApachePaimonChangelogCompactionCardWidgetProps}
  {@const tables = Array.isArray(p.tables) ? p.tables : []}
  {@const sum = computeApachePaimonChangelogCompactionSummary(tables)}
  {@const visible =
    tableFilter === 'all'
      ? tables
      : tableFilter === 'stall-risk'
        ? tables.filter(
            (tb) =>
              tb.posture === 'write-stall-backpressure-or-manifest-bloat-risk' ||
              tb.lsmSortedRunsCount >= 12 ||
              tb.changelogProducerLagSec >= 180 ||
              tb.smallManifestFilesPct >= 45,
          )
        : tables.filter((tb) => tb.posture === 'lsm-compacted-lookup-changelog-fresh')}
  <section
    data-surface-widget="apache-paimon-changelog-compaction-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-xs text-muted-foreground">
        stallRisk {sum.stallOrBloatRiskCount}/{sum.tableCount} · maxRuns {sum.maxLsmSortedRunsCount} · lag {sum.maxChangelogProducerLagSec}s
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-1.5" role="tablist">
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'stall-risk', 'compacted'] as const as tab (tab)}
          <button
            type="button"
            role="tab"
            aria-selected={tableFilter === tab}
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase {tableFilter === tab ? 'border-primary bg-primary/12 text-primary' : 'border-border bg-muted/40 text-muted-foreground'}"
            onclick={() => {
              tableFilter = tab;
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
          onclick={() => emitParam(p.actionParam ?? p.param, selectedTableId || 'compact-paimon-lsm-sorted-runs')}
        >
          {p.actionLabel}
        </button>
      {/if}
    </div>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visible as tb (tb.id)}
        <li class="flex flex-wrap items-center justify-between gap-2 rounded-[2px] border border-border bg-muted/25 px-2.5 py-1.5 text-xs">
          <button
            type="button"
            class="cursor-pointer border-0 bg-transparent p-0 text-start font-mono text-xs font-medium text-foreground hover:text-primary"
            onclick={() => {
              selectedTableId = tb.id;
              emitParam(p.param, tb.id);
            }}
          >
            {tb.catalogDatabasePaimonTable}
          </button>
          <div class="flex items-center gap-2 font-mono text-[11px]">
            <span class="text-muted-foreground">
              sortedRuns {tb.lsmSortedRunsCount} · changelogLag {tb.changelogProducerLagSec}s · smallManifest {tb.smallManifestFilesPct}%
            </span>
            <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {toneBadge(tb.posture, 'lsm-compacted-lookup-changelog-fresh', 'sorted-run-growth-or-changelog-lag-watch')}">
              {tb.posture}
            </span>
          </div>
        </li>
      {/each}
    </ul>
  </section>
{/if}
