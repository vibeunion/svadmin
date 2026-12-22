import { describe, expect, it, vi } from 'vitest';
import {
  DARK_DATA_PALETTE_20,
  LIGHT_DATA_PALETTE_20,
  buildDataPaletteCssVariables,
  observeDataPaletteThemeChanges,
  resolveProgressiveDataPalette,
} from './progressive-data-palette.js';

describe('Horizon-14 Progressive Data Palette (h14-9)', () => {
  it('exposes 20-step light and dark categorical ramps', () => {
    expect(LIGHT_DATA_PALETTE_20).toHaveLength(20);
    expect(DARK_DATA_PALETTE_20).toHaveLength(20);
    expect(LIGHT_DATA_PALETTE_20[0]).toBe('#4080FF');
    expect(LIGHT_DATA_PALETTE_20[19]).toBe('#F7BAEF');
    expect(new Set(DARK_DATA_PALETTE_20).size).toBe(20);
    expect(DARK_DATA_PALETTE_20[0]).not.toBe(LIGHT_DATA_PALETTE_20[0]);
  });

  it('selects odd high-contrast steps for <= 10 series', () => {
    const ten = resolveProgressiveDataPalette(10, { mode: 'light' });
    expect(ten).toEqual([
      LIGHT_DATA_PALETTE_20[0],
      LIGHT_DATA_PALETTE_20[2],
      LIGHT_DATA_PALETTE_20[4],
      LIGHT_DATA_PALETTE_20[6],
      LIGHT_DATA_PALETTE_20[8],
      LIGHT_DATA_PALETTE_20[10],
      LIGHT_DATA_PALETTE_20[12],
      LIGHT_DATA_PALETTE_20[14],
      LIGHT_DATA_PALETTE_20[16],
      LIGHT_DATA_PALETTE_20[18],
    ]);
    expect(resolveProgressiveDataPalette(3, { mode: 'light' })).toEqual([
      LIGHT_DATA_PALETTE_20[0],
      LIGHT_DATA_PALETTE_20[2],
      LIGHT_DATA_PALETTE_20[4],
    ]);
    expect(resolveProgressiveDataPalette(0, { mode: 'light' })).toEqual([]);
  });

  it('expands progressively across the full 20-color ramp for 11..20 and wraps beyond 20', () => {
    const fifteen = resolveProgressiveDataPalette(15, { mode: 'light' });
    expect(fifteen).toEqual(LIGHT_DATA_PALETTE_20.slice(0, 15));
    expect(fifteen).toHaveLength(15);
    const twenty = resolveProgressiveDataPalette(20, { mode: 'dark' });
    expect(twenty).toEqual([...DARK_DATA_PALETTE_20]);

    const twentyThree = resolveProgressiveDataPalette(23, { mode: 'light' });
    expect(twentyThree).toHaveLength(23);
    expect(twentyThree.slice(20)).toEqual(LIGHT_DATA_PALETTE_20.slice(0, 3));
  });

  it('resolves live CSS variable overrides over fallback palette', () => {
    const resolved = resolveProgressiveDataPalette(4, {
      mode: 'light',
      cssVariables: {
        '--color-data-1': '#111111',
        '--color-data-3': '#333333',
        '--color-data-5': '#555555',
      },
    });
    expect(resolved).toEqual(['#111111', '#333333', '#555555', LIGHT_DATA_PALETTE_20[6]]);
  });

  it('auto-detects dark mode from root element theme attributes and classes', () => {
    const root = document.createElement('div');
    root.classList.add('dark');
    expect(resolveProgressiveDataPalette(2, { rootElement: root })).toEqual([
      DARK_DATA_PALETTE_20[0],
      DARK_DATA_PALETTE_20[2],
    ]);

    const themed = document.createElement('div');
    themed.setAttribute('data-theme', 'dark');
    expect(resolveProgressiveDataPalette(2, { rootElement: themed })).toEqual([
      DARK_DATA_PALETTE_20[0],
      DARK_DATA_PALETTE_20[2],
    ]);
    themed.removeAttribute('data-theme');
    themed.setAttribute('data-color-scheme', 'dark');
    expect(resolveProgressiveDataPalette(2, { rootElement: themed })[0]).toBe(DARK_DATA_PALETTE_20[0]);
  });

  it('emits --color-data-1..20 CSS variables for both modes', () => {
    const lightVars = buildDataPaletteCssVariables('light');
    const darkVars = buildDataPaletteCssVariables('dark');
    expect(Object.keys(lightVars)).toHaveLength(20);
    expect(lightVars['--color-data-1']).toBe(LIGHT_DATA_PALETTE_20[0]);
    expect(lightVars['--color-data-20']).toBe(LIGHT_DATA_PALETTE_20[19]);
    expect(darkVars['--color-data-1']).toBe(DARK_DATA_PALETTE_20[0]);
  });

  it('invokes callback when theme attributes mutate via MutationObserver', async () => {
    const root = document.createElement('div');
    document.body.appendChild(root);
    const calls: Array<{ palette: readonly string[]; mode: string }> = [];
    const stop = observeDataPaletteThemeChanges((palette, mode) => {
      calls.push({ palette, mode });
    }, root);

    root.setAttribute('data-theme', 'dark');
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(calls.length).toBeGreaterThanOrEqual(1);
    expect(calls.at(-1)?.mode).toBe('dark');
    expect(calls.at(-1)?.palette[0]).toBe(DARK_DATA_PALETTE_20[0]);

    const beforeStop = calls.length;
    stop();
    root.setAttribute('data-theme', 'light');
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(calls.length).toBe(beforeStop);
    root.remove();
  });

  it('is SSR-safe when no DOM is available', () => {
    const spy = vi.fn();
    const stop = observeDataPaletteThemeChanges(spy, null);
    expect(() => stop()).not.toThrow();
  });
});
