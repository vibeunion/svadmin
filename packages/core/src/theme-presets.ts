// Built-in theme color presets, config types, and pure cloning/ramp helpers for @svadmin/core/theme.

import { definedOptions } from './defined-options';
import { interactionRamps } from './color-scale';

export type ThemeMode = 'light' | 'dark' | 'system';
/** Built-in preset names keep editor autocomplete; registered presets are any string. */
export type BuiltinColorTheme =
  'default' | 'blue' | 'green' | 'rose' | 'orange' | 'violet' | 'neutral' | 'indigo' | 'stripe';
export type ColorTheme = BuiltinColorTheme | (string & {});

/** Controls how the theme class is applied to <html> */
export type ThemeStrategy = 'standard' | 'dark-first';

/** A color preset defines CSS variable overrides for light and dark modes. */
export interface ColorPreset {
  /** Unique name (e.g. 'indigo', 'blue') */
  name: string;
  /** Display label (e.g. 'Indigo', 'Blue') */
  label: string;
  /** Preview swatch color (hex) for UI pickers */
  color: string;
  /** CSS variable overrides for light mode */
  light: Record<string, string>;
  /** CSS variable overrides for dark mode */
  dark: Record<string, string>;
}

/**
 * Layout preset selector:
 * - `'clean-flat'` — Canonical SVAdmin flat high-density panel refinement (`.layout-clean-flat`, applied by `AdminApp` by default).
 * - `'classic'` — Explicit opt-out to classic framed/bordered controls without `.layout-clean-flat`.
 * - `'default'` — Legacy alias preserved for backward-compatible opt-out in headless or legacy consumers.
 */
export type ThemeLayoutPreset = 'clean-flat' | 'classic' | 'default';

export interface ThemeConfig {
  /** Class strategy: 'standard' toggles '.dark', 'dark-first' toggles '.light' */
  strategy?: ThemeStrategy;
  /** Custom CSS variables to inject as overrides on <html> */
  cssOverrides?: Record<string, string>;
  /** Whether to disable the built-in color-scheme attribute */
  disableColorScheme?: boolean;
  /** Built-in color preset name (e.g. 'indigo', 'blue') or a custom ColorPreset object */
  colorPreset?: ColorPreset | string;
  /** Layout style preset: `'clean-flat'` (UI default) or `'classic'` (explicit framed opt-out; `'default'` retained as legacy alias). */
  layoutPreset?: ThemeLayoutPreset;
}

/** Explicit document-level values contributed by one mounted AdminApp. */
export interface ThemeOwnerOptions {
  /** 仅在没有显式主题 owner 或 legacy 配置时使用，不接管其他实例的主题。 */
  fallbackThemeConfig?: ThemeConfig;
  themeConfig?: ThemeConfig;
  defaultTheme?: ThemeMode;
}

/** Opaque identity used to update or unregister a mounted theme owner. */
export type ThemeOwnerToken = symbol;

export function createInitialBuiltinColorPresets(): Record<string, ColorPreset> {
  return {
    neutral: {
      name: 'neutral',
      label: 'Neutral',
      color: '#71717a',
      light: {
        '--primary': 'oklch(0.205 0.006 286)',
        '--primary-foreground': 'oklch(0.985 0 0)',
        '--ring': 'oklch(0.205 0.006 286)',
        '--sidebar-primary': 'oklch(0.205 0.006 286)',
        '--sidebar-primary-foreground': 'oklch(0.985 0 0)',
        '--sidebar-ring': 'oklch(0.205 0.006 286)',
        '--chart-1': 'oklch(0.488 0.243 264.376)',
      },
      dark: {
        '--primary': 'oklch(0.922 0.004 286)',
        '--primary-foreground': 'oklch(0.205 0.006 286)',
        '--ring': 'oklch(0.556 0.004 286)',
        '--sidebar-primary': 'oklch(0.922 0.004 286)',
        '--sidebar-primary-foreground': 'oklch(0.205 0.006 286)',
        '--sidebar-ring': 'oklch(0.556 0.004 286)',
        '--chart-1': 'oklch(0.585 0.233 264)',
      },
    },
    indigo: {
      name: 'indigo',
      label: 'Indigo',
      color: '#4f46e5',
      light: {
        '--primary': 'oklch(0.488 0.243 264.376)',
        '--primary-foreground': 'oklch(0.985 0 0)',
        '--ring': 'oklch(0.488 0.243 264.376)',
        '--sidebar-primary': 'oklch(0.488 0.243 264.376)',
        '--sidebar-primary-foreground': 'oklch(0.985 0 0)',
        '--sidebar-ring': 'oklch(0.488 0.243 264.376)',
        '--chart-1': 'oklch(0.488 0.243 264.376)',
      },
      dark: {
        '--primary': 'oklch(0.585 0.233 264)',
        '--primary-foreground': 'oklch(0.15 0.04 265)',
        '--ring': 'oklch(0.55 0.18 264)',
        '--sidebar-primary': 'oklch(0.585 0.233 264)',
        '--sidebar-primary-foreground': 'oklch(0.985 0 0)',
        '--sidebar-ring': 'oklch(0.55 0.18 264)',
        '--chart-1': 'oklch(0.585 0.233 264)',
      },
    },
    blue: {
      name: 'blue',
      label: 'Blue',
      color: '#3b82f6',
      light: {
        '--primary': 'oklch(0.546 0.245 262.881)',
        '--primary-foreground': 'oklch(0.985 0 0)',
        '--ring': 'oklch(0.546 0.245 262.881)',
        '--sidebar-primary': 'oklch(0.546 0.245 262.881)',
        '--sidebar-primary-foreground': 'oklch(0.985 0 0)',
        '--sidebar-ring': 'oklch(0.546 0.245 262.881)',
        '--chart-1': 'oklch(0.546 0.245 262.881)',
      },
      dark: {
        '--primary': 'oklch(0.623 0.214 259.815)',
        '--primary-foreground': 'oklch(0.15 0.04 265)',
        '--ring': 'oklch(0.546 0.245 262.881)',
        '--sidebar-primary': 'oklch(0.623 0.214 259.815)',
        '--sidebar-primary-foreground': 'oklch(0.985 0 0)',
        '--sidebar-ring': 'oklch(0.546 0.245 262.881)',
        '--chart-1': 'oklch(0.623 0.214 259.815)',
      },
    },
    green: {
      name: 'green',
      label: 'Green',
      color: '#22c55e',
      light: {
        '--primary': 'oklch(0.527 0.185 150.069)',
        '--primary-foreground': 'oklch(0.985 0 0)',
        '--ring': 'oklch(0.527 0.185 150.069)',
        '--sidebar-primary': 'oklch(0.527 0.185 150.069)',
        '--sidebar-primary-foreground': 'oklch(0.985 0 0)',
        '--sidebar-ring': 'oklch(0.527 0.185 150.069)',
        '--chart-1': 'oklch(0.527 0.185 150.069)',
      },
      dark: {
        '--primary': 'oklch(0.627 0.194 149.214)',
        '--primary-foreground': 'oklch(0.15 0.05 150)',
        '--ring': 'oklch(0.527 0.185 150.069)',
        '--sidebar-primary': 'oklch(0.627 0.194 149.214)',
        '--sidebar-primary-foreground': 'oklch(0.985 0 0)',
        '--sidebar-ring': 'oklch(0.527 0.185 150.069)',
        '--chart-1': 'oklch(0.627 0.194 149.214)',
      },
    },
    rose: {
      name: 'rose',
      label: 'Rose',
      color: '#f43f5e',
      light: {
        '--primary': 'oklch(0.577 0.245 27.325)',
        '--primary-foreground': 'oklch(0.985 0 0)',
        '--ring': 'oklch(0.577 0.245 27.325)',
        '--sidebar-primary': 'oklch(0.577 0.245 27.325)',
        '--sidebar-primary-foreground': 'oklch(0.985 0 0)',
        '--sidebar-ring': 'oklch(0.577 0.245 27.325)',
        '--chart-1': 'oklch(0.577 0.245 27.325)',
      },
      dark: {
        '--primary': 'oklch(0.685 0.22 27)',
        '--primary-foreground': 'oklch(0.15 0.04 27)',
        '--ring': 'oklch(0.55 0.18 27)',
        '--sidebar-primary': 'oklch(0.685 0.22 27)',
        '--sidebar-primary-foreground': 'oklch(0.985 0 0)',
        '--sidebar-ring': 'oklch(0.55 0.18 27)',
        '--chart-1': 'oklch(0.685 0.22 27)',
      },
    },
    orange: {
      name: 'orange',
      label: 'Orange',
      color: '#f97316',
      light: {
        '--primary': 'oklch(0.646 0.222 41.116)',
        '--primary-foreground': 'oklch(0.985 0 0)',
        '--ring': 'oklch(0.646 0.222 41.116)',
        '--sidebar-primary': 'oklch(0.646 0.222 41.116)',
        '--sidebar-primary-foreground': 'oklch(0.985 0 0)',
        '--sidebar-ring': 'oklch(0.646 0.222 41.116)',
        '--chart-1': 'oklch(0.646 0.222 41.116)',
      },
      dark: {
        '--primary': 'oklch(0.73 0.195 41)',
        '--primary-foreground': 'oklch(0.15 0.04 41)',
        '--ring': 'oklch(0.6 0.18 41)',
        '--sidebar-primary': 'oklch(0.73 0.195 41)',
        '--sidebar-primary-foreground': 'oklch(0.985 0 0)',
        '--sidebar-ring': 'oklch(0.6 0.18 41)',
        '--chart-1': 'oklch(0.73 0.195 41)',
      },
    },
    violet: {
      name: 'violet',
      label: 'Violet',
      color: '#8b5cf6',
      light: {
        '--primary': 'oklch(0.541 0.281 293.009)',
        '--primary-foreground': 'oklch(0.985 0 0)',
        '--ring': 'oklch(0.541 0.281 293.009)',
        '--sidebar-primary': 'oklch(0.541 0.281 293.009)',
        '--sidebar-primary-foreground': 'oklch(0.985 0 0)',
        '--sidebar-ring': 'oklch(0.541 0.281 293.009)',
        '--chart-1': 'oklch(0.541 0.281 293.009)',
      },
      dark: {
        '--primary': 'oklch(0.65 0.25 293)',
        '--primary-foreground': 'oklch(0.15 0.04 293)',
        '--ring': 'oklch(0.52 0.2 293)',
        '--sidebar-primary': 'oklch(0.65 0.25 293)',
        '--sidebar-primary-foreground': 'oklch(0.985 0 0)',
        '--sidebar-ring': 'oklch(0.52 0.2 293)',
        '--chart-1': 'oklch(0.65 0.25 293)',
      },
    },
    default: {
      name: 'default',
      label: 'Default',
      color: '#165DFF',
      light: {
        '--primary': '#165DFF',
        '--primary-foreground': '#FFFFFF',
        '--ring': '#165DFF',
        '--sidebar-primary': '#165DFF',
        '--sidebar-primary-foreground': '#FFFFFF',
        '--sidebar-ring': '#165DFF',
        '--chart-1': '#165DFF',
      },
      dark: {
        '--primary': '#3C7EFF',
        '--primary-foreground': '#FFFFFF',
        '--ring': '#3C7EFF',
        '--sidebar-primary': '#3C7EFF',
        '--sidebar-primary-foreground': '#FFFFFF',
        '--sidebar-ring': '#3C7EFF',
        '--chart-1': '#3C7EFF',
      },
    },
    stripe: {
      name: 'stripe',
      label: 'Stripe',
      color: '#635bff',
      light: {
        '--primary': 'oklch(0.54 0.24 293)',
        '--primary-foreground': 'oklch(0.99 0 0)',
        '--ring': 'oklch(0.54 0.24 293)',
        '--sidebar-primary': 'oklch(0.54 0.24 293)',
        '--sidebar-primary-foreground': 'oklch(0.99 0 0)',
        '--sidebar-ring': 'oklch(0.54 0.24 293)',
        '--chart-1': 'oklch(0.54 0.24 293)',
      },
      dark: {
        '--primary': 'oklch(0.72 0.19 293)',
        '--primary-foreground': 'oklch(0.16 0.02 270)',
        '--ring': 'oklch(0.72 0.19 293)',
        '--sidebar-primary': 'oklch(0.72 0.19 293)',
        '--sidebar-primary-foreground': 'oklch(0.16 0.02 270)',
        '--sidebar-ring': 'oklch(0.72 0.19 293)',
        '--chart-1': 'oklch(0.72 0.19 293)',
      },
    },
  };
}

export function cloneColorPreset(preset: ColorPreset): ColorPreset {
  return {
    ...preset,
    light: { ...preset.light },
    dark: { ...preset.dark },
  };
}

export function cloneThemeConfig(config: ThemeConfig = {}): ThemeConfig {
  const cloned = { ...config };
  if (config.cssOverrides) cloned.cssOverrides = { ...config.cssOverrides };
  if (typeof config.colorPreset === 'object') cloned.colorPreset = cloneColorPreset(config.colorPreset);
  return cloned;
}

export function cloneOwnerOptions(options: ThemeOwnerOptions): ThemeOwnerOptions {
  return definedOptions({
    fallbackThemeConfig:
      options.fallbackThemeConfig === undefined ? undefined : cloneThemeConfig(options.fallbackThemeConfig),
    defaultTheme: options.defaultTheme,
    themeConfig: options.themeConfig === undefined ? undefined : cloneThemeConfig(options.themeConfig),
  });
}

export function isExplicitOwner(options: ThemeOwnerOptions): boolean {
  return options.themeConfig !== undefined || options.defaultTheme !== undefined;
}

export const SEMANTIC_RAMP_BASES = [
  ['--primary', '--primary-5', '--primary-7', '--primary-3'],
  ['--success', '--success-5', '--success-7', '--success-3'],
  ['--warning', '--warning-5', '--warning-7', '--warning-3'],
  ['--destructive', '--danger-5', '--danger-7', '--danger-3'],
  ['--info', '--info-5', '--info-7', '--info-3'],
] as const;

export function computeOverrideRampEntries(
  overrides: Record<string, string>,
  mode: 'light' | 'dark',
): Array<[string, string]> {
  const explicit = new Set(Object.keys(overrides).map((key) => (key.startsWith('--') ? key : `--${key}`)));
  const entries: Array<[string, string]> = [];
  for (const [base, hover, pressed, disabled] of SEMANTIC_RAMP_BASES) {
    const value = overrides[base] ?? overrides[base.slice(2)];
    if (!value || explicit.has(hover) || explicit.has(pressed) || explicit.has(disabled)) continue;
    let ramps;
    try {
      ramps = interactionRamps(value, mode);
    } catch {
      continue;
    }
    entries.push([hover, ramps.hover], [pressed, ramps.pressed], [disabled, ramps.disabled]);
  }
  return entries;
}
