<script lang="ts">
  import { observeChartWidth } from './chart-utils.js';
  import { chartMessages, formatChartNumberLocale } from './chart-i18n.js';
  import { createValueAxisScale, scaleSqrt, type YScaleType } from './chart-scales.js';
  import { CANVAS_FAST_PATH_THRESHOLD, shouldUseCanvasFastPath } from './chart-decimation.js';
  import { getChartConfigResolver, resolveChartSeriesColor, type ChartConfig } from './chart-config.js';
  import { observeChartRtl, type ChartDir } from './chart-core-helpers.js';
  import { renderCanvasScatterCircles } from './cartesian-chart-helpers.js';
  import ChartInteractiveOverlay from './ChartInteractiveOverlay.svelte';
  import ChartLegendContent from './ChartLegendContent.svelte';
  import ChartStatusState from './ChartStatusState.svelte';
  import ChartExportToolbar from './ChartExportToolbar.svelte';
  import ChartDataTable from './ChartDataTable.svelte';

  export interface BubbleDatum {
    label: string;
    x: number;
    y: number;
    size: number;
    color?: string;
  }

  let {
    data = [],
    config: configProp,
    width = 480,
    height = 240,
    yScaleType = 'linear',
    includeZero = true,
    yDomain: yDomainProp,
    brush = false,
    brushMode = 'zoom',
    onBrushSelect,
    decimateThreshold = CANVAS_FAST_PATH_THRESHOLD,
    locale,
    dir,
    showLegend = true,
    showTooltip = true,
    showExport = false,
    exportFilename = 'bubble-chart',
    loading = false,
    error = null,
    emptyText,
    onretry,
    class: className = '',
  }: {
    data?: BubbleDatum[];
    config?: ChartConfig;
    width?: number;
    height?: number;
    yScaleType?: YScaleType;
    includeZero?: boolean;
    yDomain?: readonly [number, number];
    brush?: boolean;
    brushMode?: 'zoom' | 'select';
    onBrushSelect?: (points: BubbleDatum[]) => void;
    decimateThreshold?: number;
    locale?: string;
    dir?: ChartDir;
    showLegend?: boolean;
    showTooltip?: boolean;
    showExport?: boolean;
    exportFilename?: string;
    loading?: boolean;
    error?: string | boolean | Error | null;
    emptyText?: string;
    onretry?: () => void;
    class?: string;
  } = $props();

  const readContextConfig = getChartConfigResolver();
  const config = $derived(configProp ?? readContextConfig());
  const msg = $derived(chartMessages(locale));

  let containerEl = $state<HTMLElement | null>(null);
  let canvasEl = $state<HTMLCanvasElement | null>(null);
  let svgEl = $state<SVGSVGElement | null>(null);
  let measuredWidth = $state(0);
  let isRtl = $state(false);
  let hoveredIndex = $state<number | null>(null);
  let hiddenLabels = $state<Set<string>>(new Set());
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

  const baseData = $derived(data.filter((d) => !hiddenLabels.has(d.label)));
  const visibleData = $derived.by(() => {
    const xDomain = zoomedXDomain;
    const yDomain = zoomedYDomain;
    if (!xDomain || !yDomain) return baseData;
    return baseData.filter(
      (d) => d.x >= xDomain[0] && d.x <= xDomain[1] && d.y >= yDomain[0] && d.y <= yDomain[1],
    );
  });
  const useCanvas = $derived(shouldUseCanvasFastPath(visibleData.length, decimateThreshold));

  const renderWidth = $derived(measuredWidth > 0 ? Math.max(240, measuredWidth) : width);
  const pad = $derived({ top: 18, right: isRtl ? 44 : 24, bottom: 28, left: isRtl ? 24 : 44 });
  const iw = $derived(Math.max(40, renderWidth - pad.left - pad.right));
  const ih = $derived(Math.max(40, height - pad.top - pad.bottom));
  const xScaleInfo = $derived(
    createValueAxisScale(visibleData.map((d) => d.x), isRtl ? [pad.left + iw, pad.left] : [pad.left, pad.left + iw], {
      scaleType: 'linear',
      includeZero: zoomedXDomain ? false : includeZero,
      min: zoomedXDomain?.[0],
      max: zoomedXDomain?.[1],
      tickCount: 5,
    }),
  );
  const yScaleInfo = $derived(
    createValueAxisScale(visibleData.map((d) => d.y), [pad.top + ih, pad.top], {
      scaleType: yScaleType,
      includeZero: zoomedYDomain ? false : includeZero,
      min: zoomedYDomain?.[0] ?? yDomainProp?.[0],
      max: zoomedYDomain?.[1] ?? yDomainProp?.[1],
      tickCount: 5,
    }),
  );
  const maxS = $derived(Math.max(1, ...visibleData.map((d) => Math.max(0, d.size))));
  const radiusScale = $derived(scaleSqrt().domain([0, maxS]).range([4, 22]));
  const hoveredBubble = $derived(showTooltip && hoveredIndex !== null ? (visibleData[hoveredIndex] ?? null) : null);
  const hoveredColor = $derived(
    hoveredBubble?.color ?? (hoveredBubble ? resolveChartSeriesColor(config, hoveredBubble.label, hoveredIndex ?? 0) : undefined),
  );
  const legendItems = $derived(
    data.map((d, i) => ({
      dataKey: d.label,
      value: d.label,
      color: d.color ?? resolveChartSeriesColor(config, d.label, i),
    })),
  );
  const exportColumns = $derived([msg.category, 'X', 'Y', msg.value]);
  const exportRows = $derived(visibleData.map((d) => [d.label, d.x, d.y, d.size]));

  function toggleLabel(key: string): void {
    const next = new Set(hiddenLabels);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    hiddenLabels = next;
  }

  function clientToSvg(clientX: number, clientY: number): { svgX: number; svgY: number } | null {
    if (!svgEl) return null;
    const rect = svgEl.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return null;
    return {
      svgX: ((clientX - rect.left) / rect.width) * renderWidth,
      svgY: ((clientY - rect.top) / rect.height) * height,
    };
  }

  function handlePointerDown(event: PointerEvent): void {
    if (!brush) return;
    const pt = clientToSvg(event.clientX, event.clientY);
    if (pt) brushBox = { x0: pt.svgX, y0: pt.svgY, x1: pt.svgX, y1: pt.svgY };
  }

  function handlePointerMove(event: PointerEvent): void {
    if (!brush || !brushBox) return;
    const pt = clientToSvg(event.clientX, event.clientY);
    if (pt) brushBox = { ...brushBox, x1: pt.svgX, y1: pt.svgY };
  }

  function handlePointerUp(): void {
    if (brush && brushBox) {
      const minPxX = Math.min(brushBox.x0, brushBox.x1);
      const maxPxX = Math.max(brushBox.x0, brushBox.x1);
      const minPxY = Math.min(brushBox.y0, brushBox.y1);
      const maxPxY = Math.max(brushBox.y0, brushBox.y1);
      if (maxPxX - minPxX >= 6 && maxPxY - minPxY >= 6) {
        if (brushMode === 'select') {
          const picked: BubbleDatum[] = [];
          const nextKeys = new Set<number>();
          visibleData.forEach((d, idx) => {
            const cx = xScaleInfo.scale(d.x);
            const cy = yScaleInfo.scale(d.y);
            if (cx >= minPxX && cx <= maxPxX && cy >= minPxY && cy <= maxPxY) {
              picked.push(d);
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
      visibleData.map((d, i) => ({
        x: xScaleInfo.scale(d.x),
        y: yScaleInfo.scale(d.y),
        r: radiusScale(Math.max(0, d.size)),
        color: d.color ?? resolveChartSeriesColor(config, d.label, i),
        opacity: 0.72,
      })),
      renderWidth,
      height,
    );
  });
</script>

<div
  bind:this={containerEl}
  class="relative w-full {className}"
  data-svadmin-component="BubbleChart"
  data-canvas-fast-path={useCanvas ? 'true' : undefined}
  data-rtl={isRtl ? 'true' : undefined}
  {dir}
>
  {#if loading || error || data.length === 0}
    <ChartStatusState {loading} {error} empty={data.length === 0} {emptyText} {onretry} {locale} {height} />
  {:else}
    {#if showExport || zoomedXDomain !== null}
      <div class="mb-1 flex w-full items-center justify-end gap-1.5">
        {#if zoomedXDomain !== null}
          <button
            type="button"
            data-bubble-reset-zoom
            class="rounded border border-border px-2 py-0.5 text-[11px] text-muted-foreground hover:bg-muted"
            onclick={() => { zoomedXDomain = null; zoomedYDomain = null; }}
          >
            {msg.resetZoom}
          </button>
        {/if}
        {#if showExport}
          <ChartExportToolbar container={containerEl} columns={exportColumns} rows={exportRows} filename={exportFilename} {locale} />
        {/if}
      </div>
    {/if}
    <div class="relative w-full">
      {#if useCanvas}
        <canvas bind:this={canvasEl} width={renderWidth} {height} class="pointer-events-none absolute inset-0 h-full w-full"></canvas>
      {/if}
      <svg
        bind:this={svgEl}
        viewBox={`0 0 ${renderWidth} ${height}`}
        class="h-auto w-full"
        role="img"
        aria-label="Bubble chart"
        onpointerdown={handlePointerDown}
        onpointermove={handlePointerMove}
        onpointerup={handlePointerUp}
        onpointerleave={() => { brushBox = null; }}
      >
        {#each yScaleInfo.ticks as tickVal (tickVal)}
          {@const gy = yScaleInfo.scale(tickVal)}
          <line x1={pad.left} y1={gy} x2={pad.left + iw} y2={gy} stroke="var(--border)" stroke-dasharray={tickVal === 0 ? 'none' : '3 3'} opacity={tickVal === 0 ? '0.8' : '0.45'} />
          <text
            x={isRtl ? pad.left + iw + 6 : pad.left - 6}
            y={gy + 3}
            text-anchor={isRtl ? 'start' : 'end'}
            fill="var(--muted-foreground)"
            font-size="9"
          >
            {formatChartNumberLocale(tickVal, locale)}
          </text>
        {/each}
        {#each xScaleInfo.ticks as tickVal (tickVal)}
          {@const gx = xScaleInfo.scale(tickVal)}
          <line x1={gx} y1={pad.top} x2={gx} y2={pad.top + ih} stroke="var(--border)" stroke-dasharray={tickVal === 0 ? 'none' : '3 3'} opacity={tickVal === 0 ? '0.8' : '0.45'} />
          <text x={gx} y={height - 10} text-anchor="middle" fill="var(--muted-foreground)" font-size="9">{formatChartNumberLocale(tickVal, locale)}</text>
        {/each}
        <line x1={pad.left} y1={pad.top + ih} x2={pad.left + iw} y2={pad.top + ih} stroke="var(--border)" />
        <line x1={isRtl ? pad.left + iw : pad.left} y1={pad.top} x2={isRtl ? pad.left + iw : pad.left} y2={pad.top + ih} stroke="var(--border)" />
        {#if !useCanvas}
          {#each visibleData as d, i (d.label + i)}
            {@const cx = xScaleInfo.scale(d.x)}
            {@const cy = yScaleInfo.scale(d.y)}
            {@const r = radiusScale(Math.max(0, d.size))}
            {@const color = d.color ?? resolveChartSeriesColor(config, d.label, i)}
            {@const isPicked = selectedKeys.has(i)}
            <!-- svelte-ignore a11y_no_static_element_interactions -->
            <circle
              {cx}
              {cy}
              r={hoveredIndex === i || isPicked ? r + 2 : r}
              fill={color}
              fill-opacity={hoveredIndex === i || isPicked ? '0.92' : '0.72'}
              stroke={isPicked ? 'var(--foreground)' : 'var(--background)'}
              stroke-width="1.5"
              onmouseenter={() => (hoveredIndex = i)}
              onmouseleave={() => (hoveredIndex = null)}
            >
              <title>{d.label}: ({d.x}, {d.y}) · {d.size}</title>
            </circle>
          {/each}
        {/if}
        {#if brushBox}
          <rect
            data-bubble-brush-rect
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
    {#if hoveredBubble}
      <ChartInteractiveOverlay
        visible
        x={xScaleInfo.scale(hoveredBubble.x)}
        y={yScaleInfo.scale(hoveredBubble.y)}
        containerWidth={renderWidth}
        containerHeight={height}
        rtl={isRtl}
        {config}
        title={hoveredBubble.label}
        items={[
          { name: 'X / Y', value: `${formatChartNumberLocale(hoveredBubble.x, locale)}, ${formatChartNumberLocale(hoveredBubble.y, locale)}`, color: hoveredColor },
          { name: msg.actual, dataKey: hoveredBubble.label, value: formatChartNumberLocale(hoveredBubble.size, locale), color: hoveredColor },
        ]}
        {locale}
      />
    {/if}
    {#if showLegend}
      <ChartLegendContent
        payload={legendItems}
        {config}
        hiddenKeys={hiddenLabels}
        onToggle={toggleLabel}
        {locale}
        {dir}
      />
    {/if}
    <ChartDataTable columns={exportColumns} rows={exportRows} {locale} />
  {/if}
</div>
