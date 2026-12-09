<script lang="ts">
  import { CHART_PALETTE, observeChartWidth, smoothLinePath } from './chart-utils.js';
  import { chartMessages, formatChartNumberLocale } from './chart-i18n.js';
  import ChartInteractiveOverlay from './ChartInteractiveOverlay.svelte';
  import ChartStatusState from './ChartStatusState.svelte';
  import ChartExportToolbar from './ChartExportToolbar.svelte';
  import ChartDataTable from './ChartDataTable.svelte';

  export interface ParallelDimension {
    key: string;
    label?: string;
    min?: number;
    max?: number;
    format?: (value: number) => string;
  }

  export type ParallelDatum = Record<string, string | number | undefined> & {
    id?: string;
    label?: string;
    series?: string;
    color?: string;
  };

  interface Props {
    data?: ParallelDatum[];
    dimensions?: ParallelDimension[];
    height?: number;
    smooth?: boolean;
    showLegend?: boolean;
    showTooltip?: boolean;
    showExport?: boolean;
    exportFilename?: string;
    loading?: boolean;
    error?: string | boolean | Error | null;
    emptyText?: string;
    locale?: string;
    onSelect?: (datum: ParallelDatum, index: number) => void;
    class?: string;
  }

  let {
    data = [],
    dimensions,
    height = 260,
    smooth = false,
    showLegend = true,
    showTooltip = true,
    showExport = false,
    exportFilename = 'parallel-chart',
    loading = false,
    error = null,
    emptyText,
    locale,
    onSelect,
    class: className = '',
  }: Props = $props();

  const msg = $derived(chartMessages(locale));
  let containerEl = $state<HTMLElement | null>(null);
  let measuredWidth = $state(480);
  let hiddenSeries = $state<Set<string>>(new Set());
  let hoveredIndex = $state<number | null>(null);

  $effect(() => {
    if (!containerEl) return;
    return observeChartWidth(containerEl, (w) => {
      measuredWidth = Math.max(280, w);
    });
  });

  const resolvedDimensions = $derived.by<ParallelDimension[]>(() => {
    if (dimensions && dimensions.length > 0) return dimensions;
    const first = data[0];
    if (!first) return [];
    const ignored = new Set(['id', 'label', 'series', 'color']);
    return Object.entries(first)
      .filter(([k, v]) => !ignored.has(k) && typeof v === 'number')
      .map(([k]) => ({ key: k, label: k }));
  });

  const seriesNames = $derived(
    [...new Set(data.map((d) => d.series).filter((s): s is string => Boolean(s)))],
  );
  const visibleData = $derived(
    data.filter((d) => !d.series || !hiddenSeries.has(d.series)),
  );

  const pad = { top: 28, right: 32, bottom: 20, left: 32 };
  const iw = $derived(Math.max(80, measuredWidth - pad.left - pad.right));
  const ih = $derived(Math.max(60, height - pad.top - pad.bottom));

  const dimScales = $derived(
    resolvedDimensions.map((dim) => {
      const vals = data.map((d) => Number(d[dim.key])).filter(Number.isFinite);
      const min = dim.min ?? (vals.length ? Math.min(...vals) : 0);
      const max = dim.max ?? (vals.length ? Math.max(...vals) : 1);
      const span = max === min ? 1 : max - min;
      return { ...dim, min, max: max === min ? min + 1 : max, span };
    }),
  );

  function axisX(idx: number): number {
    if (dimScales.length <= 1) return pad.left + iw / 2;
    return pad.left + (idx / (dimScales.length - 1)) * iw;
  }

  function axisY(dimIdx: number, val: number): number {
    const scale = dimScales[dimIdx];
    if (!scale) return pad.top + ih / 2;
    const clamped = Math.max(scale.min, Math.min(scale.max, val));
    return pad.top + ih - ((clamped - scale.min) / scale.span) * ih;
  }

  function datumColor(d: ParallelDatum, idx: number): string {
    if (d.color) return d.color;
    if (d.series) {
      const sIdx = seriesNames.indexOf(d.series);
      return CHART_PALETTE[Math.max(0, sIdx) % CHART_PALETTE.length] ?? 'var(--chart-1)';
    }
    return CHART_PALETTE[idx % CHART_PALETTE.length] ?? 'var(--chart-1)';
  }

  function toggleSeries(name: string): void {
    const next = new Set(hiddenSeries);
    if (next.has(name)) next.delete(name); else next.add(name);
    hiddenSeries = next;
  }

  const hoveredDatum = $derived(showTooltip && hoveredIndex !== null ? (visibleData[hoveredIndex] ?? null) : null);
  const exportColumns = $derived([msg.category, ...dimScales.map((d) => d.label ?? d.key)]);
  const exportRows = $derived(
    visibleData.map((d, idx) => [
      String(d.label ?? d.series ?? d.id ?? idx + 1),
      ...dimScales.map((dim) => Number(d[dim.key] ?? 0)),
    ]),
  );
</script>

<div bind:this={containerEl} class="relative w-full space-y-2 {className}" data-svadmin-component="ParallelChart">
  {#if loading || error || data.length === 0 || dimScales.length === 0}
    <ChartStatusState
      {loading}
      {error}
      empty={data.length === 0 || dimScales.length === 0}
      {emptyText}
      {locale}
      {height}
    />
  {:else}
    {#if (showLegend && seriesNames.length > 1) || showExport}
      <div class="flex flex-wrap items-center justify-between gap-2">
        {#if showLegend && seriesNames.length > 1}
          <div class="flex flex-wrap items-center gap-3 text-xs" data-chart-legend>
            {#each seriesNames as sName, idx (sName)}
              {@const hidden = hiddenSeries.has(sName)}
              <button
                type="button"
                aria-pressed={!hidden}
                class="inline-flex items-center gap-1.5 rounded px-1.5 py-0.5 transition-opacity {hidden ? 'opacity-40 line-through' : 'hover:bg-muted'}"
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
        {#if showExport}
          <ChartExportToolbar container={containerEl} columns={exportColumns} rows={exportRows} filename={exportFilename} {locale} />
        {/if}
      </div>
    {/if}

    <svg viewBox={`0 0 ${measuredWidth} ${height}`} class="h-auto w-full" role="img" aria-label="Parallel coordinates chart">
      {#each visibleData as datum, dIdx (datum.id ?? datum.label ?? dIdx)}
        {@const color = datumColor(datum, dIdx)}
        {@const pts = dimScales.map((dim, dimIdx) => ({
          x: axisX(dimIdx),
          y: axisY(dimIdx, Number(datum[dim.key] ?? dim.min)),
        }))}
        {@const dPath = smooth ? smoothLinePath(pts) : pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ')}
        {@const isActive = hoveredIndex === dIdx}
        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <path
          d={dPath}
          fill="none"
          stroke={color}
          stroke-width={isActive ? 2.6 : 1.5}
          stroke-opacity={hoveredIndex === null ? 0.72 : isActive ? 1 : 0.18}
          class="cursor-pointer transition-opacity"
          onmouseenter={() => (hoveredIndex = dIdx)}
          onmouseleave={() => (hoveredIndex = null)}
          onclick={() => onSelect?.(datum, dIdx)}
        >
          <title>{String(datum.label ?? datum.series ?? dIdx + 1)}</title>
        </path>
      {/each}

      {#each dimScales as dim, dimIdx (dim.key)}
        {@const x = axisX(dimIdx)}
        <line x1={x} y1={pad.top} x2={x} y2={pad.top + ih} stroke="var(--border)" stroke-width="1.5" />
        <text x={x} y={14} text-anchor="middle" fill="var(--foreground)" font-size="10" font-weight="600">
          {dim.label ?? dim.key}
        </text>
        <text x={x + 4} y={pad.top + 8} text-anchor="start" fill="var(--muted-foreground)" font-size="9">
          {dim.format ? dim.format(dim.max) : formatChartNumberLocale(dim.max, locale)}
        </text>
        <text x={x + 4} y={pad.top + ih} text-anchor="start" fill="var(--muted-foreground)" font-size="9">
          {dim.format ? dim.format(dim.min) : formatChartNumberLocale(dim.min, locale)}
        </text>
      {/each}
    </svg>

    {#if hoveredDatum && hoveredIndex !== null}
      <ChartInteractiveOverlay
        visible
        x={measuredWidth / 2}
        y={16}
        containerWidth={measuredWidth}
        title={String(hoveredDatum.label ?? hoveredDatum.series ?? `#${hoveredIndex + 1}`)}
        items={dimScales.map((dim) => {
          const val = Number(hoveredDatum[dim.key] ?? 0);
          return {
            name: dim.label ?? dim.key,
            value: dim.format ? dim.format(val) : formatChartNumberLocale(val, locale),
            color: datumColor(hoveredDatum, hoveredIndex ?? 0),
          };
        })}
        {locale}
      />
    {/if}
    <ChartDataTable columns={exportColumns} rows={exportRows} {locale} />
  {/if}
</div>
