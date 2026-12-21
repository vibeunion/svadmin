/**
 * Bidirectional Figma Variables (Light / Dark Dual-Mode JSON) <-> 184-token W3C DTCG Bridge.
 *
 * Bridges design-tool variable collections (Figma Variables REST / Plugin JSON with `Light` & `Dark` modes,
 * `COLOR` `{ r, g, b, a }` floats, `FLOAT` dimensions, `STRING` tokens, and `VARIABLE_ALIAS` references)
 * with SVAdmin's 3-tier OKLCH derivation engine and 184-token W3C DTCG `.tokens.json` contract.
 */

import { COMPONENT_TOKEN_REGISTRY } from './component-tokens.js';
import {
  DEFAULT_SEMANTIC_COLORS,
  exportFullComponentTokensDTCG,
  importFullComponentTokensDTCG,
  normalizeComponentTokenVar,
  type ImportedDtcgTokensResult,
  type ThemeTokenExportInput,
} from './theme-token-export.js';
import { deriveThemeTokens, type ThemeSeedInput } from './theme-token-algorithm.js';

export type FigmaVariableResolvedType = 'COLOR' | 'FLOAT' | 'STRING';

export interface FigmaRgbaValue {
  readonly r: number;
  readonly g: number;
  readonly b: number;
  readonly a: number;
}

export interface FigmaVariableAliasValue {
  readonly type: 'VARIABLE_ALIAS';
  readonly id: string;
}

export type FigmaModeValue = FigmaRgbaValue | FigmaVariableAliasValue | number | string;

export interface FigmaVariableModeSpec {
  readonly modeId: string;
  readonly name: string;
}

export interface FigmaVariableEntry {
  readonly id: string;
  readonly name: string;
  readonly resolvedType: FigmaVariableResolvedType;
  readonly description?: string;
  readonly valuesByMode: Readonly<Record<string, FigmaModeValue>>;
  readonly codeSyntax?: {
    readonly WEB?: string;
  };
}

export interface FigmaVariableCollection {
  readonly id: string;
  readonly name: string;
  readonly defaultModeId: string;
  readonly modes: readonly FigmaVariableModeSpec[];
  readonly variables: readonly FigmaVariableEntry[];
}

export interface FigmaVariablesDocument {
  readonly schemaVersion: 'svadmin/figma-variables-v1';
  readonly collections: readonly FigmaVariableCollection[];
}

export interface ExportFigmaVariablesOptions {
  readonly collectionName?: string;
  readonly darkComponentOverrides?: ThemeTokenExportInput['componentRegistryOverrides'];
}

export interface ImportedFigmaVariablesResult {
  readonly light: ImportedDtcgTokensResult;
  readonly darkCssVariables: Readonly<Record<string, string>>;
  readonly dtcgJson: string;
  readonly cssStylesheet: string;
}

const LIGHT_MODE_ID = 'mode-light';
const DARK_MODE_ID = 'mode-dark';

function clampUnit(val: number): number {
  if (!Number.isFinite(val)) return 0;
  return Math.max(0, Math.min(1, Number(val.toFixed(4))));
}

export function hexToFigmaRgba(color: string): FigmaRgbaValue | null {
  const trimmed = color.trim();
  const hex6 = /^#([0-9a-fA-F]{6})([0-9a-fA-F]{2})?$/u.exec(trimmed);
  if (hex6?.[1]) {
    const body = hex6[1];
    const alphaHex = hex6[2];
    const r = Number.parseInt(body.slice(0, 2), 16) / 255;
    const g = Number.parseInt(body.slice(2, 4), 16) / 255;
    const b = Number.parseInt(body.slice(4, 6), 16) / 255;
    const a = alphaHex ? Number.parseInt(alphaHex, 16) / 255 : 1;
    return { r: clampUnit(r), g: clampUnit(g), b: clampUnit(b), a: clampUnit(a) };
  }
  const hex3 = /^#([0-9a-fA-F]{3})$/u.exec(trimmed);
  if (hex3?.[1]) {
    const c0 = hex3[1].charAt(0);
    const c1 = hex3[1].charAt(1);
    const c2 = hex3[1].charAt(2);
    const r = Number.parseInt(`${c0}${c0}`, 16) / 255;
    const g = Number.parseInt(`${c1}${c1}`, 16) / 255;
    const b = Number.parseInt(`${c2}${c2}`, 16) / 255;
    return { r: clampUnit(r), g: clampUnit(g), b: clampUnit(b), a: 1 };
  }
  const rgba = /^rgba?\(\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)\s*,\s*(\d+(?:\.\d+)?)(?:\s*,\s*(\d+(?:\.\d+)?))?\s*\)$/iu.exec(trimmed);
  if (rgba?.[1] && rgba[2] && rgba[3]) {
    const r = Number.parseFloat(rgba[1]) / 255;
    const g = Number.parseFloat(rgba[2]) / 255;
    const b = Number.parseFloat(rgba[3]) / 255;
    const a = rgba[4] !== undefined ? Number.parseFloat(rgba[4]) : 1;
    return { r: clampUnit(r), g: clampUnit(g), b: clampUnit(b), a: clampUnit(a) };
  }
  return null;
}

export function figmaRgbaToCssColor(rgba: FigmaRgbaValue): string {
  const toByte = (u: number): number => Math.round(Math.max(0, Math.min(1, u)) * 255);
  const r = toByte(rgba.r);
  const g = toByte(rgba.g);
  const b = toByte(rgba.b);
  const a = Number.isFinite(rgba.a) ? Math.max(0, Math.min(1, rgba.a)) : 1;
  if (a >= 0.999) {
    return `#${[r, g, b].map((v) => v.toString(16).padStart(2, '0')).join('')}`;
  }
  return `rgba(${r}, ${g}, ${b}, ${Number(a.toFixed(3))})`;
}

function isFigmaRgba(val: unknown): val is FigmaRgbaValue {
  if (!val || typeof val !== 'object' || Array.isArray(val)) return false;
  const rec = val as Record<string, unknown>;
  return (
    typeof rec['r'] === 'number' &&
    typeof rec['g'] === 'number' &&
    typeof rec['b'] === 'number'
  );
}

function isFigmaAlias(val: unknown): val is FigmaVariableAliasValue {
  if (!val || typeof val !== 'object' || Array.isArray(val)) return false;
  const rec = val as Record<string, unknown>;
  return rec['type'] === 'VARIABLE_ALIAS' && typeof rec['id'] === 'string';
}

function encodeModeValue(raw: string, resolvedType: FigmaVariableResolvedType): FigmaModeValue {
  if (resolvedType === 'COLOR') {
    return hexToFigmaRgba(raw) ?? raw;
  }
  if (resolvedType === 'FLOAT') {
    const n = Number.parseFloat(raw.replace(/px$/iu, ''));
    return Number.isFinite(n) ? n : 0;
  }
  return raw;
}

/**
 * Exports a Light + Dark Dual-Mode Figma Variables collection covering semantic colors,
 * base dimensions, and all 184 component-level design tokens.
 */
export function exportFigmaVariablesDualMode(
  input: ThemeTokenExportInput,
  options: ExportFigmaVariablesOptions = {},
): FigmaVariablesDocument {
  const seed: ThemeSeedInput = {
    colorPrimary: input.customBrandColor ?? '#2563eb',
    colorSuccess: input.semanticSuccessColor ?? DEFAULT_SEMANTIC_COLORS.success,
    colorWarning: input.semanticWarningColor ?? DEFAULT_SEMANTIC_COLORS.warning,
    colorDestructive: input.semanticDestructiveColor ?? DEFAULT_SEMANTIC_COLORS.destructive,
    colorInfo: input.semanticInfoColor ?? DEFAULT_SEMANTIC_COLORS.info,
    borderRadiusPx: input.borderRadiusPx ?? 8,
    fontSizePx: input.fontSizePx ?? 14,
  };

  const lightDerived = deriveThemeTokens(seed, { algorithms: ['default'] });
  const darkDerived = deriveThemeTokens(seed, { algorithms: ['dark'] });

  const variables: FigmaVariableEntry[] = [];

  const pushColorVar = (id: string, name: string, cssVar: string, lightHex: string, darkHex: string): void => {
    variables.push({
      id,
      name,
      resolvedType: 'COLOR',
      valuesByMode: {
        [LIGHT_MODE_ID]: encodeModeValue(lightHex, 'COLOR'),
        [DARK_MODE_ID]: encodeModeValue(darkHex, 'COLOR'),
      },
      codeSyntax: { WEB: `var(${cssVar})` },
    });
  };

  pushColorVar('var:color/primary', 'color/primary', '--primary', lightDerived.cssVariables['--primary'] ?? seed.colorPrimary ?? '#2563eb', darkDerived.cssVariables['--primary'] ?? '#3b82f6');
  pushColorVar('var:color/success', 'color/success', '--success', lightDerived.cssVariables['--success'] ?? DEFAULT_SEMANTIC_COLORS.success, darkDerived.cssVariables['--success'] ?? DEFAULT_SEMANTIC_COLORS.success);
  pushColorVar('var:color/warning', 'color/warning', '--warning', lightDerived.cssVariables['--warning'] ?? DEFAULT_SEMANTIC_COLORS.warning, darkDerived.cssVariables['--warning'] ?? DEFAULT_SEMANTIC_COLORS.warning);
  pushColorVar('var:color/destructive', 'color/destructive', '--destructive', lightDerived.cssVariables['--destructive'] ?? DEFAULT_SEMANTIC_COLORS.destructive, darkDerived.cssVariables['--destructive'] ?? DEFAULT_SEMANTIC_COLORS.destructive);
  pushColorVar('var:color/info', 'color/info', '--info', lightDerived.cssVariables['--info'] ?? DEFAULT_SEMANTIC_COLORS.info, darkDerived.cssVariables['--info'] ?? DEFAULT_SEMANTIC_COLORS.info);
  pushColorVar('var:surface/background', 'surface/background', '--background', lightDerived.cssVariables['--background'] ?? '#ffffff', darkDerived.cssVariables['--background'] ?? '#0b0f19');
  pushColorVar('var:surface/foreground', 'surface/foreground', '--foreground', lightDerived.cssVariables['--foreground'] ?? '#0f172a', darkDerived.cssVariables['--foreground'] ?? '#f8fafc');
  pushColorVar('var:surface/card', 'surface/card', '--card', lightDerived.cssVariables['--card'] ?? '#ffffff', darkDerived.cssVariables['--card'] ?? '#111827');
  pushColorVar('var:surface/popover', 'surface/popover', '--popover', lightDerived.cssVariables['--popover'] ?? '#ffffff', darkDerived.cssVariables['--popover'] ?? '#111827');
  pushColorVar('var:surface/border', 'surface/border', '--border', lightDerived.cssVariables['--border'] ?? '#e2e8f0', darkDerived.cssVariables['--border'] ?? '#1e293b');

  const radiusVal = input.borderRadiusPx ?? 8;
  const fontSizeVal = input.fontSizePx ?? 14;
  variables.push(
    {
      id: 'var:radius/base',
      name: 'radius/base',
      resolvedType: 'FLOAT',
      valuesByMode: { [LIGHT_MODE_ID]: radiusVal, [DARK_MODE_ID]: radiusVal },
      codeSyntax: { WEB: 'var(--radius)' },
    },
    {
      id: 'var:typography/baseSize',
      name: 'typography/baseSize',
      resolvedType: 'FLOAT',
      valuesByMode: { [LIGHT_MODE_ID]: fontSizeVal, [DARK_MODE_ID]: fontSizeVal },
      codeSyntax: { WEB: 'var(--svadmin-font-size-base)' },
    },
  );

  for (const spec of COMPONENT_TOKEN_REGISTRY) {
    const lightVal = input.componentRegistryOverrides?.[spec.component]?.[spec.token] ?? spec.fallback;
    const darkVal = options.darkComponentOverrides?.[spec.component]?.[spec.token] ?? lightVal;
    const isNumericPx = /^-?\d+(?:\.\d+)?px$/iu.test(lightVal.trim()) && /^-?\d+(?:\.\d+)?px$/iu.test(darkVal.trim());
    const isHexOrRgb = hexToFigmaRgba(lightVal) !== null && hexToFigmaRgba(darkVal) !== null;
    const resolvedType: FigmaVariableResolvedType = isHexOrRgb
      ? 'COLOR'
      : isNumericPx
        ? 'FLOAT'
        : 'STRING';

    variables.push({
      id: `var:component/${spec.component}/${spec.token}`,
      name: `component/${spec.component}/${spec.token}`,
      resolvedType,
      description: spec.description,
      valuesByMode: {
        [LIGHT_MODE_ID]: encodeModeValue(lightVal, resolvedType),
        [DARK_MODE_ID]: encodeModeValue(darkVal, resolvedType),
      },
      codeSyntax: { WEB: `var(${spec.cssVar})` },
    });
  }

  return {
    schemaVersion: 'svadmin/figma-variables-v1',
    collections: [
      {
        id: 'col-svadmin-tokens',
        name: options.collectionName ?? 'SVAdmin Design Tokens',
        defaultModeId: LIGHT_MODE_ID,
        modes: [
          { modeId: LIGHT_MODE_ID, name: 'Light' },
          { modeId: DARK_MODE_ID, name: 'Dark' },
        ],
        variables,
      },
    ],
  };
}

function resolveFigmaModeScalar(
  entry: FigmaVariableEntry,
  modeId: string,
  fallbackModeId: string,
  byId: ReadonlyMap<string, FigmaVariableEntry>,
  visiting = new Set<string>(),
): string {
  const raw = entry.valuesByMode[modeId] ?? entry.valuesByMode[fallbackModeId];
  if (raw === undefined) return '';
  if (isFigmaAlias(raw)) {
    if (visiting.has(raw.id)) return '';
    const target = byId.get(raw.id);
    if (!target) return '';
    visiting.add(entry.id);
    return resolveFigmaModeScalar(target, modeId, fallbackModeId, byId, visiting);
  }
  if (isFigmaRgba(raw)) {
    return figmaRgbaToCssColor({
      r: raw.r,
      g: raw.g,
      b: raw.b,
      a: typeof raw.a === 'number' ? raw.a : 1,
    });
  }
  if (typeof raw === 'number') {
    return `${raw}px`;
  }
  return String(raw).trim();
}

function extractCssVarName(webSyntax: string | undefined, varName: string): string | undefined {
  if (webSyntax) {
    const m = /^var\(\s*(--[A-Za-z0-9_-]+)\s*\)$/u.exec(webSyntax.trim());
    if (m?.[1]) return m[1];
    if (webSyntax.trim().startsWith('--')) return webSyntax.trim();
  }
  if (varName.startsWith('component/')) {
    const parts = varName.split('/');
    if (parts[1] && parts[2]) {
      return normalizeComponentTokenVar(parts[1], parts.slice(2).join('.'));
    }
  }
  return undefined;
}

export function renderDualModeThemeCss(
  lightVars: Readonly<Record<string, string>>,
  darkVars: Readonly<Record<string, string>>,
): string {
  const formatBlock = (selector: string, vars: Readonly<Record<string, string>>): string => {
    const entries = Object.entries(vars).sort(([a], [b]) => a.localeCompare(b));
    if (entries.length === 0) return '';
    const body = entries.map(([k, v]) => `  ${k}: ${v};`).join('\n');
    return `${selector} {\n${body}\n}`;
  };

  const darkDiff: Record<string, string> = {};
  for (const [k, v] of Object.entries(darkVars)) {
    if (lightVars[k] !== v) {
      darkDiff[k] = v;
    }
  }

  return [formatBlock(':root', lightVars), formatBlock('.dark, [data-theme="dark"]', darkDiff)]
    .filter(Boolean)
    .join('\n\n');
}

/**
 * Imports a Dual-Mode (`Light` / `Dark`) Figma Variables JSON document, resolving variable aliases
 * and reconstructing the 184-token W3C DTCG `.tokens.json` payload plus Light/Dark CSS variables.
 */
export function importFigmaVariablesDualMode(
  payload: string | FigmaVariablesDocument,
): ImportedFigmaVariablesResult {
  const rawDoc: unknown = typeof payload === 'string' ? JSON.parse(payload) : payload;
  if (
    !rawDoc ||
    typeof rawDoc !== 'object' ||
    !Array.isArray((rawDoc as { collections?: unknown }).collections) ||
    (rawDoc as { collections: readonly unknown[] }).collections.length === 0
  ) {
    throw new Error('Invalid Figma Variables document: expected non-empty `collections` array.');
  }
  const collections: readonly FigmaVariableCollection[] = (rawDoc as FigmaVariablesDocument).collections;

  const byId = new Map<string, FigmaVariableEntry>();
  for (const col of collections) {
    for (const v of col.variables ?? []) {
      byId.set(v.id, v);
    }
  }

  const lightByName = new Map<string, string>();
  const lightCssVars: Record<string, string> = {};
  const darkCssVars: Record<string, string> = {};
  const componentOverrides: Record<string, Record<string, string>> = {};

  for (const col of collections) {
    const lightMode =
      col.modes.find((m: FigmaVariableModeSpec) => /light|default/iu.test(m.name))?.modeId ??
      col.defaultModeId ??
      col.modes[0]?.modeId ??
      LIGHT_MODE_ID;
    const darkMode =
      col.modes.find((m: FigmaVariableModeSpec) => /dark/iu.test(m.name))?.modeId ?? lightMode;

    for (const v of col.variables ?? []) {
      const normalizedName = v.name.replace(/\./gu, '/');
      const lightVal = resolveFigmaModeScalar(v, lightMode, lightMode, byId);
      const darkVal = resolveFigmaModeScalar(v, darkMode, lightMode, byId);
      const cssVar = extractCssVarName(v.codeSyntax?.WEB, normalizedName);

      if (lightVal) {
        lightByName.set(normalizedName, lightVal);
        if (cssVar) lightCssVars[cssVar] = lightVal;
        if (normalizedName.startsWith('component/')) {
          const segs = normalizedName.split('/');
          const comp = segs[1];
          const tok = segs.slice(2).join('.');
          if (comp && tok) {
            const group = componentOverrides[comp] ?? {};
            group[tok] = lightVal;
            componentOverrides[comp] = group;
          }
        }
      }
      if (darkVal && cssVar) {
        darkCssVars[cssVar] = darkVal;
      }
    }
  }

  const parsePxNum = (raw: string | undefined, fallback: number): number => {
    if (!raw) return fallback;
    const n = Number.parseFloat(raw.replace(/px$/iu, ''));
    return Number.isFinite(n) ? n : fallback;
  };

  const primary = lightByName.get('color/primary') ?? lightCssVars['--primary'];
  const success = lightByName.get('color/success') ?? lightCssVars['--success'];
  const warning = lightByName.get('color/warning') ?? lightCssVars['--warning'];
  const destructive = lightByName.get('color/destructive') ?? lightCssVars['--destructive'];
  const info = lightByName.get('color/info') ?? lightCssVars['--info'];
  const borderRadiusPx = parsePxNum(lightByName.get('radius/base') ?? lightCssVars['--radius'], 8);
  const fontSizePx = parsePxNum(
    lightByName.get('typography/baseSize') ?? lightCssVars['--svadmin-font-size-base'],
    14,
  );

  const exportInput: ThemeTokenExportInput = {
    borderRadiusPx,
    fontSizePx,
    ...(primary ? { customBrandColor: primary } : {}),
    ...(success ? { semanticSuccessColor: success } : {}),
    ...(warning ? { semanticWarningColor: warning } : {}),
    ...(destructive ? { semanticDestructiveColor: destructive } : {}),
    ...(info ? { semanticInfoColor: info } : {}),
    ...(Object.keys(componentOverrides).length > 0
      ? { componentRegistryOverrides: componentOverrides }
      : {}),
  };

  const dtcgJson = exportFullComponentTokensDTCG(exportInput);
  const importedDtcg = importFullComponentTokensDTCG(dtcgJson);
  const mergedLightVars = { ...importedDtcg.cssVariables, ...lightCssVars };
  const mergedDarkVars = { ...mergedLightVars, ...darkCssVars };

  return {
    light: {
      ...importedDtcg,
      cssVariables: mergedLightVars,
    },
    darkCssVariables: mergedDarkVars,
    dtcgJson,
    cssStylesheet: renderDualModeThemeCss(mergedLightVars, mergedDarkVars),
  };
}
