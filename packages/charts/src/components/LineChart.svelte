<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import {
    observeChartWidth,
    type MarkAreaSpec,
    type MarkLineSpec,
    type MarkPointSpec,
  } from './chart-utils.js';
  import { chartMessages, formatChartNumberLocale } from './chart-i18n.js';
  import {
    CANVAS_FAST_PATH_THRESHOLD,
    configureDprCanvas,
    getDevicePixelRatio,
    lttbDecimateMultiSeries,
    renderCanvasPolyline,
    shouldUseCanvasFastPath,
  } from './chart-decimation.js';
  import { getChartBrushContext, getChartConfigResolver, type ChartConfig } from './chart-config.js';
  import { createCartesianXAxis, createValueAxisScale, type XAxisType, type YScaleType } from './chart-scales.js';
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
  import { buildGappedLinePath, getChartSyncGroup } from './chart-sync.svelte.js';
  import ChartInteractiveOverlay from './ChartInteractiveOverlay.svelte';
  import ChartLegendContent from './ChartLegendContent.svelte';
  import ChartStatusState from './ChartStatusState.svelte';
  import ChartExportToolbar from './ChartExportToolbar.svelte';
  import ChartDataZoomSlider from './ChartDataZoomSlider.svelte';
  import ChartDataTable from './ChartDataTable.svelte';

  interface DataPoint {
    label: string;
    value: number | null;
  }

  export interface LineSeriesItem {
    name: string;
    data: Array<number | null>;
    color?: string;
  }

  export interface LineSelectPayload {
    label: string;
    index: number;
    values: Array<{ series: string; value: number }>;
  }

  interface Props {
    data?: DataPoint[] | undefined;
    categories?: string[] | undefined;
    series?: LineSeriesItem[] | undefined;
    config?: ChartConfig | undefined;
    height?: number | undefined;
    color?: string | undefined;
    showDots?: boolean | undefined;
    fill?: boolean | undefined;
    smooth?: boolean | undefined;
    markLine?: MarkLineSpec[] | undefined;
    markArea?: MarkAreaSpec[] | undefined;
    markPoint?: MarkPointSpec[] | undefined;
    locale?: string | undefined;
    dir?: ChartDir | undefined;
    decimateThreshold?: number | undefined;
    showZoomControls?: boolean | undefined;
    slider?: boolean | undefined;
    brush?: boolean | undefined;
    brushRange?: [number, number] | null | undefined;
    onBrushChange?: ((range: [number, number] | null) => void) | undefined;
    syncId?: string | undefined;
    connectNulls?: boolean | undefined;
    yDomain?: readonly [number, number] | undefined;
    xAxisType?: XAxisType | undefined;
    yScaleType?: YScaleType | undefined;
    includeZero?: boolean | undefined;
    labelRotation?: LabelRotationOption | undefined;
    showLegend?: boolean | undefined;
    showTooltip?: boolean | undefined;
    showExport?: boolean | undefined;
    showDataTable?: boolean | undefined;
    exportFilename?: string | undefined;
    loading?: boolean | undefined;
    error?: string | boolean | Error | null | undefined;
    emptyText?: string | undefined;
    onretry?: (() => void) | undefined;
    onSelect?: ((payload: LineSelectPayload) => void) | undefined;
    class?: string | undefined;
  }

  let {
    data = [],
    categories = [],
    series,
    config: configProp,
    height = 200,
    color = 'var(--primary)',
    showDots = true,
    fill = true,
    smooth = false,
    markLine = [],
    markArea = [],
    markPoint = [],
    locale,
    dir,
    decimateThreshold = 500,
    showZoomControls = false,
    slider,
    brush = false,
    brushRange: brushRangeProp,
    onBrushChange,
    syncId,
    connectNulls = true,
    yDomain: yDomainProp,
    xAxisType = 'category',
    yScaleType = 'linear',
    includeZero = true,
    labelRotation,
    showLegend = true,
    showTooltip = true,
    showExport = false,
    showDataTable = false,
    exportFilename = 'line-chart',
    loading = false,
    error = null,
    emptyText,
    onretry,
    onSelect,
    class: className = '',
  }: Props = $props();

  const readContextConfig = getChartConfigResolver();
  const config = $derived(configProp ?? readContextConfig());
  const msg = $derived(chartMessages(locale));
  const brushCtx = getChartBrushContext();
  const chartInstanceId = $props.id();
  const syncGroup = $derived(getChartSyncGroup(syncId));
  let containerEl = $state<HTMLDivElement | null>(null);
  let canvasEl = $state<HTMLCanvasElement | null>(null);
  let svgEl = $state<SVGSVGElement | null>(null);
  let tableOpen = $state(false);
  let measuredWidth = $state(0);
  let isRtl = $state(false);
  let hiddenSeries = $state<Set<string>>(new Set());
  let localHoveredIndex = $state<number | null>(null);
  let pointerY = $state(16);
  let brushStartIdx = $state<number | null>(null);
  let brushEndIdx = $state<number | null>(null);
  let didBrush = $state(false);

  const rawLabels = $derived(categories.length > 0 ? categories : data.map((d) => d.label));
  const rawNullableSeries = $derived<Array<{ name: string; nullableData: Array<number | null>; color?: string }>>(
    series && series.length > 0
      ? series.map((s) => ({
          name: s.name,
          nullableData: s.data.map((v) => (typeof v === 'number' && Number.isFinite(v) ? v : null)),
          ...(s.color ? { color: s.color } : {}),
        }))
      : [{
          name: msg.value,
          nullableData: data.map((d) => (typeof d.value === 'number' && Number.isFinite(d.value) ? d.value : null)),
          color,
        }],
  );
  const rawSeries = $derived<Array<{ name: string; data: number[]; color?: string }>>(
    rawNullableSeries.map((s) => ({
      name: s.name,
      data: sanitizeFiniteSeries(s.nullableData.map((v) => v ?? 0)),
      ...(s.color ? { color: s.color } : {}),
    })),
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

  const syncedBrushRange = $derived.by<[number, number] | null>(() => {
    const remote = syncGroup?.current.brush;
    if (!remote || remote.sourceId === chartInstanceId) return null;
    if (remote.range === null) return null;
    return rawLabels.length > 0
      ? clampBrushRange([remote.range[0], remote.range[1]], rawLabels.length)
      : [remote.range[0], remote.range[1]];
  });

  const zoomRange = $derived<[number, number]>(
    brushRangeProp ?? userZoomRange ?? syncedBrushRange ?? ctxBrushRange ?? [0, Math.max(0, rawLabels.length - 1)],
  );

  function setZoomRange(next: [number, number] | null): void {
    const normalized = next && rawLabels.length > 0 ? clampBrushRange(next, rawLabels.length) : next;
    userZoomRange = normalized;
    onBrushChange?.(normalized);
    brushCtx?.onBrushChange?.(normalized);
    if (syncGroup) {
      if (normalized) {
        syncGroup.publishBrush({
          sourceId: chartInstanceId,
          range: normalized,
          startLabel: rawLabels[normalized[0]] ?? null,
          endLabel: rawLabels[normalized[1]] ?? null,
        });
      } else {
        syncGroup.resetBrush(chartInstanceId);
      }
    }
  }

  onMount(() => {
    if (!containerEl) return;
    const stopWidth = observeChartWidth(containerEl, (w) => {
      measuredWidth = w;
    });
    const stopRtl = observeChartRtl(containerEl, () => dir, (nextRtl) => {
      isRtl = nextRtl;
    });
    return () => {
      stopWidth();
      stopRtl();
    };
  });

  const baseWindow = $derived.by(() => {
    if (rawLabels.length === 0) return { lo: 0, hi: -1, indices: [] as number[] };
    const [lo, hi] = clampBrushRange(zoomRange, rawLabels.length);
    return {
      lo,
      hi,
      indices: hi >= lo ? Array.from({ length: hi - lo + 1 }, (_, k) => lo + k) : ([] as number[]),
    };
  });

  const decimatedMulti = $derived.by(() =>
    lttbDecimateMultiSeries(
      baseWindow.indices,
      rawSeries.map((s) => s.data),
      decimateThreshold,
    ),
  );

  const slicedIndices = $derived(decimatedMulti.sharedIndices);
  const labels = $derived(slicedIndices.map((idx) => rawLabels[idx] ?? String(idx)));
  const hoveredIndex = $derived.by<number | null>(() => {
    if (localHoveredIndex !== null) return localHoveredIndex;
    const remote = syncGroup?.current.hover;
    if (!remote || remote.sourceId === chartInstanceId) return null;
    if (remote.activeLabel) {
      const byLabel = labels.indexOf(remote.activeLabel);
      if (byLabel >= 0) return byLabel;
    }
    return remote.activeIndex >= 0 && remote.activeIndex < labels.length ? remote.activeIndex : null;
  });

  const resolvedSeries = $derived(
    rawSeries.map((s, sIdx) => {
      const meta = resolveSeriesMeta(config, s.name, sIdx, s.color);
      const nullableSource = rawNullableSeries[sIdx]?.nullableData ?? [];
      return {
        ...s,
        displayLabel: meta.label,
        resolvedColor: meta.color,
        data: slicedIndices.map((idx) => s.data[idx] ?? 0),
        nullableSlice: slicedIndices.map((idx) => nullableSource[idx] ?? null),
        decimatedIndices: decimatedMulti.perSeriesIndices[sIdx] ?? slicedIndices,
      };
    }),
  );
  const useCanvas = $derived(shouldUseCanvasFastPath(rawLabels.length, CANVAS_FAST_PATH_THRESHOLD));
  const visibleSeries = $derived(resolvedSeries.filter((s) => !hiddenSeries.has(s.name)));

  const padTop = 20;
  const chartWidth = $derived(Math.max(measuredWidth, Math.min(labels.length * 60, 960), 300));
  const padLeft = $derived(isRtl ? 20 : 48);
  const padRight = $derived(isRtl ? 48 : 20);
  const plotWidth = $derived(Math.max(60, chartWidth - padLeft - padRight));
  const rotationDeg = $derived(resolveLabelRotationAngle(labelRotation, labels.length, plotWidth));
  const padBottom = $derived(rotationDeg !== 0 ? 44 : 30);
  const chartHeight = $derived(Math.max(60, height - padTop - padBottom));

  const xAxisInfo = $derived(
    createCartesianXAxis(labels, [padLeft, padLeft + plotWidth], {
      type: xAxisType,
      rtl: isRtl,
      locale,
      mode: 'point',
    }),
  );

  const yMarkValues = $derived([
    ...markLine.filter((m) => m.axis !== 'x').map((m) => Number(m.value)).filter(Number.isFinite),
    ...markArea.filter((m) => m.axis !== 'x').flatMap((m) => [Number(m.start), Number(m.end)]).filter(Number.isFinite),
  ]);
  const allValues = $derived([...visibleSeries.flatMap((s) => s.data), ...yMarkValues]);
  const yScaleInfo = $derived(
    createValueAxisScale(allValues, [padTop + chartHeight, padTop], {
      scaleType: yScaleType,
      includeZero,
      min: yDomainProp?.[0],
      max: yDomainProp?.[1],
      tickCount: 5,
    }),
  );
  const yZero = $derived(yScaleInfo.zero);
  const yTicks = $derived(yScaleInfo.ticks);

  function getX(i: number): number {
    return xAxisInfo.positionAt(i, labels[i] ?? '', labels.length);
  }
  function getXForRawIndex(rawIdx: number): number {
    const span = Math.max(1, baseWindow.hi - baseWindow.lo);
    if (baseWindow.hi <= baseWindow.lo) return padLeft + plotWidth / 2;
    return mapCartesianX((rawIdx - baseWindow.lo) / span, padLeft, plotWidth, isRtl);
  }
  function getY(value: number): number {
    return yScaleInfo.scale(value);
  }
  function resolveXCoord(spec: number | string): number {
    if (typeof spec === 'number') return getX(spec);
    const idx = labels.indexOf(spec);
    if (idx >= 0) return getX(idx);
    const rawIdx = rawLabels.indexOf(spec);
    return rawIdx >= 0 ? getXForRawIndex(rawIdx) : getX(0);
  }
  function toggleSeries(name: string): void {
    const next = new Set(hiddenSeries);
    if (next.has(name)) next.delete(name); else next.add(name);
    hiddenSeries = next;
  }

  function pointerToIndex(clientX: number): number | null {
    if (!svgEl || labels.length === 0) return null;
    const rect = svgEl.getBoundingClientRect();
    const svgX = rect.width > 0 ? ((clientX - rect.left) / rect.width) * chartWidth : padLeft;
    if (labels.length === 1) return 0;
    const rawRatio = Math.max(0, Math.min(1, (svgX - padLeft) / plotWidth));
    const ratio = isRtl ? 1 - rawRatio : rawRatio;
    return Math.round(ratio * (labels.length - 1));
  }

  function setLocalHover(idx: number | null): void {
    localHoveredIndex = idx;
    if (!syncGroup) return;
    if (idx === null) {
      syncGroup.clearHover(chartInstanceId);
    } else {
      syncGroup.publishHover({
        sourceId: chartInstanceId,
        activeIndex: idx,
        ...(labels[idx] !== undefined ? { activeLabel: labels[idx] } : {}),
      });
    }
  }

  function handlePointerMove(event: PointerEvent): void {
    if (svgEl) {
      const rect = svgEl.getBoundingClientRect();
      if (rect.height > 0) pointerY = ((event.clientY - rect.top) / rect.height) * height;
    }
    const idx = pointerToIndex(event.clientX);
    if (idx === null) return;
    setLocalHover(idx);
    if (brush && brushStartIdx !== null) {
      brushEndIdx = idx;
    }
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
        const startRaw = slicedIndices[lo] ?? 0;
        const endRaw = slicedIndices[hi] ?? rawLabels.length - 1;
        setZoomRange([startRaw, endRaw]);
      }
    }
    brushStartIdx = null;
    brushEndIdx = null;
  }

  function triggerSelect(idx: number): void {
    if (didBrush) {
      didBrush = false;
      return;
    }
    if (!onSelect || idx < 0 || idx >= labels.length) return;
    const origIdx = slicedIndices[idx] ?? idx;
    onSelect({
      label: labels[idx] ?? '',
      index: origIdx,
      values: visibleSeries.map((s) => ({ series: s.name, value: s.data[idx] ?? 0 })),
    });
  }

  function handleKeydown(event: KeyboardEvent): void {
    if (labels.length === 0) return;
    const nextKey = isRtl ? 'ArrowLeft' : 'ArrowRight';
    const prevKey = isRtl ? 'ArrowRight' : 'ArrowLeft';
    if (event.key === 'Escape' && (userZoomRange !== null || syncedBrushRange !== null)) {
      event.preventDefault();
      setZoomRange(null);
      return;
    }
    if (event.key === nextKey) {
      event.preventDefault();
      setLocalHover(hoveredIndex === null ? 0 : Math.min(labels.length - 1, hoveredIndex + 1));
    } else if (event.key === prevKey) {
      event.preventDefault();
      setLocalHover(hoveredIndex === null ? labels.length - 1 : Math.max(0, hoveredIndex - 1));
    } else if (event.key === 'Home') {
      event.preventDefault();
      setLocalHover(0);
    } else if (event.key === 'End') {
      event.preventDefault();
      setLocalHover(labels.length - 1);
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      triggerSelect(hoveredIndex ?? 0);
    }
  }

  $effect(() => {
    if (!useCanvas || !canvasEl) return;
    const canvas = canvasEl;
    const dpr = getDevicePixelRatio();
    const ctx = configureDprCanvas(canvas, chartWidth, height, dpr);
    if (!ctx) return;
    visibleSeries.forEach((s) => {
      const rawRef = rawSeries.find((r) => r.name === s.name);
      const pts = s.decimatedIndices.map((rawIdx) => ({
        x: getXForRawIndex(rawIdx),
        y: getY(rawRef?.data[rawIdx] ?? 0),
      }));
      renderCanvasPolyline(canvas, pts, s.resolvedColor, fill ? s.resolvedColor : undefined, yZero, dpr);
    });
  });

  const hoveredItems = $derived.by(() => {
    if (!showTooltip || hoveredIndex === null) return [];
    const activeIndex = hoveredIndex;
    return visibleSeries.map((s) => {
      const rawNullVal = s.nullableSlice[activeIndex];
      return {
        name: s.displayLabel,
        dataKey: s.name,
        value: !connectNulls && rawNullVal === null ? '—' : (s.data[activeIndex] ?? 0),
        color: s.resolvedColor,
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
    labels.map((lbl, idx) => [lbl, ...visibleSeries.map((s) => s.data[idx] ?? 0)]),
  );
</script>

<div
  bind:this={containerEl}
  class="relative w-full space-y-2 {className}"
  data-svadmin-component="LineChart"
  data-smooth={smooth ? 'true' : undefined}
  data-sync-id={syncId || undefined}
  data-canvas-fast-path={useCanvas ? 'true' : undefined}
  data-rtl={isRtl ? 'true' : undefined}
  {dir}
>
  {#if loading || error || rawLabels.length === 0}
    <ChartStatusState {loading} {error} empty={rawLabels.length === 0} {emptyText} {onretry} {locale} {height} />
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
        {#if (showExport || showDataTable) && rawLabels.length > 0}
          <ChartExportToolbar container={containerEl} columns={exportColumns} rows={exportRows} filename={exportFilename} {locale} showExportButtons={showExport} showDataTableToggle={showDataTable} dataTableOpen={tableOpen} onToggleDataTable={(next) => { tableOpen = next; }} />
        {/if}
      </div>
    {/if}

    {#if tableOpen}
      <ChartDataTable columns={exportColumns} rows={exportRows} {locale} visible={true} />
    {/if}
    <div class="relative w-full overflow-x-auto {tableOpen ? 'hidden' : ''}">
      {#if useCanvas}
        <canvas bind:this={canvasEl} width={chartWidth} {height} class="pointer-events-none absolute inset-0 h-full w-full"></canvas>
      {/if}
      <svg
        bind:this={svgEl}
        viewBox="0 0 {chartWidth} {height}"
        class="w-full touch-pan-y"
        style="min-width: {Math.min(chartWidth, 300)}px;"
        role="button"
        tabindex="0"
        aria-label={rawSeries.map((s) => s.name).join(', ') || 'Line chart'}
        onpointermove={handlePointerMove}
        onpointerdown={handlePointerDown}
        onpointerup={handlePointerUp}
        ondblclick={() => { if (brush || syncGroup) setZoomRange(null); }}
        onwheel={handleWheel}
        onpointerleave={() => { setLocalHover(null); brushStartIdx = null; brushEndIdx = null; }}
        onclick={() => { if (hoveredIndex !== null) triggerSelect(hoveredIndex); }}
        onkeydown={handleKeydown}
      >
        {#if brush && brushStartIdx !== null && brushEndIdx !== null}
          {@const bx1 = getX(Math.min(brushStartIdx, brushEndIdx))}
          {@const bx2 = getX(Math.max(brushStartIdx, brushEndIdx))}
          <rect x={Math.min(bx1, bx2)} y={padTop} width={Math.max(2, Math.abs(bx2 - bx1))} height={chartHeight} fill="var(--primary)" opacity="0.14" stroke="var(--primary)" stroke-width="1" />
        {/if}
        {#each markArea as area (String(area.start) + String(area.end))}
          {#if area.axis === 'x'}
            {@const x1 = resolveXCoord(area.start)}
            {@const x2 = resolveXCoord(area.end)}
            <rect x={Math.min(x1, x2)} y={padTop} width={Math.max(2, Math.abs(x2 - x1))} height={chartHeight} fill={area.color ?? 'var(--primary)'} opacity="0.08" />
          {:else}
            {@const y1 = getY(Number(area.start))}
            {@const y2 = getY(Number(area.end))}
            <rect x={padLeft} y={Math.min(y1, y2)} width={plotWidth} height={Math.max(2, Math.abs(y2 - y1))} fill={area.color ?? 'var(--warning)'} opacity="0.1" />
          {/if}
        {/each}
        {#each yTicks as tickVal (tickVal)}
          {@const y = getY(tickVal)}
          <line x1={padLeft} y1={y} x2={chartWidth - padRight} y2={y} stroke="var(--border)" stroke-width={tickVal === 0 ? '1.25' : '1'} stroke-dasharray={tickVal === 0 ? 'none' : '4 4'} opacity={tickVal === 0 ? '0.85' : '0.5'} />
          <text
            x={isRtl ? chartWidth - padRight + 8 : padLeft - 8}
            y={y + 4}
            text-anchor={isRtl ? 'start' : 'end'}
            fill="var(--muted-foreground)"
            font-size="10"
            class="tabular-nums"
          >
            {formatChartNumberLocale(tickVal, locale)}
          </text>
        {/each}
        {#each markLine as line (String(line.value) + (line.label ?? '') + (line.axis ?? 'y'))}
          {#if line.axis === 'x'}
            {@const lx = resolveXCoord(line.value)}
            <line x1={lx} y1={padTop} x2={lx} y2={padTop + chartHeight} stroke={line.color ?? 'var(--warning)'} stroke-width="1.5" stroke-dasharray="4 4" />
            {#if line.label}
              <text x={isRtl ? lx - 4 : lx + 4} y={padTop + 10} text-anchor={isRtl ? 'end' : 'start'} fill={line.color ?? 'var(--warning)'} font-size="10">{line.label}</text>
            {/if}
          {:else}
            {@const ly = getY(Number(line.value))}
            <line x1={padLeft} y1={ly} x2={chartWidth - padRight} y2={ly} stroke={line.color ?? 'var(--warning)'} stroke-width="1.5" stroke-dasharray="4 4" />
            {#if line.label}
              <text
                x={isRtl ? padLeft : chartWidth - padRight}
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
          <line data-chart-crosshair x1={getX(hoveredIndex)} y1={padTop} x2={getX(hoveredIndex)} y2={padTop + chartHeight} stroke="var(--muted-foreground)" stroke-width="1" stroke-dasharray="2 2" opacity="0.7" />
        {/if}
        {#if !useCanvas}
          {#each visibleSeries as s, sIdx (s.name + '-' + sIdx)}
            {@const stroke = s.resolvedColor}
            {@const pts = s.data.map((v, i) => ({
              x: getX(i),
              y: getY(v),
              v,
              valid: connectNulls ? true : s.nullableSlice[i] !== null,
              label: labels[i] ?? String(i),
            }))}
            {@const gapped = buildGappedLinePath(pts, smooth)}
            {#if fill && gapped.areaPaths.length > 0 && visibleSeries.length === 1}
              {#each gapped.areaPaths as seg, segIdx (segIdx)}
                <path d={`${seg.path} L ${seg.lastX} ${yZero} L ${seg.firstX} ${yZero} Z`} fill={stroke} opacity="0.08" />
              {/each}
            {/if}
            {#if gapped.linePath}
              <path d={gapped.linePath} fill="none" {stroke} stroke-width="2" stroke-linecap="round" stroke-linejoin="round" data-null-gaps={!connectNulls ? 'true' : undefined} />
            {/if}
            {#if showDots}
              {#each pts as p, pIdx (pIdx)}
                {#if p.valid}
                  <circle
                    role="presentation"
                    cx={p.x}
                    cy={p.y}
                    r={hoveredIndex === pIdx ? '5' : '3.5'}
                    fill={stroke}
                    onmouseenter={() => { setLocalHover(pIdx); }}
                    onclick={(e) => { e.stopPropagation(); triggerSelect(pIdx); }}
                  ><title>{p.label} · {s.displayLabel}: {p.v}</title></circle>
                {/if}
              {/each}
            {/if}
          {/each}
        {/if}
        {#each markPoint as mp (mp.index + (mp.label ?? ''))}
          <circle cx={getX(mp.index)} cy={getY(mp.value)} r="5" fill={mp.color ?? 'var(--warning)'} stroke="var(--background)" stroke-width="1.5" />
          {#if mp.label}
            <text x={getX(mp.index)} y={getY(mp.value) - 8} text-anchor="middle" fill={mp.color ?? 'var(--warning)'} font-size="9">{mp.label}</text>
          {/if}
        {/each}
        {#each xAxisInfo.ticks as xt, i (i)}
          <text
            x={xt.x}
            y={rotationDeg !== 0 ? height - 18 : height - 8}
            text-anchor={rotationDeg < 0 ? 'end' : rotationDeg > 0 ? 'start' : 'middle'}
            transform={rotationDeg !== 0 ? `rotate(${rotationDeg} ${xt.x} ${height - 18})` : undefined}
            fill="var(--muted-foreground)"
            font-size="10"
          >
            {xt.label}
          </text>
        {/each}
      </svg>
    </div>
    <ChartInteractiveOverlay
      visible={Boolean(hoveredIndex !== null && hoveredItems.length > 0)}
      x={hoveredIndex !== null ? getX(hoveredIndex) : 0}
      y={pointerY}
      containerWidth={chartWidth}
      containerHeight={height}
      rtl={isRtl}
      {config}
      title={hoveredIndex !== null ? (labels[hoveredIndex] ?? '') : ''}
      items={hoveredItems}
      {locale}
      {dir}
      {showZoomControls}
      totalCount={rawLabels.length}
      {zoomRange}
      onZoomChange={(next) => { setZoomRange(next); }}
    />
    {#if showSlider && rawLabels.length > 2}
      <ChartDataZoomSlider
        totalCount={rawLabels.length}
        range={zoomRange}
        labels={rawLabels}
        previewValues={buildZoomPreviewValues(rawSeries)}
        {locale}
        onChange={(next) => { setZoomRange(next); }}
      />
    {/if}
    {#if !tableOpen}<ChartDataTable columns={exportColumns} rows={exportRows} {locale} />{/if}
  {/if}
</div>
