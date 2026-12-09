<script lang="ts">
  import { onMount, untrack } from 'svelte';
  import {
    forceCenter,
    forceCollide,
    forceLink,
    forceManyBody,
    forceSimulation,
    type SimulationLinkDatum,
    type SimulationNodeDatum,
  } from 'd3-force';
  import ChartInteractiveOverlay from './ChartInteractiveOverlay.svelte';
  import ChartStatusState from './ChartStatusState.svelte';
  import ChartExportToolbar from './ChartExportToolbar.svelte';
  import ChartDataTable from './ChartDataTable.svelte';
  import { getChartConfigResolver, resolveChartSeriesColor, type ChartConfig } from './chart-config.js';
  import { chartMessages, formatChartNumberLocale } from './chart-i18n.js';
  import type { GraphData, GraphLink, GraphNode } from './graph.js';

  interface Props {
    data: GraphData;
    config?: ChartConfig;
    height?: number;
    width?: number;
    linkDistance?: number;
    charge?: number;
    directed?: boolean;
    showEdgeLabels?: boolean;
    showTooltip?: boolean;
    showExport?: boolean;
    exportFilename?: string;
    loading?: boolean;
    error?: string | boolean | Error | null;
    emptyText?: string;
    onretry?: () => void;
    locale?: string;
    format?: (value: number) => string;
    class?: string;
    onselect?: (node: GraphNode) => void;
    onSelect?: (node: GraphNode) => void;
  }

  interface LayoutNode extends GraphNode, SimulationNodeDatum {
    radius: number;
  }

  interface LayoutLink extends SimulationLinkDatum<LayoutNode> {
    source: LayoutNode | string | number;
    target: LayoutNode | string | number;
    value?: number;
    label?: string;
  }

  let {
    data,
    config: configProp,
    height = 300,
    width: initialWidth = 520,
    linkDistance = 90,
    charge = -220,
    directed = true,
    showEdgeLabels = false,
    showTooltip = true,
    showExport = false,
    exportFilename = 'graph-chart',
    loading = false,
    error = null,
    emptyText,
    onretry,
    locale,
    format,
    class: className = '',
    onselect,
    onSelect,
  }: Props = $props();

  const readContextConfig = getChartConfigResolver();
  const config = $derived(configProp ?? readContextConfig());
  const msg = $derived(chartMessages(locale));
  const fmt = $derived(format ?? ((value: number) => formatChartNumberLocale(value, locale)));
  const uid = $props.id();

  let host = $state<HTMLDivElement | null>(null);
  let svgEl = $state<SVGSVGElement | null>(null);
  let width = $state(untrack(() => initialWidth));
  let hoveredNode = $state<{ node: LayoutNode; color: string } | null>(null);
  let pointerPos = $state<{ x: number; y: number }>({ x: 160, y: 32 });
  let zoom = $state(1);
  let pan = $state({ x: 0, y: 0 });
  let nodeOverrides = $state<Record<string, { x: number; y: number }>>({});
  let draggingNodeId = $state<string | null>(null);
  let panDrag = $state<{ clientX: number; clientY: number; panX: number; panY: number } | null>(null);

  const layout = $derived.by(() => {
    const nodes: LayoutNode[] = data.nodes.map((node, index) => ({
      ...node,
      radius: 8 + Math.min(10, Math.sqrt(Math.max(0, node.value ?? 1))),
      x: width / 2 + Math.cos((index / Math.max(data.nodes.length, 1)) * Math.PI * 2) * 80,
      y: height / 2 + Math.sin((index / Math.max(data.nodes.length, 1)) * Math.PI * 2) * 80,
    }));
    const links: LayoutLink[] = data.links.map((link: GraphLink) => ({
      ...link,
      source: link.source,
      target: link.target,
    }));

    const simulation = forceSimulation<LayoutNode>(nodes)
      .force('link', forceLink<LayoutNode, LayoutLink>(links).id((node) => node.id).distance(linkDistance).strength(0.8))
      .force('charge', forceManyBody().strength(charge))
      .force('center', forceCenter(width / 2, height / 2))
      .force('collide', forceCollide<LayoutNode>().radius((node) => node.radius + 6))
      .stop();

    for (let step = 0; step < 160; step += 1) simulation.tick();
    for (const node of nodes) {
      node.x = Math.max(node.radius + 12, Math.min(width - node.radius - 12, node.x ?? width / 2));
      node.y = Math.max(node.radius + 12, Math.min(height - node.radius - 12, node.y ?? height / 2));
    }
    return { nodes, links };
  });

  function nodePos(node: LayoutNode): { x: number; y: number } {
    const override = nodeOverrides[node.id];
    if (override) return override;
    return { x: node.x ?? width / 2, y: node.y ?? height / 2 };
  }

  function groupColor(node: GraphNode, index: number): string {
    if (node.color) return node.color;
    if (!node.group) return resolveChartSeriesColor(config, node.id, index);
    const groups = [...new Set(data.nodes.map((item) => item.group).filter(Boolean))];
    return resolveChartSeriesColor(config, node.group, Math.max(0, groups.indexOf(node.group)));
  }

  function clientToWorld(clientX: number, clientY: number): { x: number; y: number } {
    if (!svgEl) return { x: width / 2, y: height / 2 };
    const rect = svgEl.getBoundingClientRect();
    const svgX = rect.width > 0 ? ((clientX - rect.left) / rect.width) * width : width / 2;
    const svgY = rect.height > 0 ? ((clientY - rect.top) / rect.height) * height : height / 2;
    const cx = width / 2;
    const cy = height / 2;
    return {
      x: (svgX - pan.x - cx) / zoom + cx,
      y: (svgY - pan.y - cy) / zoom + cy,
    };
  }

  function handleSvgPointerDown(event: PointerEvent): void {
    if (draggingNodeId) return;
    panDrag = { clientX: event.clientX, clientY: event.clientY, panX: pan.x, panY: pan.y };
  }

  function handleSvgPointerMove(event: PointerEvent): void {
    if (host) {
      const rect = host.getBoundingClientRect();
      pointerPos = { x: event.clientX - rect.left, y: event.clientY - rect.top };
    }
    if (draggingNodeId) {
      const pt = clientToWorld(event.clientX, event.clientY);
      nodeOverrides = { ...nodeOverrides, [draggingNodeId]: pt };
      return;
    }
    if (panDrag && svgEl) {
      const rect = svgEl.getBoundingClientRect();
      const sx = rect.width > 0 ? width / rect.width : 1;
      const sy = rect.height > 0 ? height / rect.height : 1;
      pan = {
        x: panDrag.panX + (event.clientX - panDrag.clientX) * sx,
        y: panDrag.panY + (event.clientY - panDrag.clientY) * sy,
      };
    }
  }

  function handleSvgPointerUp(): void {
    draggingNodeId = null;
    panDrag = null;
  }

  function resetViewport(): void {
    zoom = 1;
    pan = { x: 0, y: 0 };
    nodeOverrides = {};
  }

  function activateNode(node: GraphNode): void {
    onselect?.(node);
    onSelect?.(node);
  }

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
    layout.nodes.map((n) => [n.label ?? n.id, n.group ?? '', n.value ?? 0]),
  );
</script>

<div bind:this={host} class="relative {className}" style={`width:100%;min-height:${height}px`} data-svadmin-component="GraphChart">
  {#if loading || error || layout.nodes.length === 0}
    <ChartStatusState {loading} {error} empty={layout.nodes.length === 0} {emptyText} {onretry} {locale} {height} />
  {:else}
    <div class="mb-1 flex flex-wrap items-center justify-end gap-1.5 text-[11px]">
      {#if showExport}
        <ChartExportToolbar container={host} columns={exportColumns} rows={exportRows} filename={exportFilename} {locale} />
      {/if}
      <button type="button" class="rounded border border-border px-1.5 py-0.5 text-muted-foreground hover:bg-muted" onclick={() => { zoom = Math.min(3, Number((zoom + 0.25).toFixed(2))); }}>{msg.zoomIn}</button>
      <button type="button" class="rounded border border-border px-1.5 py-0.5 text-muted-foreground hover:bg-muted" onclick={() => { zoom = Math.max(0.5, Number((zoom - 0.25).toFixed(2))); }}>{msg.zoomOut}</button>
      <button type="button" class="rounded border border-border px-1.5 py-0.5 text-muted-foreground hover:bg-muted" onclick={resetViewport}>{msg.resetZoom}</button>
    </div>

    <svg
      bind:this={svgEl}
      viewBox={`0 0 ${width} ${height}`}
      width="100%"
      {height}
      class="cursor-grab active:cursor-grabbing"
      role="img"
      aria-label="Network graph"
      onpointerdown={handleSvgPointerDown}
      onpointermove={handleSvgPointerMove}
      onpointerup={handleSvgPointerUp}
      onpointerleave={handleSvgPointerUp}
    >
      <defs>
        <marker id={`graph-arrow-${uid}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1 L 9 5 L 0 9 z" fill="var(--muted-foreground)" />
        </marker>
      </defs>
      <g transform={`translate(${pan.x} ${pan.y}) translate(${width / 2} ${height / 2}) scale(${zoom}) translate(${-width / 2} ${-height / 2})`}>
        {#each layout.links as link, index (index)}
          {@const source = typeof link.source === 'object' ? link.source : null}
          {@const target = typeof link.target === 'object' ? link.target : null}
          {#if source && target}
            {@const sp = nodePos(source)}
            {@const tp = nodePos(target)}
            {@const dx = tp.x - sp.x}
            {@const dy = tp.y - sp.y}
            {@const dist = Math.hypot(dx, dy) || 1}
            {@const x1 = sp.x + (dx / dist) * source.radius}
            {@const y1 = sp.y + (dy / dist) * source.radius}
            {@const x2 = tp.x - (dx / dist) * (target.radius + (directed ? 4 : 0))}
            {@const y2 = tp.y - (dy / dist) * (target.radius + (directed ? 4 : 0))}
            {@const edgeText = link.label ?? (showEdgeLabels && link.value !== undefined ? fmt(link.value) : '')}
            <line
              {x1}
              {y1}
              {x2}
              {y2}
              stroke="var(--border)"
              stroke-width={link.value ? Math.min(4, 1 + link.value / 20) : 1.25}
              stroke-opacity="0.78"
              marker-end={directed ? `url(#graph-arrow-${uid})` : undefined}
            >
              <title>{source.label ?? source.id} → {target.label ?? target.id}{link.value ? `: ${fmt(link.value)}` : ''}</title>
            </line>
            {#if edgeText}
              <text
                x={(x1 + x2) / 2}
                y={(y1 + y2) / 2 - 4}
                text-anchor="middle"
                fill="var(--muted-foreground)"
                font-size="9"
                pointer-events="none"
              >
                {edgeText}
              </text>
            {/if}
          {/if}
        {/each}
        {#each layout.nodes as node, index (node.id)}
          {@const color = groupColor(node, index)}
          {@const pos = nodePos(node)}
          <g
            role="button"
            tabindex="0"
            aria-label={`${node.label ?? node.id}${node.value ? `: ${fmt(node.value)}` : ''}`}
            style="cursor:grab"
            onpointerdown={(event) => {
              event.stopPropagation();
              draggingNodeId = node.id;
            }}
            onmouseenter={() => (hoveredNode = { node, color })}
            onmouseleave={() => (hoveredNode = null)}
            onclick={() => activateNode(node)}
            onkeydown={(event) => {
              if (event.key === 'Enter' || event.key === ' ') {
                event.preventDefault();
                activateNode(node);
              }
            }}
          >
            <circle cx={pos.x} cy={pos.y} r={node.radius} fill={color} fill-opacity="0.88" stroke="var(--background)" stroke-width="2">
              <title>{node.label ?? node.id}{node.value ? `: ${fmt(node.value)}` : ''}</title>
            </circle>
            <text
              x={pos.x}
              y={pos.y + node.radius + 12}
              text-anchor="middle"
              fill="var(--foreground)"
              font-size="10"
              pointer-events="none"
            >
              {node.label ?? node.id}
            </text>
          </g>
        {/each}
      </g>
    </svg>
    {#if showTooltip && hoveredNode}
      <ChartInteractiveOverlay
        visible
        x={pointerPos.x}
        y={pointerPos.y}
        containerWidth={width}
        containerHeight={height}
        {config}
        title={hoveredNode.node.label ?? hoveredNode.node.id}
        items={[
          ...(hoveredNode.node.group ? [{ name: msg.series, dataKey: hoveredNode.node.group, value: hoveredNode.node.group, color: hoveredNode.color }] : []),
          {
            name: msg.value,
            dataKey: hoveredNode.node.id,
            value: hoveredNode.node.value !== undefined ? fmt(hoveredNode.node.value) : hoveredNode.node.id,
            color: hoveredNode.color,
          },
        ]}
        {locale}
      />
    {/if}
    <ChartDataTable columns={exportColumns} rows={exportRows} {locale} />
  {/if}
</div>
