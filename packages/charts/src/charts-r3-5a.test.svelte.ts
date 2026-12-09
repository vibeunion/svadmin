import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  BarChart,
  ComboChart,
  DecompositionTreeChart,
  DualAxesChart,
  FunnelChart,
  GeoMapChart,
  GraphChart,
  HeatmapChart,
  LineChart,
  OrganizationGraph,
  ParallelChart,
  PieChart,
  RadarChart,
  SankeyChart,
  StockChart,
  TinyProgress,
  VennChart,
  exportChartAsCSV,
  exportChartAsSVG,
  renderCanvasPolyline,
  resolveCanvasColor,
} from './index.js';

afterEach(() => cleanup());

describe('Batch R3-5a Canvas color resolution, exports, i18n, and states', () => {
  it('resolves CSS variables via getComputedStyle before assigning Canvas 2D stroke/fill', () => {
    document.documentElement.style.setProperty('--primary', 'rgb(14, 165, 233)');
    document.documentElement.style.setProperty('--chart-2', 'rgb(34, 197, 94)');

    expect(resolveCanvasColor('var(--primary)', document.documentElement)).toBe('rgb(14, 165, 233)');
    expect(resolveCanvasColor('var(--missing-var, var(--chart-2))', document.documentElement)).toBe('rgb(34, 197, 94)');
    expect(resolveCanvasColor('var(--missing-var, #112233)', document.documentElement)).toBe('#112233');

    const assignedStrokes: string[] = [];
    const assignedFills: Array<string | CanvasGradient> = [];
    const mockCtx = {
      save: vi.fn(),
      restore: vi.fn(),
      beginPath: vi.fn(),
      moveTo: vi.fn(),
      lineTo: vi.fn(),
      closePath: vi.fn(),
      stroke: vi.fn(),
      fill: vi.fn(),
      set strokeStyle(val: string) {
        assignedStrokes.push(val);
      },
      set fillStyle(val: string | CanvasGradient) {
        assignedFills.push(val);
      },
      globalAlpha: 1,
      lineWidth: 1,
      lineJoin: 'miter',
      lineCap: 'butt',
    } as unknown as CanvasRenderingContext2D;

    const fakeCanvas = {
      getContext: () => mockCtx,
    } as unknown as HTMLCanvasElement;

    renderCanvasPolyline(fakeCanvas, [{ x: 0, y: 10 }, { x: 20, y: 5 }], 'var(--primary)', 'var(--chart-2)', 30);
    expect(assignedStrokes[0]).toBe('rgb(14, 165, 233)');
    expect(assignedFills[0]).toBe('rgb(34, 197, 94)');
    expect(assignedStrokes[0]?.includes('var(')).toBe(false);

    document.documentElement.style.removeProperty('--primary');
    document.documentElement.style.removeProperty('--chart-2');
  });

  it('exports CSV and resolves SVG CSS variables during export', () => {
    const csv = exportChartAsCSV(['Month', 'Note'], [['Jan', 'Hello, "World"'], ['Feb', 42]], 'test.csv');
    expect(csv).toBe('Month,Note\nJan,"Hello, ""World"""\nFeb,42');

    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('width', '100');
    svg.setAttribute('height', '40');
    const rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
    rect.setAttribute('fill', 'var(--primary)');
    svg.appendChild(rect);

    document.documentElement.style.setProperty('--primary', 'rgb(59, 130, 246)');
    const svgOut = exportChartAsSVG(svg, 'test.svg');
    expect(svgOut).toContain('xmlns="http://www.w3.org/2000/svg"');
    expect(svgOut).toContain('rgb(59, 130, 246)');
    expect(svgOut).not.toContain('var(--primary)');
    document.documentElement.style.removeProperty('--primary');
  });

  it('renders shared loading, error, empty states, localization, and sr-only data tables', () => {
    const loadingView = render(LineChart, { data: [], loading: true, locale: 'zh-CN' });
    expect(loadingView.container.querySelector('[data-chart-loading]')).toBeTruthy();
    expect(loadingView.container.textContent).toContain('图表加载中');
    cleanup();

    const errorView = render(BarChart, { data: [], error: 'Network timeout', locale: 'zh-CN' });
    expect(errorView.container.querySelector('[data-chart-error]')?.textContent).toContain('Network timeout');
    cleanup();

    const emptyView = render(PieChart, { data: [], locale: 'zh-CN' });
    expect(emptyView.container.querySelector('[data-chart-empty]')?.textContent).toContain('暂无图表数据');
    cleanup();

    const radar = render(RadarChart, {
      indicators: [{ name: 'A', max: 10 }, { name: 'B', max: 10 }, { name: 'C', max: 10 }],
      series: [{ name: 'S1', values: [5, 7, 9] }],
    });
    expect(radar.container.querySelector('[data-svadmin-component="RadarChart"]')).toBeTruthy();
    expect(radar.container.querySelector('table.sr-only')).toBeTruthy();
    cleanup();

    const funnel = render(FunnelChart, { data: [{ label: 'Step 1', value: 100 }], locale: 'zh-CN' });
    expect(funnel.container.querySelector('[data-svadmin-component="FunnelChart"]')).toBeTruthy();
    cleanup();

    const heatmap = render(HeatmapChart, { data: [{ x: 'M', y: 'AM', value: 5 }], locale: 'zh-CN' });
    expect(heatmap.container.querySelector('[data-svadmin-component="HeatmapChart"]')).toBeTruthy();
    expect(heatmap.container.textContent).toContain('低');
    expect(heatmap.container.textContent).toContain('高');
  });
});

describe('Batch R3-5a Core interactive features & rewritten visualizations', () => {
  it('supports LineChart slider (>10 pts), legend toggle, export toolbar, pointermove crosshair, and onSelect', async () => {
    const onSelect = vi.fn();
    const categories = Array.from({ length: 14 }, (_, i) => `D${i + 1}`);
    const view = render(LineChart, {
      categories,
      series: [
        { name: 'CPU', data: categories.map((_, i) => 20 + i * 2) },
        { name: 'Mem', data: categories.map((_, i) => 40 + i) },
      ],
      showExport: true,
      onSelect,
    });

    expect(view.container.querySelector('[data-chart-slider]')).toBeTruthy();
    expect(view.container.querySelector('[data-chart-export-toolbar]')).toBeTruthy();
    expect(view.container.querySelector('table.sr-only')).toBeTruthy();

    const memBtn = view.getByRole('button', { name: 'Mem' });
    await fireEvent.click(memBtn);
    expect(memBtn.getAttribute('aria-pressed')).toBe('false');

    const svg = view.container.querySelector('svg');
    if (!svg) throw new Error('Expected svg element');
    await fireEvent.pointerMove(svg, { clientX: 120, clientY: 50 });
    await fireEvent.click(svg);
    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  it('upgrades BarChart with percent mode, background tracks, horizontal orientation, and onSelect', async () => {
    const onSelect = vi.fn();
    const view = render(BarChart, {
      categories: ['Q1', 'Q2'],
      series: [
        { name: 'Cloud', data: [60, 30] },
        { name: 'Edge', data: [40, 70] },
      ],
      percent: true,
      orientation: 'horizontal',
      showBackground: true,
      onSelect,
    });

    const root = view.container.querySelector('[data-svadmin-component="BarChart"]');
    if (!root) throw new Error('Expected BarChart root element');
    expect(root.getAttribute('data-percent')).toBe('true');
    expect(root.getAttribute('data-orientation')).toBe('horizontal');
    expect(root.textContent).toContain('100%');
    const firstBar = view.container.querySelector('rect[role="presentation"]');
    if (!firstBar) throw new Error('Expected bar rect element');
    await fireEvent.click(firstBar);
    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  it('upgrades DualAxesChart with independent left/right Y axes formatting and legend toggles', async () => {
    const view = render(DualAxesChart, {
      data: [
        { label: 'Jan', barValue: 1200, lineValue: 0.42 },
        { label: 'Feb', barValue: 1800, lineValue: 0.58 },
      ],
      leftFormat: (v) => `${v}k`,
      rightFormat: (v) => `${Math.round(v * 100)}%`,
      leftAxisTitle: 'Orders',
      rightAxisTitle: 'Conversion',
    });

    expect(view.container.textContent).toContain('Orders');
    expect(view.container.textContent).toContain('Conversion');
    expect(view.container.textContent).toContain('1800k');
    expect(view.container.querySelectorAll('circle').length).toBe(2);

    const legendButtons = view.container.querySelectorAll('[data-chart-legend] button');
    expect(legendButtons.length).toBe(2);
    const firstLegendBtn = legendButtons[0];
    if (!firstLegendBtn) throw new Error('Expected legend button');
    await fireEvent.click(firstLegendBtn);
    expect(view.container.querySelectorAll('rect').length).toBe(0);
  });

  it('upgrades GeoMapChart with bundled World/China maps, Mercator projection, and zoom/pan', async () => {
    const onSelect = vi.fn();
    const world = render(GeoMapChart, {
      map: 'world',
      projection: 'mercator',
      regions: [{ id: 'AS', name: 'Asia', value: 92 }],
      points: [{ label: 'Tokyo', lng: 139.7, lat: 35.7, value: 80 }],
      onSelect,
    });
    expect(world.container.querySelector('[data-map="world"]')).toBeTruthy();
    expect(world.container.querySelectorAll('path[role="button"]').length).toBeGreaterThanOrEqual(6);
    expect(world.container.querySelectorAll('circle')).toHaveLength(1);
    await fireEvent.click(world.getByRole('button', { name: /Asia/i }));
    expect(onSelect).toHaveBeenCalledTimes(1);
    cleanup();

    const china = render(GeoMapChart, {
      map: 'china',
      regions: [{ id: 'BJ', name: 'Beijing', value: 100 }],
    });
    expect(china.container.querySelector('[data-map="china"]')).toBeTruthy();
    expect(china.container.querySelectorAll('path[role="button"]').length).toBeGreaterThanOrEqual(10);
  });

  it('upgrades StockChart with full-data MA5/MA10/MA20, doji/hollow candles, and volume subchart', () => {
    const data = Array.from({ length: 24 }, (_, i) => ({
      date: `12-${String(i + 1).padStart(2, '0')}`,
      open: i === 5 ? 100 : 100 + i,
      high: 105 + i,
      low: 95 + i,
      close: i === 5 ? 100 : i % 2 === 0 ? 104 + i : 98 + i,
      volume: 1000 + i * 50,
    }));

    const view = render(StockChart, { data, showVolume: true });
    expect(view.container.textContent).toContain('MA5');
    expect(view.container.textContent).toContain('MA10');
    expect(view.container.textContent).toContain('MA20');
    expect(view.container.querySelector('[data-candle-type="doji"]')).toBeTruthy();
    expect(view.container.querySelector('[data-candle-type="bullish"]')).toBeTruthy();
    expect(view.container.querySelector('[data-candle-type="bearish"]')).toBeTruthy();
    expect(view.container.querySelector('[data-chart-slider]')).toBeTruthy();
  });

  it('upgrades DecompositionTreeChart with SVG bezier connectors and percentage progress bars', async () => {
    const view = render(DecompositionTreeChart, {
      root: {
        id: 'root',
        label: 'GMV',
        value: 1000,
        children: [
          { id: 'c1', label: 'Direct', value: 700 },
          { id: 'c2', label: 'Partner', value: 300 },
        ],
      },
    });
    expect(view.container.querySelectorAll('svg path')).toHaveLength(2);
    expect(view.container.querySelectorAll('[role="progressbar"]')).toHaveLength(3);
    const collapseBtn = view.getByRole('button', { name: /Collapse|Expand/i });
    await fireEvent.click(collapseBtn);
    expect(view.container.querySelectorAll('svg path')).toHaveLength(0);
  });

  it('upgrades GraphChart with directional arrow markers, edge labels, and viewport zoom controls', async () => {
    const view = render(GraphChart, {
      data: {
        nodes: [{ id: 'a', label: 'Gateway' }, { id: 'b', label: 'Auth' }],
        links: [{ source: 'a', target: 'b', value: 42, label: '42 req/s' }],
      },
      directed: true,
    });
    expect(view.container.querySelector('marker')).toBeTruthy();
    expect(view.container.textContent).toContain('42 req/s');
    const zoomIn = view.getByRole('button', { name: /Zoom in/i });
    await fireEvent.click(zoomIn);
    expect(view.container.querySelector('svg g')?.getAttribute('transform')).toContain('scale(1.25)');
  });

  it('renders SankeyChart safely with stacked ribbon paths', () => {
    const view = render(SankeyChart, {
      data: {
        nodes: [{ id: 'a', label: 'Source' }, { id: 'b', label: 'Sink' }],
        links: [{ source: 'a', target: 'b', value: 50 }],
      },
    });
    expect(view.container.querySelectorAll('rect')).toHaveLength(2);
    expect(view.container.querySelectorAll('path')).toHaveLength(1);
    expect(view.container.querySelector('table.sr-only')).toBeTruthy();
  });
});

describe('Batch R3-5a 5 New Chart Components', () => {
  it('renders VennChart with sets, overlaps, legend toggle, and onSelect', async () => {
    const onSelect = vi.fn();
    const view = render(VennChart, {
      sets: [
        { sets: ['Web'], label: 'Web', size: 120 },
        { sets: ['Mobile'], label: 'Mobile', size: 90 },
        { sets: ['Web', 'Mobile'], label: 'Both', size: 35 },
      ],
      onSelect,
    });
    expect(view.container.querySelector('[data-svadmin-component="VennChart"]')).toBeTruthy();
    expect(view.container.querySelectorAll('circle[role="button"]')).toHaveLength(2);
    await fireEvent.click(view.getByRole('button', { name: /Web:/i }));
    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  it('renders TinyProgress with progressbar semantics', () => {
    const view = render(TinyProgress, { percent: 0.78, showLabel: true });
    const bar = view.getByRole('progressbar');
    expect(bar.getAttribute('data-svadmin-component')).toBe('TinyProgress');
    expect(bar.getAttribute('aria-valuenow')).toBe('78');
    expect(view.container.textContent).toContain('78.0%');
  });

  it('renders ParallelChart with auto-derived dimensions, polylines, and legend toggle', async () => {
    const view = render(ParallelChart, {
      data: [
        { label: 'Run 1', series: 'Baseline', latency: 120, throughput: 450, cost: 22 },
        { label: 'Run 2', series: 'Tuned', latency: 85, throughput: 680, cost: 18 },
      ],
    });
    expect(view.container.querySelector('[data-svadmin-component="ParallelChart"]')).toBeTruthy();
    expect(view.container.querySelectorAll('line')).toHaveLength(3);
    expect(view.container.querySelectorAll('path')).toHaveLength(2);
    await fireEvent.click(view.getByRole('button', { name: 'Baseline' }));
    expect(view.container.querySelectorAll('path')).toHaveLength(1);
  });

  it('renders OrganizationGraph with vertical/horizontal layouts and collapse toggle', async () => {
    const onSelect = vi.fn();
    const view = render(OrganizationGraph, {
      data: {
        id: 'ceo',
        name: 'Alice',
        title: 'CEO',
        children: [
          { id: 'cto', name: 'Bob', title: 'CTO' },
          { id: 'cfo', name: 'Carol', title: 'CFO' },
        ],
      },
      onSelect,
    });
    expect(view.container.querySelector('[data-svadmin-component="OrganizationGraph"]')).toBeTruthy();
    expect(view.container.querySelectorAll('path')).toHaveLength(2);
    await fireEvent.click(view.getByRole('button', { name: /Alice/i }));
    expect(onSelect).toHaveBeenCalledTimes(1);
    const collapseBtn = view.getByRole('button', { name: /Collapse|Expand/i });
    await fireEvent.click(collapseBtn);
    expect(view.container.querySelectorAll('path')).toHaveLength(0);
  });

  it('renders ComboChart with mixed bar, area, and line series on dual Y-axes', async () => {
    const view = render(ComboChart, {
      categories: ['Jan', 'Feb', 'Mar'],
      series: [
        { name: 'Revenue', type: 'bar', data: [100, 140, 180], yAxis: 'left' },
        { name: 'Forecast', type: 'area', data: [95, 130, 175], yAxis: 'left' },
        { name: 'Margin', type: 'line', data: [0.22, 0.25, 0.29], yAxis: 'right' },
      ],
      leftAxisTitle: 'USD',
      rightAxisTitle: 'Margin %',
      rightFormat: (v) => `${Math.round(v * 100)}%`,
    });
    expect(view.container.querySelector('[data-svadmin-component="ComboChart"]')).toBeTruthy();
    expect(view.container.querySelectorAll('rect').length).toBeGreaterThanOrEqual(3);
    expect(view.container.querySelectorAll('path').length).toBeGreaterThanOrEqual(3);
    expect(view.container.textContent).toContain('USD');
    expect(view.container.textContent).toContain('Margin %');
    await fireEvent.click(view.getByRole('button', { name: 'Revenue' }));
    expect(view.container.querySelectorAll('rect').length).toBe(0);
  });
});
