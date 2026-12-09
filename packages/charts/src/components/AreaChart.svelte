<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import {
    cn,
    observeChartWidth,
    smoothLinePath,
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
    buildStackedAreaLayers,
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

  interface AreaPoint {
    label: string;
    value: number;
    color?: string;
  }

  export interface AreaSeriesItem {
    name: string;
    data: number[];
    color?: string;
  }

  export interface AreaSelectPayload {
    label: string;
    index: number;
    values: Array<{ series: string; value: number }>;
  }

  interface Props {
    data?: AreaPoint[];
    categories?: string[];
    series?: AreaSeriesItem[];
    config?: ChartConfig;
    height?: number;
    strokeWidth?: number;
    fill?: boolean;
    smooth?: boolean;
    stacked?: boolean;
    percent?: boolean;
    markLine?: MarkLineSpec[];
    markArea?: MarkAreaSpec[];
    markPoint?: MarkPointSpec[];
    locale?: string;
    dir?: ChartDir;
    decimateThreshold?: number;
    showZoomControls?: boolean;
    slider?: boolean;
    brush?: boolean;
    brushRange?: [number, number] | null;
    onBrushChange?: (range: [number, number] | null) => void;
    yDomain?: readonly [number, number];
    xAxisType?: XAxisType;
    yScaleType?: YScaleType;
    includeZero?: boolean;
    labelRotation?: LabelRotationOption;
    showLegend?: boolean;
    showTooltip?: boolean;
    showExport?: boolean;
    showDataTable?: boolean;
    exportFilename?: string;
    loading?: boolean;
    error?: string | boolean | Error | null;
    emptyText?: string;
    onretry?: () => void;
    onSelect?: (payload: AreaSelectPayload) => void;
    class?: string;
  }

  let {
    data = [],
    categories = [],
    series,
    config: configProp,
    height = 200,
    strokeWidth = 2,
    fill = true,
    smooth = false,
    stacked = false,
    percent = false,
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
    yDomain: yDomainProp,
    xAxisType = 'category',
    yScaleType = 'linear',
    includeZero = true,
    labelRotation,
    showLegend = true,
    showTooltip = true,
    showExport = false,
    showDataTable = false,
    exportFilename = 'area-chart',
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
  let containerEl = $state<HTMLDivElement | null>(null);
  let canvasEl = $state<HTMLCanvasElement | null>(null);
  let svgEl = $state<SVGSVGElement | null>(null);
  let tableOpen = $state(false);
  let measuredWidth = $state(0);
  let isRtl = $state(false);
  let hiddenSeries = $state<Set<string>>(new Set());
  let hoveredIndex = $state<number | null>(null);
  let pointerY = $state(16);
  let brushStartIdx = $state<number | null>(null);
  let brushEndIdx = $state<number | null>(null);
  let didBrush = $state(false);

  const isStacked = $derived(stacked || percent);
  const rawLabels = $derived(categories.length > 0 ? categories : data.map((d) => d.label));
  const rawSeries = $derived<AreaSeriesItem[]>(
    series && series.length > 0
      ? series.map((s) => ({ ...s, data: sanitizeFiniteSeries(s.data) }))
      : [{ name: msg.value, data: sanitizeFiniteSeries(data.map((d) => d.value)), color: 'var(--primary, currentColor)' }],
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
  const useCanvas = $derived(shouldUseCanvasFastPath(rawLabels.length, CANVAS_FAST_PATH_THRESHOLD));
  const width = $derived(Math.max(measuredWidth, 480));
  const padTop = 16;
  const padLeft = $derived(isRtl ? 16 : 48);
  const padRight = $derived(isRtl ? 48 : 16);
  const labels = $derived(slicedIndices.map((idx) => rawLabels[idx] ?? String(idx)));
  const resolvedSeries = $derived(
    rawSeries.map((s, sIdx) => {
      const meta = resolveSeriesMeta(config, s.name, sIdx, s.color);
      return {
        ...s,
        displayLabel: meta.label,
        resolvedColor: meta.color,
        data: slicedIndices.map((idx) => s.data[idx] ?? 0),
        decimatedIndices: decimatedMulti.perSeriesIndices[sIdx] ?? slicedIndices,
      };
    }),
  );
  const visibleSeries = $derived(resolvedSeries.filter((s) => !hiddenSeries.has(s.name)));
  const stackedLayers = $derived(
    isStacked ? buildStackedAreaLayers(visibleSeries, labels.length, percent) : [],
  );
  const yMarkValues = $derived([
    ...markLine.filter((m) => m.axis !== 'x').map((m) => Number(m.value)).filter(Number.isFinite),
    ...markArea.filter((m) => m.axis !== 'x').flatMap((m) => [Number(m.start), Number(m.end)]).filter(Number.isFinite),
  ]);
  const innerWidth = $derived(Math.max(60, width - padLeft - padRight));
  const rotationDeg = $derived(resolveLabelRotationAngle(labelRotation, labels.length, innerWidth));
  const padBottom = $derived(rotationDeg !== 0 ? 44 : 28);
  const innerHeight = $derived(Math.max(60, height - padTop - padBottom));

  const xAxisInfo = $derived(
    createCartesianXAxis(labels, [padLeft, padLeft + innerWidth], {
      type: xAxisType,
      rtl: isRtl,
      locale,
      mode: 'point',
    }),
  );

  const yScaleInfo = $derived.by(() => {
    if (percent) {
      return createValueAxisScale([0, 100], [padTop + innerHeight, padTop], {
        scaleType: 'linear',
        includeZero: true,
        min: 0,
        max: 100,
        tickCount: 5,
      });
    }
    const vals = isStacked
      ? [...stackedLayers.flatMap((layer) => [...layer.y0Values, ...layer.y1Values]), ...yMarkValues]
      : [
          ...visibleSeries.flatMap((s) => s.data),
          ...(!series ? sanitizeFiniteSeries(data.slice(baseWindow.lo, baseWindow.hi + 1).map((point) => point.value)) : []),
          ...yMarkValues,
        ];
    return createValueAxisScale(vals, [padTop + innerHeight, padTop], {
      scaleType: yScaleType,
      includeZero,
      min: yDomainProp?.[0],
      max: yDomainProp?.[1],
      tickCount: 5,
    });
  });

  const yZero = $derived(yScaleInfo.zero);
  const yTicks = $derived(percent ? [0, 25, 50, 75, 100] : yScaleInfo.ticks);

  function getX(index: number, count: number): number {
    return xAxisInfo.positionAt(index, labels[index] ?? '', count);
  }
  function getXForRawIndex(rawIdx: number): number {
    const span = Math.max(1, baseWindow.hi - baseWindow.lo);
    if (baseWindow.hi <= baseWindow.lo) return padLeft + innerWidth / 2;
    return mapCartesianX((rawIdx - baseWindow.lo) / span, padLeft, innerWidth, isRtl);
  }
  function getY(val: number): number {
    return yScaleInfo.scale(val);
  }
  function resolveXCoord(spec: number | string): number {
    if (typeof spec === 'number') return getX(spec, labels.length);
    const idx = labels.indexOf(spec);
    if (idx >= 0) return getX(idx, labels.length);
    const rawIdx = rawLabels.indexOf(spec);
    return rawIdx >= 0 ? getXForRawIndex(rawIdx) : getX(0, labels.length);
  }
  function toggleSeries(name: string): void {
    const next = new Set(hiddenSeries);
    if (next.has(name)) next.delete(name); else next.add(name);
    hiddenSeries = next;
  }

  function pointerToIndex(clientX: number): number | null {
    if (!svgEl || labels.length === 0) return null;
    const rect = svgEl.getBoundingClientRect();
    const svgX = rect.width > 0 ? ((clientX - rect.left) / rect.width) * width : padLeft;
    if (labels.length === 1) return 0;
    const rawRatio = Math.max(0, Math.min(1, (svgX - padLeft) / Math.max(1, innerWidth)));
    const ratio = isRtl ? 1 - rawRatio : rawRatio;
    return Math.round(ratio * (labels.length - 1));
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
        setZoomRange([slicedIndices[lo] ?? 0, slicedIndices[hi] ?? rawLabels.length - 1]);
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
    onSelect({
      label: labels[idx] ?? '',
      index: slicedIndices[idx] ?? idx,
      values: visibleSeries.map((s) => ({ series: s.name, value: s.data[idx] ?? 0 })),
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
      triggerSelect(hoveredIndex ?? 0);
    }
  }

  $effect(() => {
    if (!useCanvas || !canvasEl) return;
    const canvas = canvasEl;
    const dpr = getDevicePixelRatio();
    const ctx = configureDprCanvas(canvas, width, height, dpr);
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
    return visibleSeries.map((s) => ({
      name: s.displayLabel,
      dataKey: s.name,
      value: s.data[activeIndex] ?? 0,
      color: s.resolvedColor,
    }));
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
  class={cn('svadmin-area-chart relative space-y-2', className)}
  data-svadmin-component="AreaChart"
  data-slot="area-chart"
  data-smooth={smooth ? 'true' : undefined}
  data-stacked={isStacked ? 'true' : undefined}
  data-percent={percent ? 'true' : undefined}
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
    <div class="relative w-full {tableOpen ? 'hidden' : ''}">
      {#if useCanvas}
        <canvas bind:this={canvasEl} {width} {height} class="pointer-events-none absolute inset-0 h-full w-full"></canvas>
      {/if}
      <svg
        bind:this={svgEl}
        viewBox={`0 0 ${width} ${height}`}
        role="button"
        tabindex="0"
        aria-label={rawSeries.map((s) => s.name).join(', ') || 'Area chart'}
        preserveAspectRatio="none"
        class="touch-pan-y"
        onpointermove={handlePointerMove}
        onpointerdown={handlePointerDown}
        onpointerup={handlePointerUp}
        onwheel={handleWheel}
        onpointerleave={() => { hoveredIndex = null; brushStartIdx = null; brushEndIdx = null; }}
        onclick={() => { if (hoveredIndex !== null) triggerSelect(hoveredIndex); }}
        onkeydown={handleKeydown}
      >
        {#if brush && brushStartIdx !== null && brushEndIdx !== null}
          {@const bx1 = getX(Math.min(brushStartIdx, brushEndIdx), labels.length)}
          {@const bx2 = getX(Math.max(brushStartIdx, brushEndIdx), labels.length)}
          <rect x={Math.min(bx1, bx2)} y={padTop} width={Math.max(2, Math.abs(bx2 - bx1))} height={innerHeight} fill="var(--primary)" opacity="0.14" stroke="var(--primary)" stroke-width="1" />
        {/if}
        {#each markArea as area (String(area.start) + String(area.end))}
          {#if area.axis === 'x'}
            {@const x1 = resolveXCoord(area.start)}
            {@const x2 = resolveXCoord(area.end)}
            <rect x={Math.min(x1, x2)} y={padTop} width={Math.max(2, Math.abs(x2 - x1))} height={innerHeight} fill={area.color ?? 'var(--primary)'} opacity="0.08" />
          {:else}
            {@const y1 = getY(Number(area.start))}
            {@const y2 = getY(Number(area.end))}
            <rect x={padLeft} y={Math.min(y1, y2)} width={innerWidth} height={Math.max(2, Math.abs(y2 - y1))} fill={area.color ?? 'var(--warning)'} opacity="0.1" />
          {/if}
        {/each}
        {#each yTicks as tickVal (tickVal)}
          {@const y = getY(tickVal)}
          <line x1={padLeft} y1={y} x2={width - padRight} y2={y} stroke="var(--border, currentColor)" stroke-width={tickVal === 0 ? '1.25' : '1'} stroke-dasharray={tickVal === 0 ? 'none' : '4 4'} opacity={tickVal === 0 ? '0.85' : '0.6'} />
          <text
            x={isRtl ? width - padRight + 6 : padLeft - 6}
            y={y + 3}
            text-anchor={isRtl ? 'start' : 'end'}
            fill="var(--muted-foreground, currentColor)"
            font-size="10"
            class="tabular-nums"
          >
            {formatChartNumberLocale(tickVal, locale)}
          </text>
        {/each}
        {#each markLine as line (String(line.value) + (line.label ?? '') + (line.axis ?? 'y'))}
          {#if line.axis === 'x'}
            {@const lx = resolveXCoord(line.value)}
            <line x1={lx} y1={padTop} x2={lx} y2={padTop + innerHeight} stroke={line.color ?? 'var(--warning)'} stroke-width="1.5" stroke-dasharray="4 4" />
          {:else}
            {@const ly = getY(Number(line.value))}
            <line x1={padLeft} y1={ly} x2={width - padRight} y2={ly} stroke={line.color ?? 'var(--warning)'} stroke-width="1.5" stroke-dasharray="4 4" />
          {/if}
        {/each}
        {#if hoveredIndex !== null && hoveredIndex < labels.length}
          {@const hx = getX(hoveredIndex, labels.length)}
          <line x1={hx} y1={padTop} x2={hx} y2={padTop + innerHeight} stroke="var(--muted-foreground)" stroke-width="1" stroke-dasharray="2 2" opacity="0.7" />
        {/if}
        {#if !useCanvas}
          {#if isStacked}
            {#each stackedLayers as layer, sIdx (layer.name + '-' + sIdx)}
              {@const stroke = layer.resolvedColor}
              {@const topPts = layer.y1Values.map((v, index) => ({ x: getX(index, layer.y1Values.length), y: getY(v), value: layer.rawValues[index] ?? 0, label: labels[index] ?? String(index) }))}
              {@const botPts = layer.y0Values.map((v, index) => ({ x: getX(index, layer.y0Values.length), y: getY(v) }))}
              {@const topLine = smooth ? smoothLinePath(topPts) : topPts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ')}
              {@const botRevPts = [...botPts].reverse()}
              {@const areaD = topPts.length > 1
                ? `${topLine} ${botRevPts.map((p) => `L ${p.x} ${p.y}`).join(' ')} Z`
                : ''}
              {#if fill && areaD}
                <path d={areaD} fill={stroke} opacity="0.24" />
              {/if}
              {#if topLine}
                <path d={topLine} fill="none" {stroke} stroke-width={strokeWidth} stroke-linejoin="round" stroke-linecap="round" />
              {/if}
              {#each topPts as point, index (index)}
                <circle
                  role="presentation"
                  cx={point.x}
                  cy={point.y}
                  r={hoveredIndex === index ? '4.5' : '3'}
                  fill={stroke}
                  onmouseenter={() => { hoveredIndex = index; }}
                  onclick={(e) => { e.stopPropagation(); triggerSelect(index); }}
                ><title>{point.label} · {layer.displayLabel}: {point.value}</title></circle>
              {/each}
            {/each}
          {:else}
            {#each visibleSeries as s, sIdx (s.name + '-' + sIdx)}
              {@const stroke = s.resolvedColor}
              {@const coords = s.data.map((v, index) => ({ x: getX(index, s.data.length), y: getY(v), value: v, label: labels[index] ?? String(index) }))}
              {@const linePoints = coords.map((point) => `${point.x},${point.y}`).join(' ')}
              {@const smoothStrokePath = smooth ? smoothLinePath(coords) : ''}
              {@const areaPath = coords.length > 1
                ? smooth
                  ? `${smoothStrokePath} L ${coords.at(-1)?.x ?? 0} ${yZero} L ${coords[0]?.x ?? 0} ${yZero} Z`
                  : `M ${coords[0]?.x ?? 0} ${yZero} L ${linePoints.replace(/ /gu, ' L ')} L ${coords.at(-1)?.x ?? 0} ${yZero} Z`
                : ''}
              {#if fill && areaPath}
                <path d={areaPath} fill={stroke} opacity={visibleSeries.length > 1 ? 0.12 : 0.16} />
              {/if}
              {#if smooth && smoothStrokePath}
                <path d={smoothStrokePath} fill="none" {stroke} stroke-width={strokeWidth} stroke-linejoin="round" stroke-linecap="round" />
              {:else if linePoints}
                <polyline points={linePoints} fill="none" {stroke} stroke-width={strokeWidth} stroke-linejoin="round" stroke-linecap="round" />
              {/if}
              {#each coords as point, index (index)}
                {@const origIdx = slicedIndices[index] ?? index}
                <circle
                  role="presentation"
                  cx={point.x}
                  cy={point.y}
                  r={hoveredIndex === index ? '4.5' : '3'}
                  fill={(!series && data[origIdx]?.color) ? (data[origIdx]?.color ?? stroke) : stroke}
                  onmouseenter={() => { hoveredIndex = index; }}
                  onclick={(e) => { e.stopPropagation(); triggerSelect(index); }}
                ><title>{point.label} · {s.displayLabel}: {point.value}</title></circle>
              {/each}
            {/each}
          {/if}
        {/if}
        {#each markPoint as mp (mp.index + (mp.label ?? ''))}
          <circle cx={getX(mp.index, labels.length)} cy={getY(mp.value)} r="4.5" fill={mp.color ?? 'var(--warning)'} stroke="var(--background)" stroke-width="1.5" />
        {/each}
        {#each xAxisInfo.ticks as xt, index (index)}
          <text
            x={xt.x}
            y={rotationDeg !== 0 ? height - 18 : height - 8}
            text-anchor={rotationDeg < 0 ? 'end' : rotationDeg > 0 ? 'start' : 'middle'}
            transform={rotationDeg !== 0 ? `rotate(${rotationDeg} ${xt.x} ${height - 18})` : undefined}
            fill="var(--muted-foreground, currentColor)"
            font-size="10"
          >
            {xt.label}
          </text>
        {/each}
      </svg>
    </div>
    <ChartInteractiveOverlay
      visible={Boolean(hoveredIndex !== null && hoveredItems.length > 0)}
      x={hoveredIndex !== null ? getX(hoveredIndex, labels.length) : 0}
      y={pointerY}
      containerWidth={width}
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

<style>
  .svadmin-area-chart { width: 100%; color: var(--foreground, currentColor); }
  .svadmin-area-chart svg { display: block; width: 100%; height: auto; }
</style>
