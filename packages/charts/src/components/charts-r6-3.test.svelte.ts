import { cleanup, fireEvent, render, waitFor } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  AreaChart,
  BidirectionalBarChart,
  CHART_PALETTE,
  ChartContainer,
  ChartInteractiveOverlay,
  ChartLegendContent,
  GeoMapChart,
  RadialBarChart,
  ScatterChart,
  TinySparkline,
  createSvadminChartConfig,
} from '../index.js';
import ChartStatusState from './ChartStatusState.svelte';
import ChartContainerBrushTestHarness from './ChartContainerBrushTestHarness.svelte';
import { CHINA_GEO_FEATURES } from './geo-maps.js';
import { LAYERCHART_PALETTE } from '../layerchart/config.js';

afterEach(() => {
  cleanup();
});

describe('Batch R6-3 charts parity, palettes, brush dedup, legend/tooltip, scales & geo', () => {
  it('exposes unified 10-color distinct palettes across components and layerchart', () => {
    expect(CHART_PALETTE.length).toBe(10);
    expect(new Set(CHART_PALETTE).size).toBe(10);
    expect(LAYERCHART_PALETTE.length).toBe(10);
    expect(new Set(LAYERCHART_PALETTE).size).toBe(10);
  });

  it('supports ChartStatusState retry button, empty icon, and custom emptySlot', async () => {
    const onretry = vi.fn();
    const errView = render(ChartStatusState, {
      props: { error: 'Network error', onretry, locale: 'en' },
    });
    const retryBtn = errView.container.querySelector('[data-chart-retry]');
    expect(retryBtn).toBeTruthy();
    expect(retryBtn?.textContent).toContain('Retry');
    if (retryBtn) await fireEvent.click(retryBtn);
    expect(onretry).toHaveBeenCalledTimes(1);

    const emptyView = render(ChartStatusState, {
      props: {
        empty: true,
        emptySlot: createRawSnippet(() => ({
          render: () => '<span data-custom-empty>Custom Empty</span>',
        })),
      },
    });
    expect(emptyView.container.querySelector('[data-custom-empty]')).toBeTruthy();

    const defaultEmpty = render(ChartStatusState, { props: { empty: true } });
    expect(defaultEmpty.container.querySelector('[data-chart-empty-icon]')).toBeTruthy();
  });

  it('deduplicates ChartContainer outer brush slider when inner chart registers its slider', async () => {
    const data = Array.from({ length: 16 }, (_, i) => ({ label: `D${i + 1}`, value: (i + 1) * 10 }));
    const config = createSvadminChartConfig({ value: { label: 'Value', color: '#165DFF' } });

    const standalone = render(ChartContainer, {
      props: {
        config,
        data,
        title: 'Brush Dedup',
        showBrush: true,
        brushRange: [0, 15],
        bordered: true,
        actions: createRawSnippet(() => ({
          render: () => '<button type="button" data-container-action>Refresh</button>',
        })),
        children: createRawSnippet(() => ({
          render: () => '<div data-placeholder-inner></div>',
        })),
      },
    });
    expect(standalone.container.querySelector('[data-container-action]')).toBeTruthy();
    expect(standalone.container.querySelectorAll('[data-chart-slider]').length).toBe(1);
    standalone.unmount();

    const nested = render(ChartContainerBrushTestHarness, {
      props: { config, data, innerSlider: true },
    });
    await waitFor(() => {
      expect(
        nested.container
          .querySelector('[data-svadmin-component="ChartContainer"]')
          ?.getAttribute('data-inner-slider-count'),
      ).toBe('1');
      expect(nested.container.querySelectorAll('[data-chart-slider]').length).toBe(1);
    });
  });

  it('supports ChartLegendContent positions and solo/invert, plus ChartInteractiveOverlay vertical flip', async () => {
    const onSolo = vi.fn();
    const onInvert = vi.fn();
    const config = createSvadminChartConfig({
      a: { label: 'Alpha', color: '#165DFF' },
      b: { label: 'Beta', color: '#14C9C9' },
    });

    const { container } = render(ChartLegendContent, {
      props: { config, position: 'right', onSolo, onInvert },
    });
    const legendEl = container.querySelector('[data-chart-legend]');
    expect(legendEl?.getAttribute('data-position')).toBe('right');

    const firstBtn = container.querySelector('[data-legend-item="a"]');
    expect(firstBtn).toBeTruthy();
    if (firstBtn) {
      await fireEvent.click(firstBtn, { shiftKey: true });
      expect(onSolo).toHaveBeenCalledWith('a');
      await fireEvent.click(firstBtn, { altKey: true });
      expect(onInvert).toHaveBeenCalled();
    }

    const overlayView = render(ChartInteractiveOverlay, {
      props: {
        visible: true,
        x: 100,
        y: 180,
        containerWidth: 400,
        containerHeight: 200,
        title: 'Point',
        items: [{ name: 'Alpha', dataKey: 'a', value: 120 }],
      },
    });
    const tooltip = overlayView.container.querySelector('[data-chart-floating-tooltip]');
    expect(tooltip?.getAttribute('data-vertical-flip')).toBe('true');
  });

  it('provides unified loading/error/empty states across new charts, AreaChart stacked/percent, ScatterChart Canvas & 34-province China map', () => {
    expect(CHINA_GEO_FEATURES.length).toBe(34);

    const biView = render(BidirectionalBarChart, {
      props: { data: [], empty: true, emptyText: 'No bidirectional data' },
    });
    expect(biView.container.querySelector('[data-chart-empty]')?.textContent).toContain('No bidirectional data');

    const radialView = render(RadialBarChart, {
      props: { data: [], loading: true },
    });
    expect(radialView.container.querySelector('[data-chart-loading]')).toBeTruthy();

    const tinyView = render(TinySparkline, {
      props: { data: [], error: 'Spark failed' },
    });
    expect(tinyView.container.querySelector('[data-chart-error]')).toBeTruthy();

    const areaView = render(AreaChart, {
      props: {
        categories: ['Q1', 'Q2'],
        series: [
          { name: 'A', data: [40, 50] },
          { name: 'B', data: [60, 50] },
        ],
        stacked: true,
        percent: true,
        height: 220,
      },
    });
    expect(areaView.container.querySelector('[data-svadmin-component="AreaChart"] svg')).toBeTruthy();

    const scatterPoints = Array.from({ length: 60 }, (_, i) => ({ x: i, y: i * 2 }));
    const scatterView = render(ScatterChart, {
      props: {
        data: scatterPoints,
        decimateThreshold: 50,
        height: 220,
      },
    });
    expect(scatterView.container.querySelector('[data-svadmin-component="ScatterChart"] canvas')).toBeTruthy();

    const chinaView = render(GeoMapChart, {
      props: {
        map: 'china',
        regions: [{ id: 'BJ', name: 'Beijing', value: 100 }],
        height: 280,
      },
    });
    expect(chinaView.container.querySelectorAll('path[role="button"]').length).toBe(34);
  });
});
