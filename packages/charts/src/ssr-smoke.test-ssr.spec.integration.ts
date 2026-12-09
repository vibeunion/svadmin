import { render } from 'svelte/server';
import { describe, expect, it } from 'vitest';
import LineChart from './components/LineChart.svelte';
import GeoMapChart from './components/GeoMapChart.svelte';
import StockChart from './components/StockChart.svelte';
import TinySparkline from './components/TinySparkline.svelte';
import FacetChart from './components/FacetChart.svelte';
import SankeyChart from './components/SankeyChart.svelte';
import VennChart from './components/VennChart.svelte';
import TinyProgress from './components/TinyProgress.svelte';
import ParallelChart from './components/ParallelChart.svelte';
import OrganizationGraph from './components/OrganizationGraph.svelte';
import ComboChart from './components/ComboChart.svelte';
import ChartContainer from './components/ChartContainer.svelte';
import ChartTooltipContent from './components/ChartTooltipContent.svelte';
import ChartLegendContent from './components/ChartLegendContent.svelte';
import TreemapChart from './components/TreemapChart.svelte';
import ChordChart from './components/ChordChart.svelte';
import CalendarHeatmapChart from './components/CalendarHeatmapChart.svelte';
import GaugeChart from './components/GaugeChart.svelte';

describe('SSR smoke tests for @svadmin/charts', () => {
  it('renders LineChart, GeoMapChart, StockChart, TinySparkline, FacetChart, SankeyChart, and new charts under svelte/server', () => {
    const line = render(LineChart, {
      props: { data: [{ label: 'Jan', value: 12 }, { label: 'Feb', value: 24 }] },
    });
    expect(line.body).toContain('<svg');

    const geo = render(GeoMapChart, {
      props: {
        map: 'china',
        regions: [{ id: 'BJ', name: 'Beijing', value: 42 }],
      },
    });
    expect(geo.body).toContain('<svg');

    const stock = render(StockChart, {
      props: {
        data: [
          { date: '2026-12-01', open: 100, high: 112, low: 98, close: 108, volume: 2200 },
          { date: '2026-12-02', open: 108, high: 115, low: 105, close: 110, volume: 2600 },
        ],
      },
    });
    expect(stock.body).toContain('<svg');

    const tiny = render(TinySparkline, {
      props: { data: [10, 22, 18, 30, 26], variant: 'area' },
    });
    expect(tiny.body).toContain('<svg');

    const facet = render(FacetChart, {
      props: {
        data: [
          { facet: 'Q1', points: [{ label: 'A', value: 12 }, { label: 'B', value: 18 }] },
          { facet: 'Q2', points: [{ label: 'A', value: 22 }, { label: 'B', value: 26 }] },
        ],
      },
    });
    expect(facet.body).toContain('<svg');

    const sankey = render(SankeyChart, {
      props: {
        data: {
          nodes: [{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }],
          links: [{ source: 'a', target: 'b', value: 20 }],
        },
      },
    });
    expect(sankey.body).toContain('<svg');

    const venn = render(VennChart, {
      props: { sets: [{ sets: ['A'], size: 20 }, { sets: ['B'], size: 15 }] },
    });
    expect(venn.body).toContain('<svg');

    const prog = render(TinyProgress, { props: { percent: 0.6 } });
    expect(prog.body).toContain('<svg');

    const parallel = render(ParallelChart, {
      props: { data: [{ label: 'X', a: 1, b: 2 }] },
    });
    expect(parallel.body).toContain('<svg');

    const org = render(OrganizationGraph, {
      props: { data: { id: '1', name: 'Root', children: [{ id: '2', name: 'Leaf' }] } },
    });
    expect(org.body).toContain('<svg');

    const combo = render(ComboChart, {
      props: {
        categories: ['Jan', 'Feb'],
        series: [{ name: 'S1', type: 'bar', data: [10, 20] }],
      },
    });
    expect(combo.body).toContain('<svg');

    const container = render(ChartContainer, {
      props: {
        id: 'ssr-c1',
        config: { rev: { label: 'Revenue', theme: { light: '#2563eb', dark: '#60a5fa' } } },
        title: 'SSR Chart',
      },
    });
    expect(container.body).toContain('data-chart="ssr-c1"');
    expect(container.body).toContain('--color-rev: #2563eb;');

    const tooltip = render(ChartTooltipContent, {
      props: { label: 'Jan', payload: [{ dataKey: 'rev', name: 'Revenue', value: 120 }] },
    });
    expect(tooltip.body).toContain('data-svadmin-component="ChartTooltipContent"');

    const legend = render(ChartLegendContent, {
      props: { payload: [{ dataKey: 'rev', value: 'Revenue' }] },
    });
    expect(legend.body).toContain('data-svadmin-component="ChartLegendContent"');

    const treemap = render(TreemapChart, {
      props: { data: { name: 'Root', children: [{ name: 'A', value: 10 }, { name: 'B', value: 20 }] } },
    });
    expect(treemap.body).toContain('<svg');

    const chord = render(ChordChart, {
      props: { nodes: ['A', 'B'], links: [{ source: 'A', target: 'B', value: 10 }] },
    });
    expect(chord.body).toContain('<svg');

    const cal = render(CalendarHeatmapChart, {
      props: { data: [{ date: '2026-12-01', value: 5 }] },
    });
    expect(cal.body).toContain('<svg');

    const gauge = render(GaugeChart, {
      props: { value: 65, mode: 'needle' },
    });
    expect(gauge.body).toContain('<svg');
    expect(gauge.body).toContain('transform="rotate(');
  });
});
