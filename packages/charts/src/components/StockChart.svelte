<script lang="ts">
  import { observeChartWidth } from './chart-utils.js';
  import { chartMessages, formatChartNumberLocale } from './chart-i18n.js';
  import ChartInteractiveOverlay from './ChartInteractiveOverlay.svelte';
  import ChartStatusState from './ChartStatusState.svelte';
  import ChartExportToolbar from './ChartExportToolbar.svelte';
  import ChartDataZoomSlider from './ChartDataZoomSlider.svelte';
  import ChartDataTable from './ChartDataTable.svelte';

  export interface StockDatum {
    date: string;
    open: number;
    high: number;
    low: number;
    close: number;
    volume?: number;
  }

  interface Props {
    data?: StockDatum[];
    height?: number;
    maPeriods?: number[];
    hollowBullish?: boolean;
    showVolume?: boolean;
    showTooltip?: boolean;
    showZoomControls?: boolean;
    slider?: boolean;
    brush?: boolean;
    showExport?: boolean;
    exportFilename?: string;
    loading?: boolean;
    error?: string | boolean | Error | null;
    emptyText?: string;
    locale?: string;
    onSelect?: (datum: StockDatum, index: number) => void;
    class?: string;
  }

  let {
    data = [],
    height = 320,
    maPeriods = [5, 10, 20],
    hollowBullish = true,
    showVolume = true,
    showTooltip = true,
    showZoomControls = true,
    slider,
    brush = false,
    showExport = false,
    exportFilename = 'stock-chart',
    loading = false,
    error = null,
    emptyText,
    locale,
    onSelect,
    class: className = '',
  }: Props = $props();

  const msg = $derived(chartMessages(locale));
  let containerEl = $state<HTMLElement | null>(null);
  let svgEl = $state<SVGSVGElement | null>(null);
  let measuredWidth = $state(480);
  let zoomRange = $derived<[number, number]>([0, Math.max(0, data.length - 1)]);
  let hoveredIndex = $state<number | null>(null);
  let pointerPrice = $state<number | null>(null);
  let hiddenMa = $state<Set<number>>(new Set());
  let brushStartIdx = $state<number | null>(null);
  let brushEndIdx = $state<number | null>(null);

  const showSlider = $derived(slider ?? data.length > 10);

  $effect(() => {
    if (!containerEl) return;
    return observeChartWidth(containerEl, (w) => {
      measuredWidth = Math.max(280, w);
    });
  });

  // 全量数据先行计算 MA5/MA10/MA20 均线，缩放或平移窗口时不会丢失前序均线上下文
  const fullMaSeries = $derived.by(() => {
    const colors = ['var(--chart-3)', 'var(--chart-4)', 'var(--chart-5)', 'var(--chart-2)'];
    return maPeriods.map((period, pIdx) => {
      const values: number[] = [];
      let rollingSum = 0;
      for (let i = 0; i < data.length; i += 1) {
        const cur = data[i]?.close ?? 0;
        rollingSum += cur;
        if (i >= period) {
          rollingSum -= data[i - period]?.close ?? 0;
        }
        const denom = Math.min(period, i + 1);
        values.push(rollingSum / Math.max(1, denom));
      }
      return { period, values, color: colors[pIdx % colors.length] ?? 'var(--chart-3)' };
    });
  });

  const slicedRange = $derived.by(() => {
    if (data.length === 0) return { lo: 0, hi: -1 };
    const [s, e] = zoomRange;
    return { lo: Math.max(0, Math.min(s, e)), hi: Math.min(data.length - 1, Math.max(s, e)) };
  });

  const visibleData = $derived(
    slicedRange.hi >= slicedRange.lo ? data.slice(slicedRange.lo, slicedRange.hi + 1) : [],
  );

  const pad = { top: 16, right: 16, bottom: 24, left: 48 };
  const iw = $derived(Math.max(60, measuredWidth - pad.left - pad.right));
  const priceHeight = $derived(showVolume ? Math.round((height - pad.top - pad.bottom) * 0.7) : height - pad.top - pad.bottom);
  const volTop = $derived(pad.top + priceHeight + 14);
  const volHeight = $derived(Math.max(24, height - volTop - pad.bottom));

  const visibleMaValues = $derived(
    fullMaSeries
      .filter((m) => !hiddenMa.has(m.period))
      .flatMap((m) => (slicedRange.hi >= slicedRange.lo ? m.values.slice(slicedRange.lo, slicedRange.hi + 1) : [])),
  );
  const minPrice = $derived(
    visibleData.length ? Math.min(...visibleData.map((d) => d.low), ...visibleMaValues) : 0,
  );
  const maxPrice = $derived(
    visibleData.length ? Math.max(...visibleData.map((d) => d.high), ...visibleMaValues) : 100,
  );
  const priceSpan = $derived(Math.max(1e-6, maxPrice - minPrice));
  const maxVol = $derived(Math.max(1, ...visibleData.map((d) => d.volume ?? 0)));
  const stepX = $derived(visibleData.length ? iw / visibleData.length : iw);
  const candleW = $derived(Math.max(3, Math.min(14, stepX * 0.56)));

  const py = (val: number) => pad.top + priceHeight - ((val - minPrice) / priceSpan) * priceHeight;
  const cxAt = (idx: number) => pad.left + idx * stepX + stepX / 2;

  const maPaths = $derived.by(() => {
    if (slicedRange.hi < slicedRange.lo) return [];
    return fullMaSeries
      .filter((m) => !hiddenMa.has(m.period))
      .map((m) => {
        const slice = m.values.slice(slicedRange.lo, slicedRange.hi + 1);
        const pts = slice.map((avg, i) => `${i === 0 ? 'M' : 'L'} ${cxAt(i).toFixed(1)} ${py(avg).toFixed(1)}`);
        const latest = slice[slice.length - 1];
        return { period: m.period, path: pts.join(' '), color: m.color, latest, slice };
      });
  });

  function candleKind(d: StockDatum): 'doji' | 'bullish' | 'bearish' {
    if (Math.abs(d.close - d.open) <= priceSpan * 0.004) return 'doji';
    return d.close > d.open ? 'bullish' : 'bearish';
  }

  function toggleMa(period: number): void {
    const next = new Set(hiddenMa);
    if (next.has(period)) next.delete(period); else next.add(period);
    hiddenMa = next;
  }

  function pointerToState(event: PointerEvent): { idx: number; price: number | null } | null {
    if (!svgEl || visibleData.length === 0) return null;
    const rect = svgEl.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    const svgX = ((event.clientX - rect.left) / rect.width) * measuredWidth;
    const svgY = ((event.clientY - rect.top) / rect.height) * height;
    const idx = Math.max(0, Math.min(visibleData.length - 1, Math.floor((svgX - pad.left) / Math.max(1, stepX))));
    const price = svgY >= pad.top && svgY <= pad.top + priceHeight
      ? minPrice + ((pad.top + priceHeight - svgY) / Math.max(1, priceHeight)) * priceSpan
      : null;
    return { idx, price };
  }

  function handlePointerMove(event: PointerEvent): void {
    const info = pointerToState(event);
    if (!info) return;
    hoveredIndex = info.idx;
    pointerPrice = info.price;
    if (brush && brushStartIdx !== null) brushEndIdx = info.idx;
  }

  function handlePointerDown(event: PointerEvent): void {
    if (!brush) return;
    const info = pointerToState(event);
    if (info) {
      brushStartIdx = info.idx;
      brushEndIdx = info.idx;
    }
  }

  function handlePointerUp(): void {
    if (brush && brushStartIdx !== null && brushEndIdx !== null) {
      const lo = Math.min(brushStartIdx, brushEndIdx);
      const hi = Math.max(brushStartIdx, brushEndIdx);
      if (hi - lo >= 1) {
        zoomRange = [slicedRange.lo + lo, slicedRange.lo + hi];
      }
    }
    brushStartIdx = null;
    brushEndIdx = null;
  }

  const hoveredItem = $derived(showTooltip && hoveredIndex !== null ? (visibleData[hoveredIndex] ?? null) : null);
  const exportColumns = $derived(['Date', msg.open, msg.high, msg.low, msg.close, msg.volume]);
  const exportRows = $derived(
    visibleData.map((d) => [d.date, d.open, d.high, d.low, d.close, d.volume ?? 0]),
  );
</script>

<div bind:this={containerEl} class="relative w-full space-y-1.5 {className}" data-svadmin-component="StockChart">
  {#if loading || error || data.length === 0}
    <ChartStatusState {loading} {error} empty={data.length === 0} {emptyText} {locale} {height} />
  {:else}
    <div class="flex flex-wrap items-center justify-between gap-2 text-[11px]">
      <div class="flex flex-wrap items-center gap-2" data-chart-legend>
        {#each fullMaSeries as ma (ma.period)}
          {@const hidden = hiddenMa.has(ma.period)}
          <button
            type="button"
            aria-pressed={!hidden}
            class="inline-flex items-center gap-1 rounded px-1.5 py-0.5 transition-opacity {hidden ? 'opacity-40 line-through' : 'hover:bg-muted'}"
            onclick={() => toggleMa(ma.period)}
          >
            <span class="h-0.5 w-3" style:background-color={ma.color}></span>
            <span class="font-medium text-muted-foreground">MA{ma.period}</span>
          </button>
        {/each}
      </div>
      {#if showExport}
        <ChartExportToolbar container={containerEl} columns={exportColumns} rows={exportRows} filename={exportFilename} {locale} />
      {/if}
    </div>

    <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
    <svg
      bind:this={svgEl}
      viewBox={`0 0 ${measuredWidth} ${height}`}
      class="h-auto w-full touch-pan-y"
      role="img"
      aria-label="Stock OHLC chart"
      onpointermove={handlePointerMove}
      onpointerdown={handlePointerDown}
      onpointerup={handlePointerUp}
      onpointerleave={() => { hoveredIndex = null; pointerPrice = null; brushStartIdx = null; brushEndIdx = null; }}
      onclick={() => {
        const selected = hoveredIndex !== null ? visibleData[hoveredIndex] : undefined;
        if (selected && hoveredIndex !== null) {
          onSelect?.(selected, slicedRange.lo + hoveredIndex);
        }
      }}
    >
      {#if brush && brushStartIdx !== null && brushEndIdx !== null}
        {@const bx1 = pad.left + Math.min(brushStartIdx, brushEndIdx) * stepX}
        {@const bx2 = pad.left + (Math.max(brushStartIdx, brushEndIdx) + 1) * stepX}
        <rect x={bx1} y={pad.top} width={Math.max(4, bx2 - bx1)} height={priceHeight} fill="var(--primary)" opacity="0.14" stroke="var(--primary)" stroke-width="1" />
      {/if}

      {#each [0, 0.5, 1] as ratio (ratio)}
        {@const gy = pad.top + priceHeight * (1 - ratio)}
        <line x1={pad.left} y1={gy} x2={measuredWidth - pad.right} y2={gy} stroke="var(--border)" stroke-width="1" stroke-dasharray="3 3" opacity="0.45" />
      {/each}

      {#if showVolume}
        <line x1={pad.left} y1={volTop - 5} x2={measuredWidth - pad.right} y2={volTop - 5} stroke="var(--border)" stroke-width="1" opacity="0.6" />
        <text x={pad.left - 6} y={volTop + 8} text-anchor="end" fill="var(--muted-foreground)" font-size="8">{formatChartNumberLocale(maxVol, locale, 'compact')}</text>
      {/if}

      {#each maPaths as ma (ma.period)}
        <path d={ma.path} fill="none" stroke={ma.color} stroke-width="1.35" opacity="0.9" />
      {/each}

      {#each visibleData as d, i (d.date + i)}
        {@const cx = cxAt(i)}
        {@const kind = candleKind(d)}
        {@const tone = kind === 'doji' ? 'var(--muted-foreground)' : kind === 'bullish' ? 'var(--success)' : 'var(--destructive)'}
        {@const top = py(Math.max(d.open, d.close))}
        {@const bot = py(Math.min(d.open, d.close))}
        <line x1={cx} y1={py(d.high)} x2={cx} y2={py(d.low)} stroke={tone} stroke-width="1.4" />
        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <rect
          x={cx - candleW / 2}
          y={top}
          width={candleW}
          height={kind === 'doji' ? 1.8 : Math.max(2, bot - top)}
          fill={kind === 'bullish' && hollowBullish ? 'var(--background)' : tone}
          stroke={tone}
          stroke-width="1.3"
          rx="1"
          data-candle-type={kind}
          onmouseenter={() => { hoveredIndex = i; }}
        />
        {#if showVolume && d.volume !== undefined}
          {@const vh = (d.volume / maxVol) * volHeight}
          <rect
            x={cx - candleW / 2}
            y={volTop + volHeight - vh}
            width={candleW}
            height={Math.max(1, vh)}
            fill={tone}
            fill-opacity="0.38"
          />
        {/if}
        {#if i % Math.max(1, Math.ceil(visibleData.length / 6)) === 0}
          <text x={cx} y={height - 6} text-anchor="middle" fill="var(--muted-foreground)" font-size="9">{d.date}</text>
        {/if}
      {/each}

      {#if hoveredIndex !== null && hoveredIndex < visibleData.length}
        <line x1={cxAt(hoveredIndex)} y1={pad.top} x2={cxAt(hoveredIndex)} y2={height - pad.bottom} stroke="var(--muted-foreground)" stroke-width="1" stroke-dasharray="3 3" />
        {#if pointerPrice !== null}
          <line x1={pad.left} y1={py(pointerPrice)} x2={measuredWidth - pad.right} y2={py(pointerPrice)} stroke="var(--muted-foreground)" stroke-width="1" stroke-dasharray="3 3" opacity="0.6" />
        {/if}
      {/if}
      <text x={pad.left - 6} y={pad.top + 8} text-anchor="end" fill="var(--muted-foreground)" font-size="9">{formatChartNumberLocale(maxPrice, locale)}</text>
      <text x={pad.left - 6} y={pad.top + priceHeight} text-anchor="end" fill="var(--muted-foreground)" font-size="9">{formatChartNumberLocale(minPrice, locale)}</text>
    </svg>

    <ChartInteractiveOverlay
      visible={Boolean(hoveredItem)}
      x={hoveredIndex !== null ? cxAt(hoveredIndex) : 0}
      y={16}
      containerWidth={measuredWidth}
      title={hoveredItem?.date ?? ''}
      items={hoveredItem ? [
        { name: msg.open, value: hoveredItem.open, color: 'var(--chart-1)' },
        { name: msg.high, value: hoveredItem.high, color: 'var(--success)' },
        { name: msg.low, value: hoveredItem.low, color: 'var(--destructive)' },
        { name: msg.close, value: hoveredItem.close, color: 'var(--primary)' },
        ...maPaths.map((m) => ({
          name: `MA${m.period}`,
          value: Number(((hoveredIndex !== null ? m.slice[hoveredIndex] : undefined) ?? 0).toFixed(2)),
          color: m.color,
        })),
        ...(hoveredItem.volume !== undefined ? [{ name: msg.volume, value: hoveredItem.volume, color: 'var(--muted-foreground)' }] : []),
      ] : []}
      {locale}
      {showZoomControls}
      totalCount={data.length}
      {zoomRange}
      onZoomChange={(next) => { zoomRange = next; }}
    />
    {#if showSlider && data.length > 2}
      <ChartDataZoomSlider totalCount={data.length} range={zoomRange} labels={data.map((d) => d.date)} {locale} onChange={(next) => { zoomRange = next; }} />
    {/if}
    <ChartDataTable columns={exportColumns} rows={exportRows} {locale} />
  {/if}
</div>
