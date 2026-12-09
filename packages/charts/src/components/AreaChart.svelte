<script lang="ts">
  import { onMount } from 'svelte';
  import {
    CHART_PALETTE,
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
  import { getChartBrushContext } from './chart-config.js';
  import { createLinearAxisScale } from './chart-scales.js';
  import ChartInteractiveOverlay from './ChartInteractiveOverlay.svelte';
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
    height?: number;
    strokeWidth?: number;
    fill?: boolean;
    smooth?: boolean;
    markLine?: MarkLineSpec[];
    markArea?: MarkAreaSpec[];
    markPoint?: MarkPointSpec[];
    locale?: string;
    decimateThreshold?: number;
    showZoomControls?: boolean;
    slider?: boolean;
    brush?: boolean;
    brushRange?: [number, number] | null;
    onBrushChange?: (range: [number, number] | null) => void;
    yDomain?: readonly [number, number];
    showLegend?: boolean;
    showTooltip?: boolean;
    showExport?: boolean;
    exportFilename?: string;
    loading?: boolean;
    error?: string | boolean | Error | null;
    emptyText?: string;
    onSelect?: (payload: AreaSelectPayload) => void;
    class?: string;
  }

  let {
    data = [],
    categories = [],
    series,
    height = 200,
    strokeWidth = 2,
    fill = true,
    smooth = false,
    markLine = [],
    markArea = [],
    markPoint = [],
    locale,
    decimateThreshold = 500,
    showZoomControls = false,
    slider,
    brush = false,
    brushRange: brushRangeProp,
    onBrushChange,
    yDomain: yDomainProp,
    showLegend = true,
    showTooltip = true,
    showExport = false,
    exportFilename = 'area-chart',
    loading = false,
    error = null,
    emptyText,
    onSelect,
    class: className = '',
  }: Props = $props();

  const msg = $derived(chartMessages(locale));
  const brushCtx = getChartBrushContext();
  let containerEl = $state<HTMLDivElement | null>(null);
  let canvasEl = $state<HTMLCanvasElement | null>(null);
  let svgEl = $state<SVGSVGElement | null>(null);
  let measuredWidth = $state(0);
  let hiddenSeries = $state<Set<string>>(new Set());
  let hoveredIndex = $state<number | null>(null);
  let brushStartIdx = $state<number | null>(null);
  let brushEndIdx = $state<number | null>(null);

  const rawLabels = $derived(categories.length > 0 ? categories : data.map((d) => d.label));
  const rawSeries = $derived<AreaSeriesItem[]>(
    series && series.length > 0 ? series : [{ name: msg.value, data: data.map((d) => d.value), color: 'var(--primary, currentColor)' }],
  );
  const showSlider = $derived(slider ?? rawLabels.length > 10);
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
    brushRangeProp ?? userZoomRange ?? ctxBrushRange ?? [0, Math.max(0, rawLabels.length - 1)],
  );

  function setZoomRange(next: [number, number]): void {
    userZoomRange = next;
    onBrushChange?.(next);
    brushCtx?.onBrushChange?.(next);
  }

  onMount(() => {
    if (!containerEl) return;
    return observeChartWidth(containerEl, (w) => {
      measuredWidth = w;
    });
  });

  const baseWindow = $derived.by(() => {
    if (rawLabels.length === 0) return { lo: 0, hi: -1, indices: [] as number[] };
    const [s, e] = zoomRange;
    const lo = Math.max(0, Math.min(s, e));
    const hi = Math.min(rawLabels.length - 1, Math.max(s, e));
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
  const padding = { top: 16, right: 16, bottom: 28, left: 48 };
  const labels = $derived(slicedIndices.map((idx) => rawLabels[idx] ?? String(idx)));
  const resolvedSeries = $derived(
    rawSeries.map((s, sIdx) => ({
      ...s,
      data: slicedIndices.map((idx) => s.data[idx] ?? 0),
      decimatedIndices: decimatedMulti.perSeriesIndices[sIdx] ?? slicedIndices,
    })),
  );
  const visibleSeries = $derived(resolvedSeries.filter((s) => !hiddenSeries.has(s.name)));
  const yMarkValues = $derived([
    ...markLine.filter((m) => m.axis !== 'x').map((m) => Number(m.value)).filter(Number.isFinite),
    ...markArea.filter((m) => m.axis !== 'x').flatMap((m) => [Number(m.start), Number(m.end)]).filter(Number.isFinite),
  ]);
  const innerWidth = $derived(width - padding.left - padding.right);
  const innerHeight = $derived(height - padding.top - padding.bottom);

  const yScaleInfo = $derived.by(() => {
    const vals = [
      ...visibleSeries.flatMap((s) => s.data),
      ...(!series ? data.slice(baseWindow.lo, baseWindow.hi + 1).map((point) => point.value) : []),
      ...yMarkValues,
    ];
    return createLinearAxisScale(vals, [padding.top + innerHeight, padding.top], {
      includeZero: true,
      min: yDomainProp?.[0],
      max: yDomainProp?.[1],
      tickCount: 5,
    });
  });

  const yZero = $derived(yScaleInfo.zero);
  const yTicks = $derived(yScaleInfo.ticks);

  function getX(index: number, count: number): number {
    return padding.left + (count <= 1 ? innerWidth / 2 : (index / (count - 1)) * innerWidth);
  }
  function getXForRawIndex(rawIdx: number): number {
    const span = Math.max(1, baseWindow.hi - baseWindow.lo);
    if (baseWindow.hi <= baseWindow.lo) return padding.left + innerWidth / 2;
    return padding.left + ((rawIdx - baseWindow.lo) / span) * innerWidth;
  }
  function getY(val: number): number {
    return yScaleInfo.scale(val);
  }
  function resolveXCoord(spec: number | string): number {
    if (typeof spec === 'number') return getX(spec, labels.length);
    const idx = labels.indexOf(spec);
    return getX(idx >= 0 ? idx : 0, labels.length);
  }
  function toggleSeries(name: string): void {
    const next = new Set(hiddenSeries);
    if (next.has(name)) next.delete(name); else next.add(name);
    hiddenSeries = next;
  }

  function pointerToIndex(clientX: number): number | null {
    if (!svgEl || labels.length === 0) return null;
    const rect = svgEl.getBoundingClientRect();
    const svgX = rect.width > 0 ? ((clientX - rect.left) / rect.width) * width : padding.left;
    if (labels.length === 1) return 0;
    const ratio = Math.max(0, Math.min(1, (svgX - padding.left) / Math.max(1, innerWidth)));
    return Math.round(ratio * (labels.length - 1));
  }

  function handlePointerMove(event: PointerEvent): void {
    const idx = pointerToIndex(event.clientX);
    if (idx === null) return;
    hoveredIndex = idx;
    if (brush && brushStartIdx !== null) brushEndIdx = idx;
  }

  function handlePointerDown(event: PointerEvent): void {
    if (!brush) return;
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
        setZoomRange([slicedIndices[lo] ?? 0, slicedIndices[hi] ?? rawLabels.length - 1]);
      }
    }
    brushStartIdx = null;
    brushEndIdx = null;
  }

  function triggerSelect(idx: number): void {
    if (!onSelect || idx < 0 || idx >= labels.length) return;
    onSelect({
      label: labels[idx] ?? '',
      index: slicedIndices[idx] ?? idx,
      values: visibleSeries.map((s) => ({ series: s.name, value: s.data[idx] ?? 0 })),
    });
  }

  $effect(() => {
    if (!useCanvas || !canvasEl) return;
    const canvas = canvasEl;
    const dpr = getDevicePixelRatio();
    const ctx = configureDprCanvas(canvas, width, height, dpr);
    if (!ctx) return;
    visibleSeries.forEach((s, idx) => {
      const stroke = s.color ?? CHART_PALETTE[idx % CHART_PALETTE.length] ?? 'var(--primary)';
      const rawRef = rawSeries.find((r) => r.name === s.name);
      const pts = s.decimatedIndices.map((rawIdx) => ({
        x: getXForRawIndex(rawIdx),
        y: getY(rawRef?.data[rawIdx] ?? 0),
      }));
      renderCanvasPolyline(canvas, pts, stroke, fill ? stroke : undefined, yZero, dpr);
    });
  });

  const hoveredItems = $derived.by(() => {
    if (!showTooltip || hoveredIndex === null) return [];
    const activeIndex = hoveredIndex;
    return visibleSeries.map((s, idx) => ({
      name: s.name,
      value: s.data[activeIndex] ?? 0,
      color: s.color ?? CHART_PALETTE[idx % CHART_PALETTE.length],
    }));
  });

  const exportColumns = $derived([msg.category, ...visibleSeries.map((s) => s.name)]);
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
  data-canvas-fast-path={useCanvas ? 'true' : undefined}
>
  {#if loading || error}
    <ChartStatusState {loading} {error} {locale} {height} />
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
        {#if showExport && rawLabels.length > 0}
          <ChartExportToolbar container={containerEl} columns={exportColumns} rows={exportRows} filename={exportFilename} {locale} />
        {/if}
      </div>
    {/if}
    <div class="relative w-full">
      {#if useCanvas}
        <canvas bind:this={canvasEl} {width} {height} class="pointer-events-none absolute inset-0 h-full w-full"></canvas>
      {/if}
      <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
      <svg
        bind:this={svgEl}
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={rawSeries.map((s) => s.name).join(', ') || 'Area chart'}
        preserveAspectRatio="none"
        class="touch-pan-y"
        onpointermove={handlePointerMove}
        onpointerdown={handlePointerDown}
        onpointerup={handlePointerUp}
        onpointerleave={() => { hoveredIndex = null; brushStartIdx = null; brushEndIdx = null; }}
        onclick={() => { if (hoveredIndex !== null) triggerSelect(hoveredIndex); }}
      >
        {#if brush && brushStartIdx !== null && brushEndIdx !== null}
          {@const bx1 = getX(Math.min(brushStartIdx, brushEndIdx), labels.length)}
          {@const bx2 = getX(Math.max(brushStartIdx, brushEndIdx), labels.length)}
          <rect x={bx1} y={padding.top} width={Math.max(2, bx2 - bx1)} height={innerHeight} fill="var(--primary)" opacity="0.14" stroke="var(--primary)" stroke-width="1" />
        {/if}
        {#each markArea as area (String(area.start) + String(area.end))}
          {#if area.axis === 'x'}
            {@const x1 = resolveXCoord(area.start)}
            {@const x2 = resolveXCoord(area.end)}
            <rect x={Math.min(x1, x2)} y={padding.top} width={Math.max(2, Math.abs(x2 - x1))} height={innerHeight} fill={area.color ?? 'var(--primary)'} opacity="0.08" />
          {:else}
            {@const y1 = getY(Number(area.start))}
            {@const y2 = getY(Number(area.end))}
            <rect x={padding.left} y={Math.min(y1, y2)} width={innerWidth} height={Math.max(2, Math.abs(y2 - y1))} fill={area.color ?? 'var(--warning)'} opacity="0.1" />
          {/if}
        {/each}
        {#each yTicks as tickVal (tickVal)}
          {@const y = getY(tickVal)}
          <line x1={padding.left} y1={y} x2={width - padding.right} y2={y} stroke="var(--border, currentColor)" stroke-width={tickVal === 0 ? '1.25' : '1'} stroke-dasharray={tickVal === 0 ? 'none' : '4 4'} opacity={tickVal === 0 ? '0.85' : '0.6'} />
          <text x={padding.left - 6} y={y + 3} text-anchor="end" fill="var(--muted-foreground, currentColor)" font-size="10">
            {formatChartNumberLocale(tickVal, locale)}
          </text>
        {/each}
        {#each markLine as line (String(line.value) + (line.label ?? '') + (line.axis ?? 'y'))}
          {#if line.axis === 'x'}
            {@const lx = resolveXCoord(line.value)}
            <line x1={lx} y1={padding.top} x2={lx} y2={padding.top + innerHeight} stroke={line.color ?? 'var(--warning)'} stroke-width="1.5" stroke-dasharray="4 4" />
          {:else}
            {@const ly = getY(Number(line.value))}
            <line x1={padding.left} y1={ly} x2={width - padding.right} y2={ly} stroke={line.color ?? 'var(--warning)'} stroke-width="1.5" stroke-dasharray="4 4" />
          {/if}
        {/each}
        {#if hoveredIndex !== null && hoveredIndex < labels.length}
          {@const hx = getX(hoveredIndex, labels.length)}
          <line x1={hx} y1={padding.top} x2={hx} y2={padding.top + innerHeight} stroke="var(--muted-foreground)" stroke-width="1" stroke-dasharray="2 2" opacity="0.7" />
        {/if}
        {#if !useCanvas}
          {#each visibleSeries as s, sIdx (s.name)}
            {@const stroke = s.color ?? CHART_PALETTE[sIdx % CHART_PALETTE.length]}
            {@const coords = s.data.map((v, index) => ({ x: getX(index, s.data.length), y: getY(v), value: v, label: labels[index] ?? String(index) }))}
            {@const linePoints = coords.map((point) => `${point.x},${point.y}`).join(' ')}
            {@const smoothStrokePath = smooth ? smoothLinePath(coords) : ''}
            {@const areaPath = coords.length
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
              <circle
                role="presentation"
                cx={point.x}
                cy={point.y}
                r={hoveredIndex === index ? '4.5' : '3'}
                fill={(!series && data[index]?.color) ? (data[index]?.color ?? stroke) : stroke}
                onmouseenter={() => { hoveredIndex = index; }}
                onclick={(e) => { e.stopPropagation(); triggerSelect(index); }}
              ><title>{point.label} · {s.name}: {point.value}</title></circle>
            {/each}
          {/each}
        {/if}
        {#each markPoint as mp (mp.index + (mp.label ?? ''))}
          <circle cx={getX(mp.index, labels.length)} cy={getY(mp.value)} r="4.5" fill={mp.color ?? 'var(--warning)'} stroke="var(--background)" stroke-width="1.5" />
        {/each}
        {#each labels as catLabel, index (index)}
          {#if labels.length <= 16 || index % Math.ceil(labels.length / 8) === 0}
            <text x={getX(index, labels.length)} y={height - 8} text-anchor="middle" fill="var(--muted-foreground, currentColor)" font-size="10">{catLabel}</text>
          {/if}
        {/each}
      </svg>
      {#if rawLabels.length === 0}
        <p class="pointer-events-none absolute inset-0 flex items-center justify-center text-sm text-muted-foreground" data-chart-empty>{emptyText ?? msg.empty}</p>
      {/if}
    </div>
    <ChartInteractiveOverlay
      visible={Boolean(hoveredIndex !== null && hoveredItems.length > 0)}
      x={hoveredIndex !== null ? getX(hoveredIndex, labels.length) : 0}
      y={16}
      containerWidth={width}
      title={hoveredIndex !== null ? (labels[hoveredIndex] ?? '') : ''}
      items={hoveredItems}
      {locale}
      {showZoomControls}
      totalCount={rawLabels.length}
      {zoomRange}
      onZoomChange={(next) => { setZoomRange(next); }}
    />
    {#if showSlider && rawLabels.length > 2}
      <ChartDataZoomSlider totalCount={rawLabels.length} range={zoomRange} labels={rawLabels} {locale} onChange={(next) => { setZoomRange(next); }} />
    {/if}
    <ChartDataTable columns={exportColumns} rows={exportRows} {locale} />
  {/if}
</div>

<style>
  .svadmin-area-chart { width: 100%; color: var(--foreground, currentColor); }
  .svadmin-area-chart svg { display: block; width: 100%; height: auto; }
</style>
