import { expect, within } from 'storybook/test';
import ProTableFormStory from './ProTableFormStory.svelte';

const meta = {
  title: 'Pro/Table & Overlay Forms',
  component: ProTableFormStory,
  parameters: {
    docs: {
      description: {
        component:
          'Contract-bound AutoTable (toolbarTabs + stickyHeader + column metadata), LightFilter bar, ModalForm/DrawerForm overlays, and ProDescriptions.',
      },
    },
  },
};

export default meta;

export const AutoTableTabsSticky = {
  render: () => ({ Component: ProTableFormStory, props: { kind: 'auto-table' } }),
};

export const LightFilterBar = {
  render: () => ({ Component: ProTableFormStory, props: { kind: 'light-filter' } }),
};

export const ModalAndDrawerForm = {
  render: () => ({ Component: ProTableFormStory, props: { kind: 'modal-drawer' } }),
};

export const ProDescriptionsSummary = {
  render: () => ({ Component: ProTableFormStory, props: { kind: 'descriptions' } }),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText(/ORD-2026-101/i)).toBeTruthy();
  },
};
