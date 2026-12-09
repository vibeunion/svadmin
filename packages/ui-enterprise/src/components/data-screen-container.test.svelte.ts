import { describe, expect, it } from 'vitest';
import { renderWithI18n } from '../../../ui/test/fixtures/render-with-i18n';
import DataScreenContainer from './DataScreenContainer.svelte';

describe('DataScreenContainer suite', () => {
  it('renders DataScreenContainer with localized default title, aria-label, and runtime locale reactivity', async () => {
    const view = renderWithI18n(DataScreenContainer, {
      subtitle: 'Real-time telemetry display',
      width: 1920,
      height: 1080,
    }, 'en');

    expect(view.container.textContent).toContain('Command Center & Data Screen');
    expect(view.container.textContent).toContain('Real-time telemetry display');
    expect(view.container.querySelector('button[aria-label="Enter fullscreen"]')).toBeTruthy();
    expect(view.container.querySelector('[data-svadmin-component="DataScreenContainer"]')).toBeTruthy();

    await view.wrapper.setLocale('zh-CN');
    expect(view.container.textContent).toContain('指挥中心与数据可视化大屏');
    expect(view.container.querySelector('button[aria-label="进入全屏"]')).toBeTruthy();
  });
});
