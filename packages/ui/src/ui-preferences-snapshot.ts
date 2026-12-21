import { getColorTheme, getTheme, setColorTheme, setTheme } from '@svadmin/core';
import {
  exportFullComponentTokensDTCG,
  exportThemeTokens,
  importFullComponentTokensDTCG,
  parseImportedThemeTokens,
  type ThemeTokenExportFormat,
  type ThemeTokenExportInput,
} from './theme-token-export.js';
import {
  DEFAULT_UI_PREFERENCES,
  getUiPreferences,
  updateUiPreferences,
  type UiPreferences,
} from './ui-preferences.svelte.js';

/** 导出当前主题与布局偏好 JSON / CSS / Tailwind / 完整 184 项 W3C DTCG 快照。 */
export function exportUiPreferencesSnapshot(
  format: ThemeTokenExportFormat = 'json',
  extraComponentOverrides?: ThemeTokenExportInput['componentRegistryOverrides'],
): string {
  const input: ThemeTokenExportInput = {
    theme: getTheme(),
    colorTheme: getColorTheme(),
    ...getUiPreferences(),
    ...(extraComponentOverrides ? { componentRegistryOverrides: extraComponentOverrides } : {}),
  };
  if (format === 'dtcg') {
    return exportFullComponentTokensDTCG(input);
  }
  return exportThemeTokens(input, format);
}

function isLikelyDtcgPayload(rawObj: Record<string, unknown>): boolean {
  if ('componentRegistry' in rawObj && typeof rawObj['componentRegistry'] === 'object') return true;
  for (const val of Object.values(rawObj)) {
    if (!val || typeof val !== 'object' || Array.isArray(val)) continue;
    const rec = val as Record<string, unknown>;
    if ('$value' in rec || '$type' in rec) return true;
    for (const sub of Object.values(rec)) {
      if (sub && typeof sub === 'object' && !Array.isArray(sub) && '$value' in (sub as Record<string, unknown>)) {
        return true;
      }
    }
  }
  return false;
}

/** 导入 Preferences JSON 或完整 184 项 W3C DTCG `.tokens.json` 主题快照并持久化到 uiPreferences。 */
export function importUiPreferencesSnapshot(
  raw: string,
):
  | { ok: true; appliedKeys: string[]; cssVariables?: Readonly<Record<string, string>> }
  | { ok: false; error: string } {
  const trimmed = raw.trim();
  if (!trimmed) return { ok: false, error: 'Empty theme configuration payload' };

  let rawObj: Record<string, unknown> | null = null;
  try {
    const candidate = JSON.parse(trimmed) as unknown;
    if (candidate && typeof candidate === 'object' && !Array.isArray(candidate)) {
      rawObj = candidate as Record<string, unknown>;
    }
  } catch {
    return { ok: false, error: 'Invalid JSON syntax' };
  }
  if (!rawObj) return { ok: false, error: 'Theme payload must be a JSON object' };

  let patchSource: Partial<ThemeTokenExportInput> | undefined;
  let resolvedCssVars: Readonly<Record<string, string>> | undefined;

  if (isLikelyDtcgPayload(rawObj)) {
    try {
      const dtcgResult = importFullComponentTokensDTCG(trimmed);
      patchSource = dtcgResult.themeInput;
      resolvedCssVars = dtcgResult.cssVariables;
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'Invalid DTCG document' };
    }
  } else {
    const parsed = parseImportedThemeTokens(trimmed);
    if (!parsed.ok) return parsed;
    patchSource = parsed.patch;
  }

  const { theme, colorTheme, componentRegistryOverrides: _compReg, ...rest } = patchSource;
  const appliedKeys: string[] = [];
  if (theme === 'light' || theme === 'dark' || theme === 'system') {
    try {
      setTheme(theme);
    } catch {
      /* ignore outside browser */
    }
    appliedKeys.push('theme');
  }

  const preferencePatch: Partial<UiPreferences> = {};
  for (const [key, val] of Object.entries(rest)) {
    if (key in DEFAULT_UI_PREFERENCES && val !== undefined) {
      (preferencePatch as Record<string, unknown>)[key] = val;
      appliedKeys.push(key);
    }
  }
  if (Object.keys(preferencePatch).length > 0) {
    updateUiPreferences(preferencePatch);
  }

  if (resolvedCssVars && typeof document !== 'undefined' && document.documentElement) {
    for (const [cssVar, cssVal] of Object.entries(resolvedCssVars)) {
      if (cssVar.startsWith('--svadmin-') || cssVar === '--primary' || cssVar === '--radius') {
        document.documentElement.style.setProperty(cssVar, cssVal);
      }
    }
    if (Object.keys(resolvedCssVars).length > 0 && !appliedKeys.includes('componentTokens')) {
      appliedKeys.push('componentTokens');
    }
  }

  if (typeof colorTheme === 'string' && colorTheme) {
    try {
      setColorTheme(colorTheme as Parameters<typeof setColorTheme>[0]);
      appliedKeys.push('colorTheme');
    } catch {
      // Ignore unknown named preset while keeping customBrandColor active.
    }
  } else if (preferencePatch.customBrandColor) {
    try {
      setColorTheme('custom');
    } catch {
      /* ignore */
    }
  }

  return {
    ok: true,
    appliedKeys,
    ...(resolvedCssVars ? { cssVariables: resolvedCssVars } : {}),
  };
}
