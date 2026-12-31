/**
 * 电子签名画布几何平滑与透明边界自动裁切算法（零 DOM 依赖纯函数）。
 */
export interface SignaturePoint {
  readonly x: number;
  readonly y: number;
  readonly pressure?: number | undefined;
}

export type SignatureStroke = readonly SignaturePoint[];

export interface SignatureTrimBox {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

export interface QuadraticSegment {
  readonly control: SignaturePoint;
  readonly end: SignaturePoint;
}

export function computeQuadraticStrokeSegments(points: SignatureStroke): QuadraticSegment[] {
  if (points.length < 2) return [];
  if (points.length === 2) {
    const first = points[0];
    const second = points[1];
    if (!first || !second) return [];
    return [{ control: first, end: second }];
  }
  const segments: QuadraticSegment[] = [];
  for (let i = 1; i < points.length - 1; i += 1) {
    const current = points[i];
    const next = points[i + 1];
    if (!current || !next) continue;
    segments.push({
      control: current,
      end: {
        x: (current.x + next.x) / 2,
        y: (current.y + next.y) / 2,
        pressure: ((current.pressure ?? 0.5) + (next.pressure ?? 0.5)) / 2,
      },
    });
  }
  const penultimate = points[points.length - 2];
  const last = points[points.length - 1];
  if (penultimate && last) {
    segments.push({ control: penultimate, end: last });
  }
  return segments;
}

export function computeAlphaTrimBox(
  rgba: Uint8ClampedArray,
  width: number,
  height: number,
  padding = 12,
  alphaThreshold = 8,
): SignatureTrimBox | null {
  if (width <= 0 || height <= 0 || rgba.length < width * height * 4) return null;
  let minX = width;
  let minY = height;
  let maxX = -1;
  let maxY = -1;

  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const alpha = rgba[(y * width + x) * 4 + 3] ?? 0;
      if (alpha > alphaThreshold) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }

  if (maxX < minX || maxY < minY) return null;
  const pad = Math.max(0, Math.floor(padding));
  const x0 = Math.max(0, minX - pad);
  const y0 = Math.max(0, minY - pad);
  const x1 = Math.min(width - 1, maxX + pad);
  const y1 = Math.min(height - 1, maxY + pad);

  return {
    x: x0,
    y: y0,
    width: x1 - x0 + 1,
    height: y1 - y0 + 1,
  };
}
