<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { hierarchy, treemap, type HierarchyRectangularNode } from 'd3-hierarchy';
  import ChartTooltip from './ChartTooltip.svelte';
  import ChartStatusState from './ChartStatusState.svelte';
  import type { TreemapNode } from './treemap.js';

  interface Props {
    data: TreemapNode;
    height?: number;
    width?: number;
    padding?: number;
    colors?: string[];
    showTooltip?: boolean;
    loading?: boolean;
    error?: string | boolean | Error | null;
    emptyText?: string;
    locale?: string;
    format?: (value: number) => string;
    class?: string;
    onselect?: (node: TreemapNode) => void;
    onSelect?: (node: TreemapNode) => void;
  }

  let {
    data,
    height = 280,
    width: initialWidth = 480,
    padding = 2,
    colors = ['var(--chart-1)', 'var(--chart-2)', 'var(--chart-3)', 'var(--chart-4)', 'var(--chart-5)'],
    showTooltip = true,
    loading = false,
    error = null,
    emptyText,
    locale,
    format = (value: number) => value.toLocaleString(),
    class: className = '',
    onselect,
    onSelect,
  }: Props = $props();

  let host = $state<HTMLDivElement | null>(null);
  let width = $state(untrack(() => initialWidth));
  let hoveredNode = $state<{ name: string; value: number; color: string } | null>(null);

  const leaves = $derived.by<HierarchyRectangularNode<TreemapNode>[]>(() => {
    const root = hierarchy<TreemapNode>(data)
      .sum((node) => Math.max(0, node.value ?? 0))
      .sort((a, b) => (b.value ?? 0) - (a.value ?? 0));
    if ((root.value ?? 0) <= 0 && (!root.children || root.children.length === 0)) {
      return [];
    }
    const laidOut = treemap<TreemapNode>()
      .size([Math.max(40, width), Math.max(40, height)])
      .paddingInner(padding)
      .paddingOuter(padding)(root);
    return laidOut.leaves();
  });

  function colorOf(node: HierarchyRectangularNode<TreemapNode>, index: number): string {
    return node.data.color ?? colors[index % colors.length] ?? 'var(--chart-1)';
  }

  function handleSelect(node: TreemapNode): void {
    onselect?.(node);
    onSelect?.(node);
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

<div bind:this={host} class="relative {className}" style={`width:100%;height:${height}px`} data-svadmin-component="TreemapChart">
  {#if loading || error || leaves.length === 0}
    <ChartStatusState {loading} {error} empty={leaves.length === 0} {emptyText} {locale} {height} />
  {:else}
    <svg viewBox={`0 0 ${width} ${height}`} width="100%" {height} role="img" aria-label="Treemap chart">
      {#each leaves as node, index (`${node.data.name}-${index}`)}
        {@const boxWidth = node.x1 - node.x0}
        {@const boxHeight = node.y1 - node.y0}
        {#if boxWidth > 1 && boxHeight > 1}
          <g
            role="button"
            tabindex="0"
            aria-label={`${node.data.name}: ${format(node.value ?? 0)}`}
            style="cursor:pointer"
            onmouseenter={() => (hoveredNode = { name: node.data.name, value: node.value ?? 0, color: colorOf(node, index) })}
            onmouseleave={() => (hoveredNode = null)}
            onclick={() => handleSelect(node.data)}
            onkeydown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                handleSelect(node.data);
              }
            }}
          >
            <rect
              x={node.x0}
              y={node.y0}
              width={Math.max(0, boxWidth)}
              height={Math.max(0, boxHeight)}
              rx="2"
              fill={colorOf(node, index)}
              fill-opacity="0.82"
              stroke="var(--background)"
              stroke-width="2"
            >
              <title>{node.data.name}: {format(node.value ?? 0)}</title>
            </rect>
            {#if boxWidth > 64 && boxHeight > 28}
              <rect
                x={node.x0 + 3}
                y={node.y0 + 4}
                width={Math.max(0, Math.min(boxWidth - 6, boxWidth * 0.92))}
                height={boxHeight > 42 ? 32 : 18}
                rx="2"
                fill="var(--card)"
                fill-opacity="0.88"
                pointer-events="none"
              />
              <text
                x={node.x0 + 7}
                y={node.y0 + 16}
                fill="var(--foreground)"
                font-size="11"
                font-weight="600"
                pointer-events="none"
              >
                {node.data.name}
              </text>
              {#if boxHeight > 42}
                <text
                  x={node.x0 + 7}
                  y={node.y0 + 30}
                  fill="var(--muted-foreground)"
                  font-size="10"
                  pointer-events="none"
                >
                  {format(node.value ?? 0)}
                </text>
              {/if}
            {/if}
          </g>
        {/if}
      {/each}
    </svg>
    {#if showTooltip && hoveredNode}
      <div class="pointer-events-none absolute top-2 right-2 z-10">
        <ChartTooltip title={hoveredNode.name} value={format(hoveredNode.value)} color={hoveredNode.color} />
      </div>
    {/if}
  {/if}
</div>
