<script lang="ts">
  import type { SurfaceWidgetRendererProps } from '../render-catalog.js';
  import {
    computeApiDeprecationSunsetSummary,
    computeCdcReplicationSlotSummary,
    computeCostAnomalyAttributionSummary,
    computeZeroTrustDevicePostureSummary,
  } from '../cost-zt-sunset-cdc-definitions.js';

  let {
    widgetId = '',
    widgetType = '',
    props,
    onSubmitValues,
  }: SurfaceWidgetRendererProps = $props();

  let selectedDriverId = $state('');
  let costFilter = $state<'all' | 'runaway' | 'normal'>('all');
  let selectedCohortId = $state('');
  let ztFilter = $state<'all' | 'quarantined' | 'trusted'>('all');
  let selectedEndpointId = $state('');
  let sunsetFilter = $state<'all' | 'urgent' | 'planned'>('all');
  let selectedSlotId = $state('');
  let cdcFilter = $state<'all' | 'danger' | 'healthy'>('all');

  function normalizeParamKey(raw: unknown): string {
    if (typeof raw !== 'string') return '';
    return raw.trim().replace(/^\$/u, '');
  }

  function emitParam(paramRaw: unknown, nextVal: string | number | boolean | null): void {
    const key = normalizeParamKey(paramRaw);
    if (!key) return;
    onSubmitValues?.({ [key]: nextVal });
  }

  function costSeverityBadge(severity: string): string {
    if (severity === 'normal') return 'bg-success/15 text-success';
    if (severity === 'elevated') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function ztVerdictBadge(verdict: string): string {
    if (verdict === 'trusted') return 'bg-success/15 text-success';
    if (verdict === 'step-up-required') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function sunsetUrgencyBadge(urgency: string): string {
    if (urgency === 'planned') return 'bg-success/15 text-success';
    if (urgency === 'imminent') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function cdcHealthBadge(health: string): string {
    if (health === 'healthy') return 'bg-success/15 text-success';
    if (health === 'retaining-wal') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  const title = $derived(typeof props['title'] === 'string' ? props['title'] : '');
</script>

{#if widgetType === 'cost-anomaly-attribution-card'}
  {@const hasParam = typeof props['param'] === 'string' && props['param'].length > 0}
  {@const currency = typeof props['currency'] === 'string' && props['currency'].length > 0 ? props['currency'] : '$'}
  {@const actionLabel = typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasAction = typeof props['actionParam'] === 'string' && props['actionParam'].length > 0 && actionLabel.length > 0}
  {@const rawDrivers = Array.isArray(props['drivers'])
    ? props['drivers'].filter(
        (
          it,
        ): it is {
          id: string;
          dimensionLabel: string;
          costCategory: 'compute' | 'ai-inference' | 'egress' | 'storage';
          baselineDailyUsd: number;
          observedDailyUsd: number;
          sigmaZScore: number;
          severity: 'normal' | 'elevated' | 'runaway';
        } => Boolean(it && typeof it === 'object' && typeof (it as Record<string, unknown>)['id'] === 'string'),
      )
    : []}
  {@const summary = computeCostAnomalyAttributionSummary(rawDrivers)}
  {@const visibleDrivers =
    costFilter === 'all'
      ? rawDrivers
      : costFilter === 'runaway'
        ? rawDrivers.filter((d) => d.severity === 'runaway' || d.sigmaZScore >= 3)
        : rawDrivers.filter((d) => d.severity === 'normal')}
  <section
    class="flex w-full min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4 text-foreground"
    data-surface-widget="cost-anomaly-attribution-card"
    data-widget-id={widgetId}
    data-testid="surface-cost-anomaly-attribution-card"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-1.5 font-mono text-[11px] tabular-nums">
        <h4 class="m-0 font-sans text-sm font-semibold text-foreground">{title}</h4>
        <span class="rounded-[2px] px-1.5 py-0.5 font-semibold {summary.runawayCount === 0 ? 'bg-success/15 text-success' : 'bg-destructive/15 text-destructive'}">
          +{currency}{summary.totalDeltaDailyUsd}/d spike
        </span>
        <span class="rounded-[2px] bg-info/15 px-1.5 py-0.5 font-semibold text-info">
          peak {summary.maxSigmaZScore}σ
        </span>
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        <div class="flex flex-wrap items-center gap-1" role="tablist" aria-label="Cost anomaly filter">
          {#each ['all', 'runaway', 'normal'] as fKey (fKey)}
            <button
              type="button"
              role="tab"
              aria-selected={costFilter === fKey}
              data-testid="surface-cost-filter-{widgetId}-{fKey}"
              class="cursor-pointer rounded-[2px] border-0 px-2 py-0.5 font-mono text-[10px] font-medium uppercase transition-colors {costFilter === fKey ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground'}"
              onclick={() => {
                costFilter = fKey as 'all' | 'runaway' | 'normal';
              }}
            >
              {fKey}
            </button>
          {/each}
        </div>
        {#if hasAction}
          <button
            type="button"
            data-testid="surface-cost-action-{widgetId}"
            class="inline-flex h-6 cursor-pointer items-center rounded-[2px] border-0 bg-primary px-2.5 font-sans text-[11px] font-medium text-primary-foreground transition-opacity hover:opacity-90"
            onclick={() => emitParam(props['actionParam'], 'enforce_cost_anomaly_cap')}
          >
            {actionLabel}
          </button>
        {/if}
      </div>
    </div>

    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visibleDrivers as drv (drv.id)}
        {@const isSelected = selectedDriverId === drv.id}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="surface-cost-row-{widgetId}-{drv.id}"
            class="flex w-full flex-wrap items-center justify-between gap-2 rounded-[4px] border px-2.5 py-2 text-start text-xs transition-colors {isSelected ? 'border-primary bg-primary/6' : 'border-border bg-background'} {hasParam ? 'cursor-pointer hover:border-primary/60' : 'cursor-default'}"
            onclick={() => {
              if (!hasParam) return;
              selectedDriverId = drv.id;
              emitParam(props['param'], drv.id);
            }}
          >
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="font-mono font-semibold text-foreground">{drv.dimensionLabel}</span>
              <span class="rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                {drv.costCategory}
              </span>
            </div>
            <div class="flex flex-wrap items-center gap-2 font-mono text-[11px] tabular-nums">
              <span class="text-muted-foreground">
                {currency}{drv.observedDailyUsd} vs {currency}{drv.baselineDailyUsd}/d · {drv.sigmaZScore}σ
              </span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold {costSeverityBadge(drv.severity)}">
                {drv.severity}
              </span>
            </div>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'zero-trust-device-posture-card'}
  {@const hasParam = typeof props['param'] === 'string' && props['param'].length > 0}
  {@const actionLabel = typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasAction = typeof props['actionParam'] === 'string' && props['actionParam'].length > 0 && actionLabel.length > 0}
  {@const rawCohorts = Array.isArray(props['cohorts'])
    ? props['cohorts'].filter(
        (
          it,
        ): it is {
          id: string;
          cohortLabel: string;
          platform: 'macos' | 'linux' | 'windows' | 'ios-managed';
          totalEndpoints: number;
          mtlsBoundCount: number;
          diskEncryptedCount: number;
          edrHealthyCount: number;
          verdict: 'trusted' | 'step-up-required' | 'quarantined';
        } => Boolean(it && typeof it === 'object' && typeof (it as Record<string, unknown>)['id'] === 'string'),
      )
    : []}
  {@const summary = computeZeroTrustDevicePostureSummary(rawCohorts)}
  {@const visibleCohorts =
    ztFilter === 'all'
      ? rawCohorts
      : ztFilter === 'quarantined'
        ? rawCohorts.filter((c) => c.verdict !== 'trusted')
        : rawCohorts.filter((c) => c.verdict === 'trusted')}
  <section
    class="flex w-full min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4 text-foreground"
    data-surface-widget="zero-trust-device-posture-card"
    data-widget-id={widgetId}
    data-testid="surface-zero-trust-device-posture-card"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-1.5 font-mono text-[11px] tabular-nums">
        <h4 class="m-0 font-sans text-sm font-semibold text-foreground">{title}</h4>
        <span class="rounded-[2px] px-1.5 py-0.5 font-semibold {summary.quarantinedCohorts === 0 ? 'bg-success/15 text-success' : 'bg-warning/15 text-warning'}">
          {summary.overallCompliancePercent}% compliant ({summary.totalEndpoints} hosts)
        </span>
        {#if summary.quarantinedCohorts > 0}
          <span class="rounded-[2px] bg-destructive/15 px-1.5 py-0.5 font-semibold text-destructive">
            {summary.quarantinedCohorts} quarantined
          </span>
        {/if}
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        <div class="flex flex-wrap items-center gap-1" role="tablist" aria-label="Zero-trust posture filter">
          {#each ['all', 'quarantined', 'trusted'] as fKey (fKey)}
            <button
              type="button"
              role="tab"
              aria-selected={ztFilter === fKey}
              data-testid="surface-zt-filter-{widgetId}-{fKey}"
              class="cursor-pointer rounded-[2px] border-0 px-2 py-0.5 font-mono text-[10px] font-medium uppercase transition-colors {ztFilter === fKey ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground'}"
              onclick={() => {
                ztFilter = fKey as 'all' | 'quarantined' | 'trusted';
              }}
            >
              {fKey}
            </button>
          {/each}
        </div>
        {#if hasAction}
          <button
            type="button"
            data-testid="surface-zt-action-{widgetId}"
            class="inline-flex h-6 cursor-pointer items-center rounded-[2px] border-0 bg-primary px-2.5 font-sans text-[11px] font-medium text-primary-foreground transition-opacity hover:opacity-90"
            onclick={() => emitParam(props['actionParam'], 'quarantine_noncompliant_endpoints')}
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
            data-testid="surface-zt-row-{widgetId}-{coh.id}"
            class="flex w-full flex-wrap items-center justify-between gap-2 rounded-[4px] border px-2.5 py-2 text-start text-xs transition-colors {isSelected ? 'border-primary bg-primary/6' : 'border-border bg-background'} {hasParam ? 'cursor-pointer hover:border-primary/60' : 'cursor-default'}"
            onclick={() => {
              if (!hasParam) return;
              selectedCohortId = coh.id;
              emitParam(props['param'], coh.id);
            }}
          >
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="font-semibold text-foreground">{coh.cohortLabel}</span>
              <span class="rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                {coh.platform} · {coh.totalEndpoints}
              </span>
            </div>
            <div class="flex flex-wrap items-center gap-2 font-mono text-[11px] tabular-nums">
              <span class="text-muted-foreground">
                mTLS {coh.mtlsBoundCount} · FDE {coh.diskEncryptedCount} · EDR {coh.edrHealthyCount}
              </span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold {ztVerdictBadge(coh.verdict)}">
                {coh.verdict}
              </span>
            </div>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'api-deprecation-sunset-card'}
  {@const hasParam = typeof props['param'] === 'string' && props['param'].length > 0}
  {@const actionLabel = typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasAction = typeof props['actionParam'] === 'string' && props['actionParam'].length > 0 && actionLabel.length > 0}
  {@const rawEndpoints = Array.isArray(props['endpoints'])
    ? props['endpoints'].filter(
        (
          it,
        ): it is {
          id: string;
          endpointRoute: string;
          replacementRoute: string;
          daysUntilSunset: number;
          activeCallersCount: number;
          residualTrafficPercent: number;
          urgency: 'planned' | 'imminent' | 'overdue';
        } => Boolean(it && typeof it === 'object' && typeof (it as Record<string, unknown>)['id'] === 'string'),
      )
    : []}
  {@const summary = computeApiDeprecationSunsetSummary(rawEndpoints)}
  {@const visibleEndpoints =
    sunsetFilter === 'all'
      ? rawEndpoints
      : sunsetFilter === 'urgent'
        ? rawEndpoints.filter((ep) => ep.urgency !== 'planned' || ep.daysUntilSunset <= 14)
        : rawEndpoints.filter((ep) => ep.urgency === 'planned')}
  <section
    class="flex w-full min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4 text-foreground"
    data-surface-widget="api-deprecation-sunset-card"
    data-widget-id={widgetId}
    data-testid="surface-api-deprecation-sunset-card"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-1.5 font-mono text-[11px] tabular-nums">
        <h4 class="m-0 font-sans text-sm font-semibold text-foreground">{title}</h4>
        <span class="rounded-[2px] px-1.5 py-0.5 font-semibold {summary.urgentCount === 0 ? 'bg-success/15 text-success' : 'bg-warning/15 text-warning'}">
          nearest {summary.minDaysUntilSunset}d
        </span>
        <span class="rounded-[2px] bg-info/15 px-1.5 py-0.5 font-semibold text-info">
          {summary.totalActiveCallers} active callers
        </span>
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        <div class="flex flex-wrap items-center gap-1" role="tablist" aria-label="API sunset filter">
          {#each ['all', 'urgent', 'planned'] as fKey (fKey)}
            <button
              type="button"
              role="tab"
              aria-selected={sunsetFilter === fKey}
              data-testid="surface-sunset-filter-{widgetId}-{fKey}"
              class="cursor-pointer rounded-[2px] border-0 px-2 py-0.5 font-mono text-[10px] font-medium uppercase transition-colors {sunsetFilter === fKey ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground'}"
              onclick={() => {
                sunsetFilter = fKey as 'all' | 'urgent' | 'planned';
              }}
            >
              {fKey}
            </button>
          {/each}
        </div>
        {#if hasAction}
          <button
            type="button"
            data-testid="surface-sunset-action-{widgetId}"
            class="inline-flex h-6 cursor-pointer items-center rounded-[2px] border-0 bg-primary px-2.5 font-sans text-[11px] font-medium text-primary-foreground transition-opacity hover:opacity-90"
            onclick={() => emitParam(props['actionParam'], 'schedule_api_sunset_brownout')}
          >
            {actionLabel}
          </button>
        {/if}
      </div>
    </div>

    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visibleEndpoints as ep (ep.id)}
        {@const isSelected = selectedEndpointId === ep.id}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="surface-sunset-row-{widgetId}-{ep.id}"
            class="flex w-full flex-wrap items-center justify-between gap-2 rounded-[4px] border px-2.5 py-2 text-start text-xs transition-colors {isSelected ? 'border-primary bg-primary/6' : 'border-border bg-background'} {hasParam ? 'cursor-pointer hover:border-primary/60' : 'cursor-default'}"
            onclick={() => {
              if (!hasParam) return;
              selectedEndpointId = ep.id;
              emitParam(props['param'], ep.id);
            }}
          >
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="font-mono font-semibold text-foreground">{ep.endpointRoute}</span>
              <span class="rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                → {ep.replacementRoute}
              </span>
            </div>
            <div class="flex flex-wrap items-center gap-2 font-mono text-[11px] tabular-nums">
              <span class="text-muted-foreground">
                {ep.daysUntilSunset}d · {ep.activeCallersCount} callers ({ep.residualTrafficPercent}%)
              </span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold {sunsetUrgencyBadge(ep.urgency)}">
                {ep.urgency}
              </span>
            </div>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'cdc-replication-slot-card'}
  {@const hasParam = typeof props['param'] === 'string' && props['param'].length > 0}
  {@const actionLabel = typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasAction = typeof props['actionParam'] === 'string' && props['actionParam'].length > 0 && actionLabel.length > 0}
  {@const rawSlots = Array.isArray(props['slots'])
    ? props['slots'].filter(
        (
          it,
        ): it is {
          id: string;
          slotName: string;
          sinkConnector: string;
          active: boolean;
          retainedWalMb: number;
          maxSafeWalMb: number;
          applyLagSeconds: number;
          health: 'healthy' | 'retaining-wal' | 'disk-exhaustion-risk';
        } => Boolean(it && typeof it === 'object' && typeof (it as Record<string, unknown>)['id'] === 'string'),
      )
    : []}
  {@const summary = computeCdcReplicationSlotSummary(rawSlots)}
  {@const visibleSlots =
    cdcFilter === 'all'
      ? rawSlots
      : cdcFilter === 'danger'
        ? rawSlots.filter((s) => s.health !== 'healthy' || !s.active)
        : rawSlots.filter((s) => s.health === 'healthy' && s.active)}
  <section
    class="flex w-full min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4 text-foreground"
    data-surface-widget="cdc-replication-slot-card"
    data-widget-id={widgetId}
    data-testid="surface-cdc-replication-slot-card"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-1.5 font-mono text-[11px] tabular-nums">
        <h4 class="m-0 font-sans text-sm font-semibold text-foreground">{title}</h4>
        <span class="rounded-[2px] px-1.5 py-0.5 font-semibold {summary.dangerSlots === 0 ? 'bg-success/15 text-success' : 'bg-destructive/15 text-destructive'}">
          WAL {summary.totalRetainedWalMb} MB
        </span>
        {#if summary.inactiveSlots > 0}
          <span class="rounded-[2px] bg-warning/15 px-1.5 py-0.5 font-semibold text-warning">
            {summary.inactiveSlots} inactive slot
          </span>
        {/if}
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        <div class="flex flex-wrap items-center gap-1" role="tablist" aria-label="CDC slot filter">
          {#each ['all', 'danger', 'healthy'] as fKey (fKey)}
            <button
              type="button"
              role="tab"
              aria-selected={cdcFilter === fKey}
              data-testid="surface-cdc-filter-{widgetId}-{fKey}"
              class="cursor-pointer rounded-[2px] border-0 px-2 py-0.5 font-mono text-[10px] font-medium uppercase transition-colors {cdcFilter === fKey ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground'}"
              onclick={() => {
                cdcFilter = fKey as 'all' | 'danger' | 'healthy';
              }}
            >
              {fKey}
            </button>
          {/each}
        </div>
        {#if hasAction}
          <button
            type="button"
            data-testid="surface-cdc-action-{widgetId}"
            class="inline-flex h-6 cursor-pointer items-center rounded-[2px] border-0 bg-primary px-2.5 font-sans text-[11px] font-medium text-primary-foreground transition-opacity hover:opacity-90"
            onclick={() => emitParam(props['actionParam'], 'reclaim_stale_cdc_wal_slot')}
          >
            {actionLabel}
          </button>
        {/if}
      </div>
    </div>

    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visibleSlots as slot (slot.id)}
        {@const isSelected = selectedSlotId === slot.id}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="surface-cdc-row-{widgetId}-{slot.id}"
            class="flex w-full flex-wrap items-center justify-between gap-2 rounded-[4px] border px-2.5 py-2 text-start text-xs transition-colors {isSelected ? 'border-primary bg-primary/6' : 'border-border bg-background'} {hasParam ? 'cursor-pointer hover:border-primary/60' : 'cursor-default'}"
            onclick={() => {
              if (!hasParam) return;
              selectedSlotId = slot.id;
              emitParam(props['param'], slot.id);
            }}
          >
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="font-mono font-semibold text-foreground">{slot.slotName}</span>
              <span class="rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                {slot.sinkConnector} · {slot.active ? 'active' : 'inactive'}
              </span>
            </div>
            <div class="flex flex-wrap items-center gap-2 font-mono text-[11px] tabular-nums">
              <span class="text-muted-foreground">
                {slot.retainedWalMb}/{slot.maxSafeWalMb} MB · lag {slot.applyLagSeconds}s
              </span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold {cdcHealthBadge(slot.health)}">
                {slot.health}
              </span>
            </div>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{/if}
