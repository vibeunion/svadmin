import { cleanup, fireEvent, render } from '@testing-library/svelte';
import { createRawSnippet } from 'svelte';
import { geoArea } from 'd3-geo';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  AreaChart,
  BarChart,
  ChartContainer,
  ChartInteractiveOverlay,
  ChartLegendContent,
  ChartTooltipContent,
  ComboChart,
  DecompositionTreeChart,
  DualAxesChart,
  GaugeChart,
  GeoMapChart,
  LineChart,
  PieChart,
  RadarChart,
  RoseChart,
  ScatterChart,
  SunburstChart,
  TinySparkline,
  VennChart,
  WaterfallChart,
  CHINA_GEO_FEATURES,
  WORLD_GEO_FEATURES,
  computeLinearDomain,
  createSvadminChartConfig,
  createTimeAxisScale,
  exportChartAsCSV,
  exportChartAsPNG,
  exportChartAsSVG,
  featuresToGeoJsonCollection,
  findChartSvg,
  generateTimeTicks,
  projectGeoJsonCollection,
  resolveSvgCssVariables,
  type ChartConfig,
} from '../index.js';

afterEach(() => {
  cleanup();
  document.documentElement.removeAttribute('dir');
});

describe('R5-5A Context Safety, Config Wiring & Legend Pagination', () => {
  it('mounts ChartTooltipContent and ChartLegendContent outside and inside ChartContainer without lifecycle errors', () => {
    expect(() =>
      render(ChartTooltipContent, {
        label: 'Standalone',
        payload: [{ dataKey: 'sales', name: 'Sales', value: 420 }],
      }),
    ).not.toThrow();

    expect(() =>
      render(ChartLegendContent, {
        payload: [{ dataKey: 'sales', value: 'Sales' }],
      }),
    ).not.toThrow();
    cleanup();

    const config: ChartConfig = createSvadminChartConfig({
      sales: { label: 'Gross Sales', color: 'var(--chart-1)' },
      refunds: { label: 'Refunds', color: 'var(--chart-2)' },
    });

    const inContainer = render(ChartContainer, {
      id: 'r5-ctx',
      config,
      children: createRawSnippet(() => ({
        render: () => '<div data-slot="probe"></div>',
      })),
    });
    expect(inContainer.container.querySelector('[data-chart="r5-ctx"]')).toBeTruthy();
    cleanup();

    const lineWithConfig = render(LineChart, {
      categories: ['Jan', 'Feb', 'Mar'],
      series: [
        { name: 'sales', data: [10, 20, 30] },
        { name: 'refunds', data: [2, 4, 1] },
      ],
      config,
    });
    expect(lineWithConfig.container.textContent).toContain('Gross Sales');
    expect(lineWithConfig.container.textContent).toContain('Refunds');
  });

  it('paginates ChartLegendContent when items exceed page capacity', async () => {
    const items = Array.from({ length: 9 }, (_, i) => ({
      dataKey: `s${i}`,
      value: `Series ${i + 1}`,
      color: 'var(--chart-1)',
    }));
    const view = render(ChartLegendContent, {
      payload: items,
      maxItemsPerPage: 4,
    });

    expect(view.container.querySelector('[data-legend-pagination]')).toBeTruthy();
    expect(view.container.textContent).toContain('1/3');
    expect(view.container.querySelectorAll('[data-legend-item]')).toHaveLength(4);

    const nextBtn = view.container.querySelector<HTMLButtonElement>('[data-legend-next]');
    if (!nextBtn) throw new Error('Expected next pagination button');
    await fireEvent.click(nextBtn);
    expect(view.container.textContent).toContain('2/3');
    expect(view.container.textContent).toContain('Series 5');
  });
});

describe('R5-5A Scale, Time Ticks, Geo Winding & Export Fixes', () => {
  it('handles negative/zero/non-finite domains and large arrays in computeLinearDomain', () => {
    expect(computeLinearDomain([0, 0], { includeZero: true })).toEqual([0, 1]);
    const neg = computeLinearDomain([-80, -20], { includeZero: true });
    expect(neg[0]).toBeLessThanOrEqual(-80);
    expect(neg[1]).toBe(0);
    expect(computeLinearDomain([10, 20], { min: 15, max: 85 })).toEqual([15, 85]);
    expect(computeLinearDomain([10, 20], { min: Number.NaN, max: Number.POSITIVE_INFINITY })).toEqual([0, 20]);

    const huge = Array.from({ length: 120_000 }, (_, i) => i - 50_000);
    const hugeDomain = computeLinearDomain(huge, { includeZero: true });
    expect(hugeDomain[0]).toBeLessThanOrEqual(-50_000);
    expect(hugeDomain[1]).toBeGreaterThanOrEqual(69_999);
  });

  it('generates valid time ticks across sub-second, day, and multi-year spans', () => {
    const subSec = generateTimeTicks([new Date(1000), new Date(1500)], 5);
    expect(subSec.length).toBeGreaterThanOrEqual(2);

    const days = generateTimeTicks([new Date('2026-01-01T00:00:00Z'), new Date('2026-01-10T00:00:00Z')], 5);
    expect(days.length).toBeGreaterThanOrEqual(2);

    const badCount = generateTimeTicks([new Date('2026-01-01T00:00:00Z'), new Date('2026-01-20T00:00:00Z')], Number.NaN);
    expect(badCount.length).toBeGreaterThanOrEqual(2);

    const scaleRes = createTimeAxisScale([new Date('2026-01-01T00:00:00Z')], [0, 400], 5);
    expect(scaleRes.ticks.length).toBeGreaterThanOrEqual(2);
  });

  it('resolves nested SVG CSS variables, ignores toolbar icons in findChartSvg, and handles CSV/PNG edge cases', async () => {
    document.documentElement.style.setProperty('--chart-2', 'rgb(16, 185, 129)');
    const resolved = resolveSvgCssVariables('<svg><rect fill="var(--missing-var, var(--chart-2))" /></svg>', document.documentElement);
    expect(resolved).toContain('rgb(16, 185, 129)');
    expect(resolved).not.toContain('var(');
    expect(resolved).not.toContain('))');
    document.documentElement.style.removeProperty('--chart-2');

    expect(exportChartAsCSV([], [], 'empty.csv')).toBe('');
    expect(exportChartAsSVG(null, 'none.svg')).toBe('');

    const host = document.createElement('div');
    const iconSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    iconSvg.setAttribute('class', 'lucide lucide-download');
    iconSvg.setAttribute('width', '16');
    iconSvg.setAttribute('height', '16');
    const chartSvg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    chartSvg.setAttribute('role', 'img');
    chartSvg.setAttribute('viewBox', '0 0 400 200');
    host.append(iconSvg, chartSvg);

    expect(findChartSvg(host)).toBe(chartSvg);
    const pngRes = await exportChartAsPNG(host, 'chart.png');
    expect(pngRes === null || pngRes.startsWith('data:image/png')).toBe(true);
  });

  it('produces true spherical winding (< 2pi area) and distinct regional centroids for World and China maps', () => {
    const worldCol = featuresToGeoJsonCollection(WORLD_GEO_FEATURES);
    for (const feat of worldCol.features) {
      expect(geoArea(feat as never)).toBeLessThan(Math.PI * 2);
    }
    const worldProj = projectGeoJsonCollection(worldCol, 400, 240);
    const na = worldProj.features.find((f) => f.id === 'NA');
    const as = worldProj.features.find((f) => f.id === 'AS');
    expect(na && as && na.cx < as.cx).toBe(true);

    const chinaCol = featuresToGeoJsonCollection(CHINA_GEO_FEATURES);
    for (const feat of chinaCol.features) {
      expect(geoArea(feat as never)).toBeLessThan(Math.PI * 2);
    }
    const chinaProj = projectGeoJsonCollection(chinaCol, 400, 240);
    const xj = chinaProj.features.find((f) => f.id === 'XJ');
    const sh = chinaProj.features.find((f) => f.id === 'SH');
    expect(xj && sh && xj.cx < sh.cx).toBe(true);
  });
});

describe('R5-5A Individual Chart Bug Fixes', () => {
  it('fixes WaterfallChart explicit total bars, SunburstChart full-circle arcs, RoseChart negative sqrt, and PieChart zero totals', () => {
    const wf = render(WaterfallChart, {
      data: [
        { label: 'Opening', value: 100, type: 'total' },
        { label: 'Delta', value: 25 },
        { label: 'Delta', value: -10 },
      ],
    });
    const rects = wf.container.querySelectorAll('rect');
    expect(rects).toHaveLength(3);
    expect(Number(rects[0]?.getAttribute('height'))).toBeGreaterThan(20);
    cleanup();

    const sun = render(SunburstChart, {
      data: {
        name: 'Root',
        children: [{ name: 'SoleChild', value: 100 }],
      },
      width: 280,
      height: 280,
      showExport: true,
    });
    const sunPath = sun.container.querySelector('path[role="button"]')?.getAttribute('d') ?? '';
    expect((sunPath.match(/A /g) ?? []).length).toBeGreaterThanOrEqual(4);
    cleanup();

    const rose = render(RoseChart, {
      data: [
        { label: 'Neg', value: -10 },
        { label: 'Tiny', value: 0.25 },
        { label: 'Tiny', value: 0.5 },
      ],
    });
    const rosePaths = rose.container.querySelectorAll('path');
    expect(rosePaths).toHaveLength(3);
    for (const p of rosePaths) {
      expect(p.getAttribute('d')).not.toContain('NaN');
    }
    cleanup();

    const pie = render(PieChart, {
      data: [
        { label: 'A', value: 0, color: 'var(--chart-1)' },
        { label: 'B', value: -5, color: 'var(--chart-2)' },
      ],
      donut: 0.6,
    });
    expect(pie.container.querySelector('svg text')?.textContent?.trim()).toBe('0');
  });

  it('fixes GaugeChart custom min/max thresholds, 0% dot suppression, TinySparkline flat columns, VennChart & DecompositionTreeChart', () => {
    const gaugeHigh = render(GaugeChart, {
      value: 450,
      min: 0,
      max: 500,
      label: 'Throughput',
    });
    expect(gaugeHigh.getByRole('meter').getAttribute('data-tone')).toBe('destructive');
    cleanup();

    const gaugeZero = render(GaugeChart, {
      value: 0,
      min: 0,
      max: 100,
    });
    const activeArc = gaugeZero.container.querySelectorAll('path')[1];
    expect(activeArc?.getAttribute('stroke-opacity')).toBe('0');
    cleanup();

    const spark = render(TinySparkline, {
      variant: 'column',
      data: [50, 50, Number.NaN],
      height: 36,
    });
    const sparkRects = spark.container.querySelectorAll('rect');
    expect(sparkRects).toHaveLength(3);
    for (const r of sparkRects) {
      expect(r.getAttribute('height')).not.toBe('NaN');
      expect(Number(r.getAttribute('height'))).toBeGreaterThanOrEqual(2);
    }
    cleanup();

    const venn = render(VennChart, {
      sets: [
        { sets: ['Alpha'], size: 100 },
        { sets: ['Beta'], size: 80 },
        { sets: ['Alpha', 'Beta'], size: 20 },
      ],
    });
    const circles = venn.container.querySelectorAll('circle[role="button"]');
    expect(circles).toHaveLength(2);
    expect(Number(circles[0]?.getAttribute('cx'))).toBeLessThan(Number(circles[1]?.getAttribute('cx')));
    expect(circles[0]?.getAttribute('class')).not.toContain('hover:fill-opacity-45');
    cleanup();

    const tree = render(DecompositionTreeChart, {
      dir: 'rtl',
      showExport: true,
      root: {
        id: 'root',
        label: 'Total',
        value: Number.NaN,
        children: [{ id: 'c1', label: 'Child', value: 50, ratio: Number.NaN }],
      },
    });
    expect(tree.container.querySelector('[data-svadmin-component="DecompositionTreeChart"]')?.getAttribute('data-rtl')).toBe('true');
    const progs = tree.container.querySelectorAll('[role="progressbar"]');
    expect(progs[0]?.getAttribute('aria-label')).toBe('Total');
    expect(progs[0]?.getAttribute('aria-valuenow')).toBe('100');
    expect(progs[1]?.getAttribute('aria-label')).toBe('Child');
    expect(progs[1]?.getAttribute('aria-valuenow')).toBe('0');
    expect(tree.container.querySelector('table.sr-only')).toBeTruthy();
  });

  it('fixes GeoMapChart pan-over-region, BarChart horizontal markLine/locale, DualAxesChart nested button, and ComboChart negative stacks', async () => {
    const onGeoSelect = vi.fn();
    const geo = render(GeoMapChart, {
      map: 'world',
      regions: [{ id: 'AS', name: 'Asia', value: 90 }],
      onSelect: onGeoSelect,
    });
    const asiaPath = geo.getByRole('button', { name: /Asia/i });
    await fireEvent.pointerDown(asiaPath, { clientX: 10, clientY: 10 });
    await fireEvent.pointerMove(asiaPath, { clientX: 40, clientY: 25 });
    await fireEvent.pointerUp(asiaPath);
    await fireEvent.click(asiaPath);
    expect(onGeoSelect).not.toHaveBeenCalled();
    cleanup();

    const bar = render(BarChart, {
      categories: ['A', 'B'],
      series: [{ name: 'Vol', data: [1200, 800] }],
      orientation: 'horizontal',
      markLine: [{ value: 1000, label: 'Target' }],
      markArea: [{ start: 600, end: 1100 }],
    });
    expect(bar.container.textContent).toContain('Target');
    expect(bar.container.textContent).toContain('1,200');
    cleanup();

    const dual = render(DualAxesChart, {
      data: [
        { label: 'Q1', barValue: 50, lineValue: 0.4 },
        { label: 'Q2', barValue: 80, lineValue: 0.7 },
      ],
    });
    expect(dual.container.querySelectorAll('svg [role="button"]')).toHaveLength(0);
    cleanup();

    const combo = render(ComboChart, {
      categories: ['Jan', 'Feb'],
      stacked: true,
      series: [
        { name: 'Pos', type: 'bar', data: [40, 20] },
        { name: 'Neg', type: 'bar', data: [-30, -15] },
      ],
      markLine: [{ value: 'Jan', axis: 'x', label: 'Start' }],
    });
    expect(combo.container.textContent).toContain('Start');
    expect(combo.container.querySelectorAll('rect[role="presentation"]')).toHaveLength(4);
  });
});

describe('R5-5A Bidirectional Brush, RTL Axis Mirroring & Status/Export Parity', () => {
  it('supports bidirectional brushRange updates and clearing without infinite loops', async () => {
    const onBrushChange = vi.fn();
    const view = render(LineChart, {
      categories: ['D1', 'D2', 'D3', 'D4', 'D5'],
      series: [{ name: 'Metric', data: [10, 20, 30, 40, 50] }],
      brushRange: [1, 3],
      onBrushChange,
      showZoomControls: true,
    });
    expect(view.container.querySelectorAll('circle')).toHaveLength(3);

    await view.rerender({
      categories: ['D1', 'D2', 'D3', 'D4', 'D5'],
      series: [{ name: 'Metric', data: [10, 20, 30, 40, 50] }],
      brushRange: null,
      onBrushChange,
      showZoomControls: true,
    });
    expect(view.container.querySelectorAll('circle')).toHaveLength(5);

    const zoomInBtn = view.container.querySelector<HTMLButtonElement>('[data-chart-zoom-controls] button:nth-child(2)');
    if (!zoomInBtn) throw new Error('Expected zoom in button');
    await fireEvent.click(zoomInBtn);
    expect(onBrushChange).toHaveBeenCalledTimes(1);
  });

  it('mirrors cartesian X coordinates and Y axis anchors in RTL mode', () => {
    const lineRtl = render(LineChart, {
      categories: ['First', 'Last'],
      series: [{ name: 'S', data: [10, 50] }],
      dir: 'rtl',
    });
    expect(lineRtl.container.querySelector('[data-svadmin-component="LineChart"]')?.getAttribute('data-rtl')).toBe('true');
    const circles = lineRtl.container.querySelectorAll('circle');
    expect(Number(circles[0]?.getAttribute('cx'))).toBeGreaterThan(Number(circles[1]?.getAttribute('cx')));
    cleanup();

    const areaRtl = render(AreaChart, {
      data: [
        { label: 'A', value: 10, color: 'var(--chart-1)' },
        { label: 'B', value: 30, color: 'var(--chart-2)' },
        { label: 'C', value: 20, color: 'var(--chart-3)' },
      ],
      brushRange: [1, 2],
      dir: 'rtl',
    });
    expect(areaRtl.container.querySelector('[data-svadmin-component="AreaChart"]')?.getAttribute('data-rtl')).toBe('true');
    const areaCircles = areaRtl.container.querySelectorAll('circle');
    expect(areaCircles).toHaveLength(2);
    expect(areaCircles[0]?.getAttribute('fill')).toBe('var(--chart-2)');
    expect(Number(areaCircles[0]?.getAttribute('cx'))).toBeGreaterThan(Number(areaCircles[1]?.getAttribute('cx')));
    cleanup();

    const scatterRtl = render(ScatterChart, {
      data: [{ x: 10, y: 20 }, { x: 90, y: 80 }],
      dir: 'rtl',
    });
    expect(scatterRtl.container.querySelector('[data-svadmin-component="ScatterChart"]')?.getAttribute('data-rtl')).toBe('true');
    const scCircles = scatterRtl.container.querySelectorAll('circle');
    expect(Number(scCircles[0]?.getAttribute('cx'))).toBeGreaterThan(Number(scCircles[1]?.getAttribute('cx')));
    cleanup();

    const overlayRtl = render(ChartInteractiveOverlay, {
      visible: true,
      x: 420,
      y: 20,
      containerWidth: 480,
      rtl: true,
      title: 'RTL Point',
      items: [{ name: 'Metric', value: 99 }],
    });
    const floating = overlayRtl.container.querySelector('[data-chart-floating-tooltip]');
    expect(floating?.getAttribute('data-rtl')).toBe('true');
    expect((floating as HTMLElement | null)?.style.insetInlineStart).toBeTruthy();
  });

  it('renders loading, error, showExport, and ChartDataTable consistently across core charts', () => {
    const radarLoading = render(RadarChart, {
      indicators: [{ name: 'A' }, { name: 'B' }, { name: 'C' }],
      series: [{ name: 'S', values: [1, 2, 3] }],
      loading: true,
    });
    expect(radarLoading.container.querySelector('[data-chart-loading]')).toBeTruthy();
    cleanup();

    const scatterExport = render(ScatterChart, {
      data: [{ x: 1, y: 2, label: 'P1' }],
      showExport: true,
    });
    expect(scatterExport.container.querySelector('[data-chart-export-toolbar]')).toBeTruthy();
    expect(scatterExport.container.querySelector('table.sr-only')).toBeTruthy();
    cleanup();

    const roseError = render(RoseChart, {
      data: [{ label: 'A', value: 10 }],
      error: 'Timeout',
    });
    expect(roseError.container.querySelector('[data-chart-error]')?.textContent).toContain('Timeout');
  });
});
