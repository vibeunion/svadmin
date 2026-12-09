import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  BidirectionalBarChart,
  BoxPlotChart,
  BulletChart,
  CandlestickChart,
  FacetChart,
  LayerDualAxesChart,
  LayerRadarChart,
  LayerScatterChart,
  LiquidChart,
  MarimekkoChart,
  PictorialBarChart,
  PieChart,
  RadialBarChart,
  SankeyChart,
  SunburstChart,
  TreemapChart,
  ViolinChart,
  WordCloudChart,
  chartMessages,
  createBoxplotOption,
  createCalendarOption,
  createCandlestickOption,
  createGraphOption,
  createMapOption,
  createParallelOption,
  createPictorialBarOption,
  createSankeyOption,
  createSunburstOption,
  createTreemapOption,
} from './index.js';
import ChartDataZoomSlider from './components/ChartDataZoomSlider.svelte';
import { resolveCanvasColor } from './components/chart-decimation.js';
import { EChart, optionNeedsExtendedRegistration, renderEChartToSVGString } from './echarts/index.js';
import { LayerBarChart, LayerChartContainer } from './layerchart/index.js';

afterEach(() => {
  cleanup();
  document.documentElement.removeAttribute('dir');
  vi.unstubAllGlobals();
});

describe('Wave R7-3 @svadmin/charts upgrades', () => {
  it('supports all 17 core locales in chartMessages including he-IL', () => {
    const locales = [
      'zh-CN', 'en', 'zh-TW', 'ja-JP', 'ko-KR', 'ar-EG', 'de-DE', 'fr-FR',
      'es-ES', 'pt-BR', 'ru-RU', 'it-IT', 'nl-NL', 'vi-VN', 'th-TH', 'id-ID', 'he-IL',
    ];
    for (const loc of locales) {
      const msg = chartMessages(loc);
      expect(msg.empty.length).toBeGreaterThan(0);
      expect(msg.retry.length).toBeGreaterThan(0);
      expect(msg.exportCsv.length).toBeGreaterThan(0);
    }
    expect(chartMessages('he-IL').empty).toBe('אין נתוני תרשים');
    expect(chartMessages('zh-TW').empty).toBe('暫無圖表資料');
  });

  it('provides all 10 extended ECharts presets and extended series detection', () => {
    const opts = [
      createCandlestickOption({ categories: ['D1'], data: [[10, 12, 9, 13]] }),
      createBoxplotOption({ categories: ['A'], series: [{ name: 'S1', data: [[1, 2, 3, 4, 5]] }] }),
      createSankeyOption({ nodes: [{ name: 'A' }, { name: 'B' }], links: [{ source: 'A', target: 'B', value: 10 }] }),
      createTreemapOption({ data: [{ name: 'Root', value: 10 }] }),
      createSunburstOption({ data: [{ name: 'Root', value: 10 }] }),
      createGraphOption({ nodes: [{ name: 'N1' }, { name: 'N2' }], links: [{ source: 'N1', target: 'N2' }] }),
      createParallelOption({ axes: [{ dim: 0, name: 'X' }], data: [[1]] }),
      createMapOption({ map: 'world', data: [{ name: 'CN', value: 50 }] }),
      createCalendarOption({ range: '2026', data: [['2026-01-01', 5]] }),
      createPictorialBarOption({ categories: ['A'], series: [{ name: 'S', data: [12] }] }),
    ];

    expect(opts).toHaveLength(10);
    expect(optionNeedsExtendedRegistration(opts[0])).toBe(true);
    expect(optionNeedsExtendedRegistration(opts[9])).toBe(true);
    expect(optionNeedsExtendedRegistration({ series: [{ type: 'effectScatter', data: [] }] })).toBe(true);
    expect(optionNeedsExtendedRegistration({ series: [{ type: 'themeRiver', data: [] }] })).toBe(true);
    expect(optionNeedsExtendedRegistration({ series: [{ type: 'custom', data: [] }] })).toBe(true);
    expect(optionNeedsExtendedRegistration({ series: [{ type: 'line', data: [1, 2] }] })).toBe(false);
  });

  it('renders EChart chrome (title, description, bordered, loading state, SVG fallback string)', () => {
    const { container, getByText } = render(EChart, {
      props: {
        title: 'Revenue Trend',
        description: 'Last 7 days',
        bordered: true,
        dir: 'rtl',
        loading: true,
        renderer: 'svg',
        locale: 'en',
        option: createPictorialBarOption({ categories: ['A'], series: [{ name: 'S', data: [10] }] }),
      },
    });
    expect(getByText('Revenue Trend')).toBeTruthy();
    expect(getByText('Last 7 days')).toBeTruthy();
    expect(container.querySelector('[data-svadmin-component="EChart"]')?.getAttribute('dir')).toBe('rtl');
    expect(container.querySelector('[data-chart-loading]')).toBeTruthy();

    const svgStr = renderEChartToSVGString({
      option: createCandlestickOption({ categories: ['D1'], data: [[10, 12, 9, 13]] }),
      width: 320,
      height: 180,
    });
    expect(svgStr).toContain('<svg');
  });

  it('resolves 10-color enterprise palette fallbacks for chart-6..10 tokens', () => {
    expect(resolveCanvasColor('var(--chart-6)')).toBe('rgb(52, 145, 250)');
    expect(resolveCanvasColor('var(--chart-10)')).toBe('rgb(217, 26, 217)');
  });

  it('renders new LayerChart wrappers (Scatter, Radar, DualAxes, horizontal Bar, and ARIA brush container)', () => {
    const brushView = render(LayerChartContainer, {
      props: {
        title: 'Sales Overview',
        data: [{ label: 'A', value: 1 }, { label: 'B', value: 2 }, { label: 'C', value: 3 }],
        showBrush: true,
        brushRange: [0, 1],
        loading: false,
      },
    });
    const region = brushView.container.querySelector('[role="region"]');
    expect(region?.getAttribute('aria-label')).toBe('Sales Overview');
    expect(brushView.container.querySelector('[data-chart-slider]')).toBeTruthy();

    const hBar = render(LayerBarChart, {
      props: {
        data: [{ label: 'Q1', value: 40 }, { label: 'Q2', value: 80 }],
        horizontal: true,
        dir: 'rtl',
        ssr: true,
      },
    });
    expect(hBar.container.querySelector('[data-svadmin-component="LayerBarChart"]')).toBeTruthy();

    const scatter = render(LayerScatterChart, {
      props: { data: [{ x: 10, y: 20, label: 'P1' }], ssr: true },
    });
    expect(scatter.container.querySelector('[data-svadmin-component="LayerScatterChart"]')).toBeTruthy();

    const radar = render(LayerRadarChart, {
      props: {
        data: [
          { label: 'Speed', a: 80, b: 60 },
          { label: 'Scale', a: 70, b: 90 },
          { label: 'Reliability', a: 95, b: 85 },
        ],
        ssr: true,
      },
    });
    expect(radar.container.querySelector('[data-svadmin-component="LayerRadarChart"]')).toBeTruthy();

    const dual = render(LayerDualAxesChart, {
      props: {
        data: [{ label: 'Jan', revenue: 120, margin: 18 }, { label: 'Feb', revenue: 180, margin: 24 }],
        leftKey: 'revenue',
        rightKey: 'margin',
        ssr: true,
      },
    });
    expect(dual.container.querySelector('[data-svadmin-component="LayerDualAxesChart"]')).toBeTruthy();
  });

  it('forwards onretry across PieChart and adds showExport/data-table across the 8 charts', async () => {
    const onretry = vi.fn();
    const pieErr = render(PieChart, { props: { data: [], error: 'Load failed', onretry, locale: 'en' } });
    await fireEvent.click(pieErr.getByText('Retry'));
    expect(onretry).toHaveBeenCalledTimes(1);

    const exportCharts = [
      render(TreemapChart, { props: { data: { name: 'All', children: [{ name: 'A', value: 20 }] }, showExport: true, locale: 'en' } }),
      render(BulletChart, { props: { data: [{ label: 'KPI', value: 75, target: 90, max: 100 }], showExport: true, locale: 'en' } }),
      render(RadialBarChart, { props: { data: [{ label: 'KPI', value: 75 }], showExport: true, locale: 'en' } }),
      render(BidirectionalBarChart, { props: { data: [{ label: 'Q1', leftValue: 30, rightValue: 12 }], showExport: true, locale: 'en' } }),
      render(ViolinChart, { props: { data: [{ label: 'G1', values: [1, 2, 3, 4, 5] }], showExport: true, locale: 'en' } }),
      render(MarimekkoChart, { props: { data: [{ label: 'M1', segments: [{ series: 'S1', value: 10 }] }], showExport: true, locale: 'en' } }),
      render(LiquidChart, { props: { percent: 0.65, showExport: true, locale: 'en' } }),
      render(FacetChart, { props: { data: [{ facet: 'F1', points: [{ label: 'A', value: 10 }, { label: 'B', value: 20 }] }], showExport: true, locale: 'en' } }),
    ];
    for (const view of exportCharts) {
      expect(view.container.querySelector('[data-chart-export-toolbar]')).toBeTruthy();
      expect(view.container.querySelector('[data-chart-sr-table], [data-chart-data-table]')).toBeTruthy();
    }
  });

  it('deepens TreemapChart, SunburstChart, WordCloudChart, CandlestickChart, BoxPlotChart, SankeyChart, and ChartDataZoomSlider', async () => {
    // Treemap drilldown + reset breadcrumb
    const tree = render(TreemapChart, {
      props: {
        data: {
          name: 'All',
          children: [
            { name: 'Cloud', children: [{ name: 'Compute', value: 60 }, { name: 'Storage', value: 40 }] },
            { name: 'Edge', value: 30 },
          ],
        },
        locale: 'en',
      },
    });
    await fireEvent.click(tree.getByRole('button', { name: /Cloud/ }));
    expect(tree.container.querySelector('[data-treemap-breadcrumb]')).toBeTruthy();
    await fireEvent.click(tree.getByRole('button', { name: 'All' }));
    expect(tree.container.querySelector('[data-treemap-breadcrumb]')).toBeNull();

    // Sunburst drilldown + reset
    const sun = render(SunburstChart, {
      props: {
        data: { name: 'Root', children: [{ name: 'Cloud', children: [{ name: 'API', value: 50 }] }] },
        locale: 'en',
      },
    });
    const slice = sun.container.querySelector('path[role="button"]');
    if (slice) await fireEvent.click(slice);
    expect(sun.container.querySelector('[data-sunburst-breadcrumb]')).toBeTruthy();

    // WordCloud rotations + onSelect
    const onWordSelect = vi.fn();
    const wc = render(WordCloudChart, {
      props: {
        words: [{ text: 'Svelte', weight: 10 }, { text: 'Charts', weight: 6 }],
        rotations: [-30, 0, 30],
        onSelect: onWordSelect,
      },
    });
    await fireEvent.click(wc.getByRole('button', { name: /Svelte/ }));
    expect(onWordSelect).toHaveBeenCalledWith(expect.objectContaining({ text: 'Svelte' }));

    // Candlestick Y ticks + onSelect
    const onCandle = vi.fn();
    const candle = render(CandlestickChart, {
      props: {
        data: [{ date: 'D1', open: 100, high: 120, low: 95, close: 112 }],
        onSelect: onCandle,
      },
    });
    expect(candle.container.querySelectorAll('line').length).toBeGreaterThanOrEqual(4);
    await fireEvent.click(candle.getByRole('button', { name: /D1/ }));
    expect(onCandle).toHaveBeenCalledTimes(1);

    // BoxPlot horizontal + multi-series + mean diamond + onSelect
    const onBoxSelect = vi.fn();
    const box = render(BoxPlotChart, {
      props: {
        horizontal: true,
        series: [
          { name: 'Alpha', data: [{ label: 'Q1', values: [10, 20, 30, 40, 50] }] },
          { name: 'Beta', data: [{ label: 'Q1', values: [15, 25, 35, 45, 55] }] },
        ],
        onSelect: onBoxSelect,
      },
    });
    expect(box.container.querySelectorAll('polygon').length).toBe(2);
    const boxBtn = box.container.querySelector('g[role="button"]');
    if (boxBtn) await fireEvent.click(boxBtn);
    expect(onBoxSelect).toHaveBeenCalledTimes(1);

    // Sankey nodeAlign + onSelectLink + RTL
    const onLinkSelect = vi.fn();
    const sankey = render(SankeyChart, {
      props: {
        data: { nodes: [{ id: 'a', label: 'Src' }, { id: 'b', label: 'Dst' }], links: [{ source: 'a', target: 'b', value: 40 }] },
        nodeAlign: 'left',
        dir: 'rtl',
        onSelectLink: onLinkSelect,
      },
    });
    const linkEl = sankey.container.querySelector('path[role="button"]');
    expect(linkEl).toBeTruthy();
    if (linkEl) await fireEvent.click(linkEl);
    expect(onLinkSelect).toHaveBeenCalledTimes(1);

    // ChartDataZoomSlider RTL ArrowRight reduces index
    const onRangeChange = vi.fn();
    const slider = render(ChartDataZoomSlider, {
      props: {
        totalCount: 10,
        range: [2, 8],
        dir: 'rtl',
        onChange: onRangeChange,
      },
    });
    const startThumb = slider.container.querySelector('[data-zoom-window]');
    expect(startThumb).toBeTruthy();
    if (startThumb) await fireEvent.keyDown(startThumb, { key: 'ArrowRight' });
    expect(onRangeChange).toHaveBeenCalledWith([1, 7]);
  });

  it('renders standalone PictorialBarChart in vertical and horizontal RTL modes with selection', async () => {
    const onSelect = vi.fn();
    const view = render(PictorialBarChart, {
      props: {
        data: [
          { label: 'Desktop', value: 120, symbol: 'circle' },
          { label: 'Mobile', value: 90, symbol: 'diamond' },
        ],
        horizontal: true,
        dir: 'rtl',
        showExport: true,
        locale: 'en',
        onSelect,
      },
    });
    expect(view.container.querySelector('[data-svadmin-component="PictorialBarChart"]')).toBeTruthy();
    expect(view.container.querySelectorAll('circle').length).toBeGreaterThan(0);
    expect(view.container.querySelectorAll('polygon').length).toBeGreaterThan(0);
    await fireEvent.click(view.getByRole('button', { name: /Desktop/ }));
    expect(onSelect).toHaveBeenCalledWith(expect.objectContaining({ label: 'Desktop', value: 120 }));
  });
});
