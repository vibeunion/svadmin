<script lang="ts">
  import type { Snippet } from 'svelte';
  import { sankeyLinkHorizontal, type SankeyGraph, type SankeyLink, type SankeyNode } from 'd3-sankey';
  import { Chart, Path, Rect, Svg, Text } from 'layerchart';
  import { Sankey } from 'layerchart/graph';
  import type { ChartDir } from '../components/chart-core-helpers.js';
  import { formatChartNumberLocale } from '../components/chart-i18n.js';
  import LayerChartContainer from './LayerChartContainer.svelte';
  import { resolveLayerChartColor, type LayerChartConfig } from './config.js';

  export interface LayerSankeyNodeInput {
    id?: string | undefined;
    name: string;
    color?: string | undefined;
  }

  export interface LayerSankeyLinkInput {
    source: string | number;
    target: string | number;
    value: number;
  }

  export interface LayerSankeyData {
    nodes: LayerSankeyNodeInput[];
    links: LayerSankeyLinkInput[];
  }

  interface Props {
    id?: string | undefined;
    data: LayerSankeyData;
    nodeAlign?: 'justify' | 'left' | 'right' | 'center' | undefined;
    nodeWidth?: number | undefined;
    nodePadding?: number | undefined;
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
    onSelect?: ((node: LayerSankeyNodeInput) => void) | undefined;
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
    nodeAlign = 'justify',
    nodeWidth = 12,
    nodePadding = 12,
    config = {},
    theme,
    colorScheme,
    title,
    description,
    actions,
    showExport = false,
    exportFilename = 'layer-sankey-chart',
    showDataTable = false,
    dir,
    bordered = false,
    onretry,
    onSelect,
    width,
    height = 280,
    ssr = false,
    loading = false,
    error = null,
    emptyText,
    locale,
    class: className = '',
  }: Props = $props();

  const sankeyInput = $derived<SankeyGraph<LayerSankeyNodeInput, LayerSankeyLinkInput>>({
    nodes: data.nodes.map((n) => ({ ...n })),
    links: data.links.map((l) => ({ ...l })),
  });

  const linkPathGen = sankeyLinkHorizontal<LayerSankeyNodeInput, LayerSankeyLinkInput>();
  const flatRows = $derived(
    data.links.map((l) => ({
      source: String(l.source),
      target: String(l.target),
      value: l.value,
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
  empty={data.nodes.length === 0 || data.links.length === 0}
  {emptyText}
  {locale}
  class={className}
>
  {#snippet children({ isDark })}
    <div class="w-full" style:height={`${height}px`} data-svadmin-component="LayerSankeyChart">
      <Chart
        data={sankeyInput}
        padding={{ top: 12, right: 80, bottom: 12, left: 16 }}
        {...(width !== undefined ? { width } : {})}
        {height}
        {ssr}
      >
        <Svg>
          <Sankey
            nodeId={(d: LayerSankeyNodeInput) => d.id ?? d.name}
            {nodeAlign}
            {nodeWidth}
            {nodePadding}
          >
            {#snippet children({ nodes, links })}
              {@const typedLinks = links as unknown as SankeyLink<LayerSankeyNodeInput, LayerSankeyLinkInput>[]}
              {@const typedNodes = nodes as unknown as SankeyNode<LayerSankeyNodeInput, LayerSankeyLinkInput>[]}
              {#each typedLinks as link, idx (`link-${idx}`)}
                {@const sourceNode = link.source as SankeyNode<LayerSankeyNodeInput, LayerSankeyLinkInput>}
                {@const linkColor = sourceNode?.color ?? resolveLayerChartColor(config, sourceNode?.name ?? String(idx), idx, isDark)}
                <Path
                  d={linkPathGen(link) ?? ''}
                  fill="none"
                  stroke={linkColor}
                  strokeOpacity={0.32}
                  strokeWidth={Math.max(1.5, link.width ?? 2)}
                />
              {/each}
              {#each typedNodes as node, idx (`node-${node.name}-${idx}`)}
                {@const nx = node.x0 ?? 0}
                {@const ny = node.y0 ?? 0}
                {@const nw = Math.max(4, (node.x1 ?? nx + nodeWidth) - nx)}
                {@const nh = Math.max(4, (node.y1 ?? ny + 8) - ny)}
                {@const fill = node.color ?? resolveLayerChartColor(config, node.name, idx, isDark)}
                <Rect
                  x={nx}
                  y={ny}
                  width={nw}
                  height={nh}
                  rx={2}
                  {fill}
                  {...(onSelect ? { onclick: () => onSelect(node) } : {})}
                />
                <Text
                  x={nx + nw + 6}
                  y={ny + nh / 2}
                  value={`${node.name} (${formatChartNumberLocale(node.value ?? 0, locale)})`}
                  verticalAnchor="middle"
                  fill="var(--foreground)"
                  class="pointer-events-none text-[11px] font-medium tabular-nums"
                />
              {/each}
            {/snippet}
          </Sankey>
        </Svg>
      </Chart>
    </div>
  {/snippet}
</LayerChartContainer>
