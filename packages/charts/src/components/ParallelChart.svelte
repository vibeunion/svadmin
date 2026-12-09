<script lang="ts">
  import { CHART_PALETTE, observeChartWidth, smoothLinePath } from './chart-utils.js';
  import { chartMessages, formatChartNumberLocale } from './chart-i18n.js';
  import { getChartConfigResolver, resolveChartSeriesColor, resolveChartSeriesLabel, type ChartConfig } from './chart-config.js';
  import { mapCartesianX, observeChartRtl, type ChartDir } from './chart-core-helpers.js';
  import ChartInteractiveOverlay from './ChartInteractiveOverlay.svelte';
  import ChartLegendContent from './ChartLegendContent.svelte';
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
    config?: ChartConfig;
    height?: number;
    smooth?: boolean;
    showLegend?: boolean;
    showTooltip?: boolean;
    showExport?: boolean;
    exportFilename?: string;
    loading?: boolean;
    error?: string | boolean | Error | null;
    emptyText?: string;
    onretry?: () => void;
    locale?: string;
    dir?: ChartDir;
    onSelect?: (datum: ParallelDatum, index: number) => void;
    class?: string;
  }

  let {
    data = [],
    dimensions,
    config: configProp,
    height = 260,
    smooth = false,
    showLegend = true,
    showTooltip = true,
    showExport = false,
    exportFilename = 'parallel-chart',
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
  let containerEl = $state<HTMLElement | null>(null);
  let measuredWidth = $state(480);
  let isRtl = $state(false);
  let hiddenSeries = $state<Set<string>>(new Set());
  let hoveredIndex = $state<number | null>(null);
  let pointerPos = $state<{ x: number; y: number }>({ x: 240, y: 16 });

  $effect(() => {
    if (!containerEl) return;
    const stopWidth = observeChartWidth(containerEl, (w) => {
      measuredWidth = Math.max(280, w);
    });
    const stopRtl = observeChartRtl(containerEl, () => dir, (nextRtl) => {
      isRtl = nextRtl;
    });
    return () => {
      stopWidth();
      stopRtl();
    };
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
    return mapCartesianX(idx / (dimScales.length - 1), pad.left, iw, isRtl);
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
      return resolveChartSeriesColor(config, d.series, Math.max(0, sIdx));
    }
    return CHART_PALETTE[idx % CHART_PALETTE.length] ?? 'var(--chart-1)';
  }

  const legendItems = $derived(
    seriesNames.map((sName, idx) => ({
      dataKey: sName,
      value: resolveChartSeriesLabel(config, sName, sName),
      color: resolveChartSeriesColor(config, sName, idx),
    })),
  );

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

<div bind:this={containerEl} class="relative w-full space-y-2 {className}" data-svadmin-component="ParallelChart" data-rtl={isRtl ? 'true' : undefined} {dir}>
  {#if loading || error || data.length === 0 || dimScales.length === 0}
    <ChartStatusState
      {loading}
      {error}
      empty={data.length === 0 || dimScales.length === 0}
      {emptyText}
      {onretry}
      {locale}
      {height}
    />
  {:else}
    {#if (showLegend && seriesNames.length > 1) || showExport}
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
        {#if showExport}
          <ChartExportToolbar container={containerEl} columns={exportColumns} rows={exportRows} filename={exportFilename} {locale} />
        {/if}
      </div>
    {/if}

    <svg
      viewBox={`0 0 ${measuredWidth} ${height}`}
      class="h-auto w-full"
      role="img"
      aria-label="Parallel coordinates chart"
      onpointermove={(e) => {
        if (!containerEl) return;
        const rect = containerEl.getBoundingClientRect();
        pointerPos = { x: e.clientX - rect.left, y: e.clientY - rect.top };
      }}
    >
      {#each visibleData as datum, dIdx (datum.id ?? datum.label ?? dIdx)}
        {@const color = datumColor(datum, dIdx)}
        {@const pts = dimScales.map((dim, dimIdx) => ({
          x: axisX(dimIdx),
          y: axisY(dimIdx, Number(datum[dim.key] ?? dim.min)),
        }))}
        {@const dPath = smooth ? smoothLinePath(pts) : pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join(' ')}
        {@const isActive = hoveredIndex === dIdx}
        <path
          d={dPath}
          fill="none"
          stroke={color}
          stroke-width={isActive ? 2.6 : 1.5}
          stroke-opacity={hoveredIndex === null ? 0.72 : isActive ? 1 : 0.18}
          role="button"
          tabindex="0"
          aria-label={String(datum.label ?? datum.series ?? dIdx + 1)}
          class="cursor-pointer transition-opacity"
          onmouseenter={() => (hoveredIndex = dIdx)}
          onmouseleave={() => (hoveredIndex = null)}
          onclick={() => onSelect?.(datum, dIdx)}
          onkeydown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onSelect?.(datum, dIdx);
            }
          }}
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
        x={pointerPos.x}
        y={pointerPos.y}
        containerWidth={measuredWidth}
        containerHeight={height}
        rtl={isRtl}
        {config}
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
