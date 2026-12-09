import { expect, within } from 'storybook/test';
import AppShellPageExample from './AppShellPageExample.svelte';

export default {
  title: 'Layout / App Shell',
  component: AppShellPageExample,
  tags: ['autodocs'],
  parameters: { layout: 'fullscreen' },
  argTypes: {
    width: {
      control: 'select',
      options: ['narrow', 'default', 'wide', 'full'],
      description: 'Content container width preset.',
    },
    collapsed: {
      control: 'boolean',
      description: 'Collapse navigation rail to icon mode.',
    },
    withSidebarFooter: {
      control: 'boolean',
      description: 'Render account card in the sidebar footer.',
    },
  },
  args: {
    width: 'default',
    collapsed: false,
    withSidebarFooter: false,
  },
};

export const Default = {
  args: { width: 'default', collapsed: false },
  render: () => ({ Component: AppShellPageExample, props: { width: 'default', collapsed: false } }),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('华东检测中心')).toBeTruthy();
  },
};
export const Wide = { args: { width: 'wide' } };
export const Narrow = { args: { width: 'narrow' } };
export const CollapsedRail = {
  args: { collapsed: true },
  render: () => ({ Component: AppShellPageExample, props: { collapsed: true } }),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    expect(canvasElement.querySelector('[data-svadmin-app-shell], main, nav')).toBeTruthy();
  },
};
export const SidebarFooter = { args: { withSidebarFooter: true } };
export const CollapsedSidebarFooter = { args: { withSidebarFooter: true, collapsed: true } };
