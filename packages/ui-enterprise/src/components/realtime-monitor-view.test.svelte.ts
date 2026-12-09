import { describe, it, expect, vi } from 'vitest';
import { fireEvent } from '@testing-library/svelte';
import { renderWithI18n } from '../../../ui/test/fixtures/render-with-i18n';
import RealtimeMonitorView from './RealtimeMonitorView.svelte';

describe('RealtimeMonitorView Component', () => {
  it('renders dashboard with component marker and metric values in ZH and EN', async () => {
    const view = renderWithI18n(RealtimeMonitorView, {
      props: {
        title: '集群监控大屏测试',
        streamResolution: '4K @ 60 FPS',
      },
    }, 'zh-CN');

    const root = view.container.querySelector('[data-svadmin-component="RealtimeMonitorView"]');
    expect(root).toBeTruthy();
    expect(view.container.textContent).toContain('集群监控大屏测试');
    expect(view.container.textContent).toContain('4K @ 60 FPS');
    expect(view.container.textContent).toContain('CPU 使用率');

    await view.wrapper.setLocale('en');
    expect(view.container.textContent).toContain('CPU Usage');
  });

  it('triggers emergency switch toggle callback', async () => {
    const onswitchtoggle = vi.fn();
    const { container } = renderWithI18n(RealtimeMonitorView, {
      props: { onswitchtoggle },
    }, 'zh-CN');

    const throttleBtn = Array.from(container.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('网关高频限流保护')
    );
    expect(throttleBtn).toBeTruthy();
    if (throttleBtn) {
      await fireEvent.click(throttleBtn);
      expect(onswitchtoggle).toHaveBeenCalledWith('throttle', true);
    }
  });
});
