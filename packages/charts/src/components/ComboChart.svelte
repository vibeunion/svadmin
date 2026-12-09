<script lang="ts">
  import { CHART_PALETTE, observeChartWidth, smoothLinePath, type MarkAreaSpec, type MarkLineSpec } from './chart-utils.js';
  import { chartMessages, formatChartNumberLocale } from './chart-i18n.js';
  import { createLinearAxisScale } from './chart-scales.js';
  import ChartInteractiveOverlay from './ChartInteractiveOverlay.svelte';
  import ChartStatusState from './ChartStatusState.svelte';
  import ChartExportToolbar from './ChartExportToolbar.svelte';
  import ChartDataZoomSlider from './ChartDataZoomSlider.svelte';
  import ChartDataTable from './ChartDataTable.svelte';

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
    showExport?: boolean;
    exportFilename?: string;
    loading?: boolean;
    error?: string | boolean | Error | null;
    emptyText?: string;
    locale?: string;
    onSelect?: (payload: ComboSelectPayload) => void;
    class?: string;
  }

  let {
    categories = [],
    series = [],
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
    showExport = false,
    exportFilename = 'combo-chart',
    loading = false,
    error = null,
    emptyText,
    locale,
    onSelect,
    class: className = '',
  }: Props = $props();

  const msg = $derived(chartMessages(locale));
  const fmtLeft = $derived(leftFormat ?? ((v: number) => formatChartNumberLocale(v, locale)));
  const fmtRight = $derived(rightFormat ?? ((v: number) => formatChartNumberLocale(v, locale)));

  let containerEl = $state<HTMLElement | null>(null);
  let svgEl = $state<SVGSVGElement | null>(null);
  let measuredWidth = $state(480);
  let hiddenSeries = $state<Set<string>>(new Set());
  let zoomRange = $derived<[number, number]>([0, Math.max(0, categories.length - 1)]);
  let hoveredIndex = $state<number | null>(null);
  let brushStartIdx = $state<number | null>(null);
  let brushEndIdx = $state<number | null>(null);

  const showSlider = $derived(slider ?? categories.length > 10);

  $effect(() => {
    if (!containerEl) return;
    return observeChartWidth(containerEl, (w) => {
      measuredWidth = Math.max(260, w);
    });
  });

  const slicedRange = $derived.by(() => {
    if (categories.length === 0) return { lo: 0, hi: -1 };
    const [s, e] = zoomRange;
    return { lo: Math.max(0, Math.min(s, e)), hi: Math.min(categories.length - 1, Math.max(s, e)) };
  });

  const labels = $derived(
    slicedRange.hi >= slicedRange.lo ? categories.slice(slicedRange.lo, slicedRange.hi + 1) : [],
  );
  const resolvedSeries = $derived(
    series.map((s, idx) => ({
      ...s,
      yAxis: s.yAxis ?? 'left',
      color: s.color ?? CHART_PALETTE[idx % CHART_PALETTE.length] ?? 'var(--primary)',
      data: slicedRange.hi >= slicedRange.lo ? s.data.slice(slicedRange.lo, slicedRange.hi + 1) : [],
    })),
  );
  const visibleSeries = $derived(resolvedSeries.filter((s) => !hiddenSeries.has(s.name)));
  const barSeries = $derived(visibleSeries.filter((s) => s.type === 'bar'));
  const lineAreaSeries = $derived(visibleSeries.filter((s) => s.type !== 'bar'));
  const hasRightAxis = $derived(visibleSeries.some((s) => s.yAxis === 'right'));

  const pad = $derived({ top: 24, right: hasRightAxis ? 48 : 20, bottom: 28, left: 48 });
  const iw = $derived(Math.max(60, measuredWidth - pad.left - pad.right));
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
      vals = [...vals, ...markVals];
    }
    return vals;
  }

  const leftScaleInfo = $derived(
    createLinearAxisScale(axisValues('left'), [pad.top + ih, pad.top], { includeZero: true, tickCount: 5 }),
  );
  const rightScaleInfo = $derived(
    hasRightAxis
      ? createLinearAxisScale(axisValues('right'), [pad.top + ih, pad.top], { includeZero: true, tickCount: 5 })
      : leftScaleInfo,
  );

  function yFor(val: number, axis: 'left' | 'right'): number {
    return (axis === 'right' ? rightScaleInfo : leftScaleInfo).scale(val);
  }

  const stepX = $derived(labels.length ? iw / labels.length : iw);
  const barCount = $derived(stacked ? 1 : Math.max(1, barSeries.length));
  const barSlotW = $derived(Math.max(6, (stepX * 0.65) / barCount));
  const barGroupW = $derived(barSlotW * barCount);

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
    const svgX = rect.width > 0 ? ((clientX - rect.left) / rect.width) * measuredWidth : pad.left;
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
      category: labels[idx] ?? '',
      index: slicedRange.lo + idx,
      values: visibleSeries.map((s) => ({ name: s.name, type: s.type, value: s.data[idx] ?? 0 })),
    });
  }

  const hoveredItems = $derived.by(() => {
    if (!showTooltip || hoveredIndex === null) return [];
    const idx = hoveredIndex;
    return visibleSeries.map((s) => ({
      name: s.name,
      value: s.yAxis === 'right' ? fmtRight(s.data[idx] ?? 0) : fmtLeft(s.data[idx] ?? 0),
      color: s.color,
    }));
  });

  const exportColumns = $derived([msg.category, ...visibleSeries.map((s) => s.name)]);
  const exportRows = $derived(
    labels.map((lbl, idx) => [lbl, ...visibleSeries.map((s) => s.data[idx] ?? 0)]),
  );
</script>

<div bind:this={containerEl} class="relative w-full space-y-2 {className}" data-svadmin-component="ComboChart">
  {#if loading || error || categories.length === 0 || series.length === 0}
    <ChartStatusState
      {loading}
      {error}
      empty={categories.length === 0 || series.length === 0}
      {emptyText}
      {locale}
      {height}
    />
  {:else}
    {#if (showLegend && resolvedSeries.length > 0) || showExport}
      <div class="flex flex-wrap items-center justify-between gap-2">
        {#if showLegend}
          <div class="flex flex-wrap items-center gap-3 text-xs text-muted-foreground" data-chart-legend>
            {#each resolvedSeries as s (s.name)}
              {@const hidden = hiddenSeries.has(s.name)}
              <button
                type="button"
                aria-pressed={!hidden}
                class="inline-flex items-center gap-1.5 rounded px-1.5 py-0.5 transition-opacity {hidden ? 'opacity-40 line-through' : 'hover:bg-muted'}"
                onclick={() => toggleSeries(s.name)}
              >
                <span
                  class={s.type === 'bar' ? 'h-2.5 w-2.5 rounded-xs' : 'h-0.5 w-3'}
                  style:background-color={s.color}
                ></span>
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
      viewBox={`0 0 ${measuredWidth} ${height}`}
      class="h-auto w-full touch-pan-y"
      role="img"
      aria-label="Combo chart"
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
        <text x={pad.left} y={12} text-anchor="start" fill="var(--muted-foreground)" font-size="10" font-weight="600">{leftAxisTitle}</text>
      {/if}
      {#if hasRightAxis && rightAxisTitle}
        <text x={measuredWidth - pad.right} y={12} text-anchor="end" fill="var(--muted-foreground)" font-size="10" font-weight="600">{rightAxisTitle}</text>
      {/if}

      {#each markArea as area (String(area.start) + String(area.end))}
        {@const y1 = yFor(Number(area.start), 'left')}
        {@const y2 = yFor(Number(area.end), 'left')}
        <rect x={pad.left} y={Math.min(y1, y2)} width={iw} height={Math.max(2, Math.abs(y2 - y1))} fill={area.color ?? 'var(--warning)'} opacity="0.1" />
      {/each}

      {#each leftScaleInfo.ticks as tickVal (tickVal)}
        {@const gy = leftScaleInfo.scale(tickVal)}
        {@const rightVal = rightScaleInfo.scale.invert(gy)}
        <line x1={pad.left} y1={gy} x2={measuredWidth - pad.right} y2={gy} stroke="var(--border)" stroke-width={tickVal === 0 ? '1.25' : '1'} stroke-dasharray={tickVal === 0 ? 'none' : '4 4'} opacity={tickVal === 0 ? '0.85' : '0.5'} />
        <text x={pad.left - 6} y={gy + 3} text-anchor="end" fill="var(--muted-foreground)" font-size="9">
          {fmtLeft(tickVal)}
        </text>
        {#if hasRightAxis}
          <text x={measuredWidth - pad.right + 6} y={gy + 3} text-anchor="start" fill="var(--muted-foreground)" font-size="9">
            {fmtRight(Math.round(rightVal * 100) / 100)}
          </text>
        {/if}
      {/each}

      {#each markLine as line (String(line.value) + (line.label ?? ''))}
        {@const ly = yFor(Number(line.value), 'left')}
        <line x1={pad.left} y1={ly} x2={measuredWidth - pad.right} y2={ly} stroke={line.color ?? 'var(--warning)'} stroke-dasharray="4 4" stroke-width="1.5" />
      {/each}

      {#if hoveredIndex !== null && hoveredIndex < labels.length}
        <line x1={centerX(hoveredIndex)} y1={pad.top} x2={centerX(hoveredIndex)} y2={pad.top + ih} stroke="var(--muted-foreground)" stroke-width="1" stroke-dasharray="2 2" opacity="0.7" />
      {/if}

      {#each labels as catLabel, i (catLabel + i)}
        {#if stacked}
          {#each barSeries as s, sIdx (s.name)}
            {@const offset = barSeries.slice(0, sIdx).reduce((sum, prev) => sum + Math.max(0, prev.data[i] ?? 0), 0)}
            {@const val = Math.max(0, s.data[i] ?? 0)}
            {@const yTop = yFor(offset + val, s.yAxis)}
            {@const yBot = yFor(offset, s.yAxis)}
            {@const bx = pad.left + i * stepX + (stepX - barSlotW) / 2}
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
          {#each barSeries as s, sIdx (s.name)}
            {@const val = s.data[i] ?? 0}
            {@const baseZero = (s.yAxis === 'right' ? rightScaleInfo : leftScaleInfo).zero}
            {@const yTop = yFor(val, s.yAxis)}
            {@const bx = pad.left + i * stepX + (stepX - barGroupW) / 2 + sIdx * barSlotW}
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
        {#if labels.length <= 16 || i % Math.ceil(labels.length / 8) === 0}
          <text x={centerX(i)} y={height - 8} text-anchor="middle" fill="var(--muted-foreground)" font-size="10">{catLabel}</text>
        {/if}
      {/each}

      {#each lineAreaSeries as s (s.name)}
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
    </svg>

    <ChartInteractiveOverlay
      visible={Boolean(hoveredIndex !== null && hoveredItems.length > 0)}
      x={hoveredIndex !== null ? centerX(hoveredIndex) : 0}
      y={16}
      containerWidth={measuredWidth}
      title={hoveredIndex !== null ? (labels[hoveredIndex] ?? '') : ''}
      items={hoveredItems}
      {locale}
      {showZoomControls}
      totalCount={categories.length}
      {zoomRange}
      onZoomChange={(next) => { zoomRange = next; }}
    />
    {#if showSlider && categories.length > 2}
      <ChartDataZoomSlider totalCount={categories.length} range={zoomRange} labels={categories} {locale} onChange={(next) => { zoomRange = next; }} />
    {/if}
    <ChartDataTable columns={exportColumns} rows={exportRows} {locale} />
  {/if}
</div>
