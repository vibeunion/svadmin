export interface SankeyLayoutNodeInput {
  id: string;
  label: string;
  value?: number | undefined;
}

export interface SankeyLayoutLinkInput {
  source: string;
  target: string;
  value: number;
  color?: string | undefined;
}

export interface PositionedSankeyNode {
  id: string;
  label: string;
  value: number;
  column: number;
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
  raw: SankeyLayoutNodeInput;
}

export interface PositionedSankeyLink {
  id: string;
  sourceId: string;
  targetId: string;
  sourceLabel: string;
  targetLabel: string;
  value: number;
  sharePercent: number;
  path: string;
  color: string;
  strokeWidth: number;
}

export interface SankeyLayoutResult {
  width: number;
  height: number;
  nodes: PositionedSankeyNode[];
  links: PositionedSankeyLink[];
  totalFlow: number;
}

const SANKEY_SEMANTIC_COLORS = [
  'var(--chart-1, var(--primary))',
  'var(--chart-2, var(--info))',
  'var(--chart-3, var(--success))',
  'var(--chart-4, var(--warning))',
  'var(--chart-5, var(--primary))',
] as const;

/** 计算多列有向无环图（带环路保护）的实时 SVG 桑基布局与贝塞尔流带路径。 */
export function computeSankeyLayout(
  rawNodes: readonly SankeyLayoutNodeInput[],
  rawLinks: readonly SankeyLayoutLinkInput[],
  width = 640,
  height = 280,
): SankeyLayoutResult {
  if (rawNodes.length === 0) {
    return { width, height, nodes: [], links: [], totalFlow: 0 };
  }

  const byKey = new Map<string, number>();
  rawNodes.forEach((n, idx) => {
    byKey.set(n.id, idx);
    if (!byKey.has(n.label)) byKey.set(n.label, idx);
  });

  const resolvedLinks = rawLinks
    .map((l, idx) => {
      const sIdx = byKey.get(l.source);
      const tIdx = byKey.get(l.target);
      if (sIdx === undefined || tIdx === undefined || sIdx === tIdx) return null;
      return {
        idx,
        sIdx,
        tIdx,
        value: Math.max(0, Number.isFinite(l.value) ? l.value : 0),
        color: l.color,
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null && item.value > 0);

  const inSum = new Array<number>(rawNodes.length).fill(0);
  const outSum = new Array<number>(rawNodes.length).fill(0);
  const outEdges: number[][] = rawNodes.map(() => []);
  const inDegree = new Array<number>(rawNodes.length).fill(0);

  for (const l of resolvedLinks) {
    outSum[l.sIdx] = (outSum[l.sIdx] ?? 0) + l.value;
    inSum[l.tIdx] = (inSum[l.tIdx] ?? 0) + l.value;
    outEdges[l.sIdx]?.push(l.tIdx);
    inDegree[l.tIdx] = (inDegree[l.tIdx] ?? 0) + 1;
  }

  // Kahn 拓扑层级计算（遇环路时自动回退到已访问最大列，防止死循环）
  const columns = new Array<number>(rawNodes.length).fill(0);
  const queue: number[] = [];
  const tempInDeg = [...inDegree];
  for (let i = 0; i < rawNodes.length; i++) {
    if ((tempInDeg[i] ?? 0) === 0) queue.push(i);
  }
  const visited = new Set<number>();
  while (queue.length > 0) {
    const cur = queue.shift();
    if (cur === undefined) continue;
    visited.add(cur);
    for (const next of outEdges[cur] ?? []) {
      columns[next] = Math.max(columns[next] ?? 0, (columns[cur] ?? 0) + 1);
      tempInDeg[next] = (tempInDeg[next] ?? 0) - 1;
      if (tempInDeg[next] === 0) queue.push(next);
    }
  }
  // 将孤立目标节点推到末列，保证无连线节点也整齐分布
  const maxCol = Math.max(...columns, 1);
  for (let i = 0; i < rawNodes.length; i++) {
    if (!visited.has(i) && (inDegree[i] ?? 0) > 0) {
      columns[i] = Math.max(columns[i] ?? 0, 1);
    } else if ((inSum[i] ?? 0) === 0 && (outSum[i] ?? 0) === 0 && i >= Math.ceil(rawNodes.length / 2)) {
      columns[i] = maxCol;
    }
  }

  const colCount = Math.max(...columns, 0) + 1;
  const colBuckets: number[][] = Array.from({ length: colCount }, () => []);
  for (let i = 0; i < rawNodes.length; i++) {
    colBuckets[columns[i] ?? 0]?.push(i);
  }

  const nodeValues = rawNodes.map((n, i) =>
    Math.max(n.value ?? 0, inSum[i] ?? 0, outSum[i] ?? 0, 1),
  );

  const padX = 16;
  const padY = 18;
  const nodeWidth = 18;
  const nodeGap = 14;
  const usableW = Math.max(width - padX * 2 - nodeWidth, 40);
  const usableH = Math.max(height - padY * 2, 60);

  // 使用同一比例尺，确保跨列流量高度成比例
  let pxPerUnit = Infinity;
  for (const bucket of colBuckets) {
    if (bucket.length === 0) continue;
    const sumVal = bucket.reduce((acc, idx) => acc + (nodeValues[idx] ?? 0), 0);
    const avail = Math.max(usableH - nodeGap * Math.max(0, bucket.length - 1), 24);
    pxPerUnit = Math.min(pxPerUnit, avail / Math.max(sumVal, 1));
  }
  if (!Number.isFinite(pxPerUnit)) pxPerUnit = 1;

  const positionedNodes: PositionedSankeyNode[] = new Array(rawNodes.length);
  colBuckets.forEach((bucket, colIdx) => {
    const x = colCount > 1 ? padX + (colIdx / (colCount - 1)) * usableW : padX + usableW / 2;
    const totalBucketH =
      bucket.reduce((acc, idx) => acc + Math.max(10, (nodeValues[idx] ?? 1) * pxPerUnit), 0) +
      nodeGap * Math.max(0, bucket.length - 1);
    let cursorY = padY + Math.max(0, (usableH - totalBucketH) / 2);

    for (const nodeIdx of bucket) {
      const raw = rawNodes[nodeIdx];
      if (!raw) continue;
      const h = Math.max(10, (nodeValues[nodeIdx] ?? 1) * pxPerUnit);
      positionedNodes[nodeIdx] = {
        id: raw.id,
        label: raw.label,
        value: raw.value ?? nodeValues[nodeIdx] ?? 0,
        column: colIdx,
        x,
        y: cursorY,
        width: nodeWidth,
        height: h,
        color: SANKEY_SEMANTIC_COLORS[nodeIdx % SANKEY_SEMANTIC_COLORS.length] ?? 'var(--primary)',
        raw,
      };
      cursorY += h + nodeGap;
    }
  });

  const sourceOffsets = new Array<number>(rawNodes.length).fill(0);
  const targetOffsets = new Array<number>(rawNodes.length).fill(0);
  const totalFlow = resolvedLinks.reduce((acc, l) => acc + l.value, 0);

  const positionedLinks: PositionedSankeyLink[] = resolvedLinks.flatMap((l) => {
    const sNode = positionedNodes[l.sIdx];
    const tNode = positionedNodes[l.tIdx];
    if (!sNode || !tNode) return [];
    const sTotal = Math.max(outSum[l.sIdx] ?? 1, nodeValues[l.sIdx] ?? 1, 1);
    const tTotal = Math.max(inSum[l.tIdx] ?? 1, nodeValues[l.tIdx] ?? 1, 1);

    const sThick = Math.max(2, (l.value / sTotal) * sNode.height);
    const tThick = Math.max(2, (l.value / tTotal) * tNode.height);

    const sy0 = sNode.y + (sourceOffsets[l.sIdx] ?? 0);
    const sy1 = Math.min(sNode.y + sNode.height, sy0 + sThick);
    sourceOffsets[l.sIdx] = (sourceOffsets[l.sIdx] ?? 0) + sThick;

    const ty0 = tNode.y + (targetOffsets[l.tIdx] ?? 0);
    const ty1 = Math.min(tNode.y + tNode.height, ty0 + tThick);
    targetOffsets[l.tIdx] = (targetOffsets[l.tIdx] ?? 0) + tThick;

    const x0 = sNode.x + sNode.width;
    const x1 = tNode.x;
    const mx = (x0 + x1) / 2;

    const path = [
      `M ${x0.toFixed(1)} ${sy0.toFixed(1)}`,
      `C ${mx.toFixed(1)} ${sy0.toFixed(1)}, ${mx.toFixed(1)} ${ty0.toFixed(1)}, ${x1.toFixed(1)} ${ty0.toFixed(1)}`,
      `L ${x1.toFixed(1)} ${ty1.toFixed(1)}`,
      `C ${mx.toFixed(1)} ${ty1.toFixed(1)}, ${mx.toFixed(1)} ${sy1.toFixed(1)}, ${x0.toFixed(1)} ${sy1.toFixed(1)}`,
      'Z',
    ].join(' ');

    return [{
      id: `${sNode.id}->${tNode.id}-${l.idx}`,
      sourceId: sNode.id,
      targetId: tNode.id,
      sourceLabel: sNode.label,
      targetLabel: tNode.label,
      value: l.value,
      sharePercent: totalFlow > 0 ? Math.round((l.value / totalFlow) * 1000) / 10 : 0,
      path,
      color: l.color ?? sNode.color,
      strokeWidth: Math.max(2, (sThick + tThick) / 2),
    }];
  });

  return {
    width,
    height,
    nodes: positionedNodes,
    links: positionedLinks,
    totalFlow,
  };
}
