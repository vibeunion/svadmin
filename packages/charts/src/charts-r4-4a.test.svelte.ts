import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  AreaChart,
  BarChart,
  BoxPlotChart,
  BubbleChart,
  CalendarHeatmapChart,
  CHART_CONFIG_CONTEXT_KEY,
  ChartContainer,
  ChartLegendContent,
  ChartTooltipContent,
  ChordChart,
  FacetChart,
  GeoMapChart,
  LineChart,
  PieChart,
  RadarChart,
  SankeyChart,
  ScatterChart,
  TreemapChart,
  WordCloudChart,
  buildChartThemeCss,
  computeLinearDomain,
  configureDprCanvas,
  createSvadminChartConfig,
  lttbDecimateMultiSeries,
  resolveChartSeriesColor,
  type ChartConfig,
  type GeoJsonFeatureCollection,
} from './index.js';

afterEach(() => cleanup());

describe('Wave R4-4A Chart Primitives & Config Context', () => {
  it('injects --color-* CSS variables, supports light/dark theme switching, and resolves series colors', () => {
    const config: ChartConfig = createSvadminChartConfig({
      revenue: {
        label: 'Revenue',
        theme: { light: '#2563eb', dark: '#60a5fa' },
      },
      cost: {
        label: 'Cost',
        color: '#ef4444',
      },
    });

    expect(CHART_CONFIG_CONTEXT_KEY).toBeTypeOf('symbol');
    expect(resolveChartSeriesColor(config, 'revenue')).toContain('--color-revenue');
    expect(resolveChartSeriesColor(config, 'cost')).toContain('--color-cost');

    const themeCss = buildChartThemeCss('finance-1', config);
    expect(themeCss).toContain('[data-chart="finance-1"]');
    expect(themeCss).toContain('--color-revenue: #2563eb;');
    expect(themeCss).toContain('.dark [data-chart="finance-1"]');
    expect(themeCss).toContain('--color-revenue: #60a5fa;');

    const domLight = render(ChartContainer, {
      id: 'dom-light',
      config,
      theme: 'light',
      title: 'Finance',
    });
    const lightEl = domLight.getByTestId('chart-container');
    expect(lightEl.getAttribute('data-chart')).toBe('dom-light');
    expect(lightEl.style.getPropertyValue('--color-revenue').trim()).toBe('#2563eb');
    expect(lightEl.querySelector('style')?.textContent).toContain('.dark [data-chart="dom-light"]');
    cleanup();

    const domView = render(ChartContainer, {
      id: 'dom-chart',
      config,
      theme: 'dark',
    });
    const container = domView.getByTestId('chart-container');
    expect(container.getAttribute('data-chart')).toBe('dom-chart');
    expect(container.style.getPropertyValue('--color-revenue').trim()).toBe('#60a5fa');
    expect(container.style.getPropertyValue('--color-cost').trim()).toBe('#ef4444');
  });

  it('renders ChartTooltipContent and ChartLegendContent with indicators and interactive toggle', async () => {
    const onToggle = vi.fn();
    const tooltip = render(ChartTooltipContent, {
      label: '2026-Q1',
      indicator: 'dashed',
      payload: [
        { dataKey: 'revenue', name: 'Revenue', value: 1280, color: '#2563eb' },
        { dataKey: 'cost', name: 'Cost', value: 420, color: '#ef4444' },
      ],
    });
    expect(tooltip.container.querySelector('[data-svadmin-component="ChartTooltipContent"]')).toBeTruthy();
    expect(tooltip.container.querySelector('[data-tooltip-indicator="dashed"]')).toBeTruthy();
    expect(tooltip.container.textContent).toContain('2026-Q1');
    expect(tooltip.container.textContent).toContain('1,280');

    const legend = render(ChartLegendContent, {
      verticalAlign: 'top',
      payload: [
        { dataKey: 'revenue', value: 'Revenue', color: '#2563eb' },
        { dataKey: 'cost', value: 'Cost', color: '#ef4444' },
      ],
      hiddenKeys: ['cost'],
      onToggle,
    });
    const legendEl = legend.container.querySelector('[data-svadmin-component="ChartLegendContent"]');
    expect(legendEl?.getAttribute('data-vertical-align')).toBe('top');
    const revBtn = legend.getByRole('button', { name: 'Revenue' });
    const costBtn = legend.getByRole('button', { name: 'Cost' });
    expect(revBtn.getAttribute('aria-pressed')).toBe('true');
    expect(costBtn.getAttribute('aria-pressed')).toBe('false');
    await fireEvent.click(revBtn);
    expect(onToggle).toHaveBeenCalledWith('revenue');
  });
});

describe('Wave R4-4A Cartesian Baselines, Scales, DPR Canvas & Brush Context', () => {
  it('computes nice linear domains spanning negative and positive values around zero', () => {
    const mixed = computeLinearDomain([-42, 87], { includeZero: true });
    expect(mixed[0]).toBeLessThanOrEqual(-42);
    expect(mixed[1]).toBeGreaterThanOrEqual(87);

    const allNeg = computeLinearDomain([-95, -12], { includeZero: true });
    expect(allNeg[0]).toBeLessThanOrEqual(-95);
    expect(allNeg[1]).toBe(0);
  });

  it('renders negative BarChart bars extending downward from zero baseline and AreaChart filling to zero baseline', () => {
    const barView = render(BarChart, {
      categories: ['Jan', 'Feb', 'Mar'],
      series: [{ name: 'Delta', data: [40, -25, 15] }],
      height: 220,
    });
    const negBar = barView.container.querySelector('rect[data-negative="true"]');
    expect(negBar).toBeTruthy();
    expect(Number(negBar?.getAttribute('height'))).toBeGreaterThan(5);
    const posBar = barView.container.querySelector('rect[role="presentation"]:not([data-negative])');
    expect(posBar).toBeTruthy();
    // Positive bar starts above negative bar's y position
    expect(Number(posBar?.getAttribute('y'))).toBeLessThan(Number(negBar?.getAttribute('y')));
    expect(barView.container.textContent).toContain('-25');

    const areaView = render(AreaChart, {
      categories: ['Jan', 'Feb', 'Mar'],
      series: [{ name: 'Net', data: [30, -20, 40] }],
      height: 200,
    });
    const areaPath = areaView.container.querySelector('path');
    expect(areaPath).toBeTruthy();
    const d = areaPath?.getAttribute('d') ?? '';
    expect(d).toContain('M ');
    expect(d).toContain(' Z');
  });

  it('supports DPR canvas scaling, multi-series LTTB decimation, and brushRange sync', () => {
    const setTransform = vi.fn();
    const clearRect = vi.fn();
    const fakeCanvas = {
      width: 0,
      height: 0,
      getContext: () => ({ setTransform, clearRect }),
    } as unknown as HTMLCanvasElement;

    configureDprCanvas(fakeCanvas, 400, 200, 2);
    expect(fakeCanvas.width).toBe(800);
    expect(fakeCanvas.height).toBe(400);
    expect(setTransform).toHaveBeenCalledWith(2, 0, 0, 2, 0, 0);
    expect(clearRect).toHaveBeenCalledWith(0, 0, 400, 200);

    const indices = Array.from({ length: 100 }, (_, i) => i);
    const s1 = indices.map(() => 10);
    const s2 = indices.map((i) => (i === 57 ? 500 : 10));
    const multi = lttbDecimateMultiSeries(indices, [s1, s2], 20);
    expect(multi.perSeriesIndices[1]).toContain(57);
    expect(multi.sharedIndices).toContain(57);

    const brushed = render(LineChart, {
      categories: ['A', 'B', 'C', 'D', 'E'],
      series: [{ name: 'Metric', data: [10, 20, 30, 40, 50] }],
      brushRange: [1, 3],
    });
    expect(brushed.container.querySelectorAll('circle')).toHaveLength(3);
    cleanup();

    const onCtxBrush = vi.fn();
    const brushCtx = new Map([
      ['svadmin-chart-brush', { range: [1, 3] as [number, number], onBrushChange: onCtxBrush }],
    ]);
    const barCtxView = render(
      BarChart,
      {
        props: {
          categories: ['A', 'B', 'C', 'D', 'E'],
          series: [{ name: 'Metric', data: [10, 20, 30, 40, 50] }],
        },
        context: brushCtx,
      },
    );
    expect(barCtxView.container.querySelectorAll('rect[role="presentation"]')).toHaveLength(3);
    cleanup();

    const areaCtxView = render(
      AreaChart,
      {
        props: {
          categories: ['A', 'B', 'C', 'D', 'E'],
          series: [{ name: 'Metric', data: [10, 20, 30, 40, 50] }],
        },
        context: brushCtx,
      },
    );
    expect(areaCtxView.container.querySelectorAll('.svadmin-area-chart circle')).toHaveLength(3);
  });
});

describe('Wave R4-4A Real D3 Engines & Bug Fixes', () => {
  it('renders BoxPlotChart duplicate outliers without Svelte key collision, PieChart overlay tooltip, and RadarChart global max', () => {
    const box = render(BoxPlotChart, {
      data: [
        { label: 'Group A', values: [10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 80, 80] },
      ],
    });
    expect(box.container.querySelectorAll('circle')).toHaveLength(2);

    const pie = render(PieChart, {
      data: [
        { label: 'Direct', value: 60, color: '#2563eb' },
        { label: 'Organic', value: 40, color: '#10b981' },
      ],
    });
    const firstSlice = pie.container.querySelector('path[role="presentation"]');
    if (!firstSlice) throw new Error('Expected pie slice');
    fireEvent.mouseEnter(firstSlice);
    expect(pie.container.querySelector('[data-pie-tooltip-overlay]')).toBeTruthy();

    const radar = render(RadarChart, {
      indicators: [{ name: 'A' }, { name: 'B' }, { name: 'C' }],
      series: [
        { name: 'Small', values: [10, 10, 10] },
        { name: 'Large', values: [100, 100, 100] },
      ],
      size: 260,
    });
    const polygons = radar.container.querySelectorAll('polygon');
    // 4 level rings + 2 series = 6 polygons, and Small != Large
    expect(polygons).toHaveLength(6);
    expect(polygons[4]?.getAttribute('points')).not.toBe(polygons[5]?.getAttribute('points'));
  });

  it('renders ScatterChart and BubbleChart with D3 nice scales and sqrt radius', () => {
    const scatter = render(ScatterChart, {
      data: [{ x: 12, y: 88 }, { x: 45, y: 140 }],
    });
    expect(scatter.container.querySelectorAll('circle')).toHaveLength(2);
    expect(scatter.container.querySelectorAll('line').length).toBeGreaterThan(4);

    const bubble = render(BubbleChart, {
      data: [
        { label: 'Small', x: 10, y: 20, size: 10 },
        { label: 'Big', x: 50, y: 80, size: 1000 },
      ],
    });
    const circles = bubble.container.querySelectorAll('circle');
    expect(circles).toHaveLength(2);
    expect(Number(circles[1]?.getAttribute('r'))).toBeGreaterThan(Number(circles[0]?.getAttribute('r')));
  });

  it('renders multi-layer SankeyChart (d3-sankey), ChordChart (d3-chord), GeoJSON GeoMapChart (d3-geo), real-date CalendarHeatmapChart, WordCloudChart, TreemapChart, and FacetChart shared Y scale', () => {
    const sankey = render(SankeyChart, {
      data: {
        nodes: [
          { id: 'in', label: 'Traffic' },
          { id: 'mid1', label: 'Landing' },
          { id: 'mid2', label: 'Signup' },
          { id: 'out', label: 'Paid' },
        ],
        links: [
          { source: 'in', target: 'mid1', value: 100 },
          { source: 'mid1', target: 'mid2', value: 60 },
          { source: 'mid2', target: 'out', value: 25 },
        ],
      },
    });
    expect(sankey.container.querySelectorAll('rect')).toHaveLength(4);
    expect(sankey.container.querySelectorAll('path')).toHaveLength(3);

    const chord = render(ChordChart, {
      nodes: ['API', 'DB', 'Cache'],
      links: [
        { source: 'API', target: 'DB', value: 45 },
        { source: 'API', target: 'Cache', value: 30 },
        { source: 'DB', target: 'Cache', value: 15 },
      ],
    });
    expect(chord.container.querySelectorAll('path[data-chord-arc]')).toHaveLength(3);
    expect(chord.container.querySelectorAll('path[data-chord-ribbon]')).toHaveLength(3);

    const sampleGeoJson: GeoJsonFeatureCollection = {
      type: 'FeatureCollection',
      features: [
        {
          type: 'Feature',
          id: 'R1',
          properties: { name: 'Sector One' },
          geometry: {
            type: 'Polygon',
            coordinates: [[[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]]],
          },
        },
      ],
    };
    const geo = render(GeoMapChart, {
      geojson: sampleGeoJson,
      projection: 'naturalEarth1',
      regions: [{ id: 'R1', name: 'Sector One', value: 75 }],
    });
    expect(geo.container.querySelector('path[role="button"]')?.getAttribute('aria-label')).toContain('Sector One');

    const cal = render(CalendarHeatmapChart, {
      data: [
        { date: '2026-01-04', value: 5 }, // Sunday -> col 0, row 0
        { date: '2026-01-14', value: 12 }, // Wednesday next week -> col 1, row 3
      ],
    });
    const rects = cal.container.querySelectorAll('rect');
    expect(rects).toHaveLength(2);
    expect(rects[0]?.getAttribute('data-col')).toBe('0');
    expect(rects[0]?.getAttribute('data-row')).toBe('0');
    expect(rects[1]?.getAttribute('data-col')).toBe('1');
    expect(rects[1]?.getAttribute('data-row')).toBe('3');
    expect(cal.container.querySelector('[data-calendar-month]')).toBeTruthy();

    const cloud = render(WordCloudChart, {
      words: [
        { text: '数据分析平台', weight: 90 },
        { text: 'Observable', weight: 70 },
        { text: '实时监控中心', weight: 60 },
      ],
    });
    expect(cloud.container.querySelectorAll('svg text')).toHaveLength(3);

    const treemap = render(TreemapChart, {
      data: { name: 'Root', children: [{ name: 'A', value: 60 }, { name: 'B', value: 40 }] },
    });
    expect(treemap.container.querySelectorAll('rect').length).toBeGreaterThanOrEqual(2);

    const facet = render(FacetChart, {
      type: 'bar',
      shareY: true,
      data: [
        { facet: 'Low', points: [{ label: 'Q1', value: 10 }] },
        { facet: 'High', points: [{ label: 'Q1', value: 200 }] },
      ],
    });
    const facetRoot = facet.container.querySelector('[data-svadmin-component="FacetChart"]');
    expect(facetRoot?.getAttribute('data-share-y')).toBe('true');
    // Both panels should share the 200 domain max tick
    const panels = facet.container.querySelectorAll('[data-facet-panel]');
    expect(panels).toHaveLength(2);
    expect(panels[0]?.textContent).toContain('200');
    expect(panels[1]?.textContent).toContain('200');
  });

  it('has ZERO static layerchart or echarts imports in src/index.ts and src/components/**', () => {
    const indexPath = join(process.cwd(), 'src', 'index.ts');
    const componentsDir = join(process.cwd(), 'src', 'components');
    const filesToCheck = [
      indexPath,
      ...readdirSync(componentsDir)
        .filter((name) => name.endsWith('.ts') || name.endsWith('.svelte'))
        .map((name) => join(componentsDir, name)),
    ];

    const forbiddenImport = /^\s*import\s+[^;]*['"](?:layerchart(?:\/[^'"]*)?|echarts(?:\/[^'"]*)?)['"]/m;
    for (const filePath of filesToCheck) {
      const content = readFileSync(filePath, 'utf8');
      expect(content, `Unexpected layerchart/echarts import in ${filePath}`).not.toMatch(forbiddenImport);
    }
  });
});
