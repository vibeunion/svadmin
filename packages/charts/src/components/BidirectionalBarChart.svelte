<script lang="ts">
  import { observeChartWidth } from './chart-utils.js';
  import { chartMessages, formatChartNumberLocale } from './chart-i18n.js';
  import ChartInteractiveOverlay from './ChartInteractiveOverlay.svelte';

  export interface BidirectionalBarDatum {
    label: string;
    leftValue: number;
    rightValue: number;
  }

  interface Props {
    data?: BidirectionalBarDatum[];
    leftLabel?: string;
    rightLabel?: string;
    height?: number;
    showTooltip?: boolean;
    locale?: string;
    class?: string;
  }

  let {
    data = [],
    leftLabel = 'Outbound',
    rightLabel = 'Inbound',
    height = 220,
    showTooltip = true,
    locale,
    class: className = '',
  }: Props = $props();

  let containerEl = $state<HTMLElement | null>(null);
  let measuredWidth = $state(480);
  let hoveredIndex = $state<number | null>(null);

  $effect(() => {
    if (!containerEl) return;
    return observeChartWidth(containerEl, (w) => {
      measuredWidth = Math.max(280, w);
    });
  });

  const msg = $derived(chartMessages(locale));
  const maxVal = $derived(Math.max(1, ...data.flatMap((d) => [Math.abs(d.leftValue), Math.abs(d.rightValue)])));
  const rowH = $derived(data.length ? Math.max(20, (height - 32) / data.length) : 28);
  const centerGap = 86;
  const sideWidth = $derived(Math.max(40, (measuredWidth - centerGap - 24) / 2));
  const hovered = $derived(showTooltip && hoveredIndex !== null ? (data[hoveredIndex] ?? null) : null);
</script>

<div bind:this={containerEl} class="relative w-full space-y-2 {className}" data-svadmin-component="BidirectionalBarChart">
  {#if data.length === 0}
    <p class="py-8 text-center text-sm text-muted-foreground">{msg.empty}</p>
  {:else}
    <div class="flex items-center justify-center gap-4 text-xs text-muted-foreground">
      <span class="inline-flex items-center gap-1.5"><span class="h-2.5 w-2.5 rounded-xs bg-primary"></span>{leftLabel}</span>
      <span class="inline-flex items-center gap-1.5"><span class="h-2.5 w-2.5 rounded-xs" style="background-color: var(--chart-2);"></span>{rightLabel}</span>
    </div>
    <svg viewBox={`0 0 ${measuredWidth} ${height}`} class="h-auto w-full" role="img" aria-label="Bidirectional bar chart">
      {#each data as d, i (d.label + i)}
        {@const y = 8 + i * rowH}
        {@const lw = (Math.abs(d.leftValue) / maxVal) * sideWidth}
        {@const rw = (Math.abs(d.rightValue) / maxVal) * sideWidth}
        {@const midX = measuredWidth / 2}
        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <g onmouseenter={() => { hoveredIndex = i; }} onmouseleave={() => { hoveredIndex = null; }}>
          <rect x={midX - centerGap / 2 - lw} y={y + 3} width={Math.max(2, lw)} height={Math.max(10, rowH - 8)} rx="2" fill="var(--primary)" opacity={hoveredIndex === i ? '1' : '0.86'} />
          <rect x={midX + centerGap / 2} y={y + 3} width={Math.max(2, rw)} height={Math.max(10, rowH - 8)} rx="2" fill="var(--chart-2)" opacity={hoveredIndex === i ? '1' : '0.86'} />
          <text x={midX} y={y + rowH / 2} text-anchor="middle" dominant-baseline="middle" fill="var(--foreground)" font-size="10">{d.label}</text>
        </g>
      {/each}
    </svg>
    {#if hovered}
      <ChartInteractiveOverlay
        visible
        x={measuredWidth / 2}
        y={24}
        containerWidth={measuredWidth}
        title={hovered.label}
        items={[
          { name: leftLabel, value: formatChartNumberLocale(hovered.leftValue, locale), color: 'var(--primary)' },
          { name: rightLabel, value: formatChartNumberLocale(hovered.rightValue, locale), color: 'var(--chart-2)' },
        ]}
        {locale}
      />
    {/if}
  {/if}
</div>
