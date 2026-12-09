import { expect, userEvent, within } from 'storybook/test';
import PrimitivesShowcaseStory from './PrimitivesShowcaseStory.svelte';

const meta = {
  title: 'Primitives/Showcase',
  component: PrimitivesShowcaseStory,
  parameters: {
    docs: {
      description: {
        component:
          'Interactive showcase of @svadmin/ui/primitives layout, overflow, timeline, statistic, countdown, carousel, watermark, numeric, slider, rate, OTP, and mentions controls.',
      },
    },
  },
};

export default meta;

export const LayoutAndOverflow = {
  render: () => ({ Component: PrimitivesShowcaseStory, props: { kind: 'layout-overflow' } }),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const canvas = within(canvasElement);
    expect(canvasElement.querySelector('[data-story="primitives-layout-overflow"]')).toBeTruthy();
    expect(canvas.getByText('Ingress Gateway')).toBeTruthy();
    expect(canvas.getByText('Production')).toBeTruthy();
  },
};

export const FeedbackAndTimeline = {
  render: () => ({ Component: PrimitivesShowcaseStory, props: { kind: 'feedback-timeline' } }),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const canvas = within(canvasElement);
    expect(canvasElement.querySelector('[data-story="primitives-feedback-timeline"]')).toBeTruthy();
    expect(canvas.getByText('Schema Validated')).toBeTruthy();
    const advanceBtn = canvas.getByRole('button', { name: 'Advance Slide' });
    await userEvent.click(advanceBtn);
    expect(canvas.getByText('Active slide: 2 / 3')).toBeTruthy();
  },
};

export const InputsAndFormatting = {
  render: () => ({ Component: PrimitivesShowcaseStory, props: { kind: 'inputs-controls' } }),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const canvas = within(canvasElement);
    expect(canvasElement.querySelector('[data-story="primitives-inputs-controls"]')).toBeTruthy();
    const applyBtn = canvas.getByRole('button', { name: 'Apply Primitive Settings' });
    await userEvent.click(applyBtn);
    expect(canvas.getByTestId('primitives-summary').textContent).toContain('Submissions: 1');
  },
};
