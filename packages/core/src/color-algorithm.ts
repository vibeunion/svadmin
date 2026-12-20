/**
 * `@svadmin/core/color-algorithm` — 基于 OKLCH 感知均匀色彩空间的动态主题派生、带色相倾向中性灰阶（Tinted Neutral）、
 * WCAG 2.1 AA/AAA 对比度审计自愈，以及 W3C DTCG (`.tokens.json`) / Tailwind v4 `@theme` 双向编译引擎。
 */
import {
  deriveColorPreset,
  deriveSemanticColorScale,
  formatOklch,
  generateColorScale,
  hexContrastRatio,
  hexToOklch,
  oklchToHex,
  pickReadableForeground,
  srgbThemeColor,
  type ColorScaleStep,
} from './color-scale';

export type ThemeDensityAlgorithm = 'compact' | 'default' | 'comfortable';

export interface AlgorithmicThemeSeed {
  readonly name?: string;
  readonly seedColor: string;
  readonly successColor?: string;
  readonly warningColor?: string;
  readonly dangerColor?: string;
  readonly infoColor?: string;
  /** 中性灰阶混入品牌色相的 OKLCH Chroma 强度（0 = 纯无色灰，推荐 0.008 ~ 0.024）。 */
  readonly neutralTint?: number;
  readonly radiusPx?: number;
  readonly fontSizePx?: number;
  readonly density?: ThemeDensityAlgorithm;
  /** 目标最低对比度（默认 4.5 对应 WCAG AA，可设为 7.0 强制 AAA 自愈）。 */
  readonly targetContrast?: number;
}

export interface ContrastAuditPair {
  readonly id: string;
  readonly label: string;
  readonly mode: 'light' | 'dark';
  readonly foregroundHex: string;
  readonly backgroundHex: string;
  readonly ratio: number;
  readonly passesAA: boolean;
  readonly passesAAA: boolean;
  readonly remediated: boolean;
}

export interface SynthesizedAlgorithmicTheme {
  readonly name: string;
  readonly seedColor: string;
  readonly hue: number;
  readonly primaryScale: readonly ColorScaleStep[];
  readonly neutralLightScale: readonly ColorScaleStep[];
  readonly neutralDarkScale: readonly ColorScaleStep[];
  readonly lightVariables: Readonly<Record<string, string>>;
  readonly darkVariables: Readonly<Record<string, string>>;
  readonly geometryVariables: Readonly<Record<string, string>>;
  readonly contrastReport: readonly ContrastAuditPair[];
  readonly allPairsPassAA: boolean;
}

function clamp(val: number, min: number, max: number): number {
  return val < min ? min : val > max ? max : val;
}

function remediateForegroundForSurface(
  candidateFgHex: string,
  surfaceHex: string,
  minContrast: number,
): { readonly hex: string; readonly oklch: string; readonly remediated: boolean } {
  const initialRatio = hexContrastRatio(candidateFgHex, surfaceHex);
  if (initialRatio >= minContrast) {
    const parsed = hexToOklch(candidateFgHex);
    return {
      hex: candidateFgHex.toUpperCase(),
      oklch: formatOklch(parsed.l, parsed.c, parsed.h),
      remediated: false,
    };
  }
  const parsedFg = hexToOklch(candidateFgHex);
  const parsedBg = hexToOklch(surfaceHex);
  const direction = parsedBg.l > 0.52 ? -0.015 : 0.015;
  let currentL = parsedFg.l;
  let currentHex = candidateFgHex.toUpperCase();

  for (let i = 0; i < 64 && hexContrastRatio(currentHex, surfaceHex) < minContrast + 0.05; i += 1) {
    const nextL = clamp(currentL + direction, 0.04, 0.985);
    if (nextL === currentL) break;
    currentL = nextL;
    currentHex = oklchToHex(currentL, parsedFg.c * 0.85, parsedFg.h);
  }

  if (hexContrastRatio(currentHex, surfaceHex) < minContrast) {
    const fallbackHex = pickReadableForeground(surfaceHex);
    const fb = hexToOklch(fallbackHex);
    return {
      hex: fallbackHex,
      oklch: formatOklch(fb.l, fb.c, fb.h),
      remediated: true,
    };
  }

  return {
    hex: currentHex,
    oklch: formatOklch(currentL, parsedFg.c * 0.85, parsedFg.h),
    remediated: true,
  };
}

/**
 * 生成带品牌色相倾向的 10 阶感知中性灰阶（Tinted Neutral Surface Scale），避免暗色模式死黑与亮色模式生硬纯灰。
 */
export function deriveTintedNeutralScale(
  seedColor: string,
  mode: 'light' | 'dark',
  tintChroma = 0.012,
): readonly ColorScaleStep[] {
  const { h } = hexToOklch(seedColor);
  const c = clamp(tintChroma, 0, 0.04);
  const lightL = [0.992, 0.976, 0.955, 0.925, 0.885, 0.78, 0.62, 0.46, 0.31, 0.18] as const;
  const darkL = [0.145, 0.175, 0.21, 0.255, 0.31, 0.44, 0.6, 0.76, 0.88, 0.955] as const;
  const table = mode === 'light' ? lightL : darkL;

  return table.map((l, idx) => {
    const endAttenuation = idx === 0 || idx === 9 ? 0.45 : idx <= 2 ? 0.75 : 1;
    const stepC = c * endAttenuation;
    return {
      step: idx + 1,
      value: formatOklch(l, stepC, h),
      hex: oklchToHex(l, stepC, h),
    };
  });
}

/**
 * 基于紧凑度算法（`compact` / `default` / `comfortable`）派生几何尺寸与圆角令牌。
 */
export function deriveDensityGeometryTokens(options: {
  readonly radiusPx?: number;
  readonly fontSizePx?: number;
  readonly density?: ThemeDensityAlgorithm;
}): Readonly<Record<string, string>> {
  const density = options.density ?? 'default';
  const baseRadius = clamp(options.radiusPx ?? 6, 0, 24);
  const baseFont = clamp(options.fontSizePx ?? 14, 12, 18);
  const scale = density === 'compact' ? 0.85 : density === 'comfortable' ? 1.12 : 1;
  const controlHeight = Math.round(36 * scale);
  const cellPadY = Math.max(4, Math.round(10 * scale));
  const cellPadX = Math.max(8, Math.round(14 * scale));

  return {
    '--radius': `${(baseRadius / 16).toFixed(4).replace(/\.?0+$/u, '')}rem`,
    '--svadmin-font-size-base': `${baseFont}px`,
    '--svadmin-control-height': `${controlHeight}px`,
    '--svadmin-table-cell-py': `${cellPadY}px`,
    '--svadmin-table-cell-px': `${cellPadX}px`,
    '--svadmin-density-scale': String(scale),
  };
}

/**
 * 从单一品牌主色出发，完整合成明/暗双模式语义令牌、带色相中性背景、密度几何参数与 WCAG AA/AAA 对比度自愈报告。
 */
export function synthesizeAlgorithmicTheme(seed: AlgorithmicThemeSeed): SynthesizedAlgorithmicTheme {
  const name = seed.name?.trim() || 'custom-brand';
  const minContrast = clamp(seed.targetContrast ?? 4.5, 3, 10);
  const tint = clamp(seed.neutralTint ?? 0.012, 0, 0.04);
  const parsedSeed = hexToOklch(seed.seedColor);

  const primaryScale = generateColorScale(seed.seedColor);
  const neutralLightScale = deriveTintedNeutralScale(seed.seedColor, 'light', tint);
  const neutralDarkScale = deriveTintedNeutralScale(seed.seedColor, 'dark', tint);
  const basePreset = deriveColorPreset({ name, color: seed.seedColor });

  const successHex = seed.successColor ?? '#00B42A';
  const warningHex = seed.warningColor ?? '#FF7D00';
  const dangerHex = seed.dangerColor ?? '#F53F3F';
  const infoHex = seed.infoColor ?? '#3491FA';

  const lightBgHex = neutralLightScale[0]?.hex ?? '#FFFFFF';
  const lightCardHex = '#FFFFFF';
  const lightMutedHex = neutralLightScale[1]?.hex ?? '#F4F5F7';
  const lightFg = remediateForegroundForSurface(neutralLightScale[9]?.hex ?? '#181A1F', lightBgHex, minContrast);
  const lightMutedFg = remediateForegroundForSurface(neutralLightScale[7]?.hex ?? '#525866', lightMutedHex, minContrast);
  const lightPrimaryHex = srgbThemeColor(basePreset.light['--primary'] ?? seed.seedColor);
  const lightPrimaryFg = remediateForegroundForSurface(
    basePreset.light['--primary-foreground'] ?? '#FFFFFF',
    lightPrimaryHex,
    minContrast,
  );

  const darkBgHex = neutralDarkScale[0]?.hex ?? '#121316';
  const darkCardHex = neutralDarkScale[1]?.hex ?? '#191B20';
  const darkMutedHex = neutralDarkScale[2]?.hex ?? '#22252C';
  const darkFg = remediateForegroundForSurface(neutralDarkScale[9]?.hex ?? '#F2F4F8', darkBgHex, minContrast);
  const darkMutedFg = remediateForegroundForSurface(neutralDarkScale[7]?.hex ?? '#A8B0BF', darkMutedHex, minContrast);
  const darkPrimaryHex = srgbThemeColor(basePreset.dark['--primary'] ?? seed.seedColor);
  const darkPrimaryFg = remediateForegroundForSurface(
    basePreset.dark['--primary-foreground'] ?? '#111111',
    darkPrimaryHex,
    minContrast,
  );

  const lightSuccessFg = remediateForegroundForSurface('#FFFFFF', successHex, minContrast);
  const lightDangerFg = remediateForegroundForSurface('#FFFFFF', dangerHex, minContrast);

  const lightVariables: Record<string, string> = {
    ...basePreset.light,
    ...deriveSemanticColorScale(successHex, 'success', 'light'),
    ...deriveSemanticColorScale(warningHex, 'warning', 'light'),
    ...deriveSemanticColorScale(dangerHex, 'danger', 'light'),
    ...deriveSemanticColorScale(infoHex, 'info', 'light'),
    '--background': neutralLightScale[0]?.value ?? '#FFFFFF',
    '--foreground': lightFg.oklch,
    '--card': lightCardHex,
    '--card-foreground': lightFg.oklch,
    '--popover': lightCardHex,
    '--popover-foreground': lightFg.oklch,
    '--muted': neutralLightScale[1]?.value ?? '#F4F5F7',
    '--muted-foreground': lightMutedFg.oklch,
    '--secondary': neutralLightScale[2]?.value ?? '#ECEEF2',
    '--secondary-foreground': lightFg.oklch,
    '--border': neutralLightScale[3]?.value ?? '#E2E5EC',
    '--input': neutralLightScale[3]?.value ?? '#E2E5EC',
    '--primary-foreground': lightPrimaryFg.hex,
    '--success': successHex,
    '--success-foreground': lightSuccessFg.hex,
    '--warning': warningHex,
    '--destructive': dangerHex,
    '--destructive-foreground': lightDangerFg.hex,
    '--info': infoHex,
  };

  const darkVariables: Record<string, string> = {
    ...basePreset.dark,
    ...deriveSemanticColorScale(successHex, 'success', 'dark'),
    ...deriveSemanticColorScale(warningHex, 'warning', 'dark'),
    ...deriveSemanticColorScale(dangerHex, 'danger', 'dark'),
    ...deriveSemanticColorScale(infoHex, 'info', 'dark'),
    '--background': neutralDarkScale[0]?.value ?? '#121316',
    '--foreground': darkFg.oklch,
    '--card': neutralDarkScale[1]?.value ?? '#191B20',
    '--card-foreground': darkFg.oklch,
    '--popover': neutralDarkScale[1]?.value ?? '#191B20',
    '--popover-foreground': darkFg.oklch,
    '--muted': neutralDarkScale[2]?.value ?? '#22252C',
    '--muted-foreground': darkMutedFg.oklch,
    '--secondary': neutralDarkScale[2]?.value ?? '#22252C',
    '--secondary-foreground': darkFg.oklch,
    '--border': neutralDarkScale[3]?.value ?? '#2E323B',
    '--input': neutralDarkScale[3]?.value ?? '#2E323B',
    '--primary-foreground': darkPrimaryFg.hex,
  };

  const geometryVariables = deriveDensityGeometryTokens({
    ...(seed.radiusPx !== undefined ? { radiusPx: seed.radiusPx } : {}),
    ...(seed.fontSizePx !== undefined ? { fontSizePx: seed.fontSizePx } : {}),
    ...(seed.density !== undefined ? { density: seed.density } : {}),
  });

  const buildAuditPair = (
    id: string,
    label: string,
    mode: 'light' | 'dark',
    fgHex: string,
    bgHex: string,
    remediated: boolean,
  ): ContrastAuditPair => {
    const ratio = Math.round(hexContrastRatio(fgHex, bgHex) * 100) / 100;
    return {
      id,
      label,
      mode,
      foregroundHex: fgHex,
      backgroundHex: bgHex,
      ratio,
      passesAA: ratio >= 4.5,
      passesAAA: ratio >= 7.0,
      remediated,
    };
  };

  const contrastReport: ContrastAuditPair[] = [
    buildAuditPair('light-primary', 'Primary Button (Light)', 'light', lightPrimaryFg.hex, lightPrimaryHex, lightPrimaryFg.remediated),
    buildAuditPair('light-surface', 'Body Text on Background (Light)', 'light', lightFg.hex, lightBgHex, lightFg.remediated),
    buildAuditPair('light-card', 'Card Text on Surface (Light)', 'light', lightFg.hex, lightCardHex, lightFg.remediated),
    buildAuditPair('light-muted', 'Muted Label on Muted Surface (Light)', 'light', lightMutedFg.hex, lightMutedHex, lightMutedFg.remediated),
    buildAuditPair('dark-primary', 'Primary Button (Dark)', 'dark', darkPrimaryFg.hex, darkPrimaryHex, darkPrimaryFg.remediated),
    buildAuditPair('dark-surface', 'Body Text on Background (Dark)', 'dark', darkFg.hex, darkBgHex, darkFg.remediated),
    buildAuditPair('dark-card', 'Card Text on Surface (Dark)', 'dark', darkFg.hex, darkCardHex, darkFg.remediated),
    buildAuditPair('dark-muted', 'Muted Label on Muted Surface (Dark)', 'dark', darkMutedFg.hex, darkMutedHex, darkMutedFg.remediated),
  ];

  return {
    name,
    seedColor: seed.seedColor.toUpperCase(),
    hue: Math.round(parsedSeed.h * 10) / 10,
    primaryScale,
    neutralLightScale,
    neutralDarkScale,
    lightVariables,
    darkVariables,
    geometryVariables,
    contrastReport,
    allPairsPassAA: contrastReport.every((pair) => pair.passesAA),
  };
}

/**
 * 将算法合成的主题导出为可直接粘贴进宿主 `src/app.css` 的 Tailwind v4 CSS-First 变量与 `@theme inline` 代码片段。
 */
export function exportAlgorithmicThemeTailwindV4Css(theme: SynthesizedAlgorithmicTheme): string {
  const coreKeys = [
    '--background',
    '--foreground',
    '--card',
    '--card-foreground',
    '--popover',
    '--popover-foreground',
    '--primary',
    '--primary-foreground',
    '--primary-5',
    '--primary-7',
    '--secondary',
    '--secondary-foreground',
    '--muted',
    '--muted-foreground',
    '--accent',
    '--accent-foreground',
    '--destructive',
    '--destructive-foreground',
    '--border',
    '--input',
    '--ring',
  ] as const;

  const rootLines = [':root {'];
  for (const [k, v] of Object.entries(theme.geometryVariables)) {
    rootLines.push(`  ${k}: ${v};`);
  }
  for (const key of coreKeys) {
    const val = theme.lightVariables[key];
    if (val !== undefined) rootLines.push(`  ${key}: ${val};`);
  }
  rootLines.push('}');

  const darkLines = ['.dark, [data-color-scheme="dark"] {'];
  for (const key of coreKeys) {
    const val = theme.darkVariables[key];
    if (val !== undefined) darkLines.push(`  ${key}: ${val};`);
  }
  darkLines.push('}');

  const themeInline = [
    '@theme inline {',
    '  --color-background: var(--background);',
    '  --color-foreground: var(--foreground);',
    '  --color-primary: var(--primary);',
    '  --color-primary-foreground: var(--primary-foreground);',
    '  --color-muted: var(--muted);',
    '  --color-muted-foreground: var(--muted-foreground);',
    '  --color-border: var(--border);',
    '  --radius-md: var(--radius);',
    '}',
  ];

  return `/* SVAdmin Algorithmic OKLCH Theme: ${theme.name} (seed ${theme.seedColor}) */\n${rootLines.join('\n')}\n\n${darkLines.join('\n')}\n\n${themeInline.join('\n')}\n`;
}

/**
 * 导出符合 W3C Design Tokens Community Group (DTCG) 标准（`$type` / `$value`）的 JSON，供 Figma Variables 双向同步。
 */
export function exportAlgorithmicThemeDtcgJson(
  theme: SynthesizedAlgorithmicTheme,
  seedMeta?: Partial<AlgorithmicThemeSeed>,
): string {
  const primarySteps: Record<string, { $type: 'color'; $value: string; $extensions: { oklch: string } }> = {};
  for (const step of theme.primaryScale) {
    primarySteps[String(step.step)] = {
      $type: 'color',
      $value: step.hex,
      $extensions: { oklch: step.value },
    };
  }

  const doc = {
    $name: theme.name,
    $extensions: {
      'svadmin.algorithm': 'oklch-v1',
      'svadmin.seedColor': theme.seedColor,
      'svadmin.neutralTint': seedMeta?.neutralTint ?? 0.012,
      'svadmin.density': seedMeta?.density ?? 'default',
    },
    color: {
      seed: { $type: 'color', $value: theme.seedColor },
      primary: primarySteps,
      semantic: {
        light: {
          background: { $type: 'color', $value: theme.neutralLightScale[0]?.hex ?? '#FFFFFF' },
          foreground: { $type: 'color', $value: srgbThemeColor(theme.lightVariables['--foreground'] ?? '#181A1F') },
          primary: { $type: 'color', $value: srgbThemeColor(theme.lightVariables['--primary'] ?? theme.seedColor) },
        },
        dark: {
          background: { $type: 'color', $value: theme.neutralDarkScale[0]?.hex ?? '#121316' },
          foreground: { $type: 'color', $value: srgbThemeColor(theme.darkVariables['--foreground'] ?? '#F2F4F8') },
          primary: { $type: 'color', $value: srgbThemeColor(theme.darkVariables['--primary'] ?? theme.seedColor) },
        },
      },
    },
    geometry: {
      radius: { $type: 'dimension', $value: theme.geometryVariables['--radius'] ?? '0.375rem' },
      fontSizeBase: { $type: 'dimension', $value: theme.geometryVariables['--svadmin-font-size-base'] ?? '14px' },
      controlHeight: { $type: 'dimension', $value: theme.geometryVariables['--svadmin-control-height'] ?? '36px' },
    },
  };
  return `${JSON.stringify(doc, null, 2)}\n`;
}

/**
 * 解析导入的 W3C DTCG `.tokens.json` 并还原为 `AlgorithmicThemeSeed`。
 */
export function parseDtcgAlgorithmicSeed(jsonText: string): AlgorithmicThemeSeed {
  let parsed: unknown;
  try {
    parsed = JSON.parse(jsonText);
  } catch (err) {
    throw new Error(
      `Invalid DTCG Design Tokens JSON: ${err instanceof Error ? err.message : String(err)}`,
      { cause: err },
    );
  }
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('DTCG Design Tokens root must be a JSON object');
  }
  const root = parsed as Record<string, unknown>;
  const ext =
    root['$extensions'] && typeof root['$extensions'] === 'object'
      ? (root['$extensions'] as Record<string, unknown>)
      : {};
  const colorGroup =
    root['color'] && typeof root['color'] === 'object'
      ? (root['color'] as Record<string, unknown>)
      : {};
  const seedNode =
    colorGroup['seed'] && typeof colorGroup['seed'] === 'object'
      ? (colorGroup['seed'] as Record<string, unknown>)
      : {};
  const seedColor =
    typeof seedNode['$value'] === 'string'
      ? seedNode['$value']
      : typeof ext['svadmin.seedColor'] === 'string'
        ? ext['svadmin.seedColor']
        : '#165DFF';
  const name = typeof root['$name'] === 'string' ? root['$name'] : 'imported-dtcg-theme';
  const neutralTint =
    typeof ext['svadmin.neutralTint'] === 'number' ? ext['svadmin.neutralTint'] : undefined;
  const densityRaw = ext['svadmin.density'];
  const density: ThemeDensityAlgorithm | undefined =
    densityRaw === 'compact' || densityRaw === 'default' || densityRaw === 'comfortable'
      ? densityRaw
      : undefined;

  const geom =
    root['geometry'] && typeof root['geometry'] === 'object'
      ? (root['geometry'] as Record<string, unknown>)
      : {};
  const radiusNode =
    geom['radius'] && typeof geom['radius'] === 'object'
      ? (geom['radius'] as Record<string, unknown>)
      : {};
  let radiusPx: number | undefined;
  if (typeof radiusNode['$value'] === 'string') {
    const val = radiusNode['$value'].trim();
    if (val.endsWith('rem')) radiusPx = Math.round(Number(val.slice(0, -3)) * 16);
    else if (val.endsWith('px')) radiusPx = Math.round(Number(val.slice(0, -2)));
  }

  return {
    name,
    seedColor,
    ...(neutralTint !== undefined ? { neutralTint } : {}),
    ...(density !== undefined ? { density } : {}),
    ...(radiusPx !== undefined && Number.isFinite(radiusPx) ? { radiusPx } : {}),
  };
}
