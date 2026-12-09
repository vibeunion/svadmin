<script lang="ts">
  import { GitFork } from '@lucide/svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import { cn } from '../utils.js';
  import { computeSankeyLayout } from './sankey-layout.js';

  export interface SankeyNode {
    id: string;
    label: string;
    value?: number | undefined;
  }

  export interface SankeyLink {
    source: string;
    target: string;
    value: number;
    color?: string | undefined;
  }

  export interface SankeyChartProps {
    nodes: SankeyNode[];
    links: SankeyLink[];
    title?: string | undefined;
    height?: number | undefined;
    class?: string | undefined;
    onSelectNode?: ((node: SankeyNode) => void) | undefined;
  }

  let {
    nodes = [],
    links = [],
    title,
    height = 300,
    class: className = '',
    onSelectNode,
  }: SankeyChartProps = $props();

  const i18n = useTranslation();
  const chinese = $derived(i18n.locale.startsWith('zh'));
  const resolvedTitle = $derived(title ?? (chinese ? '业务路径流量桑基图' : 'Path Flow Sankey'));

  let hoveredNodeId = $state<string | null>(null);
  let hoveredLinkId = $state<string | null>(null);

  const svgWidth = 640;
  const svgHeight = $derived(Math.max(220, height));
  const layout = $derived(computeSankeyLayout(nodes, links, svgWidth, svgHeight));

  const hoveredLink = $derived(
    hoveredLinkId ? layout.links.find((l) => l.id === hoveredLinkId) ?? null : null,
  );
  const hoveredNode = $derived(
    hoveredNodeId ? layout.nodes.find((n) => n.id === hoveredNodeId) ?? null : null,
  );

  function isLinkHighlighted(linkId: string, sourceId: string, targetId: string): boolean {
    if (hoveredLinkId) return hoveredLinkId === linkId;
    if (hoveredNodeId) return sourceId === hoveredNodeId || targetId === hoveredNodeId;
    return true;
  }
</script>

<div
  data-svadmin-component="SankeyChart"
  class={cn(
    'w-full rounded-md border border-border bg-card text-card-foreground shadow-xs p-6 space-y-4',
    className,
  )}
>
  <div class="flex flex-wrap items-center justify-between gap-2 border-b border-border/60 pb-3">
    <div class="flex items-center gap-2.5">
      <div class="flex h-8 w-8 items-center justify-center rounded-lg bg-info/10 text-info border border-info/20">
        <GitFork class="h-4 w-4" />
      </div>
      <div>
        <h3 class="text-sm font-semibold text-foreground">{resolvedTitle}</h3>
        <p class="text-xs text-muted-foreground">
          {chinese ? '多节点间流量来源与流向权重分布' : 'Flow distribution across nodes'}
        </p>
      </div>
    </div>

    {#if hoveredLink}
      <div
        class="rounded-md border border-border bg-popover px-2.5 py-1 text-xs text-popover-foreground shadow-xs"
        role="status"
        data-sankey-tooltip
      >
        <span class="font-medium">{hoveredLink.sourceLabel}</span>
        <span class="mx-1 text-muted-foreground">→</span>
        <span class="font-medium">{hoveredLink.targetLabel}</span>
        <span class="ms-2 font-mono tabular-nums font-semibold text-primary">{hoveredLink.value.toLocaleString(i18n.locale)}</span>
        <span class="ms-1 text-muted-foreground">({hoveredLink.sharePercent}%)</span>
      </div>
    {:else if hoveredNode}
      <div
        class="rounded-md border border-border bg-popover px-2.5 py-1 text-xs text-popover-foreground shadow-xs"
        role="status"
        data-sankey-tooltip
      >
        <span class="font-medium">{hoveredNode.label}</span>
        <span class="ms-2 font-mono font-semibold text-primary">{hoveredNode.value.toLocaleString(i18n.locale)}</span>
      </div>
    {/if}
  </div>

  <!-- SVG Sankey Diagram -->
  <div class="relative w-full overflow-x-auto" style="min-height: {svgHeight}px;">
    {#if layout.nodes.length === 0}
      <div class="flex h-full min-h-[200px] items-center justify-center text-sm text-muted-foreground" data-sankey-empty>
        {chinese ? '暂无节点流向数据' : 'No Sankey flow data available'}
      </div>
    {:else}
      <svg
        viewBox="0 0 {svgWidth} {svgHeight}"
        class="w-full h-auto min-w-[420px]"
        style="height: {svgHeight}px;"
        role="img"
        aria-label={resolvedTitle}
        data-sankey-svg
      >
        <!-- Flow Ribbons -->
        {#each layout.links as link (link.id)}
          {@const active = isLinkHighlighted(link.id, link.sourceId, link.targetId)}
          <path
            d={link.path}
            fill={link.color}
            fill-opacity={hoveredLinkId === link.id ? 0.62 : active ? 0.34 : 0.1}
            stroke={hoveredLinkId === link.id ? link.color : 'none'}
            stroke-width="1"
            class="transition-opacity duration-150 cursor-pointer"
            role="presentation"
            data-sankey-link={link.id}
            onmouseenter={() => { hoveredLinkId = link.id; }}
            onmouseleave={() => { hoveredLinkId = null; }}
          >
            <title>{link.sourceLabel} → {link.targetLabel}: {link.value}</title>
          </path>
        {/each}

        <!-- Nodes -->
        {#each layout.nodes as node (node.id)}
          {@const isSelected = hoveredNodeId === node.id}
          {@const isRightSide = node.x > svgWidth * 0.6}
          <g
            role="button"
            tabindex="0"
            aria-label={`${node.label}: ${node.value}`}
            class="cursor-pointer outline-none"
            data-sankey-node={node.id}
            onclick={() => onSelectNode?.(node.raw)}
            onkeydown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onSelectNode?.(node.raw);
              }
            }}
            onmouseenter={() => { hoveredNodeId = node.id; }}
            onmouseleave={() => { hoveredNodeId = null; }}
            onfocus={() => { hoveredNodeId = node.id; }}
            onblur={() => { hoveredNodeId = null; }}
          >
            <rect
              x={node.x}
              y={node.y}
              width={node.width}
              height={node.height}
              rx="4"
              fill={node.color}
              stroke={isSelected ? 'var(--foreground)' : 'var(--card)'}
              stroke-width={isSelected ? 1.5 : 1}
            />
            <text
              x={isRightSide ? node.x - 8 : node.x + node.width + 8}
              y={node.y + node.height / 2}
              dy="0.32em"
              text-anchor={isRightSide ? 'end' : 'start'}
              fill="var(--foreground)"
              font-size="11"
              font-weight="600"
            >
              {node.label}
              <tspan fill="var(--muted-foreground)" font-weight="400"> ({node.value.toLocaleString(i18n.locale)})</tspan>
            </text>
          </g>
        {/each}
      </svg>
    {/if}
  </div>
</div>
