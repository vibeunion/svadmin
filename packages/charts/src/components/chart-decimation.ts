export interface DecimatablePoint {
  x: number;
  y: number;
  index: number;
}

export const CANVAS_FAST_PATH_THRESHOLD = 2000;

export function shouldUseCanvasFastPath(pointCount: number, threshold = CANVAS_FAST_PATH_THRESHOLD): boolean {
  return pointCount > threshold;
}

/** 获取当前设备像素比（SSR 环境下安全回退为 1）。 */
export function getDevicePixelRatio(): number {
  if (typeof window === 'undefined') return 1;
  const raw = window.devicePixelRatio;
  if (!Number.isFinite(raw) || raw <= 0) return 1;
  return Math.max(1, Math.min(3, raw));
}

/** 为高分屏配置 Canvas 物理像素缓冲与逻辑坐标系缩放，并清空画布。 */
export function configureDprCanvas(
  canvas: HTMLCanvasElement,
  logicalWidth: number,
  logicalHeight: number,
  dpr = getDevicePixelRatio(),
): CanvasRenderingContext2D | null {
  const ctx = canvas.getContext?.('2d');
  if (!ctx) return null;
  const safeDpr = Number.isFinite(dpr) && dpr > 0 ? dpr : 1;
  const targetW = Math.max(1, Math.round(logicalWidth * safeDpr));
  const targetH = Math.max(1, Math.round(logicalHeight * safeDpr));
  if (canvas.width !== targetW) canvas.width = targetW;
  if (canvas.height !== targetH) canvas.height = targetH;
  if (typeof ctx.setTransform === 'function') {
    ctx.setTransform(safeDpr, 0, 0, safeDpr, 0, 0);
  }
  if (typeof ctx.clearRect === 'function') {
    ctx.clearRect(0, 0, logicalWidth, logicalHeight);
  }
  return ctx;
}

const DEFAULT_TOKEN_FALLBACKS: Record<string, string> = {
  '--primary': 'rgb(22, 93, 255)',
  '--chart-1': 'rgb(22, 93, 255)',
  '--chart-2': 'rgb(20, 201, 201)',
  '--chart-3': 'rgb(0, 180, 42)',
  '--chart-4': 'rgb(255, 125, 0)',
  '--chart-5': 'rgb(114, 46, 209)',
  '--chart-6': 'rgb(52, 145, 250)',
  '--chart-7': 'rgb(245, 63, 63)',
  '--chart-8': 'rgb(247, 186, 30)',
  '--chart-9': 'rgb(159, 219, 29)',
  '--chart-10': 'rgb(217, 26, 217)',
  '--info': 'rgb(14, 165, 233)',
  '--success': 'rgb(34, 197, 94)',
  '--warning': 'rgb(245, 158, 11)',
  '--destructive': 'rgb(239, 68, 68)',
  '--foreground': 'rgb(15, 23, 42)',
  '--muted-foreground': 'rgb(100, 116, 139)',
  '--border': 'rgb(226, 232, 240)',
  '--background': 'rgb(255, 255, 255)',
  '--card': 'rgb(255, 255, 255)',
};

function parseCssVarExpression(expr: string): { name: string; fallback?: string } | null {
  const trimmed = expr.trim();
  if (!trimmed.startsWith('var(') || !trimmed.endsWith(')')) return null;
  const inner = trimmed.slice(4, -1).trim();
  let depth = 0;
  let commaIndex = -1;
  for (let i = 0; i < inner.length; i += 1) {
    const ch = inner[i];
    if (ch === '(') depth += 1;
    else if (ch === ')') depth = Math.max(0, depth - 1);
    else if (ch === ',' && depth === 0) {
      commaIndex = i;
      break;
    }
  }
  if (commaIndex === -1) {
    return inner.startsWith('--') ? { name: inner } : null;
  }
  const name = inner.slice(0, commaIndex).trim();
  const fallback = inner.slice(commaIndex + 1).trim();
  if (!name.startsWith('--')) return null;
  return fallback ? { name, fallback } : { name };
}

/**
 * 将 CSS 变量表达式（`var(--...)`）解析为 Canvas 2D 可识别的真实计算色值，具备 SSR 安全回退。
 */
export function resolveCanvasColor(
  color: string,
  element?: Element | null,
  fallback = 'rgb(59, 130, 246)',
  depth = 0,
): string {
  const trimmed = color.trim();
  if (!trimmed) return fallback;
  if (!trimmed.includes('var(')) {
    if (trimmed === 'currentColor') {
      if (typeof document !== 'undefined' && typeof getComputedStyle === 'function') {
        const target = element ?? document.documentElement;
        const computed = target ? getComputedStyle(target).color.trim() : '';
        if (computed) return computed;
      }
      return DEFAULT_TOKEN_FALLBACKS['--foreground'] ?? fallback;
    }
    return trimmed;
  }
  if (depth >= 5) return fallback;

  const parsed = parseCssVarExpression(trimmed);
  if (parsed) {
    if (typeof document !== 'undefined' && typeof getComputedStyle === 'function') {
      const candidates: Array<Element | null | undefined> = [element, document.documentElement];
      for (const candidate of candidates) {
        if (!candidate) continue;
        try {
          const val = getComputedStyle(candidate).getPropertyValue(parsed.name).trim();
          if (val) {
            return resolveCanvasColor(val, candidate, fallback, depth + 1);
          }
        } catch {
          // 忽略无样式上下文的计算异常并继续回退
        }
      }
    }
    if (parsed.fallback) {
      return resolveCanvasColor(parsed.fallback, element, fallback, depth + 1);
    }
    return DEFAULT_TOKEN_FALLBACKS[parsed.name] ?? fallback;
  }

  // 替换内嵌在颜色函数（如 color-mix / hsl / rgb）中的 var(--token)（支持嵌套括号）
  let out = '';
  let idx = 0;
  while (idx < trimmed.length) {
    const start = trimmed.indexOf('var(', idx);
    if (start === -1) {
      out += trimmed.slice(idx);
      break;
    }
    out += trimmed.slice(idx, start);
    let parenDepth = 1;
    let cursor = start + 4;
    while (cursor < trimmed.length && parenDepth > 0) {
      const ch = trimmed[cursor];
      if (ch === '(') parenDepth += 1;
      else if (ch === ')') parenDepth -= 1;
      cursor += 1;
    }
    if (parenDepth !== 0) {
      return fallback;
    }
    const expr = trimmed.slice(start, cursor);
    out += resolveCanvasColor(expr, element, fallback, depth + 1);
    idx = cursor;
  }
  return out.includes('var(') ? fallback : out;
}

/**
 * Largest-Triangle-Three-Buckets (LTTB) downsampling preserving visual extrema.
 */
export function lttbDecimate<T>(
  items: readonly T[],
  threshold: number,
  getY: (item: T, index: number) => number,
): T[] {
  const len = items.length;
  if (threshold <= 2 || threshold >= len) {
    return [...items];
  }

  const sampled: T[] = [];
  const first = items[0];
  const last = items[len - 1];
  if (first === undefined || last === undefined) return [];

  sampled.push(first);
  const every = (len - 2) / (threshold - 2);
  let a = 0;

  for (let i = 0; i < threshold - 2; i += 1) {
    const avgRangeStart = Math.floor((i + 1) * every) + 1;
    const avgRangeEnd = Math.min(len, Math.floor((i + 2) * every) + 1);
    const avgLen = Math.max(1, avgRangeEnd - avgRangeStart);
    let avgX = 0;
    let avgY = 0;
    for (let j = avgRangeStart; j < avgRangeEnd; j += 1) {
      avgX += j;
      const item = items[j];
      avgY += item === undefined ? 0 : getY(item, j);
    }
    avgX /= avgLen;
    avgY /= avgLen;

    const rangeOffs = Math.floor(i * every) + 1;
    const rangeTo = Math.min(len - 1, Math.floor((i + 1) * every) + 1);
    const pointItem = items[a];
    const pointAx = a;
    const pointAy = pointItem === undefined ? 0 : getY(pointItem, a);

    let maxArea = -1;
    let nextA = rangeOffs;
    for (let j = rangeOffs; j < rangeTo; j += 1) {
      const candidate = items[j];
      const cy = candidate === undefined ? 0 : getY(candidate, j);
      const area = Math.abs((pointAx - avgX) * (cy - pointAy) - (pointAx - j) * (avgY - pointAy)) * 0.5;
      if (area > maxArea) {
        maxArea = area;
        nextA = j;
      }
    }

    const chosen = items[nextA];
    if (chosen !== undefined) sampled.push(chosen);
    a = nextA;
  }

  sampled.push(last);
  return sampled;
}

/**
 * 多系列 LTTB 联合降采样：各系列独立保留自身极值特征，同时返回合并后的共享索引。
 */
export function lttbDecimateMultiSeries(
  indices: readonly number[],
  seriesDataList: readonly (readonly number[])[],
  threshold: number,
): { sharedIndices: number[]; perSeriesIndices: number[][] } {
  if (indices.length === 0) {
    return { sharedIndices: [], perSeriesIndices: seriesDataList.map(() => []) };
  }
  if (threshold <= 2 || threshold >= indices.length || seriesDataList.length === 0) {
    const full = [...indices];
    return {
      sharedIndices: full,
      perSeriesIndices: seriesDataList.map(() => full),
    };
  }

  const perSeriesIndices = seriesDataList.map((seriesValues) =>
    lttbDecimate(indices, threshold, (idx) => seriesValues[idx] ?? 0),
  );
  const merged = new Set<number>();
  for (const list of perSeriesIndices) {
    for (const idx of list) merged.add(idx);
  }
  const sortedMerged = [...merged].sort((a, b) => a - b);
  const sharedIndices = sortedMerged.length > threshold
    ? lttbDecimate(sortedMerged, threshold, (idx) => {
        let maxAbs = 0;
        for (const s of seriesDataList) {
          const val = Math.abs(s[idx] ?? 0);
          if (val > maxAbs) maxAbs = val;
        }
        return maxAbs;
      })
    : sortedMerged;

  return { sharedIndices, perSeriesIndices };
}

/**
 * High-density `<canvas>` polyline renderer for large >2k point datasets.
 */
export function renderCanvasPolyline(
  canvas: HTMLCanvasElement,
  points: readonly { x: number; y: number }[],
  strokeColor: string,
  fillColor?: string,
  baselineY?: number,
  dpr?: number,
): void {
  const ctx = canvas.getContext?.('2d');
  if (!ctx || points.length === 0) return;
  const first = points[0];
  if (!first) return;

  const resolvedStroke = resolveCanvasColor(strokeColor, canvas);
  const resolvedFill = fillColor ? resolveCanvasColor(fillColor, canvas, resolvedStroke) : undefined;

  ctx.save();
  if (dpr !== undefined && dpr > 0 && typeof ctx.setTransform === 'function') {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  ctx.beginPath();
  ctx.moveTo(first.x, first.y);
  let minY = first.y;
  let maxY = first.y;
  for (let i = 1; i < points.length; i += 1) {
    const pt = points[i];
    if (pt) {
      ctx.lineTo(pt.x, pt.y);
      if (pt.y < minY) minY = pt.y;
      if (pt.y > maxY) maxY = pt.y;
    }
  }
  ctx.strokeStyle = resolvedStroke;
  ctx.lineWidth = 1.75;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.stroke();

  if (resolvedFill && baselineY !== undefined) {
    const last = points[points.length - 1] ?? first;
    ctx.lineTo(last.x, baselineY);
    ctx.lineTo(first.x, baselineY);
    ctx.closePath();
    const spanTop = Math.min(minY, baselineY);
    const spanBot = Math.max(maxY, baselineY);
    if (typeof ctx.createLinearGradient === 'function' && Number.isFinite(spanTop) && Number.isFinite(spanBot) && spanBot > spanTop) {
      const gradient = ctx.createLinearGradient(0, spanTop, 0, spanBot);
      gradient.addColorStop(0, resolvedFill);
      gradient.addColorStop(1, resolvedFill);
      ctx.globalAlpha = 0.14;
      ctx.fillStyle = gradient;
    } else {
      ctx.globalAlpha = 0.14;
      ctx.fillStyle = resolvedFill;
    }
    ctx.fill();
  }
  ctx.restore();
}
