import { expect, userEvent, within } from 'storybook/test';
import Wave29PrimitivesStory from './Wave29PrimitivesStory.svelte';

const meta = {
  title: 'Design System/Wave 29 Primitives',
  component: Wave29PrimitivesStory,
};

export default meta;

export const SearchAndButtonGroup = {
  render: () => ({ Component: Wave29PrimitivesStory, props: { kind: 'search-group' } }),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const canvas = within(canvasElement);
    expect(canvasElement.querySelector('[data-svadmin-component="InputSearch"]')).toBeTruthy();
    expect(canvasElement.querySelector('[data-svadmin-component="ButtonGroup"]')).toBeTruthy();
    expect(canvas.getByRole('button', { name: 'Day' })).toBeTruthy();
  },
};

export const CheckableTagAndTimer = {
  render: () => ({ Component: Wave29PrimitivesStory, props: { kind: 'tag-timer' } }),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const tagHost = canvasElement.querySelector('[data-svadmin-component="CheckableTag"]');
    expect(tagHost?.getAttribute('data-checked')).toBe('false');
    const tagBtn = tagHost?.querySelector('button');
    if (tagBtn) await userEvent.click(tagBtn);
    expect(tagHost?.getAttribute('data-checked')).toBe('true');
    expect(canvasElement.querySelector('[data-svadmin-component="StatisticTimer"]')).toBeTruthy();
  },
};
