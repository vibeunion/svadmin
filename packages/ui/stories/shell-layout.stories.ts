import { expect } from 'storybook/test';
import ShellLayoutStory from './ShellLayoutStory.svelte';

const meta = {
  title: 'Shell/Layout Shell',
  component: ShellLayoutStory,
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'Full Admin Layout shell supporting side, top, and mix navigation, multi-tab bar, header controls, and PageContainer outlet.',
      },
    },
  },
};

export default meta;

export const SideNavigation = {
  render: () => ({ Component: ShellLayoutStory, props: { navigation: 'side', showTabs: true } }),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    expect(canvasElement.querySelector('[data-story="shell-layout"]')).toBeTruthy();
    expect(canvasElement.textContent).toContain('Orders Console');
  },
};

export const TopNavigation = {
  render: () => ({ Component: ShellLayoutStory, props: { navigation: 'top', showTabs: false } }),
};

export const MixNavigation = {
  render: () => ({ Component: ShellLayoutStory, props: { navigation: 'mix', showTabs: true } }),
};
