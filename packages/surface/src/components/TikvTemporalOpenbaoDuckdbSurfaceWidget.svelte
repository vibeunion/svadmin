<script lang="ts">
  import type { SurfaceWidgetRendererProps } from '../render-catalog.js';
  import {
    computeDuckdbMotherduckSpillMemorySummary,
    computeOpenbaoKmsAutounsealLeaseSummary,
    computeTemporalHistoryShardStickySummary,
    computeTikvRaftstoreCoprocessorSplitSummary,
    type DuckdbMotherduckSpillMemoryCardWidgetProps,
    type OpenbaoKmsAutounsealLeaseCardWidgetProps,
    type TemporalHistoryShardStickyCardWidgetProps,
    type TikvRaftstoreCoprocessorSplitCardWidgetProps,
  } from '../tikv-temporal-openbao-duckdb-definitions.js';

  let {
    widgetId = '',
    widgetType = '',
    props,
    onSubmitValues,
  }: SurfaceWidgetRendererProps = $props();

  let selectedStoreId = $state('');
  let storeFilter = $state<'all' | 'stall-risk' | 'balanced'>('all');
  let selectedNamespaceId = $state('');
  let namespaceFilter = $state<'all' | 'shard-risk' | 'warm'>('all');
  let selectedRealmId = $state('');
  let realmFilter = $state<'all' | 'seal-risk' | 'clean'>('all');
  let selectedEngineId = $state('');
  let engineFilter = $state<'all' | 'spill-risk' | 'in-memory'>('all');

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

{#if widgetType === 'tikv-raftstore-coprocessor-split-card'}
  {@const p = props as unknown as TikvRaftstoreCoprocessorSplitCardWidgetProps}
  {@const stores = Array.isArray(p.stores) ? p.stores : []}
  {@const sum = computeTikvRaftstoreCoprocessorSplitSummary(stores)}
  {@const visible =
    storeFilter === 'all'
      ? stores
      : storeFilter === 'stall-risk'
        ? stores.filter(
            (st) =>
              st.posture === 'heartbeat-storm-or-compaction-stall-risk' ||
              st.pendingCompactionGib >= 192 ||
              st.coprocessorReadP99Ms >= 5000 ||
              st.unhibernatedHotRegionsCount >= 64,
          )
        : stores.filter((st) => st.posture === 'raftstore-hibernate-coprocessor-balanced')}
  <section
    data-surface-widget="tikv-raftstore-coprocessor-split-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-xs text-muted-foreground">
        stallRisk {sum.stallOrHotspotRiskCount}/{sum.storeCount} · maxCompaction {sum.maxPendingCompactionGib}GiB · copP99 {sum.maxCoprocessorReadP99Ms}ms
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-1.5" role="tablist">
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'stall-risk', 'balanced'] as const as tab (tab)}
          <button
            type="button"
            role="tab"
            aria-selected={storeFilter === tab}
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase {storeFilter === tab ? 'border-primary bg-primary/12 text-primary' : 'border-border bg-muted/40 text-muted-foreground'}"
            onclick={() => {
              storeFilter = tab;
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
          onclick={() => emitParam(p.actionParam ?? p.param, selectedStoreId || 'rebalance-tikv-regions')}
        >
          {p.actionLabel}
        </button>
      {/if}
    </div>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visible as st (st.id)}
        <li class="flex flex-wrap items-center justify-between gap-2 rounded-[2px] border border-border bg-muted/25 px-2.5 py-1.5 text-xs">
          <button
            type="button"
            class="cursor-pointer border-0 bg-transparent p-0 text-start font-mono text-xs font-medium text-foreground hover:text-primary"
            onclick={() => {
              selectedStoreId = st.id;
              emitParam(p.param, st.id);
            }}
          >
            {st.clusterStoreKeyspace}
          </button>
          <div class="flex items-center gap-2 font-mono text-[11px]">
            <span class="text-muted-foreground">
              compact {st.pendingCompactionGib}GiB · copP99 {st.coprocessorReadP99Ms}ms · hotReg {st.unhibernatedHotRegionsCount}
            </span>
            <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {toneBadge(st.posture, 'raftstore-hibernate-coprocessor-balanced', 'large-region-or-coprocessor-scan-watch')}">
              {st.posture}
            </span>
          </div>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'temporal-history-shard-sticky-card'}
  {@const p = props as unknown as TemporalHistoryShardStickyCardWidgetProps}
  {@const namespaces = Array.isArray(p.namespaces) ? p.namespaces : []}
  {@const sum = computeTemporalHistoryShardStickySummary(namespaces)}
  {@const visible =
    namespaceFilter === 'all'
      ? namespaces
      : namespaceFilter === 'shard-risk'
        ? namespaces.filter(
            (ns) =>
              ns.posture === 'history-blob-limit-or-shard-lock-risk' ||
              ns.maxEventHistoryLen >= 35000 ||
              ns.shardLockContentionPct >= 25 ||
              ns.stickyCacheTimeoutRatePct >= 15,
          )
        : namespaces.filter((ns) => ns.posture === 'sharded-history-bounded-sticky-warm')}
  <section
    data-surface-widget="temporal-history-shard-sticky-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-xs text-muted-foreground">
        shardRisk {sum.historyOrShardRiskCount}/{sum.namespaceCount} · peakEvents {sum.peakEventHistoryLen} · lock {sum.maxShardLockContentionPct}%
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-1.5" role="tablist">
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'shard-risk', 'warm'] as const as tab (tab)}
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
          onclick={() => emitParam(p.actionParam ?? p.param, selectedNamespaceId || 'enforce-continue-as-new')}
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
            {ns.namespaceTaskQueueShardPool}
          </button>
          <div class="flex items-center gap-2 font-mono text-[11px]">
            <span class="text-muted-foreground">
              events {ns.maxEventHistoryLen} · lock {ns.shardLockContentionPct}% · stickyMiss {ns.stickyCacheTimeoutRatePct}%
            </span>
            <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {toneBadge(ns.posture, 'sharded-history-bounded-sticky-warm', 'event-growth-or-sticky-eviction-watch')}">
              {ns.posture}
            </span>
          </div>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'openbao-kms-autounseal-lease-card'}
  {@const p = props as unknown as OpenbaoKmsAutounsealLeaseCardWidgetProps}
  {@const realms = Array.isArray(p.realms) ? p.realms : []}
  {@const sum = computeOpenbaoKmsAutounsealLeaseSummary(realms)}
  {@const visible =
    realmFilter === 'all'
      ? realms
      : realmFilter === 'seal-risk'
        ? realms.filter(
            (rm) =>
              rm.posture === 'seal-degraded-or-audit-drop-block-risk' ||
              rm.auditSinkDropsCount > 0 ||
              rm.kekRotationAgeDays >= 90 ||
              rm.expiringLeasesBacklogCount >= 5000,
          )
        : realms.filter((rm) => rm.posture === 'kms-unsealed-kek-fresh-audit-clean')}
  <section
    data-surface-widget="openbao-kms-autounseal-lease-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-xs text-muted-foreground">
        sealRisk {sum.sealOrAuditRiskCount}/{sum.realmCount} · maxKekAge {sum.maxKekRotationAgeDays}d · leases {sum.totalExpiringLeasesBacklog}
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-1.5" role="tablist">
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'seal-risk', 'clean'] as const as tab (tab)}
          <button
            type="button"
            role="tab"
            aria-selected={realmFilter === tab}
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase {realmFilter === tab ? 'border-primary bg-primary/12 text-primary' : 'border-border bg-muted/40 text-muted-foreground'}"
            onclick={() => {
              realmFilter = tab;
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
          onclick={() => emitParam(p.actionParam ?? p.param, selectedRealmId || 'rotate-transit-kek')}
        >
          {p.actionLabel}
        </button>
      {/if}
    </div>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visible as rm (rm.id)}
        <li class="flex flex-wrap items-center justify-between gap-2 rounded-[2px] border border-border bg-muted/25 px-2.5 py-1.5 text-xs">
          <button
            type="button"
            class="cursor-pointer border-0 bg-transparent p-0 text-start font-mono text-xs font-medium text-foreground hover:text-primary"
            onclick={() => {
              selectedRealmId = rm.id;
              emitParam(p.param, rm.id);
            }}
          >
            {rm.clusterMountTransitRealm}
          </button>
          <div class="flex items-center gap-2 font-mono text-[11px]">
            <span class="text-muted-foreground">
              kekAge {rm.kekRotationAgeDays}d · leases {rm.expiringLeasesBacklogCount} · auditDrop {rm.auditSinkDropsCount}
            </span>
            <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {toneBadge(rm.posture, 'kms-unsealed-kek-fresh-audit-clean', 'kek-rotation-window-or-lease-burst-watch')}">
              {rm.posture}
            </span>
          </div>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'duckdb-motherduck-spill-memory-card'}
  {@const p = props as unknown as DuckdbMotherduckSpillMemoryCardWidgetProps}
  {@const engines = Array.isArray(p.engines) ? p.engines : []}
  {@const sum = computeDuckdbMotherduckSpillMemorySummary(engines)}
  {@const visible =
    engineFilter === 'all'
      ? engines
      : engineFilter === 'spill-risk'
        ? engines.filter(
            (eng) =>
              eng.posture === 'oom-buffer-eviction-or-spill-thrash-risk' ||
              eng.bufferPoolUsedPct >= 92 ||
              eng.tempSpillGib >= 64 ||
              eng.parquetHttpfsRetriesPerMin >= 20,
          )
        : engines.filter((eng) => eng.posture === 'vectorized-in-memory-zero-spill-fast')}
  <section
    data-surface-widget="duckdb-motherduck-spill-memory-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-xs text-muted-foreground">
        spillRisk {sum.spillOrOomRiskCount}/{sum.engineCount} · maxBuf {sum.maxBufferPoolUsedPct}% · spill {sum.totalTempSpillGib}GiB
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-1.5" role="tablist">
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'spill-risk', 'in-memory'] as const as tab (tab)}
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
          onclick={() => emitParam(p.actionParam ?? p.param, selectedEngineId || 'flush-duckdb-temp-spill')}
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
            {eng.ducklingCatalogDatabaseAttach}
          </button>
          <div class="flex items-center gap-2 font-mono text-[11px]">
            <span class="text-muted-foreground">
              buf {eng.bufferPoolUsedPct}% · spill {eng.tempSpillGib}GiB · httpfsRetry {eng.parquetHttpfsRetriesPerMin}/m
            </span>
            <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {toneBadge(eng.posture, 'vectorized-in-memory-zero-spill-fast', 'ssd-temp-spill-or-httpfs-retry-watch')}">
              {eng.posture}
            </span>
          </div>
        </li>
      {/each}
    </ul>
  </section>
{/if}
