import { describe, expect, it, vi } from 'vitest';
import { fireEvent } from '@testing-library/svelte';
import { renderWithI18n } from '../../../ui/test/fixtures/render-with-i18n';
import SystemCapacityForecastCard from './SystemCapacityForecastCard.svelte';

describe('SystemCapacityForecastCard component suite', () => {
  it('renders capacity metrics and days remaining countdown', () => {
    const { getByText, container } = renderWithI18n(SystemCapacityForecastCard, {
      resourceName: 'Redis 内存配额',
      currentUsage: 75,
      hardLimit: 100,
      unit: 'GB',
      estimatedDaysRemaining: 12,
    }, 'zh-CN');

    expect(getByText('Redis 内存配额')).toBeTruthy();
    expect(container.textContent).toContain('预计 12 天后达到上限');
    expect(container.textContent).toContain('75 / 100 GB');
    expect(container.querySelector('[data-capacity-svg]')).toBeTruthy();
    expect(container.querySelector('[data-capacity-actual-line]')).toBeTruthy();
    expect(container.querySelector('[data-capacity-forecast-line]')).toBeTruthy();
  });

  it('computes dynamic SVG coordinates from historicalPoints and shows interactive tooltip on hover', async () => {
    const viewA = renderWithI18n(SystemCapacityForecastCard, {
      currentUsage: 420,
      hardLimit: 1000,
      unit: 'GB',
      historicalPoints: [
        { date: '12-01', value: 200 },
        { date: '12-02', value: 420 },
        { date: '12-03', value: 650, predicted: true },
      ],
    }, 'zh-CN');
    const lineA = viewA.container.querySelector('[data-capacity-actual-line]')?.getAttribute('points');
    expect(lineA).toBeTruthy();

    const pointButtons = viewA.container.querySelectorAll('[data-capacity-svg] g[role="button"]');
    expect(pointButtons.length).toBe(3);
    const forecastBtn = pointButtons[2];
    if (forecastBtn) await fireEvent.mouseEnter(forecastBtn);
    const tip = viewA.container.querySelector('[data-capacity-tooltip]');
    expect(tip?.textContent).toContain('12-03');
    expect(tip?.textContent).toContain('650 GB');
    expect(tip?.textContent).toContain('预测');

    const viewB = renderWithI18n(SystemCapacityForecastCard, {
      currentUsage: 900,
      hardLimit: 1000,
      unit: 'GB',
      historicalPoints: [
        { date: '12-01', value: 800 },
        { date: '12-02', value: 900 },
        { date: '12-03', value: 990, predicted: true },
      ],
    }, 'en');
    const lineB = viewB.container.querySelector('[data-capacity-actual-line]')?.getAttribute('points');
    expect(lineB).not.toBe(lineA);
    expect(viewB.container.textContent).toContain('Capacity Trend Forecast');
  });

  it('renders clean empty state when historicalPoints is empty', () => {
    const { container } = renderWithI18n(SystemCapacityForecastCard, {
      historicalPoints: [],
    }, 'zh-CN');
    expect(container.querySelector('[data-capacity-empty]')).toBeTruthy();
    expect(container.querySelector('[data-capacity-svg]')).toBeNull();
  });

  it('triggers onrequestupgrade callback on button click', async () => {
    const onUpgrade = vi.fn();
    const { getByText } = renderWithI18n(SystemCapacityForecastCard, {
      onrequestupgrade: onUpgrade,
    }, 'zh-CN');

    const btn = getByText('申请临时扩容');
    await fireEvent.click(btn);
    expect(onUpgrade).toHaveBeenCalled();
  });
});
