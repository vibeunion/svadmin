<script lang="ts">
  import ChartInteractiveOverlay from './ChartInteractiveOverlay.svelte';
  import ChartLegendContent from './ChartLegendContent.svelte';
  import ChartStatusState from './ChartStatusState.svelte';
  import ChartExportToolbar from './ChartExportToolbar.svelte';
  import ChartDataTable from './ChartDataTable.svelte';
  import { getChartConfigResolver, resolveChartSeriesColor, resolveChartSeriesLabel, type ChartConfig } from './chart-config.js';
  import { observeChartRtl, type ChartDir } from './chart-core-helpers.js';
  import { observeChartWidth } from './chart-utils.js';
  import { chartMessages, formatChartNumberLocale } from './chart-i18n.js';

  export interface RadialBarDatum {
    label: string;
    value: number;
    max?: number;
    color?: string;
  }

  let {
    data = [],
    config: configProp,
    size = 220,
    locale,
    dir,
    showTooltip = true,
    showLegend = true,
    showExport = false,
    showDataTable = false,
    exportFilename = 'radial-bar-chart',
    loading = false,
    error = null,
    empty = false,
    emptyText,
    onretry,
    class: className = '',
  }: {
    data?: RadialBarDatum[];
    config?: ChartConfig;
    size?: number;
    locale?: string;
    dir?: ChartDir;
    showTooltip?: boolean;
    showLegend?: boolean;
    showExport?: boolean;
    showDataTable?: boolean;
    exportFilename?: string;
    loading?: boolean;
    error?: string | boolean | Error | null;
    empty?: boolean;
    emptyText?: string;
    onretry?: () => void;
    class?: string;
  } = $props();

  const readContextConfig = getChartConfigResolver();
  const config = $derived(configProp ?? readContextConfig());
  const msg = $derived(chartMessages(locale));

  let containerEl = $state<HTMLElement | null>(null);
  let measuredWidth = $state(0);
  let isRtl = $state(false);
  let tableOpen = $state(false);
  let hoveredIndex = $state<number | null>(null);
  let pointerPos = $state<{ x: number; y: number }>({ x: 110, y: 20 });
  let hiddenLabels = $state<Set<string>>(new Set());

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

  function handleRingKeydown(event: KeyboardEvent, index: number): void {
    if (visibleData.length === 0) return;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      event.preventDefault();
      const nextIdx = (index + 1) % visibleData.length;
      hoveredIndex = nextIdx;
      containerEl?.querySelectorAll<SVGElement>('[data-radial-ring]')[nextIdx]?.focus();
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      event.preventDefault();
      const prevIdx = (index - 1 + visibleData.length) % visibleData.length;
      hoveredIndex = prevIdx;
      containerEl?.querySelectorAll<SVGElement>('[data-radial-ring]')[prevIdx]?.focus();
    }
  }

  const renderSize = $derived(measuredWidth > 0 ? Math.max(160, Math.min(measuredWidth, size)) : size);
  const cx = $derived(renderSize / 2);
  const cy = $derived(renderSize / 2);
  const ringGap = 14;
  const visibleData = $derived(data.filter((d) => !hiddenLabels.has(d.label)));
  const hoveredBar = $derived(showTooltip && hoveredIndex !== null ? (visibleData[hoveredIndex] ?? null) : null);
  const hoveredColor = $derived(
    hoveredBar?.color ?? (hoveredIndex !== null && hoveredBar ? resolveChartSeriesColor(config, hoveredBar.label, hoveredIndex) : undefined),
  );

  const legendItems = $derived(
    data.map((d, i) => ({
      dataKey: d.label,
      value: resolveChartSeriesLabel(config, d.label, d.label),
      color: d.color ?? resolveChartSeriesColor(config, d.label, i),
    })),
  );

  function toggleLabel(key: string): void {
    const next = new Set(hiddenLabels);
    if (next.has(key)) next.delete(key);
    else next.add(key);
    hiddenLabels = next;
  }

  function updatePointer(event: PointerEvent): void {
    if (!containerEl) return;
    const rect = containerEl.getBoundingClientRect();
    pointerPos = { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }

  const exportColumns = $derived([msg.category, msg.value, msg.target]);
  const exportRows = $derived(visibleData.map((d) => [d.label, d.value, d.max ?? 100]));
</script>

<div bind:this={containerEl} class="relative inline-flex max-w-full flex-col items-center gap-2 {className}" data-svadmin-component="RadialBarChart" data-rtl={isRtl ? 'true' : undefined} {dir}>
  {#if loading || error || empty || data.length === 0}
    <ChartStatusState {loading} {error} empty={empty || data.length === 0} {emptyText} {onretry} {locale} height={renderSize} />
  {:else}
    {#if showExport || showDataTable}
      <div class="flex w-full justify-end">
        <ChartExportToolbar container={containerEl} columns={exportColumns} rows={exportRows} filename={exportFilename} {locale} showExportButtons={showExport} showDataTableToggle={showDataTable} dataTableOpen={tableOpen} onToggleDataTable={(next) => { tableOpen = next; }} />
      </div>
    {/if}
    {#if tableOpen}
      <ChartDataTable columns={exportColumns} rows={exportRows} {locale} visible={true} />
    {:else}
    <svg
      width={renderSize}
      height={renderSize}
      viewBox={`0 0 ${renderSize} ${renderSize}`}
      class="h-auto max-w-full"
      role="group"
      aria-label="Radial bar chart"
      onpointermove={updatePointer}
    >
      {#each visibleData as d, i (d.label)}
        {@const origIdx = data.findIndex((item) => item.label === d.label)}
        {@const r = Math.max(16, cx - 16 - i * ringGap)}
        {@const c = 2 * Math.PI * r}
        {@const pct = Math.max(0, Math.min(1, d.value / Math.max(1, d.max ?? 100)))}
        {@const color = d.color ?? resolveChartSeriesColor(config, d.label, Math.max(0, origIdx))}
        <circle {cx} {cy} {r} fill="none" stroke="var(--muted)" stroke-width="8" />
        <circle
          {cx}
          {cy}
          {r}
          fill="none"
          stroke={color}
          stroke-width={hoveredIndex === i ? '10' : '8'}
          stroke-linecap="round"
          stroke-dasharray={`${c * pct} ${c}`}
          transform={`rotate(-90 ${cx} ${cy})`}
          role="button"
          tabindex="0"
          data-radial-ring={d.label}
          aria-label={`${resolveChartSeriesLabel(config, d.label, d.label)}: ${formatChartNumberLocale(d.value, locale)}`}
          class="cursor-pointer outline-none"
          onfocus={() => (hoveredIndex = i)}
          onblur={() => { if (hoveredIndex === i) hoveredIndex = null; }}
          onmouseenter={() => (hoveredIndex = i)}
          onmouseleave={() => (hoveredIndex = null)}
          onkeydown={(e) => handleRingKeydown(e, i)}
        >
          <title>{d.label}: {d.value}</title>
        </circle>
      {/each}
    </svg>
    {#if hoveredBar}
      <ChartInteractiveOverlay
        visible
        x={pointerPos.x}
        y={pointerPos.y}
        containerWidth={renderSize}
        containerHeight={renderSize}
        {config}
        title={resolveChartSeriesLabel(config, hoveredBar.label, hoveredBar.label)}
        items={[
          {
            name: resolveChartSeriesLabel(config, hoveredBar.label, hoveredBar.label),
            dataKey: hoveredBar.label,
            value: `${formatChartNumberLocale(hoveredBar.value, locale)}${hoveredBar.max ? ` / ${formatChartNumberLocale(hoveredBar.max, locale)}` : ''}`,
            color: hoveredColor,
          },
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
  {/if}
</div>
