<script lang="ts">
  import { CHART_PALETTE, observeChartWidth } from './chart-utils.js';
  import { chartMessages, formatChartNumberLocale } from './chart-i18n.js';
  import { createLinearAxisScale, scaleSqrt } from './chart-scales.js';
  import ChartInteractiveOverlay from './ChartInteractiveOverlay.svelte';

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
    locale,
    showLegend = true,
    showTooltip = true,
    class: className = '',
  }: {
    data?: BubbleDatum[];
    width?: number;
    height?: number;
    locale?: string;
    showLegend?: boolean;
    showTooltip?: boolean;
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

  const renderWidth = $derived(measuredWidth > 0 ? Math.max(240, measuredWidth) : width);
  const pad = { top: 18, right: 24, bottom: 28, left: 44 };
  const iw = $derived(Math.max(40, renderWidth - pad.left - pad.right));
  const ih = $derived(Math.max(40, height - pad.top - pad.bottom));
  const xScaleInfo = $derived(
    createLinearAxisScale(data.map((d) => d.x), [pad.left, pad.left + iw], { includeZero: true, tickCount: 5 }),
  );
  const yScaleInfo = $derived(
    createLinearAxisScale(data.map((d) => d.y), [pad.top + ih, pad.top], { includeZero: true, tickCount: 5 }),
  );
  const maxS = $derived(Math.max(1, ...data.map((d) => Math.max(0, d.size))));
  const radiusScale = $derived(scaleSqrt().domain([0, maxS]).range([4, 22]));
  const hoveredBubble = $derived(showTooltip && hoveredIndex !== null ? (data[hoveredIndex] ?? null) : null);
  const hoveredColor = $derived(hoveredBubble?.color ?? (hoveredIndex !== null ? CHART_PALETTE[hoveredIndex % CHART_PALETTE.length] : undefined));
</script>

<div bind:this={containerEl} class="relative w-full {className}" data-svadmin-component="BubbleChart">
  {#if data.length === 0}
    <p class="py-8 text-center text-sm text-muted-foreground">{msg.empty}</p>
  {:else}
    <svg viewBox={`0 0 ${renderWidth} ${height}`} class="h-auto w-full" role="img" aria-label="Bubble chart">
      {#each yScaleInfo.ticks as tickVal (tickVal)}
        {@const gy = yScaleInfo.scale(tickVal)}
        <line x1={pad.left} y1={gy} x2={pad.left + iw} y2={gy} stroke="var(--border)" stroke-dasharray={tickVal === 0 ? 'none' : '3 3'} opacity={tickVal === 0 ? '0.8' : '0.45'} />
        <text x={pad.left - 6} y={gy + 3} text-anchor="end" fill="var(--muted-foreground)" font-size="9">{formatChartNumberLocale(tickVal, locale)}</text>
      {/each}
      {#each xScaleInfo.ticks as tickVal (tickVal)}
        {@const gx = xScaleInfo.scale(tickVal)}
        <line x1={gx} y1={pad.top} x2={gx} y2={pad.top + ih} stroke="var(--border)" stroke-dasharray={tickVal === 0 ? 'none' : '3 3'} opacity={tickVal === 0 ? '0.8' : '0.45'} />
        <text x={gx} y={height - 10} text-anchor="middle" fill="var(--muted-foreground)" font-size="9">{formatChartNumberLocale(tickVal, locale)}</text>
      {/each}
      <line x1={pad.left} y1={pad.top + ih} x2={pad.left + iw} y2={pad.top + ih} stroke="var(--border)" />
      <line x1={pad.left} y1={pad.top} x2={pad.left} y2={pad.top + ih} stroke="var(--border)" />
      {#each data as d, i (d.label + i)}
        {@const cx = xScaleInfo.scale(d.x)}
        {@const cy = yScaleInfo.scale(d.y)}
        {@const r = radiusScale(Math.max(0, d.size))}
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
      <ChartInteractiveOverlay
        visible
        x={xScaleInfo.scale(hoveredBubble.x)}
        y={yScaleInfo.scale(hoveredBubble.y)}
        containerWidth={renderWidth}
        title={hoveredBubble.label}
        items={[
          { name: 'X / Y', value: `${formatChartNumberLocale(hoveredBubble.x, locale)}, ${formatChartNumberLocale(hoveredBubble.y, locale)}`, color: hoveredColor },
          { name: msg.actual, value: formatChartNumberLocale(hoveredBubble.size, locale), color: hoveredColor },
        ]}
        {locale}
      />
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
