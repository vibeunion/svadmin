<script lang="ts">
  import ChartTooltipContent from './ChartTooltipContent.svelte';
  import ChartLegendContent from './ChartLegendContent.svelte';
  import ChartStatusState from './ChartStatusState.svelte';
  import ChartExportToolbar from './ChartExportToolbar.svelte';
  import ChartDataTable from './ChartDataTable.svelte';
  import { observeChartWidth } from './chart-utils.js';
  import { chartMessages, formatChartNumberLocale } from './chart-i18n.js';
  import { getChartConfigResolver, type ChartConfig } from './chart-config.js';
  import { resolveSeriesMeta, type ChartDir } from './chart-core-helpers.js';

  interface Slice {
    label: string;
    value: number;
    color?: string;
  }

  interface Props {
    data: Slice[];
    config?: ChartConfig | undefined;
    size?: number;
    innerRadius?: number;
    showLegend?: boolean;
    showTooltip?: boolean;
    showExport?: boolean;
    exportFilename?: string;
    loading?: boolean;
    error?: string | boolean | Error | null;
    emptyText?: string;
    onretry?: (() => void) | undefined;
    locale?: string;
    dir?: ChartDir;
    onSelect?: (slice: Slice, index: number) => void;
    class?: string;
  }

  let {
    data = [],
    config: configProp,
    size = 220,
    innerRadius = 24,
    showLegend = true,
    showTooltip = true,
    showExport = false,
    exportFilename = 'rose-chart',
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
  let measuredWidth = $state(0);
  let hiddenSlices = $state<Set<string>>(new Set());
  let hoveredIndex = $state<number | null>(null);

  $effect(() => {
    if (!containerEl) return;
    return observeChartWidth(containerEl, (nextWidth) => {
      measuredWidth = nextWidth;
    });
  });

  const visibleData = $derived(data.filter((item) => !hiddenSlices.has(item.label)));
  const renderSize = $derived(measuredWidth > 0 ? Math.max(160, Math.min(measuredWidth, size)) : size);
  const center = $derived(renderSize / 2);
  const outer = $derived(Math.max(24, renderSize / 2 - 8));
  const safeInner = $derived(Math.max(0, Math.min(innerRadius, outer - 8)));
  const max = $derived(
    Math.max(...visibleData.map((item) => Math.max(0, Number.isFinite(item.value) ? item.value : 0)), 0) || 1,
  );
  const angle = $derived(360 / Math.max(visibleData.length, 1));

  function sliceColor(item: Slice, idx: number): string {
    return resolveSeriesMeta(config, item.label, idx, item.color).color;
  }

  function sliceLabel(item: Slice): string {
    return resolveSeriesMeta(config, item.label, 0, item.color).label;
  }

  const hoveredItem = $derived(showTooltip && hoveredIndex !== null ? (visibleData[hoveredIndex] ?? null) : null);
  const hoveredColor = $derived(
    hoveredItem && hoveredIndex !== null ? sliceColor(hoveredItem, hoveredIndex) : undefined,
  );

  function polar(radius: number, angleDeg: number) {
    const rad = ((angleDeg - 90) * Math.PI) / 180;
    return { x: center + radius * Math.cos(rad), y: center + radius * Math.sin(rad) };
  }

  function arcWedge(start: number, end: number, r: number): string {
    const p1 = polar(safeInner, start);
    const p2 = polar(r, start);
    const p3 = polar(r, end);
    const p4 = polar(safeInner, end);
    const large = end - start > 180 ? 1 : 0;
    return [
      `M ${p1.x} ${p1.y}`,
      `L ${p2.x} ${p2.y}`,
      `A ${r} ${r} 0 ${large} 1 ${p3.x} ${p3.y}`,
      `L ${p4.x} ${p4.y}`,
      `A ${safeInner} ${safeInner} 0 ${large} 0 ${p1.x} ${p1.y}`,
      'Z',
    ].join(' ');
  }

  function wedge(index: number, value: number) {
    const start = index * angle;
    const end = start + Math.max(1, angle - 0.6);
    const safeVal = Math.max(0, Number.isFinite(value) ? value : 0);
    const r = safeInner + (outer - safeInner) * Math.sqrt(safeVal / max);
    if (end - start >= 359.99) {
      const half = start + 180;
      return `${arcWedge(start, half, r)} ${arcWedge(half, end - 0.01, r)}`;
    }
    return arcWedge(start, end, r);
  }

  function toggleSlice(label: string): void {
    const next = new Set(hiddenSlices);
    if (next.has(label)) next.delete(label);
    else if (visibleData.length > 1) next.add(label);
    hiddenSlices = next;
  }

  const legendItems = $derived(
    data.map((item, index) => ({
      dataKey: item.label,
      value: sliceLabel(item),
      color: sliceColor(item, index),
    })),
  );

  const exportColumns = $derived([msg.category, msg.value]);
  const exportRows = $derived(visibleData.map((item) => [sliceLabel(item), item.value]));
</script>

<div bind:this={containerEl} class="relative inline-flex max-w-full flex-col items-center gap-3 {className}" data-svadmin-component="RoseChart" {dir}>
  {#if loading || error || data.length === 0}
    <ChartStatusState {loading} {error} empty={data.length === 0} {emptyText} {onretry} {locale} height={size} />
  {:else}
    {#if showExport}
      <div class="flex w-full justify-end">
        <ChartExportToolbar container={containerEl} columns={exportColumns} rows={exportRows} filename={exportFilename} {locale} />
      </div>
    {/if}
    <svg viewBox="0 0 {renderSize} {renderSize}" width={renderSize} height={renderSize} class="h-auto max-w-full" role="img" aria-label="Rose chart">
      {#each visibleData as item, index (item.label + '-' + index)}
        {@const color = sliceColor(item, index)}
        <path
          d={wedge(index, item.value)}
          fill={color}
          fill-opacity={hoveredIndex === index ? '1' : '0.85'}
          stroke="var(--background)"
          stroke-width="1.5"
          role="button"
          tabindex="0"
          aria-label={`${sliceLabel(item)}: ${item.value}`}
          class="cursor-pointer transition-opacity hover:opacity-80"
          onmouseenter={() => (hoveredIndex = index)}
          onmouseleave={() => (hoveredIndex = null)}
          onclick={() => onSelect?.(item, index)}
          onkeydown={(e) => {
            if (e.key === 'Enter' || e.key === ' ') {
              e.preventDefault();
              onSelect?.(item, index);
            }
          }}
        >
          <title>{sliceLabel(item)}: {item.value}</title>
        </path>
      {/each}
    </svg>
    {#if hoveredItem}
      <div class="pointer-events-none absolute top-1 end-1 z-10">
        <ChartTooltipContent
          active={true}
          {config}
          hideLabel={true}
          payload={[{
            dataKey: hoveredItem.label,
            name: sliceLabel(hoveredItem),
            value: formatChartNumberLocale(hoveredItem.value, locale),
            color: hoveredColor,
          }]}
          {locale}
          {dir}
        />
      </div>
    {/if}
    {#if showLegend}
      <ChartLegendContent
        payload={legendItems}
        {config}
        hiddenKeys={hiddenSlices}
        onToggle={toggleSlice}
        {locale}
        {dir}
      />
    {/if}
    <ChartDataTable columns={exportColumns} rows={exportRows} {locale} />
  {/if}
</div>
