/**
 * 3-Tier Perceptual OKLCH Design Token Derivation Engine (`Seed -> Map -> Alias -> Component`).
 *
 * Supports composable `default`, `dark` (automatic chroma attenuation + 5-tier surface
 * elevation), and formulaic `compact` (`sizeStep: 4px -> 2px`) algorithms, WCAG AA/AAA
 * `autoClampContrast` OKLCH lightness solving, RGB triplet composition variables,
 * per-component `algorithm: true` state-suite derivation, and scoped inline CSS output.
 */

import { DEFAULT_SEMANTIC_COLORS, normalizeComponentTokenVar } from './theme-token-constants.js';
import {
  clampOklchForTargetContrast,
  formatHexAsRgbTriplet,
  hexToOklch,
  oklchToHex,
  selectOptimalContrastForeground,
  type OklchColor,
} from './theme-contrast-guard.js';

export { hexToOklch, oklchToHex, type OklchColor };

export type ThemeAlgorithmName = 'default' | 'dark' | 'compact';

export interface ThemeSeedInput {
  readonly colorPrimary?: string;
  readonly colorSuccess?: string;
  readonly colorWarning?: string;
  readonly colorDestructive?: string;
  readonly colorInfo?: string;
  readonly colorNeutral?: string;
  readonly borderRadiusPx?: number;
  readonly fontSizePx?: number;
  /** Base spacing unit in px (default `4`). */
  readonly sizeUnitPx?: number;
  /** Base spacing step multiplier in px (default `4`; `compact` algorithm reduces `4 -> 2`). */
  readonly sizeStepPx?: number;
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
  /**
   * Automatically clamps primary/semantic accent step-6 lightness in OKLCH space so button/text
   * contrast meets WCAG AA (`>= 4.5:1`) in both light and dark modes. Default `false` (opt-in).
   */
  readonly autoClampContrast?: boolean;
  readonly minContrastRatio?: number;
}

export type TenStepRamp = readonly [
  string, string, string, string, string,
  string, string, string, string, string,
];

export interface DerivedThemeTokens {
  readonly mode: 'light' | 'dark';
  readonly compact: boolean;
  readonly sizeUnitPx: number;
  readonly sizeStepPx: number;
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

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

const LIGHT_L_TARGETS = [0.97, 0.93, 0.87, 0.79, 0.70, -1, 0.54, 0.46, 0.38, 0.30] as const;
const LIGHT_C_SCALES = [0.14, 0.26, 0.44, 0.65, 0.84, 1.0, 0.95, 0.85, 0.72, 0.58] as const;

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
    // Subtle perceptual hue rotation (-3°..+4°) toward cooler shadows / warmer highlights
    const hueShift = (5 - idx) * 0.6;
    return oklchToHex({ l, c, h: (base.h + hueShift + 360) % 360 });
  });
  return steps as unknown as TenStepRamp;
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
      out[normalizeComponentTokenVar(component, 'fg')] = selectOptimalContrastForeground(ramp[5]);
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

  // Formulaic compact step math (`sizeStep: 4px -> 2px`)
  const sizeUnitPx = Math.max(2, seed.sizeUnitPx ?? 4);
  const sizeStepPx = Math.max(1, seed.sizeStepPx ?? (compact ? 2 : 4));

  const bg1 = dark ? '#0b1120' : '#f8fafc';
  const bg2 = dark ? '#111827' : '#ffffff';
  const bg3 = dark ? '#172135' : '#ffffff';
  const bg4 = dark ? '#1e293b' : '#ffffff';
  const bg5 = dark ? '#27354d' : '#1e293b';

  const targetRatio = options.minContrastRatio ?? 4.5;
  const resolveSeed = (rawHex: string): string => {
    if (!options.autoClampContrast) return rawHex;
    // Ensure solid accent meets targetRatio against optimal button foreground AND readable against surface bg2
    return clampOklchForTargetContrast(rawHex, dark ? bg2 : '#ffffff', targetRatio).hex;
  };

  const primaryRamp = generatePerceptualRamp(resolveSeed(seed.colorPrimary ?? '#2563eb'), dark);
  const successRamp = generatePerceptualRamp(resolveSeed(seed.colorSuccess ?? DEFAULT_SEMANTIC_COLORS.success), dark);
  const warningRamp = generatePerceptualRamp(resolveSeed(seed.colorWarning ?? DEFAULT_SEMANTIC_COLORS.warning), dark);
  const destructiveRamp = generatePerceptualRamp(resolveSeed(seed.colorDestructive ?? DEFAULT_SEMANTIC_COLORS.destructive), dark);
  const infoRamp = generatePerceptualRamp(resolveSeed(seed.colorInfo ?? DEFAULT_SEMANTIC_COLORS.info), dark);
  const neutralRamp = generatePerceptualRamp(seed.colorNeutral ?? '#64748b', dark);

  const baseRadius = Math.max(0, (seed.borderRadiusPx ?? 8) - (compact ? 2 : 0));
  const baseFont = Math.max(11, (seed.fontSizePx ?? 14) - (compact ? 1 : 0));

  // Formulaic sizing tokens derived from `sizeUnitPx` & `sizeStepPx`
  const controlHeightSm = sizeUnitPx * 5 + sizeStepPx;       // default: 24px, compact: 22px
  const controlHeightMd = sizeUnitPx * 6 + sizeStepPx * 2;   // default: 32px, compact: 28px
  const controlHeightLg = sizeUnitPx * 7 + sizeStepPx * 3;   // default: 40px, compact: 34px
  const tableRowHeight = sizeUnitPx * 8 + sizeStepPx * 3;    // default: 44px, compact: 38px -> clamped 36px
  const cardPadding = sizeUnitPx * 3 + sizeStepPx * 2;       // default: 20px, compact: 16px / 12px

  const primaryAccent = options.autoClampContrast
    ? clampOklchForTargetContrast(primaryRamp[5], selectOptimalContrastForeground(primaryRamp[5]), targetRatio).hex
    : primaryRamp[5];
  const primaryFg = selectOptimalContrastForeground(primaryAccent);

  const fill1 = dark ? 'rgba(255, 255, 255, 0.04)' : neutralRamp[0];
  const fill2 = dark ? 'rgba(255, 255, 255, 0.08)' : neutralRamp[1];
  const fill3 = dark ? 'rgba(255, 255, 255, 0.12)' : neutralRamp[2];
  const fill4 = dark ? 'rgba(255, 255, 255, 0.16)' : neutralRamp[3];

  const aliases: Record<string, string> = {
    '--background': dark ? '#0f172a' : '#ffffff',
    '--foreground': dark ? '#f8fafc' : '#0f172a',
    '--card': bg2,
    '--card-foreground': dark ? '#f8fafc' : '#0f172a',
    '--popover': bg4,
    '--popover-foreground': dark ? '#f8fafc' : '#0f172a',
    '--muted': dark ? neutralRamp[1] : neutralRamp[0],
    '--muted-foreground': dark ? neutralRamp[7] : neutralRamp[6],
    '--border': neutralRamp[2],
    '--primary': primaryAccent,
    '--primary-foreground': primaryFg,
    '--primary-hover': dark ? primaryRamp[6] : primaryRamp[4],
    '--primary-active': dark ? primaryRamp[4] : primaryRamp[6],
    '--primary-subtle': primaryRamp[0],
    '--primary-light-1': dark ? 'color-mix(in srgb, var(--primary) 16%, var(--card))' : primaryRamp[0],
    '--primary-light-2': dark ? 'color-mix(in srgb, var(--primary) 24%, var(--card))' : primaryRamp[1],
    '--primary-light-3': dark ? 'color-mix(in srgb, var(--primary) 34%, var(--card))' : primaryRamp[2],
    '--svadmin-primary-rgb': formatHexAsRgbTriplet(primaryAccent),
    '--ring': primaryAccent,
    '--success': successRamp[5],
    '--success-light-1': dark ? 'color-mix(in srgb, var(--success) 16%, var(--card))' : successRamp[0],
    '--success-light-2': dark ? 'color-mix(in srgb, var(--success) 24%, var(--card))' : successRamp[1],
    '--success-light-3': dark ? 'color-mix(in srgb, var(--success) 34%, var(--card))' : successRamp[2],
    '--svadmin-success-rgb': formatHexAsRgbTriplet(successRamp[5]),
    '--warning': warningRamp[5],
    '--warning-light-1': dark ? 'color-mix(in srgb, var(--warning) 16%, var(--card))' : warningRamp[0],
    '--warning-light-2': dark ? 'color-mix(in srgb, var(--warning) 24%, var(--card))' : warningRamp[1],
    '--warning-light-3': dark ? 'color-mix(in srgb, var(--warning) 34%, var(--card))' : warningRamp[2],
    '--svadmin-warning-rgb': formatHexAsRgbTriplet(warningRamp[5]),
    '--destructive': destructiveRamp[5],
    '--danger-light-1': dark ? 'color-mix(in srgb, var(--destructive) 16%, var(--card))' : destructiveRamp[0],
    '--danger-light-2': dark ? 'color-mix(in srgb, var(--destructive) 24%, var(--card))' : destructiveRamp[1],
    '--danger-light-3': dark ? 'color-mix(in srgb, var(--destructive) 34%, var(--card))' : destructiveRamp[2],
    '--svadmin-destructive-rgb': formatHexAsRgbTriplet(destructiveRamp[5]),
    '--info': infoRamp[5],
    '--svadmin-bg-1': bg1,
    '--svadmin-bg-2': bg2,
    '--svadmin-bg-3': bg3,
    '--svadmin-bg-4': bg4,
    '--svadmin-bg-5': bg5,
    '--svadmin-fill-1': fill1,
    '--svadmin-fill-2': fill2,
    '--svadmin-fill-3': fill3,
    '--svadmin-fill-4': fill4,
    '--svadmin-text-1': dark ? '#f8fafc' : '#0f172a',
    '--svadmin-text-2': dark ? '#cbd5e1' : '#334155',
    '--svadmin-text-3': dark ? '#94a3b8' : '#64748b',
    '--svadmin-text-4': dark ? '#475569' : '#94a3b8',
    '--radius': `${baseRadius}px`,
    '--svadmin-font-size-base': `${baseFont}px`,
    '--svadmin-density': compact ? 'compact' : 'default',
    '--svadmin-size-unit': `${sizeUnitPx}px`,
    '--svadmin-size-step': `${sizeStepPx}px`,
    '--svadmin-space-1': `${sizeStepPx}px`,
    '--svadmin-space-2': `${sizeUnitPx + sizeStepPx}px`,
    '--svadmin-space-3': `${sizeUnitPx * 2 + sizeStepPx}px`,
    '--svadmin-space-4': `${sizeUnitPx * 2 + sizeStepPx * 2}px`,
    '--svadmin-space-5': `${sizeUnitPx * 3 + sizeStepPx * 2}px`,
    '--svadmin-space-6': `${sizeUnitPx * 4 + sizeStepPx * 2}px`,
    '--svadmin-control-height-sm': `${controlHeightSm}px`,
    '--svadmin-control-height': `${controlHeightMd}px`,
    '--svadmin-control-height-lg': `${controlHeightLg}px`,
    '--svadmin-padding-inline-sm': `${sizeUnitPx + sizeStepPx}px`,
    '--svadmin-padding-inline': `${sizeUnitPx * 2 + sizeStepPx}px`,
    '--svadmin-padding-inline-lg': `${sizeUnitPx * 3 + sizeStepPx}px`,
    '--svadmin-table-row-height': `${compact ? Math.min(36, tableRowHeight) : tableRowHeight}px`,
    '--svadmin-card-padding': `${compact ? Math.min(12, cardPadding) : cardPadding}px`,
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
    sizeUnitPx,
    sizeStepPx,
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

export function buildScopedThemeStyle(derived: DerivedThemeTokens): string {
  return Object.entries(derived.cssVariables)
    .map(([key, val]) => `${key}:${val}`)
    .join(';');
}
