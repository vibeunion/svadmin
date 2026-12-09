<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { observeChartWidth, type MarkAreaSpec, type MarkLineSpec } from './chart-utils.js';
  import { chartMessages, formatChartNumberLocale, formatChartPercentLocale } from './chart-i18n.js';
  import { getChartBrushContext, getChartConfigResolver, type ChartConfig } from './chart-config.js';
  import { createValueAxisScale, type XAxisType, type YScaleType } from './chart-scales.js';
  import {
    clampBrushRange,
    computeWheelZoomRange,
    formatBrushRangeKey,
    observeChartRtl,
    resolveSeriesMeta,
    sanitizeFiniteSeries,
    type ChartDir,
  } from './chart-core-helpers.js';
  import {
    buildZoomPreviewValues,
    collectBarAxisValues,
    computeStackedBarBounds,
    pointerToBarCategoryIndex,
    resolveChartKeyboardNav,
    resolveLabelRotationAngle,
    type LabelRotationOption,
  } from './cartesian-chart-helpers.js';
  import ChartInteractiveOverlay from './ChartInteractiveOverlay.svelte';
  import ChartLegendContent from './ChartLegendContent.svelte';
  import ChartStatusState from './ChartStatusState.svelte';
  import ChartExportToolbar from './ChartExportToolbar.svelte';
  import ChartDataZoomSlider from './ChartDataZoomSlider.svelte';
  import ChartDataTable from './ChartDataTable.svelte';
  import { CANVAS_FAST_PATH_THRESHOLD, shouldUseCanvasFastPath } from './chart-decimation.js';
  import { buildBarCanvasRects, configureDprCanvas, drawCanvasRects } from './chart-canvas-helpers.js';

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
    data?: DataPoint[] | undefined; categories?: string[] | undefined; series?: BarSeriesItem[] | undefined; config?: ChartConfig | undefined;
    height?: number | undefined; stacked?: boolean | undefined; percent?: boolean | undefined; orientation?: 'vertical' | 'horizontal' | undefined;
    showBackground?: boolean | undefined; markLine?: MarkLineSpec[] | undefined; markArea?: MarkAreaSpec[] | undefined; locale?: string | undefined;
    dir?: ChartDir | undefined; showValues?: boolean | undefined; showLabels?: boolean | undefined; showLegend?: boolean | undefined;
    showTooltip?: boolean | undefined; showZoomControls?: boolean | undefined; slider?: boolean | undefined; brush?: boolean | undefined;
    brushRange?: [number, number] | null | undefined; onBrushChange?: ((range: [number, number] | null) => void) | undefined;
    yDomain?: readonly [number, number] | undefined; xAxisType?: XAxisType | undefined; yScaleType?: YScaleType | undefined;
    includeZero?: boolean | undefined; labelRotation?: LabelRotationOption | undefined; showExport?: boolean | undefined;
    showDataTable?: boolean | undefined; exportFilename?: string | undefined; loading?: boolean | undefined; error?: string | boolean | Error | null | undefined;
    emptyText?: string | undefined; onretry?: (() => void) | undefined; onSelect?: ((payload: BarSelectPayload) => void) | undefined;
    class?: string | undefined;
  }

  let {
    data = [], categories = [], series, config: configProp, height = 220, stacked = false, percent = false,
    orientation = 'vertical', showBackground = false, markLine = [], markArea = [], locale, dir,
    showValues = true, showLabels, showLegend = true, showTooltip = true, showZoomControls = false, slider,
    brush = false, brushRange: brushRangeProp, onBrushChange, yDomain: yDomainProp, xAxisType = 'category',
    yScaleType = 'linear', includeZero = true, labelRotation, showExport = false, showDataTable = false,
    exportFilename = 'bar-chart', loading = false, error = null, emptyText, onretry, onSelect, class: className = '',
  }: Props = $props();

  const readContextConfig = getChartConfigResolver();
  const config = $derived(configProp ?? readContextConfig());
  const msg = $derived(chartMessages(locale));
  const brushCtx = getChartBrushContext();
  let containerEl = $state<HTMLDivElement | null>(null);
  let svgEl = $state<SVGSVGElement | null>(null);
  let canvasEl = $state<HTMLCanvasElement | null>(null);
  let tableOpen = $state(false);
  let containerWidth = $state(480);
  let isRtl = $state(false);
  let hiddenSeries = $state<Set<string>>(new Set());
  let hoveredIndex = $state<number | null>(null);
  let pointerY = $state(16);
  let brushStartIdx = $state<number | null>(null);
  let brushEndIdx = $state<number | null>(null);
  let didBrush = $state(false);

  const isStacked = $derived(stacked || percent);
  const displayLabels = $derived(showLabels ?? showValues);
  const rawCategories = $derived(categories.length > 0 ? categories : data.map((d) => d.label));
  const rawSeries = $derived<BarSeriesItem[]>(
    series && series.length > 0
      ? series.map((s) => ({ ...s, data: sanitizeFiniteSeries(s.data) }))
      : [{ name: msg.value, data: sanitizeFiniteSeries(data.map((d) => d.value)), color: 'var(--primary)' }],
  );
  const showSlider = $derived(slider ?? rawCategories.length > 10);

  $effect(() => {
    const register = brushCtx?.registerInnerSlider;
    if (!showSlider || rawCategories.length <= 2 || !register) return;
    return untrack(() => register());
  });
  const ctxBrushRange = $derived(brushCtx?.range ?? null);
  let userZoomRange = $state<[number, number] | null>(null);
  let syncedPropKey = $state<string>('undef');
  let syncedCtxKey = $state<string>('null');

  $effect(() => {
    const key = formatBrushRangeKey(brushRangeProp);
    if (key === syncedPropKey) return;
    syncedPropKey = key;
    userZoomRange = brushRangeProp === null
      ? null
      : brushRangeProp !== undefined
        ? (rawCategories.length > 0 ? clampBrushRange(brushRangeProp, rawCategories.length) : [brushRangeProp[0], brushRangeProp[1]])
        : userZoomRange;
  });

  $effect(() => {
    const key = formatBrushRangeKey(ctxBrushRange);
    if (key === syncedCtxKey) return;
    syncedCtxKey = key;
    userZoomRange = ctxBrushRange
      ? (rawCategories.length > 0 ? clampBrushRange(ctxBrushRange, rawCategories.length) : [ctxBrushRange[0], ctxBrushRange[1]])
      : null;
  });

  const zoomRange = $derived<[number, number]>(
    brushRangeProp ?? userZoomRange ?? ctxBrushRange ?? [0, Math.max(0, rawCategories.length - 1)],
  );

  function setZoomRange(next: [number, number] | null): void {
    const normalized = next && rawCategories.length > 0 ? clampBrushRange(next, rawCategories.length) : next;
    userZoomRange = normalized;
    onBrushChange?.(normalized);
    brushCtx?.onBrushChange?.(normalized);
  }

  onMount(() => {
    if (!containerEl) return;
    const stopWidth = observeChartWidth(containerEl, (w) => {
      containerWidth = Math.max(260, w);
    });
    const stopRtl = observeChartRtl(containerEl, () => dir, (nextRtl) => {
      isRtl = nextRtl;
    });
    return () => {
      stopWidth();
      stopRtl();
    };
  });

  const slicedRange = $derived.by(() => {
    if (rawCategories.length === 0) return { lo: 0, hi: -1 };
    const [lo, hi] = clampBrushRange(zoomRange, rawCategories.length);
    return { lo, hi };
  });

  const normalizedCategories = $derived(
    slicedRange.hi >= slicedRange.lo ? rawCategories.slice(slicedRange.lo, slicedRange.hi + 1) : [],
  );
  const resolvedSeries = $derived(
    rawSeries.map((s, idx) => {
      const meta = resolveSeriesMeta(config, s.name, idx, s.color);
      return {
        ...s,
        displayLabel: meta.label,
        resolvedColor: meta.color,
        data: slicedRange.hi >= slicedRange.lo ? s.data.slice(slicedRange.lo, slicedRange.hi + 1) : [],
      };
    }),
  );
  const visibleSeries = $derived(resolvedSeries.filter((s) => !hiddenSeries.has(s.name)));
  const useCanvas = $derived(shouldUseCanvasFastPath(rawCategories.length, CANVAS_FAST_PATH_THRESHOLD));

  const categoryTotals = $derived(
    normalizedCategories.map((_, i) =>
      Math.max(1e-6, visibleSeries.reduce((sum, s) => sum + Math.max(0, s.data[i] ?? 0), 0)),
    ),
  );

  const axisNumericValues = $derived(
    collectBarAxisValues({
      percent,
      isStacked,
      categoryCount: normalizedCategories.length,
      visibleSeries,
      fallbackDataValues: !series ? sanitizeFiniteSeries(data.slice(slicedRange.lo, slicedRange.hi + 1).map((d) => d.value)) : [],
      markLine,
      markArea,
    }),
  );

  const padTop = 20;
  const totalWidth = $derived(Math.max(300, containerWidth));
  const padLeft = $derived(isRtl ? 20 : 48);
  const padRight = $derived(isRtl ? 48 : 20);
  const plotW = $derived(Math.max(60, totalWidth - padLeft - padRight));
  const rotationDeg = $derived(orientation === 'vertical' ? resolveLabelRotationAngle(labelRotation, normalizedCategories.length, plotW) : 0);
  const padBottom = $derived(rotationDeg !== 0 ? 44 : 28);
  const hCatPad = 88;
  const hValPad = $derived(displayLabels ? 44 : 32);
  const hPlotLeft = $derived(isRtl ? hValPad : hCatPad);
  const hPlotRight = $derived(isRtl ? hCatPad : hValPad);
  const hRowHeight = 28;
  const seriesCount = $derived(isStacked ? 1 : Math.max(1, visibleSeries.length));
  const totalSvgHeight = $derived(
    orientation === 'horizontal'
      ? Math.max(height, normalizedCategories.length * (hRowHeight * seriesCount + 12) + 32)
      : height,
  );
  const plotH = $derived(Math.max(60, totalSvgHeight - padTop - padBottom));
  const hPlotW = $derived(Math.max(60, totalWidth - hPlotLeft - hPlotRight));

  const yScaleInfo = $derived.by(() => {
    if (percent) {
      return createValueAxisScale([0, 100], [padTop + plotH, padTop], { scaleType: 'linear', min: 0, max: 100, tickCount: 5 });
    }
    return createValueAxisScale(axisNumericValues, [padTop + plotH, padTop], {
      scaleType: yScaleType,
      includeZero,
      min: yDomainProp?.[0],
      max: yDomainProp?.[1],
      tickCount: 5,
    });
  });

  const xHorizScaleInfo = $derived.by(() => {
    const hRange: [number, number] = isRtl ? [hPlotLeft + hPlotW, hPlotLeft] : [hPlotLeft, hPlotLeft + hPlotW];
    if (percent) {
      return createValueAxisScale([0, 100], hRange, { scaleType: 'linear', min: 0, max: 100, tickCount: 4 });
    }
    return createValueAxisScale(axisNumericValues, hRange, {
      scaleType: yScaleType,
      includeZero,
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

  function slotStartX(i: number): number {
    return isRtl ? totalWidth - padRight - (i + 1) * slotW : padLeft + i * slotW;
  }

  function categoryCenterX(i: number): number {
    return slotStartX(i) + slotW / 2;
  }

  function stackedBounds(catIdx: number, sIdx: number) {
    return computeStackedBarBounds(visibleSeries, catIdx, sIdx, percent, categoryTotals);
  }

  function barColor(s: typeof resolvedSeries[number], catIdx: number): string {
    const origIdx = slicedRange.lo + catIdx;
    if (!series && data[origIdx]?.color) return data[origIdx]?.color ?? s.resolvedColor;
    return s.resolvedColor;
  }

  $effect(() => {
    if (!useCanvas || !canvasEl || tableOpen || loading || error || rawCategories.length === 0) return;
    const ctx = configureDprCanvas(canvasEl, totalWidth, totalSvgHeight);
    if (!ctx) return;
    drawCanvasRects(ctx, canvasEl, buildBarCanvasRects({
      count: normalizedCategories.length, orientation, isStacked, seriesList: visibleSeries,
      hRowHeight, seriesCount, singleBarW, groupWidth, slotW, xZero, yZero, slotStartX,
      valueToHorizX, valueToY, stackedBounds,
      barColor: (sIdx, idx) => (visibleSeries[sIdx] ? barColor(visibleSeries[sIdx], idx) : 'var(--primary)'),
    }));
  });

  function toggleSeries(name: string): void {
    const next = new Set(hiddenSeries);
    if (next.has(name)) next.delete(name); else next.add(name);
    hiddenSeries = next;
  }

  function pointerToCatIndex(clientX: number, clientY: number): number | null {
    const hit = pointerToBarCategoryIndex({
      svgEl,
      clientX,
      clientY,
      count: normalizedCategories.length,
      orientation,
      totalWidth,
      totalSvgHeight,
      padLeft,
      slotW,
      seriesCount,
      hRowHeight,
      isRtl,
    });
    if (!hit) return null;
    pointerY = hit.pointerY;
    return hit.idx;
  }

  function handlePointerMove(event: PointerEvent): void {
    const idx = pointerToCatIndex(event.clientX, event.clientY);
    if (idx === null) return;
    hoveredIndex = idx;
    if (brush && brushStartIdx !== null) brushEndIdx = idx;
  }

  function handleWheel(event: WheelEvent): void {
    if (!(showSlider || showZoomControls || brush) || rawCategories.length <= 2) return;
    const next = computeWheelZoomRange(zoomRange, rawCategories.length, event.deltaY);
    if (next) { event.preventDefault(); setZoomRange(next); }
  }

  function handleKeydown(event: KeyboardEvent): void {
    const nav = resolveChartKeyboardNav(event.key, hoveredIndex, normalizedCategories.length, isRtl, orientation);
    if (!nav) return;
    event.preventDefault();
    if (nav.nextIdx !== undefined) hoveredIndex = nav.nextIdx;
    if (nav.activate) emitSelect(hoveredIndex ?? 0);
  }

  function handlePointerDown(event: PointerEvent): void {
    if (!brush) return;
    didBrush = false;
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
        didBrush = true;
        setZoomRange([slicedRange.lo + lo, slicedRange.lo + hi]);
      }
    }
    brushStartIdx = null;
    brushEndIdx = null;
  }

  function emitSelect(catIdx: number, sIdx = 0): void {
    if (didBrush) {
      didBrush = false;
      return;
    }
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
    return visibleSeries.map((s) => {
      const val = s.data[idx] ?? 0;
      const formatted = percent
        ? `${formatChartNumberLocale(val, locale)} (${formatChartPercentLocale(val / tot, locale)})`
        : val;
      return {
        name: s.displayLabel,
        dataKey: s.name,
        value: formatted,
        color: barColor(s, idx),
      };
    });
  });

  const legendItems = $derived(
    resolvedSeries.map((s) => ({
      dataKey: s.name,
      value: s.displayLabel,
      color: s.resolvedColor,
    })),
  );

  const exportColumns = $derived([msg.category, ...visibleSeries.map((s) => s.displayLabel)]);
  const exportRows = $derived(
    normalizedCategories.map((lbl, idx) => [lbl, ...visibleSeries.map((s) => s.data[idx] ?? 0)]),
  );

  const overlayX = $derived.by(() => {
    if (hoveredIndex === null) return totalWidth / 2;
    if (orientation === 'horizontal') {
      return isRtl ? hPlotLeft + hPlotW * 0.42 : hPlotLeft + hPlotW * 0.58;
    }
    return categoryCenterX(hoveredIndex);
  });
  const overlayY = $derived(
    orientation === 'horizontal' && hoveredIndex !== null
      ? Math.max(12, Math.min(totalSvgHeight - 60, 12 + hoveredIndex * (seriesCount * hRowHeight + 12)))
      : 16,
  );
</script>

<div
  bind:this={containerEl}
  class="relative w-full space-y-2 {className}"
  data-svadmin-component="BarChart"
  data-orientation={orientation}
  data-stacked={isStacked ? 'true' : undefined}
  data-percent={percent ? 'true' : undefined}
  data-rtl={isRtl ? 'true' : undefined}
  {dir}
>
  {#if loading || error || rawCategories.length === 0}
    <ChartStatusState {loading} {error} empty={rawCategories.length === 0} {emptyText} {onretry} {locale} {height} />
  {:else}
    {#if (showLegend && resolvedSeries.length > 1) || showExport || showDataTable}
      <div class="flex flex-wrap items-center justify-between gap-2">
        {#if showLegend && resolvedSeries.length > 1}
          <ChartLegendContent
            payload={legendItems}
            {config}
            hiddenKeys={hiddenSeries}
            onToggle={toggleSeries}
            {locale}
            {dir}
          />
        {:else}
          <span></span>
        {/if}
        {#if showExport || showDataTable}
          <ChartExportToolbar container={containerEl} columns={exportColumns} rows={exportRows} filename={exportFilename} {locale} showExportButtons={showExport} showDataTableToggle={showDataTable} dataTableOpen={tableOpen} onToggleDataTable={(next) => { tableOpen = next; }} />
        {/if}
      </div>
    {/if}

    {#if tableOpen}
      <ChartDataTable columns={exportColumns} rows={exportRows} {locale} visible={true} />
    {/if}
    <div class="relative w-full overflow-x-auto {tableOpen ? 'hidden' : ''}">
      {#if useCanvas}
        <canvas bind:this={canvasEl} width={totalWidth} height={totalSvgHeight} class="pointer-events-none absolute inset-0 h-full w-full"></canvas>
      {/if}
      <svg
        bind:this={svgEl}
        viewBox="0 0 {totalWidth} {totalSvgHeight}"
        class="w-full touch-pan-y"
        style="min-width: {Math.min(totalWidth, 280)}px;"
        role="button"
        tabindex="0"
        aria-label={rawSeries.map((s) => s.name).join(', ') || 'Bar chart'}
        data-x-axis-type={xAxisType}
        onpointermove={handlePointerMove}
        onpointerdown={handlePointerDown}
        onpointerup={handlePointerUp}
        onwheel={handleWheel}
        onkeydown={handleKeydown}
        onpointerleave={() => { hoveredIndex = null; brushStartIdx = null; brushEndIdx = null; }}
      >
        {#if orientation === 'horizontal'}
          {#each hTicks as tickVal (tickVal)}
            {@const gx = valueToHorizX(tickVal)}
            <line x1={gx} y1={10} x2={gx} y2={totalSvgHeight - 16} stroke="var(--border)" stroke-width={tickVal === 0 ? '1.25' : '1'} stroke-dasharray={tickVal === 0 ? 'none' : '3 3'} opacity={tickVal === 0 ? '0.85' : '0.55'} />
            <text x={gx} y={totalSvgHeight - 4} text-anchor="middle" fill="var(--muted-foreground)" font-size="9" class="tabular-nums">
              {percent ? `${Math.round(tickVal)}%` : formatChartNumberLocale(tickVal, locale)}
            </text>
          {/each}
          {#if brush && brushStartIdx !== null && brushEndIdx !== null}
            {@const slotH = seriesCount * hRowHeight + 12}
            {@const by1 = 12 + Math.min(brushStartIdx, brushEndIdx) * slotH}
            {@const by2 = 12 + (Math.max(brushStartIdx, brushEndIdx) + 1) * slotH}
            <rect x={hPlotLeft} y={by1} width={hPlotW} height={Math.max(4, by2 - by1)} fill="var(--primary)" opacity="0.14" stroke="var(--primary)" stroke-width="1" />
          {/if}
          {#each markArea as area (String(area.start) + String(area.end))}
            {@const x1 = valueToHorizX(Number(area.start))}
            {@const x2 = valueToHorizX(Number(area.end))}
            <rect x={Math.min(x1, x2)} y={10} width={Math.max(2, Math.abs(x2 - x1))} height={Math.max(20, totalSvgHeight - 26)} fill={area.color ?? 'var(--warning)'} opacity="0.1" />
          {/each}
          {#each markLine as line (String(line.value) + (line.label ?? ''))}
            {@const lx = valueToHorizX(Number(line.value))}
            <line x1={lx} y1={10} x2={lx} y2={totalSvgHeight - 16} stroke={line.color ?? 'var(--warning)'} stroke-dasharray="4 4" stroke-width="1.5" />
            {#if line.label}
              <text x={isRtl ? lx - 4 : lx + 4} y={18} text-anchor={isRtl ? 'end' : 'start'} fill={line.color ?? 'var(--warning)'} font-size="10">{line.label}</text>
            {/if}
          {/each}
          {#each normalizedCategories as catLabel, i (i)}
            {@const slotH = seriesCount * hRowHeight + 12}
            {@const rowY = 12 + i * slotH}
            {#if hoveredIndex === i}
              <rect x={hPlotLeft} y={rowY} width={hPlotW} height={slotH - 8} fill="var(--muted)" opacity="0.28" rx="3" />
            {/if}
            <text
              x={isRtl ? totalWidth - hCatPad + 8 : hCatPad - 8}
              y={rowY + (seriesCount * hRowHeight) / 2}
              text-anchor={isRtl ? 'start' : 'end'}
              dominant-baseline="middle"
              fill="var(--muted-foreground)"
              font-size="10"
            >
              {catLabel}
            </text>
            {#if !useCanvas}{#if isStacked}
              {#if showBackground}
                <rect x={hPlotLeft} y={rowY + 4} width={hPlotW} height={hRowHeight - 8} rx="3" fill="var(--muted)" opacity="0.35" />
              {/if}
              {#each visibleSeries as s, sIdx (s.name + '-' + sIdx)}
                {@const bounds = stackedBounds(i, sIdx)}
                {@const xStart = valueToHorizX(bounds.start)}
                {@const xEnd = valueToHorizX(bounds.end)}
                {@const bx = Math.min(xStart, xEnd)}
                {@const bw = Math.abs(xEnd - xStart)}
                {@const fill = barColor(s, i)}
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
                ><title>{catLabel} · {s.displayLabel}: {percent ? `${bounds.scaled.toFixed(1)}%` : bounds.raw}</title></rect>
              {/each}
              {#if displayLabels && !percent}
                {@const posTotal = visibleSeries.reduce((acc, s) => acc + Math.max(0, s.data[i] ?? 0), 0)}
                {@const negTotal = visibleSeries.reduce((acc, s) => acc + Math.min(0, s.data[i] ?? 0), 0)}
                {@const labelVal = posTotal > 0 ? posTotal : negTotal}
                {@const edgeX = valueToHorizX(labelVal)}
                {@const placeRight = isRtl ? labelVal < 0 : labelVal >= 0}
                <text
                  x={placeRight ? Math.min(totalWidth - 6, edgeX + 4) : Math.max(6, edgeX - 4)}
                  y={rowY + (hRowHeight - 8) / 2 + 4}
                  text-anchor={placeRight ? (edgeX + 4 > totalWidth - 28 ? 'end' : 'start') : (edgeX - 4 < 28 ? 'start' : 'end')}
                  dominant-baseline="middle"
                  fill="var(--muted-foreground)"
                  font-size="10"
                >
                  {formatChartNumberLocale(labelVal, locale)}
                </text>
              {/if}
            {:else}
              {#each visibleSeries as s, sIdx (s.name + '-' + sIdx)}
                {@const val = s.data[i] ?? 0}
                {@const xEnd = valueToHorizX(val)}
                {@const bx = Math.min(xZero, xEnd)}
                {@const bw = Math.abs(xEnd - xZero)}
                {@const by = rowY + sIdx * hRowHeight + 4}
                {@const fill = barColor(s, i)}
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
                  data-negative={val < 0 ? 'true' : undefined}
                  opacity={hoveredIndex === i ? '1' : '0.88'}
                  class="cursor-pointer"
                  onmouseenter={() => { hoveredIndex = i; }}
                  onclick={() => emitSelect(i, sIdx)}
                ><title>{catLabel} · {s.displayLabel}: {val}</title></rect>
                {#if displayLabels && visibleSeries.length <= 2}
                  {@const placeRight = isRtl ? val < 0 : val >= 0}
                  <text
                    x={placeRight ? Math.min(totalWidth - 6, bx + bw + 4) : Math.max(6, bx - 4)}
                    y={by + (hRowHeight - 8) / 2}
                    text-anchor={placeRight ? (bx + bw + 4 > totalWidth - 28 ? 'end' : 'start') : (bx - 4 < 28 ? 'start' : 'end')}
                    dominant-baseline="middle"
                    fill="var(--muted-foreground)"
                    font-size="10"
                  >
                    {formatChartNumberLocale(val, locale)}
                  </text>
                {/if}
              {/each}
            {/if}{/if}
          {/each}
        {:else}
          {#each yTicks as tickVal (tickVal)}
            {@const gy = valueToY(tickVal)}
            <line x1={padLeft} y1={gy} x2={totalWidth - padRight} y2={gy} stroke="var(--border)" stroke-width={tickVal === 0 ? '1.25' : '1'} stroke-dasharray={tickVal === 0 ? 'none' : '4 4'} opacity={tickVal === 0 ? '0.85' : '0.5'} />
            <text
              x={isRtl ? totalWidth - padRight + 6 : padLeft - 6}
              y={gy + 3}
              text-anchor={isRtl ? 'start' : 'end'}
              fill="var(--muted-foreground)"
              font-size="10"
              class="tabular-nums"
            >
              {percent ? `${Math.round(tickVal)}%` : formatChartNumberLocale(tickVal, locale)}
            </text>
          {/each}
          {#if brush && brushStartIdx !== null && brushEndIdx !== null}
            {@const bx1 = slotStartX(Math.min(brushStartIdx, brushEndIdx))}
            {@const bx2 = slotStartX(Math.max(brushStartIdx, brushEndIdx))}
            {@const bLeft = Math.min(bx1, bx2)}
            {@const bRight = Math.max(bx1, bx2) + slotW}
            <rect x={bLeft} y={padTop} width={Math.max(4, bRight - bLeft)} height={plotH} fill="var(--primary)" opacity="0.14" stroke="var(--primary)" stroke-width="1" />
          {/if}
          {#each markArea as area (String(area.start) + String(area.end))}
            {@const y1 = valueToY(Number(area.start))}
            {@const y2 = valueToY(Number(area.end))}
            <rect x={padLeft} y={Math.min(y1, y2)} width={plotW} height={Math.max(2, Math.abs(y2 - y1))} fill={area.color ?? 'var(--warning)'} opacity="0.1" />
          {/each}
          {#each markLine as line (String(line.value) + (line.label ?? ''))}
            {@const ly = valueToY(Number(line.value))}
            <line x1={padLeft} y1={ly} x2={totalWidth - padRight} y2={ly} stroke={line.color ?? 'var(--warning)'} stroke-dasharray="4 4" stroke-width="1.5" />
            {#if line.label}
              <text
                x={isRtl ? padLeft + 4 : totalWidth - padRight - 4}
                y={ly - 4}
                text-anchor={isRtl ? 'start' : 'end'}
                fill={line.color ?? 'var(--warning)'}
                font-size="10"
              >
                {line.label}
              </text>
            {/if}
          {/each}
          {#each normalizedCategories as catLabel, i (i)}
            {@const sLeft = slotStartX(i)}
            {@const groupX = sLeft + (slotW - groupWidth) / 2}
            {#if hoveredIndex === i}
              <rect x={sLeft + 2} y={padTop} width={Math.max(4, slotW - 4)} height={plotH} fill="var(--muted)" opacity="0.28" rx="3" />
            {/if}
            {#if !useCanvas}{#if isStacked}
              {#if showBackground}
                <rect x={groupX} y={padTop} width={singleBarW} height={plotH} rx="3" fill="var(--muted)" opacity="0.35" />
              {/if}
              {#each visibleSeries as s, sIdx (s.name + '-' + sIdx)}
                {@const bounds = stackedBounds(i, sIdx)}
                {@const yStart = valueToY(bounds.start)}
                {@const yEnd = valueToY(bounds.end)}
                {@const y = Math.min(yStart, yEnd)}
                {@const barHeight = Math.abs(yEnd - yStart)}
                {@const fill = barColor(s, i)}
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
                ><title>{catLabel} · {s.displayLabel}: {percent ? `${bounds.scaled.toFixed(1)}%` : bounds.raw}</title></rect>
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
              {#each visibleSeries as s, sIdx (s.name + '-' + sIdx)}
                {@const val = s.data[i] ?? 0}
                {@const yVal = valueToY(val)}
                {@const y = Math.min(yZero, yVal)}
                {@const barHeight = Math.abs(yVal - yZero)}
                {@const x = groupX + sIdx * (singleBarW + 3)}
                {@const fill = barColor(s, i)}
                {#if showBackground}
                  <rect x={x} y={padTop} width={singleBarW} height={plotH} rx="3" fill="var(--muted)" opacity="0.35" />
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
                ><title>{catLabel} · {s.displayLabel}: {val}</title></rect>
                {#if displayLabels && visibleSeries.length <= 2}
                  <text
                    x={x + singleBarW / 2}
                    y={val >= 0 ? Math.max(10, y - 5) : Math.min(totalSvgHeight - 16, y + barHeight + 11)}
                    text-anchor="middle"
                    fill="var(--muted-foreground)"
                    font-size="10"
                    font-weight="500"
                  >
                    {formatChartNumberLocale(val, locale)}
                  </text>
                {/if}
              {/each}
            {/if}{/if}
            {#if normalizedCategories.length <= 16 || i % Math.ceil(normalizedCategories.length / 8) === 0}
              <text
                x={categoryCenterX(i)}
                y={rotationDeg !== 0 ? totalSvgHeight - 16 : totalSvgHeight - 8}
                text-anchor={rotationDeg < 0 ? 'end' : rotationDeg > 0 ? 'start' : 'middle'}
                transform={rotationDeg !== 0 ? `rotate(${rotationDeg} ${categoryCenterX(i)} ${totalSvgHeight - 16})` : undefined}
                fill="var(--muted-foreground)"
                font-size="10"
              >
                {catLabel}
              </text>
            {/if}
          {/each}
        {/if}
      </svg>
    </div>

    <ChartInteractiveOverlay
      visible={Boolean(showTooltip && hoveredIndex !== null && hoveredItems.length > 0)}
      x={overlayX}
      y={orientation === 'horizontal' ? overlayY : pointerY}
      containerWidth={totalWidth}
      containerHeight={totalSvgHeight}
      rtl={isRtl}
      {config}
      title={hoveredIndex !== null ? (normalizedCategories[hoveredIndex] ?? '') : ''}
      items={hoveredItems}
      {locale}
      {dir}
      {showZoomControls}
      totalCount={rawCategories.length}
      {zoomRange}
      onZoomChange={(next) => { setZoomRange(next); }}
    />
    {#if showSlider && rawCategories.length > 2}
      <ChartDataZoomSlider
        totalCount={rawCategories.length}
        range={zoomRange}
        labels={rawCategories}
        previewValues={buildZoomPreviewValues(rawSeries)}
        {locale}
        onChange={(next) => { setZoomRange(next); }}
      />
    {/if}
    {#if !tableOpen}<ChartDataTable columns={exportColumns} rows={exportRows} {locale} />{/if}
  {/if}
</div>
