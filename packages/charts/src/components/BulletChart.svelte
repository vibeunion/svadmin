<script lang="ts">
  import ChartInteractiveOverlay from './ChartInteractiveOverlay.svelte';
  import ChartLegendContent from './ChartLegendContent.svelte';
  import ChartStatusState from './ChartStatusState.svelte';
  import ChartExportToolbar from './ChartExportToolbar.svelte';
  import ChartDataTable from './ChartDataTable.svelte';
  import { getChartConfigResolver, type ChartConfig } from './chart-config.js';
  import { observeChartRtl, type ChartDir } from './chart-core-helpers.js';
  import { observeChartWidth } from './chart-utils.js';
  import { chartMessages, formatChartNumberLocale } from './chart-i18n.js';

  export interface BulletDatum {
    label: string;
    value: number;
    target: number;
    max: number;
    ranges?: number[];
  }

  let {
    data = [],
    config: configProp,
    locale,
    dir,
    showTooltip = true,
    showLegend = true,
    showExport = false,
    exportFilename = 'bullet-chart',
    loading = false,
    error = null,
    emptyText,
    onretry,
    onSelect,
    class: className = '',
  }: {
    data?: BulletDatum[];
    config?: ChartConfig;
    locale?: string;
    dir?: ChartDir;
    showTooltip?: boolean;
    showLegend?: boolean;
    showExport?: boolean;
    exportFilename?: string;
    loading?: boolean;
    error?: string | boolean | Error | null;
    emptyText?: string;
    onretry?: () => void;
    onSelect?: (item: BulletDatum, index: number) => void;
    class?: string;
  } = $props();

  const readContextConfig = getChartConfigResolver();
  const config = $derived(configProp ?? readContextConfig());
  let containerEl = $state<HTMLElement | null>(null);
  let measuredWidth = $state(420);
  let isRtl = $state(false);
  let hoveredItem = $state<BulletDatum | null>(null);
  let pointerPos = $state<{ x: number; y: number }>({ x: 210, y: 8 });
  const msg = $derived(chartMessages(locale));

  $effect(() => {
    if (!containerEl) return;
    const stopWidth = observeChartWidth(containerEl, (nextWidth) => {
      measuredWidth = Math.max(220, nextWidth);
    });
    const stopRtl = observeChartRtl(containerEl, () => dir, (nextRtl) => {
      isRtl = nextRtl;
    });
    return () => {
      stopWidth();
      stopRtl();
    };
  });

  const exportColumns = $derived([msg.category, msg.actual, msg.target]);
  const exportRows = $derived(data.map((d) => [d.label, d.value, d.target]));

  function updatePointer(event: PointerEvent): void {
    if (!containerEl) return;
    const rect = containerEl.getBoundingClientRect();
    pointerPos = { x: event.clientX - rect.left, y: event.clientY - rect.top };
  }
</script>

<div bind:this={containerEl} class="relative w-full space-y-3 {className}" data-svadmin-component="BulletChart" data-rtl={isRtl ? 'true' : undefined} {dir}>
  {#if loading || error || data.length === 0}
    <ChartStatusState {loading} {error} empty={data.length === 0} {emptyText} {onretry} {locale} height={120} />
  {:else}
    {#if showExport}
      <div class="flex justify-end">
        <ChartExportToolbar container={containerEl} columns={exportColumns} rows={exportRows} filename={exportFilename} {locale} />
      </div>
    {/if}
    {#each data as item, idx (item.label)}
      {@const safeMax = Math.max(1, Number.isFinite(item.max) ? item.max : 0, item.value, item.target, ...(item.ranges ?? []))}
      {@const ranges = (item.ranges && item.ranges.length > 0 ? item.ranges : [safeMax * 0.5, safeMax * 0.8, safeMax]).slice(0, 3)}
      {@const valPct = Math.min(100, (item.value / safeMax) * 100)}
      {@const tgtPct = Math.min(100, (item.target / safeMax) * 100)}
      <div
        class="space-y-1 cursor-pointer rounded focus-visible:outline-2 focus-visible:outline-ring"
        role="button"
        tabindex="0"
        aria-label={`${item.label}: ${formatChartNumberLocale(item.value, locale)} / ${formatChartNumberLocale(item.target, locale)}`}
        onpointermove={updatePointer}
        onmouseenter={() => (hoveredItem = item)}
        onmouseleave={() => (hoveredItem = null)}
        onclick={() => onSelect?.(item, idx)}
        onkeydown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onSelect?.(item, idx);
          }
        }}
      >
        <div class="flex justify-between text-xs">
          <span class="font-medium text-foreground">{item.label}</span>
          <span class="tabular-nums text-muted-foreground">
            {formatChartNumberLocale(item.value, locale)} / {formatChartNumberLocale(item.target, locale)}
          </span>
        </div>
        <div class="relative h-5 w-full overflow-hidden rounded bg-muted/60">
          {#each [...ranges].sort((a, b) => b - a) as band, bIdx (`${bIdx}-${band}`)}
            <div
              class="absolute inset-y-0 start-0 bg-primary"
              style:width={`${Math.min(100, (band / safeMax) * 100)}%`}
              style:opacity={bIdx === 0 ? '0.08' : bIdx === 1 ? '0.16' : '0.24'}
            ></div>
          {/each}
          <div class="absolute inset-y-1 start-0 rounded-e bg-primary transition-all" style:width={`${valPct}%`}></div>
          <div class="absolute inset-y-0.5 w-0.5 bg-foreground" style:inset-inline-start={`${tgtPct}%`} title={`${msg.target} ${formatChartNumberLocale(item.target, locale)}`}></div>
        </div>
      </div>
    {/each}
    {#if showTooltip && hoveredItem}
      <ChartInteractiveOverlay
        visible
        x={pointerPos.x}
        y={pointerPos.y}
        containerWidth={measuredWidth}
        {config}
        title={hoveredItem.label}
        items={[
          { name: msg.actual, dataKey: 'actual', value: formatChartNumberLocale(hoveredItem.value, locale), color: 'var(--primary)' },
          { name: msg.target, dataKey: 'target', value: formatChartNumberLocale(hoveredItem.target, locale), color: 'var(--foreground)' },
        ]}
        {locale}
      />
    {/if}
    {#if showLegend}
      <ChartLegendContent
        payload={[
          { dataKey: 'actual', value: msg.actual, color: 'var(--primary)' },
          { dataKey: 'target', value: msg.target, color: 'var(--foreground)' },
        ]}
        {config}
        {locale}
        {dir}
      />
    {/if}
    <ChartDataTable columns={exportColumns} rows={exportRows} {locale} />
  {/if}
</div>
