<script lang="ts">
  import ChartInteractiveOverlay from './ChartInteractiveOverlay.svelte';
  import ChartStatusState from './ChartStatusState.svelte';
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
    locale,
    showTooltip = true,
    showLegend = true,
    loading = false,
    error = null,
    emptyText,
    onSelect,
    class: className = '',
  }: {
    data?: BulletDatum[];
    locale?: string;
    showTooltip?: boolean;
    showLegend?: boolean;
    loading?: boolean;
    error?: string | boolean | Error | null;
    emptyText?: string;
    onSelect?: (item: BulletDatum, index: number) => void;
    class?: string;
  } = $props();

  let containerEl = $state<HTMLElement | null>(null);
  let measuredWidth = $state(420);
  let hoveredItem = $state<BulletDatum | null>(null);
  const msg = $derived(chartMessages(locale));

  $effect(() => {
    if (!containerEl) return;
    return observeChartWidth(containerEl, (nextWidth) => {
      measuredWidth = Math.max(220, nextWidth);
    });
  });
</script>

<div bind:this={containerEl} class="relative w-full space-y-3 {className}" data-svadmin-component="BulletChart">
  {#if loading || error || data.length === 0}
    <ChartStatusState {loading} {error} empty={data.length === 0} {emptyText} {locale} height={120} />
  {:else}
    {#each data as item, idx (item.label)}
      {@const safeMax = Math.max(1, item.max, item.value, item.target, ...(item.ranges ?? []))}
      {@const ranges = (item.ranges && item.ranges.length > 0 ? item.ranges : [safeMax * 0.5, safeMax * 0.8, safeMax]).slice(0, 3)}
      {@const valPct = Math.min(100, (item.value / safeMax) * 100)}
      {@const tgtPct = Math.min(100, (item.target / safeMax) * 100)}
      <div
        class="space-y-1"
        role="group"
        aria-label={item.label}
        onmouseenter={() => (hoveredItem = item)}
        onmouseleave={() => (hoveredItem = null)}
        onclick={() => onSelect?.(item, idx)}
      >
        <div class="flex justify-between text-xs">
          <span class="font-medium text-foreground">{item.label}</span>
          <span class="tabular-nums text-muted-foreground">
            {formatChartNumberLocale(item.value, locale)} / {formatChartNumberLocale(item.target, locale)}
          </span>
        </div>
        <div class="relative h-5 w-full overflow-hidden rounded bg-muted/60">
          {#each [...ranges].sort((a, b) => b - a) as band, bIdx (band + bIdx)}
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
        x={measuredWidth / 2}
        y={8}
        containerWidth={measuredWidth}
        title={hoveredItem.label}
        items={[
          { name: msg.actual, value: formatChartNumberLocale(hoveredItem.value, locale), color: 'var(--primary)' },
          { name: msg.target, value: formatChartNumberLocale(hoveredItem.target, locale), color: 'var(--foreground)' },
        ]}
        {locale}
      />
    {/if}
    {#if showLegend}
      <div class="flex flex-wrap gap-4 pt-1 text-xs text-muted-foreground" data-chart-legend>
        <span class="inline-flex items-center gap-1.5"><span class="h-2.5 w-2.5 rounded-sm bg-primary"></span>{msg.actual}</span>
        <span class="inline-flex items-center gap-1.5"><span class="h-2.5 w-0.5 bg-foreground"></span>{msg.target}</span>
      </div>
    {/if}
  {/if}
</div>
