<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import ChartInteractiveOverlay from './ChartInteractiveOverlay.svelte';
  import ChartStatusState from './ChartStatusState.svelte';
  import ChartExportToolbar from './ChartExportToolbar.svelte';
  import ChartDataTable from './ChartDataTable.svelte';
  import { getChartConfigResolver, resolveChartSeriesColor, type ChartConfig } from './chart-config.js';
  import { observeChartRtl, type ChartDir } from './chart-core-helpers.js';
  import { chartMessages, formatChartNumberLocale } from './chart-i18n.js';
  import {
    computeSankeyLayout,
    type ComputedSankeyLink,
    type SankeyData,
    type SankeyNode,
    type SankeyNodeAlign,
  } from './sankey.js';

  interface Props {
    data: SankeyData;
    config?: ChartConfig;
    height?: number;
    width?: number;
    nodeWidth?: number;
    nodePadding?: number;
    nodeAlign?: SankeyNodeAlign;
    dir?: ChartDir;
    showTooltip?: boolean;
    showExport?: boolean;
    exportFilename?: string;
    loading?: boolean;
    error?: string | boolean | Error | null;
    emptyText?: string;
    onretry?: () => void;
    locale?: string;
    format?: (value: number) => string;
    onSelect?: (node: SankeyNode) => void;
    onSelectLink?: (link: ComputedSankeyLink) => void;
    class?: string;
  }

  let {
    data,
    config: configProp,
    height = 280,
    width: initialWidth = 480,
    nodeWidth = 10,
    nodePadding = 12,
    nodeAlign = 'justify',
    dir,
    showTooltip = true,
    showExport = false,
    exportFilename = 'sankey-chart',
    loading = false,
    error = null,
    emptyText,
    onretry,
    locale,
    format,
    onSelect,
    onSelectLink,
    class: className = '',
  }: Props = $props();

  const readContextConfig = getChartConfigResolver();
  const config = $derived(configProp ?? readContextConfig());
  const msg = $derived(chartMessages(locale));
  const fmt = $derived(format ?? ((value: number) => formatChartNumberLocale(value, locale)));
  let host = $state<HTMLDivElement | null>(null);
  let width = $state(untrack(() => initialWidth));
  let isRtl = $state(false);
  let hoveredTooltip = $state<{ title: string; value: string; color: string; dataKey?: string } | null>(null);
  let pointerPos = $state<{ x: number; y: number }>({ x: 140, y: 20 });

  const layout = $derived(computeSankeyLayout(data, width, height, nodeWidth, nodePadding, nodeAlign, isRtl));

  onMount(() => {
    const cleanups: Array<() => void> = [];
    if (host && typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(([entry]) => {
        if (entry && entry.contentRect.width > 0) width = entry.contentRect.width;
      });
      observer.observe(host);
      cleanups.push(() => observer.disconnect());
    }
    if (host) {
      cleanups.push(observeChartRtl(host, () => dir, (rtl) => (isRtl = rtl)));
    }
    return () => cleanups.forEach((fn) => fn());
  });

  const exportColumns = $derived([msg.category, msg.series, msg.value]);
  const exportRows = $derived(
    layout.links.map((l) => [l.source.label ?? l.source.id, l.target.label ?? l.target.id, l.value]),
  );
</script>

<div
  bind:this={host}
  dir={isRtl ? 'rtl' : dir}
  class="relative {className}"
  style={`width:100%;min-height:${height}px`}
  data-svadmin-component="SankeyChart"
>
  {#if loading || error || layout.nodes.length === 0 || layout.links.length === 0}
    <ChartStatusState
      {loading}
      {error}
      empty={layout.nodes.length === 0 || layout.links.length === 0}
      {emptyText}
      {onretry}
      {locale}
      {height}
    />
  {:else}
    {#if showExport}
      <div class="mb-1 flex justify-end">
        <ChartExportToolbar container={host} columns={exportColumns} rows={exportRows} filename={exportFilename} {locale} />
      </div>
    {/if}
    <svg
      viewBox={`0 0 ${width} ${height}`}
      width="100%"
      {height}
      role="group"
      aria-label="Sankey diagram"
      onpointermove={(e) => {
        if (!host) return;
        const rect = host.getBoundingClientRect();
        pointerPos = { x: e.clientX - rect.left, y: e.clientY - rect.top };
      }}
    >
      {#each layout.links as link, linkIndex (linkIndex)}
        {@const curve = (isRtl ? link.source.x0 + link.target.x1 : link.source.x1 + link.target.x0) / 2}
        {@const linkTitle = `${link.source.label ?? link.source.id} → ${link.target.label ?? link.target.id}`}
        {@const stroke = link.color ?? resolveChartSeriesColor(config, link.source.id, linkIndex + 1)}
        {@const dPath = link.path ?? `M ${isRtl ? link.source.x0 : link.source.x1},${link.y0} C ${curve},${link.y0} ${curve},${link.y1} ${isRtl ? link.target.x1 : link.target.x0},${link.y1}`}
        <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
        <path
          d={dPath}
          fill="none"
          {stroke}
          stroke-opacity={hoveredTooltip?.title === linkTitle ? '0.78' : '0.36'}
          stroke-width={Math.max(1, link.width)}
          role={onSelectLink ? 'button' : undefined}
          tabindex={onSelectLink ? 0 : undefined}
          aria-label={onSelectLink ? `${linkTitle}: ${fmt(link.value)}` : undefined}
          class={onSelectLink ? 'cursor-pointer' : undefined}
          onmouseenter={() => (hoveredTooltip = { title: linkTitle, value: fmt(link.value), color: stroke, dataKey: link.source.id })}
          onmouseleave={() => (hoveredTooltip = null)}
          onclick={() => onSelectLink?.(link)}
          onkeydown={(e) => {
            if (onSelectLink && (e.key === 'Enter' || e.key === ' ')) {
              e.preventDefault();
              onSelectLink(link);
            }
          }}
        >
          <title>{linkTitle}: {fmt(link.value)}</title>
        </path>
      {/each}
      {#each layout.nodes as node, nodeIndex (node.id)}
        {@const isRightEdge = node.x1 > width * 0.7}
        {@const labelRightSide = isRtl ? !isRightEdge : isRightEdge}
        {@const fill = node.color ?? resolveChartSeriesColor(config, node.id, nodeIndex)}
        <g>
          <rect
            x={node.x0}
            y={node.y0}
            width={Math.max(1, node.x1 - node.x0)}
            height={Math.max(1, node.y1 - node.y0)}
            rx="2"
            {fill}
            role="button"
            tabindex="0"
            aria-label={`${node.label ?? node.id}: ${fmt(node.value)}`}
            class="cursor-pointer"
            onmouseenter={() => (hoveredTooltip = { title: node.label ?? node.id, value: fmt(node.value), color: fill, dataKey: node.id })}
            onmouseleave={() => (hoveredTooltip = null)}
            onclick={() => onSelect?.(node)}
            onkeydown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onSelect?.(node);
              }
            }}
          >
            <title>{node.label ?? node.id}: {fmt(node.value)}</title>
          </rect>
          <text
            x={labelRightSide ? node.x0 - 6 : node.x1 + 6}
            y={(node.y0 + node.y1) / 2}
            text-anchor={labelRightSide ? 'end' : 'start'}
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
      <ChartInteractiveOverlay
        visible
        x={pointerPos.x}
        y={pointerPos.y}
        containerWidth={width}
        containerHeight={height}
        {config}
        title={hoveredTooltip.title}
        items={[{ name: msg.value, dataKey: hoveredTooltip.dataKey, value: hoveredTooltip.value, color: hoveredTooltip.color }]}
        {locale}
      />
    {/if}
    <ChartDataTable columns={exportColumns} rows={exportRows} {locale} />
  {/if}
</div>
