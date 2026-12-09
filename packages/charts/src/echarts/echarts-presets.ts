import type { EChartsCoreOption } from 'echarts/core';

export interface EChartsLineSeriesInput {
  name: string;
  data: number[];
  smooth?: boolean | undefined;
  area?: boolean | undefined;
  color?: string | undefined;
}

export interface EChartsLinePresetInput {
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
}

export interface EChartsBarPresetInput {
  categories: string[];
  series: EChartsBarSeriesInput[];
  title?: string | undefined;
  horizontal?: boolean | undefined;
  yAxisName?: string | undefined;
  showLegend?: boolean | undefined;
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
}

export interface EChartsRadarIndicator {
  name: string;
  max?: number | undefined;
}

export interface EChartsRadarSeriesInput {
  name: string;
  value: number[];
  areaOpacity?: number | undefined;
}

export interface EChartsRadarPresetInput {
  indicators: EChartsRadarIndicator[];
  series: EChartsRadarSeriesInput[];
  title?: string | undefined;
  showLegend?: boolean | undefined;
}

/** 构建符合 SVAdmin 网格与提示框节奏的折线/面积图配置。 */
export function createLineOption(input: EChartsLinePresetInput): EChartsCoreOption {
  const showLegend = input.showLegend ?? input.series.length > 1;
  return {
    ...(input.title ? { title: { text: input.title, left: 'left' } } : {}),
    tooltip: { trigger: 'axis' },
    legend: showLegend ? { show: true, bottom: 0 } : { show: false },
    grid: {
      top: input.title ? 44 : 20,
      right: 16,
      bottom: showLegend ? 36 : 16,
      left: 16,
      outerBoundsMode: 'same',
      outerBoundsContain: 'axisLabel',
    },
    xAxis: {
      type: 'category',
      boundaryGap: false,
      data: input.categories,
    },
    yAxis: {
      type: 'value',
      ...(input.yAxisName ? { name: input.yAxisName } : {}),
    },
    series: input.series.map((s) => ({
      name: s.name,
      type: 'line',
      data: s.data,
      smooth: s.smooth ?? true,
      ...(s.color ? { itemStyle: { color: s.color }, lineStyle: { color: s.color } } : {}),
      ...(s.area ? { areaStyle: { opacity: 0.16 } } : {}),
    })),
  };
}

/** 构建符合 SVAdmin 布局节奏的柱状/条形图配置。 */
export function createBarOption(input: EChartsBarPresetInput): EChartsCoreOption {
  const showLegend = input.showLegend ?? input.series.length > 1;
  const horizontal = input.horizontal ?? false;
  const categoryAxis = {
    type: 'category' as const,
    data: input.categories,
  };
  const valueAxis = {
    type: 'value' as const,
    ...(input.yAxisName ? { name: input.yAxisName } : {}),
  };

  return {
    ...(input.title ? { title: { text: input.title, left: 'left' } } : {}),
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    legend: showLegend ? { show: true, bottom: 0 } : { show: false },
    grid: {
      top: input.title ? 44 : 20,
      right: 16,
      bottom: showLegend ? 36 : 16,
      left: 16,
      outerBoundsMode: 'same',
      outerBoundsContain: 'axisLabel',
    },
    xAxis: horizontal ? valueAxis : categoryAxis,
    yAxis: horizontal ? categoryAxis : valueAxis,
    series: input.series.map((s) => ({
      name: s.name,
      type: 'bar',
      data: s.data,
      ...(s.stack ? { stack: s.stack } : {}),
      ...(s.color ? { itemStyle: { color: s.color } } : {}),
    })),
  };
}

/** 构建符合 SVAdmin 布局节奏的饼图/环形图配置。 */
export function createPieOption(input: EChartsPiePresetInput): EChartsCoreOption {
  const showLegend = input.showLegend ?? true;
  const radius = input.radius ?? (input.donut ? ['50%', '74%'] : '68%');
  return {
    ...(input.title ? { title: { text: input.title, left: 'center' } } : {}),
    tooltip: { trigger: 'item' },
    legend: showLegend ? { show: true, bottom: 0 } : { show: false },
    series: [
      {
        name: input.name ?? input.title ?? 'Distribution',
        type: 'pie',
        radius,
        center: ['50%', showLegend ? '45%' : '50%'],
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
          areaStyle: { opacity: s.areaOpacity ?? 0.15 },
        })),
      },
    ],
  };
}
