<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import {
    getChartConfigResolver,
    resolveChartSeriesColor,
    resolveChartSeriesLabel,
    type ChartConfig,
  } from './chart-config.js';
  import { observeChartRtl, type ChartDir } from './chart-core-helpers.js';
  import { chartMessages, formatChartNumberLocale } from './chart-i18n.js';
  import { createLinearAxisScale } from './chart-scales.js';
  import { CHART_PALETTE } from './chart-utils.js';
  import ChartDataTable from './ChartDataTable.svelte';
  import ChartExportToolbar from './ChartExportToolbar.svelte';
  import ChartInteractiveOverlay from './ChartInteractiveOverlay.svelte';
  import ChartLegendContent from './ChartLegendContent.svelte';
  import ChartStatusState from './ChartStatusState.svelte';

  export type PictorialSymbol = 'roundRect' | 'circle' | 'diamond' | 'triangle' | 'star';

  export interface PictorialBarDatum {
    label: string;
    value: number;
    color?: string | undefined;
    symbol?: PictorialSymbol | undefined;
  }

  export interface PictorialBarSeriesItem {
    name: string;
    data: number[];
    color?: string | undefined;
    symbol?: PictorialSymbol | undefined;
  }

  export interface PictorialBarSelectPayload {
    label: string;
    series: string;
    value: number;
    categoryIndex: number;
    seriesIndex: number;
  }

  interface Props {
    data?: PictorialBarDatum[];
    categories?: string[];
    series?: PictorialBarSeriesItem[];
    config?: ChartConfig;
    symbol?: PictorialSymbol;
    symbolRepeat?: boolean;
    horizontal?: boolean;
    height?: number;
    width?: number;
    showTooltip?: boolean;
    showLegend?: boolean;
    showExport?: boolean;
    showDataTable?: boolean;
    exportFilename?: string;
    loading?: boolean;
    error?: string | boolean | Error | null;
    emptyText?: string;
    onretry?: () => void;
    onSelect?: (payload: PictorialBarSelectPayload) => void;
    locale?: string;
    dir?: ChartDir;
    format?: (value: number) => string;
    class?: string;
  }

  let {
    data = [],
    categories: categoriesProp,
    series: seriesProp,
    config: configProp,
    symbol = 'roundRect',
    symbolRepeat = true,
    horizontal = false,
    height = 280,
    width: initialWidth = 480,
    showTooltip = true,
    showLegend,
    showExport = false,
    showDataTable = false,
    exportFilename = 'pictorial-bar-chart',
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
  let hoveredBar = $state<{
    label: string;
    seriesName: string;
    value: number;
    color: string;
    x: number;
    y: number;
  } | null>(null);

  const normalizedCategories = $derived.by(() => {
    if (categoriesProp && categoriesProp.length > 0) return categoriesProp;
    return data.map((d) => d.label);
  });

  const normalizedSeries = $derived.by(() => {
    if (seriesProp && seriesProp.length > 0) {
      return seriesProp.map((s, idx) => ({
        key: s.name,
        label: resolveChartSeriesLabel(config, s.name, s.name),
        data: normalizedCategories.map((_, i) => Number(s.data[i] ?? 0)),
        color: s.color ?? resolveChartSeriesColor(config, s.name, idx) ?? CHART_PALETTE[idx % CHART_PALETTE.length],
        symbol: s.symbol ?? symbol,
      }));
    }
    return [
      {
        key: 'value',
        label: resolveChartSeriesLabel(config, 'value', msg.value),
        data: data.map((d) => Number(d.value ?? 0)),
        color: resolveChartSeriesColor(config, 'value', 0) ?? CHART_PALETTE[0],
        symbol,
      },
    ];
  });

  const isMultiSeries = $derived(normalizedSeries.length > 1);
  const hasData = $derived(
    normalizedCategories.length > 0 && normalizedSeries.some((s) => s.data.length > 0),
  );

  const margins = $derived(
    horizontal
      ? { top: 16, right: isRtl ? 76 : 20, bottom: 32, left: isRtl ? 20 : 76 }
      : { top: 16, right: isRtl ? 44 : 16, bottom: 34, left: isRtl ? 16 : 44 },
  );
  const plotWidth = $derived(Math.max(40, width - margins.left - margins.right));
  const plotHeight = $derived(Math.max(40, height - margins.top - margins.bottom));

  const valueRange = $derived<[number, number]>(
    horizontal
      ? isRtl
        ? [margins.left + plotWidth, margins.left]
        : [margins.left, margins.left + plotWidth]
      : [margins.top + plotHeight, margins.top],
  );

  const valueScaleInfo = $derived.by(() => {
    const vals = normalizedSeries.flatMap((s) => s.data).filter((v) => Number.isFinite(v));
    return createLinearAxisScale(vals, valueRange, {
      includeZero: true,
      paddingRatio: 0.08,
      tickCount: 5,
    });
  });

  const catSpan = $derived((horizontal ? plotHeight : plotWidth) / Math.max(normalizedCategories.length, 1));
  const subSpan = $derived((catSpan * 0.76) / Math.max(normalizedSeries.length, 1));
  const barThickness = $derived(Math.min(28, Math.max(8, subSpan * 0.75)));

  function scaleVal(v: number): number {
    return valueScaleInfo.scale(v);
  }

  const baselinePos = $derived(scaleVal(0));

  function catCenter(catIdx: number, sIdx: number): number {
    const orderedIdx = !horizontal && isRtl ? Math.max(0, normalizedCategories.length - 1 - catIdx) : catIdx;
    const baseStart = horizontal ? margins.top : margins.left;
    const start = baseStart + catSpan * orderedIdx;
    const groupWidth = subSpan * normalizedSeries.length;
    const offset = (catSpan - groupWidth) / 2;
    return start + offset + subSpan * sIdx + subSpan / 2;
  }

  function catLabelCenter(catIdx: number): number {
    const orderedIdx = !horizontal && isRtl ? Math.max(0, normalizedCategories.length - 1 - catIdx) : catIdx;
    const baseStart = horizontal ? margins.top : margins.left;
    return baseStart + catSpan * orderedIdx + catSpan / 2;
  }

  function starPolygonPoints(cx: number, cy: number, rOuter: number, rInner: number): string {
    const pts: string[] = [];
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? rOuter : rInner;
      const angle = (Math.PI / 5) * i - Math.PI / 2;
      pts.push(`${(cx + r * Math.cos(angle)).toFixed(2)},${(cy + r * Math.sin(angle)).toFixed(2)}`);
    }
    return pts.join(' ');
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
    normalizedSeries.map((s) => ({ value: s.label, dataKey: s.key, color: s.color })),
  );
  const shouldShowLegend = $derived(showLegend ?? isMultiSeries);
  const exportColumns = $derived([msg.category, ...normalizedSeries.map((s) => s.label)]);
  const exportRows = $derived(
    normalizedCategories.map((cat, idx) => [cat, ...normalizedSeries.map((s) => s.data[idx] ?? 0)]),
  );
</script>

<div
  bind:this={host}
  dir={isRtl ? 'rtl' : dir}
  class="relative {className}"
  style={`width:100%;min-height:${height}px`}
  data-svadmin-component="PictorialBarChart"
>
  {#if loading || error || !hasData}
    <ChartStatusState
      {loading}
      {error}
      empty={!hasData}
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
    <svg viewBox={`0 0 ${width} ${height}`} width="100%" {height} role="img" aria-label="Pictorial bar chart">
      {#each valueScaleInfo.ticks as tick (tick)}
        {@const pos = scaleVal(tick)}
        {#if horizontal}
          <line x1={pos} y1={margins.top} x2={pos} y2={height - margins.bottom} stroke="var(--border)" stroke-width="1" />
          <text x={pos} y={height - 10} text-anchor="middle" fill="var(--muted-foreground)" font-size="9">
            {fmt(tick)}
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
            {fmt(tick)}
          </text>
        {/if}
      {/each}

      {#each normalizedCategories as cat, catIdx (cat)}
        {@const catPos = catLabelCenter(catIdx)}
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
          <text x={catPos} y={height - 12} text-anchor="middle" fill="var(--muted-foreground)" font-size="10">
            {cat}
          </text>
        {/if}

        {#each normalizedSeries as s, sIdx (`${cat}-${s.key}`)}
          {@const val = s.data[catIdx] ?? 0}
          {@const datumColor = (!seriesProp && data[catIdx]?.color) ? data[catIdx].color : s.color}
          {@const datumSymbol = (!seriesProp && data[catIdx]?.symbol) ? data[catIdx].symbol : s.symbol}
          {@const center = catCenter(catIdx, sIdx)}
          {@const endPos = scaleVal(val)}
          {@const spanLen = Math.abs(endPos - baselinePos)}
          {@const unitStep = 10}
          {@const repeatCount = symbolRepeat ? Math.max(1, Math.round(spanLen / unitStep)) : 1}
          {@const dirSign = endPos >= baselinePos ? 1 : -1}
          <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
          <g
            role={onSelect ? 'button' : 'group'}
            tabindex={onSelect ? 0 : undefined}
            aria-label={`${cat} (${s.label}): ${fmt(val)}`}
            class={onSelect ? 'cursor-pointer' : undefined}
            onmouseenter={() => {
              hoveredBar = {
                label: cat,
                seriesName: s.label,
                value: val,
                color: datumColor,
                x: horizontal ? endPos : center,
                y: horizontal ? center : endPos,
              };
            }}
            onmouseleave={() => (hoveredBar = null)}
            onclick={() =>
              onSelect?.({
                label: cat,
                series: s.label,
                value: val,
                categoryIndex: catIdx,
                seriesIndex: sIdx,
              })}
            onkeydown={(e) => {
              if (onSelect && (e.key === 'Enter' || e.key === ' ')) {
                e.preventDefault();
                onSelect({
                  label: cat,
                  series: s.label,
                  value: val,
                  categoryIndex: catIdx,
                  seriesIndex: sIdx,
                });
              }
            }}
          >
            <title>{cat} ({s.label}): {fmt(val)}</title>
            {#if symbolRepeat}
              {#each Array.from({ length: repeatCount }, (_, i) => i) as cellIdx (`${catIdx}-${sIdx}-${cellIdx}`)}
                {@const stepCoord = baselinePos + dirSign * (cellIdx * unitStep + unitStep * 0.45)}
                {@const cx = horizontal ? stepCoord : center}
                {@const cy = horizontal ? center : stepCoord}
                {@const r = Math.min(barThickness * 0.42, unitStep * 0.42)}
                {#if datumSymbol === 'circle'}
                  <circle {cx} {cy} {r} fill={datumColor} fill-opacity="0.88" />
                {:else if datumSymbol === 'diamond'}
                  <polygon
                    points={`${cx},${cy - r} ${cx + r},${cy} ${cx},${cy + r} ${cx - r},${cy}`}
                    fill={datumColor}
                    fill-opacity="0.88"
                  />
                {:else if datumSymbol === 'triangle'}
                  <polygon
                    points={`${cx},${cy - r} ${cx + r},${cy + r} ${cx - r},${cy + r}`}
                    fill={datumColor}
                    fill-opacity="0.88"
                  />
                {:else if datumSymbol === 'star'}
                  <polygon points={starPolygonPoints(cx, cy, r * 1.15, r * 0.5)} fill={datumColor} fill-opacity="0.88" />
                {:else}
                  <rect
                    x={horizontal ? cx - unitStep * 0.35 : cx - barThickness * 0.42}
                    y={horizontal ? cy - barThickness * 0.42 : cy - unitStep * 0.35}
                    width={horizontal ? unitStep * 0.7 : barThickness * 0.84}
                    height={horizontal ? barThickness * 0.84 : unitStep * 0.7}
                    rx="2"
                    fill={datumColor}
                    fill-opacity="0.88"
                  />
                {/if}
              {/each}
            {:else}
              {@const boxStart = Math.min(baselinePos, endPos)}
              {@const boxSpan = Math.max(2, spanLen)}
              {#if datumSymbol === 'triangle'}
                <polygon
                  points={horizontal
                    ? `${baselinePos},${center - barThickness / 2} ${endPos},${center} ${baselinePos},${center + barThickness / 2}`
                    : `${center},${endPos} ${center + barThickness / 2},${baselinePos} ${center - barThickness / 2},${baselinePos}`}
                  fill={datumColor}
                  fill-opacity="0.85"
                />
              {:else}
                <rect
                  x={horizontal ? boxStart : center - barThickness / 2}
                  y={horizontal ? center - barThickness / 2 : boxStart}
                  width={horizontal ? boxSpan : barThickness}
                  height={horizontal ? barThickness : boxSpan}
                  rx={datumSymbol === 'circle' ? barThickness / 2 : 3}
                  fill={datumColor}
                  fill-opacity="0.85"
                />
              {/if}
            {/if}
          </g>
        {/each}
      {/each}
    </svg>
    {#if showTooltip && hoveredBar}
      <ChartInteractiveOverlay
        visible
        x={hoveredBar.x}
        y={hoveredBar.y}
        containerWidth={width}
        containerHeight={height}
        {config}
        title={hoveredBar.label}
        items={[{ name: hoveredBar.seriesName, value: fmt(hoveredBar.value), color: hoveredBar.color }]}
        {locale}
      />
    {/if}
    {#if showDataTable || showExport}
      <ChartDataTable columns={exportColumns} rows={exportRows} {locale} />
    {/if}
  {/if}
</div>
