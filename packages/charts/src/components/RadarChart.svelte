<script lang="ts">
  import ChartTooltip from './ChartTooltip.svelte';
  import ChartStatusState from './ChartStatusState.svelte';
  import ChartExportToolbar from './ChartExportToolbar.svelte';
  import ChartDataTable from './ChartDataTable.svelte';
  import { CHART_PALETTE, observeChartWidth } from './chart-utils.js';
  import { chartMessages, formatChartNumberLocale } from './chart-i18n.js';

  interface Indicator {
    name: string;
    max?: number;
  }

  interface Series {
    name: string;
    values: number[];
    color?: string;
  }

  interface Props {
    indicators: Indicator[];
    series: Series[];
    size?: number;
    levels?: number;
    max?: number;
    showLegend?: boolean;
    showTooltip?: boolean;
    showExport?: boolean;
    exportFilename?: string;
    loading?: boolean;
    error?: string | boolean | Error | null;
    emptyText?: string;
    locale?: string;
    onSelect?: (payload: { series: string; indicator: string; value: number; index: number }) => void;
    class?: string;
  }

  let {
    indicators,
    series,
    size = 260,
    levels = 4,
    max: maxProp,
    showLegend = true,
    showTooltip = true,
    showExport = false,
    exportFilename = 'radar-chart',
    loading = false,
    error = null,
    emptyText,
    locale,
    onSelect,
    class: className = '',
  }: Props = $props();

  const msg = $derived(chartMessages(locale));
  let containerEl = $state<HTMLElement | null>(null);
  let measuredWidth = $state(0);
  let hiddenSeries = $state<Set<string>>(new Set());
  let hoveredPoint = $state<{ series: string; indicator: string; value: number; color: string } | null>(null);

  $effect(() => {
    if (!containerEl) return;
    return observeChartWidth(containerEl, (nextWidth) => {
      measuredWidth = nextWidth;
    });
  });

  const visibleSeries = $derived(series.filter((item) => !hiddenSeries.has(item.name)));
  const renderSize = $derived(measuredWidth > 0 ? Math.max(180, Math.min(measuredWidth, size)) : size);
  const center = $derived(renderSize / 2);
  const radius = $derived(renderSize / 2 - 34);
  const count = $derived(indicators.length);
  const globalMax = $derived(
    Math.max(1, ...series.flatMap((s) => s.values.filter(Number.isFinite))),
  );

  function indicatorMax(index: number): number {
    const ind = indicators[index];
    return ind?.max ?? maxProp ?? globalMax;
  }

  function point(index: number, ratio: number) {
    const angle = (-90 + (360 / Math.max(count, 1)) * index) * (Math.PI / 180);
    return {
      x: center + Math.cos(angle) * radius * ratio,
      y: center + Math.sin(angle) * radius * ratio,
    };
  }

  function polygon(ratio: number) {
    return indicators.map((_, i) => {
      const p = point(i, ratio);
      return `${p.x},${p.y}`;
    }).join(' ');
  }

  function seriesPolygon(values: number[]) {
    return indicators.map((_, i) => {
      const maxVal = indicatorMax(i);
      const ratio = Math.max(0, Math.min(1, (values[i] ?? 0) / (maxVal || 1)));
      const p = point(i, ratio);
      return `${p.x},${p.y}`;
    }).join(' ');
  }

  function toggleSeries(name: string): void {
    const next = new Set(hiddenSeries);
    if (next.has(name)) next.delete(name); else next.add(name);
    hiddenSeries = next;
  }

  const description = $derived(
    series.map((item) => `${item.name}: ${item.values.join(', ')}`).join('; '),
  );
  const exportColumns = $derived([msg.series, ...indicators.map((ind) => ind.name)]);
  const exportRows = $derived(
    visibleSeries.map((item) => [item.name, ...indicators.map((_, idx) => item.values[idx] ?? 0)]),
  );
</script>

<div bind:this={containerEl} class="relative inline-flex max-w-full flex-col items-center gap-3 {className}" data-svadmin-component="RadarChart">
  {#if loading || error || count === 0 || series.length === 0}
    <ChartStatusState {loading} {error} empty={count === 0 || series.length === 0} {emptyText} {locale} height={size} />
  {:else}
    {#if showExport}
      <div class="flex w-full justify-end">
        <ChartExportToolbar container={containerEl} columns={exportColumns} rows={exportRows} filename={exportFilename} {locale} />
      </div>
    {/if}
    <svg viewBox="0 0 {renderSize} {renderSize}" width={renderSize} height={renderSize} class="h-auto max-w-full" role="img" aria-label={description}>
      {#each Array.from({ length: levels }, (_, i) => (i + 1) / levels) as ratio (ratio)}
        <polygon
          points={polygon(ratio)}
          fill="none"
          stroke="var(--border)"
          stroke-width="1"
        />
      {/each}

      {#each indicators as indicator, i (indicator.name)}
        {@const end = point(i, 1)}
        <line x1={center} y1={center} x2={end.x} y2={end.y} stroke="var(--border)" stroke-width="1" />
        {@const label = point(i, 1.16)}
        <text
          x={label.x}
          y={label.y}
          text-anchor={label.x < center - 4 ? 'end' : label.x > center + 4 ? 'start' : 'middle'}
          dominant-baseline="middle"
          fill="var(--muted-foreground)"
          font-size="11"
        >
          {indicator.name}
        </text>
      {/each}

      {#each visibleSeries as item, index (item.name)}
        {@const color = item.color ?? CHART_PALETTE[index % CHART_PALETTE.length] ?? 'var(--chart-1)'}
        <polygon
          points={seriesPolygon(item.values)}
          fill={color}
          fill-opacity="0.16"
          stroke={color}
          stroke-width="2"
          stroke-linejoin="round"
        />
        {#each item.values as value, i (i)}
          {@const indicator = indicators[i]}
          {#if indicator}
            {@const maxVal = indicatorMax(i)}
            {@const p = point(i, Math.max(0, Math.min(1, value / (maxVal || 1))))}
            <!-- svelte-ignore a11y_no_static_element_interactions -->
            <circle
              cx={p.x}
              cy={p.y}
              r={hoveredPoint?.series === item.name && hoveredPoint?.indicator === indicator.name ? '4' : '2.5'}
              fill={color}
              class="cursor-pointer"
              onmouseenter={() => (hoveredPoint = { series: item.name, indicator: indicator.name, value, color })}
              onmouseleave={() => (hoveredPoint = null)}
              onclick={() => onSelect?.({ series: item.name, indicator: indicator.name, value, index: i })}
            >
              <title>{indicator.name}: {value}</title>
            </circle>
          {/if}
        {/each}
      {/each}
    </svg>
    {#if showTooltip && hoveredPoint}
      <div class="pointer-events-none absolute top-1 right-1 z-10">
        <ChartTooltip
          title={hoveredPoint.indicator}
          seriesName={hoveredPoint.series}
          value={formatChartNumberLocale(hoveredPoint.value, locale)}
          color={hoveredPoint.color}
        />
      </div>
    {/if}

    {#if showLegend}
      <div class="flex flex-wrap justify-center gap-x-3 gap-y-1" data-chart-legend>
        {#each series as item, index (item.name)}
          {@const hidden = hiddenSeries.has(item.name)}
          <button
            type="button"
            aria-pressed={!hidden}
            class="inline-flex items-center gap-1.5 rounded px-1.5 py-0.5 text-xs text-muted-foreground transition-opacity {hidden ? 'opacity-40 line-through' : 'hover:bg-muted'}"
            onclick={() => toggleSeries(item.name)}
          >
            <span
              class="h-2.5 w-2.5 rounded-full"
              style="background-color: {item.color ?? CHART_PALETTE[index % CHART_PALETTE.length]};"
            ></span>
            {item.name}
          </button>
        {/each}
      </div>
    {/if}
    <ChartDataTable columns={exportColumns} rows={exportRows} {locale} />
  {/if}
</div>
