import { expect } from 'storybook/test';
import ChartsEcosystemStory from './ChartsEcosystemStory.svelte';

const meta = {
  title: 'Data Visualization/Charts Ecosystem',
  component: ChartsEcosystemStory,
  tags: ['autodocs'],
  argTypes: {
    kind: {
      control: 'select',
      options: ['core', 'echarts', 'layerchart'],
      description: 'Chart adapter ecosystem layer.',
    },
  },
  args: {
    kind: 'core',
  },
  parameters: {
    docs: {
      description: {
        component:
          'Extended @svadmin/charts ecosystem previews covering core analytical/KPI charts, @svadmin/charts/echarts SVG/Canvas adapters, and @svadmin/charts/layerchart interactive primitives.',
      },
    },
  },
};

export default meta;

export const CoreAnalyticalAndMicroCharts = {
  render: () => ({ Component: ChartsEcosystemStory, props: { kind: 'core' } }),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    expect(canvasElement.querySelector('[data-story="charts-core-extended"]')).toBeTruthy();
  },
};

export const EChartsAdapter = {
  render: () => ({ Component: ChartsEcosystemStory, props: { kind: 'echarts' } }),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    expect(canvasElement.querySelector('[data-story="charts-echarts"]')).toBeTruthy();
  },
};

export const LayerChartPrimitives = {
  render: () => ({ Component: ChartsEcosystemStory, props: { kind: 'layerchart' } }),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    expect(canvasElement.querySelector('[data-story="charts-layerchart"]')).toBeTruthy();
  },
};
