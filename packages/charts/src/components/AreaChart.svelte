<script lang="ts">
  import { onMount } from 'svelte';
  import { cn } from './chart-utils.js';
  import ChartTooltip from './ChartTooltip.svelte';
  import { CHART_PALETTE, observeChartWidth, smoothLinePath, type MarkLineSpec } from './chart-utils.js';

  interface AreaPoint {
    label: string;
    value: number;
    color?: string;
  }

  export interface AreaSeriesItem {
    name: string;
    data: number[];
    color?: string;
  }

  interface Props {
    data?: AreaPoint[];
    categories?: string[];
    series?: AreaSeriesItem[];
    height?: number;
    strokeWidth?: number;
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
    strokeWidth = 2,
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
  let hovered = $state<{ label: string; seriesName: string; value: number; color?: string | undefined } | null>(null);

  onMount(() => {
    if (!containerEl) return;
    return observeChartWidth(containerEl, (w) => {
      measuredWidth = w;
    });
  });

  const width = $derived(Math.max(measuredWidth, 480));
  const padding = { top: 16, right: 16, bottom: 28, left: 36 };
  const labels = $derived(categories.length > 0 ? categories : data.map((d) => d.label));
  const resolvedSeries = $derived<AreaSeriesItem[]>(
    series && series.length > 0 ? series : [{ name: 'Value', data: data.map((d) => d.value), color: 'var(--primary, currentColor)' }],
  );
  const visibleSeries = $derived(resolvedSeries.filter((s) => !hiddenSeries.has(s.name)));
  const maxValue = $derived(Math.max(1, ...visibleSeries.flatMap((s) => s.data), ...data.map((point) => point.value), ...markLine.map((m) => m.value)));
  const innerWidth = $derived(width - padding.left - padding.right);
  const innerHeight = $derived(height - padding.top - padding.bottom);
  const gridLines = $derived([0, 0.25, 0.5, 0.75, 1]);

  function getX(index: number, count: number): number {
    return padding.left + (count <= 1 ? innerWidth / 2 : (index / (count - 1)) * innerWidth);
  }
  function getY(val: number): number {
    return padding.top + innerHeight - (val / maxValue) * innerHeight;
  }
  function toggleSeries(name: string): void {
    const next = new Set(hiddenSeries);
    if (next.has(name)) next.delete(name); else next.add(name);
    hiddenSeries = next;
  }
</script>

<div bind:this={containerEl} class={cn('svadmin-area-chart space-y-2', className)} data-slot="area-chart" data-smooth={smooth ? 'true' : undefined}>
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
  <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Area chart" preserveAspectRatio="none">
    {#each gridLines as ratio (ratio)}
      {@const y = padding.top + innerHeight * ratio}
      <line x1={padding.left} y1={y} x2={width - padding.right} y2={y} stroke="var(--border, currentColor)" stroke-width="1" opacity="0.6" />
      <text x={padding.left - 6} y={y + 3} text-anchor="end" fill="var(--muted-foreground, currentColor)" font-size="10">{Math.round(maxValue * (1 - ratio))}</text>
    {/each}
    {#each markLine as line (line.value + (line.label ?? ''))}
      {@const ly = getY(line.value)}
      <line x1={padding.left} y1={ly} x2={width - padding.right} y2={ly} stroke={line.color ?? 'var(--warning)'} stroke-width="1.5" stroke-dasharray="4 4" />
    {/each}
    {#each visibleSeries as s, sIdx (s.name)}
      {@const stroke = s.color ?? CHART_PALETTE[sIdx % CHART_PALETTE.length]}
      {@const coords = s.data.map((v, index) => ({ x: getX(index, s.data.length), y: getY(v), value: v, label: labels[index] ?? String(index) }))}
      {@const linePoints = coords.map((point) => `${point.x},${point.y}`).join(' ')}
      {@const smoothStrokePath = smooth ? smoothLinePath(coords) : ''}
      {@const areaPath = coords.length
        ? smooth
          ? `${smoothStrokePath} L ${coords.at(-1)?.x ?? 0} ${padding.top + innerHeight} L ${coords[0]?.x ?? 0} ${padding.top + innerHeight} Z`
          : `M ${coords[0]?.x ?? 0} ${padding.top + innerHeight} L ${linePoints.replace(/ /gu, ' L ')} L ${coords.at(-1)?.x ?? 0} ${padding.top + innerHeight} Z`
        : ''}
      {#if fill && areaPath}
        <path d={areaPath} fill={stroke} opacity={visibleSeries.length > 1 ? 0.12 : 0.16} />
      {/if}
      {#if smooth && smoothStrokePath}
        <path d={smoothStrokePath} fill="none" {stroke} stroke-width={strokeWidth} stroke-linejoin="round" stroke-linecap="round" />
      {:else if linePoints}
        <polyline points={linePoints} fill="none" {stroke} stroke-width={strokeWidth} stroke-linejoin="round" stroke-linecap="round" />
      {/if}
      {#each coords as point, index (index)}
        <circle
          role="presentation"
          cx={point.x}
          cy={point.y}
          r="3"
          fill={(!series && data[index]?.color) ? (data[index]?.color ?? stroke) : stroke}
          onmouseenter={() => { hovered = { label: point.label, seriesName: s.name, value: point.value, color: stroke }; }}
          onmouseleave={() => { hovered = null; }}
        ><title>{point.label} · {s.name}: {point.value}</title></circle>
      {/each}
    {/each}
    {#each labels as catLabel, index (index)}
      <text x={getX(index, labels.length)} y={height - 8} text-anchor="middle" fill="var(--muted-foreground, currentColor)" font-size="10">{catLabel}</text>
    {/each}
  </svg>
</div>

<style>
  .svadmin-area-chart { width: 100%; color: var(--foreground, currentColor); }
  .svadmin-area-chart svg { display: block; width: 100%; height: auto; }
</style>
