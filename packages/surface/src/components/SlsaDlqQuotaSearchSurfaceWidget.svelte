<script lang="ts">
  import type { SurfaceWidgetRendererProps } from '../render-catalog.js';
  import {
    computeQueueDeadLetterSummary,
    computeSearchRelevanceBenchSummary,
    computeSupplyChainAttestationSummary,
    computeTenantQuotaAnomalySummary,
  } from '../slsa-dlq-quota-search-definitions.js';

  let {
    widgetId = '',
    widgetType = '',
    props,
    onSubmitValues,
  }: SurfaceWidgetRendererProps = $props();

  let selectedArtifactId = $state('');
  let slsaFilter = $state<'all' | 'blocked' | 'verified'>('all');
  let selectedQueueId = $state('');
  let dlqFilter = $state<'all' | 'redriveable' | 'schema'>('all');
  let selectedTenantId = $state('');
  let tenantFilter = $state<'all' | 'noisy' | 'throttled'>('all');
  let selectedCohortId = $state('');
  let cohortFilter = $state<'all' | 'degraded' | 'optimal'>('all');

  function normalizeParamKey(raw: unknown): string {
    if (typeof raw !== 'string') return '';
    return raw.trim().replace(/^\$/u, '');
  }

  function emitParam(paramRaw: unknown, nextVal: string | number | boolean | null): void {
    const key = normalizeParamKey(paramRaw);
    if (!key) return;
    onSubmitValues?.({ [key]: nextVal });
  }

  function gateBadge(status: string): string {
    if (status === 'verified') return 'bg-success/15 text-success';
    if (status === 'provenance-mismatch') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function tenantPostureBadge(posture: string): string {
    if (posture === 'isolated') return 'bg-success/15 text-success';
    if (posture === 'throttled') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function searchVerdictBadge(verdict: string): string {
    if (verdict === 'optimal') return 'bg-success/15 text-success';
    if (verdict === 'watch') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  const title = $derived(typeof props['title'] === 'string' ? props['title'] : '');
</script>

{#if widgetType === 'supply-chain-attestation-card'}
  {@const hasParam = typeof props['param'] === 'string' && props['param'].length > 0}
  {@const actionLabel = typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasAction = typeof props['actionParam'] === 'string' && props['actionParam'].length > 0 && actionLabel.length > 0}
  {@const rawArtifacts = Array.isArray(props['artifacts'])
    ? props['artifacts'].filter(
        (
          it,
        ): it is {
          id: string;
          artifactName: string;
          digestShort: string;
          slsaLevel: 'L1' | 'L2' | 'L3' | 'L4';
          signed: boolean;
          hermeticBuild: boolean;
          provenanceIssuer: string;
          gateStatus: 'verified' | 'unsigned' | 'provenance-mismatch' | 'policy-blocked';
        } => Boolean(it && typeof it === 'object' && typeof (it as Record<string, unknown>)['id'] === 'string'),
      )
    : []}
  {@const summary = computeSupplyChainAttestationSummary(rawArtifacts)}
  {@const visibleArtifacts =
    slsaFilter === 'all'
      ? rawArtifacts
      : slsaFilter === 'blocked'
        ? rawArtifacts.filter((a) => a.gateStatus !== 'verified' || !a.signed)
        : rawArtifacts.filter((a) => a.gateStatus === 'verified' && a.signed)}
  <section
    class="flex w-full min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4 text-foreground"
    data-surface-widget="supply-chain-attestation-card"
    data-widget-id={widgetId}
    data-testid="surface-supply-chain-attestation-card"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-1.5 font-mono text-[11px] tabular-nums">
        <h4 class="m-0 font-sans text-sm font-semibold text-foreground">{title}</h4>
        <span class="rounded-[2px] px-1.5 py-0.5 font-semibold {summary.promotionReady ? 'bg-success/15 text-success' : 'bg-destructive/15 text-destructive'}">
          {summary.verifiedCount}/{summary.totalArtifacts} verified
        </span>
        <span class="rounded-[2px] bg-info/15 px-1.5 py-0.5 font-semibold text-info">
          hermetic {summary.hermeticPercent}%
        </span>
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        <div class="flex flex-wrap items-center gap-1" role="tablist" aria-label="Supply-chain filter">
          {#each ['all', 'blocked', 'verified'] as fKey (fKey)}
            <button
              type="button"
              role="tab"
              aria-selected={slsaFilter === fKey}
              data-testid="surface-slsa-filter-{widgetId}-{fKey}"
              class="cursor-pointer rounded-[2px] border-0 px-2 py-0.5 font-mono text-[10px] font-medium uppercase transition-colors {slsaFilter === fKey ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground'}"
              onclick={() => {
                slsaFilter = fKey as 'all' | 'blocked' | 'verified';
              }}
            >
              {fKey}
            </button>
          {/each}
        </div>
        {#if hasAction}
          <button
            type="button"
            data-testid="surface-slsa-action-{widgetId}"
            class="inline-flex h-6 cursor-pointer items-center rounded-[2px] border-0 bg-primary px-2.5 font-sans text-[11px] font-medium text-primary-foreground transition-opacity hover:opacity-90"
            onclick={() => emitParam(props['actionParam'], 'promote_verified_bundle')}
          >
            {actionLabel}
          </button>
        {/if}
      </div>
    </div>

    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visibleArtifacts as art (art.id)}
        {@const isSelected = selectedArtifactId === art.id}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="surface-slsa-row-{widgetId}-{art.id}"
            class="flex w-full flex-wrap items-center justify-between gap-2 rounded-[4px] border px-2.5 py-2 text-start text-xs transition-colors {isSelected ? 'border-primary bg-primary/6' : 'border-border bg-background'} {hasParam ? 'cursor-pointer hover:border-primary/60' : 'cursor-default'}"
            onclick={() => {
              if (!hasParam) return;
              selectedArtifactId = art.id;
              emitParam(props['param'], art.id);
            }}
          >
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="font-mono font-semibold text-foreground">{art.artifactName}</span>
              <span class="rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                SLSA {art.slsaLevel} · {art.digestShort}
              </span>
            </div>
            <div class="flex flex-wrap items-center gap-2 font-mono text-[11px] tabular-nums">
              <span class="text-muted-foreground">{art.signed ? 'signed' : 'unsigned'} · {art.provenanceIssuer}</span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold {gateBadge(art.gateStatus)}">
                {art.gateStatus}
              </span>
            </div>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'queue-dead-letter-card'}
  {@const hasParam = typeof props['param'] === 'string' && props['param'].length > 0}
  {@const actionLabel = typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasAction = typeof props['actionParam'] === 'string' && props['actionParam'].length > 0 && actionLabel.length > 0}
  {@const rawQueues = Array.isArray(props['queues'])
    ? props['queues'].filter(
        (
          it,
        ): it is {
          id: string;
          queueName: string;
          consumerGroup: string;
          deadLetterCount: number;
          oldestAgeMinutes: number;
          failureClass: 'schema-decode' | 'downstream-timeout' | 'quota-throttled' | 'idempotency-conflict';
          redriveEligible: boolean;
        } => Boolean(it && typeof it === 'object' && typeof (it as Record<string, unknown>)['id'] === 'string'),
      )
    : []}
  {@const summary = computeQueueDeadLetterSummary(rawQueues)}
  {@const visibleQueues =
    dlqFilter === 'all'
      ? rawQueues
      : dlqFilter === 'redriveable'
        ? rawQueues.filter((q) => q.redriveEligible && q.deadLetterCount > 0)
        : rawQueues.filter((q) => q.failureClass === 'schema-decode')}
  <section
    class="flex w-full min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4 text-foreground"
    data-surface-widget="queue-dead-letter-card"
    data-widget-id={widgetId}
    data-testid="surface-queue-dead-letter-card"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-1.5 font-mono text-[11px] tabular-nums">
        <h4 class="m-0 font-sans text-sm font-semibold text-foreground">{title}</h4>
        <span class="rounded-[2px] px-1.5 py-0.5 font-semibold {summary.totalDeadLetters === 0 ? 'bg-success/15 text-success' : 'bg-warning/15 text-warning'}">
          {summary.totalDeadLetters} poison msgs
        </span>
        <span class="rounded-[2px] bg-info/15 px-1.5 py-0.5 font-semibold text-info">
          oldest {summary.maxOldestAgeMinutes}m
        </span>
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        <div class="flex flex-wrap items-center gap-1" role="tablist" aria-label="DLQ filter">
          {#each ['all', 'redriveable', 'schema'] as fKey (fKey)}
            <button
              type="button"
              role="tab"
              aria-selected={dlqFilter === fKey}
              data-testid="surface-dlq-filter-{widgetId}-{fKey}"
              class="cursor-pointer rounded-[2px] border-0 px-2 py-0.5 font-mono text-[10px] font-medium uppercase transition-colors {dlqFilter === fKey ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground'}"
              onclick={() => {
                dlqFilter = fKey as 'all' | 'redriveable' | 'schema';
              }}
            >
              {fKey}
            </button>
          {/each}
        </div>
        {#if hasAction}
          <button
            type="button"
            data-testid="surface-dlq-action-{widgetId}"
            class="inline-flex h-6 cursor-pointer items-center rounded-[2px] border-0 bg-primary px-2.5 font-sans text-[11px] font-medium text-primary-foreground transition-opacity hover:opacity-90"
            onclick={() => emitParam(props['actionParam'], 'redrive_eligible_dlq_batches')}
          >
            {actionLabel}
          </button>
        {/if}
      </div>
    </div>

    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visibleQueues as q (q.id)}
        {@const isSelected = selectedQueueId === q.id}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="surface-dlq-row-{widgetId}-{q.id}"
            class="flex w-full flex-wrap items-center justify-between gap-2 rounded-[4px] border px-2.5 py-2 text-start text-xs transition-colors {isSelected ? 'border-primary bg-primary/6' : 'border-border bg-background'} {hasParam ? 'cursor-pointer hover:border-primary/60' : 'cursor-default'}"
            onclick={() => {
              if (!hasParam) return;
              selectedQueueId = q.id;
              emitParam(props['param'], q.id);
            }}
          >
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="font-mono font-semibold text-foreground">{q.queueName}</span>
              <span class="rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">{q.consumerGroup}</span>
            </div>
            <div class="flex flex-wrap items-center gap-2 font-mono text-[11px] tabular-nums">
              <span class="text-muted-foreground">{q.deadLetterCount} msgs · {q.oldestAgeMinutes}m · {q.failureClass}</span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold {q.redriveEligible ? 'bg-success/15 text-success' : 'bg-destructive/15 text-destructive'}">
                {q.redriveEligible ? 'redrive-ready' : 'manual-fix'}
              </span>
            </div>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'tenant-quota-anomaly-card'}
  {@const hasParam = typeof props['param'] === 'string' && props['param'].length > 0}
  {@const actionLabel = typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasAction = typeof props['actionParam'] === 'string' && props['actionParam'].length > 0 && actionLabel.length > 0}
  {@const rawTenants = Array.isArray(props['tenants'])
    ? props['tenants'].filter(
        (
          it,
        ): it is {
          id: string;
          tenantName: string;
          tier: 'enterprise' | 'growth' | 'sandbox';
          baselineRps: number;
          burstRps: number;
          throttleRejectPercent: number;
          posture: 'isolated' | 'throttled' | 'noisy-alert';
        } => Boolean(it && typeof it === 'object' && typeof (it as Record<string, unknown>)['id'] === 'string'),
      )
    : []}
  {@const summary = computeTenantQuotaAnomalySummary(rawTenants)}
  {@const visibleTenants =
    tenantFilter === 'all'
      ? rawTenants
      : tenantFilter === 'noisy'
        ? rawTenants.filter((t) => t.posture === 'noisy-alert')
        : rawTenants.filter((t) => t.posture !== 'isolated')}
  <section
    class="flex w-full min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4 text-foreground"
    data-surface-widget="tenant-quota-anomaly-card"
    data-widget-id={widgetId}
    data-testid="surface-tenant-quota-anomaly-card"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-1.5 font-mono text-[11px] tabular-nums">
        <h4 class="m-0 font-sans text-sm font-semibold text-foreground">{title}</h4>
        <span class="rounded-[2px] bg-info/15 px-1.5 py-0.5 font-semibold text-info">
          peak {summary.maxBurstMultiplier}x
        </span>
        {#if summary.noisyAlertCount > 0}
          <span class="rounded-[2px] bg-destructive/15 px-1.5 py-0.5 font-semibold text-destructive">
            {summary.noisyAlertCount} noisy-neighbor
          </span>
        {/if}
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        <div class="flex flex-wrap items-center gap-1" role="tablist" aria-label="Tenant quota filter">
          {#each ['all', 'noisy', 'throttled'] as fKey (fKey)}
            <button
              type="button"
              role="tab"
              aria-selected={tenantFilter === fKey}
              data-testid="surface-tenant-filter-{widgetId}-{fKey}"
              class="cursor-pointer rounded-[2px] border-0 px-2 py-0.5 font-mono text-[10px] font-medium uppercase transition-colors {tenantFilter === fKey ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground'}"
              onclick={() => {
                tenantFilter = fKey as 'all' | 'noisy' | 'throttled';
              }}
            >
              {fKey}
            </button>
          {/each}
        </div>
        {#if hasAction}
          <button
            type="button"
            data-testid="surface-tenant-action-{widgetId}"
            class="inline-flex h-6 cursor-pointer items-center rounded-[2px] border-0 bg-primary px-2.5 font-sans text-[11px] font-medium text-primary-foreground transition-opacity hover:opacity-90"
            onclick={() => emitParam(props['actionParam'], 'enforce_adaptive_quota_cap')}
          >
            {actionLabel}
          </button>
        {/if}
      </div>
    </div>

    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visibleTenants as ten (ten.id)}
        {@const isSelected = selectedTenantId === ten.id}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="surface-tenant-row-{widgetId}-{ten.id}"
            class="flex w-full flex-wrap items-center justify-between gap-2 rounded-[4px] border px-2.5 py-2 text-start text-xs transition-colors {isSelected ? 'border-primary bg-primary/6' : 'border-border bg-background'} {hasParam ? 'cursor-pointer hover:border-primary/60' : 'cursor-default'}"
            onclick={() => {
              if (!hasParam) return;
              selectedTenantId = ten.id;
              emitParam(props['param'], ten.id);
            }}
          >
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="font-semibold text-foreground">{ten.tenantName}</span>
              <span class="rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">{ten.tier}</span>
            </div>
            <div class="flex flex-wrap items-center gap-2 font-mono text-[11px] tabular-nums">
              <span class="text-muted-foreground">{ten.burstRps}/{ten.baselineRps} RPS · reject {ten.throttleRejectPercent}%</span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold {tenantPostureBadge(ten.posture)}">
                {ten.posture}
              </span>
            </div>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'search-relevance-bench-card'}
  {@const hasParam = typeof props['param'] === 'string' && props['param'].length > 0}
  {@const actionLabel = typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasAction = typeof props['actionParam'] === 'string' && props['actionParam'].length > 0 && actionLabel.length > 0}
  {@const rawCohorts = Array.isArray(props['cohorts'])
    ? props['cohorts'].filter(
        (
          it,
        ): it is {
          id: string;
          cohortName: string;
          retrieverMode: 'hybrid-rrf' | 'dense-vector' | 'lexical-bm25' | 'cross-encoder-rerank';
          ndcgAt10: number;
          mrrAt10: number;
          zeroResultPercent: number;
          latencyP95Ms: number;
          verdict: 'optimal' | 'watch' | 'degraded';
        } => Boolean(it && typeof it === 'object' && typeof (it as Record<string, unknown>)['id'] === 'string'),
      )
    : []}
  {@const summary = computeSearchRelevanceBenchSummary(rawCohorts)}
  {@const visibleCohorts =
    cohortFilter === 'all'
      ? rawCohorts
      : cohortFilter === 'degraded'
        ? rawCohorts.filter((c) => c.verdict === 'degraded' || c.ndcgAt10 < 0.7)
        : rawCohorts.filter((c) => c.verdict === 'optimal')}
  <section
    class="flex w-full min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4 text-foreground"
    data-surface-widget="search-relevance-bench-card"
    data-widget-id={widgetId}
    data-testid="surface-search-relevance-bench-card"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-1.5 font-mono text-[11px] tabular-nums">
        <h4 class="m-0 font-sans text-sm font-semibold text-foreground">{title}</h4>
        <span class="rounded-[2px] bg-info/15 px-1.5 py-0.5 font-semibold text-info">
          avg NDCG@10 {summary.avgNdcgAt10}
        </span>
        <span class="rounded-[2px] bg-muted px-1.5 py-0.5 text-muted-foreground">
          zero-hit {summary.avgZeroResultPercent}%
        </span>
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        <div class="flex flex-wrap items-center gap-1" role="tablist" aria-label="Search cohort filter">
          {#each ['all', 'degraded', 'optimal'] as fKey (fKey)}
            <button
              type="button"
              role="tab"
              aria-selected={cohortFilter === fKey}
              data-testid="surface-search-filter-{widgetId}-{fKey}"
              class="cursor-pointer rounded-[2px] border-0 px-2 py-0.5 font-mono text-[10px] font-medium uppercase transition-colors {cohortFilter === fKey ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground'}"
              onclick={() => {
                cohortFilter = fKey as 'all' | 'degraded' | 'optimal';
              }}
            >
              {fKey}
            </button>
          {/each}
        </div>
        {#if hasAction}
          <button
            type="button"
            data-testid="surface-search-action-{widgetId}"
            class="inline-flex h-6 cursor-pointer items-center rounded-[2px] border-0 bg-primary px-2.5 font-sans text-[11px] font-medium text-primary-foreground transition-opacity hover:opacity-90"
            onclick={() => emitParam(props['actionParam'], 'tune_rrf_reranker_weights')}
          >
            {actionLabel}
          </button>
        {/if}
      </div>
    </div>

    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visibleCohorts as coh (coh.id)}
        {@const isSelected = selectedCohortId === coh.id}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="surface-search-row-{widgetId}-{coh.id}"
            class="flex w-full flex-wrap items-center justify-between gap-2 rounded-[4px] border px-2.5 py-2 text-start text-xs transition-colors {isSelected ? 'border-primary bg-primary/6' : 'border-border bg-background'} {hasParam ? 'cursor-pointer hover:border-primary/60' : 'cursor-default'}"
            onclick={() => {
              if (!hasParam) return;
              selectedCohortId = coh.id;
              emitParam(props['param'], coh.id);
            }}
          >
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="font-semibold text-foreground">{coh.cohortName}</span>
              <span class="rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">{coh.retrieverMode}</span>
            </div>
            <div class="flex flex-wrap items-center gap-2 font-mono text-[11px] tabular-nums">
              <span class="text-muted-foreground">
                NDCG {coh.ndcgAt10} · MRR {coh.mrrAt10} · P95 {coh.latencyP95Ms}ms
              </span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold {searchVerdictBadge(coh.verdict)}">
                {coh.verdict}
              </span>
            </div>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{/if}
