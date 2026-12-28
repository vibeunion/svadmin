<script lang="ts">
  import type { SurfaceWidgetRendererProps } from '../render-catalog.js';
  import {
    computeArgoCdSyncDriftSummary,
    computeLinkerdRetryBudgetSummary,
    computeRayObjectSpillSummary,
    computeVitessTabletReplicationSummary,
    type ArgocdApplicationSyncDriftCardWidgetProps,
    type LinkerdServiceProfileBudgetCardWidgetProps,
    type RayClusterAutoscalerSpillCardWidgetProps,
    type VitessShardTabletReplicationCardWidgetProps,
  } from '../argocd-vitess-linkerd-ray-definitions.js';

  let {
    widgetId = '',
    widgetType = '',
    props,
    onSubmitValues,
  }: SurfaceWidgetRendererProps = $props();

  let selectedAppId = $state('');
  let appFilter = $state<'all' | 'drifted' | 'synced'>('all');
  let selectedTabletId = $state('');
  let tabletFilter = $state<'all' | 'lagging' | 'serving'>('all');
  let selectedRouteId = $state('');
  let routeFilter = $state<'all' | 'tripped' | 'healthy'>('all');
  let selectedGroupId = $state('');
  let groupFilter = $state<'all' | 'spilling' | 'ready'>('all');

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

{#if widgetType === 'argocd-application-sync-drift-card'}
  {@const p = props as unknown as ArgocdApplicationSyncDriftCardWidgetProps}
  {@const apps = Array.isArray(p.applications) ? p.applications : []}
  {@const sum = computeArgoCdSyncDriftSummary(apps)}
  {@const visible =
    appFilter === 'all'
      ? apps
      : appFilter === 'drifted'
        ? apps.filter(
            (a) =>
              a.posture === 'degraded-hook-failed-or-prune-blocked-risk' ||
              a.failedSyncHooks > 0 ||
              a.outOfSyncResources > 0,
          )
        : apps.filter((a) => a.posture === 'synced-healthy-prune-clean')}
  <section
    data-surface-widget="argocd-application-sync-drift-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-xs text-muted-foreground">
        risk {sum.degradedOrHookRiskCount}/{sum.applicationCount} · outOfSync {sum.totalOutOfSyncResources} · hookFail {sum.totalFailedSyncHooks}
      </span>
    </header>
    <div class="flex flex-wrap items-center gap-1.5" role="tablist">
      {#each ['all', 'drifted', 'synced'] as const as tab (tab)}
        <button
          type="button"
          role="tab"
          aria-selected={appFilter === tab}
          class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase {appFilter === tab ? 'border-primary bg-primary/12 text-primary' : 'border-border bg-muted/40 text-muted-foreground'}"
          onclick={() => (appFilter = tab)}
        >
          {tab}
        </button>
      {/each}
      {#if p.actionLabel && p.actionParam}
        <button
          type="button"
          data-testid="argocd-sync-action-btn"
          class="ms-auto h-6 cursor-pointer rounded-[2px] border border-primary bg-primary px-2.5 text-[11px] font-medium text-primary-foreground"
          onclick={() => emitParam(p.actionParam, selectedAppId || 'hard-refresh-selective-sync')}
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
            data-testid="argocd-sync-item-{item.id}"
            class="flex w-full cursor-pointer items-center justify-between gap-2 rounded-[2px] border px-2.5 py-1.5 text-start text-xs {selectedAppId === item.id ? 'border-primary bg-primary/8' : 'border-border bg-background hover:bg-muted/30'}"
            onclick={() => {
              selectedAppId = item.id;
              emitParam(p.param, item.appTargetRevision);
            }}
          >
            <span class="font-mono font-medium text-foreground">{item.appTargetRevision}</span>
            <span class="flex items-center gap-2 font-mono text-[11px] text-muted-foreground">
              <span>drift {item.outOfSyncResources} · hooks {item.failedSyncHooks} · age {item.driftAgeMinutes}m</span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {toneBadge(item.posture, 'synced-healthy-prune-clean', 'out-of-sync-self-heal-watch')}">
                {item.posture}
              </span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'vitess-shard-tablet-replication-card'}
  {@const p = props as unknown as VitessShardTabletReplicationCardWidgetProps}
  {@const tablets = Array.isArray(p.tablets) ? p.tablets : []}
  {@const sum = computeVitessTabletReplicationSummary(tablets)}
  {@const visible =
    tabletFilter === 'all'
      ? tablets
      : tabletFilter === 'lagging'
        ? tablets.filter(
            (t) =>
              t.posture === 'shard-lag-or-reparent-stall-risk' ||
              t.reparentFailures > 0 ||
              t.replicationLagSec >= 15,
          )
        : tablets.filter((t) => t.posture === 'serving-gtid-caught-up')}
  <section
    data-surface-widget="vitess-shard-tablet-replication-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-xs text-muted-foreground">
        lagRisk {sum.lagOrReparentRiskCount}/{sum.tabletCount} · peakLag {sum.peakReplicationLagSec}s · prsFail {sum.totalReparentFailures}
      </span>
    </header>
    <div class="flex flex-wrap items-center gap-1.5" role="tablist">
      {#each ['all', 'lagging', 'serving'] as const as tab (tab)}
        <button
          type="button"
          role="tab"
          aria-selected={tabletFilter === tab}
          class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase {tabletFilter === tab ? 'border-primary bg-primary/12 text-primary' : 'border-border bg-muted/40 text-muted-foreground'}"
          onclick={() => (tabletFilter = tab)}
        >
          {tab}
        </button>
      {/each}
      {#if p.actionLabel && p.actionParam}
        <button
          type="button"
          data-testid="vitess-tablet-action-btn"
          class="ms-auto h-6 cursor-pointer rounded-[2px] border border-primary bg-primary px-2.5 text-[11px] font-medium text-primary-foreground"
          onclick={() => emitParam(p.actionParam, selectedTabletId || 'planned-reparent-shard-prs')}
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
            data-testid="vitess-tablet-item-{item.id}"
            class="flex w-full cursor-pointer items-center justify-between gap-2 rounded-[2px] border px-2.5 py-1.5 text-start text-xs {selectedTabletId === item.id ? 'border-primary bg-primary/8' : 'border-border bg-background hover:bg-muted/30'}"
            onclick={() => {
              selectedTabletId = item.id;
              emitParam(p.param, item.keyspaceShardTablet);
            }}
          >
            <span class="font-mono font-medium text-foreground">{item.keyspaceShardTablet}</span>
            <span class="flex items-center gap-2 font-mono text-[11px] text-muted-foreground">
              <span>lag {item.replicationLagSec}s · thr {item.throttledQueriesPerSec}/s · prsFail {item.reparentFailures}</span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {toneBadge(item.posture, 'serving-gtid-caught-up', 'vreplication-catchup-watch')}">
                {item.posture}
              </span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'linkerd-service-profile-budget-card'}
  {@const p = props as unknown as LinkerdServiceProfileBudgetCardWidgetProps}
  {@const routes = Array.isArray(p.routes) ? p.routes : []}
  {@const sum = computeLinkerdRetryBudgetSummary(routes)}
  {@const visible =
    routeFilter === 'all'
      ? routes
      : routeFilter === 'tripped'
        ? routes.filter(
            (r) =>
              r.posture === 'retry-budget-exhausted-or-circuit-tripped-risk' ||
              r.trippedEndpoints > 0 ||
              r.retryBudgetUsedPct >= 85,
          )
        : routes.filter((r) => r.posture === 'mtls-success-retry-headroom-healthy')}
  <section
    data-surface-widget="linkerd-service-profile-budget-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-xs text-muted-foreground">
        risk {sum.budgetOrCircuitRiskCount}/{sum.routeCount} · retryUsed {sum.peakRetryBudgetUsedPct}% · tripped {sum.totalTrippedEndpoints}
      </span>
    </header>
    <div class="flex flex-wrap items-center gap-1.5" role="tablist">
      {#each ['all', 'tripped', 'healthy'] as const as tab (tab)}
        <button
          type="button"
          role="tab"
          aria-selected={routeFilter === tab}
          class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase {routeFilter === tab ? 'border-primary bg-primary/12 text-primary' : 'border-border bg-muted/40 text-muted-foreground'}"
          onclick={() => (routeFilter = tab)}
        >
          {tab}
        </button>
      {/each}
      {#if p.actionLabel && p.actionParam}
        <button
          type="button"
          data-testid="linkerd-budget-action-btn"
          class="ms-auto h-6 cursor-pointer rounded-[2px] border border-primary bg-primary px-2.5 text-[11px] font-medium text-primary-foreground"
          onclick={() => emitParam(p.actionParam, selectedRouteId || 'clamp-non-idempotent-retry-profile')}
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
            data-testid="linkerd-budget-item-{item.id}"
            class="flex w-full cursor-pointer items-center justify-between gap-2 rounded-[2px] border px-2.5 py-1.5 text-start text-xs {selectedRouteId === item.id ? 'border-primary bg-primary/8' : 'border-border bg-background hover:bg-muted/30'}"
            onclick={() => {
              selectedRouteId = item.id;
              emitParam(p.param, item.routeServiceProfile);
            }}
          >
            <span class="font-mono font-medium text-foreground">{item.routeServiceProfile}</span>
            <span class="flex items-center gap-2 font-mono text-[11px] text-muted-foreground">
              <span>budget {item.retryBudgetUsedPct}% · p99 {item.routeLatencyP99Ms}ms · tripped {item.trippedEndpoints}</span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {toneBadge(item.posture, 'mtls-success-retry-headroom-healthy', 'retry-ratio-elevated-watch')}">
                {item.posture}
              </span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'ray-cluster-autoscaler-spill-card'}
  {@const p = props as unknown as RayClusterAutoscalerSpillCardWidgetProps}
  {@const groups = Array.isArray(p.workerGroups) ? p.workerGroups : []}
  {@const sum = computeRayObjectSpillSummary(groups)}
  {@const visible =
    groupFilter === 'all'
      ? groups
      : groupFilter === 'spilling'
        ? groups.filter(
            (g) =>
              g.posture === 'plasma-oom-kill-or-gang-starvation-risk' ||
              g.workerOomKills > 0 ||
              g.plasmaSpillGib >= 100,
          )
        : groups.filter((g) => g.posture === 'plasma-in-memory-placement-ready')}
  <section
    data-surface-widget="ray-cluster-autoscaler-spill-card"
    data-widget-id={widgetId}
    class="flex flex-col gap-2.5 rounded-[2px] border border-border bg-card p-3.5 text-card-foreground"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
      <span class="font-mono text-xs text-muted-foreground">
        oomRisk {sum.oomOrStarvationRiskCount}/{sum.groupCount} · spill {sum.totalPlasmaSpillGib}GiB · oomKills {sum.totalWorkerOomKills}
      </span>
    </header>
    <div class="flex flex-wrap items-center gap-1.5" role="tablist">
      {#each ['all', 'spilling', 'ready'] as const as tab (tab)}
        <button
          type="button"
          role="tab"
          aria-selected={groupFilter === tab}
          class="h-6 cursor-pointer rounded-[2px] border px-2 font-mono text-[11px] uppercase {groupFilter === tab ? 'border-primary bg-primary/12 text-primary' : 'border-border bg-muted/40 text-muted-foreground'}"
          onclick={() => (groupFilter = tab)}
        >
          {tab}
        </button>
      {/each}
      {#if p.actionLabel && p.actionParam}
        <button
          type="button"
          data-testid="ray-spill-action-btn"
          class="ms-auto h-6 cursor-pointer rounded-[2px] border border-primary bg-primary px-2.5 text-[11px] font-medium text-primary-foreground"
          onclick={() => emitParam(p.actionParam, selectedGroupId || 'scale-ray-plasma-worker-replicas')}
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
            data-testid="ray-spill-item-{item.id}"
            class="flex w-full cursor-pointer items-center justify-between gap-2 rounded-[2px] border px-2.5 py-1.5 text-start text-xs {selectedGroupId === item.id ? 'border-primary bg-primary/8' : 'border-border bg-background hover:bg-muted/30'}"
            onclick={() => {
              selectedGroupId = item.id;
              emitParam(p.param, item.clusterWorkerGroup);
            }}
          >
            <span class="font-mono font-medium text-foreground">{item.clusterWorkerGroup}</span>
            <span class="flex items-center gap-2 font-mono text-[11px] text-muted-foreground">
              <span>spill {item.plasmaSpillGib}GiB · pendPG {item.pendingPlacementGroups} · oom {item.workerOomKills}</span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {toneBadge(item.posture, 'plasma-in-memory-placement-ready', 'disk-spill-or-pending-pg-watch')}">
                {item.posture}
              </span>
            </span>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{/if}
