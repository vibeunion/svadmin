<script lang="ts">
  import { onMount } from 'svelte';
  import ChartTooltip from './ChartTooltip.svelte';
  import { CHART_PALETTE, observeChartWidth, smoothLinePath, type MarkLineSpec } from './chart-utils.js';

  interface DataPoint {
    label: string;
    value: number;
  }

  export interface LineSeriesItem {
    name: string;
    data: number[];
    color?: string;
  }

  interface Props {
    data?: DataPoint[];
    categories?: string[];
    series?: LineSeriesItem[];
    height?: number;
    color?: string;
    showDots?: boolean;
    fill?: boolean;
    smooth?: boolean;
    markLine?: MarkLineSpec[];
    showLegend?: boolean;
    showTooltip?: boolean;
    class?: string;
  }

  let {
    data = [],
    categories = [],
    series,
    height = 200,
    color = 'var(--primary)',
    showDots = true,
    fill = true,
    smooth = false,
    markLine = [],
    showLegend = true,
    showTooltip = true,
    class: className = '',
  }: Props = $props();

  let containerEl = $state<HTMLDivElement | null>(null);
  let measuredWidth = $state(0);
  let hiddenSeries = $state<Set<string>>(new Set());
  let hovered = $state<{ label: string; seriesName: string; value: number; x?: number | undefined; color?: string | undefined } | null>(null);

  onMount(() => {
    if (!containerEl) return;
    return observeChartWidth(containerEl, (w) => {
      measuredWidth = w;
    });
  });

  const labels = $derived(categories.length > 0 ? categories : data.map((d) => d.label));
  const resolvedSeries = $derived<LineSeriesItem[]>(
    series && series.length > 0 ? series : [{ name: 'Value', data: data.map((d) => d.value), color }],
  );
  const visibleSeries = $derived(resolvedSeries.filter((s) => !hiddenSeries.has(s.name)));

  const padding = { top: 20, right: 20, bottom: 30, left: 40 };
  const chartWidth = $derived(Math.max(measuredWidth, labels.length * 60, 300));
  const chartHeight = $derived(height - padding.top - padding.bottom);

  const allValues = $derived([...visibleSeries.flatMap((s) => s.data), ...markLine.map((m) => m.value)]);
  const maxValue = $derived(Math.max(...allValues, 1));
  const minValue = $derived(Math.min(...allValues, 0));
  const range = $derived(maxValue - minValue || 1);

  function getX(i: number): number {
    if (labels.length <= 1) return padding.left + (chartWidth - padding.left - padding.right) / 2;
    return padding.left + (i / (labels.length - 1)) * (chartWidth - padding.left - padding.right);
  }
  function getY(value: number): number {
    return padding.top + chartHeight - ((value - minValue) / range) * chartHeight;
  }
  function toggleSeries(name: string): void {
    const next = new Set(hiddenSeries);
    if (next.has(name)) next.delete(name); else next.add(name);
    hiddenSeries = next;
  }
</script>

<div bind:this={containerEl} class="w-full space-y-2 {className}" data-svadmin-component="LineChart" data-smooth={smooth ? 'true' : undefined}>
  {#if showLegend && resolvedSeries.length > 1}
    <div class="flex flex-wrap items-center gap-3 text-xs" data-chart-legend>
      {#each resolvedSeries as s, idx (s.name)}
        <button
          type="button"
          class="inline-flex items-center gap-1.5 rounded px-1.5 py-0.5 transition-opacity {hiddenSeries.has(s.name) ? 'opacity-40 line-through' : 'hover:bg-muted'}"
          onclick={() => toggleSeries(s.name)}
        >
          <span class="h-2.5 w-2.5 rounded-full" style:background-color={s.color ?? CHART_PALETTE[idx % CHART_PALETTE.length]}></span>
          <span>{s.name}</span>
        </button>
      {/each}
    </div>
  {/if}
  {#if showTooltip && hovered}
    <ChartTooltip title={hovered.label} seriesName={hovered.seriesName} value={hovered.value} color={hovered.color} />
  {/if}
  <div class="w-full overflow-x-auto">
    <svg viewBox="0 0 {chartWidth} {height}" class="w-full" style="min-width: {Math.min(chartWidth, 300)}px;">
      {#each [0, 0.25, 0.5, 0.75, 1] as ratio, _i (_i)}
        {@const y = padding.top + chartHeight * (1 - ratio)}
        <line x1={padding.left} y1={y} x2={chartWidth - padding.right} y2={y} stroke="var(--border)" stroke-width="1" stroke-dasharray={ratio === 0 ? 'none' : '4 4'} opacity="0.5" />
        <text x={padding.left - 8} y={y + 4} text-anchor="end" fill="var(--muted-foreground)" font-size="10">{Math.round(minValue + range * ratio)}</text>
      {/each}
      {#each markLine as line (line.value + (line.label ?? ''))}
        {@const ly = getY(line.value)}
        <line x1={padding.left} y1={ly} x2={chartWidth - padding.right} y2={ly} stroke={line.color ?? 'var(--warning)'} stroke-width="1.5" stroke-dasharray="4 4" />
        {#if line.label}
          <text x={chartWidth - padding.right} y={ly - 4} text-anchor="end" fill={line.color ?? 'var(--warning)'} font-size="10">{line.label}</text>
        {/if}
      {/each}
      {#if hovered?.x !== undefined}
        <line x1={hovered.x} y1={padding.top} x2={hovered.x} y2={padding.top + chartHeight} stroke="var(--muted-foreground)" stroke-width="1" stroke-dasharray="2 2" opacity="0.5" />
      {/if}
      {#each visibleSeries as s, sIdx (s.name)}
        {@const stroke = s.color ?? CHART_PALETTE[sIdx % CHART_PALETTE.length]}
        {@const pts = s.data.map((v, i) => ({ x: getX(i), y: getY(v), v, label: labels[i] ?? String(i) }))}
        {@const linePath = smooth ? smoothLinePath(pts) : pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ')}
        {#if fill && pts.length > 1 && visibleSeries.length === 1}
          {@const lastPt = pts[pts.length - 1]}
          {@const firstPt = pts[0]}
          {#if lastPt && firstPt}
            <path d={`${linePath} L ${lastPt.x} ${padding.top + chartHeight} L ${firstPt.x} ${padding.top + chartHeight} Z`} fill={stroke} opacity="0.08" />
          {/if}
        {/if}
        {#if pts.length > 1}
          <path d={linePath} fill="none" {stroke} stroke-width="2" stroke-linecap="round" stroke-linejoin="round" />
        {/if}
        {#if showDots}
          {#each pts as p, pIdx (pIdx)}
            <circle
              role="presentation"
              cx={p.x}
              cy={p.y}
              r="3.5"
              fill={stroke}
              onmouseenter={() => { hovered = { label: p.label, seriesName: s.name, value: p.v, x: p.x, color: stroke }; }}
              onmouseleave={() => { hovered = null; }}
            ><title>{p.label} · {s.name}: {p.v}</title></circle>
          {/each}
        {/if}
      {/each}
      {#each labels as catLabel, i (i)}
        <text x={getX(i)} y={height - 8} text-anchor="middle" fill="var(--muted-foreground)" font-size="10">{catLabel}</text>
      {/each}
    </svg>
  </div>
</div>
