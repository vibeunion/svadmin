export const CHART_PALETTE = [
  'var(--chart-1)',
  'var(--chart-2)',
  'var(--chart-3)',
  'var(--chart-4)',
  'var(--chart-5)',
  'var(--primary)',
  'var(--info)',
  'var(--success)',
] as const;

export interface ChartPointXY {
  x: number;
  y: number;
}

export interface MarkLineSpec {
  value: number;
  label?: string | undefined;
  color?: string | undefined;
}

/** 根据容器宽度做防抖同步（在无 ResizeObserver 环境下回退 defaultWidth）。 */
export function observeChartWidth(
  node: HTMLElement,
  onResize: (width: number) => void,
): () => void {
  const measure = () => {
    const rect = node.getBoundingClientRect();
    if (rect.width > 0) onResize(Math.round(rect.width));
  };
  measure();
  if (typeof ResizeObserver === 'undefined') return () => {};
  const observer = new ResizeObserver(measure);
  observer.observe(node);
  return () => observer.disconnect();
}

/** 生成平缓三阶贝塞尔曲线路径（Catmull-Rom 切线近似）。 */
export function smoothLinePath(points: readonly ChartPointXY[]): string {
  const first = points[0];
  if (!first) return '';
  if (points.length === 1) return `M ${first.x} ${first.y}`;
  const second = points[1];
  if (points.length === 2 && second) return `M ${first.x} ${first.y} L ${second.x} ${second.y}`;

  const parts: string[] = [`M ${first.x} ${first.y}`];
  for (let i = 0; i < points.length - 1; i += 1) {
    const p0 = points[Math.max(0, i - 1)] ?? first;
    const p1 = points[i] ?? first;
    const p2 = points[i + 1] ?? p1;
    const p3 = points[Math.min(points.length - 1, i + 2)] ?? p2;
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    parts.push(`C ${cp1x.toFixed(2)} ${cp1y.toFixed(2)}, ${cp2x.toFixed(2)} ${cp2y.toFixed(2)}, ${p2.x.toFixed(2)} ${p2.y.toFixed(2)}`);
  }
  return parts.join(' ');
}

/** 为数值轴生成整洁刻度数组。 */
export function niceAxisTicks(min: number, max: number, count = 5): number[] {
  const safeCount = Math.max(2, count);
  const span = max - min || 1;
  return Array.from({ length: safeCount }, (_, i) => Number((min + (span * i) / (safeCount - 1)).toFixed(2)));
}
