<script lang="ts">
  import type { SurfaceWidgetRendererProps } from '../render-catalog.js';
  import {
    computeDbLockContentionSummary,
    computeEgressAllowlistAuditSummary,
    computeFeatureFlagBlastRadiusSummary,
    computeGreenopsCarbonIntensitySummary,
  } from '../egress-flag-lock-carbon-definitions.js';

  let {
    widgetId = '',
    widgetType = '',
    props,
    onSubmitValues,
  }: SurfaceWidgetRendererProps = $props();

  let selectedRuleId = $state('');
  let egressFilter = $state<'all' | 'flagged' | 'enforced'>('all');
  let selectedFlagId = $state('');
  let flagFilter = $state<'all' | 'risky' | 'contained'>('all');
  let selectedBlockerId = $state('');
  let lockFilter = $state<'all' | 'deadlock' | 'nominal'>('all');
  let selectedRegionId = $state('');
  let carbonFilter = $state<'all' | 'low-carbon' | 'defer'>('all');

  function normalizeParamKey(raw: unknown): string {
    if (typeof raw !== 'string') return '';
    return raw.trim().replace(/^\$/u, '');
  }

  function emitParam(paramRaw: unknown, nextVal: string | number | boolean | null): void {
    const key = normalizeParamKey(paramRaw);
    if (!key) return;
    onSubmitValues?.({ [key]: nextVal });
  }

  function egressBadge(verdict: string): string {
    if (verdict === 'enforced') return 'bg-success/15 text-success';
    if (verdict === 'unpinned-tls') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function flagPostureBadge(posture: string): string {
    if (posture === 'contained') return 'bg-success/15 text-success';
    if (posture === 'elevated') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function lockSeverityBadge(severity: string): string {
    if (severity === 'nominal') return 'bg-success/15 text-success';
    if (severity === 'queueing') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function carbonBandBadge(band: string): string {
    if (band === 'low-carbon') return 'bg-success/15 text-success';
    if (band === 'moderate') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  const title = $derived(typeof props['title'] === 'string' ? props['title'] : '');
</script>

{#if widgetType === 'egress-allowlist-audit-card'}
  {@const hasParam = typeof props['param'] === 'string' && props['param'].length > 0}
  {@const actionLabel = typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasAction = typeof props['actionParam'] === 'string' && props['actionParam'].length > 0 && actionLabel.length > 0}
  {@const rawRules = Array.isArray(props['rules'])
    ? props['rules'].filter(
        (
          it,
        ): it is {
          id: string;
          destinationPattern: string;
          protocolPort: string;
          tls13Required: boolean;
          allowedRequestsCount: number;
          deniedSsrfAttempts: number;
          verdict: 'enforced' | 'unpinned-tls' | 'ssrf-blocked';
        } => Boolean(it && typeof it === 'object' && typeof (it as Record<string, unknown>)['id'] === 'string'),
      )
    : []}
  {@const summary = computeEgressAllowlistAuditSummary(rawRules)}
  {@const visibleRules =
    egressFilter === 'all'
      ? rawRules
      : egressFilter === 'flagged'
        ? rawRules.filter((r) => r.verdict !== 'enforced' || r.deniedSsrfAttempts > 0)
        : rawRules.filter((r) => r.verdict === 'enforced')}
  <section
    class="flex w-full min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4 text-foreground"
    data-surface-widget="egress-allowlist-audit-card"
    data-widget-id={widgetId}
    data-testid="surface-egress-allowlist-audit-card"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-1.5 font-mono text-[11px] tabular-nums">
        <h4 class="m-0 font-sans text-sm font-semibold text-foreground">{title}</h4>
        <span class="rounded-[2px] bg-success/15 px-1.5 py-0.5 font-semibold text-success">
          TLS 1.3 {summary.tls13EnforcedCount}/{summary.totalRules}
        </span>
        <span class="rounded-[2px] px-1.5 py-0.5 font-semibold {summary.totalDeniedSsrfAttempts === 0 ? 'bg-info/15 text-info' : 'bg-destructive/15 text-destructive'}">
          {summary.totalDeniedSsrfAttempts} SSRF blocked
        </span>
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        <div class="flex flex-wrap items-center gap-1" role="tablist" aria-label="Egress rule filter">
          {#each ['all', 'flagged', 'enforced'] as fKey (fKey)}
            <button
              type="button"
              role="tab"
              aria-selected={egressFilter === fKey}
              data-testid="surface-egress-filter-{widgetId}-{fKey}"
              class="cursor-pointer rounded-[2px] border-0 px-2 py-0.5 font-mono text-[10px] font-medium uppercase transition-colors {egressFilter === fKey ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground'}"
              onclick={() => {
                egressFilter = fKey as 'all' | 'flagged' | 'enforced';
              }}
            >
              {fKey}
            </button>
          {/each}
        </div>
        {#if hasAction}
          <button
            type="button"
            data-testid="surface-egress-action-{widgetId}"
            class="inline-flex h-6 cursor-pointer items-center rounded-[2px] border-0 bg-primary px-2.5 font-sans text-[11px] font-medium text-primary-foreground transition-opacity hover:opacity-90"
            onclick={() => emitParam(props['actionParam'], 'lock_egress_allowlist_policy')}
          >
            {actionLabel}
          </button>
        {/if}
      </div>
    </div>

    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visibleRules as rule (rule.id)}
        {@const isSelected = selectedRuleId === rule.id}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="surface-egress-row-{widgetId}-{rule.id}"
            class="flex w-full flex-wrap items-center justify-between gap-2 rounded-[4px] border px-2.5 py-2 text-start text-xs transition-colors {isSelected ? 'border-primary bg-primary/6' : 'border-border bg-background'} {hasParam ? 'cursor-pointer hover:border-primary/60' : 'cursor-default'}"
            onclick={() => {
              if (!hasParam) return;
              selectedRuleId = rule.id;
              emitParam(props['param'], rule.id);
            }}
          >
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="font-mono font-semibold text-foreground">{rule.destinationPattern}</span>
              <span class="rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                {rule.protocolPort} · {rule.tls13Required ? 'TLS1.3' : 'TLS1.2+'}
              </span>
            </div>
            <div class="flex flex-wrap items-center gap-2 font-mono text-[11px] tabular-nums">
              <span class="text-muted-foreground">
                allow {rule.allowedRequestsCount} · SSRF deny {rule.deniedSsrfAttempts}
              </span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold {egressBadge(rule.verdict)}">
                {rule.verdict}
              </span>
            </div>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'feature-flag-blast-radius-card'}
  {@const hasParam = typeof props['param'] === 'string' && props['param'].length > 0}
  {@const actionLabel = typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasAction = typeof props['actionParam'] === 'string' && props['actionParam'].length > 0 && actionLabel.length > 0}
  {@const rawFlags = Array.isArray(props['flags'])
    ? props['flags'].filter(
        (
          it,
        ): it is {
          id: string;
          flagKey: string;
          ownerTeam: string;
          exposedTenants: number;
          totalTenants: number;
          downstreamServicesCount: number;
          errorDeltaBps: number;
          posture: 'contained' | 'elevated' | 'kill-switch-ready';
        } => Boolean(it && typeof it === 'object' && typeof (it as Record<string, unknown>)['id'] === 'string'),
      )
    : []}
  {@const summary = computeFeatureFlagBlastRadiusSummary(rawFlags)}
  {@const visibleFlags =
    flagFilter === 'all'
      ? rawFlags
      : flagFilter === 'risky'
        ? rawFlags.filter((f) => f.posture !== 'contained' || f.errorDeltaBps >= 50)
        : rawFlags.filter((f) => f.posture === 'contained')}
  <section
    class="flex w-full min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4 text-foreground"
    data-surface-widget="feature-flag-blast-radius-card"
    data-widget-id={widgetId}
    data-testid="surface-feature-flag-blast-radius-card"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-1.5 font-mono text-[11px] tabular-nums">
        <h4 class="m-0 font-sans text-sm font-semibold text-foreground">{title}</h4>
        <span class="rounded-[2px] px-1.5 py-0.5 font-semibold {summary.killSwitchAlertCount === 0 ? 'bg-success/15 text-success' : 'bg-destructive/15 text-destructive'}">
          {summary.killSwitchAlertCount} kill-switch alerts
        </span>
        <span class="rounded-[2px] bg-info/15 px-1.5 py-0.5 font-semibold text-info">
          peak +{summary.maxErrorDeltaBps} bps
        </span>
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        <div class="flex flex-wrap items-center gap-1" role="tablist" aria-label="Feature flag blast filter">
          {#each ['all', 'risky', 'contained'] as fKey (fKey)}
            <button
              type="button"
              role="tab"
              aria-selected={flagFilter === fKey}
              data-testid="surface-flagblast-filter-{widgetId}-{fKey}"
              class="cursor-pointer rounded-[2px] border-0 px-2 py-0.5 font-mono text-[10px] font-medium uppercase transition-colors {flagFilter === fKey ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground'}"
              onclick={() => {
                flagFilter = fKey as 'all' | 'risky' | 'contained';
              }}
            >
              {fKey}
            </button>
          {/each}
        </div>
        {#if hasAction}
          <button
            type="button"
            data-testid="surface-flagblast-action-{widgetId}"
            class="inline-flex h-6 cursor-pointer items-center rounded-[2px] border-0 bg-primary px-2.5 font-sans text-[11px] font-medium text-primary-foreground transition-opacity hover:opacity-90"
            onclick={() => emitParam(props['actionParam'], 'trigger_emergency_kill_switch')}
          >
            {actionLabel}
          </button>
        {/if}
      </div>
    </div>

    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visibleFlags as flg (flg.id)}
        {@const isSelected = selectedFlagId === flg.id}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="surface-flagblast-row-{widgetId}-{flg.id}"
            class="flex w-full flex-wrap items-center justify-between gap-2 rounded-[4px] border px-2.5 py-2 text-start text-xs transition-colors {isSelected ? 'border-primary bg-primary/6' : 'border-border bg-background'} {hasParam ? 'cursor-pointer hover:border-primary/60' : 'cursor-default'}"
            onclick={() => {
              if (!hasParam) return;
              selectedFlagId = flg.id;
              emitParam(props['param'], flg.id);
            }}
          >
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="font-mono font-semibold text-foreground">{flg.flagKey}</span>
              <span class="rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                {flg.ownerTeam} · {flg.downstreamServicesCount} svcs
              </span>
            </div>
            <div class="flex flex-wrap items-center gap-2 font-mono text-[11px] tabular-nums">
              <span class="text-muted-foreground">
                {flg.exposedTenants}/{flg.totalTenants} tenants · {flg.errorDeltaBps >= 0 ? `+${flg.errorDeltaBps}` : flg.errorDeltaBps} bps
              </span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold {flagPostureBadge(flg.posture)}">
                {flg.posture}
              </span>
            </div>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'db-lock-contention-card'}
  {@const hasParam = typeof props['param'] === 'string' && props['param'].length > 0}
  {@const actionLabel = typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasAction = typeof props['actionParam'] === 'string' && props['actionParam'].length > 0 && actionLabel.length > 0}
  {@const rawBlockers = Array.isArray(props['blockers'])
    ? props['blockers'].filter(
        (
          it,
        ): it is {
          id: string;
          blockerPid: number;
          relationName: string;
          lockMode: 'AccessExclusive' | 'RowExclusive' | 'ShareUpdateExclusive' | 'AdvisoryXact';
          blockedWaitersCount: number;
          maxWaitDurationMs: number;
          severity: 'nominal' | 'queueing' | 'deadlock-risk';
        } => Boolean(it && typeof it === 'object' && typeof (it as Record<string, unknown>)['id'] === 'string'),
      )
    : []}
  {@const summary = computeDbLockContentionSummary(rawBlockers)}
  {@const visibleBlockers =
    lockFilter === 'all'
      ? rawBlockers
      : lockFilter === 'deadlock'
        ? rawBlockers.filter((b) => b.severity === 'deadlock-risk' || b.maxWaitDurationMs >= 5000)
        : rawBlockers.filter((b) => b.severity === 'nominal')}
  <section
    class="flex w-full min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4 text-foreground"
    data-surface-widget="db-lock-contention-card"
    data-widget-id={widgetId}
    data-testid="surface-db-lock-contention-card"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-1.5 font-mono text-[11px] tabular-nums">
        <h4 class="m-0 font-sans text-sm font-semibold text-foreground">{title}</h4>
        <span class="rounded-[2px] px-1.5 py-0.5 font-semibold {summary.deadlockRiskCount === 0 ? 'bg-success/15 text-success' : 'bg-destructive/15 text-destructive'}">
          {summary.totalBlockedWaiters} blocked waiters
        </span>
        <span class="rounded-[2px] bg-info/15 px-1.5 py-0.5 font-semibold text-info">
          max wait {summary.maxWaitDurationMs}ms
        </span>
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        <div class="flex flex-wrap items-center gap-1" role="tablist" aria-label="Database lock filter">
          {#each ['all', 'deadlock', 'nominal'] as fKey (fKey)}
            <button
              type="button"
              role="tab"
              aria-selected={lockFilter === fKey}
              data-testid="surface-dblock-filter-{widgetId}-{fKey}"
              class="cursor-pointer rounded-[2px] border-0 px-2 py-0.5 font-mono text-[10px] font-medium uppercase transition-colors {lockFilter === fKey ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground'}"
              onclick={() => {
                lockFilter = fKey as 'all' | 'deadlock' | 'nominal';
              }}
            >
              {fKey}
            </button>
          {/each}
        </div>
        {#if hasAction}
          <button
            type="button"
            data-testid="surface-dblock-action-{widgetId}"
            class="inline-flex h-6 cursor-pointer items-center rounded-[2px] border-0 bg-primary px-2.5 font-sans text-[11px] font-medium text-primary-foreground transition-opacity hover:opacity-90"
            onclick={() => emitParam(props['actionParam'], 'terminate_blocking_db_backend')}
          >
            {actionLabel}
          </button>
        {/if}
      </div>
    </div>

    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visibleBlockers as blk (blk.id)}
        {@const isSelected = selectedBlockerId === blk.id}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="surface-dblock-row-{widgetId}-{blk.id}"
            class="flex w-full flex-wrap items-center justify-between gap-2 rounded-[4px] border px-2.5 py-2 text-start text-xs transition-colors {isSelected ? 'border-primary bg-primary/6' : 'border-border bg-background'} {hasParam ? 'cursor-pointer hover:border-primary/60' : 'cursor-default'}"
            onclick={() => {
              if (!hasParam) return;
              selectedBlockerId = blk.id;
              emitParam(props['param'], blk.id);
            }}
          >
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="font-mono font-semibold text-foreground">PID {blk.blockerPid} · {blk.relationName}</span>
              <span class="rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                {blk.lockMode}
              </span>
            </div>
            <div class="flex flex-wrap items-center gap-2 font-mono text-[11px] tabular-nums">
              <span class="text-muted-foreground">
                {blk.blockedWaitersCount} waiters · {blk.maxWaitDurationMs}ms
              </span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold {lockSeverityBadge(blk.severity)}">
                {blk.severity}
              </span>
            </div>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'greenops-carbon-intensity-card'}
  {@const hasParam = typeof props['param'] === 'string' && props['param'].length > 0}
  {@const actionLabel = typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasAction = typeof props['actionParam'] === 'string' && props['actionParam'].length > 0 && actionLabel.length > 0}
  {@const rawRegions = Array.isArray(props['regions'])
    ? props['regions'].filter(
        (
          it,
        ): it is {
          id: string;
          regionLabel: string;
          gramsCo2PerKwh: number;
          renewablePercent: number;
          deferrableBatchKwh: number;
          estimatedKgCo2Saved: number;
          band: 'low-carbon' | 'moderate' | 'high-carbon-defer';
        } => Boolean(it && typeof it === 'object' && typeof (it as Record<string, unknown>)['id'] === 'string'),
      )
    : []}
  {@const summary = computeGreenopsCarbonIntensitySummary(rawRegions)}
  {@const visibleRegions =
    carbonFilter === 'all'
      ? rawRegions
      : carbonFilter === 'low-carbon'
        ? rawRegions.filter((r) => r.band === 'low-carbon')
        : rawRegions.filter((r) => r.band === 'high-carbon-defer')}
  <section
    class="flex w-full min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4 text-foreground"
    data-surface-widget="greenops-carbon-intensity-card"
    data-widget-id={widgetId}
    data-testid="surface-greenops-carbon-intensity-card"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-1.5 font-mono text-[11px] tabular-nums">
        <h4 class="m-0 font-sans text-sm font-semibold text-foreground">{title}</h4>
        <span class="rounded-[2px] bg-success/15 px-1.5 py-0.5 font-semibold text-success">
          -{summary.totalEstimatedKgCo2Saved} kgCO2eq
        </span>
        <span class="rounded-[2px] bg-info/15 px-1.5 py-0.5 font-semibold text-info">
          avg {summary.avgGramsCo2PerKwh} g/kWh
        </span>
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        <div class="flex flex-wrap items-center gap-1" role="tablist" aria-label="GreenOps carbon filter">
          {#each ['all', 'low-carbon', 'defer'] as fKey (fKey)}
            <button
              type="button"
              role="tab"
              aria-selected={carbonFilter === fKey}
              data-testid="surface-carbon-filter-{widgetId}-{fKey}"
              class="cursor-pointer rounded-[2px] border-0 px-2 py-0.5 font-mono text-[10px] font-medium uppercase transition-colors {carbonFilter === fKey ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground'}"
              onclick={() => {
                carbonFilter = fKey as 'all' | 'low-carbon' | 'defer';
              }}
            >
              {fKey}
            </button>
          {/each}
        </div>
        {#if hasAction}
          <button
            type="button"
            data-testid="surface-carbon-action-{widgetId}"
            class="inline-flex h-6 cursor-pointer items-center rounded-[2px] border-0 bg-primary px-2.5 font-sans text-[11px] font-medium text-primary-foreground transition-opacity hover:opacity-90"
            onclick={() => emitParam(props['actionParam'], 'shift_batch_to_low_carbon_region')}
          >
            {actionLabel}
          </button>
        {/if}
      </div>
    </div>

    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visibleRegions as reg (reg.id)}
        {@const isSelected = selectedRegionId === reg.id}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="surface-carbon-row-{widgetId}-{reg.id}"
            class="flex w-full flex-wrap items-center justify-between gap-2 rounded-[4px] border px-2.5 py-2 text-start text-xs transition-colors {isSelected ? 'border-primary bg-primary/6' : 'border-border bg-background'} {hasParam ? 'cursor-pointer hover:border-primary/60' : 'cursor-default'}"
            onclick={() => {
              if (!hasParam) return;
              selectedRegionId = reg.id;
              emitParam(props['param'], reg.id);
            }}
          >
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="font-mono font-semibold text-foreground">{reg.regionLabel}</span>
              <span class="rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                renewable {reg.renewablePercent}% · {reg.deferrableBatchKwh} kWh
              </span>
            </div>
            <div class="flex flex-wrap items-center gap-2 font-mono text-[11px] tabular-nums">
              <span class="text-muted-foreground">
                {reg.gramsCo2PerKwh} gCO2/kWh · save {reg.estimatedKgCo2Saved} kg
              </span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold {carbonBandBadge(reg.band)}">
                {reg.band}
              </span>
            </div>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{/if}
