<script lang="ts">
  import type { Snippet } from 'svelte';
  import { scaleBand } from 'd3-scale';
  import { curveLinearClosed } from 'd3-shape';
  import { Area, Axis, Chart, Grid, Highlight, Points, Spline, Svg } from 'layerchart';
  import type { ChartDir } from '../components/chart-core-helpers.js';
  import LayerChartContainer from './LayerChartContainer.svelte';
  import LayerChartLegend from './LayerChartLegend.svelte';
  import LayerChartTooltip from './LayerChartTooltip.svelte';
  import { resolveLayerChartColor, type LayerChartConfig } from './config.js';
  import type { LayerCartesianDatum } from './LayerAreaChart.svelte';

  interface Props {
    id?: string | undefined;
    data: LayerCartesianDatum[];
    xKey?: string | undefined;
    seriesKeys?: string[] | undefined;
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
    fillOpacity?: number | undefined;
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
    seriesKeys,
    config = {},
    theme,
    title,
    description,
    actions,
    showExport = false,
    exportFilename = 'layer-radar-chart',
    showDataTable = false,
    dir,
    bordered = false,
    onretry,
    onSelect,
    width,
    height = 260,
    ssr = false,
    fillOpacity = 0.22,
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

  const resolvedKeys = $derived.by(() => {
    if (seriesKeys && seriesKeys.length > 0) return seriesKeys;
    const cfgKeys = Object.keys(config);
    if (cfgKeys.length > 0) return cfgKeys;
    const first = data[0];
    if (!first) return [];
    return Object.keys(first).filter((k) => k !== xKey && typeof first[k] === 'number');
  });

  const activeKeys = $derived(resolvedKeys.filter((k) => !hiddenKeys.has(k)));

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
    <div class="w-full" style:height={`${height}px`} data-svadmin-component="LayerRadarChart">
      <Chart
        {data}
        x={xKey}
        xScale={scaleBand()}
        xRange={[0, Math.PI * 2]}
        y={activeKeys.length > 0 ? activeKeys : resolvedKeys}
        yDomain={[0, null]}
        yNice
        radial
        padding={{ top: 28, right: 28, bottom: 28, left: 28 }}
        tooltipContext={{ mode: 'voronoi' }}
        {...(width !== undefined ? { width } : {})}
        {height}
        {ssr}
      >
        <Svg center>
          {#if showGrid}
            <Grid x y />
          {/if}
          <Axis placement="angle" rule />
          <Axis placement="radius" rule />
          {#each activeKeys as key, idx (key)}
            {@const color = resolveLayerChartColor(config, key, idx, isDark)}
            <Area
              y1={key}
              fill={color}
              {fillOpacity}
              curve={curveLinearClosed}
            />
            <Spline
              y={key}
              stroke={color}
              strokeWidth={2}
              curve={curveLinearClosed}
            />
            {#if showPoints}
              <Points y={key} fill={color} r={3.5} />
            {/if}
          {/each}
          {#if showTooltip}
            <Highlight
              points
              {...(onSelect ? { onPointClick: (_e: MouseEvent, detail: { data: unknown }) => onSelect(detail.data as LayerCartesianDatum) } : {})}
            />
          {/if}
        </Svg>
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
