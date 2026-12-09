<script lang="ts">
  import { observeChartWidth } from './chart-utils.js';
  import { chartMessages, formatChartNumberLocale } from './chart-i18n.js';
  import ChartInteractiveOverlay from './ChartInteractiveOverlay.svelte';
  import ChartStatusState from './ChartStatusState.svelte';
  import ChartExportToolbar from './ChartExportToolbar.svelte';
  import ChartDataTable from './ChartDataTable.svelte';

  interface Item {
    label: string;
    value: number;
    type?: 'increase' | 'decrease' | 'total';
  }

  let {
    data = [],
    width = 360,
    height = 220,
    locale,
    showLegend = true,
    showTooltip = true,
    showExport = false,
    exportFilename = 'waterfall-chart',
    loading = false,
    error = null,
    emptyText,
    onSelect,
    class: className = '',
  }: {
    data: Item[];
    width?: number;
    height?: number;
    locale?: string;
    showLegend?: boolean;
    showTooltip?: boolean;
    showExport?: boolean;
    exportFilename?: string;
    loading?: boolean;
    error?: string | boolean | Error | null;
    emptyText?: string;
    onSelect?: (item: Item, index: number) => void;
    class?: string;
  } = $props();

  const msg = $derived(chartMessages(locale));
  let containerEl = $state<HTMLElement | null>(null);
  let measuredWidth = $state(0);
  let hoveredIndex = $state<number | null>(null);

  $effect(() => {
    if (!containerEl) return;
    return observeChartWidth(containerEl, (nextWidth) => {
      measuredWidth = nextWidth;
    });
  });

  const renderWidth = $derived(measuredWidth > 0 ? Math.max(240, measuredWidth) : width);
  const padding = { top: 12, right: 8, bottom: 28, left: 36 };
  const plotWidth = $derived(renderWidth - padding.left - padding.right);
  const plotHeight = $derived(height - padding.top - padding.bottom);
  const barWidth = $derived((plotWidth / Math.max(data.length, 1)) * 0.56);

  const steps = $derived.by(() => {
    let running = 0;
    return data.map((item) => {
      const type = item.type ?? (item.value < 0 ? 'decrease' : 'increase');
      if (type === 'total') {
        const step = { ...item, type, start: 0, end: running };
        running = item.value;
        return step;
      }
      const start = running;
      const end = running + item.value;
      running = end;
      return { ...item, type, start, end };
    });
  });

  const bounds = $derived.by(() => {
    const values = steps.flatMap((step) => [step.start, step.end, 0]);
    const min = Math.min(...values);
    const max = Math.max(...values);
    return { min, max: max === min ? min + 1 : max };
  });

  function y(value: number) {
    return padding.top + plotHeight - ((value - bounds.min) / (bounds.max - bounds.min)) * plotHeight;
  }

  function fill(type: 'increase' | 'decrease' | 'total') {
    if (type === 'decrease') return 'var(--destructive)';
    if (type === 'total') return 'var(--muted-foreground)';
    return 'var(--primary)';
  }

  const exportColumns = $derived([msg.category, msg.value, msg.series]);
  const exportRows = $derived(
    steps.map((step) => [
      step.label,
      step.value,
      step.type === 'total' ? msg.total : step.type === 'decrease' ? msg.decrease : msg.increase,
    ]),
  );
</script>

<div bind:this={containerEl} class="relative inline-flex max-w-full flex-col items-center gap-2 {className}" data-svadmin-component="WaterfallChart">
  {#if loading || error || data.length === 0}
    <ChartStatusState {loading} {error} empty={data.length === 0} {emptyText} {locale} {height} />
  {:else}
    {#if showExport}
      <div class="flex w-full justify-end">
        <ChartExportToolbar container={containerEl} columns={exportColumns} rows={exportRows} filename={exportFilename} {locale} />
      </div>
    {/if}
    <svg viewBox="0 0 {renderWidth} {height}" width={renderWidth} height={height} class="h-auto max-w-full" role="img" aria-label="Waterfall chart">
      <line x1={padding.left} y1={y(0)} x2={renderWidth - padding.right} y2={y(0)} stroke="var(--border)" />
      <text x={padding.left - 6} y={y(bounds.max) + 4} text-anchor="end" fill="var(--muted-foreground)" font-size="9">
        {formatChartNumberLocale(bounds.max, locale)}
      </text>
      <text x={padding.left - 6} y={y(bounds.min)} text-anchor="end" fill="var(--muted-foreground)" font-size="9">
        {formatChartNumberLocale(bounds.min, locale)}
      </text>
      {#each steps as step, index (step.label)}
        {@const left = padding.left + (plotWidth / Math.max(steps.length, 1)) * index + (plotWidth / Math.max(steps.length, 1) - barWidth) / 2}
        {@const top = Math.min(y(step.start), y(step.end))}
        {@const barHeight = Math.max(1, Math.abs(y(step.start) - y(step.end)))}
        <rect
          x={left}
          y={top}
          width={barWidth}
          height={barHeight}
          rx="2"
          fill={fill(step.type)}
          fill-opacity={hoveredIndex === index ? 1 : step.type === 'total' ? 0.7 : 0.9}
          role="img"
          aria-label="{step.label}: {step.value}"
          class="cursor-pointer"
          onmouseenter={() => (hoveredIndex = index)}
          onmouseleave={() => (hoveredIndex = null)}
          onclick={() => onSelect?.(step, index)}
        >
          <title>{step.label}: {step.value}</title>
        </rect>
        {#if index < steps.length - 1}
          {@const connectorY = y(step.end)}
          <line
            x1={left + barWidth}
            y1={connectorY}
            x2={padding.left + (plotWidth / Math.max(steps.length, 1)) * (index + 1) + (plotWidth / Math.max(steps.length, 1) - barWidth) / 2}
            y2={connectorY}
            stroke="var(--border)"
            stroke-dasharray="3 2"
          />
        {/if}
        <text x={left + barWidth / 2} y={height - 10} text-anchor="middle" fill="var(--muted-foreground)" font-size="9">
          {step.label}
        </text>
      {/each}
    </svg>
    {@const hoveredStep = showTooltip && hoveredIndex !== null ? steps[hoveredIndex] : undefined}
    {#if hoveredStep}
      <ChartInteractiveOverlay
        visible
        x={renderWidth / 2}
        y={16}
        containerWidth={renderWidth}
        title={hoveredStep.label}
        items={[{
          name: hoveredStep.type === 'total' ? msg.total : hoveredStep.type === 'decrease' ? msg.decrease : msg.increase,
          value: formatChartNumberLocale(hoveredStep.value, locale),
          color: fill(hoveredStep.type),
        }]}
        {locale}
      />
    {/if}
    {#if showLegend}
      <div class="flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-muted-foreground" data-chart-legend>
        <span class="inline-flex items-center gap-1.5"><span class="h-2.5 w-2.5 rounded-full bg-primary"></span>{msg.increase}</span>
        <span class="inline-flex items-center gap-1.5"><span class="h-2.5 w-2.5 rounded-full bg-destructive"></span>{msg.decrease}</span>
        <span class="inline-flex items-center gap-1.5"><span class="h-2.5 w-2.5 rounded-full bg-muted-foreground"></span>{msg.total}</span>
      </div>
    {/if}
    <ChartDataTable columns={exportColumns} rows={exportRows} {locale} />
  {/if}
</div>
