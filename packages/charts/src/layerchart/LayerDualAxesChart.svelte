<script lang="ts">
  import type { Snippet } from 'svelte';
  import { scaleLinear } from 'd3-scale';
  import { curveLinear, curveMonotoneX } from 'd3-shape';
  import { Area, Axis, Bars, Chart, Grid, Highlight, Points, Spline, Svg } from 'layerchart';
  import { observeChartRtl, type ChartDir } from '../components/chart-core-helpers.js';
  import LayerChartContainer from './LayerChartContainer.svelte';
  import LayerChartLegend from './LayerChartLegend.svelte';
  import LayerChartTooltip from './LayerChartTooltip.svelte';
  import { resolveLayerChartColor, type LayerChartConfig } from './config.js';
  import type { LayerCartesianDatum } from './LayerAreaChart.svelte';
  import type { ChartLegendItem } from '../components/ChartLegendContent.svelte';
  import { createLayerXAccessor, createLayerXScale, type LayerXAxisType } from './layer-helpers.js';

  interface Props {
    id?: string | undefined;
    data: LayerCartesianDatum[];
    xKey?: string | undefined;
    xAxisType?: LayerXAxisType | undefined;
    leftKey: string;
    rightKey: string;
    leftType?: 'bar' | 'line' | 'area' | undefined;
    rightType?: 'bar' | 'line' | 'area' | undefined;
    config?: LayerChartConfig | undefined;
    theme?: 'light' | 'dark' | undefined;
    title?: string | undefined;
    description?: string | undefined;
    actions?: Snippet | undefined;
    showExport?: boolean | undefined;
    exportFilename?: string | undefined;
    showDataTable?: boolean | undefined;
    dir?: ChartDir | undefined;
    bordered?: boolean | undefined;
    onretry?: (() => void) | undefined;
    onSelect?: ((datum: LayerCartesianDatum) => void) | undefined;
    width?: number | undefined;
    height?: number | undefined;
    ssr?: boolean | undefined;
    smooth?: boolean | undefined;
    showPoints?: boolean | undefined;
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
    leftKey,
    rightKey,
    leftType = 'bar',
    rightType = 'line',
    config = {},
    theme,
    title,
    description,
    actions,
    showExport = false,
    exportFilename = 'layer-dual-axes-chart',
    showDataTable = false,
    dir,
    bordered = false,
    onretry,
    onSelect,
    width,
    height = 260,
    ssr = false,
    smooth = true,
    showPoints = true,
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

  const allKeys = $derived([leftKey, rightKey]);
  const showLeft = $derived(!hiddenKeys.has(leftKey));
  const showRight = $derived(!hiddenKeys.has(rightKey));
  const activeKeys = $derived(allKeys.filter((k) => !hiddenKeys.has(k)));
  const xAccessor = $derived(createLayerXAccessor(xKey, xAxisType));
  const xScaleObj = $derived(createLayerXScale(xAxisType, 0.24));

  const rightMax = $derived.by(() => {
    const vals = data.map((d) => Number(d[rightKey] ?? 0)).filter(Number.isFinite);
    const max = vals.length > 0 ? Math.max(...vals) : 100;
    return max > 0 ? max : 100;
  });

  function buildLegendItems(isDark: boolean): ChartLegendItem[] {
    return allKeys.map((key, idx) => ({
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
  {title}
  {description}
  {actions}
  {showExport}
  {exportFilename}
  {showDataTable}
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
  {#snippet children({ isDark })}
    {@const leftColor = resolveLayerChartColor(config, leftKey, 0, isDark)}
    {@const rightColor = resolveLayerChartColor(config, rightKey, 1, isDark)}
    <div bind:this={wrapperEl} class="w-full" style:height={`${height}px`} data-svadmin-component="LayerDualAxesChart">
      <Chart
        {data}
        x={xAccessor}
        xScale={xScaleObj}
        y={leftKey}
        yDomain={[0, null]}
        yNice
        padding={{ top: 16, right: 44, bottom: 28, left: 44 }}
        tooltipContext={{ mode: xAxisType === 'category' && leftType === 'bar' ? 'band' : 'bisect-x' }}
        {...(width !== undefined ? { width } : {})}
        {height}
        {ssr}
      >
        {#snippet children({ context })}
          {@const yRange = context.yScale.range() as [number, number]}
          {@const rightScale = scaleLinear().domain([0, rightMax]).range(yRange).nice()}
          {@const mapRightToLeftDomain = (d: LayerCartesianDatum): number => {
            const val = Number(d[rightKey] ?? 0);
            const px = rightScale(Number.isFinite(val) ? val : 0);
            const inv = (context.yScale as unknown as { invert?: (v: number) => number }).invert;
            return typeof inv === 'function' ? inv(px) : val;
          }}
          <Svg>
            {#if showGrid}
              <Grid y />
            {/if}
            <Axis placement={isRtl ? 'right' : 'left'} rule />
            <Axis placement={isRtl ? 'left' : 'right'} scale={rightScale} rule />
            <Axis placement="bottom" rule />

            {#if showLeft}
              {#if leftType === 'bar'}
                <Bars
                  y={leftKey}
                  fill={leftColor}
                  radius={4}
                  strokeWidth={0}
                  {...(onSelect ? { onBarClick: (_e: MouseEvent, detail: { data: unknown }) => onSelect(detail.data as LayerCartesianDatum) } : {})}
                />
              {:else}
                {#if leftType === 'area'}
                  <Area
                    y1={leftKey}
                    fill={leftColor}
                    fillOpacity={0.22}
                    curve={smooth ? curveMonotoneX : curveLinear}
                  />
                {/if}
                <Spline
                  y={leftKey}
                  stroke={leftColor}
                  strokeWidth={2}
                  curve={smooth ? curveMonotoneX : curveLinear}
                />
                {#if showPoints}
                  <Points y={leftKey} fill={leftColor} r={3.5} />
                {/if}
              {/if}
            {/if}

            {#if showRight}
              {#if rightType === 'bar'}
                <Bars
                  y={mapRightToLeftDomain}
                  fill={rightColor}
                  radius={4}
                  strokeWidth={0}
                />
              {:else}
                {#if rightType === 'area'}
                  <Area
                    y1={mapRightToLeftDomain}
                    fill={rightColor}
                    fillOpacity={0.2}
                    curve={smooth ? curveMonotoneX : curveLinear}
                  />
                {/if}
                <Spline
                  y={mapRightToLeftDomain}
                  stroke={rightColor}
                  strokeWidth={2}
                  curve={smooth ? curveMonotoneX : curveLinear}
                />
                {#if showPoints}
                  <Points y={mapRightToLeftDomain} fill={rightColor} r={3.5} />
                {/if}
              {/if}
            {/if}

            {#if showTooltip}
              <Highlight
                lines
                points
                {...(onSelect ? { onPointClick: (_e: MouseEvent, detail: { data: unknown }) => onSelect(detail.data as LayerCartesianDatum) } : {})}
              />
            {/if}
          </Svg>
          {#if showTooltip}
            <LayerChartTooltip keys={activeKeys} {locale} />
          {/if}
        {/snippet}
      </Chart>
    </div>
    {#if showLegend}
      <LayerChartLegend items={buildLegendItems(isDark)} {hiddenKeys} onToggle={toggleSeries} {locale} />
    {/if}
  {/snippet}
</LayerChartContainer>
