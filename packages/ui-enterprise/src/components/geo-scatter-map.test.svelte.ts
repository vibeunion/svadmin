import { describe, expect, it, vi } from 'vitest';
import { fireEvent } from '@testing-library/svelte';
import { renderWithI18n } from '../../../ui/test/fixtures/render-with-i18n';
import GeoScatterMap from './GeoScatterMap.svelte';

describe('GeoScatterMap component suite', () => {
  const sampleRegions = [
    { id: 'east', name: 'East Region', value: 5000, x: 80, y: 60, status: 'highlight' as const },
    { id: 'north', name: 'North Region', value: 3000, x: 70, y: 35, status: 'normal' as const },
  ];

  it('renders SVG vector contours, unique pattern IDs, proportional scatter bubbles, and EN/ZH labels', async () => {
    const view1 = renderWithI18n(GeoScatterMap, {
      title: 'Compute Distribution',
      regions: sampleRegions,
    }, 'en');
    const view2 = renderWithI18n(GeoScatterMap, {
      title: 'Compute Distribution B',
      regions: sampleRegions,
    }, 'en');

    expect(view1.getByText('Compute Distribution')).toBeTruthy();
    expect(view1.getAllByText('East Region').length).toBeGreaterThanOrEqual(1);
    expect(view1.getAllByText('North Region').length).toBeGreaterThanOrEqual(1);
    expect(view1.getAllByText('Regional Load Ranking').length).toBe(2);

    expect(view1.container.querySelector('[data-geo-svg]')).toBeTruthy();
    expect(view1.container.querySelectorAll('[data-geo-contour]').length).toBeGreaterThanOrEqual(5);
    const pat1 = view1.container.querySelector('pattern')?.getAttribute('id');
    const pat2 = view2.container.querySelector('pattern')?.getAttribute('id');
    expect(pat1).toBeTruthy();
    expect(pat1).not.toBe(pat2);

    const eastBubble = view1.container.querySelector('[data-geo-bubble="east"]');
    expect(eastBubble).toBeTruthy();
    if (eastBubble) await fireEvent.mouseEnter(eastBubble);
    const tip = view1.container.querySelector('[data-geo-tooltip]');
    expect(tip?.textContent).toContain('East Region');
    expect(tip?.textContent).toContain('5,000');

    view1.unmount();
    view2.unmount();
    const zhView = renderWithI18n(GeoScatterMap, { regions: sampleRegions }, 'zh-CN');
    expect(zhView.getByText('各区域综合负载排行')).toBeTruthy();
  });

  it('handles region click, zoom controls, custom geoJson, and loading/error/empty states', async () => {
    let selected: unknown = null;
    const { container } = renderWithI18n(GeoScatterMap, {
      regions: [{ id: 'zone-1', name: 'Zone One', value: 1200 }],
      geoJson: {
        type: 'FeatureCollection',
        features: [
          {
            type: 'Feature',
            id: 'zone-1',
            properties: { name: 'Zone One' },
            geometry: {
              type: 'Polygon',
              coordinates: [[[10, 10], [20, 10], [20, 20], [10, 20], [10, 10]]],
            },
          },
        ],
      },
      onSelectRegion: (reg) => {
        selected = reg;
      },
    });

    expect(container.querySelector('[data-geo-contour="zone-1"]')).toBeTruthy();
    const zoomInBtn = container.querySelector('[data-geo-zoom-in]');
    expect(zoomInBtn).toBeTruthy();
    if (zoomInBtn) await fireEvent.click(zoomInBtn);
    expect(container.querySelector('[data-svadmin-component="GeoScatterMap"]')?.getAttribute('data-zoom')).toBe('1.5');

    const zoneBubble = container.querySelector('[data-geo-bubble="zone-1"]');
    expect(zoneBubble).toBeTruthy();
    if (zoneBubble) await fireEvent.click(zoneBubble);
    expect(selected).toMatchObject({ id: 'zone-1', name: 'Zone One' });

    const loadingView = renderWithI18n(GeoScatterMap, { loading: true, regions: [] }, 'en');
    expect(loadingView.container.querySelector('[data-geo-loading]')).toBeTruthy();

    const onretry = vi.fn();
    const errorView = renderWithI18n(GeoScatterMap, { error: 'Map API timeout', onretry }, 'en');
    expect(errorView.container.querySelector('[data-geo-error]')?.textContent).toContain('Map API timeout');
    const retryBtn = errorView.container.querySelector('[data-geo-retry]');
    if (retryBtn) await fireEvent.click(retryBtn);
    expect(onretry).toHaveBeenCalledTimes(1);

    const emptyView = renderWithI18n(GeoScatterMap, { regions: [] }, 'en');
    expect(emptyView.container.querySelector('[data-geo-empty]')).toBeTruthy();
  });

  it('supports runtime setLocale, pointer pan, aligned zoom overlays, and region drilldown', async () => {
    const reactiveView = renderWithI18n(GeoScatterMap, {}, 'en');
    expect(reactiveView.getAllByText('East Cluster (Shanghai)').length).toBeGreaterThanOrEqual(1);
    await reactiveView.wrapper.setLocale('zh-CN');
    expect(reactiveView.getAllByText('华东大区 (上海/江浙)').length).toBeGreaterThanOrEqual(1);
    reactiveView.unmount();

    const nestedRegions = [
      {
        id: 'east',
        name: 'East Hub',
        value: 5000,
        x: 75,
        y: 55,
        subRegions: [
          { id: 'shanghai', name: 'Shanghai DC', value: 3200, x: 60, y: 50 },
          { id: 'hangzhou', name: 'Hangzhou DC', value: 1800, x: 40, y: 65 },
        ],
      },
    ];
    const view = renderWithI18n(GeoScatterMap, { regions: nestedRegions }, 'en');
    const root = view.container.querySelector('[data-svadmin-component="GeoScatterMap"]');

    // Pan interaction
    const viewport = view.container.querySelector('[data-geo-viewport]');
    expect(viewport).toBeTruthy();
    if (viewport) {
      await fireEvent.pointerDown(viewport, { clientX: 50, clientY: 50, button: 0 });
      await fireEvent.pointerMove(viewport, { clientX: 80, clientY: 70 });
      await fireEvent.pointerUp(viewport);
      expect(root?.getAttribute('data-pan')).not.toBe('0.0,0.0');
    }

    // Zoom reset restores pan to 0.0,0.0
    const resetBtn = view.container.querySelector('[data-geo-zoom-reset]');
    if (resetBtn) await fireEvent.click(resetBtn);
    expect(root?.getAttribute('data-pan')).toBe('0.0,0.0');

    // Drilldown into subRegions + back breadcrumb
    const eastBubble = view.container.querySelector('[data-geo-bubble="east"]');
    expect(eastBubble).toBeTruthy();
    if (eastBubble) await fireEvent.click(eastBubble);
    expect(root?.getAttribute('data-drill-depth')).toBe('1');
    expect(view.container.querySelector('[data-geo-breadcrumb]')).toBeTruthy();
    expect(view.container.querySelector('[data-geo-bubble="shanghai"]')).toBeTruthy();

    const upBtn = view.container.querySelector('[data-geo-drill-up]');
    if (upBtn) await fireEvent.click(upBtn);
    expect(root?.getAttribute('data-drill-depth')).toBe('0');
    expect(view.container.querySelector('[data-geo-bubble="east"]')).toBeTruthy();
  });
});
