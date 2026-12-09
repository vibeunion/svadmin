import type { EChartsCoreOption } from 'echarts/core';
import { IS_ECHARTS_6_OR_NEWER } from './svadmin-echarts-theme.js';

export interface EChartsPresetEnhancements {
  dataZoom?: boolean | Record<string, unknown>[] | undefined;
  brush?: boolean | Record<string, unknown> | undefined;
  toolbox?: boolean | Record<string, unknown> | undefined;
  legendScroll?: boolean | undefined;
  markLine?: Record<string, unknown> | undefined;
  markArea?: Record<string, unknown> | undefined;
  markPoint?: Record<string, unknown> | undefined;
}

export interface EChartsLineSeriesInput {
  name: string;
  data: number[];
  smooth?: boolean | undefined;
  area?: boolean | undefined;
  stack?: string | undefined;
  color?: string | undefined;
  showSymbol?: boolean | undefined;
  markLine?: Record<string, unknown> | undefined;
  markArea?: Record<string, unknown> | undefined;
  markPoint?: Record<string, unknown> | undefined;
}

export interface EChartsLinePresetInput extends EChartsPresetEnhancements {
  categories: string[];
  series: EChartsLineSeriesInput[];
  title?: string | undefined;
  yAxisName?: string | undefined;
  showLegend?: boolean | undefined;
}

export interface EChartsBarSeriesInput {
  name: string;
  data: number[];
  stack?: string | undefined;
  color?: string | undefined;
  borderRadius?: number | [number, number, number, number] | undefined;
  markLine?: Record<string, unknown> | undefined;
  markArea?: Record<string, unknown> | undefined;
  markPoint?: Record<string, unknown> | undefined;
}

export interface EChartsBarPresetInput extends EChartsPresetEnhancements {
  categories: string[];
  series: EChartsBarSeriesInput[];
  title?: string | undefined;
  horizontal?: boolean | undefined;
  yAxisName?: string | undefined;
  xAxisName?: string | undefined;
  showLegend?: boolean | undefined;
  borderRadius?: number | undefined;
}

export interface EChartsPieDatum {
  name: string;
  value: number;
}

export interface EChartsPiePresetInput {
  data: EChartsPieDatum[];
  name?: string | undefined;
  title?: string | undefined;
  donut?: boolean | undefined;
  radius?: string | [string, string] | undefined;
  showLegend?: boolean | undefined;
  roseType?: false | 'radius' | 'area' | undefined;
  legendScroll?: boolean | undefined;
  toolbox?: boolean | Record<string, unknown> | undefined;
}

export interface EChartsRadarIndicator {
  name: string;
  max?: number | undefined;
}

export interface EChartsRadarSeriesInput {
  name: string;
  value: number[];
  areaOpacity?: number | undefined;
  color?: string | undefined;
}

export interface EChartsRadarPresetInput {
  indicators: EChartsRadarIndicator[];
  series: EChartsRadarSeriesInput[];
  title?: string | undefined;
  showLegend?: boolean | undefined;
}

export interface EChartsFunnelDatum {
  name: string;
  value: number;
}

export interface EChartsFunnelPresetInput {
  data: EChartsFunnelDatum[];
  name?: string | undefined;
  title?: string | undefined;
  sort?: 'descending' | 'ascending' | 'none' | undefined;
  showLegend?: boolean | undefined;
  showLabel?: boolean | undefined;
}

export interface EChartsGaugePresetInput {
  value: number;
  name?: string | undefined;
  title?: string | undefined;
  min?: number | undefined;
  max?: number | undefined;
  unit?: string | undefined;
  splitNumber?: number | undefined;
  color?: string | undefined;
}

export interface EChartsHeatmapCell {
  x: string;
  y: string;
  value: number;
}

export interface EChartsHeatmapPresetInput {
  xLabels: string[];
  yLabels: string[];
  data: Array<[number, number, number]> | EChartsHeatmapCell[];
  title?: string | undefined;
  min?: number | undefined;
  max?: number | undefined;
  visualMapColors?: string[] | undefined;
  showLabels?: boolean | undefined;
}

export type EChartsScatterPoint =
  | [number, number]
  | { value: [number, number]; name?: string | undefined };

export interface EChartsScatterSeriesInput {
  name: string;
  data: EChartsScatterPoint[];
  symbolSize?: number | undefined;
  color?: string | undefined;
  markLine?: Record<string, unknown> | undefined;
  markArea?: Record<string, unknown> | undefined;
  markPoint?: Record<string, unknown> | undefined;
}

export interface EChartsScatterPresetInput extends EChartsPresetEnhancements {
  series: EChartsScatterSeriesInput[];
  title?: string | undefined;
  xAxisName?: string | undefined;
  yAxisName?: string | undefined;
  showLegend?: boolean | undefined;
}

export interface EChartsComboSeriesInput {
  name: string;
  type: 'bar' | 'line' | 'area';
  data: number[];
  yAxisIndex?: 0 | 1 | undefined;
  stack?: string | undefined;
  smooth?: boolean | undefined;
  color?: string | undefined;
  borderRadius?: number | [number, number, number, number] | undefined;
  markLine?: Record<string, unknown> | undefined;
  markArea?: Record<string, unknown> | undefined;
  markPoint?: Record<string, unknown> | undefined;
}

export interface EChartsComboPresetInput extends EChartsPresetEnhancements {
  categories: string[];
  series: EChartsComboSeriesInput[];
  title?: string | undefined;
  yAxisName?: string | undefined;
  rightAxisName?: string | undefined;
  showLegend?: boolean | undefined;
  alignTicks?: boolean | undefined;
  yAxisMin?: number | undefined;
  yAxisMax?: number | undefined;
  yAxisFormatter?: string | ((value: number) => string) | undefined;
  yAxisType?: 'value' | 'log' | undefined;
  rightAxisMin?: number | undefined;
  rightAxisMax?: number | undefined;
  rightAxisFormatter?: string | ((value: number) => string) | undefined;
  rightAxisType?: 'value' | 'log' | undefined;
}

function buildCartesianGrid(hasTitle: boolean, showLegend: boolean, hasDataZoom = false) {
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

function buildLegendOption(showLegend: boolean, itemCount: number, legendScroll?: boolean) {
  if (!showLegend) return { show: false };
  const useScroll = legendScroll ?? itemCount > 8;
  return {
    show: true,
    bottom: 0,
    ...(useScroll ? { type: 'scroll' as const } : {}),
  };
}

function buildPresetInteractionExtras(
  input: EChartsPresetEnhancements,
  showLegend: boolean,
): Record<string, unknown> {
  const extras: Record<string, unknown> = {};
  if (input.dataZoom === true) {
    extras['dataZoom'] = [
      { type: 'inside' },
      { type: 'slider', bottom: showLegend ? 28 : 4, height: 18 },
    ];
  } else if (Array.isArray(input.dataZoom)) {
    extras['dataZoom'] = input.dataZoom;
  }
  if (input.brush === true) {
    extras['brush'] = { toolbox: ['rect', 'polygon', 'clear'], xAxisIndex: 0 };
  } else if (input.brush && typeof input.brush === 'object') {
    extras['brush'] = input.brush;
  }
  if (input.toolbox === true) {
    extras['toolbox'] = { feature: { saveAsImage: {}, dataZoom: {}, restore: {} } };
  } else if (input.toolbox && typeof input.toolbox === 'object') {
    extras['toolbox'] = input.toolbox;
  }
  return extras;
}

function buildSeriesMarkOptions(
  seriesInput: {
    markLine?: Record<string, unknown> | undefined;
    markArea?: Record<string, unknown> | undefined;
    markPoint?: Record<string, unknown> | undefined;
  },
  presetInput: EChartsPresetEnhancements,
  isFirstSeries: boolean,
): Record<string, unknown> {
  const markLine = seriesInput.markLine ?? (isFirstSeries ? presetInput.markLine : undefined);
  const markArea = seriesInput.markArea ?? (isFirstSeries ? presetInput.markArea : undefined);
  const markPoint = seriesInput.markPoint ?? (isFirstSeries ? presetInput.markPoint : undefined);
  return {
    ...(markLine ? { markLine } : {}),
    ...(markArea ? { markArea } : {}),
    ...(markPoint ? { markPoint } : {}),
  };
}

/** 构建符合 SVAdmin 网格与提示框节奏的折线/面积图配置。 */
export function createLineOption(input: EChartsLinePresetInput): EChartsCoreOption {
  const showLegend = input.showLegend ?? input.series.length > 1;
  const hasDataZoom = Boolean(input.dataZoom);
  return {
    ...(input.title ? { title: { text: input.title, left: 'left' } } : {}),
    tooltip: { trigger: 'axis' },
    legend: buildLegendOption(showLegend, input.series.length, input.legendScroll),
    grid: buildCartesianGrid(Boolean(input.title), showLegend, hasDataZoom),
    ...buildPresetInteractionExtras(input, showLegend),
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: input.categories,
    },
    yAxis: {
      type: 'value',
      ...(input.yAxisName ? { name: input.yAxisName } : {}),
    },
    series: input.series.map((s, idx) => ({
      name: s.name,
      type: 'line',
      data: s.data,
      smooth: s.smooth ?? true,
      ...(s.showSymbol !== undefined ? { showSymbol: s.showSymbol } : {}),
      ...(s.stack ? { stack: s.stack } : {}),
      ...(s.color ? { itemStyle: { color: s.color }, lineStyle: { color: s.color } } : {}),
      ...(s.area ? { areaStyle: { opacity: 0.16 } } : {}),
      ...buildSeriesMarkOptions(s, input, idx === 0),
    })),
  };
}

/** 构建面积图预设配置（默认开启所有系列的区域填充）。 */
export function createAreaOption(input: EChartsLinePresetInput): EChartsCoreOption {
  return createLineOption({
    ...input,
    series: input.series.map((s) => ({ ...s, area: s.area ?? true })),
  });
}

function resolveBarRadius(
  radius: number | [number, number, number, number] | undefined,
  horizontal: boolean,
): [number, number, number, number] {
  if (Array.isArray(radius)) return radius;
  const r = radius ?? 4;
  return horizontal ? [0, r, r, 0] : [r, r, 0, 0];
}

/** 构建符合 SVAdmin 布局节奏的柱状/条形图配置（支持横向条形图自动右端圆角）。 */
export function createBarOption(input: EChartsBarPresetInput): EChartsCoreOption {
  const showLegend = input.showLegend ?? input.series.length > 1;
  const horizontal = input.horizontal ?? false;
  const hasDataZoom = Boolean(input.dataZoom);
  const categoryAxis = {
    type: 'category' as const,
    data: input.categories,
  };
  const valueAxis = {
    type: 'value' as const,
    ...(horizontal && input.xAxisName ? { name: input.xAxisName } : {}),
    ...(!horizontal && input.yAxisName ? { name: input.yAxisName } : {}),
  };

  return {
    ...(input.title ? { title: { text: input.title, left: 'left' } } : {}),
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    legend: buildLegendOption(showLegend, input.series.length, input.legendScroll),
    grid: buildCartesianGrid(Boolean(input.title), showLegend, hasDataZoom),
    ...buildPresetInteractionExtras(input, showLegend),
    xAxis: horizontal ? valueAxis : categoryAxis,
    yAxis: horizontal ? categoryAxis : valueAxis,
    series: input.series.map((s, idx) => {
      const borderRadius = resolveBarRadius(s.borderRadius ?? input.borderRadius, horizontal);
      return {
        name: s.name,
        type: 'bar',
        data: s.data,
        ...(s.stack ? { stack: s.stack } : {}),
        itemStyle: {
          ...(s.color ? { color: s.color } : {}),
          borderRadius,
        },
        ...buildSeriesMarkOptions(s, input, idx === 0),
      };
    }),
  };
}

/** 构建横向条形图预设配置。 */
export function createHorizontalBarOption(
  input: Omit<EChartsBarPresetInput, 'horizontal'>,
): EChartsCoreOption {
  return createBarOption({ ...input, horizontal: true });
}

/** 构建符合 SVAdmin 布局节奏的饼图/环形图配置。 */
export function createPieOption(input: EChartsPiePresetInput): EChartsCoreOption {
  const showLegend = input.showLegend ?? true;
  const radius = input.radius ?? (input.donut ? ['50%', '74%'] : '68%');
  return {
    ...(input.title ? { title: { text: input.title, left: 'center' } } : {}),
    tooltip: { trigger: 'item' },
    legend: buildLegendOption(showLegend, input.data.length, input.legendScroll),
    ...(input.toolbox === true
      ? { toolbox: { feature: { saveAsImage: {} } } }
      : input.toolbox && typeof input.toolbox === 'object'
        ? { toolbox: input.toolbox }
        : {}),
    series: [
      {
        name: input.name ?? input.title ?? 'Distribution',
        type: 'pie',
        radius,
        center: ['50%', showLegend ? '45%' : '50%'],
        ...(input.roseType ? { roseType: input.roseType } : {}),
        data: input.data,
        emphasis: {
          itemStyle: {
            shadowBlur: 10,
            shadowOffsetX: 0,
            shadowColor: 'rgba(0, 0, 0, 0.16)',
          },
        },
      },
    ],
  };
}

/** 构建环形图预设配置（默认开启空心环比例）。 */
export function createDonutOption(
  input: Omit<EChartsPiePresetInput, 'donut'>,
): EChartsCoreOption {
  return createPieOption({ ...input, donut: true });
}

/** 构建符合 SVAdmin 布局节奏的多维雷达图配置。 */
export function createRadarOption(input: EChartsRadarPresetInput): EChartsCoreOption {
  const showLegend = input.showLegend ?? input.series.length > 1;
  return {
    ...(input.title ? { title: { text: input.title, left: 'left' } } : {}),
    tooltip: { trigger: 'item' },
    legend: showLegend ? { show: true, bottom: 0 } : { show: false },
    radar: {
      indicator: input.indicators,
      center: ['50%', showLegend ? '46%' : '50%'],
      radius: '64%',
    },
    series: [
      {
        type: 'radar',
        data: input.series.map((s) => ({
          name: s.name,
          value: s.value,
          ...(s.color ? { itemStyle: { color: s.color }, lineStyle: { color: s.color } } : {}),
          areaStyle: { opacity: s.areaOpacity ?? 0.15 },
        })),
      },
    ],
  };
}

/** 构建符合 SVAdmin 布局节奏的转化漏斗图配置。 */
export function createFunnelOption(input: EChartsFunnelPresetInput): EChartsCoreOption {
  const showLegend = input.showLegend ?? true;
  return {
    ...(input.title ? { title: { text: input.title, left: 'left' } } : {}),
    tooltip: { trigger: 'item' },
    legend: showLegend ? { show: true, bottom: 0 } : { show: false },
    series: [
      {
        name: input.name ?? input.title ?? 'Funnel',
        type: 'funnel',
        left: '10%',
        top: input.title ? 48 : 20,
        bottom: showLegend ? 44 : 20,
        width: '80%',
        sort: input.sort ?? 'descending',
        gap: 2,
        label: {
          show: input.showLabel ?? true,
          position: 'inside',
        },
        data: input.data,
      },
    ],
  };
}

/** 构建符合 SVAdmin 布局节奏的仪表盘配置。 */
export function createGaugeOption(input: EChartsGaugePresetInput): EChartsCoreOption {
  const unit = input.unit ?? '';
  return {
    ...(input.title ? { title: { text: input.title, left: 'center' } } : {}),
    tooltip: { trigger: 'item' },
    series: [
      {
        name: input.name ?? input.title ?? 'Metric',
        type: 'gauge',
        min: input.min ?? 0,
        max: input.max ?? 100,
        splitNumber: input.splitNumber ?? 5,
        progress: {
          show: true,
          width: 12,
          ...(input.color ? { itemStyle: { color: input.color } } : {}),
        },
        axisLine: {
          lineStyle: { width: 12 },
        },
        axisTick: { show: false },
        splitLine: { length: 8 },
        detail: {
          valueAnimation: true,
          fontSize: 20,
          offsetCenter: [0, '60%'],
          formatter: unit ? `{value}${unit}` : '{value}',
        },
        data: [{ value: input.value, ...(input.name ? { name: input.name } : {}) }],
      },
    ],
  };
}

/** 构建符合 SVAdmin 布局节奏的矩阵热力图配置。 */
export function createHeatmapOption(input: EChartsHeatmapPresetInput): EChartsCoreOption {
  const tuples: Array<[number, number, number]> = input.data.map((item) => {
    if (Array.isArray(item)) return item;
    const xi = input.xLabels.indexOf(item.x);
    const yi = input.yLabels.indexOf(item.y);
    return [xi >= 0 ? xi : 0, yi >= 0 ? yi : 0, item.value];
  });
  const values = tuples.map((t) => t[2]);
  const computedMin = input.min ?? (values.length > 0 ? Math.min(...values) : 0);
  const computedMax = input.max ?? (values.length > 0 ? Math.max(...values, computedMin + 1) : 100);

  return {
    ...(input.title ? { title: { text: input.title, left: 'left' } } : {}),
    tooltip: { position: 'top' },
    grid: {
      top: input.title ? 44 : 16,
      right: 20,
      bottom: 52,
      left: 16,
      ...(IS_ECHARTS_6_OR_NEWER
        ? { outerBoundsMode: 'same' as const, outerBoundsContain: 'axisLabel' as const }
        : { containLabel: true }),
    },
    xAxis: {
      type: 'category',
      data: input.xLabels,
      splitArea: { show: true },
    },
    yAxis: {
      type: 'category',
      data: input.yLabels,
      splitArea: { show: true },
    },
    visualMap: {
      min: computedMin,
      max: computedMax,
      calculable: true,
      orient: 'horizontal',
      left: 'center',
      bottom: 0,
      ...(input.visualMapColors ? { inRange: { color: input.visualMapColors } } : {}),
    },
    series: [
      {
        type: 'heatmap',
        data: tuples,
        label: { show: input.showLabels ?? false },
        emphasis: {
          itemStyle: {
            shadowBlur: 10,
            shadowColor: 'rgba(0, 0, 0, 0.25)',
          },
        },
      },
    ],
  };
}

/** 构建符合 SVAdmin 布局节奏的散点分布图配置。 */
export function createScatterOption(input: EChartsScatterPresetInput): EChartsCoreOption {
  const showLegend = input.showLegend ?? input.series.length > 1;
  const hasDataZoom = Boolean(input.dataZoom);
  return {
    ...(input.title ? { title: { text: input.title, left: 'left' } } : {}),
    tooltip: { trigger: 'item' },
    legend: buildLegendOption(showLegend, input.series.length, input.legendScroll),
    grid: buildCartesianGrid(Boolean(input.title), showLegend, hasDataZoom),
    ...buildPresetInteractionExtras(input, showLegend),
    xAxis: {
      type: 'value',
      scale: true,
      ...(input.xAxisName ? { name: input.xAxisName } : {}),
    },
    yAxis: {
      type: 'value',
      scale: true,
      ...(input.yAxisName ? { name: input.yAxisName } : {}),
    },
    series: input.series.map((s, idx) => ({
      name: s.name,
      type: 'scatter',
      data: s.data,
      symbolSize: s.symbolSize ?? 10,
      ...(s.color ? { itemStyle: { color: s.color } } : {}),
      ...buildSeriesMarkOptions(s, input, idx === 0),
    })),
  };
}

/** 构建柱状与折线/面积混合双轴图配置（支持 yAxisIndex: 1 双轴映射）。 */
export function createComboOption(input: EChartsComboPresetInput): EChartsCoreOption {
  const showLegend = input.showLegend ?? input.series.length > 1;
  const hasDataZoom = Boolean(input.dataZoom);
  const useDualAxis =
    Boolean(input.rightAxisName) || input.series.some((s) => s.yAxisIndex === 1);
  return {
    ...(input.title ? { title: { text: input.title, left: 'left' } } : {}),
    tooltip: { trigger: 'axis', axisPointer: { type: 'cross' } },
    legend: buildLegendOption(showLegend, input.series.length, input.legendScroll),
    grid: buildCartesianGrid(Boolean(input.title), showLegend, hasDataZoom),
    ...buildPresetInteractionExtras(input, showLegend),
    xAxis: {
      type: 'category',
      data: input.categories,
    },
    yAxis: useDualAxis
      ? [
          {
            type: input.yAxisType ?? 'value',
            ...(input.yAxisName ? { name: input.yAxisName } : {}),
            ...(input.yAxisMin !== undefined ? { min: input.yAxisMin } : {}),
            ...(input.yAxisMax !== undefined ? { max: input.yAxisMax } : {}),
            ...(input.yAxisFormatter !== undefined ? { axisLabel: { formatter: input.yAxisFormatter } } : {}),
            ...(input.alignTicks !== undefined ? { alignTicks: input.alignTicks } : {}),
          },
          {
            type: input.rightAxisType ?? 'value',
            ...(input.rightAxisName ? { name: input.rightAxisName } : {}),
            ...(input.rightAxisMin !== undefined ? { min: input.rightAxisMin } : {}),
            ...(input.rightAxisMax !== undefined ? { max: input.rightAxisMax } : {}),
            ...(input.rightAxisFormatter !== undefined ? { axisLabel: { formatter: input.rightAxisFormatter } } : {}),
            ...(input.alignTicks !== undefined ? { alignTicks: input.alignTicks } : {}),
            splitLine: { show: false },
          },
        ]
      : {
          type: input.yAxisType ?? 'value',
          ...(input.yAxisName ? { name: input.yAxisName } : {}),
          ...(input.yAxisMin !== undefined ? { min: input.yAxisMin } : {}),
          ...(input.yAxisMax !== undefined ? { max: input.yAxisMax } : {}),
          ...(input.yAxisFormatter !== undefined ? { axisLabel: { formatter: input.yAxisFormatter } } : {}),
        },
    series: input.series.map((s, idx) => {
      const isArea = s.type === 'area';
      const echartsType = isArea ? 'line' : s.type;
      return {
        name: s.name,
        type: echartsType,
        data: s.data,
        ...(s.yAxisIndex !== undefined ? { yAxisIndex: s.yAxisIndex } : {}),
        ...(s.stack ? { stack: s.stack } : {}),
        ...(echartsType === 'line' ? { smooth: s.smooth ?? true } : {}),
        ...(isArea ? { areaStyle: { opacity: 0.16 } } : {}),
        ...(echartsType === 'bar'
          ? {
              itemStyle: {
                ...(s.color ? { color: s.color } : {}),
                borderRadius: resolveBarRadius(s.borderRadius, false),
              },
            }
          : s.color
            ? { itemStyle: { color: s.color }, lineStyle: { color: s.color } }
            : {}),
        ...buildSeriesMarkOptions(s, input, idx === 0),
      };
    }),
  };
}

export {
  createCandlestickOption,
  createBoxplotOption,
  createSankeyOption,
  createTreemapOption,
  createSunburstOption,
  createGraphOption,
  createParallelOption,
  createMapOption,
  createCalendarOption,
  createPictorialBarOption,
  type EChartsCandlestickPresetInput,
  type EChartsBoxplotSeriesInput,
  type EChartsBoxplotPresetInput,
  type EChartsSankeyNodeInput,
  type EChartsSankeyLinkInput,
  type EChartsSankeyPresetInput,
  type EChartsHierarchyDatum,
  type EChartsTreemapPresetInput,
  type EChartsSunburstPresetInput,
  type EChartsGraphNodeInput,
  type EChartsGraphLinkInput,
  type EChartsGraphCategoryInput,
  type EChartsGraphPresetInput,
  type EChartsParallelAxisInput,
  type EChartsParallelPresetInput,
  type EChartsMapDatum,
  type EChartsMapPresetInput,
  type EChartsCalendarPresetInput,
  type EChartsPictorialBarSeriesInput,
  type EChartsPictorialBarPresetInput,
} from './echarts-extended-presets.js';
