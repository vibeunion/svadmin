<script lang="ts">
  import type { Snippet } from 'svelte';
  import { AnnotationLine, Axis, Bars, Canvas, Chart, Grid, Highlight, Svg } from 'layerchart';
  import type { MarkLineSpec } from '../components/chart-utils.js';
  import { CANVAS_FAST_PATH_THRESHOLD, resolveCanvasColor } from '../components/chart-decimation.js';
  import { observeChartRtl, type ChartDir } from '../components/chart-core-helpers.js';
  import LayerChartContainer from './LayerChartContainer.svelte';
  import LayerChartLegend from './LayerChartLegend.svelte';
  import LayerChartTooltip from './LayerChartTooltip.svelte';
  import { resolveLayerChartColor, type LayerChartConfig } from './config.js';
  import type { LayerCartesianDatum } from './LayerAreaChart.svelte';
  import {
    createLayerXAccessor,
    createLayerXScale,
    decimateLayerCartesianData,
    resolveLayerRenderer,
    type LayerRenderer,
    type LayerXAxisType,
  } from './layer-helpers.js';

  interface Props {
    id?: string | undefined;
    data: LayerCartesianDatum[];
    xKey?: string | undefined;
    xAxisType?: LayerXAxisType | undefined;
    seriesKeys?: string[] | undefined;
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
    stacked?: boolean | undefined;
    percent?: boolean | undefined;
    horizontal?: boolean | undefined;
    groupPadding?: number | undefined;
    markLine?: MarkLineSpec[] | undefined;
    onSelect?: ((datum: LayerCartesianDatum, seriesKey?: string) => void) | undefined;
    width?: number | undefined;
    height?: number | undefined;
    ssr?: boolean | undefined;
    renderer?: LayerRenderer | undefined;
    decimateThreshold?: number | undefined;
    radius?: number | undefined;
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
    xKey = 'label',
    xAxisType = 'category',
    seriesKeys,
    config = {},
    theme,
    colorScheme,
    title,
    description,
    actions,
    showExport = false,
    exportFilename = 'layer-bar-chart',
    showDataTable = false,
    showBrush = false,
    brushRange,
    onBrushChange,
    dir,
    bordered = false,
    onretry,
    stacked = false,
    percent = false,
    horizontal = false,
    groupPadding = 0.12,
    markLine = [],
    onSelect,
    width,
    height = 260,
    ssr = false,
    renderer,
    decimateThreshold = CANVAS_FAST_PATH_THRESHOLD,
    radius = 4,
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

  const resolvedKeys = $derived.by(() => {
    if (seriesKeys && seriesKeys.length > 0) return seriesKeys;
    const cfgKeys = Object.keys(config);
    if (cfgKeys.length > 0) return cfgKeys;
    const first = data[0];
    if (!first) return [];
    return Object.keys(first).filter((k) => k !== xKey && typeof first[k] === 'number');
  });

  const activeKeys = $derived(resolvedKeys.filter((k) => !hiddenKeys.has(k)));
  const xAccessor = $derived(createLayerXAccessor(xKey, xAxisType));
  const xScaleObj = $derived(createLayerXScale(xAxisType, 0.28));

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
  {data}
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
  {#snippet children({ isDark, visibleData })}
    {@const rawVisible = visibleData as LayerCartesianDatum[]}
    {@const valueKeys = activeKeys.length > 0 ? activeKeys : resolvedKeys}
    {@const useCanvas = resolveLayerRenderer(renderer, rawVisible.length, decimateThreshold) === 'canvas'}
    {@const activeData = rawVisible.length > decimateThreshold
      ? decimateLayerCartesianData(rawVisible, valueKeys, decimateThreshold)
      : rawVisible}
    {@const chartSeries = activeKeys.map((key, idx) => {
      const rawColor = resolveLayerChartColor(config, key, idx, isDark);
      return {
        key,
        label: config[key]?.label ?? key,
        value: key,
        color: useCanvas ? resolveCanvasColor(rawColor, wrapperEl) : rawColor,
      };
    })}
    {@const chartPadding = horizontal
      ? { top: 16, right: isRtl ? 72 : 16, bottom: 28, left: isRtl ? 16 : 72 }
      : { top: 16, right: isRtl ? 40 : 16, bottom: 28, left: isRtl ? 16 : 40 }}
    {@const xRangeProp = isRtl ? ({ width: w }: { width: number }) => [w, 0] : undefined}
    {#snippet layerBody()}
      {#if showGrid}
        <Grid x={horizontal} y={!horizontal} />
      {/if}
      <Axis placement={isRtl ? 'right' : 'left'} rule />
      <Axis placement="bottom" rule />
      {#each markLine as line (String(line.value) + (line.label ?? '') + (line.axis ?? 'y'))}
        <AnnotationLine
          x={line.axis === 'x' ? line.value : undefined}
          y={line.axis === 'x' ? undefined : Number(line.value)}
          {...(line.label !== undefined ? { label: line.label } : {})}
          props={{
            line: { stroke: line.color ?? 'var(--warning)', 'stroke-dasharray': '4 4' },
            label: { fill: line.color ?? 'var(--warning)' },
          }}
        />
      {/each}
      {#each activeKeys as key, idx (key)}
        {@const rawColor = resolveLayerChartColor(config, key, idx, isDark)}
        {@const barFill = useCanvas ? resolveCanvasColor(rawColor, wrapperEl) : rawColor}
        <Bars
          seriesKey={key}
          x1={!horizontal && !stacked && !percent ? () => key : undefined}
          y1={horizontal && !stacked && !percent ? () => key : undefined}
          fill={barFill}
          {radius}
          strokeWidth={0}
          {...(onSelect ? { onBarClick: (_e: MouseEvent, detail: { data: unknown }) => onSelect(detail.data as LayerCartesianDatum, key) } : {})}
        />
      {/each}
      {#if showTooltip}
        <Highlight area />
      {/if}
    {/snippet}
    <div
      bind:this={wrapperEl}
      class="w-full"
      style:height={`${height}px`}
      data-svadmin-component="LayerBarChart"
      data-renderer={useCanvas ? 'canvas' : 'svg'}
      data-stacked={stacked || percent ? 'true' : undefined}
      data-percent={percent ? 'true' : undefined}
      data-horizontal={horizontal ? 'true' : undefined}
    >
      <Chart
        data={activeData}
        x={horizontal ? valueKeys : xAccessor}
        {...(!horizontal
          ? { xScale: xScaleObj }
          : { xDomain: (percent ? [0, 1] : [0, null]) as [number, number | null], xNice: !percent })}
        y={horizontal ? xAccessor : valueKeys}
        {...(horizontal
          ? { yScale: xScaleObj }
          : { yDomain: (percent ? [0, 1] : [0, null]) as [number, number | null], yNice: !percent })}
        {...(xRangeProp ? { xRange: xRangeProp } : {})}
        valueAxis={horizontal ? 'x' : 'y'}
        series={chartSeries}
        seriesLayout={percent ? 'stackExpand' : stacked ? 'stack' : 'group'}
        {groupPadding}
        padding={chartPadding}
        tooltipContext={{ mode: 'band' }}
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
          <LayerChartTooltip keys={activeKeys} {locale} />
        {/if}
      </Chart>
    </div>
    {#if showLegend && resolvedKeys.length > 0}
      <LayerChartLegend {hiddenKeys} onToggle={toggleSeries} {locale} />
    {/if}
  {/snippet}
</LayerChartContainer>
