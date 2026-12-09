import { cleanup, fireEvent, render, screen } from '@testing-library/svelte';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  BidirectionalBarChart,
  BulletChart,
  DecompositionTreeChart,
  FacetChart,
  GeoMapChart,
  LineChart,
  LiquidChart,
  MarimekkoChart,
  RingProgress,
  StockChart,
  TinyArea,
  TinyColumn,
  TinyLine,
  TinySparkline,
  ViolinChart,
  WordCloudChart,
  lttbDecimate,
  shouldUseCanvasFastPath,
} from './index.js';

afterEach(() => cleanup());

describe('Batch 6 Charts Engine & 8 New Chart Types', () => {
  it('performs LTTB decimation preserving endpoints and triggers canvas fast path above 2k pts', () => {
    const raw = Array.from({ length: 2500 }, (_, i) => ({
      label: `T${i}`,
      value: Math.sin(i / 20) * 50 + 60,
    }));
    const downsampled = lttbDecimate(raw, 120, (item) => item.value);
    expect(downsampled).toHaveLength(120);
    expect(downsampled[0]).toEqual(raw[0]);
    expect(downsampled[119]).toEqual(raw[2499]);
    expect(shouldUseCanvasFastPath(2500)).toBe(true);
    expect(shouldUseCanvasFastPath(500)).toBe(false);

    const { container } = render(LineChart, {
      data: raw,
      showZoomControls: true,
      markLine: [{ axis: 'x', value: 'T100', label: 'Cutover' }, { value: 90, label: 'Target' }],
      markArea: [{ axis: 'y', start: 50, end: 80 }],
    });
    expect(container.querySelector('[data-canvas-fast-path="true"]')).toBeTruthy();
    expect(container.querySelector('canvas')).toBeTruthy();
    expect(container.querySelector('[data-chart-zoom-controls]')).toBeTruthy();
  });

  it('upgrades LiquidChart waves, WordCloudChart SVG packing, and BulletChart ranges', () => {
    const liq = render(LiquidChart, { percent: 0.72, animate: true });
    expect(liq.container.querySelector('[data-animated="true"]')).toBeTruthy();
    expect(liq.container.querySelectorAll('path').length).toBeGreaterThanOrEqual(2);

    const cloud = render(WordCloudChart, {
      words: [
        { text: 'Architecture', weight: 95 },
        { text: 'Telemetry', weight: 64 },
        { text: 'Reliability', weight: 48 },
      ],
    });
    expect(cloud.container.querySelectorAll('svg text')).toHaveLength(3);

    const bullet = render(BulletChart, {
      data: [{ label: 'QPS', value: 84, target: 90, max: 120, ranges: [60, 95, 120] }],
    });
    expect(bullet.container.textContent).toContain('84 / 90');
  });

  it('renders GeoMapChart, StockChart, TinySparkline variants, and BidirectionalBarChart', async () => {
    const onRegionClick = vi.fn();
    const geo = render(GeoMapChart, {
      regions: [{ id: 'east', name: 'East Region', value: 88, path: 'M10 10 H90 V90 H10 Z' }],
      points: [{ label: 'Hub A', x: 40, y: 40, value: 50 }],
      onRegionClick,
    });
    await fireEvent.click(geo.getByRole('button', { name: /East Region/i }));
    expect(onRegionClick).toHaveBeenCalledTimes(1);

    const stock = render(StockChart, {
      data: [
        { date: '12-01', open: 100, high: 112, low: 98, close: 108, volume: 420 },
        { date: '12-02', open: 108, high: 118, low: 104, close: 106, volume: 510 },
        { date: '12-03', open: 106, high: 120, low: 105, close: 116, volume: 630 },
      ],
    });
    expect(stock.container.querySelector('[data-svadmin-component="StockChart"]')).toBeTruthy();
    expect(stock.container.querySelectorAll('rect').length).toBeGreaterThanOrEqual(6);

    const spark = render(TinySparkline, { data: [10, 20, 15, 32], variant: 'area' });
    expect(spark.container.querySelector('[data-svadmin-component="TinySparkline"]')).toBeTruthy();
    expect(render(TinyLine, { data: [1, 3, 2] }).container.querySelector('path')).toBeTruthy();
    expect(render(TinyArea, { data: [1, 3, 2] }).container.querySelectorAll('path')).toHaveLength(2);
    expect(render(TinyColumn, { data: [2, 5, 3] }).container.querySelectorAll('rect')).toHaveLength(3);
    expect(render(RingProgress, { percent: 0.8 }).container.querySelector('[data-svadmin-component="RingProgress"]')).toBeTruthy();

    const bi = render(BidirectionalBarChart, {
      data: [
        { label: '18-24', leftValue: 35, rightValue: 48 },
        { label: '25-34', leftValue: 62, rightValue: 55 },
      ],
    });
    expect(bi.container.querySelector('[data-svadmin-component="BidirectionalBarChart"]')).toBeTruthy();
    expect(bi.container.querySelectorAll('rect')).toHaveLength(4);
  });

  it('renders ViolinChart, MarimekkoChart, interactive DecompositionTreeChart, and FacetChart', async () => {
    const violin = render(ViolinChart, {
      data: [
        { label: 'Cluster A', values: [12, 18, 22, 24, 28, 35, 42] },
        { label: 'Cluster B', values: [16, 20, 26, 30, 32, 38] },
      ],
    });
    expect(violin.container.querySelectorAll('polygon')).toHaveLength(2);

    const marimekko = render(MarimekkoChart, {
      data: [
        { label: 'Cloud', segments: [{ series: 'Compute', value: 60 }, { series: 'Storage', value: 40 }] },
        { label: 'Edge', segments: [{ series: 'Compute', value: 30 }, { series: 'Storage', value: 20 }] },
      ],
    });
    expect(marimekko.container.querySelectorAll('rect')).toHaveLength(4);

    render(DecompositionTreeChart, {
      root: {
        id: 'rev',
        label: 'Total Revenue',
        value: 1000,
        children: [
          { id: 'na', label: 'North America', value: 600 },
          { id: 'eu', label: 'Europe', value: 400 },
        ],
      },
    });
    expect(screen.getByText('North America')).toBeTruthy();
    const toggle = screen.getByRole('button', { name: /Collapse|Expand/i });
    await fireEvent.click(toggle);
    expect(screen.queryByText('North America')).toBeNull();

    const facet = render(FacetChart, {
      type: 'bar',
      data: [
        { facet: 'US', points: [{ label: 'Jan', value: 12 }, { label: 'Feb', value: 18 }] },
        { facet: 'EU', points: [{ label: 'Jan', value: 9 }, { label: 'Feb', value: 15 }] },
      ],
    });
    expect(facet.container.querySelectorAll('[data-facet-panel]')).toHaveLength(2);
  });
});
