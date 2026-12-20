/**
 * 启动期最小主题令牌常量与变量名规范化辅助函数（零序列化器、零 184 项完整令牌注册表依赖）。
 */

export type FontFamilyPreset = 'system' | 'sans' | 'serif' | 'mono';
export type DensityPreset = 'compact' | 'default' | 'comfortable';
export type ThemeTokenExportFormat = 'css' | 'tailwind' | 'dtcg' | 'figma' | 'style-dictionary' | 'json';

export interface ComponentTokenOverrides {
  buttonRadius?: string;
  cardPadding?: string;
  tableRowHeight?: string;
}

export const DEFAULT_SEMANTIC_COLORS = /* @__PURE__ */ Object.freeze({
  success: '#00B42A',
  warning: '#FF7D00',
  destructive: '#F53F3F',
  info: '#3491FA',
});

export const FONT_FAMILY_MAP: Readonly<Record<FontFamilyPreset, string>> = /* @__PURE__ */ Object.freeze({
  system: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "PingFang SC", "Microsoft YaHei", sans-serif',
  sans: '"PingFang SC", "Microsoft YaHei", "Inter", system-ui, sans-serif',
  serif: '"Georgia", "Noto Serif SC", serif',
  mono: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace',
});

export interface ThemeTokenExportInput {
  theme?: string;
  colorTheme?: string;
  customBrandColor?: string;
  neutralTint?: number;
  borderRadiusPx: number;
  fontSizePx: number;
  densityPreset?: DensityPreset;
  fontFamilyPreset?: FontFamilyPreset;
  semanticSuccessColor?: string;
  semanticWarningColor?: string;
  semanticDestructiveColor?: string;
  semanticInfoColor?: string;
  grayMode?: boolean;
  highContrast?: boolean;
  searchableSidebar?: boolean;
  compactDensity?: boolean;
  colorWeak?: boolean;
  navigation?: 'side' | 'top' | 'mix' | 'split';
  navigationTheme?: 'light' | 'dark' | 'dark-sider' | 'system';
  contentWidth?: 'fixed' | 'fluid' | 'wide';
  surfaceStyle?: 'flat' | 'carded';
  radius?: 'compact' | 'default' | 'rounded';
  componentTokens?: ComponentTokenOverrides;
  componentRegistryOverrides?: Readonly<Record<string, Readonly<Record<string, string>>>>;
}

/** 将组件组名与 camelCase 令牌键转换为标准 CSS 自定义属性名。 */
export function normalizeComponentTokenVar(component: string, tokenKey: string): string {
  if (tokenKey.startsWith('--')) return tokenKey;
  const compSlug = component.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
  const tokenSlug = tokenKey.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
  return `--svadmin-${compSlug}-${tokenSlug}`;
}
