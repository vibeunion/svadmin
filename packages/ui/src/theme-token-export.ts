import { COMPONENT_TOKEN_REGISTRY } from './component-tokens.js';
import {
  DEFAULT_SEMANTIC_COLORS,
  exportThemeTokens,
  FONT_FAMILY_MAP,
  normalizeComponentTokenVar,
  parseImportedThemeTokens,
  type ComponentTokenOverrides,
  type DensityPreset,
  type FontFamilyPreset,
  type ThemeTokenExportFormat,
  type ThemeTokenExportInput,
} from './theme-token-core.js';

export {
  DEFAULT_SEMANTIC_COLORS,
  exportThemeTokens,
  FONT_FAMILY_MAP,
  normalizeComponentTokenVar,
  parseImportedThemeTokens,
  type ComponentTokenOverrides,
  type DensityPreset,
  type FontFamilyPreset,
  type ThemeTokenExportFormat,
  type ThemeTokenExportInput,
};

/**
 * 导出完整 W3C Design Tokens Format (DTCG `.tokens.json`)，包含基础色板/圆角/字体与全部 47 个组件组的 184 项设计令牌。
 * 可直接对接 Figma Variables、Tokens Studio 与 Style Dictionary。
 */
export function exportFullComponentTokensDTCG(input: ThemeTokenExportInput): string {
  const base = JSON.parse(exportThemeTokens(input, 'dtcg')) as Record<string, unknown>;
  const componentRegistryGroup: Record<string, Record<string, Record<string, unknown>>> = {};
  for (const spec of COMPONENT_TOKEN_REGISTRY) {
    const group = componentRegistryGroup[spec.component] ?? {};
    const overrideVal = input.componentRegistryOverrides?.[spec.component]?.[spec.token];
    group[spec.token] = {
      $type: /bg|color|border/i.test(spec.token) ? 'color' : /radius|height|width|padding|gap|size/i.test(spec.token) ? 'dimension' : 'string',
      $value: overrideVal ?? spec.fallback,
      $description: spec.description,
      $extensions: {
        'svadmin.cssVar': spec.cssVar,
        'svadmin.descriptionZh': spec.descriptionZh,
      },
    };
    componentRegistryGroup[spec.component] = group;
  }
  return JSON.stringify(
    {
      ...base,
      layout: {
        surfaceStyle: { $type: 'string', $value: input.surfaceStyle ?? 'flat' },
        navigation: { $type: 'string', $value: input.navigation ?? 'side' },
      },
      componentRegistry: componentRegistryGroup,
    },
    null,
    2,
  );
}
