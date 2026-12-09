<script lang="ts">
  import type { Snippet } from 'svelte';
  import { ChevronDown, ChevronRight, Download, RotateCcw, User, Building, Users, ZoomIn, ZoomOut } from '@lucide/svelte';
  import { cn } from '../utils.js';

  export interface OrgNode {
    id: string | number;
    name: string;
    title?: string | undefined;
    department?: string | undefined;
    avatar?: string | undefined;
    children?: OrgNode[] | undefined;
    collapsed?: boolean | undefined;
    [key: string]: unknown;
  }

  export interface OrgChartProps {
    /** Root organization node or list of root nodes */
    data: OrgNode | OrgNode[];
    /** Orientation: 'vertical' (top-to-bottom) or 'horizontal' (left-to-right) */
    direction?: 'vertical' | 'horizontal' | undefined;
    /** Extra classes */
    class?: string | undefined;
    /** Enable interactive zoom and pan toolbar */
    enableZoomPan?: boolean | undefined;
    /** Enable SVG export */
    enableExport?: boolean | undefined;
    /** Node click event callback */
    onnodeclick?: ((node: OrgNode) => void) | undefined;
    /** Custom node content slot */
    children?: Snippet<[OrgNode]> | undefined;
  }

  let {
    data,
    direction = 'vertical',
    class: className = '',
    enableZoomPan = true,
    enableExport = true,
    onnodeclick,
    children,
  }: OrgChartProps = $props();

  const roots = $derived(Array.isArray(data) ? data : [data]);

  // 管理折叠节点 ID 集合
  let collapsedIds = $state<Set<string | number>>(new Set());
  let zoom = $state(1);
  let panX = $state(0);
  let panY = $state(0);
  let panning = $state<{ x: number; y: number; origX: number; origY: number } | null>(null);

  function toggleCollapse(id: string | number, e: MouseEvent) {
    e.stopPropagation();
    const next = new Set(collapsedIds);
    if (next.has(id)) {
      next.delete(id);
    } else {
      next.add(id);
    }
    collapsedIds = next;
  }

  function isNodeCollapsed(node: OrgNode): boolean {
    return collapsedIds.has(node.id) || Boolean(node.collapsed && !collapsedIds.has(node.id));
  }

  function exportSvg() {
    if (typeof document === 'undefined' || typeof URL.createObjectURL !== 'function') return;
    const boxes: Array<{ x: number; y: number; w: number; h: number; node: OrgNode }> = [];
    const lines: Array<{ x1: number; y1: number; x2: number; y2: number }> = [];
    const boxW = 160;
    const boxH = 54;
    const gap = 24;
    let cursor = 0;

    function layoutTree(node: OrgNode, depth: number): { center: number } {
      const visibleChildren = !isNodeCollapsed(node) && node.children ? node.children : [];
      let center: number;
      if (visibleChildren.length === 0) {
        center = cursor * ((direction === 'horizontal' ? boxH : boxW) + gap) + (direction === 'horizontal' ? boxH / 2 : boxW / 2);
        cursor += 1;
      } else {
        const childCenters = visibleChildren.map((c) => layoutTree(c, depth + 1).center);
        const firstCenter = childCenters[0] ?? 0;
        const lastCenter = childCenters[childCenters.length - 1] ?? firstCenter;
        center = (firstCenter + lastCenter) / 2;
        for (const cc of childCenters) {
          if (direction === 'horizontal') {
            lines.push({ x1: depth * (boxW + 48) + boxW, y1: center, x2: (depth + 1) * (boxW + 48), y2: cc });
          } else {
            lines.push({ x1: center, y1: depth * (boxH + 48) + boxH, x2: cc, y2: (depth + 1) * (boxH + 48) });
          }
        }
      }
      const x = direction === 'horizontal' ? depth * (boxW + 48) + 16 : center - boxW / 2 + 16;
      const y = direction === 'horizontal' ? center - boxH / 2 + 16 : depth * (boxH + 48) + 16;
      boxes.push({ x, y, w: boxW, h: boxH, node });
      return { center };
    }

    roots.forEach((r) => layoutTree(r, 0));
    const maxX = Math.max(320, ...boxes.map((b) => b.x + b.w + 24));
    const maxY = Math.max(200, ...boxes.map((b) => b.y + b.h + 24));
    const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const edgeMarkup = lines
      .map((l) => `<line x1="${l.x1 + 16}" y1="${l.y1 + 16}" x2="${l.x2 + 16}" y2="${l.y2 + 16}" stroke="#cbd5e1" stroke-width="1.5" />`)
      .join('');
    const nodeMarkup = boxes
      .map((b) => `<rect x="${b.x}" y="${b.y}" width="${b.w}" height="${b.h}" rx="6" fill="#ffffff" stroke="#cbd5e1" /><text x="${b.x + 12}" y="${b.y + 24}" font-size="12" font-weight="600" fill="#0f172a">${esc(b.node.name)}</text><text x="${b.x + 12}" y="${b.y + 40}" font-size="10" fill="#64748b">${esc(b.node.title ?? '')}</text>`)
      .join('');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${maxX}" height="${maxY}" viewBox="0 0 ${maxX} ${maxY}"><rect width="100%" height="100%" fill="#ffffff" />${edgeMarkup}${nodeMarkup}</svg>`;
    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'org-chart.svg';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 100);
  }
</script>

<div
  data-svadmin-component="OrgChart"
  data-direction={direction}
  class={cn('w-full overflow-hidden p-4 text-xs font-sans flex flex-col gap-3', className)}
>
  {#if enableZoomPan || enableExport}
    <div class="flex flex-wrap items-center justify-end gap-1.5">
      {#if enableZoomPan}
        <div class="inline-flex items-center gap-1 rounded border border-border bg-muted/30 px-1.5 py-0.5">
          <button
            type="button"
            data-org-zoom="out"
            aria-label="Zoom out"
            class="p-1 text-muted-foreground hover:text-foreground"
            onclick={() => { zoom = Math.max(0.5, Number((zoom - 0.15).toFixed(2))); }}
          >
            <ZoomOut class="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <span class="min-w-[3rem] text-center font-mono text-[11px] tabular-nums text-foreground" data-org-zoom-value>
            {Math.round(zoom * 100)}%
          </span>
          <button
            type="button"
            data-org-zoom="in"
            aria-label="Zoom in"
            class="p-1 text-muted-foreground hover:text-foreground"
            onclick={() => { zoom = Math.min(2, Number((zoom + 0.15).toFixed(2))); }}
          >
            <ZoomIn class="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            data-org-zoom="reset"
            aria-label="Reset view"
            class="p-1 text-muted-foreground hover:text-foreground"
            onclick={() => { zoom = 1; panX = 0; panY = 0; }}
          >
            <RotateCcw class="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      {/if}
      {#if enableExport}
        <button
          type="button"
          data-org-export="svg"
          class="inline-flex items-center gap-1 rounded border border-border bg-background px-2 py-1 text-[11px] font-medium text-foreground hover:bg-muted transition-colors"
          onclick={exportSvg}
        >
          <Download class="h-3 w-3" aria-hidden="true" />
          <span>SVG</span>
        </button>
      {/if}
    </div>
  {/if}

  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div
    class={cn('w-full overflow-auto p-2', enableZoomPan && 'cursor-grab active:cursor-grabbing')}
    onpointerdown={(e) => {
      if (!enableZoomPan || (e.target as HTMLElement).closest('button,[role="button"]')) return;
      panning = { x: e.clientX, y: e.clientY, origX: panX, origY: panY };
    }}
    onpointermove={(e) => {
      if (!panning) return;
      panX = panning.origX + (e.clientX - panning.x);
      panY = panning.origY + (e.clientY - panning.y);
    }}
    onpointerup={() => { panning = null; }}
  >
    <div
      class="inline-flex justify-center min-w-full transition-transform origin-top-left"
      style={`transform: translate(${panX}px, ${panY}px) scale(${zoom});`}
      data-org-canvas
    >
      {#each roots as root (root.id)}
        {@render renderNode(root)}
      {/each}
    </div>
  </div>
</div>

{#snippet renderNode(node: OrgNode)}
  {@const hasChildren = Boolean(node.children && node.children.length > 0)}
  {@const isCollapsed = isNodeCollapsed(node)}
  {@const childCount = node.children?.length ?? 0}

  <div class={cn('flex items-center', direction === 'horizontal' ? 'flex-row' : 'flex-col')}>
    <!-- Node Card -->
    <div
      role="button"
      tabindex="0"
      class={cn(
        'group relative flex items-center gap-3 rounded-md border border-border bg-card p-3 shadow-xs transition-all cursor-pointer',
        'hover:border-primary/60 hover:shadow-md hover:-translate-y-0.5 select-none min-w-[200px] max-w-[260px]'
      )}
      onclick={() => onnodeclick?.(node)}
      onkeydown={(e) => { if (e.key === 'Enter') onnodeclick?.(node); }}
    >
      {#if children}
        {@render children(node)}
      {:else}
        <!-- Avatar / Icon -->
        <div class="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary border border-primary/20 overflow-hidden font-bold">
          {#if node.avatar}
            <img src={node.avatar} alt={node.name} class="h-full w-full object-cover" />
          {:else}
            <User class="h-5 w-5" />
          {/if}
        </div>

        <!-- Info Strip -->
        <div class="flex-1 overflow-hidden space-y-0.5">
          <div class="flex items-center justify-between gap-1">
            <span class="font-semibold text-foreground text-sm truncate">{node.name}</span>
          </div>

          {#if node.title}
            <div class="text-xs text-muted-foreground truncate">{node.title}</div>
          {/if}

          {#if node.department}
            <div class="inline-flex items-center gap-1 rounded bg-muted/60 text-muted-foreground px-1.5 py-0.2 text-[10px] font-medium">
              <Building class="h-2.5 w-2.5" />
              <span class="truncate">{node.department}</span>
            </div>
          {/if}
        </div>
      {/if}

      <!-- Collapse / Expand Badge Trigger -->
      {#if hasChildren}
        <button
          type="button"
          class={cn(
            'absolute flex h-5.5 px-1.5 items-center justify-center gap-0.5 rounded-full border border-border bg-background text-[10px] font-medium text-muted-foreground shadow-xs transition-transform hover:scale-105 hover:text-foreground',
            direction === 'horizontal'
              ? '-right-3 top-1/2 -translate-y-1/2'
              : '-bottom-3 left-1/2 -translate-x-1/2',
            isCollapsed && 'border-primary/40 bg-primary/10 text-primary font-bold'
          )}
          onclick={(e) => toggleCollapse(node.id, e)}
          title={isCollapsed ? `Expand ${childCount} reports` : 'Collapse'}
        >
          {#if isCollapsed}
            <Users class="h-2.5 w-2.5" />
            <span class="tabular-nums">+{childCount}</span>
          {:else if direction === 'horizontal'}
            <ChevronRight class="h-3 w-3" />
          {:else}
            <ChevronDown class="h-3 w-3" />
          {/if}
        </button>
      {/if}
    </div>

    <!-- Tree Connection Bus & Children Branches -->
    {#if hasChildren && !isCollapsed && node.children}
      {#if direction === 'horizontal'}
        <div class="w-6 h-px bg-border/80 shrink-0"></div>
        <div class="flex flex-col relative ps-4 gap-3">
          {#each node.children as child, index (child.id)}
            {@const isFirst = index === 0}
            {@const isLast = index === node.children.length - 1}
            {@const isOnly = node.children.length === 1}
            <div class="flex items-center relative">
              {#if !isOnly}
                <div
                  class={cn(
                    'absolute -left-4 w-px bg-border/80',
                    isFirst && 'top-1/2 bottom-0',
                    isLast && 'top-0 bottom-1/2',
                    !isFirst && !isLast && 'top-0 bottom-0'
                  )}
                ></div>
              {/if}
              <div class="w-4 h-px bg-border/80 -ms-4 shrink-0"></div>
              {@render renderNode(child)}
            </div>
          {/each}
        </div>
      {:else}
        <!-- Vertical Stem from parent -->
        <div class="h-6 w-px bg-border/80"></div>

        <!-- Children Branch Container -->
        <div class="flex relative pt-4">
          {#each node.children as child, index (child.id)}
            {@const isFirst = index === 0}
            {@const isLast = index === node.children.length - 1}
            {@const isOnly = node.children.length === 1}

            <div class="flex flex-col items-center px-3 relative">
              <!-- Horizontal Connector Line -->
              {#if !isOnly}
                <div
                  class={cn(
                    'absolute top-0 h-px bg-border/80',
                    isFirst && 'start-1/2 end-0',
                    isLast && 'start-0 end-1/2',
                    !isFirst && !isLast && 'start-0 end-0'
                  )}
                ></div>
              {/if}

              <!-- Vertical Connector Down to Child -->
              <div class="absolute top-0 left-1/2 h-4 w-px bg-border/80 -translate-x-1/2"></div>

              <!-- Recursive Child Render -->
              {@render renderNode(child)}
            </div>
          {/each}
        </div>
      {/if}
    {/if}
  </div>
{/snippet}
