import type { ThemeConfig } from '@svadmin/core';
import { generatePerceptualRamp } from './theme-token-algorithm.js';
import {
  completeRamp,
  findToken,
  normalizeColorValue,
  normalizeModeTokens,
  parsePx,
  parseRawCssTheme,
  parseRawJsonTheme,
  readRamp,
  type RawCssResult,
  type RawTokenMap,
} from './dsm-theme-parser.js';

export interface ParsedExternalDsmTheme {
  readonly light: Readonly<Record<string, string>>;
  readonly dark: Readonly<Record<string, string>>;
  readonly cssVariables: Readonly<Record<string, string>>;
  readonly darkCssVariables: Readonly<Record<string, string>>;
  readonly colorPrimary?: string | undefined;
  readonly colorSuccess?: string | undefined;
  readonly colorWarning?: string | undefined;
  readonly colorDestructive?: string | undefined;
  readonly colorInfo?: string | undefined;
  readonly borderRadiusPx?: number | undefined;
  readonly fontSizePx?: number | undefined;
  readonly warnings: readonly string[];
}

export interface ConvertedExternalDsmThemeConfig extends ThemeConfig {
  readonly token: Record<string, string>;
  readonly components: Record<string, Record<string, string | number | boolean>>;
  readonly algorithm: readonly ['default'];
  readonly cssOverrides: Record<string, string>;
  readonly colorPreset: {
    readonly name: string;
    readonly label: string;
    readonly color: string;
    readonly light: Record<string, string>;
    readonly dark: Record<string, string>;
  };
}

export interface ConvertedExternalDsmTheme {
  readonly themeConfig: ConvertedExternalDsmThemeConfig;
  readonly cssVariables: Record<string, string>;
  readonly darkCssVariables: Record<string, string>;
  readonly warnings: string[];
}

const LIGHT_SURFACE_DEFAULTS: Record<string, string> = {
  '--background': '#F7F8FA', '--foreground': '#1D2129', '--card': '#FFFFFF', '--popover': '#FFFFFF',
  '--muted': '#F2F3F5', '--muted-foreground': '#4E5969', '--border': '#E5E6EB', '--input': '#E5E6EB',
  '--svadmin-fill-1': '#F7F8FA', '--svadmin-fill-2': '#F2F3F5', '--svadmin-fill-3': '#E5E6EB', '--svadmin-fill-4': '#C9CDD4',
  '--svadmin-text-3': '#86909C', '--svadmin-text-4': '#C9CDD4',
};
const DARK_SURFACE_DEFAULTS: Record<string, string> = {
  '--background': '#17171A', '--foreground': '#E6E6E6', '--card': '#232324', '--popover': '#373739',
  '--muted': '#2A2A2B', '--muted-foreground': '#B3B3B3', '--border': '#333335', '--input': '#5F5F60',
  '--svadmin-fill-1': 'rgb(255 255 255 / 4%)', '--svadmin-fill-2': 'rgb(255 255 255 / 8%)',
  '--svadmin-fill-3': 'rgb(255 255 255 / 12%)', '--svadmin-fill-4': 'rgb(255 255 255 / 16%)',
  '--svadmin-text-3': 'rgb(255 255 255 / 50%)', '--svadmin-text-4': 'rgb(255 255 255 / 30%)',
};

function emitRamp(
  out: Record<string, string>,
  prefix: 'primary' | 'success' | 'warning' | 'danger' | 'info',
  steps: string[],
  semanticName: string | undefined,
): void {
  for (let i = 0; i < 10; i += 1) {
    const value = steps[i];
    if (!value) continue;
    out[`--${prefix}-${i + 1}`] = value;
    out[`--color-${prefix}-${i + 1}`] = value;
    if (i < 4) {
      out[`--${prefix}-light-${i + 1}`] = value;
      out[`--color-${prefix}-light-${i + 1}`] = value;
    }
  }
  if (!steps[5]) return;
  if (semanticName) out[semanticName] = steps[5];
  if (prefix === 'primary') {
    out['--ring'] = steps[5];
    out['--sidebar-primary'] = steps[5];
    out['--sidebar-ring'] = steps[5];
    out['--link-6'] = steps[5];
    out['--chart-1'] = steps[5];
    out['--primary-5'] = steps[4] ?? steps[5];
    out['--primary-7'] = steps[6] ?? steps[5];
  }
  if (prefix === 'danger') {
    out['--danger-6'] = steps[5];
    out['--color-danger-6'] = steps[5];
    out['--destructive'] = steps[5];
  }
}

function applySurfaceAndUtilityMappings(raw: RawTokenMap, out: Record<string, string>): void {
  for (const [key, value] of Object.entries(raw)) {
    if (key.startsWith('--color-bg-')) {
      const idx = key.slice('--color-bg-'.length);
      out[key] = value;
      if (idx === '1') out['--background'] = value;
      if (idx === '2') out['--card'] = value;
      if (idx === '3') out['--popover'] = value;
      if (idx === '4' || idx === '5') out[`--svadmin-bg-${idx}`] = value;
      continue;
    }
    if (key.startsWith('--color-fill-')) {
      const idx = key.slice('--color-fill-'.length);
      out[key] = value;
      out[`--svadmin-fill-${idx}`] = value;
      if (idx === '2') {
        out['--muted'] = value;
        out['--secondary'] = value;
      }
      continue;
    }
    if (key.startsWith('--color-text-')) {
      const idx = key.slice('--color-text-'.length);
      out[key] = value;
      if (idx === '1') out['--foreground'] = value;
      if (idx === '2') out['--muted-foreground'] = value;
      if (idx === '3' || idx === '4') out[`--svadmin-text-${idx}`] = value;
      continue;
    }
    if (key.startsWith('--color-border-')) {
      const idx = key.slice('--color-border-'.length);
      out[key] = value;
      if (idx === '2') {
        out['--border'] = value;
        out['--input'] = value;
      }
    }
  }
  const radiusSmall = parsePx(raw['--border-radius-small']);
  const radiusMedium = parsePx(raw['--border-radius-medium']);
  const radiusLarge = parsePx(raw['--border-radius-large']);
  if (radiusSmall !== undefined) {
    out['--border-radius-small'] = `${radiusSmall}px`;
    out['--radius-sm'] = `${radiusSmall}px`;
  }
  if (radiusMedium !== undefined) {
    out['--border-radius-medium'] = `${radiusMedium}px`;
    out['--radius-md'] = `${radiusMedium}px`;
    out['--radius'] = `${radiusMedium}px`;
  }
  if (radiusLarge !== undefined) {
    out['--border-radius-large'] = `${radiusLarge}px`;
    out['--radius-lg'] = `${radiusLarge}px`;
  }
  const fontSize = parsePx(raw['--font-size-body']);
  if (fontSize !== undefined) {
    out['--font-size-body'] = `${fontSize}px`;
    out['--svadmin-text-body'] = `${fontSize}px`;
    out['--font-size-body-3'] = `${fontSize}px`;
  }
}

function finalizeMode(
  rawInput: RawTokenMap,
  dark: boolean,
  warnings: string[],
  source: string,
  seedRamps?: Record<string, string>,
): Record<string, string> {
  const raw = normalizeModeTokens(rawInput, warnings, source);
  const out: Record<string, string> = {};
  applySurfaceAndUtilityMappings(raw, out);
  const pending = {
    primary: readRamp(raw, ['primary', 'brand', 'brandblue']) ?? [],
    success: readRamp(raw, ['success']) ?? [],
    warning: readRamp(raw, ['warning']) ?? [],
    danger: readRamp(raw, ['danger', 'error']) ?? [],
    info: readRamp(raw, ['info']) ?? [],
  };
  const seeds: Record<keyof typeof pending, string | undefined> = {
    primary: findToken(raw, ['--primary', '--color-primary', '--brand', '--brandblue', '--primary-6']) ?? pending.primary[5] ?? seedRamps?.['primary'],
    success: findToken(raw, ['--success', '--color-success', '--success-6']) ?? pending.success[5] ?? seedRamps?.['success'],
    warning: findToken(raw, ['--warning', '--color-warning', '--warning-6']) ?? pending.warning[5] ?? seedRamps?.['warning'],
    danger: findToken(raw, ['--destructive', '--danger-6', '--color-danger-6', '--error-6']) ?? pending.danger[5] ?? seedRamps?.['danger'],
    info: findToken(raw, ['--info', '--color-info', '--info-6']) ?? pending.info[5] ?? seedRamps?.['info'],
  };
  const primary = completeRamp(pending.primary, seeds.primary, dark);
  const success = completeRamp(pending.success, seeds.success, dark);
  const warning = completeRamp(pending.warning, seeds.warning, dark);
  const danger = completeRamp(pending.danger, seeds.danger, dark);
  const info = completeRamp(pending.info, seeds.info, dark);
  if (primary.some(Boolean)) emitRamp(out, 'primary', primary, '--primary');
  if (success.some(Boolean)) emitRamp(out, 'success', success, '--success');
  if (warning.some(Boolean)) emitRamp(out, 'warning', warning, '--warning');
  if (danger.some(Boolean)) emitRamp(out, 'danger', danger, '--destructive');
  if (info.some(Boolean)) emitRamp(out, 'info', info, '--info');
  if (primary[0]) out['--svadmin-fill-1'] ||= primary[0];
  for (const [key, value] of Object.entries(dark ? DARK_SURFACE_DEFAULTS : LIGHT_SURFACE_DEFAULTS)) out[key] ||= value;
  if (dark) {
    out['--primary-light-1'] ||= 'color-mix(in srgb, var(--primary) 16%, var(--card))';
    out['--primary-light-2'] ||= 'color-mix(in srgb, var(--primary) 24%, var(--card))';
    out['--primary-light-3'] ||= 'color-mix(in srgb, var(--primary) 34%, var(--card))';
    out['--danger-light-1'] ||= 'color-mix(in srgb, var(--destructive) 16%, var(--card))';
    out['--danger-light-2'] ||= 'color-mix(in srgb, var(--destructive) 24%, var(--card))';
    out['--danger-light-3'] ||= 'color-mix(in srgb, var(--destructive) 34%, var(--card))';
    out['--warning-light-1'] ||= 'color-mix(in srgb, var(--warning) 16%, var(--card))';
    out['--warning-light-2'] ||= 'color-mix(in srgb, var(--warning) 24%, var(--card))';
    out['--warning-light-3'] ||= 'color-mix(in srgb, var(--warning) 34%, var(--card))';
    out['--success-light-1'] ||= 'color-mix(in srgb, var(--success) 16%, var(--card))';
    out['--success-light-2'] ||= 'color-mix(in srgb, var(--success) 24%, var(--card))';
    out['--success-light-3'] ||= 'color-mix(in srgb, var(--success) 34%, var(--card))';
  }
  for (const [key, value] of Object.entries(raw)) if (key.startsWith('--') && !(key in out)) out[key] = value;
  if (!out['--primary']) {
    warnings.push(`${source}: missing primary color token; using default primary`);
    out['--primary'] = '#165DFF';
  }
  out['--ring'] ||= out['--primary'];
  out['--success'] ||= '#00B42A';
  out['--warning'] ||= '#FF7D00';
  out['--destructive'] ||= '#F53F3F';
  out['--info'] ||= '#3491FA';
  return out;
}

function deriveSeedsFromLight(light: Readonly<Record<string, string>>): Record<string, string> {
  return {
    primary: normalizeColorValue(light['--primary-6'] ?? light['--primary'] ?? '') ?? '#165DFF',
    success: normalizeColorValue(light['--success-6'] ?? light['--success'] ?? '') ?? '#00B42A',
    warning: normalizeColorValue(light['--warning-6'] ?? light['--warning'] ?? '') ?? '#FF7D00',
    danger: normalizeColorValue(light['--danger-6'] ?? light['--destructive'] ?? '') ?? '#F53F3F',
    info: normalizeColorValue(light['--info-6'] ?? light['--info'] ?? '') ?? '#3491FA',
  };
}

function buildParsed(raw: RawCssResult, warnings: string[]): ParsedExternalDsmTheme {
  const light = finalizeMode(raw.light, false, warnings, 'light');
  const seeds = deriveSeedsFromLight(light);
  const hasDarkInput = Object.keys(raw.dark).length > 0;
  const dark = finalizeMode(hasDarkInput ? raw.dark : {}, true, warnings, 'dark', seeds);
  if (!hasDarkInput) {
    for (const [prefix, seedKey] of [['primary', 'primary'], ['success', 'success'], ['warning', 'warning'], ['danger', 'danger'], ['info', 'info']] as const) {
      const ramp = generatePerceptualRamp(seeds[seedKey] as string, true);
      emitRamp(dark, prefix, [...ramp], prefix === 'primary' ? '--primary' : prefix === 'danger' ? '--destructive' : `--${prefix}`);
    }
    dark['--background'] = 'color-mix(in srgb, var(--primary) 4%, #17171A)';
    dark['--card'] = 'color-mix(in srgb, var(--primary) 6%, #17171A)';
    dark['--popover'] = 'color-mix(in srgb, var(--primary) 8%, #1F1F21)';
  }
  const radius = parsePx(raw.light['--border-radius-medium'] ?? raw.light['--border-radius-small']);
  const font = parsePx(raw.light['--font-size-body']);
  return {
    light, dark, cssVariables: light, darkCssVariables: dark,
    colorPrimary: light['--primary'],
    colorSuccess: light['--success'],
    colorWarning: light['--warning'],
    colorDestructive: light['--destructive'],
    colorInfo: light['--info'],
    ...(radius !== undefined ? { borderRadiusPx: radius } : {}),
    ...(font !== undefined ? { fontSizePx: font } : {}),
    warnings: [...warnings],
  };
}

export function parseExternalDsmThemeCss(cssText: string): ParsedExternalDsmTheme {
  const warnings: string[] = [];
  return buildParsed(parseRawCssTheme(cssText, warnings), warnings);
}

export function parseExternalDsmThemeJson(jsonInput: string | Readonly<Record<string, unknown>>): ParsedExternalDsmTheme {
  const warnings: string[] = [];
  return buildParsed(parseRawJsonTheme(jsonInput, warnings), warnings);
}

function convertFromParsed(parsed: ParsedExternalDsmTheme, warnings: string[]): ConvertedExternalDsmTheme {
  warnings.push(...parsed.warnings);
  const cssVariables = { ...parsed.cssVariables };
  const darkCssVariables = { ...parsed.darkCssVariables };
  const token: Record<string, string> = {
    colorPrimary: parsed.colorPrimary ?? cssVariables['--primary'] ?? '#165DFF',
    colorSuccess: parsed.colorSuccess ?? cssVariables['--success'] ?? '#00B42A',
    colorWarning: parsed.colorWarning ?? cssVariables['--warning'] ?? '#FF7D00',
    colorError: parsed.colorDestructive ?? cssVariables['--destructive'] ?? '#F53F3F',
    colorInfo: parsed.colorInfo ?? cssVariables['--info'] ?? '#3491FA',
    colorBgLayout: cssVariables['--background'] ?? '#F7F8FA',
    colorBgContainer: cssVariables['--card'] ?? '#FFFFFF',
    colorBgElevated: cssVariables['--popover'] ?? '#FFFFFF',
    colorText: cssVariables['--foreground'] ?? '#1D2129',
    colorTextSecondary: cssVariables['--muted-foreground'] ?? '#4E5969',
    colorBorder: cssVariables['--border'] ?? '#E5E6EB',
    borderRadius: `${parsed.borderRadiusPx ?? 4}px`,
    fontSize: `${parsed.fontSizePx ?? 14}px`,
  };
  const themeConfig: ConvertedExternalDsmThemeConfig = {
    cssOverrides: cssVariables,
    token,
    components: parsed.borderRadiusPx !== undefined ? { Button: { borderRadius: parsed.borderRadiusPx } } : {},
    algorithm: ['default'],
    colorPreset: {
      name: 'external-dsm',
      label: 'External DSM',
      color: token['colorPrimary'] ?? '#165DFF',
      light: cssVariables,
      dark: darkCssVariables,
    },
  };
  return { themeConfig, cssVariables, darkCssVariables, warnings };
}

export function convertExternalDsmThemeToConfig(
  input: string | Readonly<Record<string, unknown>>,
): ConvertedExternalDsmTheme {
  const warnings: string[] = [];
  if (typeof input === 'string') {
    const trimmed = input.trim();
    if (trimmed.startsWith('{') || trimmed.startsWith('[')) return convertFromParsed(parseExternalDsmThemeJson(trimmed), warnings);
    return convertFromParsed(parseExternalDsmThemeCss(input), warnings);
  }
  return convertFromParsed(parseExternalDsmThemeJson(input), warnings);
}
