<script lang="ts">
  import { CHART_PALETTE, cn, observeChartWidth } from './chart-utils.js';
  import { chartMessages, formatChartNumberLocale } from './chart-i18n.js';
  import { createLinearAxisScale } from './chart-scales.js';
  import ChartInteractiveOverlay from './ChartInteractiveOverlay.svelte';
  import ChartStatusState from './ChartStatusState.svelte';
  import ChartExportToolbar from './ChartExportToolbar.svelte';
  import ChartDataTable from './ChartDataTable.svelte';

  interface ScatterPoint {
    x: number;
    y: number;
    label?: string;
    series?: string;
    color?: string;
  }

  let {
    data = [],
    height = 220,
    pointRadius = 4,
    xLabel,
    yLabel,
    locale,
    showTooltip = true,
    showLegend = true,
    showExport = false,
    exportFilename = 'scatter-chart',
    loading = false,
    error = null,
    emptyText,
    onSelect,
    class: className = '',
  }: {
    data: ScatterPoint[];
    height?: number;
    pointRadius?: number;
    xLabel?: string;
    yLabel?: string;
    locale?: string;
    showTooltip?: boolean;
    showLegend?: boolean;
    showExport?: boolean;
    exportFilename?: string;
    loading?: boolean;
    error?: string | boolean | Error | null;
    emptyText?: string;
    onSelect?: (point: ScatterPoint, index: number) => void;
    class?: string;
  } = $props();

  const msg = $derived(chartMessages(locale));
  let containerEl = $state<HTMLElement | null>(null);
  let svgEl = $state<SVGSVGElement | null>(null);
  let measuredWidth = $state(0);
  let hoveredIndex = $state<number | null>(null);
  let hiddenSeries = $state<Set<string>>(new Set());

  $effect(() => {
    if (!containerEl) return;
    return observeChartWidth(containerEl, (nextWidth) => {
      measuredWidth = nextWidth;
    });
  });

  const seriesNames = $derived([...new Set(data.map((p) => p.series).filter((s): s is string => Boolean(s)))]);
  const visiblePoints = $derived(
    data.filter((p) => !p.series || !hiddenSeries.has(p.series)),
  );

  const width = $derived(measuredWidth > 0 ? Math.max(260, measuredWidth) : 480);
  const padding = { top: 16, right: 16, bottom: 32, left: 44 };
  const hoveredPoint = $derived(showTooltip && hoveredIndex !== null ? (visiblePoints[hoveredIndex] ?? null) : null);
  const innerWidth = $derived(width - padding.left - padding.right);
  const innerHeight = $derived(height - padding.top - padding.bottom);

  const xScaleInfo = $derived(
    createLinearAxisScale(visiblePoints.map((p) => p.x), [padding.left, padding.left + innerWidth], {
      includeZero: true,
      tickCount: 5,
    }),
  );
  const yScaleInfo = $derived(
    createLinearAxisScale(visiblePoints.map((p) => p.y), [padding.top + innerHeight, padding.top], {
      includeZero: true,
      tickCount: 5,
    }),
  );

  function scaleX(value: number): number {
    return xScaleInfo.scale(value);
  }

  function scaleY(value: number): number {
    return yScaleInfo.scale(value);
  }

  function pointColor(point: ScatterPoint): string {
    if (point.color) return point.color;
    if (point.series) {
      const idx = seriesNames.indexOf(point.series);
      return CHART_PALETTE[Math.max(0, idx) % CHART_PALETTE.length] ?? 'var(--primary)';
    }
    return 'var(--primary, currentColor)';
  }

  function toggleSeries(name: string): void {
    const next = new Set(hiddenSeries);
    if (next.has(name)) next.delete(name); else next.add(name);
    hiddenSeries = next;
  }

  function handlePointerMove(event: PointerEvent): void {
    if (!svgEl || visiblePoints.length === 0) return;
    const rect = svgEl.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    const svgX = ((event.clientX - rect.left) / rect.width) * width;
    const svgY = ((event.clientY - rect.top) / rect.height) * height;
    let bestIdx: number | null = null;
    let bestDist = 48 * 48;
    for (let i = 0; i < visiblePoints.length; i += 1) {
      const pt = visiblePoints[i];
      if (!pt) continue;
      const dx = scaleX(pt.x) - svgX;
      const dy = scaleY(pt.y) - svgY;
      const d2 = dx * dx + dy * dy;
      if (d2 < bestDist) {
        bestDist = d2;
        bestIdx = i;
      }
    }
    hoveredIndex = bestIdx;
  }

  const exportColumns = $derived([msg.category, xLabel ?? 'X', yLabel ?? 'Y']);
  const exportRows = $derived(
    visiblePoints.map((pt, i) => [pt.label ?? String(i + 1), pt.x, pt.y]),
  );
</script>

<div bind:this={containerEl} class={cn('svadmin-scatter-chart relative space-y-2', className)} data-svadmin-component="ScatterChart" data-slot="scatter-chart">
  {#if loading || error}
    <ChartStatusState {loading} {error} {locale} {height} />
  {:else}
    {#if (showLegend && seriesNames.length > 1) || showExport}
      <div class="flex flex-wrap items-center justify-between gap-2">
        {#if showLegend && seriesNames.length > 1}
          <div class="flex flex-wrap items-center gap-3 text-xs" data-chart-legend>
            {#each seriesNames as sName, idx (sName)}
              <button
                type="button"
                aria-pressed={!hiddenSeries.has(sName)}
                class="inline-flex items-center gap-1.5 rounded px-1.5 py-0.5 transition-opacity {hiddenSeries.has(sName) ? 'opacity-40 line-through' : 'hover:bg-muted'}"
                onclick={() => toggleSeries(sName)}
              >
                <span class="h-2.5 w-2.5 rounded-full" style:background-color={CHART_PALETTE[idx % CHART_PALETTE.length]}></span>
                <span>{sName}</span>
              </button>
            {/each}
          </div>
        {:else}
          <span></span>
        {/if}
        {#if showExport && data.length > 0}
          <ChartExportToolbar container={containerEl} columns={exportColumns} rows={exportRows} filename={exportFilename} {locale} />
        {/if}
      </div>
    {/if}

    <div class="relative w-full">
      <svg
        bind:this={svgEl}
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label={[yLabel ?? 'Y', xLabel ?? 'X'].join(' by ')}
        preserveAspectRatio="none"
        onpointermove={handlePointerMove}
        onpointerleave={() => (hoveredIndex = null)}
      >
        {#each yScaleInfo.ticks as tickVal (tickVal)}
          {@const gy = scaleY(tickVal)}
          <line x1={padding.left} y1={gy} x2={width - padding.right} y2={gy} stroke="var(--border, currentColor)" stroke-dasharray={tickVal === 0 ? 'none' : '3 3'} opacity={tickVal === 0 ? '0.8' : '0.45'} />
          <text x={padding.left - 6} y={gy + 3} text-anchor="end" fill="var(--muted-foreground, currentColor)" font-size="9">
            {formatChartNumberLocale(tickVal, locale)}
          </text>
        {/each}
        {#each xScaleInfo.ticks as tickVal (tickVal)}
          {@const gx = scaleX(tickVal)}
          <line x1={gx} y1={padding.top} x2={gx} y2={padding.top + innerHeight} stroke="var(--border, currentColor)" stroke-dasharray={tickVal === 0 ? 'none' : '3 3'} opacity={tickVal === 0 ? '0.8' : '0.45'} />
          <text x={gx} y={height - 14} text-anchor="middle" fill="var(--muted-foreground, currentColor)" font-size="9">
            {formatChartNumberLocale(tickVal, locale)}
          </text>
        {/each}
        <line x1={padding.left} y1={padding.top + innerHeight} x2={width - padding.right} y2={padding.top + innerHeight} stroke="var(--border, currentColor)" />
        <line x1={padding.left} y1={padding.top} x2={padding.left} y2={padding.top + innerHeight} stroke="var(--border, currentColor)" />

        {#if xLabel}<text x={width - padding.right} y={height - 6} text-anchor="end" fill="var(--muted-foreground, currentColor)" font-size="10">{xLabel}</text>{/if}
        {#if yLabel}<text x={padding.left - 6} y={padding.top + 8} text-anchor="end" fill="var(--muted-foreground, currentColor)" font-size="10">{yLabel}</text>{/if}

        {#if hoveredPoint}
          <line x1={scaleX(hoveredPoint.x)} y1={padding.top} x2={scaleX(hoveredPoint.x)} y2={padding.top + innerHeight} stroke="var(--muted-foreground)" stroke-width="1" stroke-dasharray="2 2" opacity="0.6" />
          <line x1={padding.left} y1={scaleY(hoveredPoint.y)} x2={width - padding.right} y2={scaleY(hoveredPoint.y)} stroke="var(--muted-foreground)" stroke-width="1" stroke-dasharray="2 2" opacity="0.6" />
        {/if}

        {#each visiblePoints as point, index (index)}
          <!-- svelte-ignore a11y_no_static_element_interactions -->
          <circle
            cx={scaleX(point.x)}
            cy={scaleY(point.y)}
            r={hoveredIndex === index ? pointRadius + 2 : pointRadius}
            fill={pointColor(point)}
            opacity={hoveredIndex === index ? '1' : '0.85'}
            class="cursor-pointer"
            onmouseenter={() => (hoveredIndex = index)}
            onmouseleave={() => (hoveredIndex = null)}
            onclick={() => onSelect?.(point, index)}
          >
            <title>{point.label ?? `${point.x}, ${point.y}`}</title>
          </circle>
        {/each}
      </svg>
      {#if data.length === 0}
        <p class="pointer-events-none absolute inset-0 flex items-center justify-center text-sm text-muted-foreground" data-chart-empty>{emptyText ?? msg.empty}</p>
      {/if}
    </div>
    {#if hoveredPoint}
      <ChartInteractiveOverlay
        visible
        x={scaleX(hoveredPoint.x)}
        y={scaleY(hoveredPoint.y)}
        containerWidth={width}
        title={hoveredPoint.label ?? `${xLabel ?? 'X'}: ${formatChartNumberLocale(hoveredPoint.x, locale)}`}
        items={[
          { name: xLabel ?? 'X', value: formatChartNumberLocale(hoveredPoint.x, locale), color: pointColor(hoveredPoint) },
          { name: yLabel ?? 'Y', value: formatChartNumberLocale(hoveredPoint.y, locale), color: pointColor(hoveredPoint) },
        ]}
        {locale}
      />
    {/if}
    <ChartDataTable columns={exportColumns} rows={exportRows} {locale} />
  {/if}
</div>

<style>
  .svadmin-scatter-chart { width: 100%; color: var(--foreground, currentColor); }
  .svadmin-scatter-chart svg { display: block; width: 100%; height: auto; }
</style>
