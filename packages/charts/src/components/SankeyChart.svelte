<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import ChartTooltip from './ChartTooltip.svelte';
  import ChartStatusState from './ChartStatusState.svelte';
  import ChartExportToolbar from './ChartExportToolbar.svelte';
  import ChartDataTable from './ChartDataTable.svelte';
  import { CHART_PALETTE } from './chart-utils.js';
  import { chartMessages, formatChartNumberLocale } from './chart-i18n.js';
  import { computeSankeyLayout, type SankeyData, type SankeyNode } from './sankey.js';

  interface Props {
    data: SankeyData;
    height?: number;
    width?: number;
    nodeWidth?: number;
    nodePadding?: number;
    showTooltip?: boolean;
    showExport?: boolean;
    exportFilename?: string;
    loading?: boolean;
    error?: string | boolean | Error | null;
    emptyText?: string;
    locale?: string;
    format?: (value: number) => string;
    onSelect?: (node: SankeyNode) => void;
    class?: string;
  }

  let {
    data,
    height = 280,
    width: initialWidth = 480,
    nodeWidth = 10,
    nodePadding = 12,
    showTooltip = true,
    showExport = false,
    exportFilename = 'sankey-chart',
    loading = false,
    error = null,
    emptyText,
    locale,
    format,
    onSelect,
    class: className = '',
  }: Props = $props();

  const msg = $derived(chartMessages(locale));
  const fmt = $derived(format ?? ((value: number) => formatChartNumberLocale(value, locale)));
  let host = $state<HTMLDivElement | null>(null);
  let width = $state(untrack(() => initialWidth));
  let hoveredTooltip = $state<{ title: string; value: string; color: string } | null>(null);

  const layout = $derived(computeSankeyLayout(data, width, height, nodeWidth, nodePadding));

  onMount(() => {
    if (!host || typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(([entry]) => {
      if (entry && entry.contentRect.width > 0) width = entry.contentRect.width;
    });
    observer.observe(host);
    return () => observer.disconnect();
  });

  const exportColumns = $derived([msg.category, msg.series, msg.value]);
  const exportRows = $derived(
    layout.links.map((l) => [l.source.label ?? l.source.id, l.target.label ?? l.target.id, l.value]),
  );
</script>

<div bind:this={host} class="relative {className}" style={`width:100%;min-height:${height}px`} data-svadmin-component="SankeyChart">
  {#if loading || error || layout.nodes.length === 0 || layout.links.length === 0}
    <ChartStatusState
      {loading}
      {error}
      empty={layout.nodes.length === 0 || layout.links.length === 0}
      {emptyText}
      {locale}
      {height}
    />
  {:else}
    {#if showExport}
      <div class="mb-1 flex justify-end">
        <ChartExportToolbar container={host} columns={exportColumns} rows={exportRows} filename={exportFilename} {locale} />
      </div>
    {/if}
    <svg viewBox={`0 0 ${width} ${height}`} width="100%" {height} role="img" aria-label="Sankey diagram">
      {#each layout.links as link, linkIndex (linkIndex)}
        {@const curve = (link.source.x1 + link.target.x0) / 2}
        {@const linkTitle = `${link.source.label ?? link.source.id} → ${link.target.label ?? link.target.id}`}
        {@const stroke = link.color ?? CHART_PALETTE[(linkIndex + 1) % CHART_PALETTE.length] ?? 'var(--chart-2)'}
        {@const dPath = link.path ?? `M ${link.source.x1},${link.y0} C ${curve},${link.y0} ${curve},${link.y1} ${link.target.x0},${link.y1}`}
        <!-- svelte-ignore a11y_no_static_element_interactions -->
        <path
          d={dPath}
          fill="none"
          {stroke}
          stroke-opacity={hoveredTooltip?.title === linkTitle ? '0.78' : '0.36'}
          stroke-width={Math.max(1, link.width)}
          onmouseenter={() => (hoveredTooltip = { title: linkTitle, value: fmt(link.value), color: stroke })}
          onmouseleave={() => (hoveredTooltip = null)}
        >
          <title>{linkTitle}: {fmt(link.value)}</title>
        </path>
      {/each}
      {#each layout.nodes as node, nodeIndex (node.id)}
        {@const isRightEdge = node.x1 > width * 0.7}
        {@const fill = node.color ?? CHART_PALETTE[nodeIndex % CHART_PALETTE.length] ?? 'var(--chart-1)'}
        <g>
          <!-- svelte-ignore a11y_no_static_element_interactions -->
          <rect
            x={node.x0}
            y={node.y0}
            width={Math.max(1, node.x1 - node.x0)}
            height={Math.max(1, node.y1 - node.y0)}
            rx="2"
            {fill}
            class="cursor-pointer"
            onmouseenter={() => (hoveredTooltip = { title: node.label ?? node.id, value: fmt(node.value), color: fill })}
            onmouseleave={() => (hoveredTooltip = null)}
            onclick={() => onSelect?.(node)}
          >
            <title>{node.label ?? node.id}: {fmt(node.value)}</title>
          </rect>
          <text
            x={isRightEdge ? node.x0 - 6 : node.x1 + 6}
            y={(node.y0 + node.y1) / 2}
            text-anchor={isRightEdge ? 'end' : 'start'}
            dominant-baseline="middle"
            fill="var(--foreground)"
            font-size="11"
          >
            {node.label ?? node.id}
          </text>
        </g>
      {/each}
    </svg>
    {#if showTooltip && hoveredTooltip}
      <div class="pointer-events-none absolute top-2 right-2 z-10">
        <ChartTooltip title={hoveredTooltip.title} value={hoveredTooltip.value} color={hoveredTooltip.color} />
      </div>
    {/if}
    <ChartDataTable columns={exportColumns} rows={exportRows} {locale} />
  {/if}
</div>
