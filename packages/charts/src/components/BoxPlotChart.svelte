<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import type { BoxPlotGroup, BoxPlotSeriesInput, BoxPlotStats } from './boxplot.js';
  import { chartMessages, formatChartNumberLocale } from './chart-i18n.js';
  import { createLinearAxisScale } from './chart-scales.js';
  import { getChartConfigResolver, resolveChartSeriesColor, type ChartConfig } from './chart-config.js';
  import { observeChartRtl, type ChartDir } from './chart-core-helpers.js';
  import { CHART_PALETTE } from './chart-utils.js';
  import ChartInteractiveOverlay from './ChartInteractiveOverlay.svelte';
  import ChartLegendContent from './ChartLegendContent.svelte';
  import ChartStatusState from './ChartStatusState.svelte';
  import ChartExportToolbar from './ChartExportToolbar.svelte';
  import ChartDataTable from './ChartDataTable.svelte';

  interface Props {
    data?: BoxPlotGroup[];
    series?: BoxPlotSeriesInput[];
    config?: ChartConfig;
    height?: number;
    width?: number;
    horizontal?: boolean;
    showOutliers?: boolean;
    showMean?: boolean;
    showLegend?: boolean;
    showTooltip?: boolean;
    showExport?: boolean;
    showDataTable?: boolean;
    exportFilename?: string;
    loading?: boolean;
    error?: string | boolean | Error | null;
    emptyText?: string;
    onretry?: () => void;
    onSelect?: (stat: BoxPlotStats) => void;
    locale?: string;
    dir?: ChartDir;
    format?: (value: number) => string;
    class?: string;
  }

  let {
    data = [],
    series,
    config: configProp,
    height = 280,
    width: initialWidth = 480,
    horizontal = false,
    showOutliers = true,
    showMean = true,
    showLegend,
    showTooltip = true,
    showExport = false,
    showDataTable = false,
    exportFilename = 'boxplot-chart',
    loading = false,
    error = null,
    emptyText,
    onretry,
    onSelect,
    locale,
    dir,
    format,
    class: className = '',
  }: Props = $props();

  const readContextConfig = getChartConfigResolver();
  const config = $derived(configProp ?? readContextConfig());
  const msg = $derived(chartMessages(locale));
  const fmt = $derived(format ?? ((value: number) => formatChartNumberLocale(value, locale)));

  let host = $state<HTMLDivElement | null>(null);
  let width = $state(untrack(() => initialWidth));
  let isRtl = $state(false);
  let hoveredBox = $state<{ stat: BoxPlotStats; x: number; y: number } | null>(null);
  const margins = $derived(
    horizontal
      ? { top: 16, right: isRtl ? 72 : 20, bottom: 32, left: isRtl ? 20 : 72 }
      : { top: 16, right: isRtl ? 44 : 16, bottom: 32, left: isRtl ? 16 : 44 },
  );
  const plotWidth = $derived(Math.max(40, width - margins.left - margins.right));
  const plotHeight = $derived(Math.max(40, height - margins.top - margins.bottom));

  function quantile(sorted: number[], q: number): number {
    if (sorted.length === 0) return 0;
    const position = (sorted.length - 1) * q;
    const base = Math.floor(position);
    const rest = position - base;
    const next = sorted[base + 1];
    return next === undefined ? sorted[base] ?? 0 : (sorted[base] ?? 0) + rest * (next - (sorted[base] ?? 0));
  }

  function computeStat(
    group: BoxPlotGroup,
    colorIndex: number,
    seriesName?: string,
    seriesColor?: string,
  ): BoxPlotStats {
    const sorted = [...group.values].filter((v) => Number.isFinite(v)).sort((a, b) => a - b);
    const q1 = quantile(sorted, 0.25);
    const q3 = quantile(sorted, 0.75);
    const iqr = q3 - q1;
    const low = q1 - iqr * 1.5;
    const high = q3 + iqr * 1.5;
    const inside = sorted.filter((value) => value >= low && value <= high);
    const mean = sorted.length > 0 ? sorted.reduce((acc, v) => acc + v, 0) / sorted.length : undefined;
    const resolvedColor =
      group.color ??
      seriesColor ??
      resolveChartSeriesColor(config, seriesName ?? group.label, colorIndex) ??
      CHART_PALETTE[colorIndex % CHART_PALETTE.length];
    return {
      label: group.label,
      q1,
      median: quantile(sorted, 0.5),
      q3,
      min: inside[0] ?? sorted[0] ?? 0,
      max: inside[inside.length - 1] ?? sorted[sorted.length - 1] ?? 0,
      mean,
      seriesName,
      outliers: sorted.filter((value) => value < low || value > high),
      color: resolvedColor,
    };
  }

  const normalizedSeries = $derived.by(() => {
    if (series && series.length > 0) {
      return series;
    }
    return [{ name: '', data }];
  });

  const isMultiSeries = $derived(normalizedSeries.length > 1);
  const categories = $derived.by(() => {
    const seen = new Set<string>();
    const labels: string[] = [];
    for (const s of normalizedSeries) {
      for (const item of s.data) {
        if (!seen.has(item.label)) {
          seen.add(item.label);
          labels.push(item.label);
        }
      }
    }
    return labels;
  });

  const seriesEntries = $derived.by(() =>
    normalizedSeries.map((s, sIndex) => {
      const byLabel = new Map(s.data.map((item) => [item.label, item]));
      const fallbackColor =
        s.color ?? (s.name ? resolveChartSeriesColor(config, s.name, sIndex) : undefined);
      return {
        name: s.name,
        color: fallbackColor ?? CHART_PALETTE[sIndex % CHART_PALETTE.length],
        statsByLabel: new Map(
          categories.map((cat, catIndex) => {
            const grp = byLabel.get(cat);
            return [
              cat,
              grp
                ? computeStat(
                    grp,
                    isMultiSeries ? sIndex : catIndex,
                    s.name || undefined,
                    fallbackColor,
                  )
                : null,
            ];
          }),
        ),
      };
    }),
  );

  const flatStats = $derived.by<BoxPlotStats[]>(() => {
    const out: BoxPlotStats[] = [];
    for (const entry of seriesEntries) {
      for (const cat of categories) {
        const st = entry.statsByLabel.get(cat);
        if (st) out.push(st);
      }
    }
    return out;
  });

  const valueRange = $derived<[number, number]>(
    horizontal
      ? isRtl
        ? [margins.left + plotWidth, margins.left]
        : [margins.left, margins.left + plotWidth]
      : [margins.top + plotHeight, margins.top],
  );

  const valueScaleInfo = $derived.by(() => {
    const values = flatStats.flatMap((item) => [
      item.min,
      item.max,
      ...(showOutliers ? item.outliers : []),
    ]);
    return createLinearAxisScale(values, valueRange, {
      includeZero: false,
      paddingRatio: 0.08,
      tickCount: 5,
    });
  });

  const categorySpan = $derived(
    (horizontal ? plotHeight : plotWidth) / Math.max(categories.length, 1),
  );
  const subSpan = $derived((categorySpan * 0.78) / Math.max(seriesEntries.length, 1));
  const boxThickness = $derived(Math.min(48, Math.max(8, subSpan * 0.72)));

  function scaleVal(value: number): number {
    return valueScaleInfo.scale(value);
  }

  function categoryCenter(catIndex: number, seriesIndex: number): number {
    const orderedIdx = !horizontal && isRtl ? Math.max(0, categories.length - 1 - catIndex) : catIndex;
    const baseStart = horizontal ? margins.top : margins.left;
    const catStart = baseStart + categorySpan * orderedIdx;
    const groupWidth = subSpan * seriesEntries.length;
    const groupOffset = (categorySpan - groupWidth) / 2;
    return catStart + groupOffset + subSpan * seriesIndex + subSpan / 2;
  }

  function categoryLabelCenter(catIndex: number): number {
    const orderedIdx = !horizontal && isRtl ? Math.max(0, categories.length - 1 - catIndex) : catIndex;
    const baseStart = horizontal ? margins.top : margins.left;
    return baseStart + categorySpan * orderedIdx + categorySpan / 2;
  }

  onMount(() => {
    const cleanups: Array<() => void> = [];
    if (host && typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(([entry]) => {
        if (entry && entry.contentRect.width > 0) width = entry.contentRect.width;
      });
      observer.observe(host);
      cleanups.push(() => observer.disconnect());
    }
    if (host) {
      cleanups.push(observeChartRtl(host, () => dir, (rtl) => (isRtl = rtl)));
    }
    return () => cleanups.forEach((fn) => fn());
  });

  const legendItems = $derived(
    seriesEntries
      .filter((s) => Boolean(s.name))
      .map((s) => ({ value: s.name, dataKey: s.name, color: s.color })),
  );
  const shouldShowLegend = $derived(showLegend ?? isMultiSeries);

  const exportColumns = $derived(
    isMultiSeries
      ? [msg.series, msg.category, 'Min', 'Q1', msg.median, 'Q3', 'Max']
      : [msg.category, 'Min', 'Q1', msg.median, 'Q3', 'Max'],
  );
  const exportRows = $derived(
    flatStats.map((s) =>
      isMultiSeries
        ? [s.seriesName ?? '', s.label, s.min, s.q1, s.median, s.q3, s.max]
        : [s.label, s.min, s.q1, s.median, s.q3, s.max],
    ),
  );
</script>

<div
  bind:this={host}
  dir={isRtl ? 'rtl' : dir}
  class="relative {className}"
  style={`width:100%;min-height:${height}px`}
  data-svadmin-component="BoxPlotChart"
>
  {#if loading || error || flatStats.length === 0}
    <ChartStatusState
      {loading}
      {error}
      empty={flatStats.length === 0}
      {emptyText}
      {onretry}
      {locale}
      {height}
    />
  {:else}
    {#if showExport}
      <div class="mb-1 flex w-full justify-end">
        <ChartExportToolbar container={host} columns={exportColumns} rows={exportRows} filename={exportFilename} {locale} />
      </div>
    {/if}
    {#if shouldShowLegend && legendItems.length > 0}
      <div class="mb-1">
        <ChartLegendContent payload={legendItems} {config} {locale} dir={isRtl ? 'rtl' : dir} />
      </div>
    {/if}
    <svg viewBox={`0 0 ${width} ${height}`} width="100%" {height} role="img" aria-label="Box plot">
      {#each valueScaleInfo.ticks as value (value)}
        {@const pos = scaleVal(value)}
        {#if horizontal}
          <line x1={pos} y1={margins.top} x2={pos} y2={height - margins.bottom} stroke="var(--border)" stroke-width="1" />
          <text x={pos} y={height - 10} text-anchor="middle" fill="var(--muted-foreground)" font-size="9">
            {fmt(value)}
          </text>
        {:else}
          {@const axisX = isRtl ? width - margins.right : margins.left}
          <line x1={margins.left} y1={pos} x2={width - margins.right} y2={pos} stroke="var(--border)" stroke-width="1" />
          <text
            x={isRtl ? axisX + 6 : axisX - 6}
            y={pos}
            text-anchor={isRtl ? 'start' : 'end'}
            dominant-baseline="middle"
            fill="var(--muted-foreground)"
            font-size="9"
          >
            {fmt(value)}
          </text>
        {/if}
      {/each}

      {#each categories as cat, catIndex (cat)}
        {@const catPos = categoryLabelCenter(catIndex)}
        {#if horizontal}
          <text
            x={isRtl ? width - margins.right + 8 : margins.left - 8}
            y={catPos}
            text-anchor={isRtl ? 'start' : 'end'}
            dominant-baseline="middle"
            fill="var(--muted-foreground)"
            font-size="10"
          >
            {cat}
          </text>
        {:else}
          <text x={catPos} y={height - 10} text-anchor="middle" fill="var(--muted-foreground)" font-size="10">
            {cat}
          </text>
        {/if}

        {#each seriesEntries as sEntry, sIndex (`${cat}-${sEntry.name || sIndex}`)}
          {@const item = sEntry.statsByLabel.get(cat)}
          {#if item}
            {@const center = categoryCenter(catIndex, sIndex)}
            {@const color = item.color ?? CHART_PALETTE[0]}
            {@const minPos = scaleVal(item.min)}
            {@const q1Pos = scaleVal(item.q1)}
            {@const medPos = scaleVal(item.median)}
            {@const q3Pos = scaleVal(item.q3)}
            {@const maxPos = scaleVal(item.max)}
            {@const meanPos = item.mean !== undefined ? scaleVal(item.mean) : undefined}
            {@const tipX = horizontal ? Math.max(q1Pos, q3Pos) : center}
            {@const tipY = horizontal ? center : Math.min(q1Pos, q3Pos)}
            <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
            <g
              role={onSelect ? 'button' : 'group'}
              tabindex={onSelect ? 0 : undefined}
              aria-label={item.seriesName ? `${item.seriesName} - ${item.label}` : item.label}
              class={onSelect ? 'cursor-pointer' : undefined}
              onmouseenter={() => (hoveredBox = { stat: item, x: tipX, y: tipY })}
              onmouseleave={() => (hoveredBox = null)}
              onclick={() => onSelect?.(item)}
              onkeydown={(e) => {
                if (onSelect && (e.key === 'Enter' || e.key === ' ')) {
                  e.preventDefault();
                  onSelect(item);
                }
              }}
            >
              <title>
                {item.seriesName ? `${item.seriesName} · ` : ''}{item.label}: min {fmt(item.min)}, Q1 {fmt(item.q1)}, median {fmt(item.median)}, Q3 {fmt(item.q3)}, max {fmt(item.max)}
              </title>
              {#if horizontal}
                <line x1={minPos} y1={center} x2={q1Pos} y2={center} stroke={color} stroke-width="1.5" />
                <line x1={q3Pos} y1={center} x2={maxPos} y2={center} stroke={color} stroke-width="1.5" />
                <line x1={minPos} y1={center - boxThickness * 0.25} x2={minPos} y2={center + boxThickness * 0.25} stroke={color} stroke-width="1.5" />
                <line x1={maxPos} y1={center - boxThickness * 0.25} x2={maxPos} y2={center + boxThickness * 0.25} stroke={color} stroke-width="1.5" />
                <rect
                  x={Math.min(q1Pos, q3Pos)}
                  y={center - boxThickness / 2}
                  width={Math.max(1, Math.abs(q3Pos - q1Pos))}
                  height={boxThickness}
                  rx="2"
                  fill={color}
                  fill-opacity="0.22"
                  stroke={color}
                  stroke-width="1.5"
                />
                <line x1={medPos} y1={center - boxThickness / 2} x2={medPos} y2={center + boxThickness / 2} stroke={color} stroke-width="2.5" />
                {#if showMean && meanPos !== undefined}
                  <polygon
                    points={`${meanPos},${center - 3.5} ${meanPos + 3.5},${center} ${meanPos},${center + 3.5} ${meanPos - 3.5},${center}`}
                    fill={color}
                    stroke="var(--background)"
                    stroke-width="1"
                  />
                {/if}
                {#if showOutliers}
                  {#each item.outliers as outlier, outlierIdx (`${catIndex}-${sIndex}-${outlierIdx}-${outlier}`)}
                    <circle cx={scaleVal(outlier)} cy={center + ((outlierIdx % 3) - 1) * 4} r="2.5" fill={color} fill-opacity="0.7" />
                  {/each}
                {/if}
              {:else}
                <line x1={center} y1={minPos} x2={center} y2={q1Pos} stroke={color} stroke-width="1.5" />
                <line x1={center} y1={q3Pos} x2={center} y2={maxPos} stroke={color} stroke-width="1.5" />
                <line x1={center - boxThickness * 0.25} y1={minPos} x2={center + boxThickness * 0.25} y2={minPos} stroke={color} stroke-width="1.5" />
                <line x1={center - boxThickness * 0.25} y1={maxPos} x2={center + boxThickness * 0.25} y2={maxPos} stroke={color} stroke-width="1.5" />
                <rect
                  x={center - boxThickness / 2}
                  y={Math.min(q1Pos, q3Pos)}
                  width={boxThickness}
                  height={Math.max(1, Math.abs(q1Pos - q3Pos))}
                  rx="2"
                  fill={color}
                  fill-opacity="0.22"
                  stroke={color}
                  stroke-width="1.5"
                />
                <line x1={center - boxThickness / 2} y1={medPos} x2={center + boxThickness / 2} y2={medPos} stroke={color} stroke-width="2.5" />
                {#if showMean && meanPos !== undefined}
                  <polygon
                    points={`${center},${meanPos - 3.5} ${center + 3.5},${meanPos} ${center},${meanPos + 3.5} ${center - 3.5},${meanPos}`}
                    fill={color}
                    stroke="var(--background)"
                    stroke-width="1"
                  />
                {/if}
                {#if showOutliers}
                  {#each item.outliers as outlier, outlierIdx (`${catIndex}-${sIndex}-${outlierIdx}-${outlier}`)}
                    <circle cx={center + ((outlierIdx % 3) - 1) * 4} cy={scaleVal(outlier)} r="2.5" fill={color} fill-opacity="0.7" />
                  {/each}
                {/if}
              {/if}
            </g>
          {/if}
        {/each}
      {/each}
    </svg>
    {#if showTooltip && hoveredBox}
      {@const hoveredColor = hoveredBox.stat.color ?? CHART_PALETTE[0]}
      <ChartInteractiveOverlay
        visible
        x={hoveredBox.x}
        y={hoveredBox.y}
        containerWidth={width}
        containerHeight={height}
        {config}
        title={hoveredBox.stat.seriesName ? `${hoveredBox.stat.label} (${hoveredBox.stat.seriesName})` : hoveredBox.stat.label}
        items={[
          { name: 'Q1 / Q3', value: `${fmt(hoveredBox.stat.q1)} / ${fmt(hoveredBox.stat.q3)}`, color: hoveredColor },
          { name: msg.median, value: fmt(hoveredBox.stat.median), color: hoveredColor },
          ...(hoveredBox.stat.mean !== undefined
            ? [{ name: 'Mean', value: fmt(hoveredBox.stat.mean), color: hoveredColor }]
            : []),
        ]}
        {locale}
      />
    {/if}
    {#if showDataTable || showExport}
      <ChartDataTable columns={exportColumns} rows={exportRows} {locale} />
    {/if}
  {/if}
</div>
