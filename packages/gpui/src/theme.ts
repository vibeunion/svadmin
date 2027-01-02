/**
 * GPUI 语义设计 Token 与双主题调色板。
 *
 * 与 PRODUCT.md 视觉契约对齐（中性画布 #F7F8FA、单一主操作强调色、发丝边框），
 * 同时支持通过 `set_css_vars`（去掉 `--` 前缀）和 DOM inline CSS variables
 * 在 GPUI 原生窗口与浏览器预览之间实现零闪烁主题切换。
 */

export type GpuiThemeMode = 'light' | 'dark';

export type GpuiAccentPreset =
  | 'default'
  | 'neutral'
  | 'indigo'
  | 'blue'
  | 'green'
  | 'rose'
  | 'orange'
  | 'violet'
  | 'stripe';

export interface GpuiPalette {
  readonly 'sv-gpui-bg': string;
  readonly 'sv-gpui-panel': string;
  readonly 'sv-gpui-raised': string;
  readonly 'sv-gpui-raised-hover': string;
  readonly 'sv-gpui-border': string;
  readonly 'sv-gpui-border-strong': string;
  readonly 'sv-gpui-ink': string;
  readonly 'sv-gpui-muted': string;
  readonly 'sv-gpui-accent': string;
  readonly 'sv-gpui-accent-ink': string;
  readonly 'sv-gpui-accent-wash': string;
  readonly 'sv-gpui-on-accent': string;
  readonly 'sv-gpui-success': string;
  readonly 'sv-gpui-success-wash': string;
  readonly 'sv-gpui-warning': string;
  readonly 'sv-gpui-warning-wash': string;
  readonly 'sv-gpui-danger': string;
  readonly 'sv-gpui-danger-wash': string;
}

interface AccentTokens {
  readonly light: string;
  readonly lightInk: string;
  readonly lightWash: string;
  readonly dark: string;
  readonly darkInk: string;
  readonly darkWash: string;
  readonly onAccent: string;
}

const ACCENT_PRESETS: Readonly<Record<GpuiAccentPreset, AccentTokens>> = {
  default: {
    light: '#18181B',
    lightInk: '#111827',
    lightWash: '#18181B14',
    dark: '#F3F4F6',
    darkInk: '#F9FAFB',
    darkWash: '#F3F4F61F',
    onAccent: '#FFFFFF',
  },
  neutral: {
    light: '#374151',
    lightInk: '#1F2937',
    lightWash: '#3741511A',
    dark: '#D1D5DB',
    darkInk: '#F3F4F6',
    darkWash: '#D1D5DB24',
    onAccent: '#FFFFFF',
  },
  indigo: {
    light: '#4F46E5',
    lightInk: '#3730A3',
    lightWash: '#4F46E51A',
    dark: '#6366F1',
    darkInk: '#A5B4FC',
    darkWash: '#6366F129',
    onAccent: '#FFFFFF',
  },
  blue: {
    light: '#2563EB',
    lightInk: '#1D4ED8',
    lightWash: '#2563EB1A',
    dark: '#3B82F6',
    darkInk: '#93C5FD',
    darkWash: '#3B82F629',
    onAccent: '#FFFFFF',
  },
  green: {
    light: '#059669',
    lightInk: '#047857',
    lightWash: '#0596691A',
    dark: '#10B981',
    darkInk: '#6EE7B7',
    darkWash: '#10B98129',
    onAccent: '#FFFFFF',
  },
  rose: {
    light: '#E11D48',
    lightInk: '#BE123C',
    lightWash: '#E11D481A',
    dark: '#F43F5E',
    darkInk: '#FDA4AF',
    darkWash: '#F43F5E29',
    onAccent: '#FFFFFF',
  },
  orange: {
    light: '#EA580C',
    lightInk: '#C2410C',
    lightWash: '#EA580C1A',
    dark: '#F97316',
    darkInk: '#FDBA74',
    darkWash: '#F9731629',
    onAccent: '#FFFFFF',
  },
  violet: {
    light: '#7C3AED',
    lightInk: '#6D28D9',
    lightWash: '#7C3AED1A',
    dark: '#8B5CF6',
    darkInk: '#C4B5FD',
    darkWash: '#8B5CF629',
    onAccent: '#FFFFFF',
  },
  stripe: {
    light: '#635BFF',
    lightInk: '#4B44D6',
    lightWash: '#635BFF1A',
    dark: '#7A73FF',
    darkInk: '#B8B4FF',
    darkWash: '#7A73FF29',
    onAccent: '#FFFFFF',
  },
};

/**
 * 根据明暗模式与强调色预设生成完整的 GPUI 语义调色板。
 */
export function deriveGpuiPalette(
  mode: GpuiThemeMode,
  accent: GpuiAccentPreset = 'default',
): GpuiPalette {
  const accentTokens = ACCENT_PRESETS[accent];
  const isDark = mode === 'dark';
  const onAccent = isDark && (accent === 'default' || accent === 'neutral')
    ? '#111827'
    : accentTokens.onAccent;

  if (isDark) {
    return {
      'sv-gpui-bg': '#0B0D12',
      'sv-gpui-panel': '#12161F',
      'sv-gpui-raised': '#1A202C',
      'sv-gpui-raised-hover': '#232B3A',
      'sv-gpui-border': '#242C3D',
      'sv-gpui-border-strong': '#38445E',
      'sv-gpui-ink': '#F3F4F6',
      'sv-gpui-muted': '#9CA3AF',
      'sv-gpui-accent': accentTokens.dark,
      'sv-gpui-accent-ink': accentTokens.darkInk,
      'sv-gpui-accent-wash': accentTokens.darkWash,
      'sv-gpui-on-accent': onAccent,
      'sv-gpui-success': '#10B981',
      'sv-gpui-success-wash': '#10B98124',
      'sv-gpui-warning': '#F59E0B',
      'sv-gpui-warning-wash': '#F59E0B24',
      'sv-gpui-danger': '#EF4444',
      'sv-gpui-danger-wash': '#EF444424',
    };
  }

  return {
    'sv-gpui-bg': '#F7F8FA',
    'sv-gpui-panel': '#FFFFFF',
    'sv-gpui-raised': '#F1F3F6',
    'sv-gpui-raised-hover': '#E6E9EF',
    'sv-gpui-border': '#E2E5EC',
    'sv-gpui-border-strong': '#C8CDD8',
    'sv-gpui-ink': '#111827',
    'sv-gpui-muted': '#6B7280',
    'sv-gpui-accent': accentTokens.light,
    'sv-gpui-accent-ink': accentTokens.lightInk,
    'sv-gpui-accent-wash': accentTokens.lightWash,
    'sv-gpui-on-accent': onAccent,
    'sv-gpui-success': '#059669',
    'sv-gpui-success-wash': '#0596691A',
    'sv-gpui-warning': '#D97706',
    'sv-gpui-warning-wash': '#D977061A',
    'sv-gpui-danger': '#DC2626',
    'sv-gpui-danger-wash': '#DC26261A',
  };
}

/**
 * 转换为 `gpuix-svelte` 的 `set_css_vars()` 入参（键名不含 `--` 前缀）。
 */
export function paletteToCssVarsRecord(palette: GpuiPalette): Record<string, string> {
  const vars: Record<string, string> = {};
  for (const [key, value] of Object.entries(palette)) {
    vars[key] = value;
  }
  return vars;
}

/**
 * 转换为内联 CSS 自定义属性字符串，确保 DOM 与 GPUI 首帧渲染即携带语义 Token。
 */
export function paletteToInlineStyle(palette: GpuiPalette): string {
  return Object.entries(palette)
    .map(([key, value]) => `--${key}: ${value}`)
    .join('; ');
}
