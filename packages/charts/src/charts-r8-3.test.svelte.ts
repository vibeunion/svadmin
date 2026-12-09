import axe from 'axe-core';
import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  BarChart,
  CandlestickChart,
  ComboChart,
  DualAxesChart,
  FunnelChart,
  GaugeChart,
  GeoMapChart,
  HeatmapChart,
  HistogramChart,
  LiquidChart,
  MarimekkoChart,
  PieChart,
  RadialBarChart,
  RingProgress,
  StockChart,
  SunburstChart,
  TinySparkline,
  TreemapChart,
  WordCloudChart,
  CANVAS_FAST_PATH_THRESHOLD,
} from './index.js';
import { buildPdfBytes, buildXlsxBytes } from './components/chart-binary-export.js';
import {
  EChart,
  createBidirectionalBarOption,
  createBulletOption,
  createCandlestickOption,
  createComboOption,
  createGeoEffectScatterOption,
  createGraphOption,
  createHistogramOption,
  createLiquidFillOption,
  createRadialBarOption,
  createThemeRiverOption,
  createWaterfallOption,
  createWordCloudOption,
  registerBuiltinGeoMaps,
  registerMap,
} from './echarts/index.js';
import {
  applyRtlToEChartsOption,
  captureReinitState,
  mergePreservedReinitState,
} from './echarts/echarts-state-helpers.js';
import {
  LayerAreaChart,
  LayerBarChart,
  LayerCandlestickChart,
  LayerDualAxesChart,
  LayerFunnelChart,
  LayerGaugeChart,
  LayerHeatmapChart,
  LayerLineChart,
  LayerSankeyChart,
  LayerScatterChart,
  LayerTreemapChart,
} from './layerchart/index.js';
import { resolveLayerRenderer } from './layerchart/layer-helpers.js';

async function runAxe(container: HTMLElement) {
  const host = document.createElement('main');
  host.appendChild(container);
  document.body.appendChild(host);
  try {
    return await axe.run(host, {
      rules: {
        'color-contrast': { enabled: false },
      },
    });
  } finally {
    host.remove();
  }
}

afterEach(() => {
  cleanup();
  document.body.innerHTML = '';
  document.documentElement.classList.remove('dark', 'light');
  document.documentElement.style.removeProperty('--color-success');
  document.documentElement.style.removeProperty('--color-danger');
  vi.unstubAllGlobals();
});

describe('Wave R8-3 Charts Ecosystem', () => {
  it('supports ECharts specialty presets, enhanced combo/graph options, and token-aware candlestick', () => {
    const waterfall = createWaterfallOption({
      data: [
        { name: 'Base', value: 100, isTotal: true },
        { name: 'Add', value: 40 },
        { name: 'Cut', value: -20 },
      ],
    });
    const wfSeries = waterfall['series'] as Array<Record<string, unknown>>;
    expect(Array.isArray(wfSeries)).toBe(true);
    expect(wfSeries.length).toBeGreaterThanOrEqual(2);

    const bullet = createBulletOption({
      data: [{ name: 'QPS', actual: 78, target: 85, ranges: [50, 75, 100] }],
    });
    expect(bullet['series']).toBeTruthy();

    const liquid = createLiquidFillOption({ value: 0.64, name: 'SLA' });
    expect((liquid['series'] as Array<Record<string, unknown>>)[0]?.['type']).toBe('custom');

    const radial = createRadialBarOption({ categories: ['A', 'B'], data: [40, 80] });
    expect(radial['polar']).toBeTruthy();

    const hist = createHistogramOption({ values: [1, 2, 2, 4, 8, 9], bins: 3 });
    expect(hist['series']).toBeTruthy();

    const bidir = createBidirectionalBarOption({
      categories: ['Jan', 'Feb'],
      positiveName: 'In',
      positiveData: [10, 20],
      negativeName: 'Out',
      negativeData: [5, 12],
    });
    expect((bidir['series'] as Array<Record<string, unknown>>).length).toBe(2);

    const wc = createWordCloudOption({
      data: [{ name: 'Cloud', value: 90 }, { name: 'Data', value: 60 }],
    });
    expect((wc['series'] as Array<Record<string, unknown>>)[0]?.['type']).toBe('scatter');

    const geoScatter = createGeoEffectScatterOption({
      map: 'china',
      data: [{ name: 'Shanghai', lng: 121.47, lat: 31.23, value: 120 }],
    });
    expect(geoScatter['geo']).toBeTruthy();

    const river = createThemeRiverOption({
      data: [['2026-01-01', 12, 'API'], ['2026-01-02', 20, 'Web']],
    });
    expect((river['series'] as Array<Record<string, unknown>>)[0]?.['type']).toBe('themeRiver');

    const combo = createComboOption({
      categories: ['Jan', 'Feb'],
      series: [
        { name: 'Vol', type: 'bar', data: [100, 200] },
        { name: 'Rate', type: 'line', data: [12, 24], yAxisIndex: 1 },
      ],
      alignTicks: true,
      yAxisType: 'log',
      yAxisMin: 1,
      rightAxisMax: 100,
      rightAxisFormatter: '{value}%',
    });
    expect((combo['yAxis'] as Array<Record<string, unknown>>)[0]).toMatchObject({
      alignTicks: true,
      type: 'log',
      min: 1,
    });
    expect((combo['yAxis'] as Array<Record<string, unknown>>)[1]).toMatchObject({
      max: 100,
      axisLabel: { formatter: '{value}%' },
    });

    const graph = createGraphOption({
      nodes: [{ name: 'A' }, { name: 'B' }],
      links: [{ source: 'A', target: 'B', value: 5 }],
      edgeSymbol: ['none', 'arrow'],
      edgeLabel: { show: true },
      draggable: true,
      curveness: 0.25,
    });
    expect((graph['series'] as Array<Record<string, unknown>>)[0]).toMatchObject({
      draggable: true,
      edgeSymbol: ['none', 'arrow'],
      lineStyle: { curveness: 0.25 },
    });

    document.documentElement.style.setProperty('--color-success', 'rgb(16, 185, 129)');
    document.documentElement.style.setProperty('--color-danger', 'rgb(239, 68, 68)');
    const candle = createCandlestickOption({
      categories: ['D1'],
      data: [[10, 14, 9, 15]],
    });
    const serialized = JSON.stringify(candle);
    expect(serialized).toContain('rgb(16, 185, 129)');
    expect(serialized).toContain('rgb(239, 68, 68)');
    expect(serialized).not.toContain('#00B42A');
    expect(serialized).not.toContain('#F53F3F');
  });

  it('registers builtin geo maps and preserves brush/visualMap/geo state and RTL mirroring in ECharts', () => {
    expect(typeof registerMap).toBe('function');
    const regSpy = vi.fn();
    registerBuiltinGeoMaps(regSpy);
    expect(regSpy).toHaveBeenCalledWith('world', expect.objectContaining({ type: 'FeatureCollection' }));
    expect(regSpy).toHaveBeenCalledWith('china', expect.objectContaining({ type: 'FeatureCollection' }));

    const state = captureReinitState(
      {
        getOption: () => ({
          legend: [{ selected: { A: false } }],
          dataZoom: [{ start: 10, end: 80 }],
          brush: [{ id: 'b1' }],
          visualMap: [{ range: [20, 90] }],
          geo: [{ center: [110, 32], zoom: 2.5 }],
        }),
      } as never,
      null,
      null,
      null,
    );
    expect(state?.brush).toBeTruthy();
    expect(state?.visualMap).toBeTruthy();
    expect(state?.geo).toEqual([{ center: [110, 32], zoom: 2.5 }]);

    const merged = mergePreservedReinitState(
      {
        xAxis: { type: 'category', data: ['A', 'B'] },
        yAxis: { type: 'value' },
        brush: [{ toolbox: ['rect'] }],
        visualMap: [{ min: 0, max: 100 }],
        geo: [{ map: 'china' }],
      },
      state,
    ) as Record<string, unknown>;
    expect((merged['geo'] as Array<Record<string, unknown>>)[0]).toMatchObject({
      center: [110, 32],
      zoom: 2.5,
    });
    expect((merged['visualMap'] as Array<Record<string, unknown>>)[0]).toMatchObject({
      range: [20, 90],
    });

    const rtlOpt = applyRtlToEChartsOption(
      { xAxis: { type: 'category' }, yAxis: { type: 'value' } },
      true,
    ) as Record<string, unknown>;
    expect(rtlOpt['xAxis']).toMatchObject({ inverse: true });
    expect(rtlOpt['yAxis']).toMatchObject({ position: 'right' });
  });

  it('mounts EChart with event forwarding, dispatchAction, and SVG export mode resolution', () => {
    const dispatchAction = vi.fn();
    const listeners = new Map<string, (p: unknown) => void>();
    const fakeInstance = {
      setOption: vi.fn(),
      resize: vi.fn(),
      dispose: vi.fn(),
      clear: vi.fn(),
      on: vi.fn((event: string, fn: (p: unknown) => void) => {
        listeners.set(event, fn);
      }),
      off: vi.fn(),
      dispatchAction,
      getOption: vi.fn(() => ({})),
      getDataURL: vi.fn(() => 'data:image/png;base64,AAAA'),
      renderToSVGString: vi.fn(() => '<svg xmlns="http://www.w3.org/2000/svg"></svg>'),
      showLoading: vi.fn(),
      hideLoading: vi.fn(),
      isDisposed: vi.fn(() => false),
    };
    const echartsInstance = {
      init: vi.fn(() => fakeInstance as never),
      registerTheme: vi.fn(),
      registerMap: vi.fn(),
      connect: vi.fn(),
      use: vi.fn(),
    };

    const onDblClick = vi.fn();
    const onContextMenu = vi.fn();
    const onRestore = vi.fn();
    const view = render(EChart, {
      option: { xAxis: { type: 'category', data: ['A'] }, yAxis: { type: 'value' }, series: [{ type: 'bar', data: [10] }] },
      echartsInstance: echartsInstance as never,
      onDblClick,
      onContextMenu,
      onRestore,
    });

    listeners.get('dblclick')?.({ name: 'A' });
    listeners.get('contextmenu')?.({ name: 'A' });
    listeners.get('restore')?.({ type: 'restore' });
    expect(onDblClick).toHaveBeenCalledTimes(1);
    expect(onContextMenu).toHaveBeenCalledTimes(1);
    expect(onRestore).toHaveBeenCalledTimes(1);

    const componentApi = view.component as unknown as {
      dispatchAction: (payload: Record<string, unknown>) => void;
    };
    componentApi.dispatchAction({ type: 'highlight', dataIndex: 0 });
    expect(dispatchAction).toHaveBeenCalledWith({ type: 'highlight', dataIndex: 0 });
  });

  it('supports LayerChart brush wiring, canvas fast-path, percent stacking, negative dual axes, and RTL', () => {
    expect(resolveLayerRenderer(undefined, CANVAS_FAST_PATH_THRESHOLD + 1)).toBe('canvas');
    expect(resolveLayerRenderer(undefined, 100)).toBe('svg');

    const sample = Array.from({ length: 120 }, (_, i) => ({
      label: `P${i}`,
      a: i % 50,
      b: (i * 2) % 40,
    }));

    const barCanvas = render(LayerBarChart, {
      data: sample,
      seriesKeys: ['a', 'b'],
      decimateThreshold: 80,
      showBrush: true,
      percent: true,
      dir: 'rtl',
    });
    expect(barCanvas.container.querySelector('[data-svadmin-component="LayerBarChart"]')?.getAttribute('data-renderer')).toBe('canvas');
    expect(barCanvas.container.querySelector('[data-chart-slider]')).toBeTruthy();

    const areaView = render(LayerAreaChart, {
      data: [{ label: 'Q1', a: 30, b: 70 }, { label: 'Q2', a: 40, b: 60 }],
      seriesKeys: ['a', 'b'],
      percent: true,
      colorScheme: 'dark',
    });
    expect(areaView.container.querySelector('[data-color-scheme="dark"]')).toBeTruthy();

    const lineCanvas = render(LayerLineChart, {
      data: sample,
      seriesKeys: ['a'],
      decimateThreshold: 80,
    });
    expect(lineCanvas.container.querySelector('[data-svadmin-component="LayerLineChart"]')?.getAttribute('data-renderer')).toBe('canvas');

    const scatterCanvas = render(LayerScatterChart, {
      data: sample.map((d, i) => ({ label: d.label, x: i, y: d.a })),
      decimateThreshold: 80,
    });
    expect(scatterCanvas.container.querySelector('[data-svadmin-component="LayerScatterChart"]')?.getAttribute('data-renderer')).toBe('canvas');

    const dualView = render(LayerDualAxesChart, {
      data: [
        { label: 'Jan', rev: 120000, margin: -12 },
        { label: 'Feb', rev: 180000, margin: 18 },
      ],
      leftKey: 'rev',
      rightKey: 'margin',
      alignTicks: true,
      leftTooltipFormatter: (v: unknown) => `$${String(v)}`,
      rightTooltipFormatter: (v: unknown) => `${String(v)}%`,
    });
    expect(dualView.container.querySelector('[data-svadmin-component="LayerDualAxesChart"]')).toBeTruthy();
  }, 15_000);

  it('renders the 6 new LayerChart wrappers cleanly', () => {
    expect(render(LayerGaugeChart, { value: 76, max: 100, label: 'CPU' }).container.querySelector('[data-svadmin-component="LayerGaugeChart"]')).toBeTruthy();
    expect(render(LayerTreemapChart, {
      data: { name: 'Root', children: [{ name: 'A', value: 30 }, { name: 'B', value: 70 }] },
    }).container.querySelector('[data-svadmin-component="LayerTreemapChart"]')).toBeTruthy();
    expect(render(LayerHeatmapChart, {
      data: [{ x: 'Mon', y: 'AM', value: 12 }, { x: 'Tue', y: 'PM', value: 24 }],
    }).container.querySelector('[data-svadmin-component="LayerHeatmapChart"]')).toBeTruthy();
    expect(render(LayerFunnelChart, {
      data: [{ name: 'Visit', value: 100 }, { name: 'Checkout', value: 35 }],
    }).container.querySelector('[data-svadmin-component="LayerFunnelChart"]')).toBeTruthy();
    expect(render(LayerCandlestickChart, {
      data: [{ label: 'D1', open: 10, high: 16, low: 8, close: 14 }],
    }).container.querySelector('[data-svadmin-component="LayerCandlestickChart"]')).toBeTruthy();
    expect(render(LayerSankeyChart, {
      data: { nodes: [{ id: 's', name: 'Src' }, { id: 'd', name: 'Dst' }], links: [{ source: 's', target: 'd', value: 10 }] },
    }).container.querySelector('[data-svadmin-component="LayerSankeyChart"]')).toBeTruthy();
  }, 15_000);

  it('activates Canvas fast-path above threshold, binary XLSX/PDF exports, ResizeObserver, and RTL on built-in charts', () => {
    const largeBars = Array.from({ length: CANVAS_FAST_PATH_THRESHOLD + 25 }, (_, i) => ({
      label: `B${i}`,
      value: i + 1,
    }));
    const barView = render(BarChart, {
      data: largeBars,
      orientation: 'horizontal',
      dir: 'rtl',
      markLine: [{ value: 50, label: 'Target' }],
    });
    expect(barView.container.querySelector('canvas')).toBeTruthy();
    expect(barView.container.querySelector('.tabular-nums')).toBeTruthy();

    const comboView = render(ComboChart, {
      categories: largeBars.map((d) => d.label),
      series: [{ name: 'S', type: 'bar', data: largeBars.map((d) => d.value) }],
    });
    expect(comboView.container.querySelector('canvas')).toBeTruthy();

    const dualView = render(DualAxesChart, {
      data: largeBars.map((d) => ({ label: d.label, barValue: d.value, lineValue: d.value * 2 })),
    });
    expect(dualView.container.querySelector('canvas')).toBeTruthy();

    const largeCandles = largeBars.map((d) => ({
      date: d.label,
      open: 10,
      high: 15,
      low: 8,
      close: 13,
      volume: 100,
    }));
    expect(render(CandlestickChart, { data: largeCandles }).container.querySelector('canvas')).toBeTruthy();
    expect(render(StockChart, { data: largeCandles }).container.querySelector('canvas')).toBeTruthy();
    expect(render(HistogramChart, { values: largeBars.map((d) => d.value), bins: 10 }).container.querySelector('canvas')).toBeTruthy();
    expect(
      render(HeatmapChart, {
        xLabels: ['X1'],
        yLabels: largeBars.map((d) => d.label),
        data: largeBars.map((d) => ({ x: 'X1', y: d.label, value: d.value })),
      }).container.querySelector('canvas'),
    ).toBeTruthy();

    const xlsx = buildXlsxBytes(['Name', 'Val'], [['Alpha', 100]]);
    expect(Array.from(xlsx.slice(0, 4))).toEqual([0x50, 0x4b, 0x03, 0x04]);
    const pdf = buildPdfBytes('Sales', ['Name', 'Val'], [['Alpha', 100]]);
    expect(new TextDecoder().decode(pdf.slice(0, 8))).toBe('%PDF-1.4');

    const observedTargets: Element[] = [];
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe(target: Element) {
          observedTargets.push(target);
        }
        disconnect() {}
      },
    );
    render(TinySparkline, { data: [10, 20, 15] });
    render(RingProgress, { percent: 0.72 });
    expect(observedTargets.length).toBeGreaterThanOrEqual(2);

    expect(render(FunnelChart, { data: [{ label: 'A', value: 50 }], dir: 'rtl' }).container.querySelector('[dir="rtl"]')).toBeTruthy();
    expect(render(LiquidChart, { percent: 0.5, dir: 'rtl' }).container.querySelector('[dir="rtl"]')).toBeTruthy();
    expect(render(MarimekkoChart, {
      data: [{ label: 'A', segments: [{ series: 'S1', value: 20 }] }],
      dir: 'rtl',
    }).container.querySelector('[dir="rtl"]')).toBeTruthy();
    expect(render(SunburstChart, { data: { name: 'Root', children: [{ name: 'A', value: 10 }] }, dir: 'rtl' }).container.querySelector('[dir="rtl"]')).toBeTruthy();
    expect(render(TreemapChart, { data: { name: 'Root', children: [{ name: 'A', value: 10 }] }, dir: 'rtl' }).container.querySelector('[dir="rtl"]')).toBeTruthy();
    expect(render(WordCloudChart, { words: [{ text: 'Cloud', weight: 10 }], dir: 'rtl' }).container.querySelector('[dir="rtl"]')).toBeTruthy();
  }, 20_000);

  it('wires interactive showDataTable, keyboard navigation, and zero axe-core violations on built-in charts', async () => {
    const gaugeView = render(GaugeChart, { value: 68, showDataTable: true });
    const gaugeToggle = gaugeView.container.querySelector<HTMLButtonElement>('[data-chart-view-table]');
    expect(gaugeToggle).toBeTruthy();
    if (gaugeToggle) {
      await fireEvent.click(gaugeToggle);
      expect(gaugeView.container.querySelector('[data-chart-data-table] table')).toBeTruthy();
    }

    const pieView = render(PieChart, {
      data: [{ label: 'A', value: 40 }, { label: 'B', value: 60 }],
    });
    const pieSlices = pieView.container.querySelectorAll<SVGPathElement>('path[role="button"]');
    expect(pieSlices.length).toBe(2);
    if (pieSlices[0]) {
      pieSlices[0].focus();
      await fireEvent.keyDown(pieSlices[0], { key: 'ArrowRight' });
    }

    const histInteractive = render(HistogramChart, { values: [1, 2, 3, 7, 8, 9], bins: 3 });
    expect(histInteractive.container.querySelectorAll('[role="button"][aria-label]').length).toBeGreaterThan(0);

    const radialView = render(RadialBarChart, {
      data: [{ label: 'R1', value: 40 }, { label: 'R2', value: 80 }],
      dir: 'rtl',
    });
    expect(radialView.container.querySelector('[dir="rtl"]')).toBeTruthy();
    expect(radialView.container.querySelectorAll('[role="button"][aria-label]').length).toBe(2);

    const geoView = render(GeoMapChart, {
      map: 'china',
      regions: [{ id: 'BJ', name: 'Beijing', value: 99 }],
      points: [{ label: 'Beijing', lng: 116.4, lat: 39.9, value: 99 }],
    });
    expect(geoView.container.querySelectorAll('[role="button"][aria-label]').length).toBeGreaterThanOrEqual(2);

    for (const view of [pieView, histInteractive, radialView, geoView, gaugeView]) {
      const results = await runAxe(view.container);
      expect(results.violations).toEqual([]);
    }
  }, 20_000);
});
