import { expect, userEvent, within } from 'storybook/test';
import DisplayNavigationExtrasStory from './DisplayNavigationExtrasStory.svelte';

const meta = {
  title: 'Pro/Display, PageContainer & Diagnostics',
  component: DisplayNavigationExtrasStory,
  parameters: {
    docs: {
      description: {
        component:
          'PageContainer loading skeleton, tabBarExtraContent, built-in watermark, and ProDescriptions enterprise diagnostics.',
      },
    },
  },
};

export default meta;

export const PageContainerLoadingAndExtra = {
  render: () => ({ Component: DisplayNavigationExtrasStory, props: { kind: 'page-container-loading' } }),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const canvas = within(canvasElement);
    const toggleBtn = canvas.getByRole('button', { name: 'Simulate Loading' });
    await userEvent.click(toggleBtn);
    expect(canvasElement.querySelector('[data-svadmin-component="ProSkeleton"]')).toBeTruthy();
  },
};

export const PageContainerWatermark = {
  render: () => ({ Component: DisplayNavigationExtrasStory, props: { kind: 'page-container-watermark' } }),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    expect(canvasElement.querySelector('[data-svadmin-component="PageContainer"]')).toBeTruthy();
  },
};

export const DiagnosticsDescriptions = {
  render: () => ({ Component: DisplayNavigationExtrasStory, props: { kind: 'descriptions-card' } }),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('Cluster Diagnostics')).toBeTruthy();
  },
};
