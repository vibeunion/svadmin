import { getContext, hasContext, setContext } from 'svelte';
import { writeSsrCookie } from './ssr-cookies';
import {
  deriveColorPreset,
  exportThemeTokens,
  parseThemeTokens,
  srgbThemeColor,
  withPrimaryInteractionRamps,
  type DerivedColorPreset,
  type ThemeTokenDocument,
} from './color-scale';
import {
  cloneOwnerOptions,
  cloneThemeConfig,
  computeOverrideRampEntries,
  createInitialBuiltinColorPresets,
  isExplicitOwner,
  type BuiltinColorTheme,
  type ColorPreset,
  type ColorTheme,
  type ThemeConfig,
  type ThemeLayoutPreset,
  type ThemeMode,
  type ThemeOwnerOptions,
  type ThemeOwnerToken,
  type ThemeStrategy,
} from './theme-presets';

// Theme — dark/light/system mode + color theme management (Svelte 5 runes)
//
// Supports two class strategies:
//   - 'standard' (default): adds 'dark' class for dark mode (light-first)
//   - 'dark-first': adds 'light' class for light mode (dark-first)

export type {
  BuiltinColorTheme,
  ColorPreset,
  ColorTheme,
  ThemeConfig,
  ThemeLayoutPreset,
  ThemeMode,
  ThemeOwnerOptions,
  ThemeOwnerToken,
  ThemeStrategy,
};

/** Built-in color presets — consumers can extend via registerColorPreset(). */
export const builtinPresets: Record<string, ColorPreset> = $state(createInitialBuiltinColorPresets());

/** Register a custom color preset. Overwrites any built-in preset with the same name. */
export function registerColorPreset(preset: ColorPreset): void {
  builtinPresets[preset.name] = preset;
}

/** Resolve a preset by name or return the preset object directly. */
function resolvePreset(preset: ColorPreset | string): ColorPreset | undefined {
  if (typeof preset === 'string') return builtinPresets[preset];
  return preset;
}

/** Get all available color presets (built-in + registered). */
export function getColorPresets(): ColorPreset[] {
  return Object.values(builtinPresets);
}

export const THEME_STORAGE_KEY = 'svadmin-theme';
export const COLOR_THEME_STORAGE_KEY = 'svadmin-color-theme';
const STORAGE_KEY = THEME_STORAGE_KEY;
const COLOR_STORAGE_KEY = COLOR_THEME_STORAGE_KEY;
const THEME_SCOPE_KEY = Symbol('svadmin-theme-scope');

export interface ThemeScope {
  readonly mode: ThemeMode;
  readonly resolvedMode: 'light' | 'dark';
  readonly colorTheme: ColorTheme;
  readonly themeConfig: ThemeConfig;
  setTheme: (nextMode: ThemeMode) => void;
  setColorTheme: (nextColorTheme: ColorTheme) => void;
  toggleTheme: () => void;
}

function getOptionalThemeScope(): ThemeScope | undefined {
  try {
    if (hasContext(THEME_SCOPE_KEY)) return getContext<ThemeScope>(THEME_SCOPE_KEY);
  } catch {
    return undefined;
  }
  return undefined;
}

/**
 * 为组件树提供请求级隔离的主题作用域（防止并发 SSR 请求互相污染模块级主题单例）。
 */
export function provideThemeScope(options: ThemeOwnerOptions = {}): ThemeScope {
  let scopedMode = $state<ThemeMode>(options.defaultTheme ?? 'system');
  const initialConfig = cloneThemeConfig(options.themeConfig ?? options.fallbackThemeConfig);
  const initialPreset = initialConfig.colorPreset;
  const resolvedInitialPreset = typeof initialPreset === 'string' ? initialPreset : (initialPreset?.name ?? 'default');
  let scopedColorTheme = $state<ColorTheme>(resolvedInitialPreset);
  let scopedConfig = $state<ThemeConfig>(initialConfig);

  function resolveScopedMode(): 'light' | 'dark' {
    return scopedMode === 'system' ? getSystemPreference() : scopedMode;
  }

  function applyIfBrowser(nextMode: ThemeMode, nextColor: ColorTheme): void {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    selectedMode = nextMode;
    selectedColorTheme = nextColor;
    applyEffectiveTheme();
  }

  function syncThemeCookies(nextMode: ThemeMode, nextColor?: ColorTheme): void {
    writeSsrCookie('svadmin_color_scheme', nextMode);
    writeSsrCookie('svadmin_theme_mode', nextMode === 'system' ? getSystemPreference() : nextMode);
    if (nextColor !== undefined) writeSsrCookie('svadmin_theme', nextColor);
  }

  const scope: ThemeScope = {
    get mode() {
      return scopedMode;
    },
    get resolvedMode() {
      return resolveScopedMode();
    },
    get colorTheme() {
      return scopedColorTheme;
    },
    get themeConfig() {
      return cloneThemeConfig(scopedConfig);
    },
    setTheme(nextMode: ThemeMode) {
      scopedMode = nextMode;
      applyIfBrowser(scopedMode, scopedColorTheme);
      syncThemeCookies(scopedMode);
    },
    setColorTheme(nextColorTheme: ColorTheme) {
      scopedColorTheme = nextColorTheme;
      scopedConfig = { ...scopedConfig, colorPreset: nextColorTheme };
      applyIfBrowser(scopedMode, scopedColorTheme);
      writeSsrCookie('svadmin_theme', nextColorTheme);
    },
    toggleTheme() {
      const next: ThemeMode = resolveScopedMode() === 'dark' ? 'light' : 'dark';
      scopedMode = next;
      applyIfBrowser(scopedMode, scopedColorTheme);
      syncThemeCookies(scopedMode);
    },
  };

  setContext(THEME_SCOPE_KEY, scope);
  return scope;
}

interface ThemeOwnerEntry {
  token: ThemeOwnerToken;
  options: ThemeOwnerOptions;
}

let legacyThemeConfig: ThemeConfig = {};
let themeConfig: ThemeConfig = {};
let themeOwners: ThemeOwnerEntry[] = [];
let activePresetVars: string[] = [];
let activeCssOverrideVars: string[] = [];
let colorSelectionOverridesConfig = false;

function getActiveOwner(): ThemeOwnerEntry | undefined {
  for (let index = themeOwners.length - 1; index >= 0; index -= 1) {
    const owner = themeOwners[index];
    if (owner && isExplicitOwner(owner.options)) return owner;
  }
  return undefined;
}

function getStorage(): Storage | undefined {
  if (typeof window === 'undefined') return undefined;
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}

function readStoredTheme(): ThemeMode | undefined {
  const stored = getStorage()?.getItem(STORAGE_KEY);
  return stored === 'light' || stored === 'dark' || stored === 'system' ? stored : undefined;
}

function readStoredColorTheme(): ColorTheme {
  const stored = getStorage()?.getItem(COLOR_STORAGE_KEY)?.trim();
  // A registered preset may be re-created after this module loads, so any
  // non-empty stored id stays authoritative; unknown ids fall back at apply time.
  return stored ? stored : 'default';
}

function persistSelection(key: string, value: string): void {
  const storage = getStorage();
  if (!storage || storage.getItem(key) === value) return;
  storage.setItem(key, value);
}

let selectedMode = readStoredTheme();
let mode = $state<ThemeMode>(selectedMode ?? 'system');
const initialColorTheme = readStoredColorTheme();
let selectedColorTheme = $state<ColorTheme>(initialColorTheme);
let colorTheme = $state<ColorTheme>(initialColorTheme);

function getSystemPreference(): 'light' | 'dark' {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function removeCssProperties(keys: string[]): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  for (const key of keys) root.style.removeProperty(key);
}

function clearAppliedArtifacts(): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;

  removeCssProperties(activeCssOverrideVars);
  removeCssProperties(activePresetVars);
  activeCssOverrideVars = [];
  activePresetVars = [];
  root.classList.remove('layout-clean-flat', 'light', 'dark', 'svadmin-theme-light', 'svadmin-theme-dark');
  root.style.removeProperty('color-scheme');
  root.removeAttribute('data-theme');
  root.removeAttribute('data-theme-mode');
}

function applyThemeClasses(themeMode: ThemeMode, config: ThemeConfig): void {
  if (typeof document === 'undefined') return;
  const resolved = themeMode === 'system' ? getSystemPreference() : themeMode;
  const strategy = config.strategy ?? 'standard';
  const root = document.documentElement;

  root.classList.toggle('layout-clean-flat', config.layoutPreset === 'clean-flat');
  if (strategy === 'dark-first') {
    root.classList.toggle('light', resolved === 'light');
    root.classList.remove('dark');
  } else {
    root.classList.toggle('dark', resolved === 'dark');
    root.classList.remove('light');
  }
  root.classList.toggle('svadmin-theme-light', resolved === 'light');
  root.classList.toggle('svadmin-theme-dark', resolved === 'dark');
  root.setAttribute('data-theme-mode', resolved);

  if (!config.disableColorScheme) root.style.colorScheme = resolved;
}

function applyColorPreset(preset: ColorPreset, themeMode: ThemeMode, themeValue: (value: string) => string): void {
  if (typeof document === 'undefined') return;
  const resolved = themeMode === 'system' ? getSystemPreference() : themeMode;
  const resolvedMode = resolved === 'dark' ? 'dark' : 'light';
  const variables = withPrimaryInteractionRamps(resolvedMode === 'dark' ? preset.dark : preset.light, resolvedMode);
  const root = document.documentElement;

  for (const [key, value] of Object.entries(variables)) {
    const cssVar = key.startsWith('--') ? key : '--' + key;
    root.style.setProperty(cssVar, themeValue(value));
    activePresetVars.push(cssVar);
  }
}

function applyCssOverrides(overrides: Record<string, string>, themeValue: (value: string) => string): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;

  for (const [key, value] of Object.entries(overrides)) {
    const cssVar = key.startsWith('--') ? key : '--' + key;
    root.style.setProperty(cssVar, themeValue(value));
    activeCssOverrideVars.push(cssVar);
  }
  const resolvedMode = root.classList.contains('dark') || root.dataset['colorScheme'] === 'dark' ? 'dark' : 'light';
  for (const [key, ramp] of computeOverrideRampEntries(overrides, resolvedMode)) {
    root.style.setProperty(key, themeValue(ramp));
    activeCssOverrideVars.push(key);
  }
}

function applyEffectiveTheme(): void {
  const owner = getActiveOwner();
  const nextConfig = owner
    ? cloneThemeConfig(owner.options.themeConfig ?? owner.options.fallbackThemeConfig)
    : cloneThemeConfig(
        Object.keys(legacyThemeConfig).length ? legacyThemeConfig : themeOwners.at(-1)?.options.fallbackThemeConfig,
      );
  const nextMode = selectedMode ?? owner?.options.defaultTheme ?? 'system';
  const configuredPreset =
    !colorSelectionOverridesConfig && nextConfig.colorPreset ? resolvePreset(nextConfig.colorPreset) : undefined;
  // Unknown or retired preset ids normalize to the default preset so a stale
  // persisted value never leaves the document with an unstyled theme id.
  const preset = configuredPreset ?? builtinPresets[selectedColorTheme] ?? builtinPresets['default'];

  themeConfig = nextConfig;
  mode = nextMode;
  colorTheme = (preset?.name ?? 'default') as ColorTheme;

  if (typeof document === 'undefined') return;
  clearAppliedArtifacts();
  applyThemeClasses(mode, themeConfig);
  document.documentElement.setAttribute('data-theme', colorTheme);
  const themeValue =
    globalThis.CSS?.supports?.('color', 'oklch(0.5 0 0)') === false ? srgbThemeColor : (value: string) => value;
  if (preset) applyColorPreset(preset, mode, themeValue);
  if (themeConfig.cssOverrides) applyCssOverrides(themeConfig.cssOverrides, themeValue);
}

/**
 * Configure the legacy document owner. Configuration is replaced as a whole;
 * mounted explicit owners continue to take precedence until they unregister.
 */
export function configureTheme(config: ThemeConfig): void {
  legacyThemeConfig = cloneThemeConfig(config);
  colorSelectionOverridesConfig = false;
  if (!getActiveOwner()) applyEffectiveTheme();
}

/** Get current effective theme configuration. */
export function getThemeConfig(): ThemeConfig {
  const scope = getOptionalThemeScope();
  if (scope) return scope.themeConfig;
  return cloneThemeConfig(themeConfig);
}

/** Remove previously applied CSS overrides. */
export function clearCssOverrides(keys?: string[]): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;

  if (keys) {
    for (const key of keys) {
      const cssVar = key.startsWith('--') ? key : '--' + key;
      root.style.removeProperty(cssVar);
      activeCssOverrideVars = activeCssOverrideVars.filter((activeKey) => activeKey !== cssVar);
    }
  } else {
    removeCssProperties(activeCssOverrideVars);
    activeCssOverrideVars = [];
  }
}

export function getColorThemes() {
  return Object.values(builtinPresets).map((preset) => ({
    id: preset.name as ColorTheme,
    label: preset.label,
    color: preset.color,
  }));
}

export function getTheme(): ThemeMode {
  const scope = getOptionalThemeScope();
  if (scope) return scope.mode;
  return mode;
}

export function setTheme(newMode: ThemeMode): void {
  const scope = getOptionalThemeScope();
  if (scope) {
    scope.setTheme(newMode);
    return;
  }
  selectedMode = newMode;
  persistSelection(STORAGE_KEY, newMode);
  applyEffectiveTheme();
  writeSsrCookie('svadmin_color_scheme', newMode);
  writeSsrCookie('svadmin_theme_mode', getResolvedTheme());
}

export function toggleTheme(): void {
  const scope = getOptionalThemeScope();
  if (scope) {
    scope.toggleTheme();
    return;
  }
  const resolved = mode === 'system' ? getSystemPreference() : mode;
  setTheme(resolved === 'dark' ? 'light' : 'dark');
}

/** Resolved theme (always 'light' or 'dark', never 'system'). */
export function getResolvedTheme(): 'light' | 'dark' {
  const scope = getOptionalThemeScope();
  if (scope) return scope.resolvedMode;
  return mode === 'system' ? getSystemPreference() : mode;
}

export function getColorTheme(): ColorTheme {
  const scope = getOptionalThemeScope();
  if (scope) return scope.colorTheme;
  return colorTheme;
}

export function setColorTheme(nextColorTheme: ColorTheme): void {
  const scope = getOptionalThemeScope();
  if (scope) {
    scope.setColorTheme(nextColorTheme);
    return;
  }
  selectedColorTheme = nextColorTheme;
  colorSelectionOverridesConfig = true;
  persistSelection(COLOR_STORAGE_KEY, nextColorTheme);
  applyEffectiveTheme();
  writeSsrCookie('svadmin_theme', nextColorTheme);
}

/**
 * Register a browser-only document owner. Owners with omitted values remain
 * inert, allowing a mounted AdminApp to activate the same token after prop updates.
 */
export function registerThemeOwner(options: ThemeOwnerOptions): ThemeOwnerToken | undefined {
  if (typeof window === 'undefined' || typeof document === 'undefined') return undefined;

  const token = Symbol('svadmin-theme-owner');
  const entry = { token, options: cloneOwnerOptions(options) };
  themeOwners.push(entry);

  if (isExplicitOwner(entry.options)) {
    colorSelectionOverridesConfig = false;
  }
  if (isExplicitOwner(entry.options) || entry.options.fallbackThemeConfig) applyEffectiveTheme();

  return token;
}

/** Update one mounted owner without changing its stack order. */
export function updateThemeOwner(token: ThemeOwnerToken | undefined, options: ThemeOwnerOptions): void {
  if (!token || typeof window === 'undefined' || typeof document === 'undefined') return;
  const owner = themeOwners.find((entry) => entry.token === token);
  if (!owner) return;

  const wasExplicit = isExplicitOwner(owner.options);
  const hadFallback = owner.options.fallbackThemeConfig !== undefined;
  owner.options = cloneOwnerOptions(options);
  if (wasExplicit || isExplicitOwner(owner.options)) {
    colorSelectionOverridesConfig = false;
  }
  if (wasExplicit || isExplicitOwner(owner.options) || hadFallback || owner.options.fallbackThemeConfig)
    applyEffectiveTheme();
}

/** Remove an owner safely regardless of its position in the stack. */
export function unregisterThemeOwner(token: ThemeOwnerToken | undefined): void {
  if (!token || typeof window === 'undefined' || typeof document === 'undefined') return;
  const index = themeOwners.findIndex((entry) => entry.token === token);
  if (index === -1) return;

  const [removed] = themeOwners.splice(index, 1);
  if (removed && isExplicitOwner(removed.options)) {
    colorSelectionOverridesConfig = false;
  }
  if (removed && (isExplicitOwner(removed.options) || removed.options.fallbackThemeConfig)) applyEffectiveTheme();
}

/**
 * Derive a full tonal palette from one brand color and register it.
 * Mirrors the reference tone-scale capability without a Less variable layer.
 */
export function registerColorTheme(input: { name: string; label?: string; color: string }): ColorPreset {
  const derived = deriveColorPreset(input);
  const preset: ColorPreset = {
    name: derived.name,
    label: derived.label,
    color: derived.color,
    light: { ...derived.light },
    dark: { ...derived.dark },
  };
  registerColorPreset(preset);
  return preset;
}

/** Serialize every registered preset (built-in + custom) as a portable document. */
export function exportColorThemes(): ThemeTokenDocument {
  return exportThemeTokens(getColorPresets() as readonly DerivedColorPreset[]);
}

/**
 * Validate and register a token document. Invalid payloads throw before any
 * preset is written, so importing never leaves the registry half-updated.
 */
export function importColorThemes(payload: unknown): ColorPreset[] {
  const presets = parseThemeTokens(payload);
  for (const preset of presets) registerColorPreset(preset);
  return presets.map((preset) => ({
    name: preset.name,
    label: preset.label,
    color: preset.color,
    light: { ...preset.light },
    dark: { ...preset.dark },
  }));
}

export function resetTheme(): void {
  selectedMode = readStoredTheme();
  selectedColorTheme = readStoredColorTheme();
  mode = selectedMode ?? 'system';
  colorTheme = selectedColorTheme;
  legacyThemeConfig = {};
  themeConfig = {};
  themeOwners = [];
  colorSelectionOverridesConfig = false;
  applyEffectiveTheme();
}

if (typeof window !== 'undefined' && typeof document !== 'undefined') {
  applyEffectiveTheme();

  if (typeof window.matchMedia === 'function') {
    window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => {
      if (mode === 'system') {
        applyEffectiveTheme();
        writeSsrCookie('svadmin_theme_mode', getResolvedTheme());
      }
    });
  }
}
