<script lang="ts">
  import type { SurfaceWidgetRendererProps } from '../render-catalog.js';
  import {
    computeChaosExperimentSummary,
    computeQuotaEntitlementSummary,
    computeSbomVulnerabilitySummary,
    computeSloBurnRateSummary,
  } from '../slo-sbom-chaos-entitlement-definitions.js';

  let {
    widgetId = '',
    widgetType = '',
    props,
    onSubmitValues,
  }: SurfaceWidgetRendererProps = $props();

  let selectedSloId = $state('');
  let sloFilter = $state<'all' | 'healthy' | 'burning'>('all');
  let selectedSbomId = $state('');
  let sbomFilter = $state<'all' | 'actionable' | 'critical'>('all');
  let selectedEntId = $state('');
  let entFilter = $state<'all' | 'warning' | 'exceeded'>('all');

  function normalizeParamKey(raw: unknown): string {
    if (typeof raw !== 'string') return '';
    return raw.trim().replace(/^\$/u, '');
  }

  function emitParam(paramRaw: unknown, nextVal: string | number | boolean | null): void {
    const key = normalizeParamKey(paramRaw);
    if (!key) return;
    onSubmitValues?.({ [key]: nextVal });
  }

  function sloBadgeClass(state: string): string {
    if (state === 'healthy') return 'bg-success/15 text-success';
    if (state === 'warning') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function vexBadgeClass(vex: string, cvss: number): string {
    if (vex === 'fixed' || vex === 'not-affected') return 'bg-success/15 text-success';
    if (cvss >= 9.0) return 'bg-destructive/15 text-destructive';
    if (cvss >= 7.0) return 'bg-warning/15 text-warning';
    return 'bg-info/15 text-info';
  }

  function chaosBadgeClass(status: string, passed: boolean): string {
    if (status === 'passed' && passed) return 'bg-success/15 text-success';
    if (status === 'halted' || !passed) return 'bg-destructive/15 text-destructive';
    if (status === 'injecting' || status === 'verifying') return 'bg-warning/15 text-warning';
    return 'bg-info/15 text-info';
  }

  function entitlementBadgeClass(pct: number): string {
    if (pct >= 100) return 'bg-destructive/15 text-destructive';
    if (pct >= 80) return 'bg-warning/15 text-warning';
    return 'bg-success/15 text-success';
  }

  const title = $derived(typeof props['title'] === 'string' ? props['title'] : '');
</script>

{#if widgetType === 'slo-burn-rate-card'}
  {@const hasParam = typeof props['param'] === 'string' && props['param'].length > 0}
  {@const actionLabel = typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasAction = typeof props['actionParam'] === 'string' && props['actionParam'].length > 0 && actionLabel.length > 0}
  {@const rawObjectives = Array.isArray(props['objectives'])
    ? props['objectives'].filter(
        (
          o,
        ): o is {
          id: string;
          service: string;
          sloName: string;
          targetPercent: number;
          currentPercent: number;
          budgetRemainingPercent: number;
          fastBurn1h: number;
          slowBurn6h: number;
          windowDays: number;
          alertState: 'healthy' | 'warning' | 'page-critical' | 'exhausted';
        } =>
          Boolean(
            o &&
              typeof o === 'object' &&
              typeof (o as Record<string, unknown>)['id'] === 'string',
          ),
      )
    : []}
  {@const summary = computeSloBurnRateSummary(rawObjectives)}
  {@const visibleObjectives =
    sloFilter === 'all'
      ? rawObjectives
      : sloFilter === 'healthy'
        ? rawObjectives.filter((o) => o.alertState === 'healthy')
        : rawObjectives.filter((o) => o.alertState !== 'healthy')}
  <section
    class="flex w-full min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4 text-foreground"
    data-surface-widget="slo-burn-rate-card"
    data-widget-id={widgetId}
    data-testid="surface-slo-burn-rate-card"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-1.5 font-mono text-[11px] tabular-nums">
        <h4 class="m-0 font-sans text-sm font-semibold text-foreground">{title}</h4>
        <span class="rounded-[2px] {summary.minBudgetRemainingPercent <= 20 ? 'bg-destructive/15 text-destructive' : 'bg-success/15 text-success'} px-1.5 py-0.5 font-semibold">
          min budget {summary.minBudgetRemainingPercent}%
        </span>
        <span class="rounded-[2px] {summary.maxFastBurn1h >= 14.4 ? 'bg-destructive/15 text-destructive' : 'bg-info/15 text-info'} px-1.5 py-0.5 font-semibold">
          peak 1h {summary.maxFastBurn1h}x
        </span>
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        <div class="flex flex-wrap items-center gap-1" role="tablist" aria-label="SLO burn state filter">
          {#each ['all', 'healthy', 'burning'] as fKey (fKey)}
            <button
              type="button"
              role="tab"
              aria-selected={sloFilter === fKey}
              data-testid="surface-slo-filter-{widgetId}-{fKey}"
              class="cursor-pointer rounded-[2px] border-0 px-2 py-0.5 font-mono text-[10px] font-medium uppercase transition-colors {sloFilter === fKey ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground'}"
              onclick={() => {
                sloFilter = fKey as 'all' | 'healthy' | 'burning';
              }}
            >
              {fKey}
            </button>
          {/each}
        </div>
        {#if hasAction}
          <button
            type="button"
            data-testid="surface-slo-action-{widgetId}"
            class="inline-flex h-6 cursor-pointer items-center rounded-[2px] border-0 bg-primary px-2.5 font-sans text-[11px] font-medium text-primary-foreground transition-opacity hover:opacity-90"
            onclick={() => emitParam(props['actionParam'], 'enforce_release_freeze')}
          >
            {actionLabel}
          </button>
        {/if}
      </div>
    </div>

    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visibleObjectives as obj (obj.id)}
        {@const isSelected = selectedSloId === obj.id}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="surface-slo-row-{widgetId}-{obj.id}"
            class="flex w-full flex-wrap items-center justify-between gap-2 rounded-[4px] border px-2.5 py-2 text-start text-xs transition-colors {isSelected ? 'border-primary bg-primary/6' : 'border-border bg-background'} {hasParam ? 'cursor-pointer hover:border-primary/60' : 'cursor-default'}"
            onclick={() => {
              if (!hasParam) return;
              selectedSloId = obj.id;
              emitParam(props['param'], obj.id);
            }}
          >
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="font-mono font-semibold text-foreground">{obj.service}</span>
              <span class="text-muted-foreground">· {obj.sloName}</span>
              <span class="rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">{obj.windowDays}d</span>
            </div>
            <div class="flex flex-wrap items-center gap-2 font-mono text-[11px] tabular-nums">
              <span class={obj.currentPercent < obj.targetPercent ? 'font-semibold text-destructive' : 'text-muted-foreground'}>
                {obj.currentPercent}% / {obj.targetPercent}%
              </span>
              <span class={obj.budgetRemainingPercent <= 20 ? 'font-semibold text-destructive' : 'text-success'}>
                budget {obj.budgetRemainingPercent}%
              </span>
              <span class="text-muted-foreground">1h {obj.fastBurn1h}x · 6h {obj.slowBurn6h}x</span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {sloBadgeClass(obj.alertState)}">
                {obj.alertState}
              </span>
            </div>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'sbom-vulnerability-table'}
  {@const hasParam = typeof props['param'] === 'string' && props['param'].length > 0}
  {@const rawPackages = Array.isArray(props['packages'])
    ? props['packages'].filter(
        (
          pkg,
        ): pkg is {
          id: string;
          packageName: string;
          version: string;
          ecosystem: 'npm' | 'cargo' | 'pypi' | 'golang' | 'maven' | 'oci';
          cveId: string;
          cvssScore: number;
          epssPercent: number;
          vexStatus: 'affected' | 'not-affected' | 'fixed' | 'under-investigation';
          fixVersion?: string;
          licenseSpdx: string;
        } =>
          Boolean(
            pkg &&
              typeof pkg === 'object' &&
              typeof (pkg as Record<string, unknown>)['id'] === 'string',
          ),
      )
    : []}
  {@const summary = computeSbomVulnerabilitySummary(rawPackages)}
  {@const visiblePackages =
    sbomFilter === 'all'
      ? rawPackages
      : sbomFilter === 'critical'
        ? rawPackages.filter((p) => p.cvssScore >= 9.0 && p.vexStatus !== 'fixed' && p.vexStatus !== 'not-affected')
        : rawPackages.filter((p) => p.vexStatus !== 'fixed' && p.vexStatus !== 'not-affected')}
  <section
    class="flex w-full min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4 text-foreground"
    data-surface-widget="sbom-vulnerability-table"
    data-widget-id={widgetId}
    data-testid="surface-sbom-vulnerability-table"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-1.5 font-mono text-[11px] tabular-nums">
        <h4 class="m-0 font-sans text-sm font-semibold text-foreground">{title}</h4>
        <span class="rounded-[2px] {summary.criticalAffectedCount > 0 ? 'bg-destructive/15 text-destructive' : 'bg-success/15 text-success'} px-1.5 py-0.5 font-semibold">
          {summary.criticalAffectedCount} critical affected
        </span>
        <span class="rounded-[2px] bg-muted px-1.5 py-0.5 text-muted-foreground">
          peak EPSS {summary.maxEpssPercent}%
        </span>
      </div>
      <div class="flex flex-wrap items-center gap-1" role="tablist" aria-label="SBOM vulnerability filter">
        {#each ['all', 'actionable', 'critical'] as fKey (fKey)}
          <button
            type="button"
            role="tab"
            aria-selected={sbomFilter === fKey}
            data-testid="surface-sbom-filter-{widgetId}-{fKey}"
            class="cursor-pointer rounded-[2px] border-0 px-2 py-0.5 font-mono text-[10px] font-medium uppercase transition-colors {sbomFilter === fKey ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground'}"
            onclick={() => {
              sbomFilter = fKey as 'all' | 'actionable' | 'critical';
            }}
          >
            {fKey}
          </button>
        {/each}
      </div>
    </div>

    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visiblePackages as pkg (pkg.id)}
        {@const isSelected = selectedSbomId === pkg.id}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="surface-sbom-row-{widgetId}-{pkg.id}"
            class="flex w-full flex-wrap items-center justify-between gap-2 rounded-[4px] border px-2.5 py-2 text-start text-xs transition-colors {isSelected ? 'border-primary bg-primary/6' : 'border-border bg-background'} {hasParam ? 'cursor-pointer hover:border-primary/60' : 'cursor-default'}"
            onclick={() => {
              if (!hasParam) return;
              selectedSbomId = pkg.id;
              emitParam(props['param'], pkg.id);
            }}
          >
            <div class="flex flex-wrap items-center gap-1.5">
              <code class="rounded-[2px] bg-info/15 px-1.5 py-0.5 font-mono text-[10px] text-info">{pkg.ecosystem}</code>
              <span class="font-mono font-semibold text-foreground">{pkg.packageName}@{pkg.version}</span>
              <span class="font-mono text-[11px] font-semibold text-destructive">{pkg.cveId}</span>
              <span class="rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">{pkg.licenseSpdx}</span>
            </div>
            <div class="flex flex-wrap items-center gap-2 font-mono text-[11px] tabular-nums">
              <span class={pkg.cvssScore >= 9 ? 'font-semibold text-destructive' : 'text-muted-foreground'}>
                CVSS {pkg.cvssScore}
              </span>
              <span class={pkg.epssPercent >= 10 ? 'font-semibold text-warning' : 'text-muted-foreground'}>
                EPSS {pkg.epssPercent}%
              </span>
              {#if pkg.fixVersion}
                <span class="text-success">fix {pkg.fixVersion}</span>
              {/if}
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {vexBadgeClass(pkg.vexStatus, pkg.cvssScore)}">
                {pkg.vexStatus}
              </span>
            </div>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'chaos-experiment-card'}
  {@const actionLabel = typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasAction = typeof props['actionParam'] === 'string' && props['actionParam'].length > 0 && actionLabel.length > 0}
  {@const rawExperiments = Array.isArray(props['experiments'])
    ? props['experiments'].filter(
        (
          e,
        ): e is {
          id: string;
          title: string;
          targetService: string;
          faultType: 'network-latency' | 'pod-kill' | 'az-blackhole' | 'cpu-stress' | 'dns-failover' | 'db-failover';
          blastRadiusPercent: number;
          steadyStatePassed: boolean;
          recoverySeconds: number;
          mttrTargetSeconds: number;
          autoAborted: boolean;
          status: 'scheduled' | 'injecting' | 'verifying' | 'passed' | 'halted';
        } =>
          Boolean(
            e &&
              typeof e === 'object' &&
              typeof (e as Record<string, unknown>)['id'] === 'string',
          ),
      )
    : []}
  {@const summary = computeChaosExperimentSummary(rawExperiments)}
  <section
    class="flex w-full min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4 text-foreground"
    data-surface-widget="chaos-experiment-card"
    data-widget-id={widgetId}
    data-testid="surface-chaos-experiment-card"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-1.5 font-mono text-[11px] tabular-nums">
        <h4 class="m-0 font-sans text-sm font-semibold text-foreground">{title}</h4>
        <span class="rounded-[2px] bg-success/15 px-1.5 py-0.5 font-semibold text-success">
          passed {summary.passedCount}/{summary.totalExperiments}
        </span>
        <span class="rounded-[2px] bg-muted px-1.5 py-0.5 text-muted-foreground">
          avg MTTR {summary.avgRecoverySeconds}s
        </span>
        {#if summary.haltedOrAbortedCount > 0}
          <span class="rounded-[2px] bg-destructive/15 px-1.5 py-0.5 font-semibold text-destructive">
            {summary.haltedOrAbortedCount} halted
          </span>
        {/if}
      </div>
      {#if hasAction}
        <button
          type="button"
          data-testid="surface-chaos-action-{widgetId}"
          class="inline-flex h-6 cursor-pointer items-center rounded-[2px] border-0 bg-destructive px-2.5 font-sans text-[11px] font-medium text-destructive-foreground transition-opacity hover:opacity-90"
          onclick={() => emitParam(props['actionParam'], 'halt_active_chaos')}
        >
          {actionLabel}
        </button>
      {/if}
    </div>

    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each rawExperiments as exp (exp.id)}
        <li
          data-testid="surface-chaos-row-{widgetId}-{exp.id}"
          class="flex flex-wrap items-center justify-between gap-2 rounded-[4px] border border-border bg-background px-2.5 py-2 text-xs"
        >
          <div class="flex flex-wrap items-center gap-1.5">
            <span class="font-semibold text-foreground">{exp.title}</span>
            <code class="rounded-[2px] bg-info/15 px-1.5 py-0.5 font-mono text-[10px] text-info">{exp.faultType}</code>
            <span class="rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">{exp.targetService}</span>
          </div>
          <div class="flex flex-wrap items-center gap-2 font-mono text-[11px] tabular-nums">
            <span class="text-muted-foreground">blast {exp.blastRadiusPercent}%</span>
            <span class={exp.recoverySeconds > exp.mttrTargetSeconds ? 'font-semibold text-destructive' : 'text-success'}>
              MTTR {exp.recoverySeconds}s / {exp.mttrTargetSeconds}s
            </span>
            {#if exp.autoAborted}
              <span class="font-semibold text-destructive">AUTO-ABORT</span>
            {/if}
            <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {chaosBadgeClass(exp.status, exp.steadyStatePassed)}">
              {exp.status}
            </span>
          </div>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'quota-entitlement-table'}
  {@const hasParam = typeof props['param'] === 'string' && props['param'].length > 0}
  {@const rawEntitlements = Array.isArray(props['entitlements'])
    ? props['entitlements'].filter(
        (
          ent,
        ): ent is {
          id: string;
          featureKey: string;
          featureLabel: string;
          planTier: 'free' | 'pro' | 'enterprise' | 'dedicated';
          usedUnits: number;
          limitUnits: number;
          unit: string;
          enforcement: 'hard-block' | 'soft-overage' | 'throttle' | 'audit-only';
          resetCadence: 'hourly' | 'daily' | 'monthly' | 'annual';
        } =>
          Boolean(
            ent &&
              typeof ent === 'object' &&
              typeof (ent as Record<string, unknown>)['id'] === 'string',
          ),
      )
    : []}
  {@const summary = computeQuotaEntitlementSummary(rawEntitlements)}
  {@const visibleEntitlements =
    entFilter === 'all'
      ? rawEntitlements
      : entFilter === 'exceeded'
        ? rawEntitlements.filter((e) => e.limitUnits > 0 && (e.usedUnits / e.limitUnits) * 100 >= 100)
        : rawEntitlements.filter((e) => e.limitUnits > 0 && (e.usedUnits / e.limitUnits) * 100 >= 80)}
  <section
    class="flex w-full min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4 text-foreground"
    data-surface-widget="quota-entitlement-table"
    data-widget-id={widgetId}
    data-testid="surface-quota-entitlement-table"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-1.5 font-mono text-[11px] tabular-nums">
        <h4 class="m-0 font-sans text-sm font-semibold text-foreground">{title}</h4>
        <span class="rounded-[2px] {summary.overLimitCount > 0 ? 'bg-destructive/15 text-destructive' : 'bg-success/15 text-success'} px-1.5 py-0.5 font-semibold">
          peak {summary.maxUtilizationPercent}%
        </span>
        {#if summary.overLimitCount > 0}
          <span class="rounded-[2px] bg-destructive/15 px-1.5 py-0.5 font-semibold text-destructive">
            {summary.overLimitCount} over limit
          </span>
        {/if}
      </div>
      <div class="flex flex-wrap items-center gap-1" role="tablist" aria-label="Quota entitlement filter">
        {#each ['all', 'warning', 'exceeded'] as fKey (fKey)}
          <button
            type="button"
            role="tab"
            aria-selected={entFilter === fKey}
            data-testid="surface-entitlement-filter-{widgetId}-{fKey}"
            class="cursor-pointer rounded-[2px] border-0 px-2 py-0.5 font-mono text-[10px] font-medium uppercase transition-colors {entFilter === fKey ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground'}"
            onclick={() => {
              entFilter = fKey as 'all' | 'warning' | 'exceeded';
            }}
          >
            {fKey}
          </button>
        {/each}
      </div>
    </div>

    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visibleEntitlements as ent (ent.id)}
        {@const isSelected = selectedEntId === ent.id}
        {@const utilPct = ent.limitUnits > 0 ? Number(((ent.usedUnits / ent.limitUnits) * 100).toFixed(1)) : 0}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="surface-entitlement-row-{widgetId}-{ent.id}"
            class="flex w-full flex-wrap items-center justify-between gap-2 rounded-[4px] border px-2.5 py-2 text-start text-xs transition-colors {isSelected ? 'border-primary bg-primary/6' : 'border-border bg-background'} {hasParam ? 'cursor-pointer hover:border-primary/60' : 'cursor-default'}"
            onclick={() => {
              if (!hasParam) return;
              selectedEntId = ent.id;
              emitParam(props['param'], ent.id);
            }}
          >
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="font-semibold text-foreground">{ent.featureLabel}</span>
              <code class="rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">{ent.featureKey}</code>
              <span class="rounded-[2px] bg-info/15 px-1.5 py-0.5 font-mono text-[10px] uppercase text-info">{ent.planTier}</span>
            </div>
            <div class="flex flex-wrap items-center gap-2 font-mono text-[11px] tabular-nums">
              <span class="text-muted-foreground">
                {ent.usedUnits}/{ent.limitUnits} {ent.unit} ({ent.resetCadence})
              </span>
              <span class="rounded-[2px] bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">{ent.enforcement}</span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold {entitlementBadgeClass(utilPct)}">
                {utilPct}%
              </span>
            </div>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{/if}
