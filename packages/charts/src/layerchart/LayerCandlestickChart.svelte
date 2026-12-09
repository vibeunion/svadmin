<script lang="ts">
  import type { Snippet } from 'svelte';
  import { scaleBand } from 'd3-scale';
  import { Axis, Canvas, Chart, Grid, Highlight, Line, Rect, Svg } from 'layerchart';
  import {
    CANVAS_FAST_PATH_THRESHOLD,
    lttbDecimate,
    resolveCanvasColor,
  } from '../components/chart-decimation.js';
  import { observeChartRtl, type ChartDir } from '../components/chart-core-helpers.js';
  import LayerChartContainer from './LayerChartContainer.svelte';
  import LayerChartTooltip from './LayerChartTooltip.svelte';
  import { resolveLayerRenderer, type LayerRenderer } from './layer-helpers.js';

  export interface LayerCandlestickDatum {
    label: string;
    open: number;
    close: number;
    low: number;
    high: number;
    volume?: number | undefined;
    [key: string]: unknown;
  }

  interface Props {
    id?: string | undefined;
    data: LayerCandlestickDatum[];
    xKey?: string | undefined;
    bullishColor?: string | undefined;
    bearishColor?: string | undefined;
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
    onSelect?: ((datum: LayerCandlestickDatum) => void) | undefined;
    showGrid?: boolean | undefined;
    showTooltip?: boolean | undefined;
    width?: number | undefined;
    height?: number | undefined;
    ssr?: boolean | undefined;
    renderer?: LayerRenderer | undefined;
    decimateThreshold?: number | undefined;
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
    bullishColor = 'var(--success, var(--chart-3))',
    bearishColor = 'var(--destructive, var(--chart-7))',
    theme,
    colorScheme,
    title,
    description,
    actions,
    showExport = false,
    exportFilename = 'layer-candlestick-chart',
    showDataTable = false,
    showBrush = false,
    brushRange,
    onBrushChange,
    dir,
    bordered = false,
    onretry,
    onSelect,
    showGrid = true,
    showTooltip = true,
    width,
    height = 280,
    ssr = false,
    renderer,
    decimateThreshold = CANVAS_FAST_PATH_THRESHOLD,
    loading = false,
    error = null,
    emptyText,
    locale,
    class: className = '',
  }: Props = $props();

  let wrapperEl = $state<HTMLDivElement | null>(null);
  let observedRtl = $state(false);
  const isRtl = $derived(dir === 'rtl' ? true : dir === 'ltr' ? false : observedRtl);

  $effect(() => {
    if (!wrapperEl) return;
    return observeChartRtl(wrapperEl, () => dir, (next) => {
      observedRtl = next;
    });
  });

  function computeYDomain(rows: LayerCandlestickDatum[]): [number, number] {
    if (rows.length === 0) return [0, 100];
    const lows = rows.map((d) => d.low).filter(Number.isFinite);
    const highs = rows.map((d) => d.high).filter(Number.isFinite);
    const min = lows.length > 0 ? Math.min(...lows) : 0;
    const max = highs.length > 0 ? Math.max(...highs) : 100;
    const pad = Math.max(1, (max - min) * 0.08);
    return [min - pad, max + pad];
  }
</script>

<LayerChartContainer
  {id}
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
  {#snippet children({ visibleData })}
    {@const rawVisible = visibleData as unknown as LayerCandlestickDatum[]}
    {@const useCanvas = resolveLayerRenderer(renderer, rawVisible.length, decimateThreshold) === 'canvas'}
    {@const activeData = rawVisible.length > decimateThreshold
      ? lttbDecimate(rawVisible, decimateThreshold, (d) => d.close)
      : rawVisible}
    {@const upColor = useCanvas ? resolveCanvasColor(bullishColor, wrapperEl) : bullishColor}
    {@const downColor = useCanvas ? resolveCanvasColor(bearishColor, wrapperEl) : bearishColor}
    {@const xRangeProp = isRtl ? ({ width: w }: { width: number }) => [w, 0] : undefined}
    <div
      bind:this={wrapperEl}
      class="w-full"
      style:height={`${height}px`}
      data-svadmin-component="LayerCandlestickChart"
      data-renderer={useCanvas ? 'canvas' : 'svg'}
    >
      <Chart
        data={activeData}
        x={xKey}
        xScale={scaleBand().padding(0.28)}
        {...(xRangeProp ? { xRange: xRangeProp } : {})}
        y="close"
        yDomain={computeYDomain(activeData)}
        yNice
        padding={{ top: 16, right: isRtl ? 48 : 16, bottom: 28, left: isRtl ? 16 : 48 }}
        tooltipContext={{ mode: 'band' }}
        {...(width !== undefined ? { width } : {})}
        {height}
        {ssr}
      >
        {#snippet children({ context })}
          {@const bw = typeof (context.xScale as { bandwidth?: () => number }).bandwidth === 'function'
            ? (context.xScale as { bandwidth: () => number }).bandwidth()
            : 12}
          {@const bodyW = Math.max(4, Math.min(22, bw * 0.72))}
          {#snippet candleBody()}
            {#if showGrid}
              <Grid y />
            {/if}
            <Axis placement={isRtl ? 'right' : 'left'} rule />
            <Axis placement="bottom" rule />
            {#each activeData as d, idx (`${String(d[xKey] ?? idx)}-${idx}`)}
              {@const cx = Number(context.xGet(d) ?? 0) + bw / 2}
              {@const yHigh = Number(context.yScale(d.high))}
              {@const yLow = Number(context.yScale(d.low))}
              {@const yOpen = Number(context.yScale(d.open))}
              {@const yClose = Number(context.yScale(d.close))}
              {@const isUp = d.close >= d.open}
              {@const color = isUp ? upColor : downColor}
              {@const rectTop = Math.min(yOpen, yClose)}
              {@const rectH = Math.max(2, Math.abs(yClose - yOpen))}
              <Line x1={cx} y1={yHigh} x2={cx} y2={yLow} stroke={color} strokeWidth={1.5} />
              <Rect
                x={cx - bodyW / 2}
                y={rectTop}
                width={bodyW}
                height={rectH}
                rx={1}
                fill={color}
                {...(onSelect ? { onclick: () => onSelect(d) } : {})}
              />
            {/each}
            {#if showTooltip}
              <Highlight area />
            {/if}
          {/snippet}
          {#if useCanvas}
            <Canvas>
              {@render candleBody()}
            </Canvas>
          {:else}
            <Svg>
              {@render candleBody()}
            </Svg>
          {/if}
          {#if showTooltip}
            <LayerChartTooltip labelKey={xKey} keys={['open', 'high', 'low', 'close']} {locale} />
          {/if}
        {/snippet}
      </Chart>
    </div>
  {/snippet}
</LayerChartContainer>
