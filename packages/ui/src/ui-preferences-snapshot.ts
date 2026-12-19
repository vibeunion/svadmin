import { getColorTheme, getTheme, setColorTheme, setTheme } from '@svadmin/core';
import { exportThemeTokens, parseImportedThemeTokens } from './theme-token-core.js';
import type { ThemeTokenExportFormat } from './theme-token-constants.js';
import {
  DEFAULT_UI_PREFERENCES,
  getUiPreferences,
  updateUiPreferences,
  type UiPreferences,
} from './ui-preferences.svelte.js';

/** 导出当前主题与布局偏好 JSON / CSS / Tailwind / DTCG 快照。 */
export function exportUiPreferencesSnapshot(format: ThemeTokenExportFormat = 'json'): string {
  return exportThemeTokens(
    {
      theme: getTheme(),
      colorTheme: getColorTheme(),
      ...getUiPreferences(),
    },
    format,
  );
}

/** 导入 Preferences JSON 或 W3C DTCG JSON 主题快照并持久化到 uiPreferences。 */
export function importUiPreferencesSnapshot(
  raw: string,
): { ok: true; appliedKeys: string[] } | { ok: false; error: string } {
  const parsed = parseImportedThemeTokens(raw);
  if (!parsed.ok) return parsed;
  const { theme, colorTheme, ...rest } = parsed.patch;
  const appliedKeys: string[] = [];
  if (theme === 'light' || theme === 'dark' || theme === 'system') {
    try { setTheme(theme); } catch { /* ignore outside browser */ }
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
  if (typeof colorTheme === 'string' && colorTheme) {
    try {
      setColorTheme(colorTheme as Parameters<typeof setColorTheme>[0]);
      appliedKeys.push('colorTheme');
    } catch {
      // Ignore unknown named preset while keeping customBrandColor active.
    }
  } else if (preferencePatch.customBrandColor) {
    try { setColorTheme('custom'); } catch { /* ignore */ }
  }
  return { ok: true, appliedKeys };
}
