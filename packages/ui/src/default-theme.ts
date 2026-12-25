import type { ThemeConfig, ThemeLayoutPreset } from '@svadmin/core';

/** Canonical AdminApp layout refinement (`clean-flat`). Use `'classic'` to explicitly opt out into framed controls. */
export const DEFAULT_ADMIN_LAYOUT_PRESET: ThemeLayoutPreset = 'clean-flat';

/** Apply UI layout defaults without overriding headless core ownership or persisted color presets. */
export function resolveAdminThemeConfig(config?: ThemeConfig): ThemeConfig {
  return { ...config, layoutPreset: config?.layoutPreset ?? DEFAULT_ADMIN_LAYOUT_PRESET };
}
