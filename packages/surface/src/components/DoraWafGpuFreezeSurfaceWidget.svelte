<script lang="ts">
  import type { SurfaceWidgetRendererProps } from '../render-catalog.js';
  import {
    computeChangeFreezeSummary,
    computeDoraMetricsSummary,
    computeGpuClusterSummary,
    computeWafThreatRuleSummary,
  } from '../dora-waf-gpu-freeze-definitions.js';

  let {
    widgetId = '',
    widgetType = '',
    props,
    onSubmitValues,
  }: SurfaceWidgetRendererProps = $props();

  let selectedDoraId = $state('');
  let doraFilter = $state<'all' | 'elite' | 'lagging'>('all');
  let selectedWafId = $state('');
  let wafFilter = $state<'all' | 'block' | 'noisy'>('all');
  let selectedGpuId = $state('');
  let gpuFilter = $state<'all' | 'optimal' | 'constrained'>('all');
  let selectedFreezeId = $state('');

  function normalizeParamKey(raw: unknown): string {
    if (typeof raw !== 'string') return '';
    return raw.trim().replace(/^\$/u, '');
  }

  function emitParam(paramRaw: unknown, nextVal: string | number | boolean | null): void {
    const key = normalizeParamKey(paramRaw);
    if (!key) return;
    onSubmitValues?.({ [key]: nextVal });
  }

  function doraBandClass(band: string): string {
    if (band === 'elite') return 'bg-success/15 text-success';
    if (band === 'high') return 'bg-info/15 text-info';
    if (band === 'medium') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function wafActionClass(action: string): string {
    if (action === 'block') return 'bg-destructive/15 text-destructive';
    if (action === 'managed-challenge' || action === 'rate-limit') return 'bg-warning/15 text-warning';
    return 'bg-info/15 text-info';
  }

  function gpuStatusClass(status: string): string {
    if (status === 'optimal') return 'bg-success/15 text-success';
    if (status === 'underutilized') return 'bg-info/15 text-info';
    if (status === 'vram-bound') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function freezeBadgeClass(state: string, enforcement: string): string {
    if (state === 'active' && enforcement === 'strict-lock') return 'bg-destructive/15 text-destructive';
    if (state === 'active') return 'bg-warning/15 text-warning';
    if (state === 'upcoming') return 'bg-info/15 text-info';
    return 'bg-muted text-muted-foreground';
  }

  const title = $derived(typeof props['title'] === 'string' ? props['title'] : '');
</script>

{#if widgetType === 'dora-metrics-scorecard'}
  {@const hasParam = typeof props['param'] === 'string' && props['param'].length > 0}
  {@const actionLabel = typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasAction = typeof props['actionParam'] === 'string' && props['actionParam'].length > 0 && actionLabel.length > 0}
  {@const rawTeams = Array.isArray(props['teams'])
    ? props['teams'].filter(
        (
          t,
        ): t is {
          id: string;
          teamName: string;
          deploymentFrequencyPerDay: number;
          leadTimeHours: number;
          changeFailureRatePercent: number;
          mttrHours: number;
          band: 'elite' | 'high' | 'medium' | 'low';
        } =>
          Boolean(
            t &&
              typeof t === 'object' &&
              typeof (t as Record<string, unknown>)['id'] === 'string',
          ),
      )
    : []}
  {@const summary = computeDoraMetricsSummary(rawTeams)}
  {@const visibleTeams =
    doraFilter === 'all'
      ? rawTeams
      : doraFilter === 'elite'
        ? rawTeams.filter((t) => t.band === 'elite')
        : rawTeams.filter((t) => t.band === 'medium' || t.band === 'low')}
  <section
    class="flex w-full min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4 text-foreground"
    data-surface-widget="dora-metrics-scorecard"
    data-widget-id={widgetId}
    data-testid="surface-dora-metrics-scorecard"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-1.5 font-mono text-[11px] tabular-nums">
        <h4 class="m-0 font-sans text-sm font-semibold text-foreground">{title}</h4>
        <span class="rounded-[2px] bg-success/15 px-1.5 py-0.5 font-semibold text-success">
          elite {summary.eliteCount}/{summary.totalTeams}
        </span>
        <span class="rounded-[2px] bg-muted px-1.5 py-0.5 text-muted-foreground">
          avg CFR {summary.avgChangeFailureRatePercent}%
        </span>
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        <div class="flex flex-wrap items-center gap-1" role="tablist" aria-label="DORA band filter">
          {#each ['all', 'elite', 'lagging'] as fKey (fKey)}
            <button
              type="button"
              role="tab"
              aria-selected={doraFilter === fKey}
              data-testid="surface-dora-filter-{widgetId}-{fKey}"
              class="cursor-pointer rounded-[2px] border-0 px-2 py-0.5 font-mono text-[10px] font-medium uppercase transition-colors {doraFilter === fKey ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground'}"
              onclick={() => {
                doraFilter = fKey as 'all' | 'elite' | 'lagging';
              }}
            >
              {fKey}
            </button>
          {/each}
        </div>
        {#if hasAction}
          <button
            type="button"
            data-testid="surface-dora-action-{widgetId}"
            class="inline-flex h-6 cursor-pointer items-center rounded-[2px] border-0 bg-primary px-2.5 font-sans text-[11px] font-medium text-primary-foreground transition-opacity hover:opacity-90"
            onclick={() => emitParam(props['actionParam'], 'audit_lagging_dora_streams')}
          >
            {actionLabel}
          </button>
        {/if}
      </div>
    </div>

    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visibleTeams as team (team.id)}
        {@const isSelected = selectedDoraId === team.id}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="surface-dora-row-{widgetId}-{team.id}"
            class="flex w-full flex-wrap items-center justify-between gap-2 rounded-[4px] border px-2.5 py-2 text-start text-xs transition-colors {isSelected ? 'border-primary bg-primary/6' : 'border-border bg-background'} {hasParam ? 'cursor-pointer hover:border-primary/60' : 'cursor-default'}"
            onclick={() => {
              if (!hasParam) return;
              selectedDoraId = team.id;
              emitParam(props['param'], team.id);
            }}
          >
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="font-semibold text-foreground">{team.teamName}</span>
              <span class="rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                {team.deploymentFrequencyPerDay}/day
              </span>
            </div>
            <div class="flex flex-wrap items-center gap-2 font-mono text-[11px] tabular-nums">
              <span class="text-muted-foreground">lead {team.leadTimeHours}h</span>
              <span class={team.changeFailureRatePercent > 10 ? 'font-semibold text-destructive' : 'text-muted-foreground'}>
                CFR {team.changeFailureRatePercent}%
              </span>
              <span class="text-muted-foreground">MTTR {team.mttrHours}h</span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {doraBandClass(team.band)}">
                {team.band}
              </span>
            </div>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'waf-threat-rule-table'}
  {@const hasParam = typeof props['param'] === 'string' && props['param'].length > 0}
  {@const rawRules = Array.isArray(props['rules'])
    ? props['rules'].filter(
        (
          r,
        ): r is {
          id: string;
          ruleId: string;
          ruleName: string;
          category: 'sqli' | 'xss' | 'bot-credential-stuffing' | 'l7-ddos' | 'ssrf' | 'prompt-injection';
          action: 'block' | 'managed-challenge' | 'rate-limit' | 'log-only';
          matchedRequests: number;
          blockedRequests: number;
          falsePositivePercent: number;
          latencyOverheadMs: number;
        } =>
          Boolean(
            r &&
              typeof r === 'object' &&
              typeof (r as Record<string, unknown>)['id'] === 'string',
          ),
      )
    : []}
  {@const summary = computeWafThreatRuleSummary(rawRules)}
  {@const visibleRules =
    wafFilter === 'all'
      ? rawRules
      : wafFilter === 'block'
        ? rawRules.filter((r) => r.action === 'block')
        : rawRules.filter((r) => r.falsePositivePercent >= 2.0)}
  <section
    class="flex w-full min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4 text-foreground"
    data-surface-widget="waf-threat-rule-table"
    data-widget-id={widgetId}
    data-testid="surface-waf-threat-rule-table"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-1.5 font-mono text-[11px] tabular-nums">
        <h4 class="m-0 font-sans text-sm font-semibold text-foreground">{title}</h4>
        <span class="rounded-[2px] bg-destructive/15 px-1.5 py-0.5 font-semibold text-destructive">
          blocked {summary.totalBlockedRequests}
        </span>
        <span class="rounded-[2px] bg-muted px-1.5 py-0.5 text-muted-foreground">
          {summary.enforcingBlockCount}/{summary.totalRules} blocking
        </span>
      </div>
      <div class="flex flex-wrap items-center gap-1" role="tablist" aria-label="WAF rule filter">
        {#each ['all', 'block', 'noisy'] as fKey (fKey)}
          <button
            type="button"
            role="tab"
            aria-selected={wafFilter === fKey}
            data-testid="surface-waf-filter-{widgetId}-{fKey}"
            class="cursor-pointer rounded-[2px] border-0 px-2 py-0.5 font-mono text-[10px] font-medium uppercase transition-colors {wafFilter === fKey ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground'}"
            onclick={() => {
              wafFilter = fKey as 'all' | 'block' | 'noisy';
            }}
          >
            {fKey}
          </button>
        {/each}
      </div>
    </div>

    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visibleRules as rule (rule.id)}
        {@const isSelected = selectedWafId === rule.id}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="surface-waf-row-{widgetId}-{rule.id}"
            class="flex w-full flex-wrap items-center justify-between gap-2 rounded-[4px] border px-2.5 py-2 text-start text-xs transition-colors {isSelected ? 'border-primary bg-primary/6' : 'border-border bg-background'} {hasParam ? 'cursor-pointer hover:border-primary/60' : 'cursor-default'}"
            onclick={() => {
              if (!hasParam) return;
              selectedWafId = rule.id;
              emitParam(props['param'], rule.id);
            }}
          >
            <div class="flex flex-wrap items-center gap-1.5">
              <code class="rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-[10px] font-semibold text-foreground">{rule.ruleId}</code>
              <span class="font-semibold text-foreground">{rule.ruleName}</span>
              <span class="rounded-[2px] bg-info/15 px-1.5 py-0.5 font-mono text-[10px] text-info">{rule.category}</span>
            </div>
            <div class="flex flex-wrap items-center gap-2 font-mono text-[11px] tabular-nums">
              <span class="text-muted-foreground">{rule.blockedRequests}/{rule.matchedRequests}</span>
              <span class={rule.falsePositivePercent >= 2.0 ? 'font-semibold text-warning' : 'text-muted-foreground'}>
                FP {rule.falsePositivePercent}%
              </span>
              <span class="text-muted-foreground">+{rule.latencyOverheadMs}ms</span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {wafActionClass(rule.action)}">
                {rule.action}
              </span>
            </div>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'gpu-cluster-utilization-card'}
  {@const hasParam = typeof props['param'] === 'string' && props['param'].length > 0}
  {@const actionLabel = typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasAction = typeof props['actionParam'] === 'string' && props['actionParam'].length > 0 && actionLabel.length > 0}
  {@const rawPools = Array.isArray(props['pools'])
    ? props['pools'].filter(
        (
          pool,
        ): pool is {
          id: string;
          poolName: string;
          acceleratorType: 'H100-80G' | 'H200-141G' | 'B200-192G' | 'MI300X-192G' | 'TPU-v6e' | 'L40S-48G';
          allocatedGpus: number;
          totalGpus: number;
          smUtilizationPercent: number;
          vramUsedGb: number;
          vramTotalGb: number;
          eccErrors: number;
          status: 'optimal' | 'underutilized' | 'vram-bound' | 'throttled';
        } =>
          Boolean(
            pool &&
              typeof pool === 'object' &&
              typeof (pool as Record<string, unknown>)['id'] === 'string',
          ),
      )
    : []}
  {@const summary = computeGpuClusterSummary(rawPools)}
  {@const visiblePools =
    gpuFilter === 'all'
      ? rawPools
      : gpuFilter === 'optimal'
        ? rawPools.filter((p) => p.status === 'optimal')
        : rawPools.filter((p) => p.status === 'vram-bound' || p.status === 'throttled')}
  <section
    class="flex w-full min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4 text-foreground"
    data-surface-widget="gpu-cluster-utilization-card"
    data-widget-id={widgetId}
    data-testid="surface-gpu-cluster-utilization-card"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-1.5 font-mono text-[11px] tabular-nums">
        <h4 class="m-0 font-sans text-sm font-semibold text-foreground">{title}</h4>
        <span class="rounded-[2px] bg-info/15 px-1.5 py-0.5 font-semibold text-info">
          GPUs {summary.allocatedGpus}/{summary.totalGpus}
        </span>
        <span class="rounded-[2px] bg-success/15 px-1.5 py-0.5 font-semibold text-success">
          avg SM {summary.avgSmUtilizationPercent}%
        </span>
        {#if summary.totalEccErrors > 0}
          <span class="rounded-[2px] bg-destructive/15 px-1.5 py-0.5 font-semibold text-destructive">
            {summary.totalEccErrors} ECC
          </span>
        {/if}
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        <div class="flex flex-wrap items-center gap-1" role="tablist" aria-label="GPU pool health filter">
          {#each ['all', 'optimal', 'constrained'] as fKey (fKey)}
            <button
              type="button"
              role="tab"
              aria-selected={gpuFilter === fKey}
              data-testid="surface-gpu-filter-{widgetId}-{fKey}"
              class="cursor-pointer rounded-[2px] border-0 px-2 py-0.5 font-mono text-[10px] font-medium uppercase transition-colors {gpuFilter === fKey ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground'}"
              onclick={() => {
                gpuFilter = fKey as 'all' | 'optimal' | 'constrained';
              }}
            >
              {fKey}
            </button>
          {/each}
        </div>
        {#if hasAction}
          <button
            type="button"
            data-testid="surface-gpu-action-{widgetId}"
            class="inline-flex h-6 cursor-pointer items-center rounded-[2px] border-0 bg-primary px-2.5 font-sans text-[11px] font-medium text-primary-foreground transition-opacity hover:opacity-90"
            onclick={() => emitParam(props['actionParam'], 'rebalance_gpu_pools')}
          >
            {actionLabel}
          </button>
        {/if}
      </div>
    </div>

    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visiblePools as pool (pool.id)}
        {@const isSelected = selectedGpuId === pool.id}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="surface-gpu-row-{widgetId}-{pool.id}"
            class="flex w-full flex-wrap items-center justify-between gap-2 rounded-[4px] border px-2.5 py-2 text-start text-xs transition-colors {isSelected ? 'border-primary bg-primary/6' : 'border-border bg-background'} {hasParam ? 'cursor-pointer hover:border-primary/60' : 'cursor-default'}"
            onclick={() => {
              if (!hasParam) return;
              selectedGpuId = pool.id;
              emitParam(props['param'], pool.id);
            }}
          >
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="font-mono font-semibold text-foreground">{pool.poolName}</span>
              <code class="rounded-[2px] bg-info/15 px-1.5 py-0.5 font-mono text-[10px] text-info">{pool.acceleratorType}</code>
              <span class="rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                {pool.allocatedGpus}/{pool.totalGpus} GPU
              </span>
            </div>
            <div class="flex flex-wrap items-center gap-2 font-mono text-[11px] tabular-nums">
              <span class="text-muted-foreground">SM {pool.smUtilizationPercent}%</span>
              <span class={pool.vramUsedGb / pool.vramTotalGb >= 0.9 ? 'font-semibold text-warning' : 'text-muted-foreground'}>
                VRAM {pool.vramUsedGb}/{pool.vramTotalGb}GB
              </span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {gpuStatusClass(pool.status)}">
                {pool.status}
              </span>
            </div>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'change-freeze-calendar-card'}
  {@const hasParam = typeof props['param'] === 'string' && props['param'].length > 0}
  {@const rawWindows = Array.isArray(props['windows'])
    ? props['windows'].filter(
        (
          w,
        ): w is {
          id: string;
          windowTitle: string;
          scope: string;
          reason: 'peak-traffic' | 'quarter-close' | 'security-incident' | 'regulatory-audit' | 'dr-failover';
          enforcement: 'strict-lock' | 'canary-only' | 'cab-approval';
          remainingHours: number;
          breakGlassApprovals: number;
          state: 'active' | 'upcoming' | 'expired';
        } =>
          Boolean(
            w &&
              typeof w === 'object' &&
              typeof (w as Record<string, unknown>)['id'] === 'string',
          ),
      )
    : []}
  {@const summary = computeChangeFreezeSummary(rawWindows)}
  <section
    class="flex w-full min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4 text-foreground"
    data-surface-widget="change-freeze-calendar-card"
    data-widget-id={widgetId}
    data-testid="surface-change-freeze-calendar-card"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-1.5 font-mono text-[11px] tabular-nums">
        <h4 class="m-0 font-sans text-sm font-semibold text-foreground">{title}</h4>
        <span class="rounded-[2px] {summary.activeFreezeCount > 0 ? 'bg-warning/15 text-warning' : 'bg-success/15 text-success'} px-1.5 py-0.5 font-semibold">
          {summary.activeFreezeCount} active
        </span>
        {#if summary.strictLockCount > 0}
          <span class="rounded-[2px] bg-destructive/15 px-1.5 py-0.5 font-semibold text-destructive">
            {summary.strictLockCount} strict-lock
          </span>
        {/if}
      </div>
    </div>

    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each rawWindows as win (win.id)}
        {@const isSelected = selectedFreezeId === win.id}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="surface-freeze-row-{widgetId}-{win.id}"
            class="flex w-full flex-wrap items-center justify-between gap-2 rounded-[4px] border px-2.5 py-2 text-start text-xs transition-colors {isSelected ? 'border-primary bg-primary/6' : 'border-border bg-background'} {hasParam ? 'cursor-pointer hover:border-primary/60' : 'cursor-default'}"
            onclick={() => {
              if (!hasParam) return;
              selectedFreezeId = win.id;
              emitParam(props['param'], win.id);
            }}
          >
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="font-semibold text-foreground">{win.windowTitle}</span>
              <code class="rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">{win.scope}</code>
              <span class="rounded-[2px] bg-info/15 px-1.5 py-0.5 font-mono text-[10px] text-info">{win.reason}</span>
            </div>
            <div class="flex flex-wrap items-center gap-2 font-mono text-[11px] tabular-nums">
              <span class="text-muted-foreground">{win.remainingHours}h left</span>
              {#if win.breakGlassApprovals > 0}
                <span class="text-warning">break-glass {win.breakGlassApprovals}</span>
              {/if}
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {freezeBadgeClass(win.state, win.enforcement)}">
                {win.state} · {win.enforcement}
              </span>
            </div>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{/if}
