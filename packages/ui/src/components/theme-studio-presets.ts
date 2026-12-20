export interface ThemeStudioPreset {
  readonly name: string;
  readonly labelZh: string;
  readonly labelEn: string;
  readonly hex: string;
}

export const DEFAULT_THEME_STUDIO_SEED = '#165DFF';

export const THEME_STUDIO_PRESETS: readonly ThemeStudioPreset[] = [
  { name: 'enterprise-cobalt', labelZh: '钴蓝主色', labelEn: 'Cobalt', hex: '#165DFF' },
  { name: 'emerald-finance', labelZh: '金融翡翠', labelEn: 'Emerald', hex: '#00B42A' },
  { name: 'amber-alert', labelZh: '高亮琥珀 (AA自愈验证)', labelEn: 'Bright Amber (AA Heal)', hex: '#FFD60A' },
  { name: 'violet-ai', labelZh: '智算紫罗兰', labelEn: 'AI Violet', hex: '#722ED1' },
] as const;
