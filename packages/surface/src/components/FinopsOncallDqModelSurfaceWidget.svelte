<script lang="ts">
  import type { SurfaceWidgetRendererProps } from '../render-catalog.js';
  import {
    computeCostAllocationSummary,
    computeDataQualitySummary,
    computeModelRegistrySummary,
    computeOnCallScheduleSummary,
  } from '../finops-oncall-dq-model-definitions.js';

  let {
    widgetId = '',
    widgetType = '',
    props,
    onSubmitValues,
  }: SurfaceWidgetRendererProps = $props();

  let selectedUnitId = $state('');
  let costFilter = $state<'all' | 'over-budget' | 'untagged'>('all');
  let selectedRotId = $state('');
  let rotFilter = $state<'all' | 'incidents' | 'gaps'>('all');
  let selectedDqId = $state('');
  let dqFilter = $state<'all' | 'breached' | 'blocking'>('all');
  let selectedModelId = $state('');
  let modelFilter = $state<'all' | 'live' | 'challenger'>('all');

  function normalizeParamKey(raw: unknown): string {
    if (typeof raw !== 'string') return '';
    return raw.trim().replace(/^\$/u, '');
  }

  function emitParam(paramRaw: unknown, nextVal: string | number | boolean | null): void {
    const key = normalizeParamKey(paramRaw);
    if (!key) return;
    onSubmitValues?.({ [key]: nextVal });
  }

  function coverageBadgeClass(st: string): string {
    if (st === 'covered') return 'bg-success/15 text-success';
    if (st === 'handoff-due') return 'bg-warning/15 text-warning';
    return 'bg-destructive/15 text-destructive';
  }

  function modelStageClass(stage: string): string {
    if (stage === 'champion') return 'bg-success/15 text-success';
    if (stage === 'challenger-canary') return 'bg-primary/15 text-primary';
    if (stage === 'shadow-eval') return 'bg-info/15 text-info';
    return 'bg-muted text-muted-foreground';
  }

  const title = $derived(typeof props['title'] === 'string' ? props['title'] : '');
</script>

{#if widgetType === 'cost-allocation-matrix'}
  {@const currency = typeof props['currency'] === 'string' && props['currency'] ? props['currency'] : '$'}
  {@const hasParam = typeof props['param'] === 'string' && props['param'].length > 0}
  {@const actionLabel = typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasAction = typeof props['actionParam'] === 'string' && props['actionParam'].length > 0 && actionLabel.length > 0}
  {@const rawUnits = Array.isArray(props['allocations'])
    ? props['allocations'].filter(
        (
          u,
        ): u is {
          id: string;
          businessUnit: string;
          environment: 'production' | 'staging' | 'sandbox' | 'shared-infra';
          computeUsd: number;
          aiTokensUsd: number;
          storageUsd: number;
          budgetUsd: number;
          taggedCoveragePercent: number;
        } =>
          Boolean(
            u &&
              typeof u === 'object' &&
              typeof (u as Record<string, unknown>)['id'] === 'string',
          ),
      )
    : []}
  {@const summary = computeCostAllocationSummary(rawUnits)}
  {@const visibleUnits =
    costFilter === 'all'
      ? rawUnits
      : costFilter === 'over-budget'
        ? rawUnits.filter((u) => u.computeUsd + u.aiTokensUsd + u.storageUsd > u.budgetUsd)
        : rawUnits.filter((u) => u.taggedCoveragePercent < 90)}
  <section
    class="flex w-full min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4 text-foreground"
    data-surface-widget="cost-allocation-matrix"
    data-widget-id={widgetId}
    data-testid="surface-cost-allocation-matrix"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-1.5 font-mono text-[11px] tabular-nums">
        <h4 class="m-0 font-sans text-sm font-semibold text-foreground">{title}</h4>
        <span class="rounded-[2px] bg-info/15 px-1.5 py-0.5 font-semibold text-info">
          {currency}{summary.totalSpendUsd}/{currency}{summary.totalBudgetUsd}
        </span>
        <span class="rounded-[2px] bg-muted px-1.5 py-0.5 text-muted-foreground">
          AI share {summary.aiSpendSharePercent}%
        </span>
        {#if summary.overBudgetCount > 0}
          <span class="rounded-[2px] bg-destructive/15 px-1.5 py-0.5 font-semibold text-destructive">
            {summary.overBudgetCount} over-budget
          </span>
        {/if}
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        <div class="flex flex-wrap items-center gap-1" role="tablist" aria-label="Chargeback filter">
          {#each ['all', 'over-budget', 'untagged'] as fKey (fKey)}
            <button
              type="button"
              role="tab"
              aria-selected={costFilter === fKey}
              data-testid="surface-cost-filter-{widgetId}-{fKey}"
              class="cursor-pointer rounded-[2px] border-0 px-2 py-0.5 font-mono text-[10px] font-medium uppercase transition-colors {costFilter === fKey ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground'}"
              onclick={() => {
                costFilter = fKey as 'all' | 'over-budget' | 'untagged';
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
            onclick={() => emitParam(props['actionParam'], 'export_chargeback_ledger')}
          >
            {actionLabel}
          </button>
        {/if}
      </div>
    </div>

    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visibleUnits as unit (unit.id)}
        {@const unitTotal = Number((unit.computeUsd + unit.aiTokensUsd + unit.storageUsd).toFixed(2))}
        {@const overBudget = unitTotal > unit.budgetUsd}
        {@const isSelected = selectedUnitId === unit.id}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="surface-cost-row-{widgetId}-{unit.id}"
            class="flex w-full flex-wrap items-center justify-between gap-2 rounded-[4px] border px-2.5 py-2 text-start text-xs transition-colors {isSelected ? 'border-primary bg-primary/6' : 'border-border bg-background'} {hasParam ? 'cursor-pointer hover:border-primary/60' : 'cursor-default'}"
            onclick={() => {
              if (!hasParam) return;
              selectedUnitId = unit.id;
              emitParam(props['param'], unit.id);
            }}
          >
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="font-semibold text-foreground">{unit.businessUnit}</span>
              <span class="rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                {unit.environment}
              </span>
              <span class="font-mono text-[10px] {unit.taggedCoveragePercent < 90 ? 'text-warning' : 'text-muted-foreground'}">
                tags {unit.taggedCoveragePercent}%
              </span>
            </div>
            <div class="flex flex-wrap items-center gap-2 font-mono text-[11px] tabular-nums">
              <span class="text-muted-foreground">AI {currency}{unit.aiTokensUsd}</span>
              <span class={overBudget ? 'font-semibold text-destructive' : 'text-foreground'}>
                {currency}{unitTotal}/{currency}{unit.budgetUsd}
              </span>
            </div>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'incident-oncall-schedule-card'}
  {@const hasParam = typeof props['param'] === 'string' && props['param'].length > 0}
  {@const actionLabel = typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasAction = typeof props['actionParam'] === 'string' && props['actionParam'].length > 0 && actionLabel.length > 0}
  {@const rawRotations = Array.isArray(props['rotations'])
    ? props['rotations'].filter(
        (
          r,
        ): r is {
          id: string;
          rotationName: string;
          primaryResponder: string;
          secondaryResponder: string;
          escalationTier: 'L1-triage' | 'L2-service-owner' | 'L3-principal';
          handoffRemainingHours: number;
          activeIncidents: number;
          coverageState: 'covered' | 'handoff-due' | 'gap-alert';
        } =>
          Boolean(
            r &&
              typeof r === 'object' &&
              typeof (r as Record<string, unknown>)['id'] === 'string',
          ),
      )
    : []}
  {@const summary = computeOnCallScheduleSummary(rawRotations)}
  {@const visibleRotations =
    rotFilter === 'all'
      ? rawRotations
      : rotFilter === 'incidents'
        ? rawRotations.filter((r) => r.activeIncidents > 0)
        : rawRotations.filter((r) => r.coverageState !== 'covered')}
  <section
    class="flex w-full min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4 text-foreground"
    data-surface-widget="incident-oncall-schedule-card"
    data-widget-id={widgetId}
    data-testid="surface-incident-oncall-schedule-card"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-1.5 font-mono text-[11px] tabular-nums">
        <h4 class="m-0 font-sans text-sm font-semibold text-foreground">{title}</h4>
        <span class="rounded-[2px] {summary.gapAlertCount > 0 ? 'bg-destructive/15 text-destructive' : 'bg-success/15 text-success'} px-1.5 py-0.5 font-semibold">
          {summary.gapAlertCount > 0 ? `${summary.gapAlertCount} gap-alert` : '100% covered'}
        </span>
        <span class="rounded-[2px] bg-muted px-1.5 py-0.5 text-muted-foreground">
          active P1/P2 {summary.totalActiveIncidents}
        </span>
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        <div class="flex flex-wrap items-center gap-1" role="tablist" aria-label="On-call filter">
          {#each ['all', 'incidents', 'gaps'] as fKey (fKey)}
            <button
              type="button"
              role="tab"
              aria-selected={rotFilter === fKey}
              data-testid="surface-oncall-filter-{widgetId}-{fKey}"
              class="cursor-pointer rounded-[2px] border-0 px-2 py-0.5 font-mono text-[10px] font-medium uppercase transition-colors {rotFilter === fKey ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground'}"
              onclick={() => {
                rotFilter = fKey as 'all' | 'incidents' | 'gaps';
              }}
            >
              {fKey}
            </button>
          {/each}
        </div>
        {#if hasAction}
          <button
            type="button"
            data-testid="surface-oncall-action-{widgetId}"
            class="inline-flex h-6 cursor-pointer items-center rounded-[2px] border-0 bg-primary px-2.5 font-sans text-[11px] font-medium text-primary-foreground transition-opacity hover:opacity-90"
            onclick={() => emitParam(props['actionParam'], 'trigger_oncall_pager_drill')}
          >
            {actionLabel}
          </button>
        {/if}
      </div>
    </div>

    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visibleRotations as rot (rot.id)}
        {@const isSelected = selectedRotId === rot.id}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="surface-oncall-row-{widgetId}-{rot.id}"
            class="flex w-full flex-wrap items-center justify-between gap-2 rounded-[4px] border px-2.5 py-2 text-start text-xs transition-colors {isSelected ? 'border-primary bg-primary/6' : 'border-border bg-background'} {hasParam ? 'cursor-pointer hover:border-primary/60' : 'cursor-default'}"
            onclick={() => {
              if (!hasParam) return;
              selectedRotId = rot.id;
              emitParam(props['param'], rot.id);
            }}
          >
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="font-semibold text-foreground">{rot.rotationName}</span>
              <code class="rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-[10px] text-foreground">
                @{rot.primaryResponder} → @{rot.secondaryResponder}
              </code>
              <span class="rounded-[2px] bg-info/15 px-1.5 py-0.5 font-mono text-[10px] text-info">
                {rot.escalationTier}
              </span>
            </div>
            <div class="flex flex-wrap items-center gap-2 font-mono text-[11px] tabular-nums">
              <span class="text-muted-foreground">handoff {rot.handoffRemainingHours}h</span>
              {#if rot.activeIncidents > 0}
                <span class="font-semibold text-destructive">{rot.activeIncidents} active</span>
              {/if}
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {coverageBadgeClass(rot.coverageState)}">
                {rot.coverageState}
              </span>
            </div>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'data-quality-rule-table'}
  {@const hasParam = typeof props['param'] === 'string' && props['param'].length > 0}
  {@const rawRules = Array.isArray(props['rules'])
    ? props['rules'].filter(
        (
          r,
        ): r is {
          id: string;
          datasetName: string;
          ruleName: string;
          dimension: 'completeness' | 'uniqueness' | 'freshness' | 'referential-integrity' | 'distribution-drift';
          evaluatedRows: number;
          failedRows: number;
          thresholdPercent: number;
          severity: 'blocking' | 'warning' | 'audit-only';
        } =>
          Boolean(
            r &&
              typeof r === 'object' &&
              typeof (r as Record<string, unknown>)['id'] === 'string',
          ),
      )
    : []}
  {@const summary = computeDataQualitySummary(rawRules)}
  {@const visibleRules =
    dqFilter === 'all'
      ? rawRules
      : dqFilter === 'breached'
        ? rawRules.filter((r) => ((Math.max(1, r.evaluatedRows) - Math.min(Math.max(1, r.evaluatedRows), r.failedRows)) / Math.max(1, r.evaluatedRows)) * 100 < r.thresholdPercent)
        : rawRules.filter((r) => r.severity === 'blocking')}
  <section
    class="flex w-full min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4 text-foreground"
    data-surface-widget="data-quality-rule-table"
    data-widget-id={widgetId}
    data-testid="surface-data-quality-rule-table"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-1.5 font-mono text-[11px] tabular-nums">
        <h4 class="m-0 font-sans text-sm font-semibold text-foreground">{title}</h4>
        <span class="rounded-[2px] {summary.blockingBreachCount > 0 ? 'bg-destructive/15 text-destructive' : 'bg-success/15 text-success'} px-1.5 py-0.5 font-semibold">
          pass {summary.overallPassPercent}%
        </span>
        <span class="rounded-[2px] bg-muted px-1.5 py-0.5 text-muted-foreground">
          breached {summary.breachedRuleCount}/{summary.totalRules}
        </span>
      </div>
      <div class="flex flex-wrap items-center gap-1" role="tablist" aria-label="Data quality filter">
        {#each ['all', 'breached', 'blocking'] as fKey (fKey)}
          <button
            type="button"
            role="tab"
            aria-selected={dqFilter === fKey}
            data-testid="surface-dq-filter-{widgetId}-{fKey}"
            class="cursor-pointer rounded-[2px] border-0 px-2 py-0.5 font-mono text-[10px] font-medium uppercase transition-colors {dqFilter === fKey ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground'}"
            onclick={() => {
              dqFilter = fKey as 'all' | 'breached' | 'blocking';
            }}
          >
            {fKey}
          </button>
        {/each}
      </div>
    </div>

    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visibleRules as rule (rule.id)}
        {@const safeEval = Math.max(1, rule.evaluatedRows)}
        {@const passPct = Number((((safeEval - Math.min(safeEval, Math.max(0, rule.failedRows))) / safeEval) * 100).toFixed(2))}
        {@const breached = passPct < rule.thresholdPercent}
        {@const isSelected = selectedDqId === rule.id}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="surface-dq-row-{widgetId}-{rule.id}"
            class="flex w-full flex-wrap items-center justify-between gap-2 rounded-[4px] border px-2.5 py-2 text-start text-xs transition-colors {isSelected ? 'border-primary bg-primary/6' : 'border-border bg-background'} {hasParam ? 'cursor-pointer hover:border-primary/60' : 'cursor-default'}"
            onclick={() => {
              if (!hasParam) return;
              selectedDqId = rule.id;
              emitParam(props['param'], rule.id);
            }}
          >
            <div class="flex flex-wrap items-center gap-1.5">
              <code class="rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-[10px] font-semibold text-foreground">
                {rule.datasetName}
              </code>
              <span class="font-semibold text-foreground">{rule.ruleName}</span>
              <span class="rounded-[2px] bg-info/15 px-1.5 py-0.5 font-mono text-[10px] text-info">{rule.dimension}</span>
            </div>
            <div class="flex flex-wrap items-center gap-2 font-mono text-[11px] tabular-nums">
              <span class="text-muted-foreground">fail {rule.failedRows}/{rule.evaluatedRows}</span>
              <span class={breached ? 'font-semibold text-destructive' : 'text-success'}>
                {passPct}% (≥{rule.thresholdPercent}%)
              </span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {breached && rule.severity === 'blocking' ? 'bg-destructive/15 text-destructive' : 'bg-muted text-muted-foreground'}">
                {rule.severity}
              </span>
            </div>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{:else if widgetType === 'model-registry-card'}
  {@const hasParam = typeof props['param'] === 'string' && props['param'].length > 0}
  {@const actionLabel = typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasAction = typeof props['actionParam'] === 'string' && props['actionParam'].length > 0 && actionLabel.length > 0}
  {@const rawModels = Array.isArray(props['models'])
    ? props['models'].filter(
        (
          m,
        ): m is {
          id: string;
          modelName: string;
          versionTag: string;
          stage: 'champion' | 'challenger-canary' | 'shadow-eval' | 'deprecated';
          trafficWeightPercent: number;
          ttftP95Ms: number;
          evalPassPercent: number;
        } =>
          Boolean(
            m &&
              typeof m === 'object' &&
              typeof (m as Record<string, unknown>)['id'] === 'string',
          ),
      )
    : []}
  {@const summary = computeModelRegistrySummary(rawModels)}
  {@const visibleModels =
    modelFilter === 'all'
      ? rawModels
      : modelFilter === 'live'
        ? rawModels.filter((m) => m.trafficWeightPercent > 0)
        : rawModels.filter((m) => m.stage === 'challenger-canary' || m.stage === 'shadow-eval')}
  <section
    class="flex w-full min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4 text-foreground"
    data-surface-widget="model-registry-card"
    data-widget-id={widgetId}
    data-testid="surface-model-registry-card"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-1.5 font-mono text-[11px] tabular-nums">
        <h4 class="m-0 font-sans text-sm font-semibold text-foreground">{title}</h4>
        <span class="rounded-[2px] {summary.trafficBalanced ? 'bg-success/15 text-success' : 'bg-warning/15 text-warning'} px-1.5 py-0.5 font-semibold">
          split {summary.totalTrafficPercent}%
        </span>
        <span class="rounded-[2px] bg-muted px-1.5 py-0.5 text-muted-foreground">
          avg eval {summary.avgEvalPassPercent}%
        </span>
      </div>
      <div class="flex flex-wrap items-center gap-1.5">
        <div class="flex flex-wrap items-center gap-1" role="tablist" aria-label="Model stage filter">
          {#each ['all', 'live', 'challenger'] as fKey (fKey)}
            <button
              type="button"
              role="tab"
              aria-selected={modelFilter === fKey}
              data-testid="surface-model-filter-{widgetId}-{fKey}"
              class="cursor-pointer rounded-[2px] border-0 px-2 py-0.5 font-mono text-[10px] font-medium uppercase transition-colors {modelFilter === fKey ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground hover:text-foreground'}"
              onclick={() => {
                modelFilter = fKey as 'all' | 'live' | 'challenger';
              }}
            >
              {fKey}
            </button>
          {/each}
        </div>
        {#if hasAction}
          <button
            type="button"
            data-testid="surface-model-action-{widgetId}"
            class="inline-flex h-6 cursor-pointer items-center rounded-[2px] border-0 bg-primary px-2.5 font-sans text-[11px] font-medium text-primary-foreground transition-opacity hover:opacity-90"
            onclick={() => emitParam(props['actionParam'], 'promote_challenger_model')}
          >
            {actionLabel}
          </button>
        {/if}
      </div>
    </div>

    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each visibleModels as mdl (mdl.id)}
        {@const isSelected = selectedModelId === mdl.id}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="surface-model-row-{widgetId}-{mdl.id}"
            class="flex w-full flex-wrap items-center justify-between gap-2 rounded-[4px] border px-2.5 py-2 text-start text-xs transition-colors {isSelected ? 'border-primary bg-primary/6' : 'border-border bg-background'} {hasParam ? 'cursor-pointer hover:border-primary/60' : 'cursor-default'}"
            onclick={() => {
              if (!hasParam) return;
              selectedModelId = mdl.id;
              emitParam(props['param'], mdl.id);
            }}
          >
            <div class="flex flex-wrap items-center gap-1.5">
              <span class="font-mono font-semibold text-foreground">{mdl.modelName}</span>
              <code class="rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-[10px] text-foreground">{mdl.versionTag}</code>
            </div>
            <div class="flex flex-wrap items-center gap-2 font-mono text-[11px] tabular-nums">
              <span class="font-semibold text-foreground">{mdl.trafficWeightPercent}% traffic</span>
              <span class="text-muted-foreground">TTFT {mdl.ttftP95Ms}ms</span>
              <span class="text-success">eval {mdl.evalPassPercent}%</span>
              <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {modelStageClass(mdl.stage)}">
                {mdl.stage}
              </span>
            </div>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{/if}
