import { expect, userEvent, within } from 'storybook/test';
import ChartsAdvancedShowcaseStory from './ChartsAdvancedShowcaseStory.svelte';

const meta = {
  title: 'Data Visualization/Charts Advanced Showcase',
  component: ChartsAdvancedShowcaseStory,
  parameters: {
    docs: {
      description: {
        component:
          'Extended @svadmin/charts showcase covering TreemapChart, SankeyChart, CandlestickChart, BidirectionalBarChart, RadialBarChart, HistogramChart, ECharts presets, LayerChart primitives, and Tiny* sparklines.',
      },
    },
  },
};

export default meta;

export const AdvancedAnalyticalCharts = {
  render: () => ({ Component: ChartsAdvancedShowcaseStory, props: { kind: 'advanced-analytical' } }),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const canvas = within(canvasElement);
    expect(canvasElement.querySelector('[data-story="charts-advanced-analytical"]')).toBeTruthy();
    expect(canvas.getByText('Treemap & Sankey Flow')).toBeTruthy();
    expect(canvasElement.querySelectorAll('svg').length).toBeGreaterThanOrEqual(4);
  },
};

export const EChartsExtendedPresets = {
  render: () => ({ Component: ChartsAdvancedShowcaseStory, props: { kind: 'echarts-presets' } }),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    expect(canvasElement.querySelector('[data-story="charts-echarts-presets"]')).toBeTruthy();
    expect(canvasElement.querySelectorAll('[data-svadmin-component="EChart"]').length).toBe(5);
  },
};

export const LayerChartAndTinySparklines = {
  render: () => ({ Component: ChartsAdvancedShowcaseStory, props: { kind: 'layerchart-sparklines' } }),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const canvas = within(canvasElement);
    expect(canvasElement.querySelector('[data-story="charts-layerchart-sparklines"]')).toBeTruthy();
    expect(canvas.getByText('LayerChart Mode: Smooth')).toBeTruthy();
    await userEvent.click(canvas.getByRole('button', { name: 'Toggle Curve' }));
    expect(canvas.getByText('LayerChart Mode: Linear')).toBeTruthy();
  },
};
