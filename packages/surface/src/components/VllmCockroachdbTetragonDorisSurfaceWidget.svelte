<script lang="ts">
  import type { SurfaceWidgetRendererProps } from '../render-catalog.js';
  import {
    computeApacheDorisBeCompactionMemtableSummary,
    computeCockroachdbMultiregionSurvivalClosedtsSummary,
    computeTetragonRingbufSigkillRatelimitSummary,
    computeVllmPagedattentionKvcachePreemptionSummary,
    type ApacheDorisBeCompactionMemtableCardWidgetProps,
    type CockroachdbMultiregionSurvivalClosedtsCardWidgetProps,
    type TetragonRingbufSigkillRatelimitCardWidgetProps,
    type VllmPagedattentionKvcachePreemptionCardWidgetProps,
  } from '../vllm-cockroachdb-tetragon-doris-definitions.js';

  let {
    widgetId = '',
    widgetType = '',
    props,
    onSubmitValues,
  }: SurfaceWidgetRendererProps = $props();

  let selectedEngineId = $state('');
  let engineFilter = $state<'all' | 'preemption-risk' | 'fast'>('all');
  let selectedDbId = $state('');
  let dbFilter = $state<'all' | 'quorum-risk' | 'domiciled'>('all');
  let selectedPolicyId = $state('');
  let policyFilter = $state<'all' | 'drop-risk' | 'clean'>('all');
  let selectedTabletId = $state('');
  let tabletFilter = $state<'all' | 'stall-risk' | 'balanced'>('all');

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

{#if widgetType === 'vllm-pagedattention-kvcache-preemption-card'}
  {@const p = props as unknown as VllmPagedattentionKvcachePreemptionCardWidgetProps}
  {@const engines = Array.isArray(p.engines) ? p.engines : []}
  {@const sum = computeVllmPagedattentionKvcachePreemptionSummary(engines)}
  {@const visible =
    engineFilter === 'all'
      ? engines
      : engineFilter === 'preemption-risk'
        ? engines.filter(
            (e) =>
              e.posture === 'preemption-recompute-thrash-or-oom-risk' ||
              e.kvCacheUsagePct >= 95 ||
              e.preemptionRecomputePerMin >= 15,
          )
        : engines.filter((e) => e.posture === 'high-prefix-hit-zero-preemption-fast')}
  <section
    data-surface-widget="vllm-pagedattention-kvcache-preemption-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-xs text-muted-foreground">
        preemptRisk {sum.preemptionRiskCount}/{sum.engineCount} · maxKv {sum.maxKvCacheUsagePct}% · minHit {sum.minPrefixCacheHitPct}%
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-1.5" role="tablist">
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'preemption-risk', 'fast'] as const as tab (tab)}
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
          onclick={() => emitParam(p.actionParam ?? p.param, selectedEngineId || 'rebalance-vllm-kvcache-fp8')}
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
            {eng.engineModelReplicaGroup}
          </button>
          <div class="flex items-center gap-2 font-mono text-[11px]">
            <span class="text-muted-foreground">kv {eng.kvCacheUsagePct}% · preempt {eng.preemptionRecomputePerMin}/m · hit {eng.prefixCacheHitPct}%</span>
            <span class="rounded-[2px] px-1.5 py-0.5 uppercase {toneBadge(eng.posture, 'high-prefix-hit-zero-preemption-fast', 'elevated-kvcache-or-prefix-miss-watch')}">
              {eng.posture}
            </span>
          </div>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'cockroachdb-multiregion-survival-closedts-card'}
  {@const p = props as unknown as CockroachdbMultiregionSurvivalClosedtsCardWidgetProps}
  {@const databases = Array.isArray(p.databases) ? p.databases : []}
  {@const sum = computeCockroachdbMultiregionSurvivalClosedtsSummary(databases)}
  {@const visible =
    dbFilter === 'all'
      ? databases
      : dbFilter === 'quorum-risk'
        ? databases.filter(
            (d) =>
              d.posture === 'region-quorum-fragile-or-domicile-drift-risk' ||
              d.closedTimestampLagMs >= 15000 ||
              d.nonDomiciledRangesCount > 0,
          )
        : databases.filter((d) => d.posture === 'region-survival-closedts-domiciled-fast')}
  <section
    data-surface-widget="cockroachdb-multiregion-survival-closedts-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-xs text-muted-foreground">
        quorumRisk {sum.quorumOrDomicileRiskCount}/{sum.databaseCount} · maxClosedTs {sum.maxClosedTimestampLagMs}ms · nonDom {sum.totalNonDomiciledRanges}
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-1.5" role="tablist">
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'quorum-risk', 'domiciled'] as const as tab (tab)}
          <button
            type="button"
            role="tab"
            aria-selected={dbFilter === tab}
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase {dbFilter === tab ? 'border-primary bg-primary/12 text-primary' : 'border-border bg-muted/40 text-muted-foreground'}"
            onclick={() => {
              dbFilter = tab;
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
          onclick={() => emitParam(p.actionParam ?? p.param, selectedDbId || 'enforce-crdb-region-survival-domicile')}
        >
          {p.actionLabel}
        </button>
      {/if}
    </div>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visible as db (db.id)}
        <li class="flex flex-wrap items-center justify-between gap-2 rounded-[2px] border border-border bg-muted/25 px-2.5 py-1.5 text-xs">
          <button
            type="button"
            class="cursor-pointer border-0 bg-transparent p-0 text-start font-mono text-xs font-medium text-foreground hover:text-primary"
            onclick={() => {
              selectedDbId = db.id;
              emitParam(p.param, db.id);
            }}
          >
            {db.databaseSurvivalRegionTopology}
          </button>
          <div class="flex items-center gap-2 font-mono text-[11px]">
            <span class="text-muted-foreground">closedTs {db.closedTimestampLagMs}ms · skew {db.crossRegionLeaseholderSkewPct}% · nonDom {db.nonDomiciledRangesCount}</span>
            <span class="rounded-[2px] px-1.5 py-0.5 uppercase {toneBadge(db.posture, 'region-survival-closedts-domiciled-fast', 'elevated-closedts-or-lease-skew-watch')}">
              {db.posture}
            </span>
          </div>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'tetragon-ringbuf-sigkill-ratelimit-card'}
  {@const p = props as unknown as TetragonRingbufSigkillRatelimitCardWidgetProps}
  {@const policies = Array.isArray(p.policies) ? p.policies : []}
  {@const sum = computeTetragonRingbufSigkillRatelimitSummary(policies)}
  {@const visible =
    policyFilter === 'all'
      ? policies
      : policyFilter === 'drop-risk'
        ? policies.filter(
            (pl) =>
              pl.posture === 'ringbuf-event-drop-or-sigkill-storm-risk' ||
              pl.ringbufLostEventsPerMin >= 20 ||
              pl.unratelimitedOverridesCount > 0,
          )
        : policies.filter((pl) => pl.posture === 'zero-ringbuf-drop-scoped-sigkill-clean')}
  <section
    data-surface-widget="tetragon-ringbuf-sigkill-ratelimit-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-xs text-muted-foreground">
        dropRisk {sum.ringbufOrSigkillRiskCount}/{sum.policyCount} · lost {sum.totalRingbufLostEventsPerMin}/m · maxKill {sum.maxSigkillEnforcementsPerMin}/m
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-1.5" role="tablist">
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'drop-risk', 'clean'] as const as tab (tab)}
          <button
            type="button"
            role="tab"
            aria-selected={policyFilter === tab}
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase {policyFilter === tab ? 'border-primary bg-primary/12 text-primary' : 'border-border bg-muted/40 text-muted-foreground'}"
            onclick={() => {
              policyFilter = tab;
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
          onclick={() => emitParam(p.actionParam ?? p.param, selectedPolicyId || 'expand-tetragon-ringbuf-64mb')}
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
              selectedPolicyId = pl.id;
              emitParam(p.param, pl.id);
            }}
          >
            {pl.clusterNodeTracingPolicy}
          </button>
          <div class="flex items-center gap-2 font-mono text-[11px]">
            <span class="text-muted-foreground">lost {pl.ringbufLostEventsPerMin}/m · kill {pl.sigkillEnforcementsPerMin}/m · unrated {pl.unratelimitedOverridesCount}</span>
            <span class="rounded-[2px] px-1.5 py-0.5 uppercase {toneBadge(pl.posture, 'zero-ringbuf-drop-scoped-sigkill-clean', 'minor-ringbuf-pressure-or-burst-watch')}">
              {pl.posture}
            </span>
          </div>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'apache-doris-be-compaction-memtable-card'}
  {@const p = props as unknown as ApacheDorisBeCompactionMemtableCardWidgetProps}
  {@const tablets = Array.isArray(p.tablets) ? p.tablets : []}
  {@const sum = computeApacheDorisBeCompactionMemtableSummary(tablets)}
  {@const visible =
    tabletFilter === 'all'
      ? tablets
      : tabletFilter === 'stall-risk'
        ? tablets.filter(
            (t) =>
              t.posture === 'status-e-235-version-stall-or-oom-risk' ||
              t.maxTabletCompactionScore >= 1000 ||
              t.tooManyVersionErrorsPerMin > 0,
          )
        : tablets.filter((t) => t.posture === 'compaction-balanced-memtable-clean')}
  <section
    data-surface-widget="apache-doris-be-compaction-memtable-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-xs text-muted-foreground">
        stallRisk {sum.versionStallRiskCount}/{sum.tabletGroupCount} · peakScore {sum.peakCompactionScore} · e235 {sum.totalTooManyVersionErrorsPerMin}/m
      </span>
    </header>
    <div class="flex flex-wrap items-center justify-between gap-1.5" role="tablist">
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'stall-risk', 'balanced'] as const as tab (tab)}
          <button
            type="button"
            role="tab"
            aria-selected={tabletFilter === tab}
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase {tabletFilter === tab ? 'border-primary bg-primary/12 text-primary' : 'border-border bg-muted/40 text-muted-foreground'}"
            onclick={() => {
              tabletFilter = tab;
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
          onclick={() => emitParam(p.actionParam ?? p.param, selectedTabletId || 'trigger-doris-cumulative-compaction')}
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
              selectedTabletId = tb.id;
              emitParam(p.param, tb.id);
            }}
          >
            {tb.clusterDatabaseTabletGroup}
          </button>
          <div class="flex items-center gap-2 font-mono text-[11px]">
            <span class="text-muted-foreground">score {tb.maxTabletCompactionScore} · flushQ {tb.memtableFlushQueueDepth} · e235 {tb.tooManyVersionErrorsPerMin}/m</span>
            <span class="rounded-[2px] px-1.5 py-0.5 uppercase {toneBadge(tb.posture, 'compaction-balanced-memtable-clean', 'compaction-backlog-or-flush-queue-watch')}">
              {tb.posture}
            </span>
          </div>
        </li>
      {/each}
    </ul>
  </section>
{/if}
