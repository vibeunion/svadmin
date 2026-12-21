/**
 * 3-Tier Perceptual OKLCH Design Token Derivation Engine (`Seed -> Map -> Alias -> Component`).
 *
 * Supports composable `default`, `dark` (automatic chroma attenuation + dark surface
 * luminance inversion), and `compact` density algorithms, per-component `algorithm: true`
 * state-suite derivation, and scoped inline CSS variable output for nested sub-trees.
 */

import { DEFAULT_SEMANTIC_COLORS, normalizeComponentTokenVar } from './theme-token-constants.js';

export type ThemeAlgorithmName = 'default' | 'dark' | 'compact';

export interface OklchColor {
  readonly l: number;
  readonly c: number;
  readonly h: number;
}

export interface ThemeSeedInput {
  readonly colorPrimary?: string;
  readonly colorSuccess?: string;
  readonly colorWarning?: string;
  readonly colorDestructive?: string;
  readonly colorInfo?: string;
  readonly colorNeutral?: string;
  readonly borderRadiusPx?: number;
  readonly fontSizePx?: number;
}

export interface ComponentSeedInput {
  readonly colorPrimary?: string;
  readonly borderRadiusPx?: number;
  /** When true, derives hover/active/subtle-bg/border/ring states algorithmically from `colorPrimary`. */
  readonly algorithm?: boolean;
  readonly overrides?: Readonly<Record<string, string>>;
}

export interface DeriveThemeTokensOptions {
  readonly algorithms?: readonly ThemeAlgorithmName[];
  readonly componentSeeds?: Readonly<Record<string, ComponentSeedInput>>;
}

export type TenStepRamp = readonly [
  string, string, string, string, string,
  string, string, string, string, string,
];

export interface DerivedThemeTokens {
  readonly mode: 'light' | 'dark';
  readonly compact: boolean;
  readonly ramps: {
    readonly primary: TenStepRamp;
    readonly success: TenStepRamp;
    readonly warning: TenStepRamp;
    readonly destructive: TenStepRamp;
    readonly info: TenStepRamp;
    readonly neutral: TenStepRamp;
  };
  readonly aliases: Readonly<Record<string, string>>;
  readonly componentVars: Readonly<Record<string, string>>;
  readonly cssVariables: Readonly<Record<string, string>>;
}

const HEX6_RE = /^#?([0-9a-fA-F]{6})$/u;

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

function srgbToLinear(channel: number): number {
  return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
}

function linearToSrgb(channel: number): number {
  const c = clamp(channel, 0, 1);
  return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055;
}

export function hexToOklch(hex: string): OklchColor {
  const m = HEX6_RE.exec(hex.trim());
  if (!m?.[1]) throw new Error(`Expected 6-digit hex color, received "${hex}"`);
  const num = Number.parseInt(m[1], 16);
  const r = srgbToLinear(((num >> 16) & 0xff) / 255);
  const g = srgbToLinear(((num >> 8) & 0xff) / 255);
  const b = srgbToLinear((num & 0xff) / 255);

  const lmsL = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const lmsM = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const lmsS = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);

  const L = 0.2104542553 * lmsL + 0.793617785 * lmsM - 0.0040720468 * lmsS;
  const A = 1.9779984951 * lmsL - 2.428592205 * lmsM + 0.4505937099 * lmsS;
  const B = 0.0259040371 * lmsL + 0.7827717662 * lmsM - 0.808675766 * lmsS;

  const C = Math.hypot(A, B);
  const rawHue = (Math.atan2(B, A) * 180) / Math.PI;
  const H = C < 1e-4 ? 0 : (rawHue + 360) % 360;
  return { l: clamp(L, 0, 1), c: C, h: H };
}

export function oklchToHex(color: OklchColor): string {
  const L = clamp(color.l, 0, 1);
  const C = Math.max(0, color.c);
  const rad = (color.h * Math.PI) / 180;
  const a = C * Math.cos(rad);
  const b = C * Math.sin(rad);

  const l_ = L + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = L - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = L - 0.0894841775 * a - 1.291485548 * b;

  const l = l_ * l_ * l_;
  const m = m_ * m_ * m_;
  const s = s_ * s_ * s_;

  const r = linearToSrgb(+4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s);
  const g = linearToSrgb(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s);
  const bl = linearToSrgb(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s);

  const toByte = (v: number): string => Math.round(clamp(v, 0, 1) * 255).toString(16).padStart(2, '0');
  return `#${toByte(r)}${toByte(g)}${toByte(bl)}`;
}

const LIGHT_L_TARGETS = [0.97, 0.93, 0.87, 0.79, 0.70, -1, 0.54, 0.46, 0.38, 0.30] as const;
const LIGHT_C_SCALES = [0.14, 0.26, 0.44, 0.65, 0.84, 1.0, 0.95, 0.85, 0.72, 0.58] as const;

// Dark mode perceptual ramp: steps 1..3 are muted dark surface tints, step 6 is chroma-compensated primary
const DARK_L_TARGETS = [0.20, 0.25, 0.32, 0.42, 0.53, -1, 0.70, 0.78, 0.85, 0.91] as const;
const DARK_C_SCALES = [0.24, 0.34, 0.48, 0.64, 0.80, 0.90, 0.82, 0.66, 0.46, 0.28] as const;

export function generatePerceptualRamp(seedHex: string, dark = false): TenStepRamp {
  const base = hexToOklch(seedHex);
  const lTargets = dark ? DARK_L_TARGETS : LIGHT_L_TARGETS;
  const cScales = dark ? DARK_C_SCALES : LIGHT_C_SCALES;
  const anchorL = dark ? clamp(Math.max(base.l, 0.62), 0.55, 0.76) : base.l;

  const steps = lTargets.map((targetL, idx) => {
    const l = targetL < 0 ? anchorL : targetL;
    const c = base.c * (cScales[idx] ?? 1);
    return oklchToHex({ l, c, h: base.h });
  });
  return steps as unknown as TenStepRamp;
}

function foregroundForHex(bgHex: string): string {
  const { l } = hexToOklch(bgHex);
  return l > 0.67 ? '#0f172a' : '#ffffff';
}

export function deriveComponentStateVars(
  component: string,
  seed: ComponentSeedInput,
  dark: boolean,
): Record<string, string> {
  const out: Record<string, string> = {};
  if (seed.borderRadiusPx !== undefined) {
    out[normalizeComponentTokenVar(component, 'radius')] = `${seed.borderRadiusPx}px`;
  }
  if (seed.colorPrimary) {
    if (seed.algorithm !== false) {
      const ramp = generatePerceptualRamp(seed.colorPrimary, dark);
      out[normalizeComponentTokenVar(component, 'bg')] = ramp[5];
      out[normalizeComponentTokenVar(component, 'hoverBg')] = dark ? ramp[6] : ramp[4];
      out[normalizeComponentTokenVar(component, 'activeBg')] = dark ? ramp[4] : ramp[6];
      out[normalizeComponentTokenVar(component, 'subtleBg')] = ramp[0];
      out[normalizeComponentTokenVar(component, 'borderMuted')] = ramp[2];
      out[normalizeComponentTokenVar(component, 'ring')] = ramp[5];
      out[normalizeComponentTokenVar(component, 'fg')] = foregroundForHex(ramp[5]);
    } else {
      out[normalizeComponentTokenVar(component, 'bg')] = seed.colorPrimary;
    }
  }
  if (seed.overrides) {
    for (const [k, v] of Object.entries(seed.overrides)) {
      out[normalizeComponentTokenVar(component, k)] = v;
    }
  }
  return out;
}

export function deriveThemeTokens(
  seed: ThemeSeedInput = {},
  options: DeriveThemeTokensOptions = {},
): DerivedThemeTokens {
  const algSet = new Set<ThemeAlgorithmName>(options.algorithms ?? ['default']);
  const dark = algSet.has('dark');
  const compact = algSet.has('compact');

  const primaryRamp = generatePerceptualRamp(seed.colorPrimary ?? '#2563eb', dark);
  const successRamp = generatePerceptualRamp(seed.colorSuccess ?? DEFAULT_SEMANTIC_COLORS.success, dark);
  const warningRamp = generatePerceptualRamp(seed.colorWarning ?? DEFAULT_SEMANTIC_COLORS.warning, dark);
  const destructiveRamp = generatePerceptualRamp(seed.colorDestructive ?? DEFAULT_SEMANTIC_COLORS.destructive, dark);
  const infoRamp = generatePerceptualRamp(seed.colorInfo ?? DEFAULT_SEMANTIC_COLORS.info, dark);
  const neutralRamp = generatePerceptualRamp(seed.colorNeutral ?? '#64748b', dark);

  const baseRadius = Math.max(0, (seed.borderRadiusPx ?? 8) - (compact ? 2 : 0));
  const baseFont = Math.max(11, (seed.fontSizePx ?? 14) - (compact ? 1 : 0));

  const aliases: Record<string, string> = {
    '--background': dark ? '#0f172a' : '#ffffff',
    '--foreground': dark ? '#f8fafc' : '#0f172a',
    '--card': dark ? '#131c31' : '#ffffff',
    '--card-foreground': dark ? '#f8fafc' : '#0f172a',
    '--popover': dark ? '#17223b' : '#ffffff',
    '--popover-foreground': dark ? '#f8fafc' : '#0f172a',
    '--muted': dark ? neutralRamp[1] : neutralRamp[0],
    '--muted-foreground': dark ? neutralRamp[7] : neutralRamp[6],
    '--border': dark ? neutralRamp[2] : neutralRamp[2],
    '--primary': primaryRamp[5],
    '--primary-foreground': foregroundForHex(primaryRamp[5]),
    '--primary-hover': dark ? primaryRamp[6] : primaryRamp[4],
    '--primary-active': dark ? primaryRamp[4] : primaryRamp[6],
    '--primary-subtle': primaryRamp[0],
    '--ring': primaryRamp[5],
    '--success': successRamp[5],
    '--warning': warningRamp[5],
    '--destructive': destructiveRamp[5],
    '--info': infoRamp[5],
    '--radius': `${baseRadius}px`,
    '--svadmin-font-size-base': `${baseFont}px`,
    '--svadmin-density': compact ? 'compact' : 'default',
    '--svadmin-control-height': compact ? '28px' : '32px',
    '--svadmin-table-row-height': compact ? '36px' : '44px',
    '--svadmin-card-padding': compact ? '12px' : '20px',
  };

  const paletteVars: Record<string, string> = {};
  const registerRamp = (role: string, ramp: TenStepRamp): void => {
    ramp.forEach((hex, idx) => {
      paletteVars[`--svadmin-palette-${role}-${idx + 1}`] = hex;
    });
  };
  registerRamp('primary', primaryRamp);
  registerRamp('success', successRamp);
  registerRamp('warning', warningRamp);
  registerRamp('destructive', destructiveRamp);
  registerRamp('info', infoRamp);
  registerRamp('neutral', neutralRamp);

  const componentVars: Record<string, string> = {};
  for (const [comp, compSeed] of Object.entries(options.componentSeeds ?? {})) {
    Object.assign(componentVars, deriveComponentStateVars(comp, compSeed, dark));
  }

  return {
    mode: dark ? 'dark' : 'light',
    compact,
    ramps: {
      primary: primaryRamp,
      success: successRamp,
      warning: warningRamp,
      destructive: destructiveRamp,
      info: infoRamp,
      neutral: neutralRamp,
    },
    aliases,
    componentVars,
    cssVariables: { ...paletteVars, ...aliases, ...componentVars },
  };
}

/** Formats derived tokens into a deterministic inline `style` string for scoped sub-tree containers. */
export function buildScopedThemeStyle(derived: DerivedThemeTokens): string {
  return Object.entries(derived.cssVariables)
    .map(([key, val]) => `${key}:${val}`)
    .join(';');
}
