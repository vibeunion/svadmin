<script lang="ts">
  import { observeChartWidth } from './chart-utils.js';
  import { chartMessages, formatChartNumberLocale } from './chart-i18n.js';
  import ChartTooltip from './ChartTooltip.svelte';
  import ChartStatusState from './ChartStatusState.svelte';
  import ChartExportToolbar from './ChartExportToolbar.svelte';
  import ChartDataTable from './ChartDataTable.svelte';

  interface Slice {
    label: string;
    value: number;
    color: string;
  }

  interface Props {
    data: Slice[];
    size?: number | undefined;
    /** Donut hole ratio (0 = pie, 0.6 = donut) */
    donut?: number | undefined;
    showTooltip?: boolean | undefined;
    showLegend?: boolean | undefined;
    showExport?: boolean | undefined;
    exportFilename?: string | undefined;
    loading?: boolean | undefined;
    error?: string | boolean | Error | null | undefined;
    emptyText?: string | undefined;
    locale?: string | undefined;
    onSelect?: ((slice: Slice, index: number) => void) | undefined;
    componentName?: string | undefined;
    class?: string | undefined;
  }

  let {
    data = [],
    size = 200,
    donut = 0.6,
    showTooltip = true,
    showLegend = true,
    showExport = false,
    exportFilename = 'pie-chart',
    loading = false,
    error = null,
    emptyText,
    locale,
    onSelect,
    componentName = 'PieChart',
    class: className = '',
  }: Props = $props();

  const msg = $derived(chartMessages(locale));
  let containerEl = $state<HTMLElement | null>(null);
  let measuredWidth = $state(0);
  let hiddenSlices = $state<Set<string>>(new Set());
  let hovered = $state<{ label: string; value: number; percentage: string; color: string } | null>(null);

  $effect(() => {
    if (!containerEl) return;
    return observeChartWidth(containerEl, (nextWidth) => {
      measuredWidth = nextWidth;
    });
  });

  const renderSize = $derived(measuredWidth > 0 ? Math.max(140, Math.min(measuredWidth, size)) : size);
  const visibleData = $derived(data.filter((d) => !hiddenSlices.has(d.label)));
  const total = $derived(visibleData.reduce((sum, d) => sum + d.value, 0) || 1);
  const center = $derived(renderSize / 2);
  const radius = $derived(renderSize / 2 - 8);
  const innerRadius = $derived(radius * donut);

  function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
    const rad = ((angleDeg - 90) * Math.PI) / 180;
    return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
  }

  function getArcPath(startAngle: number, endAngle: number, outer: number, inner: number): string {
    const sweep = endAngle - startAngle;
    if (sweep >= 359.99) {
      // 单分片占满 100% 时拆成两段 180° 圆弧，防止 SVG 同点起止弧被吞掉。
      const half = startAngle + 180;
      return `${getArcPath(startAngle, half, outer, inner)} ${getArcPath(half, endAngle - 0.01, outer, inner)}`;
    }
    const startOuter = polarToCartesian(center, center, outer, endAngle);
    const endOuter = polarToCartesian(center, center, outer, startAngle);
    const startInner = polarToCartesian(center, center, inner, startAngle);
    const endInner = polarToCartesian(center, center, inner, endAngle);
    const largeArc = sweep > 180 ? 1 : 0;

    return [
      `M ${startOuter.x} ${startOuter.y}`,
      `A ${outer} ${outer} 0 ${largeArc} 0 ${endOuter.x} ${endOuter.y}`,
      inner > 0 ? `L ${startInner.x} ${startInner.y}` : `L ${center} ${center}`,
      inner > 0 ? `A ${inner} ${inner} 0 ${largeArc} 1 ${endInner.x} ${endInner.y}` : '',
      'Z',
    ].join(' ');
  }

  const slices = $derived.by(() => {
    let currentAngle = 0;
    return visibleData.map((d) => {
      const angle = (d.value / total) * 360;
      const slice = {
        ...d,
        startAngle: currentAngle,
        endAngle: currentAngle + angle,
        percentage: ((d.value / total) * 100).toFixed(1),
      };
      currentAngle += angle;
      return slice;
    });
  });

  function toggleSlice(label: string): void {
    const next = new Set(hiddenSlices);
    if (next.has(label)) next.delete(label);
    else if (visibleData.length > 1) next.add(label);
    hiddenSlices = next;
  }

  const exportColumns = $derived([msg.category, msg.value, msg.share]);
  const exportRows = $derived(slices.map((s) => [s.label, s.value, `${s.percentage}%`]));
</script>

<div bind:this={containerEl} class="relative inline-flex max-w-full flex-col items-center gap-3 {className}" data-svadmin-component={componentName}>
  {#if loading || error || data.length === 0}
    <ChartStatusState {loading} {error} empty={data.length === 0} {emptyText} {locale} height={size} />
  {:else}
    {#if showExport}
      <div class="flex w-full justify-end">
        <ChartExportToolbar container={containerEl} columns={exportColumns} rows={exportRows} filename={exportFilename} {locale} />
      </div>
    {/if}
    <div class="relative flex items-center justify-center">
      <svg viewBox="0 0 {renderSize} {renderSize}" width={renderSize} height={renderSize} class="h-auto max-w-full" role="img" aria-label={componentName === 'DonutChart' ? 'Donut chart' : 'Pie chart'}>
        {#each slices as slice, i (slice.label)}
          <path
            role="presentation"
            d={getArcPath(slice.startAngle, slice.endAngle, radius, innerRadius)}
            fill={slice.color}
            class="cursor-pointer transition-all duration-200 hover:opacity-80"
            stroke="var(--background)"
            stroke-width="2"
            onmouseenter={() => { hovered = { label: slice.label, value: slice.value, percentage: slice.percentage, color: slice.color }; }}
            onmouseleave={() => { hovered = null; }}
            onclick={() => onSelect?.(slice, i)}
          >
            <title>{slice.label}: {slice.value} ({slice.percentage}%)</title>
            <animate attributeName="opacity" from="0" to="1" dur="0.4s" begin="{i * 0.1}s" fill="freeze" />
          </path>
        {/each}

        {#if donut > 0}
          <text x={center} y={center - 6} text-anchor="middle" fill="var(--foreground)" font-size="20" font-weight="600">
            {formatChartNumberLocale(total, locale)}
          </text>
          <text x={center} y={center + 12} text-anchor="middle" fill="var(--muted-foreground)" font-size="11">
            {msg.total}
          </text>
        {/if}
      </svg>
      {#if showTooltip && hovered}
        <div class="pointer-events-none absolute top-1 right-1 z-10" data-pie-tooltip-overlay>
          <ChartTooltip title={hovered.label} value={`${formatChartNumberLocale(hovered.value, locale)} (${hovered.percentage}%)`} color={hovered.color} />
        </div>
      {/if}
    </div>

    {#if showLegend}
      <div class="flex flex-wrap justify-center gap-x-3 gap-y-1" data-chart-legend>
        {#each data as slice (slice.label)}
          {@const hidden = hiddenSlices.has(slice.label)}
          {@const activeSlice = slices.find((s) => s.label === slice.label)}
          <button
            type="button"
            aria-pressed={!hidden}
            class="inline-flex items-center gap-1.5 rounded px-1.5 py-0.5 text-xs transition-opacity {hidden ? 'opacity-40 line-through' : 'hover:bg-muted'}"
            onclick={() => toggleSlice(slice.label)}
          >
            <span class="h-2.5 w-2.5 rounded-full" style="background-color: {slice.color};"></span>
            <span class="text-muted-foreground">{slice.label}</span>
            {#if activeSlice}
              <span class="font-medium text-foreground">{activeSlice.percentage}%</span>
            {/if}
          </button>
        {/each}
      </div>
    {/if}
    <ChartDataTable columns={exportColumns} rows={exportRows} {locale} />
  {/if}
</div>
