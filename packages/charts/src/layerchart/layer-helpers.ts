import { scaleBand, scaleLinear, scaleTime } from 'd3-scale';
import {
  CANVAS_FAST_PATH_THRESHOLD,
  lttbDecimateMultiSeries,
  shouldUseCanvasFastPath,
} from '../components/chart-decimation.js';
import type { LayerCartesianDatum } from './LayerAreaChart.svelte';

export type LayerXAxisType = 'category' | 'time' | 'value';
export type LayerRenderer = 'svg' | 'canvas';

/** 根据 `xAxisType` 解析 LayerChart 的 X 轴比例尺。 */
export function createLayerXScale(xAxisType: LayerXAxisType = 'category', bandPadding = 0.1) {
  if (xAxisType === 'time') return scaleTime();
  if (xAxisType === 'value') return scaleLinear();
  return scaleBand().padding(bandPadding);
}

/** 根据 `xAxisType` 构造安全的 X 轴取值器（支持 Date / 时间字符串 / 数值 / 分类标签）。 */
export function createLayerXAccessor(xKey: string, xAxisType: LayerXAxisType = 'category') {
  if (xAxisType === 'time') {
    return (d: LayerCartesianDatum): Date => {
      const raw: unknown = d[xKey];
      if (raw instanceof Date) return raw;
      const ms = Date.parse(String(raw ?? ''));
      return Number.isFinite(ms) ? new Date(ms) : new Date(0);
    };
  }
  if (xAxisType === 'value') {
    return (d: LayerCartesianDatum): number => {
      const n = Number(d[xKey]);
      return Number.isFinite(n) ? n : 0;
    };
  }
  return xKey;
}

/** 对多系列笛卡尔数据进行 LTTB 降采样，超出阈值时保留关键极值点。 */
export function decimateLayerCartesianData<T extends Record<string, unknown>>(
  data: readonly T[],
  valueKeys: readonly string[],
  threshold = CANVAS_FAST_PATH_THRESHOLD,
): T[] {
  if (data.length <= threshold || threshold <= 2) {
    return [...data];
  }
  const indices = Array.from({ length: data.length }, (_, i) => i);
  const seriesArrays = (valueKeys.length > 0 ? valueKeys : ['value']).map((key) =>
    data.map((row) => {
      const n = Number(row[key]);
      return Number.isFinite(n) ? n : 0;
    }),
  );
  const { sharedIndices } = lttbDecimateMultiSeries(indices, seriesArrays, threshold);
  return sharedIndices
    .map((idx) => data[idx])
    .filter((item): item is T => item !== undefined);
}

/** 解析 LayerChart 渲染后端：显式指定优先，否则超过阈值自动切换为 Canvas 快速路径。 */
export function resolveLayerRenderer(
  renderer: LayerRenderer | undefined,
  pointCount: number,
  threshold = CANVAS_FAST_PATH_THRESHOLD,
): 'svg' | 'canvas' {
  if (renderer === 'svg' || renderer === 'canvas') return renderer;
  return shouldUseCanvasFastPath(pointCount, threshold) ? 'canvas' : 'svg';
}

/** Tailwind CSS v4 arbitrary custom-property bindings replacing bespoke svadmin-layerchart.css rules. */
export const LAYERCHART_THEME_VARS_CLASS =
  '[--color-primary:var(--primary,Highlight)] [--color-chart-1:var(--chart-1,var(--svadmin-chart-1,Highlight))] [--color-chart-2:var(--chart-2,var(--svadmin-chart-2,Highlight))] [--color-chart-3:var(--chart-3,var(--svadmin-chart-3,Highlight))] [--color-chart-4:var(--chart-4,var(--svadmin-chart-4,Highlight))] [--color-chart-5:var(--chart-5,var(--svadmin-chart-5,Highlight))] [--color-chart-6:var(--chart-6,var(--svadmin-chart-6,Highlight))] [--color-chart-7:var(--chart-7,var(--svadmin-chart-7,Highlight))] [--color-chart-8:var(--chart-8,var(--svadmin-chart-8,Highlight))] [--color-chart-9:var(--chart-9,var(--svadmin-chart-9,Highlight))] [--color-chart-10:var(--chart-10,var(--svadmin-chart-10,Highlight))] [--lc-tooltip-fg:var(--popover-foreground,CanvasText)]';
