import type { EChartsCoreOption } from 'echarts/core';
import { IS_ECHARTS_6_OR_NEWER, resolveSvadminEChartsTokens } from './svadmin-echarts-theme.js';

function buildGrid(hasTitle: boolean, showLegend: boolean) {
  return {
    top: hasTitle ? 44 : 20,
    right: 16,
    bottom: showLegend ? 40 : 16,
    left: 16,
    ...(IS_ECHARTS_6_OR_NEWER
      ? { outerBoundsMode: 'same' as const, outerBoundsContain: 'axisLabel' as const }
      : { containLabel: true }),
  };
}

export interface EChartsWaterfallDatum {
  name: string;
  value: number;
  isTotal?: boolean | undefined;
}

export interface EChartsWaterfallPresetInput {
  data: EChartsWaterfallDatum[];
  title?: string | undefined;
  yAxisName?: string | undefined;
  positiveColor?: string | undefined;
  negativeColor?: string | undefined;
  totalColor?: string | undefined;
  showLegend?: boolean | undefined;
}

/** 构建瀑布图（Waterfall）ECharts 预设配置（含透明辅助基座与正负汇总着色）。 */
export function createWaterfallOption(input: EChartsWaterfallPresetInput): EChartsCoreOption {
  const tokens = resolveSvadminEChartsTokens('auto');
  const positiveColor = input.positiveColor ?? tokens.success;
  const negativeColor = input.negativeColor ?? tokens.danger;
  const totalColor = input.totalColor ?? tokens.primary;
  const showLegend = input.showLegend ?? false;

  const categories = input.data.map((d) => d.name);
  const helperData: number[] = [];
  const barData: Array<{ value: number; itemStyle: { color: string; borderRadius: [number, number, number, number] } }> = [];

  let running = 0;
  for (const item of input.data) {
    if (item.isTotal) {
      helperData.push(0);
      barData.push({
        value: Math.abs(item.value),
        itemStyle: { color: totalColor, borderRadius: [4, 4, 0, 0] },
      });
      running = item.value;
    } else if (item.value >= 0) {
      helperData.push(running);
      barData.push({
        value: item.value,
        itemStyle: { color: positiveColor, borderRadius: [4, 4, 0, 0] },
      });
      running += item.value;
    } else {
      running += item.value;
      helperData.push(running);
      barData.push({
        value: Math.abs(item.value),
        itemStyle: { color: negativeColor, borderRadius: [0, 0, 4, 4] },
      });
    }
  }

  return {
    ...(input.title ? { title: { text: input.title, left: 'left' } } : {}),
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    legend: showLegend ? { show: true, bottom: 0 } : { show: false },
    grid: buildGrid(Boolean(input.title), showLegend),
    xAxis: { type: 'category', data: categories },
    yAxis: { type: 'value', ...(input.yAxisName ? { name: input.yAxisName } : {}) },
    series: [
      {
        name: 'Placeholder',
        type: 'bar',
        stack: 'waterfall',
        silent: true,
        itemStyle: { borderColor: 'transparent', color: 'transparent' },
        emphasis: { itemStyle: { borderColor: 'transparent', color: 'transparent' } },
        data: helperData,
      },
      {
        name: input.title ?? 'Delta',
        type: 'bar',
        stack: 'waterfall',
        data: barData,
      },
    ],
  };
}

export interface EChartsBulletDatum {
  name: string;
  actual: number;
  target: number;
  ranges: [number, number, number];
}

export interface EChartsBulletPresetInput {
  data: EChartsBulletDatum[];
  title?: string | undefined;
  actualColor?: string | undefined;
  targetColor?: string | undefined;
  rangeColors?: [string, string, string] | undefined;
}

/** 构建子弹图（Bullet）ECharts 预设配置（含三级背景区间、实绩柱与目标标线）。 */
export function createBulletOption(input: EChartsBulletPresetInput): EChartsCoreOption {
  const tokens = resolveSvadminEChartsTokens('auto');
  const actualColor = input.actualColor ?? tokens.primary;
  const targetColor = input.targetColor ?? tokens.danger;
  const rColors = input.rangeColors ?? [tokens.splitLine, tokens.border, tokens.textMuted];

  const categories = input.data.map((d) => d.name);
  const r1 = input.data.map((d) => d.ranges[0]);
  const r2 = input.data.map((d) => Math.max(0, d.ranges[1] - d.ranges[0]));
  const r3 = input.data.map((d) => Math.max(0, d.ranges[2] - d.ranges[1]));
  const actuals = input.data.map((d) => d.actual);
  const targets = input.data.map((d, idx) => [d.target, idx] as [number, number]);

  return {
    ...(input.title ? { title: { text: input.title, left: 'left' } } : {}),
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    grid: buildGrid(Boolean(input.title), false),
    xAxis: { type: 'value' },
    yAxis: { type: 'category', data: categories },
    series: [
      {
        name: 'Range Low',
        type: 'bar',
        stack: 'bullet-bg',
        barWidth: 22,
        silent: true,
        itemStyle: { color: rColors[0], opacity: 0.7 },
        data: r1,
      },
      {
        name: 'Range Mid',
        type: 'bar',
        stack: 'bullet-bg',
        barWidth: 22,
        silent: true,
        itemStyle: { color: rColors[1], opacity: 0.5 },
        data: r2,
      },
      {
        name: 'Range High',
        type: 'bar',
        stack: 'bullet-bg',
        barWidth: 22,
        silent: true,
        itemStyle: { color: rColors[2], opacity: 0.25 },
        data: r3,
      },
      {
        name: 'Actual',
        type: 'bar',
        barGap: '-78%',
        barWidth: 10,
        z: 3,
        itemStyle: { color: actualColor, borderRadius: [0, 3, 3, 0] },
        data: actuals,
      },
      {
        name: 'Target',
        type: 'scatter',
        symbol: 'rect',
        symbolSize: [3, 24],
        z: 4,
        itemStyle: { color: targetColor },
        data: targets,
      },
    ],
  };
}

export interface EChartsLiquidFillPresetInput {
  value: number;
  name?: string | undefined;
  title?: string | undefined;
  color?: string | undefined;
  formatter?: ((value: number) => string) | undefined;
}

/** 构建水波图（LiquidFill）ECharts 预设配置（基于 CustomChart，原生支持 SSR SVG 与 Canvas）。 */
export function createLiquidFillOption(input: EChartsLiquidFillPresetInput): EChartsCoreOption {
  const tokens = resolveSvadminEChartsTokens('auto');
  const clamped = Math.max(0, Math.min(1, Number.isFinite(input.value) ? (input.value > 1 ? input.value / 100 : input.value) : 0));
  const fillColor = input.color ?? tokens.primary;
  const labelText = input.formatter ? input.formatter(clamped) : `${Math.round(clamped * 100)}%`;

  return {
    ...(input.title ? { title: { text: input.title, left: 'center' } } : {}),
    tooltip: {
      trigger: 'item',
      formatter: () => `${input.name ?? input.title ?? 'Ratio'}: ${labelText}`,
    },
    xAxis: { show: false, min: 0, max: 1 },
    yAxis: { show: false, min: 0, max: 1 },
    grid: { top: 0, right: 0, bottom: 0, left: 0 },
    series: [
      {
        name: input.name ?? 'Liquid',
        type: 'custom',
        data: [[0.5, 0.5, clamped]],
        renderItem: (_params: unknown, api: { getWidth: () => number; getHeight: () => number }) => {
          const w = api.getWidth();
          const h = api.getHeight();
          const cx = w / 2;
          const cy = h / 2;
          const outerR = Math.max(24, Math.min(w, h) * 0.38);
          const innerR = outerR - 6;
          const waterY = cy + innerR - clamped * (innerR * 2);
          const buildWave = (phase: number, amp: number): Array<[number, number]> => {
            const pts: Array<[number, number]> = [];
            const steps = 28;
            for (let i = 0; i <= steps; i += 1) {
              const t = i / steps;
              const wx = cx - innerR + t * innerR * 2;
              const wy = waterY + Math.sin(t * Math.PI * 2 + phase) * amp;
              pts.push([wx, wy]);
            }
            pts.push([cx + innerR, cy + innerR + 4]);
            pts.push([cx - innerR, cy + innerR + 4]);
            return pts;
          };
          return {
            type: 'group',
            children: [
              {
                type: 'circle',
                shape: { cx, cy, r: outerR },
                style: { fill: 'transparent', stroke: fillColor, lineWidth: 2.5 },
              },
              {
                type: 'circle',
                shape: { cx, cy, r: innerR },
                style: { fill: tokens.surface, stroke: tokens.border, lineWidth: 1 },
              },
              {
                type: 'group',
                clipPath: { type: 'circle', shape: { cx, cy, r: innerR } },
                children: [
                  {
                    type: 'polygon',
                    shape: { points: buildWave(1.2, 4.5) },
                    style: { fill: fillColor, opacity: 0.3 },
                  },
                  {
                    type: 'polygon',
                    shape: { points: buildWave(0, 5.5) },
                    style: { fill: fillColor, opacity: 0.72 },
                  },
                ],
              },
              {
                type: 'text',
                style: {
                  x: cx,
                  y: cy,
                  text: labelText,
                  textAlign: 'center',
                  textVerticalAlign: 'middle',
                  fill: tokens.textPrimary,
                  fontSize: Math.max(14, Math.round(innerR * 0.36)),
                  fontWeight: 700,
                },
              },
            ],
          };
        },
      },
    ],
  };
}

export interface EChartsRadialBarPresetInput {
  categories: string[];
  data: number[];
  name?: string | undefined;
  title?: string | undefined;
  max?: number | undefined;
  roundCap?: boolean | undefined;
  showLegend?: boolean | undefined;
}

/** 构建径向柱图 / 玉玦图（RadialBar）ECharts 预设配置。 */
export function createRadialBarOption(input: EChartsRadialBarPresetInput): EChartsCoreOption {
  const maxVal = input.max ?? (input.data.length > 0 ? Math.max(...input.data, 1) * 1.15 : 100);
  const showLegend = input.showLegend ?? false;
  return {
    ...(input.title ? { title: { text: input.title, left: 'left' } } : {}),
    tooltip: { trigger: 'item' },
    legend: showLegend ? { show: true, bottom: 0 } : { show: false },
    polar: { radius: ['22%', '80%'] },
    angleAxis: { max: maxVal, startAngle: 90 },
    radiusAxis: { type: 'category', data: input.categories },
    series: [
      {
        name: input.name ?? input.title ?? 'Radial',
        type: 'bar',
        coordinateSystem: 'polar',
        roundCap: input.roundCap ?? true,
        data: input.data,
      },
    ],
  };
}

export interface EChartsHistogramPresetInput {
  values: number[];
  bins?: number | undefined;
  name?: string | undefined;
  title?: string | undefined;
  yAxisName?: string | undefined;
  color?: string | undefined;
}

/** 构建直方图（Histogram）ECharts 预设配置，自动完成连续数值分箱。 */
export function createHistogramOption(input: EChartsHistogramPresetInput): EChartsCoreOption {
  const finite = input.values.filter(Number.isFinite);
  const binCount = Math.max(2, Math.min(40, input.bins ?? Math.ceil(Math.sqrt(Math.max(1, finite.length)))));
  const minVal = finite.length > 0 ? Math.min(...finite) : 0;
  const maxVal = finite.length > 0 ? Math.max(...finite) : 1;
  const span = Math.max(1e-6, maxVal - minVal);
  const step = span / binCount;

  const counts = new Array<number>(binCount).fill(0);
  for (const val of finite) {
    const idx = Math.min(binCount - 1, Math.max(0, Math.floor((val - minVal) / step)));
    counts[idx] = (counts[idx] ?? 0) + 1;
  }

  const labels = counts.map((_, i) => {
    const lo = (minVal + i * step).toFixed(1);
    const hi = (minVal + (i + 1) * step).toFixed(1);
    return `${lo}–${hi}`;
  });

  return {
    ...(input.title ? { title: { text: input.title, left: 'left' } } : {}),
    tooltip: { trigger: 'axis', axisPointer: { type: 'shadow' } },
    grid: buildGrid(Boolean(input.title), false),
    xAxis: { type: 'category', data: labels },
    yAxis: { type: 'value', ...(input.yAxisName ? { name: input.yAxisName } : {}) },
    series: [
      {
        name: input.name ?? 'Frequency',
        type: 'bar',
        barWidth: '94%',
        data: counts,
        ...(input.color ? { itemStyle: { color: input.color, borderRadius: [3, 3, 0, 0] } } : {}),
      },
    ],
  };
}

export interface EChartsBidirectionalBarPresetInput {
  categories: string[];
  positiveName: string;
  positiveData: number[];
  negativeName: string;
  negativeData: number[];
  title?: string | undefined;
  positiveColor?: string | undefined;
  negativeColor?: string | undefined;
  showLegend?: boolean | undefined;
}

/** 构建双向对比柱图（Bidirectional Bar）ECharts 预设配置。 */
export function createBidirectionalBarOption(
  input: EChartsBidirectionalBarPresetInput,
): EChartsCoreOption {
  const showLegend = input.showLegend ?? true;
  return {
    ...(input.title ? { title: { text: input.title, left: 'left' } } : {}),
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'shadow' },
    },
    legend: showLegend ? { show: true, bottom: 0 } : { show: false },
    grid: buildGrid(Boolean(input.title), showLegend),
    xAxis: {
      type: 'value',
      axisLabel: {
        formatter: (value: number) => String(Math.abs(value)),
      },
    },
    yAxis: {
      type: 'category',
      axisTick: { show: false },
      data: input.categories,
    },
    series: [
      {
        name: input.positiveName,
        type: 'bar',
        stack: 'bidirectional',
        itemStyle: {
          ...(input.positiveColor ? { color: input.positiveColor } : {}),
          borderRadius: [0, 4, 4, 0],
        },
        data: input.positiveData.map((v) => Math.abs(v)),
      },
      {
        name: input.negativeName,
        type: 'bar',
        stack: 'bidirectional',
        itemStyle: {
          ...(input.negativeColor ? { color: input.negativeColor } : {}),
          borderRadius: [4, 0, 0, 4],
        },
        data: input.negativeData.map((v) => -Math.abs(v)),
      },
    ],
  };
}

export interface EChartsWordCloudDatum {
  name: string;
  value: number;
  color?: string | undefined;
}

export interface EChartsWordCloudPresetInput {
  data: EChartsWordCloudDatum[];
  title?: string | undefined;
  minFontSize?: number | undefined;
  maxFontSize?: number | undefined;
}

/** 构建词云（WordCloud）ECharts 预设配置（螺旋分布散点文本渲染，零外部插件依赖）。 */
export function createWordCloudOption(input: EChartsWordCloudPresetInput): EChartsCoreOption {
  const tokens = resolveSvadminEChartsTokens('auto');
  const minFont = input.minFontSize ?? 12;
  const maxFont = input.maxFontSize ?? 32;
  const sorted = [...input.data].sort((a, b) => b.value - a.value);
  const values = sorted.map((d) => d.value);
  const minV = values.length > 0 ? Math.min(...values) : 0;
  const maxV = values.length > 0 ? Math.max(...values, minV + 1) : 100;
  const span = Math.max(1e-6, maxV - minV);

  const points = sorted.map((item, idx) => {
    const ratio = (item.value - minV) / span;
    const fontSize = Math.round(minFont + ratio * (maxFont - minFont));
    const angle = idx * 0.72;
    const radius = idx === 0 ? 0 : Math.min(42, 7 + Math.sqrt(idx) * 8.5);
    const x = Math.max(8, Math.min(92, 50 + radius * Math.cos(angle)));
    const y = Math.max(10, Math.min(90, 50 + radius * 0.72 * Math.sin(angle)));
    const color = item.color ?? tokens.palette[idx % tokens.palette.length] ?? tokens.primary;
    return {
      name: item.name,
      value: [Number(x.toFixed(2)), Number(y.toFixed(2)), item.value],
      label: {
        show: true,
        formatter: item.name,
        position: 'inside',
        fontSize,
        fontWeight: ratio > 0.65 ? 700 : 500,
        color,
      },
    };
  });

  return {
    ...(input.title ? { title: { text: input.title, left: 'left' } } : {}),
    tooltip: { trigger: 'item' },
    xAxis: { show: false, min: 0, max: 100 },
    yAxis: { show: false, min: 0, max: 100 },
    grid: { top: input.title ? 40 : 8, right: 8, bottom: 8, left: 8 },
    series: [
      {
        type: 'scatter',
        symbolSize: 0,
        data: points,
      },
    ],
  };
}

export interface EChartsGeoEffectScatterDatum {
  name: string;
  lng: number;
  lat: number;
  value: number;
}

export interface EChartsGeoEffectScatterPresetInput {
  map?: string | undefined;
  data: EChartsGeoEffectScatterDatum[];
  name?: string | undefined;
  title?: string | undefined;
  roam?: boolean | undefined;
  symbolSize?: number | ((val: number[]) => number) | undefined;
  color?: string | undefined;
}

/** 构建地理脉冲散点图（Geo EffectScatter）ECharts 预设配置。 */
export function createGeoEffectScatterOption(
  input: EChartsGeoEffectScatterPresetInput,
): EChartsCoreOption {
  const tokens = resolveSvadminEChartsTokens('auto');
  return {
    ...(input.title ? { title: { text: input.title, left: 'left' } } : {}),
    tooltip: { trigger: 'item' },
    geo: {
      map: input.map ?? 'world',
      roam: input.roam ?? true,
      itemStyle: {
        areaColor: tokens.splitLine,
        borderColor: tokens.border,
      },
      emphasis: {
        itemStyle: { areaColor: tokens.border },
      },
    },
    series: [
      {
        name: input.name ?? input.title ?? 'Hotspots',
        type: 'effectScatter',
        coordinateSystem: 'geo',
        showEffectOn: 'render',
        rippleEffect: { brushType: 'stroke', scale: 3 },
        symbolSize: input.symbolSize ?? 12,
        itemStyle: { color: input.color ?? tokens.primary },
        data: input.data.map((d) => ({
          name: d.name,
          value: [d.lng, d.lat, d.value],
        })),
      },
    ],
  };
}

export interface EChartsThemeRiverPresetInput {
  /** Each item is [date, value, seriesName]. */
  data: Array<[string | number, number, string]>;
  title?: string | undefined;
  axisType?: 'time' | 'value' | 'category' | undefined;
  showLegend?: boolean | undefined;
}

/** 构建主题河流图（ThemeRiver）ECharts 预设配置。 */
export function createThemeRiverOption(input: EChartsThemeRiverPresetInput): EChartsCoreOption {
  const showLegend = input.showLegend ?? true;
  const legendData = Array.from(new Set(input.data.map((d) => d[2])));
  return {
    ...(input.title ? { title: { text: input.title, left: 'left' } } : {}),
    tooltip: { trigger: 'axis', axisPointer: { type: 'line' } },
    legend: showLegend ? { show: true, bottom: 0, data: legendData } : { show: false },
    singleAxis: {
      top: input.title ? 48 : 24,
      bottom: showLegend ? 44 : 24,
      type: input.axisType ?? 'time',
    },
    series: [
      {
        type: 'themeRiver',
        emphasis: { itemStyle: { shadowBlur: 12, shadowColor: 'rgba(0, 0, 0, 0.2)' } },
        data: input.data,
      },
    ],
  };
}
