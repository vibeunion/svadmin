import vm from 'node:vm';
import { COLOR_THEME_STORAGE_KEY, THEME_STORAGE_KEY, resetTheme, setColorTheme, setTheme } from '@svadmin/core';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import {
  UI_PREFERENCES_STORAGE_KEY,
  resetUiPreferences,
  updateUiPreferences,
} from './ui-preferences.svelte.js';
import {
  ZERO_FOUC_DEFAULT_COLOR_KEY,
  ZERO_FOUC_DEFAULT_STORAGE_KEY,
  ZERO_FOUC_DEFAULT_THEME_KEY,
  ZERO_FOUC_LEGACY_STORAGE_KEY,
  buildZeroFoucThemeScript,
  type ZeroFoucThemeScriptOptions,
} from './zero-fouc-theme.js';

function runHydrationScript(options?: ZeroFoucThemeScriptOptions): void {
  const script = buildZeroFoucThemeScript(options);
  vm.runInNewContext(script, {
    window,
    document,
  });
}

describe('zero-fouc-theme storage alignment', () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.cookie = 'svadmin_color_scheme=; Max-Age=0; Path=/';
    document.cookie = 'svadmin_theme_mode=; Max-Age=0; Path=/';
    document.cookie = 'svadmin_theme=; Max-Age=0; Path=/';
    document.documentElement.className = '';
    document.documentElement.removeAttribute('style');
    for (const attr of [...document.documentElement.attributes]) {
      if (attr.name.startsWith('data-')) {
        document.documentElement.removeAttribute(attr.name);
      }
    }
  });

  afterEach(() => {
    resetUiPreferences();
    resetTheme();
    window.localStorage.clear();
  });

  it('aligns storage key constants with @svadmin/core and @svadmin/ui runtime persistence', () => {
    expect(ZERO_FOUC_DEFAULT_STORAGE_KEY).toBe(UI_PREFERENCES_STORAGE_KEY);
    expect(ZERO_FOUC_DEFAULT_THEME_KEY).toBe(THEME_STORAGE_KEY);
    expect(ZERO_FOUC_DEFAULT_COLOR_KEY).toBe(COLOR_THEME_STORAGE_KEY);
  });

  it('hydrates theme mode, color preset, clean-flat layout, and UI preferences written by runtime APIs', () => {
    setTheme('dark');
    setColorTheme('green');
    updateUiPreferences({
      densityPreset: 'compact',
      borderRadiusPx: 6,
      customBrandColor: '#00B42A',
      navigation: 'mix',
      navigationTheme: 'dark-sider',
      surfaceStyle: 'carded',
      highContrast: true,
    });

    // Clear DOM artifacts to simulate a fresh SSR document prior to client hydration.
    const root = document.documentElement;
    root.className = '';
    root.removeAttribute('style');
    for (const attr of [...root.attributes]) {
      if (attr.name.startsWith('data-')) root.removeAttribute(attr.name);
    }

    runHydrationScript({ defaultColorScheme: 'light' });

    expect(root.classList.contains('layout-clean-flat')).toBe(true);
    expect(root.classList.contains('dark')).toBe(true);
    expect(root.classList.contains('svadmin-theme-dark')).toBe(true);
    expect(root.getAttribute('data-color-scheme')).toBe('dark');
    expect(root.getAttribute('data-theme-mode')).toBe('dark');
    expect(root.getAttribute('data-theme')).toBe('green');
    expect(root.getAttribute('data-svadmin-density')).toBe('compact');
    expect(root.dataset['svadminNavigation']).toBe('mix');
    expect(root.dataset['svadminNavigationTheme']).toBe('dark-sider');
    expect(root.dataset['svadminSurfaceStyle']).toBe('carded');
    expect(root.dataset['contrast']).toBe('high');
    expect(root.style.getPropertyValue('--svadmin-brand-seed')).toBe('#00B42A');
    expect(root.style.getPropertyValue('--radius')).toBe('6px');
  });

  it('supports classic layout opt-out and falls back to legacy colon-delimited preferences payloads', () => {
    window.localStorage.setItem(
      ZERO_FOUC_LEGACY_STORAGE_KEY,
      JSON.stringify({
        colorScheme: 'dark',
        colorPreset: 'violet',
        densityPreset: 'comfortable',
        borderRadiusPx: 8,
      }),
    );

    runHydrationScript({ defaultLayoutPreset: 'classic', defaultColorScheme: 'light' });

    const root = document.documentElement;
    expect(root.classList.contains('layout-clean-flat')).toBe(false);
    expect(root.classList.contains('dark')).toBe(true);
    expect(root.getAttribute('data-theme')).toBe('violet');
    expect(root.getAttribute('data-svadmin-density')).toBe('comfortable');
    expect(root.style.getPropertyValue('--radius')).toBe('8px');
  });
});
