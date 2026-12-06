<script lang="ts">
  import ChartTooltip from './ChartTooltip.svelte';
  import { CHART_PALETTE, observeChartWidth } from './chart-utils.js';

  interface Slice {
    label: string;
    value: number;
    color?: string;
  }

  interface Props {
    data: Slice[];
    size?: number;
    innerRadius?: number;
    showLegend?: boolean;
    showTooltip?: boolean;
    class?: string;
  }

  let {
    data,
    size = 220,
    innerRadius = 24,
    showLegend = true,
    showTooltip = true,
    class: className = '',
  }: Props = $props();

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
  const hoveredItem = $derived(showTooltip && hoveredIndex !== null ? (data[hoveredIndex] ?? null) : null);
  const hoveredColor = $derived(hoveredItem?.color ?? (hoveredIndex !== null ? CHART_PALETTE[hoveredIndex % CHART_PALETTE.length] : undefined));
  const center = $derived(renderSize / 2);
  const outer = $derived(renderSize / 2 - 8);
  const max = $derived(Math.max(...data.map((item) => item.value), 1));
  const angle = $derived(360 / Math.max(data.length, 1));

  function polar(radius: number, angleDeg: number) {
    const rad = ((angleDeg - 90) * Math.PI) / 180;
    return { x: center + radius * Math.cos(rad), y: center + radius * Math.sin(rad) };
  }

  function wedge(index: number, value: number) {
    const start = index * angle;
    const end = start + angle - 0.6;
    const r = innerRadius + (outer - innerRadius) * Math.sqrt(value / (max || 1));
    const p1 = polar(innerRadius, start);
    const p2 = polar(r, start);
    const p3 = polar(r, end);
    const p4 = polar(innerRadius, end);
    const large = end - start > 180 ? 1 : 0;
    return [
      `M ${p1.x} ${p1.y}`,
      `L ${p2.x} ${p2.y}`,
      `A ${r} ${r} 0 ${large} 1 ${p3.x} ${p3.y}`,
      `L ${p4.x} ${p4.y}`,
      `A ${innerRadius} ${innerRadius} 0 ${large} 0 ${p1.x} ${p1.y}`,
      'Z',
    ].join(' ');
  }
</script>

<div bind:this={containerEl} class="relative inline-flex max-w-full flex-col items-center gap-3 {className}">
  {#if data.length === 0}
    <p class="py-8 text-sm text-muted-foreground">No data</p>
  {:else}
    <svg viewBox="0 0 {renderSize} {renderSize}" width={renderSize} height={renderSize} class="h-auto max-w-full" role="img" aria-label="Rose chart">
      {#each data as item, index (item.label)}
        {@const color = item.color ?? CHART_PALETTE[index % CHART_PALETTE.length]}
        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <path
          d={wedge(index, item.value)}
          fill={color}
          fill-opacity={hoveredIndex === index ? '1' : '0.85'}
          stroke="var(--background)"
          stroke-width="1.5"
          class="transition-opacity hover:opacity-80"
          onmouseenter={() => (hoveredIndex = index)}
          onmouseleave={() => (hoveredIndex = null)}
        >
          <title>{item.label}: {item.value}</title>
        </path>
      {/each}
    </svg>
    {#if hoveredItem}
      <div class="pointer-events-none absolute top-1 right-1 z-10">
        <ChartTooltip
          title={hoveredItem.label}
          value={hoveredItem.value}
          color={hoveredColor}
        />
      </div>
    {/if}
    {#if showLegend}
      <div class="flex flex-wrap justify-center gap-x-4 gap-y-1">
        {#each data as item, index (item.label)}
          <span class="inline-flex items-center gap-1.5 text-xs text-muted-foreground">
            <span class="h-2.5 w-2.5 rounded-full" style="background-color: {item.color ?? CHART_PALETTE[index % CHART_PALETTE.length]};"></span>
            {item.label}
          </span>
        {/each}
      </div>
    {/if}
  {/if}
</div>