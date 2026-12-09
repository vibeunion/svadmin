<script lang="ts">
  import { observeChartWidth } from './chart-utils.js';
  import { chartMessages, formatChartNumberLocale } from './chart-i18n.js';
  import { mapCartesianX, observeChartRtl, type ChartDir } from './chart-core-helpers.js';
  import ChartInteractiveOverlay from './ChartInteractiveOverlay.svelte';
  import ChartStatusState from './ChartStatusState.svelte';
  import ChartExportToolbar from './ChartExportToolbar.svelte';
  import ChartDataTable from './ChartDataTable.svelte';
  import ChartLegendContent from './ChartLegendContent.svelte';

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
    dir,
    showLegend = true,
    showTooltip = true,
    showExport = false,
    exportFilename = 'waterfall-chart',
    loading = false,
    error = null,
    emptyText,
    onretry,
    onSelect,
    class: className = '',
  }: {
    data: Item[];
    width?: number;
    height?: number;
    locale?: string;
    dir?: ChartDir;
    showLegend?: boolean;
    showTooltip?: boolean;
    showExport?: boolean;
    exportFilename?: string;
    loading?: boolean;
    error?: string | boolean | Error | null;
    emptyText?: string;
    onretry?: (() => void) | undefined;
    onSelect?: (item: Item, index: number) => void;
    class?: string;
  } = $props();

  const msg = $derived(chartMessages(locale));
  let containerEl = $state<HTMLElement | null>(null);
  let measuredWidth = $state(0);
  let isRtl = $state(false);
  let hoveredIndex = $state<number | null>(null);

  $effect(() => {
    if (!containerEl) return;
    const stopWidth = observeChartWidth(containerEl, (nextWidth) => {
      measuredWidth = nextWidth;
    });
    const stopRtl = observeChartRtl(containerEl, () => dir, (nextRtl) => {
      isRtl = nextRtl;
    });
    return () => {
      stopWidth();
      stopRtl();
    };
  });

  const renderWidth = $derived(measuredWidth > 0 ? Math.max(240, measuredWidth) : width);
  const padLeft = $derived(isRtl ? 12 : 40);
  const padRight = $derived(isRtl ? 40 : 12);
  const padTop = 12;
  const padBottom = 28;
  const plotWidth = $derived(Math.max(60, renderWidth - padLeft - padRight));
  const plotHeight = $derived(Math.max(60, height - padTop - padBottom));
  const slotWidth = $derived(plotWidth / Math.max(data.length, 1));
  const barWidth = $derived(Math.max(4, slotWidth * 0.56));

  const steps = $derived.by(() => {
    let running = 0;
    return data.map((item) => {
      const safeVal = Number.isFinite(item.value) ? item.value : 0;
      const type = item.type ?? (safeVal < 0 ? 'decrease' : 'increase');
      if (type === 'total') {
        // total 柱高度严格以自身显式值为准（未传有效数值时回退累计值），同时重置累计基准
        const totalVal = Number.isFinite(item.value) ? item.value : running;
        const step = { ...item, value: totalVal, type, start: 0, end: totalVal };
        running = totalVal;
        return step;
      }
      const start = running;
      const end = running + safeVal;
      running = end;
      return { ...item, value: safeVal, type, start, end };
    });
  });

  const bounds = $derived.by(() => {
    const values = steps.flatMap((step) => [step.start, step.end, 0]);
    const min = values.length > 0 ? Math.min(...values) : 0;
    const max = values.length > 0 ? Math.max(...values) : 1;
    return { min, max: max === min ? min + 1 : max };
  });

  function y(value: number): number {
    return padTop + plotHeight - ((value - bounds.min) / (bounds.max - bounds.min)) * plotHeight;
  }

  function barLeft(index: number): number {
    const ratio = (index + 0.5) / Math.max(steps.length, 1);
    const centerX = mapCartesianX(ratio, padLeft, plotWidth, isRtl);
    return centerX - barWidth / 2;
  }

  function fill(type: 'increase' | 'decrease' | 'total'): string {
    if (type === 'decrease') return 'var(--destructive)';
    if (type === 'total') return 'var(--muted-foreground)';
    return 'var(--primary)';
  }

  const legendItems = $derived([
    { dataKey: 'increase', value: msg.increase, color: 'var(--primary)' },
    { dataKey: 'decrease', value: msg.decrease, color: 'var(--destructive)' },
    { dataKey: 'total', value: msg.total, color: 'var(--muted-foreground)' },
  ]);

  const exportColumns = $derived([msg.category, msg.value, msg.series]);
  const exportRows = $derived(
    steps.map((step) => [
      step.label,
      step.value,
      step.type === 'total' ? msg.total : step.type === 'decrease' ? msg.decrease : msg.increase,
    ]),
  );
</script>

<div
  bind:this={containerEl}
  class="relative inline-flex max-w-full flex-col items-center gap-2 {className}"
  data-svadmin-component="WaterfallChart"
  data-rtl={isRtl ? 'true' : undefined}
  {dir}
>
  {#if loading || error || data.length === 0}
    <ChartStatusState {loading} {error} empty={data.length === 0} {emptyText} {onretry} {locale} {height} />
  {:else}
    {#if showExport}
      <div class="flex w-full justify-end">
        <ChartExportToolbar container={containerEl} columns={exportColumns} rows={exportRows} filename={exportFilename} {locale} />
      </div>
    {/if}
    <svg viewBox="0 0 {renderWidth} {height}" width={renderWidth} height={height} class="h-auto max-w-full" role="img" aria-label="Waterfall chart">
      <line x1={padLeft} y1={y(0)} x2={renderWidth - padRight} y2={y(0)} stroke="var(--border)" />
      <text
        x={isRtl ? renderWidth - padRight + 6 : padLeft - 6}
        y={y(bounds.max) + 4}
        text-anchor={isRtl ? 'start' : 'end'}
        fill="var(--muted-foreground)"
        font-size="9"
      >
        {formatChartNumberLocale(bounds.max, locale)}
      </text>
      <text
        x={isRtl ? renderWidth - padRight + 6 : padLeft - 6}
        y={y(bounds.min)}
        text-anchor={isRtl ? 'start' : 'end'}
        fill="var(--muted-foreground)"
        font-size="9"
      >
        {formatChartNumberLocale(bounds.min, locale)}
      </text>
      {#each steps as step, index (step.label + '-' + index)}
        {@const left = barLeft(index)}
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
          role="button"
          tabindex="0"
          aria-label="{step.label}: {step.value}"
          class="cursor-pointer"
          onmouseenter={() => (hoveredIndex = index)}
          onmouseleave={() => (hoveredIndex = null)}
          onclick={() => onSelect?.(step, index)}
          onkeydown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onSelect?.(step, index);
            }
          }}
        >
          <title>{step.label}: {step.value}</title>
        </rect>
        {#if index < steps.length - 1}
          {@const connectorY = y(step.end)}
          {@const nextLeft = barLeft(index + 1)}
          <line
            x1={isRtl ? left : left + barWidth}
            y1={connectorY}
            x2={isRtl ? nextLeft + barWidth : nextLeft}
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
    {#if hoveredStep && hoveredIndex !== null}
      <ChartInteractiveOverlay
        visible
        x={barLeft(hoveredIndex) + barWidth / 2}
        y={16}
        containerWidth={renderWidth}
        rtl={isRtl}
        title={hoveredStep.label}
        items={[{
          name: hoveredStep.type === 'total' ? msg.total : hoveredStep.type === 'decrease' ? msg.decrease : msg.increase,
          value: hoveredStep.value,
          color: fill(hoveredStep.type),
        }]}
        {locale}
      />
    {/if}
    {#if showLegend}
      <ChartLegendContent payload={legendItems} {locale} {dir} paginate={false} />
    {/if}
    <ChartDataTable columns={exportColumns} rows={exportRows} {locale} />
  {/if}
</div>
