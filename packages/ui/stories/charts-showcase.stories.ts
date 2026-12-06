import { expect, userEvent, within } from 'storybook/test';
import ChartsShowcaseStory from './ChartsShowcaseStory.svelte';

const meta = {
  title: 'Data Visualization/Charts Showcase',
  component: ChartsShowcaseStory,
  parameters: {
    docs: {
      description: {
        component:
          'All core @svadmin/ui charts (BarChart, LineChart, AreaChart, PieChart, DonutChart, GaugeChart, FunnelChart, RadarChart, HeatmapChart, ScatterChart, RoseChart, WaterfallChart) inside ChartContainer.',
      },
    },
  },
};

export default meta;

export const CartesianAndContainer = {
  render: () => ({ Component: ChartsShowcaseStory, props: { kind: 'cartesian' } }),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('Quarterly Bar Chart')).toBeTruthy();
    const toggleBtn = canvasElement.querySelector<HTMLElement>('[data-chart-view-table]');
    expect(toggleBtn).toBeTruthy();
    if (toggleBtn) await userEvent.click(toggleBtn);
    expect(canvasElement.querySelector('[data-chart-data-table]')).toBeTruthy();
  },
};

export const RadialAndGauge = {
  render: () => ({ Component: ChartsShowcaseStory, props: { kind: 'radial' } }),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('meter')).toBeTruthy();
    expect(canvas.getByText('SLA')).toBeTruthy();
  },
};

export const AnalyticalSuite = {
  render: () => ({ Component: ChartsShowcaseStory, props: { kind: 'analytical' } }),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('img', { name: 'Funnel chart' })).toBeTruthy();
    expect(canvas.getByRole('img', { name: 'Waterfall chart' })).toBeTruthy();
  },
};
