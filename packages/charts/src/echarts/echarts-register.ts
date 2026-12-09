import {
  init as defaultInit,
  registerMap as defaultRegisterMap,
  registerTheme as defaultRegisterTheme,
  use as defaultUse,
  type EChartsCoreOption,
  type EChartsInitOpts,
  type EChartsType,
} from 'echarts/core';
import {
  CHINA_GEO_FEATURES,
  WORLD_GEO_FEATURES,
  featuresToGeoJsonCollection,
} from '../components/geo-maps.js';
import {
  BarChart,
  BoxplotChart,
  CandlestickChart,
  CustomChart,
  EffectScatterChart,
  FunnelChart,
  GaugeChart,
  GraphChart,
  HeatmapChart,
  LineChart,
  MapChart,
  ParallelChart,
  PictorialBarChart,
  PieChart,
  RadarChart,
  SankeyChart,
  ScatterChart,
  SunburstChart,
  ThemeRiverChart,
  TreemapChart,
} from 'echarts/charts';
import {
  AriaComponent,
  BrushComponent,
  CalendarComponent,
  DataZoomComponent,
  DatasetComponent,
  GeoComponent,
  GridComponent,
  LegendComponent,
  MarkAreaComponent,
  MarkLineComponent,
  MarkPointComponent,
  ParallelComponent,
  PolarComponent,
  RadarComponent,
  TitleComponent,
  ToolboxComponent,
  TooltipComponent,
  TransformComponent,
  VisualMapComponent,
} from 'echarts/components';
import { LegacyGridContainLabel } from 'echarts/features';
import { CanvasRenderer, SVGRenderer } from 'echarts/renderers';
import {
  createSvadminEChartsTheme,
  registerSvadminEChartsTheme,
  type EChartsThemeRegistrar,
  type SvadminThemeMode,
} from './svadmin-echarts-theme.js';

export type EChartsModulesInput = Parameters<typeof defaultUse>[0];

export interface EChartsNamespaceLike extends EChartsThemeRegistrar {
  init: (
    dom?: HTMLElement | null,
    theme?: string | Record<string, unknown> | null,
    opts?: EChartsInitOpts,
  ) => EChartsType;
  use?: ((ext: EChartsModulesInput) => void) | undefined;
  connect?: ((group: string | EChartsType[]) => string) | undefined;
  registerMap?: typeof defaultRegisterMap | undefined;
}

export const registerMap = defaultRegisterMap;

let builtinGeoMapsRegistered = false;

/** 注册内置 `world` 与 `china` 矢量地理地图数据到 ECharts（幂等）。 */
export function registerBuiltinGeoMaps(
  customRegisterMap?: typeof defaultRegisterMap,
): void {
  if (!customRegisterMap && builtinGeoMapsRegistered) return;
  const reg = customRegisterMap ?? defaultRegisterMap;
  const worldGeoJson = featuresToGeoJsonCollection(WORLD_GEO_FEATURES);
  const chinaGeoJson = featuresToGeoJsonCollection(CHINA_GEO_FEATURES);
  reg('world', worldGeoJson as unknown as Parameters<typeof defaultRegisterMap>[1]);
  reg('china', chinaGeoJson as unknown as Parameters<typeof defaultRegisterMap>[1]);
  if (!customRegisterMap) {
    builtinGeoMapsRegistered = true;
  }
}

/** 判断 option 是否引用内置 `world` / `china` 地理地图。 */
export function optionNeedsBuiltinGeoMaps(option: EChartsCoreOption | undefined | null): boolean {
  if (!option || typeof option !== 'object') return false;
  const rec = option as Record<string, unknown>;
  const checkMap = (val: unknown) => val === 'world' || val === 'china';
  const rawGeo = rec['geo'];
  const geoList = Array.isArray(rawGeo) ? rawGeo : rawGeo ? [rawGeo] : [];
  for (const g of geoList) {
    if (g && typeof g === 'object' && checkMap((g as Record<string, unknown>)['map'])) {
      return true;
    }
  }
  const rawSeries = rec['series'];
  const seriesList = Array.isArray(rawSeries) ? rawSeries : rawSeries ? [rawSeries] : [];
  for (const s of seriesList) {
    if (s && typeof s === 'object' && checkMap((s as Record<string, unknown>)['map'])) {
      return true;
    }
  }
  return false;
}

const DEFAULT_ECHARTS_EXTENSIONS: EChartsModulesInput = [
  LineChart,
  BarChart,
  PieChart,
  RadarChart,
  FunnelChart,
  GaugeChart,
  HeatmapChart,
  ScatterChart,
  GridComponent,
  TooltipComponent,
  LegendComponent,
  TitleComponent,
  DatasetComponent,
  TransformComponent,
  DataZoomComponent,
  BrushComponent,
  VisualMapComponent,
  ToolboxComponent,
  MarkLineComponent,
  MarkPointComponent,
  MarkAreaComponent,
  PolarComponent,
  RadarComponent,
  AriaComponent,
  CanvasRenderer,
  SVGRenderer,
  LegacyGridContainLabel,
];

let defaultsRegistered = false;
let extendedRegistered = false;

const EXTENDED_ECHARTS_EXTENSIONS: EChartsModulesInput = [
  CandlestickChart,
  BoxplotChart,
  SankeyChart,
  TreemapChart,
  SunburstChart,
  GraphChart,
  ParallelChart,
  MapChart,
  PictorialBarChart,
  EffectScatterChart,
  ThemeRiverChart,
  CustomChart,
  GeoComponent,
  CalendarComponent,
  ParallelComponent,
];

const EXTENDED_SERIES_TYPE_SET = new Set<string>([
  'candlestick',
  'boxplot',
  'sankey',
  'treemap',
  'sunburst',
  'graph',
  'parallel',
  'map',
  'pictorialBar',
  'effectScatter',
  'themeRiver',
  'custom',
]);

/** 判断 ECharts option 是否包含需要按需自动注册的扩展系列或坐标组件。 */
export function optionNeedsExtendedRegistration(option: EChartsCoreOption | undefined | null): boolean {
  if (!option || typeof option !== 'object') return false;
  const rec = option as Record<string, unknown>;
  if (rec['calendar'] !== undefined || rec['geo'] !== undefined || rec['parallel'] !== undefined || rec['parallelAxis'] !== undefined) {
    return true;
  }
  const rawSeries = rec['series'];
  const seriesList = Array.isArray(rawSeries) ? rawSeries : rawSeries ? [rawSeries] : [];
  for (const item of seriesList) {
    if (item && typeof item === 'object') {
      const seriesType = (item as Record<string, unknown>)['type'];
      if (typeof seriesType === 'string' && EXTENDED_SERIES_TYPE_SET.has(seriesType)) {
        return true;
      }
    }
  }
  return false;
}

/** 注册 SVAdmin 常用图表、组件与渲染器，避免按需树摇场景下忘记注册导致运行时崩溃。 */
export function registerDefaultEChartsComponents(
  useFn?: (ext: EChartsModulesInput) => void,
): void {
  if (useFn) {
    useFn(DEFAULT_ECHARTS_EXTENSIONS);
    return;
  }
  if (defaultsRegistered) return;
  defaultUse(DEFAULT_ECHARTS_EXTENSIONS);
  defaultsRegistered = true;
}

/** 注册扩展 ECharts 图表与组件（K 线、箱线、桑基、矩形树、旭日、关系、平行坐标、地图与日历）。 */
export function registerExtendedEChartsComponents(
  useFn?: (ext: EChartsModulesInput) => void,
): void {
  if (useFn) {
    useFn(EXTENDED_ECHARTS_EXTENSIONS);
    return;
  }
  if (extendedRegistered) return;
  defaultUse(EXTENDED_ECHARTS_EXTENSIONS);
  extendedRegistered = true;
}

/** 注册完整（默认 + 扩展）ECharts 图表与组件集合，确保复杂图表类型开箱即用。 */
export function ensureExtendedEChartsRegistered(
  useFn?: (ext: EChartsModulesInput) => void,
): void {
  registerDefaultEChartsComponents(useFn);
  registerExtendedEChartsComponents(useFn);
}

/**
 * 安全自动注册 ECharts 模块：
 * - 若传入自定义 `modules`，仅补充基础渲染器并按需注册；
 * - 若未传入 `modules`，自动调用 `registerDefaultEChartsComponents` 确保内置预设开箱即用。
 */
export function ensureEChartsModulesRegistered(
  useFn?: (ext: EChartsModulesInput) => void,
  modules?: EChartsModulesInput,
  skipDefaultFallback = false,
): void {
  if (modules) {
    if (useFn) {
      useFn(modules);
    } else {
      defaultUse([
        CanvasRenderer,
        SVGRenderer,
        LegacyGridContainLabel,
      ]);
      defaultUse(modules);
    }
    return;
  }
  if (skipDefaultFallback) return;
  registerDefaultEChartsComponents(useFn);
}

export interface RenderEChartToSVGOptions {
  option: EChartsCoreOption;
  width?: number | undefined;
  height?: number | undefined;
  theme?: string | Record<string, unknown> | undefined;
  mode?: SvadminThemeMode | undefined;
  echartsModules?: EChartsModulesInput | undefined;
  echartsInstance?: EChartsNamespaceLike | undefined;
}

/**
 * 使用 ECharts 官方 SSR 模式在服务端直接生成 SVG 字符串（无需 DOM / Canvas）。
 */
export function renderEChartToSVGString(opts: RenderEChartToSVGOptions): string {
  const {
    option,
    width = 600,
    height = 320,
    theme = 'svadmin',
    mode = 'light',
    echartsModules,
    echartsInstance,
  } = opts;

  const customNs = echartsInstance;
  ensureEChartsModulesRegistered(
    customNs?.use,
    echartsModules,
    Boolean(customNs && !customNs.use),
  );
  if (!echartsModules && optionNeedsExtendedRegistration(option) && (!customNs || customNs.use)) {
    ensureExtendedEChartsRegistered(customNs?.use);
  }
  if (optionNeedsBuiltinGeoMaps(option) && (!customNs || customNs.registerMap)) {
    registerBuiltinGeoMaps(customNs?.registerMap);
  }

  let resolvedTheme: string | Record<string, unknown> | null | undefined = theme;
  if (theme === 'svadmin') {
    const registerFn = customNs
      ? (name: string, obj: Record<string, unknown>) => customNs.registerTheme(name, obj)
      : (name: string, obj: Record<string, unknown>) => defaultRegisterTheme(name, obj);
    const themeObj = registerSvadminEChartsTheme({ registerTheme: registerFn }, 'svadmin', mode);
    resolvedTheme = customNs ? 'svadmin' : (themeObj as unknown as Record<string, unknown>);
  } else if (theme === undefined) {
    resolvedTheme = createSvadminEChartsTheme(mode) as unknown as Record<string, unknown>;
  }

  const chart = (customNs?.init ?? defaultInit)(null, resolvedTheme, {
    renderer: 'svg',
    ssr: true,
    width,
    height,
  });

  try {
    chart.setOption(option);
    if (typeof (chart as unknown as { renderToSVGString?: unknown }).renderToSVGString === 'function') {
      return chart.renderToSVGString();
    }
    return '';
  } finally {
    chart.dispose();
  }
}
