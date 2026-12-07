import { cleanup, render } from '@testing-library/svelte';
import { afterEach, describe, expect, it } from 'vitest';
import LiteBoxPlotChart from './LiteBoxPlotChart.svelte';
import LiteBubbleChart from './LiteBubbleChart.svelte';
import LiteCalendarHeatmapChart from './LiteCalendarHeatmapChart.svelte';
import LiteCandlestickChart from './LiteCandlestickChart.svelte';
import LiteChordChart from './LiteChordChart.svelte';
import LiteGraphChart from './LiteGraphChart.svelte';
import LiteHistogramChart from './LiteHistogramChart.svelte';
import LiteSunburstChart from './LiteSunburstChart.svelte';
import LiteTreemapChart from './LiteTreemapChart.svelte';
import LiteWordCloudChart from './LiteWordCloudChart.svelte';

afterEach(() => cleanup());

describe('Lite extended chart widgets', () => {
  it('renders box plot quartiles as an accessible table', () => {
    const view = render(LiteBoxPlotChart, {
      title: 'Latency',
      data: [{ label: 'api', min: 1, q1: 4, median: 6, q3: 9, max: 12 }],
    });
    expect(view.getByRole('region', { name: 'Latency' }).getAttribute('data-kind')).toBe('box-plot');
    expect(view.getByRole('cell', { name: '6' })).toBeTruthy();
    expect(view.getAllByRole('columnheader').map((cell) => cell.textContent)).toEqual([
      'Label', 'Min', 'Q1', 'Median', 'Q3', 'Max',
    ]);
  });

  it('renders bubble points with x/y/size rows', () => {
    const view = render(LiteBubbleChart, {
      title: 'Spend',
      data: [{ label: 'p1', x: 10, y: 20, size: 30 }],
    });
    expect(view.getByRole('region', { name: 'Spend' }).getAttribute('data-kind')).toBe('bubble');
    expect(view.getByRole('cell', { name: '30' })).toBeTruthy();
    expect(view.getByRole('img', { name: 'Spend chart' })).toBeTruthy();
  });

  it('renders calendar heatmap cells and their dates', () => {
    const view = render(LiteCalendarHeatmapChart, {
      title: 'Commits',
      data: [
        { date: '2026-01-01', value: 3 },
        { date: '2026-01-02', value: 9 },
      ],
    });
    expect(view.getByRole('region', { name: 'Commits' }).getAttribute('data-kind')).toBe('calendar-heatmap');
    expect(view.getByRole('cell', { name: '2026-01-02' })).toBeTruthy();
    expect(view.getByRole('img', { name: 'Commits chart' })).toBeTruthy();
  });

  it('renders candlestick OHLC rows', () => {
    const view = render(LiteCandlestickChart, {
      title: 'Price',
      data: [{ date: '2026-01-01', open: 10, high: 14, low: 9, close: 13 }],
    });
    expect(view.getByRole('region', { name: 'Price' }).getAttribute('data-kind')).toBe('candlestick');
    expect(view.getByRole('cell', { name: '13' })).toBeTruthy();
    expect(view.getAllByRole('columnheader')).toHaveLength(5);
  });

  it('renders chord links with share percentages', () => {
    const view = render(LiteChordChart, {
      title: 'Flow',
      nodes: ['a', 'b'],
      links: [{ source: 'a', target: 'b', value: 50 }],
    });
    expect(view.getByRole('region', { name: 'Flow' }).getAttribute('data-kind')).toBe('chord');
    expect(view.getByRole('cell', { name: '100%' })).toBeTruthy();
    expect(view.getByText('a · 100%')).toBeTruthy();
  });

  it('renders graph nodes and labelled edges', () => {
    const view = render(LiteGraphChart, {
      title: 'Topology',
      nodes: [{ id: 'n1', label: 'API' }, { id: 'n2', label: 'DB' }],
      links: [{ source: 'n1', target: 'n2', value: 2 }],
    });
    expect(view.getByRole('region', { name: 'Topology' }).getAttribute('data-kind')).toBe('graph');
    expect(view.getByRole('cell', { name: 'API' })).toBeTruthy();
    expect(view.getByRole('cell', { name: 'DB' })).toBeTruthy();
  });

  it('renders histogram bin counts', () => {
    const view = render(LiteHistogramChart, { title: 'Scores', values: [1, 2, 2, 3, 9], bins: 2 });
    expect(view.getByRole('region', { name: 'Scores' }).getAttribute('data-kind')).toBe('histogram');
    expect(view.getAllByRole('row')).toHaveLength(3);
    expect(view.getByRole('cell', { name: '4' })).toBeTruthy();
  });

  it('renders sunburst hierarchy as indented rows', () => {
    const view = render(LiteSunburstChart, {
      title: 'Disk',
      data: { name: 'root', children: [{ name: 'logs', value: 60 }, { name: 'media', value: 40 }] },
    });
    expect(view.getByRole('region', { name: 'Disk' }).getAttribute('data-kind')).toBe('sunburst');
    expect(view.getByRole('cell', { name: 'root / logs' })).toBeTruthy();
    expect(view.getByText(/40%/)).toBeTruthy();
  });

  it('renders treemap leaves with shares', () => {
    const view = render(LiteTreemapChart, {
      title: 'Revenue',
      data: { name: 'root', children: [{ name: 'web', value: 75 }, { name: 'app', value: 25 }] },
    });
    expect(view.getByRole('region', { name: 'Revenue' }).getAttribute('data-kind')).toBe('treemap');
    expect(view.getByRole('cell', { name: 'root / web' })).toBeTruthy();
    expect(view.getByRole('cell', { name: '75%' })).toBeTruthy();
  });

  it('renders word cloud weights and empty state', () => {
    const view = render(LiteWordCloudChart, {
      title: 'Tags',
      words: [{ text: 'svelte', weight: 10 }, { text: 'ssr', weight: 5 }],
    });
    expect(view.getByRole('region', { name: 'Tags' }).getAttribute('data-kind')).toBe('word-cloud');
    expect(view.getByRole('cell', { name: 'svelte' })).toBeTruthy();
    expect(view.getAllByText('ssr').length).toBeGreaterThan(0);

    cleanup();
    const empty = render(LiteWordCloudChart, { title: 'Tags', emptyText: 'No words' });
    expect(empty.getByText('No words')).toBeTruthy();
  });
});