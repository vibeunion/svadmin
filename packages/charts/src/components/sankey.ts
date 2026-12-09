import {
  sankey as d3Sankey,
  sankeyCenter,
  sankeyJustify,
  sankeyLeft,
  sankeyLinkHorizontal,
  sankeyRight,
  type SankeyLink as D3SankeyLink,
  type SankeyNode as D3SankeyNode,
} from 'd3-sankey';

export type SankeyNodeAlign = 'justify' | 'left' | 'right' | 'center';

export interface SankeyNode {
  id: string;
  label?: string | undefined;
  color?: string | undefined;
}

export interface SankeyLink {
  source: string;
  target: string;
  value: number;
  color?: string | undefined;
}

export interface SankeyData {
  nodes: SankeyNode[];
  links: SankeyLink[];
}

export interface ComputedSankeyNode extends SankeyNode {
  index: number;
  depth: number;
  x0: number;
  x1: number;
  y0: number;
  y1: number;
  value: number;
}

export interface ComputedSankeyLink {
  index: number;
  value: number;
  width: number;
  y0: number;
  y1: number;
  color?: string | undefined;
  source: ComputedSankeyNode;
  target: ComputedSankeyNode;
  path?: string | undefined;
}

interface InternalNode extends SankeyNode {
  [key: string]: unknown;
}

interface InternalLink {
  source: string;
  target: string;
  value: number;
  color?: string | undefined;
  rawIndex: number;
  [key: string]: unknown;
}

/** 过滤自环与成环回边，确保传入 `d3-sankey` 的图为无环有向图。 */
function filterAcyclicLinks(nodes: readonly SankeyNode[], links: readonly SankeyLink[]): InternalLink[] {
  const nodeIds = new Set(nodes.map((n) => n.id));
  const adjacency = new Map<string, string[]>();
  const safeLinks: InternalLink[] = [];

  const reaches = (start: string, goal: string): boolean => {
    const visited = new Set<string>();
    const stack = [start];
    while (stack.length > 0) {
      const curr = stack.pop();
      if (!curr || visited.has(curr)) continue;
      if (curr === goal) return true;
      visited.add(curr);
      const nexts = adjacency.get(curr);
      if (nexts) {
        for (const nxt of nexts) {
          if (!visited.has(nxt)) stack.push(nxt);
        }
      }
    }
    return false;
  };

  links.forEach((link, idx) => {
    if (!nodeIds.has(link.source) || !nodeIds.has(link.target) || link.source === link.target) return;
    if (reaches(link.target, link.source)) return;
    const list = adjacency.get(link.source) ?? [];
    list.push(link.target);
    adjacency.set(link.source, list);
    safeLinks.push({
      source: link.source,
      target: link.target,
      value: Math.max(0.01, link.value),
      color: link.color,
      rawIndex: idx,
    });
  });

  return safeLinks;
}

const linkPathGenerator = sankeyLinkHorizontal<InternalNode, InternalLink>();

function resolveNodeAlign(align: SankeyNodeAlign) {
  switch (align) {
    case 'left':
      return sankeyLeft;
    case 'right':
      return sankeyRight;
    case 'center':
      return sankeyCenter;
    default:
      return sankeyJustify;
  }
}

/**
 * 基于 `d3-sankey` 计算多层 DAG 桑基图布局（无 DOM 依赖，SSR 与客户端均稳定运行）。
 */
export function computeSankeyLayout(
  data: SankeyData,
  width: number,
  height: number,
  nodeWidth = 10,
  nodePadding = 12,
  nodeAlign: SankeyNodeAlign = 'justify',
  rtl = false,
): { nodes: ComputedSankeyNode[]; links: ComputedSankeyLink[] } {
  const padX = 8;
  const padY = 12;

  if (data.nodes.length === 0 || data.links.length === 0) {
    return { nodes: [], links: [] };
  }

  const acyclicLinks = filterAcyclicLinks(data.nodes, data.links);
  if (acyclicLinks.length === 0) {
    return { nodes: [], links: [] };
  }

  const clonedNodes: InternalNode[] = data.nodes.map((n) => ({ ...n }));
  const generator = d3Sankey<InternalNode, InternalLink>()
    .nodeId((d) => d.id)
    .nodeWidth(nodeWidth)
    .nodePadding(nodePadding)
    .nodeAlign(resolveNodeAlign(nodeAlign))
    .extent([
      [padX, padY],
      [Math.max(padX + nodeWidth + 40, width - padX), Math.max(padY + 40, height - padY)],
    ]);

  const graph = generator({
    nodes: clonedNodes,
    links: acyclicLinks,
  });

  const nodeById = new Map<string, ComputedSankeyNode>();
  const computedNodes: ComputedSankeyNode[] = graph.nodes.map((n: D3SankeyNode<InternalNode, InternalLink>, idx) => {
    const rawX0 = n.x0 ?? padX;
    const rawX1 = n.x1 ?? padX + nodeWidth;
    const computed: ComputedSankeyNode = {
      id: n.id,
      label: n.label,
      color: n.color,
      index: n.index ?? idx,
      depth: n.depth ?? 0,
      x0: rtl ? width - rawX1 : rawX0,
      x1: rtl ? width - rawX0 : rawX1,
      y0: n.y0 ?? padY,
      y1: n.y1 ?? padY + 20,
      value: n.value ?? 0,
    };
    nodeById.set(computed.id, computed);
    return computed;
  });

  const fallbackNode: ComputedSankeyNode = computedNodes[0] ?? {
    id: '',
    index: 0,
    depth: 0,
    x0: padX,
    x1: padX + nodeWidth,
    y0: padY,
    y1: padY + 20,
    value: 0,
  };

  const computedLinks: ComputedSankeyLink[] = graph.links.map((l: D3SankeyLink<InternalNode, InternalLink>, idx) => {
    const srcRaw = l.source as D3SankeyNode<InternalNode, InternalLink>;
    const tgtRaw = l.target as D3SankeyNode<InternalNode, InternalLink>;
    const src = nodeById.get(srcRaw.id) ?? fallbackNode;
    const tgt = nodeById.get(tgtRaw.id) ?? fallbackNode;
    const y0 = l.y0 ?? src.y0;
    const y1 = l.y1 ?? tgt.y0;
    let path = linkPathGenerator(l) ?? undefined;
    if (rtl) {
      const sx = src.x0;
      const tx = tgt.x1;
      const cx = (sx + tx) / 2;
      path = `M ${sx},${y0} C ${cx},${y0} ${cx},${y1} ${tx},${y1}`;
    }
    return {
      index: l.rawIndex ?? idx,
      value: l.value,
      width: Math.max(1, l.width ?? 1),
      y0,
      y1,
      color: l.color,
      source: src,
      target: tgt,
      path,
    };
  });

  return { nodes: computedNodes, links: computedLinks };
}
