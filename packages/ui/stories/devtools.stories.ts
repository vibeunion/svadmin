import { expect } from 'storybook/test';
import DevToolsStory from './DevToolsStory.svelte';

const meta = {
  title: 'Diagnostics/DevTools',
  component: DevToolsStory,
  parameters: {
    docs: {
      description: {
        component:
          'In-app DevTools dock and State/SSE inspector panel backed by @svadmin/devtools and @svadmin/core context.',
      },
    },
  },
};

export default meta;

export const DockedInspector = {
  render: () => ({ Component: DevToolsStory, props: { kind: 'dock' } }),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    expect(canvasElement.querySelector('[data-story="devtools-dock"]')).toBeTruthy();
  },
};

export const StateAndSsePanel = {
  render: () => ({ Component: DevToolsStory, props: { kind: 'state-panel' } }),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const panel = canvasElement.querySelector('[data-story="devtools-state-panel"]');
    expect(panel).toBeTruthy();
    expect(panel?.textContent).toContain('canViewOrders');
  },
};
