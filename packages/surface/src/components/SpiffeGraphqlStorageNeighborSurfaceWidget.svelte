<script lang="ts">
  import type { SurfaceWidgetRendererProps } from '../render-catalog.js';
  import {
    computeGraphqlQueryComplexitySummary,
    computeMtlsSpiffeTrustSummary,
    computeObjectStorageLifecycleSummary,
    computeTenantNoisyNeighborSummary,
    type GraphqlQueryComplexityCardWidgetProps,
    type MtlsSpiffeTrustCardWidgetProps,
    type ObjectStorageLifecycleCardWidgetProps,
    type TenantNoisyNeighborCardWidgetProps,
  } from '../spiffe-graphql-storage-neighbor-definitions.js';

  let {
    widgetId = '',
    widgetType = '',
    props,
    onSubmitValues,
  }: SurfaceWidgetRendererProps = $props();

  let selectedWorkloadId = $state('');
  let spiffeFilter = $state<'all' | 'attention' | 'strict'>('all');
  let selectedOperationId = $state('');
  let graphqlFilter = $state<'all' | 'over-budget' | 'within-budget'>('all');
  let selectedBucketId = $state('');
  let storageFilter = $state<'all' | 'action-needed' | 'optimized'>('all');
  let selectedTenantId = $state('');
  let neighborFilter = $state<'all' | 'noisy' | 'fair'>('all');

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

  function spiffeBadge(posture: string): string {
    if (posture === 'verified-strict') return 'bg-success/15 text-success';
    if (posture === 'svid-rotation-due') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function graphqlBadge(posture: string): string {
    if (posture === 'within-budget') return 'bg-success/15 text-success';
    if (posture === 'cost-warning') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function storageBadge(posture: string): string {
    if (posture === 'optimized') return 'bg-success/15 text-success';
    if (posture === 'tiering-opportunity') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function neighborBadge(posture: string): string {
    if (posture === 'fair-share') return 'bg-success/15 text-success';
    if (posture === 'burst-throttled') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  const title = $derived(
    typeof props['title'] === 'string' ? props['title'] : '',
  );
</script>

{#if widgetType === 'mtls-spiffe-trust-card'}
  {@const hasParam =
    typeof props['param'] === 'string' && props['param'].length > 0}
  {@const actionLabel =
    typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasActionParam =
    typeof props['actionParam'] === 'string' && props['actionParam'].length > 0}
  {@const workloads = (Array.isArray(props['workloads'])
    ? props['workloads']
    : []) as MtlsSpiffeTrustCardWidgetProps['workloads']}
  {@const summary = computeMtlsSpiffeTrustSummary(workloads)}
  {@const visibleWorkloads = workloads.filter((w) =>
    spiffeFilter === 'all'
      ? true
      : spiffeFilter === 'strict'
        ? w.posture === 'verified-strict'
        : w.posture !== 'verified-strict',
  )}

  <section
    class="flex flex-col gap-3 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
    data-surface-widget="mtls-spiffe-trust-card"
    data-widget-id={widgetId}
    data-testid="surface-mtls-spiffe-trust-card"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-col gap-0.5">
        <h3 class="m-0 text-sm font-semibold text-foreground">{title}</h3>
        <span class="font-mono text-xs text-muted-foreground">
          {summary.strictCount}/{summary.workloadCount} strict · min TTL {summary.minSvidTtlMinutes}m · broken {summary.brokenFederationCount}
        </span>
      </div>

      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'attention', 'strict'] as const as mode (mode)}
          <button
            type="button"
            data-testid="spiffe-filter-{mode}"
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase transition-colors {spiffeFilter === mode
              ? 'border-primary bg-primary/12 text-primary'
              : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground'}"
            onclick={() => (spiffeFilter = mode)}
          >
            {mode}
          </button>
        {/each}

        {#if actionLabel && hasActionParam}
          <button
            type="button"
            data-testid="spiffe-action-btn"
            class="h-6 cursor-pointer rounded-[2px] border border-primary bg-primary px-2.5 text-xs font-medium text-primary-foreground"
            onclick={() =>
              emitParam(props['actionParam'], selectedWorkloadId || 'rotate-all')}
          >
            {actionLabel}
          </button>
        {/if}
      </div>
    </header>

    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visibleWorkloads as wl (wl.id)}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="spiffe-item-{wl.id}"
            class="flex w-full items-center justify-between gap-2 rounded-[2px] border px-2.5 py-2 text-start text-xs transition-colors {selectedWorkloadId === wl.id
              ? 'border-primary bg-primary/10'
              : 'border-border bg-background hover:bg-muted/40'} {hasParam
              ? 'cursor-pointer'
              : 'cursor-default'}"
            onclick={() => {
              selectedWorkloadId = wl.id;
              emitParam(props['param'], wl.id);
            }}
          >
            <div class="flex min-w-0 flex-col gap-0.5">
              <span class="truncate font-mono font-medium text-foreground">
                {wl.spiffeId}
              </span>
              <span class="font-mono text-[11px] text-muted-foreground">
                domain={wl.trustDomain} · SVID TTL {wl.svidTtlMinutes}m · bundle {wl.bundleAgeHours}h
              </span>
            </div>
            <span
              class="shrink-0 rounded-[2px] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase {spiffeBadge(wl.posture)}"
            >
              {wl.posture}
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'graphql-query-complexity-card'}
  {@const hasParam =
    typeof props['param'] === 'string' && props['param'].length > 0}
  {@const actionLabel =
    typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasActionParam =
    typeof props['actionParam'] === 'string' && props['actionParam'].length > 0}
  {@const operations = (Array.isArray(props['operations'])
    ? props['operations']
    : []) as GraphqlQueryComplexityCardWidgetProps['operations']}
  {@const summary = computeGraphqlQueryComplexitySummary(operations)}
  {@const visibleOps = operations.filter((op) =>
    graphqlFilter === 'all'
      ? true
      : graphqlFilter === 'within-budget'
        ? op.posture === 'within-budget'
        : op.posture !== 'within-budget',
  )}

  <section
    class="flex flex-col gap-3 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
    data-surface-widget="graphql-query-complexity-card"
    data-widget-id={widgetId}
    data-testid="surface-graphql-query-complexity-card"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-col gap-0.5">
        <h3 class="m-0 text-sm font-semibold text-foreground">{title}</h3>
        <span class="font-mono text-xs text-muted-foreground">
          {summary.withinBudgetCount}/{summary.operationCount} within budget · rejected {summary.rejectedCount} · peak cost {summary.maxCostUtilizationPct}%
        </span>
      </div>

      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'over-budget', 'within-budget'] as const as mode (mode)}
          <button
            type="button"
            data-testid="graphql-filter-{mode}"
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase transition-colors {graphqlFilter === mode
              ? 'border-primary bg-primary/12 text-primary'
              : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground'}"
            onclick={() => (graphqlFilter = mode)}
          >
            {mode}
          </button>
        {/each}

        {#if actionLabel && hasActionParam}
          <button
            type="button"
            data-testid="graphql-action-btn"
            class="h-6 cursor-pointer rounded-[2px] border border-primary bg-primary px-2.5 text-xs font-medium text-primary-foreground"
            onclick={() =>
              emitParam(
                props['actionParam'],
                selectedOperationId || 'enforce-persisted',
              )}
          >
            {actionLabel}
          </button>
        {/if}
      </div>
    </header>

    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visibleOps as op (op.id)}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="graphql-item-{op.id}"
            class="flex w-full items-center justify-between gap-2 rounded-[2px] border px-2.5 py-2 text-start text-xs transition-colors {selectedOperationId === op.id
              ? 'border-primary bg-primary/10'
              : 'border-border bg-background hover:bg-muted/40'} {hasParam
              ? 'cursor-pointer'
              : 'cursor-default'}"
            onclick={() => {
              selectedOperationId = op.id;
              emitParam(props['param'], op.id);
            }}
          >
            <div class="flex min-w-0 flex-col gap-0.5">
              <span class="truncate font-mono font-medium text-foreground">
                {op.operationName}
              </span>
              <span class="font-mono text-[11px] text-muted-foreground">
                depth {op.queryDepth}/{op.maxAllowedDepth} · cost {op.costPoints}/{op.costBudget} · fanout {op.resolverFanout}x
              </span>
            </div>
            <span
              class="shrink-0 rounded-[2px] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase {graphqlBadge(op.posture)}"
            >
              {op.posture}
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'object-storage-lifecycle-card'}
  {@const currency =
    typeof props['currency'] === 'string' && props['currency']
      ? props['currency']
      : '$'}
  {@const hasParam =
    typeof props['param'] === 'string' && props['param'].length > 0}
  {@const actionLabel =
    typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasActionParam =
    typeof props['actionParam'] === 'string' && props['actionParam'].length > 0}
  {@const buckets = (Array.isArray(props['buckets'])
    ? props['buckets']
    : []) as ObjectStorageLifecycleCardWidgetProps['buckets']}
  {@const summary = computeObjectStorageLifecycleSummary(buckets)}
  {@const visibleBuckets = buckets.filter((b) =>
    storageFilter === 'all'
      ? true
      : storageFilter === 'optimized'
        ? b.posture === 'optimized'
        : b.posture !== 'optimized',
  )}

  <section
    class="flex flex-col gap-3 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
    data-surface-widget="object-storage-lifecycle-card"
    data-widget-id={widgetId}
    data-testid="surface-object-storage-lifecycle-card"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-col gap-0.5">
        <h3 class="m-0 text-sm font-semibold text-foreground">{title}</h3>
        <span class="font-mono text-xs text-muted-foreground">
          {summary.totalColdEligibleTb}/{summary.totalHotTb} TB cold-eligible · stale MP {summary.totalStaleMultipartGb} GB · save {currency}{summary.totalMonthlySavingsUsd}/mo
        </span>
      </div>

      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'action-needed', 'optimized'] as const as mode (mode)}
          <button
            type="button"
            data-testid="storage-filter-{mode}"
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase transition-colors {storageFilter === mode
              ? 'border-primary bg-primary/12 text-primary'
              : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground'}"
            onclick={() => (storageFilter = mode)}
          >
            {mode}
          </button>
        {/each}

        {#if actionLabel && hasActionParam}
          <button
            type="button"
            data-testid="storage-action-btn"
            class="h-6 cursor-pointer rounded-[2px] border border-primary bg-primary px-2.5 text-xs font-medium text-primary-foreground"
            onclick={() =>
              emitParam(
                props['actionParam'],
                selectedBucketId || 'apply-lifecycle',
              )}
          >
            {actionLabel}
          </button>
        {/if}
      </div>
    </header>

    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visibleBuckets as bkt (bkt.id)}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="storage-item-{bkt.id}"
            class="flex w-full items-center justify-between gap-2 rounded-[2px] border px-2.5 py-2 text-start text-xs transition-colors {selectedBucketId === bkt.id
              ? 'border-primary bg-primary/10'
              : 'border-border bg-background hover:bg-muted/40'} {hasParam
              ? 'cursor-pointer'
              : 'cursor-default'}"
            onclick={() => {
              selectedBucketId = bkt.id;
              emitParam(props['param'], bkt.id);
            }}
          >
            <div class="flex min-w-0 flex-col gap-0.5">
              <span class="truncate font-mono font-medium text-foreground">
                {bkt.bucketName}
              </span>
              <span class="font-mono text-[11px] text-muted-foreground">
                hot {bkt.hotStorageTb} TB · cold-eligible {bkt.coldEligibleTb} TB · MP {bkt.staleMultipartGb} GB · save {currency}{bkt.estimatedMonthlySavingsUsd}
              </span>
            </div>
            <span
              class="shrink-0 rounded-[2px] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase {storageBadge(bkt.posture)}"
            >
              {bkt.posture}
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'tenant-noisy-neighbor-card'}
  {@const hasParam =
    typeof props['param'] === 'string' && props['param'].length > 0}
  {@const actionLabel =
    typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasActionParam =
    typeof props['actionParam'] === 'string' && props['actionParam'].length > 0}
  {@const tenants = (Array.isArray(props['tenants'])
    ? props['tenants']
    : []) as TenantNoisyNeighborCardWidgetProps['tenants']}
  {@const summary = computeTenantNoisyNeighborSummary(tenants)}
  {@const visibleTenants = tenants.filter((t) =>
    neighborFilter === 'all'
      ? true
      : neighborFilter === 'fair'
        ? t.posture === 'fair-share'
        : t.posture !== 'fair-share',
  )}

  <section
    class="flex flex-col gap-3 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
    data-surface-widget="tenant-noisy-neighbor-card"
    data-widget-id={widgetId}
    data-testid="surface-tenant-noisy-neighbor-card"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-col gap-0.5">
        <h3 class="m-0 text-sm font-semibold text-foreground">{title}</h3>
        <span class="font-mono text-xs text-muted-foreground">
          Jain fairness {summary.jainsFairnessIndex} · noisy {summary.noisyCount}/{summary.tenantCount} · peak burst {summary.peakBurstRatio}x
        </span>
      </div>

      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'noisy', 'fair'] as const as mode (mode)}
          <button
            type="button"
            data-testid="neighbor-filter-{mode}"
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase transition-colors {neighborFilter === mode
              ? 'border-primary bg-primary/12 text-primary'
              : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground'}"
            onclick={() => (neighborFilter = mode)}
          >
            {mode}
          </button>
        {/each}

        {#if actionLabel && hasActionParam}
          <button
            type="button"
            data-testid="neighbor-action-btn"
            class="h-6 cursor-pointer rounded-[2px] border border-primary bg-primary px-2.5 text-xs font-medium text-primary-foreground"
            onclick={() =>
              emitParam(
                props['actionParam'],
                selectedTenantId || 'isolate-bulkhead',
              )}
          >
            {actionLabel}
          </button>
        {/if}
      </div>
    </header>

    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visibleTenants as ten (ten.id)}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="neighbor-item-{ten.id}"
            class="flex w-full items-center justify-between gap-2 rounded-[2px] border px-2.5 py-2 text-start text-xs transition-colors {selectedTenantId === ten.id
              ? 'border-primary bg-primary/10'
              : 'border-border bg-background hover:bg-muted/40'} {hasParam
              ? 'cursor-pointer'
              : 'cursor-default'}"
            onclick={() => {
              selectedTenantId = ten.id;
              emitParam(props['param'], ten.id);
            }}
          >
            <div class="flex min-w-0 flex-col gap-0.5">
              <span class="truncate font-mono font-medium text-foreground">
                {ten.tenantKey}
              </span>
              <span class="font-mono text-[11px] text-muted-foreground">
                RPS {ten.burstRps}/{ten.quotaRps} · CPU {ten.cpuSharePct}% · throttled {ten.throttleRatePct}%
              </span>
            </div>
            <span
              class="shrink-0 rounded-[2px] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase {neighborBadge(ten.posture)}"
            >
              {ten.posture}
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{/if}
