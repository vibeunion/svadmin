<script lang="ts">
  import type { Snippet } from 'svelte';
  import { scaleLinear } from 'd3-scale';
  import { curveLinear, curveMonotoneX } from 'd3-shape';
  import { Area, Axis, Bars, Canvas, Chart, Grid, Highlight, Points, Spline, Svg } from 'layerchart';
  import { CANVAS_FAST_PATH_THRESHOLD, resolveCanvasColor } from '../components/chart-decimation.js';
  import { observeChartRtl, type ChartDir } from '../components/chart-core-helpers.js';
  import { formatChartNumberLocale } from '../components/chart-i18n.js';
  import LayerChartContainer from './LayerChartContainer.svelte';
  import LayerChartLegend from './LayerChartLegend.svelte';
  import LayerChartTooltip from './LayerChartTooltip.svelte';
  import { resolveLayerChartColor, type LayerChartConfig } from './config.js';
  import type { LayerCartesianDatum } from './LayerAreaChart.svelte';
  import type { ChartLegendItem } from '../components/ChartLegendContent.svelte';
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
    leftKey: string;
    rightKey: string;
    leftType?: 'bar' | 'line' | 'area' | undefined;
    rightType?: 'bar' | 'line' | 'area' | undefined;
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
    onSelect?: ((datum: LayerCartesianDatum) => void) | undefined;
    width?: number | undefined;
    height?: number | undefined;
    ssr?: boolean | undefined;
    renderer?: LayerRenderer | undefined;
    decimateThreshold?: number | undefined;
    alignTicks?: boolean | undefined;
    leftTooltipFormatter?: ((value: unknown, datum: LayerCartesianDatum) => string) | undefined;
    rightTooltipFormatter?: ((value: unknown, datum: LayerCartesianDatum) => string) | undefined;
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
    colorScheme,
    title,
    description,
    actions,
    showExport = false,
    exportFilename = 'layer-dual-axes-chart',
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
    alignTicks = true,
    leftTooltipFormatter,
    rightTooltipFormatter,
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

  function computeAxisDomain(rows: LayerCartesianDatum[], key: string): [number, number] {
    const vals = rows.map((d) => Number(d[key] ?? 0)).filter(Number.isFinite);
    if (vals.length === 0) return [0, 100];
    const min = Math.min(0, ...vals);
    const max = Math.max(0, ...vals);
    if (min === max) return [min, min === 0 ? 100 : min + Math.abs(min) * 0.2];
    return [min, max];
  }

  function estimateAxisPadding(domain: [number, number]): number {
    const maxLen = Math.max(String(Math.round(domain[0])).length, String(Math.round(domain[1])).length);
    return Math.max(44, Math.min(84, maxLen * 7 + 16));
  }

  function formatDualTooltipValue(value: unknown, key: string, datum: Record<string, unknown>): string {
    const row = datum as LayerCartesianDatum;
    if (key === leftKey && leftTooltipFormatter) return leftTooltipFormatter(value, row);
    if (key === rightKey && rightTooltipFormatter) return rightTooltipFormatter(value, row);
    if (typeof value === 'number') return formatChartNumberLocale(value, locale);
    return value == null ? '—' : String(value);
  }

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
    {@const useCanvas = resolveLayerRenderer(renderer, rawVisible.length, decimateThreshold) === 'canvas'}
    {@const activeData = rawVisible.length > decimateThreshold
      ? decimateLayerCartesianData(rawVisible, [leftKey, rightKey], decimateThreshold)
      : rawVisible}
    {@const leftDomain = computeAxisDomain(activeData, leftKey)}
    {@const rightDomain = computeAxisDomain(activeData, rightKey)}
    {@const leftPad = estimateAxisPadding(leftDomain)}
    {@const rightPad = estimateAxisPadding(rightDomain)}
    {@const rawLeftColor = resolveLayerChartColor(config, leftKey, 0, isDark)}
    {@const rawRightColor = resolveLayerChartColor(config, rightKey, 1, isDark)}
    {@const leftColor = useCanvas ? resolveCanvasColor(rawLeftColor, wrapperEl) : rawLeftColor}
    {@const rightColor = useCanvas ? resolveCanvasColor(rawRightColor, wrapperEl) : rawRightColor}
    {@const xRangeProp = isRtl ? ({ width: w }: { width: number }) => [w, 0] : undefined}
    <div
      bind:this={wrapperEl}
      class="w-full"
      style:height={`${height}px`}
      data-svadmin-component="LayerDualAxesChart"
      data-renderer={useCanvas ? 'canvas' : 'svg'}
    >
      <Chart
        data={activeData}
        x={xAccessor}
        xScale={xScaleObj}
        {...(xRangeProp ? { xRange: xRangeProp } : {})}
        y={leftKey}
        yDomain={leftDomain}
        yNice={alignTicks ? 5 : true}
        padding={{ top: 16, right: isRtl ? leftPad : rightPad, bottom: 28, left: isRtl ? rightPad : leftPad }}
        tooltipContext={{ mode: xAxisType === 'category' && leftType === 'bar' ? 'band' : 'bisect-x' }}
        {...(width !== undefined ? { width } : {})}
        {height}
        {ssr}
      >
        {#snippet children({ context })}
          {@const yRange = context.yScale.range() as [number, number]}
          {@const rightScale = scaleLinear().domain(rightDomain).range(yRange).nice(alignTicks ? 5 : 6)}
          {@const mapRightToLeftDomain = (d: LayerCartesianDatum): number => {
            const val = Number(d[rightKey] ?? 0);
            const px = rightScale(Number.isFinite(val) ? val : 0);
            const inv = (context.yScale as unknown as { invert?: (v: number) => number }).invert;
            return typeof inv === 'function' ? inv(px) : val;
          }}
          {#snippet layerBody()}
            {#if showGrid}
              <Grid y />
            {/if}
            <Axis placement={isRtl ? 'right' : 'left'} {...(alignTicks ? { ticks: 5 } : {})} rule />
            <Axis placement={isRtl ? 'left' : 'right'} scale={rightScale} {...(alignTicks ? { ticks: 5 } : {})} rule />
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
                {#if showPoints && !useCanvas}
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
                {#if showPoints && !useCanvas}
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
          {/snippet}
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
            <LayerChartTooltip
              keys={activeKeys}
              valueFormatter={leftTooltipFormatter || rightTooltipFormatter ? formatDualTooltipValue : undefined}
              {locale}
            />
          {/if}
        {/snippet}
      </Chart>
    </div>
    {#if showLegend}
      <LayerChartLegend items={buildLegendItems(isDark)} {hiddenKeys} onToggle={toggleSeries} {locale} />
    {/if}
  {/snippet}
</LayerChartContainer>
