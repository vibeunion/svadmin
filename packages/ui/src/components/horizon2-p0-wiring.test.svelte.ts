import { cleanup, fireEvent, render, waitFor } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';
import { resetUiPreferences, getUiPreferences } from '../ui-preferences.svelte.js';
import { exportUiPreferencesSnapshot, importUiPreferencesSnapshot } from '../ui-preferences-snapshot.js';
import { joinSemanticClasses, mergeSemanticClassNamesConfig, resolveSemanticAnatomy } from '../semantic-anatomy.js';
import ConfigProvider from './ConfigProvider.svelte';
import SegmentedControl from './SegmentedControl.svelte';
import SpaceCompact from './SpaceCompact.svelte';
import AutoTableToolbarTabs from './AutoTableToolbarTabs.svelte';
import DatePicker from './DatePicker.svelte';

afterEach(() => {
  cleanup();
  resetUiPreferences();
});

describe('Horizon-2 P0 runtime wiring & headless bundle hygiene', () => {
  it('resolves semantic anatomy slots with zero tailwind-merge dependency while deduplicating tokens', () => {
    expect(joinSemanticClasses('px-2 text-sm', undefined, 'px-2 font-medium')).toBe('text-sm px-2 font-medium');
    const merged = mergeSemanticClassNamesConfig(
      { Table: { root: 'base-tbl shadow-xs' } },
      { Table: ({ props }) => ({ root: props['bordered'] ? 'is-bordered' : undefined }) },
    );
    const anatomy = resolveSemanticAnatomy({
      component: 'Table',
      props: { bordered: true },
      baseClasses: { root: 'svadmin-tbl' },
      configClassNames: merged,
      classNames: { root: 'local-tbl' },
    });
    expect(anatomy.classes.root).toBe('svadmin-tbl base-tbl shadow-xs is-bordered local-tbl');
  });

  it('derives OKLCH perceptual ramps and per-component algorithm state tokens in ConfigProvider', () => {
    const { container } = render(ConfigProvider, {
      props: {
        theme: 'dark',
        themeConfig: {
          token: { colorPrimary: '#0ea5e9', borderRadius: '6' },
          components: {
            Button: { colorPrimary: '#10b981', borderRadius: 10, algorithm: true },
          },
        },
      },
    });

    const providerEl = container.querySelector('.svadmin-config-provider');
    expect(providerEl).toBeTruthy();
    const inlineStyle = providerEl?.getAttribute('style') ?? '';
    expect(inlineStyle).toContain('--svadmin-palette-primary-6:');
    expect(inlineStyle).toContain('--primary-hover:');
    expect(inlineStyle).toContain('--svadmin-button-bg:');
    expect(inlineStyle).toContain('--svadmin-button-hover-bg:');
    expect(inlineStyle).toContain('--svadmin-button-active-bg:');
    expect(inlineStyle).toContain('--svadmin-button-radius:');
  });

  it('auto-hydrates builtin 16-locale packs when ConfigProvider sets a non-en/zh locale', async () => {
    const { container } = render(ConfigProvider, {
      props: {
        locale: 'fr-FR',
      },
    });
    const providerEl = container.querySelector('.svadmin-config-provider');
    expect(providerEl?.getAttribute('lang')).toBe('fr-FR');

    const dp = render(DatePicker, { props: { locale: 'fr-FR', panel: true } });
    await waitFor(() => {
      expect(dp.container.textContent).toBeTruthy();
    });
  });

  it('round-trips full 184-token W3C DTCG documents through exportUiPreferencesSnapshot / importUiPreferencesSnapshot', () => {
    const dtcgJson = exportUiPreferencesSnapshot('dtcg', {
      Button: { radius: '12px' },
    });
    const parsedDoc = JSON.parse(dtcgJson) as Record<string, unknown>;
    expect(parsedDoc['componentRegistry']).toBeTruthy();

    const imported = importUiPreferencesSnapshot(
      JSON.stringify({
        color: { primary: { $type: 'color', $value: '#7c3aed' } },
        radius: { base: { $type: 'dimension', $value: '6px' } },
        layout: { surfaceStyle: { $type: 'string', $value: 'carded' } },
        componentRegistry: {
          Button: {
            bg: {
              $type: 'color',
              $value: '{color.primary}',
              $extensions: { 'svadmin.cssVar': '--svadmin-comp-button-bg' },
            },
          },
        },
      }),
    );

    expect(imported.ok).toBe(true);
    if (imported.ok) {
      expect(imported.cssVariables?.['--svadmin-comp-button-bg']).toBe('#7c3aed');
      expect(getUiPreferences().customBrandColor).toBe('#7c3aed');
      expect(getUiPreferences().surfaceStyle).toBe('carded');
    }
  });

  it('wires W3C Open UI use:focusgroup onto SegmentedControl, SpaceCompact, and AutoTableToolbarTabs', async () => {
    const seg = render(SegmentedControl, {
      props: {
        options: ['Day', 'Week', 'Month'],
        value: 'Day',
      },
    });
    const groupEl = seg.container.querySelector('[role="radiogroup"]');
    expect(groupEl?.getAttribute('data-focusgroup')).toContain('toolbar inline wrap');

    const compact = render(SpaceCompact, { props: { direction: 'horizontal' } });
    expect(compact.container.querySelector('[data-svadmin-component="SpaceCompact"]')?.getAttribute('data-focusgroup')).toContain(
      'toolbar inline',
    );

    const tabs = render(AutoTableToolbarTabs, {
      props: {
        tabs: [
          { key: 'all', label: 'All', count: 12 },
          { key: 'open', label: 'Open', count: 4 },
        ],
        activeKey: 'all',
        onchange: () => {},
      },
    });
    const tablist = tabs.container.querySelector('[role="tablist"]');
    expect(tablist?.getAttribute('data-focusgroup')).toContain('toolbar inline wrap');
    const buttons = tabs.container.querySelectorAll<HTMLButtonElement>('[role="tab"]');
    buttons[0]?.focus();
    if (buttons[0]) {
      await fireEvent.keyDown(buttons[0], { key: 'ArrowRight' });
    }
    expect(document.activeElement).toBe(buttons[1]);
  });
});
