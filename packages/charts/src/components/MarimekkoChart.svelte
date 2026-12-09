<script lang="ts">
  import { CHART_PALETTE, observeChartWidth } from './chart-utils.js';
  import { observeChartRtl, type ChartDir } from './chart-core-helpers.js';
  import { chartMessages, formatChartNumberLocale, formatChartPercentLocale } from './chart-i18n.js';
  import ChartInteractiveOverlay from './ChartInteractiveOverlay.svelte';
  import ChartStatusState from './ChartStatusState.svelte';
  import ChartExportToolbar from './ChartExportToolbar.svelte';
  import ChartDataTable from './ChartDataTable.svelte';

  export interface MarimekkoSegment {
    series: string;
    value: number;
    color?: string;
  }

  export interface MarimekkoColumnDatum {
    label: string;
    segments: MarimekkoSegment[];
  }

  interface Props {
    data?: MarimekkoColumnDatum[];
    height?: number;
    locale?: string;
    dir?: ChartDir;
    showTooltip?: boolean;
    showExport?: boolean;
    showDataTable?: boolean;
    exportFilename?: string;
    loading?: boolean;
    error?: string | boolean | Error | null;
    empty?: boolean;
    emptyText?: string;
    onretry?: (() => void) | undefined;
    class?: string;
  }

  let {
    data = [],
    height = 240,
    locale,
    dir,
    showTooltip = true,
    showExport = false,
    showDataTable = false,
    exportFilename = 'marimekko-chart',
    loading = false,
    error = null,
    empty = false,
    emptyText,
    onretry,
    class: className = '',
  }: Props = $props();

  let containerEl = $state<HTMLElement | null>(null);
  let measuredWidth = $state(480);
  let isRtl = $state(false);
  let tableOpen = $state(false);
  let hovered = $state<{ col: string; series: string; value: number; share: number; color: string; x: number; y: number } | null>(null);

  $effect(() => {
    if (!containerEl) return;
    const stopWidth = observeChartWidth(containerEl, (w) => {
      measuredWidth = Math.max(260, w);
    });
    const stopRtl = observeChartRtl(containerEl, () => dir, (nextRtl) => {
      isRtl = nextRtl;
    });
    return () => {
      stopWidth();
      stopRtl();
    };
  });

  const msg = $derived(chartMessages(locale));
  const pad = { top: 14, right: 14, bottom: 28, left: 16 };
  const iw = $derived(Math.max(40, measuredWidth - pad.left - pad.right));
  const ih = $derived(Math.max(40, height - pad.top - pad.bottom));

  const layout = $derived.by(() => {
    const colTotals = data.map((c) => c.segments.reduce((sum, s) => sum + Math.max(0, s.value), 0));
    const grandTotal = Math.max(1, colTotals.reduce((a, b) => a + b, 0));
    let curX = isRtl ? pad.left + iw : pad.left;
    return data.map((col, cIdx) => {
      const colTotal = colTotals[cIdx] ?? 0;
      const slotSpan = (colTotal / grandTotal) * iw;
      const colW = Math.max(8, slotSpan - 2);
      const x = isRtl ? curX - colW : curX;
      curX += isRtl ? -slotSpan : slotSpan;
      let curY = pad.top + ih;
      const rects = col.segments.map((seg, sIdx) => {
        const val = Math.max(0, seg.value);
        const share = colTotal > 0 ? val / colTotal : 0;
        const h = share * ih;
        curY -= h;
        return {
          col: col.label,
          series: seg.series,
          value: val,
          share,
          x,
          y: curY,
          w: colW,
          h,
          color: seg.color ?? CHART_PALETTE[sIdx % CHART_PALETTE.length] ?? 'var(--primary)',
        };
      });
      return { label: col.label, x, w: colW, total: colTotal, rects };
    });
  });

  const exportColumns = $derived([msg.category, msg.series, msg.value, msg.share]);
  const exportRows = $derived(
    layout.flatMap((col) =>
      col.rects.map((r) => [col.label, r.series, r.value, formatChartPercentLocale(r.share, locale)]),
    ),
  );
</script>

<div bind:this={containerEl} class="relative w-full {className}" data-svadmin-component="MarimekkoChart" data-rtl={isRtl ? 'true' : undefined} {dir}>
  {#if loading || error || empty || data.length === 0}
    <ChartStatusState {loading} {error} empty={empty || data.length === 0} {emptyText} {onretry} {locale} {height} />
  {:else}
    {#if showExport || showDataTable}
      <div class="mb-1 flex justify-end">
        <ChartExportToolbar container={containerEl} columns={exportColumns} rows={exportRows} filename={exportFilename} {locale} showExportButtons={showExport} showDataTableToggle={showDataTable} dataTableOpen={tableOpen} onToggleDataTable={(next) => { tableOpen = next; }} />
      </div>
    {/if}
    {#if tableOpen}
      <ChartDataTable columns={exportColumns} rows={exportRows} {locale} visible={true} />
    {:else}
    <svg viewBox={`0 0 ${measuredWidth} ${height}`} class="h-auto w-full" role="img" aria-label="Marimekko chart">
      {#each layout as col (col.label)}
        {#each col.rects as r (r.series)}
          <!-- svelte-ignore a11y_no_static_element_interactions -->
          <rect
            x={r.x}
            y={r.y}
            width={r.w}
            height={Math.max(1, r.h)}
            fill={r.color}
            stroke="var(--background)"
            stroke-width="1"
            opacity="0.88"
            onmouseenter={() => { hovered = { col: r.col, series: r.series, value: r.value, share: r.share, color: r.color, x: r.x + r.w / 2, y: r.y }; }}
            onmouseleave={() => { hovered = null; }}
          />
        {/each}
        <text x={col.x + col.w / 2} y={height - 8} text-anchor="middle" fill="var(--muted-foreground)" font-size="10">{col.label}</text>
      {/each}
    </svg>
    {#if showTooltip && hovered}
      <ChartInteractiveOverlay
        visible
        x={hovered.x}
        y={hovered.y}
        containerWidth={measuredWidth}
        containerHeight={height}
        title={`${hovered.col} · ${hovered.series}`}
        items={[
          { name: msg.actual, value: formatChartNumberLocale(hovered.value, locale), color: hovered.color },
          { name: msg.share, value: formatChartPercentLocale(hovered.share, locale), color: hovered.color },
        ]}
        {locale}
      />
    {/if}
    <ChartDataTable columns={exportColumns} rows={exportRows} {locale} />
    {/if}
  {/if}
</div>
