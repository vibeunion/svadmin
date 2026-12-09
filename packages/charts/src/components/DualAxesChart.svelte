<script lang="ts">
  import { CHART_PALETTE, observeChartWidth } from './chart-utils.js';
  import { chartMessages, formatChartNumberLocale } from './chart-i18n.js';
  import { createLinearAxisScale } from './chart-scales.js';
  import ChartInteractiveOverlay from './ChartInteractiveOverlay.svelte';
  import ChartStatusState from './ChartStatusState.svelte';
  import ChartExportToolbar from './ChartExportToolbar.svelte';
  import ChartDataZoomSlider from './ChartDataZoomSlider.svelte';
  import ChartDataTable from './ChartDataTable.svelte';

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
    width = 480,
    height = 240,
    barLabel,
    lineLabel,
    leftAxisTitle,
    rightAxisTitle,
    leftFormat,
    rightFormat,
    locale,
    showTooltip = true,
    showLegend = true,
    showZoomControls = false,
    slider,
    brush = false,
    showExport = false,
    exportFilename = 'dual-axes-chart',
    loading = false,
    error = null,
    emptyText,
    onSelect,
    class: className = '',
  }: {
    data?: DualAxesDatum[];
    categories?: string[];
    barSeries?: DualAxesSeriesItem[];
    lineSeries?: DualAxesSeriesItem[];
    width?: number;
    height?: number;
    barLabel?: string;
    lineLabel?: string;
    leftAxisTitle?: string;
    rightAxisTitle?: string;
    leftFormat?: (value: number) => string;
    rightFormat?: (value: number) => string;
    locale?: string;
    showTooltip?: boolean;
    showLegend?: boolean;
    showZoomControls?: boolean;
    slider?: boolean;
    brush?: boolean;
    showExport?: boolean;
    exportFilename?: string;
    loading?: boolean;
    error?: string | boolean | Error | null;
    emptyText?: string;
    onSelect?: (payload: DualAxesSelectPayload) => void;
    class?: string;
  } = $props();

  const msg = $derived(chartMessages(locale));
  const resolvedBarLabel = $derived(barLabel ?? msg.volume);
  const resolvedLineLabel = $derived(lineLabel ?? msg.rate);
  const formatLeft = $derived(leftFormat ?? ((v: number) => formatChartNumberLocale(v, locale)));
  const formatRight = $derived(rightFormat ?? ((v: number) => formatChartNumberLocale(v, locale)));

  let containerEl = $state<HTMLElement | null>(null);
  let svgEl = $state<SVGSVGElement | null>(null);
  let measuredWidth = $state(0);
  let hoveredIndex = $state<number | null>(null);
  let hiddenSeries = $state<Set<string>>(new Set());
  let brushStartIdx = $state<number | null>(null);
  let brushEndIdx = $state<number | null>(null);

  const rawLabels = $derived(categories.length > 0 ? categories : data.map((d) => d.label));
  const rawBars = $derived<DualAxesSeriesItem[]>(
    barSeries && barSeries.length > 0
      ? barSeries
      : [{ name: resolvedBarLabel, data: data.map((d) => d.barValue), color: 'var(--chart-1)' }],
  );
  const rawLines = $derived<DualAxesSeriesItem[]>(
    lineSeries && lineSeries.length > 0
      ? lineSeries
      : [{ name: resolvedLineLabel, data: data.map((d) => d.lineValue), color: 'var(--chart-2)' }],
  );
  const showSlider = $derived(slider ?? rawLabels.length > 10);
  let zoomRange = $derived<[number, number]>([0, Math.max(0, rawLabels.length - 1)]);

  $effect(() => {
    if (!containerEl) return;
    return observeChartWidth(containerEl, (nextWidth) => {
      measuredWidth = nextWidth;
    });
  });

  const slicedRange = $derived.by(() => {
    if (rawLabels.length === 0) return { lo: 0, hi: -1 };
    const [s, e] = zoomRange;
    return { lo: Math.max(0, Math.min(s, e)), hi: Math.min(rawLabels.length - 1, Math.max(s, e)) };
  });

  const labels = $derived(
    slicedRange.hi >= slicedRange.lo ? rawLabels.slice(slicedRange.lo, slicedRange.hi + 1) : [],
  );
  const slicedBars = $derived(
    rawBars.map((s, idx) => ({
      ...s,
      color: s.color ?? CHART_PALETTE[idx % CHART_PALETTE.length] ?? 'var(--chart-1)',
      data: slicedRange.hi >= slicedRange.lo ? s.data.slice(slicedRange.lo, slicedRange.hi + 1) : [],
    })),
  );
  const slicedLines = $derived(
    rawLines.map((s, idx) => ({
      ...s,
      color: s.color ?? CHART_PALETTE[(idx + rawBars.length) % CHART_PALETTE.length] ?? 'var(--chart-2)',
      data: slicedRange.hi >= slicedRange.lo ? s.data.slice(slicedRange.lo, slicedRange.hi + 1) : [],
    })),
  );

  const visibleBars = $derived(slicedBars.filter((s) => !hiddenSeries.has(s.name)));
  const visibleLines = $derived(slicedLines.filter((s) => !hiddenSeries.has(s.name)));

  const renderWidth = $derived(measuredWidth > 0 ? Math.max(260, measuredWidth) : width);
  const pad = { top: 24, right: 48, bottom: 28, left: 48 };
  const iw = $derived(Math.max(60, renderWidth - pad.left - pad.right));
  const ih = $derived(Math.max(60, height - pad.top - pad.bottom));

  const barVals = $derived(visibleBars.flatMap((s) => s.data));
  const lineVals = $derived(visibleLines.flatMap((s) => s.data));
  const barScaleInfo = $derived(
    createLinearAxisScale(barVals, [pad.top + ih, pad.top], { includeZero: true, tickCount: 5 }),
  );
  const lineScaleInfo = $derived(
    createLinearAxisScale(lineVals, [pad.top + ih, pad.top], { includeZero: true, tickCount: 5 }),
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
  function centerX(i: number): number {
    return pad.left + i * stepX + stepX / 2;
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
    const idx = Math.floor((svgX - pad.left) / Math.max(1, stepX));
    return Math.max(0, Math.min(labels.length - 1, idx));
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
        zoomRange = [slicedRange.lo + lo, slicedRange.lo + hi];
      }
    }
    brushStartIdx = null;
    brushEndIdx = null;
  }

  function emitSelect(idx: number): void {
    if (!onSelect || idx < 0 || idx >= labels.length) return;
    onSelect({
      label: labels[idx] ?? '',
      index: slicedRange.lo + idx,
      barValues: visibleBars.map((s) => ({ name: s.name, value: s.data[idx] ?? 0 })),
      lineValues: visibleLines.map((s) => ({ name: s.name, value: s.data[idx] ?? 0 })),
    });
  }

  const hoveredItems = $derived.by(() => {
    if (!showTooltip || hoveredIndex === null) return [];
    const idx = hoveredIndex;
    return [
      ...visibleBars.map((s) => ({
        name: s.name,
        value: formatLeft(s.data[idx] ?? 0),
        color: s.color,
      })),
      ...visibleLines.map((s) => ({
        name: s.name,
        value: formatRight(s.data[idx] ?? 0),
        color: s.color,
      })),
    ];
  });

  const exportColumns = $derived([msg.category, ...visibleBars.map((s) => s.name), ...visibleLines.map((s) => s.name)]);
  const exportRows = $derived(
    labels.map((lbl, idx) => [
      lbl,
      ...visibleBars.map((s) => s.data[idx] ?? 0),
      ...visibleLines.map((s) => s.data[idx] ?? 0),
    ]),
  );
</script>

<div bind:this={containerEl} class="relative w-full space-y-2 {className}" data-svadmin-component="DualAxesChart">
  {#if loading || error || rawLabels.length === 0}
    <ChartStatusState {loading} {error} empty={rawLabels.length === 0} {emptyText} {locale} {height} />
  {:else}
    {#if showLegend || showExport}
      <div class="flex flex-wrap items-center justify-between gap-2">
        {#if showLegend}
          <div class="flex flex-wrap items-center gap-3 text-xs text-muted-foreground" data-chart-legend>
            {#each slicedBars as s (s.name)}
              <button
                type="button"
                aria-pressed={!hiddenSeries.has(s.name)}
                class="inline-flex items-center gap-1.5 rounded px-1.5 py-0.5 transition-opacity {hiddenSeries.has(s.name) ? 'opacity-40 line-through' : 'hover:bg-muted'}"
                onclick={() => toggleSeries(s.name)}
              >
                <span class="h-2.5 w-2.5 rounded-sm" style:background-color={s.color}></span>
                <span>{s.name}</span>
              </button>
            {/each}
            {#each slicedLines as s (s.name)}
              <button
                type="button"
                aria-pressed={!hiddenSeries.has(s.name)}
                class="inline-flex items-center gap-1.5 rounded px-1.5 py-0.5 transition-opacity {hiddenSeries.has(s.name) ? 'opacity-40 line-through' : 'hover:bg-muted'}"
                onclick={() => toggleSeries(s.name)}
              >
                <span class="h-0.5 w-3" style:background-color={s.color}></span>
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

    <!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
    <svg
      bind:this={svgEl}
      viewBox={`0 0 ${renderWidth} ${height}`}
      class="h-auto w-full touch-pan-y"
      role="img"
      aria-label="Dual axes chart"
      onpointermove={handlePointerMove}
      onpointerdown={handlePointerDown}
      onpointerup={handlePointerUp}
      onpointerleave={() => { hoveredIndex = null; brushStartIdx = null; brushEndIdx = null; }}
      onclick={() => { if (hoveredIndex !== null) emitSelect(hoveredIndex); }}
    >
      {#if brush && brushStartIdx !== null && brushEndIdx !== null}
        {@const bx1 = pad.left + Math.min(brushStartIdx, brushEndIdx) * stepX}
        {@const bx2 = pad.left + (Math.max(brushStartIdx, brushEndIdx) + 1) * stepX}
        <rect x={bx1} y={pad.top} width={Math.max(4, bx2 - bx1)} height={ih} fill="var(--primary)" opacity="0.14" stroke="var(--primary)" stroke-width="1" />
      {/if}

      {#if leftAxisTitle}
        <text x={pad.left} y={12} text-anchor="start" fill="var(--chart-1)" font-size="10" font-weight="600">{leftAxisTitle}</text>
      {/if}
      {#if rightAxisTitle}
        <text x={renderWidth - pad.right} y={12} text-anchor="end" fill="var(--chart-2)" font-size="10" font-weight="600">{rightAxisTitle}</text>
      {/if}

      {#each barScaleInfo.ticks as tickVal (tickVal)}
        {@const gy = barScaleInfo.scale(tickVal)}
        {@const rightVal = lineScaleInfo.scale.invert(gy)}
        <line x1={pad.left} y1={gy} x2={renderWidth - pad.right} y2={gy} stroke="var(--border)" stroke-width={tickVal === 0 ? '1.25' : '1'} stroke-dasharray={tickVal === 0 ? 'none' : '4 4'} opacity={tickVal === 0 ? '0.85' : '0.5'} />
        <text x={pad.left - 6} y={gy + 3} text-anchor="end" fill="var(--muted-foreground)" font-size="9">
          {formatLeft(tickVal)}
        </text>
        <text x={renderWidth - pad.right + 6} y={gy + 3} text-anchor="start" fill="var(--muted-foreground)" font-size="9">
          {formatRight(Math.round(rightVal * 100) / 100)}
        </text>
      {/each}

      {#if hoveredIndex !== null && hoveredIndex < labels.length}
        <line x1={centerX(hoveredIndex)} y1={pad.top} x2={centerX(hoveredIndex)} y2={pad.top + ih} stroke="var(--muted-foreground)" stroke-width="1" stroke-dasharray="2 2" opacity="0.7" />
      {/if}

      {#each labels as catLabel, i (catLabel + i)}
        {@const baseZeroY = barScaleInfo.zero}
        {#each visibleBars as s, sIdx (s.name)}
          {@const val = s.data[i] ?? 0}
          {@const yVal = barY(val)}
          {@const bx = pad.left + i * stepX + (stepX - barGroupW) / 2 + sIdx * barSlotW}
          <!-- svelte-ignore a11y_no_static_element_interactions -->
          <rect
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
            <title>{catLabel} · {s.name}: {formatLeft(val)}</title>
          </rect>
        {/each}
        {#if labels.length <= 16 || i % Math.ceil(labels.length / 8) === 0}
          <text x={centerX(i)} y={height - 8} text-anchor="middle" fill="var(--muted-foreground)" font-size="10">{catLabel}</text>
        {/if}
      {/each}

      {#each visibleLines as s (s.name)}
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
    </svg>

    {#if showTooltip && hoveredIndex !== null && hoveredItems.length > 0}
      <ChartInteractiveOverlay
        visible
        x={centerX(hoveredIndex)}
        y={20}
        containerWidth={renderWidth}
        title={labels[hoveredIndex] ?? ''}
        items={hoveredItems}
        {locale}
        {showZoomControls}
        totalCount={rawLabels.length}
        {zoomRange}
        onZoomChange={(next) => { zoomRange = next; }}
      />
    {:else if showZoomControls && rawLabels.length > 2}
      <ChartInteractiveOverlay
        visible={false}
        {showZoomControls}
        totalCount={rawLabels.length}
        {zoomRange}
        {locale}
        onZoomChange={(next) => { zoomRange = next; }}
      />
    {/if}
    {#if showSlider && rawLabels.length > 2}
      <ChartDataZoomSlider totalCount={rawLabels.length} range={zoomRange} labels={rawLabels} {locale} onChange={(next) => { zoomRange = next; }} />
    {/if}
    <ChartDataTable columns={exportColumns} rows={exportRows} {locale} />
  {/if}
</div>
