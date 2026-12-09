import { configureDprCanvas, resolveCanvasColor } from './chart-decimation.js';

export interface CanvasRectSpec {
  x: number;
  y: number;
  width: number;
  height: number;
  color: string;
  alpha?: number | undefined;
}

export interface CanvasCandleSpec {
  cx: number;
  yHigh: number;
  yLow: number;
  topBody: number;
  botBody: number;
  width: number;
  color: string;
  alpha?: number | undefined;
}

/** 在已配置 DPR 的 Canvas 上批量绘制矩形集合。 */
export function drawCanvasRects(
  ctx: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  rects: readonly CanvasRectSpec[],
): void {
  const cache = new Map<string, string>();
  const getColor = (raw: string) => {
    const cached = cache.get(raw);
    if (cached) return cached;
    const resolved = resolveCanvasColor(raw, canvas);
    cache.set(raw, resolved);
    return resolved;
  };
  ctx.save();
  for (const r of rects) {
    ctx.globalAlpha = r.alpha ?? 0.88;
    ctx.fillStyle = getColor(r.color);
    ctx.fillRect(r.x, r.y, Math.max(1, r.width), Math.max(1, r.height));
  }
  ctx.restore();
}

/** 在已配置 DPR 的 Canvas 上批量绘制 K 线影线与实体柱。 */
export function drawCanvasCandles(
  ctx: CanvasRenderingContext2D,
  canvas: HTMLCanvasElement,
  candles: readonly CanvasCandleSpec[],
): void {
  const cache = new Map<string, string>();
  const getColor = (raw: string) => {
    const cached = cache.get(raw);
    if (cached) return cached;
    const resolved = resolveCanvasColor(raw, canvas);
    cache.set(raw, resolved);
    return resolved;
  };
  ctx.save();
  ctx.lineWidth = 1.25;
  for (const c of candles) {
    const color = getColor(c.color);
    ctx.globalAlpha = c.alpha ?? 0.9;
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(c.cx, c.yHigh);
    ctx.lineTo(c.cx, c.yLow);
    ctx.stroke();
    ctx.fillRect(
      c.cx - c.width / 2,
      c.topBody,
      Math.max(1, c.width),
      Math.max(2, c.botBody - c.topBody),
    );
  }
  ctx.restore();
}

export { configureDprCanvas };

export function buildBarCanvasRects(opts: {
  count: number;
  orientation: 'vertical' | 'horizontal';
  isStacked: boolean;
  seriesList: ReadonlyArray<{ data: readonly number[]; resolvedColor: string }>;
  hRowHeight: number;
  seriesCount: number;
  singleBarW: number;
  groupWidth: number;
  slotW: number;
  xZero: number;
  yZero: number;
  slotStartX: (i: number) => number;
  valueToHorizX: (v: number) => number;
  valueToY: (v: number) => number;
  stackedBounds: (i: number, sIdx: number) => { start: number; end: number };
  barColor: (sIdx: number, i: number) => string;
}): CanvasRectSpec[] {
  const rects: CanvasRectSpec[] = [];
  for (let i = 0; i < opts.count; i += 1) {
    if (opts.orientation === 'horizontal') {
      const rowY = 12 + i * (opts.seriesCount * opts.hRowHeight + 12);
      for (let sIdx = 0; sIdx < opts.seriesList.length; sIdx += 1) {
        const s = opts.seriesList[sIdx];
        if (!s) continue;
        const color = opts.barColor(sIdx, i);
        if (opts.isStacked) {
          const b = opts.stackedBounds(i, sIdx);
          const x1 = opts.valueToHorizX(b.start);
          const x2 = opts.valueToHorizX(b.end);
          rects.push({ x: Math.min(x1, x2), y: rowY + 4, width: Math.abs(x2 - x1), height: opts.hRowHeight - 8, color });
        } else {
          const xEnd = opts.valueToHorizX(s.data[i] ?? 0);
          rects.push({ x: Math.min(opts.xZero, xEnd), y: rowY + sIdx * opts.hRowHeight + 4, width: Math.abs(xEnd - opts.xZero), height: opts.hRowHeight - 8, color });
        }
      }
    } else {
      const groupX = opts.slotStartX(i) + (opts.slotW - opts.groupWidth) / 2;
      for (let sIdx = 0; sIdx < opts.seriesList.length; sIdx += 1) {
        const s = opts.seriesList[sIdx];
        if (!s) continue;
        const color = opts.barColor(sIdx, i);
        if (opts.isStacked) {
          const b = opts.stackedBounds(i, sIdx);
          const y1 = opts.valueToY(b.start);
          const y2 = opts.valueToY(b.end);
          rects.push({ x: groupX, y: Math.min(y1, y2), width: opts.singleBarW, height: Math.abs(y2 - y1), color });
        } else {
          const yVal = opts.valueToY(s.data[i] ?? 0);
          rects.push({ x: groupX + sIdx * (opts.singleBarW + 3), y: Math.min(opts.yZero, yVal), width: opts.singleBarW, height: Math.abs(yVal - opts.yZero), color });
        }
      }
    }
  }
  return rects;
}
