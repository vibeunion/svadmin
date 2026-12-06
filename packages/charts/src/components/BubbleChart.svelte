<script lang="ts">
  import ChartTooltip from './ChartTooltip.svelte';
  import { CHART_PALETTE, observeChartWidth } from './chart-utils.js';

  export interface BubbleDatum {
    label: string;
    x: number;
    y: number;
    size: number;
    color?: string;
  }

  let {
    data = [],
    width = 480,
    height = 240,
    showLegend = true,
    showTooltip = true,
    class: className = '',
  }: {
    data?: BubbleDatum[];
    width?: number;
    height?: number;
    showLegend?: boolean;
    showTooltip?: boolean;
    class?: string;
  } = $props();

  let containerEl = $state<HTMLElement | null>(null);
  let measuredWidth = $state(0);
  let hoveredIndex = $state<number | null>(null);

  $effect(() => {
    if (!containerEl) return;
    return observeChartWidth(containerEl, (nextWidth) => {
      measuredWidth = nextWidth;
    });
  });

  const renderWidth = $derived(measuredWidth > 0 ? Math.max(240, measuredWidth) : width);
  const pad = { top: 18, right: 24, bottom: 28, left: 36 };
  const iw = $derived(Math.max(40, renderWidth - pad.left - pad.right));
  const ih = $derived(Math.max(40, height - pad.top - pad.bottom));
  const maxX = $derived(Math.max(1, ...data.map((d) => d.x)));
  const maxY = $derived(Math.max(1, ...data.map((d) => d.y)));
  const maxS = $derived(Math.max(1, ...data.map((d) => d.size)));
  const hoveredBubble = $derived(showTooltip && hoveredIndex !== null ? (data[hoveredIndex] ?? null) : null);
  const hoveredColor = $derived(hoveredBubble?.color ?? (hoveredIndex !== null ? CHART_PALETTE[hoveredIndex % CHART_PALETTE.length] : undefined));
</script>

<div bind:this={containerEl} class="relative w-full {className}" data-svadmin-component="BubbleChart">
  {#if data.length === 0}
    <p class="py-8 text-center text-sm text-muted-foreground">No data</p>
  {:else}
    <svg viewBox={`0 0 ${renderWidth} ${height}`} class="h-auto w-full" role="img" aria-label="Bubble chart">
      <line x1={pad.left} y1={pad.top + ih} x2={pad.left + iw} y2={pad.top + ih} stroke="var(--border)" />
      <line x1={pad.left} y1={pad.top} x2={pad.left} y2={pad.top + ih} stroke="var(--border)" />
      {#each data as d, i (d.label + i)}
        {@const cx = pad.left + (d.x / maxX) * iw}
        {@const cy = pad.top + ih - (d.y / maxY) * ih}
        {@const r = 6 + (d.size / maxS) * 18}
        {@const color = d.color ?? CHART_PALETTE[i % CHART_PALETTE.length]}
        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <circle
          {cx}
          {cy}
          r={hoveredIndex === i ? r + 2 : r}
          fill={color}
          fill-opacity={hoveredIndex === i ? '0.92' : '0.72'}
          stroke="var(--background)"
          stroke-width="1.5"
          onmouseenter={() => (hoveredIndex = i)}
          onmouseleave={() => (hoveredIndex = null)}
        >
          <title>{d.label}: ({d.x}, {d.y}) · {d.size}</title>
        </circle>
      {/each}
    </svg>
    {#if hoveredBubble}
      <div class="pointer-events-none absolute top-2 right-2 z-10">
        <ChartTooltip
          title={hoveredBubble.label}
          seriesName={`(${hoveredBubble.x}, ${hoveredBubble.y})`}
          value={hoveredBubble.size}
          color={hoveredColor}
        />
      </div>
    {/if}
    {#if showLegend}
      <div class="mt-2 flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs text-muted-foreground">
        {#each data.slice(0, 6) as d, i (d.label + i)}
          <span class="inline-flex items-center gap-1.5">
            <span class="h-2.5 w-2.5 rounded-full" style:background-color={d.color ?? CHART_PALETTE[i % CHART_PALETTE.length]}></span>
            {d.label}
          </span>
        {/each}
      </div>
    {/if}
  {/if}
</div>
