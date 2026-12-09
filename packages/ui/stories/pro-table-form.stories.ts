import { expect, within } from 'storybook/test';
import ProTableFormStory from './ProTableFormStory.svelte';

const meta = {
  title: 'Pro/Table & Overlay Forms',
  component: ProTableFormStory,
  tags: ['autodocs'],
  argTypes: {
    kind: {
      control: 'select',
      options: ['auto-table', 'light-filter', 'modal-drawer', 'descriptions'],
      description: 'Active Pro component showcase mode.',
    },
    theme: {
      control: 'inline-radio',
      options: ['light', 'dark'],
      description: 'Surface theme mode.',
    },
    stickyHeader: {
      control: 'boolean',
      description: 'AutoTable sticky table header.',
    },
    activeToolbarTab: {
      control: 'select',
      options: ['all', 'active', 'pending'],
      description: 'Initial AutoTable toolbar tab filter.',
    },
    density: {
      control: 'inline-radio',
      options: ['compact', 'default', 'comfortable'],
      description: 'AutoTable row density.',
    },
    bordered: {
      control: 'boolean',
      description: 'Bordered presentation for LightFilter and ProDescriptions.',
    },
  },
  args: {
    kind: 'auto-table',
    theme: 'light',
    stickyHeader: true,
    activeToolbarTab: 'all',
    density: 'default',
    bordered: true,
  },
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
  args: {
    kind: 'auto-table',
    stickyHeader: true,
    activeToolbarTab: 'all',
    density: 'default',
  },
};

export const LightFilterBar = {
  args: {
    kind: 'light-filter',
    bordered: true,
  },
};

export const ModalAndDrawerForm = {
  args: {
    kind: 'modal-drawer',
  },
};

export const ProDescriptionsSummary = {
  args: {
    kind: 'descriptions',
    bordered: true,
  },
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText(/ORD-2026-101/i)).toBeTruthy();
  },
};
