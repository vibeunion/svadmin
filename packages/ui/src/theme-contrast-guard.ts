/**
 * Perceptual WCAG 2.1 (AA/AAA) + APCA (`Lc`) Contrast Calculator & OKLCH Gamut-Safe
 * Auto-Contrast Solver (`@svadmin/ui`).
 *
 * Guarantees readable foreground/background contrast even when users pick arbitrary high-lightness
 * or neon brand seeds (such as bright yellow `#facc15` or cyan `#22d3ee`) in `ThemeDesignLabPanel`.
 */

import type { TenStepRamp } from './theme-token-algorithm.js';

export interface OklchColor {
  readonly l: number;
  readonly c: number;
  readonly h: number;
}

const OKLCH_HEX6_RE = /^#?([0-9a-fA-F]{6})$/u;

/** Reference light/dark surfaces used by theme contrast clamping. */
export const CONTRAST_REFERENCE_BG_LIGHT = '#ffffff';
export const CONTRAST_REFERENCE_BG_DARK = '#111827';

function clampUnit(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

function srgbChannelToLinear(channel: number): number {
  return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
}

function linearChannelToSrgb(channel: number): number {
  const c = clampUnit(channel, 0, 1);
  return c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055;
}

export function hexToOklch(hex: string): OklchColor {
  const m = OKLCH_HEX6_RE.exec(hex.trim());
  if (!m?.[1]) throw new Error(`Expected 6-digit hex color, received "${hex}"`);
  const num = Number.parseInt(m[1], 16);
  const r = srgbChannelToLinear(((num >> 16) & 0xff) / 255);
  const g = srgbChannelToLinear(((num >> 8) & 0xff) / 255);
  const b = srgbChannelToLinear((num & 0xff) / 255);

  const lmsL = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const lmsM = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const lmsS = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);

  const L = 0.2104542553 * lmsL + 0.793617785 * lmsM - 0.0040720468 * lmsS;
  const A = 1.9779984951 * lmsL - 2.428592205 * lmsM + 0.4505937099 * lmsS;
  const B = 0.0259040371 * lmsL + 0.7827717662 * lmsM - 0.808675766 * lmsS;

  const C = Math.hypot(A, B);
  const rawHue = (Math.atan2(B, A) * 180) / Math.PI;
  const H = C < 1e-4 ? 0 : (rawHue + 360) % 360;
  return { l: clampUnit(L, 0, 1), c: C, h: H };
}

export function oklchToHex(color: OklchColor): string {
  const L = clampUnit(color.l, 0, 1);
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

  const r = linearChannelToSrgb(+4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s);
  const g = linearChannelToSrgb(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s);
  const bl = linearChannelToSrgb(-0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s);

  const toByte = (v: number): string => Math.round(clampUnit(v, 0, 1) * 255).toString(16).padStart(2, '0');
  return `#${toByte(r)}${toByte(g)}${toByte(bl)}`;
}

export type WcagContrastGrade = 'AAA' | 'AA' | 'AA-large' | 'FAIL';

export interface ColorContrastAudit {
  readonly foregroundHex: string;
  readonly backgroundHex: string;
  /** WCAG 2.1 contrast ratio (`1.0` .. `21.0`), rounded to 2 decimals. */
  readonly wcagRatio: number;
  readonly wcagGrade: WcagContrastGrade;
  /** APCA perceptual lightness contrast (`Lc`, signed `-108` .. `+106`), rounded to 1 decimal. */
  readonly apcaLc: number;
}

export interface RampStepContrastItem extends ColorContrastAudit {
  readonly step: number;
  readonly swatchHex: string;
}

const HEX_PARSE_RE = /^#?([0-9a-fA-F]{6})$/u;

export function parseHexToRgbTuple(hex: string): readonly [number, number, number] {
  const m = HEX_PARSE_RE.exec(hex.trim());
  if (!m?.[1]) return [0, 0, 0];
  const n = Number.parseInt(m[1], 16);
  return [(n >> 16) & 0xff, (n >> 8) & 0xff, n & 0xff];
}

export function formatHexAsRgbTriplet(hex: string): string {
  const [r, g, b] = parseHexToRgbTuple(hex);
  return `${r}, ${g}, ${b}`;
}

function srgbByteToRelativeLuminanceChannel(byte: number): number {
  const c = byte / 255;
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}

export function computeRelativeLuminance(hex: string): number {
  const [r, g, b] = parseHexToRgbTuple(hex);
  return (
    0.2126 * srgbByteToRelativeLuminanceChannel(r) +
    0.7152 * srgbByteToRelativeLuminanceChannel(g) +
    0.0722 * srgbByteToRelativeLuminanceChannel(b)
  );
}

/**
 * Computes WCAG 2.1 contrast ratio (`1` to `21`) between two `#RRGGBB` colors.
 */
export function computeWcagContrastRatio(hexA: string, hexB: string): number {
  const lumA = computeRelativeLuminance(hexA);
  const lumB = computeRelativeLuminance(hexB);
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  const ratio = (lighter + 0.05) / (darker + 0.05);
  return Math.round(ratio * 100) / 100;
}

export function classifyWcagGrade(ratio: number): WcagContrastGrade {
  if (ratio >= 7) return 'AAA';
  if (ratio >= 4.5) return 'AA';
  if (ratio >= 3) return 'AA-large';
  return 'FAIL';
}

/**
 * Computes APCA-W3 (0.0.98G-4g) perceptual lightness contrast `Lc` (`foreground` text over `background`).
 */
export function computeApcaLc(textHex: string, bgHex: string): number {
  const [tr, tg, tb] = parseHexToRgbTuple(textHex);
  const [br, bg, bb] = parseHexToRgbTuple(bgHex);

  const softClamp = (y: number): number => (y > 0.022 ? y : y + (0.022 - y) ** 1.414);

  const txtY = softClamp(
    0.2126729 * (tr / 255) ** 2.4 + 0.7151522 * (tg / 255) ** 2.4 + 0.072175 * (tb / 255) ** 2.4,
  );
  const bgY = softClamp(
    0.2126729 * (br / 255) ** 2.4 + 0.7151522 * (bg / 255) ** 2.4 + 0.072175 * (bb / 255) ** 2.4,
  );

  if (Math.abs(bgY - txtY) < 0.0005) return 0;

  let sapc: number;
  let output: number;
  if (bgY > txtY) {
    // Dark text on light background (positive Lc)
    sapc = (bgY ** 0.56 - txtY ** 0.57) * 1.14;
    output = sapc < 0.1 ? 0 : (sapc - 0.027) * 100;
  } else {
    // Light text on dark background (negative Lc)
    sapc = (bgY ** 0.65 - txtY ** 0.62) * 1.14;
    output = sapc > -0.1 ? 0 : (sapc + 0.027) * 100;
  }
  return Math.round(output * 10) / 10;
}

export function auditColorPairContrast(foregroundHex: string, backgroundHex: string): ColorContrastAudit {
  const wcagRatio = computeWcagContrastRatio(foregroundHex, backgroundHex);
  return {
    foregroundHex,
    backgroundHex,
    wcagRatio,
    wcagGrade: classifyWcagGrade(wcagRatio),
    apcaLc: computeApcaLc(foregroundHex, backgroundHex),
  };
}

/**
 * Chooses the higher-contrast foreground (`#ffffff` vs `#0f172a`) for a button/badge fill.
 */
export function selectOptimalContrastForeground(bgHex: string): '#ffffff' | '#0f172a' {
  const whiteRatio = computeWcagContrastRatio('#ffffff', bgHex);
  const darkRatio = computeWcagContrastRatio('#0f172a', bgHex);
  return whiteRatio >= darkRatio ? '#ffffff' : '#0f172a';
}

/**
 * Adjusts `colorHex` along the OKLCH lightness `L` axis (preserving hue `H` and proportional chroma `C`)
 * until it meets `targetRatio` (default WCAG AA `4.5:1`) against `againstHex`.
 */
export function clampOklchForTargetContrast(
  colorHex: string,
  againstHex: string,
  targetRatio = 4.5,
): { readonly hex: string; readonly clamped: boolean; readonly ratio: number } {
  const currentRatio = computeWcagContrastRatio(colorHex, againstHex);
  if (currentRatio >= targetRatio) {
    return { hex: colorHex, clamped: false, ratio: currentRatio };
  }

  const base = hexToOklch(colorHex);
  const againstLum = computeRelativeLuminance(againstHex);
  // Decide whether to push lightness darker or lighter relative to `againstHex`
  const goDarker = againstLum > 0.35;

  let low = goDarker ? 0.05 : base.l;
  let high = goDarker ? base.l : 0.98;
  let bestHex = colorHex;
  let bestRatio = currentRatio;

  for (let i = 0; i < 16; i += 1) {
    const midL = (low + high) / 2;
    // Gently attenuate chroma near extreme L=0 or L=1 to avoid sRGB clipping hue drift
    const edgeFactor = midL < 0.22 ? midL / 0.22 : midL > 0.88 ? (1 - midL) / 0.12 : 1;
    const candidateHex = oklchToHex({
      l: midL,
      c: base.c * Math.max(0.35, Math.min(1, edgeFactor)),
      h: base.h,
    });
    const r = computeWcagContrastRatio(candidateHex, againstHex);
    if (r >= targetRatio) {
      bestHex = candidateHex;
      bestRatio = r;
      // Move closer to original base.l
      if (goDarker) low = midL;
      else high = midL;
    } else {
      if (r > bestRatio) {
        bestHex = candidateHex;
        bestRatio = r;
      }
      if (goDarker) high = midL;
      else low = midL;
    }
  }

  return { hex: bestHex, clamped: bestHex.toLowerCase() !== colorHex.toLowerCase(), ratio: bestRatio };
}

/**
 * Audits all 10 steps of a generated ramp against the active surface background (steps 6..10)
 * and primary text foreground (steps 1..5), producing a per-step WCAG AA/AAA + APCA audit table.
 */
export function auditTenStepRampContrast(
  ramp: TenStepRamp,
  options?: { readonly dark?: boolean; readonly surfaceBgHex?: string; readonly textFgHex?: string },
): readonly RampStepContrastItem[] {
  const dark = options?.dark ?? false;
  const surfaceBg = options?.surfaceBgHex ?? (dark ? '#121826' : '#ffffff');
  const textFg = options?.textFgHex ?? (dark ? '#f8fafc' : '#0f172a');

  return ramp.map((swatchHex, idx) => {
    const step = idx + 1;
    // Steps 1..4 are subtle tint backgrounds paired with primary text; steps 5..10 are fills/accents tested against optimal fg or surfaceBg
    const audit =
      step <= 4
        ? auditColorPairContrast(textFg, swatchHex)
        : step === 6
          ? auditColorPairContrast(selectOptimalContrastForeground(swatchHex), swatchHex)
          : auditColorPairContrast(swatchHex, surfaceBg);
    return {
      step,
      swatchHex,
      ...audit,
    };
  });
}
