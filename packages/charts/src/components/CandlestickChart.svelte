<script lang="ts">
  import { observeChartWidth } from './chart-utils.js';
  import { chartMessages, formatChartNumberLocale } from './chart-i18n.js';
  import { getChartConfigResolver, type ChartConfig } from './chart-config.js';
  import { mapCartesianX, observeChartRtl, type ChartDir } from './chart-core-helpers.js';
  import { createLinearAxisScale } from './chart-scales.js';
  import ChartInteractiveOverlay from './ChartInteractiveOverlay.svelte';
  import ChartLegendContent from './ChartLegendContent.svelte';
  import ChartStatusState from './ChartStatusState.svelte';
  import ChartExportToolbar from './ChartExportToolbar.svelte';
  import ChartDataTable from './ChartDataTable.svelte';
  import { CANVAS_FAST_PATH_THRESHOLD, shouldUseCanvasFastPath } from './chart-decimation.js';
  import { configureDprCanvas, drawCanvasCandles } from './chart-canvas-helpers.js';

  export interface CandlestickDatum {
    date: string;
    open: number;
    high: number;
    low: number;
    close: number;
  }

  let {
    data = [],
    config: configProp,
    width = 480,
    height = 240,
    locale,
    dir,
    showTooltip = true,
    showLegend = true,
    showExport = false,
    showDataTable = false,
    exportFilename = 'candlestick-chart',
    loading = false,
    error = null,
    emptyText,
    onretry,
    onSelect,
    class: className = '',
  }: {
    data?: CandlestickDatum[];
    config?: ChartConfig;
    width?: number;
    height?: number;
    locale?: string;
    dir?: ChartDir;
    showTooltip?: boolean;
    showLegend?: boolean;
    showExport?: boolean;
    showDataTable?: boolean;
    exportFilename?: string;
    loading?: boolean;
    error?: string | boolean | Error | null;
    emptyText?: string;
    onretry?: () => void;
    onSelect?: (datum: CandlestickDatum, index: number) => void;
    class?: string;
  } = $props();

  const readContextConfig = getChartConfigResolver();
  const config = $derived(configProp ?? readContextConfig());
  const msg = $derived(chartMessages(locale));

  let containerEl = $state<HTMLElement | null>(null);
  let canvasEl = $state<HTMLCanvasElement | null>(null);
  let tableOpen = $state(false);
  let measuredWidth = $state(0);
  let isRtl = $state(false);
  let hoveredIndex = $state<number | null>(null);
  let pointerY = $state(16);

  $effect(() => {
    if (!containerEl) return;
    const stopWidth = observeChartWidth(containerEl, (nextWidth) => {
      measuredWidth = nextWidth;
    });
    const stopRtl = observeChartRtl(containerEl, () => dir, (nextRtl) => {
      isRtl = nextRtl;
    });
    return () => {
      stopWidth();
      stopRtl();
    };
  });

  const renderWidth = $derived(measuredWidth > 0 ? Math.max(240, measuredWidth) : width);
  const useCanvas = $derived(shouldUseCanvasFastPath(data.length, CANVAS_FAST_PATH_THRESHOLD));
  const pad = $derived({ top: 16, right: isRtl ? 46 : 16, bottom: 26, left: isRtl ? 16 : 46 });
  const iw = $derived(Math.max(40, renderWidth - pad.left - pad.right));
  const ih = $derived(Math.max(40, height - pad.top - pad.bottom));
  const yScaleInfo = $derived(
    createLinearAxisScale(
      data.flatMap((d) => [d.low, d.high]),
      [pad.top + ih, pad.top],
      { includeZero: false, paddingRatio: 0.06, tickCount: 5 },
    ),
  );
  const stepX = $derived(data.length ? iw / data.length : iw);
  const candleW = $derived(Math.max(4, Math.min(18, stepX * 0.55)));
  const py = (val: number) => yScaleInfo.scale(val);
  const cxAt = (idx: number) => mapCartesianX((idx + 0.5) / Math.max(1, data.length), pad.left, iw, isRtl);
  const hoveredCandle = $derived(showTooltip && hoveredIndex !== null ? (data[hoveredIndex] ?? null) : null);
  const exportColumns = $derived([msg.category, msg.open, msg.high, msg.low, msg.close]);
  const exportRows = $derived(data.map((d) => [d.date, d.open, d.high, d.low, d.close]));

  $effect(() => {
    if (!useCanvas || !canvasEl || tableOpen || loading || error || data.length === 0) return;
    const ctx = configureDprCanvas(canvasEl, renderWidth, height);
    if (!ctx) return;
    drawCanvasCandles(
      ctx,
      canvasEl,
      data.map((d, i) => {
        const bullish = d.close >= d.open;
        return {
          cx: cxAt(i),
          yHigh: py(d.high),
          yLow: py(d.low),
          topBody: py(Math.max(d.open, d.close)),
          botBody: py(Math.min(d.open, d.close)),
          width: candleW,
          color: bullish ? 'var(--success)' : 'var(--destructive)',
        };
      }),
    );
  });
</script>

<div bind:this={containerEl} class="relative w-full {className}" data-svadmin-component="CandlestickChart" data-rtl={isRtl ? 'true' : undefined} {dir}>
  {#if loading || error || data.length === 0}
    <ChartStatusState {loading} {error} empty={data.length === 0} {emptyText} {onretry} {locale} {height} />
  {:else}
    {#if showExport || showDataTable}
      <div class="mb-1 flex w-full justify-end">
        <ChartExportToolbar container={containerEl} columns={exportColumns} rows={exportRows} filename={exportFilename} {locale} showExportButtons={showExport} showDataTableToggle={showDataTable} dataTableOpen={tableOpen} onToggleDataTable={(next) => { tableOpen = next; }} />
      </div>
    {/if}
    {#if tableOpen}
      <ChartDataTable columns={exportColumns} rows={exportRows} {locale} visible={true} />
    {/if}
    <div class="relative w-full {tableOpen ? 'hidden' : ''}">
      {#if useCanvas}
        <canvas bind:this={canvasEl} width={renderWidth} {height} class="pointer-events-none absolute inset-0 h-full w-full"></canvas>
      {/if}
    <svg
      viewBox={`0 0 ${renderWidth} ${height}`}
      class="h-auto w-full"
      role="img"
      aria-label="Candlestick chart"
      onpointermove={(e) => {
        if (!containerEl) return;
        pointerY = e.clientY - containerEl.getBoundingClientRect().top;
      }}
    >
      {#each yScaleInfo.ticks as tickVal (tickVal)}
        {@const gy = py(tickVal)}
        <line x1={pad.left} y1={gy} x2={pad.left + iw} y2={gy} stroke="var(--border)" stroke-dasharray="3 3" opacity="0.5" />
        <text
          x={isRtl ? pad.left + iw + 6 : pad.left - 6}
          y={gy + 3}
          text-anchor={isRtl ? 'start' : 'end'}
          fill="var(--muted-foreground)"
          font-size="9"
          class="tabular-nums"
        >
          {formatChartNumberLocale(tickVal, locale)}
        </text>
      {/each}
      {#each data as d, i (d.date + i)}
        {@const cx = cxAt(i)}
        {#if !useCanvas}
          {@const bullish = d.close >= d.open}
          {@const tone = bullish ? 'var(--success)' : 'var(--destructive)'}
          {@const topBody = py(Math.max(d.open, d.close))}
          {@const botBody = py(Math.min(d.open, d.close))}
          <line x1={cx} y1={py(d.high)} x2={cx} y2={py(d.low)} stroke={tone} stroke-width="1.5" />
          <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
          <rect
            x={cx - candleW / 2}
            y={topBody}
            width={candleW}
            height={Math.max(2, botBody - topBody)}
            fill={tone}
            fill-opacity={hoveredIndex === i ? '1' : '0.88'}
            rx="1"
            role={onSelect ? 'button' : undefined}
            tabindex={onSelect ? 0 : undefined}
            class={onSelect ? 'cursor-pointer' : undefined}
            onmouseenter={() => (hoveredIndex = i)}
            onmouseleave={() => (hoveredIndex = null)}
            onclick={() => onSelect?.(d, i)}
            onkeydown={(e) => {
              if (onSelect && (e.key === 'Enter' || e.key === ' ')) {
                e.preventDefault();
                onSelect(d, i);
              }
            }}
          >
            <title>{d.date} O:{d.open} H:{d.high} L:{d.low} C:{d.close}</title>
          </rect>
        {/if}
        {#if data.length <= 24 || i % Math.max(1, Math.ceil(data.length / 8)) === 0}
          <text x={cx} y={height - 6} text-anchor="middle" fill="var(--muted-foreground)" font-size="9">{d.date}</text>
        {/if}
      {/each}
    </svg>
    </div>
    {#if hoveredCandle}
      <ChartInteractiveOverlay
        visible
        x={hoveredIndex !== null ? cxAt(hoveredIndex) : renderWidth / 2}
        y={pointerY}
        containerWidth={renderWidth}
        containerHeight={height}
        rtl={isRtl}
        {config}
        title={hoveredCandle.date}
        items={[
          { name: msg.open, dataKey: 'open', value: formatChartNumberLocale(hoveredCandle.open, locale), color: 'var(--chart-1)' },
          { name: msg.high, dataKey: 'high', value: formatChartNumberLocale(hoveredCandle.high, locale), color: 'var(--success)' },
          { name: msg.low, dataKey: 'low', value: formatChartNumberLocale(hoveredCandle.low, locale), color: 'var(--destructive)' },
          { name: msg.close, dataKey: 'close', value: formatChartNumberLocale(hoveredCandle.close, locale), color: 'var(--primary)' },
        ]}
        {locale}
      />
    {/if}
    {#if showLegend}
      <ChartLegendContent
        payload={[
          { dataKey: 'bullish', value: msg.bullish, color: 'var(--success)' },
          { dataKey: 'bearish', value: msg.bearish, color: 'var(--destructive)' },
        ]}
        {config}
        {locale}
        {dir}
      />
    {/if}
    {#if !tableOpen}<ChartDataTable columns={exportColumns} rows={exportRows} {locale} />{/if}
  {/if}
</div>
