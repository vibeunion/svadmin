<script lang="ts">
  import { chord, ribbon, type Chord, type ChordGroup, type ChordSubgroup } from 'd3-chord';
  import { arc } from 'd3-shape';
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
  let hoveredLink = $state<{ source: string; target: string; value: number; color: string } | null>(null);

  $effect(() => {
    if (!containerEl) return;
    return observeChartWidth(containerEl, (nextWidth) => {
      measuredWidth = nextWidth;
    });
  });

  const renderSize = $derived(measuredWidth > 0 ? Math.max(180, Math.min(measuredWidth, size)) : size);
  const cx = $derived(renderSize / 2);
  const cy = $derived(renderSize / 2);
  const outerR = $derived(Math.max(30, renderSize / 2 - 28));
  const innerR = $derived(Math.max(18, outerR - 10));

  const nodeList = $derived.by(() => {
    if (nodes.length > 0) return nodes;
    const seen = new Set<string>();
    for (const l of links) {
      seen.add(l.source);
      seen.add(l.target);
    }
    return [...seen];
  });

  const chordModel = $derived.by(() => {
    const n = nodeList.length;
    if (n === 0) {
      return { groups: [] as Array<{ id: string; index: number; startAngle: number; endAngle: number; value: number; path: string; labelX: number; labelY: number; color: string }>, ribbons: [] as Array<{ key: string; source: string; target: string; value: number; path: string; color: string }> };
    }
    const indexMap = new Map(nodeList.map((id, idx) => [id, idx]));
    const matrix: number[][] = Array.from({ length: n }, () => Array.from({ length: n }, () => 0));
    for (const l of links) {
      const si = indexMap.get(l.source);
      const ti = indexMap.get(l.target);
      if (si === undefined || ti === undefined) continue;
      const row = matrix[si];
      if (row) row[ti] = (row[ti] ?? 0) + Math.max(0, l.value);
    }

    const layout = chord().padAngle(0.05)(matrix);
    const arcGen = arc<ChordGroup>().innerRadius(innerR).outerRadius(outerR);
    const ribbonGen = ribbon<Chord, ChordSubgroup>().radius(Math.max(8, innerR - 1));

    const groups = layout.groups.map((g) => {
      const id = nodeList[g.index] ?? String(g.index);
      const midAngle = (g.startAngle + g.endAngle) / 2 - Math.PI / 2;
      const labelR = outerR + 12;
      return {
        id,
        index: g.index,
        startAngle: g.startAngle,
        endAngle: g.endAngle,
        value: g.value,
        path: arcGen(g) ?? '',
        labelX: Math.cos(midAngle) * labelR,
        labelY: Math.sin(midAngle) * labelR,
        color: CHART_PALETTE[g.index % CHART_PALETTE.length] ?? 'var(--chart-1)',
      };
    });

    const ribbons = layout.map((c, idx) => {
      const source = nodeList[c.source.index] ?? String(c.source.index);
      const target = nodeList[c.target.index] ?? String(c.target.index);
      const color = CHART_PALETTE[c.source.index % CHART_PALETTE.length] ?? 'var(--chart-1)';
      return {
        key: `${source}-${target}-${idx}`,
        source,
        target,
        value: c.source.value,
        path: ribbonGen(c) ?? '',
        color,
      };
    });

    return { groups, ribbons };
  });
</script>

<div bind:this={containerEl} class="relative inline-flex max-w-full flex-col items-center gap-2 {className}" data-svadmin-component="ChordChart">
  <svg width={renderSize} height={renderSize} viewBox={`0 0 ${renderSize} ${renderSize}`} class="h-auto max-w-full" role="img" aria-label="Chord chart">
    <g transform={`translate(${cx}, ${cy})`}>
      {#each chordModel.ribbons as item (item.key)}
        {#if item.path}
          <!-- svelte-ignore a11y_no_static_element_interactions -->
          <path
            data-chord-ribbon
            d={item.path}
            fill={item.color}
            fill-opacity={hoveredLink?.source === item.source && hoveredLink?.target === item.target ? '0.85' : '0.42'}
            stroke={item.color}
            stroke-width="0.75"
            stroke-opacity="0.7"
            onmouseenter={() => (hoveredLink = { source: item.source, target: item.target, value: item.value, color: item.color })}
            onmouseleave={() => (hoveredLink = null)}
          >
            <title>{item.source} → {item.target}: {item.value}</title>
          </path>
        {/if}
      {/each}
      {#each chordModel.groups as grp (grp.id)}
        {#if grp.path}
          <path data-chord-arc={grp.id} d={grp.path} fill={grp.color} stroke="var(--background)" stroke-width="1">
            <title>{grp.id}: {grp.value}</title>
          </path>
        {/if}
        <text
          x={grp.labelX}
          y={grp.labelY}
          text-anchor={grp.labelX < -4 ? 'end' : grp.labelX > 4 ? 'start' : 'middle'}
          dominant-baseline="middle"
          fill="var(--foreground)"
          font-size="10"
        >
          {grp.id}
        </text>
      {/each}
    </g>
  </svg>
  {#if showTooltip && hoveredLink}
    <div class="pointer-events-none absolute top-1 right-1 z-10">
      <ChartTooltip
        title={`${hoveredLink.source} → ${hoveredLink.target}`}
        value={hoveredLink.value}
        color={hoveredLink.color}
      />
    </div>
  {/if}
  {#if showLegend && nodeList.length > 0}
    <div class="flex flex-wrap justify-center gap-x-3 gap-y-1 text-xs text-muted-foreground" data-chart-legend>
      {#each nodeList as nodeId, idx (nodeId)}
        <span class="inline-flex items-center gap-1.5">
          <span class="h-2 w-2 rounded-full" style:background-color={CHART_PALETTE[idx % CHART_PALETTE.length]}></span>
          {nodeId}
        </span>
      {/each}
    </div>
  {/if}
</div>
