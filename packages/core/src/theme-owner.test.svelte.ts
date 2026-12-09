import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  configureTheme,
  getColorTheme,
  getResolvedTheme,
  getTheme,
  getThemeConfig,
  registerThemeOwner,
  resetTheme,
  setColorTheme,
  setTheme,
  unregisterThemeOwner,
  updateThemeOwner,
  type ColorPreset,
} from './theme.svelte';

const firstPreset: ColorPreset = {
  name: 'owner-first',
  label: 'Owner first',
  color: '#111111',
  light: { '--owner-preset': 'first-light' },
  dark: { '--owner-preset': 'first-dark' },
};

const secondPreset: ColorPreset = {
  name: 'owner-second',
  label: 'Owner second',
  color: '#222222',
  light: { '--owner-preset': 'second-light', '--second-preset-only': 'yes' },
  dark: { '--owner-preset': 'second-dark', '--second-preset-only': 'yes' },
};

function createMemoryStorage(): Storage {
  const values: Record<string, string> = {};

  return {
    get length() {
      return Object.keys(values).length;
    },
    clear() {
      for (const key of Object.keys(values)) Reflect.deleteProperty(values, key);
    },
    getItem(key) {
      return Object.hasOwn(values, key) ? values[key] ?? null : null;
    },
    key(index) {
      return Object.keys(values)[index] ?? null;
    },
    removeItem(key) {
      Reflect.deleteProperty(values, key);
    },
    setItem(key, value) {
      values[key] = String(value);
    },
  };
}

function resetBrowserThemeState(): void {
  const storage = createMemoryStorage();
  Object.defineProperty(window, 'localStorage', { configurable: true, value: storage });
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: storage });
  window.localStorage.clear();
  const root = document.documentElement;
  root.className = '';
  root.removeAttribute('style');
  root.removeAttribute('data-theme');
  root.removeAttribute('data-theme-mode');
  resetTheme();
}

beforeEach(resetBrowserThemeState);

describe('theme owners', () => {
  it('uses UI fallbacks without taking over explicit owners or changing headless defaults', () => {
    expect(getThemeConfig()).toEqual({});
    const fallback = registerThemeOwner({ fallbackThemeConfig: { layoutPreset: 'clean-flat' } });
    expect(getThemeConfig()).toEqual({ layoutPreset: 'clean-flat' });
    const explicit = registerThemeOwner({ themeConfig: { layoutPreset: 'default', colorPreset: 'green' } });
    const secondFallback = registerThemeOwner({ fallbackThemeConfig: { layoutPreset: 'clean-flat' } });
    expect(getThemeConfig()).toEqual({ layoutPreset: 'default', colorPreset: 'green' });
    unregisterThemeOwner(explicit);
    expect(getThemeConfig()).toEqual({ layoutPreset: 'clean-flat' });
    unregisterThemeOwner(secondFallback);
    unregisterThemeOwner(fallback);
    expect(getThemeConfig()).toEqual({});
  });

  it('uses the last explicit owner and supports non-LIFO cleanup', () => {
    const first = registerThemeOwner({
      defaultTheme: 'dark',
      themeConfig: {
        layoutPreset: 'clean-flat',
        colorPreset: firstPreset,
        cssOverrides: { '--owner': 'first' },
      },
    });
    const second = registerThemeOwner({
      defaultTheme: 'light',
      themeConfig: {
        strategy: 'dark-first',
        disableColorScheme: true,
        colorPreset: secondPreset,
        cssOverrides: { '--owner': 'second' },
      },
    });

    expect(first).toBeDefined();
    expect(second).toBeDefined();
    expect(getTheme()).toBe('light');
    expect(document.documentElement.style.getPropertyValue('--owner')).toBe('second');
    expect(document.documentElement.style.getPropertyValue('--owner-preset')).toBe('second-light');
    expect(document.documentElement.getAttribute('data-theme-mode')).toBe('light');
    expect(document.documentElement.classList.contains('layout-clean-flat')).toBe(false);
    expect(document.documentElement.style.colorScheme).toBe('');

    unregisterThemeOwner(first);

    expect(document.documentElement.style.getPropertyValue('--owner')).toBe('second');
    expect(document.documentElement.style.getPropertyValue('--second-preset-only')).toBe('yes');

    unregisterThemeOwner(second);

    expect(document.documentElement.style.getPropertyValue('--owner')).toBe('');
    expect(document.documentElement.style.getPropertyValue('--owner-preset')).toBe('');
    expect(document.documentElement.style.getPropertyValue('--second-preset-only')).toBe('');
    expect(getThemeConfig()).toEqual({});
  });

  it('restores the previous owner when the top owner unmounts', () => {
    const first = registerThemeOwner({
      defaultTheme: 'dark',
      themeConfig: {
        layoutPreset: 'clean-flat',
        colorPreset: firstPreset,
        cssOverrides: { '--owner': 'first' },
      },
    });
    const second = registerThemeOwner({
      defaultTheme: 'light',
      themeConfig: {
        colorPreset: secondPreset,
        cssOverrides: { '--owner': 'second', '--second-only': 'yes' },
      },
    });

    unregisterThemeOwner(second);

    expect(getTheme()).toBe('dark');
    expect(document.documentElement.style.getPropertyValue('--owner')).toBe('first');
    expect(document.documentElement.style.getPropertyValue('--owner-preset')).toBe('first-dark');
    expect(document.documentElement.style.getPropertyValue('--second-only')).toBe('');
    expect(document.documentElement.style.getPropertyValue('--second-preset-only')).toBe('');
    expect(document.documentElement.classList.contains('layout-clean-flat')).toBe(true);

    unregisterThemeOwner(first);
  });

  it('fully replaces configuration and removes artifacts from the previous config', () => {
    configureTheme({
      strategy: 'dark-first',
      layoutPreset: 'clean-flat',
      disableColorScheme: true,
      colorPreset: firstPreset,
      cssOverrides: { '--old-override': 'old' },
    });

    configureTheme({
      strategy: 'standard',
      cssOverrides: { '--new-override': 'new' },
    });

    expect(getThemeConfig()).toEqual({
      strategy: 'standard',
      cssOverrides: { '--new-override': 'new' },
    });
    expect(document.documentElement.style.getPropertyValue('--old-override')).toBe('');
    expect(document.documentElement.style.getPropertyValue('--owner-preset')).toBe('');
    expect(document.documentElement.style.getPropertyValue('--new-override')).toBe('new');
    expect(document.documentElement.classList.contains('layout-clean-flat')).toBe(false);
    expect(document.documentElement.style.colorScheme).toBe(getResolvedTheme());
  });

  it('exposes the resolved mode for dark-first stylesheet fallbacks', () => {
    configureTheme({ strategy: 'dark-first', colorPreset: firstPreset });

    setTheme('dark');

    expect(document.documentElement.classList.contains('dark')).toBe(false);
    expect(document.documentElement.classList.contains('svadmin-theme-dark')).toBe(true);
    expect(document.documentElement.getAttribute('data-theme-mode')).toBe('dark');

    setTheme('light');

    expect(document.documentElement.classList.contains('light')).toBe(true);
    expect(document.documentElement.classList.contains('svadmin-theme-light')).toBe(true);
    expect(document.documentElement.getAttribute('data-theme-mode')).toBe('light');
  });

  it('does not let an owner with omitted values override active configuration', () => {
    configureTheme({ cssOverrides: { '--legacy-owner': 'legacy' } });
    const token = registerThemeOwner({});

    expect(token).toBeDefined();
    expect(getThemeConfig()).toEqual({ cssOverrides: { '--legacy-owner': 'legacy' } });
    expect(document.documentElement.style.getPropertyValue('--legacy-owner')).toBe('legacy');

    updateThemeOwner(token, {
      themeConfig: { cssOverrides: { '--dynamic-owner': 'active' } },
    });
    expect(document.documentElement.style.getPropertyValue('--legacy-owner')).toBe('');
    expect(document.documentElement.style.getPropertyValue('--dynamic-owner')).toBe('active');

    updateThemeOwner(token, {});
    expect(document.documentElement.style.getPropertyValue('--dynamic-owner')).toBe('');
    expect(document.documentElement.style.getPropertyValue('--legacy-owner')).toBe('legacy');

    unregisterThemeOwner(token);
  });

  it('does not register or mutate owner state during SSR', () => {
    configureTheme({ cssOverrides: { '--legacy-owner': 'legacy' } });
    const browserWindow = globalThis.window;
    const browserDocument = globalThis.document;

    try {
      vi.stubGlobal('window', undefined);
      vi.stubGlobal('document', undefined);

      const token = registerThemeOwner({
        defaultTheme: 'dark',
        themeConfig: { cssOverrides: { '--ssr-owner': 'invalid' } },
      });

      expect(token).toBeUndefined();
      expect(getThemeConfig()).toEqual({ cssOverrides: { '--legacy-owner': 'legacy' } });
    } finally {
      vi.stubGlobal('window', browserWindow);
      vi.stubGlobal('document', browserDocument);
    }

    expect(document.documentElement.style.getPropertyValue('--legacy-owner')).toBe('legacy');
    expect(document.documentElement.style.getPropertyValue('--ssr-owner')).toBe('');
  });

  it('uses defaultTheme only when no persisted choice exists', () => {
    window.localStorage.setItem('svadmin-theme', 'dark');
    resetTheme();
    const persistedOwner = registerThemeOwner({ defaultTheme: 'light' });

    expect(getTheme()).toBe('dark');
    unregisterThemeOwner(persistedOwner);

    window.localStorage.clear();
    resetTheme();
    const defaultOwner = registerThemeOwner({ defaultTheme: 'light' });

    expect(getTheme()).toBe('light');
    expect(window.localStorage.getItem('svadmin-theme')).toBeNull();
    unregisterThemeOwner(defaultOwner);
  });

  it('uses the built-in color as the default while preserving persisted presets', () => {
    expect(getColorTheme()).toBe('default');
    expect(document.documentElement.getAttribute('data-theme')).toBe('default');

    window.localStorage.setItem('svadmin-color-theme', 'blue');
    resetTheme();

    expect(getColorTheme()).toBe('blue');
    expect(document.documentElement.getAttribute('data-theme')).toBe('blue');
  });

  it.each([false, true])('applies presets and override ramps when OKLCH support is %s', (supportsOklch) => {
    vi.stubGlobal('CSS', { supports: () => supportsOklch });
    try {
      const value = 'oklch(0.5 0 0)';
      const expected = supportsOklch ? value : '#636363';
      const style = document.documentElement.style;
      const colorFormat = supportsOklch ? /^oklch\(/ : /^#[0-9A-F]{6}$/;
      setTheme('light');
      setColorTheme('blue');
      expect(style.getPropertyValue('--primary')).toMatch(colorFormat);
      expect(style.getPropertyValue('--primary-5')).toMatch(colorFormat);
      const lightPrimary = style.getPropertyValue('--primary');
      setTheme('dark');
      expect(style.getPropertyValue('--primary')).toMatch(colorFormat);
      expect(style.getPropertyValue('--primary')).not.toBe(lightPrimary);
      configureTheme({ cssOverrides: { '--success': value, '--custom': 'var(--success)' } });
      expect(style.getPropertyValue('--success')).toBe(expected);
      expect(style.getPropertyValue('--success-5')).toMatch(colorFormat);
      expect(style.getPropertyValue('--custom')).toBe('var(--success)');
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('normalizes unknown or retired color ids to the default preset', () => {
    setColorTheme('retired-preset' as never);

    expect(getColorTheme()).toBe('default');
    expect(document.documentElement.getAttribute('data-theme')).toBe('default');
  });

  it('avoids duplicate persistence writes for unchanged selections', () => {
    const setItem = vi.spyOn(window.localStorage, 'setItem');

    setTheme('dark');
    setTheme('dark');
    setColorTheme('green');
    setColorTheme('green');

    expect(setItem.mock.calls.filter(([key]) => key === 'svadmin-theme')).toHaveLength(1);
    expect(setItem.mock.calls.filter(([key]) => key === 'svadmin-color-theme')).toHaveLength(1);
  });

  it('writes SSR-readable cookies for theme, color scheme, and resolved theme mode', () => {
    const writtenCookies: string[] = [];
    const cookieDescriptor = Object.getOwnPropertyDescriptor(document, 'cookie');
    Object.defineProperty(document, 'cookie', {
      configurable: true,
      get: () => writtenCookies.join('; '),
      set: (value: string) => {
        writtenCookies.push(value);
      },
    });
    try {
      setTheme('dark');
      setColorTheme('indigo');
      expect(writtenCookies.some((c) => c.startsWith('svadmin_color_scheme=dark; SameSite=Lax; Path=/'))).toBe(true);
      expect(writtenCookies.some((c) => c.startsWith('svadmin_theme_mode=dark; SameSite=Lax; Path=/'))).toBe(true);
      expect(writtenCookies.some((c) => c.startsWith('svadmin_theme=indigo; SameSite=Lax; Path=/'))).toBe(true);

      setTheme('system');
      expect(writtenCookies.some((c) => c.startsWith('svadmin_color_scheme=system; SameSite=Lax; Path=/'))).toBe(true);
      expect(writtenCookies.some((c) => c.startsWith('svadmin_theme_mode=light; SameSite=Lax; Path=/'))).toBe(true);
    } finally {
      if (cookieDescriptor) {
        Object.defineProperty(document, 'cookie', cookieDescriptor);
      } else {
        Reflect.deleteProperty(document, 'cookie');
      }
    }
  });
});
