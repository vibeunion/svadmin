export type FontFamilyPreset = 'system' | 'sans' | 'serif' | 'mono';
export type DensityPreset = 'compact' | 'default' | 'comfortable';
export type ThemeTokenExportFormat = 'css' | 'tailwind' | 'dtcg' | 'json';

const HEX_COLOR_RE = /^#[0-9a-fA-F]{6}$/;

export const DEFAULT_SEMANTIC_COLORS = Object.freeze({
  success: '#00B42A',
  warning: '#FF7D00',
  destructive: '#F53F3F',
  info: '#3491FA',
});

export const FONT_FAMILY_MAP: Readonly<Record<FontFamilyPreset, string>> = Object.freeze({
  system: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  sans: '"Inter", "PingFang SC", "Microsoft YaHei", sans-serif',
  serif: '"Georgia", "Noto Serif SC", serif',
  mono: '"JetBrains Mono", ui-monospace, SFMono-Regular, Menlo, monospace',
});

export interface ThemeTokenExportInput {
  theme?: string;
  colorTheme?: string;
  customBrandColor?: string;
  borderRadiusPx: number;
  fontSizePx: number;
  densityPreset?: DensityPreset;
  fontFamilyPreset?: FontFamilyPreset;
  semanticSuccessColor?: string;
  semanticWarningColor?: string;
  semanticDestructiveColor?: string;
  semanticInfoColor?: string;
  grayMode?: boolean;
  highContrast?: boolean;
  searchableSidebar?: boolean;
  compactDensity?: boolean;
  colorWeak?: boolean;
  navigation?: 'side' | 'top' | 'mix' | 'split';
  navigationTheme?: 'light' | 'dark' | 'dark-sider' | 'system';
  contentWidth?: 'fixed' | 'fluid' | 'wide';
  radius?: 'compact' | 'default' | 'rounded';
}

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
  return vars;
}

/** 导出 CSS Variables / Tailwind v4 @theme / W3C DTCG JSON / 偏好 JSON。 */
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
  const dtcg = {
    $schema: 'https://tr.designtokens.org/format/',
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
  if (obj['radius'] === 'compact' || obj['radius'] === 'default' || obj['radius'] === 'rounded') {
    patch.radius = obj['radius'];
  }

  for (const key of ['semanticSuccessColor', 'semanticWarningColor', 'semanticDestructiveColor', 'semanticInfoColor'] as const) {
    const hex = obj[key];
    if (typeof hex === 'string' && HEX_COLOR_RE.test(hex.trim())) {
      patch[key] = hex.trim();
    }
  }

  // Support W3C DTCG structure
  const dtcgColor = asRecord(obj['color']);
  const dtcgRadius = asRecord(obj['radius']);
  const dtcgTypography = asRecord(obj['typography']);
  const dtcgSpacing = asRecord(obj['spacing']);

  const primaryHex = readDtcgValue(dtcgColor, 'primary');
  if (typeof primaryHex === 'string' && HEX_COLOR_RE.test(primaryHex.trim())) {
    patch.customBrandColor = primaryHex.trim();
    patch.colorTheme = 'custom';
  }
  for (const [tokenKey, fieldKey] of [
    ['success', 'semanticSuccessColor'],
    ['warning', 'semanticWarningColor'],
    ['destructive', 'semanticDestructiveColor'],
    ['info', 'semanticInfoColor'],
  ] as const) {
    const val = readDtcgValue(dtcgColor, tokenKey);
    if (typeof val === 'string' && HEX_COLOR_RE.test(val.trim())) {
      patch[fieldKey] = val.trim();
    }
  }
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

  if (Object.keys(patch).length === 0) {
    return { ok: false, error: 'No valid svadmin theme tokens found.' };
  }
  return { ok: true, patch };
}
