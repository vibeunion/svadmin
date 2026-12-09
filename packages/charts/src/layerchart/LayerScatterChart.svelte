<script lang="ts">
  import type { Snippet } from 'svelte';
  import { scaleLinear, scaleSqrt } from 'd3-scale';
  import { Axis, Canvas, Chart, Grid, Highlight, Points, Svg } from 'layerchart';
  import { CANVAS_FAST_PATH_THRESHOLD, resolveCanvasColor } from '../components/chart-decimation.js';
  import { observeChartRtl, type ChartDir } from '../components/chart-core-helpers.js';
  import LayerChartContainer from './LayerChartContainer.svelte';
  import LayerChartLegend from './LayerChartLegend.svelte';
  import LayerChartTooltip from './LayerChartTooltip.svelte';
  import { resolveLayerChartColor, type LayerChartConfig } from './config.js';
  import type { ChartLegendItem } from '../components/ChartLegendContent.svelte';
  import {
    decimateLayerCartesianData,
    resolveLayerRenderer,
    type LayerRenderer,
  } from './layer-helpers.js';

  export interface LayerScatterDatum {
    x: number;
    y: number;
    r?: number | undefined;
    label?: string | undefined;
    series?: string | undefined;
    [key: string]: unknown;
  }

  interface Props {
    id?: string | undefined;
    data: LayerScatterDatum[];
    xKey?: string | undefined;
    yKey?: string | undefined;
    rKey?: string | undefined;
    seriesKey?: string | undefined;
    config?: LayerChartConfig | undefined;
    theme?: 'light' | 'dark' | undefined;
    colorScheme?: 'light' | 'dark' | undefined;
    title?: string | undefined;
    description?: string | undefined;
    actions?: Snippet | undefined;
    showExport?: boolean | undefined;
    exportFilename?: string | undefined;
    showDataTable?: boolean | undefined;
    showBrush?: boolean | undefined;
    brushRange?: [number, number] | null | undefined;
    onBrushChange?: ((range: [number, number] | null) => void) | undefined;
    dir?: ChartDir | undefined;
    bordered?: boolean | undefined;
    onretry?: (() => void) | undefined;
    onSelect?: ((datum: LayerScatterDatum) => void) | undefined;
    width?: number | undefined;
    height?: number | undefined;
    ssr?: boolean | undefined;
    renderer?: LayerRenderer | undefined;
    decimateThreshold?: number | undefined;
    pointRadius?: number | undefined;
    showGrid?: boolean | undefined;
    showLegend?: boolean | undefined;
    showTooltip?: boolean | undefined;
    loading?: boolean | undefined;
    error?: string | boolean | Error | null | undefined;
    emptyText?: string | undefined;
    locale?: string | undefined;
    class?: string | undefined;
  }

  let {
    id,
    data = [],
    xKey = 'x',
    yKey = 'y',
    rKey,
    seriesKey = 'series',
    config = {},
    theme,
    colorScheme,
    title,
    description,
    actions,
    showExport = false,
    exportFilename = 'layer-scatter-chart',
    showDataTable = false,
    showBrush = false,
    brushRange,
    onBrushChange,
    dir,
    bordered = false,
    onretry,
    onSelect,
    width,
    height = 260,
    ssr = false,
    renderer,
    decimateThreshold = CANVAS_FAST_PATH_THRESHOLD,
    pointRadius = 4.5,
    showGrid = true,
    showLegend = true,
    showTooltip = true,
    loading = false,
    error = null,
    emptyText,
    locale,
    class: className = '',
  }: Props = $props();

  let hiddenKeys = $state<Set<string>>(new Set());
  let wrapperEl = $state<HTMLDivElement | null>(null);
  let observedRtl = $state(false);
  const isRtl = $derived(dir === 'rtl' ? true : dir === 'ltr' ? false : observedRtl);

  $effect(() => {
    if (!wrapperEl) return;
    return observeChartRtl(wrapperEl, () => dir, (next) => {
      observedRtl = next;
    });
  });

  const seriesNames = $derived.by<string[]>(() => {
    const seen = new Set<string>();
    for (const d of data) {
      const sName = d[seriesKey];
      if (typeof sName === 'string' && sName.trim()) {
        seen.add(sName);
      }
    }
    if (seen.size > 0) return Array.from(seen);
    const cfgKeys = Object.keys(config);
    if (cfgKeys.length > 0) return cfgKeys;
    return [yKey];
  });

  const activeSeriesNames = $derived(seriesNames.filter((k) => !hiddenKeys.has(k)));

  const groupedSeries = $derived.by(() => {
    const hasSeriesProp = data.some((d) => typeof d[seriesKey] === 'string' && String(d[seriesKey]).trim().length > 0);
    if (!hasSeriesProp) {
      const key = seriesNames[0] ?? yKey;
      if (hiddenKeys.has(key)) return [];
      return [{ key, items: data }];
    }
    return activeSeriesNames.map((key) => ({
      key,
      items: data.filter((d) => d[seriesKey] === key),
    }));
  });

  function buildLegendItems(isDark: boolean): ChartLegendItem[] {
    return seriesNames.map((key, idx) => ({
      dataKey: key,
      value: config[key]?.label ?? key,
      color: resolveLayerChartColor(config, key, idx, isDark),
    }));
  }

  function toggleSeries(key: string): void {
    const next = new Set(hiddenKeys);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    hiddenKeys = next;
  }
</script>

<LayerChartContainer
  {id}
  {config}
  {theme}
  {colorScheme}
  {title}
  {description}
  {actions}
  {showExport}
  {exportFilename}
  {showDataTable}
  {showBrush}
  {brushRange}
  {onBrushChange}
  data={data as unknown as Record<string, unknown>[]}
  {dir}
  {bordered}
  {onretry}
  {height}
  {loading}
  {error}
  empty={data.length === 0}
  {emptyText}
  {locale}
  class={className}
>
  {#snippet children({ isDark, visibleData: brushedData })}
    {@const brushedRows = brushedData as unknown as LayerScatterDatum[]}
    {@const brushedSet = brushedRows.length !== data.length ? new Set(brushedRows) : null}
    {@const filteredGroups = brushedSet
      ? groupedSeries.map((g) => ({ ...g, items: g.items.filter((item) => brushedSet.has(item)) })).filter((g) => g.items.length > 0)
      : groupedSeries}
    {@const activePoints = filteredGroups.flatMap((g) => g.items)}
    {@const useCanvas = resolveLayerRenderer(renderer, activePoints.length, decimateThreshold) === 'canvas'}
    {@const renderedGroups = activePoints.length > decimateThreshold
      ? filteredGroups.map((g) => ({
          ...g,
          items: decimateLayerCartesianData(
            g.items,
            [xKey, yKey],
            Math.max(50, Math.floor(decimateThreshold / Math.max(1, filteredGroups.length))),
          ),
        }))
      : filteredGroups}
    {@const chartData = renderedGroups.flatMap((g) => g.items)}
    {@const xRangeProp = isRtl ? ({ width: w }: { width: number }) => [w, 0] : undefined}
    {#snippet layerBody()}
      {#if showGrid}
        <Grid x y />
      {/if}
      <Axis placement={isRtl ? 'right' : 'left'} rule />
      <Axis placement="bottom" rule />
      {#each renderedGroups as group, idx (group.key)}
        {@const rawColor = resolveLayerChartColor(config, group.key, idx, isDark)}
        {@const color = useCanvas ? resolveCanvasColor(rawColor, wrapperEl) : rawColor}
        <Points
          data={group.items}
          fill={color}
          fillOpacity={0.78}
          stroke={color}
          strokeWidth={1.25}
          {...(!rKey ? { r: pointRadius } : {})}
          {...(onSelect ? { onPointClick: (_e: MouseEvent, detail: { data: unknown }) => onSelect(detail.data as LayerScatterDatum) } : {})}
        />
      {/each}
      {#if showTooltip}
        <Highlight
          lines
          points
          axis="both"
          {...(onSelect ? { onPointClick: (_e: MouseEvent, detail: { data: unknown }) => onSelect(detail.data as LayerScatterDatum) } : {})}
        />
      {/if}
    {/snippet}
    <div
      bind:this={wrapperEl}
      class="w-full"
      style:height={`${height}px`}
      data-svadmin-component="LayerScatterChart"
      data-renderer={useCanvas ? 'canvas' : 'svg'}
    >
      <Chart
        data={chartData.length > 0 ? chartData : brushedRows}
        x={xKey}
        xScale={scaleLinear()}
        xNice
        {...(xRangeProp ? { xRange: xRangeProp } : {})}
        y={yKey}
        yScale={scaleLinear()}
        yNice
        {...(rKey ? { r: rKey, rScale: scaleSqrt(), rRange: [3, 14] as [number, number] } : {})}
        padding={{ top: 16, right: isRtl ? 40 : 16, bottom: 28, left: isRtl ? 16 : 40 }}
        tooltipContext={{ mode: 'quadtree' }}
        {...(width !== undefined ? { width } : {})}
        {height}
        {ssr}
      >
        {#if useCanvas}
          <Canvas>
            {@render layerBody()}
          </Canvas>
        {:else}
          <Svg>
            {@render layerBody()}
          </Svg>
        {/if}
        {#if showTooltip}
          <LayerChartTooltip keys={[xKey, yKey, ...(rKey ? [rKey] : [])]} {locale} />
        {/if}
      </Chart>
    </div>
    {#if showLegend && seriesNames.length > 0}
      <LayerChartLegend items={buildLegendItems(isDark)} {hiddenKeys} onToggle={toggleSeries} {locale} />
    {/if}
  {/snippet}
</LayerChartContainer>
