<script lang="ts">
  import type { Snippet } from 'svelte';
  import { scaleBand, scaleLinear } from 'd3-scale';
  import { Axis, Canvas, Chart, Rect, Svg, Text } from 'layerchart';
  import { resolveCanvasColor } from '../components/chart-decimation.js';
  import { observeChartRtl, type ChartDir } from '../components/chart-core-helpers.js';
  import { formatChartNumberLocale } from '../components/chart-i18n.js';
  import LayerChartContainer from './LayerChartContainer.svelte';
  import LayerChartTooltip from './LayerChartTooltip.svelte';
  import { resolveLayerChartColor, type LayerChartConfig } from './config.js';
  import type { LayerRenderer } from './layer-helpers.js';

  export interface LayerHeatmapDatum {
    x: string;
    y: string;
    value: number;
    [key: string]: unknown;
  }

  interface Props {
    id?: string | undefined;
    data: LayerHeatmapDatum[];
    xLabels?: string[] | undefined;
    yLabels?: string[] | undefined;
    colorRange?: [string, string] | undefined;
    config?: LayerChartConfig | undefined;
    theme?: 'light' | 'dark' | undefined;
    colorScheme?: 'light' | 'dark' | undefined;
    title?: string | undefined;
    description?: string | undefined;
    actions?: Snippet | undefined;
    showExport?: boolean | undefined;
    exportFilename?: string | undefined;
    showDataTable?: boolean | undefined;
    dir?: ChartDir | undefined;
    bordered?: boolean | undefined;
    onretry?: (() => void) | undefined;
    onSelect?: ((datum: LayerHeatmapDatum) => void) | undefined;
    showLabels?: boolean | undefined;
    showTooltip?: boolean | undefined;
    width?: number | undefined;
    height?: number | undefined;
    ssr?: boolean | undefined;
    renderer?: LayerRenderer | undefined;
    loading?: boolean | undefined;
    error?: string | boolean | Error | null | undefined;
    emptyText?: string | undefined;
    locale?: string | undefined;
    class?: string | undefined;
  }

  let {
    id,
    data = [],
    xLabels,
    yLabels,
    colorRange,
    config = {},
    theme,
    colorScheme,
    title,
    description,
    actions,
    showExport = false,
    exportFilename = 'layer-heatmap-chart',
    showDataTable = false,
    dir,
    bordered = false,
    onretry,
    onSelect,
    showLabels = false,
    showTooltip = true,
    width,
    height = 260,
    ssr = false,
    renderer = 'svg',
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

  const resolvedXLabels = $derived(
    xLabels && xLabels.length > 0 ? xLabels : Array.from(new Set(data.map((d) => d.x))),
  );
  const resolvedYLabels = $derived(
    yLabels && yLabels.length > 0 ? yLabels : Array.from(new Set(data.map((d) => d.y))),
  );
  const minValue = $derived(data.length > 0 ? Math.min(...data.map((d) => d.value)) : 0);
  const maxValue = $derived(data.length > 0 ? Math.max(...data.map((d) => d.value), minValue + 1) : 100);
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
  {#snippet children({ isDark })}
    {@const useCanvas = renderer === 'canvas'}
    {@const lowRaw = colorRange?.[0] ?? 'var(--muted)'}
    {@const highRaw = colorRange?.[1] ?? resolveLayerChartColor(config, 'value', 0, isDark)}
    {@const lowColor = resolveCanvasColor(lowRaw, wrapperEl, isDark ? 'hsl(240, 2%, 17%)' : 'hsl(220, 14%, 96%)')}
    {@const highColor = resolveCanvasColor(highRaw, wrapperEl, isDark ? 'hsl(220, 100%, 62%)' : 'hsl(221, 100%, 54%)')}
    {@const colorScale = scaleLinear<string>().domain([minValue, maxValue]).range([lowColor, highColor])}
    {@const xRangeProp = isRtl ? ({ width: w }: { width: number }) => [w, 0] : undefined}
    <div
      bind:this={wrapperEl}
      class="w-full"
      style:height={`${height}px`}
      data-svadmin-component="LayerHeatmapChart"
      data-renderer={useCanvas ? 'canvas' : 'svg'}
    >
      <Chart
        {data}
        x="x"
        xDomain={resolvedXLabels}
        xScale={scaleBand().padding(0.06)}
        {...(xRangeProp ? { xRange: xRangeProp } : {})}
        y="y"
        yDomain={resolvedYLabels}
        yScale={scaleBand().padding(0.06)}
        padding={{ top: 16, right: isRtl ? 56 : 16, bottom: 28, left: isRtl ? 16 : 56 }}
        {...(width !== undefined ? { width } : {})}
        {height}
        {ssr}
      >
        {#snippet children({ context })}
          {@const bw = typeof (context.xScale as { bandwidth?: () => number }).bandwidth === 'function'
            ? (context.xScale as { bandwidth: () => number }).bandwidth()
            : 24}
          {@const bh = typeof (context.yScale as { bandwidth?: () => number }).bandwidth === 'function'
            ? (context.yScale as { bandwidth: () => number }).bandwidth()
            : 24}
          {#snippet heatmapBody()}
            <Axis placement={isRtl ? 'right' : 'left'} rule />
            <Axis placement="bottom" rule />
            {#each data as cell, idx (`${cell.x}-${cell.y}-${idx}`)}
              {@const cx = Number(context.xGet(cell) ?? 0)}
              {@const cy = Number(context.yGet(cell) ?? 0)}
              {@const fill = colorScale(cell.value)}
              <Rect
                x={cx}
                y={cy}
                width={Math.max(1, bw)}
                height={Math.max(1, bh)}
                rx={2}
                {fill}
                {...(onSelect ? { onclick: () => onSelect(cell) } : {})}
              />
              {#if showLabels && bw > 24 && bh > 16}
                <Text
                  x={cx + bw / 2}
                  y={cy + bh / 2}
                  value={formatChartNumberLocale(cell.value, locale)}
                  textAnchor="middle"
                  verticalAnchor="middle"
                  fill="var(--foreground)"
                  class="pointer-events-none text-[10px] font-medium tabular-nums"
                />
              {/if}
            {/each}
          {/snippet}
          {#if useCanvas}
            <Canvas>
              {@render heatmapBody()}
            </Canvas>
          {:else}
            <Svg>
              {@render heatmapBody()}
            </Svg>
          {/if}
          {#if showTooltip}
            <LayerChartTooltip labelKey="x" keys={['y', 'value']} {locale} />
          {/if}
        {/snippet}
      </Chart>
    </div>
  {/snippet}
</LayerChartContainer>
