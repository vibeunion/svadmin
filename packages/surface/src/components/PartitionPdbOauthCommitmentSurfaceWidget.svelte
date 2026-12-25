<script lang="ts">
  import type { SurfaceWidgetRendererProps } from '../render-catalog.js';
  import {
    computeFinopsCommitmentCoverageSummary,
    computeK8sPdbEvictionReadinessSummary,
    computeKafkaPartitionSkewSummary,
    computeOauthTokenScopeAuditSummary,
  } from '../partition-pdb-oauth-commitment-definitions.js';

  let {
    widgetId = '',
    widgetType = '',
    props,
    onSubmitValues,
  }: SurfaceWidgetRendererProps = $props();

  let selectedTopicId = $state('');
  let skewFilter = $state<'all' | 'skewed' | 'balanced'>('all');
  let selectedBudgetId = $state('');
  let pdbFilter = $state<'all' | 'blocked' | 'safe'>('all');
  let selectedClientId = $state('');
  let oauthFilter = $state<'all' | 'risky' | 'scoped'>('all');
  let selectedPoolId = $state('');
  let commitmentFilter = $state<'all' | 'action-needed' | 'optimal'>('all');

  function normalizeParamKey(raw: unknown): string {
    if (typeof raw !== 'string') return '';
    return raw.trim().replace(/^\$/u, '');
  }

  function emitParam(paramRaw: unknown, nextVal: string | number | boolean | null): void {
    const key = normalizeParamKey(paramRaw);
    if (!key) return;
    onSubmitValues?.({ [key]: nextVal });
  }

  function skewBadge(posture: string): string {
    if (posture === 'balanced') return 'bg-success/15 text-success';
    if (posture === 'hot-partition-skew') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function pdbBadge(status: string): string {
    if (status === 'drain-safe') return 'bg-success/15 text-success';
    if (status === 'single-pod-margin') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function oauthBadge(risk: string): string {
    if (risk === 'scoped-short-lived') return 'bg-success/15 text-success';
    if (risk === 'rotation-recommended') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function commitmentBadge(grade: string): string {
    if (grade === 'optimal') return 'bg-success/15 text-success';
    if (grade === 'under-hedged') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  const title = $derived(typeof props['title'] === 'string' ? props['title'] : '');
</script>

{#if widgetType === 'kafka-partition-skew-card'}
  {@const hasParam = typeof props['param'] === 'string' && props['param'].length > 0}
  {@const actionLabel = typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasAction = typeof props['actionParam'] === 'string' && props['actionParam'].length > 0 && actionLabel.length > 0}
  {@const rawTopics = Array.isArray(props['topics'])
    ? props['topics'].filter(
        (
          it,
        ): it is {
          id: string;
          topicName: string;
          partitionCount: number;
          maxPartitionLag: number;
          medianPartitionLag: number;
          underReplicatedPartitions: number;
          posture: 'balanced' | 'hot-partition-skew' | 'urp-critical';
        } => Boolean(it && typeof it === 'object' && typeof (it as Record<string, unknown>)['id'] === 'string'),
      )
    : []}
  {@const summary = computeKafkaPartitionSkewSummary(rawTopics)}
  {@const visibleTopics =
    skewFilter === 'all'
      ? rawTopics
      : skewFilter === 'skewed'
        ? rawTopics.filter((t) => t.posture !== 'balanced' || t.underReplicatedPartitions > 0)
        : rawTopics.filter((t) => t.posture === 'balanced')}
  <section
    class="flex w-full min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4 text-foreground"
    data-surface-widget="kafka-partition-skew-card"
    data-widget-id={widgetId}
    data-testid="surface-kafka-partition-skew-card"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-1.5 font-mono text-[11px] tabular-nums">
        <h4 class="m-0 font-sans text-sm font-semibold text-foreground">{title}</h4>
        <span class="rounded-[2px] px-1.5 py-0.5 font-semibold {summary.skewedOrUrpCount === 0 ? 'bg-success/15 text-success' : 'bg-warning/15 text-warning'}">
          {summary.skewedOrUrpCount}/{summary.totalTopics} skewed
        </span>
        <span class="rounded-[2px] bg-info/15 px-1.5 py-0.5 font-semibold text-info">
          peak {summary.peakSkewRatio}x · URP {summary.totalUnderReplicated}
        </span>
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        <div class="flex flex-wrap items-center gap-1" role="tablist" aria-label="Partition skew filter">
          {#each ['all', 'skewed', 'balanced'] as fKey (fKey)}
            <button
              type="button"
              role="tab"
              aria-selected={skewFilter === fKey}
              data-testid="surface-skew-filter-{widgetId}-{fKey}"
              class="cursor-pointer rounded-[2px] border-0 px-2 py-0.5 font-mono text-[10px] font-medium uppercase transition-colors {skewFilter === fKey ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground'}"
              onclick={() => {
                skewFilter = fKey as 'all' | 'skewed' | 'balanced';
              }}
            >
              {fKey}
            </button>
          {/each}
        </div>
        {#if hasAction}
          <button
            type="button"
            data-testid="surface-skew-action-{widgetId}"
            class="inline-flex h-6 cursor-pointer items-center rounded-[2px] border-0 bg-primary px-2.5 font-sans text-[11px] font-medium text-primary-foreground transition-opacity hover:opacity-90"
            onclick={() => emitParam(props['actionParam'], 'rebalance_hot_kafka_partitions')}
          >
            {actionLabel}
          </button>
        {/if}
      </div>
    </div>

    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visibleTopics as top (top.id)}
        {@const isSelected = selectedTopicId === top.id}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="surface-skew-row-{widgetId}-{top.id}"
            class="flex w-full flex-wrap items-center justify-between gap-2 rounded-[4px] border px-2.5 py-2 text-start text-xs transition-colors {isSelected ? 'border-primary bg-primary/6' : 'border-border bg-background'} {hasParam ? 'cursor-pointer hover:border-primary/60' : 'cursor-default'}"
            onclick={() => {
              if (!hasParam) return;
              selectedTopicId = top.id;
              emitParam(props['param'], top.id);
            }}
          >
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="font-mono font-semibold text-foreground">{top.topicName}</span>
              <span class="rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                {top.partitionCount} partitions · URP {top.underReplicatedPartitions}
              </span>
            </div>
            <div class="flex flex-wrap items-center gap-2 font-mono text-[11px] tabular-nums">
              <span class="text-muted-foreground">
                max lag {top.maxPartitionLag} / med {top.medianPartitionLag}
              </span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold {skewBadge(top.posture)}">
                {top.posture}
              </span>
            </div>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'k8s-pdb-eviction-readiness-card'}
  {@const hasParam = typeof props['param'] === 'string' && props['param'].length > 0}
  {@const actionLabel = typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasAction = typeof props['actionParam'] === 'string' && props['actionParam'].length > 0 && actionLabel.length > 0}
  {@const rawBudgets = Array.isArray(props['budgets'])
    ? props['budgets'].filter(
        (
          it,
        ): it is {
          id: string;
          workloadName: string;
          namespace: string;
          desiredHealthy: number;
          currentHealthy: number;
          disruptionsAllowed: number;
          status: 'drain-safe' | 'single-pod-margin' | 'eviction-blocked';
        } => Boolean(it && typeof it === 'object' && typeof (it as Record<string, unknown>)['id'] === 'string'),
      )
    : []}
  {@const summary = computeK8sPdbEvictionReadinessSummary(rawBudgets)}
  {@const visibleBudgets =
    pdbFilter === 'all'
      ? rawBudgets
      : pdbFilter === 'blocked'
        ? rawBudgets.filter((b) => b.status === 'eviction-blocked' || b.disruptionsAllowed === 0)
        : rawBudgets.filter((b) => b.status === 'drain-safe')}
  <section
    class="flex w-full min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4 text-foreground"
    data-surface-widget="k8s-pdb-eviction-readiness-card"
    data-widget-id={widgetId}
    data-testid="surface-k8s-pdb-eviction-readiness-card"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-1.5 font-mono text-[11px] tabular-nums">
        <h4 class="m-0 font-sans text-sm font-semibold text-foreground">{title}</h4>
        <span class="rounded-[2px] px-1.5 py-0.5 font-semibold {summary.blockedDrainCount === 0 ? 'bg-success/15 text-success' : 'bg-destructive/15 text-destructive'}">
          {summary.blockedDrainCount} drain blockers
        </span>
        <span class="rounded-[2px] bg-info/15 px-1.5 py-0.5 font-semibold text-info">
          {summary.totalDisruptionsAllowed} disruptions allowed
        </span>
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        <div class="flex flex-wrap items-center gap-1" role="tablist" aria-label="PDB eviction readiness filter">
          {#each ['all', 'blocked', 'safe'] as fKey (fKey)}
            <button
              type="button"
              role="tab"
              aria-selected={pdbFilter === fKey}
              data-testid="surface-pdb-filter-{widgetId}-{fKey}"
              class="cursor-pointer rounded-[2px] border-0 px-2 py-0.5 font-mono text-[10px] font-medium uppercase transition-colors {pdbFilter === fKey ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground'}"
              onclick={() => {
                pdbFilter = fKey as 'all' | 'blocked' | 'safe';
              }}
            >
              {fKey}
            </button>
          {/each}
        </div>
        {#if hasAction}
          <button
            type="button"
            data-testid="surface-pdb-action-{widgetId}"
            class="inline-flex h-6 cursor-pointer items-center rounded-[2px] border-0 bg-primary px-2.5 font-sans text-[11px] font-medium text-primary-foreground transition-opacity hover:opacity-90"
            onclick={() => emitParam(props['actionParam'], 'unblock_k8s_pdb_node_drain')}
          >
            {actionLabel}
          </button>
        {/if}
      </div>
    </div>

    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visibleBudgets as bgt (bgt.id)}
        {@const isSelected = selectedBudgetId === bgt.id}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="surface-pdb-row-{widgetId}-{bgt.id}"
            class="flex w-full flex-wrap items-center justify-between gap-2 rounded-[4px] border px-2.5 py-2 text-start text-xs transition-colors {isSelected ? 'border-primary bg-primary/6' : 'border-border bg-background'} {hasParam ? 'cursor-pointer hover:border-primary/60' : 'cursor-default'}"
            onclick={() => {
              if (!hasParam) return;
              selectedBudgetId = bgt.id;
              emitParam(props['param'], bgt.id);
            }}
          >
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="font-mono font-semibold text-foreground">{bgt.workloadName}</span>
              <span class="rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                ns/{bgt.namespace}
              </span>
            </div>
            <div class="flex flex-wrap items-center gap-2 font-mono text-[11px] tabular-nums">
              <span class="text-muted-foreground">
                healthy {bgt.currentHealthy}/{bgt.desiredHealthy} · allow {bgt.disruptionsAllowed}
              </span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold {pdbBadge(bgt.status)}">
                {bgt.status}
              </span>
            </div>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'oauth-token-scope-audit-card'}
  {@const hasParam = typeof props['param'] === 'string' && props['param'].length > 0}
  {@const actionLabel = typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasAction = typeof props['actionParam'] === 'string' && props['actionParam'].length > 0 && actionLabel.length > 0}
  {@const rawClients = Array.isArray(props['clients'])
    ? props['clients'].filter(
        (
          it,
        ): it is {
          id: string;
          clientName: string;
          grantType: string;
          ttlHours: number;
          refreshTokenRotated: boolean;
          wildcardScopeCount: number;
          risk: 'scoped-short-lived' | 'rotation-recommended' | 'wildcard-exposed';
        } => Boolean(it && typeof it === 'object' && typeof (it as Record<string, unknown>)['id'] === 'string'),
      )
    : []}
  {@const summary = computeOauthTokenScopeAuditSummary(rawClients)}
  {@const visibleClients =
    oauthFilter === 'all'
      ? rawClients
      : oauthFilter === 'risky'
        ? rawClients.filter((c) => c.risk !== 'scoped-short-lived' || c.wildcardScopeCount > 0)
        : rawClients.filter((c) => c.risk === 'scoped-short-lived')}
  <section
    class="flex w-full min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4 text-foreground"
    data-surface-widget="oauth-token-scope-audit-card"
    data-widget-id={widgetId}
    data-testid="surface-oauth-token-scope-audit-card"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-1.5 font-mono text-[11px] tabular-nums">
        <h4 class="m-0 font-sans text-sm font-semibold text-foreground">{title}</h4>
        <span class="rounded-[2px] px-1.5 py-0.5 font-semibold {summary.wildcardExposedCount === 0 ? 'bg-success/15 text-success' : 'bg-destructive/15 text-destructive'}">
          {summary.wildcardExposedCount} wildcard clients
        </span>
        <span class="rounded-[2px] bg-info/15 px-1.5 py-0.5 font-semibold text-info">
          rotated {summary.rotationCompliantCount}/{summary.totalClients}
        </span>
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        <div class="flex flex-wrap items-center gap-1" role="tablist" aria-label="OAuth token scope filter">
          {#each ['all', 'risky', 'scoped'] as fKey (fKey)}
            <button
              type="button"
              role="tab"
              aria-selected={oauthFilter === fKey}
              data-testid="surface-oauth-filter-{widgetId}-{fKey}"
              class="cursor-pointer rounded-[2px] border-0 px-2 py-0.5 font-mono text-[10px] font-medium uppercase transition-colors {oauthFilter === fKey ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground'}"
              onclick={() => {
                oauthFilter = fKey as 'all' | 'risky' | 'scoped';
              }}
            >
              {fKey}
            </button>
          {/each}
        </div>
        {#if hasAction}
          <button
            type="button"
            data-testid="surface-oauth-action-{widgetId}"
            class="inline-flex h-6 cursor-pointer items-center rounded-[2px] border-0 bg-primary px-2.5 font-sans text-[11px] font-medium text-primary-foreground transition-opacity hover:opacity-90"
            onclick={() => emitParam(props['actionParam'], 'revoke_overscoped_oauth_tokens')}
          >
            {actionLabel}
          </button>
        {/if}
      </div>
    </div>

    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visibleClients as cli (cli.id)}
        {@const isSelected = selectedClientId === cli.id}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="surface-oauth-row-{widgetId}-{cli.id}"
            class="flex w-full flex-wrap items-center justify-between gap-2 rounded-[4px] border px-2.5 py-2 text-start text-xs transition-colors {isSelected ? 'border-primary bg-primary/6' : 'border-border bg-background'} {hasParam ? 'cursor-pointer hover:border-primary/60' : 'cursor-default'}"
            onclick={() => {
              if (!hasParam) return;
              selectedClientId = cli.id;
              emitParam(props['param'], cli.id);
            }}
          >
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="font-mono font-semibold text-foreground">{cli.clientName}</span>
              <span class="rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                {cli.grantType} · {cli.refreshTokenRotated ? 'rotated' : 'static-refresh'}
              </span>
            </div>
            <div class="flex flex-wrap items-center gap-2 font-mono text-[11px] tabular-nums">
              <span class="text-muted-foreground">
                TTL {cli.ttlHours}h · wildcard {cli.wildcardScopeCount}
              </span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold {oauthBadge(cli.risk)}">
                {cli.risk}
              </span>
            </div>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'finops-commitment-coverage-card'}
  {@const currency = typeof props['currency'] === 'string' && props['currency'] ? props['currency'] : '$'}
  {@const hasParam = typeof props['param'] === 'string' && props['param'].length > 0}
  {@const actionLabel = typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasAction = typeof props['actionParam'] === 'string' && props['actionParam'].length > 0 && actionLabel.length > 0}
  {@const rawPools = Array.isArray(props['pools'])
    ? props['pools'].filter(
        (
          it,
        ): it is {
          id: string;
          poolLabel: string;
          committedSpendUsd: number;
          totalEligibleSpendUsd: number;
          unusedWasteUsd: number;
          grade: 'optimal' | 'under-hedged' | 'waste-alert';
        } => Boolean(it && typeof it === 'object' && typeof (it as Record<string, unknown>)['id'] === 'string'),
      )
    : []}
  {@const summary = computeFinopsCommitmentCoverageSummary(rawPools)}
  {@const visiblePools =
    commitmentFilter === 'all'
      ? rawPools
      : commitmentFilter === 'action-needed'
        ? rawPools.filter((p) => p.grade !== 'optimal')
        : rawPools.filter((p) => p.grade === 'optimal')}
  <section
    class="flex w-full min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4 text-foreground"
    data-surface-widget="finops-commitment-coverage-card"
    data-widget-id={widgetId}
    data-testid="surface-finops-commitment-coverage-card"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-1.5 font-mono text-[11px] tabular-nums">
        <h4 class="m-0 font-sans text-sm font-semibold text-foreground">{title}</h4>
        <span class="rounded-[2px] bg-success/15 px-1.5 py-0.5 font-semibold text-success">
          coverage {summary.aggregateCoveragePercent}%
        </span>
        <span class="rounded-[2px] px-1.5 py-0.5 font-semibold {summary.totalUnusedWasteUsd === 0 ? 'bg-info/15 text-info' : 'bg-warning/15 text-warning'}">
          waste {currency}{summary.totalUnusedWasteUsd}
        </span>
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        <div class="flex flex-wrap items-center gap-1" role="tablist" aria-label="FinOps commitment filter">
          {#each ['all', 'action-needed', 'optimal'] as fKey (fKey)}
            <button
              type="button"
              role="tab"
              aria-selected={commitmentFilter === fKey}
              data-testid="surface-commit-filter-{widgetId}-{fKey}"
              class="cursor-pointer rounded-[2px] border-0 px-2 py-0.5 font-mono text-[10px] font-medium uppercase transition-colors {commitmentFilter === fKey ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground'}"
              onclick={() => {
                commitmentFilter = fKey as 'all' | 'action-needed' | 'optimal';
              }}
            >
              {fKey}
            </button>
          {/each}
        </div>
        {#if hasAction}
          <button
            type="button"
            data-testid="surface-commit-action-{widgetId}"
            class="inline-flex h-6 cursor-pointer items-center rounded-[2px] border-0 bg-primary px-2.5 font-sans text-[11px] font-medium text-primary-foreground transition-opacity hover:opacity-90"
            onclick={() => emitParam(props['actionParam'], 'rebalance_finops_commitments')}
          >
            {actionLabel}
          </button>
        {/if}
      </div>
    </div>

    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visiblePools as pool (pool.id)}
        {@const isSelected = selectedPoolId === pool.id}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="surface-commit-row-{widgetId}-{pool.id}"
            class="flex w-full flex-wrap items-center justify-between gap-2 rounded-[4px] border px-2.5 py-2 text-start text-xs transition-colors {isSelected ? 'border-primary bg-primary/6' : 'border-border bg-background'} {hasParam ? 'cursor-pointer hover:border-primary/60' : 'cursor-default'}"
            onclick={() => {
              if (!hasParam) return;
              selectedPoolId = pool.id;
              emitParam(props['param'], pool.id);
            }}
          >
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="font-mono font-semibold text-foreground">{pool.poolLabel}</span>
              <span class="rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                waste {currency}{pool.unusedWasteUsd}
              </span>
            </div>
            <div class="flex flex-wrap items-center gap-2 font-mono text-[11px] tabular-nums">
              <span class="text-muted-foreground">
                {currency}{pool.committedSpendUsd}/{currency}{pool.totalEligibleSpendUsd}
              </span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold {commitmentBadge(pool.grade)}">
                {pool.grade}
              </span>
            </div>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{/if}
