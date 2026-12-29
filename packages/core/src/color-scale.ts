// eslint-disable-next-line @typescript-eslint/triple-slash-reference -- ambient module declarations for strict-svelte builds
/// <reference path="./vendor-types.d.ts" />
/**
 * 基于 `culori` 的 OKLCH 感知色阶生成、CSS Color 4 色域映射与主题 Token 交换引擎。
 *
 * 支持 `rgb()` / `rgba()`、`hsl()` / `hsla()`、`oklch()` 及 3/6/8 位十六进制颜色解析，
 * 并在 OKLCH 空间完成 CSS Color 4 感知色域收敛（Gamut Mapping）与 WCAG 相对亮度对比度计算。
 */
import {
  converter,
  formatHex,
  parse as culoriParse,
  parseHex as culoriParseHex,
  toGamut,
  wcagContrast,
  wcagLuminance,
  type Color,
} from 'culori';

export interface ColorScaleStep {
  /** 1 = lightest, 10 = darkest. */
  step: number;
  /** `oklch(L C H)` string, directly assignable to a CSS variable. */
  value: string;
  /** Clamped sRGB hex, for swatches and contrast checks. */
  hex: string;
}

/** Structural subset of `ColorPreset`; keeps this module rune-free. */
export interface DerivedColorPreset {
  name: string;
  label: string;
  color: string;
  light: Record<string, string>;
  dark: Record<string, string>;
}

export interface ThemeTokenDocument {
  version: 1;
  presets: DerivedColorPreset[];
}

const HEX_3_6_8_PATTERN = /^#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$/i;
const SUPPORTED_CSS_COLOR_PREFIX = /^(?:#(?:[0-9a-f]{3}|[0-9a-f]{6}|[0-9a-f]{8})$|(?:rgb|rgba|hsl|hsla|oklch)\([^;{}]+\))$/i;
const MAX_PRESETS = 64;
const MAX_VARIABLES = 64;

const convertToOklch = converter('oklch');
const convertToRgb = converter('rgb');
const mapOklchToSrgbGamut = toGamut('rgb', 'oklch');

function clamp01(value: number): number {
  return value < 0 ? 0 : value > 1 ? 1 : value;
}

function normalizeHue(hue: number | undefined): number {
  if (hue === undefined || !Number.isFinite(hue)) return 0;
  return ((hue % 360) + 360) % 360;
}

/**
 * 使用 `culori` 解析受支持的 CSS 颜色字面量（3/6/8 位 Hex、`rgb()`、`hsl()`、`oklch()`）。
 * 拒绝裸命名色或注入分号/花括号的非法表达式。
 */
function parseSupportedColor(input: string): Color {
  if (typeof input !== 'string') {
    throw new TypeError(`Expected a CSS color string, received: ${String(input)}`);
  }
  const trimmed = input.trim();
  if (!SUPPORTED_CSS_COLOR_PREFIX.test(trimmed)) {
    throw new TypeError(`Unsupported or malformed CSS color: ${input}`);
  }
  const parsed = trimmed.startsWith('#') ? culoriParseHex(trimmed) : culoriParse(trimmed);
  if (!parsed) {
    throw new TypeError(`Failed to parse CSS color: ${input}`);
  }
  return parsed;
}

/** 解析 3/6/8 位十六进制颜色并返回归一化 `[0, 1]` sRGB 通道。 */
export function parseHex(hex: string): { r: number; g: number; b: number } {
  if (typeof hex !== 'string' || !HEX_3_6_8_PATTERN.test(hex.trim())) {
    throw new TypeError(`Expected a 3-, 6-, or 8-digit hex color, received: ${String(hex)}`);
  }
  const parsed = culoriParseHex(hex.trim());
  if (!parsed) {
    throw new TypeError(`Expected a valid hex color, received: ${hex}`);
  }
  const rgb = convertToRgb(parsed);
  return {
    r: clamp01(rgb.r),
    g: clamp01(rgb.g),
    b: clamp01(rgb.b),
  };
}

/** 将 Hex 或受支持的 CSS 颜色（`rgb()` / `hsl()` / `oklch()` / 3,6,8 位 Hex）转换为 OKLCH。 */
export function hexToOklch(color: string): { l: number; c: number; h: number } {
  const parsed = parseSupportedColor(color);
  const ok = convertToOklch(parsed);
  return {
    l: clamp01(ok.l),
    c: Math.max(0, ok.c ?? 0),
    h: normalizeHue(ok.h),
  };
}

/** 使用 `culori` CSS Color 4 感知色域映射将 OKLCH 转换为 sRGB 通道与大写 `#RRGGBB`。 */
function oklchToGamutHex(l: number, c: number, h: number): string {
  const mapped = mapOklchToSrgbGamut({
    mode: 'oklch',
    l: clamp01(l),
    c: Math.max(0, c),
    h: normalizeHue(h),
  });
  return formatHex(mapped).toUpperCase();
}

export function formatOklch(l: number, c: number, h: number): string {
  const roundedHue = Math.round(normalizeHue(h) * 10) / 10;
  return `oklch(${Math.round(clamp01(l) * 1000) / 1000} ${Math.round(Math.max(0, c) * 1000) / 1000} ${roundedHue})`;
}

/** Convert an OKLCH triple to a CSS Color 4 gamut-mapped sRGB hex string. */
export function oklchToHex(l: number, c: number, h: number): string {
  return oklchToGamutHex(l, c, h);
}

/** Contrast helpers shared by the token audit (backed by `culori` WCAG 2.1 luminance & contrast). */
export function hexLuminance(color: string): number {
  return wcagLuminance(parseSupportedColor(color));
}

export function hexContrastRatio(a: string, b: string): number {
  return wcagContrast(parseSupportedColor(a), parseSupportedColor(b));
}

/** Pick the foreground with the higher contrast ratio (WCAG relative luminance). */
export function pickReadableForeground(backgroundColor: string): string {
  return hexContrastRatio(backgroundColor, '#FFFFFF') >= hexContrastRatio(backgroundColor, '#111111')
    ? '#FFFFFF'
    : '#111111';
}

/**
 * Derive a 10-step tonal scale from a brand color (`#RGB`, `#RRGGBB`, `#RRGGBBAA`, `rgb()`, `hsl()`, `oklch()`).
 * Step 1 is the lightest tint, step 10 the darkest shade; hue is preserved.
 */
export function generateColorScale(color: string): ColorScaleStep[] {
  const { c: baseChroma, h } = hexToOklch(color);
  const lightest = 0.975;
  const darkest = 0.26;
  const steps: ColorScaleStep[] = [];
  for (let step = 1; step <= 10; step += 1) {
    const ratio = (step - 1) / 9;
    const lightness = lightest - (lightest - darkest) * ratio;
    // 中间阶色度峰值最高，两端趋近中性色。
    const chroma = baseChroma * (0.35 + 0.65 * Math.sin(Math.PI * (0.15 + 0.7 * ratio)));
    steps.push({
      step,
      value: formatOklch(lightness, chroma, h),
      hex: oklchToGamutHex(lightness, chroma, h),
    });
  }
  return steps;
}

/**
 * Nudge lightness until the color reaches `minimum` contrast against a surface.
 */
function contrastAdjusted(
  lightness: number,
  chroma: number,
  hue: number,
  surfaceHex: string,
  minimum: number,
): { value: string; hex: string } {
  const step = hexLuminance(surfaceHex) > 0.5 ? -0.008 : 0.008;
  let current = clamp01(lightness);
  let hex = oklchToGamutHex(current, chroma, hue);
  const target = minimum + 0.1;
  for (let index = 0; index < 80 && hexContrastRatio(hex, surfaceHex) < target; index += 1) {
    const next = clamp01(current + step);
    if (next === current) break;
    current = next;
    hex = oklchToGamutHex(current, chroma, hue);
  }
  return { value: formatOklch(current, chroma, hue), hex };
}

/** Lightness step used by `generateColorScale` (step 1 → 10). */
const SCALE_LIGHTNESS_STEP = (0.975 - 0.26) / 9;

const OFFICIAL_INTERACTION_RAMPS: Record<string, { hover: string; pressed: string; disabled: string }> = {
  '#165DFF': { hover: '#4080FF', pressed: '#0E42D2', disabled: '#94BFFF' },
  '#3C7EFF': { hover: '#306FFF', pressed: '#689FFF', disabled: '#0E32A6' },
  '#00B42A': { hover: '#23C343', pressed: '#009A29', disabled: '#7BE188' },
  '#27C346': { hover: '#1DB440', pressed: '#50D266', disabled: '#0A802D' },
  '#FF7D00': { hover: '#FF9A2E', pressed: '#D25F00', disabled: '#FFCF8B' },
  '#FF9626': { hover: '#FF8D1F', pressed: '#FFB357', disabled: '#A64B0A' },
  '#F53F3F': { hover: '#F76560', pressed: '#CB272D', disabled: '#FBACA3' },
  '#F76965': { hover: '#F54E4E', pressed: '#F98D86', disabled: '#A1161F' },
  '#3491FA': { hover: '#57A9FB', pressed: '#206CCF', disabled: '#9FD4FD' },
  '#5AAAFB': { hover: '#469AFA', pressed: '#7DC1FC', disabled: '#134CA3' },
};

export interface InteractionRamps {
  /** color-5, hover. */
  hover: string;
  /** color-7, pressed. */
  pressed: string;
  /** color-3, general disabled fill. */
  disabled: string;
}

function normalizeCanonicalHex6(color: string): string | undefined {
  const trimmed = color.trim();
  if (!/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(trimmed)) return undefined;
  const parsed = culoriParseHex(trimmed);
  return parsed ? formatHex(parsed).toUpperCase() : undefined;
}

function canonicalSeedHex(color: string): string {
  const parsed = parseSupportedColor(color);
  return formatHex(mapOklchToSrgbGamut(convertToOklch(parsed))).toUpperCase();
}

/** Preserve arbitrary CSS values; lower opaque `oklch(...)` literals into gamut-mapped sRGB `#RRGGBB`. */
export function srgbThemeColor(value: string): string {
  const trimmed = value.trim();
  if (!/^oklch\([^;/]+\)$/i.test(trimmed)) return value;
  try {
    const parsed = culoriParse(trimmed);
    if (!parsed || (parsed.alpha !== undefined && parsed.alpha < 1)) return value;
    const ok = convertToOklch(parsed);
    return oklchToGamutHex(ok.l, ok.c ?? 0, normalizeHue(ok.h));
  } catch {
    return value;
  }
}

/**
 * Hover / pressed / disabled fills for one brand color.
 * Known reference bases return the pinned hex. Every other color shifts lightness
 * by the existing OKLCH scale step so imported themes stay on the same ramp.
 */
export function interactionRamps(color: string, mode: 'light' | 'dark' = 'light'): InteractionRamps {
  const official = normalizeCanonicalHex6(color);
  if (official && OFFICIAL_INTERACTION_RAMPS[official]) return OFFICIAL_INTERACTION_RAMPS[official];
  const { l, c, h } = hexToOklch(color);
  if (mode === 'dark') {
    return {
      hover: formatOklch(clamp01(l - SCALE_LIGHTNESS_STEP * 0.65), c, h),
      pressed: formatOklch(clamp01(l + SCALE_LIGHTNESS_STEP * 0.9), c, h),
      disabled: formatOklch(clamp01(l - SCALE_LIGHTNESS_STEP * 2.2), c * 0.85, h),
    };
  }
  return {
    hover: formatOklch(clamp01(l + SCALE_LIGHTNESS_STEP), c, h),
    pressed: formatOklch(clamp01(l - SCALE_LIGHTNESS_STEP), c, h),
    disabled: formatOklch(clamp01(l + SCALE_LIGHTNESS_STEP * 3), c, h),
  };
}

/** Add primary 3/5/7 when a preset did not already declare them. */
export function withPrimaryInteractionRamps(
  variables: Record<string, string>,
  mode: 'light' | 'dark' = 'light',
): Record<string, string> {
  const primary = variables['--primary'];
  if (!primary || variables['--primary-5'] || variables['--primary-7'] || variables['--primary-3']) {
    return variables;
  }
  try {
    const ramps = interactionRamps(primary, mode);
    return {
      ...variables,
      '--primary-5': ramps.hover,
      '--primary-7': ramps.pressed,
      '--primary-3': ramps.disabled,
    };
  } catch {
    return variables;
  }
}

function chartPalette(
  _scale: ColorScaleStep[],
  hue: number,
  chroma: number,
  lightness: number,
  surfaceHex: string,
): Record<string, string> {
  const offsets = [0, 32, -32, 64, -64];
  return Object.fromEntries(offsets.map((offset, index) => {
    if (index === 0) return ['--chart-1', contrastAdjusted(lightness, chroma, hue, surfaceHex, 3).value];
    return [`--chart-${index + 1}`, contrastAdjusted(lightness, chroma, hue + offset, surfaceHex, 3).value];
  }));
}

function blendHexOver(fgHex: string, bgHex: string, alpha: number): string {
  const fg = convertToRgb(parseSupportedColor(fgHex));
  const bg = convertToRgb(parseSupportedColor(bgHex));
  return formatHex({
    mode: 'rgb',
    r: clamp01(fg.r * alpha + bg.r * (1 - alpha)),
    g: clamp01(fg.g * alpha + bg.g * (1 - alpha)),
    b: clamp01(fg.b * alpha + bg.b * (1 - alpha)),
  }).toUpperCase();
}

function rgbAlpha(color: string, pct: number): string {
  const rgb = convertToRgb(parseSupportedColor(color));
  return `rgb(${Math.round(clamp01(rgb.r) * 255)} ${Math.round(clamp01(rgb.g) * 255)} ${Math.round(clamp01(rgb.b) * 255)} / ${pct}%)`;
}

/**
 * Build light/dark CSS variable bundles for one brand color.
 * Keys mirror the built-in presets so `registerColorPreset` can consume it.
 */
export function deriveColorPreset(input: { name: string; label?: string; color: string }): DerivedColorPreset {
  const name = input.name?.trim();
  if (!name) throw new TypeError('deriveColorPreset requires a non-empty name');
  const rawColor = input.color?.trim() ?? '';
  const source = hexToOklch(rawColor);
  const normalizedHex = normalizeCanonicalHex6(rawColor) ?? canonicalSeedHex(rawColor);
  const scale = generateColorScale(rawColor);
  const lightForeground = '#FFFFFF';
  const darkForeground = '#111111';
  const lightPrimary = contrastAdjusted(source.l, source.c, source.h, '#FFFFFF', 4.5);
  const darkPrimary = contrastAdjusted(Math.min(0.82, source.l + 0.12), source.c, source.h, '#111111', 4.5);
  const lightRamps = interactionRamps(lightPrimary.value, 'light');
  const darkRamps = interactionRamps(darkPrimary.value, 'dark');
  const scaleVars = Object.fromEntries(scale.map((step) => [`--primary-${step.step}`, step.value]));
  const darkReversedScaleVars = Object.fromEntries(
    scale.map((step, index) => [`--primary-${10 - index}`, step.value]),
  );
  const darkAccent = blendHexOver(darkPrimary.hex, '#17171A', 0.22);

  return {
    name,
    label: input.label?.trim() || name,
    color: normalizedHex,
    light: {
      ...scaleVars,
      '--primary': lightPrimary.value,
      '--primary-foreground': lightForeground,
      '--primary-5': lightRamps.hover,
      '--primary-6': lightPrimary.value,
      '--primary-7': lightRamps.pressed,
      '--primary-3': lightRamps.disabled,
      '--primary-light-1': scale[0]?.value ?? lightPrimary.value,
      '--primary-light-2': scale[1]?.value ?? lightPrimary.value,
      '--primary-light-3': lightRamps.disabled,
      '--primary-light-4': scale[3]?.value ?? lightRamps.hover,
      '--accent': scale[0]?.value ?? lightPrimary.value,
      '--accent-foreground': lightRamps.pressed,
      '--ring': lightPrimary.value,
      '--sidebar-primary': lightPrimary.value,
      '--sidebar-primary-foreground': lightForeground,
      '--sidebar-accent': scale[0]?.value ?? lightPrimary.value,
      '--sidebar-accent-foreground': lightRamps.pressed,
      '--sidebar-ring': lightPrimary.value,
      ...chartPalette(scale, source.h, source.c, source.l, '#FFFFFF'),
    },
    dark: {
      ...darkReversedScaleVars,
      '--primary': darkPrimary.value,
      '--primary-foreground': darkForeground,
      '--primary-5': darkRamps.hover,
      '--primary-6': darkPrimary.value,
      '--primary-7': darkRamps.pressed,
      '--primary-3': darkRamps.disabled,
      '--primary-light-1': rgbAlpha(darkPrimary.hex, 20),
      '--primary-light-2': rgbAlpha(darkPrimary.hex, 35),
      '--primary-light-3': rgbAlpha(darkPrimary.hex, 50),
      '--primary-light-4': rgbAlpha(darkPrimary.hex, 65),
      '--accent': darkAccent,
      '--accent-foreground': darkRamps.pressed,
      '--ring': scale[4]?.value ?? darkPrimary.value,
      '--sidebar-primary': darkPrimary.value,
      '--sidebar-primary-foreground': darkForeground,
      '--sidebar-accent': darkAccent,
      '--sidebar-accent-foreground': darkRamps.pressed,
      '--sidebar-ring': scale[4]?.value ?? darkPrimary.value,
      ...chartPalette(scale, source.h, source.c * 1.05, Math.min(0.82, source.l + 0.12), '#111111'),
    },
  };
}

/**
 * Derive a complete 10-step + 4-step light tonal CSS variable bundle for any
 * semantic color (`primary`, `success`, `warning`, `danger`, `info`).
 */
export function deriveSemanticColorScale(
  color: string,
  prefix: 'primary' | 'success' | 'warning' | 'danger' | 'info',
  mode: 'light' | 'dark' = 'light',
): Record<string, string> {
  const normalized = color.trim();
  const source = hexToOklch(normalized);
  const scale = generateColorScale(normalized);
  const base = mode === 'dark'
    ? contrastAdjusted(Math.min(0.82, source.l + 0.12), source.c, source.h, '#111111', 4.5)
    : contrastAdjusted(source.l, source.c, source.h, '#FFFFFF', 4.5);
  const ramps = interactionRamps(base.value, mode);
  const out: Record<string, string> = {};

  if (mode === 'dark') {
    for (let index = 0; index < scale.length; index += 1) {
      const step = 10 - index;
      const val = scale[index]?.value ?? base.value;
      out[`--${prefix}-${step}`] = val;
      out[`--color-${prefix}-${step}`] = val;
    }
    const darkStep1 = rgbAlpha(base.hex, 16);
    const darkStep2 = rgbAlpha(base.hex, 28);
    out[`--${prefix}-1`] = darkStep1;
    out[`--${prefix}-2`] = darkStep2;
    out[`--color-${prefix}-1`] = darkStep1;
    out[`--color-${prefix}-2`] = darkStep2;
    out[`--${prefix}-light-1`] = rgbAlpha(base.hex, 20);
    out[`--${prefix}-light-2`] = rgbAlpha(base.hex, 35);
    out[`--${prefix}-light-3`] = rgbAlpha(base.hex, 50);
    out[`--${prefix}-light-4`] = rgbAlpha(base.hex, 65);
  } else {
    for (const entry of scale) {
      out[`--${prefix}-${entry.step}`] = entry.value;
      out[`--color-${prefix}-${entry.step}`] = entry.value;
    }
    out[`--${prefix}-light-1`] = scale[0]?.value ?? base.value;
    out[`--${prefix}-light-2`] = scale[1]?.value ?? base.value;
    out[`--${prefix}-light-3`] = ramps.disabled;
    out[`--${prefix}-light-4`] = scale[3]?.value ?? ramps.hover;
  }

  out[`--${prefix}-3`] = ramps.disabled;
  out[`--${prefix}-5`] = ramps.hover;
  out[`--${prefix}-6`] = normalized;
  out[`--${prefix}-7`] = ramps.pressed;
  out[`--color-${prefix}-3`] = ramps.disabled;
  out[`--color-${prefix}-5`] = ramps.hover;
  out[`--color-${prefix}-6`] = normalized;
  out[`--color-${prefix}-7`] = ramps.pressed;
  for (let step = 1; step <= 4; step += 1) {
    const val = out[`--${prefix}-light-${step}`];
    if (val) out[`--color-${prefix}-light-${step}`] = val;
  }
  return out;
}

function assertVariableMap(value: unknown, label: string): asserts value is Record<string, string> {
  if (!value || typeof value !== 'object' || Array.isArray(value)) {
    throw new TypeError(`${label} must be an object of CSS variable values`);
  }
  const entries = Object.entries(value);
  if (entries.length === 0 || entries.length > MAX_VARIABLES) {
    throw new TypeError(`${label} must declare between 1 and ${MAX_VARIABLES} variables`);
  }
  for (const [key, variable] of entries) {
    if (!/^--[a-z0-9-]{1,64}$/i.test(key)) throw new TypeError(`${label} has an invalid CSS variable name: ${key}`);
    if (typeof variable !== 'string' || variable.trim() === '' || variable.length > 200) {
      throw new TypeError(`${label}.${key} must be a non-empty string`);
    }
    // Token exchange is a data contract: only color syntax, never arbitrary CSS.
    if (!/^(?:oklch\(|#|rgb\(|rgba\(|hsl\(|hsla\(|var\(--)/i.test(variable.trim()) || /[;{}]/.test(variable)) {
      throw new TypeError(`${label}.${key} is not a color token value: ${variable}`);
    }
  }
}

/** Serialize presets into a portable, versioned document. */
export function exportThemeTokens(presets: readonly DerivedColorPreset[]): ThemeTokenDocument {
  return {
    version: 1,
    presets: presets.map((preset) => ({
      name: preset.name,
      label: preset.label,
      color: preset.color,
      light: { ...preset.light },
      dark: { ...preset.dark },
    })),
  };
}

/** Validate and clone a token document without mutating shared state. */
export function parseThemeTokens(payload: unknown): DerivedColorPreset[] {
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) {
    throw new TypeError('Theme token document must be an object');
  }
  const document = payload as Partial<ThemeTokenDocument>;
  if (document.version !== 1) throw new TypeError('Unsupported theme token document version; expected 1');
  if (!Array.isArray(document.presets) || document.presets.length === 0 || document.presets.length > MAX_PRESETS) {
    throw new TypeError(`Theme token document must declare between 1 and ${MAX_PRESETS} presets`);
  }
  const seen = new Set<string>();
  return document.presets.map((raw, index) => {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      throw new TypeError(`Theme token preset at index ${index} must be an object`);
    }
    const { name, label, color } = raw as Partial<DerivedColorPreset>;
    if (typeof name !== 'string' || !/^[a-z][a-z0-9-]{0,31}$/.test(name)) {
      throw new TypeError(`Theme token preset at index ${index} has an invalid name`);
    }
    if (seen.has(name)) throw new TypeError(`Duplicate theme token preset: ${name}`);
    seen.add(name);
    if (typeof color !== 'string') {
      throw new TypeError(`Theme token preset "${name}" must declare a valid color`);
    }
    const canonicalHex = canonicalSeedHex(color);
    assertVariableMap(raw.light, `${name}.light`);
    assertVariableMap(raw.dark, `${name}.dark`);
    return {
      name,
      label: typeof label === 'string' && label.trim() !== '' ? label.trim().slice(0, 64) : name,
      color: normalizeCanonicalHex6(color) ?? canonicalHex,
      light: { ...raw.light },
      dark: { ...raw.dark },
    };
  });
}
