import { render, waitFor } from '@testing-library/svelte';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetToast } from '@svadmin/core';
import { registerAllLocalePacks, resetI18n } from '@svadmin/core';
import { registerLocalePack } from '../../../core/src/locales/index.js';
import ConfigProviderDepthHarness from '../../test/fixtures/ConfigProviderDepthHarness.svelte';

describe('ConfigProvider depth, Table/Form defaults, RTL, cssOverrides & localized controls', () => {
  let animateSpy: ReturnType<typeof vi.spyOn> | undefined;

  beforeAll(() => {
    void registerAllLocalePacks;
    animateSpy = vi.spyOn(Element.prototype, 'animate').mockImplementation(() => ({
      finished: Promise.resolve({} as Animation),
      cancel: () => {},
      finish: () => {},
      play: () => {},
      pause: () => {},
      reverse: () => {},
      persist: () => {},
      commitStyles: () => {},
      updatePlaybackRate: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
      onfinish: null,
      oncancel: null,
      onremove: null,
      effect: null,
      id: '',
      pending: false,
      playState: 'finished',
      replaceState: 'active',
      startTime: 0,
      currentTime: 0,
      playbackRate: 1,
      timeline: null,
    }) as unknown as Animation);
  });

  afterAll(() => {
    animateSpy?.mockRestore();
  });

  beforeEach(() => {
    resetToast();
    resetI18n();
    localStorage.clear();
  });

  it('propagates Table/Form componentDefaults, scoped cssOverrides, RTL direction, and keeps explicit props ahead', async () => {
    const { container, rerender } = render(ConfigProviderDepthHarness, {
      props: {
        direction: 'rtl',
        locale: 'en',
        cssOverrides: { '--svadmin-custom-accent': 'oklch(0.6 0.2 250)' },
        componentDefaults: {
          Table: { density: 'compact', filterMode: 'bar' },
          Form: { layout: 'horizontal', labelAlign: 'right', scrollToFirstError: false },
        },
        localeMessages: { 'queryFilter.search': 'Apply Filter' },
      },
    });

    await waitFor(() => {
      expect(container.querySelector('[data-svadmin-component="AutoTableFilterBar"]')).toBeTruthy();
      expect(container.querySelector('form[data-form-layout="horizontal"]')).toBeTruthy();
    });

    const providerEl = container.querySelector('.svadmin-config-provider');
    if (!providerEl) throw new Error('Expected ConfigProvider root');
    expect(providerEl.getAttribute('dir')).toBe('rtl');
    expect(providerEl.getAttribute('lang')).toBe('en');
    expect(providerEl.getAttribute('style')).toContain('--svadmin-custom-accent');

    const tableRegion = container.querySelector('[data-table-density]');
    if (!tableRegion) throw new Error('Expected table density region');
    expect(tableRegion.getAttribute('data-table-density')).toBe('compact');

    const formEl = container.querySelector('form[data-form-layout]');
    if (!formEl) throw new Error('Expected form element');
    expect(formEl.getAttribute('data-label-align')).toBe('right');
    expect(container.textContent).toContain('Apply Filter');

    // Explicit props override ConfigProvider componentDefaults
    await rerender({
      direction: 'ltr',
      locale: 'zh-CN',
      componentDefaults: {
        Table: { density: 'compact', filterMode: 'bar' },
        Form: { layout: 'horizontal', labelAlign: 'right' },
      },
      explicitTableDensity: 'comfortable',
      explicitFormLayout: 'inline',
    });

    await waitFor(() => {
      expect(container.querySelector('[data-table-density="comfortable"]')).toBeTruthy();
      expect(container.querySelector('form[data-form-layout="inline"]')).toBeTruthy();
    });
  });

  it('switches component labels to newly registered locale packs (ja-JP)', async () => {
    registerLocalePack('ja-JP');

    const { container } = render(ConfigProviderDepthHarness, {
      props: { locale: 'ja-JP' },
    });

    await waitFor(() => {
      expect(container.querySelector('[data-svadmin-component="QueryFilter"]')?.textContent).toContain('リセット');
    });
    expect(document.body.textContent).toContain('確定');
  });
});
