import { getContext, setContext, type Component, type Snippet } from 'svelte';
import { CHART_PALETTE } from './chart-utils.js';

export interface ChartThemeColors {
  light: string;
  dark: string;
}

export interface ChartConfigEntry {
  label?: string | undefined;
  icon?: Component<Record<string, unknown>> | Snippet | undefined;
  color?: string | undefined;
  theme?: ChartThemeColors | undefined;
}

export type ChartConfig = Record<string, ChartConfigEntry>;

export const CHART_CONFIG_CONTEXT_KEY = Symbol.for('svadmin-chart-config');

interface ChartConfigContextBox {
  readonly current: ChartConfig;
}

function isContextBox(value: unknown): value is ChartConfigContextBox {
  return typeof value === 'object' && value !== null && 'current' in value;
}

/** 将系列键名清洗为安全的 CSS 自定义属性片段（`--color-<key>`）。 */
export function sanitizeChartCssKey(key: string): string {
  const sanitized = key.replace(/[^a-zA-Z0-9_-]/g, '-').replace(/^-+|-+$/g, '');
  return sanitized || 'series';
}

function sanitizeCssValue(value: string): string {
  return value.replace(/[<>;"'\\{}]/g, '').trim();
}

/** 构造规范化的图表系列配置映射。 */
export function createSvadminChartConfig(config: ChartConfig): ChartConfig {
  const normalized: ChartConfig = {};
  for (const [key, entry] of Object.entries(config)) {
    if (!entry) continue;
    normalized[key] = { ...entry };
  }
  return normalized;
}

/** 根据配置或回退调色板解析系列颜色（优先返回主题 CSS 变量或显式色值）。 */
export function resolveChartSeriesColor(
  config: ChartConfig | undefined,
  key: string,
  index = 0,
): string {
  const entry = config?.[key];
  if (entry?.color || entry?.theme) {
    return `var(--color-${sanitizeChartCssKey(key)}, ${entry.color ?? entry.theme?.light ?? CHART_PALETTE[index % CHART_PALETTE.length] ?? 'var(--primary)'})`;
  }
  return CHART_PALETTE[index % CHART_PALETTE.length] ?? 'var(--primary)';
}

/** 在组件上下文中注入图表系列配置（支持静态对象或响应式 getter）。 */
export function setChartConfigContext(config: ChartConfig | (() => ChartConfig)): ChartConfig {
  if (typeof config === 'function') {
    const box: ChartConfigContextBox = {
      get current() {
        return config();
      },
    };
    setContext(CHART_CONFIG_CONTEXT_KEY, box);
    return box.current;
  }
  setContext(CHART_CONFIG_CONTEXT_KEY, config);
  return config;
}

/** 从组件树上下文安全读取图表系列配置。 */
export function getChartConfigContext(): ChartConfig | undefined {
  try {
    const raw = getContext<ChartConfig | ChartConfigContextBox | undefined>(CHART_CONFIG_CONTEXT_KEY);
    if (!raw) return undefined;
    return isContextBox(raw) ? raw.current : raw;
  } catch {
    return undefined;
  }
}

/**
 * 在组件初始化阶段捕获上下文盒子并返回惰性读取器，避免在 `$derived` 中直接调用 `getContext()`。
 */
export function getChartConfigResolver(): () => ChartConfig | undefined {
  try {
    const raw = getContext<ChartConfig | ChartConfigContextBox | undefined>(CHART_CONFIG_CONTEXT_KEY);
    if (!raw) return () => undefined;
    return isContextBox(raw) ? () => raw.current : () => raw;
  } catch {
    return () => undefined;
  }
}

/** 根据 ChartConfig 解析系列展示标签，无配置时回退原名称。 */
export function resolveChartSeriesLabel(
  config: ChartConfig | undefined,
  key: string,
  fallback?: string,
): string {
  return config?.[key]?.label ?? fallback ?? key;
}

export interface ChartBrushContextValue {
  readonly range?: [number, number] | null | undefined;
  readonly visibleData?: readonly unknown[] | undefined;
  onBrushChange?: ((range: [number, number] | null) => void) | undefined;
  registerInnerSlider?: (() => () => void) | undefined;
}

export const CHART_BRUSH_CONTEXT_KEY = 'svadmin-chart-brush';

/** 从外层容器上下文安全读取 `'svadmin-chart-brush'` 刷选状态。 */
export function getChartBrushContext(): ChartBrushContextValue | undefined {
  try {
    return getContext<ChartBrushContextValue | undefined>(CHART_BRUSH_CONTEXT_KEY);
  } catch {
    return undefined;
  }
}

/** 为 `[data-chart="..."]` 生成含亮/暗色主题切换规则的 CSS 样式文本。 */
export function buildChartThemeCss(chartId: string, config: ChartConfig): string {
  const safeId = sanitizeChartCssKey(chartId);
  const lightVars: string[] = [];
  const darkVars: string[] = [];

  for (const [key, entry] of Object.entries(config)) {
    if (!entry) continue;
    const varName = `--color-${sanitizeChartCssKey(key)}`;
    const lightColor = entry.theme?.light ?? entry.color;
    const darkColor = entry.theme?.dark ?? entry.color;
    if (lightColor) lightVars.push(`${varName}: ${sanitizeCssValue(lightColor)};`);
    if (darkColor) darkVars.push(`${varName}: ${sanitizeCssValue(darkColor)};`);
  }

  const rules: string[] = [];
  if (lightVars.length > 0) {
    rules.push(`[data-chart="${safeId}"] { ${lightVars.join(' ')} }`);
  }
  if (darkVars.length > 0) {
    rules.push(
      `.dark [data-chart="${safeId}"], [data-theme="dark"] [data-chart="${safeId}"], [data-chart="${safeId}"][data-chart-theme="dark"] { ${darkVars.join(' ')} }`,
    );
  }
  return rules.join('\n');
}

/** 生成内联 `--color-*` CSS 变量字符串（用于 SSR 及直接 style 属性读取）。 */
export function buildChartInlineStyle(config: ChartConfig, theme: 'light' | 'dark' = 'light'): string {
  const declarations: string[] = [];
  for (const [key, entry] of Object.entries(config)) {
    if (!entry) continue;
    const color = theme === 'dark' ? (entry.theme?.dark ?? entry.color) : (entry.theme?.light ?? entry.color);
    if (!color) continue;
    declarations.push(`--color-${sanitizeChartCssKey(key)}: ${sanitizeCssValue(color)}`);
  }
  return declarations.join('; ');
}

/**
 * 经过暗色表面（`#0f172a`）APCA 感知明度校准（`|Lc| >= 58`）的 8 色分类调色板，
 * 避免暗黑模式下深蓝/深紫系列与深色卡片底色融为一体或高饱和荧光刺眼。
 */
export const DARK_SAFE_CHART_PALETTE: readonly string[] = [
  '#60a5fa',
  '#34d399',
  '#fbbf24',
  '#c084fc',
  '#38bdf8',
  '#fb7185',
  '#a3e635',
  '#f472b6',
] as const;

export interface AdaptiveDarkChartConfigOptions {
  readonly lightPalette?: readonly string[] | undefined;
  readonly darkPalette?: readonly string[] | undefined;
  readonly labels?: Readonly<Record<string, string>> | undefined;
}

/**
 * 为多系列图表一键构建亮/暗双模式自适应 `ChartConfig`（自动绑定 `theme.light` 与高可读度 `theme.dark`）。
 */
export function buildAdaptiveDarkChartConfig(
  seriesKeys: readonly string[],
  options?: AdaptiveDarkChartConfigOptions,
): ChartConfig {
  const lightPal = options?.lightPalette && options.lightPalette.length > 0 ? options.lightPalette : CHART_PALETTE;
  const darkPal = options?.darkPalette && options.darkPalette.length > 0 ? options.darkPalette : DARK_SAFE_CHART_PALETTE;
  const out: ChartConfig = {};
  seriesKeys.forEach((key, idx) => {
    const light = lightPal[idx % lightPal.length] ?? '#2563eb';
    const dark = darkPal[idx % darkPal.length] ?? '#60a5fa';
    const label = options?.labels?.[key];
    out[key] = {
      ...(label !== undefined ? { label } : {}),
      theme: { light, dark },
    };
  });
  return out;
}
