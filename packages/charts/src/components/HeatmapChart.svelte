<script lang="ts">
  import ChartTooltip from './ChartTooltip.svelte';
  import ChartStatusState from './ChartStatusState.svelte';
  import ChartExportToolbar from './ChartExportToolbar.svelte';
  import ChartDataTable from './ChartDataTable.svelte';
  import { observeChartWidth } from './chart-utils.js';
  import { chartMessages, formatChartNumberLocale } from './chart-i18n.js';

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
    showExport?: boolean;
    exportFilename?: string;
    loading?: boolean;
    error?: string | boolean | Error | null;
    emptyText?: string;
    locale?: string;
    onSelect?: (cell: Cell) => void;
    class?: string;
  }

  let {
    data = [],
    xLabels,
    yLabels,
    cellSize = 36,
    gap = 4,
    max,
    format,
    showTooltip = true,
    showExport = false,
    exportFilename = 'heatmap-chart',
    loading = false,
    error = null,
    emptyText,
    locale,
    onSelect,
    class: className = '',
  }: Props = $props();

  const msg = $derived(chartMessages(locale));
  const fmt = $derived(format ?? ((value: number) => formatChartNumberLocale(value, locale)));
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

  const exportColumns = $derived([msg.category, ...xs]);
  const exportRows = $derived(
    ys.map((y) => [y, ...xs.map((x) => cellValue(x, y) ?? 0)]),
  );
</script>

<div bind:this={containerEl} class="relative inline-flex max-w-full flex-col items-start gap-2 {className}" data-svadmin-component="HeatmapChart">
  {#if loading || error || xs.length === 0 || ys.length === 0}
    <ChartStatusState {loading} {error} empty={xs.length === 0 || ys.length === 0} {emptyText} {locale} height={180} />
  {:else}
    {#if showExport}
      <div class="flex w-full justify-end">
        <ChartExportToolbar container={containerEl} columns={exportColumns} rows={exportRows} filename={exportFilename} {locale} />
      </div>
    {/if}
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
            aria-label="{y} / {x}: {value === undefined ? '—' : fmt(value)}"
            class="cursor-pointer"
            onmouseenter={() => (hoveredCell = { x, y, value })}
            onmouseleave={() => (hoveredCell = null)}
            onclick={() => { if (value !== undefined) onSelect?.({ x, y, value }); }}
          >
            <title>{y} / {x}: {value === undefined ? '—' : fmt(value)}</title>
          </rect>
        {/each}
      {/each}
    </svg>
    {#if showTooltip && hoveredCell}
      <div class="pointer-events-none absolute top-1 right-1 z-10">
        <ChartTooltip
          title="{hoveredCell.y} / {hoveredCell.x}"
          value={hoveredCell.value === undefined ? '—' : fmt(hoveredCell.value)}
          color="var(--primary)"
        />
      </div>
    {/if}
    <div class="flex items-center gap-2 text-[10px] text-muted-foreground">
      <span>{msg.low}</span>
      <span class="flex overflow-hidden rounded-sm">
        {#each [0.15, 0.35, 0.55, 0.75, 1] as opacity (opacity)}
          <span class="h-2.5 w-5 bg-primary" style="opacity: {opacity};"></span>
        {/each}
      </span>
      <span>{msg.high}</span>
    </div>
    <ChartDataTable columns={exportColumns} rows={exportRows} {locale} />
  {/if}
</div>
