import type { EChartsCoreOption } from 'echarts/core';
import { IS_ECHARTS_6_OR_NEWER, resolveSvadminEChartsTokens } from './svadmin-echarts-theme.js';

function buildExtendedGrid(hasTitle: boolean, showLegend: boolean, hasDataZoom = false) {
  return {
    top: hasTitle ? 44 : 20,
    right: 16,
    bottom: hasDataZoom ? (showLegend ? 68 : 44) : showLegend ? 40 : 16,
    left: 16,
    ...(IS_ECHARTS_6_OR_NEWER
      ? { outerBoundsMode: 'same' as const, outerBoundsContain: 'axisLabel' as const }
      : { containLabel: true }),
  };
}

export interface EChartsCandlestickPresetInput {
  categories: string[];
  /** Each item is [open, close, low, high] (ECharts candlestick tuple order). */
  data: Array<[number, number, number, number]>;
  name?: string | undefined;
  title?: string | undefined;
  yAxisName?: string | undefined;
  dataZoom?: boolean | undefined;
  bullishColor?: string | undefined;
  bearishColor?: string | undefined;
}

/** 构建 K 线图（Candlestick）ECharts 配置，默认包含缩放与涨跌配色。 */
export function createCandlestickOption(input: EChartsCandlestickPresetInput): EChartsCoreOption {
  const hasDataZoom = input.dataZoom ?? true;
  const tokens = resolveSvadminEChartsTokens('auto');
  const bullish = input.bullishColor ?? tokens.success;
  const bearish = input.bearishColor ?? tokens.danger;
  return {
    ...(input.title ? { title: { text: input.title, left: 'left' } } : {}),
    tooltip: { trigger: 'axis', axisPointer: { type: 'cross' } },
    grid: buildExtendedGrid(Boolean(input.title), false, hasDataZoom),
    ...(hasDataZoom
      ? {
          dataZoom: [
            { type: 'inside' },
            { type: 'slider', bottom: 4, height: 18 },
          ],
        }
      : {}),
    xAxis: {
      type: 'category',
      data: input.categories,
      boundaryGap: true,
    },
    yAxis: {
      type: 'value',
      scale: true,
      ...(input.yAxisName ? { name: input.yAxisName } : {}),
    },
    series: [
      {
        name: input.name ?? input.title ?? 'Candlestick',
        type: 'candlestick',
        data: input.data,
        itemStyle: {
          color: bullish,
          color0: bearish,
          borderColor: bullish,
          borderColor0: bearish,
        },
      },
    ],
  };
}

export interface EChartsBoxplotSeriesInput {
  name: string;
  /** Each item is [min, Q1, median, Q3, max]. */
  data: Array<[number, number, number, number, number]>;
  color?: string | undefined;
}

export interface EChartsBoxplotPresetInput {
  categories: string[];
  series: EChartsBoxplotSeriesInput[];
  title?: string | undefined;
  yAxisName?: string | undefined;
  horizontal?: boolean | undefined;
  showLegend?: boolean | undefined;
}

/** 构建箱线图（Boxplot）ECharts 配置，支持多系列与横纵向布局。 */
export function createBoxplotOption(input: EChartsBoxplotPresetInput): EChartsCoreOption {
  const showLegend = input.showLegend ?? input.series.length > 1;
  const horizontal = input.horizontal ?? false;
  const categoryAxis = { type: 'category' as const, data: input.categories };
  const valueAxis = {
    type: 'value' as const,
    scale: true,
    ...(input.yAxisName ? { name: input.yAxisName } : {}),
  };
  return {
    ...(input.title ? { title: { text: input.title, left: 'left' } } : {}),
    tooltip: { trigger: 'item', axisPointer: { type: 'shadow' } },
    legend: showLegend ? { show: true, bottom: 0 } : { show: false },
    grid: buildExtendedGrid(Boolean(input.title), showLegend),
    xAxis: horizontal ? valueAxis : categoryAxis,
    yAxis: horizontal ? categoryAxis : valueAxis,
    series: input.series.map((s) => ({
      name: s.name,
      type: 'boxplot',
      data: s.data,
      ...(s.color ? { itemStyle: { borderColor: s.color } } : {}),
    })),
  };
}

export interface EChartsSankeyNodeInput {
  name: string;
  value?: number | undefined;
  itemStyle?: { color?: string | undefined } | undefined;
}

export interface EChartsSankeyLinkInput {
  source: string;
  target: string;
  value: number;
}

export interface EChartsSankeyPresetInput {
  nodes: EChartsSankeyNodeInput[];
  links: EChartsSankeyLinkInput[];
  title?: string | undefined;
  orient?: 'horizontal' | 'vertical' | undefined;
  nodeAlign?: 'justify' | 'left' | 'right' | undefined;
}

/** 构建桑基图（Sankey）ECharts 配置。 */
export function createSankeyOption(input: EChartsSankeyPresetInput): EChartsCoreOption {
  return {
    ...(input.title ? { title: { text: input.title, left: 'left' } } : {}),
    tooltip: { trigger: 'item', triggerOn: 'mousemove' },
    series: [
      {
        type: 'sankey',
        data: input.nodes,
        links: input.links,
        orient: input.orient ?? 'horizontal',
        nodeAlign: input.nodeAlign ?? 'justify',
        emphasis: { focus: 'adjacency' },
        lineStyle: { color: 'gradient', curveness: 0.5 },
      },
    ],
  };
}

export interface EChartsHierarchyDatum {
  name: string;
  value?: number | undefined;
  children?: EChartsHierarchyDatum[] | undefined;
  itemStyle?: { color?: string | undefined } | undefined;
}

export interface EChartsTreemapPresetInput {
  data: EChartsHierarchyDatum[];
  name?: string | undefined;
  title?: string | undefined;
  roam?: boolean | 'scale' | 'move' | undefined;
  breadcrumb?: boolean | undefined;
}

/** 构建矩形树图（Treemap）ECharts 配置，支持下钻面包屑与平铺缩放。 */
export function createTreemapOption(input: EChartsTreemapPresetInput): EChartsCoreOption {
  return {
    ...(input.title ? { title: { text: input.title, left: 'left' } } : {}),
    tooltip: { trigger: 'item' },
    series: [
      {
        name: input.name ?? input.title ?? 'Treemap',
        type: 'treemap',
        data: input.data,
        roam: input.roam ?? false,
        breadcrumb: { show: input.breadcrumb ?? true },
        label: { show: true },
      },
    ],
  };
}

export interface EChartsSunburstPresetInput {
  data: EChartsHierarchyDatum[];
  title?: string | undefined;
  radius?: [string, string] | undefined;
  sort?: 'desc' | 'asc' | undefined;
}

/** 构建旭日图（Sunburst）ECharts 配置，默认支持点击下钻。 */
export function createSunburstOption(input: EChartsSunburstPresetInput): EChartsCoreOption {
  return {
    ...(input.title ? { title: { text: input.title, left: 'center' } } : {}),
    tooltip: { trigger: 'item' },
    series: [
      {
        type: 'sunburst',
        data: input.data,
        radius: input.radius ?? ['18%', '86%'],
        sort: input.sort ?? 'desc',
        emphasis: { focus: 'ancestor' },
        label: { rotate: 'radial' },
      },
    ],
  };
}

export interface EChartsGraphNodeInput {
  id?: string | undefined;
  name: string;
  value?: number | undefined;
  symbolSize?: number | undefined;
  category?: number | string | undefined;
  x?: number | undefined;
  y?: number | undefined;
}

export interface EChartsGraphLinkInput {
  source: string;
  target: string;
  value?: number | undefined;
}

export interface EChartsGraphCategoryInput {
  name: string;
}

export interface EChartsGraphPresetInput {
  nodes: EChartsGraphNodeInput[];
  links: EChartsGraphLinkInput[];
  categories?: EChartsGraphCategoryInput[] | undefined;
  layout?: 'force' | 'circular' | 'none' | undefined;
  roam?: boolean | undefined;
  title?: string | undefined;
  showLegend?: boolean | undefined;
  edgeSymbol?: string | [string, string] | undefined;
  edgeSymbolSize?: number | [number, number] | undefined;
  edgeLabel?: boolean | Record<string, unknown> | undefined;
  draggable?: boolean | undefined;
  curveness?: number | undefined;
}

/** 构建关系图（Graph）ECharts 配置，支持力导向与环形布局。 */
export function createGraphOption(input: EChartsGraphPresetInput): EChartsCoreOption {
  const showLegend = input.showLegend ?? Boolean(input.categories && input.categories.length > 0);
  const resolvedEdgeLabel =
    input.edgeLabel === true
      ? { show: true }
      : input.edgeLabel === false
        ? { show: false }
        : input.edgeLabel;
  return {
    ...(input.title ? { title: { text: input.title, left: 'left' } } : {}),
    tooltip: { trigger: 'item' },
    ...(showLegend && input.categories
      ? { legend: { show: true, bottom: 0, data: input.categories.map((c) => c.name) } }
      : {}),
    series: [
      {
        type: 'graph',
        layout: input.layout ?? 'force',
        roam: input.roam ?? true,
        ...(input.draggable !== undefined ? { draggable: input.draggable } : {}),
        ...(input.edgeSymbol !== undefined ? { edgeSymbol: input.edgeSymbol } : {}),
        ...(input.edgeSymbolSize !== undefined ? { edgeSymbolSize: input.edgeSymbolSize } : {}),
        ...(resolvedEdgeLabel !== undefined ? { edgeLabel: resolvedEdgeLabel } : {}),
        ...(input.curveness !== undefined ? { lineStyle: { curveness: input.curveness } } : {}),
        data: input.nodes,
        links: input.links,
        ...(input.categories ? { categories: input.categories } : {}),
        label: { show: true, position: 'right' },
        force: { repulsion: 120, edgeLength: 80 },
        emphasis: { focus: 'adjacency' },
      },
    ],
  };
}

export interface EChartsParallelAxisInput {
  dim: number;
  name: string;
  type?: 'value' | 'category' | undefined;
  data?: string[] | undefined;
  min?: number | undefined;
  max?: number | undefined;
}

export interface EChartsParallelPresetInput {
  axes: EChartsParallelAxisInput[];
  data: Array<Array<number | string>>;
  name?: string | undefined;
  title?: string | undefined;
  lineColor?: string | undefined;
}

/** 构建平行坐标图（Parallel）ECharts 配置。 */
export function createParallelOption(input: EChartsParallelPresetInput): EChartsCoreOption {
  return {
    ...(input.title ? { title: { text: input.title, left: 'left' } } : {}),
    tooltip: { trigger: 'item' },
    parallelAxis: input.axes.map((ax) => ({
      dim: ax.dim,
      name: ax.name,
      ...(ax.type ? { type: ax.type } : {}),
      ...(ax.data ? { data: ax.data } : {}),
      ...(ax.min !== undefined ? { min: ax.min } : {}),
      ...(ax.max !== undefined ? { max: ax.max } : {}),
    })),
    parallel: {
      left: 36,
      right: 36,
      top: input.title ? 48 : 28,
      bottom: 24,
    },
    series: [
      {
        name: input.name ?? input.title ?? 'Parallel',
        type: 'parallel',
        lineStyle: { width: 1.5, opacity: 0.55, ...(input.lineColor ? { color: input.lineColor } : {}) },
        data: input.data,
      },
    ],
  };
}

export interface EChartsMapDatum {
  name: string;
  value: number;
}

export interface EChartsMapPresetInput {
  map: string;
  data: EChartsMapDatum[];
  name?: string | undefined;
  title?: string | undefined;
  roam?: boolean | undefined;
  min?: number | undefined;
  max?: number | undefined;
  visualMapColors?: string[] | undefined;
}

/** 构建地理区域填充图（Map）ECharts 配置。 */
export function createMapOption(input: EChartsMapPresetInput): EChartsCoreOption {
  const values = input.data.map((d) => d.value);
  const minVal = input.min ?? (values.length > 0 ? Math.min(...values) : 0);
  const maxVal = input.max ?? (values.length > 0 ? Math.max(...values, minVal + 1) : 100);
  return {
    ...(input.title ? { title: { text: input.title, left: 'left' } } : {}),
    tooltip: { trigger: 'item' },
    visualMap: {
      min: minVal,
      max: maxVal,
      calculable: true,
      left: 'left',
      bottom: 0,
      ...(input.visualMapColors ? { inRange: { color: input.visualMapColors } } : {}),
    },
    series: [
      {
        name: input.name ?? input.title ?? input.map,
        type: 'map',
        map: input.map,
        roam: input.roam ?? true,
        data: input.data,
      },
    ],
  };
}

export interface EChartsCalendarPresetInput {
  range: string | [string, string];
  data: Array<[string, number]>;
  title?: string | undefined;
  min?: number | undefined;
  max?: number | undefined;
  cellSize?: number | [number | 'auto', number | 'auto'] | undefined;
  visualMapColors?: string[] | undefined;
}

/** 构建日历热力图（Calendar Heatmap）ECharts 配置。 */
export function createCalendarOption(input: EChartsCalendarPresetInput): EChartsCoreOption {
  const values = input.data.map((d) => d[1]);
  const minVal = input.min ?? (values.length > 0 ? Math.min(...values) : 0);
  const maxVal = input.max ?? (values.length > 0 ? Math.max(...values, minVal + 1) : 100);
  return {
    ...(input.title ? { title: { text: input.title, left: 'left' } } : {}),
    tooltip: { position: 'top' },
    visualMap: {
      min: minVal,
      max: maxVal,
      type: 'piecewise',
      orient: 'horizontal',
      left: 'center',
      bottom: 0,
      ...(input.visualMapColors ? { inRange: { color: input.visualMapColors } } : {}),
    },
    calendar: {
      top: input.title ? 48 : 24,
      left: 30,
      right: 16,
      bottom: 42,
      cellSize: input.cellSize ?? ['auto', 14],
      range: input.range,
    },
    series: [
      {
        type: 'heatmap',
        coordinateSystem: 'calendar',
        data: input.data,
      },
    ],
  };
}

export interface EChartsPictorialBarSeriesInput {
  name: string;
  data: number[];
  symbol?: string | undefined;
  symbolRepeat?: boolean | undefined;
  symbolSize?: number | [number, number] | undefined;
  color?: string | undefined;
}

export interface EChartsPictorialBarPresetInput {
  categories: string[];
  series: EChartsPictorialBarSeriesInput[];
  title?: string | undefined;
  yAxisName?: string | undefined;
  showLegend?: boolean | undefined;
}

/** 构建象形柱图（PictorialBar）ECharts 配置。 */
export function createPictorialBarOption(input: EChartsPictorialBarPresetInput): EChartsCoreOption {
  const showLegend = input.showLegend ?? input.series.length > 1;
  return {
    ...(input.title ? { title: { text: input.title, left: 'left' } } : {}),
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    legend: showLegend ? { show: true, bottom: 0 } : { show: false },
    grid: buildExtendedGrid(Boolean(input.title), showLegend),
    xAxis: {
      type: 'category',
      data: input.categories,
    },
    yAxis: {
      type: 'value',
      ...(input.yAxisName ? { name: input.yAxisName } : {}),
    },
    series: input.series.map((s) => ({
      name: s.name,
      type: 'pictorialBar',
      symbol: s.symbol ?? 'roundRect',
      symbolRepeat: s.symbolRepeat ?? true,
      symbolSize: s.symbolSize ?? [14, 6],
      data: s.data,
      ...(s.color ? { itemStyle: { color: s.color } } : {}),
    })),
  };
}
