import { expect, userEvent, within } from 'storybook/test';
import RuntimeHooksStory from './RuntimeHooksStory.svelte';

const meta = {
  title: 'Runtime/Core Hooks & State',
  component: RuntimeHooksStory,
  parameters: {
    docs: {
      description: {
        component:
          'Interactive previews for @svadmin/core runtime primitives: useRequest, usePagination, provideInitialState, useModel, useAccess, and createRouteTabs.',
      },
    },
  },
};

export default meta;

export const RequestAndPagination = {
  render: () => ({ Component: RuntimeHooksStory, props: { kind: 'request-pagination' } }),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const canvas = within(canvasElement);
    expect(canvasElement.querySelector('[data-story="runtime-request-pagination"]')).toBeTruthy();
    await userEvent.click(canvas.getByRole('button', { name: 'Optimistic Mutate' }));
    expect(canvasElement.textContent).toContain('99 ms');
    await userEvent.click(canvas.getByRole('button', { name: 'Rollback' }));
    expect(canvasElement.textContent).toContain('24 ms');
  },
};

export const ModelsAccessAndRouteTabs = {
  render: () => ({ Component: RuntimeHooksStory, props: { kind: 'models-access-tabs' } }),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const canvas = within(canvasElement);
    expect(canvasElement.querySelector('[data-story="runtime-models-access-tabs"]')).toBeTruthy();
    await userEvent.click(canvas.getByRole('button', { name: 'Open Tab' }));
    expect(canvas.getByRole('tab', { name: 'Order #1' })).toBeTruthy();
  },
};
