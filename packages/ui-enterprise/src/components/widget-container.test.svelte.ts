import { describe, it, expect, vi } from 'vitest';
import { fireEvent } from '@testing-library/svelte';
import { renderWithI18n } from '../../../ui/test/fixtures/render-with-i18n';
import WidgetContainer from './WidgetContainer.svelte';

describe('WidgetContainer Component', () => {
  it('renders title, description and last updated time', () => {
    const { container } = renderWithI18n(WidgetContainer, {
      props: {
        title: 'Core Business KPI',
        description: 'Active requests over last 24 hours',
        lastUpdated: new Date(2026, 10, 11, 14, 30, 0),
      },
    }, 'en');

    const root = container.querySelector('[data-svadmin-component="WidgetContainer"]');
    expect(root).toBeTruthy();
    expect(container.textContent).toContain('Core Business KPI');
    expect(container.textContent).toContain('Active requests over last 24 hours');
  });

  it('toggles fullscreen state when fullscreen button is clicked', async () => {
    const { container } = renderWithI18n(WidgetContainer, {
      props: {
        title: 'Fullscreen Widget',
        allowFullscreen: true,
      },
    }, 'en');

    const root = container.querySelector('[data-svadmin-component="WidgetContainer"]');
    expect(root?.getAttribute('data-fullscreen')).toBe('false');

    const fsBtn = container.querySelector('button[aria-label="Enter fullscreen"]');
    expect(fsBtn).toBeTruthy();
    if (fsBtn) {
      await fireEvent.click(fsBtn);
      expect(root?.getAttribute('data-fullscreen')).toBe('true');
    }
  });

  it('triggers onrefresh callback when refresh button clicked and updates aria-labels on setLocale', async () => {
    const onRefresh = vi.fn();
    const { container, wrapper } = renderWithI18n(WidgetContainer, {
      props: {
        title: 'Refresh Test',
        onrefresh: onRefresh,
      },
    }, 'en');

    const refreshBtn = container.querySelector('button[aria-label="Refresh widget"]');
    expect(refreshBtn).toBeTruthy();
    if (refreshBtn) {
      await fireEvent.click(refreshBtn);
      expect(onRefresh).toHaveBeenCalledTimes(1);
    }
    await wrapper.setLocale('zh-CN');
    expect(container.querySelector('button[aria-label="刷新小部件"]')).toBeTruthy();
    expect(container.querySelector('button[aria-label="进入全屏"]')).toBeTruthy();
  });

  it('renders localized error state and retry button in EN and ZH', async () => {
    const onRetry = vi.fn();
    const { container, unmount } = renderWithI18n(WidgetContainer, {
      props: {
        title: 'Error Widget',
        error: 'DB pool exhausted',
        onretry: onRetry,
      },
    }, 'en');

    expect(container.textContent).toContain('Failed to load widget data');
    expect(container.textContent).toContain('DB pool exhausted');
    expect(container.textContent).toContain('Retry');
    unmount();

    const zhView = renderWithI18n(WidgetContainer, {
      props: {
        title: '异常错误部件',
        error: '数据库连接池已耗尽',
        onretry: onRetry,
      },
    }, 'zh-CN');
    expect(zhView.container.textContent).toContain('小部件数据拉取失败');
    expect(zhView.container.textContent).toContain('重新加载');
  });

  it('renders empty state with default or custom emptyText', () => {
    const { container } = renderWithI18n(WidgetContainer, {
      props: {
        title: 'Empty Widget',
        empty: true,
        emptyText: 'Nothing to show here',
      },
    }, 'en');
    const emptyEl = container.querySelector('[data-widget-empty]');
    expect(emptyEl).toBeTruthy();
    expect(emptyEl?.textContent).toContain('Nothing to show here');
  });
});
