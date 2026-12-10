import { createContext } from 'svelte';
import { deriveSemanticColorScale, getResolvedTheme, registerColorTheme, setColorTheme, getColorTheme, getTheme, setTheme, resetTheme } from '@svadmin/core';
import {
  exportThemeTokens,
  FONT_FAMILY_MAP,
  parseImportedThemeTokens,
  type ComponentTokenOverrides,
  type DensityPreset,
  type FontFamilyPreset,
  type ThemeTokenExportFormat,
} from './theme-token-export.js';

export type NavigationMode = 'side' | 'top' | 'mix' | 'split';
export type NavigationTheme = 'light' | 'dark' | 'dark-sider' | 'system';
export type ContentWidth = 'fluid' | 'fixed' | 'wide';
export type SurfaceStyle = 'flat' | 'carded';
export type MotionPreference = 'system' | 'reduced';
export type PageTransitionPresetPreference = 'fade' | 'slide' | 'scale' | 'none';
export const DEFAULT_CUSTOM_BRAND_COLOR = '#165DFF';

export interface UiPreferences {
  navigation: NavigationMode;
  navigationTheme: NavigationTheme;
  contentWidth: ContentWidth;
  surfaceStyle: SurfaceStyle;
  compactDensity: boolean;
  densityPreset: DensityPreset;
  colorWeak: boolean;
  pageTransition: boolean;
  pageTransitionPreset: PageTransitionPresetPreference;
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
  componentTokens?: ComponentTokenOverrides;
}

const STORAGE_KEY = 'svadmin-ui-preferences';

const defaults: UiPreferences = Object.freeze({
  navigation: 'side',
  navigationTheme: 'light',
  contentWidth: 'fixed',
  surfaceStyle: 'flat',
  compactDensity: false,
  densityPreset: 'default',
  colorWeak: false,
  pageTransition: true,
  pageTransitionPreset: 'slide',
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
  componentTokens: Object.freeze({}),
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
      surfaceStyle: value.surfaceStyle === 'carded' ? 'carded' : defaults.surfaceStyle,
      compactDensity: densityPreset === 'compact',
      densityPreset,
      colorWeak: value.colorWeak === true,
      pageTransition: value.pageTransition !== false,
      pageTransitionPreset: value.pageTransitionPreset === 'fade' || value.pageTransitionPreset === 'scale' || value.pageTransitionPreset === 'none'
        ? value.pageTransitionPreset
        : defaults.pageTransitionPreset,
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
const [readUiPreferencesContext, writeUiPreferencesContext] = createContext<UiPreferences>();

/** Create an isolated reactive UiPreferences state object for a single request/component tree. */
export function createUiPreferencesScope(initial?: Partial<UiPreferences> | null): UiPreferences {
  const scoped = $state<UiPreferences>({
    ...defaults,
    ...(initial ?? {}),
  });
  if (typeof scoped.customBrandColor === 'string' && scoped.customBrandColor) {
    syncCustomBrandColor(scoped.customBrandColor);
  }
  return scoped;
}

/** Attach an isolated UiPreferences scope to the current Svelte component tree (SSR safe). */
export function provideUiPreferencesScope(scope?: UiPreferences): UiPreferences {
  const resolved = scope ?? createUiPreferencesScope();
  writeUiPreferencesContext(resolved);
  return resolved;
}

/** Return the active component-tree UiPreferences scope when inside a Svelte render/effect. */
export function getUiPreferencesScope(): UiPreferences | undefined {
  try {
    return readUiPreferencesContext();
  } catch {
    return undefined;
  }
}

function activePreferences(): UiPreferences {
  return getUiPreferencesScope() ?? uiPreferences;
}

export function applyUiPreferences(target?: HTMLElement | null, source?: UiPreferences): void {
  if (typeof document === 'undefined') return;
  const prefs = source ?? activePreferences();
  const root = target ?? document.documentElement;
  root.dataset['svadminNavigation'] = prefs.navigation;
  root.dataset['svadminNavigationTheme'] = prefs.navigationTheme;
  root.dataset['svadminContentWidth'] = prefs.contentWidth;
  root.dataset['svadminSurfaceStyle'] = prefs.surfaceStyle;
  root.dataset['svadminRadius'] = prefs.radius;
  root.dataset['svadminFixedHeader'] = prefs.fixedHeader ? 'true' : 'false';
  root.dataset['svadminFixSiderbar'] = prefs.fixSiderbar ? 'true' : 'false';
  root.dataset['svadminCompactDensity'] = prefs.compactDensity ? 'true' : 'false';
  root.dataset['svadminDensity'] = prefs.densityPreset;
  root.dataset['svadminPageTransitionPreset'] = prefs.pageTransitionPreset;
  if (prefs.highContrast) root.dataset['contrast'] = 'high';
  else delete root.dataset['contrast'];
  if (prefs.borderRadiusPx !== defaults.borderRadiusPx) {
    const base = prefs.borderRadiusPx;
    const small = Math.max(0, Math.round(base / 2));
    const large = Math.max(base, base * 2);
    root.style.setProperty('--radius', `${base}px`);
    root.style.setProperty('--radius-sm', `${small}px`);
    root.style.setProperty('--radius-md', `${base}px`);
    root.style.setProperty('--radius-lg', `${base}px`);
    root.style.setProperty('--radius-xl', `${base + 4}px`);
    root.style.setProperty('--border-radius-small', `${small}px`);
    root.style.setProperty('--border-radius-medium', `${base}px`);
    root.style.setProperty('--border-radius-large', `${large}px`);
  } else {
    root.style.removeProperty('--radius');
    root.style.removeProperty('--radius-sm');
    root.style.removeProperty('--radius-md');
    root.style.removeProperty('--radius-lg');
    root.style.removeProperty('--radius-xl');
    root.style.removeProperty('--border-radius-small');
    root.style.removeProperty('--border-radius-medium');
    root.style.removeProperty('--border-radius-large');
  }
  if (prefs.fontSizePx !== defaults.fontSizePx) {
    root.dataset['svadminFontSize'] = 'custom';
    root.style.setProperty('--svadmin-font-size-base', `${prefs.fontSizePx}px`);
  } else {
    delete root.dataset['svadminFontSize'];
    root.style.removeProperty('--svadmin-font-size-base');
  }
  if (prefs.menuWidth !== defaults.menuWidth) {
    root.dataset['svadminCustomMenuWidth'] = 'true';
    root.style.setProperty('--svadmin-custom-menu-width', `${prefs.menuWidth}px`);
  } else {
    delete root.dataset['svadminCustomMenuWidth'];
    root.style.removeProperty('--svadmin-custom-menu-width');
  }
  const resolvedScheme = getResolvedTheme() === 'dark' ? 'dark' : 'light';
  const semanticGroups: Array<{ token: string; prefix: 'success' | 'warning' | 'danger' | 'info'; hex: string }> = [
    { token: '--success', prefix: 'success', hex: prefs.semanticSuccessColor },
    { token: '--warning', prefix: 'warning', hex: prefs.semanticWarningColor },
    { token: '--destructive', prefix: 'danger', hex: prefs.semanticDestructiveColor },
    { token: '--info', prefix: 'info', hex: prefs.semanticInfoColor },
  ];
  for (const { token, prefix, hex } of semanticGroups) {
    if (hex && HEX_COLOR_RE.test(hex)) {
      root.style.setProperty(token, hex);
      try {
        const scaleVars = deriveSemanticColorScale(hex, prefix, resolvedScheme);
        for (const [k, v] of Object.entries(scaleVars)) {
          root.style.setProperty(k, v);
        }
      } catch {
        // Ignore ramp errors for invalid custom hex.
      }
    } else {
      root.style.removeProperty(token);
      for (let step = 1; step <= 10; step += 1) {
        root.style.removeProperty(`--${prefix}-${step}`);
        root.style.removeProperty(`--color-${prefix}-${step}`);
      }
      for (let step = 1; step <= 4; step += 1) {
        root.style.removeProperty(`--${prefix}-light-${step}`);
        root.style.removeProperty(`--color-${prefix}-light-${step}`);
      }
    }
  }
  if (prefs.fontFamilyPreset !== 'system') {
    const stack = FONT_FAMILY_MAP[prefs.fontFamilyPreset];
    root.style.setProperty('--font-sans', stack);
    root.style.setProperty('--svadmin-user-font-family', stack);
  } else {
    root.style.removeProperty('--font-sans');
    root.style.removeProperty('--svadmin-user-font-family');
  }
  root.classList.toggle('svadmin-compact-density', prefs.compactDensity);
  root.classList.toggle('svadmin-comfortable-density', prefs.densityPreset === 'comfortable');
  root.classList.toggle('svadmin-color-weak', prefs.colorWeak);
  root.classList.toggle('svadmin-gray-mode', prefs.grayMode);
  root.classList.toggle('svadmin-page-transition', prefs.pageTransition);
  root.classList.toggle('svadmin-reduced-motion', prefs.motion === 'reduced');
  const compTokens = prefs.componentTokens;
  if (compTokens?.buttonRadius) root.style.setProperty('--svadmin-button-radius', compTokens.buttonRadius);
  else root.style.removeProperty('--svadmin-button-radius');
  if (compTokens?.cardPadding) root.style.setProperty('--svadmin-card-padding', compTokens.cardPadding);
  else root.style.removeProperty('--svadmin-card-padding');
  if (compTokens?.tableRowHeight) {
    root.style.setProperty('--svadmin-table-row-height', compTokens.tableRowHeight);
    root.style.setProperty('--svadmin-row-h', compTokens.tableRowHeight);
  } else {
    root.style.removeProperty('--svadmin-table-row-height');
    root.style.removeProperty('--svadmin-row-h');
  }
}

function persist(source?: UiPreferences): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(source ?? activePreferences()));
  } catch {
    // Preferences remain session-local when storage is unavailable.
  }
}

export function updateUiPreferences(patch: Partial<UiPreferences>): void {
  const target = activePreferences();
  const normalizedPatch: Partial<UiPreferences> = { ...patch };
  if (normalizedPatch.densityPreset !== undefined) {
    normalizedPatch.compactDensity = normalizedPatch.densityPreset === 'compact';
  } else if (typeof normalizedPatch.compactDensity === 'boolean') {
    normalizedPatch.densityPreset = normalizedPatch.compactDensity
      ? 'compact'
      : target.densityPreset === 'compact'
        ? 'default'
        : target.densityPreset;
  }
  if (typeof normalizedPatch.customBrandColor === 'string') {
    syncCustomBrandColor(normalizedPatch.customBrandColor);
  }
  Object.assign(target, normalizedPatch);
  applyUiPreferences(undefined, target);
  persist(target);
}

export function resetUiPreferences(): void {
  const target = activePreferences();
  Object.assign(target, defaults);
  try {
    resetTheme();
    setColorTheme('default');
  } catch {
    // Theme reset is optional outside browser hosts.
  }
  applyUiPreferences(undefined, target);
  persist(target);
}

export function getUiPreferences(): UiPreferences {
  return activePreferences();
}

/** 从应用默认配置（如 svadmin.preferences.json）注入初始偏好；不覆盖用户已显式保存的项。 */
export function applyInitialUiPreferences(initial?: Partial<UiPreferences> | null): void {
  if (!initial || typeof initial !== 'object') return;
  const target = activePreferences();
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
  Object.assign(target, patch);
  applyUiPreferences(undefined, target);
}

/** 导出当前主题与布局偏好 JSON / CSS / Tailwind / DTCG 快照。 */
export function exportUiPreferencesSnapshot(format: ThemeTokenExportFormat = 'json'): string {
  return exportThemeTokens(
    {
      theme: getTheme(),
      colorTheme: getColorTheme(),
      ...activePreferences(),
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
