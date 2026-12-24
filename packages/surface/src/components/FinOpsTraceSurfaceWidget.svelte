<script lang="ts">
  import { untrack } from 'svelte';
  import type { SurfaceWidgetRendererProps } from '../catalog.js';
  import {
    computeQuotaUsageSummary,
    computeTraceWaterfallSpans,
    scoreDecisionMatrixOptions,
    type DatePresetBarWidgetProps,
    type DecisionMatrixCardWidgetProps,
    type QuotaHealthStatus,
    type QuotaUsageCardWidgetProps,
    type TraceSpanWaterfallWidgetProps,
  } from '../finops-trace-definitions.js';

  let { widgetId, widgetType, props, onSelectRecord, onSubmitValues }: SurfaceWidgetRendererProps =
    $props();

  let selectedSpanId = $state<string>('');
  let selectedDecisionOptionId = $state<string>(
    untrack(() => {
      if (widgetType !== 'decision-matrix-card') return '';
      const p = props as unknown as DecisionMatrixCardWidgetProps;
      if (!Array.isArray(p.criteria) || !Array.isArray(p.options)) return '';
      return scoreDecisionMatrixOptions(p)[0]?.id ?? '';
    }),
  );
  let selectedDatePreset = $state<string>(
    untrack(() => {
      if (widgetType !== 'date-preset-bar') return '';
      const p = props as unknown as DatePresetBarWidgetProps;
      return p.defaultValue ?? p.presets?.[0]?.value ?? '';
    }),
  );

  function cleanParamName(raw: string | undefined): string {
    return typeof raw === 'string' ? raw.trim().replace(/^\$/u, '') : '';
  }

  function quotaStatusClasses(status: QuotaHealthStatus): {
    readonly badge: string;
    readonly bar: string;
  } {
    if (status === 'exceeded' || status === 'critical') {
      return { badge: 'bg-destructive/15 text-destructive', bar: 'bg-destructive' };
    }
    if (status === 'warning') {
      return { badge: 'bg-warning/15 text-warning', bar: 'bg-warning' };
    }
    return { badge: 'bg-success/15 text-success', bar: 'bg-success' };
  }

  function spanStatusClasses(status: 'ok' | 'warn' | 'error'): {
    readonly badge: string;
    readonly bar: string;
  } {
    if (status === 'error') {
      return { badge: 'bg-destructive/15 text-destructive', bar: 'bg-destructive' };
    }
    if (status === 'warn') {
      return { badge: 'bg-warning/15 text-warning', bar: 'bg-warning' };
    }
    return { badge: 'bg-primary/12 text-primary', bar: 'bg-primary' };
  }

  function triggerQuotaAction(q: QuotaUsageCardWidgetProps): void {
    const clean = cleanParamName(q.actionParam);
    const nextVal = q.actionValue ?? q.tenant ?? q.title;
    if (clean) {
      onSubmitValues?.({ [clean]: nextVal });
    }
    onSelectRecord?.({ title: q.title, action: q.actionLabel ?? 'manage', value: nextVal });
  }

  function selectTraceSpan(
    tw: TraceSpanWaterfallWidgetProps,
    spanId: string,
    spanName: string,
    durationMs: number,
  ): void {
    selectedSpanId = spanId;
    const clean = cleanParamName(tw.param);
    if (clean) {
      onSubmitValues?.({ [clean]: spanId });
    }
    onSelectRecord?.({ id: spanId, name: spanName, durationMs });
  }

  function selectDecisionOption(
    dm: DecisionMatrixCardWidgetProps,
    optionId: string,
    optionLabel: string,
    weightedScore: number,
  ): void {
    selectedDecisionOptionId = optionId;
    const clean = cleanParamName(dm.param);
    if (clean) {
      onSubmitValues?.({ [clean]: optionId });
    }
    onSelectRecord?.({ id: optionId, label: optionLabel, weightedScore });
  }

  function selectPreset(
    dp: DatePresetBarWidgetProps,
    preset: DatePresetBarWidgetProps['presets'][number],
  ): void {
    selectedDatePreset = preset.value;
    const clean = cleanParamName(dp.param);
    if (clean) {
      onSubmitValues?.({ [clean]: preset.value });
    }
    onSelectRecord?.({
      value: preset.value,
      label: preset.label,
      ...(preset.granularity ? { granularity: preset.granularity } : {}),
    });
  }
</script>

{#if widgetType === 'quota-usage-card'}
  {@const q = props as unknown as QuotaUsageCardWidgetProps}
  {@const summary = computeQuotaUsageSummary(q)}
  {@const overallCls = quotaStatusClasses(summary.overallStatus)}
  <section
    class="flex flex-col gap-3 rounded-[4px] border border-border bg-card p-4 text-foreground"
    data-surface-widget="quota-usage-card"
    data-widget-id={widgetId}
    data-quota-status={summary.overallStatus}
    data-testid="surface-quota-usage-card-{widgetId}"
  >
    <header class="flex flex-wrap items-start justify-between gap-2">
      <div class="min-w-0 space-y-0.5">
        <div class="flex flex-wrap items-center gap-1.5">
          <h3 class="m-0 text-sm font-semibold text-foreground">{q.title}</h3>
          {#if q.plan}
            <span class="rounded-[2px] bg-primary/12 px-1.5 py-0.5 text-[11px] font-medium text-primary">
              {q.plan}
            </span>
          {/if}
        </div>
        {#if q.tenant || q.resetWindow}
          <span class="block text-xs text-muted-foreground">
            {q.tenant ?? ''}{q.tenant && q.resetWindow ? ' · ' : ''}{q.resetWindow ?? ''}
          </span>
        {/if}
      </div>
      <span
        data-testid="surface-quota-overall-{widgetId}"
        class="rounded-[2px] px-2 py-0.5 text-[11px] font-semibold uppercase {overallCls.badge}"
      >
        {summary.overallStatus} ({summary.peakPercent}%)
      </span>
    </header>

    <div class="flex flex-col gap-2.5">
      {#each summary.items as item (item.id)}
        {@const itemCls = quotaStatusClasses(item.status)}
        <div class="space-y-1" data-testid="surface-quota-item-{widgetId}-{item.id}">
          <div class="flex items-center justify-between gap-2 text-xs">
            <span class="truncate font-medium text-foreground">{item.label}</span>
            <span class="shrink-0 font-mono tabular-nums text-muted-foreground">
              {item.used}/{item.limit}{item.unit ? ` ${item.unit}` : ''} ({item.usagePercent}%)
            </span>
          </div>
          <div
            class="h-1.5 w-full overflow-hidden rounded-full bg-muted"
            role="progressbar"
            aria-valuenow={item.barPercent}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              class="h-full rounded-full transition-[width] duration-150 {itemCls.bar}"
              style="width: {item.barPercent}%"
            ></div>
          </div>
        </div>
      {/each}
    </div>

    {#if q.actionLabel}
      <div class="flex justify-end border-t border-border pt-2.5">
        <button
          type="button"
          data-testid="surface-quota-action-{widgetId}"
          class="cursor-pointer rounded-[2px] border border-border bg-card px-2.5 py-1 text-xs font-medium text-foreground transition-colors hover:bg-[var(--svadmin-fill-2,var(--muted))]"
          onclick={() => triggerQuotaAction(q)}
        >
          {q.actionLabel}
        </button>
      </div>
    {/if}
  </section>

{:else if widgetType === 'trace-span-waterfall'}
  {@const tw = props as unknown as TraceSpanWaterfallWidgetProps}
  {@const wf = computeTraceWaterfallSpans(tw)}
  <section
    class="flex flex-col gap-3 rounded-[4px] border border-border bg-card p-4 text-foreground"
    data-surface-widget="trace-span-waterfall"
    data-widget-id={widgetId}
    data-testid="surface-trace-waterfall-{widgetId}"
  >
    <header class="flex flex-wrap items-center justify-between gap-2">
      <div class="flex min-w-0 flex-wrap items-center gap-1.5">
        <h3 class="m-0 text-sm font-semibold text-foreground">{tw.title}</h3>
        {#if tw.traceId}
          <code class="rounded-[2px] bg-[var(--svadmin-fill-2,var(--muted))] px-1.5 py-0.5 font-mono text-[11px] text-muted-foreground">
            {tw.traceId}
          </code>
        {/if}
      </div>
      <div class="flex items-center gap-1.5 text-[11px]">
        {#if wf.errorCount > 0}
          <span class="rounded-[2px] bg-destructive/15 px-1.5 py-0.5 font-semibold text-destructive">
            {wf.errorCount} error
          </span>
        {/if}
        <span class="rounded-[2px] bg-[var(--svadmin-fill-2,var(--muted))] px-2 py-0.5 font-mono tabular-nums text-muted-foreground">
          {wf.totalDurationMs}ms
        </span>
      </div>
    </header>

    <ul class="m-0 flex list-none flex-col gap-1.5 p-0">
      {#each wf.spans as span (span.id)}
        {@const stCls = spanStatusClasses(span.status)}
        {@const isSelected = selectedSpanId === span.id}
        <li>
          <button
            type="button"
            data-testid="surface-trace-span-{widgetId}-{span.id}"
            data-span-status={span.status}
            class="flex w-full cursor-pointer flex-col gap-1 rounded-[2px] border px-2.5 py-1.5 text-start transition-colors {isSelected
              ? 'border-primary bg-primary/8'
              : 'border-border/80 bg-[var(--svadmin-fill-1,var(--muted))]/30 hover:bg-[var(--svadmin-fill-2,var(--muted))]/60'}"
            onclick={() => selectTraceSpan(tw, span.id, span.name, span.durationMs)}
          >
            <div
              class="flex w-full flex-wrap items-center justify-between gap-2 text-xs"
              style="padding-inline-start: {span.depth * 12}px"
            >
              <span class="flex min-w-0 items-center gap-1.5">
                {#if span.service}
                  <code class="rounded-[2px] bg-[var(--svadmin-fill-2,var(--muted))] px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
                    {span.service}
                  </code>
                {/if}
                <span class="truncate font-medium text-foreground">{span.name}</span>
              </span>
              <span class="flex shrink-0 items-center gap-1.5">
                <span class="font-mono text-[11px] tabular-nums text-muted-foreground">
                  +{span.startMs}ms · {span.durationMs}ms
                </span>
                <span class="rounded-[2px] px-1.5 py-0.5 text-[10px] font-semibold uppercase {stCls.badge}">
                  {span.status}
                </span>
              </span>
            </div>
            <div class="relative h-1.5 w-full overflow-hidden rounded-full bg-muted">
              <div
                class="absolute top-0 h-full rounded-full {stCls.bar}"
                style="inset-inline-start: {span.offsetPercent}%; width: {span.widthPercent}%"
              ></div>
            </div>
          </button>
        </li>
      {/each}
    </ul>
  </section>

{:else if widgetType === 'decision-matrix-card'}
  {@const dm = props as unknown as DecisionMatrixCardWidgetProps}
  {@const ranked = scoreDecisionMatrixOptions(dm)}
  {@const scoresByOptionId = new Map(dm.options.map((o) => [o.id, o.scores]))}
  <section
    class="flex flex-col gap-3 rounded-[4px] border border-border bg-card p-4 text-foreground"
    data-surface-widget="decision-matrix-card"
    data-widget-id={widgetId}
    data-testid="surface-decision-matrix-{widgetId}"
  >
    <header class="space-y-0.5">
      <h3 class="m-0 text-sm font-semibold text-foreground">{dm.title}</h3>
      {#if dm.subtitle}
        <p class="m-0 text-xs text-muted-foreground">{dm.subtitle}</p>
      {/if}
    </header>

    <div class="flex flex-wrap gap-1.5">
      {#each dm.criteria as crit (crit.key)}
        <span class="rounded-[2px] bg-[var(--svadmin-fill-2,var(--muted))] px-2 py-0.5 text-[11px] text-muted-foreground">
          {crit.label} <strong class="font-mono tabular-nums text-foreground">×{crit.weight}</strong>
        </span>
      {/each}
    </div>

    <div class="flex flex-col gap-2">
      {#each ranked as opt (opt.id)}
        {@const active = selectedDecisionOptionId === opt.id}
        {@const rawScores = scoresByOptionId.get(opt.id) ?? {}}
        <button
          type="button"
          data-testid="surface-decision-option-{widgetId}-{opt.id}"
          data-rank={opt.rank}
          class="flex w-full cursor-pointer flex-col gap-1.5 rounded-[2px] border p-2.5 text-start transition-colors {active
            ? 'border-primary bg-primary/8'
            : 'border-border/80 bg-[var(--svadmin-fill-1,var(--muted))]/30 hover:bg-[var(--svadmin-fill-2,var(--muted))]/60'}"
          onclick={() => selectDecisionOption(dm, opt.id, opt.label, opt.weightedScore)}
        >
          <div class="flex w-full flex-wrap items-center justify-between gap-2">
            <span class="flex items-center gap-1.5 text-xs font-semibold text-foreground">
              <span class="rounded-[2px] bg-[var(--svadmin-fill-2,var(--muted))] px-1.5 py-0.5 font-mono text-[11px] tabular-nums text-muted-foreground">
                #{opt.rank}
              </span>
              <span>{opt.label}</span>
              {#if opt.isWinner}
                <span class="rounded-[2px] bg-success/15 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-success">
                  Recommended
                </span>
              {/if}
            </span>
            <strong
              data-testid="surface-decision-score-{widgetId}-{opt.id}"
              class="font-mono text-xs font-bold tabular-nums text-primary"
            >
              {opt.weightedScore}
            </strong>
          </div>
          {#if opt.summary}
            <p class="m-0 text-[11px] text-muted-foreground">{opt.summary}</p>
          {/if}
          <div class="flex flex-wrap gap-1.5 text-[11px] text-muted-foreground">
            {#each dm.criteria as crit (crit.key)}
              <span class="font-mono tabular-nums">
                {crit.label}: {rawScores[crit.key] ?? 0}
              </span>
            {/each}
          </div>
        </button>
      {/each}
    </div>
  </section>

{:else if widgetType === 'date-preset-bar'}
  {@const dp = props as unknown as DatePresetBarWidgetProps}
  <section
    class="flex flex-wrap items-center justify-between gap-2 rounded-[4px] border border-border bg-card px-3.5 py-2.5 text-foreground"
    data-surface-widget="date-preset-bar"
    data-widget-id={widgetId}
    data-testid="surface-date-preset-bar-{widgetId}"
  >
    <div class="flex items-center gap-1.5">
      <span class="text-xs font-semibold text-foreground">{dp.label}</span>
      {#if dp.timezone}
        <code class="rounded-[2px] bg-[var(--svadmin-fill-2,var(--muted))] px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
          {dp.timezone}
        </code>
      {/if}
    </div>
    <div class="flex flex-wrap items-center gap-1 rounded-[2px] bg-[var(--svadmin-fill-2,var(--muted))] p-0.5" role="group" aria-label={dp.label}>
      {#each dp.presets as preset (preset.value)}
        {@const active = selectedDatePreset === preset.value}
        <button
          type="button"
          aria-pressed={active}
          data-testid="surface-date-preset-{widgetId}-{preset.value}"
          class="inline-flex h-6 cursor-pointer items-center gap-1 rounded-[2px] border-0 px-2 text-xs transition-colors {active
            ? 'bg-card font-semibold text-primary shadow-2xs'
            : 'bg-transparent text-muted-foreground hover:text-foreground'}"
          onclick={() => selectPreset(dp, preset)}
        >
          <span>{preset.label}</span>
          {#if preset.granularity}
            <span class="font-mono text-[10px] opacity-75">/{preset.granularity}</span>
          {/if}
        </button>
      {/each}
    </div>
  </section>
{/if}
