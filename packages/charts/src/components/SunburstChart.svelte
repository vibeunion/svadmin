<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { hierarchy, partition, type HierarchyRectangularNode } from 'd3-hierarchy';
  import ChartTooltipContent from './ChartTooltipContent.svelte';
  import ChartStatusState from './ChartStatusState.svelte';
  import ChartExportToolbar from './ChartExportToolbar.svelte';
  import ChartDataTable from './ChartDataTable.svelte';
  import { CHART_PALETTE } from './chart-utils.js';
  import { getChartConfigResolver, resolveChartSeriesColor, type ChartConfig } from './chart-config.js';
  import { observeChartRtl, type ChartDir } from './chart-core-helpers.js';
  import { chartMessages } from './chart-i18n.js';
  import type { SunburstNode } from './sunburst.js';

  interface Props {
    data: SunburstNode;
    config?: ChartConfig;
    height?: number;
    width?: number;
    maxDepth?: number;
    drillable?: boolean;
    showTooltip?: boolean;
    showExport?: boolean;
    showDataTable?: boolean;
    exportFilename?: string;
    loading?: boolean;
    error?: string | boolean | Error | null;
    emptyText?: string;
    onretry?: () => void;
    locale?: string;
    dir?: ChartDir;
    format?: (value: number) => string;
    class?: string;
    onselect?: (node: SunburstNode) => void;
  }

  let {
    data,
    config: configProp,
    height = 280,
    width: initialWidth = 480,
    maxDepth = 3,
    drillable = true,
    showTooltip = true,
    showExport = false,
    showDataTable = false,
    exportFilename = 'sunburst-chart',
    loading = false,
    error = null,
    emptyText,
    onretry,
    locale,
    dir,
    format = (value: number) => value.toLocaleString(),
    class: className = '',
    onselect,
  }: Props = $props();

  const readContextConfig = getChartConfigResolver();
  const config = $derived(configProp ?? readContextConfig());
  const msg = $derived(chartMessages(locale));
  let host = $state<HTMLDivElement | null>(null);
  let width = $state(untrack(() => initialWidth));
  let isRtl = $state(false);
  let tableOpen = $state(false);
  let drillPath = $state<string[]>([]);
  let hoveredNode = $state<{ name: string; value: number; color: string } | null>(null);
  const size = $derived(Math.min(width, height));
  const radius = $derived(Math.max(16, size / 2 - 8));

  const breadcrumbs = $derived.by(() => {
    const chain: SunburstNode[] = [data];
    let curr: SunburstNode = data;
    for (const seg of drillPath) {
      const next = curr.children?.find((c) => c.name === seg);
      if (!next) break;
      chain.push(next);
      curr = next;
    }
    return chain;
  });

  const currentRoot = $derived(breadcrumbs[breadcrumbs.length - 1] ?? data);

  const root = $derived.by(() => {
    const next = hierarchy<SunburstNode>(currentRoot)
      .sum((node) => Math.max(0, Number.isFinite(node.value ?? 0) ? (node.value ?? 0) : 0))
      .sort((a, b) => (b.value ?? 0) - (a.value ?? 0));
    return partition<SunburstNode>().size([Math.PI * 2, radius])(next);
  });

  const nodes = $derived(
    root.descendants().filter((node) => node.depth > 0 && node.depth <= maxDepth && node.y1 - node.y0 > 0.5 && node.x1 - node.x0 > 0.001),
  );

  function polar(angle: number, length: number) {
    const normalized = angle - Math.PI / 2;
    return { x: size / 2 + Math.cos(normalized) * length, y: size / 2 + Math.sin(normalized) * length };
  }

  function arcSegment(start: number, end: number, inner: number, outer: number): string {
    const p1 = polar(start, inner);
    const p2 = polar(start, outer);
    const p3 = polar(end, outer);
    const p4 = polar(end, inner);
    const large = end - start > Math.PI ? 1 : 0;
    return [
      `M ${p1.x} ${p1.y}`,
      `L ${p2.x} ${p2.y}`,
      `A ${outer} ${outer} 0 ${large} 1 ${p3.x} ${p3.y}`,
      `L ${p4.x} ${p4.y}`,
      `A ${inner} ${inner} 0 ${large} 0 ${p1.x} ${p1.y}`,
      'Z',
    ].join(' ');
  }

  function arc(node: HierarchyRectangularNode<SunburstNode>): string {
    const start = node.x0;
    const end = node.x1;
    const inner = node.y0;
    const outer = node.y1;
    if (end - start >= Math.PI * 2 - 1e-4) {
      // 单节点占满 360° 时拆成两段半圆弧，防止 SVG 起止点重合导致路径不可见
      const half = start + Math.PI;
      return `${arcSegment(start, half, inner, outer)} ${arcSegment(half, end - 1e-4, inner, outer)}`;
    }
    return arcSegment(start, end, inner, outer);
  }

  function nodeKey(node: HierarchyRectangularNode<SunburstNode>, idx: number): string {
    return `${node.ancestors().map((a) => a.data.name).join('/')}:${idx}`;
  }

  function colorOf(node: HierarchyRectangularNode<SunburstNode>): string {
    if (node.data.color) return node.data.color;
    let current: HierarchyRectangularNode<SunburstNode> | null = node;
    while (current.parent && current.parent.depth > 0) current = current.parent as HierarchyRectangularNode<SunburstNode>;
    const index = Math.max(0, current.parent?.children?.indexOf(current) ?? 0);
    if (config && Object.keys(config).length > 0) {
      return resolveChartSeriesColor(config, node.data.name, index);
    }
    return CHART_PALETTE[index % CHART_PALETTE.length] ?? 'var(--chart-1)';
  }

  function activate(node: SunburstNode) {
    onselect?.(node);
    if (drillable && node.children && node.children.length > 0) {
      drillPath = [...drillPath, node.name];
      hoveredNode = null;
    }
  }

  onMount(() => {
    if (!host) return;
    const stopRtl = observeChartRtl(host, () => dir, (nextRtl) => {
      isRtl = nextRtl;
    });
    const observer = typeof ResizeObserver !== 'undefined'
      ? new ResizeObserver(([entry]) => {
          if (entry && entry.contentRect.width > 0) width = entry.contentRect.width;
        })
      : null;
    observer?.observe(host);
    return () => {
      stopRtl();
      observer?.disconnect();
    };
  });

  const exportColumns = $derived([msg.category, msg.value]);
  const exportRows = $derived(nodes.map((node) => [node.data.name, node.value ?? 0]));
</script>

<div bind:this={host} class="relative space-y-1.5 {className}" style={`width:100%;min-height:${height}px`} data-svadmin-component="SunburstChart" data-rtl={isRtl ? 'true' : undefined} {dir}>
  {#if loading || error || (root.value ?? 0) === 0}
    <ChartStatusState {loading} {error} empty={(root.value ?? 0) === 0} {emptyText} {onretry} {locale} {height} />
  {:else}
    {#if breadcrumbs.length > 1 || showExport || showDataTable}
      <div class="mb-1 flex flex-wrap items-center justify-between gap-2 text-xs">
        {#if breadcrumbs.length > 1}
          <nav class="flex flex-wrap items-center gap-1" aria-label="Sunburst breadcrumb" data-sunburst-breadcrumb>
            {#each breadcrumbs as crumb, cIdx (`${crumb.name}-${cIdx}`)}
              {#if cIdx > 0}
                <span class="text-muted-foreground">/</span>
              {/if}
              <button
                type="button"
                class="rounded px-1.5 py-0.5 transition-colors hover:bg-muted {cIdx === breadcrumbs.length - 1 ? 'font-semibold text-foreground' : 'text-muted-foreground'}"
                onclick={() => { drillPath = drillPath.slice(0, cIdx); }}
              >
                {crumb.name}
              </button>
            {/each}
            <button
              type="button"
              data-sunburst-reset
              class="ms-1 rounded border border-border px-1.5 py-0.5 text-[11px] text-muted-foreground hover:bg-muted"
              onclick={() => { drillPath = []; }}
            >
              {msg.resetZoom}
            </button>
          </nav>
        {:else}
          <span></span>
        {/if}
        {#if showExport || showDataTable}
          <ChartExportToolbar container={host} columns={exportColumns} rows={exportRows} filename={exportFilename} {locale} showExportButtons={showExport} showDataTableToggle={showDataTable} dataTableOpen={tableOpen} onToggleDataTable={(next) => { tableOpen = next; }} />
        {/if}
      </div>
    {/if}
    {#if tableOpen}
      <ChartDataTable columns={exportColumns} rows={exportRows} {locale} visible={true} />
    {:else}
    <svg viewBox={`0 0 ${size} ${size}`} width="100%" height={height} role="img" aria-label="Sunburst chart">
      {#each nodes as node, idx (nodeKey(node, idx))}
        {@const mid = (node.x0 + node.x1) / 2}
        {@const labelPoint = polar(mid, (node.y0 + node.y1) / 2)}
        <path
          d={arc(node)}
          fill={colorOf(node)}
          fill-opacity={0.85 - node.depth * 0.08}
          stroke="var(--background)"
          stroke-width="1"
          role="button"
          tabindex="0"
          aria-label={`${node.data.name}: ${format(node.value ?? 0)}`}
          style="cursor:pointer"
          onmouseenter={() => (hoveredNode = { name: node.data.name, value: node.value ?? 0, color: colorOf(node) })}
          onmouseleave={() => (hoveredNode = null)}
          onclick={() => activate(node.data)}
          onkeydown={(event) => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault();
              activate(node.data);
            }
          }}
        >
          <title>{node.data.name}: {format(node.value ?? 0)}</title>
        </path>
        {#if node.x1 - node.x0 > 0.22 && node.y1 - node.y0 > 22}
          <text
            x={labelPoint.x}
            y={labelPoint.y}
            text-anchor="middle"
            dominant-baseline="middle"
            fill="var(--background)"
            font-size={node.depth === 1 ? 11 : 9}
            font-weight="600"
            pointer-events="none"
          >
            {node.data.name}
          </text>
        {/if}
      {/each}
      {#if drillable && drillPath.length > 0}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={Math.max(12, (nodes[0]?.y0 ?? 24) - 2)}
          fill="transparent"
          role="button"
          tabindex="0"
          aria-label={msg.resetZoom}
          class="cursor-pointer"
          data-sunburst-center-back
          onclick={() => { drillPath = drillPath.slice(0, -1); }}
          onkeydown={(event) => {
            if (event.key === 'Enter' || event.key === ' ') {
              event.preventDefault();
              drillPath = drillPath.slice(0, -1);
            }
          }}
        />
      {/if}
      <text x={size / 2} y={size / 2 - 4} text-anchor="middle" fill="var(--foreground)" font-size="14" font-weight="700" pointer-events="none">
        {root.data.name}
      </text>
      <text x={size / 2} y={size / 2 + 12} text-anchor="middle" fill="var(--muted-foreground)" font-size="10" class="tabular-nums" pointer-events="none">
        {format(root.value ?? 0)}
      </text>
    </svg>
    {#if showTooltip && hoveredNode}
      <div class="pointer-events-none absolute top-2 end-2 z-10">
        <ChartTooltipContent
          active={true}
          hideLabel={true}
          payload={[{ name: hoveredNode.name, dataKey: hoveredNode.name, value: format(hoveredNode.value), color: hoveredNode.color }]}
          {locale}
        />
      </div>
    {/if}
    {#if showDataTable || showExport}
      <ChartDataTable columns={exportColumns} rows={exportRows} {locale} />
    {/if}
    {/if}
  {/if}
</div>
