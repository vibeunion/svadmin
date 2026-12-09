<script lang="ts">
  import { observeChartWidth } from './chart-utils.js';
  import { chartMessages, formatChartNumberLocale, formatChartPercentLocale } from './chart-i18n.js';
  import ChartStatusState from './ChartStatusState.svelte';
  import ChartExportToolbar from './ChartExportToolbar.svelte';

  export interface DecompositionNode {
    id: string;
    label: string;
    value: number;
    ratio?: number;
    children?: DecompositionNode[];
  }

  interface Props {
    root: DecompositionNode;
    locale?: string | undefined;
    loading?: boolean | undefined;
    error?: string | boolean | Error | null | undefined;
    showExport?: boolean | undefined;
    exportFilename?: string | undefined;
    onSelectNode?: ((node: DecompositionNode) => void) | undefined;
    onSelect?: ((node: DecompositionNode) => void) | undefined;
    class?: string | undefined;
  }

  let {
    root,
    locale,
    loading = false,
    error = null,
    showExport = false,
    exportFilename = 'decomposition-tree',
    onSelectNode,
    onSelect,
    class: className = '',
  }: Props = $props();

  const msg = $derived(chartMessages(locale));
  let containerEl = $state<HTMLElement | null>(null);
  let measuredWidth = $state(640);
  let collapsedIds = $state<Set<string>>(new Set());

  $effect(() => {
    if (!containerEl) return;
    return observeChartWidth(containerEl, (w) => {
      measuredWidth = Math.max(360, w);
    });
  });

  interface PositionedTreeNode {
    node: DecompositionNode;
    ratio: number;
    depth: number;
    x: number;
    y: number;
    parentId?: string | undefined;
    hasChildren: boolean;
    expanded: boolean;
  }

  interface TreeConnector {
    id: string;
    path: string;
  }

  const cardW = 168;
  const cardH = 54;
  const gapY = 14;

  const treeLayout = $derived.by(() => {
    const placed: PositionedTreeNode[] = [];
    const connectors: TreeConnector[] = [];

    function countLeafSlots(n: DecompositionNode): number {
      const children = n.children ?? [];
      if (children.length === 0 || collapsedIds.has(n.id)) return 1;
      return children.reduce((sum, c) => sum + countLeafSlots(c), 0);
    }

    function maxVisibleDepth(n: DecompositionNode, d = 0): number {
      const children = n.children ?? [];
      if (children.length === 0 || collapsedIds.has(n.id)) return d;
      return Math.max(...children.map((c) => maxVisibleDepth(c, d + 1)));
    }

    const totalDepth = Math.max(0, maxVisibleDepth(root));
    const colGap = Math.max(
      40,
      totalDepth > 0 ? Math.min(84, (measuredWidth - 24 - (totalDepth + 1) * cardW) / totalDepth) : 48,
    );

    function layoutSubtree(
      n: DecompositionNode,
      depth: number,
      topRow: number,
      parentValue: number,
      parentPos?: { id: string; x: number; y: number },
    ): number {
      const children = n.children ?? [];
      const hasChildren = children.length > 0;
      const expanded = hasChildren && !collapsedIds.has(n.id);
      const slots = countLeafSlots(n);
      const x = 12 + depth * (cardW + colGap);
      const centerSlot = topRow + (slots - 1) / 2;
      const y = 12 + centerSlot * (cardH + gapY);
      const ratio = n.ratio ?? (depth === 0 ? 1 : parentValue > 0 ? n.value / parentValue : 0);

      placed.push({
        node: n,
        ratio: Math.max(0, Math.min(1, ratio)),
        depth,
        x,
        y,
        parentId: parentPos?.id,
        hasChildren,
        expanded,
      });

      if (parentPos) {
        const x1 = parentPos.x + cardW;
        const y1 = parentPos.y + cardH / 2;
        const x2 = x;
        const y2 = y + cardH / 2;
        const mx = (x1 + x2) / 2;
        connectors.push({
          id: `${parentPos.id}->${n.id}`,
          path: `M ${x1} ${y1} C ${mx} ${y1}, ${mx} ${y2}, ${x2} ${y2}`,
        });
      }

      if (expanded) {
        let cursor = topRow;
        for (const child of children) {
          const used = layoutSubtree(child, depth + 1, cursor, n.value, { id: n.id, x, y });
          cursor += used;
        }
      }
      return slots;
    }

    const totalSlots = layoutSubtree(root, 0, 0, root.value);
    const canvasW = Math.max(measuredWidth, 24 + (totalDepth + 1) * cardW + totalDepth * colGap);
    const canvasH = Math.max(100, 24 + totalSlots * (cardH + gapY) - gapY);

    return { placed, connectors, canvasW, canvasH };
  });

  function toggleExpand(id: string): void {
    const next = new Set(collapsedIds);
    if (next.has(id)) next.delete(id); else next.add(id);
    collapsedIds = next;
  }

  function handleNodeSelect(node: DecompositionNode): void {
    onSelectNode?.(node);
    onSelect?.(node);
  }

  const exportColumns = $derived([msg.category, msg.value, msg.share]);
  const exportRows = $derived(
    treeLayout.placed.map((p) => [p.node.label, p.node.value, formatChartPercentLocale(p.ratio, locale)]),
  );
</script>

<div bind:this={containerEl} class="relative w-full space-y-2 {className}" data-svadmin-component="DecompositionTreeChart">
  {#if loading || error}
    <ChartStatusState {loading} {error} {locale} height={160} />
  {:else}
    {#if showExport}
      <div class="flex justify-end">
        <ChartExportToolbar container={containerEl} columns={exportColumns} rows={exportRows} filename={exportFilename} {locale} />
      </div>
    {/if}
    <div class="w-full overflow-x-auto">
      <div class="relative" style:width={`${treeLayout.canvasW}px`} style:height={`${treeLayout.canvasH}px`}>
        <svg
          width={treeLayout.canvasW}
          height={treeLayout.canvasH}
          viewBox={`0 0 ${treeLayout.canvasW} ${treeLayout.canvasH}`}
          class="pointer-events-none absolute inset-0"
          aria-hidden="true"
        >
          {#each treeLayout.connectors as conn (conn.id)}
            <path d={conn.path} fill="none" stroke="var(--border)" stroke-width="1.5" />
          {/each}
        </svg>

        {#each treeLayout.placed as item (item.node.id)}
          <div
            class="absolute flex flex-col justify-between rounded-md border border-border bg-card px-2.5 py-1.5 text-xs shadow-2xs"
            style:left={`${item.x}px`}
            style:top={`${item.y}px`}
            style:width={`${cardW}px`}
            style:height={`${cardH}px`}
          >
            <div class="flex items-center justify-between gap-1.5">
              <button
                type="button"
                class="min-w-0 flex-1 truncate text-left font-medium text-foreground hover:text-primary"
                onclick={() => handleNodeSelect(item.node)}
              >
                {item.node.label}
              </button>
              {#if item.hasChildren}
                <button
                  type="button"
                  aria-expanded={item.expanded}
                  aria-label={item.expanded ? msg.collapseNode : msg.expandNode}
                  class="shrink-0 rounded border border-border px-1.5 py-0.2 text-[10px] text-muted-foreground hover:bg-muted"
                  onclick={() => toggleExpand(item.node.id)}
                >
                  {item.expanded ? '−' : '+'}
                </button>
              {/if}
            </div>
            <div class="flex items-baseline justify-between gap-2 text-[11px]">
              <span class="font-semibold tabular-nums text-primary">{formatChartNumberLocale(item.node.value, locale)}</span>
              <span class="tabular-nums text-muted-foreground">{formatChartPercentLocale(item.ratio, locale)}</span>
            </div>
            <div
              class="h-1 w-full overflow-hidden rounded-full bg-muted"
              role="progressbar"
              aria-valuenow={Math.round(item.ratio * 100)}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <div class="h-full rounded-full bg-primary transition-all" style:width={`${Math.round(item.ratio * 100)}%`}></div>
            </div>
          </div>
        {/each}
      </div>
    </div>
  {/if}
</div>
