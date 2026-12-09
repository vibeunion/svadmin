import { scaleBand, scaleLinear, scaleTime } from 'd3-scale';
import type { LayerCartesianDatum } from './LayerAreaChart.svelte';

export type LayerXAxisType = 'category' | 'time' | 'value';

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
