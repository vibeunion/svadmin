<script lang="ts">
  import { observeChartWidth } from './chart-utils.js';
  import { chartMessages, formatChartNumberLocale } from './chart-i18n.js';
  import { mapCartesianX, observeChartRtl, type ChartDir } from './chart-core-helpers.js';
  import ChartInteractiveOverlay from './ChartInteractiveOverlay.svelte';
  import ChartStatusState from './ChartStatusState.svelte';
  import ChartExportToolbar from './ChartExportToolbar.svelte';
  import ChartDataTable from './ChartDataTable.svelte';

  let {
    values = [],
    bins = 6,
    width = 480,
    height = 220,
    locale,
    dir,
    showTooltip = true,
    showExport = false,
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
    exportFilename?: string;
    loading?: boolean;
    error?: string | boolean | Error | null;
    emptyText?: string;
    onretry?: () => void;
    class?: string;
  } = $props();

  const msg = $derived(chartMessages(locale));

  let containerEl = $state<HTMLElement | null>(null);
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
  const hoveredBin = $derived(showTooltip && hoveredIndex !== null ? (histogram[hoveredIndex] ?? null) : null);
  const exportColumns = $derived([msg.category, msg.count]);
  const exportRows = $derived(histogram.map((b) => [b.label, b.count]));
</script>

<div bind:this={containerEl} class="relative w-full {className}" data-svadmin-component="HistogramChart" data-rtl={isRtl ? 'true' : undefined} {dir}>
  {#if loading || error || histogram.length === 0}
    <ChartStatusState {loading} {error} empty={histogram.length === 0} {emptyText} {onretry} {locale} {height} />
  {:else}
    {#if showExport}
      <div class="mb-1 flex w-full justify-end">
        <ChartExportToolbar container={containerEl} columns={exportColumns} rows={exportRows} filename={exportFilename} {locale} />
      </div>
    {/if}
    <svg viewBox={`0 0 ${renderWidth} ${height}`} class="h-auto w-full" role="img" aria-label="Histogram chart">
      {#each histogram as b, i (i)}
        {@const h = (b.count / maxCount) * ih}
        {@const cx = mapCartesianX((i + 0.5) / Math.max(1, histogram.length), pad.left, iw, isRtl)}
        {@const bw = Math.max(4, binW - 2)}
        {@const x = cx - bw / 2}
        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <rect
          {x}
          y={pad.top + ih - h}
          width={bw}
          height={h}
          fill="var(--chart-3)"
          fill-opacity={hoveredIndex === i ? '1' : '0.85'}
          rx="2"
          onmouseenter={() => (hoveredIndex = i)}
          onmouseleave={() => (hoveredIndex = null)}
        >
          <title>{b.label}: {b.count}</title>
        </rect>
        <text x={cx} y={height - 8} text-anchor="middle" fill="var(--muted-foreground)" font-size="9">{b.label}</text>
      {/each}
    </svg>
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
    <ChartDataTable columns={exportColumns} rows={exportRows} {locale} />
  {/if}
</div>
