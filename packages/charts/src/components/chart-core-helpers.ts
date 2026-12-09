import type { ChartConfig } from './chart-config.js';
import { resolveChartSeriesColor, resolveChartSeriesLabel } from './chart-config.js';

export type ChartDir = 'ltr' | 'rtl' | 'auto';

/**
 * 解析当前图表容器的有效 RTL 状态（显式 `dir` > 最近祖先 `[dir]` > `document.documentElement.dir`）。
 */
export function resolveChartRtl(
  el?: Element | null,
  explicitDir?: ChartDir | undefined,
): boolean {
  if (explicitDir === 'rtl') return true;
  if (explicitDir === 'ltr') return false;
  if (el && typeof el.closest === 'function') {
    const scoped = el.closest('[dir]');
    const attr = scoped?.getAttribute('dir')?.toLowerCase();
    if (attr === 'rtl') return true;
    if (attr === 'ltr') return false;
  }
  if (typeof document !== 'undefined') {
    const docDir = document.documentElement?.getAttribute('dir')?.toLowerCase();
    if (docDir === 'rtl') return true;
    if (docDir === 'ltr') return false;
  }
  if (el && typeof getComputedStyle === 'function') {
    try {
      return getComputedStyle(el).direction === 'rtl';
    } catch {
      return false;
    }
  }
  return false;
}

/**
 * 监听容器祖先及文档 `dir` 属性变化，确保 RTL 切换即时同步。
 */
export function observeChartRtl(
  el: Element,
  getExplicitDir: () => ChartDir | undefined,
  onChange: (rtl: boolean) => void,
): () => void {
  const sync = () => {
    onChange(resolveChartRtl(el, getExplicitDir()));
  };
  sync();
  if (typeof MutationObserver === 'undefined') return () => {};
  const observer = new MutationObserver(sync);
  observer.observe(el, { attributes: true, attributeFilter: ['dir'] });
  const scoped = el.closest?.('[dir]');
  if (scoped && scoped !== el) {
    observer.observe(scoped, { attributes: true, attributeFilter: ['dir'] });
  }
  if (typeof document !== 'undefined' && document.documentElement) {
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['dir'] });
  }
  return () => observer.disconnect();
}

/** 将区间 `[start, end]` 规范化并裁剪到 `[0, totalCount - 1]`。 */
export function clampBrushRange(
  range: readonly [number, number],
  totalCount: number,
): [number, number] {
  if (totalCount <= 0) return [0, 0];
  const maxIdx = totalCount - 1;
  const a = Number.isFinite(range[0]) ? Math.trunc(range[0]) : 0;
  const b = Number.isFinite(range[1]) ? Math.trunc(range[1]) : maxIdx;
  const lo = Math.max(0, Math.min(maxIdx, Math.min(a, b)));
  const hi = Math.max(lo, Math.min(maxIdx, Math.max(a, b)));
  return [lo, hi];
}

/** 生成用于刷选范围去重比对的稳定键，避免响应式 `$effect` 循环。 */
export function formatBrushRangeKey(range: readonly [number, number] | null | undefined): string {
  if (range === undefined) return 'undef';
  if (range === null) return 'null';
  return `${range[0]}:${range[1]}`;
}

/** 根据 ChartConfig 与显式颜色解析系列颜色与展示名称。 */
export function resolveSeriesMeta(
  config: ChartConfig | undefined,
  key: string,
  index: number,
  explicitColor?: string | undefined,
): { color: string; label: string } {
  const color = explicitColor ?? resolveChartSeriesColor(config, key, index);
  const label = resolveChartSeriesLabel(config, key, key);
  return { color, label };
}

/** 将 SVG 坐标在 LTR / RTL 模式下映射为有效水平位置。 */
export function mapCartesianX(
  ratio: number,
  plotLeft: number,
  plotWidth: number,
  rtl: boolean,
): number {
  const clamped = Math.max(0, Math.min(1, ratio));
  return rtl ? plotLeft + (1 - clamped) * plotWidth : plotLeft + clamped * plotWidth;
}

/** 将数组中的非有限数字安全归一化为 0。 */
export function sanitizeFiniteSeries(values: readonly number[]): number[] {
  return values.map((v) => (Number.isFinite(v) ? v : 0));
}

/** 根据滚轮增量计算缩放后的索引区间（用于时间轴/序列滚轮缩放）。 */
export function computeWheelZoomRange(
  currentRange: readonly [number, number],
  totalCount: number,
  deltaY: number,
): [number, number] | null {
  if (totalCount <= 2 || !Number.isFinite(deltaY) || deltaY === 0) return null;
  const [lo, hi] = clampBrushRange(currentRange, totalCount);
  const span = Math.max(2, hi - lo + 1);
  const factor = deltaY < 0 ? 0.8 : 1.25;
  const nextSpan = Math.max(2, Math.min(totalCount, Math.round(span * factor)));
  if (nextSpan === span && !(deltaY < 0 && span > 2) && !(deltaY > 0 && span < totalCount)) {
    return null;
  }
  const adjustedSpan = nextSpan === span ? (deltaY < 0 ? Math.max(2, span - 1) : Math.min(totalCount, span + 1)) : nextSpan;
  const center = (lo + hi) / 2;
  const nextLo = Math.max(0, Math.min(totalCount - adjustedSpan, Math.round(center - adjustedSpan / 2)));
  const nextHi = Math.min(totalCount - 1, nextLo + adjustedSpan - 1);
  return [nextLo, nextHi];
}
