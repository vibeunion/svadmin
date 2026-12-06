import { interactionRamps, registerColorTheme, setColorTheme, getColorTheme, getTheme, setTheme, resetTheme } from '@svadmin/core';
import {
  exportThemeTokens,
  FONT_FAMILY_MAP,
  parseImportedThemeTokens,
  type DensityPreset,
  type FontFamilyPreset,
  type ThemeTokenExportFormat,
} from './theme-token-export.js';

export type NavigationMode = 'side' | 'top' | 'mix' | 'split';
export type NavigationTheme = 'light' | 'dark' | 'dark-sider' | 'system';
export type ContentWidth = 'fluid' | 'fixed' | 'wide';
export type MotionPreference = 'system' | 'reduced';

export const DEFAULT_CUSTOM_BRAND_COLOR = '#165DFF';

export interface UiPreferences {
  navigation: NavigationMode;
  navigationTheme: NavigationTheme;
  contentWidth: ContentWidth;
  compactDensity: boolean;
  densityPreset: DensityPreset;
  colorWeak: boolean;
  pageTransition: boolean;
  motion: MotionPreference;
  radius: 'compact' | 'default' | 'rounded';
  fixedHeader: boolean;
  fixSiderbar: boolean;
  showBreadcrumbs: boolean;
  showFooter: boolean;
  showTabs: boolean;
  showWatermark: boolean;
  sidebarAccordion: boolean;
  searchableSidebar: boolean;
  menuWidth: number;
  customBrandColor: string;
  borderRadiusPx: 0 | 2 | 4 | 6 | 8;
  fontSizePx: 13 | 14 | 15 | 16;
  grayMode: boolean;
  highContrast: boolean;
  fontFamilyPreset: FontFamilyPreset;
  semanticSuccessColor: string;
  semanticWarningColor: string;
  semanticDestructiveColor: string;
  semanticInfoColor: string;
}

const STORAGE_KEY = 'svadmin-ui-preferences';

const defaults: UiPreferences = Object.freeze({
  navigation: 'side',
  navigationTheme: 'light',
  contentWidth: 'fixed',
  compactDensity: false,
  densityPreset: 'default',
  colorWeak: false,
  pageTransition: true,
  motion: 'system',
  radius: 'default',
  fixedHeader: true,
  fixSiderbar: true,
  showBreadcrumbs: true,
  showFooter: true,
  showTabs: false,
  showWatermark: false,
  sidebarAccordion: false,
  searchableSidebar: false,
  menuWidth: 240,
  customBrandColor: '',
  borderRadiusPx: 4,
  fontSizePx: 14,
  grayMode: false,
  highContrast: false,
  fontFamilyPreset: 'system',
  semanticSuccessColor: '',
  semanticWarningColor: '',
  semanticDestructiveColor: '',
  semanticInfoColor: '',
});

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

function syncCustomBrandColor(color: string): void {
  const trimmed = color.trim();
  if (!HEX_COLOR_RE.test(trimmed)) return;
  try {
    registerColorTheme({ name: 'custom', label: 'Custom', color: trimmed });
  } catch {
    // Ignore color registration failures in restricted environments.
  }
}

function readPreferences(): UiPreferences {
  if (typeof window === 'undefined') return { ...defaults };
  try {
    const value = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '{}') as Partial<UiPreferences>;
    const customBrandColor = typeof value.customBrandColor === 'string' && HEX_COLOR_RE.test(value.customBrandColor.trim())
      ? value.customBrandColor.trim()
      : defaults.customBrandColor;
    if (customBrandColor) syncCustomBrandColor(customBrandColor);
    const densityPreset: DensityPreset = value.densityPreset === 'compact' || value.densityPreset === 'comfortable'
      ? value.densityPreset
      : value.compactDensity === true
        ? 'compact'
        : defaults.densityPreset;
    return {
      navigation: value.navigation === 'top' || value.navigation === 'mix' || value.navigation === 'split' ? value.navigation : defaults.navigation,
      navigationTheme: value.navigationTheme === 'dark' || value.navigationTheme === 'dark-sider' || value.navigationTheme === 'system' ? value.navigationTheme : defaults.navigationTheme,
      contentWidth: value.contentWidth === 'fluid' || value.contentWidth === 'wide' ? value.contentWidth : defaults.contentWidth,
      compactDensity: densityPreset === 'compact',
      densityPreset,
      colorWeak: value.colorWeak === true,
      pageTransition: value.pageTransition !== false,
      motion: value.motion === 'reduced' ? 'reduced' : defaults.motion,
      radius: value.radius === 'compact' || value.radius === 'rounded' ? value.radius : defaults.radius,
      fixedHeader: value.fixedHeader !== false,
      fixSiderbar: value.fixSiderbar !== false,
      showBreadcrumbs: value.showBreadcrumbs !== false,
      showFooter: value.showFooter !== false,
      showTabs: value.showTabs === true,
      showWatermark: value.showWatermark === true,
      sidebarAccordion: value.sidebarAccordion === true,
      searchableSidebar: value.searchableSidebar === true,
      menuWidth: typeof value.menuWidth === 'number' && Number.isFinite(value.menuWidth) ? Math.min(320, Math.max(180, Math.round(value.menuWidth))) : defaults.menuWidth,
      customBrandColor,
      borderRadiusPx: value.borderRadiusPx === 0 || value.borderRadiusPx === 2 || value.borderRadiusPx === 6 || value.borderRadiusPx === 8 ? value.borderRadiusPx : defaults.borderRadiusPx,
      fontSizePx: value.fontSizePx === 13 || value.fontSizePx === 15 || value.fontSizePx === 16 ? value.fontSizePx : defaults.fontSizePx,
      grayMode: value.grayMode === true,
      highContrast: value.highContrast === true,
      fontFamilyPreset: value.fontFamilyPreset === 'sans' || value.fontFamilyPreset === 'serif' || value.fontFamilyPreset === 'mono'
        ? value.fontFamilyPreset
        : defaults.fontFamilyPreset,
      semanticSuccessColor: typeof value.semanticSuccessColor === 'string' && HEX_COLOR_RE.test(value.semanticSuccessColor.trim()) ? value.semanticSuccessColor.trim() : '',
      semanticWarningColor: typeof value.semanticWarningColor === 'string' && HEX_COLOR_RE.test(value.semanticWarningColor.trim()) ? value.semanticWarningColor.trim() : '',
      semanticDestructiveColor: typeof value.semanticDestructiveColor === 'string' && HEX_COLOR_RE.test(value.semanticDestructiveColor.trim()) ? value.semanticDestructiveColor.trim() : '',
      semanticInfoColor: typeof value.semanticInfoColor === 'string' && HEX_COLOR_RE.test(value.semanticInfoColor.trim()) ? value.semanticInfoColor.trim() : '',
    };
  } catch {
    return { ...defaults };
  }
}

export const uiPreferences = $state<UiPreferences>(readPreferences());

export function applyUiPreferences(target?: HTMLElement | null): void {
  if (typeof document === 'undefined') return;
  const root = target ?? document.documentElement;
  root.dataset['svadminNavigation'] = uiPreferences.navigation;
  root.dataset['svadminNavigationTheme'] = uiPreferences.navigationTheme;
  root.dataset['svadminContentWidth'] = uiPreferences.contentWidth;
  root.dataset['svadminRadius'] = uiPreferences.radius;
  root.dataset['svadminFixedHeader'] = uiPreferences.fixedHeader ? 'true' : 'false';
  root.dataset['svadminFixSiderbar'] = uiPreferences.fixSiderbar ? 'true' : 'false';
  root.dataset['svadminCompactDensity'] = uiPreferences.compactDensity ? 'true' : 'false';
  root.dataset['svadminDensity'] = uiPreferences.densityPreset;
  if (uiPreferences.highContrast) root.dataset['contrast'] = 'high';
  else delete root.dataset['contrast'];
  if (uiPreferences.borderRadiusPx !== defaults.borderRadiusPx) {
    root.style.setProperty('--radius', `${uiPreferences.borderRadiusPx}px`);
  } else {
    root.style.removeProperty('--radius');
  }
  if (uiPreferences.fontSizePx !== defaults.fontSizePx) {
    root.dataset['svadminFontSize'] = 'custom';
    root.style.setProperty('--svadmin-font-size-base', `${uiPreferences.fontSizePx}px`);
  } else {
    delete root.dataset['svadminFontSize'];
    root.style.removeProperty('--svadmin-font-size-base');
  }
  if (uiPreferences.menuWidth !== defaults.menuWidth) {
    root.dataset['svadminCustomMenuWidth'] = 'true';
    root.style.setProperty('--svadmin-custom-menu-width', `${uiPreferences.menuWidth}px`);
  } else {
    delete root.dataset['svadminCustomMenuWidth'];
    root.style.removeProperty('--svadmin-custom-menu-width');
  }
  const semanticGroups: Array<{ token: string; prefix: string; hex: string }> = [
    { token: '--success', prefix: '--success', hex: uiPreferences.semanticSuccessColor },
    { token: '--warning', prefix: '--warning', hex: uiPreferences.semanticWarningColor },
    { token: '--destructive', prefix: '--danger', hex: uiPreferences.semanticDestructiveColor },
    { token: '--info', prefix: '--info', hex: uiPreferences.semanticInfoColor },
  ];
  for (const { token, prefix, hex } of semanticGroups) {
    if (hex && HEX_COLOR_RE.test(hex)) {
      root.style.setProperty(token, hex);
      try {
        const ramps = interactionRamps(hex);
        root.style.setProperty(`${prefix}-5`, ramps.hover);
        root.style.setProperty(`${prefix}-7`, ramps.pressed);
        root.style.setProperty(`${prefix}-3`, ramps.disabled);
      } catch {
        // Ignore ramp errors for invalid custom hex.
      }
      root.style.setProperty(`${prefix}-light-1`, `color-mix(in srgb, ${hex} 12%, var(--card))`);
      root.style.setProperty(`${prefix}-light-2`, `color-mix(in srgb, ${hex} 20%, var(--card))`);
      root.style.setProperty(`${prefix}-light-4`, `color-mix(in srgb, ${hex} 35%, var(--card))`);
    } else {
      root.style.removeProperty(token);
      root.style.removeProperty(`${prefix}-5`);
      root.style.removeProperty(`${prefix}-7`);
      root.style.removeProperty(`${prefix}-3`);
      root.style.removeProperty(`${prefix}-light-1`);
      root.style.removeProperty(`${prefix}-light-2`);
      root.style.removeProperty(`${prefix}-light-4`);
    }
  }
  if (uiPreferences.fontFamilyPreset !== 'system') {
    const stack = FONT_FAMILY_MAP[uiPreferences.fontFamilyPreset];
    root.style.setProperty('--font-sans', stack);
    root.style.setProperty('--svadmin-user-font-family', stack);
  } else {
    root.style.removeProperty('--font-sans');
    root.style.removeProperty('--svadmin-user-font-family');
  }
  root.classList.toggle('svadmin-compact-density', uiPreferences.compactDensity);
  root.classList.toggle('svadmin-comfortable-density', uiPreferences.densityPreset === 'comfortable');
  root.classList.toggle('svadmin-color-weak', uiPreferences.colorWeak);
  root.classList.toggle('svadmin-gray-mode', uiPreferences.grayMode);
  root.classList.toggle('svadmin-page-transition', uiPreferences.pageTransition);
  root.classList.toggle('svadmin-reduced-motion', uiPreferences.motion === 'reduced');
}

function persist(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(uiPreferences));
  } catch {
    // Preferences remain session-local when storage is unavailable.
  }
}

export function updateUiPreferences(patch: Partial<UiPreferences>): void {
  const normalizedPatch: Partial<UiPreferences> = { ...patch };
  if (normalizedPatch.densityPreset !== undefined) {
    normalizedPatch.compactDensity = normalizedPatch.densityPreset === 'compact';
  } else if (typeof normalizedPatch.compactDensity === 'boolean') {
    normalizedPatch.densityPreset = normalizedPatch.compactDensity
      ? 'compact'
      : uiPreferences.densityPreset === 'compact'
        ? 'default'
        : uiPreferences.densityPreset;
  }
  if (typeof normalizedPatch.customBrandColor === 'string') {
    syncCustomBrandColor(normalizedPatch.customBrandColor);
  }
  Object.assign(uiPreferences, normalizedPatch);
  applyUiPreferences();
  persist();
}

export function resetUiPreferences(): void {
  Object.assign(uiPreferences, defaults);
  try {
    resetTheme();
    setColorTheme('default');
  } catch {
    // Theme reset is optional outside browser hosts.
  }
  applyUiPreferences();
  persist();
}

export function getUiPreferences(): UiPreferences {
  return uiPreferences;
}

/** 从应用默认配置（如 svadmin.preferences.json）注入初始偏好；不覆盖用户已显式保存的项。 */
export function applyInitialUiPreferences(initial?: Partial<UiPreferences> | null): void {
  if (!initial || typeof initial !== 'object') return;
  let storedKeys = new Set<string>();
  if (typeof window !== 'undefined') {
    try {
      const raw = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? '{}') as Record<string, unknown>;
      if (raw && typeof raw === 'object') storedKeys = new Set(Object.keys(raw));
    } catch {
      storedKeys = new Set();
    }
  }
  const patch: Partial<UiPreferences> = {};
  for (const [key, value] of Object.entries(initial) as Array<[keyof UiPreferences, unknown]>) {
    if (value !== undefined && !storedKeys.has(key) && key in defaults) {
      (patch as Record<string, unknown>)[key] = value;
    }
  }
  if (typeof patch.customBrandColor === 'string') {
    syncCustomBrandColor(patch.customBrandColor);
  }
  Object.assign(uiPreferences, patch);
  applyUiPreferences();
}

/** 导出当前主题与布局偏好 JSON / CSS / Tailwind / DTCG 快照。 */
export function exportUiPreferencesSnapshot(format: ThemeTokenExportFormat = 'json'): string {
  return exportThemeTokens(
    {
      theme: getTheme(),
      colorTheme: getColorTheme(),
      ...uiPreferences,
    },
    format,
  );
}

/** 导入 Preferences JSON 或 W3C DTCG JSON 主题快照并持久化到 uiPreferences。 */
export function importUiPreferencesSnapshot(
  raw: string,
): { ok: true; appliedKeys: string[] } | { ok: false; error: string } {
  const parsed = parseImportedThemeTokens(raw);
  if (!parsed.ok) return parsed;
  const { theme, colorTheme, ...rest } = parsed.patch;
  const appliedKeys: string[] = [];
  if (theme === 'light' || theme === 'dark' || theme === 'system') {
    try { setTheme(theme); } catch { /* ignore outside browser */ }
    appliedKeys.push('theme');
  }
  const preferencePatch: Partial<UiPreferences> = {};
  for (const [key, val] of Object.entries(rest)) {
    if (key in defaults && val !== undefined) {
      (preferencePatch as Record<string, unknown>)[key] = val;
      appliedKeys.push(key);
    }
  }
  if (Object.keys(preferencePatch).length > 0) {
    updateUiPreferences(preferencePatch);
  }
  if (typeof colorTheme === 'string' && colorTheme) {
    try {
      setColorTheme(colorTheme as Parameters<typeof setColorTheme>[0]);
      appliedKeys.push('colorTheme');
    } catch {
      // Ignore unknown named preset while keeping customBrandColor active.
    }
  } else if (preferencePatch.customBrandColor) {
    try { setColorTheme('custom'); } catch { /* ignore */ }
  }
  return { ok: true, appliedKeys };
}

applyUiPreferences();
