<script lang="ts">
  import { onMount } from 'svelte';
  import ChartTooltip from './ChartTooltip.svelte';
  import { CHART_PALETTE, observeChartWidth, type MarkLineSpec } from './chart-utils.js';

  interface DataPoint {
    label: string;
    value: number;
    color?: string;
  }

  export interface BarSeriesItem {
    name: string;
    data: number[];
    color?: string;
  }

  interface Props {
    data?: DataPoint[];
    categories?: string[];
    series?: BarSeriesItem[];
    height?: number;
    stacked?: boolean;
    orientation?: 'vertical' | 'horizontal';
    markLine?: MarkLineSpec[];
    /** Show value labels on top of bars */
    showValues?: boolean;
    showLegend?: boolean;
    showTooltip?: boolean;
    class?: string;
  }

  let {
    data = [],
    categories = [],
    series,
    height = 200,
    stacked = false,
    orientation = 'vertical',
    markLine = [],
    showValues = true,
    showLegend = true,
    showTooltip = true,
    class: className = '',
  }: Props = $props();

  let containerEl = $state<HTMLDivElement | null>(null);
  let containerWidth = $state(480);
  let hiddenSeries = $state<Set<string>>(new Set());
  let hovered = $state<{ label: string; seriesName: string; value: number; color?: string | undefined } | null>(null);

  onMount(() => {
    if (!containerEl) return;
    return observeChartWidth(containerEl, (w) => {
      containerWidth = Math.max(260, w);
    });
  });

  const normalizedCategories = $derived(
    categories.length > 0 ? categories : data.map((d) => d.label),
  );
  const resolvedSeries = $derived<BarSeriesItem[]>(
    series && series.length > 0
      ? series
      : [{ name: 'Value', data: data.map((d) => d.value), color: 'var(--primary)' }],
  );
  const visibleSeries = $derived(resolvedSeries.filter((s) => !hiddenSeries.has(s.name)));
  const maxValue = $derived.by(() => {
    if (stacked && normalizedCategories.length > 0) {
      const totals = normalizedCategories.map((_, i) =>
        visibleSeries.reduce((sum, s) => sum + Math.max(0, s.data[i] ?? 0), 0),
      );
      return Math.max(1, ...totals, ...markLine.map((m) => m.value));
    }
    return Math.max(1, ...visibleSeries.flatMap((s) => s.data), ...data.map((d) => d.value), ...markLine.map((m) => m.value));
  });
  const groupCount = $derived(Math.max(1, normalizedCategories.length));
  const seriesCount = $derived(stacked ? 1 : Math.max(1, visibleSeries.length));
  const singleBarW = $derived(Math.max(14, Math.min(48, 360 / (groupCount * seriesCount))));
  const groupWidth = $derived(singleBarW * seriesCount + Math.max(0, seriesCount - 1) * 4);
  const gap = $derived(Math.max(10, groupWidth * 0.25));
  const totalWidth = $derived(
    orientation === 'horizontal'
      ? Math.max(320, containerWidth)
      : Math.max(groupCount * (groupWidth + gap) - gap + 48, Math.min(containerWidth, 560)),
  );
  const hPlotLeft = 84;
  const hPlotRight = 24;
  const hRowHeight = 28;
  const totalSvgHeight = $derived(
    orientation === 'horizontal'
      ? Math.max(height, normalizedCategories.length * (hRowHeight * (stacked ? 1 : seriesCount) + 12) + 28)
      : height + 30,
  );

  function toggleSeries(name: string): void {
    const next = new Set(hiddenSeries);
    if (next.has(name)) next.delete(name); else next.add(name);
    hiddenSeries = next;
  }
</script>

<div bind:this={containerEl} class="w-full space-y-2 {className}" data-svadmin-component="BarChart" data-orientation={orientation} data-stacked={stacked ? 'true' : undefined}>
  {#if showLegend && resolvedSeries.length > 1}
    <div class="flex flex-wrap items-center gap-3 text-xs" data-chart-legend>
      {#each resolvedSeries as s, idx (s.name)}
        <button
          type="button"
          class="inline-flex items-center gap-1.5 rounded px-1.5 py-0.5 transition-opacity {hiddenSeries.has(s.name) ? 'opacity-40 line-through' : 'hover:bg-muted'}"
          onclick={() => toggleSeries(s.name)}
        >
          <span class="h-2.5 w-2.5 rounded-xs" style:background-color={s.color ?? CHART_PALETTE[idx % CHART_PALETTE.length]}></span>
          <span>{s.name}</span>
        </button>
      {/each}
    </div>
  {/if}
  {#if showTooltip && hovered}
    <ChartTooltip title={hovered.label} seriesName={hovered.seriesName} value={hovered.value} color={hovered.color} />
  {/if}
  <div class="w-full overflow-x-auto">
    <svg viewBox="0 0 {totalWidth} {totalSvgHeight}" class="w-full" style="min-width: {Math.min(totalWidth, 280)}px;">
      {#if orientation === 'horizontal'}
        {@const plotW = Math.max(60, totalWidth - hPlotLeft - hPlotRight)}
        {#each normalizedCategories as catLabel, i (i)}
          {@const slotH = (stacked ? 1 : seriesCount) * hRowHeight + 12}
          {@const rowY = 12 + i * slotH}
          <text x={hPlotLeft - 8} y={rowY + (stacked ? hRowHeight / 2 : ((seriesCount * hRowHeight) / 2))} text-anchor="end" dominant-baseline="middle" fill="var(--muted-foreground)" font-size="10">{catLabel}</text>
          {#if stacked}
            {#each visibleSeries as s, sIdx (s.name)}
              {@const offset = visibleSeries.slice(0, sIdx).reduce((acc, prev) => acc + Math.max(0, prev.data[i] ?? 0), 0)}
              {@const val = Math.max(0, s.data[i] ?? 0)}
              {@const bx = hPlotLeft + (offset / maxValue) * plotW}
              {@const bw = (val / maxValue) * plotW}
              {@const fill = (!series && data[i]?.color) ? (data[i]?.color ?? (s.color ?? CHART_PALETTE[sIdx % CHART_PALETTE.length])) : (s.color ?? CHART_PALETTE[sIdx % CHART_PALETTE.length])}
              <rect role="presentation" x={bx} y={rowY + 4} width={Math.max(1, bw)} height={hRowHeight - 8} rx="3" {fill} opacity="0.88"
                onmouseenter={() => { hovered = { label: catLabel, seriesName: s.name, value: val, color: fill }; }}
                onmouseleave={() => { hovered = null; }}
              ><title>{catLabel} · {s.name}: {val}</title></rect>
            {/each}
          {:else}
            {#each visibleSeries as s, sIdx (s.name)}
              {@const val = Math.max(0, s.data[i] ?? 0)}
              {@const bw = (val / maxValue) * plotW}
              {@const by = rowY + sIdx * hRowHeight + 4}
              {@const fill = (!series && data[i]?.color) ? (data[i]?.color ?? (s.color ?? CHART_PALETTE[sIdx % CHART_PALETTE.length])) : (s.color ?? CHART_PALETTE[sIdx % CHART_PALETTE.length])}
              <rect role="presentation" x={hPlotLeft} y={by} width={Math.max(1, bw)} height={hRowHeight - 8} rx="3" {fill} opacity="0.88"
                onmouseenter={() => { hovered = { label: catLabel, seriesName: s.name, value: val, color: fill }; }}
                onmouseleave={() => { hovered = null; }}
              ><title>{catLabel} · {s.name}: {val}</title></rect>
            {/each}
          {/if}
        {/each}
      {:else}
        {#each markLine as line (line.value + (line.label ?? ''))}
          {@const ly = height - (line.value / maxValue) * (height - 20)}
          <line x1="16" y1={ly} x2={totalWidth - 16} y2={ly} stroke={line.color ?? 'var(--warning)'} stroke-dasharray="4 4" stroke-width="1.5" />
          {#if line.label}
            <text x={totalWidth - 20} y={ly - 4} text-anchor="end" fill={line.color ?? 'var(--warning)'} font-size="10">{line.label}</text>
          {/if}
        {/each}
        {#each normalizedCategories as catLabel, i (i)}
          {@const groupX = 24 + i * (groupWidth + gap)}
          {#if stacked}
            {#each visibleSeries as s, sIdx (s.name)}
              {@const offset = visibleSeries.slice(0, sIdx).reduce((acc, prev) => acc + Math.max(0, prev.data[i] ?? 0), 0)}
              {@const val = Math.max(0, s.data[i] ?? 0)}
              {@const barHeight = (val / maxValue) * (height - 20)}
              {@const offsetH = (offset / maxValue) * (height - 20)}
              {@const y = height - offsetH - barHeight}
              {@const fill = (!series && data[i]?.color) ? (data[i]?.color ?? (s.color ?? CHART_PALETTE[sIdx % CHART_PALETTE.length])) : (s.color ?? CHART_PALETTE[sIdx % CHART_PALETTE.length])}
              <rect role="presentation" x={groupX} {y} width={singleBarW} height={barHeight} rx="2" {fill} opacity="0.88" class="transition-all duration-300 hover:opacity-100"
                onmouseenter={() => { hovered = { label: catLabel, seriesName: s.name, value: val, color: fill }; }}
                onmouseleave={() => { hovered = null; }}
              ><title>{catLabel} · {s.name}: {val}</title></rect>
            {/each}
          {:else}
            {#each visibleSeries as s, sIdx (s.name)}
              {@const val = s.data[i] ?? 0}
              {@const barHeight = (val / maxValue) * (height - 20)}
              {@const x = groupX + sIdx * (singleBarW + 4)}
              {@const y = height - barHeight}
              {@const fill = (!series && data[i]?.color) ? (data[i]?.color ?? (s.color ?? CHART_PALETTE[sIdx % CHART_PALETTE.length])) : (s.color ?? CHART_PALETTE[sIdx % CHART_PALETTE.length])}
              <rect role="presentation" {x} {y} width={singleBarW} height={barHeight} rx="4" {fill} opacity="0.88" class="transition-all duration-300 hover:opacity-100"
                onmouseenter={() => { hovered = { label: catLabel, seriesName: s.name, value: val, color: fill }; }}
                onmouseleave={() => { hovered = null; }}
              ><title>{catLabel} · {s.name}: {val}</title></rect>
              {#if showValues && visibleSeries.length <= 2}
                <text x={x + singleBarW / 2} y={y - 6} text-anchor="middle" fill="var(--muted-foreground)" font-size="11" font-weight="500">{val}</text>
              {/if}
            {/each}
          {/if}
          <text x={groupX + groupWidth / 2} y={height + 16} text-anchor="middle" fill="var(--muted-foreground)" font-size="10">{catLabel}</text>
        {/each}
      {/if}
    </svg>
  </div>
</div>
