import { expect, userEvent, within } from 'storybook/test';
import PrimitivesControlsStory from './PrimitivesControlsStory.svelte';

const meta = {
  title: 'Design System/Primitives & Interactive Pickers',
  component: PrimitivesControlsStory,
  parameters: {
    docs: {
      description: {
        component:
          'Interactive picker panels and layout composition primitives: SpaceCompact, TimePicker, TimeRangePicker, DateTimePicker, ColorPicker, and DigitRangeInput.',
      },
    },
  },
};

export default meta;

export const SpaceCompactBar = {
  render: () => ({ Component: PrimitivesControlsStory, props: { kind: 'space-compact' } }),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByLabelText('Search query') as HTMLInputElement;
    await userEvent.clear(input);
    await userEvent.type(input, 'invoices');
    expect(input.value).toBe('invoices');
  },
};

export const TimePickerPanel = {
  render: () => ({ Component: PrimitivesControlsStory, props: { kind: 'time-picker' } }),
};

export const TimeRangeControl = {
  render: () => ({ Component: PrimitivesControlsStory, props: { kind: 'time-range-picker' } }),
};

export const DateTimePanel = {
  render: () => ({ Component: PrimitivesControlsStory, props: { kind: 'datetime-picker' } }),
};

export const ColorPickerPanel = {
  render: () => ({ Component: PrimitivesControlsStory, props: { kind: 'color-picker' } }),
};

export const DigitRange = {
  render: () => ({ Component: PrimitivesControlsStory, props: { kind: 'digit-range' } }),
};
