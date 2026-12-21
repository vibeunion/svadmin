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

export interface ImportedDtcgTokensResult {
  readonly themeInput: ThemeTokenExportInput;
  readonly cssVariables: Readonly<Record<string, string>>;
  readonly unresolvedAliases: readonly string[];
}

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

interface FlatDtcgNode {
  readonly dotPath: string;
  readonly rawValue: string | number;
  readonly cssVar?: string;
}

function collectDtcgNodes(
  node: unknown,
  prefix: readonly string[],
  out: Map<string, FlatDtcgNode>,
): void {
  if (!node || typeof node !== 'object' || Array.isArray(node)) return;
  const rec = node as Record<string, unknown>;
  if ('$value' in rec && (typeof rec['$value'] === 'string' || typeof rec['$value'] === 'number')) {
    const dotPath = prefix.join('.');
    const ext = rec['$extensions'];
    const cssVar =
      ext && typeof ext === 'object' && typeof (ext as Record<string, unknown>)['svadmin.cssVar'] === 'string'
        ? ((ext as Record<string, unknown>)['svadmin.cssVar'] as string)
        : undefined;
    out.set(dotPath, {
      dotPath,
      rawValue: rec['$value'],
      ...(cssVar ? { cssVar } : {}),
    });
    return;
  }
  for (const [key, val] of Object.entries(rec)) {
    if (key.startsWith('$') || key === '__proto__' || key === 'constructor' || key === 'prototype') continue;
    collectDtcgNodes(val, [...prefix, key], out);
  }
}

function resolveDtcgValue(
  dotPath: string,
  nodes: ReadonlyMap<string, FlatDtcgNode>,
  unresolved: Set<string>,
  visiting = new Set<string>(),
): string {
  const entry = nodes.get(dotPath);
  if (!entry) {
    unresolved.add(dotPath);
    return '';
  }
  const str = String(entry.rawValue).trim();
  const aliasMatch = /^\{([A-Za-z0-9_.-]+)\}$/u.exec(str);
  if (!aliasMatch?.[1]) return str;
  const target = aliasMatch[1];
  if (visiting.has(target)) {
    unresolved.add(target);
    return str;
  }
  visiting.add(dotPath);
  return resolveDtcgValue(target, nodes, unresolved, visiting);
}

/**
 * Bidirectional W3C DTCG (`.tokens.json`) importer: parses Figma Variables / Tokens Studio /
 * `exportFullComponentTokensDTCG` payloads, resolves `{group.token}` alias references with
 * cycle protection, and reconstructs `ThemeTokenExportInput` + CSS custom properties.
 */
export function importFullComponentTokensDTCG(jsonText: string): ImportedDtcgTokensResult {
  const parsed = JSON.parse(jsonText) as unknown;
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
    throw new Error('DTCG token document must be a JSON object');
  }

  const baseParsed = parseImportedThemeTokens(jsonText);
  const basePatch: Partial<ThemeTokenExportInput> = baseParsed.ok ? baseParsed.patch : {};
  const nodes = new Map<string, FlatDtcgNode>();
  collectDtcgNodes(parsed, [], nodes);

  const unresolved = new Set<string>();
  const resolvedByPath = new Map<string, string>();
  const cssVariables: Record<string, string> = {};

  for (const [dotPath, entry] of nodes.entries()) {
    const val = resolveDtcgValue(dotPath, nodes, unresolved);
    if (!val) continue;
    resolvedByPath.set(dotPath, val);
    if (entry.cssVar) {
      cssVariables[entry.cssVar] = val;
    }
  }

  const componentOverrides: Record<string, Record<string, string>> = {};
  for (const [dotPath, val] of resolvedByPath.entries()) {
    if (!dotPath.startsWith('componentRegistry.')) continue;
    const parts = dotPath.split('.');
    const comp = parts[1];
    const tok = parts.slice(2).join('.');
    if (!comp || !tok) continue;
    const group = componentOverrides[comp] ?? {};
    group[tok] = val;
    componentOverrides[comp] = group;
    const varName = normalizeComponentTokenVar(comp, tok);
    if (!(varName in cssVariables)) {
      cssVariables[varName] = val;
    }
  }

  const pickColor = (...candidates: string[]): string | undefined => {
    for (const c of candidates) {
      const hit = resolvedByPath.get(c);
      if (hit && /^#[0-9a-fA-F]{6}$/u.test(hit)) return hit;
    }
    return undefined;
  };

  const parsePx = (raw: string | undefined, fallback: number): number => {
    if (!raw) return fallback;
    const n = Number.parseFloat(raw.replace(/px$/iu, ''));
    return Number.isFinite(n) ? n : fallback;
  };

  const primary = basePatch.customBrandColor ?? pickColor('color.primary', 'color.brand.primary', 'brand.primary');
  const success = basePatch.semanticSuccessColor ?? pickColor('color.success', 'semantic.success');
  const warning = basePatch.semanticWarningColor ?? pickColor('color.warning', 'semantic.warning');
  const destructive = basePatch.semanticDestructiveColor ?? pickColor('color.destructive', 'color.error', 'semantic.destructive');
  const info = basePatch.semanticInfoColor ?? pickColor('color.info', 'semantic.info');

  const borderRadiusPx = parsePx(
    resolvedByPath.get('radius.base') ?? resolvedByPath.get('dimension.radius'),
    basePatch.borderRadiusPx ?? 8,
  );
  const fontSizePx = parsePx(
    resolvedByPath.get('typography.baseSize') ??
      resolvedByPath.get('typography.fontSizeBase') ??
      resolvedByPath.get('font.size.base'),
    basePatch.fontSizePx ?? 14,
  );
  const surfaceStyle = resolvedByPath.get('layout.surfaceStyle');
  const navigation = resolvedByPath.get('layout.navigation');

  if (primary) cssVariables['--primary'] = primary;
  if (success) cssVariables['--success'] = success;
  if (warning) cssVariables['--warning'] = warning;
  if (destructive) cssVariables['--destructive'] = destructive;
  if (info) cssVariables['--info'] = info;
  cssVariables['--radius'] = `${borderRadiusPx}px`;
  cssVariables['--svadmin-font-size-base'] = `${fontSizePx}px`;

  const themeInput: ThemeTokenExportInput = {
    ...basePatch,
    borderRadiusPx,
    fontSizePx,
    ...(primary ? { customBrandColor: primary } : {}),
    ...(success ? { semanticSuccessColor: success } : {}),
    ...(warning ? { semanticWarningColor: warning } : {}),
    ...(destructive ? { semanticDestructiveColor: destructive } : {}),
    ...(info ? { semanticInfoColor: info } : {}),
    ...(surfaceStyle === 'flat' || surfaceStyle === 'carded' ? { surfaceStyle } : {}),
    ...(navigation === 'side' || navigation === 'top' || navigation === 'mix' || navigation === 'split'
      ? { navigation }
      : {}),
    ...(Object.keys(componentOverrides).length > 0 ? { componentRegistryOverrides: componentOverrides } : {}),
  };

  return {
    themeInput,
    cssVariables,
    unresolvedAliases: [...unresolved],
  };
}
