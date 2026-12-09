<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import { hierarchy, treemap, type HierarchyRectangularNode } from 'd3-hierarchy';
  import ChartInteractiveOverlay from './ChartInteractiveOverlay.svelte';
  import ChartStatusState from './ChartStatusState.svelte';
  import ChartExportToolbar from './ChartExportToolbar.svelte';
  import ChartDataTable from './ChartDataTable.svelte';
  import { getChartConfigResolver, resolveChartSeriesColor, type ChartConfig } from './chart-config.js';
  import { observeChartRtl, type ChartDir } from './chart-core-helpers.js';
  import { chartMessages } from './chart-i18n.js';
  import type { TreemapNode } from './treemap.js';

  interface Props {
    data: TreemapNode;
    config?: ChartConfig;
    height?: number;
    width?: number;
    padding?: number;
    colors?: string[];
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
    onselect?: (node: TreemapNode) => void;
    onSelect?: (node: TreemapNode) => void;
  }

  let {
    data,
    config: configProp,
    height = 280,
    width: initialWidth = 480,
    padding = 2,
    colors,
    drillable = true,
    showTooltip = true,
    showExport = false,
    showDataTable = false,
    exportFilename = 'treemap-chart',
    loading = false,
    error = null,
    emptyText,
    onretry,
    locale,
    dir,
    format = (value: number) => value.toLocaleString(),
    class: className = '',
    onselect,
    onSelect,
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
  let pointerPos = $state<{ x: number; y: number }>({ x: 120, y: 20 });

  const breadcrumbs = $derived.by(() => {
    const chain: TreemapNode[] = [data];
    let curr: TreemapNode = data;
    for (const seg of drillPath) {
      const next = curr.children?.find((c) => c.name === seg);
      if (!next) break;
      chain.push(next);
      curr = next;
    }
    return chain;
  });

  const currentRoot = $derived(breadcrumbs[breadcrumbs.length - 1] ?? data);
  const hasNestedBranches = $derived(
    Boolean(currentRoot.children?.some((c) => c.children && c.children.length > 0)),
  );

  const layoutResult = $derived.by(() => {
    const root = hierarchy<TreemapNode>(currentRoot)
      .sum((node) => Math.max(0, node.value ?? 0))
      .sort((a, b) => (b.value ?? 0) - (a.value ?? 0));
    if ((root.value ?? 0) <= 0 && (!root.children || root.children.length === 0)) {
      return { leaves: [] as HierarchyRectangularNode<TreemapNode>[], branches: [] as HierarchyRectangularNode<TreemapNode>[] };
    }
    const gen = treemap<TreemapNode>()
      .size([Math.max(40, width), Math.max(40, height)])
      .paddingInner(padding)
      .paddingOuter(padding);
    if (hasNestedBranches) {
      gen.paddingTop(20);
    }
    const laidOut = gen(root);
    const branches = laidOut
      .descendants()
      .filter((n) => n.depth === 1 && Boolean(n.children && n.children.length > 0));
    return { leaves: laidOut.leaves(), branches };
  });

  const leaves = $derived(layoutResult.leaves);
  const branches = $derived(layoutResult.branches);

  function colorOf(node: HierarchyRectangularNode<TreemapNode>, index: number): string {
    if (node.data.color) return node.data.color;
    if (colors && colors.length > 0) return colors[index % colors.length] ?? 'var(--chart-1)';
    return resolveChartSeriesColor(config, node.data.name, index);
  }

  function handleSelect(node: TreemapNode): void {
    onselect?.(node);
    onSelect?.(node);
    if (drillable && node.children && node.children.length > 0) {
      drillPath = [...drillPath, node.name];
      hoveredNode = null;
    }
  }

  const exportColumns = $derived([msg.category, msg.value]);
  const exportRows = $derived(leaves.map((node) => [node.data.name, node.value ?? 0]));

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
</script>

<div bind:this={host} class="relative space-y-1.5 {className}" style={`width:100%;min-height:${height}px`} data-svadmin-component="TreemapChart" data-rtl={isRtl ? 'true' : undefined} {dir}>
  {#if loading || error || leaves.length === 0}
    <ChartStatusState {loading} {error} empty={leaves.length === 0} {emptyText} {onretry} {locale} {height} />
  {:else}
    {#if breadcrumbs.length > 1 || showExport || showDataTable}
      <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
        {#if breadcrumbs.length > 1}
          <nav class="flex flex-wrap items-center gap-1" aria-label="Treemap breadcrumb" data-treemap-breadcrumb>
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
              data-treemap-reset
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
    <svg
      viewBox={`0 0 ${width} ${height}`}
      width="100%"
      {height}
      role="group"
      aria-label="Treemap chart"
      onpointermove={(e) => {
        if (!host) return;
        const rect = host.getBoundingClientRect();
        pointerPos = { x: e.clientX - rect.left, y: e.clientY - rect.top };
      }}
    >
      {#if drillable && hasNestedBranches}
        {#each branches as branch, bIdx (`branch-${branch.data.name}-${bIdx}`)}
          {@const bw = branch.x1 - branch.x0}
          {#if bw > 24}
            <g
              role="button"
              tabindex="0"
              aria-label={`${branch.data.name}: ${format(branch.value ?? 0)}`}
              style="cursor:pointer"
              data-treemap-branch={branch.data.name}
              onclick={() => handleSelect(branch.data)}
              onkeydown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  handleSelect(branch.data);
                }
              }}
            >
              <rect
                x={branch.x0}
                y={branch.y0}
                width={Math.max(0, bw)}
                height={Math.max(0, branch.y1 - branch.y0)}
                rx="3"
                fill={colorOf(branch, bIdx)}
                fill-opacity="0.1"
                stroke={colorOf(branch, bIdx)}
                stroke-opacity="0.4"
                stroke-width="1"
              />
              <text
                x={branch.x0 + 6}
                y={branch.y0 + 13}
                fill="var(--foreground)"
                font-size="10"
                font-weight="700"
              >
                {branch.data.name}
              </text>
            </g>
          {/if}
        {/each}
      {/if}
      {#each leaves as node, index (`${node.data.name}-${index}`)}
        {@const boxWidth = node.x1 - node.x0}
        {@const boxHeight = node.y1 - node.y0}
        {#if boxWidth > 1 && boxHeight > 1}
          <g
            role="button"
            tabindex="0"
            aria-label={`${node.data.name}: ${format(node.value ?? 0)}`}
            style="cursor:pointer"
            onmouseenter={() => (hoveredNode = { name: node.data.name, value: node.value ?? 0, color: colorOf(node, index) })}
            onmouseleave={() => (hoveredNode = null)}
            onclick={() => handleSelect(node.data)}
            onkeydown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                handleSelect(node.data);
              }
            }}
          >
            <rect
              x={node.x0}
              y={node.y0}
              width={Math.max(0, boxWidth)}
              height={Math.max(0, boxHeight)}
              rx="2"
              fill={colorOf(node, index)}
              fill-opacity="0.82"
              stroke="var(--background)"
              stroke-width="2"
            >
              <title>{node.data.name}: {format(node.value ?? 0)}</title>
            </rect>
            {#if boxWidth > 64 && boxHeight > 28}
              <rect
                x={node.x0 + 3}
                y={node.y0 + 4}
                width={Math.max(0, Math.min(boxWidth - 6, boxWidth * 0.92))}
                height={boxHeight > 42 ? 32 : 18}
                rx="2"
                fill="var(--card)"
                fill-opacity="0.88"
                pointer-events="none"
              />
              <text
                x={node.x0 + 7}
                y={node.y0 + 16}
                fill="var(--foreground)"
                font-size="11"
                font-weight="600"
                pointer-events="none"
              >
                {node.data.name}
              </text>
              {#if boxHeight > 42}
                <text
                  x={node.x0 + 7}
                  y={node.y0 + 30}
                  fill="var(--muted-foreground)"
                  font-size="10"
                  class="tabular-nums"
                  pointer-events="none"
                >
                  {format(node.value ?? 0)}
                </text>
              {/if}
            {/if}
          </g>
        {/if}
      {/each}
    </svg>
    {#if showTooltip && hoveredNode}
      <ChartInteractiveOverlay
        visible
        x={pointerPos.x}
        y={pointerPos.y}
        containerWidth={width}
        containerHeight={height}
        {config}
        title={hoveredNode.name}
        items={[{ name: msg.value, dataKey: hoveredNode.name, value: format(hoveredNode.value), color: hoveredNode.color }]}
        {locale}
      />
    {/if}
    {#if showDataTable || showExport}
      <ChartDataTable columns={exportColumns} rows={exportRows} {locale} visible={showDataTable} />
    {/if}
    {/if}
  {/if}
</div>
