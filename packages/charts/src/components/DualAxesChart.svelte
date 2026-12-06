<script lang="ts">
  import ChartTooltip from './ChartTooltip.svelte';
  import { observeChartWidth } from './chart-utils.js';

  export interface DualAxesDatum {
    label: string;
    barValue: number;
    lineValue: number;
  }

  let {
    data = [],
    width = 480,
    height = 240,
    barLabel = 'Volume',
    lineLabel = 'Rate',
    showTooltip = true,
    showLegend = true,
    class: className = '',
  }: {
    data?: DualAxesDatum[];
    width?: number;
    height?: number;
    barLabel?: string;
    lineLabel?: string;
    showTooltip?: boolean;
    showLegend?: boolean;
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
  const pad = { top: 20, right: 36, bottom: 28, left: 36 };
  const iw = $derived(Math.max(40, renderWidth - pad.left - pad.right));
  const ih = $derived(Math.max(40, height - pad.top - pad.bottom));
  const maxBar = $derived(Math.max(1, ...data.map((d) => d.barValue)));
  const maxLine = $derived(Math.max(1, ...data.map((d) => d.lineValue)));
  const stepX = $derived(data.length ? iw / data.length : iw);
  const barW = $derived(Math.max(10, stepX * 0.45));
  const linePoints = $derived(
    data.map((d, i) => `${pad.left + i * stepX + stepX / 2},${pad.top + ih - (d.lineValue / maxLine) * ih}`).join(' '),
  );
  const hoveredPoint = $derived(showTooltip && hoveredIndex !== null ? (data[hoveredIndex] ?? null) : null);
</script>

<div bind:this={containerEl} class="relative w-full {className}" data-svadmin-component="DualAxesChart">
  {#if data.length === 0}
    <p class="py-8 text-center text-sm text-muted-foreground">No data</p>
  {:else}
    <svg viewBox={`0 0 ${renderWidth} ${height}`} class="h-auto w-full" role="img" aria-label="Dual axes chart">
      {#each data as d, i (d.label + i)}
        {@const bh = (d.barValue / maxBar) * ih}
        {@const bx = pad.left + i * stepX + (stepX - barW) / 2}
        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <rect
          x={bx}
          y={pad.top + ih - bh}
          width={barW}
          height={bh}
          rx="3"
          fill="var(--chart-1)"
          opacity={hoveredIndex === i ? '1' : '0.82'}
          onmouseenter={() => (hoveredIndex = i)}
          onmouseleave={() => (hoveredIndex = null)}
        >
          <title>{d.label} Bar:{d.barValue} Line:{d.lineValue}</title>
        </rect>
        <text x={bx + barW / 2} y={height - 8} text-anchor="middle" fill="var(--muted-foreground)" font-size="10">{d.label}</text>
      {/each}
      {#if linePoints}
        <polyline points={linePoints} fill="none" stroke="var(--chart-2)" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round" pointer-events="none" />
      {/if}
    </svg>
    {#if hoveredPoint}
      <div class="pointer-events-none absolute top-2 right-2 z-10">
        <ChartTooltip
          title={hoveredPoint.label}
          seriesName={`${barLabel} / ${lineLabel}`}
          value={`${hoveredPoint.barValue} / ${hoveredPoint.lineValue}`}
          color="var(--chart-1)"
        />
      </div>
    {/if}
    {#if showLegend}
      <div class="mt-2 flex flex-wrap justify-center gap-4 text-xs text-muted-foreground">
        <span class="inline-flex items-center gap-1.5"><span class="h-2.5 w-2.5 rounded-sm" style:background-color="var(--chart-1)"></span>{barLabel}</span>
        <span class="inline-flex items-center gap-1.5"><span class="h-0.5 w-3" style:background-color="var(--chart-2)"></span>{lineLabel}</span>
      </div>
    {/if}
  {/if}
</div>
