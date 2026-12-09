<script lang="ts">
  import { observeChartWidth } from './chart-utils.js';
  import { chartMessages, formatChartNumberLocale } from './chart-i18n.js';
  import { mapCartesianX, observeChartRtl, type ChartDir } from './chart-core-helpers.js';
  import ChartInteractiveOverlay from './ChartInteractiveOverlay.svelte';
  import ChartStatusState from './ChartStatusState.svelte';
  import ChartExportToolbar from './ChartExportToolbar.svelte';
  import ChartDataTable from './ChartDataTable.svelte';
  import { CANVAS_FAST_PATH_THRESHOLD, shouldUseCanvasFastPath } from './chart-decimation.js';
  import { configureDprCanvas, drawCanvasRects } from './chart-canvas-helpers.js';

  let {
    values = [],
    bins = 6,
    width = 480,
    height = 220,
    locale,
    dir,
    showTooltip = true,
    showExport = false,
    showDataTable = false,
    exportFilename = 'histogram-chart',
    loading = false,
    error = null,
    emptyText,
    onretry,
    class: className = '',
  }: {
    values?: number[];
    bins?: number;
    width?: number;
    height?: number;
    locale?: string;
    dir?: ChartDir;
    showTooltip?: boolean;
    showExport?: boolean;
    showDataTable?: boolean;
    exportFilename?: string;
    loading?: boolean;
    error?: string | boolean | Error | null;
    emptyText?: string;
    onretry?: () => void;
    class?: string;
  } = $props();

  const msg = $derived(chartMessages(locale));

  let containerEl = $state<HTMLElement | null>(null);
  let canvasEl = $state<HTMLCanvasElement | null>(null);
  let tableOpen = $state(false);
  let measuredWidth = $state(0);
  let isRtl = $state(false);
  let hoveredIndex = $state<number | null>(null);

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

  const renderWidth = $derived(measuredWidth > 0 ? Math.max(240, measuredWidth) : width);
  const pad = $derived({ top: 16, right: isRtl ? 32 : 16, bottom: 28, left: isRtl ? 16 : 32 });
  const iw = $derived(Math.max(40, renderWidth - pad.left - pad.right));
  const ih = $derived(Math.max(40, height - pad.top - pad.bottom));

  const histogram = $derived.by(() => {
    if (values.length === 0) return [];
    const safeBins = Math.max(1, bins);
    const min = Math.min(...values);
    const max = Math.max(...values);
    const step = (max - min || 1) / safeBins;
    const counts = Array.from({ length: safeBins }, () => 0);
    for (const v of values) {
      const idx = Math.min(safeBins - 1, Math.floor((v - min) / step));
      counts[idx] = (counts[idx] ?? 0) + 1;
    }
    return counts.map((count, i) => ({
      count,
      label: `${Math.round(min + i * step)}`,
    }));
  });
  const maxCount = $derived(Math.max(1, ...histogram.map((b) => b.count)));
  const binW = $derived(histogram.length ? iw / histogram.length : iw);
  const useCanvas = $derived(shouldUseCanvasFastPath(values.length, CANVAS_FAST_PATH_THRESHOLD));
  const hoveredBin = $derived(showTooltip && hoveredIndex !== null ? (histogram[hoveredIndex] ?? null) : null);
  const exportColumns = $derived([msg.category, msg.count]);
  const exportRows = $derived(histogram.map((b) => [b.label, b.count]));

  function handleKeydown(event: KeyboardEvent): void {
    if (histogram.length === 0) return;
    const forwardKey = isRtl ? 'ArrowLeft' : 'ArrowRight';
    const backwardKey = isRtl ? 'ArrowRight' : 'ArrowLeft';
    if (event.key === forwardKey) {
      event.preventDefault();
      hoveredIndex = hoveredIndex === null ? 0 : Math.min(histogram.length - 1, hoveredIndex + 1);
    } else if (event.key === backwardKey) {
      event.preventDefault();
      hoveredIndex = hoveredIndex === null ? histogram.length - 1 : Math.max(0, hoveredIndex - 1);
    } else if (event.key === 'Home') {
      event.preventDefault();
      hoveredIndex = 0;
    } else if (event.key === 'End') {
      event.preventDefault();
      hoveredIndex = histogram.length - 1;
    }
  }

  $effect(() => {
    if (!useCanvas || !canvasEl || tableOpen || loading || error || histogram.length === 0) return;
    const ctx = configureDprCanvas(canvasEl, renderWidth, height);
    if (!ctx) return;
    const bw = Math.max(4, binW - 2);
    drawCanvasRects(
      ctx,
      canvasEl,
      histogram.map((b, i) => {
        const h = (b.count / maxCount) * ih;
        const cx = mapCartesianX((i + 0.5) / Math.max(1, histogram.length), pad.left, iw, isRtl);
        return { x: cx - bw / 2, y: pad.top + ih - h, width: bw, height: h, color: 'var(--chart-3)' };
      }),
    );
  });
</script>

<div bind:this={containerEl} class="relative w-full {className}" data-svadmin-component="HistogramChart" data-rtl={isRtl ? 'true' : undefined} {dir}>
  {#if loading || error || histogram.length === 0}
    <ChartStatusState {loading} {error} empty={histogram.length === 0} {emptyText} {onretry} {locale} {height} />
  {:else}
    {#if showExport || showDataTable}
      <div class="mb-1 flex w-full justify-end">
        <ChartExportToolbar container={containerEl} columns={exportColumns} rows={exportRows} filename={exportFilename} {locale} showExportButtons={showExport} showDataTableToggle={showDataTable} dataTableOpen={tableOpen} onToggleDataTable={(next) => { tableOpen = next; }} />
      </div>
    {/if}
    {#if tableOpen}
      <ChartDataTable columns={exportColumns} rows={exportRows} {locale} visible={true} />
    {/if}
    <div class="relative w-full {tableOpen ? 'hidden' : ''}">
      {#if useCanvas}
        <canvas bind:this={canvasEl} width={renderWidth} {height} class="pointer-events-none absolute inset-0 h-full w-full"></canvas>
      {/if}
    <svg viewBox={`0 0 ${renderWidth} ${height}`} class="h-auto w-full" role="group" aria-label="Histogram chart">
      {#each histogram as b, i (i)}
        {@const h = (b.count / maxCount) * ih}
        {@const cx = mapCartesianX((i + 0.5) / Math.max(1, histogram.length), pad.left, iw, isRtl)}
        {@const bw = Math.max(4, binW - 2)}
        {@const x = cx - bw / 2}
        {#if !useCanvas}
        <rect
          {x}
          y={pad.top + ih - h}
          width={bw}
          height={h}
          fill="var(--chart-3)"
          fill-opacity={hoveredIndex === i ? '1' : '0.85'}
          rx="2"
          role="button"
          tabindex="0"
          aria-label="{b.label}: {b.count}"
          class="cursor-pointer outline-none"
          onfocus={() => (hoveredIndex = i)}
          onmouseenter={() => (hoveredIndex = i)}
          onmouseleave={() => (hoveredIndex = null)}
          onkeydown={handleKeydown}
        >
          <title>{b.label}: {b.count}</title>
        </rect>
        {/if}
        <text x={cx} y={height - 8} text-anchor="middle" fill="var(--muted-foreground)" font-size="9" class="tabular-nums">{b.label}</text>
      {/each}
    </svg>
    </div>
    {#if hoveredBin}
      <ChartInteractiveOverlay
        visible
        x={hoveredIndex !== null ? mapCartesianX((hoveredIndex + 0.5) / Math.max(1, histogram.length), pad.left, iw, isRtl) : renderWidth / 2}
        y={16}
        containerWidth={renderWidth}
        rtl={isRtl}
        title={`Bin ${hoveredBin.label}+`}
        items={[{ name: msg.count, value: formatChartNumberLocale(hoveredBin.count, locale), color: 'var(--chart-3)' }]}
        {locale}
      />
    {/if}
    {#if !tableOpen}<ChartDataTable columns={exportColumns} rows={exportRows} {locale} />{/if}
  {/if}
</div>
