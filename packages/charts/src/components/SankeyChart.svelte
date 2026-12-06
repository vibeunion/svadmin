<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { Chart, Layer } from 'layerchart';
  import { Sankey } from 'layerchart/graph';
  import ChartTooltip from './ChartTooltip.svelte';
  import type { SankeyData, SankeyNode as SankeyNodeInput } from './sankey.js';

  interface Props {
    data: SankeyData;
    height?: number;
    width?: number;
    nodeWidth?: number;
    nodePadding?: number;
    showTooltip?: boolean;
    format?: (value: number) => string;
    class?: string;
  }

  let {
    data,
    height = 280,
    width: initialWidth = 480,
    nodeWidth = 8,
    nodePadding = 12,
    showTooltip = true,
    format = (value: number) => value.toLocaleString(),
    class: className = '',
  }: Props = $props();

  let host = $state<HTMLDivElement | null>(null);
  let width = $state(untrack(() => initialWidth));
  let hoveredTooltip = $state<{ title: string; value: string; color: string } | null>(null);

  interface PositionedNode extends SankeyNodeInput {
    x0: number;
    x1: number;
    y0: number;
    y1: number;
    value: number;
  }

  interface PositionedLink {
    index: number;
    value: number;
    width: number;
    color?: string;
    source: PositionedNode;
    target: PositionedNode;
  }

  onMount(() => {
    if (!host || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry && entry.contentRect.width > 0) width = entry.contentRect.width;
    });
    observer.observe(host);
    return () => observer.disconnect();
  });
</script>

<div bind:this={host} class="relative {className}" style={`width:100%;height:${height}px`} data-svadmin-component="SankeyChart">
  {#if data.nodes.length > 0 && data.links.length > 0}
  <Chart data={data} {width} {height} padding={{ top: 8, right: 8, bottom: 8, left: 8 }} ssr={false}>
    <Layer>
      <Sankey nodeId={(node: SankeyNodeInput) => node.id} {nodeWidth} {nodePadding}>
        {#snippet children({ nodes, links })}
          {#each links as rawLink, linkIndex (linkIndex)}
            {@const link = rawLink as unknown as PositionedLink}
            {@const curve = (link.source.x1 + link.target.x0) / 2}
            <!-- svelte-ignore a11y_no_static_element_interactions -->
            <path
              d={`M ${link.source.x1},${link.source.y0 + link.width / 2} C ${curve},${link.source.y0 + link.width / 2} ${curve},${link.target.y0 + link.width / 2} ${link.target.x0},${link.target.y0 + link.width / 2}`}
              fill="none"
              stroke={link.color ?? 'var(--chart-2)'}
              stroke-opacity={hoveredTooltip?.title === `${link.source.label ?? link.source.id} → ${link.target.label ?? link.target.id}` ? '0.75' : '0.35'}
              stroke-width={Math.max(1, link.width)}
              onmouseenter={() =>
                (hoveredTooltip = {
                  title: `${link.source.label ?? link.source.id} → ${link.target.label ?? link.target.id}`,
                  value: format(link.value),
                  color: link.color ?? 'var(--chart-2)',
                })}
              onmouseleave={() => (hoveredTooltip = null)}
            >
              <title>{link.source.label ?? link.source.id} → {link.target.label ?? link.target.id}: {format(link.value)}</title>
            </path>
          {/each}
          {#each nodes as rawNode, nodeIndex (nodeIndex)}
            {@const node = rawNode as unknown as PositionedNode}
            {@const isRightEdge = node.x1 > width * 0.7}
            <g>
              <!-- svelte-ignore a11y_no_static_element_interactions -->
              <rect
                x={node.x0}
                y={node.y0}
                width={Math.max(1, node.x1 - node.x0)}
                height={Math.max(1, node.y1 - node.y0)}
                rx="2"
                fill={node.color ?? 'var(--chart-1)'}
                onmouseenter={() =>
                  (hoveredTooltip = {
                    title: node.label ?? node.id,
                    value: format(node.value),
                    color: node.color ?? 'var(--chart-1)',
                  })}
                onmouseleave={() => (hoveredTooltip = null)}
              >
                <title>{node.label ?? node.id}: {format(node.value)}</title>
              </rect>
              <text
                x={isRightEdge ? node.x0 - 6 : node.x1 + 6}
                y={(node.y0 + node.y1) / 2}
                text-anchor={isRightEdge ? 'end' : 'start'}
                dominant-baseline="middle"
                fill="var(--foreground)"
                font-size="11"
              >
                {node.label ?? node.id}
              </text>
            </g>
          {/each}
        {/snippet}
      </Sankey>
    </Layer>
  </Chart>
  {#if showTooltip && hoveredTooltip}
    <div class="pointer-events-none absolute top-2 right-2 z-10">
      <ChartTooltip title={hoveredTooltip.title} value={hoveredTooltip.value} color={hoveredTooltip.color} />
    </div>
  {/if}
  {/if}
</div>
