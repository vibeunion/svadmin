<script lang="ts">
  import { untrack } from 'svelte';
  import type { SurfaceWidgetRendererProps } from '../catalog.js';
  import {
    computePivotCrossTabSummary,
    computeSlaCountdownState,
    type CascaderPathBarWidgetProps,
    type CheckCardGroupWidgetProps,
    type PivotCrossTabWidgetProps,
    type SlaCountdownCardWidgetProps,
  } from '../pivot-check-cascader-sla-definitions.js';

  let { widgetId, widgetType, props, onSelectRecord, onSubmitValues }: SurfaceWidgetRendererProps =
    $props();

  let selectedCards = $state<string[]>(
    untrack(() => {
      if (widgetType !== 'check-card-group') return [];
      const p = props as unknown as CheckCardGroupWidgetProps;
      const raw = typeof p.defaultValue === 'string' ? p.defaultValue.trim() : '';
      return raw ? raw.split(',').map((s) => s.trim()).filter(Boolean) : [];
    }),
  );
  let selectedPivotCell = $state<string>('');
  let activePath = $state<CascaderPathBarWidgetProps['path']>(
    untrack(() => {
      if (widgetType !== 'cascader-path-bar') return [];
      const p = props as unknown as CascaderPathBarWidgetProps;
      return Array.isArray(p.path) ? [...p.path] : [];
    }),
  );

  function cleanParamName(raw: string | undefined): string {
    return typeof raw === 'string' ? raw.trim().replace(/^\$/u, '') : '';
  }

  function toggleCheckCard(
    group: CheckCardGroupWidgetProps,
    opt: CheckCardGroupWidgetProps['options'][number],
  ): void {
    if (opt.disabled) return;
    let next: string[];
    if (group.multiple) {
      next = selectedCards.includes(opt.value)
        ? selectedCards.filter((v) => v !== opt.value)
        : [...selectedCards, opt.value];
    } else {
      next = [opt.value];
    }
    selectedCards = next;
    const serialized = next.join(',');
    const clean = cleanParamName(group.param);
    if (clean) {
      onSubmitValues?.({ [clean]: serialized });
    }
    onSelectRecord?.({ value: opt.value, selected: serialized });
  }

  function selectPivotCell(
    pivot: PivotCrossTabWidgetProps,
    rowId: string,
    colLabel: string,
    value: number,
  ): void {
    const token = `${rowId}:${colLabel}`;
    selectedPivotCell = token;
    const clean = cleanParamName(pivot.param);
    if (clean) {
      onSubmitValues?.({ [clean]: token });
    }
    onSelectRecord?.({ rowId, column: colLabel, value, token });
  }

  function jumpToCascaderDepth(bar: CascaderPathBarWidgetProps, index: number): void {
    const next = activePath.slice(0, index + 1);
    activePath = next;
    const joined = next.map((seg) => seg.key).join('/');
    const clean = cleanParamName(bar.param);
    if (clean) {
      onSubmitValues?.({ [clean]: joined });
    }
    onSelectRecord?.({ path: joined, depth: next.length });
  }

  function drillIntoCascaderChild(
    bar: CascaderPathBarWidgetProps,
    child: NonNullable<CascaderPathBarWidgetProps['childrenOptions']>[number],
  ): void {
    const base = activePath.filter((seg) => seg.key !== child.key);
    const next = [...base, { key: child.key, label: child.label }];
    activePath = next;
    const joined = next.map((seg) => seg.key).join('/');
    const clean = cleanParamName(bar.param);
    if (clean) {
      onSubmitValues?.({ [clean]: joined });
    }
    onSelectRecord?.({ path: joined, selectedChild: child.key });
  }

  function triggerSlaAction(sla: SlaCountdownCardWidgetProps): void {
    const clean = cleanParamName(sla.actionParam);
    const nextVal = sla.actionValue ?? sla.targetName ?? sla.title;
    if (clean) {
      onSubmitValues?.({ [clean]: nextVal });
    }
    onSelectRecord?.({ title: sla.title, value: nextVal });
  }
</script>

{#if widgetType === 'check-card-group'}
  {@const group = props as unknown as CheckCardGroupWidgetProps}
  {@const gridCols =
    group.columns === 3
      ? 'sm:grid-cols-3'
      : group.columns === 1
        ? 'grid-cols-1'
        : 'sm:grid-cols-2'}
  <section
    class="flex flex-col gap-3 rounded-[4px] border border-border bg-card p-4 text-foreground"
    data-surface-widget="check-card-group"
    data-widget-id={widgetId}
    data-testid="surface-check-card-group-{widgetId}"
  >
    <header class="flex items-center justify-between gap-2">
      <h3 class="m-0 text-sm font-semibold text-foreground">{group.title}</h3>
      <span class="text-[11px] text-muted-foreground">
        {group.multiple ? 'Multi-select' : 'Single-select'}
      </span>
    </header>

    <div class="grid grid-cols-1 gap-2.5 {gridCols}" role={group.multiple ? 'group' : 'radiogroup'} aria-label={group.title}>
      {#each group.options as opt (opt.value)}
        {@const checked = selectedCards.includes(opt.value)}
        <button
          type="button"
          role={group.multiple ? 'checkbox' : 'radio'}
          aria-checked={checked}
          disabled={opt.disabled}
          data-testid="surface-check-card-{widgetId}-{opt.value}"
          class="flex cursor-pointer flex-col gap-1.5 rounded-[4px] border p-3 text-start transition-colors disabled:cursor-not-allowed disabled:opacity-50 {checked
            ? 'border-primary bg-primary/10 ring-1 ring-primary'
            : 'border-border bg-card hover:bg-[var(--svadmin-fill-2,var(--muted))]/60'}"
          onclick={() => toggleCheckCard(group, opt)}
        >
          <div class="flex w-full items-center justify-between gap-2">
            <span class="truncate text-xs font-semibold text-foreground">{opt.title}</span>
            <div class="flex shrink-0 items-center gap-1">
              {#if opt.badge}
                <span class="rounded-[2px] bg-primary/15 px-1.5 py-0.5 text-[10px] font-semibold text-primary">
                  {opt.badge}
                </span>
              {/if}
              {#if opt.metric}
                <span class="font-mono text-[11px] font-semibold tabular-nums text-foreground">
                  {opt.metric}
                </span>
              {/if}
            </div>
          </div>
          {#if opt.description}
            <p class="m-0 text-[11px] leading-snug text-muted-foreground">{opt.description}</p>
          {/if}
        </button>
      {/each}
    </div>
  </section>

{:else if widgetType === 'pivot-cross-tab'}
  {@const pivot = props as unknown as PivotCrossTabWidgetProps}
  {@const summary = computePivotCrossTabSummary(pivot)}
  {@const showTotals = pivot.showTotals !== false}
  <section
    class="flex flex-col gap-3 rounded-[4px] border border-border bg-card p-4 text-foreground"
    data-surface-widget="pivot-cross-tab"
    data-widget-id={widgetId}
    data-testid="surface-pivot-cross-tab-{widgetId}"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <h3 class="m-0 text-sm font-semibold text-foreground">{pivot.title}</h3>
      {#if showTotals}
        <span
          class="rounded-[2px] bg-[var(--svadmin-fill-2,var(--muted))] px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums text-foreground"
          data-testid="surface-pivot-grand-total-{widgetId}"
        >
          Total {summary.grandTotal}{pivot.unit ?? ''}
        </span>
      {/if}
    </header>

    <div class="overflow-x-auto">
      <table class="w-full border-collapse text-xs">
        <thead>
          <tr class="border-b border-border bg-[var(--svadmin-fill-1,var(--muted))]/50">
            <th class="px-2.5 py-1.5 text-start font-semibold text-muted-foreground">
              {pivot.rowDimensionLabel ?? 'Dimension'}
            </th>
            {#each pivot.columns as col (col)}
              <th class="px-2.5 py-1.5 text-end font-mono font-semibold text-muted-foreground">{col}</th>
            {/each}
            {#if showTotals}
              <th class="px-2.5 py-1.5 text-end font-mono font-semibold text-foreground">Total</th>
            {/if}
          </tr>
        </thead>
        <tbody>
          {#each summary.rows as row (row.id)}
            <tr class="border-b border-border/60">
              <td class="whitespace-nowrap px-2.5 py-1.5 font-medium text-foreground">{row.label}</td>
              {#each pivot.columns as colLabel, cIdx (`${row.id}:${colLabel}`)}
                {@const cellVal = row.values[cIdx] ?? 0}
                {@const cellToken = `${row.id}:${colLabel}`}
                <td class="p-1 text-end">
                  <button
                    type="button"
                    data-testid="surface-pivot-cell-{widgetId}-{row.id}-{colLabel}"
                    class="w-full cursor-pointer rounded-[2px] border px-2 py-1 text-end font-mono text-[11px] tabular-nums transition-colors {selectedPivotCell === cellToken
                      ? 'border-primary bg-primary/12 font-semibold text-primary'
                      : 'border-transparent bg-transparent text-foreground hover:bg-[var(--svadmin-fill-2,var(--muted))]'}"
                    onclick={() => selectPivotCell(pivot, row.id, colLabel, cellVal)}
                  >
                    {cellVal}{pivot.unit ?? ''}
                  </button>
                </td>
              {/each}
              {#if showTotals}
                <td class="px-2.5 py-1.5 text-end font-mono font-semibold tabular-nums text-foreground">
                  {row.rowTotal}{pivot.unit ?? ''}
                </td>
              {/if}
            </tr>
          {/each}
        </tbody>
        {#if showTotals}
          <tfoot>
            <tr class="bg-[var(--svadmin-fill-1,var(--muted))]/60 font-semibold">
              <td class="px-2.5 py-1.5 text-foreground">Total</td>
              {#each summary.columnTotals as colTot, idx (`tot:${idx}`)}
                <td class="px-2.5 py-1.5 text-end font-mono tabular-nums text-foreground">
                  {colTot}{pivot.unit ?? ''}
                </td>
              {/each}
              <td class="px-2.5 py-1.5 text-end font-mono tabular-nums text-primary">
                {summary.grandTotal}{pivot.unit ?? ''}
              </td>
            </tr>
          </tfoot>
        {/if}
      </table>
    </div>
  </section>

{:else if widgetType === 'cascader-path-bar'}
  {@const bar = props as unknown as CascaderPathBarWidgetProps}
  {@const sep = bar.separator ?? '/'}
  <section
    class="flex flex-wrap items-center justify-between gap-2 rounded-[4px] border border-border bg-card px-3.5 py-2.5 text-foreground"
    data-surface-widget="cascader-path-bar"
    data-widget-id={widgetId}
    data-testid="surface-cascader-path-bar-{widgetId}"
  >
    <nav class="flex flex-wrap items-center gap-1 text-xs" aria-label={bar.label}>
      <span class="me-1 font-semibold text-muted-foreground">{bar.label}:</span>
      {#each activePath as seg, idx (`${seg.key}:${idx}`)}
        {#if idx > 0}
          <span class="text-muted-foreground" aria-hidden="true">{sep}</span>
        {/if}
        <button
          type="button"
          data-testid="surface-cascader-seg-{widgetId}-{seg.key}"
          class="cursor-pointer rounded-[2px] border-0 px-1.5 py-0.5 text-xs transition-colors {idx === activePath.length - 1
            ? 'bg-primary/15 font-semibold text-primary'
            : 'bg-transparent text-foreground hover:bg-[var(--svadmin-fill-2,var(--muted))]'}"
          onclick={() => jumpToCascaderDepth(bar, idx)}
        >
          {seg.label}
        </button>
      {/each}
    </nav>

    {#if bar.childrenOptions && bar.childrenOptions.length > 0}
      <div class="flex flex-wrap items-center gap-1.5">
        {#each bar.childrenOptions as child (child.key)}
          <button
            type="button"
            data-testid="surface-cascader-child-{widgetId}-{child.key}"
            class="inline-flex cursor-pointer items-center gap-1 rounded-[2px] border border-border bg-[var(--svadmin-fill-1,var(--muted))]/40 px-2 py-0.5 text-[11px] font-medium text-foreground transition-colors hover:border-primary hover:text-primary"
            onclick={() => drillIntoCascaderChild(bar, child)}
          >
            <span>{child.label}</span>
            {#if child.count !== undefined}
              <span class="font-mono text-[10px] tabular-nums text-muted-foreground">({child.count})</span>
            {/if}
          </button>
        {/each}
      </div>
    {/if}
  </section>

{:else if widgetType === 'sla-countdown-card'}
  {@const sla = props as unknown as SlaCountdownCardWidgetProps}
  {@const state = computeSlaCountdownState(sla)}
  <section
    class="flex flex-col gap-3 rounded-[4px] border bg-card p-4 text-foreground {state.status === 'breached'
      ? 'border-destructive/50'
      : state.status === 'warning'
        ? 'border-warning/50'
        : 'border-border'}"
    data-surface-widget="sla-countdown-card"
    data-widget-id={widgetId}
    data-sla-status={state.status}
    data-testid="surface-sla-countdown-{widgetId}"
  >
    <header class="flex flex-wrap items-start justify-between gap-2">
      <div class="space-y-0.5">
        <div class="flex flex-wrap items-center gap-1.5">
          <h3 class="m-0 text-sm font-semibold text-foreground">{sla.title}</h3>
          {#if sla.targetName}
            <code class="rounded-[2px] bg-[var(--svadmin-fill-2,var(--muted))] px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">
              {sla.targetName}
            </code>
          {/if}
        </div>
        {#if sla.owner}
          <span class="block text-xs text-muted-foreground">Owner: {sla.owner}</span>
        {/if}
      </div>
      <span
        data-testid="surface-sla-status-{widgetId}"
        class="rounded-[2px] px-2 py-0.5 text-[11px] font-semibold uppercase {state.status === 'breached'
          ? 'bg-destructive/15 text-destructive'
          : state.status === 'warning'
            ? 'bg-warning/15 text-warning'
            : 'bg-success/15 text-success'}"
      >
        {state.status}
      </span>
    </header>

    <div class="flex items-baseline justify-between rounded-[2px] bg-[var(--svadmin-fill-1,var(--muted))]/50 px-3 py-2">
      <span class="text-xs text-muted-foreground">Remaining SLA Window</span>
      <strong
        data-testid="surface-sla-remaining-{widgetId}"
        class="font-mono text-base font-bold tabular-nums {state.status === 'breached'
          ? 'text-destructive'
          : state.status === 'warning'
            ? 'text-warning'
            : 'text-foreground'}"
      >
        {state.formattedRemaining}
      </strong>
    </div>

    <div class="space-y-1">
      <div class="flex justify-between font-mono text-[11px] tabular-nums text-muted-foreground">
        <span>Budget Consumed</span>
        <span>{state.consumedPercent}% of {sla.budgetMinutes}m</span>
      </div>
      <div class="h-1.5 w-full overflow-hidden rounded-full bg-muted">
        <div
          class="h-full rounded-full transition-[width] duration-150 {state.status === 'breached'
            ? 'bg-destructive'
            : state.status === 'warning'
              ? 'bg-warning'
              : 'bg-success'}"
          style="width: {state.consumedPercent}%"
        ></div>
      </div>
    </div>

    {#if sla.actionLabel}
      <div class="flex justify-end border-t border-border pt-2.5">
        <button
          type="button"
          data-testid="surface-sla-action-{widgetId}"
          class="cursor-pointer rounded-[2px] border border-border bg-card px-2.5 py-1 text-xs font-medium text-foreground transition-colors hover:bg-[var(--svadmin-fill-2,var(--muted))]"
          onclick={() => triggerSlaAction(sla)}
        >
          {sla.actionLabel}
        </button>
      </div>
    {/if}
  </section>
{/if}
