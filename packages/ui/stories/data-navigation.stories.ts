import { expect, within } from 'storybook/test';
import DataNavigationStory from './DataNavigationStory.svelte';

const meta = {
  title: 'Design System/Data & Navigation Controls',
  component: DataNavigationStory,
  tags: ['autodocs'],
  argTypes: {
    kind: {
      control: 'select',
      options: ['calendar-modes', 'transfer-paginated', 'statistic-countup', 'anchor-horizontal', 'chart-container'],
      description: 'Data & navigation showcase mode.',
    },
    theme: {
      control: 'inline-radio',
      options: ['light', 'dark'],
      description: 'Preview surface theme mode.',
    },
  },
  args: {
    kind: 'calendar-modes',
    theme: 'light',
  },
  parameters: {
    docs: {
      description: {
        component:
          'Data display and navigation controls: Calendar month/year switcher, paginated Transfer, animated Statistic, horizontal Anchor, and exportable ChartContainer.',
      },
    },
  },
};

export default meta;

export const CalendarModes = {
  render: () => ({ Component: DataNavigationStory, props: { kind: 'calendar-modes' } }),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    expect(canvasElement.querySelector('[data-svadmin-component="Calendar"], table, button')).toBeTruthy();
  },
};

export const PaginatedTransfer = {
  render: () => ({ Component: DataNavigationStory, props: { kind: 'transfer-paginated' } }),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('Permission 1')).toBeTruthy();
  },
};

export const StatisticCountUp = {
  render: () => ({ Component: DataNavigationStory, props: { kind: 'statistic-countup' } }),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('Monthly Recurring Revenue')).toBeTruthy();
  },
};

export const HorizontalAnchor = {
  render: () => ({ Component: DataNavigationStory, props: { kind: 'anchor-horizontal' } }),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('Overview')).toBeTruthy();
    expect(canvas.getByText('Metrics')).toBeTruthy();
  },
};

export const ExportableChartContainer = {
  render: () => ({ Component: DataNavigationStory, props: { kind: 'chart-container' } }),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('Revenue Growth')).toBeTruthy();
  },
};
