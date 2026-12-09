<script lang="ts">
  import { hierarchy, tree } from 'd3-hierarchy';
  import { CHART_PALETTE, observeChartWidth } from './chart-utils.js';
  import { chartMessages } from './chart-i18n.js';
  import { observeChartRtl, type ChartDir } from './chart-core-helpers.js';
  import ChartTooltip from './ChartTooltip.svelte';
  import ChartStatusState from './ChartStatusState.svelte';
  import ChartExportToolbar from './ChartExportToolbar.svelte';
  import ChartDataTable from './ChartDataTable.svelte';

  export interface OrgNode {
    id: string;
    name: string;
    title?: string;
    department?: string;
    color?: string;
    children?: OrgNode[];
  }

  interface Props {
    data?: OrgNode | null;
    direction?: 'vertical' | 'horizontal';
    collapsible?: boolean;
    height?: number;
    showTooltip?: boolean;
    showExport?: boolean;
    exportFilename?: string;
    loading?: boolean;
    error?: string | boolean | Error | null;
    emptyText?: string;
    onretry?: (() => void) | undefined;
    locale?: string;
    dir?: ChartDir;
    onSelect?: (node: OrgNode) => void;
    class?: string;
  }

  let {
    data = null,
    direction = 'vertical',
    collapsible = true,
    height = 300,
    showTooltip = true,
    showExport = false,
    exportFilename = 'organization-graph',
    loading = false,
    error = null,
    emptyText,
    onretry,
    locale,
    dir,
    onSelect,
    class: className = '',
  }: Props = $props();

  const msg = $derived(chartMessages(locale));
  let containerEl = $state<HTMLElement | null>(null);
  let measuredWidth = $state(560);
  let isRtl = $state(false);
  let collapsedIds = $state<Set<string>>(new Set());
  let hoveredNode = $state<{ node: OrgNode; color: string } | null>(null);

  $effect(() => {
    if (!containerEl) return;
    const stopWidth = observeChartWidth(containerEl, (w) => {
      measuredWidth = Math.max(320, w);
    });
    const stopRtl = observeChartRtl(containerEl, () => dir, (nextRtl) => {
      isRtl = nextRtl;
    });
    return () => {
      stopWidth();
      stopRtl();
    };
  });

  function pruneCollapsed(node: OrgNode): OrgNode {
    const children = node.children ?? [];
    if (collapsedIds.has(node.id) || children.length === 0) {
      return { ...node, children: [] };
    }
    return { ...node, children: children.map(pruneCollapsed) };
  }

  const cardW = 132;
  const cardH = 44;

  const layout = $derived.by(() => {
    if (!data) return { nodes: [], links: [], svgW: measuredWidth, svgH: height };
    const pruned = pruneCollapsed(data);
    const rootH = hierarchy<OrgNode>(pruned);
    const svgW = Math.max(measuredWidth, (rootH.leaves().length || 1) * (direction === 'vertical' ? cardW + 18 : 160));
    const svgH = Math.max(height, (rootH.height + 1) * (direction === 'vertical' ? 86 : 64));

    const padX = direction === 'vertical' ? cardW / 2 + 12 : cardW / 2 + 16;
    const padY = direction === 'vertical' ? cardH / 2 + 14 : cardH / 2 + 14;
    const sizeA = direction === 'vertical' ? Math.max(80, svgW - padX * 2) : Math.max(80, svgH - padY * 2);
    const sizeB = direction === 'vertical' ? Math.max(80, svgH - padY * 2) : Math.max(80, svgW - padX * 2);

    const laid = tree<OrgNode>().size([sizeA, sizeB])(rootH);
    const nodes = laid.descendants().map((d, idx) => {
      const rawPx = direction === 'vertical' ? padX + d.x : padX + d.y;
      const px = isRtl ? svgW - rawPx : rawPx;
      const py = direction === 'vertical' ? padY + d.y : padY + d.x;
      const origChildren = findOrigChildrenCount(data, d.data.id);
      return {
        data: d.data,
        x: px,
        y: py,
        depth: d.depth,
        hasChildren: origChildren > 0,
        childCount: origChildren,
        collapsed: collapsedIds.has(d.data.id),
        color: d.data.color ?? CHART_PALETTE[d.depth % CHART_PALETTE.length] ?? CHART_PALETTE[idx % CHART_PALETTE.length] ?? 'var(--primary)',
      };
    });

    const nodeMap = new Map(nodes.map((n) => [n.data.id, n]));
    const links = laid.links().flatMap((l) => {
      const s = nodeMap.get(l.source.data.id);
      const t = nodeMap.get(l.target.data.id);
      if (!s || !t) return [];
      const path = direction === 'vertical'
        ? `M ${s.x} ${s.y + cardH / 2} C ${s.x} ${(s.y + t.y) / 2}, ${t.x} ${(s.y + t.y) / 2}, ${t.x} ${t.y - cardH / 2}`
        : isRtl
          ? `M ${s.x - cardW / 2} ${s.y} C ${(s.x + t.x) / 2} ${s.y}, ${(s.x + t.x) / 2} ${t.y}, ${t.x + cardW / 2} ${t.y}`
          : `M ${s.x + cardW / 2} ${s.y} C ${(s.x + t.x) / 2} ${s.y}, ${(s.x + t.x) / 2} ${t.y}, ${t.x - cardW / 2} ${t.y}`;
      return [{ id: `${s.data.id}->${t.data.id}`, path }];
    });

    return { nodes, links, svgW, svgH };
  });

  function findOrigChildrenCount(node: OrgNode, id: string): number {
    if (node.id === id) return node.children?.length ?? 0;
    for (const c of node.children ?? []) {
      const found = findOrigChildrenCount(c, id);
      if (found >= 0 && hasId(c, id)) return found;
    }
    return 0;
  }

  function hasId(node: OrgNode, id: string): boolean {
    if (node.id === id) return true;
    return (node.children ?? []).some((c) => hasId(c, id));
  }

  function toggleCollapse(id: string): void {
    const next = new Set(collapsedIds);
    if (next.has(id)) next.delete(id); else next.add(id);
    collapsedIds = next;
  }

  const exportColumns = $derived([msg.category, msg.series]);
  const exportRows = $derived(
    layout.nodes.map((n) => [n.data.name, n.data.title ?? n.data.department ?? '']),
  );
</script>

<div bind:this={containerEl} class="relative w-full space-y-2 {className}" data-svadmin-component="OrganizationGraph" data-direction={direction} data-rtl={isRtl ? 'true' : undefined} {dir}>
  {#if loading || error || !data}
    <ChartStatusState {loading} {error} empty={!data} {emptyText} {onretry} {locale} {height} />
  {:else}
    {#if showExport}
      <div class="flex justify-end">
        <ChartExportToolbar container={containerEl} columns={exportColumns} rows={exportRows} filename={exportFilename} {locale} />
      </div>
    {/if}
    <div class="w-full overflow-x-auto">
      <svg
        width={layout.svgW}
        height={layout.svgH}
        viewBox={`0 0 ${layout.svgW} ${layout.svgH}`}
        class="h-auto max-w-full"
        role="img"
        aria-label="Organization chart"
      >
        {#each layout.links as link (link.id)}
          <path d={link.path} fill="none" stroke="var(--border)" stroke-width="1.5" />
        {/each}

        {#each layout.nodes as item (item.data.id)}
          <g
            role="button"
            tabindex="0"
            aria-label={`${item.data.name}${item.data.title ? ` (${item.data.title})` : ''}`}
            class="cursor-pointer"
            onmouseenter={() => (hoveredNode = { node: item.data, color: item.color })}
            onmouseleave={() => (hoveredNode = null)}
            onclick={() => onSelect?.(item.data)}
            onkeydown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onSelect?.(item.data); } }}
          >
            <rect
              x={item.x - cardW / 2}
              y={item.y - cardH / 2}
              width={cardW}
              height={cardH}
              rx="6"
              fill="var(--card)"
              stroke={item.color}
              stroke-width="1.5"
            />
            <rect
              x={item.x - cardW / 2}
              y={item.y - cardH / 2}
              width="4"
              height={cardH}
              rx="2"
              fill={item.color}
            />
            <text
              x={item.x - cardW / 2 + 12}
              y={item.y - 4}
              fill="var(--foreground)"
              font-size="11"
              font-weight="600"
            >
              {item.data.name}
            </text>
            {#if item.data.title || item.data.department}
              <text
                x={item.x - cardW / 2 + 12}
                y={item.y + 11}
                fill="var(--muted-foreground)"
                font-size="9"
              >
                {item.data.title ?? item.data.department}
              </text>
            {/if}
          </g>
          {#if collapsible && item.hasChildren}
            <g
              role="button"
              tabindex="0"
              aria-expanded={!item.collapsed}
              aria-label={item.collapsed ? msg.expandNode : msg.collapseNode}
              class="cursor-pointer"
              onclick={(e) => { e.stopPropagation(); toggleCollapse(item.data.id); }}
              onkeydown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); toggleCollapse(item.data.id); } }}
            >
              <circle
                cx={direction === 'vertical' ? item.x : item.x + cardW / 2}
                cy={direction === 'vertical' ? item.y + cardH / 2 : item.y}
                r="8"
                fill="var(--background)"
                stroke="var(--border)"
              />
              <text
                x={direction === 'vertical' ? item.x : item.x + cardW / 2}
                y={(direction === 'vertical' ? item.y + cardH / 2 : item.y) + 3}
                text-anchor="middle"
                fill="var(--foreground)"
                font-size="10"
              >
                {item.collapsed ? '+' : '−'}
              </text>
            </g>
          {/if}
        {/each}
      </svg>
    </div>

    {#if showTooltip && hoveredNode}
      <div class="pointer-events-none absolute top-2 end-2 z-10">
        <ChartTooltip
          title={hoveredNode.node.name}
          seriesName={hoveredNode.node.department}
          value={hoveredNode.node.title ?? hoveredNode.node.id}
          color={hoveredNode.color}
        />
      </div>
    {/if}
    <ChartDataTable columns={exportColumns} rows={exportRows} {locale} />
  {/if}
</div>
