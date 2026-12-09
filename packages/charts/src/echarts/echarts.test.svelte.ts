import { cleanup, render } from '@testing-library/svelte';
import { BarChart, LineChart } from 'echarts/charts';
import { GridComponent, LegendComponent, TooltipComponent } from 'echarts/components';
import { SVGRenderer } from 'echarts/renderers';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  EChart,
  SVADMIN_CHART_PALETTE,
  createBarOption,
  createLineOption,
  createPieOption,
  createRadarOption,
  createSvadminEChartsTheme,
  registerSvadminEChartsTheme,
} from './index.js';

afterEach(() => {
  cleanup();
  document.documentElement.classList.remove('dark');
  document.documentElement.removeAttribute('data-color-scheme');
});

describe('@svadmin/charts/echarts', () => {
  it('builds light and dark themes and registers them with an ECharts instance', () => {
    const light = createSvadminEChartsTheme('light');
    const dark = createSvadminEChartsTheme('dark');

    expect(light.color[0]).toBe(SVADMIN_CHART_PALETTE[0]);
    expect(dark.color[0]).toBe('#3C7EFF');
    expect(light.tooltip.backgroundColor).not.toBe(dark.tooltip.backgroundColor);

    const registerTheme = vi.fn();
    registerSvadminEChartsTheme({ registerTheme }, 'svadmin-custom', 'dark');
    expect(registerTheme).toHaveBeenCalledWith('svadmin-custom', expect.objectContaining({ color: dark.color }));
  });

  it('creates line, bar, pie, and radar preset options', () => {
    const line = createLineOption({
      categories: ['Mon', 'Tue'],
      series: [{ name: 'Visits', data: [120, 180], area: true }],
    });
    expect(line).toMatchObject({
      tooltip: { trigger: 'axis' },
      xAxis: { type: 'category', data: ['Mon', 'Tue'] },
    });

    const bar = createBarOption({
      categories: ['NA', 'EMEA'],
      series: [{ name: 'Deals', data: [42, 31] }],
      horizontal: true,
    });
    expect(bar).toMatchObject({
      yAxis: { type: 'category', data: ['NA', 'EMEA'] },
    });

    const pie = createPieOption({
      data: [{ name: 'Direct', value: 60 }, { name: 'Partner', value: 40 }],
      donut: true,
    });
    expect(Array.isArray(pie['series'])).toBe(true);

    const radar = createRadarOption({
      indicators: [{ name: 'Speed', max: 100 }, { name: 'Scale', max: 100 }],
      series: [{ name: 'Q1', value: [80, 90] }],
    });
    expect(radar).toMatchObject({
      radar: { indicator: [{ name: 'Speed', max: 100 }, { name: 'Scale', max: 100 }] },
    });
  });

  it('mounts EChart with SVG renderer, updates options, exposes instance, and disposes cleanly', async () => {
    const onChartReady = vi.fn();
    const option = createLineOption({
      categories: ['Q1', 'Q2', 'Q3'],
      series: [{ name: 'Orders', data: [100, 140, 190] }],
    });

    const { component, container, rerender, unmount } = render(EChart, {
      props: {
        option,
        renderer: 'svg',
        height: 240,
        initOptions: { width: 480, height: 240 },
        echartsModules: [LineChart, BarChart, GridComponent, LegendComponent, TooltipComponent, SVGRenderer],
        onChartReady,
      },
    });

    const host = container.querySelector<HTMLElement>('[data-svadmin-component="EChart"]');
    expect(host).toBeTruthy();
    expect(host?.style.height).toBe('240px');
    expect(onChartReady).toHaveBeenCalledTimes(1);

    const instance = component.getInstance();
    expect(instance).toBeTruthy();
    expect(Boolean(instance?.isDisposed())).toBe(false);
    expect(container.querySelector('svg')).toBeTruthy();

    await rerender({
      option: createBarOption({
        categories: ['Q1', 'Q2', 'Q3'],
        series: [{ name: 'Orders', data: [120, 160, 210] }],
      }),
      renderer: 'svg',
      height: 240,
      initOptions: { width: 480, height: 240 },
      echartsModules: [LineChart, BarChart, GridComponent, LegendComponent, TooltipComponent, SVGRenderer],
    });
    expect(Boolean(instance?.isDisposed())).toBe(false);

    unmount();
    expect(instance?.isDisposed()).toBe(true);
    expect(component.getInstance()).toBeNull();
  });

  it('syncs theme on dark mode toggle and supports SSR token fallback safely', async () => {
    vi.stubGlobal('document', undefined);
    const ssrTheme = createSvadminEChartsTheme('auto');
    expect(ssrTheme.color[0]).toBe(SVADMIN_CHART_PALETTE[0]);
    vi.unstubAllGlobals();

    const { component } = render(EChart, {
      props: {
        option: createLineOption({
          categories: ['A', 'B'],
          series: [{ name: 'Metric', data: [10, 20] }],
        }),
        renderer: 'svg',
        height: 200,
        initOptions: { width: 400, height: 200 },
        echartsModules: [LineChart, GridComponent, TooltipComponent, SVGRenderer],
      },
    });

    const instance = component.getInstance();
    expect(instance).toBeTruthy();

    document.documentElement.classList.add('dark');
    await Promise.resolve();
    await new Promise((r) => setTimeout(r, 10));
    expect(Boolean(instance?.isDisposed())).toBe(false);
    expect(component.exportDataURL({ type: 'svg' })).toContain('data:image/svg+xml');
  });
});
