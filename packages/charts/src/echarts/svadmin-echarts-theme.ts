import { version as echartsVersion } from 'echarts/core';

const ECHARTS_MAJOR_VERSION = Number.parseInt(echartsVersion, 10) || 5;
export const IS_ECHARTS_6_OR_NEWER = ECHARTS_MAJOR_VERSION >= 6;

/** 企业级扁平图表调色板（亮色 / 暗色模式），与 @svadmin/ui 语义令牌一致。 */
export const SVADMIN_CHART_PALETTE_LIGHT = [
  '#165DFF',
  '#14C9C9',
  '#00B42A',
  '#FF7D00',
  '#722ED1',
  '#3491FA',
  '#F53F3F',
  '#F7BA1E',
  '#9FDB1D',
  '#D91AD9',
] as const;

export const SVADMIN_CHART_PALETTE_DARK = [
  '#3C7EFF',
  '#14C9C9',
  '#27C346',
  '#FF9A2E',
  '#A871E3',
  '#57A9FB',
  '#F76965',
  '#F9CC45',
  '#B5E24D',
  '#E13EDB',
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
  success: string;
  danger: string;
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
    containLabel?: boolean;
    outerBoundsMode?: 'same';
    outerBoundsContain?: 'axisLabel';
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

function clamp01(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, value));
}

function parseCssAngleDeg(token: string): number | null {
  const lower = token.trim().toLowerCase();
  if (lower === 'none') return 0;
  const match = /^([+-]?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?)(deg|rad|grad|turn)?$/i.exec(lower);
  if (!match) return null;
  const num = Number.parseFloat(match[1] ?? '');
  if (!Number.isFinite(num)) return null;
  const unit = match[2] ?? 'deg';
  switch (unit) {
    case 'rad':
      return (num * 180) / Math.PI;
    case 'grad':
      return num * 0.9;
    case 'turn':
      return num * 360;
    default:
      return num;
  }
}

function parseOklchComponent(token: string, percentScale: number): number | null {
  const lower = token.trim().toLowerCase();
  if (lower === 'none') return 0;
  if (lower.endsWith('%')) {
    const n = Number.parseFloat(lower.slice(0, -1));
    return Number.isFinite(n) ? (n / 100) * percentScale : null;
  }
  const n = Number.parseFloat(lower);
  return Number.isFinite(n) ? n : null;
}

function linearSrgbToChannel(linear: number): number {
  const clamped = clamp01(linear);
  const gamma =
    clamped <= 0.0031308
      ? 12.92 * clamped
      : 1.055 * Math.pow(clamped, 1 / 2.4) - 0.055;
  return Math.round(clamp01(gamma) * 255);
}

/**
 * 将 CSS Color 4 `oklch(...)` 字符串转换为 Canvas 2D / ECharts 兼容的 `rgb(...)` 或 `rgba(...)`。
 * 若输入不是有效的 `oklch(...)` 语法，则返回 null。
 */
export function oklchToRgbString(input: string): string | null {
  const match = /^oklch\(\s*([^)]+?)\s*\)$/i.exec(input.trim());
  if (!match) return null;
  const body = match[1] ?? '';
  const slashParts = body.split('/');
  if (slashParts.length > 2) return null;

  const channelTokens = (slashParts[0] ?? '').trim().split(/\s+/);
  if (channelTokens.length !== 3) return null;

  const L = parseOklchComponent(channelTokens[0] ?? '', 1);
  const C = parseOklchComponent(channelTokens[1] ?? '', 0.4);
  const H = parseCssAngleDeg(channelTokens[2] ?? '');
  if (L === null || C === null || H === null) return null;

  let alpha: number | undefined;
  if (slashParts.length === 2) {
    const parsedAlpha = parseOklchComponent(slashParts[1] ?? '', 1);
    if (parsedAlpha === null) return null;
    alpha = clamp01(parsedAlpha);
  }

  const hRad = (H * Math.PI) / 180;
  const a = C * Math.cos(hRad);
  const b = C * Math.sin(hRad);

  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.2914855480 * b;

  const l = l_ * l_ * l_;
  const m = m_ * m_ * m_;
  const s = s_ * s_ * s_;

  const rLin = 4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s;
  const gLin = -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s;
  const bLin = -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s;

  const r = linearSrgbToChannel(rLin);
  const g = linearSrgbToChannel(gLin);
  const bl = linearSrgbToChannel(bLin);

  if (alpha !== undefined && alpha < 1) {
    return `rgba(${r}, ${g}, ${bl}, ${Number(alpha.toFixed(3))})`;
  }
  return `rgb(${r}, ${g}, ${bl})`;
}

/** 规范化任意 CSS 颜色值，自动把 `oklch(...)` 转为 `rgb/rgba(...)` 避免 Canvas 渲染成黑色或透明。 */
export function normalizeEChartsColor(raw: string, fallback = '#165DFF'): string {
  const trimmed = raw.trim();
  if (!trimmed) return fallback;
  if (/^oklch\(/i.test(trimmed)) {
    return oklchToRgbString(trimmed) ?? fallback;
  }
  return trimmed;
}

/** 解析当前激活的明暗色模式（兼容 `.dark`、`[data-theme="dark"]`、`[data-color-scheme="dark"]` 及系统 `prefers-color-scheme`）。 */
export function resolveEChartsColorMode(mode: SvadminThemeMode = 'auto'): 'light' | 'dark' {
  if (mode === 'light' || mode === 'dark') return mode;
  if (typeof document === 'undefined') return 'light';
  const root = document.documentElement;
  const dataTheme = root.getAttribute('data-theme');
  if (dataTheme === 'dark') return 'dark';
  if (dataTheme === 'light') return 'light';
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
  if (!style) return normalizeEChartsColor(fallback, fallback);
  for (const name of names) {
    const val = style.getPropertyValue(name).trim();
    if (val) return normalizeEChartsColor(val, fallback);
  }
  return normalizeEChartsColor(fallback, fallback);
}

function readRawCssVar(style: CSSStyleDeclaration | null, names: readonly string[], fallback: string): string {
  if (!style) return fallback;
  for (const name of names) {
    const val = style.getPropertyValue(name).trim();
    if (val) return val;
  }
  return fallback;
}

/** 从 DOM CSS 变量解析 SVAdmin ECharts 语义令牌，带明暗模式安全回退与 oklch 归一化。 */
export function resolveSvadminEChartsTokens(mode: SvadminThemeMode = 'auto'): SvadminEChartsPaletteTokens {
  const resolvedMode = resolveEChartsColorMode(mode);
  const isDark = resolvedMode === 'dark';
  const defaults = isDark ? SVADMIN_CHART_PALETTE_DARK : SVADMIN_CHART_PALETTE_LIGHT;

  const style =
    typeof document !== 'undefined' && typeof getComputedStyle === 'function'
      ? getComputedStyle(document.documentElement)
      : null;

  const c1 = readCssVar(style, ['--color-chart-1', '--chart-1', '--primary', '--color-primary-6'], defaults[0]);
  const c2 = readCssVar(style, ['--color-chart-2', '--chart-2'], defaults[1]);
  const c3 = readCssVar(style, ['--color-chart-3', '--chart-3'], defaults[2]);
  const c4 = readCssVar(style, ['--color-chart-4', '--chart-4'], defaults[3]);
  const c5 = readCssVar(style, ['--color-chart-5', '--chart-5'], defaults[4]);
  const c6 = readCssVar(style, ['--color-chart-6', '--chart-6'], defaults[5]);
  const c7 = readCssVar(style, ['--color-chart-7', '--chart-7'], defaults[6]);
  const c8 = readCssVar(style, ['--color-chart-8', '--chart-8'], defaults[7]);
  const c9 = readCssVar(style, ['--color-chart-9', '--chart-9'], defaults[8]);
  const c10 = readCssVar(style, ['--color-chart-10', '--chart-10'], defaults[9]);

  return {
    mode: resolvedMode,
    palette: [c1, c2, c3, c4, c5, c6, c7, c8, c9, c10],
    primary: c1,
    textPrimary: readCssVar(style, ['--foreground', '--color-text-1'], isDark ? '#E6E6E6' : '#1D2129'),
    textSecondary: readCssVar(style, ['--muted-foreground', '--color-text-2'], isDark ? '#B3B3B3' : '#4E5969'),
    textMuted: readCssVar(style, ['--svadmin-text-3', '--color-text-3'], isDark ? '#8C8C8E' : '#86909C'),
    border: readCssVar(style, ['--border', '--color-border-2'], isDark ? '#484849' : '#E5E6EB'),
    splitLine: readCssVar(style, ['--svadmin-fill-2', '--color-border-1'], isDark ? '#2E2E30' : '#F2F3F5'),
    surface: readCssVar(style, ['--card', '--color-bg-1'], isDark ? '#232324' : '#FFFFFF'),
    tooltipBg: readCssVar(style, ['--popover', '--color-bg-popup'], isDark ? '#373739' : '#FFFFFF'),
    tooltipBorder: readCssVar(style, ['--border', '--color-border-2'], isDark ? '#484849' : '#E5E6EB'),
    loadingMask: isDark ? 'rgba(23, 23, 26, 0.72)' : 'rgba(255, 255, 255, 0.76)',
    success: readCssVar(style, ['--success', '--color-success'], c3),
    danger: readCssVar(style, ['--destructive', '--danger', '--color-danger'], c7),
  };
}

/** 创建匹配 SVAdmin 语义设计令牌的 ECharts 主题配置（兼容 ECharts 5/6）。 */
export function createSvadminEChartsTheme(mode: SvadminThemeMode = 'auto'): SvadminEChartsTheme {
  const tokens = resolveSvadminEChartsTokens(mode);
  const style =
    typeof document !== 'undefined' && typeof getComputedStyle === 'function'
      ? getComputedStyle(document.documentElement)
      : null;
  const fontFamily = readRawCssVar(
    style,
    ['--font-sans', '--svadmin-font-sans'],
    'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  );
  return {
    color: tokens.palette,
    backgroundColor: 'transparent',
    textStyle: {
      color: tokens.textPrimary,
      fontFamily,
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
      ...(IS_ECHARTS_6_OR_NEWER
        ? { outerBoundsMode: 'same' as const, outerBoundsContain: 'axisLabel' as const }
        : { containLabel: true }),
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
