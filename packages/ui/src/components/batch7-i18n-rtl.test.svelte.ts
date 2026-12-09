import { describe, expect, it } from 'vitest';
import { render } from '@testing-library/svelte';
import ConfigProvider from './ConfigProvider.svelte';
import Calendar from './Calendar.svelte';
import { getDefaultWeekStartsOn } from './date-picker-utils.js';
import { componentText } from './component-messages.js';

describe('Batch 7 Global i18n & Full RTL', () => {
  it('ConfigProvider auto-derives dir="rtl" for RTL locales while honoring explicit direction', async () => {
    const ar = render(ConfigProvider, { locale: 'ar-EG' });
    const arRoot = ar.container.querySelector('.svadmin-config-provider');
    expect(arRoot?.getAttribute('dir')).toBe('rtl');
    expect(arRoot?.getAttribute('lang')).toBe('ar-EG');

    const he = render(ConfigProvider, { locale: 'he-IL' });
    expect(he.container.querySelector('.svadmin-config-provider')?.getAttribute('dir')).toBe('rtl');

    const en = render(ConfigProvider, { locale: 'en' });
    expect(en.container.querySelector('.svadmin-config-provider')?.getAttribute('dir')).toBe('ltr');

    const override = render(ConfigProvider, { locale: 'ar-EG', direction: 'ltr' });
    expect(override.container.querySelector('.svadmin-config-provider')?.getAttribute('dir')).toBe('ltr');
    await new Promise((resolve) => setTimeout(resolve, 40));
  });

  it('derives locale-appropriate first day of week and renders Calendar without explicit weekStartsOn', () => {
    expect(getDefaultWeekStartsOn('ar-EG')).toBe(6);
    expect(getDefaultWeekStartsOn('en-US')).toBe(0);
    expect(getDefaultWeekStartsOn('ja-JP')).toBe(0);
    expect(getDefaultWeekStartsOn('zh-CN')).toBe(1);
    expect(getDefaultWeekStartsOn('de-DE')).toBe(1);

    const view = render(Calendar, { value: '2026-12-08', locale: 'zh-CN' });
    const headers = Array.from(view.container.querySelectorAll('.svadmin-calendar__weekdays span')).map((n) => n.textContent?.trim() ?? '');
    expect(headers).toHaveLength(7);
  });

  it('resolves componentText from host i18n first and falls back cleanly', () => {
    const mockI18n = {
      t: (key: string) => (key === 'api.confirmDangerMessage' ? 'Custom localized confirm' : key),
    };
    expect(componentText(mockI18n, 'fr-FR', 'api.confirmDangerMessage')).toBe('Custom localized confirm');
    expect(componentText({ t: (k) => k }, 'zh-CN', 'svarGrid.loadMore')).toBe('加载更多');
    expect(componentText({ t: (k) => k }, 'en', 'svarGrid.loadMore')).toBe('Load more');
  });
});
