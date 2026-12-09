<script lang="ts">
  import type { Snippet } from 'svelte';
  import { Chart, Polygon, Svg, Text } from 'layerchart';
  import type { ChartDir } from '../components/chart-core-helpers.js';
  import { formatChartNumberLocale } from '../components/chart-i18n.js';
  import LayerChartContainer from './LayerChartContainer.svelte';
  import LayerChartLegend from './LayerChartLegend.svelte';
  import LayerChartTooltip from './LayerChartTooltip.svelte';
  import { resolveLayerChartColor, type LayerChartConfig } from './config.js';
  import type { ChartLegendItem } from '../components/ChartLegendContent.svelte';

  export interface LayerFunnelDatum {
    name: string;
    value: number;
    color?: string | undefined;
  }

  interface Props {
    id?: string | undefined;
    data: LayerFunnelDatum[];
    sort?: 'descending' | 'ascending' | 'none' | undefined;
    gap?: number | undefined;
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
    onSelect?: ((datum: LayerFunnelDatum, index: number) => void) | undefined;
    showLabels?: boolean | undefined;
    showLegend?: boolean | undefined;
    showTooltip?: boolean | undefined;
    width?: number | undefined;
    height?: number | undefined;
    ssr?: boolean | undefined;
    loading?: boolean | undefined;
    error?: string | boolean | Error | null | undefined;
    emptyText?: string | undefined;
    locale?: string | undefined;
    class?: string | undefined;
  }

  let {
    id,
    data = [],
    sort = 'descending',
    gap = 4,
    config = {},
    theme,
    colorScheme,
    title,
    description,
    actions,
    showExport = false,
    exportFilename = 'layer-funnel-chart',
    showDataTable = false,
    dir,
    bordered = false,
    onretry,
    onSelect,
    showLabels = true,
    showLegend = true,
    showTooltip = true,
    width,
    height = 260,
    ssr = false,
    loading = false,
    error = null,
    emptyText,
    locale,
    class: className = '',
  }: Props = $props();

  let hiddenNames = $state<Set<string>>(new Set());

  const sortedData = $derived.by(() => {
    const visible = data.filter((d) => !hiddenNames.has(d.name));
    if (sort === 'none') return visible;
    return [...visible].sort((a, b) => (sort === 'ascending' ? a.value - b.value : b.value - a.value));
  });

  const maxValue = $derived(
    sortedData.length > 0 ? Math.max(...sortedData.map((d) => Math.max(0, d.value)), 1) : 1,
  );

  function buildLegendItems(isDark: boolean): ChartLegendItem[] {
    return data.map((d, idx) => ({
      dataKey: d.name,
      value: d.name,
      color: d.color ?? resolveLayerChartColor(config, d.name, idx, isDark),
    }));
  }

  function toggleStage(name: string): void {
    const next = new Set(hiddenNames);
    if (next.has(name)) next.delete(name);
    else next.add(name);
    hiddenNames = next;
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
    <div class="w-full" style:height={`${height}px`} data-svadmin-component="LayerFunnelChart">
      <Chart
        data={sortedData}
        padding={{ top: 10, right: 16, bottom: 10, left: 16 }}
        {...(width !== undefined ? { width } : {})}
        {height}
        {ssr}
      >
        {#snippet children({ context })}
          {@const plotW = Math.max(80, context.width)}
          {@const plotH = Math.max(80, context.height)}
          {@const count = Math.max(1, sortedData.length)}
          {@const stageH = Math.max(12, (plotH - gap * Math.max(0, count - 1)) / count)}
          <Svg>
            {#each sortedData as item, idx (item.name)}
              {@const nextItem = sortedData[idx + 1]}
              {@const topW = Math.max(24, (Math.max(0, item.value) / maxValue) * plotW)}
              {@const botW = nextItem
                ? Math.max(24, (Math.max(0, nextItem.value) / maxValue) * plotW)
                : Math.max(18, topW * 0.65)}
              {@const y0 = idx * (stageH + gap)}
              {@const y1 = y0 + stageH}
              {@const cx = plotW / 2}
              {@const fill = item.color ?? resolveLayerChartColor(config, item.name, idx, isDark)}
              {@const pts = [
                { x: cx - topW / 2, y: y0 },
                { x: cx + topW / 2, y: y0 },
                { x: cx + botW / 2, y: y1 },
                { x: cx - botW / 2, y: y1 },
              ]}
              <Polygon
                points={pts}
                {fill}
                fillOpacity={0.88}
                onclick={onSelect ? () => onSelect(item, idx) : undefined}
              />
              {#if showLabels}
                <Text
                  x={cx}
                  y={y0 + stageH / 2}
                  value={`${item.name}: ${formatChartNumberLocale(item.value, locale)}`}
                  textAnchor="middle"
                  verticalAnchor="middle"
                  fill="var(--card)"
                  class="pointer-events-none text-xs font-medium tabular-nums"
                />
              {/if}
            {/each}
          </Svg>
          {#if showTooltip}
            <LayerChartTooltip labelKey="name" keys={['value']} {locale} />
          {/if}
        {/snippet}
      </Chart>
    </div>
    {#if showLegend && data.length > 0}
      <LayerChartLegend items={buildLegendItems(isDark)} hiddenKeys={hiddenNames} onToggle={toggleStage} {locale} />
    {/if}
  {/snippet}
</LayerChartContainer>
