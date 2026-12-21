import { deriveColorPreset, deriveSemanticColorScale } from '@svadmin/core';
import {
  deriveComponentStateVars,
  deriveThemeTokens,
  type ThemeAlgorithmName,
} from '../theme-token-algorithm.js';
import { normalizeComponentTokenVar } from '../theme-token-constants.js';
import {
  DARK_NEUTRAL_SCOPE_VARS,
  LIGHT_NEUTRAL_SCOPE_VARS,
  type ThemeConfigOverride,
} from './component-config.js';

export const TOKEN_VAR_ALIASES: Readonly<Record<string, readonly string[]>> = {
  colorPrimary: ['--primary', '--svadmin-color-primary', '--primary-6'],
  colorPrimaryHover: ['--primary-5'],
  colorPrimaryActive: ['--primary-7'],
  colorPrimaryBg: ['--primary-1', '--accent'],
  colorPrimaryBgHover: ['--primary-2'],
  colorPrimaryBorder: ['--primary-3'],
  colorSuccess: ['--success', '--success-6'],
  colorSuccessBg: ['--success-1'],
  colorSuccessBorder: ['--success-3'],
  colorWarning: ['--warning', '--warning-6'],
  colorWarningBg: ['--warning-1'],
  colorWarningBorder: ['--warning-3'],
  colorError: ['--destructive', '--danger-6'],
  colorErrorBg: ['--danger-1'],
  colorErrorBorder: ['--danger-3'],
  colorInfo: ['--info', '--info-6'],
  colorInfoBg: ['--info-1'],
  colorInfoBorder: ['--info-3'],
  colorLink: ['--link-6'],
  colorLinkHover: ['--link-5'],
  colorLinkActive: ['--link-7'],
  colorBorder: ['--border', '--color-border-2'],
  colorBorderSecondary: ['--color-border-1'],
  colorSplit: ['--border'],
  colorBgLayout: ['--background'],
  colorBgContainer: ['--card', '--color-bg-1'],
  colorBgElevated: ['--popover', '--color-bg-2', '--color-bg-popup'],
  colorBgSpotlight: ['--color-tooltip-bg'],
  colorBgMask: ['--svadmin-mask', '--color-mask-bg'],
  colorText: ['--foreground', '--color-text-1'],
  colorTextSecondary: ['--muted-foreground', '--color-text-2'],
  colorTextTertiary: ['--svadmin-text-3', '--color-text-3'],
  colorTextQuaternary: ['--svadmin-text-4', '--color-text-4'],
  colorTextPlaceholder: ['--svadmin-text-3'],
  colorTextDisabled: ['--svadmin-text-4'],
  colorFill: ['--svadmin-fill-3', '--color-fill-3'],
  colorFillSecondary: ['--svadmin-fill-2', '--color-fill-2', '--muted', '--secondary'],
  colorFillTertiary: ['--svadmin-fill-1', '--color-fill-1'],
  colorFillQuaternary: ['--svadmin-fill-1'],
  borderRadius: ['--radius'],
  borderRadiusXS: ['--border-radius-small'],
  borderRadiusSM: ['--radius-sm'],
  borderRadiusMD: ['--radius-md'],
  borderRadiusLG: ['--radius-lg'],
  borderRadiusXL: ['--radius-xl'],
  fontSize: ['--svadmin-text-body', '--font-size-body-3'],
  fontSizeSM: ['--svadmin-text-caption', '--font-size-body-1'],
  fontSizeLG: ['--svadmin-text-section', '--font-size-title-1'],
  fontSizeXL: ['--svadmin-text-title', '--font-size-title-2'],
  fontSizeHeading1: ['--svadmin-text-display-1', '--font-size-display-1'],
  fontSizeHeading2: ['--svadmin-text-heading-2'],
  fontSizeHeading3: ['--svadmin-text-title-3', '--font-size-title-3'],
  lineHeight: ['--svadmin-leading-body'],
  controlHeight: ['--svadmin-control-h'],
  controlHeightXS: ['--svadmin-control-h-mini'],
  controlHeightSM: ['--svadmin-control-h-sm'],
  controlHeightLG: ['--svadmin-control-h-lg'],
  paddingXXS: ['--svadmin-space-1'],
  paddingXS: ['--svadmin-space-2'],
  paddingSM: ['--svadmin-space-3'],
  padding: ['--svadmin-space-4'],
  paddingMD: ['--svadmin-space-4'],
  paddingLG: ['--svadmin-space-5'],
  paddingXL: ['--svadmin-space-6'],
  motionDurationFast: ['--svadmin-motion-fast', '--svadmin-duration-1'],
  motionDurationMid: ['--svadmin-motion-standard', '--svadmin-duration-2'],
  motionDurationSlow: ['--svadmin-motion-slow', '--svadmin-duration-3'],
  motionEaseOut: ['--svadmin-motion-easing', '--svadmin-easing-standard'],
  boxShadow: ['--svadmin-shadow-surface', '--shadow-1'],
  boxShadowSecondary: ['--svadmin-shadow-overlay', '--shadow-3'],
  boxShadowTertiary: ['--svadmin-shadow-popup', '--shadow-2'],
};

const PX_TOKEN_PREFIXES = ['borderRadius', 'fontSize', 'controlHeight', 'padding'] as const;

function isHex6(val: string | undefined): val is string {
  return Boolean(val && /^#[0-9a-fA-F]{6}$/.test(val));
}

export interface BuildConfigProviderCssInput {
  readonly themeConfig: ThemeConfigOverride;
  readonly algorithms: readonly ('default' | 'dark' | 'compact')[];
  readonly resolvedScheme: 'light' | 'dark';
  readonly hasExplicitSchemeOverride: boolean;
  readonly scopedContainer: boolean;
  readonly zIndex: number;
  readonly zIndexExplicit: boolean;
  readonly colorPreset: string;
  readonly cssOverrides: Readonly<Record<string, string>>;
}

export function buildConfigProviderInlineCssOverrides(
  input: BuildConfigProviderCssInput,
): string | undefined {
  const {
    themeConfig,
    algorithms,
    resolvedScheme,
    hasExplicitSchemeOverride,
    scopedContainer,
    zIndex,
    zIndexExplicit,
    colorPreset,
    cssOverrides,
  } = input;
  const vars: Record<string, string> = {};
  const primaryToken = themeConfig.token?.['colorPrimary']?.trim();
  const successSeed = themeConfig.token?.['colorSuccess']?.trim();
  const warningSeed = themeConfig.token?.['colorWarning']?.trim();
  const errorSeed = themeConfig.token?.['colorError']?.trim();
  const infoSeed = themeConfig.token?.['colorInfo']?.trim();

  if (
    isHex6(primaryToken) ||
    isHex6(successSeed) ||
    isHex6(warningSeed) ||
    isHex6(errorSeed) ||
    isHex6(infoSeed) ||
    algorithms.length > 0
  ) {
    const activeAlgs = new Set<ThemeAlgorithmName>(algorithms);
    if (resolvedScheme === 'dark') activeAlgs.add('dark');
    else if (activeAlgs.size === 0) activeAlgs.add('default');
    const rawRadius = themeConfig.token?.['borderRadius']
      ? Number.parseFloat(themeConfig.token['borderRadius'])
      : undefined;
    const rawFont = themeConfig.token?.['fontSize']
      ? Number.parseFloat(themeConfig.token['fontSize'])
      : undefined;
    const oklchDerived = deriveThemeTokens(
      {
        ...(isHex6(primaryToken) ? { colorPrimary: primaryToken } : {}),
        ...(isHex6(successSeed) ? { colorSuccess: successSeed } : {}),
        ...(isHex6(warningSeed) ? { colorWarning: warningSeed } : {}),
        ...(isHex6(errorSeed) ? { colorDestructive: errorSeed } : {}),
        ...(isHex6(infoSeed) ? { colorInfo: infoSeed } : {}),
        ...(rawRadius !== undefined && Number.isFinite(rawRadius) ? { borderRadiusPx: rawRadius } : {}),
        ...(rawFont !== undefined && Number.isFinite(rawFont) ? { fontSizePx: rawFont } : {}),
      },
      { algorithms: [...activeAlgs] },
    );
    for (const [pKey, pVal] of Object.entries(oklchDerived.cssVariables)) {
      if (
        pKey.startsWith('--svadmin-palette-') ||
        pKey === '--primary-hover' ||
        pKey === '--primary-active' ||
        pKey === '--primary-subtle'
      ) {
        vars[pKey] = pVal;
      }
    }
  }

  if (hasExplicitSchemeOverride) {
    vars['color-scheme'] = resolvedScheme;
    Object.assign(
      vars,
      resolvedScheme === 'dark' ? DARK_NEUTRAL_SCOPE_VARS : LIGHT_NEUTRAL_SCOPE_VARS,
    );
  } else if (scopedContainer) {
    vars['color-scheme'] = resolvedScheme;
  }

  if (Number.isFinite(zIndex) && (zIndex !== 1000 || zIndexExplicit)) {
    vars['--svadmin-z-index-base'] = String(zIndex);
    vars['--svadmin-z-index-popup'] = String(zIndex + 50);
  }

  if (algorithms.includes('compact')) {
    vars['--svadmin-control-h-mini'] = '1.375rem';
    vars['--svadmin-control-h-sm'] = '1.5rem';
    vars['--svadmin-control-h'] = '1.75rem';
    vars['--svadmin-control-h-lg'] = '2rem';
    vars['--svadmin-row-h'] = '2rem';
    vars['--svadmin-table-head-h'] = '2.125rem';
    vars['--svadmin-space-3'] = '0.5rem';
    vars['--svadmin-space-4'] = '0.75rem';
    vars['--svadmin-space-5'] = '1rem';
    vars['--svadmin-text-body'] = '0.8125rem';
  }

  if (primaryToken && !colorPreset && /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(primaryToken)) {
    const derived = deriveColorPreset({ name: 'custom', color: primaryToken });
    const scaleBundle = resolvedScheme === 'dark' ? derived.dark : derived.light;
    for (let step = 1; step <= 10; step += 1) {
      const key = `--primary-${step}`;
      const val = scaleBundle[key];
      if (val) {
        vars[key] = val;
        vars[`--color-primary-${step}`] = val;
      }
    }
    for (let step = 1; step <= 4; step += 1) {
      const key = `--primary-light-${step}`;
      const val = scaleBundle[key];
      if (val) {
        vars[key] = val;
        vars[`--color-primary-light-${step}`] = val;
      }
    }
    if (scaleBundle['--accent']) vars['--accent'] = scaleBundle['--accent'];
    if (scaleBundle['--accent-foreground']) vars['--accent-foreground'] = scaleBundle['--accent-foreground'];
  }

  const semanticTokenSpecs: ReadonlyArray<readonly [string, 'success' | 'warning' | 'danger' | 'info']> = [
    ['colorSuccess', 'success'],
    ['colorWarning', 'warning'],
    ['colorError', 'danger'],
    ['colorInfo', 'info'],
  ];
  for (const [tokenKey, prefix] of semanticTokenSpecs) {
    const hex = themeConfig.token?.[tokenKey]?.trim();
    if (hex && /^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(hex)) {
      Object.assign(vars, deriveSemanticColorScale(hex, prefix, resolvedScheme));
    }
  }

  if (themeConfig.token) {
    for (const [key, val] of Object.entries(themeConfig.token)) {
      if (!val) continue;
      const cssKey = key.startsWith('--') ? key : `--${key}`;
      vars[cssKey] = val;
      const aliases = TOKEN_VAR_ALIASES[key];
      if (aliases) {
        const needsPx = PX_TOKEN_PREFIXES.some((prefix) => key.startsWith(prefix));
        const normalizedVal = needsPx && /^\d+(?:\.\d+)?$/.test(String(val)) ? `${val}px` : val;
        for (const alias of aliases) vars[alias] = normalizedVal;
      }
    }
  }

  if (themeConfig.components) {
    for (const [comp, tokens] of Object.entries(themeConfig.components)) {
      const compPrimary = typeof tokens['colorPrimary'] === 'string' ? tokens['colorPrimary'].trim() : undefined;
      const rawRadius = tokens['borderRadius'];
      const radiusPx =
        typeof rawRadius === 'number'
          ? rawRadius
          : typeof rawRadius === 'string'
            ? Number.parseFloat(rawRadius)
            : undefined;
      if (tokens['algorithm'] === true || (isHex6(compPrimary) && tokens['algorithm'] !== false)) {
        Object.assign(
          vars,
          deriveComponentStateVars(
            comp,
            {
              ...(isHex6(compPrimary) ? { colorPrimary: compPrimary } : {}),
              ...(radiusPx !== undefined && Number.isFinite(radiusPx) ? { borderRadiusPx: radiusPx } : {}),
              algorithm: true,
            },
            resolvedScheme === 'dark',
          ),
        );
      }
      for (const [tKey, tVal] of Object.entries(tokens)) {
        if (tKey === 'algorithm' || tVal === undefined || typeof tVal === 'boolean') continue;
        const strVal =
          typeof tVal === 'number'
            ? /radius|height|width|padding|gap|size/i.test(tKey)
              ? `${tVal}px`
              : String(tVal)
            : tVal;
        if (!strVal) continue;
        const normalizedKey = normalizeComponentTokenVar(comp, tKey);
        vars[normalizedKey] = strVal;
        if (!tKey.startsWith('--')) {
          const compSlug = comp.replace(/([a-z0-9])([A-Z])/g, '$1-$2').toLowerCase();
          const legacyKey = `--svadmin-${compSlug}-${tKey}`;
          if (legacyKey !== normalizedKey) vars[legacyKey] = strVal;
        }
      }
    }
  }

  for (const [key, val] of Object.entries(cssOverrides)) {
    if (key.startsWith('--')) vars[key] = val;
  }

  const entries = Object.entries(vars);
  return entries.length > 0 ? entries.map(([key, val]) => `${key}:${val}`).join(';') : undefined;
}
