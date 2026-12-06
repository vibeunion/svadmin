<script lang="ts">
  import ChartTooltip from './ChartTooltip.svelte';
  import { observeChartWidth } from './chart-utils.js';

  interface Cell {
    x: string;
    y: string;
    value: number;
  }

  interface Props {
    data: Cell[];
    xLabels?: string[];
    yLabels?: string[];
    cellSize?: number;
    gap?: number;
    max?: number;
    format?: (value: number) => string;
    showTooltip?: boolean;
    class?: string;
  }

  let {
    data,
    xLabels,
    yLabels,
    cellSize = 36,
    gap = 4,
    max,
    format = (value: number) => value.toLocaleString(),
    showTooltip = true,
    class: className = '',
  }: Props = $props();

  let containerEl = $state<HTMLElement | null>(null);
  let measuredWidth = $state(0);
  let hoveredCell = $state<{ x: string; y: string; value: number | undefined } | null>(null);

  $effect(() => {
    if (!containerEl) return;
    return observeChartWidth(containerEl, (nextWidth) => {
      measuredWidth = nextWidth;
    });
  });

  const xs = $derived(xLabels ?? [...new Set(data.map((cell) => cell.x))]);
  const ys = $derived(yLabels ?? [...new Set(data.map((cell) => cell.y))]);
  const ceiling = $derived(max ?? Math.max(...data.map((cell) => cell.value), 1));
  const labelSpace = 72;
  const effectiveCellSize = $derived.by(() => {
    if (measuredWidth <= 0 || xs.length === 0) return cellSize;
    const fitted = Math.floor((measuredWidth - labelSpace - xs.length * gap) / xs.length);
    return Math.max(18, Math.min(cellSize, fitted));
  });
  const width = $derived(labelSpace + xs.length * (effectiveCellSize + gap));
  const height = $derived(ys.length * (effectiveCellSize + gap) + 24);

  function cellValue(x: string, y: string) {
    return data.find((cell) => cell.x === x && cell.y === y)?.value;
  }
</script>

<div bind:this={containerEl} class="relative inline-flex max-w-full flex-col items-start gap-2 {className}">
  {#if xs.length === 0 || ys.length === 0}
    <p class="py-8 text-sm text-muted-foreground">No data</p>
  {:else}
    <svg viewBox="0 0 {width} {height}" width={width} height={height} class="h-auto max-w-full" role="img" aria-label="Heatmap">
      {#each xs as x, xi (x)}
        <text x={labelSpace + xi * (effectiveCellSize + gap) + effectiveCellSize / 2} y={12} text-anchor="middle" fill="var(--muted-foreground)" font-size="10">
          {x}
        </text>
      {/each}
      {#each ys as y, yi (y)}
        <text x={labelSpace - 8} y={20 + yi * (effectiveCellSize + gap) + effectiveCellSize / 2} text-anchor="end" dominant-baseline="middle" fill="var(--muted-foreground)" font-size="10">
          {y}
        </text>
        {#each xs as x, xi (x)}
          {@const value = cellValue(x, y)}
          {@const isHovered = hoveredCell?.x === x && hoveredCell?.y === y}
          <rect
            x={labelSpace + xi * (effectiveCellSize + gap)}
            y={20 + yi * (effectiveCellSize + gap)}
            width={effectiveCellSize}
            height={effectiveCellSize}
            rx="4"
            fill="var(--primary)"
            fill-opacity={value === undefined ? 0.04 : 0.12 + 0.88 * Math.max(0, Math.min(1, value / (ceiling || 1)))}
            stroke={isHovered ? 'var(--foreground)' : 'var(--border)'}
            stroke-width={isHovered ? '1.5' : '0.5'}
            role="img"
            aria-label="{y} / {x}: {value === undefined ? '—' : format(value)}"
            onmouseenter={() => (hoveredCell = { x, y, value })}
            onmouseleave={() => (hoveredCell = null)}
          >
            <title>{y} / {x}: {value === undefined ? '—' : format(value)}</title>
          </rect>
        {/each}
      {/each}
    </svg>
    {#if showTooltip && hoveredCell}
      <div class="pointer-events-none absolute top-1 right-1 z-10">
        <ChartTooltip
          title="{hoveredCell.y} / {hoveredCell.x}"
          value={hoveredCell.value === undefined ? '—' : format(hoveredCell.value)}
          color="var(--primary)"
        />
      </div>
    {/if}
    <div class="flex items-center gap-2 text-[10px] text-muted-foreground">
      <span>Low</span>
      <span class="flex overflow-hidden rounded-sm">
        {#each [0.15, 0.35, 0.55, 0.75, 1] as opacity (opacity)}
          <span class="h-2.5 w-5 bg-primary" style="opacity: {opacity};"></span>
        {/each}
      </span>
      <span>High</span>
    </div>
  {/if}
</div>