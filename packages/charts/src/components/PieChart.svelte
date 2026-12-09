<script lang="ts">
  import { observeChartWidth } from './chart-utils.js';
  import { chartMessages, formatChartNumberLocale } from './chart-i18n.js';
  import { getChartConfigResolver, type ChartConfig } from './chart-config.js';
  import { resolveSeriesMeta, type ChartDir } from './chart-core-helpers.js';
  import ChartTooltipContent from './ChartTooltipContent.svelte';
  import ChartLegendContent from './ChartLegendContent.svelte';
  import ChartStatusState from './ChartStatusState.svelte';
  import ChartExportToolbar from './ChartExportToolbar.svelte';
  import ChartDataTable from './ChartDataTable.svelte';

  interface Slice {
    label: string;
    value: number;
    color?: string;
  }

  interface Props {
    data: Slice[];
    config?: ChartConfig | undefined;
    size?: number | undefined;
    /** Donut hole ratio (0 = pie, 0.6 = donut) */
    donut?: number | undefined;
    showTooltip?: boolean | undefined;
    showLegend?: boolean | undefined;
    showExport?: boolean | undefined;
    showDataTable?: boolean | undefined;
    exportFilename?: string | undefined;
    loading?: boolean | undefined;
    error?: string | boolean | Error | null | undefined;
    emptyText?: string | undefined;
    onretry?: (() => void) | undefined;
    locale?: string | undefined;
    dir?: ChartDir | undefined;
    onSelect?: ((slice: Slice, index: number) => void) | undefined;
    componentName?: string | undefined;
    class?: string | undefined;
  }

  let {
    data = [],
    config: configProp,
    size = 200,
    donut = 0.6,
    showTooltip = true,
    showLegend = true,
    showExport = false,
    showDataTable = false,
    exportFilename = 'pie-chart',
    loading = false,
    error = null,
    emptyText,
    onretry,
    locale,
    dir,
    onSelect,
    componentName = 'PieChart',
    class: className = '',
  }: Props = $props();

  const readContextConfig = getChartConfigResolver();
  const config = $derived(configProp ?? readContextConfig());
  const msg = $derived(chartMessages(locale));
  let containerEl = $state<HTMLElement | null>(null);
  let measuredWidth = $state(0);
  let tableOpen = $state(false);
  let hiddenSlices = $state<Set<string>>(new Set());
  let hovered = $state<{ key: string; label: string; value: number; percentage: string; color: string } | null>(null);
  let focusedIndex = $state<number | null>(null);

  $effect(() => {
    if (!containerEl) return;
    return observeChartWidth(containerEl, (nextWidth) => {
      measuredWidth = nextWidth;
    });
  });

  function safeSliceValue(value: number): number {
    return Number.isFinite(value) ? Math.max(0, value) : 0;
  }

  function sliceMeta(slice: Slice, index: number): { color: string; label: string } {
    return resolveSeriesMeta(config, slice.label, index, slice.color);
  }

  const renderSize = $derived(measuredWidth > 0 ? Math.max(140, Math.min(measuredWidth, size)) : size);
  const visibleData = $derived(data.filter((d) => !hiddenSlices.has(d.label)));
  const rawTotal = $derived(visibleData.reduce((sum, d) => sum + safeSliceValue(d.value), 0));
  const safeDenom = $derived(rawTotal > 0 ? rawTotal : 1);
  const center = $derived(renderSize / 2);
  const radius = $derived(Math.max(12, renderSize / 2 - 8));
  const innerRadius = $derived(radius * donut);

  function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
    const rad = ((angleDeg - 90) * Math.PI) / 180;
    return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
  }

  function getArcPath(startAngle: number, endAngle: number, outer: number, inner: number): string {
    const sweep = endAngle - startAngle;
    if (sweep <= 0.01) return '';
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
    return visibleData.map((d, idx) => {
      const val = safeSliceValue(d.value);
      const angle = rawTotal > 0 ? (val / safeDenom) * 360 : 0;
      const meta = sliceMeta(d, idx);
      const slice = {
        ...d,
        key: d.label,
        displayLabel: meta.label,
        color: meta.color,
        safeValue: val,
        startAngle: currentAngle,
        endAngle: currentAngle + angle,
        percentage: rawTotal > 0 ? ((val / safeDenom) * 100).toFixed(1) : '0.0',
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

  function handleSliceKeydown(event: KeyboardEvent, index: number): void {
    if (slices.length === 0) return;
    if (event.key === 'ArrowRight' || event.key === 'ArrowDown') {
      event.preventDefault();
      const nextIdx = (index + 1) % slices.length;
      focusedIndex = nextIdx;
      const nextSlice = slices[nextIdx];
      if (nextSlice) {
        hovered = { key: nextSlice.key, label: nextSlice.displayLabel, value: nextSlice.safeValue, percentage: nextSlice.percentage, color: nextSlice.color };
      }
      const paths = containerEl?.querySelectorAll<SVGElement>('[data-pie-slice]');
      paths?.[nextIdx]?.focus();
    } else if (event.key === 'ArrowLeft' || event.key === 'ArrowUp') {
      event.preventDefault();
      const prevIdx = (index - 1 + slices.length) % slices.length;
      focusedIndex = prevIdx;
      const prevSlice = slices[prevIdx];
      if (prevSlice) {
        hovered = { key: prevSlice.key, label: prevSlice.displayLabel, value: prevSlice.safeValue, percentage: prevSlice.percentage, color: prevSlice.color };
      }
      const paths = containerEl?.querySelectorAll<SVGElement>('[data-pie-slice]');
      paths?.[prevIdx]?.focus();
    } else if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      const currentSlice = slices[index];
      if (currentSlice) onSelect?.(currentSlice, index);
    }
  }

  const legendItems = $derived(
    data.map((slice, idx) => {
      const meta = sliceMeta(slice, idx);
      const activeSlice = slices.find((s) => s.label === slice.label);
      return {
        dataKey: slice.label,
        value: activeSlice ? `${meta.label} ${activeSlice.percentage}%` : meta.label,
        color: meta.color,
      };
    }),
  );

  const exportColumns = $derived([msg.category, msg.value, msg.share]);
  const exportRows = $derived(slices.map((s) => [s.displayLabel, s.safeValue, `${s.percentage}%`]));
</script>

<div bind:this={containerEl} class="relative inline-flex max-w-full flex-col items-center gap-3 {className}" data-svadmin-component={componentName} {dir}>
  {#if loading || error || data.length === 0}
    <ChartStatusState {loading} {error} empty={data.length === 0} {emptyText} {onretry} {locale} height={size} />
  {:else}
    {#if showExport || showDataTable}
      <div class="flex w-full justify-end">
        <ChartExportToolbar container={containerEl} columns={exportColumns} rows={exportRows} filename={exportFilename} {locale} showExportButtons={showExport} showDataTableToggle={showDataTable} dataTableOpen={tableOpen} onToggleDataTable={(next) => { tableOpen = next; }} />
      </div>
    {/if}
    {#if tableOpen}
      <ChartDataTable columns={exportColumns} rows={exportRows} {locale} visible={true} />
    {:else}
    <div class="relative flex items-center justify-center">
      <svg viewBox="0 0 {renderSize} {renderSize}" width={renderSize} height={renderSize} class="h-auto max-w-full" role="group" aria-label={componentName === 'DonutChart' ? 'Donut chart' : 'Pie chart'}>
        {#each slices as slice, i (slice.label + '-' + i)}
          {@const pathD = getArcPath(slice.startAngle, slice.endAngle, radius, innerRadius)}
          {#if pathD}
            <path
              role="button"
              tabindex="0"
              data-pie-slice={slice.key}
              aria-label={`${slice.displayLabel}: ${formatChartNumberLocale(slice.safeValue, locale)} (${slice.percentage}%)`}
              d={pathD}
              fill={slice.color}
              class="cursor-pointer transition-all duration-200 hover:opacity-80 focus:outline-none"
              stroke="var(--background)"
              stroke-width={focusedIndex === i ? '3' : '2'}
              onfocus={() => { hovered = { key: slice.key, label: slice.displayLabel, value: slice.safeValue, percentage: slice.percentage, color: slice.color }; focusedIndex = i; }}
              onblur={() => { if (focusedIndex === i) focusedIndex = null; }}
              onmouseenter={() => { hovered = { key: slice.key, label: slice.displayLabel, value: slice.safeValue, percentage: slice.percentage, color: slice.color }; }}
              onmouseleave={() => { hovered = null; }}
              onclick={() => onSelect?.(slice, i)}
              onkeydown={(e) => handleSliceKeydown(e, i)}
            >
              <title>{slice.displayLabel}: {slice.safeValue} ({slice.percentage}%)</title>
              <animate attributeName="opacity" from="0" to="1" dur="0.4s" begin="{i * 0.1}s" fill="freeze" />
            </path>
          {/if}
        {/each}

        {#if donut > 0}
          <text x={center} y={center - 6} text-anchor="middle" fill="var(--foreground)" font-size="20" font-weight="600" class="tabular-nums">
            {formatChartNumberLocale(rawTotal, locale)}
          </text>
          <text x={center} y={center + 12} text-anchor="middle" fill="var(--muted-foreground)" font-size="11">
            {msg.total}
          </text>
        {/if}
      </svg>
      {#if showTooltip && hovered}
        <div class="pointer-events-none absolute top-1 end-1 z-10" data-pie-tooltip-overlay>
          <ChartTooltipContent
            active={true}
            {config}
            hideLabel={true}
            payload={[{
              dataKey: hovered.key,
              name: hovered.label,
              value: `${formatChartNumberLocale(hovered.value, locale)} (${hovered.percentage}%)`,
              color: hovered.color,
            }]}
            {locale}
            {dir}
          />
        </div>
      {/if}
    </div>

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
  {/if}
</div>
