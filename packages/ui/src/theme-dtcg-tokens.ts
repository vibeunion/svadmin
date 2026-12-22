/**
 * Bidirectional W3C Design Tokens Community Group (DTCG 2025.10) `tokens.json` (`$type` / `$value`)
 * Serializer/Parser & Dark-Mode APCA Perceptual Chart Categorical Palette Generator
 * (`@svadmin/ui` — Horizon-10 `h10-10`).
 */

import {
  computeApcaLc,
  hexToOklch,
  oklchToHex,
} from './theme-contrast-guard.js';
import { deriveThemeTokens } from './theme-token-algorithm.js';
import type { ThemeTokenExportInput } from './theme-token-export.js';

export type DtcgTokenType = 'color' | 'dimension' | 'number' | 'fontFamily';

export interface DtcgTokenLeaf<TValue = string | number> {
  readonly $type: DtcgTokenType;
  readonly $value: TValue;
  readonly $description?: string;
}

export interface DtcgTokenGroup {
  readonly $type?: DtcgTokenType;
  readonly $description?: string;
  readonly [key: string]: DtcgTokenLeaf | DtcgTokenGroup | DtcgTokenType | string | undefined;
}

export interface W3cDtcgTokenDocument {
  readonly $version: '2025.10';
  readonly $metadata: {
    readonly generator: 'svadmin-designlab';
    readonly collectionName: string;
    readonly mode: 'light' | 'dark';
  };
  readonly color: DtcgTokenGroup;
  readonly dimension: DtcgTokenGroup;
}

export interface ChartApcaSeriesAudit {
  readonly index: number;
  readonly lightHex: string;
  readonly darkHex: string;
  readonly lightApcaLc: number;
  readonly darkApcaLc: number;
  readonly darkSurfaceHex: string;
}

export interface DarkSafeChartPaletteResult {
  readonly light: readonly string[];
  readonly dark: readonly string[];
  readonly audits: readonly ChartApcaSeriesAudit[];
}

const CATEGORICAL_HUE_OFFSETS = [0, 145, 55, 275, 200, 330, 95, 235, 25, 175, 305, 120] as const;

/**
 * Generates an OKLCH categorical chart palette where dark-mode series boost lightness (`L` in `[0.72, 0.86]`)
 * and moderate chroma so every series satisfies `|APCA Lc| >= minApcaLc` (default `55`) on dark card surfaces.
 */
export function deriveDarkSafeChartCategoricalPalette(
  brandHex: string,
  count = 8,
  options?: {
    readonly darkSurfaceHex?: string;
    readonly lightSurfaceHex?: string;
    readonly minApcaLc?: number;
  },
): DarkSafeChartPaletteResult {
  const safeHex = /^#[0-9a-fA-F]{6}$/u.test(brandHex.trim()) ? brandHex.trim() : '#2563eb';
  const darkSurface = options?.darkSurfaceHex ?? '#0f172a';
  const lightSurface = options?.lightSurfaceHex ?? '#ffffff';
  const minApcaLc = Math.max(35, options?.minApcaLc ?? 55);
  const seriesCount = Math.max(1, Math.min(12, Math.trunc(count)));

  const seed = hexToOklch(safeHex);
  const baseChroma = Math.min(0.155, Math.max(0.095, seed.c));

  const light: string[] = [];
  const dark: string[] = [];
  const audits: ChartApcaSeriesAudit[] = [];

  for (let i = 0; i < seriesCount; i += 1) {
    const offset = CATEGORICAL_HUE_OFFSETS[i % CATEGORICAL_HUE_OFFSETS.length] ?? i * 47;
    const hue = (seed.h + offset) % 360;

    // Light-mode categorical series: rich medium-darkness for crisp strokes against white cards
    let lightL = i === 0 ? Math.min(0.58, Math.max(0.45, seed.l)) : 0.52 - (i % 2) * 0.04;
    let lightHex = oklchToHex({ l: lightL, c: baseChroma, h: hue });
    while (Math.abs(computeApcaLc(lightHex, lightSurface)) < 45 && lightL > 0.3) {
      lightL -= 0.03;
      lightHex = oklchToHex({ l: lightL, c: baseChroma * 0.92, h: hue });
    }

    // Dark-mode categorical series: elevated perceptual lightness + slightly moderated chroma to prevent neon glare
    let darkL = 0.74 + (i % 2) * 0.04;
    const darkChroma = Math.min(0.135, baseChroma * 0.9);
    let darkHex = oklchToHex({ l: darkL, c: darkChroma, h: hue });
    let guard = 0;
    while (Math.abs(computeApcaLc(darkHex, darkSurface)) < minApcaLc && darkL < 0.92 && guard < 12) {
      darkL += 0.025;
      darkHex = oklchToHex({ l: darkL, c: darkChroma * 0.92, h: hue });
      guard += 1;
    }

    const lightApcaLc = computeApcaLc(lightHex, lightSurface);
    const darkApcaLc = computeApcaLc(darkHex, darkSurface);
    light.push(lightHex);
    dark.push(darkHex);
    audits.push({
      index: i + 1,
      lightHex,
      darkHex,
      lightApcaLc,
      darkApcaLc,
      darkSurfaceHex: darkSurface,
    });
  }

  return { light, dark, audits };
}

/**
 * Serializes `ThemeTokenExportInput` into a standards-compliant W3C DTCG 2025.10 `tokens.json` document.
 */
export function exportW3cDtcgTokens(
  input: ThemeTokenExportInput,
  options?: {
    readonly darkMode?: boolean;
    readonly collectionName?: string;
  },
): W3cDtcgTokenDocument {
  const brand =
    input.customBrandColor && /^#[0-9a-fA-F]{6}$/u.test(input.customBrandColor.trim())
      ? input.customBrandColor.trim().toLowerCase()
      : '#2563eb';
  const radiusPx = typeof input.borderRadiusPx === 'number' && Number.isFinite(input.borderRadiusPx)
    ? Math.max(0, Math.round(input.borderRadiusPx))
    : 6;
  const fontPx = typeof input.fontSizePx === 'number' && Number.isFinite(input.fontSizePx)
    ? Math.max(10, Math.round(input.fontSizePx))
    : 14;
  const isDark = options?.darkMode === true;

  const derived = deriveThemeTokens(
    { colorPrimary: brand, borderRadiusPx: radiusPx, fontSizePx: fontPx },
    { algorithms: isDark ? ['default', 'dark'] : ['default'] },
  );
  const chartPalette = deriveDarkSafeChartCategoricalPalette(brand, 8);

  const chartLightGroup: Record<string, DtcgTokenLeaf<string>> = {};
  const chartDarkGroup: Record<string, DtcgTokenLeaf<string>> = {};
  chartPalette.light.forEach((hex, idx) => {
    chartLightGroup[`series-${idx + 1}`] = { $type: 'color', $value: hex };
  });
  chartPalette.dark.forEach((hex, idx) => {
    chartDarkGroup[`series-${idx + 1}`] = { $type: 'color', $value: hex };
  });

  return {
    $version: '2025.10',
    $metadata: {
      generator: 'svadmin-designlab',
      collectionName: options?.collectionName ?? 'SVAdmin Enterprise Tokens',
      mode: isDark ? 'dark' : 'light',
    },
    color: {
      brand: {
        primary: { $type: 'color', $value: brand },
        hover: { $type: 'color', $value: derived.ramps.primary[4] ?? brand },
        active: { $type: 'color', $value: derived.ramps.primary[6] ?? brand },
      },
      action: {
        primary: { $type: 'color', $value: '{color.brand.primary}' },
      },
      semantic: {
        success: { $type: 'color', $value: (input.semanticSuccessColor ?? '#16a34a').toLowerCase() },
        warning: { $type: 'color', $value: (input.semanticWarningColor ?? '#d97706').toLowerCase() },
        danger: { $type: 'color', $value: (input.semanticDestructiveColor ?? '#dc2626').toLowerCase() },
        info: { $type: 'color', $value: (input.semanticInfoColor ?? brand).toLowerCase() },
      },
      surface: {
        bg1: { $type: 'color', $value: derived.aliases['--svadmin-bg-1'] ?? (isDark ? '#0f172a' : '#ffffff') },
        bg2: { $type: 'color', $value: derived.aliases['--svadmin-bg-2'] ?? (isDark ? '#1e293b' : '#f8fafc') },
        bg3: { $type: 'color', $value: derived.aliases['--svadmin-bg-3'] ?? (isDark ? '#334155' : '#f1f5f9') },
      },
      chart: {
        light: chartLightGroup,
        dark: chartDarkGroup,
      },
    },
    dimension: {
      radius: {
        base: { $type: 'dimension', $value: `${radiusPx}px` },
      },
      font: {
        base: { $type: 'dimension', $value: `${fontPx}px` },
      },
    },
  };
}

export interface ImportedW3cDtcgResult {
  readonly themeInput: Partial<ThemeTokenExportInput>;
  readonly chartPalette: {
    readonly light: readonly string[];
    readonly dark: readonly string[];
  };
  readonly flatTokens: Readonly<Record<string, string | number>>;
}

function isPlainRecord(val: unknown): val is Record<string, unknown> {
  return typeof val === 'object' && val !== null && !Array.isArray(val);
}

function parsePxDimension(raw: string | number | undefined): number | undefined {
  if (typeof raw === 'number' && Number.isFinite(raw)) return raw;
  if (typeof raw !== 'string') return undefined;
  const m = /^(-?\d+(?:\.\d+)?)\s*(px|rem)?$/iu.exec(raw.trim());
  if (!m?.[1]) return undefined;
  const num = Number(m[1]);
  if (!Number.isFinite(num)) return undefined;
  return m[2]?.toLowerCase() === 'rem' ? Math.round(num * 16) : Math.round(num);
}

/**
 * Parses a W3C DTCG `tokens.json` document (resolving `{group.token}` aliases with cycle detection)
 * back into `ThemeTokenExportInput` + dual-mode chart palettes.
 */
export function importW3cDtcgTokens(
  rawJsonOrObject: string | Record<string, unknown>,
): ImportedW3cDtcgResult {
  const parsed: unknown =
    typeof rawJsonOrObject === 'string' ? JSON.parse(rawJsonOrObject) : rawJsonOrObject;
  if (!isPlainRecord(parsed)) {
    throw new Error('W3C DTCG tokens payload must be a JSON object.');
  }

  const rawFlat = new Map<string, { type?: string; value: string | number }>();

  function collect(node: Record<string, unknown>, pathPrefix: string[], inheritedType?: string): void {
    const groupType = typeof node['$type'] === 'string' ? node['$type'] : inheritedType;
    if ('$value' in node) {
      const val = node['$value'];
      if (typeof val !== 'string' && typeof val !== 'number') {
        throw new Error(`Invalid DTCG $value at "${pathPrefix.join('.')}": expected string or number.`);
      }
      rawFlat.set(pathPrefix.join('.'), {
        ...(groupType ? { type: groupType } : {}),
        value: val,
      });
      return;
    }

    for (const [k, child] of Object.entries(node)) {
      if (k.startsWith('$')) continue;
      if (isPlainRecord(child)) {
        collect(child, [...pathPrefix, k], groupType);
      }
    }
  }

  collect(parsed, []);
  if (rawFlat.size === 0) {
    throw new Error('No W3C DTCG $value token leaves found in document.');
  }

  const resolvedFlat: Record<string, string | number> = {};
  const visiting = new Set<string>();

  function resolveKey(key: string): string | number {
    if (Object.hasOwn(resolvedFlat, key)) {
      return resolvedFlat[key] as string | number;
    }
    const entry = rawFlat.get(key);
    if (!entry) {
      throw new Error(`Unresolved W3C DTCG token alias "{${key}}".`);
    }
    if (visiting.has(key)) {
      throw new Error(`Cyclic W3C DTCG token alias detected at "{${key}}".`);
    }
    visiting.add(key);
    let out: string | number = entry.value;
    if (typeof out === 'string') {
      const aliasMatch = /^\{([A-Za-z0-9_.-]+)\}$/u.exec(out.trim());
      if (aliasMatch?.[1]) {
        out = resolveKey(aliasMatch[1]);
      }
    }
    visiting.delete(key);
    resolvedFlat[key] = out;
    return out;
  }

  for (const key of rawFlat.keys()) {
    resolveKey(key);
  }

  const brandCandidate =
    resolvedFlat['color.brand.primary'] ??
    resolvedFlat['color.primary'] ??
    resolvedFlat['brand.primary'];
  const radiusCandidate =
    resolvedFlat['dimension.radius.base'] ??
    resolvedFlat['radius.base'];
  const fontCandidate =
    resolvedFlat['dimension.font.base'] ??
    resolvedFlat['font.size.base'];

  const radiusPx = parsePxDimension(radiusCandidate);
  const fontPx = parsePxDimension(fontCandidate);

  const lightChart: string[] = [];
  const darkChart: string[] = [];
  for (let i = 1; i <= 12; i += 1) {
    const lHex = resolvedFlat[`color.chart.light.series-${i}`];
    const dHex = resolvedFlat[`color.chart.dark.series-${i}`];
    if (typeof lHex === 'string') lightChart.push(lHex);
    if (typeof dHex === 'string') darkChart.push(dHex);
  }

  const themeInput: Partial<ThemeTokenExportInput> = {};
  if (typeof brandCandidate === 'string' && /^#[0-9a-fA-F]{6}$/u.test(brandCandidate)) {
    themeInput.customBrandColor = brandCandidate.toLowerCase();
  }
  if (radiusPx !== undefined) {
    themeInput.borderRadiusPx = radiusPx;
  }
  if (fontPx !== undefined) {
    themeInput.fontSizePx = fontPx;
  }
  if (typeof resolvedFlat['color.semantic.success'] === 'string') {
    themeInput.semanticSuccessColor = resolvedFlat['color.semantic.success'];
  }
  if (typeof resolvedFlat['color.semantic.warning'] === 'string') {
    themeInput.semanticWarningColor = resolvedFlat['color.semantic.warning'];
  }
  if (typeof resolvedFlat['color.semantic.danger'] === 'string') {
    themeInput.semanticDestructiveColor = resolvedFlat['color.semantic.danger'];
  }
  if (typeof resolvedFlat['color.semantic.info'] === 'string') {
    themeInput.semanticInfoColor = resolvedFlat['color.semantic.info'];
  }

  return {
    themeInput,
    chartPalette: { light: lightChart, dark: darkChart },
    flatTokens: resolvedFlat,
  };
}
