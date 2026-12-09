<script lang="ts">
  import ChartTooltipContent from './ChartTooltipContent.svelte';
  import ChartLegendContent from './ChartLegendContent.svelte';
  import ChartStatusState from './ChartStatusState.svelte';
  import ChartExportToolbar from './ChartExportToolbar.svelte';
  import ChartDataTable from './ChartDataTable.svelte';
  import { observeChartWidth } from './chart-utils.js';
  import { chartMessages, formatChartNumberLocale } from './chart-i18n.js';
  import { getChartConfigResolver, type ChartConfig } from './chart-config.js';
  import { resolveSeriesMeta, type ChartDir } from './chart-core-helpers.js';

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
    config?: ChartConfig | undefined;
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
    onretry?: (() => void) | undefined;
    locale?: string;
    dir?: ChartDir;
    onSelect?: (payload: { series: string; indicator: string; value: number; index: number }) => void;
    class?: string;
  }

  let {
    indicators,
    series,
    config: configProp,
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
    onretry,
    locale,
    dir,
    onSelect,
    class: className = '',
  }: Props = $props();

  const readContextConfig = getChartConfigResolver();
  const config = $derived(configProp ?? readContextConfig());
  const msg = $derived(chartMessages(locale));
  let containerEl = $state<HTMLElement | null>(null);
  let measuredWidth = $state(0);
  let hiddenSeries = $state<Set<string>>(new Set());
  let hoveredPoint = $state<{ seriesKey: string; series: string; indicator: string; value: number; color: string } | null>(null);

  $effect(() => {
    if (!containerEl) return;
    return observeChartWidth(containerEl, (nextWidth) => {
      measuredWidth = nextWidth;
    });
  });

  const visibleSeries = $derived(series.filter((item) => !hiddenSeries.has(item.name)));
  const renderSize = $derived(measuredWidth > 0 ? Math.max(180, Math.min(measuredWidth, size)) : size);
  const center = $derived(renderSize / 2);
  const radius = $derived(Math.max(24, renderSize / 2 - 34));
  const count = $derived(indicators.length);
  const globalMax = $derived(
    Math.max(1, ...series.flatMap((s) => s.values.filter(Number.isFinite))),
  );

  function seriesMeta(item: Series, index: number): { color: string; label: string } {
    return resolveSeriesMeta(config, item.name, index, item.color);
  }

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
      const raw = values[i] ?? 0;
      const safe = Number.isFinite(raw) ? raw : 0;
      const ratio = Math.max(0, Math.min(1, safe / (maxVal || 1)));
      const p = point(i, ratio);
      return `${p.x},${p.y}`;
    }).join(' ');
  }

  function toggleSeries(name: string): void {
    const next = new Set(hiddenSeries);
    if (next.has(name)) next.delete(name); else next.add(name);
    hiddenSeries = next;
  }

  const legendItems = $derived(
    series.map((item, idx) => {
      const meta = seriesMeta(item, idx);
      return {
        dataKey: item.name,
        value: meta.label,
        color: meta.color,
      };
    }),
  );

  const description = $derived(
    series.map((item) => `${seriesMeta(item, 0).label}: ${item.values.join(', ')}`).join('; '),
  );
  const exportColumns = $derived([msg.series, ...indicators.map((ind) => ind.name)]);
  const exportRows = $derived(
    visibleSeries.map((item, idx) => [seriesMeta(item, idx).label, ...indicators.map((_, i) => item.values[i] ?? 0)]),
  );
</script>

<div bind:this={containerEl} class="relative inline-flex max-w-full flex-col items-center gap-3 {className}" data-svadmin-component="RadarChart" {dir}>
  {#if loading || error || count === 0 || series.length === 0}
    <ChartStatusState {loading} {error} empty={count === 0 || series.length === 0} {emptyText} {onretry} {locale} height={size} />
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

      {#each indicators as indicator, i (indicator.name + '-' + i)}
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

      {#each visibleSeries as item, index (item.name + '-' + index)}
        {@const meta = seriesMeta(item, index)}
        <polygon
          points={seriesPolygon(item.values)}
          fill={meta.color}
          fill-opacity="0.16"
          stroke={meta.color}
          stroke-width="2"
          stroke-linejoin="round"
        />
        {#each item.values as rawVal, i (i)}
          {@const indicator = indicators[i]}
          {#if indicator}
            {@const value = Number.isFinite(rawVal) ? rawVal : 0}
            {@const maxVal = indicatorMax(i)}
            {@const p = point(i, Math.max(0, Math.min(1, value / (maxVal || 1))))}
            <circle
              cx={p.x}
              cy={p.y}
              r={hoveredPoint?.seriesKey === item.name && hoveredPoint?.indicator === indicator.name ? '4' : '2.5'}
              fill={meta.color}
              role="button"
              tabindex="0"
              aria-label={`${meta.label} · ${indicator.name}: ${value}`}
              class="cursor-pointer"
              onmouseenter={() => (hoveredPoint = { seriesKey: item.name, series: meta.label, indicator: indicator.name, value, color: meta.color })}
              onmouseleave={() => (hoveredPoint = null)}
              onclick={() => onSelect?.({ series: item.name, indicator: indicator.name, value, index: i })}
              onkeydown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelect?.({ series: item.name, indicator: indicator.name, value, index: i });
                }
              }}
            >
              <title>{indicator.name}: {value}</title>
            </circle>
          {/if}
        {/each}
      {/each}
    </svg>
    {#if showTooltip && hoveredPoint}
      <div class="pointer-events-none absolute top-1 end-1 z-10">
        <ChartTooltipContent
          active={true}
          {config}
          label={hoveredPoint.indicator}
          payload={[{
            dataKey: hoveredPoint.seriesKey,
            name: hoveredPoint.series,
            value: formatChartNumberLocale(hoveredPoint.value, locale),
            color: hoveredPoint.color,
          }]}
          {locale}
          {dir}
        />
      </div>
    {/if}

    {#if showLegend}
      <ChartLegendContent
        payload={legendItems}
        {config}
        hiddenKeys={hiddenSeries}
        onToggle={toggleSeries}
        {locale}
        {dir}
      />
    {/if}
    <ChartDataTable columns={exportColumns} rows={exportRows} {locale} />
  {/if}
</div>
