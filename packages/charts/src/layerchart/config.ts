import type { ChartConfig, ChartConfigEntry } from '../components/chart-config.js';

export interface LayerChartThemePair {
  light: string;
  dark: string;
}

export interface LayerChartConfigItem {
  label?: string | undefined;
  color?: string | undefined;
  theme?: Partial<LayerChartThemePair> | undefined;
  icon?: ChartConfigEntry['icon'] | undefined;
}

export type LayerChartConfig = Record<string, LayerChartConfigItem>;

/** 企业级扁平语义调色板（纯语义设计令牌引用，兼容暗色模式与 Canvas 解析器）。 */
export const LAYERCHART_PALETTE = [
  'var(--chart-1, var(--svadmin-chart-1, var(--primary)))',
  'var(--chart-2, var(--svadmin-chart-2, var(--primary)))',
  'var(--chart-3, var(--svadmin-chart-3, var(--primary)))',
  'var(--chart-4, var(--svadmin-chart-4, var(--primary)))',
  'var(--chart-5, var(--svadmin-chart-5, var(--primary)))',
  'var(--chart-6, var(--svadmin-chart-6, var(--primary)))',
  'var(--chart-7, var(--svadmin-chart-7, var(--primary)))',
  'var(--chart-8, var(--svadmin-chart-8, var(--primary)))',
  'var(--chart-9, var(--svadmin-chart-9, var(--primary)))',
  'var(--chart-10, var(--svadmin-chart-10, var(--primary)))',
] as const;

export const LAYERCHART_CONTEXT_KEY = 'svadmin-layerchart-config';

export interface LayerChartContextValue {
  readonly config: LayerChartConfig;
  readonly isDark: boolean;
  readonly locale?: string | undefined;
  readonly chartId?: string | undefined;
}

/** 将配置键规范化为合法的 CSS 自定义属性后缀。 */
export function sanitizeLayerChartKey(key: string): string {
  const cleaned = key.trim().replace(/[^a-zA-Z0-9_-]/g, '-');
  return cleaned || 'series';
}

/** 创建带类型约束的 LayerChart 系列配置对象。 */
export function createLayerChartConfig<T extends LayerChartConfig>(config: T): T {
  return config;
}

/** 将 LayerChartConfig 桥接为 @svadmin/charts 通用 ChartConfig。 */
export function toChartConfig(config: LayerChartConfig | undefined): ChartConfig {
  if (!config) return {};
  const result: ChartConfig = {};
  for (const [key, item] of Object.entries(config)) {
    if (!item) continue;
    const entry: ChartConfigEntry = {};
    if (item.label !== undefined) entry.label = item.label;
    if (item.color !== undefined) entry.color = item.color;
    if (item.icon !== undefined) entry.icon = item.icon;
    if (item.theme && (item.theme.light || item.theme.dark)) {
      entry.theme = {
        light: item.theme.light ?? item.theme.dark ?? 'var(--primary)',
        dark: item.theme.dark ?? item.theme.light ?? 'var(--primary)',
      };
    }
    result[key] = entry;
  }
  return result;
}

/** 将 @svadmin/charts 通用 ChartConfig 转换为 LayerChartConfig。 */
export function toLayerChartConfig(config: ChartConfig | undefined): LayerChartConfig {
  if (!config) return {};
  const result: LayerChartConfig = {};
  for (const [key, item] of Object.entries(config)) {
    if (!item) continue;
    result[key] = {
      ...(item.label !== undefined ? { label: item.label } : {}),
      ...(item.color !== undefined ? { color: item.color } : {}),
      ...(item.icon !== undefined ? { icon: item.icon } : {}),
      ...(item.theme ? { theme: { ...item.theme } } : {}),
    };
  }
  return result;
}

/** 解析单个系列的展示色，支持 light/dark 双模式与调色板回退。 */
export function resolveLayerChartColor(
  config: LayerChartConfig | undefined,
  key: string,
  fallbackIndex = 0,
  isDark = false,
): string {
  const entry = config?.[key];
  if (entry?.theme) {
    const themed = isDark ? entry.theme.dark ?? entry.theme.light : entry.theme.light ?? entry.theme.dark;
    if (themed) return themed;
  }
  if (entry?.color) return entry.color;
  return LAYERCHART_PALETTE[Math.abs(fallbackIndex) % LAYERCHART_PALETTE.length] ?? 'var(--primary)';
}

/** 生成注入到容器上的 `--color-<key>` CSS 变量映射。 */
export function buildLayerChartCssVars(
  config: LayerChartConfig | undefined,
  isDark = false,
): Record<string, string> {
  if (!config) return {};
  const vars: Record<string, string> = {};
  const keys = Object.keys(config);
  keys.forEach((key, index) => {
    const tokenName = `--color-${sanitizeLayerChartKey(key)}`;
    vars[tokenName] = resolveLayerChartColor(config, key, index, isDark);
  });
  return vars;
}

/** 检测宿主文档当前是否处于暗色主题（支持 `[data-theme="dark"]`、`[data-color-scheme="dark"]`、`.dark` 与系统 `prefers-color-scheme`）。 */
export function detectDarkScheme(): boolean {
  if (typeof document === 'undefined') return false;
  const root = document.documentElement;
  const theme = root.getAttribute('data-theme');
  if (theme === 'dark') return true;
  if (theme === 'light') return false;
  const scheme = root.getAttribute('data-color-scheme');
  if (scheme === 'dark') return true;
  if (scheme === 'light') return false;
  if (root.classList.contains('dark')) return true;
  if (root.classList.contains('light')) return false;
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  }
  return false;
}
