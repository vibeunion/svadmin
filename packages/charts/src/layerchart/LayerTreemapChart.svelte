<script lang="ts">
  import type { Snippet } from 'svelte';
  import { hierarchy } from 'd3-hierarchy';
  import { Chart, Rect, Svg, Text } from 'layerchart';
  import { Treemap } from 'layerchart/hierarchy';
  import type { ChartDir } from '../components/chart-core-helpers.js';
  import { formatChartNumberLocale } from '../components/chart-i18n.js';
  import LayerChartContainer from './LayerChartContainer.svelte';
  import LayerChartTooltip from './LayerChartTooltip.svelte';
  import { resolveLayerChartColor, type LayerChartConfig } from './config.js';

  export interface LayerTreemapNode {
    name: string;
    value?: number | undefined;
    color?: string | undefined;
    children?: LayerTreemapNode[] | undefined;
  }

  interface Props {
    id?: string | undefined;
    data: LayerTreemapNode;
    tile?: 'squarify' | 'binary' | 'resquarify' | 'dice' | 'slice' | 'sliceDice' | undefined;
    paddingInner?: number | undefined;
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
    onSelect?: ((node: LayerTreemapNode) => void) | undefined;
    showLabels?: boolean | undefined;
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
    data,
    tile = 'squarify',
    paddingInner = 2,
    config = {},
    theme,
    colorScheme,
    title,
    description,
    actions,
    showExport = false,
    exportFilename = 'layer-treemap-chart',
    showDataTable = false,
    dir,
    bordered = false,
    onretry,
    onSelect,
    showLabels = true,
    showTooltip = true,
    width,
    height = 280,
    ssr = false,
    loading = false,
    error = null,
    emptyText,
    locale,
    class: className = '',
  }: Props = $props();

  const rootHierarchy = $derived(
    hierarchy<LayerTreemapNode>(data)
      .sum((d) => (d.children && d.children.length > 0 ? 0 : Math.max(0, d.value ?? 0)))
      .sort((a, b) => (b.value ?? 0) - (a.value ?? 0)),
  );

  const flatRows = $derived(
    rootHierarchy.leaves().map((leaf) => ({
      name: leaf.data.name,
      value: leaf.value ?? 0,
    })),
  );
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
  data={flatRows}
  {dir}
  {bordered}
  {onretry}
  {height}
  {loading}
  {error}
  empty={flatRows.length === 0}
  {emptyText}
  {locale}
  class={className}
>
  {#snippet children({ isDark })}
    <div class="w-full" style:height={`${height}px`} data-svadmin-component="LayerTreemapChart">
      <Chart
        data={flatRows}
        padding={{ top: 4, right: 4, bottom: 4, left: 4 }}
        {...(width !== undefined ? { width } : {})}
        {height}
        {ssr}
      >
        <Svg>
          <Treemap hierarchy={rootHierarchy} {tile} {paddingInner}>
            {#snippet children({ nodes })}
              {#each nodes.filter((n) => n.depth > 0) as node, idx (`${node.data.name}-${idx}`)}
                {@const nw = Math.max(0, node.x1 - node.x0)}
                {@const nh = Math.max(0, node.y1 - node.y0)}
                {@const isLeaf = !node.children || node.children.length === 0}
                {@const fill = node.data.color ?? resolveLayerChartColor(config, node.data.name, idx, isDark)}
                {#if isLeaf && nw > 0 && nh > 0}
                  <Rect
                    x={node.x0}
                    y={node.y0}
                    width={nw}
                    height={nh}
                    rx={3}
                    {fill}
                    fillOpacity={0.88}
                    stroke="var(--card)"
                    strokeWidth={1}
                    {...(onSelect ? { onclick: () => onSelect(node.data) } : {})}
                  />
                  {#if showLabels && nw > 44 && nh > 22}
                    <Text
                      x={node.x0 + 6}
                      y={node.y0 + 14}
                      value={`${node.data.name} (${formatChartNumberLocale(node.value ?? 0, locale)})`}
                      fill="var(--card)"
                      class="pointer-events-none text-[11px] font-medium tabular-nums"
                    />
                  {/if}
                {/if}
              {/each}
            {/snippet}
          </Treemap>
        </Svg>
        {#if showTooltip}
          <LayerChartTooltip labelKey="name" keys={['value']} {locale} />
        {/if}
      </Chart>
    </div>
  {/snippet}
</LayerChartContainer>
