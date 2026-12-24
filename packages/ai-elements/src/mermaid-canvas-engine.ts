/**
 * Zero-Bloat Deterministic Mermaid SVG Layout Engine, Streaming Completeness Guard,
 * Monotonic Async Render Race Gate, and Unclipped Full-Bounds Exporter
 * (`@svadmin/ai-elements` — Horizon-7 `h7-8`).
 */

export interface MermaidDiagramLayoutResult {
  readonly ok: boolean;
  readonly kind: 'flowchart' | 'sequence' | 'raw';
  readonly direction: 'TD' | 'LR';
  readonly svg: string;
  readonly intrinsicWidth: number;
  readonly intrinsicHeight: number;
  readonly nodeCount: number;
  readonly edgeCount: number;
  readonly error?: string | undefined;
}

export interface MonotonicRenderGate {
  nextToken(): number;
  isCurrent(token: number): boolean;
  readonly latestToken: number;
}

/**
 * Prevents fast-vs-slow asynchronous diagram render races from overwriting newer source code
 * during rapid LLM token streaming.
 */
export function createMonotonicMermaidRenderGate(): MonotonicRenderGate {
  let seq = 0;
  return {
    nextToken() {
      seq += 1;
      return seq;
    },
    isCurrent(token: number) {
      return token === seq;
    },
    get latestToken() {
      return seq;
    },
  };
}

function escapeXml(raw: string): string {
  return raw
    .replace(/&/gu, '&amp;')
    .replace(/</gu, '&lt;')
    .replace(/>/gu, '&gt;')
    .replace(/"/gu, '&quot;');
}

/**
 * Detects whether a streaming Mermaid source block is syntactically balanced enough to render
 * without flashing transient parser error banners mid-token.
 */
export function isMermaidSourceComplete(code: string, streaming = false): boolean {
  const trimmed = code.trim();
  if (!trimmed) return false;
  const lines = trimmed
    .split(/\r?\n/u)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith('%%'));
  if (lines.length === 0) return false;

  const head = lines[0] ?? '';
  if (
    !/^(?:graph|flowchart|sequenceDiagram|stateDiagram(?:-v2)?|classDiagram|erDiagram|gantt|pie|mindmap)\b/u.test(
      head,
    )
  ) {
    return false;
  }

  // When actively streaming, require at least one body statement and balanced brackets/quotes/subgraphs
  if (streaming && lines.length < 2) return false;

  let sq = 0;
  let paren = 0;
  let brace = 0;
  let inQuote = false;
  for (let i = 0; i < trimmed.length; i += 1) {
    const ch = trimmed[i];
    if (ch === '"' && trimmed[i - 1] !== '\\') {
      inQuote = !inQuote;
      continue;
    }
    if (inQuote) continue;
    if (ch === '[') sq += 1;
    else if (ch === ']') sq -= 1;
    else if (ch === '(') paren += 1;
    else if (ch === ')') paren -= 1;
    else if (ch === '{') brace += 1;
    else if (ch === '}') brace -= 1;
  }
  if (inQuote || sq !== 0 || paren !== 0 || brace !== 0) return false;

  let subgraphDepth = 0;
  for (const line of lines.slice(1)) {
    if (/^subgraph\b/iu.test(line)) subgraphDepth += 1;
    else if (/^end\b/iu.test(line) && subgraphDepth > 0) subgraphDepth -= 1;
  }
  if (subgraphDepth !== 0) return false;

  // Reject dangling arrow operators at end of last streaming line (e.g. `A -->`)
  const lastLine = lines.at(-1) ?? '';
  if (/(?:-->|---|-\.-|==>|->>|-->>)\s*$/u.test(lastLine)) return false;

  return true;
}

interface FlowNode {
  id: string;
  label: string;
  x: number;
  y: number;
  w: number;
  h: number;
  level: number;
}

interface FlowEdge {
  from: string;
  to: string;
  label: string;
}

function parseNodeToken(rawToken: string): { id: string; label: string } | null {
  const token = rawToken.trim();
  if (!token) return null;
  const match = /^([A-Za-z0-9_.-]+)(?:\s*(?:\[([^\]]+)\]|"([^"]+)"|\(([^)]+)\)|\{([^}]+)\}))?$/u.exec(token);
  if (!match || !match[1]) return null;
  const id = match[1];
  const rawLabel = (match[2] ?? match[3] ?? match[4] ?? match[5] ?? id).replace(/^"+|"+$/gu, '').trim();
  return { id, label: rawLabel || id };
}

/**
 * Deterministically lays out common Mermaid `graph`/`flowchart` (`TD`/`TB`/`LR`/`RL`) and
 * `sequenceDiagram` definitions into clean, unclipped, CSS-variable themed `<svg>` markup.
 */
export function renderLightweightMermaidSvg(code: string): MermaidDiagramLayoutResult {
  const lines = code
    .trim()
    .split(/\r?\n/u)
    .map((l) => l.trim())
    .filter((l) => l.length > 0 && !l.startsWith('%%'));

  const header = lines[0] ?? '';
  if (!header) {
    return {
      ok: false,
      kind: 'raw',
      direction: 'TD',
      svg: '',
      intrinsicWidth: 320,
      intrinsicHeight: 120,
      nodeCount: 0,
      edgeCount: 0,
      error: 'Empty Mermaid diagram definition',
    };
  }

  if (/^sequenceDiagram\b/u.test(header)) {
    const participants: string[] = [];
    const messages: Array<{ from: string; to: string; text: string }> = [];
    const ensureActor = (name: string): void => {
      const clean = name.trim();
      if (clean && !participants.includes(clean)) participants.push(clean);
    };

    for (const line of lines.slice(1)) {
      const partMatch = /^(?:participant|actor)\s+([A-Za-z0-9_.-]+)(?:\s+as\s+(.+))?$/u.exec(line);
      if (partMatch?.[1]) {
        ensureActor(partMatch[1]);
        continue;
      }
      const msgMatch = /^([A-Za-z0-9_.-]+)\s*-+>>?\+?-?\s*([A-Za-z0-9_.-]+)\s*:\s*(.+)$/u.exec(line);
      if (msgMatch?.[1] && msgMatch[2] && msgMatch[3]) {
        ensureActor(msgMatch[1]);
        ensureActor(msgMatch[2]);
        messages.push({ from: msgMatch[1], to: msgMatch[2], text: msgMatch[3].trim() });
      }
    }

    const colSpacing = 170;
    const rowSpacing = 48;
    const pad = 32;
    const width = Math.max(360, pad * 2 + Math.max(1, participants.length) * colSpacing);
    const height = Math.max(180, 96 + messages.length * rowSpacing + pad);
    const actorX = new Map(participants.map((p, idx) => [p, pad + idx * colSpacing + 65]));

    const svgParts: string[] = [
      `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${width} ${height}" width="${width}" height="${height}" data-mermaid-kind="sequence">`,
      '<defs><marker id="svadmin-mm-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="currentColor"/></marker></defs>',
    ];

    for (const actor of participants) {
      const cx = actorX.get(actor) ?? 80;
      svgParts.push(
        `<rect x="${cx - 52}" y="20" width="104" height="34" rx="6" fill="var(--card, Canvas)" stroke="var(--primary, Highlight)" stroke-width="1.5"/>`,
        `<text x="${cx}" y="41" text-anchor="middle" font-size="12" font-family="system-ui, sans-serif" fill="var(--foreground, CanvasText)">${escapeXml(actor)}</text>`,
        `<line x1="${cx}" y1="54" x2="${cx}" y2="${height - 20}" stroke="var(--border, color-mix(in oklab, CanvasText 24%, Canvas))" stroke-dasharray="4 3"/>`,
      );
    }

    messages.forEach((msg, idx) => {
      const x1 = actorX.get(msg.from) ?? 80;
      const x2 = actorX.get(msg.to) ?? 220;
      const y = 88 + idx * rowSpacing;
      const midX = (x1 + x2) / 2;
      svgParts.push(
        `<line x1="${x1}" y1="${y}" x2="${x2}" y2="${y}" stroke="var(--foreground, CanvasText)" stroke-width="1.5" marker-end="url(#svadmin-mm-arrow)"/>`,
        `<text x="${midX}" y="${y - 6}" text-anchor="middle" font-size="11" font-family="system-ui, sans-serif" fill="var(--muted-foreground, color-mix(in oklab, CanvasText 68%, Canvas))">${escapeXml(msg.text)}</text>`,
      );
    });

    svgParts.push('</svg>');
    return {
      ok: true,
      kind: 'sequence',
      direction: 'TD',
      svg: svgParts.join(''),
      intrinsicWidth: width,
      intrinsicHeight: height,
      nodeCount: participants.length,
      edgeCount: messages.length,
    };
  }

  const flowHeader = /^(?:graph|flowchart)(?:\s+(TD|TB|LR|RL|BT))?\b/u.exec(header);
  const rawDir = flowHeader?.[1] ?? 'TD';
  const direction: 'TD' | 'LR' = rawDir === 'LR' || rawDir === 'RL' ? 'LR' : 'TD';

  const nodes = new Map<string, FlowNode>();
  const edges: FlowEdge[] = [];

  const upsertNode = (token: { id: string; label: string }): void => {
    const existing = nodes.get(token.id);
    const label = existing && existing.label !== existing.id && token.label === token.id ? existing.label : token.label;
    const w = Math.max(108, Math.min(240, label.length * 8 + 32));
    nodes.set(token.id, {
      id: token.id,
      label,
      x: 0,
      y: 0,
      w,
      h: 40,
      level: existing?.level ?? 0,
    });
  };

  for (const line of lines.slice(1)) {
    if (/^(?:subgraph|end|style|classDef|class|click)\b/iu.test(line)) continue;
    const edgeMatch = /^(.+?)\s*(?:-->|---|-\.->|==>)(?:\|([^|]+)\|)?\s*(.+)$/u.exec(line);
    if (edgeMatch?.[1] && edgeMatch[3]) {
      const left = parseNodeToken(edgeMatch[1]);
      const right = parseNodeToken(edgeMatch[3]);
      if (left && right) {
        upsertNode(left);
        upsertNode(right);
        edges.push({ from: left.id, to: right.id, label: (edgeMatch[2] ?? '').trim() });
        continue;
      }
    }
    const solo = parseNodeToken(line.replace(/;$/u, ''));
    if (solo) upsertNode(solo);
  }

  if (nodes.size === 0) {
    return {
      ok: false,
      kind: 'raw',
      direction,
      svg: '',
      intrinsicWidth: 320,
      intrinsicHeight: 120,
      nodeCount: 0,
      edgeCount: 0,
      error: 'No renderable diagram nodes detected',
    };
  }

  // Assign topological rank levels
  for (let pass = 0; pass < nodes.size; pass += 1) {
    for (const edge of edges) {
      const src = nodes.get(edge.from);
      const dst = nodes.get(edge.to);
      if (src && dst && dst.id !== src.id && dst.level <= src.level) {
        dst.level = Math.min(nodes.size, src.level + 1);
      }
    }
  }

  const byLevel = new Map<number, FlowNode[]>();
  for (const node of nodes.values()) {
    const group = byLevel.get(node.level) ?? [];
    group.push(node);
    byLevel.set(node.level, group);
  }

  const pad = 32;
  const levelGap = direction === 'LR' ? 190 : 88;
  const siblingGap = direction === 'LR' ? 72 : 168;
  let maxX = 320;
  let maxY = 160;

  const sortedLevels = [...byLevel.keys()].sort((a, b) => a - b);
  sortedLevels.forEach((lvl, lvlIdx) => {
    const group = byLevel.get(lvl) ?? [];
    group.forEach((node, sIdx) => {
      if (direction === 'LR') {
        node.x = pad + lvlIdx * levelGap;
        node.y = pad + sIdx * siblingGap;
      } else {
        node.x = pad + sIdx * siblingGap;
        node.y = pad + lvlIdx * levelGap;
      }
      maxX = Math.max(maxX, node.x + node.w + pad);
      maxY = Math.max(maxY, node.y + node.h + pad);
    });
  });

  const svgParts: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${maxX} ${maxY}" width="${maxX}" height="${maxY}" data-mermaid-kind="flowchart" data-mermaid-dir="${direction}">`,
    '<defs><marker id="svadmin-mm-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 1 L 10 5 L 0 9 z" fill="var(--muted-foreground, color-mix(in oklab, CanvasText 62%, Canvas))"/></marker></defs>',
  ];

  for (const edge of edges) {
    const src = nodes.get(edge.from);
    const dst = nodes.get(edge.to);
    if (!src || !dst) continue;
    const x1 = direction === 'LR' ? src.x + src.w : src.x + src.w / 2;
    const y1 = direction === 'LR' ? src.y + src.h / 2 : src.y + src.h;
    const x2 = direction === 'LR' ? dst.x : dst.x + dst.w / 2;
    const y2 = direction === 'LR' ? dst.y + dst.h / 2 : dst.y;
    svgParts.push(
      `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="var(--muted-foreground, color-mix(in oklab, CanvasText 62%, Canvas))" stroke-width="1.5" marker-end="url(#svadmin-mm-arrow)"/>`,
    );
    if (edge.label) {
      svgParts.push(
        `<text x="${(x1 + x2) / 2}" y="${(y1 + y2) / 2 - 4}" text-anchor="middle" font-size="11" font-family="system-ui, sans-serif" fill="var(--muted-foreground, color-mix(in oklab, CanvasText 68%, Canvas))">${escapeXml(edge.label)}</text>`,
      );
    }
  }

  for (const node of nodes.values()) {
    svgParts.push(
      `<g data-mermaid-node="${escapeXml(node.id)}">`,
      `<rect x="${node.x}" y="${node.y}" width="${node.w}" height="${node.h}" rx="8" fill="var(--card, Canvas)" stroke="var(--primary, Highlight)" stroke-width="1.5"/>`,
      `<text x="${node.x + node.w / 2}" y="${node.y + 24}" text-anchor="middle" font-size="12" font-weight="500" font-family="system-ui, sans-serif" fill="var(--foreground, CanvasText)">${escapeXml(node.label)}</text>`,
      '</g>',
    );
  }

  svgParts.push('</svg>');
  return {
    ok: true,
    kind: 'flowchart',
    direction,
    svg: svgParts.join(''),
    intrinsicWidth: maxX,
    intrinsicHeight: maxY,
    nodeCount: nodes.size,
    edgeCount: edges.length,
  };
}

/**
 * Ensures exported SVG carries its full intrinsic `viewBox`, `width`, and `height` attributes
 * stripped of any interactive viewport zoom/pan CSS transforms so exported diagrams are never clipped.
 */
export function exportUnclippedMermaidSvg(layout: Pick<MermaidDiagramLayoutResult, 'svg' | 'intrinsicWidth' | 'intrinsicHeight'>): {
  readonly svg: string;
  readonly width: number;
  readonly height: number;
} {
  const cleaned = layout.svg.replace(/\sstyle="[^"]*transform:[^"]*"/giu, '');
  return {
    svg: cleaned,
    width: layout.intrinsicWidth,
    height: layout.intrinsicHeight,
  };
}
