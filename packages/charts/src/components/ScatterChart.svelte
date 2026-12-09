<script lang="ts">
  import { cn, observeChartWidth } from './chart-utils.js';
  import { chartMessages, formatChartNumberLocale } from './chart-i18n.js';
  import { createValueAxisScale, type XAxisType, type YScaleType } from './chart-scales.js';
  import { CANVAS_FAST_PATH_THRESHOLD, shouldUseCanvasFastPath } from './chart-decimation.js';
  import { getChartConfigResolver, type ChartConfig } from './chart-config.js';
  import { observeChartRtl, resolveSeriesMeta, type ChartDir } from './chart-core-helpers.js';
  import {
    renderCanvasScatterCircles,
    resolveLabelRotationAngle,
    type LabelRotationOption,
  } from './cartesian-chart-helpers.js';
  import ChartInteractiveOverlay from './ChartInteractiveOverlay.svelte';
  import ChartLegendContent from './ChartLegendContent.svelte';
  import ChartStatusState from './ChartStatusState.svelte';
  import ChartExportToolbar from './ChartExportToolbar.svelte';
  import ChartDataTable from './ChartDataTable.svelte';

  export interface ScatterPoint {
    x: number;
    y: number;
    label?: string;
    series?: string;
    color?: string;
  }

  let {
    data = [],
    config: configProp,
    height = 220,
    pointRadius = 4,
    xLabel,
    yLabel,
    xAxisType = 'value',
    yScaleType = 'linear',
    includeZero = true,
    xDomain: xDomainProp,
    yDomain: yDomainProp,
    labelRotation,
    brush = false,
    brushMode = 'zoom',
    onBrushSelect,
    decimateThreshold = CANVAS_FAST_PATH_THRESHOLD,
    locale,
    dir,
    showTooltip = true,
    showLegend = true,
    showExport = false,
    showDataTable = false,
    exportFilename = 'scatter-chart',
    loading = false,
    error = null,
    emptyText,
    onretry,
    onSelect,
    class: className = '',
  }: {
    data: ScatterPoint[];
    config?: ChartConfig;
    height?: number;
    pointRadius?: number;
    xLabel?: string;
    yLabel?: string;
    xAxisType?: XAxisType;
    yScaleType?: YScaleType;
    includeZero?: boolean;
    xDomain?: readonly [number, number];
    yDomain?: readonly [number, number];
    labelRotation?: LabelRotationOption;
    brush?: boolean;
    brushMode?: 'zoom' | 'select';
    onBrushSelect?: (points: ScatterPoint[]) => void;
    decimateThreshold?: number;
    locale?: string;
    dir?: ChartDir;
    showTooltip?: boolean;
    showLegend?: boolean;
    showExport?: boolean;
    showDataTable?: boolean;
    exportFilename?: string;
    loading?: boolean;
    error?: string | boolean | Error | null;
    emptyText?: string;
    onretry?: () => void;
    onSelect?: (point: ScatterPoint, index: number) => void;
    class?: string;
  } = $props();

  const readContextConfig = getChartConfigResolver();
  const config = $derived(configProp ?? readContextConfig());
  const msg = $derived(chartMessages(locale));
  let containerEl = $state<HTMLElement | null>(null);
  let canvasEl = $state<HTMLCanvasElement | null>(null);
  let svgEl = $state<SVGSVGElement | null>(null);
  let tableOpen = $state(false);
  let measuredWidth = $state(0);
  let isRtl = $state(false);
  let hoveredIndex = $state<number | null>(null);
  let hiddenSeries = $state<Set<string>>(new Set());
  let zoomedXDomain = $state<[number, number] | null>(null);
  let zoomedYDomain = $state<[number, number] | null>(null);
  let selectedKeys = $state<Set<number>>(new Set());
  let brushBox = $state<{ x0: number; y0: number; x1: number; y1: number } | null>(null);

  $effect(() => {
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

  const seriesNames = $derived([...new Set(data.map((p) => p.series).filter((s): s is string => Boolean(s)))]);
  const basePoints = $derived(
    data.filter((p) => (!p.series || !hiddenSeries.has(p.series)) && Number.isFinite(p.x) && Number.isFinite(p.y)),
  );
  const visiblePoints = $derived.by(() => {
    const xDomain = zoomedXDomain;
    const yDomain = zoomedYDomain;
    if (!xDomain || !yDomain) return basePoints;
    return basePoints.filter(
      (p) => p.x >= xDomain[0] && p.x <= xDomain[1] && p.y >= yDomain[0] && p.y <= yDomain[1],
    );
  });
  const useCanvas = $derived(shouldUseCanvasFastPath(visiblePoints.length, decimateThreshold));

  const width = $derived(measuredWidth > 0 ? Math.max(260, measuredWidth) : 480);
  const padLeft = $derived(isRtl ? 16 : 44);
  const padRight = $derived(isRtl ? 44 : 16);
  const padTop = 16;
  const innerWidth = $derived(Math.max(60, width - padLeft - padRight));
  const rotationDeg = $derived(resolveLabelRotationAngle(labelRotation, 5, innerWidth));
  const padBottom = $derived(rotationDeg !== 0 ? 44 : 32);
  const innerHeight = $derived(Math.max(60, height - padTop - padBottom));
  const hoveredPoint = $derived(showTooltip && hoveredIndex !== null ? (visiblePoints[hoveredIndex] ?? null) : null);

  const effectiveXDomain = $derived(zoomedXDomain ?? xDomainProp);
  const effectiveYDomain = $derived(zoomedYDomain ?? yDomainProp);

  const xScaleInfo = $derived(
    createValueAxisScale(
      visiblePoints.map((p) => p.x),
      isRtl ? [padLeft + innerWidth, padLeft] : [padLeft, padLeft + innerWidth],
      { scaleType: 'linear', includeZero: zoomedXDomain ? false : includeZero, min: effectiveXDomain?.[0], max: effectiveXDomain?.[1], tickCount: 5 },
    ),
  );
  const yScaleInfo = $derived(
    createValueAxisScale(visiblePoints.map((p) => p.y), [padTop + innerHeight, padTop], {
      scaleType: yScaleType,
      includeZero: zoomedYDomain ? false : includeZero,
      min: effectiveYDomain?.[0],
      max: effectiveYDomain?.[1],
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
      return resolveSeriesMeta(config, point.series, Math.max(0, idx)).color;
    }
    return 'var(--primary, currentColor)';
  }

  function toggleSeries(name: string): void {
    const next = new Set(hiddenSeries);
    if (next.has(name)) next.delete(name); else next.add(name);
    hiddenSeries = next;
  }

  function clientToSvg(clientX: number, clientY: number): { svgX: number; svgY: number } | null {
    if (!svgEl) return null;
    const rect = svgEl.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    return {
      svgX: ((clientX - rect.left) / rect.width) * width,
      svgY: ((clientY - rect.top) / rect.height) * height,
    };
  }

  function handlePointerDown(event: PointerEvent): void {
    if (!brush) return;
    const pt = clientToSvg(event.clientX, event.clientY);
    if (!pt) return;
    brushBox = { x0: pt.svgX, y0: pt.svgY, x1: pt.svgX, y1: pt.svgY };
  }

  function handlePointerMove(event: PointerEvent): void {
    const pt = clientToSvg(event.clientX, event.clientY);
    if (!pt || visiblePoints.length === 0) return;
    if (brush && brushBox) {
      brushBox = { ...brushBox, x1: pt.svgX, y1: pt.svgY };
    }
    let bestIdx: number | null = null;
    let bestDist = 48 * 48;
    for (let i = 0; i < visiblePoints.length; i += 1) {
      const item = visiblePoints[i];
      if (!item) continue;
      const dx = scaleX(item.x) - pt.svgX;
      const dy = scaleY(item.y) - pt.svgY;
      const d2 = dx * dx + dy * dy;
      if (d2 < bestDist) {
        bestDist = d2;
        bestIdx = i;
      }
    }
    hoveredIndex = bestIdx;
  }

  function handlePointerUp(): void {
    if (brush && brushBox) {
      const minPxX = Math.min(brushBox.x0, brushBox.x1);
      const maxPxX = Math.max(brushBox.x0, brushBox.x1);
      const minPxY = Math.min(brushBox.y0, brushBox.y1);
      const maxPxY = Math.max(brushBox.y0, brushBox.y1);
      if (maxPxX - minPxX >= 6 && maxPxY - minPxY >= 6) {
        if (brushMode === 'select') {
          const picked: ScatterPoint[] = [];
          const nextKeys = new Set<number>();
          visiblePoints.forEach((p, idx) => {
            const px = scaleX(p.x);
            const py = scaleY(p.y);
            if (px >= minPxX && px <= maxPxX && py >= minPxY && py <= maxPxY) {
              picked.push(p);
              nextKeys.add(idx);
            }
          });
          selectedKeys = nextKeys;
          onBrushSelect?.(picked);
        } else {
          const vx0 = xScaleInfo.invert(minPxX);
          const vx1 = xScaleInfo.invert(maxPxX);
          const vy0 = yScaleInfo.invert(maxPxY);
          const vy1 = yScaleInfo.invert(minPxY);
          zoomedXDomain = [Math.min(vx0, vx1), Math.max(vx0, vx1)];
          zoomedYDomain = [Math.min(vy0, vy1), Math.max(vy0, vy1)];
        }
      }
    }
    brushBox = null;
  }

  $effect(() => {
    if (!useCanvas || !canvasEl) return;
    renderCanvasScatterCircles(
      canvasEl,
      visiblePoints.map((p) => ({
        x: scaleX(p.x),
        y: scaleY(p.y),
        r: pointRadius,
        color: pointColor(p),
        opacity: 0.82,
      })),
      width,
      height,
    );
  });

  const legendItems = $derived(
    seriesNames.map((sName, idx) => {
      const meta = resolveSeriesMeta(config, sName, idx);
      return { dataKey: sName, value: meta.label, color: meta.color };
    }),
  );

  const exportColumns = $derived([msg.category, xLabel ?? 'X', yLabel ?? 'Y']);
  const exportRows = $derived(
    visiblePoints.map((pt, i) => [pt.label ?? String(i + 1), pt.x, pt.y]),
  );
</script>

<div
  bind:this={containerEl}
  class={cn('svadmin-scatter-chart relative space-y-2', className)}
  data-svadmin-component="ScatterChart"
  data-slot="scatter-chart"
  data-canvas-fast-path={useCanvas ? 'true' : undefined}
  data-x-axis-type={xAxisType}
  data-rtl={isRtl ? 'true' : undefined}
  {dir}
>
  {#if loading || error || data.length === 0}
    <ChartStatusState {loading} {error} empty={data.length === 0} {emptyText} {onretry} {locale} {height} />
  {:else}
    {#if (showLegend && seriesNames.length > 1) || showExport || zoomedXDomain !== null}
      <div class="flex flex-wrap items-center justify-between gap-2">
        {#if showLegend && seriesNames.length > 1}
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
        <div class="flex items-center gap-1.5">
          {#if zoomedXDomain !== null}
            <button
              type="button"
              data-scatter-reset-zoom
              class="rounded border border-border px-2 py-0.5 text-[11px] text-muted-foreground hover:bg-muted"
              onclick={() => { zoomedXDomain = null; zoomedYDomain = null; }}
            >
              {msg.resetZoom}
            </button>
          {/if}
          {#if (showExport || showDataTable) && data.length > 0}
            <ChartExportToolbar container={containerEl} columns={exportColumns} rows={exportRows} filename={exportFilename} {locale} showExportButtons={showExport} showDataTableToggle={showDataTable} dataTableOpen={tableOpen} onToggleDataTable={(next) => { tableOpen = next; }} />
          {/if}
        </div>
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
        role="img"
        aria-label={[yLabel ?? 'Y', xLabel ?? 'X'].join(' by ')}
        preserveAspectRatio="none"
        onpointerdown={handlePointerDown}
        onpointermove={handlePointerMove}
        onpointerup={handlePointerUp}
        onpointerleave={() => { hoveredIndex = null; brushBox = null; }}
      >
        {#each yScaleInfo.ticks as tickVal (tickVal)}
          {@const gy = scaleY(tickVal)}
          <line x1={padLeft} y1={gy} x2={width - padRight} y2={gy} stroke="var(--border, currentColor)" stroke-dasharray={tickVal === 0 ? 'none' : '3 3'} opacity={tickVal === 0 ? '0.8' : '0.45'} />
          <text
            x={isRtl ? width - padRight + 6 : padLeft - 6}
            y={gy + 3}
            text-anchor={isRtl ? 'start' : 'end'}
            fill="var(--muted-foreground, currentColor)"
            font-size="9"
            class="tabular-nums"
          >
            {formatChartNumberLocale(tickVal, locale)}
          </text>
        {/each}
        {#each xScaleInfo.ticks as tickVal (tickVal)}
          {@const gx = scaleX(tickVal)}
          <line x1={gx} y1={padTop} x2={gx} y2={padTop + innerHeight} stroke="var(--border, currentColor)" stroke-dasharray={tickVal === 0 ? 'none' : '3 3'} opacity={tickVal === 0 ? '0.8' : '0.45'} />
          <text
            x={gx}
            y={rotationDeg !== 0 ? height - 18 : height - 14}
            text-anchor={rotationDeg < 0 ? 'end' : rotationDeg > 0 ? 'start' : 'middle'}
            transform={rotationDeg !== 0 ? `rotate(${rotationDeg} ${gx} ${height - 18})` : undefined}
            fill="var(--muted-foreground, currentColor)"
            font-size="9"
            class="tabular-nums"
          >
            {formatChartNumberLocale(tickVal, locale)}
          </text>
        {/each}
        <line x1={padLeft} y1={padTop + innerHeight} x2={width - padRight} y2={padTop + innerHeight} stroke="var(--border, currentColor)" />
        <line
          x1={isRtl ? width - padRight : padLeft}
          y1={padTop}
          x2={isRtl ? width - padRight : padLeft}
          y2={padTop + innerHeight}
          stroke="var(--border, currentColor)"
        />

        {#if xLabel}
          <text
            x={isRtl ? padLeft : width - padRight}
            y={height - 6}
            text-anchor={isRtl ? 'start' : 'end'}
            fill="var(--muted-foreground, currentColor)"
            font-size="10"
          >
            {xLabel}
          </text>
        {/if}
        {#if yLabel}
          <text
            x={isRtl ? width - padRight + 6 : padLeft - 6}
            y={padTop + 8}
            text-anchor={isRtl ? 'start' : 'end'}
            fill="var(--muted-foreground, currentColor)"
            font-size="10"
          >
            {yLabel}
          </text>
        {/if}

        {#if hoveredPoint}
          <line x1={scaleX(hoveredPoint.x)} y1={padTop} x2={scaleX(hoveredPoint.x)} y2={padTop + innerHeight} stroke="var(--muted-foreground)" stroke-width="1" stroke-dasharray="2 2" opacity="0.6" />
          <line x1={padLeft} y1={scaleY(hoveredPoint.y)} x2={width - padRight} y2={scaleY(hoveredPoint.y)} stroke="var(--muted-foreground)" stroke-width="1" stroke-dasharray="2 2" opacity="0.6" />
        {/if}

        {#if !useCanvas}
          {#each visiblePoints as point, index (index)}
            {@const isPicked = selectedKeys.has(index)}
            <circle
              cx={scaleX(point.x)}
              cy={scaleY(point.y)}
              r={hoveredIndex === index || isPicked ? pointRadius + 2 : pointRadius}
              fill={pointColor(point)}
              stroke={isPicked ? 'var(--foreground)' : 'none'}
              stroke-width={isPicked ? '1.5' : undefined}
              opacity={hoveredIndex === index || isPicked ? '1' : '0.85'}
              role="button"
              tabindex="0"
              aria-label={point.label ?? `${point.x}, ${point.y}`}
              class="cursor-pointer"
              onmouseenter={() => (hoveredIndex = index)}
              onmouseleave={() => (hoveredIndex = null)}
              onclick={() => onSelect?.(point, index)}
              onkeydown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onSelect?.(point, index);
                }
              }}
            >
              <title>{point.label ?? `${point.x}, ${point.y}`}</title>
            </circle>
          {/each}
        {/if}

        {#if brushBox}
          <rect
            data-scatter-brush-rect
            x={Math.min(brushBox.x0, brushBox.x1)}
            y={Math.min(brushBox.y0, brushBox.y1)}
            width={Math.max(2, Math.abs(brushBox.x1 - brushBox.x0))}
            height={Math.max(2, Math.abs(brushBox.y1 - brushBox.y0))}
            fill="var(--primary)"
            fill-opacity="0.14"
            stroke="var(--primary)"
            stroke-width="1"
          />
        {/if}
      </svg>
    </div>
    {#if hoveredPoint}
      <ChartInteractiveOverlay
        visible
        x={scaleX(hoveredPoint.x)}
        y={scaleY(hoveredPoint.y)}
        containerWidth={width}
        containerHeight={height}
        rtl={isRtl}
        {config}
        title={hoveredPoint.label ?? `${xLabel ?? 'X'}: ${formatChartNumberLocale(hoveredPoint.x, locale)}`}
        items={[
          { name: xLabel ?? 'X', value: formatChartNumberLocale(hoveredPoint.x, locale), color: pointColor(hoveredPoint) },
          { name: yLabel ?? 'Y', value: formatChartNumberLocale(hoveredPoint.y, locale), color: pointColor(hoveredPoint) },
        ]}
        {locale}
      />
    {/if}
    {#if !tableOpen}<ChartDataTable columns={exportColumns} rows={exportRows} {locale} />{/if}
  {/if}
</div>

<style>
  .svadmin-scatter-chart { width: 100%; color: var(--foreground, currentColor); }
  .svadmin-scatter-chart svg { display: block; width: 100%; height: auto; }
</style>
