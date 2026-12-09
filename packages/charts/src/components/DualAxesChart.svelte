<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { observeChartWidth } from './chart-utils.js';
  import { chartMessages, formatChartNumberLocale } from './chart-i18n.js';
  import { createValueAxisScale, type XAxisType, type YScaleType } from './chart-scales.js';
  import { getChartBrushContext, getChartConfigResolver, type ChartConfig } from './chart-config.js';
  import {
    clampBrushRange,
    computeWheelZoomRange,
    formatBrushRangeKey,
    mapCartesianX,
    observeChartRtl,
    resolveSeriesMeta,
    sanitizeFiniteSeries,
    type ChartDir,
  } from './chart-core-helpers.js';
  import {
    buildZoomPreviewValues,
    resolveLabelRotationAngle,
    type LabelRotationOption,
  } from './cartesian-chart-helpers.js';
  import ChartInteractiveOverlay from './ChartInteractiveOverlay.svelte';
  import ChartLegendContent from './ChartLegendContent.svelte';
  import ChartStatusState from './ChartStatusState.svelte';
  import ChartExportToolbar from './ChartExportToolbar.svelte';
  import ChartDataZoomSlider from './ChartDataZoomSlider.svelte';
  import ChartDataTable from './ChartDataTable.svelte';
  import { CANVAS_FAST_PATH_THRESHOLD, renderCanvasPolyline, shouldUseCanvasFastPath } from './chart-decimation.js';
  import { configureDprCanvas, drawCanvasRects, type CanvasRectSpec } from './chart-canvas-helpers.js';

  export interface DualAxesDatum {
    label: string;
    barValue: number;
    lineValue: number;
  }

  export interface DualAxesSeriesItem {
    name: string;
    data: number[];
    color?: string;
  }

  export interface DualAxesSelectPayload {
    label: string;
    index: number;
    barValues: Array<{ name: string; value: number }>;
    lineValues: Array<{ name: string; value: number }>;
  }

  let {
    data = [],
    categories = [],
    barSeries,
    lineSeries,
    config: configProp,
    width = 480,
    height = 240,
    barLabel,
    lineLabel,
    leftAxisTitle,
    rightAxisTitle,
    leftFormat,
    rightFormat,
    locale,
    dir,
    showTooltip = true,
    showLegend = true,
    showZoomControls = false,
    slider,
    brush = false,
    brushRange: brushRangeProp,
    onBrushChange,
    showExport = false,
    showDataTable = false,
    exportFilename = 'dual-axes-chart',
    loading = false,
    error = null,
    emptyText,
    onretry,
    xAxisType = 'category',
    yScaleType = 'linear',
    includeZero = true,
    yDomain: yDomainProp,
    labelRotation,
    onSelect,
    class: className = '',
  }: {
    data?: DualAxesDatum[];
    categories?: string[];
    barSeries?: DualAxesSeriesItem[];
    lineSeries?: DualAxesSeriesItem[];
    config?: ChartConfig;
    width?: number;
    height?: number;
    barLabel?: string;
    lineLabel?: string;
    leftAxisTitle?: string;
    rightAxisTitle?: string;
    leftFormat?: (value: number) => string;
    rightFormat?: (value: number) => string;
    locale?: string;
    dir?: ChartDir;
    showTooltip?: boolean;
    showLegend?: boolean;
    showZoomControls?: boolean;
    slider?: boolean;
    brush?: boolean;
    brushRange?: [number, number] | null;
    onBrushChange?: (range: [number, number] | null) => void;
    showExport?: boolean;
    showDataTable?: boolean;
    exportFilename?: string;
    loading?: boolean;
    error?: string | boolean | Error | null;
    emptyText?: string;
    onretry?: () => void;
    xAxisType?: XAxisType;
    yScaleType?: YScaleType;
    includeZero?: boolean;
    yDomain?: readonly [number, number];
    labelRotation?: LabelRotationOption;
    onSelect?: (payload: DualAxesSelectPayload) => void;
    class?: string;
  } = $props();

  const readContextConfig = getChartConfigResolver();
  const config = $derived(configProp ?? readContextConfig());
  const msg = $derived(chartMessages(locale));
  const brushCtx = getChartBrushContext();
  const resolvedBarLabel = $derived(barLabel ?? msg.volume);
  const resolvedLineLabel = $derived(lineLabel ?? msg.rate);
  const formatLeft = $derived(leftFormat ?? ((v: number) => formatChartNumberLocale(v, locale)));
  const formatRight = $derived(rightFormat ?? ((v: number) => formatChartNumberLocale(v, locale)));

  let containerEl = $state<HTMLElement | null>(null);
  let svgEl = $state<SVGSVGElement | null>(null);
  let canvasEl = $state<HTMLCanvasElement | null>(null);
  let tableOpen = $state(false);
  let measuredWidth = $state(0);
  let isRtl = $state(false);
  let hoveredIndex = $state<number | null>(null);
  let pointerY = $state(20);
  let hiddenSeries = $state<Set<string>>(new Set());
  let brushStartIdx = $state<number | null>(null);
  let brushEndIdx = $state<number | null>(null);
  let didBrush = $state(false);

  const rawLabels = $derived(categories.length > 0 ? categories : data.map((d) => d.label));
  const useCanvas = $derived(shouldUseCanvasFastPath(rawLabels.length, CANVAS_FAST_PATH_THRESHOLD));
  const rawBars = $derived<DualAxesSeriesItem[]>(
    barSeries && barSeries.length > 0
      ? barSeries.map((s) => ({ ...s, data: sanitizeFiniteSeries(s.data) }))
      : [{ name: resolvedBarLabel, data: sanitizeFiniteSeries(data.map((d) => d.barValue)), color: 'var(--chart-1)' }],
  );
  const rawLines = $derived<DualAxesSeriesItem[]>(
    lineSeries && lineSeries.length > 0
      ? lineSeries.map((s) => ({ ...s, data: sanitizeFiniteSeries(s.data) }))
      : [{ name: resolvedLineLabel, data: sanitizeFiniteSeries(data.map((d) => d.lineValue)), color: 'var(--chart-2)' }],
  );
  const showSlider = $derived(slider ?? rawLabels.length > 10);

  $effect(() => {
    const register = brushCtx?.registerInnerSlider;
    if (!showSlider || rawLabels.length <= 2 || !register) return;
    return untrack(() => register());
  });
  const ctxBrushRange = $derived(brushCtx?.range ?? null);
  let userZoomRange = $state<[number, number] | null>(null);
  let syncedPropKey = $state<string>('undef');
  let syncedCtxKey = $state<string>('null');

  $effect(() => {
    const key = formatBrushRangeKey(brushRangeProp);
    if (key !== syncedPropKey) {
      syncedPropKey = key;
      if (brushRangeProp === null) {
        userZoomRange = null;
      } else if (brushRangeProp !== undefined) {
        userZoomRange = rawLabels.length > 0
          ? clampBrushRange(brushRangeProp, rawLabels.length)
          : [brushRangeProp[0], brushRangeProp[1]];
      }
    }
  });

  $effect(() => {
    const key = formatBrushRangeKey(ctxBrushRange);
    if (key !== syncedCtxKey) {
      syncedCtxKey = key;
      userZoomRange = ctxBrushRange
        ? (rawLabels.length > 0 ? clampBrushRange(ctxBrushRange, rawLabels.length) : [ctxBrushRange[0], ctxBrushRange[1]])
        : null;
    }
  });

  const zoomRange = $derived<[number, number]>(
    brushRangeProp ?? userZoomRange ?? ctxBrushRange ?? [0, Math.max(0, rawLabels.length - 1)],
  );

  function setZoomRange(next: [number, number] | null): void {
    const normalized = next && rawLabels.length > 0 ? clampBrushRange(next, rawLabels.length) : next;
    userZoomRange = normalized;
    onBrushChange?.(normalized);
    brushCtx?.onBrushChange?.(normalized);
  }

  onMount(() => {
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

  const slicedRange = $derived.by(() => {
    if (rawLabels.length === 0) return { lo: 0, hi: -1 };
    const [lo, hi] = clampBrushRange(zoomRange, rawLabels.length);
    return { lo, hi };
  });

  const labels = $derived(
    slicedRange.hi >= slicedRange.lo ? rawLabels.slice(slicedRange.lo, slicedRange.hi + 1) : [],
  );
  const slicedBars = $derived(
    rawBars.map((s, idx) => {
      const meta = resolveSeriesMeta(config, s.name, idx, s.color);
      return {
        ...s,
        displayLabel: meta.label,
        color: meta.color,
        data: slicedRange.hi >= slicedRange.lo ? s.data.slice(slicedRange.lo, slicedRange.hi + 1) : [],
      };
    }),
  );
  const slicedLines = $derived(
    rawLines.map((s, idx) => {
      const meta = resolveSeriesMeta(config, s.name, idx + rawBars.length, s.color);
      return {
        ...s,
        displayLabel: meta.label,
        color: meta.color,
        data: slicedRange.hi >= slicedRange.lo ? s.data.slice(slicedRange.lo, slicedRange.hi + 1) : [],
      };
    }),
  );

  const visibleBars = $derived(slicedBars.filter((s) => !hiddenSeries.has(s.name)));
  const visibleLines = $derived(slicedLines.filter((s) => !hiddenSeries.has(s.name)));

  const renderWidth = $derived(measuredWidth > 0 ? Math.max(260, measuredWidth) : width);
  const iwPre = $derived(Math.max(60, renderWidth - 96));
  const rotationDeg = $derived(resolveLabelRotationAngle(labelRotation, labels.length, iwPre));
  const pad = $derived({ top: 24, right: 48, bottom: rotationDeg !== 0 ? 44 : 28, left: 48 });
  const iw = $derived(Math.max(60, renderWidth - pad.left - pad.right));
  const ih = $derived(Math.max(60, height - pad.top - pad.bottom));

  const barVals = $derived(visibleBars.flatMap((s) => s.data));
  const lineVals = $derived(visibleLines.flatMap((s) => s.data));
  const barScaleInfo = $derived(
    createValueAxisScale(barVals, [pad.top + ih, pad.top], {
      scaleType: yScaleType,
      includeZero,
      min: yDomainProp?.[0],
      max: yDomainProp?.[1],
      tickCount: 5,
    }),
  );
  const lineScaleInfo = $derived(
    createValueAxisScale(lineVals, [pad.top + ih, pad.top], {
      scaleType: yScaleType,
      includeZero,
      tickCount: 5,
    }),
  );

  const stepX = $derived(labels.length ? iw / labels.length : iw);
  const barSlotW = $derived(Math.max(6, (stepX * 0.62) / Math.max(1, visibleBars.length)));
  const barGroupW = $derived(barSlotW * Math.max(1, visibleBars.length));

  function barY(val: number): number {
    return barScaleInfo.scale(val);
  }
  function lineY(val: number): number {
    return lineScaleInfo.scale(val);
  }
  function slotLeft(i: number): number {
    if (labels.length === 0) return pad.left;
    return isRtl ? pad.left + (labels.length - 1 - i) * stepX : pad.left + i * stepX;
  }
  function centerX(i: number): number {
    if (labels.length <= 1) return mapCartesianX(0.5, pad.left, iw, isRtl);
    return slotLeft(i) + stepX / 2;
  }

  function toggleSeries(name: string): void {
    const next = new Set(hiddenSeries);
    if (next.has(name)) next.delete(name); else next.add(name);
    hiddenSeries = next;
  }

  function pointerToIndex(clientX: number): number | null {
    if (!svgEl || labels.length === 0) return null;
    const rect = svgEl.getBoundingClientRect();
    const svgX = rect.width > 0 ? ((clientX - rect.left) / rect.width) * renderWidth : pad.left;
    const rawIdx = Math.floor((svgX - pad.left) / Math.max(1, stepX));
    const clamped = Math.max(0, Math.min(labels.length - 1, rawIdx));
    return isRtl ? labels.length - 1 - clamped : clamped;
  }

  function handlePointerMove(event: PointerEvent): void {
    if (svgEl) {
      const rect = svgEl.getBoundingClientRect();
      if (rect.height > 0) pointerY = ((event.clientY - rect.top) / rect.height) * height;
    }
    const idx = pointerToIndex(event.clientX);
    if (idx === null) return;
    hoveredIndex = idx;
    if (brush && brushStartIdx !== null) brushEndIdx = idx;
  }

  function handleWheel(event: WheelEvent): void {
    if (!(showSlider || showZoomControls || brush) || rawLabels.length <= 2) return;
    const next = computeWheelZoomRange(zoomRange, rawLabels.length, event.deltaY);
    if (next) {
      event.preventDefault();
      setZoomRange(next);
    }
  }

  function handlePointerDown(event: PointerEvent): void {
    if (!brush) return;
    didBrush = false;
    const idx = pointerToIndex(event.clientX);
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

  function emitSelect(idx: number): void {
    if (didBrush) {
      didBrush = false;
      return;
    }
    if (!onSelect || idx < 0 || idx >= labels.length) return;
    onSelect({
      label: labels[idx] ?? '',
      index: slicedRange.lo + idx,
      barValues: visibleBars.map((s) => ({ name: s.name, value: s.data[idx] ?? 0 })),
      lineValues: visibleLines.map((s) => ({ name: s.name, value: s.data[idx] ?? 0 })),
    });
  }

  function handleKeydown(event: KeyboardEvent): void {
    if (labels.length === 0) return;
    const nextKey = isRtl ? 'ArrowLeft' : 'ArrowRight';
    const prevKey = isRtl ? 'ArrowRight' : 'ArrowLeft';
    if (event.key === nextKey) {
      event.preventDefault();
      hoveredIndex = hoveredIndex === null ? 0 : Math.min(labels.length - 1, hoveredIndex + 1);
    } else if (event.key === prevKey) {
      event.preventDefault();
      hoveredIndex = hoveredIndex === null ? labels.length - 1 : Math.max(0, hoveredIndex - 1);
    } else if (event.key === 'Home') {
      event.preventDefault();
      hoveredIndex = 0;
    } else if (event.key === 'End') {
      event.preventDefault();
      hoveredIndex = labels.length - 1;
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      emitSelect(hoveredIndex ?? 0);
    }
  }

  const gridTicks = $derived(
    visibleBars.length > 0 || visibleLines.length === 0
      ? barScaleInfo.ticks.map((t) => ({ y: barScaleInfo.scale(t), leftVal: t, rightVal: lineScaleInfo.invert(barScaleInfo.scale(t)), isZero: t === 0 }))
      : lineScaleInfo.ticks.map((t) => ({ y: lineScaleInfo.scale(t), leftVal: barScaleInfo.invert(lineScaleInfo.scale(t)), rightVal: t, isZero: t === 0 })),
  );

  const hoveredItems = $derived.by(() => {
    if (!showTooltip || hoveredIndex === null) return [];
    const idx = hoveredIndex;
    return [
      ...visibleBars.map((s) => ({
        name: s.displayLabel,
        dataKey: s.name,
        value: formatLeft(s.data[idx] ?? 0),
        color: s.color,
      })),
      ...visibleLines.map((s) => ({
        name: s.displayLabel,
        dataKey: s.name,
        value: formatRight(s.data[idx] ?? 0),
        color: s.color,
      })),
    ];
  });

  const legendItems = $derived([
    ...slicedBars.map((s) => ({ dataKey: s.name, value: s.displayLabel, color: s.color })),
    ...slicedLines.map((s) => ({ dataKey: s.name, value: s.displayLabel, color: s.color })),
  ]);

  const exportColumns = $derived([
    msg.category,
    ...visibleBars.map((s) => s.displayLabel),
    ...visibleLines.map((s) => s.displayLabel),
  ]);
  const exportRows = $derived(
    labels.map((lbl, idx) => [
      lbl,
      ...visibleBars.map((s) => s.data[idx] ?? 0),
      ...visibleLines.map((s) => s.data[idx] ?? 0),
    ]),
  );

  $effect(() => {
    if (!useCanvas || !canvasEl || tableOpen || loading || error || rawLabels.length === 0) return;
    const ctx = configureDprCanvas(canvasEl, renderWidth, height);
    if (!ctx) return;
    const baseZeroY = barScaleInfo.zero;
    const rects: CanvasRectSpec[] = [];
    for (let i = 0; i < labels.length; i += 1) {
      const sLeft = slotLeft(i);
      for (let sIdx = 0; sIdx < visibleBars.length; sIdx += 1) {
        const s = visibleBars[sIdx];
        if (!s) continue;
        const yVal = barY(s.data[i] ?? 0);
        rects.push({ x: sLeft + (stepX - barGroupW) / 2 + sIdx * barSlotW, y: Math.min(yVal, baseZeroY), width: Math.max(4, barSlotW - 2), height: Math.max(1, Math.abs(baseZeroY - yVal)), color: s.color });
      }
    }
    drawCanvasRects(ctx, canvasEl, rects);
    for (const s of visibleLines) {
      const pts = labels.map((_, i) => ({ x: centerX(i), y: lineY(s.data[i] ?? 0) }));
      renderCanvasPolyline(canvasEl, pts, s.color);
    }
  });
</script>

<div
  bind:this={containerEl}
  class="relative w-full space-y-2 {className}"
  data-svadmin-component="DualAxesChart"
  data-rtl={isRtl ? 'true' : undefined}
  {dir}
>
  {#if loading || error || rawLabels.length === 0}
    <ChartStatusState {loading} {error} empty={rawLabels.length === 0} {emptyText} {onretry} {locale} {height} />
  {:else}
    {#if showLegend || showExport || showDataTable}
      <div class="flex flex-wrap items-center justify-between gap-2">
        {#if showLegend}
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
    <div class="relative w-full {tableOpen ? 'hidden' : ''}">
      {#if useCanvas}
        <canvas bind:this={canvasEl} width={renderWidth} {height} class="pointer-events-none absolute inset-0 h-full w-full"></canvas>
      {/if}

    <svg
      bind:this={svgEl}
      viewBox={`0 0 ${renderWidth} ${height}`}
      class="h-auto w-full touch-pan-y"
      role="button"
      tabindex="0"
      aria-label="Dual axes chart"
      data-x-axis-type={xAxisType}
      onpointermove={handlePointerMove}
      onpointerdown={handlePointerDown}
      onpointerup={handlePointerUp}
      onwheel={handleWheel}
      onpointerleave={() => { hoveredIndex = null; brushStartIdx = null; brushEndIdx = null; }}
      onclick={() => { if (hoveredIndex !== null) emitSelect(hoveredIndex); }}
      onkeydown={handleKeydown}
    >
      {#if brush && brushStartIdx !== null && brushEndIdx !== null}
        {@const x1 = slotLeft(Math.min(brushStartIdx, brushEndIdx))}
        {@const x2 = slotLeft(Math.max(brushStartIdx, brushEndIdx))}
        {@const bx = Math.min(x1, x2)}
        {@const bxRight = Math.max(x1, x2) + stepX}
        <rect x={bx} y={pad.top} width={Math.max(4, bxRight - bx)} height={ih} fill="var(--primary)" opacity="0.14" stroke="var(--primary)" stroke-width="1" />
      {/if}

      {#if leftAxisTitle}
        <text
          x={isRtl ? renderWidth - pad.right : pad.left}
          y={12}
          text-anchor={isRtl ? 'end' : 'start'}
          fill="var(--chart-1)"
          font-size="10"
          font-weight="600"
        >
          {leftAxisTitle}
        </text>
      {/if}
      {#if rightAxisTitle}
        <text
          x={isRtl ? pad.left : renderWidth - pad.right}
          y={12}
          text-anchor={isRtl ? 'start' : 'end'}
          fill="var(--chart-2)"
          font-size="10"
          font-weight="600"
        >
          {rightAxisTitle}
        </text>
      {/if}

      {#each gridTicks as tick, tIdx (tIdx)}
        <line x1={pad.left} y1={tick.y} x2={renderWidth - pad.right} y2={tick.y} stroke="var(--border)" stroke-width={tick.isZero ? '1.25' : '1'} stroke-dasharray={tick.isZero ? 'none' : '4 4'} opacity={tick.isZero ? '0.85' : '0.5'} />
        {#if visibleBars.length > 0 || visibleLines.length === 0}
          <text
            x={isRtl ? renderWidth - pad.right + 6 : pad.left - 6}
            y={tick.y + 3}
            text-anchor={isRtl ? 'start' : 'end'}
            fill="var(--muted-foreground)"
            font-size="9"
            class="tabular-nums"
          >
            {formatLeft(Math.round(tick.leftVal * 100) / 100)}
          </text>
        {/if}
        {#if visibleLines.length > 0}
          <text
            x={isRtl ? pad.left - 6 : renderWidth - pad.right + 6}
            y={tick.y + 3}
            text-anchor={isRtl ? 'end' : 'start'}
            fill="var(--muted-foreground)"
            font-size="9"
            class="tabular-nums"
          >
            {formatRight(Math.round(tick.rightVal * 100) / 100)}
          </text>
        {/if}
      {/each}

      {#if hoveredIndex !== null && hoveredIndex < labels.length}
        <line x1={centerX(hoveredIndex)} y1={pad.top} x2={centerX(hoveredIndex)} y2={pad.top + ih} stroke="var(--muted-foreground)" stroke-width="1" stroke-dasharray="2 2" opacity="0.7" />
      {/if}

      {#each labels as catLabel, i (`${catLabel}-${i}`)}
        {@const baseZeroY = barScaleInfo.zero}
        {@const sLeft = slotLeft(i)}
        {#if !useCanvas}
        {#each visibleBars as s, sIdx (s.name + '-' + sIdx)}
          {@const val = s.data[i] ?? 0}
          {@const yVal = barY(val)}
          {@const bx = sLeft + (stepX - barGroupW) / 2 + sIdx * barSlotW}
          <rect
            role="presentation"
            x={bx}
            y={Math.min(yVal, baseZeroY)}
            width={Math.max(4, barSlotW - 2)}
            height={Math.max(1, Math.abs(baseZeroY - yVal))}
            rx="3"
            fill={s.color}
            opacity={hoveredIndex === i ? '1' : '0.82'}
            class="cursor-pointer"
            onmouseenter={() => (hoveredIndex = i)}
            onclick={(e) => { e.stopPropagation(); emitSelect(i); }}
          >
            <title>{catLabel} · {s.displayLabel}: {formatLeft(val)}</title>
          </rect>
        {/each}
        {/if}
        {#if labels.length <= 16 || i % Math.ceil(labels.length / 8) === 0}
          <text
            x={centerX(i)}
            y={rotationDeg !== 0 ? height - 16 : height - 8}
            text-anchor={rotationDeg < 0 ? 'end' : rotationDeg > 0 ? 'start' : 'middle'}
            transform={rotationDeg !== 0 ? `rotate(${rotationDeg} ${centerX(i)} ${height - 16})` : undefined}
            fill="var(--muted-foreground)"
            font-size="10"
          >
            {catLabel}
          </text>
        {/if}
      {/each}

      {#if !useCanvas}
      {#each visibleLines as s, sIdx (s.name + '-' + sIdx)}
        {@const pts = labels.map((_, i) => ({ x: centerX(i), y: lineY(s.data[i] ?? 0), v: s.data[i] ?? 0 }))}
        {@const pointsStr = pts.map((p) => `${p.x},${p.y}`).join(' ')}
        {#if pointsStr}
          <polyline points={pointsStr} fill="none" stroke={s.color} stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round" pointer-events="none" />
        {/if}
        {#each pts as pt, i (i)}
          <circle
            role="presentation"
            cx={pt.x}
            cy={pt.y}
            r={hoveredIndex === i ? '4.5' : '3'}
            fill={s.color}
            stroke="var(--background)"
            stroke-width="1.2"
          />
        {/each}
      {/each}
      {/if}
    </svg>
    </div>

    {#if showTooltip && hoveredIndex !== null && hoveredItems.length > 0}
      <ChartInteractiveOverlay
        visible
        x={centerX(hoveredIndex)}
        y={pointerY}
        containerWidth={renderWidth}
        containerHeight={height}
        rtl={isRtl}
        {config}
        title={labels[hoveredIndex] ?? ''}
        items={hoveredItems}
        {locale}
        {dir}
        {showZoomControls}
        totalCount={rawLabels.length}
        {zoomRange}
        onZoomChange={(next) => { setZoomRange(next); }}
      />
    {:else if showZoomControls && rawLabels.length > 2}
      <ChartInteractiveOverlay
        visible={false}
        {showZoomControls}
        totalCount={rawLabels.length}
        {zoomRange}
        {locale}
        {dir}
        rtl={isRtl}
        onZoomChange={(next) => { setZoomRange(next); }}
      />
    {/if}
    {#if showSlider && rawLabels.length > 2}
      <ChartDataZoomSlider
        totalCount={rawLabels.length}
        range={zoomRange}
        labels={rawLabels}
        previewValues={buildZoomPreviewValues([...rawBars, ...rawLines])}
        {locale}
        onChange={(next) => { setZoomRange(next); }}
      />
    {/if}
    {#if !tableOpen}<ChartDataTable columns={exportColumns} rows={exportRows} {locale} />{/if}
  {/if}
</div>
