/** 企业级扁平图表调色板（亮色 / 暗色模式），与 @svadmin/ui 语义令牌一致。 */
export const SVADMIN_CHART_PALETTE_LIGHT = [
  '#165DFF',
  '#14C9C9',
  '#00B42A',
  '#FF7D00',
  '#722ED1',
  '#3491FA',
  '#F53F3F',
  '#86909C',
] as const;

export const SVADMIN_CHART_PALETTE_DARK = [
  '#3C7EFF',
  '#14C9C9',
  '#27C346',
  '#FF9A2E',
  '#A871E3',
  '#57A9FB',
  '#F76965',
  '#A9AEB8',
] as const;

export const SVADMIN_CHART_PALETTE = SVADMIN_CHART_PALETTE_LIGHT;

export type SvadminThemeMode = 'light' | 'dark' | 'auto';

export interface SvadminEChartsPaletteTokens {
  mode: 'light' | 'dark';
  palette: string[];
  primary: string;
  textPrimary: string;
  textSecondary: string;
  textMuted: string;
  border: string;
  splitLine: string;
  surface: string;
  tooltipBg: string;
  tooltipBorder: string;
  loadingMask: string;
}

export interface SvadminEChartsTheme {
  color: string[];
  backgroundColor: string;
  textStyle: {
    color: string;
    fontFamily: string;
  };
  title: {
    textStyle: { color: string; fontSize: number; fontWeight: number };
    subtextStyle: { color: string; fontSize: number };
  };
  legend: {
    textStyle: { color: string; fontSize: number };
    pageTextStyle: { color: string };
  };
  tooltip: {
    backgroundColor: string;
    borderColor: string;
    borderWidth: number;
    textStyle: { color: string; fontSize: number };
  };
  grid: {
    top: number;
    right: number;
    bottom: number;
    left: number;
    outerBoundsMode: 'same';
    outerBoundsContain: 'axisLabel';
  };
  categoryAxis: {
    axisLine: { show: boolean; lineStyle: { color: string } };
    axisTick: { show: boolean; lineStyle: { color: string } };
    axisLabel: { color: string; fontSize: number };
    splitLine: { show: boolean; lineStyle: { color: string; type: 'dashed' } };
  };
  valueAxis: {
    axisLine: { show: boolean; lineStyle: { color: string } };
    axisTick: { show: boolean };
    axisLabel: { color: string; fontSize: number };
    splitLine: { show: boolean; lineStyle: { color: string; type: 'dashed' } };
  };
  radar: {
    axisName: { color: string; fontSize: number };
    splitLine: { lineStyle: { color: string } };
    splitArea: { show: boolean };
    axisLine: { lineStyle: { color: string } };
  };
  line: {
    symbolSize: number;
    lineStyle: { width: number };
  };
  bar: {
    barMaxWidth: number;
    itemStyle: { borderRadius: [number, number, number, number] };
  };
  pie: {
    itemStyle: { borderColor: string; borderWidth: number };
    label: { color: string; fontSize: number };
  };
  scatter: {
    symbolSize: number;
  };
}

export interface EChartsThemeRegistrar {
  registerTheme: (name: string, theme: Record<string, unknown>) => void;
}

/** 解析当前激活的明暗色模式（兼容 `.dark` 与 `[data-color-scheme="dark"]`）。 */
export function resolveEChartsColorMode(mode: SvadminThemeMode = 'auto'): 'light' | 'dark' {
  if (mode === 'light' || mode === 'dark') return mode;
  if (typeof document === 'undefined') return 'light';
  const root = document.documentElement;
  const scheme = root.getAttribute('data-color-scheme');
  if (scheme === 'dark') return 'dark';
  if (scheme === 'light') return 'light';
  if (root.classList.contains('dark')) return 'dark';
  if (root.classList.contains('light')) return 'light';
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  }
  return 'light';
}

function readCssVar(style: CSSStyleDeclaration | null, names: readonly string[], fallback: string): string {
  if (!style) return fallback;
  for (const name of names) {
    const val = style.getPropertyValue(name).trim();
    if (val) return val;
  }
  return fallback;
}

/** 从 DOM CSS 变量解析 SVAdmin ECharts 语义令牌，带明暗模式安全回退。 */
export function resolveSvadminEChartsTokens(mode: SvadminThemeMode = 'auto'): SvadminEChartsPaletteTokens {
  const resolvedMode = resolveEChartsColorMode(mode);
  const isDark = resolvedMode === 'dark';
  const defaults = isDark ? SVADMIN_CHART_PALETTE_DARK : SVADMIN_CHART_PALETTE_LIGHT;

  const style =
    typeof document !== 'undefined' && typeof getComputedStyle === 'function'
      ? getComputedStyle(document.documentElement)
      : null;

  const c1 = readCssVar(style, ['--color-chart-1', '--chart-1', '--color-primary-6', '--primary'], defaults[0]);
  const c2 = readCssVar(style, ['--color-chart-2', '--chart-2'], defaults[1]);
  const c3 = readCssVar(style, ['--color-chart-3', '--chart-3'], defaults[2]);
  const c4 = readCssVar(style, ['--color-chart-4', '--chart-4'], defaults[3]);
  const c5 = readCssVar(style, ['--color-chart-5', '--chart-5'], defaults[4]);

  return {
    mode: resolvedMode,
    palette: [c1, c2, c3, c4, c5, defaults[5], defaults[6], defaults[7]],
    primary: c1,
    textPrimary: readCssVar(style, ['--color-text-1', '--foreground'], isDark ? '#E6E6E6' : '#1D2129'),
    textSecondary: readCssVar(style, ['--color-text-2', '--muted-foreground'], isDark ? '#B3B3B3' : '#4E5969'),
    textMuted: readCssVar(style, ['--color-text-3', '--svadmin-text-3'], isDark ? '#8C8C8E' : '#86909C'),
    border: readCssVar(style, ['--color-border-2', '--border'], isDark ? '#484849' : '#E5E6EB'),
    splitLine: readCssVar(style, ['--color-border-1', '--svadmin-fill-2'], isDark ? '#2E2E30' : '#F2F3F5'),
    surface: readCssVar(style, ['--color-bg-1', '--card'], isDark ? '#232324' : '#FFFFFF'),
    tooltipBg: readCssVar(style, ['--color-bg-popup', '--popover'], isDark ? '#373739' : '#FFFFFF'),
    tooltipBorder: readCssVar(style, ['--color-border-2', '--border'], isDark ? '#484849' : '#E5E6EB'),
    loadingMask: isDark ? 'rgba(23, 23, 26, 0.72)' : 'rgba(255, 255, 255, 0.76)',
  };
}

/** 创建匹配 SVAdmin 语义设计令牌的 ECharts 主题配置。 */
export function createSvadminEChartsTheme(mode: SvadminThemeMode = 'auto'): SvadminEChartsTheme {
  const tokens = resolveSvadminEChartsTokens(mode);
  return {
    color: tokens.palette,
    backgroundColor: 'transparent',
    textStyle: {
      color: tokens.textPrimary,
      fontFamily: 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
    },
    title: {
      textStyle: { color: tokens.textPrimary, fontSize: 14, fontWeight: 600 },
      subtextStyle: { color: tokens.textSecondary, fontSize: 12 },
    },
    legend: {
      textStyle: { color: tokens.textSecondary, fontSize: 12 },
      pageTextStyle: { color: tokens.textSecondary },
    },
    tooltip: {
      backgroundColor: tokens.tooltipBg,
      borderColor: tokens.tooltipBorder,
      borderWidth: 1,
      textStyle: { color: tokens.textPrimary, fontSize: 12 },
    },
    grid: {
      top: 36,
      right: 16,
      bottom: 28,
      left: 16,
      outerBoundsMode: 'same',
      outerBoundsContain: 'axisLabel',
    },
    categoryAxis: {
      axisLine: { show: true, lineStyle: { color: tokens.border } },
      axisTick: { show: false, lineStyle: { color: tokens.border } },
      axisLabel: { color: tokens.textSecondary, fontSize: 11 },
      splitLine: { show: false, lineStyle: { color: tokens.splitLine, type: 'dashed' } },
    },
    valueAxis: {
      axisLine: { show: false, lineStyle: { color: tokens.border } },
      axisTick: { show: false },
      axisLabel: { color: tokens.textSecondary, fontSize: 11 },
      splitLine: { show: true, lineStyle: { color: tokens.splitLine, type: 'dashed' } },
    },
    radar: {
      axisName: { color: tokens.textSecondary, fontSize: 11 },
      splitLine: { lineStyle: { color: tokens.border } },
      splitArea: { show: false },
      axisLine: { lineStyle: { color: tokens.border } },
    },
    line: {
      symbolSize: 6,
      lineStyle: { width: 2 },
    },
    bar: {
      barMaxWidth: 36,
      itemStyle: { borderRadius: [3, 3, 0, 0] },
    },
    pie: {
      itemStyle: { borderColor: tokens.surface, borderWidth: 2 },
      label: { color: tokens.textSecondary, fontSize: 12 },
    },
    scatter: {
      symbolSize: 9,
    },
  };
}

/** 向指定的 ECharts 实例注册 SVAdmin 主题并返回生成的主题对象。 */
export function registerSvadminEChartsTheme(
  echartsInstance: EChartsThemeRegistrar,
  name = 'svadmin',
  mode: SvadminThemeMode = 'auto',
): SvadminEChartsTheme {
  const theme = createSvadminEChartsTheme(mode);
  echartsInstance.registerTheme(name, theme as unknown as Record<string, unknown>);
  return theme;
}
