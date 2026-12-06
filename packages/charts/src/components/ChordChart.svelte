<script lang="ts">
  import ChartTooltip from './ChartTooltip.svelte';
  import { CHART_PALETTE, observeChartWidth } from './chart-utils.js';

  export interface ChordLink {
    source: string;
    target: string;
    value: number;
  }

  let {
    nodes = [],
    links = [],
    size = 240,
    showTooltip = true,
    showLegend = true,
    class: className = '',
  }: {
    nodes?: string[];
    links?: ChordLink[];
    size?: number;
    showTooltip?: boolean;
    showLegend?: boolean;
    class?: string;
  } = $props();

  let containerEl = $state<HTMLElement | null>(null);
  let measuredWidth = $state(0);
  let hoveredLink = $state<ChordLink | null>(null);

  $effect(() => {
    if (!containerEl) return;
    return observeChartWidth(containerEl, (nextWidth) => {
      measuredWidth = nextWidth;
    });
  });

  const renderSize = $derived(measuredWidth > 0 ? Math.max(180, Math.min(measuredWidth, size)) : size);
  const cx = $derived(renderSize / 2);
  const cy = $derived(renderSize / 2);
  const r = $derived(renderSize / 2 - 28);

  const nodeCoords = $derived.by(() => {
    const count = Math.max(1, nodes.length);
    return new Map(
      nodes.map((id, i) => {
        const angle = (i / count) * Math.PI * 2 - Math.PI / 2;
        return [id, { id, x: cx + Math.cos(angle) * r, y: cy + Math.sin(angle) * r, idx: i }];
      }),
    );
  });
</script>

<div bind:this={containerEl} class="relative inline-flex max-w-full flex-col items-center gap-2 {className}" data-svadmin-component="ChordChart">
  <svg width={renderSize} height={renderSize} viewBox={`0 0 ${renderSize} ${renderSize}`} class="h-auto max-w-full" role="img" aria-label="Chord chart">
    {#each links as link, i (link.source + link.target + i)}
      {@const src = nodeCoords.get(link.source)}
      {@const tgt = nodeCoords.get(link.target)}
      {#if src && tgt}
        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <path
          d={`M ${src.x} ${src.y} Q ${cx} ${cy} ${tgt.x} ${tgt.y}`}
          fill="none"
          stroke={CHART_PALETTE[src.idx % CHART_PALETTE.length]}
          stroke-width={Math.max(1.5, Math.min(8, link.value / 10))}
          stroke-opacity={hoveredLink === link ? '0.9' : '0.45'}
          onmouseenter={() => (hoveredLink = link)}
          onmouseleave={() => (hoveredLink = null)}
        >
          <title>{link.source} → {link.target}: {link.value}</title>
        </path>
      {/if}
    {/each}
    {#each [...nodeCoords.values()] as node (node.id)}
      <circle cx={node.x} cy={node.y} r="6" fill={CHART_PALETTE[node.idx % CHART_PALETTE.length]}>
        <title>{node.id}</title>
      </circle>
      <text x={node.x} y={node.y - 10} text-anchor="middle" fill="var(--foreground)" font-size="10">{node.id}</text>
    {/each}
  </svg>
  {#if showTooltip && hoveredLink}
    <div class="pointer-events-none absolute top-1 right-1 z-10">
      <ChartTooltip
        title={`${hoveredLink.source} → ${hoveredLink.target}`}
        value={hoveredLink.value}
        color={CHART_PALETTE[(nodeCoords.get(hoveredLink.source)?.idx ?? 0) % CHART_PALETTE.length]}
      />
    </div>
  {/if}
  {#if showLegend && nodes.length > 0}
    <div class="flex flex-wrap justify-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
      {#each [...nodeCoords.values()] as node (node.id)}
        <span class="inline-flex items-center gap-1.5">
          <span class="h-2 w-2 rounded-full" style:background-color={CHART_PALETTE[node.idx % CHART_PALETTE.length]}></span>
          {node.id}
        </span>
      {/each}
    </div>
  {/if}
</div>
