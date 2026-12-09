import { describe, it, expect, vi } from 'vitest';
import { fireEvent } from '@testing-library/svelte';
import { renderWithI18n } from '../../../ui/test/fixtures/render-with-i18n';
import DataFreshnessIndicator from './DataFreshnessIndicator.svelte';

describe('DataFreshnessIndicator Component', () => {
  it('renders relative time and pulse indicator dot in EN and ZH', () => {
    const now = Date.now();
    const { container, unmount } = renderWithI18n(DataFreshnessIndicator, {
      props: {
        lastUpdated: now,
      },
    }, 'en');

    const root = container.querySelector('[data-svadmin-component="DataFreshnessIndicator"]');
    expect(root).toBeTruthy();
    expect(container.textContent).toContain('Just now');
    expect(root?.getAttribute('data-freshness')).toBe('live');
    unmount();

    const zhView = renderWithI18n(DataFreshnessIndicator, {
      props: { lastUpdated: Date.now() },
    }, 'zh-CN');
    expect(zhView.container.textContent).toContain('刚刚更新');
  });

  it('switches to stale status when elapsed exceeds staleThresholdMs', () => {
    const tenMinutesAgo = Date.now() - 1000 * 60 * 10;
    const { container } = renderWithI18n(DataFreshnessIndicator, {
      props: {
        lastUpdated: tenMinutesAgo,
        staleThresholdMs: 60000,
      },
    }, 'en');

    const root = container.querySelector('[data-svadmin-component="DataFreshnessIndicator"]');
    expect(root?.getAttribute('data-freshness')).toBe('stale');
    expect(container.textContent).toContain('m ago');
  });

  it('triggers onsyncnow callback when clicked', async () => {
    const onSync = vi.fn();
    const { container } = renderWithI18n(DataFreshnessIndicator, {
      props: {
        lastUpdated: Date.now(),
        onsyncnow: onSync,
      },
    }, 'en');

    const syncBtn = container.querySelector('button');
    expect(syncBtn).toBeTruthy();
    if (syncBtn) {
      await fireEvent.click(syncBtn);
      expect(onSync).toHaveBeenCalledTimes(1);
    }
  });

  it('uses the active locale for the poll interval accessible name', () => {
    const { container } = renderWithI18n(DataFreshnessIndicator, {
      props: { lastUpdated: Date.now(), pollInterval: 0 },
    }, 'en');

    expect(container.querySelector('select[aria-label="Poll interval"]')).toBeTruthy();
  });
});
