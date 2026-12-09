<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { observeChartWidth, smoothLinePath, type MarkAreaSpec, type MarkLineSpec } from './chart-utils.js';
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

  export interface ComboSeriesItem {
    name: string;
    type: 'bar' | 'line' | 'area';
    data: number[];
    yAxis?: 'left' | 'right';
    color?: string;
    smooth?: boolean;
  }

  export interface ComboSelectPayload {
    category: string;
    index: number;
    values: Array<{ name: string; type: string; value: number }>;
  }

  interface Props {
    categories?: string[];
    series?: ComboSeriesItem[];
    config?: ChartConfig;
    height?: number;
    stacked?: boolean;
    leftAxisTitle?: string;
    rightAxisTitle?: string;
    leftFormat?: (value: number) => string;
    rightFormat?: (value: number) => string;
    markLine?: MarkLineSpec[];
    markArea?: MarkAreaSpec[];
    showLegend?: boolean;
    showTooltip?: boolean;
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
    locale?: string;
    dir?: ChartDir;
    onSelect?: (payload: ComboSelectPayload) => void;
    class?: string;
  }

  let {
    categories = [],
    series = [],
    config: configProp,
    height = 240,
    stacked = false,
    leftAxisTitle,
    rightAxisTitle,
    leftFormat,
    rightFormat,
    markLine = [],
    markArea = [],
    showLegend = true,
    showTooltip = true,
    showZoomControls = false,
    slider,
    brush = false,
    brushRange: brushRangeProp,
    onBrushChange,
    showExport = false,
    showDataTable = false,
    exportFilename = 'combo-chart',
    loading = false,
    error = null,
    emptyText,
    onretry,
    xAxisType = 'category',
    yScaleType = 'linear',
    includeZero = true,
    yDomain: yDomainProp,
    labelRotation,
    locale,
    dir,
    onSelect,
    class: className = '',
  }: Props = $props();

  const readContextConfig = getChartConfigResolver();
  const config = $derived(configProp ?? readContextConfig());
  const msg = $derived(chartMessages(locale));
  const brushCtx = getChartBrushContext();
  const fmtLeft = $derived(leftFormat ?? ((v: number) => formatChartNumberLocale(v, locale)));
  const fmtRight = $derived(rightFormat ?? ((v: number) => formatChartNumberLocale(v, locale)));

  let containerEl = $state<HTMLElement | null>(null);
  let svgEl = $state<SVGSVGElement | null>(null);
  let canvasEl = $state<HTMLCanvasElement | null>(null);
  let tableOpen = $state(false);
  let measuredWidth = $state(480);
  let isRtl = $state(false);
  let hiddenSeries = $state<Set<string>>(new Set());
  let hoveredIndex = $state<number | null>(null);
  let pointerY = $state(16);
  let brushStartIdx = $state<number | null>(null);
  let brushEndIdx = $state<number | null>(null);
  let didBrush = $state(false);

  const showSlider = $derived(slider ?? categories.length > 10);
  const useCanvas = $derived(shouldUseCanvasFastPath(categories.length, CANVAS_FAST_PATH_THRESHOLD));

  $effect(() => {
    const register = brushCtx?.registerInnerSlider;
    if (!showSlider || categories.length <= 2 || !register) return;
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
        userZoomRange = categories.length > 0
          ? clampBrushRange(brushRangeProp, categories.length)
          : [brushRangeProp[0], brushRangeProp[1]];
      }
    }
  });

  $effect(() => {
    const key = formatBrushRangeKey(ctxBrushRange);
    if (key !== syncedCtxKey) {
      syncedCtxKey = key;
      userZoomRange = ctxBrushRange
        ? (categories.length > 0 ? clampBrushRange(ctxBrushRange, categories.length) : [ctxBrushRange[0], ctxBrushRange[1]])
        : null;
    }
  });

  const zoomRange = $derived<[number, number]>(
    brushRangeProp ?? userZoomRange ?? ctxBrushRange ?? [0, Math.max(0, categories.length - 1)],
  );

  function setZoomRange(next: [number, number] | null): void {
    const normalized = next && categories.length > 0 ? clampBrushRange(next, categories.length) : next;
    userZoomRange = normalized;
    onBrushChange?.(normalized);
    brushCtx?.onBrushChange?.(normalized);
  }

  onMount(() => {
    if (!containerEl) return;
    const stopWidth = observeChartWidth(containerEl, (w) => {
      measuredWidth = Math.max(260, w);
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
    if (categories.length === 0) return { lo: 0, hi: -1 };
    const [lo, hi] = clampBrushRange(zoomRange, categories.length);
    return { lo, hi };
  });

  const labels = $derived(
    slicedRange.hi >= slicedRange.lo ? categories.slice(slicedRange.lo, slicedRange.hi + 1) : [],
  );
  const resolvedSeries = $derived(
    series.map((s, idx) => {
      const meta = resolveSeriesMeta(config, s.name, idx, s.color);
      const safeData = sanitizeFiniteSeries(s.data);
      return {
        ...s,
        displayLabel: meta.label,
        yAxis: s.yAxis ?? 'left',
        color: meta.color,
        data: slicedRange.hi >= slicedRange.lo ? safeData.slice(slicedRange.lo, slicedRange.hi + 1) : [],
      };
    }),
  );
  const visibleSeries = $derived(resolvedSeries.filter((s) => !hiddenSeries.has(s.name)));
  const barSeries = $derived(visibleSeries.filter((s) => s.type === 'bar'));
  const lineAreaSeries = $derived(visibleSeries.filter((s) => s.type !== 'bar'));
  const hasLeftAxis = $derived(visibleSeries.some((s) => s.yAxis === 'left'));
  const hasRightAxis = $derived(visibleSeries.some((s) => s.yAxis === 'right'));

  const padLeft = $derived(isRtl ? (hasRightAxis ? 48 : 20) : 48);
  const padRight = $derived(isRtl ? 48 : (hasRightAxis ? 48 : 20));
  const iw = $derived(Math.max(60, measuredWidth - padLeft - padRight));
  const rotationDeg = $derived(resolveLabelRotationAngle(labelRotation, labels.length, iw));
  const pad = $derived({
    top: 24,
    right: padRight,
    bottom: rotationDeg !== 0 ? 44 : 28,
    left: padLeft,
  });
  const ih = $derived(Math.max(60, height - pad.top - pad.bottom));

  function axisValues(axis: 'left' | 'right'): number[] {
    const items = visibleSeries.filter((s) => s.yAxis === axis);
    const barItems = items.filter((s) => s.type === 'bar');
    const nonBar = items.filter((s) => s.type !== 'bar');
    let vals = nonBar.flatMap((s) => s.data);
    if (stacked && barItems.length > 0) {
      const posTotals = labels.map((_, i) => barItems.reduce((sum, s) => sum + Math.max(0, s.data[i] ?? 0), 0));
      const negTotals = labels.map((_, i) => barItems.reduce((sum, s) => sum + Math.min(0, s.data[i] ?? 0), 0));
      vals = [...vals, ...posTotals, ...negTotals];
    } else {
      vals = [...vals, ...barItems.flatMap((s) => s.data)];
    }
    if (axis === 'left') {
      const markVals = markLine.filter((m) => m.axis !== 'x').map((m) => Number(m.value)).filter(Number.isFinite);
      const areaVals = markArea.filter((m) => m.axis !== 'x').flatMap((m) => [Number(m.start), Number(m.end)]).filter(Number.isFinite);
      vals = [...vals, ...markVals, ...areaVals];
    }
    return vals;
  }

  const leftScaleInfo = $derived(
    createValueAxisScale(axisValues('left'), [pad.top + ih, pad.top], {
      scaleType: yScaleType,
      includeZero,
      min: yDomainProp?.[0],
      max: yDomainProp?.[1],
      tickCount: 5,
    }),
  );
  const rightScaleInfo = $derived(
    hasRightAxis
      ? createValueAxisScale(axisValues('right'), [pad.top + ih, pad.top], {
          scaleType: yScaleType,
          includeZero,
          tickCount: 5,
        })
      : leftScaleInfo,
  );

  function yFor(val: number, axis: 'left' | 'right'): number {
    return (axis === 'right' ? rightScaleInfo : leftScaleInfo).scale(val);
  }

  const stepX = $derived(labels.length ? iw / labels.length : iw);
  const barCount = $derived(stacked ? 1 : Math.max(1, barSeries.length));
  const barSlotW = $derived(Math.max(6, (stepX * 0.65) / barCount));
  const barGroupW = $derived(barSlotW * barCount);

  function slotLeft(i: number): number {
    if (labels.length === 0) return pad.left;
    return isRtl ? pad.left + (labels.length - 1 - i) * stepX : pad.left + i * stepX;
  }

  function centerX(i: number): number {
    if (labels.length <= 1) return mapCartesianX(0.5, pad.left, iw, isRtl);
    return slotLeft(i) + stepX / 2;
  }

  function resolveXCoord(spec: number | string): number {
    if (typeof spec === 'number') return centerX(Math.max(0, Math.min(labels.length - 1, spec)));
    const idx = labels.indexOf(spec);
    return centerX(idx >= 0 ? idx : 0);
  }

  function stackedBarBounds(catIdx: number, sIdx: number): { start: number; end: number } {
    const s = barSeries[sIdx];
    const val = s?.data[catIdx] ?? 0;
    const axis = s?.yAxis ?? 'left';
    let offset = 0;
    for (let k = 0; k < sIdx; k += 1) {
      const prevSeries = barSeries[k];
      if (!prevSeries || prevSeries.yAxis !== axis) continue;
      const prev = prevSeries.data[catIdx] ?? 0;
      if (val >= 0 && prev >= 0) offset += prev;
      else if (val < 0 && prev < 0) offset += prev;
    }
    return { start: offset, end: offset + val };
  }

  function toggleSeries(name: string): void {
    const next = new Set(hiddenSeries);
    if (next.has(name)) next.delete(name); else next.add(name);
    hiddenSeries = next;
  }

  function pointerToIndex(clientX: number): number | null {
    if (!svgEl || labels.length === 0) return null;
    const rect = svgEl.getBoundingClientRect();
    const svgX = rect.width > 0 ? ((clientX - rect.left) / rect.width) * measuredWidth : pad.left;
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
    if (!(showSlider || showZoomControls || brush) || categories.length <= 2) return;
    const next = computeWheelZoomRange(zoomRange, categories.length, event.deltaY);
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
      category: labels[idx] ?? '',
      index: slicedRange.lo + idx,
      values: visibleSeries.map((s) => ({ name: s.name, type: s.type, value: s.data[idx] ?? 0 })),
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
    hasLeftAxis || !hasRightAxis
      ? leftScaleInfo.ticks.map((t) => ({ y: leftScaleInfo.scale(t), leftVal: t, rightVal: rightScaleInfo.invert(leftScaleInfo.scale(t)), isZero: t === 0 }))
      : rightScaleInfo.ticks.map((t) => ({ y: rightScaleInfo.scale(t), leftVal: leftScaleInfo.invert(rightScaleInfo.scale(t)), rightVal: t, isZero: t === 0 })),
  );

  const hoveredItems = $derived.by(() => {
    if (!showTooltip || hoveredIndex === null) return [];
    const idx = hoveredIndex;
    return visibleSeries.map((s) => ({
      name: s.displayLabel,
      dataKey: s.name,
      value: s.yAxis === 'right' ? fmtRight(s.data[idx] ?? 0) : fmtLeft(s.data[idx] ?? 0),
      color: s.color,
    }));
  });

  const legendItems = $derived(
    resolvedSeries.map((s) => ({ dataKey: s.name, value: s.displayLabel, color: s.color })),
  );

  const exportColumns = $derived([msg.category, ...visibleSeries.map((s) => s.displayLabel)]);
  const exportRows = $derived(
    labels.map((lbl, idx) => [lbl, ...visibleSeries.map((s) => s.data[idx] ?? 0)]),
  );

  $effect(() => {
    if (!useCanvas || !canvasEl || tableOpen || loading || error || categories.length === 0) return;
    const ctx = configureDprCanvas(canvasEl, measuredWidth, height);
    if (!ctx) return;
    const rects: CanvasRectSpec[] = [];
    for (let i = 0; i < labels.length; i += 1) {
      const sLeft = slotLeft(i);
      if (stacked) {
        for (let sIdx = 0; sIdx < barSeries.length; sIdx += 1) {
          const s = barSeries[sIdx];
          if (!s) continue;
          const b = stackedBarBounds(i, sIdx);
          const yTop = yFor(b.end, s.yAxis);
          const yBot = yFor(b.start, s.yAxis);
          rects.push({ x: sLeft + (stepX - barSlotW) / 2, y: Math.min(yTop, yBot), width: Math.max(4, barSlotW - 2), height: Math.max(1, Math.abs(yBot - yTop)), color: s.color });
        }
      } else {
        for (let sIdx = 0; sIdx < barSeries.length; sIdx += 1) {
          const s = barSeries[sIdx];
          if (!s) continue;
          const baseZero = (s.yAxis === 'right' ? rightScaleInfo : leftScaleInfo).zero;
          const yTop = yFor(s.data[i] ?? 0, s.yAxis);
          rects.push({ x: sLeft + (stepX - barGroupW) / 2 + sIdx * barSlotW, y: Math.min(yTop, baseZero), width: Math.max(4, barSlotW - 2), height: Math.max(1, Math.abs(baseZero - yTop)), color: s.color });
        }
      }
    }
    drawCanvasRects(ctx, canvasEl, rects);
    for (const s of lineAreaSeries) {
      const pts = labels.map((_, i) => ({ x: centerX(i), y: yFor(s.data[i] ?? 0, s.yAxis) }));
      const areaZero = (s.yAxis === 'right' ? rightScaleInfo : leftScaleInfo).zero;
      renderCanvasPolyline(canvasEl, pts, s.color, s.type === 'area' ? s.color : undefined, s.type === 'area' ? areaZero : undefined);
    }
  });
</script>

<div
  bind:this={containerEl}
  class="relative w-full space-y-2 {className}"
  data-svadmin-component="ComboChart"
  data-rtl={isRtl ? 'true' : undefined}
  {dir}
>
  {#if loading || error || categories.length === 0 || series.length === 0}
    <ChartStatusState
      {loading}
      {error}
      empty={categories.length === 0 || series.length === 0}
      {emptyText}
      {onretry}
      {locale}
      {height}
    />
  {:else}
    {#if (showLegend && resolvedSeries.length > 0) || showExport || showDataTable}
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
        <canvas bind:this={canvasEl} width={measuredWidth} {height} class="pointer-events-none absolute inset-0 h-full w-full"></canvas>
      {/if}

    <svg
      bind:this={svgEl}
      viewBox={`0 0 ${measuredWidth} ${height}`}
      class="h-auto w-full touch-pan-y"
      role="button"
      tabindex="0"
      aria-label="Combo chart"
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
          x={isRtl ? measuredWidth - pad.right : pad.left}
          y={12}
          text-anchor={isRtl ? 'end' : 'start'}
          fill="var(--muted-foreground)"
          font-size="10"
          font-weight="600"
        >
          {leftAxisTitle}
        </text>
      {/if}
      {#if hasRightAxis && rightAxisTitle}
        <text
          x={isRtl ? pad.left : measuredWidth - pad.right}
          y={12}
          text-anchor={isRtl ? 'start' : 'end'}
          fill="var(--muted-foreground)"
          font-size="10"
          font-weight="600"
        >
          {rightAxisTitle}
        </text>
      {/if}

      {#each markArea as area (String(area.start) + String(area.end) + (area.axis ?? 'y'))}
        {#if area.axis === 'x'}
          {@const x1 = resolveXCoord(area.start)}
          {@const x2 = resolveXCoord(area.end)}
          <rect x={Math.min(x1, x2)} y={pad.top} width={Math.max(2, Math.abs(x2 - x1))} height={ih} fill={area.color ?? 'var(--primary)'} opacity="0.08" />
        {:else}
          {@const y1 = yFor(Number(area.start), 'left')}
          {@const y2 = yFor(Number(area.end), 'left')}
          <rect x={pad.left} y={Math.min(y1, y2)} width={iw} height={Math.max(2, Math.abs(y2 - y1))} fill={area.color ?? 'var(--warning)'} opacity="0.1" />
        {/if}
      {/each}

      {#each gridTicks as tick, tIdx (tIdx)}
        <line x1={pad.left} y1={tick.y} x2={measuredWidth - pad.right} y2={tick.y} stroke="var(--border)" stroke-width={tick.isZero ? '1.25' : '1'} stroke-dasharray={tick.isZero ? 'none' : '4 4'} opacity={tick.isZero ? '0.85' : '0.5'} />
        {#if hasLeftAxis || !hasRightAxis}
          <text
            x={isRtl ? measuredWidth - pad.right + 6 : pad.left - 6}
            y={tick.y + 3}
            text-anchor={isRtl ? 'start' : 'end'}
            fill="var(--muted-foreground)"
            font-size="9"
            class="tabular-nums"
          >
            {fmtLeft(Math.round(tick.leftVal * 100) / 100)}
          </text>
        {/if}
        {#if hasRightAxis}
          <text
            x={isRtl ? pad.left - 6 : measuredWidth - pad.right + 6}
            y={tick.y + 3}
            text-anchor={isRtl ? 'end' : 'start'}
            fill="var(--muted-foreground)"
            font-size="9"
            class="tabular-nums"
          >
            {fmtRight(Math.round(tick.rightVal * 100) / 100)}
          </text>
        {/if}
      {/each}

      {#each markLine as line (String(line.value) + (line.label ?? '') + (line.axis ?? 'y'))}
        {#if line.axis === 'x'}
          {@const lx = resolveXCoord(line.value)}
          <line x1={lx} y1={pad.top} x2={lx} y2={pad.top + ih} stroke={line.color ?? 'var(--warning)'} stroke-dasharray="4 4" stroke-width="1.5" />
          {#if line.label}
            <text x={isRtl ? lx - 4 : lx + 4} y={pad.top + 10} text-anchor={isRtl ? 'end' : 'start'} fill={line.color ?? 'var(--warning)'} font-size="10">{line.label}</text>
          {/if}
        {:else}
          {@const ly = yFor(Number(line.value), 'left')}
          <line x1={pad.left} y1={ly} x2={measuredWidth - pad.right} y2={ly} stroke={line.color ?? 'var(--warning)'} stroke-dasharray="4 4" stroke-width="1.5" />
          {#if line.label}
            <text
              x={isRtl ? pad.left + 4 : measuredWidth - pad.right - 4}
              y={ly - 4}
              text-anchor={isRtl ? 'start' : 'end'}
              fill={line.color ?? 'var(--warning)'}
              font-size="10"
            >
              {line.label}
            </text>
          {/if}
        {/if}
      {/each}

      {#if hoveredIndex !== null && hoveredIndex < labels.length}
        <line x1={centerX(hoveredIndex)} y1={pad.top} x2={centerX(hoveredIndex)} y2={pad.top + ih} stroke="var(--muted-foreground)" stroke-width="1" stroke-dasharray="2 2" opacity="0.7" />
      {/if}

      {#each labels as catLabel, i (`${catLabel}-${i}`)}
        {@const sLeft = slotLeft(i)}
        {#if !useCanvas}
        {#if stacked}
          {#each barSeries as s, sIdx (s.name + '-' + sIdx)}
            {@const bounds = stackedBarBounds(i, sIdx)}
            {@const yTop = yFor(bounds.end, s.yAxis)}
            {@const yBot = yFor(bounds.start, s.yAxis)}
            {@const bx = sLeft + (stepX - barSlotW) / 2}
            <rect
              role="presentation"
              x={bx}
              y={Math.min(yTop, yBot)}
              width={Math.max(4, barSlotW - 2)}
              height={Math.max(1, Math.abs(yBot - yTop))}
              rx="2"
              fill={s.color}
              opacity={hoveredIndex === i ? '1' : '0.84'}
            />
          {/each}
        {:else}
          {#each barSeries as s, sIdx (s.name + '-' + sIdx)}
            {@const val = s.data[i] ?? 0}
            {@const baseZero = (s.yAxis === 'right' ? rightScaleInfo : leftScaleInfo).zero}
            {@const yTop = yFor(val, s.yAxis)}
            {@const bx = sLeft + (stepX - barGroupW) / 2 + sIdx * barSlotW}
            <rect
              role="presentation"
              x={bx}
              y={Math.min(yTop, baseZero)}
              width={Math.max(4, barSlotW - 2)}
              height={Math.max(1, Math.abs(baseZero - yTop))}
              rx="3"
              fill={s.color}
              opacity={hoveredIndex === i ? '1' : '0.84'}
            />
          {/each}
        {/if}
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
      {#each lineAreaSeries as s, sIdx (s.name + '-' + sIdx)}
        {@const pts = labels.map((_, i) => ({ x: centerX(i), y: yFor(s.data[i] ?? 0, s.yAxis) }))}
        {@const pathD = s.smooth ? smoothLinePath(pts) : pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ')}
        {#if s.type === 'area' && pts.length > 1}
          {@const last = pts[pts.length - 1]}
          {@const first = pts[0]}
          {@const areaZero = (s.yAxis === 'right' ? rightScaleInfo : leftScaleInfo).zero}
          {#if last && first}
            <path d={`${pathD} L ${last.x.toFixed(1)} ${areaZero} L ${first.x.toFixed(1)} ${areaZero} Z`} fill={s.color} opacity="0.14" />
          {/if}
        {/if}
        {#if pts.length > 1}
          <path d={pathD} fill="none" stroke={s.color} stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
        {/if}
        {#each pts as pt, i (i)}
          <circle cx={pt.x} cy={pt.y} r={hoveredIndex === i ? '4.5' : '3'} fill={s.color} stroke="var(--background)" stroke-width="1.2" />
        {/each}
      {/each}
      {/if}
    </svg>
    </div>

    <ChartInteractiveOverlay
      visible={Boolean(hoveredIndex !== null && hoveredItems.length > 0)}
      x={hoveredIndex !== null ? centerX(hoveredIndex) : 0}
      y={pointerY}
      containerWidth={measuredWidth}
      containerHeight={height}
      rtl={isRtl}
      {config}
      title={hoveredIndex !== null ? (labels[hoveredIndex] ?? '') : ''}
      items={hoveredItems}
      {locale}
      {dir}
      {showZoomControls}
      totalCount={categories.length}
      {zoomRange}
      onZoomChange={(next) => { setZoomRange(next); }}
    />
    {#if showSlider && categories.length > 2}
      <ChartDataZoomSlider
        totalCount={categories.length}
        range={zoomRange}
        labels={categories}
        previewValues={buildZoomPreviewValues(resolvedSeries)}
        {locale}
        onChange={(next) => { setZoomRange(next); }}
      />
    {/if}
    {#if !tableOpen}<ChartDataTable columns={exportColumns} rows={exportRows} {locale} />{/if}
  {/if}
</div>
