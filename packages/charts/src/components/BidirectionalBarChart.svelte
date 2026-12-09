<script lang="ts">
  import { observeChartWidth } from './chart-utils.js';
  import { chartMessages, formatChartNumberLocale } from './chart-i18n.js';
  import { getChartConfigResolver, resolveChartSeriesColor, resolveChartSeriesLabel, type ChartConfig } from './chart-config.js';
  import { observeChartRtl, type ChartDir } from './chart-core-helpers.js';
  import ChartInteractiveOverlay from './ChartInteractiveOverlay.svelte';
  import ChartLegendContent from './ChartLegendContent.svelte';
  import ChartStatusState from './ChartStatusState.svelte';
  import ChartExportToolbar from './ChartExportToolbar.svelte';
  import ChartDataTable from './ChartDataTable.svelte';

  export interface BidirectionalBarDatum {
    label: string;
    leftValue: number;
    rightValue: number;
  }

  interface Props {
    data?: BidirectionalBarDatum[];
    leftLabel?: string;
    rightLabel?: string;
    config?: ChartConfig | undefined;
    height?: number;
    showLegend?: boolean;
    showTooltip?: boolean;
    showExport?: boolean;
    exportFilename?: string;
    loading?: boolean;
    error?: string | boolean | Error | null;
    empty?: boolean;
    emptyText?: string;
    onretry?: (() => void) | undefined;
    locale?: string;
    dir?: ChartDir;
    class?: string;
  }

  let {
    data = [],
    leftLabel = 'Outbound',
    rightLabel = 'Inbound',
    config: configProp,
    height = 220,
    showLegend = true,
    showTooltip = true,
    showExport = false,
    exportFilename = 'bidirectional-bar-chart',
    loading = false,
    error = null,
    empty = false,
    emptyText,
    onretry,
    locale,
    dir,
    class: className = '',
  }: Props = $props();

  const readContextConfig = getChartConfigResolver();
  const config = $derived(configProp ?? readContextConfig());
  const msg = $derived(chartMessages(locale));
  let containerEl = $state<HTMLElement | null>(null);
  let measuredWidth = $state(480);
  let isRtl = $state(false);
  let hoveredIndex = $state<number | null>(null);
  let pointerPos = $state<{ x: number; y: number }>({ x: 240, y: 24 });
  let hiddenSides = $state<Set<string>>(new Set());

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

  const leftColor = $derived(resolveChartSeriesColor(config, 'left', 0));
  const rightColor = $derived(resolveChartSeriesColor(config, 'right', 1));
  const resolvedLeftLabel = $derived(resolveChartSeriesLabel(config, 'left', leftLabel));
  const resolvedRightLabel = $derived(resolveChartSeriesLabel(config, 'right', rightLabel));
  const maxVal = $derived(Math.max(1, ...data.flatMap((d) => [Math.abs(d.leftValue), Math.abs(d.rightValue)])));
  const rowH = $derived(data.length ? Math.max(20, (height - 32) / data.length) : 28);
  const centerGap = 86;
  const sideWidth = $derived(Math.max(40, (measuredWidth - centerGap - 24) / 2));
  const hovered = $derived(showTooltip && hoveredIndex !== null ? (data[hoveredIndex] ?? null) : null);

  function toggleSide(key: string): void {
    const next = new Set(hiddenSides);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    hiddenSides = next;
  }

  function updatePointer(event: PointerEvent): void {
    if (!containerEl) return;
    const rect = containerEl.getBoundingClientRect();
    pointerPos = { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  const exportColumns = $derived([msg.category, resolvedLeftLabel, resolvedRightLabel]);
  const exportRows = $derived(data.map((d) => [d.label, d.leftValue, d.rightValue]));
</script>

<div bind:this={containerEl} class="relative w-full space-y-2 {className}" data-svadmin-component="BidirectionalBarChart" data-rtl={isRtl ? 'true' : undefined} {dir}>
  {#if loading || error || empty || data.length === 0}
    <ChartStatusState {loading} {error} empty={empty || data.length === 0} {emptyText} {onretry} {locale} {height} />
  {:else}
    {#if showLegend || showExport}
      <div class="flex flex-wrap items-center justify-between gap-2">
        {#if showLegend}
          <ChartLegendContent
            payload={[
              { dataKey: 'left', value: resolvedLeftLabel, color: leftColor },
              { dataKey: 'right', value: resolvedRightLabel, color: rightColor },
            ]}
            {config}
            hiddenKeys={hiddenSides}
            onToggle={toggleSide}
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
      aria-label="Bidirectional bar chart"
      onpointermove={updatePointer}
    >
      {#each data as d, i (d.label + i)}
        {@const y = 8 + i * rowH}
        {@const lw = (Math.abs(d.leftValue) / maxVal) * sideWidth}
        {@const rw = (Math.abs(d.rightValue) / maxVal) * sideWidth}
        {@const midX = measuredWidth / 2}
        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <g onmouseenter={() => { hoveredIndex = i; }} onmouseleave={() => { hoveredIndex = null; }}>
          {#if !hiddenSides.has('left')}
            {@const lx = isRtl ? midX + centerGap / 2 : midX - centerGap / 2 - lw}
            <rect x={lx} y={y + 3} width={Math.max(2, lw)} height={Math.max(10, rowH - 8)} rx="2" fill={leftColor} opacity={hoveredIndex === i ? '1' : '0.86'} />
          {/if}
          {#if !hiddenSides.has('right')}
            {@const rx = isRtl ? midX - centerGap / 2 - rw : midX + centerGap / 2}
            <rect x={rx} y={y + 3} width={Math.max(2, rw)} height={Math.max(10, rowH - 8)} rx="2" fill={rightColor} opacity={hoveredIndex === i ? '1' : '0.86'} />
          {/if}
          <text x={midX} y={y + rowH / 2} text-anchor="middle" dominant-baseline="middle" fill="var(--foreground)" font-size="10">{d.label}</text>
        </g>
      {/each}
    </svg>
    {#if hovered}
      <ChartInteractiveOverlay
        visible
        x={pointerPos.x}
        y={pointerPos.y}
        containerWidth={measuredWidth}
        containerHeight={height}
        rtl={isRtl}
        {config}
        title={hovered.label}
        items={[
          ...(!hiddenSides.has('left') ? [{ name: resolvedLeftLabel, dataKey: 'left', value: formatChartNumberLocale(hovered.leftValue, locale), color: leftColor }] : []),
          ...(!hiddenSides.has('right') ? [{ name: resolvedRightLabel, dataKey: 'right', value: formatChartNumberLocale(hovered.rightValue, locale), color: rightColor }] : []),
        ]}
        {locale}
      />
    {/if}
    <ChartDataTable columns={exportColumns} rows={exportRows} {locale} />
  {/if}
</div>
