<script lang="ts">
  import { untrack } from 'svelte';
  import type { SurfaceWidgetRendererProps } from '../catalog.js';
  import {
    computeAnomalyDeviation,
    computeCohortHeatmapCells,
    computeDependencyImpactSummary,
    type AnomalyAlertCardWidgetProps,
    type CohortHeatmapCardWidgetProps,
    type DependencyGraphCardWidgetProps,
    type FilterChipBarWidgetProps,
  } from '../ops-cohort-topology-definitions.js';

  let { widgetId, widgetType, props, onSelectRecord, onSubmitValues }: SurfaceWidgetRendererProps =
    $props();

  let activeChips = $state<FilterChipBarWidgetProps['chips']>(
    untrack(() => {
      if (widgetType !== 'filter-chip-bar') return [];
      const p = props as unknown as FilterChipBarWidgetProps;
      return Array.isArray(p.chips) ? [...p.chips] : [];
    }),
  );
  let selectedCellKey = $state<string>('');
  let selectedNodeId = $state<string>('');

  function cleanParamName(raw: string | undefined): string {
    return typeof raw === 'string' ? raw.trim().replace(/^\$/u, '') : '';
  }

  function serializeChips(chips: FilterChipBarWidgetProps['chips'], fallback = ''): string {
    if (chips.length === 0) return fallback;
    return chips.map((c) => `${c.key}=${c.value}`).join(',');
  }

  function dismissChip(bar: FilterChipBarWidgetProps, key: string): void {
    const next = activeChips.filter((c) => c.key !== key);
    activeChips = next;
    const clean = cleanParamName(bar.param);
    const serialized = serializeChips(next, bar.clearValue ?? '');
    if (clean) {
      onSubmitValues?.({ [clean]: serialized });
    }
    onSelectRecord?.({ removedKey: key, remainingCount: next.length, serialized });
  }

  function clearAllChips(bar: FilterChipBarWidgetProps): void {
    activeChips = [];
    const clean = cleanParamName(bar.param);
    const fallback = bar.clearValue ?? '';
    if (clean) {
      onSubmitValues?.({ [clean]: fallback });
    }
    onSelectRecord?.({ cleared: true, serialized: fallback });
  }

  function cohortTierClass(tier: 0 | 1 | 2 | 3 | 4): string {
    switch (tier) {
      case 4:
        return 'bg-primary/80 text-primary-foreground font-semibold';
      case 3:
        return 'bg-primary/50 text-foreground font-semibold';
      case 2:
        return 'bg-primary/30 text-foreground font-medium';
      case 1:
        return 'bg-primary/15 text-foreground';
      default:
        return 'bg-[var(--svadmin-fill-2,var(--muted))] text-muted-foreground';
    }
  }

  function selectCohortCell(
    hm: CohortHeatmapCardWidgetProps,
    rowId: string,
    colLabel: string,
    value: number,
  ): void {
    const cellToken = `${rowId}:${colLabel}`;
    selectedCellKey = cellToken;
    const clean = cleanParamName(hm.param);
    if (clean) {
      onSubmitValues?.({ [clean]: cellToken });
    }
    onSelectRecord?.({ rowId, column: colLabel, value, token: cellToken });
  }

  function nodeStatusClass(status: 'healthy' | 'degraded' | 'down'): string {
    if (status === 'down') return 'bg-destructive/15 text-destructive border-destructive/40';
    if (status === 'degraded') return 'bg-warning/15 text-warning border-warning/40';
    return 'bg-success/15 text-success border-border';
  }

  function selectDependencyNode(
    dg: DependencyGraphCardWidgetProps,
    node: DependencyGraphCardWidgetProps['nodes'][number],
  ): void {
    selectedNodeId = node.id;
    const clean = cleanParamName(dg.param);
    if (clean) {
      onSubmitValues?.({ [clean]: node.id });
    }
    onSelectRecord?.({
      id: node.id,
      label: node.label,
      tier: node.tier,
      status: node.status,
    });
  }

  function triggerAnomalyAction(an: AnomalyAlertCardWidgetProps): void {
    const clean = cleanParamName(an.actionParam);
    const nextVal = an.actionValue ?? an.metric;
    if (clean) {
      onSubmitValues?.({ [clean]: nextVal });
    }
    onSelectRecord?.({ title: an.title, metric: an.metric, value: nextVal });
  }
</script>

{#if widgetType === 'filter-chip-bar'}
  {@const bar = props as unknown as FilterChipBarWidgetProps}
  <section
    class="flex flex-wrap items-center justify-between gap-2 rounded-[4px] border border-border bg-card px-3.5 py-2.5 text-foreground"
    data-surface-widget="filter-chip-bar"
    data-widget-id={widgetId}
    data-testid="surface-filter-chip-bar-{widgetId}"
  >
    <div class="flex flex-wrap items-center gap-1.5">
      <span class="text-xs font-semibold text-muted-foreground">{bar.label}</span>
      {#if activeChips.length === 0}
        <span
          class="text-xs text-muted-foreground"
          data-testid="surface-filter-chip-empty-{widgetId}"
        >
          None
        </span>
      {:else}
        {#each activeChips as chip (chip.key)}
          <span
            class="inline-flex h-6 items-center gap-1 rounded-[2px] bg-primary/12 px-2 text-xs font-medium text-primary"
            data-testid="surface-filter-chip-{widgetId}-{chip.key}"
          >
            <span>{chip.label}</span>
            <button
              type="button"
              aria-label="Remove {chip.label}"
              data-testid="surface-filter-chip-remove-{widgetId}-{chip.key}"
              class="inline-flex size-4 cursor-pointer items-center justify-center rounded-[2px] border-0 bg-transparent text-primary/80 transition-colors hover:bg-primary/20 hover:text-primary"
              onclick={() => dismissChip(bar, chip.key)}
            >
              ×
            </button>
          </span>
        {/each}
      {/if}
    </div>

    {#if bar.allowClearAll !== false && activeChips.length > 0}
      <button
        type="button"
        data-testid="surface-filter-chip-clear-{widgetId}"
        class="cursor-pointer rounded-[2px] border-0 bg-transparent px-2 py-0.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-[var(--svadmin-fill-2,var(--muted))] hover:text-foreground"
        onclick={() => clearAllChips(bar)}
      >
        {bar.clearLabel ?? 'Clear all'}
      </button>
    {/if}
  </section>

{:else if widgetType === 'cohort-heatmap-card'}
  {@const hm = props as unknown as CohortHeatmapCardWidgetProps}
  {@const computed = computeCohortHeatmapCells(hm)}
  <section
    class="flex flex-col gap-3 rounded-[4px] border border-border bg-card p-4 text-foreground"
    data-surface-widget="cohort-heatmap-card"
    data-widget-id={widgetId}
    data-testid="surface-cohort-heatmap-{widgetId}"
  >
    <header class="flex flex-wrap items-start justify-between gap-2">
      <div class="space-y-0.5">
        <h3 class="m-0 text-sm font-semibold text-foreground">{hm.title}</h3>
        {#if hm.subtitle}
          <p class="m-0 text-xs text-muted-foreground">{hm.subtitle}</p>
        {/if}
      </div>
      <span class="rounded-[2px] bg-[var(--svadmin-fill-2,var(--muted))] px-2 py-0.5 font-mono text-[11px] tabular-nums text-muted-foreground">
        avg {computed.meanVal}{hm.unit ?? ''} · max {computed.maxVal}{hm.unit ?? ''}
      </span>
    </header>

    <div class="overflow-x-auto">
      <table class="w-full border-collapse text-xs">
        <thead>
          <tr>
            <th class="px-2 py-1 text-start font-medium text-muted-foreground">Cohort</th>
            {#each hm.columns as col (col)}
              <th class="px-2 py-1 text-center font-mono font-medium text-muted-foreground">{col}</th>
            {/each}
          </tr>
        </thead>
        <tbody>
          {#each computed.rows as row (row.id)}
            <tr>
              <td class="whitespace-nowrap px-2 py-1 font-medium text-foreground">{row.label}</td>
              {#each row.cells as cell (`${row.id}:${cell.colLabel}`)}
                {@const cellKey = `${row.id}:${cell.colLabel}`}
                <td class="p-0.5">
                  <button
                    type="button"
                    data-testid="surface-cohort-cell-{widgetId}-{row.id}-{cell.colLabel}"
                    class="flex h-7 w-full min-w-12 cursor-pointer items-center justify-center rounded-[2px] border font-mono text-[11px] tabular-nums transition-opacity hover:opacity-90 {cohortTierClass(cell.intensityTier)} {selectedCellKey === cellKey
                      ? 'border-ring ring-1 ring-ring'
                      : 'border-transparent'}"
                    onclick={() => selectCohortCell(hm, row.id, cell.colLabel, cell.value)}
                  >
                    {cell.value}{hm.unit ?? ''}
                  </button>
                </td>
              {/each}
            </tr>
          {/each}
        </tbody>
      </table>
    </div>
  </section>

{:else if widgetType === 'dependency-graph-card'}
  {@const dg = props as unknown as DependencyGraphCardWidgetProps}
  {@const impact = computeDependencyImpactSummary(dg.nodes)}
  {@const tiers = ['upstream', 'target', 'downstream'] as const}
  <section
    class="flex flex-col gap-3 rounded-[4px] border border-border bg-card p-4 text-foreground"
    data-surface-widget="dependency-graph-card"
    data-widget-id={widgetId}
    data-health={impact.overallHealth}
    data-testid="surface-dependency-graph-{widgetId}"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex flex-wrap items-center gap-1.5">
        <h3 class="m-0 text-sm font-semibold text-foreground">{dg.title}</h3>
        {#if dg.targetService}
          <code class="rounded-[2px] bg-[var(--svadmin-fill-2,var(--muted))] px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">
            {dg.targetService}
          </code>
        {/if}
      </div>
      <span
        data-testid="surface-dependency-health-{widgetId}"
        class="rounded-[2px] px-2 py-0.5 text-[11px] font-semibold uppercase {impact.overallHealth === 'down'
          ? 'bg-destructive/15 text-destructive'
          : impact.overallHealth === 'degraded'
            ? 'bg-warning/15 text-warning'
            : 'bg-success/15 text-success'}"
      >
        {impact.overallHealth} · {impact.impactedDownstream} downstream impacted
      </span>
    </header>

    <div class="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
      {#each tiers as tier (tier)}
        {@const tierNodes = dg.nodes.filter((n) => n.tier === tier)}
        <div class="flex flex-col gap-1.5 rounded-[4px] border border-border/80 bg-[var(--svadmin-fill-1,var(--muted))]/35 p-2.5">
          <span class="text-[10px] font-semibold uppercase tracking-wide text-muted-foreground">
            {tier} ({tierNodes.length})
          </span>
          {#each tierNodes as node (node.id)}
            {@const isSelected = selectedNodeId === node.id}
            <button
              type="button"
              data-testid="surface-dependency-node-{widgetId}-{node.id}"
              class="flex w-full cursor-pointer flex-col gap-1 rounded-[2px] border p-2 text-start text-xs transition-colors {isSelected
                ? 'border-primary bg-primary/10'
                : 'border-border bg-card hover:bg-[var(--svadmin-fill-2,var(--muted))]/60'}"
              onclick={() => selectDependencyNode(dg, node)}
            >
              <div class="flex w-full items-center justify-between gap-1.5">
                <span class="truncate font-medium text-foreground">{node.label}</span>
                <span class="shrink-0 rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {nodeStatusClass(node.status)}">
                  {node.status}
                </span>
              </div>
              {#if node.latencyMs !== undefined || node.rps !== undefined}
                <div class="flex items-center gap-2 font-mono text-[10px] tabular-nums text-muted-foreground">
                  {#if node.latencyMs !== undefined}<span>{node.latencyMs}ms</span>{/if}
                  {#if node.rps !== undefined}<span>{node.rps} rps</span>{/if}
                </div>
              {/if}
            </button>
          {/each}
        </div>
      {/each}
    </div>
  </section>

{:else if widgetType === 'anomaly-alert-card'}
  {@const an = props as unknown as AnomalyAlertCardWidgetProps}
  {@const dev = computeAnomalyDeviation(an)}
  <section
    class="flex flex-col gap-3 rounded-[4px] border bg-card p-4 text-foreground {dev.severity === 'critical'
      ? 'border-destructive/50'
      : dev.severity === 'warning'
        ? 'border-warning/50'
        : 'border-border'}"
    data-surface-widget="anomaly-alert-card"
    data-widget-id={widgetId}
    data-severity={dev.severity}
    data-testid="surface-anomaly-alert-{widgetId}"
  >
    <header class="flex flex-wrap items-start justify-between gap-2">
      <div class="space-y-0.5">
        <div class="flex flex-wrap items-center gap-1.5">
          <h3 class="m-0 text-sm font-semibold text-foreground">{an.title}</h3>
          <code class="rounded-[2px] bg-[var(--svadmin-fill-2,var(--muted))] px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">
            {an.metric}
          </code>
        </div>
        <span class="block text-xs text-muted-foreground">
          Expected {an.expected}{an.unit ?? ''} (band [{an.lowerBound}..{an.upperBound}]{an.unit ?? ''})
        </span>
      </div>
      <span
        data-testid="surface-anomaly-deviation-{widgetId}"
        class="rounded-[2px] px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums {dev.severity === 'critical'
          ? 'bg-destructive/15 text-destructive'
          : dev.severity === 'warning'
            ? 'bg-warning/15 text-warning'
            : 'bg-success/15 text-success'}"
      >
        {dev.deviationPercent > 0 ? `+${dev.deviationPercent}%` : `${dev.deviationPercent}%`} ({dev.direction})
      </span>
    </header>

    <div class="flex items-baseline justify-between rounded-[2px] bg-[var(--svadmin-fill-1,var(--muted))]/50 px-3 py-2">
      <span class="text-xs text-muted-foreground">Observed Value</span>
      <strong class="font-mono text-base font-bold tabular-nums text-foreground">
        {an.observed}{an.unit ? ` ${an.unit}` : ''}
      </strong>
    </div>

    {#if an.dimensions && an.dimensions.length > 0}
      <div class="flex flex-wrap gap-1.5">
        {#each an.dimensions as dim (dim)}
          <code class="rounded-[2px] bg-[var(--svadmin-fill-2,var(--muted))] px-2 py-0.5 font-mono text-[11px] text-foreground">
            {dim}
          </code>
        {/each}
      </div>
    {/if}

    {#if an.actionLabel}
      <div class="flex justify-end border-t border-border pt-2.5">
        <button
          type="button"
          data-testid="surface-anomaly-action-{widgetId}"
          class="cursor-pointer rounded-[2px] border border-border bg-card px-2.5 py-1 text-xs font-medium text-foreground transition-colors hover:bg-[var(--svadmin-fill-2,var(--muted))]"
          onclick={() => triggerAnomalyAction(an)}
        >
          {an.actionLabel}
        </button>
      </div>
    {/if}
  </section>
{/if}
