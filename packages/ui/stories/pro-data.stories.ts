import { expect, within } from 'storybook/test';
import ProDataStory from './ProDataStory.svelte';

const meta = {
  title: 'Pro/Data Display & Inline Editing',
  component: ProDataStory,
  tags: ['autodocs'],
  argTypes: {
    kind: {
      control: 'select',
      options: ['pro-list', 'pro-descriptions', 'editable-table', 'footer-toolbar'],
      description: 'Active Pro data surface.',
    },
    theme: {
      control: 'inline-radio',
      options: ['light', 'dark'],
      description: 'Preview surface theme mode.',
    },
  },
  args: {
    kind: 'pro-list',
    theme: 'light',
  },
  parameters: {
    docs: {
      description: {
        component:
          'Schema-aware Pro data surfaces including ProList (ItemList), ProDescriptions, EditableTable, and sticky FooterToolbar.',
      },
    },
  },
};

export default meta;

export const ProListGrid = {
  render: () => ({ Component: ProDataStory, props: { kind: 'pro-list' } }),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('Primary Gateway')).toBeTruthy();
  },
};

export const ProDescriptionsEditable = {
  render: () => ({ Component: ProDataStory, props: { kind: 'pro-descriptions' } }),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('Cluster Profile')).toBeTruthy();
    expect(canvas.getByText('Core Ledger')).toBeTruthy();
  },
};

export const EditableGrid = {
  render: () => ({ Component: ProDataStory, props: { kind: 'editable-table' } }),
};

export const StickyFooterBar = {
  render: () => ({ Component: ProDataStory, props: { kind: 'footer-toolbar' } }),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('2 pending changes')).toBeTruthy();
  },
};
