import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { BarChart, LineChart } from 'echarts/charts';
import { GridComponent, LegendComponent, TooltipComponent } from 'echarts/components';
import { SVGRenderer } from 'echarts/renderers';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  EChart,
  SVADMIN_CHART_PALETTE,
  SVADMIN_CHART_PALETTE_DARK,
  createAreaOption,
  createBarOption,
  createComboOption,
  createDonutOption,
  createFunnelOption,
  createGaugeOption,
  createHeatmapOption,
  createHorizontalBarOption,
  createLineOption,
  createPieOption,
  createRadarOption,
  createScatterOption,
  createSvadminEChartsTheme,
  ensureExtendedEChartsRegistered,
  normalizeEChartsColor,
  oklchToRgbString,
  registerDefaultEChartsComponents,
  registerSvadminEChartsTheme,
  renderEChartToSVGString,
  resolveEChartsColorMode,
  resolveSvadminEChartsTokens,
  type EChartsNamespaceLike,
  type EChartsType,
} from './index.js';

afterEach(() => {
  cleanup();
  document.documentElement.classList.remove('dark', 'light');
  document.documentElement.removeAttribute('data-color-scheme');
  document.documentElement.removeAttribute('data-theme');
  document.documentElement.style.removeProperty('--color-chart-1');
  document.documentElement.style.removeProperty('--primary');
  vi.unstubAllGlobals();
});

describe('@svadmin/charts/echarts', () => {
  it('builds light and dark themes and registers them with an ECharts instance', () => {
    const light = createSvadminEChartsTheme('light');
    const dark = createSvadminEChartsTheme('dark');

    expect(light.color[0]).toBe(SVADMIN_CHART_PALETTE[0]);
    expect(dark.color[0]).toBe('#3C7EFF');
    expect(light.tooltip.backgroundColor).not.toBe(dark.tooltip.backgroundColor);
    expect(light.grid.outerBoundsMode ?? (light.grid.containLabel ? 'same' : undefined)).toBe('same');

    const registerTheme = vi.fn();
    registerSvadminEChartsTheme({ registerTheme }, 'svadmin-custom', 'dark');
    expect(registerTheme).toHaveBeenCalledWith('svadmin-custom', expect.objectContaining({ color: dark.color }));
  });

  it('normalizes oklch() CSS Color 4 tokens into Canvas-compatible rgb/rgba strings', () => {
    const blue = oklchToRgbString('oklch(0.55 0.22 260)');
    expect(blue).toMatch(/^rgb\(\d{1,3}, \d{1,3}, \d{1,3}\)$/);

    const withAlpha = oklchToRgbString('oklch(65% 0.18 145deg / 50%)');
    expect(withAlpha).toMatch(/^rgba\(\d{1,3}, \d{1,3}, \d{1,3}, 0\.5\)$/);

    expect(normalizeEChartsColor('oklch(0.6 0.2 30)')).toMatch(/^rgb\(/);
    expect(normalizeEChartsColor('#165DFF')).toBe('#165DFF');
    expect(oklchToRgbString('not-a-color')).toBeNull();

    document.documentElement.style.setProperty('--color-chart-1', 'oklch(0.58 0.21 255)');
    const tokens = resolveSvadminEChartsTokens('light');
    expect(tokens.palette[0]).toMatch(/^rgb\(\d{1,3}, \d{1,3}, \d{1,3}\)$/);
  });

  it('creates all preset options including horizontal bar borderRadius, area, donut, funnel, gauge, heatmap, and scatter', () => {
    const line = createLineOption({
      categories: ['Mon', 'Tue'],
      series: [{ name: 'Visits', data: [120, 180], area: true }],
    });
    expect(line).toMatchObject({
      tooltip: { trigger: 'axis' },
      xAxis: { type: 'category', data: ['Mon', 'Tue'] },
    });

    const area = createAreaOption({
      categories: ['Mon', 'Tue'],
      series: [{ name: 'Traffic', data: [50, 80] }],
    });
    expect((area['series'] as Array<Record<string, unknown>>)[0]).toMatchObject({
      type: 'line',
      areaStyle: { opacity: 0.16 },
    });

    const hBar = createHorizontalBarOption({
      categories: ['NA', 'EMEA'],
      series: [{ name: 'Deals', data: [42, 31] }],
    });
    expect(hBar).toMatchObject({
      yAxis: { type: 'category', data: ['NA', 'EMEA'] },
    });
    expect((hBar['series'] as Array<{ itemStyle?: unknown }>)[0]?.itemStyle).toMatchObject({
      borderRadius: [0, 4, 4, 0],
    });

    const vBar = createBarOption({
      categories: ['A', 'B'],
      series: [{ name: 'Count', data: [10, 20] }],
    });
    expect((vBar['series'] as Array<{ itemStyle?: unknown }>)[0]?.itemStyle).toMatchObject({
      borderRadius: [4, 4, 0, 0],
    });

    const pie = createPieOption({
      data: [{ name: 'Direct', value: 60 }, { name: 'Partner', value: 40 }],
      donut: true,
    });
    expect(Array.isArray(pie['series'])).toBe(true);

    const donut = createDonutOption({
      data: [{ name: 'Cloud', value: 70 }, { name: 'OnPrem', value: 30 }],
    });
    expect((donut['series'] as Array<{ radius?: unknown }>)[0]?.radius).toEqual(['50%', '74%']);

    const radar = createRadarOption({
      indicators: [{ name: 'Speed', max: 100 }, { name: 'Scale', max: 100 }],
      series: [{ name: 'Q1', value: [80, 90] }],
    });
    expect(radar).toMatchObject({
      radar: { indicator: [{ name: 'Speed', max: 100 }, { name: 'Scale', max: 100 }] },
    });

    const funnel = createFunnelOption({
      data: [{ name: 'Visit', value: 1000 }, { name: 'Order', value: 240 }],
    });
    expect((funnel['series'] as Array<{ type?: string }>)[0]?.type).toBe('funnel');

    const gauge = createGaugeOption({ value: 82, unit: '%', name: 'SLA' });
    expect((gauge['series'] as Array<{ type?: string }>)[0]?.type).toBe('gauge');

    const heatmap = createHeatmapOption({
      xLabels: ['00:00', '06:00'],
      yLabels: ['us-east'],
      data: [{ x: '00:00', y: 'us-east', value: 22 }, { x: '06:00', y: 'us-east', value: 41 }],
    });
    expect((heatmap['series'] as Array<{ type?: string; data?: unknown[] }>)[0]?.data).toEqual([
      [0, 0, 22],
      [1, 0, 41],
    ]);

    const scatter = createScatterOption({
      series: [{ name: 'Latency', data: [[10, 42], [20, 68]] }],
      xAxisName: 'RPS',
      yAxisName: 'ms',
    });
    expect((scatter['series'] as Array<{ type?: string }>)[0]?.type).toBe('scatter');
  });

  it('calls setOption exactly once on mount and auto-registers default components without echartsModules', async () => {
    const setOptionSpy = vi.fn();
    const showLoadingSpy = vi.fn();
    const hideLoadingSpy = vi.fn();
    const onSpy = vi.fn();
    const offSpy = vi.fn();
    const resizeSpy = vi.fn();
    const disposeSpy = vi.fn();
    const connectSpy = vi.fn();

    // 模拟 ECharts 5 实例（不含 setTheme 方法），校验无崩溃及单次 setOption
    const fakeE5Instance = {
      setOption: setOptionSpy,
      showLoading: showLoadingSpy,
      hideLoading: hideLoadingSpy,
      on: onSpy,
      off: offSpy,
      resize: resizeSpy,
      dispose: disposeSpy,
      isDisposed: () => false,
      getDataURL: () => 'data:image/png;base64,stub',
      group: '',
    } as unknown as EChartsType;

    const fakeNs: EChartsNamespaceLike = {
      init: vi.fn(() => fakeE5Instance),
      registerTheme: vi.fn(),
      connect: connectSpy,
    };

    const option1 = createLineOption({
      categories: ['Q1', 'Q2'],
      series: [{ name: 'Orders', data: [100, 140] }],
    });

    const { rerender, unmount } = render(EChart, {
      props: {
        option: option1,
        echartsInstance: fakeNs,
        group: 'telemetry-sync',
        events: { mouseover: vi.fn() },
        onLegendSelectChanged: vi.fn(),
        onDataZoom: vi.fn(),
        onBrushSelected: vi.fn(),
      },
    });

    expect(setOptionSpy).toHaveBeenCalledTimes(1);
    expect(connectSpy).toHaveBeenCalledWith('telemetry-sync');
    expect(onSpy).toHaveBeenCalledWith('click', expect.any(Function));
    expect(onSpy).toHaveBeenCalledWith('legendselectchanged', expect.any(Function));
    expect(onSpy).toHaveBeenCalledWith('datazoom', expect.any(Function));
    expect(onSpy).toHaveBeenCalledWith('brushselected', expect.any(Function));
    expect(onSpy).toHaveBeenCalledWith('mouseover', expect.any(Function));

    // 触发 ECharts 5 无 setTheme 时的暗色模式切换，应安全重建实例而非抛出 TypeError
    document.documentElement.setAttribute('data-theme', 'dark');
    await Promise.resolve();
    await new Promise((r) => setTimeout(r, 10));
    expect(disposeSpy).toHaveBeenCalledTimes(1);
    expect(fakeNs.init).toHaveBeenCalledTimes(2);
    expect(setOptionSpy).toHaveBeenCalledTimes(2);

    await rerender({
      option: createBarOption({
        categories: ['Q1', 'Q2'],
        series: [{ name: 'Orders', data: [150, 190] }],
      }),
      echartsInstance: fakeNs,
      group: 'telemetry-sync',
    });
    expect(fakeNs.init).toHaveBeenCalledTimes(2);
    expect(setOptionSpy).toHaveBeenCalledTimes(3);
    unmount();

    // 真实 ECharts 自动注册路径（不传 echartsModules）
    registerDefaultEChartsComponents();
    const { container, component } = render(EChart, {
      props: {
        option: createDonutOption({
          data: [{ name: 'Web', value: 65 }, { name: 'Mobile', value: 35 }],
        }),
        renderer: 'svg',
        height: 220,
        initOptions: { width: 420, height: 220 },
      },
    });
    expect(container.querySelector('svg')).toBeTruthy();
    expect(component.getInstance()).toBeTruthy();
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

  it('renders SSR SVG via renderEChartToSVGString and supports empty/error/loading/a11y table fallback', async () => {
    const svgOutput = renderEChartToSVGString({
      option: createBarOption({
        categories: ['Jan', 'Feb'],
        series: [{ name: 'Revenue', data: [320, 480] }],
      }),
      width: 500,
      height: 260,
      mode: 'dark',
    });
    expect(svgOutput).toContain('<svg');
    expect(svgOutput).toContain('width="500"');
    expect(svgOutput).toContain('height="260"');

    const { container: emptyDom } = render(EChart, {
      props: {
        option: {},
        empty: true,
        emptyText: 'No telemetry records',
        height: 200,
      },
    });
    expect(emptyDom.querySelector('[data-chart-empty]')?.textContent).toContain('No telemetry records');

    const { container: errorDom } = render(EChart, {
      props: {
        option: {},
        error: 'Query timeout',
        height: 200,
      },
    });
    expect(errorDom.querySelector('[data-chart-error]')?.textContent).toContain('Query timeout');

    const { container: a11yDom } = render(EChart, {
      props: {
        option: createLineOption({
          categories: ['Mon', 'Tue'],
          series: [{ name: 'RPS', data: [120, 180] }],
        }),
        renderer: 'svg',
        loading: true,
        ariaLabel: 'Traffic trend chart',
        tableFallback: {
          columns: ['Day', 'RPS'],
          rows: [['Mon', 120], ['Tue', 180]],
        },
        initOptions: { width: 400, height: 200 },
      },
    });
    expect(a11yDom.querySelector('[data-svadmin-component="EChart"]')?.getAttribute('aria-label')).toBe('Traffic trend chart');
    expect(a11yDom.querySelector('[data-chart-loading]')).toBeTruthy();
    expect(a11yDom.querySelector('[data-chart-sr-table]')?.textContent).toContain('180');
  });

  it('syncs theme via data-theme, .dark, and prefers-color-scheme listener with SSR fallback', async () => {
    vi.stubGlobal('document', undefined);
    const ssrTheme = createSvadminEChartsTheme('auto');
    expect(ssrTheme.color[0]).toBe(SVADMIN_CHART_PALETTE[0]);
    vi.unstubAllGlobals();

    const listeners: Array<() => void> = [];
    let prefersDark = false;
    vi.stubGlobal('matchMedia', vi.fn(() => ({
      get matches() {
        return prefersDark;
      },
      media: '(prefers-color-scheme: dark)',
      addEventListener: (_evt: string, fn: () => void) => listeners.push(fn),
      removeEventListener: vi.fn(),
    })));

    expect(resolveEChartsColorMode('auto')).toBe('light');
    prefersDark = true;
    expect(resolveEChartsColorMode('auto')).toBe('dark');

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

    listeners.forEach((fn) => fn());
    document.documentElement.setAttribute('data-theme', 'dark');
    await Promise.resolve();
    await new Promise((r) => setTimeout(r, 10));
    expect(Boolean(instance?.isDisposed())).toBe(false);
    expect(component.exportDataURL({ type: 'svg' })).toContain('data:image/svg+xml');
  });

  it('supports extended ECharts presets (combo, dataZoom, brush, scroll legend), extended registration, and theme-reinit state preservation', async () => {
    expect(new Set(SVADMIN_CHART_PALETTE).size).toBe(10);
    expect(new Set(SVADMIN_CHART_PALETTE_DARK).size).toBe(10);

    const extUseSpy = vi.fn();
    ensureExtendedEChartsRegistered(extUseSpy);
    expect(extUseSpy).toHaveBeenCalledTimes(2);

    const comboOpt = createComboOption({
      categories: ['Jan', 'Feb'],
      yAxisName: 'Volume',
      rightAxisName: 'Rate',
      dataZoom: true,
      brush: true,
      toolbox: true,
      legendScroll: true,
      markLine: { data: [{ type: 'average' }] },
      series: [
        { name: 'Orders', type: 'bar', data: [100, 140], yAxisIndex: 0 },
        { name: 'Conversion', type: 'line', data: [12, 18], yAxisIndex: 1 },
      ],
    });
    expect(Array.isArray(comboOpt['yAxis'])).toBe(true);
    expect((comboOpt['legend'] as { type?: string }).type).toBe('scroll');
    expect(Array.isArray(comboOpt['dataZoom'])).toBe(true);
    expect(comboOpt['brush']).toBeTruthy();
    expect(comboOpt['toolbox']).toBeTruthy();

    const setOptionSpy = vi.fn();
    const handlers: Record<string, (p: unknown) => void> = {};
    const fakeInstance = {
      setOption: setOptionSpy,
      showLoading: vi.fn(),
      hideLoading: vi.fn(),
      on: (ev: string, fn: (p: unknown) => void) => { handlers[ev] = fn; },
      off: vi.fn(),
      resize: vi.fn(),
      dispose: vi.fn(),
      getOption: () => ({
        legend: [{ selected: { Orders: false, Conversion: true } }],
        dataZoom: [{ start: 20, end: 80 }],
      }),
      group: '',
    } as unknown as EChartsType;

    const fakeNs: EChartsNamespaceLike = {
      init: vi.fn(() => fakeInstance),
      registerTheme: vi.fn(),
    };

    const { rerender, unmount } = render(EChart, {
      props: {
        option: comboOpt,
        echartsInstance: fakeNs,
        showExport: true,
      },
    });
    expect(setOptionSpy).toHaveBeenCalledTimes(1);

    // Trigger dark-mode reinit without setTheme -> state is preserved
    document.documentElement.setAttribute('data-theme', 'dark');
    await Promise.resolve();
    await new Promise((r) => setTimeout(r, 10));
    expect(setOptionSpy).toHaveBeenCalledTimes(2);
    const secondOpt = setOptionSpy.mock.calls[1]?.[0] as {
      legend?: { selected?: Record<string, boolean> };
      dataZoom?: Array<{ start?: number; end?: number }>;
    };
    expect(secondOpt.legend?.selected).toEqual({ Orders: false, Conversion: true });
    expect(secondOpt.dataZoom?.[0]).toMatchObject({ start: 20, end: 80 });
    unmount();

    const onretry = vi.fn();
    const errView = render(EChart, {
      props: { option: comboOpt, error: 'Load failed', onretry },
    });
    const retryBtn = errView.container.querySelector('[data-chart-retry]');
    expect(retryBtn).toBeTruthy();
    if (retryBtn) await fireEvent.click(retryBtn);
    expect(onretry).toHaveBeenCalledTimes(1);
    void rerender;
  });
});
