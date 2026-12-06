import DataNavigationStory from './DataNavigationStory.svelte';

const meta = {
  title: 'Design System/Data & Navigation Controls',
  component: DataNavigationStory,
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
};

export const PaginatedTransfer = {
  render: () => ({ Component: DataNavigationStory, props: { kind: 'transfer-paginated' } }),
};

export const StatisticCountUp = {
  render: () => ({ Component: DataNavigationStory, props: { kind: 'statistic-countup' } }),
};

export const HorizontalAnchor = {
  render: () => ({ Component: DataNavigationStory, props: { kind: 'anchor-horizontal' } }),
};

export const ExportableChartContainer = {
  render: () => ({ Component: DataNavigationStory, props: { kind: 'chart-container' } }),
};
