import { cleanup, render } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';
import {
  BubbleChart,
  BulletChart,
  CalendarHeatmapChart,
  CandlestickChart,
  ChordChart,
  DualAxesChart,
  HistogramChart,
  LiquidChart,
  RadialBarChart,
  SankeyChart,
  WordCloudChart,
} from './index.js';

afterEach(() => cleanup());

describe('@svadmin/charts wave 30 new charts and Sankey bounds', () => {
  it('renders BubbleChart, CandlestickChart, BulletChart, RadialBarChart, and DualAxesChart', () => {
    const bubble = render(BubbleChart, {
      data: [{ label: 'APAC', x: 30, y: 80, size: 20 }],
    });
    expect(bubble.container.querySelectorAll('circle')).toHaveLength(1);

    const candle = render(CandlestickChart, {
      data: [{ date: '12-01', open: 100, high: 120, low: 95, close: 115 }],
    });
    expect(candle.container.querySelectorAll('rect')).toHaveLength(1);
    expect(candle.container.textContent).toContain('12-01');

    const bullet = render(BulletChart, {
      data: [{ label: 'MRR', value: 78, target: 85, max: 100 }],
    });
    expect(bullet.container.textContent).toContain('78 / 85');

    const radial = render(RadialBarChart, {
      data: [{ label: 'SLO', value: 92, max: 100 }],
    });
    expect(radial.container.querySelectorAll('circle')).toHaveLength(2);

    const dual = render(DualAxesChart, {
      data: [
        { label: 'Q1', barValue: 40, lineValue: 12 },
        { label: 'Q2', barValue: 75, lineValue: 20 },
      ],
    });
    expect(dual.container.querySelectorAll('rect')).toHaveLength(2);
    expect(dual.container.querySelector('polyline')).toBeTruthy();
  });

  it('renders LiquidChart, HistogramChart, CalendarHeatmapChart, WordCloudChart, and ChordChart', () => {
    const liquid = render(LiquidChart, { percent: 0.68 });
    expect(liquid.container.textContent).toContain('68%');

    const hist = render(HistogramChart, { values: [10, 14, 18, 22, 35, 48], bins: 4 });
    expect(hist.container.querySelectorAll('rect')).toHaveLength(4);

    const cal = render(CalendarHeatmapChart, {
      data: [{ date: '2026-12-01', value: 12 }, { date: '2026-12-02', value: 5 }],
    });
    expect(cal.container.querySelectorAll('rect')).toHaveLength(2);

    const cloud = render(WordCloudChart, {
      words: [{ text: 'Svelte', weight: 10 }, { text: 'Admin', weight: 6 }],
    });
    expect(cloud.container.textContent).toContain('Svelte');
    expect(cloud.container.textContent).toContain('Admin');

    const chord = render(ChordChart, {
      nodes: ['Auth', 'Orders', 'Billing'],
      links: [{ source: 'Auth', target: 'Orders', value: 30 }],
    });
    expect(chord.container.querySelectorAll('path[data-chord-ribbon]')).toHaveLength(1);
    expect(chord.container.querySelectorAll('path[data-chord-arc]').length).toBeGreaterThanOrEqual(2);
    expect(chord.container.textContent).toContain('Billing');
  });

  it('handles empty SankeyChart data gracefully without throwing', () => {
    const empty = render(SankeyChart, {
      data: { nodes: [], links: [] },
    });
    expect(empty.container.querySelectorAll('rect')).toHaveLength(0);
  });
});
