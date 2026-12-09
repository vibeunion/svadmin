<script lang="ts">
  import ChartTooltip from './ChartTooltip.svelte';
  import { CHART_PALETTE, observeChartWidth } from './chart-utils.js';
  import { chartMessages } from './chart-i18n.js';

  export interface RadialBarDatum {
    label: string;
    value: number;
    max?: number;
    color?: string;
  }

  let {
    data = [],
    size = 220,
    locale,
    showTooltip = true,
    showLegend = true,
    class: className = '',
  }: {
    data?: RadialBarDatum[];
    size?: number;
    locale?: string;
    showTooltip?: boolean;
    showLegend?: boolean;
    class?: string;
  } = $props();

  const msg = $derived(chartMessages(locale));

  let containerEl = $state<HTMLElement | null>(null);
  let measuredWidth = $state(0);
  let hoveredIndex = $state<number | null>(null);

  $effect(() => {
    if (!containerEl) return;
    return observeChartWidth(containerEl, (nextWidth) => {
      measuredWidth = nextWidth;
    });
  });

  const renderSize = $derived(measuredWidth > 0 ? Math.max(160, Math.min(measuredWidth, size)) : size);
  const cx = $derived(renderSize / 2);
  const cy = $derived(renderSize / 2);
  const ringGap = 14;
  const hoveredBar = $derived(showTooltip && hoveredIndex !== null ? (data[hoveredIndex] ?? null) : null);
  const hoveredColor = $derived(hoveredBar?.color ?? (hoveredIndex !== null ? CHART_PALETTE[hoveredIndex % CHART_PALETTE.length] : undefined));
</script>

<div bind:this={containerEl} class="relative inline-flex max-w-full flex-col items-center gap-2 {className}" data-svadmin-component="RadialBarChart">
  {#if data.length === 0}
    <p class="py-8 text-sm text-muted-foreground">{msg.empty}</p>
  {:else}
    <svg width={renderSize} height={renderSize} viewBox={`0 0 ${renderSize} ${renderSize}`} class="h-auto max-w-full" role="img" aria-label="Radial bar chart">
      {#each data as d, i (d.label)}
        {@const r = Math.max(16, cx - 16 - i * ringGap)}
        {@const c = 2 * Math.PI * r}
        {@const pct = Math.max(0, Math.min(1, d.value / Math.max(1, d.max ?? 100)))}
        {@const color = d.color ?? CHART_PALETTE[i % CHART_PALETTE.length]}
        <circle {cx} {cy} {r} fill="none" stroke="var(--muted)" stroke-width="8" />
        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <circle
          {cx}
          {cy}
          {r}
          fill="none"
          stroke={color}
          stroke-width={hoveredIndex === i ? '10' : '8'}
          stroke-linecap="round"
          stroke-dasharray={`${c * pct} ${c}`}
          transform={`rotate(-90 ${cx} ${cy})`}
          onmouseenter={() => (hoveredIndex = i)}
          onmouseleave={() => (hoveredIndex = null)}
        >
          <title>{d.label}: {d.value}</title>
        </circle>
      {/each}
    </svg>
    {#if hoveredBar}
      <div class="pointer-events-none absolute top-1 right-1 z-10">
        <ChartTooltip
          title={hoveredBar.label}
          value={`${hoveredBar.value}${hoveredBar.max ? ` / ${hoveredBar.max}` : ''}`}
          color={hoveredColor}
        />
      </div>
    {/if}
    {#if showLegend}
      <div class="flex flex-wrap justify-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
        {#each data as d, i (d.label)}
          <span class="inline-flex items-center gap-1.5">
            <span class="h-2.5 w-2.5 rounded-full" style:background-color={d.color ?? CHART_PALETTE[i % CHART_PALETTE.length]}></span>
            {d.label}
          </span>
        {/each}
      </div>
    {/if}
  {/if}
</div>
