<script lang="ts">
  import { observeChartWidth } from './chart-utils.js';
  import { chartMessages, formatChartNumberLocale } from './chart-i18n.js';
  import ChartInteractiveOverlay from './ChartInteractiveOverlay.svelte';

  export interface CandlestickDatum {
    date: string;
    open: number;
    high: number;
    low: number;
    close: number;
  }

  let {
    data = [],
    width = 480,
    height = 240,
    locale,
    showTooltip = true,
    showLegend = true,
    class: className = '',
  }: {
    data?: CandlestickDatum[];
    width?: number;
    height?: number;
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

  const renderWidth = $derived(measuredWidth > 0 ? Math.max(240, measuredWidth) : width);
  const pad = { top: 16, right: 16, bottom: 26, left: 40 };
  const iw = $derived(Math.max(40, renderWidth - pad.left - pad.right));
  const ih = $derived(Math.max(40, height - pad.top - pad.bottom));
  const minPrice = $derived(data.length ? Math.min(...data.map((d) => d.low)) : 0);
  const maxPrice = $derived(data.length ? Math.max(...data.map((d) => d.high)) : 100);
  const span = $derived(Math.max(1e-6, maxPrice - minPrice));
  const stepX = $derived(data.length ? iw / data.length : iw);
  const candleW = $derived(Math.max(4, Math.min(18, stepX * 0.55)));
  const py = (val: number) => pad.top + ih - ((val - minPrice) / span) * ih;
  const hoveredCandle = $derived(showTooltip && hoveredIndex !== null ? (data[hoveredIndex] ?? null) : null);
</script>

<div bind:this={containerEl} class="relative w-full {className}" data-svadmin-component="CandlestickChart">
  {#if data.length === 0}
    <p class="py-8 text-center text-sm text-muted-foreground">{msg.empty}</p>
  {:else}
    <svg viewBox={`0 0 ${renderWidth} ${height}`} class="h-auto w-full" role="img" aria-label="Candlestick chart">
      {#each data as d, i (d.date + i)}
        {@const cx = pad.left + i * stepX + stepX / 2}
        {@const bullish = d.close >= d.open}
        {@const tone = bullish ? 'var(--success)' : 'var(--destructive)'}
        {@const topBody = py(Math.max(d.open, d.close))}
        {@const botBody = py(Math.min(d.open, d.close))}
        <line x1={cx} y1={py(d.high)} x2={cx} y2={py(d.low)} stroke={tone} stroke-width="1.5" />
        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <rect
          x={cx - candleW / 2}
          y={topBody}
          width={candleW}
          height={Math.max(2, botBody - topBody)}
          fill={tone}
          fill-opacity={hoveredIndex === i ? '1' : '0.88'}
          rx="1"
          onmouseenter={() => (hoveredIndex = i)}
          onmouseleave={() => (hoveredIndex = null)}
        >
          <title>{d.date} O:{d.open} H:{d.high} L:{d.low} C:{d.close}</title>
        </rect>
        <text x={cx} y={height - 6} text-anchor="middle" fill="var(--muted-foreground)" font-size="9">{d.date}</text>
      {/each}
    </svg>
    {#if hoveredCandle}
      <ChartInteractiveOverlay
        visible
        x={hoveredIndex !== null ? pad.left + hoveredIndex * stepX + stepX / 2 : renderWidth / 2}
        y={16}
        containerWidth={renderWidth}
        title={hoveredCandle.date}
        items={[
          { name: msg.open, value: formatChartNumberLocale(hoveredCandle.open, locale), color: 'var(--chart-1)' },
          { name: msg.high, value: formatChartNumberLocale(hoveredCandle.high, locale), color: 'var(--success)' },
          { name: msg.low, value: formatChartNumberLocale(hoveredCandle.low, locale), color: 'var(--destructive)' },
          { name: msg.close, value: formatChartNumberLocale(hoveredCandle.close, locale), color: 'var(--primary)' },
        ]}
        {locale}
      />
    {/if}
    {#if showLegend}
      <div class="mt-2 flex flex-wrap justify-center gap-4 text-xs text-muted-foreground">
        <span class="inline-flex items-center gap-1.5"><span class="h-2.5 w-2.5 rounded-sm bg-success"></span>Bullish</span>
        <span class="inline-flex items-center gap-1.5"><span class="h-2.5 w-2.5 rounded-sm bg-destructive"></span>Bearish</span>
      </div>
    {/if}
  {/if}
</div>
