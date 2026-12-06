<script lang="ts">
  import ChartTooltip from './ChartTooltip.svelte';

  export interface CalendarHeatmapDatum {
    date: string;
    value: number;
  }

  let {
    data = [],
    weeks = 12,
    showTooltip = true,
    showLegend = true,
    class: className = '',
  }: {
    data?: CalendarHeatmapDatum[];
    weeks?: number;
    showTooltip?: boolean;
    showLegend?: boolean;
    class?: string;
  } = $props();

  let hoveredDatum = $state<CalendarHeatmapDatum | null>(null);
  const cell = 14;
  const gap = 3;
  const maxVal = $derived(Math.max(1, ...data.map((d) => d.value)));
  const grid = $derived.by(() => {
    const items = data.slice(0, weeks * 7);
    return items.map((d, idx) => ({
      ...d,
      col: Math.floor(idx / 7),
      row: idx % 7,
      opacity: 0.15 + (d.value / maxVal) * 0.85,
    }));
  });
  const svgW = $derived(Math.max(120, Math.max(weeks, Math.ceil(grid.length / 7)) * (cell + gap) + 8));
  const svgH = 7 * (cell + gap) + 8;
</script>

<div class="relative w-full overflow-x-auto {className}" data-svadmin-component="CalendarHeatmapChart">
  <svg width={svgW} height={svgH} viewBox={`0 0 ${svgW} ${svgH}`} class="max-w-full" role="img" aria-label="Calendar heatmap chart">
    {#each grid as d (d.date + d.col + d.row)}
      <!-- svelte-ignore a11y_no_static_element_interactions -->
      <rect
        x={4 + d.col * (cell + gap)}
        y={4 + d.row * (cell + gap)}
        width={cell}
        height={cell}
        rx="2"
        fill="var(--primary)"
        fill-opacity={d.opacity}
        stroke={hoveredDatum?.date === d.date ? 'var(--foreground)' : 'none'}
        stroke-width="1"
        onmouseenter={() => (hoveredDatum = d)}
        onmouseleave={() => (hoveredDatum = null)}
      >
        <title>{d.date}: {d.value}</title>
      </rect>
    {/each}
  </svg>
  {#if showTooltip && hoveredDatum}
    <div class="pointer-events-none absolute top-1 right-1 z-10">
      <ChartTooltip title={hoveredDatum.date} value={hoveredDatum.value} color="var(--primary)" />
    </div>
  {/if}
  {#if showLegend && data.length > 0}
    <div class="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
      <span>Less</span>
      {#each [0.15, 0.35, 0.55, 0.8, 1] as level (level)}
        <span class="h-2.5 w-2.5 rounded-sm bg-primary" style:opacity={level}></span>
      {/each}
      <span>More</span>
    </div>
  {/if}
</div>
