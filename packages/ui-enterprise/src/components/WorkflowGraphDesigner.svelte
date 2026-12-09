<script lang="ts">
  import { untrack } from 'svelte';
  import { Play, CheckCircle2, GitBranch, UserCheck, Send, Plus, Trash2, Download, RotateCcw, ZoomIn, ZoomOut } from '@lucide/svelte';
  import { cn } from '../utils.js';

  export type WorkflowNodeType = 'start' | 'approval' | 'condition' | 'cc' | 'end';

  export interface WorkflowGraphNode {
    id: string;
    type: WorkflowNodeType;
    title: string;
    description?: string | undefined;
    assigneeText?: string | undefined;
    conditionText?: string | undefined;
    nextNodes?: string[] | undefined;
  }

  export interface WorkflowGraphDesignerProps {
    /** 初始节点流程列表 */
    initialNodes?: WorkflowGraphNode[] | undefined;
    /** 是否只读展示 */
    readOnly?: boolean | undefined;
    /** 显示小地图 */
    showMinimap?: boolean | undefined;
    /** 允许 SVG 导出 */
    enableExport?: boolean | undefined;
    /** 节点变动回调 */
    onnodeschange?: ((nodes: WorkflowGraphNode[]) => void) | undefined;
    /** 点击选中节点回调 */
    onselectnode?: ((node: WorkflowGraphNode) => void) | undefined;
    class?: string | undefined;
  }

  const defaultStarterNodes: WorkflowGraphNode[] = [
    { id: 'node-start', type: 'start', title: '发起审批申请', description: '员工提交请假或报销申请' },
    { id: 'node-cond-1', type: 'condition', title: '金额阈值判断', conditionText: '报销金额 >= ¥10,000' },
    { id: 'node-appr-1', type: 'approval', title: '部门直属主管初审', assigneeText: '直属部门经理 (会签)' },
    { id: 'node-appr-2', type: 'approval', title: '财务总监终审', assigneeText: '财务总监 (一票否决制)' },
    { id: 'node-cc-1', type: 'cc', title: '抄送行政与出纳', assigneeText: '抄送: 出纳组、人力资源部' },
    { id: 'node-end', type: 'end', title: '流程结束', description: '自动归档并触发打款 Webhook' },
  ];

  let {
    initialNodes = defaultStarterNodes,
    readOnly = false,
    showMinimap = true,
    enableExport = true,
    onnodeschange,
    onselectnode,
    class: className = '',
  }: WorkflowGraphDesignerProps = $props();

  let nodes = $state<WorkflowGraphNode[]>(untrack(() => initialNodes));
  let selectedNodeId = $state<string | null>(null);
  let zoom = $state(1);
  let panX = $state(0);
  let panY = $state(0);
  let panning = $state<{ x: number; y: number; origX: number; origY: number } | null>(null);

  const NODE_W = 240;
  const NODE_H = 88;
  const COL_GAP = 280;
  const ROW_GAP = 132;

  const dagLayout = $derived.by(() => {
    const idMap = new Map<string, WorkflowGraphNode>();
    nodes.forEach((n) => idMap.set(n.id, n));
    const hasExplicitEdges = nodes.some((n) => (n.nextNodes?.length ?? 0) > 0);
    const levelMap = new Map<string, number>();

    if (hasExplicitEdges) {
      const indegree = new Map<string, number>();
      nodes.forEach((n) => indegree.set(n.id, 0));
      nodes.forEach((n) => {
        (n.nextNodes ?? []).forEach((t) => {
          if (idMap.has(t)) indegree.set(t, (indegree.get(t) ?? 0) + 1);
        });
      });
      const queue: string[] = [];
      nodes.forEach((n) => {
        if ((indegree.get(n.id) ?? 0) === 0) {
          levelMap.set(n.id, 0);
          queue.push(n.id);
        }
      });
      while (queue.length > 0) {
        const cur = queue.shift();
        if (cur === undefined) break;
        const lvl = levelMap.get(cur) ?? 0;
        for (const nextId of idMap.get(cur)?.nextNodes ?? []) {
          if (!idMap.has(nextId)) continue;
          levelMap.set(nextId, Math.max(levelMap.get(nextId) ?? 0, lvl + 1));
          const rem = (indegree.get(nextId) ?? 1) - 1;
          indegree.set(nextId, rem);
          if (rem <= 0) queue.push(nextId);
        }
      }
    }

    const rowBuckets = new Map<number, WorkflowGraphNode[]>();
    nodes.forEach((n, idx) => {
      const row = hasExplicitEdges ? (levelMap.get(n.id) ?? idx) : idx;
      const arr = rowBuckets.get(row) ?? [];
      arr.push(n);
      rowBuckets.set(row, arr);
    });

    const maxCols = Math.max(1, ...Array.from(rowBuckets.values()).map((a) => a.length));
    const canvasWidth = Math.max(360, maxCols * COL_GAP + 48);
    const maxRows = Math.max(1, rowBuckets.size);
    const canvasHeight = Math.max(240, maxRows * ROW_GAP + 48);

    const positioned = new Map<string, { node: WorkflowGraphNode; index: number; x: number; y: number }>();
    nodes.forEach((node, index) => {
      const row = hasExplicitEdges ? (levelMap.get(node.id) ?? index) : index;
      const bucket = rowBuckets.get(row) ?? [node];
      const col = bucket.indexOf(node);
      const totalBucketW = (bucket.length - 1) * COL_GAP + NODE_W;
      const startX = (canvasWidth - totalBucketW) / 2;
      const x = startX + col * COL_GAP;
      const y = 24 + row * ROW_GAP;
      positioned.set(node.id, { node, index, x, y });
    });

    const edges: Array<{ id: string; fromId: string; toId: string; fromIndex: number; d: string; midX: number; midY: number }> = [];
    if (hasExplicitEdges) {
      nodes.forEach((n, idx) => {
        const src = positioned.get(n.id);
        if (!src) return;
        for (const targetId of n.nextNodes ?? []) {
          const dst = positioned.get(targetId);
          if (!dst) continue;
          const x1 = src.x + NODE_W / 2;
          const y1 = src.y + NODE_H;
          const x2 = dst.x + NODE_W / 2;
          const y2 = dst.y;
          const dy = Math.max(24, Math.abs(y2 - y1) * 0.5);
          edges.push({
            id: `${n.id}->${targetId}`,
            fromId: n.id,
            toId: targetId,
            fromIndex: idx,
            d: `M ${x1} ${y1} C ${x1} ${y1 + dy}, ${x2} ${y2 - dy}, ${x2} ${y2}`,
            midX: (x1 + x2) / 2,
            midY: (y1 + y2) / 2,
          });
        }
      });
    } else {
      for (let i = 0; i < nodes.length - 1; i++) {
        const curNode = nodes[i];
        const nextNode = nodes[i + 1];
        const src = curNode ? positioned.get(curNode.id) : undefined;
        const dst = nextNode ? positioned.get(nextNode.id) : undefined;
        if (!src || !dst) continue;
        const x1 = src.x + NODE_W / 2;
        const y1 = src.y + NODE_H;
        const x2 = dst.x + NODE_W / 2;
        const y2 = dst.y;
        const dy = Math.max(20, (y2 - y1) * 0.5);
        edges.push({
          id: `${src.node.id}->${dst.node.id}`,
          fromId: src.node.id,
          toId: dst.node.id,
          fromIndex: i,
          d: `M ${x1} ${y1} C ${x1} ${y1 + dy}, ${x2} ${y2 - dy}, ${x2} ${y2}`,
          midX: (x1 + x2) / 2,
          midY: (y1 + y2) / 2,
        });
      }
    }

    return {
      width: canvasWidth,
      height: canvasHeight,
      items: nodes.flatMap((n) => {
        const p = positioned.get(n.id);
        return p ? [p] : [];
      }),
      edges,
    };
  });

  function makeId(): string {
    return Math.random().toString(36).substring(2, 9);
  }

  function addNodeAfter(index: number, type: WorkflowNodeType) {
    if (readOnly) return;
    const newNode: WorkflowGraphNode = {
      id: `node-${makeId()}`,
      type,
      title: type === 'approval' ? '新增审批节点' : type === 'condition' ? '新增条件网关' : '新增抄送节点',
      assigneeText: type === 'approval' ? '指定主管' : undefined,
      conditionText: type === 'condition' ? '满足自定义表达式' : undefined,
    };

    const next = [...nodes];
    next.splice(index + 1, 0, newNode);
    nodes = next;
    onnodeschange?.(nodes);
  }

  function removeNode(id: string) {
    if (readOnly) return;
    nodes = nodes.filter((n) => n.id !== id);
    if (selectedNodeId === id) selectedNodeId = null;
    onnodeschange?.(nodes);
  }

  function exportSvg() {
    if (typeof document === 'undefined' || typeof URL.createObjectURL !== 'function') return;
    const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const edgeMarkup = dagLayout.edges
      .map((e) => `<path d="${e.d}" fill="none" stroke="#94a3b8" stroke-width="1.5" />`)
      .join('');
    const nodeMarkup = dagLayout.items
      .map((it) => `<rect x="${it.x}" y="${it.y}" width="${NODE_W}" height="${NODE_H}" rx="8" fill="#ffffff" stroke="#cbd5e1" /><text x="${it.x + 14}" y="${it.y + 28}" font-size="12" font-weight="600" fill="#0f172a">${esc(it.node.title)}</text><text x="${it.x + 14}" y="${it.y + 48}" font-size="10" fill="#64748b">${esc(it.node.type.toUpperCase())}</text>`)
      .join('');
    const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${dagLayout.width}" height="${dagLayout.height}" viewBox="0 0 ${dagLayout.width} ${dagLayout.height}"><rect width="100%" height="100%" fill="#ffffff" />${edgeMarkup}${nodeMarkup}</svg>`;
    const url = URL.createObjectURL(new Blob([svg], { type: 'image/svg+xml;charset=utf-8' }));
    const a = document.createElement('a');
    a.href = url;
    a.download = 'workflow-dag.svg';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 100);
  }

  function getNodeTone(type: WorkflowNodeType) {
    switch (type) {
      case 'start':
        return { badge: 'bg-primary/10 text-primary border-primary/30', icon: Play };
      case 'approval':
        return { badge: 'bg-warning/10 text-warning border-warning/30', icon: UserCheck };
      case 'condition':
        return { badge: 'bg-accent/30 text-foreground border-border', icon: GitBranch };
      case 'cc':
        return { badge: 'bg-muted text-muted-foreground border-border', icon: Send };
      case 'end':
      default:
        return { badge: 'bg-success/10 text-success border-success/30', icon: CheckCircle2 };
    }
  }
</script>

<div
  class={cn('rounded-md border border-border bg-card p-5 text-card-foreground shadow-xs flex flex-col space-y-4', className)}
  data-svadmin-component="WorkflowGraphDesigner"
>
  <header class="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
    <div>
      <h3 class="font-bold text-sm text-foreground">复杂审批流可视化编排设计器</h3>
      <p class="text-xs text-muted-foreground mt-0.5">支持条件分支网关、审批人策略、多级会签与抄送链路设计</p>
    </div>
    <div class="flex items-center gap-2">
      <span class="text-xs font-mono tabular-nums text-muted-foreground">共 {nodes.length} 个编排节点</span>
      <div class="inline-flex items-center gap-1 rounded border border-border bg-muted/30 px-1.5 py-0.5">
        <button
          type="button"
          data-workflow-zoom="out"
          aria-label="Zoom out"
          class="p-1 text-muted-foreground hover:text-foreground"
          onclick={() => { zoom = Math.max(0.5, Number((zoom - 0.15).toFixed(2))); }}
        >
          <ZoomOut class="h-3.5 w-3.5" aria-hidden="true" />
        </button>
        <span class="min-w-[2.75rem] text-center font-mono text-[11px] tabular-nums" data-workflow-zoom-value>
          {Math.round(zoom * 100)}%
        </span>
        <button
          type="button"
          data-workflow-zoom="in"
          aria-label="Zoom in"
          class="p-1 text-muted-foreground hover:text-foreground"
          onclick={() => { zoom = Math.min(2, Number((zoom + 0.15).toFixed(2))); }}
        >
          <ZoomIn class="h-3.5 w-3.5" aria-hidden="true" />
        </button>
        <button
          type="button"
          data-workflow-zoom="reset"
          aria-label="Reset canvas"
          class="p-1 text-muted-foreground hover:text-foreground"
          onclick={() => { zoom = 1; panX = 0; panY = 0; }}
        >
          <RotateCcw class="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
      {#if enableExport}
        <button
          type="button"
          data-workflow-export="svg"
          class="inline-flex items-center gap-1 rounded border border-border bg-background px-2 py-1 text-[11px] font-medium text-foreground hover:bg-muted transition-colors"
          onclick={exportSvg}
        >
          <Download class="h-3 w-3" aria-hidden="true" />
          <span>SVG</span>
        </button>
      {/if}
    </div>
  </header>

  <!-- 2D Pan/Zoom DAG Canvas + Minimap -->
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <div
    class="relative overflow-auto max-h-[520px] min-h-[280px] rounded-md border border-border/60 bg-muted/15 cursor-grab active:cursor-grabbing"
    data-workflow-viewport
    onpointerdown={(e) => {
      if ((e.target as HTMLElement).closest('button,[data-workflow-node]')) return;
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
      class="relative origin-top-left transition-transform"
      style={`width: ${dagLayout.width}px; height: ${dagLayout.height}px; transform: translate(${panX}px, ${panY}px) scale(${zoom});`}
      data-workflow-canvas
    >
      <svg
        data-workflow-edges
        aria-hidden="true"
        class="pointer-events-none absolute inset-0"
        width={dagLayout.width}
        height={dagLayout.height}
        viewBox={`0 0 ${dagLayout.width} ${dagLayout.height}`}
      >
        <defs>
          <marker id="wf-edge-arrow" markerWidth="6" markerHeight="6" refX="5" refY="3" orient="auto">
            <path d="M 0 0 L 6 3 L 0 6 z" fill="var(--border)" />
          </marker>
        </defs>
        {#each dagLayout.edges as edge (edge.id)}
          <path
            d={edge.d}
            fill="none"
            stroke="var(--border)"
            stroke-width="1.5"
            marker-end="url(#wf-edge-arrow)"
          />
        {/each}
      </svg>

      {#if !readOnly}
        {#each dagLayout.edges as edge (edge.id + ':add')}
          <div
            class="absolute -translate-x-1/2 -translate-y-1/2 z-10 flex items-center gap-1"
            style={`left: ${edge.midX}px; top: ${edge.midY}px;`}
          >
            <button
              type="button"
              class="h-5 px-2 rounded-full border border-dashed border-border bg-background hover:border-primary text-muted-foreground hover:text-primary text-[10px] font-mono flex items-center gap-0.5 transition-all cursor-pointer"
              onclick={() => addNodeAfter(edge.fromIndex, 'approval')}
            >
              <Plus class="h-2.5 w-2.5" />
              <span>审批</span>
            </button>
            <button
              type="button"
              class="h-5 px-2 rounded-full border border-dashed border-border bg-background hover:border-primary text-muted-foreground hover:text-primary text-[10px] font-mono flex items-center gap-0.5 transition-all cursor-pointer"
              onclick={() => addNodeAfter(edge.fromIndex, 'condition')}
            >
              <Plus class="h-2.5 w-2.5" />
              <span>分支</span>
            </button>
          </div>
        {/each}
      {/if}

      {#each dagLayout.items as item (item.node.id)}
        {@const node = item.node}
        {@const tone = getNodeTone(node.type)}
        <div
          role="button"
          tabindex="0"
          onkeydown={(e) => { if (e.key === 'Enter' || e.key === ' ') { selectedNodeId = node.id; onselectnode?.(node); } }}
          class={cn(
            'absolute rounded-md border p-3 text-start transition-all cursor-pointer shadow-2xs group flex items-start gap-2.5',
            selectedNodeId === node.id
              ? 'border-primary ring-2 ring-primary/20 bg-primary/5'
              : 'border-border bg-card hover:border-primary/50'
          )}
          style={`left: ${item.x}px; top: ${item.y}px; width: ${NODE_W}px; min-height: ${NODE_H}px;`}
          onclick={() => {
            selectedNodeId = node.id;
            onselectnode?.(node);
          }}
          data-workflow-node={node.id}
        >
          <div class={cn('h-7 w-7 rounded-lg flex items-center justify-center shrink-0 border', tone.badge)}>
            <tone.icon class="h-3.5 w-3.5" />
          </div>

          <div class="flex-1 min-w-0 text-xs">
            <div class="flex items-center justify-between gap-2">
              <span class="font-bold text-foreground text-xs truncate group-hover:text-primary transition-colors">
                {node.title}
              </span>
              <span class="font-mono text-[10px] text-muted-foreground uppercase">{node.type}</span>
            </div>

            {#if node.assigneeText}
              <p class="text-muted-foreground font-mono text-[10px] mt-1 truncate">👤 {node.assigneeText}</p>
            {/if}

            {#if node.conditionText}
              <p class="text-warning font-mono text-[10px] mt-1 truncate bg-warning/5 px-1.5 py-0.5 rounded border border-warning/20">
                ⌥ {node.conditionText}
              </p>
            {/if}

            {#if node.description}
              <p class="text-muted-foreground text-[10px] mt-1 truncate">{node.description}</p>
            {/if}
          </div>

          {#if !readOnly && node.type !== 'start' && node.type !== 'end'}
            <button
              type="button"
              class="opacity-0 group-hover:opacity-100 p-1 text-muted-foreground hover:text-destructive hover:bg-destructive/10 rounded transition-all cursor-pointer"
              onclick={(e) => { e.stopPropagation(); removeNode(node.id); }}
              aria-label="Remove node"
            >
              <Trash2 class="h-3.5 w-3.5" />
            </button>
          {/if}
        </div>
      {/each}
    </div>

    {#if showMinimap}
      <div
        data-workflow-minimap
        class="pointer-events-none sticky bottom-2 left-full mr-2 ml-auto w-28 h-20 rounded border border-border bg-card/90 p-1 shadow-xs"
        aria-hidden="true"
      >
        <svg viewBox={`0 0 ${dagLayout.width} ${dagLayout.height}`} class="h-full w-full">
          {#each dagLayout.edges as edge (edge.id + ':mini')}
            <path d={edge.d} fill="none" stroke="var(--border)" stroke-width="6" />
          {/each}
          {#each dagLayout.items as item (item.node.id + ':mini')}
            <rect
              x={item.x}
              y={item.y}
              width={NODE_W}
              height={NODE_H}
              rx="10"
              fill={selectedNodeId === item.node.id ? 'var(--primary)' : 'var(--muted-foreground)'}
              opacity={selectedNodeId === item.node.id ? '0.9' : '0.45'}
            />
          {/each}
        </svg>
      </div>
    {/if}
  </div>
</div>
