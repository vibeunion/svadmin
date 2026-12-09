<script lang="ts">
  import ChartTooltip from './ChartTooltip.svelte';
  import ChartStatusState from './ChartStatusState.svelte';
  import ChartExportToolbar from './ChartExportToolbar.svelte';
  import ChartDataTable from './ChartDataTable.svelte';
  import { CHART_PALETTE, observeChartWidth } from './chart-utils.js';
  import { chartMessages, formatChartNumberLocale } from './chart-i18n.js';

  interface Slice {
    label: string;
    value: number;
    color?: string;
  }

  interface Props {
    data: Slice[];
    size?: number;
    innerRadius?: number;
    showLegend?: boolean;
    showTooltip?: boolean;
    showExport?: boolean;
    exportFilename?: string;
    loading?: boolean;
    error?: string | boolean | Error | null;
    emptyText?: string;
    locale?: string;
    onSelect?: (slice: Slice, index: number) => void;
    class?: string;
  }

  let {
    data = [],
    size = 220,
    innerRadius = 24,
    showLegend = true,
    showTooltip = true,
    showExport = false,
    exportFilename = 'rose-chart',
    loading = false,
    error = null,
    emptyText,
    locale,
    onSelect,
    class: className = '',
  }: Props = $props();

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
  const hoveredItem = $derived(showTooltip && hoveredIndex !== null ? (visibleData[hoveredIndex] ?? null) : null);
  const hoveredColor = $derived(hoveredItem?.color ?? (hoveredIndex !== null ? CHART_PALETTE[hoveredIndex % CHART_PALETTE.length] : undefined));
  const center = $derived(renderSize / 2);
  const outer = $derived(renderSize / 2 - 8);
  const max = $derived(Math.max(...visibleData.map((item) => item.value), 1));
  const angle = $derived(360 / Math.max(visibleData.length, 1));

  function polar(radius: number, angleDeg: number) {
    const rad = ((angleDeg - 90) * Math.PI) / 180;
    return { x: center + radius * Math.cos(rad), y: center + radius * Math.sin(rad) };
  }

  function wedge(index: number, value: number) {
    const start = index * angle;
    const end = start + angle - 0.6;
    const r = innerRadius + (outer - innerRadius) * Math.sqrt(value / (max || 1));
    const p1 = polar(innerRadius, start);
    const p2 = polar(r, start);
    const p3 = polar(r, end);
    const p4 = polar(innerRadius, end);
    const large = end - start > 180 ? 1 : 0;
    return [
      `M ${p1.x} ${p1.y}`,
      `L ${p2.x} ${p2.y}`,
      `A ${r} ${r} 0 ${large} 1 ${p3.x} ${p3.y}`,
      `L ${p4.x} ${p4.y}`,
      `A ${innerRadius} ${innerRadius} 0 ${large} 0 ${p1.x} ${p1.y}`,
      'Z',
    ].join(' ');
  }

  function toggleSlice(label: string): void {
    const next = new Set(hiddenSlices);
    if (next.has(label)) next.delete(label);
    else if (visibleData.length > 1) next.add(label);
    hiddenSlices = next;
  }

  const exportColumns = $derived([msg.category, msg.value]);
  const exportRows = $derived(visibleData.map((item) => [item.label, item.value]));
</script>

<div bind:this={containerEl} class="relative inline-flex max-w-full flex-col items-center gap-3 {className}" data-svadmin-component="RoseChart">
  {#if loading || error || data.length === 0}
    <ChartStatusState {loading} {error} empty={data.length === 0} {emptyText} {locale} height={size} />
  {:else}
    {#if showExport}
      <div class="flex w-full justify-end">
        <ChartExportToolbar container={containerEl} columns={exportColumns} rows={exportRows} filename={exportFilename} {locale} />
      </div>
    {/if}
    <svg viewBox="0 0 {renderSize} {renderSize}" width={renderSize} height={renderSize} class="h-auto max-w-full" role="img" aria-label="Rose chart">
      {#each visibleData as item, index (item.label)}
        {@const color = item.color ?? CHART_PALETTE[index % CHART_PALETTE.length]}
        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <path
          d={wedge(index, item.value)}
          fill={color}
          fill-opacity={hoveredIndex === index ? '1' : '0.85'}
          stroke="var(--background)"
          stroke-width="1.5"
          class="cursor-pointer transition-opacity hover:opacity-80"
          onmouseenter={() => (hoveredIndex = index)}
          onmouseleave={() => (hoveredIndex = null)}
          onclick={() => onSelect?.(item, index)}
        >
          <title>{item.label}: {item.value}</title>
        </path>
      {/each}
    </svg>
    {#if hoveredItem}
      <div class="pointer-events-none absolute top-1 right-1 z-10">
        <ChartTooltip
          title={hoveredItem.label}
          value={formatChartNumberLocale(hoveredItem.value, locale)}
          color={hoveredColor}
        />
      </div>
    {/if}
    {#if showLegend}
      <div class="flex flex-wrap justify-center gap-x-3 gap-y-1" data-chart-legend>
        {#each data as item, index (item.label)}
          {@const hidden = hiddenSlices.has(item.label)}
          <button
            type="button"
            aria-pressed={!hidden}
            class="inline-flex items-center gap-1.5 rounded px-1.5 py-0.5 text-xs text-muted-foreground transition-opacity {hidden ? 'opacity-40 line-through' : 'hover:bg-muted'}"
            onclick={() => toggleSlice(item.label)}
          >
            <span class="h-2.5 w-2.5 rounded-full" style="background-color: {item.color ?? CHART_PALETTE[index % CHART_PALETTE.length]};"></span>
            {item.label}
          </button>
        {/each}
      </div>
    {/if}
    <ChartDataTable columns={exportColumns} rows={exportRows} {locale} />
  {/if}
</div>
