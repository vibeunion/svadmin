<script lang="ts">
  import type { SurfaceWidgetRendererProps } from '../render-catalog.js';
  import {
    computeArgocdGitopsDriftSummary,
    computeCiliumNetworkPolicyDropSummary,
    computeOtelCollectorBackpressureSummary,
    computePgbouncerTransactionPoolSummary,
    type ArgocdGitopsDriftCardWidgetProps,
    type CiliumNetworkPolicyDropCardWidgetProps,
    type OtelCollectorBackpressureCardWidgetProps,
    type PgbouncerTransactionPoolCardWidgetProps,
  } from '../cilium-pgbouncer-otel-argocd-definitions.js';

  let {
    widgetId = '',
    widgetType = '',
    props,
    onSubmitValues,
  }: SurfaceWidgetRendererProps = $props();

  let selectedPolicyId = $state('');
  let policyFilter = $state<'all' | 'drops' | 'clean'>('all');
  let selectedPoolId = $state('');
  let poolFilter = $state<'all' | 'saturated' | 'balanced'>('all');
  let selectedPipelineId = $state('');
  let pipelineFilter = $state<'all' | 'pressured' | 'healthy'>('all');
  let selectedAppId = $state('');
  let appFilter = $state<'all' | 'drifted' | 'synced'>('all');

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

{#if widgetType === 'cilium-network-policy-drop-card'}
  {@const hasParam =
    typeof props['param'] === 'string' && props['param'].length > 0}
  {@const actionLabel =
    typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasActionParam =
    typeof props['actionParam'] === 'string' && props['actionParam'].length > 0}
  {@const policies = (Array.isArray(props['policies'])
    ? props['policies']
    : []) as CiliumNetworkPolicyDropCardWidgetProps['policies']}
  {@const summary = computeCiliumNetworkPolicyDropSummary(policies)}
  {@const visiblePolicies = policies.filter((p) =>
    policyFilter === 'all'
      ? true
      : policyFilter === 'clean'
        ? p.posture === 'enforcing-zero-drop'
        : p.posture !== 'enforcing-zero-drop',
  )}

  <section
    class="flex flex-col gap-3 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
    data-surface-widget="cilium-network-policy-drop-card"
    data-widget-id={widgetId}
    data-testid="surface-cilium-network-policy-drop-card"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-col gap-0.5">
        <h3 class="m-0 text-sm font-semibold text-foreground">{title}</h3>
        <span class="font-mono text-xs text-muted-foreground">
          deny spikes {summary.spikeCount}/{summary.policyCount} · drop {summary.totalDroppedPps} pps · audit denied {summary.totalAuditDenied}
        </span>
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'drops', 'clean'] as const as mode (mode)}
          <button
            type="button"
            data-testid="cilium-filter-{mode}"
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase transition-colors {policyFilter === mode
              ? 'border-primary bg-primary/12 text-primary'
              : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground'}"
            onclick={() => (policyFilter = mode)}
          >
            {mode}
          </button>
        {/each}
        {#if actionLabel && hasActionParam}
          <button
            type="button"
            data-testid="cilium-action-btn"
            class="h-6 cursor-pointer rounded-[2px] border border-primary bg-primary px-2.5 text-xs font-medium text-primary-foreground"
            onclick={() =>
              emitParam(props['actionParam'], selectedPolicyId || 'export-hubble')}
          >
            {actionLabel}
          </button>
        {/if}
      </div>
    </header>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visiblePolicies as pol (pol.id)}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="cilium-item-{pol.id}"
            class="flex w-full items-center justify-between gap-2 rounded-[2px] border px-2.5 py-2 text-start text-xs transition-colors {selectedPolicyId === pol.id
              ? 'border-primary bg-primary/10'
              : 'border-border bg-background hover:bg-muted/40'} {hasParam
              ? 'cursor-pointer'
              : 'cursor-default'}"
            onclick={() => {
              selectedPolicyId = pol.id;
              emitParam(props['param'], pol.id);
            }}
          >
            <div class="flex min-w-0 flex-col gap-0.5">
              <span class="truncate font-mono font-medium text-foreground">
                {pol.policyName} [{pol.direction}]
              </span>
              <span class="font-mono text-[11px] text-muted-foreground">
                dropped {pol.droppedPps} pps · audit {pol.auditDeniedCount}
              </span>
            </div>
            <span
              class="shrink-0 rounded-[2px] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase {toneBadge(pol.posture, 'enforcing-zero-drop', 'l7-dns-throttled')}"
            >
              {pol.posture}
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'pgbouncer-transaction-pool-card'}
  {@const hasParam =
    typeof props['param'] === 'string' && props['param'].length > 0}
  {@const actionLabel =
    typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasActionParam =
    typeof props['actionParam'] === 'string' && props['actionParam'].length > 0}
  {@const pools = (Array.isArray(props['pools'])
    ? props['pools']
    : []) as PgbouncerTransactionPoolCardWidgetProps['pools']}
  {@const summary = computePgbouncerTransactionPoolSummary(pools)}
  {@const visiblePools = pools.filter((pl) =>
    poolFilter === 'all'
      ? true
      : poolFilter === 'balanced'
        ? pl.posture === 'pool-balanced'
        : pl.posture !== 'pool-balanced',
  )}

  <section
    class="flex flex-col gap-3 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
    data-surface-widget="pgbouncer-transaction-pool-card"
    data-widget-id={widgetId}
    data-testid="surface-pgbouncer-transaction-pool-card"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-col gap-0.5">
        <h3 class="m-0 text-sm font-semibold text-foreground">{title}</h3>
        <span class="font-mono text-xs text-muted-foreground">
          exhausted {summary.exhaustedCount}/{summary.poolCount} · waiting {summary.totalWaitingClients} · max wait {summary.peakWaitMs} ms
        </span>
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'saturated', 'balanced'] as const as mode (mode)}
          <button
            type="button"
            data-testid="pgpool-filter-{mode}"
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase transition-colors {poolFilter === mode
              ? 'border-primary bg-primary/12 text-primary'
              : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground'}"
            onclick={() => (poolFilter = mode)}
          >
            {mode}
          </button>
        {/each}
        {#if actionLabel && hasActionParam}
          <button
            type="button"
            data-testid="pgpool-action-btn"
            class="h-6 cursor-pointer rounded-[2px] border border-primary bg-primary px-2.5 text-xs font-medium text-primary-foreground"
            onclick={() =>
              emitParam(props['actionParam'], selectedPoolId || 'expand-reserve')}
          >
            {actionLabel}
          </button>
        {/if}
      </div>
    </header>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visiblePools as pl (pl.id)}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="pgpool-item-{pl.id}"
            class="flex w-full items-center justify-between gap-2 rounded-[2px] border px-2.5 py-2 text-start text-xs transition-colors {selectedPoolId === pl.id
              ? 'border-primary bg-primary/10'
              : 'border-border bg-background hover:bg-muted/40'} {hasParam
              ? 'cursor-pointer'
              : 'cursor-default'}"
            onclick={() => {
              selectedPoolId = pl.id;
              emitParam(props['param'], pl.id);
            }}
          >
            <div class="flex min-w-0 flex-col gap-0.5">
              <span class="truncate font-mono font-medium text-foreground">
                {pl.databasePool}
              </span>
              <span class="font-mono text-[11px] text-muted-foreground">
                sv {pl.svActive}/{pl.maxPoolSize} · waiting {pl.clWaiting} · wait {pl.maxWaitMs} ms
              </span>
            </div>
            <span
              class="shrink-0 rounded-[2px] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase {toneBadge(pl.posture, 'pool-balanced', 'client-wait-queuing')}"
            >
              {pl.posture}
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'otel-collector-backpressure-card'}
  {@const hasParam =
    typeof props['param'] === 'string' && props['param'].length > 0}
  {@const actionLabel =
    typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasActionParam =
    typeof props['actionParam'] === 'string' && props['actionParam'].length > 0}
  {@const pipelines = (Array.isArray(props['pipelines'])
    ? props['pipelines']
    : []) as OtelCollectorBackpressureCardWidgetProps['pipelines']}
  {@const summary = computeOtelCollectorBackpressureSummary(pipelines)}
  {@const visiblePipelines = pipelines.filter((pp) =>
    pipelineFilter === 'all'
      ? true
      : pipelineFilter === 'healthy'
        ? pp.posture === 'pipeline-healthy'
        : pp.posture !== 'pipeline-healthy',
  )}

  <section
    class="flex flex-col gap-3 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
    data-surface-widget="otel-collector-backpressure-card"
    data-widget-id={widgetId}
    data-testid="surface-otel-collector-backpressure-card"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-col gap-0.5">
        <h3 class="m-0 text-sm font-semibold text-foreground">{title}</h3>
        <span class="font-mono text-xs text-muted-foreground">
          dropping {summary.droppingCount}/{summary.pipelineCount} · max queue {summary.maxQueueFillPct}% · refused {summary.maxRefusedPct}%
        </span>
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'pressured', 'healthy'] as const as mode (mode)}
          <button
            type="button"
            data-testid="otel-filter-{mode}"
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase transition-colors {pipelineFilter === mode
              ? 'border-primary bg-primary/12 text-primary'
              : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground'}"
            onclick={() => (pipelineFilter = mode)}
          >
            {mode}
          </button>
        {/each}
        {#if actionLabel && hasActionParam}
          <button
            type="button"
            data-testid="otel-action-btn"
            class="h-6 cursor-pointer rounded-[2px] border border-primary bg-primary px-2.5 text-xs font-medium text-primary-foreground"
            onclick={() =>
              emitParam(props['actionParam'], selectedPipelineId || 'shed-tail-sample')}
          >
            {actionLabel}
          </button>
        {/if}
      </div>
    </header>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visiblePipelines as pp (pp.id)}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="otel-item-{pp.id}"
            class="flex w-full items-center justify-between gap-2 rounded-[2px] border px-2.5 py-2 text-start text-xs transition-colors {selectedPipelineId === pp.id
              ? 'border-primary bg-primary/10'
              : 'border-border bg-background hover:bg-muted/40'} {hasParam
              ? 'cursor-pointer'
              : 'cursor-default'}"
            onclick={() => {
              selectedPipelineId = pp.id;
              emitParam(props['param'], pp.id);
            }}
          >
            <div class="flex min-w-0 flex-col gap-0.5">
              <span class="truncate font-mono font-medium text-foreground">
                {pp.pipelineName}
              </span>
              <span class="font-mono text-[11px] text-muted-foreground">
                {pp.spansPerSec}/s · queue {pp.queueFillPct}% · refused {pp.refusedSpansPct}%
              </span>
            </div>
            <span
              class="shrink-0 rounded-[2px] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase {toneBadge(pp.posture, 'pipeline-healthy', 'memory-limiter-soft')}"
            >
              {pp.posture}
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'argocd-gitops-drift-card'}
  {@const hasParam =
    typeof props['param'] === 'string' && props['param'].length > 0}
  {@const actionLabel =
    typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasActionParam =
    typeof props['actionParam'] === 'string' && props['actionParam'].length > 0}
  {@const apps = (Array.isArray(props['apps'])
    ? props['apps']
    : []) as ArgocdGitopsDriftCardWidgetProps['apps']}
  {@const summary = computeArgocdGitopsDriftSummary(apps)}
  {@const visibleApps = apps.filter((a) =>
    appFilter === 'all'
      ? true
      : appFilter === 'synced'
        ? a.posture === 'synced-healthy'
        : a.posture !== 'synced-healthy',
  )}

  <section
    class="flex flex-col gap-3 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
    data-surface-widget="argocd-gitops-drift-card"
    data-widget-id={widgetId}
    data-testid="surface-argocd-gitops-drift-card"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-col gap-0.5">
        <h3 class="m-0 text-sm font-semibold text-foreground">{title}</h3>
        <span class="font-mono text-xs text-muted-foreground">
          drifted apps {summary.driftedAppCount}/{summary.appCount} · resources {summary.totalDriftedResources} · auto-heal {summary.autoHealCount}
        </span>
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        {#each ['all', 'drifted', 'synced'] as const as mode (mode)}
          <button
            type="button"
            data-testid="gitops-filter-{mode}"
            class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase transition-colors {appFilter === mode
              ? 'border-primary bg-primary/12 text-primary'
              : 'border-border bg-muted/40 text-muted-foreground hover:text-foreground'}"
            onclick={() => (appFilter = mode)}
          >
            {mode}
          </button>
        {/each}
        {#if actionLabel && hasActionParam}
          <button
            type="button"
            data-testid="gitops-action-btn"
            class="h-6 cursor-pointer rounded-[2px] border border-primary bg-primary px-2.5 text-xs font-medium text-primary-foreground"
            onclick={() =>
              emitParam(props['actionParam'], selectedAppId || 'reconcile-gitops')}
          >
            {actionLabel}
          </button>
        {/if}
      </div>
    </header>
    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visibleApps as ap (ap.id)}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="gitops-item-{ap.id}"
            class="flex w-full items-center justify-between gap-2 rounded-[2px] border px-2.5 py-2 text-start text-xs transition-colors {selectedAppId === ap.id
              ? 'border-primary bg-primary/10'
              : 'border-border bg-background hover:bg-muted/40'} {hasParam
              ? 'cursor-pointer'
              : 'cursor-default'}"
            onclick={() => {
              selectedAppId = ap.id;
              emitParam(props['param'], ap.id);
            }}
          >
            <div class="flex min-w-0 flex-col gap-0.5">
              <span class="truncate font-mono font-medium text-foreground">
                {ap.appName} ({ap.targetRevision})
              </span>
              <span class="font-mono text-[11px] text-muted-foreground">
                drifted {ap.driftedResources} · selfHeal={ap.selfHealEnabled ? 'on' : 'off'}
              </span>
            </div>
            <span
              class="shrink-0 rounded-[2px] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase {toneBadge(ap.posture, 'synced-healthy', 'out-of-sync-drifted')}"
            >
              {ap.posture}
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{/if}
