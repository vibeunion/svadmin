import { createContext } from 'svelte';
import {
  deriveSemanticColorScale,
  getColorPresets,
  getColorTheme,
  getResolvedTheme,
  registerColorPreset,
  resetTheme,
  setColorTheme,
} from '@svadmin/core';
import {
  deriveDensityGeometryTokens,
  synthesizeAlgorithmicTheme,
  type SynthesizedAlgorithmicTheme,
} from '@svadmin/core/color-algorithm';
import {
  FONT_FAMILY_MAP,
  type ComponentTokenOverrides,
  type DensityPreset,
  type FontFamilyPreset,
} from './theme-token-constants.js';

export type NavigationMode = 'side' | 'top' | 'mix' | 'split';
export type NavigationTheme = 'light' | 'dark' | 'dark-sider' | 'system';
export type ContentWidth = 'fluid' | 'fixed' | 'wide';
export type SurfaceStyle = 'flat' | 'carded';
export type MotionPreference = 'system' | 'reduced';
export type PageTransitionPresetPreference = 'fade' | 'slide' | 'scale' | 'none';
export const DEFAULT_CUSTOM_BRAND_COLOR = '#165DFF';
export const DEFAULT_NEUTRAL_TINT = 0.012;

export interface OklchQuickSeed {
  readonly id: string;
  readonly hex: string;
  readonly labelEn: string;
  readonly labelZh: string;
}

export const OKLCH_QUICK_SEEDS: readonly OklchQuickSeed[] = Object.freeze([
  { id: 'blue', hex: '#165DFF', labelEn: 'Cobalt Blue', labelZh: '钴蓝' },
  { id: 'emerald', hex: '#00B42A', labelEn: 'Emerald', labelZh: '翡翠绿' },
  { id: 'amber', hex: '#FFD60A', labelEn: 'Amber Alert', labelZh: '亮琥珀 (AA自愈)' },
  { id: 'violet', hex: '#722ED1', labelEn: 'Electric Violet', labelZh: '电光紫' },
  { id: 'coral', hex: '#F53F3F', labelEn: 'Coral Red', labelZh: '珊瑚红' },
]);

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
  neutralTint: number;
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

export const UI_PREFERENCES_STORAGE_KEY = 'svadmin-ui-preferences';
const STORAGE_KEY = UI_PREFERENCES_STORAGE_KEY;

export const DEFAULT_UI_PREFERENCES: UiPreferences = Object.freeze({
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
  neutralTint: DEFAULT_NEUTRAL_TINT,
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
const defaults = DEFAULT_UI_PREFERENCES;

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

function resolveActiveSeedHex(prefs?: Partial<UiPreferences>): string {
  const custom = prefs?.customBrandColor?.trim() ?? '';
  if (HEX_COLOR_RE.test(custom)) return custom;
  try {
    const activeName = getColorTheme();
    const matched = getColorPresets().find((p) => p.name === activeName);
    if (matched && HEX_COLOR_RE.test(matched.color.trim())) {
      return matched.color.trim();
    }
  } catch {
    // Fallback when theme scope is not initialized.
  }
  return DEFAULT_CUSTOM_BRAND_COLOR;
}

/**
 * 基于当前 `UiPreferences` 实时合成 OKLCH 10 阶感知色板、带色相倾向中性灰阶与 WCAG AA/AAA 对比度自愈报告。
 */
export function synthesizeActiveUiBrandTheme(
  prefs?: Partial<UiPreferences>,
): SynthesizedAlgorithmicTheme {
  const source = prefs ?? activePreferences();
  const seedColor = resolveActiveSeedHex(source);
  const tint = typeof source.neutralTint === 'number' && Number.isFinite(source.neutralTint)
    ? Math.min(0.04, Math.max(0, source.neutralTint))
    : DEFAULT_NEUTRAL_TINT;
  return synthesizeAlgorithmicTheme({
    name: 'custom',
    seedColor,
    neutralTint: tint,
    radiusPx: source.borderRadiusPx ?? defaults.borderRadiusPx,
    fontSizePx: source.fontSizePx ?? defaults.fontSizePx,
    density: source.densityPreset ?? defaults.densityPreset,
    targetContrast: source.highContrast ? 7.0 : 4.5,
    ...(source.semanticSuccessColor && HEX_COLOR_RE.test(source.semanticSuccessColor)
      ? { successColor: source.semanticSuccessColor }
      : {}),
    ...(source.semanticWarningColor && HEX_COLOR_RE.test(source.semanticWarningColor)
      ? { warningColor: source.semanticWarningColor }
      : {}),
    ...(source.semanticDestructiveColor && HEX_COLOR_RE.test(source.semanticDestructiveColor)
      ? { dangerColor: source.semanticDestructiveColor }
      : {}),
    ...(source.semanticInfoColor && HEX_COLOR_RE.test(source.semanticInfoColor)
      ? { infoColor: source.semanticInfoColor }
      : {}),
  });
}

function syncCustomBrandColor(color: string, prefs?: Partial<UiPreferences>): void {
  const trimmed = color.trim();
  if (!HEX_COLOR_RE.test(trimmed)) return;
  try {
    const synthesized = synthesizeActiveUiBrandTheme({
      ...(prefs ?? {}),
      customBrandColor: trimmed,
    });
    registerColorPreset({
      name: 'custom',
      label: 'Custom',
      color: trimmed,
      light: { ...synthesized.lightVariables },
      dark: { ...synthesized.darkVariables },
    });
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
    const neutralTint = typeof value.neutralTint === 'number' && Number.isFinite(value.neutralTint)
      ? Math.min(0.04, Math.max(0, value.neutralTint))
      : defaults.neutralTint;
    const densityPreset: DensityPreset = value.densityPreset === 'compact' || value.densityPreset === 'comfortable'
      ? value.densityPreset
      : value.compactDensity === true
        ? 'compact'
        : defaults.densityPreset;
    const hydrated: UiPreferences = {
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
      neutralTint,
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
    if (customBrandColor) syncCustomBrandColor(customBrandColor, hydrated);
    return hydrated;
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
    syncCustomBrandColor(scoped.customBrandColor, scoped);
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

  const densityGeometry = deriveDensityGeometryTokens({
    radiusPx: prefs.borderRadiusPx,
    fontSizePx: prefs.fontSizePx,
    density: prefs.densityPreset,
  });
  if (prefs.densityPreset !== defaults.densityPreset) {
    for (const key of [
      '--svadmin-control-height',
      '--svadmin-table-cell-py',
      '--svadmin-table-cell-px',
      '--svadmin-density-scale',
    ] as const) {
      const val = densityGeometry[key];
      if (val) root.style.setProperty(key, val);
    }
  } else {
    root.style.removeProperty('--svadmin-control-height');
    root.style.removeProperty('--svadmin-table-cell-py');
    root.style.removeProperty('--svadmin-table-cell-px');
    root.style.removeProperty('--svadmin-density-scale');
  }

  if (prefs.customBrandColor && HEX_COLOR_RE.test(prefs.customBrandColor)) {
    syncCustomBrandColor(prefs.customBrandColor, prefs);
    try {
      if (getColorTheme() === 'custom' && (!target || target === document.documentElement)) {
        setColorTheme('custom');
      }
    } catch {
      // Ignore outside browser theme scope.
    }
  }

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
  if (typeof normalizedPatch.neutralTint === 'number' && Number.isFinite(normalizedPatch.neutralTint)) {
    normalizedPatch.neutralTint = Math.min(0.04, Math.max(0, normalizedPatch.neutralTint));
  }
  const mergedPreview: UiPreferences = { ...target, ...normalizedPatch };
  if (typeof normalizedPatch.customBrandColor === 'string' && normalizedPatch.customBrandColor) {
    syncCustomBrandColor(normalizedPatch.customBrandColor, mergedPreview);
  } else if (target.customBrandColor) {
    syncCustomBrandColor(target.customBrandColor, mergedPreview);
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
    syncCustomBrandColor(patch.customBrandColor, { ...target, ...patch });
  }
  Object.assign(target, patch);
  applyUiPreferences(undefined, target);
}

applyUiPreferences();
