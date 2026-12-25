<script lang="ts">
  import type { SurfaceWidgetRendererProps } from '../render-catalog.js';
  import {
    computeCdnCacheSummary,
    computeDataLineageSummary,
    computeK8sWorkloadSummary,
    computeRowLevelPolicySummary,
  } from '../k8s-cdn-lineage-rls-definitions.js';

  let {
    widgetId = '',
    widgetType = '',
    props,
    onSubmitValues,
  }: SurfaceWidgetRendererProps = $props();

  let selectedWorkloadId = $state('');
  let workloadFilter = $state<'all' | 'running' | 'scaling' | 'unhealthy'>('all');
  let selectedLineageId = $state('');
  let lineageFilter = $state<'all' | 'fresh' | 'delayed' | 'issues'>('all');
  let selectedPolicyId = $state('');
  let policyFilter = $state<'all' | 'enforced' | 'permissive-warn' | 'gaps'>('all');

  function normalizeParamKey(raw: unknown): string {
    if (typeof raw !== 'string') return '';
    return raw.trim().replace(/^\$/u, '');
  }

  function emitParam(paramRaw: unknown, nextVal: string | number | boolean | null): void {
    const key = normalizeParamKey(paramRaw);
    if (!key) return;
    onSubmitValues?.({ [key]: nextVal });
  }

  function workloadBadgeClass(status: string): string {
    if (status === 'running') return 'bg-success/15 text-success';
    if (status === 'scaling') return 'bg-info/15 text-info';
    return 'bg-destructive/15 text-destructive';
  }

  function cdnStatusBadgeClass(status: string): string {
    if (status === 'optimal') return 'bg-success/15 text-success';
    if (status === 'cold-cache') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function lineageBadgeClass(status: string): string {
    if (status === 'fresh') return 'bg-success/15 text-success';
    if (status === 'delayed') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function rlsBadgeClass(status: string): string {
    if (status === 'enforced') return 'bg-success/15 text-success';
    if (status === 'permissive-warn') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  const title = $derived(typeof props['title'] === 'string' ? props['title'] : '');
</script>

{#if widgetType === 'k8s-workload-card'}
  {@const hasParam = typeof props['param'] === 'string' && props['param'].length > 0}
  {@const rawWorkloads = Array.isArray(props['workloads'])
    ? props['workloads'].filter(
        (
          w,
        ): w is {
          id: string;
          name: string;
          namespace: string;
          kind: 'deployment' | 'statefulset' | 'daemonset' | 'cron-worker';
          readyReplicas: number;
          desiredReplicas: number;
          maxReplicas: number;
          cpuPercent: number;
          memoryPercent: number;
          status: 'running' | 'scaling' | 'crash-loop' | 'oom-killed';
        } =>
          Boolean(
            w &&
              typeof w === 'object' &&
              typeof (w as Record<string, unknown>)['id'] === 'string',
          ),
      )
    : []}
  {@const summary = computeK8sWorkloadSummary(rawWorkloads)}
  {@const visibleWorkloads =
    workloadFilter === 'all'
      ? rawWorkloads
      : workloadFilter === 'unhealthy'
        ? rawWorkloads.filter((w) => w.status === 'crash-loop' || w.status === 'oom-killed')
        : rawWorkloads.filter((w) => w.status === workloadFilter)}
  <section
    class="flex w-full min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4 text-foreground"
    data-surface-widget="k8s-workload-card"
    data-widget-id={widgetId}
    data-testid="surface-k8s-workload-card"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-1.5 font-mono text-[11px] tabular-nums">
        <h4 class="m-0 font-sans text-sm font-semibold text-foreground">{title}</h4>
        <span class="rounded-[2px] bg-success/15 px-1.5 py-0.5 font-semibold text-success">
          {summary.totalReadyReplicas}/{summary.totalDesiredReplicas} pods ({summary.overallReadinessPercent}%)
        </span>
        {#if summary.unhealthyCount > 0}
          <span class="rounded-[2px] bg-destructive/15 px-1.5 py-0.5 font-semibold text-destructive">
            {summary.unhealthyCount} unhealthy
          </span>
        {/if}
      </div>
      <div class="flex flex-wrap items-center gap-1" role="tablist" aria-label="Kubernetes workload status filter">
        {#each ['all', 'running', 'scaling', 'unhealthy'] as fKey (fKey)}
          <button
            type="button"
            role="tab"
            aria-selected={workloadFilter === fKey}
            data-testid="surface-k8s-filter-{widgetId}-{fKey}"
            class="cursor-pointer rounded-[2px] border-0 px-2 py-0.5 font-mono text-[10px] font-medium uppercase transition-colors {workloadFilter === fKey ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground'}"
            onclick={() => {
              workloadFilter = fKey as 'all' | 'running' | 'scaling' | 'unhealthy';
            }}
          >
            {fKey}
          </button>
        {/each}
      </div>
    </div>

    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visibleWorkloads as wk (wk.id)}
        {@const isSelected = selectedWorkloadId === wk.id}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="surface-k8s-row-{widgetId}-{wk.id}"
            class="flex w-full flex-wrap items-center justify-between gap-2 rounded-[4px] border px-2.5 py-2 text-start text-xs transition-colors {isSelected ? 'border-primary bg-primary/6' : 'border-border bg-background'} {hasParam ? 'cursor-pointer hover:border-primary/60' : 'cursor-default'}"
            onclick={() => {
              if (!hasParam) return;
              selectedWorkloadId = wk.id;
              emitParam(props['param'], wk.id);
            }}
          >
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="font-mono font-semibold text-foreground">{wk.name}</span>
              <span class="rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">{wk.namespace}</span>
              <code class="rounded-[2px] bg-info/15 px-1.5 py-0.5 font-mono text-[10px] uppercase text-info">{wk.kind}</code>
            </div>
            <div class="flex flex-wrap items-center gap-2 font-mono text-[11px] tabular-nums">
              <span class="text-muted-foreground">
                {wk.readyReplicas}/{wk.desiredReplicas} (max {wk.maxReplicas})
              </span>
              <span class={wk.cpuPercent >= 85 ? 'font-semibold text-destructive' : 'text-muted-foreground'}>
                CPU {wk.cpuPercent}%
              </span>
              <span class={wk.memoryPercent >= 85 ? 'font-semibold text-destructive' : 'text-muted-foreground'}>
                MEM {wk.memoryPercent}%
              </span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {workloadBadgeClass(wk.status)}">
                {wk.status}
              </span>
            </div>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'cdn-cache-analytics-card'}
  {@const actionLabel = typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasAction = typeof props['actionParam'] === 'string' && props['actionParam'].length > 0 && actionLabel.length > 0}
  {@const rawRegions = Array.isArray(props['regions'])
    ? props['regions'].filter(
        (
          r,
        ): r is {
          id: string;
          popRegion: string;
          hitRatioPercent: number;
          shieldHitPercent: number;
          p95LatencyMs: number;
          totalTrafficGb: number;
          status: 'optimal' | 'cold-cache' | 'origin-overload';
        } =>
          Boolean(
            r &&
              typeof r === 'object' &&
              typeof (r as Record<string, unknown>)['id'] === 'string',
          ),
      )
    : []}
  {@const summary = computeCdnCacheSummary(rawRegions)}
  <section
    class="flex w-full min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4 text-foreground"
    data-surface-widget="cdn-cache-analytics-card"
    data-widget-id={widgetId}
    data-testid="surface-cdn-cache-analytics-card"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-1.5 font-mono text-[11px] tabular-nums">
        <h4 class="m-0 font-sans text-sm font-semibold text-foreground">{title}</h4>
        <span class="rounded-[2px] bg-success/15 px-1.5 py-0.5 font-semibold text-success">
          hit {summary.weightedHitRatioPercent}%
        </span>
        <span class="rounded-[2px] bg-muted px-1.5 py-0.5 text-muted-foreground">
          saved {summary.totalSavedBandwidthGb} GB / {summary.totalTrafficGb} GB
        </span>
      </div>
      {#if hasAction}
        <button
          type="button"
          data-testid="surface-cdn-action-{widgetId}"
          class="inline-flex h-6 cursor-pointer items-center rounded-[2px] border-0 bg-primary px-2.5 font-sans text-[11px] font-medium text-primary-foreground transition-opacity hover:opacity-90"
          onclick={() => emitParam(props['actionParam'], 'purge_stale_cache')}
        >
          {actionLabel}
        </button>
      {/if}
    </div>

    <ul class="m-0 flex list-none flex-col gap-2 p-0">
      {#each rawRegions as reg (reg.id)}
        {@const clampedHit = Math.max(2, Math.min(100, Math.round(reg.hitRatioPercent)))}
        <li
          data-testid="surface-cdn-row-{widgetId}-{reg.id}"
          class="flex flex-col gap-1.5 rounded-[4px] border border-border bg-background p-2.5 text-xs"
        >
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex items-center gap-1.5">
              <span class="font-semibold text-foreground">{reg.popRegion}</span>
              <span class="rounded-[2px] px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase {cdnStatusBadgeClass(reg.status)}">
                {reg.status}
              </span>
            </div>
            <div class="flex flex-wrap items-center gap-2 font-mono text-[11px] tabular-nums">
              <span class="text-muted-foreground">shield {reg.shieldHitPercent}%</span>
              <span class="text-muted-foreground">P95 {reg.p95LatencyMs}ms</span>
              <span class="font-semibold text-foreground">{reg.hitRatioPercent}% ({reg.totalTrafficGb} GB)</span>
            </div>
          </div>
          <div class="h-1.5 w-full overflow-hidden rounded-full bg-muted">
            <div
              class="h-full rounded-full {reg.hitRatioPercent < 75 ? 'bg-warning' : 'bg-primary'}"
              style:width="{clampedHit}%"
            ></div>
          </div>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'data-lineage-card'}
  {@const hasParam = typeof props['param'] === 'string' && props['param'].length > 0}
  {@const rawNodes = Array.isArray(props['nodes'])
    ? props['nodes'].filter(
        (
          n,
        ): n is {
          id: string;
          assetName: string;
          stage: 'source' | 'staging' | 'transform' | 'mart' | 'consumer';
          owner: string;
          freshnessLagMinutes: number;
          slaMinutes: number;
          upstreamCount: number;
          downstreamCount: number;
          status: 'fresh' | 'delayed' | 'schema-drift' | 'broken';
        } =>
          Boolean(
            n &&
              typeof n === 'object' &&
              typeof (n as Record<string, unknown>)['id'] === 'string',
          ),
      )
    : []}
  {@const summary = computeDataLineageSummary(rawNodes)}
  {@const visibleNodes =
    lineageFilter === 'all'
      ? rawNodes
      : lineageFilter === 'issues'
        ? rawNodes.filter((n) => n.status === 'schema-drift' || n.status === 'broken')
        : rawNodes.filter((n) => n.status === lineageFilter)}
  <section
    class="flex w-full min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4 text-foreground"
    data-surface-widget="data-lineage-card"
    data-widget-id={widgetId}
    data-testid="surface-data-lineage-card"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-1.5 font-mono text-[11px] tabular-nums">
        <h4 class="m-0 font-sans text-sm font-semibold text-foreground">{title}</h4>
        <span class="rounded-[2px] bg-success/15 px-1.5 py-0.5 text-success">
          {summary.freshCount}/{summary.totalNodes} fresh
        </span>
        {#if summary.breachedSlaCount > 0}
          <span class="rounded-[2px] bg-destructive/15 px-1.5 py-0.5 font-semibold text-destructive">
            {summary.breachedSlaCount} SLA breached
          </span>
        {/if}
      </div>
      <div class="flex flex-wrap items-center gap-1" role="tablist" aria-label="Data lineage status filter">
        {#each ['all', 'fresh', 'delayed', 'issues'] as st (st)}
          <button
            type="button"
            role="tab"
            aria-selected={lineageFilter === st}
            data-testid="surface-lineage-filter-{widgetId}-{st}"
            class="cursor-pointer rounded-[2px] border-0 px-2 py-0.5 font-mono text-[10px] font-medium uppercase transition-colors {lineageFilter === st ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground'}"
            onclick={() => {
              lineageFilter = st as 'all' | 'fresh' | 'delayed' | 'issues';
            }}
          >
            {st}
          </button>
        {/each}
      </div>
    </div>

    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visibleNodes as node (node.id)}
        {@const isSelected = selectedLineageId === node.id}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="surface-lineage-row-{widgetId}-{node.id}"
            class="flex w-full flex-wrap items-center justify-between gap-2 rounded-[4px] border px-2.5 py-2 text-start text-xs transition-colors {isSelected ? 'border-primary bg-primary/6' : 'border-border bg-background'} {hasParam ? 'cursor-pointer hover:border-primary/60' : 'cursor-default'}"
            onclick={() => {
              if (!hasParam) return;
              selectedLineageId = node.id;
              emitParam(props['param'], node.id);
            }}
          >
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="font-mono font-semibold text-foreground">{node.assetName}</span>
              <code class="rounded-[2px] bg-info/15 px-1.5 py-0.5 font-mono text-[10px] uppercase text-info">{node.stage}</code>
              <span class="rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">@{node.owner}</span>
            </div>
            <div class="flex flex-wrap items-center gap-2 font-mono text-[11px] tabular-nums">
              <span class="text-muted-foreground">↑{node.upstreamCount} ↓{node.downstreamCount}</span>
              <span class={node.freshnessLagMinutes > node.slaMinutes ? 'font-semibold text-destructive' : 'text-muted-foreground'}>
                lag {node.freshnessLagMinutes}m / SLA {node.slaMinutes}m
              </span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {lineageBadgeClass(node.status)}">
                {node.status}
              </span>
            </div>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'row-level-policy-table'}
  {@const hasParam = typeof props['param'] === 'string' && props['param'].length > 0}
  {@const rawPolicies = Array.isArray(props['policies'])
    ? props['policies'].filter(
        (
          p,
        ): p is {
          id: string;
          tableName: string;
          policyName: string;
          command: 'SELECT' | 'INSERT' | 'UPDATE' | 'DELETE' | 'ALL';
          mode: 'PERMISSIVE' | 'RESTRICTIVE';
          role: string;
          predicateExcerpt: string;
          status: 'enforced' | 'permissive-warn' | 'bypassed' | 'missing-rls';
        } =>
          Boolean(
            p &&
              typeof p === 'object' &&
              typeof (p as Record<string, unknown>)['id'] === 'string',
          ),
      )
    : []}
  {@const summary = computeRowLevelPolicySummary(rawPolicies)}
  {@const visiblePolicies =
    policyFilter === 'all'
      ? rawPolicies
      : policyFilter === 'gaps'
        ? rawPolicies.filter((p) => p.status === 'bypassed' || p.status === 'missing-rls')
        : rawPolicies.filter((p) => p.status === policyFilter)}
  <section
    class="flex w-full min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4 text-foreground"
    data-surface-widget="row-level-policy-table"
    data-widget-id={widgetId}
    data-testid="surface-row-level-policy-table"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-1.5 font-mono text-[11px] tabular-nums">
        <h4 class="m-0 font-sans text-sm font-semibold text-foreground">{title}</h4>
        <span class="rounded-[2px] bg-success/15 px-1.5 py-0.5 font-semibold text-success">
          {summary.enforcementCoveragePercent}% enforced ({summary.enforcedCount}/{summary.totalPolicies})
        </span>
        {#if summary.criticalGapCount > 0}
          <span class="rounded-[2px] bg-destructive/15 px-1.5 py-0.5 font-semibold text-destructive">
            {summary.criticalGapCount} RLS gaps
          </span>
        {/if}
      </div>
      <div class="flex flex-wrap items-center gap-1" role="tablist" aria-label="RLS policy status filter">
        {#each ['all', 'enforced', 'permissive-warn', 'gaps'] as st (st)}
          <button
            type="button"
            role="tab"
            aria-selected={policyFilter === st}
            data-testid="surface-rls-filter-{widgetId}-{st}"
            class="cursor-pointer rounded-[2px] border-0 px-2 py-0.5 font-mono text-[10px] font-medium uppercase transition-colors {policyFilter === st ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground'}"
            onclick={() => {
              policyFilter = st as 'all' | 'enforced' | 'permissive-warn' | 'gaps';
            }}
          >
            {st}
          </button>
        {/each}
      </div>
    </div>

    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visiblePolicies as pol (pol.id)}
        {@const isSelected = selectedPolicyId === pol.id}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="surface-rls-row-{widgetId}-{pol.id}"
            class="flex w-full flex-col gap-1 rounded-[4px] border p-2.5 text-start text-xs transition-colors {isSelected ? 'border-primary bg-primary/6' : 'border-border bg-background'} {hasParam ? 'cursor-pointer hover:border-primary/60' : 'cursor-default'}"
            onclick={() => {
              if (!hasParam) return;
              selectedPolicyId = pol.id;
              emitParam(props['param'], pol.id);
            }}
          >
            <div class="flex w-full flex-wrap items-center justify-between gap-2">
              <div class="flex flex-wrap items-center gap-1.5">
                <span class="font-mono font-semibold text-foreground">{pol.tableName}</span>
                <span class="font-mono text-[11px] text-muted-foreground">· {pol.policyName}</span>
                <code class="rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-[10px] text-foreground">{pol.command}</code>
                <span class="rounded-[2px] bg-info/15 px-1.5 py-0.5 font-mono text-[10px] text-info">{pol.mode}</span>
              </div>
              <div class="flex items-center gap-1.5 font-mono text-[11px]">
                <span class="text-muted-foreground">TO {pol.role}</span>
                <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {rlsBadgeClass(pol.status)}">
                  {pol.status}
                </span>
              </div>
            </div>
            <code class="font-mono text-[11px] text-muted-foreground">USING ({pol.predicateExcerpt})</code>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{/if}
