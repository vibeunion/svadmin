import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  AnnotationLine,
  Axis,
  Bars,
  Brush,
  Chart,
  ClipPath,
  Grid,
  LayerAreaChart,
  LayerBarChart,
  LayerChartContainer,
  LayerChartLegend,
  LayerChartTooltip,
  LayerLineChart,
  LayerPieChart,
  Svg,
  Threshold,
  buildLayerChartCssVars,
  createLayerChartConfig,
  detectDarkScheme,
  resolveLayerChartColor,
  toChartConfig,
  toLayerChartConfig,
} from './index.js';

afterEach(() => {
  cleanup();
  document.documentElement.classList.remove('dark', 'light');
  document.documentElement.removeAttribute('data-color-scheme');
  document.documentElement.removeAttribute('data-theme');
  vi.unstubAllGlobals();
});

describe('@svadmin/charts/layerchart', () => {
  it('exposes curated + extended LayerChart v2 primitives and config bridge helpers', () => {
    expect(Chart).toBeDefined();
    expect(Svg).toBeDefined();
    expect(Axis).toBeDefined();
    expect(Grid).toBeDefined();
    expect(Bars).toBeDefined();
    expect(Brush).toBeDefined();
    expect(ClipPath).toBeDefined();
    expect(Threshold).toBeDefined();
    expect(AnnotationLine).toBeDefined();

    const cfg = createLayerChartConfig({
      revenue: { label: 'Revenue', theme: { light: '#165DFF', dark: '#3C7EFF' } },
      cost: { label: 'Cost', color: '#14C9C9' },
    });
    expect(resolveLayerChartColor(cfg, 'revenue', 0, false)).toBe('#165DFF');
    expect(resolveLayerChartColor(cfg, 'revenue', 0, true)).toBe('#3C7EFF');
    expect(resolveLayerChartColor(cfg, 'cost', 1, true)).toBe('#14C9C9');

    const vars = buildLayerChartCssVars(cfg, false);
    expect(vars['--color-revenue']).toBe('#165DFF');
    expect(vars['--color-cost']).toBe('#14C9C9');

    const bridged = toChartConfig(cfg);
    expect(bridged['revenue']?.theme).toEqual({ light: '#165DFF', dark: '#3C7EFF' });
    expect(toLayerChartConfig(bridged)['cost']?.color).toBe('#14C9C9');
  });

  it('generates collision-free $props.id() chart/gradient/clip IDs and syncs dark mode via data-theme and prefers-color-scheme', async () => {
    const config = createLayerChartConfig({
      desktop: { label: 'Desktop', theme: { light: '#165DFF', dark: '#3C7EFF' } },
      mobile: { label: 'Mobile', color: '#14C9C9' },
    });

    const body = createRawSnippet(() => ({
      render: () => '<div data-testid="lc-child">Chart Body</div>',
    }));

    const first = render(LayerChartContainer, {
      props: { config, height: 240, children: body },
    });
    const second = render(LayerChartContainer, {
      props: { config, height: 240, children: body },
    });

    const root1 = first.container.querySelector<HTMLElement>('[data-svadmin-component="LayerChartContainer"]');
    const root2 = second.container.querySelector<HTMLElement>('[data-svadmin-component="LayerChartContainer"]');
    expect(root1?.getAttribute('data-chart')).toBeTruthy();
    expect(root2?.getAttribute('data-chart')).toBeTruthy();
    expect(root1?.getAttribute('data-chart')).not.toBe(root2?.getAttribute('data-chart'));

    expect(root1?.classList.contains('lc-root-container')).toBe(true);
    expect(root1?.style.getPropertyValue('--color-desktop')).toBe('#165DFF');
    expect(root1?.style.getPropertyValue('--color-mobile')).toBe('#14C9C9');

    document.documentElement.setAttribute('data-theme', 'dark');
    await Promise.resolve();
    await new Promise((r) => setTimeout(r, 10));
    expect(root1?.getAttribute('data-color-scheme')).toBe('dark');
    expect(root1?.getAttribute('data-theme')).toBe('dark');
    expect(root1?.style.getPropertyValue('--color-desktop')).toBe('#3C7EFF');

    document.documentElement.removeAttribute('data-theme');
    let prefersDark = false;
    const listeners: Array<() => void> = [];
    vi.stubGlobal('matchMedia', vi.fn(() => ({
      get matches() {
        return prefersDark;
      },
      media: '(prefers-color-scheme: dark)',
      addEventListener: (_e: string, fn: () => void) => listeners.push(fn),
      removeEventListener: vi.fn(),
    })));
    expect(detectDarkScheme()).toBe(false);
    prefersDark = true;
    expect(detectDarkScheme()).toBe(true);
  });

  it('renders localized LayerChartTooltip bridged to ChartTooltipContent and LayerChartLegend with toggles', async () => {
    const { container: loadingDom } = render(LayerChartContainer, {
      props: { loading: true, height: 180 },
    });
    expect(loadingDom.querySelector('[data-chart-loading]')).toBeTruthy();

    const config = createLayerChartConfig({
      orders: { label: 'Orders', color: '#165DFF' },
      refunds: { label: 'Refunds', color: '#14C9C9' },
    });
    const { container: tipDom } = render(LayerChartTooltip, {
      props: {
        data: { label: 'Mon', orders: 1420 },
        config,
        locale: 'en-US',
      },
    });
    const tip = tipDom.querySelector('[data-svadmin-component="LayerChartTooltip"]');
    expect(tip?.querySelector('[data-slot="chart-tooltip-content"]')).toBeTruthy();
    expect(tip?.textContent).toContain('Mon');
    expect(tip?.textContent).toContain('Orders');
    expect(tip?.textContent).toContain('1,420');

    const onToggle = vi.fn();
    const { container: legendDom } = render(LayerChartLegend, {
      props: { config, onToggle, locale: 'zh-CN' },
    });
    const legendBtn = legendDom.querySelector<HTMLButtonElement>('[data-legend-item="orders"]');
    expect(legendBtn).toBeTruthy();
    if (legendBtn) await fireEvent.click(legendBtn);
    expect(onToggle).toHaveBeenCalledWith('orders');
  });

  it('renders real LayerChart v2 <Chart> SVG DOM across preset wrapper components', async () => {
    const cartesianData = [
      { label: 'Mon', revenue: 120, cost: 80 },
      { label: 'Tue', revenue: 180, cost: 95 },
      { label: 'Wed', revenue: 210, cost: 110 },
    ];
    const config = createLayerChartConfig({
      revenue: { label: 'Revenue', theme: { light: '#165DFF', dark: '#3C7EFF' } },
      cost: { label: 'Cost', color: '#14C9C9' },
    });

    const areaView = render(LayerAreaChart, {
      props: { data: cartesianData, config, width: 420, height: 220, ssr: true },
    });
    const areaSvg = areaView.container.querySelector('[data-svadmin-component="LayerAreaChart"] svg');
    expect(areaSvg).toBeTruthy();
    expect(areaSvg?.querySelectorAll('path').length).toBeGreaterThanOrEqual(2);
    expect(areaSvg?.querySelector('linearGradient')).toBeTruthy();

    const barView = render(LayerBarChart, {
      props: { data: cartesianData, config, width: 420, height: 220, ssr: true },
    });
    const barSvg = barView.container.querySelector('[data-svadmin-component="LayerBarChart"] svg');
    expect(barSvg).toBeTruthy();
    expect(barSvg?.querySelectorAll('rect').length).toBeGreaterThanOrEqual(3);

    const lineView = render(LayerLineChart, {
      props: { data: cartesianData, config, width: 420, height: 220, ssr: true },
    });
    const lineSvg = lineView.container.querySelector('[data-svadmin-component="LayerLineChart"] svg');
    expect(lineSvg).toBeTruthy();
    expect(lineSvg?.querySelectorAll('circle').length).toBeGreaterThanOrEqual(3);

    const pieView = render(LayerPieChart, {
      props: {
        data: [
          { label: 'Direct', value: 65, color: '#165DFF' },
          { label: 'Partner', value: 35, color: '#14C9C9' },
        ],
        width: 320,
        height: 220,
        ssr: true,
      },
    });
    const pieSvg = pieView.container.querySelector('[data-svadmin-component="LayerPieChart"] svg');
    expect(pieSvg).toBeTruthy();
    expect(pieSvg?.querySelectorAll('path').length).toBeGreaterThanOrEqual(2);
  });

  it('supports dark color mode, grouped & stacked bars, stacked areas, markLine, and enhanced LayerChartContainer', async () => {
    document.documentElement.setAttribute('data-theme', 'dark');
    const cartesianData = [
      { label: 'Jan', a: 50, b: 30 },
      { label: 'Feb', a: 80, b: 40 },
    ];
    const config = createLayerChartConfig({
      a: { label: 'Series A', theme: { light: '#111111', dark: '#EEEEEE' } },
      b: { label: 'Series B', theme: { light: '#222222', dark: '#DDDDDD' } },
    });

    const onSelect = vi.fn();
    const stackedBarView = render(LayerBarChart, {
      props: {
        data: cartesianData,
        config,
        stacked: true,
        width: 400,
        height: 220,
        markLine: [{ value: 100, label: 'Quota' }],
        onSelect,
        ssr: true,
      },
    });
    const barSvg = stackedBarView.container.querySelector('[data-svadmin-component="LayerBarChart"] svg');
    expect(barSvg).toBeTruthy();
    const barFills = Array.from(barSvg?.querySelectorAll('rect') ?? []).map((el) => el.getAttribute('fill'));
    expect(barFills).toContain('#EEEEEE');

    const stackedAreaView = render(LayerAreaChart, {
      props: {
        data: cartesianData,
        config,
        stacked: true,
        width: 400,
        height: 220,
        markLine: [{ value: 90, label: 'Target' }],
        ssr: true,
      },
    });
    expect(stackedAreaView.container.querySelector('[data-svadmin-component="LayerAreaChart"] svg')).toBeTruthy();

    const onretry = vi.fn();
    const containerView = render(LayerChartContainer, {
      props: {
        config,
        title: 'Revenue Telemetry',
        description: 'Monthly run rate',
        bordered: true,
        error: 'Timeout',
        onretry,
        actions: createRawSnippet(() => ({
          render: () => '<button type="button" data-layer-action>Action</button>',
        })),
        children: createRawSnippet(() => ({
          render: () => '<div>Inner</div>',
        })),
      },
    });
    expect(containerView.container.querySelector('[data-layer-action]')).toBeTruthy();
    expect(containerView.container.textContent).toContain('Revenue Telemetry');
    const retryBtn = containerView.container.querySelector('[data-chart-retry]');
    expect(retryBtn).toBeTruthy();
    if (retryBtn) await fireEvent.click(retryBtn);
    expect(onretry).toHaveBeenCalledTimes(1);
  });
});
