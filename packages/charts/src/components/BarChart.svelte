<script lang="ts">
  import { onMount } from 'svelte';
  import { CHART_PALETTE, observeChartWidth, type MarkAreaSpec, type MarkLineSpec } from './chart-utils.js';
  import { chartMessages, formatChartNumberLocale, formatChartPercentLocale } from './chart-i18n.js';
  import { getChartBrushContext } from './chart-config.js';
  import { createLinearAxisScale } from './chart-scales.js';
  import ChartInteractiveOverlay from './ChartInteractiveOverlay.svelte';
  import ChartStatusState from './ChartStatusState.svelte';
  import ChartExportToolbar from './ChartExportToolbar.svelte';
  import ChartDataZoomSlider from './ChartDataZoomSlider.svelte';
  import ChartDataTable from './ChartDataTable.svelte';

  interface DataPoint {
    label: string;
    value: number;
    color?: string;
  }

  export interface BarSeriesItem {
    name: string;
    data: number[];
    color?: string;
  }

  export interface BarSelectPayload {
    category: string;
    series: string;
    value: number;
    index: number;
    seriesIndex: number;
  }

  interface Props {
    data?: DataPoint[] | undefined;
    categories?: string[] | undefined;
    series?: BarSeriesItem[] | undefined;
    height?: number | undefined;
    stacked?: boolean | undefined;
    percent?: boolean | undefined;
    orientation?: 'vertical' | 'horizontal' | undefined;
    showBackground?: boolean | undefined;
    markLine?: MarkLineSpec[] | undefined;
    markArea?: MarkAreaSpec[] | undefined;
    locale?: string | undefined;
    /** Show value labels on bars */
    showValues?: boolean | undefined;
    showLabels?: boolean | undefined;
    showLegend?: boolean | undefined;
    showTooltip?: boolean | undefined;
    showZoomControls?: boolean | undefined;
    slider?: boolean | undefined;
    brush?: boolean | undefined;
    brushRange?: [number, number] | null | undefined;
    onBrushChange?: ((range: [number, number] | null) => void) | undefined;
    yDomain?: readonly [number, number] | undefined;
    showExport?: boolean | undefined;
    exportFilename?: string | undefined;
    loading?: boolean | undefined;
    error?: string | boolean | Error | null | undefined;
    emptyText?: string | undefined;
    onSelect?: ((payload: BarSelectPayload) => void) | undefined;
    class?: string | undefined;
  }

  let {
    data = [],
    categories = [],
    series,
    height = 220,
    stacked = false,
    percent = false,
    orientation = 'vertical',
    showBackground = false,
    markLine = [],
    markArea = [],
    locale,
    showValues = true,
    showLabels,
    showLegend = true,
    showTooltip = true,
    showZoomControls = false,
    slider,
    brush = false,
    brushRange: brushRangeProp,
    onBrushChange,
    yDomain: yDomainProp,
    showExport = false,
    exportFilename = 'bar-chart',
    loading = false,
    error = null,
    emptyText,
    onSelect,
    class: className = '',
  }: Props = $props();

  const msg = $derived(chartMessages(locale));
  const brushCtx = getChartBrushContext();
  let containerEl = $state<HTMLDivElement | null>(null);
  let svgEl = $state<SVGSVGElement | null>(null);
  let containerWidth = $state(480);
  let hiddenSeries = $state<Set<string>>(new Set());
  let hoveredIndex = $state<number | null>(null);
  let brushStartIdx = $state<number | null>(null);
  let brushEndIdx = $state<number | null>(null);

  const isStacked = $derived(stacked || percent);
  const displayLabels = $derived(showLabels ?? showValues);
  const rawCategories = $derived(categories.length > 0 ? categories : data.map((d) => d.label));
  const rawSeries = $derived<BarSeriesItem[]>(
    series && series.length > 0
      ? series
      : [{ name: msg.value, data: data.map((d) => d.value), color: 'var(--primary)' }],
  );
  const showSlider = $derived(slider ?? rawCategories.length > 10);
  const ctxBrushRange = $derived(brushCtx?.range ?? null);
  let userZoomRange = $state<[number, number] | null>(null);
  let syncedCtxKey = $state<string | null>(null);

  $effect(() => {
    const key = ctxBrushRange ? `${ctxBrushRange[0]}:${ctxBrushRange[1]}` : 'null';
    if (key !== syncedCtxKey) {
      syncedCtxKey = key;
      userZoomRange = ctxBrushRange ? [ctxBrushRange[0], ctxBrushRange[1]] : null;
    }
  });

  const zoomRange = $derived<[number, number]>(
    brushRangeProp ?? userZoomRange ?? ctxBrushRange ?? [0, Math.max(0, rawCategories.length - 1)],
  );

  function setZoomRange(next: [number, number]): void {
    userZoomRange = next;
    onBrushChange?.(next);
    brushCtx?.onBrushChange?.(next);
  }

  onMount(() => {
    if (!containerEl) return;
    return observeChartWidth(containerEl, (w) => {
      containerWidth = Math.max(260, w);
    });
  });

  const slicedRange = $derived.by(() => {
    if (rawCategories.length === 0) return { lo: 0, hi: -1 };
    const [s, e] = zoomRange;
    return {
      lo: Math.max(0, Math.min(s, e)),
      hi: Math.min(rawCategories.length - 1, Math.max(s, e)),
    };
  });

  const normalizedCategories = $derived(
    slicedRange.hi >= slicedRange.lo ? rawCategories.slice(slicedRange.lo, slicedRange.hi + 1) : [],
  );
  const resolvedSeries = $derived<BarSeriesItem[]>(
    rawSeries.map((s) => ({
      ...s,
      data: slicedRange.hi >= slicedRange.lo ? s.data.slice(slicedRange.lo, slicedRange.hi + 1) : [],
    })),
  );
  const visibleSeries = $derived(resolvedSeries.filter((s) => !hiddenSeries.has(s.name)));

  const categoryTotals = $derived(
    normalizedCategories.map((_, i) =>
      Math.max(1e-6, visibleSeries.reduce((sum, s) => sum + Math.max(0, s.data[i] ?? 0), 0)),
    ),
  );

  const axisNumericValues = $derived.by(() => {
    if (percent) return [0, 100];
    const lineNums = markLine.filter((m) => m.axis !== 'x').map((m) => Number(m.value)).filter(Number.isFinite);
    const areaNums = markArea.filter((m) => m.axis !== 'x').flatMap((m) => [Number(m.start), Number(m.end)]).filter(Number.isFinite);
    if (isStacked && normalizedCategories.length > 0) {
      const posTotals = normalizedCategories.map((_, i) =>
        visibleSeries.reduce((sum, s) => sum + Math.max(0, s.data[i] ?? 0), 0),
      );
      const negTotals = normalizedCategories.map((_, i) =>
        visibleSeries.reduce((sum, s) => sum + Math.min(0, s.data[i] ?? 0), 0),
      );
      return [...posTotals, ...negTotals, ...lineNums, ...areaNums];
    }
    return [
      ...visibleSeries.flatMap((s) => s.data),
      ...(!series ? data.slice(slicedRange.lo, slicedRange.hi + 1).map((d) => d.value) : []),
      ...lineNums,
      ...areaNums,
    ];
  });

  const pad = { top: 20, right: 20, bottom: 28, left: 48 };
  const hPlotLeft = 88;
  const hPlotRight = 32;
  const hRowHeight = 28;
  const seriesCount = $derived(isStacked ? 1 : Math.max(1, visibleSeries.length));
  const totalWidth = $derived(Math.max(300, containerWidth));
  const totalSvgHeight = $derived(
    orientation === 'horizontal'
      ? Math.max(height, normalizedCategories.length * (hRowHeight * seriesCount + 12) + 32)
      : height,
  );
  const plotW = $derived(Math.max(60, totalWidth - pad.left - pad.right));
  const plotH = $derived(Math.max(60, totalSvgHeight - pad.top - pad.bottom));
  const hPlotW = $derived(Math.max(60, totalWidth - hPlotLeft - hPlotRight));

  const yScaleInfo = $derived.by(() => {
    if (percent) {
      return createLinearAxisScale([0, 100], [pad.top + plotH, pad.top], {
        min: 0,
        max: 100,
        tickCount: 5,
      });
    }
    return createLinearAxisScale(axisNumericValues, [pad.top + plotH, pad.top], {
      includeZero: true,
      min: yDomainProp?.[0],
      max: yDomainProp?.[1],
      tickCount: 5,
    });
  });

  const xHorizScaleInfo = $derived.by(() => {
    if (percent) {
      return createLinearAxisScale([0, 100], [hPlotLeft, hPlotLeft + hPlotW], {
        min: 0,
        max: 100,
        tickCount: 4,
      });
    }
    return createLinearAxisScale(axisNumericValues, [hPlotLeft, hPlotLeft + hPlotW], {
      includeZero: true,
      min: yDomainProp?.[0],
      max: yDomainProp?.[1],
      tickCount: 4,
    });
  });

  const yZero = $derived(yScaleInfo.zero);
  const xZero = $derived(xHorizScaleInfo.zero);
  const yTicks = $derived(percent ? [0, 25, 50, 75, 100] : yScaleInfo.ticks);
  const hTicks = $derived(percent ? [0, 50, 100] : xHorizScaleInfo.ticks);

  function valueToY(val: number): number {
    return yScaleInfo.scale(val);
  }

  function valueToHorizX(val: number): number {
    return xHorizScaleInfo.scale(val);
  }

  const slotW = $derived(normalizedCategories.length > 0 ? plotW / normalizedCategories.length : plotW);
  const singleBarW = $derived(
    Math.max(8, Math.min(48, (slotW * 0.72) / seriesCount)),
  );
  const groupWidth = $derived(singleBarW * seriesCount + Math.max(0, seriesCount - 1) * 3);

  function categoryCenterX(i: number): number {
    return pad.left + i * slotW + slotW / 2;
  }

  function scaledValue(raw: number, catIdx: number): number {
    if (!percent) return raw;
    const tot = categoryTotals[catIdx] ?? 1;
    return (Math.max(0, raw) / tot) * 100;
  }

  function stackedBounds(catIdx: number, sIdx: number): { start: number; end: number; raw: number; scaled: number } {
    const raw = visibleSeries[sIdx]?.data[catIdx] ?? 0;
    const val = scaledValue(raw, catIdx);
    let offset = 0;
    for (let k = 0; k < sIdx; k += 1) {
      const prev = scaledValue(visibleSeries[k]?.data[catIdx] ?? 0, catIdx);
      if (val >= 0 && prev >= 0) offset += prev;
      else if (val < 0 && prev < 0) offset += prev;
    }
    return { start: offset, end: offset + val, raw, scaled: val };
  }

  function barColor(s: BarSeriesItem, sIdx: number, catIdx: number): string {
    const origIdx = slicedRange.lo + catIdx;
    if (!series && data[origIdx]?.color) return data[origIdx]?.color ?? (s.color ?? CHART_PALETTE[sIdx % CHART_PALETTE.length] ?? 'var(--primary)');
    return s.color ?? CHART_PALETTE[sIdx % CHART_PALETTE.length] ?? 'var(--primary)';
  }

  function toggleSeries(name: string): void {
    const next = new Set(hiddenSeries);
    if (next.has(name)) next.delete(name); else next.add(name);
    hiddenSeries = next;
  }

  function pointerToCatIndex(clientX: number, clientY: number): number | null {
    if (!svgEl || normalizedCategories.length === 0) return null;
    const rect = svgEl.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    if (orientation === 'horizontal') {
      const svgY = ((clientY - rect.top) / rect.height) * totalSvgHeight;
      const slotH = seriesCount * hRowHeight + 12;
      const idx = Math.floor((svgY - 12) / slotH);
      return Math.max(0, Math.min(normalizedCategories.length - 1, idx));
    }
    const svgX = ((clientX - rect.left) / rect.width) * totalWidth;
    const idx = Math.floor((svgX - pad.left) / Math.max(1, slotW));
    return Math.max(0, Math.min(normalizedCategories.length - 1, idx));
  }

  function handlePointerMove(event: PointerEvent): void {
    const idx = pointerToCatIndex(event.clientX, event.clientY);
    if (idx === null) return;
    hoveredIndex = idx;
    if (brush && brushStartIdx !== null) brushEndIdx = idx;
  }

  function handlePointerDown(event: PointerEvent): void {
    if (!brush) return;
    const idx = pointerToCatIndex(event.clientX, event.clientY);
    if (idx !== null) {
      brushStartIdx = idx;
      brushEndIdx = idx;
    }
  }

  function handlePointerUp(): void {
    if (brush && brushStartIdx !== null && brushEndIdx !== null) {
      const lo = Math.min(brushStartIdx, brushEndIdx);
      const hi = Math.max(brushStartIdx, brushEndIdx);
      if (hi - lo >= 1) {
        setZoomRange([slicedRange.lo + lo, slicedRange.lo + hi]);
      }
    }
    brushStartIdx = null;
    brushEndIdx = null;
  }

  function emitSelect(catIdx: number, sIdx = 0): void {
    if (!onSelect) return;
    const s = visibleSeries[sIdx] ?? visibleSeries[0];
    if (!s) return;
    onSelect({
      category: normalizedCategories[catIdx] ?? '',
      series: s.name,
      value: s.data[catIdx] ?? 0,
      index: slicedRange.lo + catIdx,
      seriesIndex: sIdx,
    });
  }

  const hoveredItems = $derived.by(() => {
    if (!showTooltip || hoveredIndex === null) return [];
    const idx = hoveredIndex;
    const tot = categoryTotals[idx] ?? 1;
    return visibleSeries.map((s, sIdx) => {
      const val = s.data[idx] ?? 0;
      const formatted = percent
        ? `${formatChartNumberLocale(val, locale)} (${formatChartPercentLocale(val / tot, locale)})`
        : val;
      return {
        name: s.name,
        value: formatted,
        color: barColor(s, sIdx, idx),
      };
    });
  });

  const exportColumns = $derived([msg.category, ...visibleSeries.map((s) => s.name)]);
  const exportRows = $derived(
    normalizedCategories.map((lbl, idx) => [lbl, ...visibleSeries.map((s) => s.data[idx] ?? 0)]),
  );
</script>

<div
  bind:this={containerEl}
  class="relative w-full space-y-2 {className}"
  data-svadmin-component="BarChart"
  data-orientation={orientation}
  data-stacked={isStacked ? 'true' : undefined}
  data-percent={percent ? 'true' : undefined}
>
  {#if loading || error || rawCategories.length === 0}
    <ChartStatusState {loading} {error} empty={rawCategories.length === 0} {emptyText} {locale} {height} />
  {:else}
    {#if (showLegend && resolvedSeries.length > 1) || showExport}
      <div class="flex flex-wrap items-center justify-between gap-2">
        {#if showLegend && resolvedSeries.length > 1}
          <div class="flex flex-wrap items-center gap-3 text-xs" data-chart-legend>
            {#each resolvedSeries as s, idx (s.name)}
              <button
                type="button"
                aria-pressed={!hiddenSeries.has(s.name)}
                class="inline-flex items-center gap-1.5 rounded px-1.5 py-0.5 transition-opacity {hiddenSeries.has(s.name) ? 'opacity-40 line-through' : 'hover:bg-muted'}"
                onclick={() => toggleSeries(s.name)}
              >
                <span class="h-2.5 w-2.5 rounded-xs" style:background-color={s.color ?? CHART_PALETTE[idx % CHART_PALETTE.length]}></span>
                <span>{s.name}</span>
              </button>
            {/each}
          </div>
        {:else}
          <span></span>
        {/if}
        {#if showExport}
          <ChartExportToolbar container={containerEl} columns={exportColumns} rows={exportRows} filename={exportFilename} {locale} />
        {/if}
      </div>
    {/if}

    <div class="relative w-full overflow-x-auto">
      <svg
        bind:this={svgEl}
        viewBox="0 0 {totalWidth} {totalSvgHeight}"
        class="w-full touch-pan-y"
        style="min-width: {Math.min(totalWidth, 280)}px;"
        role="img"
        aria-label={rawSeries.map((s) => s.name).join(', ') || 'Bar chart'}
        onpointermove={handlePointerMove}
        onpointerdown={handlePointerDown}
        onpointerup={handlePointerUp}
        onpointerleave={() => { hoveredIndex = null; brushStartIdx = null; brushEndIdx = null; }}
      >
        {#if orientation === 'horizontal'}
          {#each hTicks as tickVal (tickVal)}
            {@const gx = valueToHorizX(tickVal)}
            <line x1={gx} y1={10} x2={gx} y2={totalSvgHeight - 16} stroke="var(--border)" stroke-width={tickVal === 0 ? '1.25' : '1'} stroke-dasharray={tickVal === 0 ? 'none' : '3 3'} opacity={tickVal === 0 ? '0.85' : '0.55'} />
            <text x={gx} y={totalSvgHeight - 4} text-anchor="middle" fill="var(--muted-foreground)" font-size="9">
              {percent ? `${Math.round(tickVal)}%` : formatChartNumberLocale(tickVal, locale)}
            </text>
          {/each}
          {#each normalizedCategories as catLabel, i (i)}
            {@const slotH = seriesCount * hRowHeight + 12}
            {@const rowY = 12 + i * slotH}
            {#if hoveredIndex === i}
              <rect x={hPlotLeft} y={rowY} width={hPlotW} height={slotH - 8} fill="var(--muted)" opacity="0.28" rx="3" />
            {/if}
            <text x={hPlotLeft - 8} y={rowY + (seriesCount * hRowHeight) / 2} text-anchor="end" dominant-baseline="middle" fill="var(--muted-foreground)" font-size="10">{catLabel}</text>
            {#if isStacked}
              {#if showBackground}
                <rect x={hPlotLeft} y={rowY + 4} width={hPlotW} height={hRowHeight - 8} rx="3" fill="var(--muted)" opacity="0.35" />
              {/if}
              {#each visibleSeries as s, sIdx (s.name)}
                {@const bounds = stackedBounds(i, sIdx)}
                {@const xStart = valueToHorizX(bounds.start)}
                {@const xEnd = valueToHorizX(bounds.end)}
                {@const bx = Math.min(xStart, xEnd)}
                {@const bw = Math.abs(xEnd - xStart)}
                {@const fill = barColor(s, sIdx, i)}
                <rect
                  role="presentation"
                  x={bx}
                  y={rowY + 4}
                  width={Math.max(1, bw)}
                  height={hRowHeight - 8}
                  rx="2"
                  {fill}
                  opacity={hoveredIndex === i ? '1' : '0.88'}
                  class="cursor-pointer"
                  onmouseenter={() => { hoveredIndex = i; }}
                  onclick={() => emitSelect(i, sIdx)}
                ><title>{catLabel} · {s.name}: {percent ? `${bounds.scaled.toFixed(1)}%` : bounds.raw}</title></rect>
              {/each}
            {:else}
              {#each visibleSeries as s, sIdx (s.name)}
                {@const val = s.data[i] ?? 0}
                {@const xEnd = valueToHorizX(val)}
                {@const bx = Math.min(xZero, xEnd)}
                {@const bw = Math.abs(xEnd - xZero)}
                {@const by = rowY + sIdx * hRowHeight + 4}
                {@const fill = barColor(s, sIdx, i)}
                {#if showBackground}
                  <rect x={hPlotLeft} y={by} width={hPlotW} height={hRowHeight - 8} rx="3" fill="var(--muted)" opacity="0.35" />
                {/if}
                <rect
                  role="presentation"
                  x={bx}
                  y={by}
                  width={Math.max(1, bw)}
                  height={hRowHeight - 8}
                  rx="3"
                  {fill}
                  opacity={hoveredIndex === i ? '1' : '0.88'}
                  class="cursor-pointer"
                  onmouseenter={() => { hoveredIndex = i; }}
                  onclick={() => emitSelect(i, sIdx)}
                ><title>{catLabel} · {s.name}: {val}</title></rect>
                {#if displayLabels && visibleSeries.length <= 2}
                  <text
                    x={val >= 0 ? Math.min(totalWidth - 4, bx + bw + 4) : Math.max(hPlotLeft + 4, bx - 4)}
                    y={by + (hRowHeight - 8) / 2}
                    text-anchor={val >= 0 ? 'start' : 'end'}
                    dominant-baseline="middle"
                    fill="var(--muted-foreground)"
                    font-size="10"
                  >
                    {formatChartNumberLocale(val, locale)}
                  </text>
                {/if}
              {/each}
            {/if}
          {/each}
        {:else}
          {#each yTicks as tickVal (tickVal)}
            {@const gy = valueToY(tickVal)}
            <line x1={pad.left} y1={gy} x2={totalWidth - pad.right} y2={gy} stroke="var(--border)" stroke-width={tickVal === 0 ? '1.25' : '1'} stroke-dasharray={tickVal === 0 ? 'none' : '4 4'} opacity={tickVal === 0 ? '0.85' : '0.5'} />
            <text x={pad.left - 6} y={gy + 3} text-anchor="end" fill="var(--muted-foreground)" font-size="10">
              {percent ? `${Math.round(tickVal)}%` : formatChartNumberLocale(tickVal, locale)}
            </text>
          {/each}
          {#if brush && brushStartIdx !== null && brushEndIdx !== null}
            {@const bx1 = pad.left + Math.min(brushStartIdx, brushEndIdx) * slotW}
            {@const bx2 = pad.left + (Math.max(brushStartIdx, brushEndIdx) + 1) * slotW}
            <rect x={bx1} y={pad.top} width={Math.max(4, bx2 - bx1)} height={plotH} fill="var(--primary)" opacity="0.14" stroke="var(--primary)" stroke-width="1" />
          {/if}
          {#each markArea as area (String(area.start) + String(area.end))}
            {@const y1 = valueToY(Number(area.start))}
            {@const y2 = valueToY(Number(area.end))}
            <rect x={pad.left} y={Math.min(y1, y2)} width={plotW} height={Math.max(2, Math.abs(y2 - y1))} fill={area.color ?? 'var(--warning)'} opacity="0.1" />
          {/each}
          {#each markLine as line (String(line.value) + (line.label ?? ''))}
            {@const ly = valueToY(Number(line.value))}
            <line x1={pad.left} y1={ly} x2={totalWidth - pad.right} y2={ly} stroke={line.color ?? 'var(--warning)'} stroke-dasharray="4 4" stroke-width="1.5" />
            {#if line.label}
              <text x={totalWidth - pad.right - 4} y={ly - 4} text-anchor="end" fill={line.color ?? 'var(--warning)'} font-size="10">{line.label}</text>
            {/if}
          {/each}
          {#each normalizedCategories as catLabel, i (i)}
            {@const groupX = pad.left + i * slotW + (slotW - groupWidth) / 2}
            {#if hoveredIndex === i}
              <rect x={pad.left + i * slotW + 2} y={pad.top} width={Math.max(4, slotW - 4)} height={plotH} fill="var(--muted)" opacity="0.28" rx="3" />
            {/if}
            {#if isStacked}
              {#if showBackground}
                <rect x={groupX} y={pad.top} width={singleBarW} height={plotH} rx="3" fill="var(--muted)" opacity="0.35" />
              {/if}
              {#each visibleSeries as s, sIdx (s.name)}
                {@const bounds = stackedBounds(i, sIdx)}
                {@const yStart = valueToY(bounds.start)}
                {@const yEnd = valueToY(bounds.end)}
                {@const y = Math.min(yStart, yEnd)}
                {@const barHeight = Math.abs(yEnd - yStart)}
                {@const fill = barColor(s, sIdx, i)}
                <rect
                  role="presentation"
                  x={groupX}
                  {y}
                  width={singleBarW}
                  height={Math.max(1, barHeight)}
                  rx="2"
                  {fill}
                  opacity={hoveredIndex === i ? '1' : '0.88'}
                  class="cursor-pointer transition-opacity"
                  onmouseenter={() => { hoveredIndex = i; }}
                  onclick={() => emitSelect(i, sIdx)}
                ><title>{catLabel} · {s.name}: {percent ? `${bounds.scaled.toFixed(1)}%` : bounds.raw}</title></rect>
              {/each}
              {#if displayLabels && !percent}
                {@const posTotal = visibleSeries.reduce((acc, s) => acc + Math.max(0, s.data[i] ?? 0), 0)}
                {@const negTotal = visibleSeries.reduce((acc, s) => acc + Math.min(0, s.data[i] ?? 0), 0)}
                {@const labelVal = posTotal > 0 ? posTotal : negTotal}
                {@const labelY = valueToY(labelVal)}
                <text x={groupX + singleBarW / 2} y={labelVal >= 0 ? Math.max(10, labelY - 5) : Math.min(totalSvgHeight - 16, labelY + 11)} text-anchor="middle" fill="var(--muted-foreground)" font-size="10">
                  {formatChartNumberLocale(labelVal, locale)}
                </text>
              {/if}
            {:else}
              {#each visibleSeries as s, sIdx (s.name)}
                {@const val = s.data[i] ?? 0}
                {@const yVal = valueToY(val)}
                {@const y = Math.min(yZero, yVal)}
                {@const barHeight = Math.abs(yVal - yZero)}
                {@const x = groupX + sIdx * (singleBarW + 3)}
                {@const fill = barColor(s, sIdx, i)}
                {#if showBackground}
                  <rect x={x} y={pad.top} width={singleBarW} height={plotH} rx="3" fill="var(--muted)" opacity="0.35" />
                {/if}
                <rect
                  role="presentation"
                  {x}
                  {y}
                  width={singleBarW}
                  height={Math.max(1, barHeight)}
                  rx="3"
                  {fill}
                  data-negative={val < 0 ? 'true' : undefined}
                  opacity={hoveredIndex === i ? '1' : '0.88'}
                  class="cursor-pointer transition-opacity"
                  onmouseenter={() => { hoveredIndex = i; }}
                  onclick={() => emitSelect(i, sIdx)}
                ><title>{catLabel} · {s.name}: {val}</title></rect>
                {#if displayLabels && visibleSeries.length <= 2}
                  <text
                    x={x + singleBarW / 2}
                    y={val >= 0 ? Math.max(10, y - 5) : Math.min(totalSvgHeight - 16, y + barHeight + 11)}
                    text-anchor="middle"
                    fill="var(--muted-foreground)"
                    font-size="10"
                    font-weight="500"
                  >
                    {val}
                  </text>
                {/if}
              {/each}
            {/if}
            {#if normalizedCategories.length <= 16 || i % Math.ceil(normalizedCategories.length / 8) === 0}
              <text x={categoryCenterX(i)} y={totalSvgHeight - 8} text-anchor="middle" fill="var(--muted-foreground)" font-size="10">{catLabel}</text>
            {/if}
          {/each}
        {/if}
      </svg>
    </div>

    <ChartInteractiveOverlay
      visible={Boolean(showTooltip && hoveredIndex !== null && hoveredItems.length > 0)}
      x={hoveredIndex !== null ? categoryCenterX(hoveredIndex) : totalWidth / 2}
      y={16}
      containerWidth={totalWidth}
      title={hoveredIndex !== null ? (normalizedCategories[hoveredIndex] ?? '') : ''}
      items={hoveredItems}
      {locale}
      {showZoomControls}
      totalCount={rawCategories.length}
      {zoomRange}
      onZoomChange={(next) => { setZoomRange(next); }}
    />
    {#if showSlider && rawCategories.length > 2}
      <ChartDataZoomSlider totalCount={rawCategories.length} range={zoomRange} labels={rawCategories} {locale} onChange={(next) => { setZoomRange(next); }} />
    {/if}
    <ChartDataTable columns={exportColumns} rows={exportRows} {locale} />
  {/if}
</div>
