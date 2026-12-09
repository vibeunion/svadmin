<script lang="ts">
  import type { Snippet } from 'svelte';
  import { Arc, Chart, Group, Pie, Svg } from 'layerchart';
  import type { ChartDir } from '../components/chart-core-helpers.js';
  import LayerChartContainer from './LayerChartContainer.svelte';
  import LayerChartLegend from './LayerChartLegend.svelte';
  import LayerChartTooltip from './LayerChartTooltip.svelte';
  import { resolveLayerChartColor, type LayerChartConfig } from './config.js';
  import type { ChartLegendItem } from '../components/ChartLegendContent.svelte';

  export interface LayerPieDatum {
    key?: string | undefined;
    label: string;
    value: number;
    color?: string | undefined;
  }

  interface Props {
    id?: string | undefined;
    data: LayerPieDatum[];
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
    onSelect?: ((datum: LayerPieDatum, index: number) => void) | undefined;
    width?: number | undefined;
    height?: number | undefined;
    ssr?: boolean | undefined;
    innerRadius?: number | undefined;
    padAngle?: number | undefined;
    cornerRadius?: number | undefined;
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
    config = {},
    theme,
    title,
    description,
    actions,
    showExport = false,
    exportFilename = 'layer-pie-chart',
    showDataTable = false,
    dir,
    bordered = false,
    onretry,
    onSelect,
    width,
    height = 240,
    ssr = false,
    innerRadius = 0.6,
    padAngle = 0.02,
    cornerRadius = 3,
    showLegend = true,
    showTooltip = true,
    loading = false,
    error = null,
    emptyText,
    locale,
    class: className = '',
  }: Props = $props();

  let hiddenKeys = $state<Set<string>>(new Set());

  function sliceKey(d: LayerPieDatum): string {
    return d.key ?? d.label;
  }

  const visibleData = $derived(data.filter((d) => !hiddenKeys.has(sliceKey(d))));

  function buildLegendItems(isDark: boolean): ChartLegendItem[] {
    return data.map((d, idx) => ({
      dataKey: sliceKey(d),
      value: d.label,
      color: d.color ?? resolveLayerChartColor(config, sliceKey(d), idx, isDark),
    }));
  }

  function toggleSlice(key: string): void {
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
    <div class="w-full" style:height={`${height}px`} data-svadmin-component="LayerPieChart">
      <Chart
        data={visibleData}
        x="label"
        y="value"
        padding={{ top: 12, right: 12, bottom: 12, left: 12 }}
        {...(width !== undefined ? { width } : {})}
        {height}
        {ssr}
      >
        <Svg center>
          <Group>
            <Pie
              data={visibleData}
              {innerRadius}
              {padAngle}
              {cornerRadius}
            >
              {#snippet children({ arcs })}
                {#each arcs as arc, idx (sliceKey(arc.data as LayerPieDatum))}
                  {@const datum = arc.data as LayerPieDatum}
                  {@const fill = datum.color ?? resolveLayerChartColor(config, sliceKey(datum), idx, isDark)}
                  <Arc
                    startAngle={arc.startAngle}
                    endAngle={arc.endAngle}
                    {innerRadius}
                    {padAngle}
                    {cornerRadius}
                    {fill}
                    tooltip={showTooltip}
                    data={datum}
                    onclick={onSelect ? () => onSelect(datum, idx) : undefined}
                  />
                {/each}
              {/snippet}
            </Pie>
          </Group>
        </Svg>
        {#if showTooltip}
          <LayerChartTooltip labelKey="label" keys={['value']} {locale} />
        {/if}
      </Chart>
    </div>
    {#if showLegend && data.length > 0}
      <LayerChartLegend items={buildLegendItems(isDark)} {hiddenKeys} onToggle={toggleSlice} {locale} />
    {/if}
  {/snippet}
</LayerChartContainer>
