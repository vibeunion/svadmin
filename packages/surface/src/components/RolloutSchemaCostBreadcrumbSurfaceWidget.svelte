<script lang="ts">
  import type { SurfaceWidgetRendererProps } from '../render-catalog.js';
  import {
    computeCostBreakdownSummary,
    computeReleaseRolloutSummary,
    computeSchemaFieldSummary,
  } from '../rollout-schema-cost-breadcrumb-definitions.js';

  let {
    widgetId = '',
    widgetType = '',
    props,
    onSubmitValues,
  }: SurfaceWidgetRendererProps = $props();

  let selectedCrumbKey = $state<string | null>(null);
  let selectedSchemaField = $state('');
  let selectedWaveId = $state('');
  let selectedCostKey = $state('');

  function normalizeParamKey(raw: unknown): string {
    if (typeof raw !== 'string') return '';
    return raw.trim().replace(/^\$/u, '');
  }

  function emitParam(paramRaw: unknown, nextVal: string | number | boolean | null): void {
    const key = normalizeParamKey(paramRaw);
    if (!key) return;
    onSubmitValues?.({ [key]: nextVal });
  }

  function waveBadgeClass(status: string): string {
    if (status === 'completed') return 'bg-success/15 text-success';
    if (status === 'active') return 'bg-primary/15 text-primary';
    if (status === 'paused') return 'bg-warning/15 text-warning';
    if (status === 'rolled-back') return 'bg-destructive/15 text-destructive';
    return 'bg-muted text-muted-foreground';
  }

  function rolloutOverallClass(status: 'healthy' | 'paused' | 'degraded'): string {
    if (status === 'degraded') return 'bg-destructive/15 text-destructive';
    if (status === 'paused') return 'bg-warning/15 text-warning';
    return 'bg-success/15 text-success';
  }

  function costSegmentClass(tone: string): string {
    if (tone === 'info') return 'bg-info';
    if (tone === 'success') return 'bg-success';
    if (tone === 'warning') return 'bg-warning';
    if (tone === 'danger') return 'bg-destructive';
    return 'bg-primary';
  }

  const title = $derived(typeof props['title'] === 'string' ? props['title'] : '');
</script>

{#if widgetType === 'breadcrumb-bar'}
  {@const items = Array.isArray(props['items'])
    ? props['items'].filter(
        (
          it,
        ): it is {
          key: string;
          label: string;
          badge?: string;
          disabled?: boolean;
        } =>
          Boolean(
            it &&
              typeof it === 'object' &&
              typeof (it as Record<string, unknown>)['key'] === 'string',
          ),
      )
    : []}
  {@const sep = typeof props['separator'] === 'string' && props['separator'] ? props['separator'] : '/'}
  {@const fallbackActive = typeof props['activeKey'] === 'string' ? props['activeKey'] : (items.at(-1)?.key ?? '')}
  {@const activeKey = selectedCrumbKey ?? fallbackActive}
  <nav
    aria-label={title || 'Surface breadcrumb'}
    class="flex w-full min-w-0 flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-card px-3.5 py-2.5 text-foreground"
    data-surface-widget="breadcrumb-bar"
    data-widget-id={widgetId}
    data-testid="surface-breadcrumb-bar"
  >
    <ol class="m-0 flex min-w-0 list-none flex-wrap items-center gap-1.5 p-0 text-xs">
      {#if title}
        <li class="me-1 font-medium text-muted-foreground">{title}:</li>
      {/if}
      {#each items as item, idx (item.key)}
        {@const isCurrent = item.key === activeKey}
        {#if idx > 0}
          <li aria-hidden="true" class="select-none text-muted-foreground/70">{sep}</li>
        {/if}
        <li>
          <button
            type="button"
            disabled={item.disabled}
            aria-current={isCurrent ? 'page' : undefined}
            data-testid="surface-breadcrumb-item-{widgetId}-{item.key}"
            class="inline-flex cursor-pointer items-center gap-1 rounded-[2px] border-0 px-2 py-0.5 text-xs transition-colors {isCurrent ? 'bg-primary/12 font-semibold text-primary' : 'bg-transparent text-muted-foreground hover:bg-muted hover:text-foreground'} disabled:cursor-not-allowed disabled:opacity-50"
            onclick={() => {
              selectedCrumbKey = item.key;
              emitParam(props['param'], item.key);
            }}
          >
            <span>{item.label}</span>
            {#if item.badge}
              <span class="rounded-[2px] bg-muted px-1 py-px font-mono text-[10px] text-muted-foreground">{item.badge}</span>
            {/if}
          </button>
        </li>
      {/each}
    </ol>
  </nav>
{:else if widgetType === 'schema-field-table'}
  {@const rawFields = Array.isArray(props['fields'])
    ? props['fields'].filter(
        (
          f,
        ): f is {
          name: string;
          type: string;
          required?: boolean;
          nullable?: boolean;
          primaryKey?: boolean;
          deprecated?: boolean;
          defaultValue?: string;
          description?: string;
        } =>
          Boolean(
            f &&
              typeof f === 'object' &&
              typeof (f as Record<string, unknown>)['name'] === 'string',
          ),
      )
    : []}
  {@const summary = computeSchemaFieldSummary(rawFields)}
  {@const entityName = typeof props['entityName'] === 'string' ? props['entityName'] : ''}
  {@const format = typeof props['format'] === 'string' ? props['format'] : ''}
  {@const hasParam = typeof props['param'] === 'string' && props['param'].length > 0}
  <section
    class="flex w-full min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4 text-foreground"
    data-surface-widget="schema-field-table"
    data-widget-id={widgetId}
    data-testid="surface-schema-field-table"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-2">
        <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
        {#if entityName}
          <code class="rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-[11px] text-foreground">{entityName}</code>
        {/if}
        {#if format}
          <span class="rounded-[2px] bg-primary/12 px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase text-primary">{format}</span>
        {/if}
      </div>
      <div class="flex items-center gap-1.5 text-[11px] tabular-nums text-muted-foreground">
        <span>{summary.totalFields} fields</span>
        <span class="rounded-[2px] bg-muted px-1.5 py-0.5 font-medium text-foreground">{summary.requiredCount} req</span>
        {#if summary.deprecatedCount > 0}
          <span class="rounded-[2px] bg-warning/15 px-1.5 py-0.5 font-medium text-warning">{summary.deprecatedCount} deprecated</span>
        {/if}
      </div>
    </div>
    <div class="w-full overflow-x-auto rounded-[4px] border border-border">
      <table class="w-full border-collapse text-xs">
        <thead>
          <tr class="border-b border-border bg-muted/50 text-muted-foreground">
            <th class="px-2.5 py-2 text-start font-medium">Field</th>
            <th class="px-2.5 py-2 text-start font-medium">Type</th>
            <th class="px-2.5 py-2 text-start font-medium">Constraints</th>
            <th class="px-2.5 py-2 text-start font-medium">Description</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-border">
          {#each rawFields as fld (fld.name)}
            {@const isSelected = selectedSchemaField === fld.name}
            <tr class={isSelected ? 'bg-primary/6' : 'bg-background'}>
              <td class="px-2.5 py-2">
                <button
                  type="button"
                  disabled={!hasParam}
                  data-testid="surface-schema-field-{widgetId}-{fld.name}"
                  class="inline-flex items-center gap-1 border-0 bg-transparent p-0 font-mono text-xs font-medium text-foreground {fld.deprecated ? 'line-through opacity-75' : ''} {hasParam ? 'cursor-pointer hover:text-primary' : 'cursor-default'}"
                  onclick={() => {
                    if (!hasParam) return;
                    selectedSchemaField = fld.name;
                    emitParam(props['param'], fld.name);
                  }}
                >
                  {fld.name}
                </button>
              </td>
              <td class="px-2.5 py-2">
                <code class="rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-[11px] text-primary">{fld.type}</code>
              </td>
              <td class="px-2.5 py-2">
                <div class="flex flex-wrap items-center gap-1">
                  {#if fld.primaryKey}
                    <span class="rounded-[2px] bg-info/15 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-info">PK</span>
                  {/if}
                  {#if fld.required}
                    <span class="rounded-[2px] bg-destructive/15 px-1.5 py-0.5 text-[10px] font-medium text-destructive">required</span>
                  {/if}
                  {#if fld.nullable}
                    <span class="rounded-[2px] bg-muted px-1.5 py-0.5 text-[10px] text-muted-foreground">nullable</span>
                  {/if}
                  {#if fld.deprecated}
                    <span class="rounded-[2px] bg-warning/15 px-1.5 py-0.5 text-[10px] font-medium text-warning">deprecated</span>
                  {/if}
                  {#if fld.defaultValue !== undefined}
                    <code class="font-mono text-[10px] text-muted-foreground">={fld.defaultValue}</code>
                  {/if}
                </div>
              </td>
              <td class="px-2.5 py-2 text-muted-foreground">{fld.description ?? '—'}</td>
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  </section>
{:else if widgetType === 'release-rollout-card'}
  {@const rawWaves = Array.isArray(props['waves'])
    ? props['waves'].filter(
        (
          w,
        ): w is {
          id: string;
          label: string;
          weightPercent: number;
          status: 'completed' | 'active' | 'paused' | 'rolled-back' | 'pending';
          errorRatePercent?: number;
          p95LatencyMs?: number;
        } =>
          Boolean(
            w &&
              typeof w === 'object' &&
              typeof (w as Record<string, unknown>)['id'] === 'string',
          ),
      )
    : []}
  {@const maxErrorRatePercent = typeof props['maxErrorRatePercent'] === 'number' ? props['maxErrorRatePercent'] : undefined}
  {@const summary = computeReleaseRolloutSummary({ ...(maxErrorRatePercent !== undefined ? { maxErrorRatePercent } : {}), waves: rawWaves })}
  {@const version = typeof props['version'] === 'string' ? props['version'] : ''}
  {@const baseline = typeof props['baselineVersion'] === 'string' ? props['baselineVersion'] : ''}
  {@const strategy = typeof props['strategy'] === 'string' ? props['strategy'] : 'canary'}
  {@const actionLabel = typeof props['actionLabel'] === 'string' ? props['actionLabel'] : ''}
  {@const hasActionParam = typeof props['actionParam'] === 'string' && props['actionParam'].length > 0}
  {@const hasWaveParam = typeof props['param'] === 'string' && props['param'].length > 0}
  <section
    class="flex w-full min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4 text-foreground"
    data-surface-widget="release-rollout-card"
    data-widget-id={widgetId}
    data-testid="surface-release-rollout-card"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-2">
        <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
        <span class="rounded-[2px] bg-primary/12 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-primary">
          {version}{baseline ? ` vs ${baseline}` : ''}
        </span>
        <span class="rounded-[2px] bg-muted px-1.5 py-0.5 font-mono text-[10px] uppercase text-muted-foreground">{strategy}</span>
      </div>
      <div class="flex items-center gap-2">
        <span class="rounded-[2px] px-1.5 py-0.5 font-mono text-[11px] font-semibold tabular-nums {rolloutOverallClass(summary.overallStatus)}">
          {summary.activeTrafficPercent}% traffic · {summary.overallStatus}
        </span>
        {#if actionLabel && hasActionParam}
          <button
            type="button"
            data-testid="surface-rollout-action-{widgetId}"
            class="inline-flex h-6 cursor-pointer items-center rounded-[2px] border-0 bg-primary px-2.5 text-[11px] font-medium text-primary-foreground transition-opacity hover:opacity-90"
            onclick={() => emitParam(props['actionParam'], `${version}:${actionLabel}`)}
          >
            {actionLabel}
          </button>
        {/if}
      </div>
    </div>
    <div class="grid grid-cols-1 gap-2 sm:grid-cols-3">
      {#each rawWaves as wave (wave.id)}
        {@const isSelected = selectedWaveId === wave.id}
        <button
          type="button"
          disabled={!hasWaveParam}
          data-testid="surface-rollout-wave-{widgetId}-{wave.id}"
          class="flex flex-col gap-1.5 rounded-[4px] border p-2.5 text-start transition-colors {isSelected ? 'border-primary bg-primary/6' : 'border-border bg-background'} {hasWaveParam ? 'cursor-pointer hover:border-primary/60' : 'cursor-default'}"
          onclick={() => {
            if (!hasWaveParam) return;
            selectedWaveId = wave.id;
            emitParam(props['param'], wave.id);
          }}
        >
          <div class="flex items-center justify-between gap-1.5 text-xs">
            <span class="font-medium text-foreground">{wave.label}</span>
            <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-medium {waveBadgeClass(wave.status)}">{wave.status}</span>
          </div>
          <div class="h-1.5 w-full overflow-hidden rounded-full bg-muted">
            <div
              class="h-full rounded-full {wave.status === 'rolled-back' ? 'bg-destructive' : wave.status === 'completed' ? 'bg-success' : 'bg-primary'}"
              style:width={`${Math.max(0, Math.min(100, wave.weightPercent))}%`}
            ></div>
          </div>
          <div class="flex items-center justify-between font-mono text-[11px] tabular-nums text-muted-foreground">
            <span>Weight {wave.weightPercent}%</span>
            {#if typeof wave.errorRatePercent === 'number' || typeof wave.p95LatencyMs === 'number'}
              <span>
                {typeof wave.errorRatePercent === 'number' ? `err ${wave.errorRatePercent}%` : ''}
                {typeof wave.errorRatePercent === 'number' && typeof wave.p95LatencyMs === 'number' ? ' · ' : ''}
                {typeof wave.p95LatencyMs === 'number' ? `p95 ${wave.p95LatencyMs}ms` : ''}
              </span>
            {/if}
          </div>
        </button>
      {/each}
    </div>
  </section>
{:else if widgetType === 'cost-breakdown-card'}
  {@const rawItems = Array.isArray(props['items'])
    ? props['items'].filter(
        (
          it,
        ): it is {
          key: string;
          label: string;
          amount: number;
          deltaPercent?: number;
          tone?: 'primary' | 'info' | 'success' | 'warning' | 'danger';
        } =>
          Boolean(
            it &&
              typeof it === 'object' &&
              typeof (it as Record<string, unknown>)['key'] === 'string',
          ),
      )
    : []}
  {@const budgetCap = typeof props['budgetCap'] === 'number' ? props['budgetCap'] : undefined}
  {@const summary = computeCostBreakdownSummary({ ...(budgetCap !== undefined ? { budgetCap } : {}), items: rawItems })}
  {@const currency = typeof props['currency'] === 'string' ? props['currency'] : '$'}
  {@const periodLabel = typeof props['periodLabel'] === 'string' ? props['periodLabel'] : ''}
  {@const hasParam = typeof props['param'] === 'string' && props['param'].length > 0}
  <section
    class="flex w-full min-w-0 flex-col gap-3 rounded-lg border border-border bg-card p-4 text-foreground"
    data-surface-widget="cost-breakdown-card"
    data-widget-id={widgetId}
    data-testid="surface-cost-breakdown-card"
  >
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex items-center gap-2">
        <h4 class="m-0 text-sm font-semibold text-foreground">{title}</h4>
        {#if periodLabel}
          <span class="rounded-[2px] bg-muted px-1.5 py-0.5 text-[11px] text-muted-foreground">{periodLabel}</span>
        {/if}
      </div>
      <div class="flex items-center gap-2 font-mono text-xs tabular-nums">
        <strong class="text-sm text-foreground">{currency}{summary.totalAmount.toLocaleString('en-US')}</strong>
        {#if summary.budgetUtilizationPercent !== null}
          <span class="rounded-[2px] px-1.5 py-0.5 text-[11px] font-medium {summary.overBudget ? 'bg-destructive/15 text-destructive' : 'bg-success/15 text-success'}">
            {summary.budgetUtilizationPercent}% of cap
          </span>
        {/if}
      </div>
    </div>

    <div class="flex h-2.5 w-full overflow-hidden rounded-full bg-muted" aria-hidden="true">
      {#each summary.shares as seg (seg.key)}
        {#if seg.sharePercent > 0}
          <div
            class="h-full {costSegmentClass(seg.tone)}"
            style:width={`${seg.sharePercent}%`}
          ></div>
        {/if}
      {/each}
    </div>

    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each summary.shares as row (row.key)}
        {@const isSelected = selectedCostKey === row.key}
        <li>
          <button
            type="button"
            disabled={!hasParam}
            data-testid="surface-cost-item-{widgetId}-{row.key}"
            class="flex w-full items-center justify-between gap-2 rounded-[4px] border px-3 py-1.5 text-start text-xs transition-colors {isSelected ? 'border-primary bg-primary/6' : 'border-border/70 bg-background'} {hasParam ? 'cursor-pointer hover:border-primary/60' : 'cursor-default'}"
            onclick={() => {
              if (!hasParam) return;
              selectedCostKey = row.key;
              emitParam(props['param'], row.key);
            }}
          >
            <div class="flex min-w-0 items-center gap-2">
              <span class="size-2.5 shrink-0 rounded-full {costSegmentClass(row.tone)}" aria-hidden="true"></span>
              <span class="truncate font-medium text-foreground">{row.label}</span>
            </div>
            <div class="flex shrink-0 items-center gap-2 font-mono tabular-nums">
              <span class="font-semibold text-foreground">{currency}{row.amount.toLocaleString('en-US')}</span>
              <span class="text-muted-foreground">({row.sharePercent}%)</span>
              {#if row.deltaPercent !== undefined}
                <span class={row.deltaPercent > 0 ? 'text-warning' : 'text-success'}>
                  {row.deltaPercent > 0 ? `+${row.deltaPercent}%` : `${row.deltaPercent}%`}
                </span>
              {/if}
            </div>
          </button>
        </li>
      {/each}
    </ul>
  </section>
{/if}
