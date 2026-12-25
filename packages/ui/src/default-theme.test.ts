import { describe, expect, it } from 'vitest';
import { DEFAULT_ADMIN_LAYOUT_PRESET, resolveAdminThemeConfig } from './default-theme.js';

describe('AdminApp default theme', () => {
  it('defaults the UI layout to clean-flat without forcing a color selection', () => {
    expect(DEFAULT_ADMIN_LAYOUT_PRESET).toBe('clean-flat');
    expect(resolveAdminThemeConfig()).toEqual({ layoutPreset: 'clean-flat' });
    expect(resolveAdminThemeConfig({ colorPreset: 'green' })).toEqual({
      layoutPreset: 'clean-flat', colorPreset: 'green',
    });
  });

  it('preserves explicit classic opt-outs, legacy default aliases, and consumer overrides without mutation', () => {
    const classicConfig = { layoutPreset: 'classic', cssOverrides: { '--radius': '6px' } } as const;
    expect(resolveAdminThemeConfig(classicConfig)).toEqual(classicConfig);
    expect(resolveAdminThemeConfig(classicConfig)).not.toBe(classicConfig);

    const legacyConfig = { layoutPreset: 'default', cssOverrides: { '--radius': '4px' } } as const;
    expect(resolveAdminThemeConfig(legacyConfig)).toEqual(legacyConfig);
    expect(resolveAdminThemeConfig(legacyConfig)).not.toBe(legacyConfig);
  });
});
