<script lang="ts">
  import { onMount } from 'svelte';
  import {
    CHART_PALETTE,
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

  interface DataPoint {
    label: string;
    value: number;
  }

  export interface LineSeriesItem {
    name: string;
    data: number[];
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
    height?: number | undefined;
    color?: string | undefined;
    showDots?: boolean | undefined;
    fill?: boolean | undefined;
    smooth?: boolean | undefined;
    markLine?: MarkLineSpec[] | undefined;
    markArea?: MarkAreaSpec[] | undefined;
    markPoint?: MarkPointSpec[] | undefined;
    locale?: string | undefined;
    decimateThreshold?: number | undefined;
    showZoomControls?: boolean | undefined;
    slider?: boolean | undefined;
    brush?: boolean | undefined;
    brushRange?: [number, number] | null | undefined;
    onBrushChange?: ((range: [number, number] | null) => void) | undefined;
    yDomain?: readonly [number, number] | undefined;
    showLegend?: boolean | undefined;
    showTooltip?: boolean | undefined;
    showExport?: boolean | undefined;
    exportFilename?: string | undefined;
    loading?: boolean | undefined;
    error?: string | boolean | Error | null | undefined;
    emptyText?: string | undefined;
    onSelect?: ((payload: LineSelectPayload) => void) | undefined;
    class?: string | undefined;
  }

  let {
    data = [],
    categories = [],
    series,
    height = 200,
    color = 'var(--primary)',
    showDots = true,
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
    exportFilename = 'line-chart',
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
  const rawSeries = $derived<LineSeriesItem[]>(
    series && series.length > 0 ? series : [{ name: msg.value, data: data.map((d) => d.value), color }],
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
  const labels = $derived(slicedIndices.map((idx) => rawLabels[idx] ?? String(idx)));
  const resolvedSeries = $derived(
    rawSeries.map((s, sIdx) => ({
      ...s,
      data: slicedIndices.map((idx) => s.data[idx] ?? 0),
      decimatedIndices: decimatedMulti.perSeriesIndices[sIdx] ?? slicedIndices,
    })),
  );
  const useCanvas = $derived(shouldUseCanvasFastPath(rawLabels.length, CANVAS_FAST_PATH_THRESHOLD));
  const visibleSeries = $derived(resolvedSeries.filter((s) => !hiddenSeries.has(s.name)));

  const padding = { top: 20, right: 20, bottom: 30, left: 48 };
  const chartWidth = $derived(Math.max(measuredWidth, Math.min(labels.length * 60, 960), 300));
  const chartHeight = $derived(height - padding.top - padding.bottom);

  const yMarkValues = $derived([
    ...markLine.filter((m) => m.axis !== 'x').map((m) => Number(m.value)).filter(Number.isFinite),
    ...markArea.filter((m) => m.axis !== 'x').flatMap((m) => [Number(m.start), Number(m.end)]).filter(Number.isFinite),
  ]);
  const allValues = $derived([...visibleSeries.flatMap((s) => s.data), ...yMarkValues]);
  const yScaleInfo = $derived(
    createLinearAxisScale(allValues, [padding.top + chartHeight, padding.top], {
      includeZero: true,
      min: yDomainProp?.[0],
      max: yDomainProp?.[1],
      tickCount: 5,
    }),
  );
  const yZero = $derived(yScaleInfo.zero);
  const yTicks = $derived(yScaleInfo.ticks);

  function getX(i: number): number {
    if (labels.length <= 1) return padding.left + (chartWidth - padding.left - padding.right) / 2;
    return padding.left + (i / (labels.length - 1)) * (chartWidth - padding.left - padding.right);
  }
  function getXForRawIndex(rawIdx: number): number {
    const span = Math.max(1, baseWindow.hi - baseWindow.lo);
    if (baseWindow.hi <= baseWindow.lo) return padding.left + (chartWidth - padding.left - padding.right) / 2;
    return padding.left + ((rawIdx - baseWindow.lo) / span) * (chartWidth - padding.left - padding.right);
  }
  function getY(value: number): number {
    return yScaleInfo.scale(value);
  }
  function resolveXCoord(spec: number | string): number {
    if (typeof spec === 'number') return getX(spec);
    const idx = labels.indexOf(spec);
    return getX(idx >= 0 ? idx : 0);
  }
  function toggleSeries(name: string): void {
    const next = new Set(hiddenSeries);
    if (next.has(name)) next.delete(name); else next.add(name);
    hiddenSeries = next;
  }

  function pointerToIndex(clientX: number): number | null {
    if (!svgEl || labels.length === 0) return null;
    const rect = svgEl.getBoundingClientRect();
    const plotW = Math.max(1, chartWidth - padding.left - padding.right);
    const svgX = rect.width > 0 ? ((clientX - rect.left) / rect.width) * chartWidth : padding.left;
    if (labels.length === 1) return 0;
    const ratio = Math.max(0, Math.min(1, (svgX - padding.left) / plotW));
    return Math.round(ratio * (labels.length - 1));
  }

  function handlePointerMove(event: PointerEvent): void {
    const idx = pointerToIndex(event.clientX);
    if (idx === null) return;
    hoveredIndex = idx;
    if (brush && brushStartIdx !== null) {
      brushEndIdx = idx;
    }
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
        const startRaw = slicedIndices[lo] ?? 0;
        const endRaw = slicedIndices[hi] ?? rawLabels.length - 1;
        setZoomRange([startRaw, endRaw]);
      }
    }
    brushStartIdx = null;
    brushEndIdx = null;
  }

  function triggerSelect(idx: number): void {
    if (!onSelect || idx < 0 || idx >= labels.length) return;
    const origIdx = slicedIndices[idx] ?? idx;
    onSelect({
      label: labels[idx] ?? '',
      index: origIdx,
      values: visibleSeries.map((s) => ({ series: s.name, value: s.data[idx] ?? 0 })),
    });
  }

  $effect(() => {
    if (!useCanvas || !canvasEl) return;
    const canvas = canvasEl;
    const dpr = getDevicePixelRatio();
    const ctx = configureDprCanvas(canvas, chartWidth, height, dpr);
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
  class="relative w-full space-y-2 {className}"
  data-svadmin-component="LineChart"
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
                <span class="h-2.5 w-2.5 rounded-full" style:background-color={s.color ?? CHART_PALETTE[idx % CHART_PALETTE.length]}></span>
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

    <div class="relative w-full overflow-x-auto">
      {#if useCanvas}
        <canvas bind:this={canvasEl} width={chartWidth} {height} class="pointer-events-none absolute inset-0 h-full w-full"></canvas>
      {/if}
      <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
      <svg
        bind:this={svgEl}
        viewBox="0 0 {chartWidth} {height}"
        class="w-full touch-pan-y"
        style="min-width: {Math.min(chartWidth, 300)}px;"
        role="img"
        aria-label={rawSeries.map((s) => s.name).join(', ') || 'Line chart'}
        onpointermove={handlePointerMove}
        onpointerdown={handlePointerDown}
        onpointerup={handlePointerUp}
        onpointerleave={() => { hoveredIndex = null; brushStartIdx = null; brushEndIdx = null; }}
        onclick={() => { if (hoveredIndex !== null) triggerSelect(hoveredIndex); }}
      >
        {#if brush && brushStartIdx !== null && brushEndIdx !== null}
          {@const bx1 = getX(Math.min(brushStartIdx, brushEndIdx))}
          {@const bx2 = getX(Math.max(brushStartIdx, brushEndIdx))}
          <rect x={bx1} y={padding.top} width={Math.max(2, bx2 - bx1)} height={chartHeight} fill="var(--primary)" opacity="0.14" stroke="var(--primary)" stroke-width="1" />
        {/if}
        {#each markArea as area (String(area.start) + String(area.end))}
          {#if area.axis === 'x'}
            {@const x1 = resolveXCoord(area.start)}
            {@const x2 = resolveXCoord(area.end)}
            <rect x={Math.min(x1, x2)} y={padding.top} width={Math.max(2, Math.abs(x2 - x1))} height={chartHeight} fill={area.color ?? 'var(--primary)'} opacity="0.08" />
          {:else}
            {@const y1 = getY(Number(area.start))}
            {@const y2 = getY(Number(area.end))}
            <rect x={padding.left} y={Math.min(y1, y2)} width={chartWidth - padding.left - padding.right} height={Math.max(2, Math.abs(y2 - y1))} fill={area.color ?? 'var(--warning)'} opacity="0.1" />
          {/if}
        {/each}
        {#each yTicks as tickVal (tickVal)}
          {@const y = getY(tickVal)}
          <line x1={padding.left} y1={y} x2={chartWidth - padding.right} y2={y} stroke="var(--border)" stroke-width={tickVal === 0 ? '1.25' : '1'} stroke-dasharray={tickVal === 0 ? 'none' : '4 4'} opacity={tickVal === 0 ? '0.85' : '0.5'} />
          <text x={padding.left - 8} y={y + 4} text-anchor="end" fill="var(--muted-foreground)" font-size="10">
            {formatChartNumberLocale(tickVal, locale)}
          </text>
        {/each}
        {#each markLine as line (String(line.value) + (line.label ?? '') + (line.axis ?? 'y'))}
          {#if line.axis === 'x'}
            {@const lx = resolveXCoord(line.value)}
            <line x1={lx} y1={padding.top} x2={lx} y2={padding.top + chartHeight} stroke={line.color ?? 'var(--warning)'} stroke-width="1.5" stroke-dasharray="4 4" />
            {#if line.label}
              <text x={lx + 4} y={padding.top + 10} fill={line.color ?? 'var(--warning)'} font-size="10">{line.label}</text>
            {/if}
          {:else}
            {@const ly = getY(Number(line.value))}
            <line x1={padding.left} y1={ly} x2={chartWidth - padding.right} y2={ly} stroke={line.color ?? 'var(--warning)'} stroke-width="1.5" stroke-dasharray="4 4" />
            {#if line.label}
              <text x={chartWidth - padding.right} y={ly - 4} text-anchor="end" fill={line.color ?? 'var(--warning)'} font-size="10">{line.label}</text>
            {/if}
          {/if}
        {/each}
        {#if hoveredIndex !== null && hoveredIndex < labels.length}
          <line x1={getX(hoveredIndex)} y1={padding.top} x2={getX(hoveredIndex)} y2={padding.top + chartHeight} stroke="var(--muted-foreground)" stroke-width="1" stroke-dasharray="2 2" opacity="0.7" />
        {/if}
        {#if !useCanvas}
          {#each visibleSeries as s, sIdx (s.name)}
            {@const stroke = s.color ?? CHART_PALETTE[sIdx % CHART_PALETTE.length]}
            {@const pts = s.data.map((v, i) => ({ x: getX(i), y: getY(v), v, label: labels[i] ?? String(i) }))}
            {@const linePath = smooth ? smoothLinePath(pts) : pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ')}
            {#if fill && pts.length > 1 && visibleSeries.length === 1}
              {@const lastPt = pts[pts.length - 1]}
              {@const firstPt = pts[0]}
              {#if lastPt && firstPt}
                <path d={`${linePath} L ${lastPt.x} ${yZero} L ${firstPt.x} ${yZero} Z`} fill={stroke} opacity="0.08" />
              {/if}
            {/if}
            {#if pts.length > 1}
              <path d={linePath} fill="none" {stroke} stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
            {/if}
            {#if showDots}
              {#each pts as p, pIdx (pIdx)}
                <circle
                  role="presentation"
                  cx={p.x}
                  cy={p.y}
                  r={hoveredIndex === pIdx ? '5' : '3.5'}
                  fill={stroke}
                  onmouseenter={() => { hoveredIndex = pIdx; }}
                  onclick={(e) => { e.stopPropagation(); triggerSelect(pIdx); }}
                ><title>{p.label} · {s.name}: {p.v}</title></circle>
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
        {#each labels as catLabel, i (i)}
          {#if labels.length <= 16 || i % Math.ceil(labels.length / 8) === 0}
            <text x={getX(i)} y={height - 8} text-anchor="middle" fill="var(--muted-foreground)" font-size="10">{catLabel}</text>
          {/if}
        {/each}
      </svg>
      {#if rawLabels.length === 0}
        <p class="pointer-events-none absolute inset-0 flex items-center justify-center text-sm text-muted-foreground" data-chart-empty>{emptyText ?? msg.empty}</p>
      {/if}
    </div>
    <ChartInteractiveOverlay
      visible={Boolean(hoveredIndex !== null && hoveredItems.length > 0)}
      x={hoveredIndex !== null ? getX(hoveredIndex) : 0}
      y={16}
      containerWidth={chartWidth}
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
