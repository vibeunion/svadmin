<script lang="ts">
  import ChartInteractiveOverlay from './ChartInteractiveOverlay.svelte';
  import ChartStatusState from './ChartStatusState.svelte';
  import ChartExportToolbar from './ChartExportToolbar.svelte';
  import ChartDataTable from './ChartDataTable.svelte';
  import { CANVAS_FAST_PATH_THRESHOLD, shouldUseCanvasFastPath } from './chart-decimation.js';
  import { configureDprCanvas, drawCanvasRects, type CanvasRectSpec } from './chart-canvas-helpers.js';
  import { getChartConfigResolver, resolveChartSeriesColor, type ChartConfig } from './chart-config.js';
  import { observeChartRtl, type ChartDir } from './chart-core-helpers.js';
  import { observeChartWidth } from './chart-utils.js';
  import { chartMessages, formatChartNumberLocale } from './chart-i18n.js';

  interface Cell {
    x: string;
    y: string;
    value: number;
  }

  interface Props {
    data: Cell[];
    config?: ChartConfig;
    xLabels?: string[];
    yLabels?: string[];
    cellSize?: number;
    gap?: number;
    max?: number;
    format?: (value: number) => string;
    showTooltip?: boolean;
    showExport?: boolean;
    showDataTable?: boolean;
    exportFilename?: string;
    loading?: boolean;
    error?: string | boolean | Error | null;
    emptyText?: string;
    onretry?: () => void;
    locale?: string;
    dir?: ChartDir;
    onSelect?: (cell: Cell) => void;
    class?: string;
  }

  let {
    data = [],
    config: configProp,
    xLabels,
    yLabels,
    cellSize = 36,
    gap = 4,
    max,
    format,
    showTooltip = true,
    showExport = false,
    showDataTable = false,
    exportFilename = 'heatmap-chart',
    loading = false,
    error = null,
    emptyText,
    onretry,
    locale,
    dir,
    onSelect,
    class: className = '',
  }: Props = $props();

  const readContextConfig = getChartConfigResolver();
  const config = $derived(configProp ?? readContextConfig());
  const msg = $derived(chartMessages(locale));
  const fmt = $derived(format ?? ((value: number) => formatChartNumberLocale(value, locale)));
  const primaryColor = $derived(resolveChartSeriesColor(config, 'value', 0));
  let containerEl = $state<HTMLElement | null>(null);
  let canvasEl = $state<HTMLCanvasElement | null>(null);
  let tableOpen = $state(false);
  let measuredWidth = $state(0);
  let isRtl = $state(false);
  let hoveredCell = $state<{ x: string; y: string; value: number | undefined } | null>(null);
  let pointerPos = $state<{ x: number; y: number }>({ x: 100, y: 20 });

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

  const xs = $derived(xLabels ?? [...new Set(data.map((cell) => cell.x))]);
  const ys = $derived(yLabels ?? [...new Set(data.map((cell) => cell.y))]);
  const ceiling = $derived(max ?? Math.max(...data.map((cell) => cell.value), 1));
  const labelSpace = 72;
  const effectiveCellSize = $derived.by(() => {
    if (measuredWidth <= 0 || xs.length === 0) return cellSize;
    const fitted = Math.floor((measuredWidth - labelSpace - xs.length * gap) / xs.length);
    return Math.max(18, Math.min(cellSize, fitted));
  });
  const width = $derived(labelSpace + xs.length * (effectiveCellSize + gap));
  const height = $derived(ys.length * (effectiveCellSize + gap) + 24);
  const useCanvas = $derived(shouldUseCanvasFastPath(data.length, CANVAS_FAST_PATH_THRESHOLD));

  function cellValue(x: string, y: string) {
    return data.find((cell) => cell.x === x && cell.y === y)?.value;
  }

  const exportColumns = $derived([msg.category, ...xs]);
  const exportRows = $derived(
    ys.map((y) => [y, ...xs.map((x) => cellValue(x, y) ?? 0)]),
  );

  $effect(() => {
    if (!useCanvas || !canvasEl || tableOpen || loading || error || xs.length === 0 || ys.length === 0) return;
    const ctx = configureDprCanvas(canvasEl, width, height);
    if (!ctx) return;
    const valMap = new Map<string, number>();
    for (const c of data) valMap.set(`${c.x}\0${c.y}`, c.value);
    const rects: CanvasRectSpec[] = [];
    for (let yi = 0; yi < ys.length; yi += 1) {
      const y = ys[yi] ?? '';
      for (let xi = 0; xi < xs.length; xi += 1) {
        const x = xs[xi] ?? '';
        const value = valMap.get(`${x}\0${y}`);
        const colIdx = isRtl ? xs.length - 1 - xi : xi;
        const cellX = (isRtl ? 0 : labelSpace) + colIdx * (effectiveCellSize + gap);
        rects.push({
          x: cellX,
          y: 20 + yi * (effectiveCellSize + gap),
          width: effectiveCellSize,
          height: effectiveCellSize,
          color: primaryColor,
          alpha: value === undefined ? 0.04 : 0.12 + 0.88 * Math.max(0, Math.min(1, value / (ceiling || 1))),
        });
      }
    }
    drawCanvasRects(ctx, canvasEl, rects);
  });
</script>

<div bind:this={containerEl} class="relative inline-flex max-w-full flex-col items-start gap-2 {className}" data-svadmin-component="HeatmapChart" data-rtl={isRtl ? 'true' : undefined} {dir}>
  {#if loading || error || xs.length === 0 || ys.length === 0}
    <ChartStatusState {loading} {error} empty={xs.length === 0 || ys.length === 0} {emptyText} {onretry} {locale} height={180} />
  {:else}
    {#if showExport || showDataTable}
      <div class="flex w-full justify-end">
        <ChartExportToolbar container={containerEl} columns={exportColumns} rows={exportRows} filename={exportFilename} {locale} showExportButtons={showExport} showDataTableToggle={showDataTable} dataTableOpen={tableOpen} onToggleDataTable={(next) => { tableOpen = next; }} />
      </div>
    {/if}
    {#if tableOpen}
      <ChartDataTable columns={exportColumns} rows={exportRows} {locale} visible={true} />
    {/if}
    <div class="relative max-w-full {tableOpen ? 'hidden' : ''}">
      {#if useCanvas}
        <canvas bind:this={canvasEl} {width} {height} class="pointer-events-none absolute inset-0 h-full w-full"></canvas>
      {/if}
    <svg
      viewBox="0 0 {width} {height}"
      {width}
      {height}
      class="h-auto max-w-full"
      role="img"
      aria-label="Heatmap"
      onpointermove={(e) => {
        if (!containerEl) return;
        const rect = containerEl.getBoundingClientRect();
        pointerPos = { x: e.clientX - rect.left, y: e.clientY - rect.top };
      }}
    >
      {#each xs as x, xi (x)}
        {@const colIdx = isRtl ? xs.length - 1 - xi : xi}
        {@const cellX = (isRtl ? 0 : labelSpace) + colIdx * (effectiveCellSize + gap)}
        <text x={cellX + effectiveCellSize / 2} y={12} text-anchor="middle" fill="var(--muted-foreground)" font-size="10">
          {x}
        </text>
      {/each}
      {#each ys as y, yi (y)}
        <text
          x={isRtl ? width - labelSpace + 8 : labelSpace - 8}
          y={20 + yi * (effectiveCellSize + gap) + effectiveCellSize / 2}
          text-anchor={isRtl ? 'start' : 'end'}
          dominant-baseline="middle"
          fill="var(--muted-foreground)"
          font-size="10"
        >
          {y}
        </text>
        {#if !useCanvas}
        {#each xs as x, xi (x)}
          {@const value = cellValue(x, y)}
          {@const isHovered = hoveredCell?.x === x && hoveredCell?.y === y}
          {@const colIdx = isRtl ? xs.length - 1 - xi : xi}
          {@const cellX = (isRtl ? 0 : labelSpace) + colIdx * (effectiveCellSize + gap)}
          <rect
            x={cellX}
            y={20 + yi * (effectiveCellSize + gap)}
            width={effectiveCellSize}
            height={effectiveCellSize}
            rx="4"
            fill={primaryColor}
            fill-opacity={value === undefined ? 0.04 : 0.12 + 0.88 * Math.max(0, Math.min(1, value / (ceiling || 1)))}
            stroke={isHovered ? 'var(--foreground)' : 'var(--border)'}
            stroke-width={isHovered ? '1.5' : '0.5'}
            role="button"
            tabindex="0"
            aria-label="{y} / {x}: {value === undefined ? '—' : fmt(value)}"
            class="cursor-pointer"
            onmouseenter={() => (hoveredCell = { x, y, value })}
            onmouseleave={() => (hoveredCell = null)}
            onclick={() => { if (value !== undefined) onSelect?.({ x, y, value }); }}
            onkeydown={(e) => {
              if ((e.key === 'Enter' || e.key === ' ') && value !== undefined) {
                e.preventDefault();
                onSelect?.({ x, y, value });
              }
            }}
          >
            <title>{y} / {x}: {value === undefined ? '—' : fmt(value)}</title>
          </rect>
        {/each}
        {/if}
      {/each}
    </svg>
    </div>
    {#if showTooltip && hoveredCell}
      <ChartInteractiveOverlay
        visible
        x={pointerPos.x}
        y={pointerPos.y}
        containerWidth={width}
        containerHeight={height}
        rtl={isRtl}
        {config}
        title="{hoveredCell.y} / {hoveredCell.x}"
        items={[
          { name: msg.value, dataKey: 'value', value: hoveredCell.value === undefined ? '—' : fmt(hoveredCell.value), color: primaryColor },
        ]}
        {locale}
      />
    {/if}
    <div class="flex items-center gap-2 text-[10px] text-muted-foreground">
      <span>{msg.low}</span>
      <span class="flex overflow-hidden rounded-sm">
        {#each [0.15, 0.35, 0.55, 0.75, 1] as opacity (opacity)}
          <span class="h-2.5 w-5" style:background-color={primaryColor} style="opacity: {opacity};"></span>
        {/each}
      </span>
      <span>{msg.high}</span>
    </div>
    {#if !tableOpen}<ChartDataTable columns={exportColumns} rows={exportRows} {locale} />{/if}
  {/if}
</div>
