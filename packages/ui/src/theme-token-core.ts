/**
 * 轻量级主题令牌核心导出与导入解析（不含 184 项组件级令牌全表 COMPONENT_TOKEN_REGISTRY），
 * 供启动路径（ConfigProvider / uiPreferences）按需引用，保证完整注册表仅在懒加载的主题面板或检视器中加载。
 */

import {
  DEFAULT_SEMANTIC_COLORS,
  FONT_FAMILY_MAP,
  normalizeComponentTokenVar,
  type ComponentTokenOverrides,
  type DensityPreset,
  type FontFamilyPreset,
  type ThemeTokenExportFormat,
  type ThemeTokenExportInput,
} from './theme-token-constants.js';

export {
  DEFAULT_SEMANTIC_COLORS,
  FONT_FAMILY_MAP,
  normalizeComponentTokenVar,
  type ComponentTokenOverrides,
  type DensityPreset,
  type FontFamilyPreset,
  type ThemeTokenExportFormat,
  type ThemeTokenExportInput,
};

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

function collectCssVariables(input: ThemeTokenExportInput): Record<string, string> {
  const vars: Record<string, string> = {
    '--radius': `${input.borderRadiusPx}px`,
    '--svadmin-font-size-base': `${input.fontSizePx}px`,
  };
  if (input.customBrandColor) vars['--primary'] = input.customBrandColor;
  if (input.semanticSuccessColor) vars['--success'] = input.semanticSuccessColor;
  if (input.semanticWarningColor) vars['--warning'] = input.semanticWarningColor;
  if (input.semanticDestructiveColor) vars['--destructive'] = input.semanticDestructiveColor;
  if (input.semanticInfoColor) vars['--info'] = input.semanticInfoColor;
  if (input.fontFamilyPreset && input.fontFamilyPreset !== 'system') {
    vars['--font-sans'] = FONT_FAMILY_MAP[input.fontFamilyPreset];
  }
  if (input.densityPreset && input.densityPreset !== 'default') {
    vars['--svadmin-density'] = input.densityPreset;
  }
  if (input.componentTokens?.buttonRadius) {
    vars['--svadmin-button-radius'] = input.componentTokens.buttonRadius;
  }
  if (input.componentTokens?.cardPadding) {
    vars['--svadmin-card-padding'] = input.componentTokens.cardPadding;
  }
  if (input.componentTokens?.tableRowHeight) {
    vars['--svadmin-table-row-height'] = input.componentTokens.tableRowHeight;
  }
  return vars;
}

/** 导出 CSS Variables / Tailwind v4 @theme / W3C DTCG JSON / Figma Variables / Style Dictionary / 偏好 JSON。 */
export function exportThemeTokens(
  input: ThemeTokenExportInput,
  format: ThemeTokenExportFormat = 'css',
): string {
  const vars = collectCssVariables(input);
  if (format === 'json') {
    return JSON.stringify(input, null, 2);
  }
  if (format === 'css') {
    const lines = Object.entries(vars).map(([k, v]) => `  ${k}: ${v};`);
    return `:root {\n${lines.join('\n')}\n}`;
  }
  if (format === 'tailwind') {
    const lines = Object.entries(vars).map(([k, v]) => `  ${k}: ${v};`);
    return `@theme {\n${lines.join('\n')}\n}`;
  }
  if (format === 'figma') {
    const figmaVariables = {
      schema: 'figma.variables/v1',
      collections: [
        {
          name: 'SVAdmin Theme',
          modes: ['light', 'dark'],
          variables: Object.entries(vars).map(([cssVar, val]) => ({
            name: cssVar.replace(/^--(?:svadmin-)?/, '').replace(/-/g, '/'),
            resolvedType: val.startsWith('#') || val.startsWith('oklch') ? 'COLOR' : 'STRING',
            valuesByMode: { light: val, dark: val },
          })),
        },
      ],
    };
    return JSON.stringify(figmaVariables, null, 2);
  }
  if (format === 'style-dictionary') {
    const styleDict = {
      color: {
        brand: { primary: { value: input.customBrandColor || '#165DFF' } },
        semantic: {
          success: { value: input.semanticSuccessColor || DEFAULT_SEMANTIC_COLORS.success },
          warning: { value: input.semanticWarningColor || DEFAULT_SEMANTIC_COLORS.warning },
          destructive: { value: input.semanticDestructiveColor || DEFAULT_SEMANTIC_COLORS.destructive },
          info: { value: input.semanticInfoColor || DEFAULT_SEMANTIC_COLORS.info },
        },
      },
      size: {
        radius: { base: { value: `${input.borderRadiusPx}px` } },
        font: { base: { value: `${input.fontSizePx}px` } },
      },
      component: {
        ...(input.componentTokens?.buttonRadius ? { button: { radius: { value: input.componentTokens.buttonRadius } } } : {}),
        ...(input.componentTokens?.cardPadding ? { card: { padding: { value: input.componentTokens.cardPadding } } } : {}),
        ...(input.componentTokens?.tableRowHeight ? { table: { rowHeight: { value: input.componentTokens.tableRowHeight } } } : {}),
      },
    };
    return JSON.stringify(styleDict, null, 2);
  }
  const dtcg = {
    $schema: 'https://tr.designtokens.org/format/',
    ...(typeof input.neutralTint === 'number'
      ? { $extensions: { 'svadmin.neutralTint': input.neutralTint } }
      : {}),
    radius: { base: { $type: 'dimension', $value: `${input.borderRadiusPx}px` } },
    typography: {
      baseSize: { $type: 'dimension', $value: `${input.fontSizePx}px` },
      fontFamily: { $type: 'fontFamily', $value: FONT_FAMILY_MAP[input.fontFamilyPreset ?? 'system'] },
    },
    spacing: {
      density: { $type: 'string', $value: input.densityPreset ?? 'default' },
    },
    color: {
      ...(input.customBrandColor ? { primary: { $type: 'color', $value: input.customBrandColor } } : {}),
      ...(input.semanticSuccessColor ? { success: { $type: 'color', $value: input.semanticSuccessColor } } : {}),
      ...(input.semanticWarningColor ? { warning: { $type: 'color', $value: input.semanticWarningColor } } : {}),
      ...(input.semanticDestructiveColor ? { destructive: { $type: 'color', $value: input.semanticDestructiveColor } } : {}),
      ...(input.semanticInfoColor ? { info: { $type: 'color', $value: input.semanticInfoColor } } : {}),
    },
    ...(input.componentTokens && Object.values(input.componentTokens).some(Boolean)
      ? {
          components: {
            ...(input.componentTokens.buttonRadius ? { buttonRadius: { $type: 'dimension', $value: input.componentTokens.buttonRadius } } : {}),
            ...(input.componentTokens.cardPadding ? { cardPadding: { $type: 'dimension', $value: input.componentTokens.cardPadding } } : {}),
            ...(input.componentTokens.tableRowHeight ? { tableRowHeight: { $type: 'dimension', $value: input.componentTokens.tableRowHeight } } : {}),
          },
        }
      : {}),
  };
  return JSON.stringify(dtcg, null, 2);
}

function asRecord(value: unknown): Record<string, unknown> | null {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown>
    : null;
}

function readDtcgValue(group: Record<string, unknown> | null, key: string): unknown {
  const token = group ? asRecord(group[key]) : null;
  return token && '$value' in token ? token['$value'] : undefined;
}

function parsePxOption<T extends number>(raw: unknown, allowed: readonly T[]): T | undefined {
  if (typeof raw === 'number' && allowed.includes(raw as T)) return raw as T;
  if (typeof raw === 'string') {
    const match = raw.trim().match(/^(\d+)(?:px)?$/i);
    if (match) {
      const n = Number(match[1]) as T;
      if (allowed.includes(n)) return n;
    }
  }
  return undefined;
}

/**
 * 解析 Preferences JSON 或 W3C DTCG JSON 主题令牌，返回已校验的安全补丁。
 * 拒绝无效 JSON 或无任何可识别合法令牌的输入。
 */
export function parseImportedThemeTokens(
  raw: string,
): { ok: true; patch: Partial<ThemeTokenExportInput> } | { ok: false; error: string } {
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return { ok: false, error: 'Invalid JSON payload.' };
  }
  const obj = asRecord(parsed);
  if (!obj) {
    return { ok: false, error: 'Theme token payload must be a JSON object.' };
  }

  const patch: Partial<ThemeTokenExportInput> = {};

  if (obj['theme'] === 'light' || obj['theme'] === 'dark' || obj['theme'] === 'system') {
    patch.theme = obj['theme'];
  }
  if (typeof obj['colorTheme'] === 'string' && obj['colorTheme'].trim() !== '') {
    patch.colorTheme = obj['colorTheme'].trim();
  }
  if (typeof obj['customBrandColor'] === 'string' && HEX_COLOR_RE.test(obj['customBrandColor'].trim())) {
    patch.customBrandColor = obj['customBrandColor'].trim();
  }
  if (typeof obj['neutralTint'] === 'number' && Number.isFinite(obj['neutralTint'])) {
    patch.neutralTint = Math.min(0.04, Math.max(0, obj['neutralTint']));
  }
  const radiusPx = parsePxOption(obj['borderRadiusPx'], [0, 2, 4, 6, 8]);
  if (radiusPx !== undefined) patch.borderRadiusPx = radiusPx;

  const fontSizePx = parsePxOption(obj['fontSizePx'], [13, 14, 15, 16]);
  if (fontSizePx !== undefined) patch.fontSizePx = fontSizePx;

  if (obj['fontFamilyPreset'] === 'system' || obj['fontFamilyPreset'] === 'sans' || obj['fontFamilyPreset'] === 'serif' || obj['fontFamilyPreset'] === 'mono') {
    patch.fontFamilyPreset = obj['fontFamilyPreset'];
  }
  if (obj['densityPreset'] === 'compact' || obj['densityPreset'] === 'default' || obj['densityPreset'] === 'comfortable') {
    patch.densityPreset = obj['densityPreset'];
    patch.compactDensity = obj['densityPreset'] === 'compact';
  } else if (typeof obj['compactDensity'] === 'boolean') {
    patch.compactDensity = obj['compactDensity'];
    patch.densityPreset = obj['compactDensity'] ? 'compact' : 'default';
  }
  if (typeof obj['grayMode'] === 'boolean') patch.grayMode = obj['grayMode'];
  if (typeof obj['highContrast'] === 'boolean') patch.highContrast = obj['highContrast'];
  if (typeof obj['colorWeak'] === 'boolean') patch.colorWeak = obj['colorWeak'];
  if (typeof obj['searchableSidebar'] === 'boolean') patch.searchableSidebar = obj['searchableSidebar'];
  if (obj['navigation'] === 'side' || obj['navigation'] === 'top' || obj['navigation'] === 'mix' || obj['navigation'] === 'split') {
    patch.navigation = obj['navigation'];
  }
  if (obj['navigationTheme'] === 'light' || obj['navigationTheme'] === 'dark' || obj['navigationTheme'] === 'dark-sider' || obj['navigationTheme'] === 'system') {
    patch.navigationTheme = obj['navigationTheme'];
  }
  if (obj['contentWidth'] === 'fixed' || obj['contentWidth'] === 'fluid' || obj['contentWidth'] === 'wide') {
    patch.contentWidth = obj['contentWidth'];
  }
  if (obj['surfaceStyle'] === 'flat' || obj['surfaceStyle'] === 'carded') {
    patch.surfaceStyle = obj['surfaceStyle'];
  }
  if (obj['radius'] === 'compact' || obj['radius'] === 'default' || obj['radius'] === 'rounded') {
    patch.radius = obj['radius'];
  }

  for (const key of ['semanticSuccessColor', 'semanticWarningColor', 'semanticDestructiveColor', 'semanticInfoColor'] as const) {
    const hex = obj[key];
    if (typeof hex === 'string' && HEX_COLOR_RE.test(hex.trim())) {
      patch[key] = hex.trim();
    }
  }

  // 支持 W3C DTCG 结构（含 color.seed.$value 与 $extensions['svadmin.neutralTint']）
  const dtcgExtensions = asRecord(obj['$extensions']);
  const extNeutralTint = dtcgExtensions?.['svadmin.neutralTint'];
  if (typeof extNeutralTint === 'number' && Number.isFinite(extNeutralTint)) {
    patch.neutralTint = Math.min(0.04, Math.max(0, extNeutralTint));
  }

  const dtcgColor = asRecord(obj['color']);
  const dtcgRadius = asRecord(obj['radius']);
  const dtcgTypography = asRecord(obj['typography']);
  const dtcgSpacing = asRecord(obj['spacing']);

  const primaryHex = readDtcgValue(dtcgColor, 'seed')
    ?? readDtcgValue(dtcgColor, 'primary')
    ?? readDtcgValue(asRecord(dtcgColor?.['light']), 'primary')
    ?? readDtcgValue(asRecord(obj['light']), 'primary');
  if (typeof primaryHex === 'string' && HEX_COLOR_RE.test(primaryHex.trim())) {
    patch.customBrandColor = primaryHex.trim();
    patch.colorTheme = 'custom';
  }
  const lightColorGroup = asRecord(dtcgColor?.['light']);
  for (const [tokenKey, fieldKey] of [
    ['success', 'semanticSuccessColor'],
    ['warning', 'semanticWarningColor'],
    ['destructive', 'semanticDestructiveColor'],
    ['info', 'semanticInfoColor'],
  ] as const) {
    const val = readDtcgValue(dtcgColor, tokenKey) ?? readDtcgValue(lightColorGroup, tokenKey);
    if (typeof val === 'string' && HEX_COLOR_RE.test(val.trim())) {
      patch[fieldKey] = val.trim();
    }
  }
  const dtcgComponents = asRecord(obj['components']);
  const rawCompTokens = asRecord(obj['componentTokens']);
  const componentTokens: ComponentTokenOverrides = {};
  const buttonRadius = rawCompTokens?.['buttonRadius'] ?? readDtcgValue(dtcgComponents, 'buttonRadius');
  const cardPadding = rawCompTokens?.['cardPadding'] ?? readDtcgValue(dtcgComponents, 'cardPadding');
  const tableRowHeight = rawCompTokens?.['tableRowHeight'] ?? readDtcgValue(dtcgComponents, 'tableRowHeight');
  if (typeof buttonRadius === 'string' && buttonRadius.trim()) componentTokens.buttonRadius = buttonRadius.trim();
  if (typeof cardPadding === 'string' && cardPadding.trim()) componentTokens.cardPadding = cardPadding.trim();
  if (typeof tableRowHeight === 'string' && tableRowHeight.trim()) componentTokens.tableRowHeight = tableRowHeight.trim();
  if (Object.keys(componentTokens).length > 0) patch.componentTokens = componentTokens;
  const dtcgRadiusVal = parsePxOption(readDtcgValue(dtcgRadius, 'base'), [0, 2, 4, 6, 8]);
  if (dtcgRadiusVal !== undefined) patch.borderRadiusPx = dtcgRadiusVal;

  const dtcgSizeVal = parsePxOption(readDtcgValue(dtcgTypography, 'baseSize'), [13, 14, 15, 16]);
  if (dtcgSizeVal !== undefined) patch.fontSizePx = dtcgSizeVal;

  const dtcgFontVal = readDtcgValue(dtcgTypography, 'fontFamily');
  if (typeof dtcgFontVal === 'string') {
    const matchedPreset = (Object.entries(FONT_FAMILY_MAP) as Array<[FontFamilyPreset, string]>)
      .find(([, stack]) => stack === dtcgFontVal || dtcgFontVal.toLowerCase().includes((stack.split(',')[0] ?? stack).toLowerCase()))?.[0];
    if (matchedPreset) patch.fontFamilyPreset = matchedPreset;
  }

  const dtcgDensityVal = readDtcgValue(dtcgSpacing, 'density');
  if (dtcgDensityVal === 'compact' || dtcgDensityVal === 'default' || dtcgDensityVal === 'comfortable') {
    patch.densityPreset = dtcgDensityVal;
    patch.compactDensity = dtcgDensityVal === 'compact';
  }
  const dtcgLayout = asRecord(obj['layout']);
  const dtcgSurfaceStyle = readDtcgValue(dtcgLayout, 'surfaceStyle');
  if (dtcgSurfaceStyle === 'flat' || dtcgSurfaceStyle === 'carded') {
    patch.surfaceStyle = dtcgSurfaceStyle;
  }
  const dtcgNavigation = readDtcgValue(dtcgLayout, 'navigation');
  if (dtcgNavigation === 'side' || dtcgNavigation === 'top' || dtcgNavigation === 'mix' || dtcgNavigation === 'split') {
    patch.navigation = dtcgNavigation;
  }

  if (Object.keys(patch).length === 0) {
    return { ok: false, error: 'No valid svadmin theme tokens found.' };
  }
  return { ok: true, patch };
}
