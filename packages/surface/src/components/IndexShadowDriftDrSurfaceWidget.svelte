<script lang="ts">
  import type { SurfaceWidgetRendererProps } from '../render-catalog.js';
  import {
    computeDatabaseIndexHealthSummary,
    computeDisasterRecoveryDrillSummary,
    computePromptDriftMonitorSummary,
    computeShadowTrafficDiffSummary,
  } from '../index-shadow-drift-dr-definitions.js';

  let {
    widgetId = '',
    widgetType = '',
    props,
    onSubmitValues,
  }: SurfaceWidgetRendererProps = $props();

  let selectedIndexId = $state('');
  let indexFilter = $state<'all' | 'bloated' | 'unused'>('all');
  let selectedRouteId = $state('');
  let routeFilter = $state<'all' | 'blocked' | 'drift'>('all');
  let selectedMonitorId = $state('');
  let monitorFilter = $state<'all' | 'drifting' | 'watch'>('all');
  let selectedDrillId = $state('');
  let drillFilter = $state<'all' | 'breached' | 'verified'>('all');

  function normalizeParamKey(raw: unknown): string {
    if (typeof raw !== 'string') return '';
    return raw.trim().replace(/^\$/u, '');
  }

  function emitParam(paramRaw: unknown, nextVal: string | number | boolean | null): void {
    const key = normalizeParamKey(paramRaw);
    if (!key) return;
    onSubmitValues?.({ [key]: nextVal });
  }

  function indexActionBadge(action: string): string {
    if (action === 'drop-unused') return 'bg-destructive/15 text-destructive';
    if (action === 'reindex-concurrently') return 'bg-warning/15 text-warning';
    if (action === 'analyze-table') return 'bg-info/15 text-info';
    return 'bg-success/15 text-success';
  }

  function shadowVerdictBadge(verdict: string): string {
    if (verdict === 'matched') return 'bg-success/15 text-success';
    if (verdict === 'drift-warning') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function driftStatusBadge(status: string): string {
    if (status === 'stable') return 'bg-success/15 text-success';
    if (status === 'watch') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function drStatusBadge(status: string): string {
    if (status === 'verified') return 'bg-success/15 text-success';
    if (status === 'overdue') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  const title = $derived(typeof props['title'] === 'string' ? props['title'] : '');
</script>

{#if widgetType === 'database-index-health-table'}
  {@const hasParam = typeof props['param'] === 'string' && props['param'].length > 0}
  {@const actionLabel = typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasAction = typeof props['actionParam'] === 'string' && props['actionParam'].length > 0 && actionLabel.length > 0}
  {@const rawIndexes = Array.isArray(props['indexes'])
    ? props['indexes'].filter(
        (
          it,
        ): it is {
          id: string;
          tableName: string;
          indexName: string;
          indexType: 'btree' | 'gin' | 'gist' | 'brin' | 'hnsw';
          sizeMb: number;
          bloatPercent: number;
          indexScans: number;
          seqScanRatioPercent: number;
          recommendedAction: 'keep' | 'reindex-concurrently' | 'drop-unused' | 'analyze-table';
        } => Boolean(it && typeof it === 'object' && typeof (it as Record<string, unknown>)['id'] === 'string'),
      )
    : []}
  {@const summary = computeDatabaseIndexHealthSummary(rawIndexes)}
  {@const visibleIndexes =
    indexFilter === 'all'
      ? rawIndexes
      : indexFilter === 'bloated'
        ? rawIndexes.filter((i) => i.bloatPercent >= 30 || i.recommendedAction === 'reindex-concurrently')
        : rawIndexes.filter((i) => i.indexScans === 0 || i.recommendedAction === 'drop-unused')}
  <section
    class="flex w-full min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4 text-foreground"
    data-surface-widget="database-index-health-table"
    data-widget-id={widgetId}
    data-testid="surface-database-index-health-table"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-1.5 font-mono text-[11px] tabular-nums">
        <h4 class="m-0 font-sans text-sm font-semibold text-foreground">{title}</h4>
        <span class="rounded-[2px] bg-info/15 px-1.5 py-0.5 font-semibold text-info">
          {summary.totalSizeMb} MB total
        </span>
        <span class="rounded-[2px] bg-warning/15 px-1.5 py-0.5 font-semibold text-warning">
          reclaimable {summary.reclaimableMb} MB
        </span>
        {#if summary.unusedCount > 0}
          <span class="rounded-[2px] bg-destructive/15 px-1.5 py-0.5 font-semibold text-destructive">
            {summary.unusedCount} unused
          </span>
        {/if}
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        <div class="flex flex-wrap items-center gap-1" role="tablist" aria-label="Index health filter">
          {#each ['all', 'bloated', 'unused'] as fKey (fKey)}
            <button
              type="button"
              role="tab"
              aria-selected={indexFilter === fKey}
              data-testid="surface-index-filter-{widgetId}-{fKey}"
              class="cursor-pointer rounded-[2px] border-0 px-2 py-0.5 font-mono text-[10px] font-medium uppercase transition-colors {indexFilter === fKey ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground'}"
              onclick={() => {
                indexFilter = fKey as 'all' | 'bloated' | 'unused';
              }}
            >
              {fKey}
            </button>
          {/each}
        </div>
        {#if hasAction}
          <button
            type="button"
            data-testid="surface-index-action-{widgetId}"
            class="inline-flex h-6 cursor-pointer items-center rounded-[2px] border-0 bg-primary px-2.5 font-sans text-[11px] font-medium text-primary-foreground transition-opacity hover:opacity-90"
            onclick={() => emitParam(props['actionParam'], 'generate_index_maintenance_plan')}
          >
            {actionLabel}
          </button>
        {/if}
      </div>
    </div>

    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visibleIndexes as idx (idx.id)}
        {@const isSelected = selectedIndexId === idx.id}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="surface-index-row-{widgetId}-{idx.id}"
            class="flex w-full flex-wrap items-center justify-between gap-2 rounded-[4px] border px-2.5 py-2 text-start text-xs transition-colors {isSelected ? 'border-primary bg-primary/6' : 'border-border bg-background'} {hasParam ? 'cursor-pointer hover:border-primary/60' : 'cursor-default'}"
            onclick={() => {
              if (!hasParam) return;
              selectedIndexId = idx.id;
              emitParam(props['param'], idx.id);
            }}
          >
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="font-mono font-semibold text-foreground">{idx.indexName}</span>
              <span class="rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                {idx.tableName} · {idx.indexType}
              </span>
            </div>
            <div class="flex flex-wrap items-center gap-2 font-mono text-[11px] tabular-nums">
              <span class="text-muted-foreground">{idx.sizeMb} MB · bloat {idx.bloatPercent}% · scans {idx.indexScans}</span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold {indexActionBadge(idx.recommendedAction)}">
                {idx.recommendedAction}
              </span>
            </div>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'shadow-traffic-diff-card'}
  {@const candidateVersion = typeof props['candidateVersion'] === 'string' ? props['candidateVersion'] : ''}
  {@const hasParam = typeof props['param'] === 'string' && props['param'].length > 0}
  {@const actionLabel = typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasAction = typeof props['actionParam'] === 'string' && props['actionParam'].length > 0 && actionLabel.length > 0}
  {@const rawRoutes = Array.isArray(props['routes'])
    ? props['routes'].filter(
        (
          it,
        ): it is {
          id: string;
          routePattern: string;
          replayedRequests: number;
          mismatchPercent: number;
          latencyDeltaP95Ms: number;
          statusDivergenceCount: number;
          parityVerdict: 'matched' | 'drift-warning' | 'regression-blocked';
        } => Boolean(it && typeof it === 'object' && typeof (it as Record<string, unknown>)['id'] === 'string'),
      )
    : []}
  {@const summary = computeShadowTrafficDiffSummary(rawRoutes)}
  {@const visibleRoutes =
    routeFilter === 'all'
      ? rawRoutes
      : routeFilter === 'blocked'
        ? rawRoutes.filter((r) => r.parityVerdict === 'regression-blocked' || r.statusDivergenceCount > 0)
        : rawRoutes.filter((r) => r.parityVerdict !== 'matched')}
  <section
    class="flex w-full min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4 text-foreground"
    data-surface-widget="shadow-traffic-diff-card"
    data-widget-id={widgetId}
    data-testid="surface-shadow-traffic-diff-card"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-1.5 font-mono text-[11px] tabular-nums">
        <h4 class="m-0 font-sans text-sm font-semibold text-foreground">{title}</h4>
        {#if candidateVersion}
          <span class="rounded-[2px] bg-muted px-1.5 py-0.5 text-muted-foreground">{candidateVersion}</span>
        {/if}
        <span class="rounded-[2px] px-1.5 py-0.5 font-semibold {summary.cutoverReady ? 'bg-success/15 text-success' : 'bg-destructive/15 text-destructive'}">
          mismatch {summary.weightedMismatchPercent}%
        </span>
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        <div class="flex flex-wrap items-center gap-1" role="tablist" aria-label="Shadow parity filter">
          {#each ['all', 'blocked', 'drift'] as fKey (fKey)}
            <button
              type="button"
              role="tab"
              aria-selected={routeFilter === fKey}
              data-testid="surface-shadow-filter-{widgetId}-{fKey}"
              class="cursor-pointer rounded-[2px] border-0 px-2 py-0.5 font-mono text-[10px] font-medium uppercase transition-colors {routeFilter === fKey ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground'}"
              onclick={() => {
                routeFilter = fKey as 'all' | 'blocked' | 'drift';
              }}
            >
              {fKey}
            </button>
          {/each}
        </div>
        {#if hasAction}
          <button
            type="button"
            data-testid="surface-shadow-action-{widgetId}"
            class="inline-flex h-6 cursor-pointer items-center rounded-[2px] border-0 bg-primary px-2.5 font-sans text-[11px] font-medium text-primary-foreground transition-opacity hover:opacity-90"
            onclick={() => emitParam(props['actionParam'], 'approve_shadow_cutover')}
          >
            {actionLabel}
          </button>
        {/if}
      </div>
    </div>

    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visibleRoutes as route (route.id)}
        {@const isSelected = selectedRouteId === route.id}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="surface-shadow-row-{widgetId}-{route.id}"
            class="flex w-full flex-wrap items-center justify-between gap-2 rounded-[4px] border px-2.5 py-2 text-start text-xs transition-colors {isSelected ? 'border-primary bg-primary/6' : 'border-border bg-background'} {hasParam ? 'cursor-pointer hover:border-primary/60' : 'cursor-default'}"
            onclick={() => {
              if (!hasParam) return;
              selectedRouteId = route.id;
              emitParam(props['param'], route.id);
            }}
          >
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="font-mono font-semibold text-foreground">{route.routePattern}</span>
              <span class="font-mono text-[10px] text-muted-foreground">{route.replayedRequests} reqs</span>
            </div>
            <div class="flex flex-wrap items-center gap-2 font-mono text-[11px] tabular-nums">
              <span class="text-muted-foreground">
                diff {route.mismatchPercent}% · ΔP95 {route.latencyDeltaP95Ms > 0 ? `+${route.latencyDeltaP95Ms}` : route.latencyDeltaP95Ms}ms · 5xxΔ {route.statusDivergenceCount}
              </span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold {shadowVerdictBadge(route.parityVerdict)}">
                {route.parityVerdict}
              </span>
            </div>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'prompt-drift-monitor-card'}
  {@const baselineWindow = typeof props['baselineWindow'] === 'string' ? props['baselineWindow'] : ''}
  {@const hasParam = typeof props['param'] === 'string' && props['param'].length > 0}
  {@const actionLabel = typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasAction = typeof props['actionParam'] === 'string' && props['actionParam'].length > 0 && actionLabel.length > 0}
  {@const rawMonitors = Array.isArray(props['monitors'])
    ? props['monitors'].filter(
        (
          it,
        ): it is {
          id: string;
          templateName: string;
          channel: 'copilot-chat' | 'agent-workflow' | 'structured-extract' | 'rag-qa';
          psiScore: number;
          refusalRatePercent: number;
          groundednessPercent: number;
          tokenDeltaPercent: number;
          driftStatus: 'stable' | 'watch' | 'drifting';
        } => Boolean(it && typeof it === 'object' && typeof (it as Record<string, unknown>)['id'] === 'string'),
      )
    : []}
  {@const summary = computePromptDriftMonitorSummary(rawMonitors)}
  {@const visibleMonitors =
    monitorFilter === 'all'
      ? rawMonitors
      : monitorFilter === 'drifting'
        ? rawMonitors.filter((m) => m.driftStatus === 'drifting' || m.psiScore >= 0.25)
        : rawMonitors.filter((m) => m.driftStatus !== 'stable')}
  <section
    class="flex w-full min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4 text-foreground"
    data-surface-widget="prompt-drift-monitor-card"
    data-widget-id={widgetId}
    data-testid="surface-prompt-drift-monitor-card"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-1.5 font-mono text-[11px] tabular-nums">
        <h4 class="m-0 font-sans text-sm font-semibold text-foreground">{title}</h4>
        {#if baselineWindow}
          <span class="rounded-[2px] bg-muted px-1.5 py-0.5 text-muted-foreground">{baselineWindow}</span>
        {/if}
        <span class="rounded-[2px] bg-info/15 px-1.5 py-0.5 font-semibold text-info">
          max PSI {summary.maxPsiScore}
        </span>
        <span class="rounded-[2px] bg-success/15 px-1.5 py-0.5 font-semibold text-success">
          grounded {summary.avgGroundednessPercent}%
        </span>
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        <div class="flex flex-wrap items-center gap-1" role="tablist" aria-label="Prompt drift filter">
          {#each ['all', 'drifting', 'watch'] as fKey (fKey)}
            <button
              type="button"
              role="tab"
              aria-selected={monitorFilter === fKey}
              data-testid="surface-drift-filter-{widgetId}-{fKey}"
              class="cursor-pointer rounded-[2px] border-0 px-2 py-0.5 font-mono text-[10px] font-medium uppercase transition-colors {monitorFilter === fKey ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground'}"
              onclick={() => {
                monitorFilter = fKey as 'all' | 'drifting' | 'watch';
              }}
            >
              {fKey}
            </button>
          {/each}
        </div>
        {#if hasAction}
          <button
            type="button"
            data-testid="surface-drift-action-{widgetId}"
            class="inline-flex h-6 cursor-pointer items-center rounded-[2px] border-0 bg-primary px-2.5 font-sans text-[11px] font-medium text-primary-foreground transition-opacity hover:opacity-90"
            onclick={() => emitParam(props['actionParam'], 'recalibrate_prompt_baseline')}
          >
            {actionLabel}
          </button>
        {/if}
      </div>
    </div>

    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visibleMonitors as mon (mon.id)}
        {@const isSelected = selectedMonitorId === mon.id}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="surface-drift-row-{widgetId}-{mon.id}"
            class="flex w-full flex-wrap items-center justify-between gap-2 rounded-[4px] border px-2.5 py-2 text-start text-xs transition-colors {isSelected ? 'border-primary bg-primary/6' : 'border-border bg-background'} {hasParam ? 'cursor-pointer hover:border-primary/60' : 'cursor-default'}"
            onclick={() => {
              if (!hasParam) return;
              selectedMonitorId = mon.id;
              emitParam(props['param'], mon.id);
            }}
          >
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="font-mono font-semibold text-foreground">{mon.templateName}</span>
              <span class="rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">{mon.channel}</span>
            </div>
            <div class="flex flex-wrap items-center gap-2 font-mono text-[11px] tabular-nums">
              <span class="text-muted-foreground">
                PSI {mon.psiScore} · refusal {mon.refusalRatePercent}% · grounded {mon.groundednessPercent}%
              </span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold {driftStatusBadge(mon.driftStatus)}">
                {mon.driftStatus}
              </span>
            </div>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'disaster-recovery-drill-card'}
  {@const hasParam = typeof props['param'] === 'string' && props['param'].length > 0}
  {@const actionLabel = typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasAction = typeof props['actionParam'] === 'string' && props['actionParam'].length > 0 && actionLabel.length > 0}
  {@const rawDrills = Array.isArray(props['drills'])
    ? props['drills'].filter(
        (
          it,
        ): it is {
          id: string;
          serviceName: string;
          failoverPair: string;
          targetRtoMinutes: number;
          measuredRtoMinutes: number;
          targetRpoSeconds: number;
          measuredRpoSeconds: number;
          checksumVerified: boolean;
          drillStatus: 'verified' | 'rto-breached' | 'rpo-breached' | 'overdue';
        } => Boolean(it && typeof it === 'object' && typeof (it as Record<string, unknown>)['id'] === 'string'),
      )
    : []}
  {@const summary = computeDisasterRecoveryDrillSummary(rawDrills)}
  {@const visibleDrills =
    drillFilter === 'all'
      ? rawDrills
      : drillFilter === 'breached'
        ? rawDrills.filter((d) => d.drillStatus !== 'verified' || !d.checksumVerified)
        : rawDrills.filter((d) => d.drillStatus === 'verified' && d.checksumVerified)}
  <section
    class="flex w-full min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4 text-foreground"
    data-surface-widget="disaster-recovery-drill-card"
    data-widget-id={widgetId}
    data-testid="surface-disaster-recovery-drill-card"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-1.5 font-mono text-[11px] tabular-nums">
        <h4 class="m-0 font-sans text-sm font-semibold text-foreground">{title}</h4>
        <span class="rounded-[2px] px-1.5 py-0.5 font-semibold {summary.breachedCount === 0 ? 'bg-success/15 text-success' : 'bg-warning/15 text-warning'}">
          {summary.resiliencePassPercent}% SLA verified
        </span>
        {#if summary.breachedCount > 0}
          <span class="rounded-[2px] bg-destructive/15 px-1.5 py-0.5 font-semibold text-destructive">
            {summary.breachedCount} breached
          </span>
        {/if}
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        <div class="flex flex-wrap items-center gap-1" role="tablist" aria-label="DR drill filter">
          {#each ['all', 'breached', 'verified'] as fKey (fKey)}
            <button
              type="button"
              role="tab"
              aria-selected={drillFilter === fKey}
              data-testid="surface-dr-filter-{widgetId}-{fKey}"
              class="cursor-pointer rounded-[2px] border-0 px-2 py-0.5 font-mono text-[10px] font-medium uppercase transition-colors {drillFilter === fKey ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground'}"
              onclick={() => {
                drillFilter = fKey as 'all' | 'breached' | 'verified';
              }}
            >
              {fKey}
            </button>
          {/each}
        </div>
        {#if hasAction}
          <button
            type="button"
            data-testid="surface-dr-action-{widgetId}"
            class="inline-flex h-6 cursor-pointer items-center rounded-[2px] border-0 bg-primary px-2.5 font-sans text-[11px] font-medium text-primary-foreground transition-opacity hover:opacity-90"
            onclick={() => emitParam(props['actionParam'], 'schedule_failover_drill')}
          >
            {actionLabel}
          </button>
        {/if}
      </div>
    </div>

    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visibleDrills as drill (drill.id)}
        {@const isSelected = selectedDrillId === drill.id}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="surface-dr-row-{widgetId}-{drill.id}"
            class="flex w-full flex-wrap items-center justify-between gap-2 rounded-[4px] border px-2.5 py-2 text-start text-xs transition-colors {isSelected ? 'border-primary bg-primary/6' : 'border-border bg-background'} {hasParam ? 'cursor-pointer hover:border-primary/60' : 'cursor-default'}"
            onclick={() => {
              if (!hasParam) return;
              selectedDrillId = drill.id;
              emitParam(props['param'], drill.id);
            }}
          >
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="font-semibold text-foreground">{drill.serviceName}</span>
              <span class="rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">{drill.failoverPair}</span>
            </div>
            <div class="flex flex-wrap items-center gap-2 font-mono text-[11px] tabular-nums">
              <span class="text-muted-foreground">
                RTO {drill.measuredRtoMinutes}/{drill.targetRtoMinutes}m · RPO {drill.measuredRpoSeconds}/{drill.targetRpoSeconds}s
              </span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold {drStatusBadge(drill.drillStatus)}">
                {drill.drillStatus}
              </span>
            </div>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{/if}
