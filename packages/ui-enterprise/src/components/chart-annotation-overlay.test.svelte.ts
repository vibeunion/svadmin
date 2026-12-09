import { describe, expect, it, vi } from 'vitest';
import { fireEvent } from '@testing-library/svelte';
import { renderWithI18n } from '../../../ui/test/fixtures/render-with-i18n';
import ChartAnnotationOverlay from './ChartAnnotationOverlay.svelte';

describe('ChartAnnotationOverlay component suite', () => {
  it('renders real SVG curve, curve-snapped markers, and localized EN/ZH chrome', async () => {
    const { getByText, getAllByText, container, unmount } = renderWithI18n(ChartAnnotationOverlay, {
      activeId: 'ann-1',
      series: [
        { label: 'Mon', value: 120 },
        { label: 'Tue', value: 185 },
        { label: 'Wed', value: 145 },
        { label: 'Thu', value: 240 },
      ],
      unit: 'QPS',
    }, 'en');

    expect(getByText('Business Events & Anomaly Annotation Overlay')).toBeTruthy();
    expect(getAllByText('v2.4.0 Core Release').length).toBeGreaterThan(0);
    expect(container.querySelector('[data-svadmin-component="chart-annotation-overlay"]')).toBeTruthy();
    expect(container.querySelector('[data-annotation-svg]')).toBeTruthy();
    expect(container.querySelector('[data-annotation-series-line]')).toBeTruthy();

    const pointTargets = container.querySelectorAll('[data-annotation-svg] g[role="button"]');
    expect(pointTargets.length).toBe(4);
    const fourth = pointTargets[3];
    if (fourth) await fireEvent.mouseEnter(fourth);
    const tip = container.querySelector('[data-annotation-series-tooltip]');
    expect(tip?.textContent).toContain('Thu');
    expect(tip?.textContent).toContain('240 QPS');
    unmount();

    const zhView = renderWithI18n(ChartAnnotationOverlay, { activeId: 'ann-1' }, 'zh-CN');
    expect(zhView.getByText('业务大事件与异常指标标记层 (Annotation Overlay)')).toBeTruthy();
    await zhView.wrapper.setLocale('en');
    expect(zhView.getByText('Business Events & Anomaly Annotation Overlay')).toBeTruthy();
    expect(zhView.getAllByText('v2.4.0 Core Release').length).toBeGreaterThan(0);
  });

  it('triggers onAnnotationClick when clicking an annotation pin and handles empty state', async () => {
    const onClick = vi.fn();
    const { getByText } = renderWithI18n(ChartAnnotationOverlay, {
      onAnnotationClick: onClick,
    }, 'en');

    const pin = getByText('East Region Network Jitter');
    await fireEvent.click(pin);

    expect(onClick).toHaveBeenCalledWith(
      expect.objectContaining({
        id: 'ann-2',
        label: 'East Region Network Jitter',
      }),
    );

    const emptyView = renderWithI18n(ChartAnnotationOverlay, { annotations: [], series: [] }, 'en');
    expect(emptyView.container.querySelector('[data-annotation-empty]')).toBeTruthy();
  });
});
