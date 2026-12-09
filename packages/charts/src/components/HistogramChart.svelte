<script lang="ts">
  import { observeChartWidth } from './chart-utils.js';
  import { chartMessages, formatChartNumberLocale } from './chart-i18n.js';
  import ChartInteractiveOverlay from './ChartInteractiveOverlay.svelte';

  let {
    values = [],
    bins = 6,
    width = 480,
    height = 220,
    locale,
    showTooltip = true,
    class: className = '',
  }: {
    values?: number[];
    bins?: number;
    width?: number;
    height?: number;
    locale?: string;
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
  const pad = { top: 16, right: 16, bottom: 28, left: 32 };
  const iw = $derived(Math.max(40, renderWidth - pad.left - pad.right));
  const ih = $derived(Math.max(40, height - pad.top - pad.bottom));

  const histogram = $derived.by(() => {
    if (values.length === 0) return [];
    const safeBins = Math.max(1, bins);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const step = (max - min || 1) / safeBins;
    const counts = Array.from({ length: safeBins }, () => 0);
    for (const v of values) {
      const idx = Math.min(safeBins - 1, Math.floor((v - min) / step));
      counts[idx] = (counts[idx] ?? 0) + 1;
    }
    return counts.map((count, i) => ({
      count,
      label: `${Math.round(min + i * step)}`,
    }));
  });
  const maxCount = $derived(Math.max(1, ...histogram.map((b) => b.count)));
  const binW = $derived(histogram.length ? iw / histogram.length : iw);
  const hoveredBin = $derived(showTooltip && hoveredIndex !== null ? (histogram[hoveredIndex] ?? null) : null);
</script>

<div bind:this={containerEl} class="relative w-full {className}" data-svadmin-component="HistogramChart">
  {#if histogram.length === 0}
    <p class="py-8 text-center text-sm text-muted-foreground">{msg.empty}</p>
  {:else}
    <svg viewBox={`0 0 ${renderWidth} ${height}`} class="h-auto w-full" role="img" aria-label="Histogram chart">
      {#each histogram as b, i (i)}
        {@const h = (b.count / maxCount) * ih}
        {@const x = pad.left + i * binW}
        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <rect
          {x}
          y={pad.top + ih - h}
          width={Math.max(4, binW - 2)}
          height={h}
          fill="var(--chart-3)"
          fill-opacity={hoveredIndex === i ? '1' : '0.85'}
          rx="2"
          onmouseenter={() => (hoveredIndex = i)}
          onmouseleave={() => (hoveredIndex = null)}
        >
          <title>{b.label}: {b.count}</title>
        </rect>
        <text x={x + binW / 2} y={height - 8} text-anchor="middle" fill="var(--muted-foreground)" font-size="9">{b.label}</text>
      {/each}
    </svg>
    {#if hoveredBin}
      <ChartInteractiveOverlay
        visible
        x={hoveredIndex !== null ? pad.left + hoveredIndex * binW + binW / 2 : renderWidth / 2}
        y={16}
        containerWidth={renderWidth}
        title={`Bin ${hoveredBin.label}+`}
        items={[{ name: 'Count', value: formatChartNumberLocale(hoveredBin.count, locale), color: 'var(--chart-3)' }]}
        {locale}
      />
    {/if}
  {/if}
</div>
