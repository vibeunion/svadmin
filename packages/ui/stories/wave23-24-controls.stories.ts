import { expect, userEvent, within } from 'storybook/test';
import Wave2324ControlsStory from './Wave2324ControlsStory.svelte';

const meta = {
  title: 'Design System/Wave 23-24 Controls & Layout',
  component: Wave2324ControlsStory,
  parameters: {
    docs: {
      description: {
        component:
          'ConfigProvider ControlVariant, standalone CheckboxGroup & local AutoComplete, Cascader/TreeSelect showCheckedStrategy, Steps progress ring & inline mode, and 24-grid ProCardGroup.',
      },
    },
  },
};

export default meta;

export const ControlVariants = {
  render: () => ({ Component: Wave2324ControlsStory, props: { kind: 'control-variants' } }),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const canvas = within(canvasElement);
    const input = canvas.getByLabelText('Variant text input');
    expect(input.getAttribute('data-variant')).toBe('outlined');
    await userEvent.click(canvas.getByRole('radio', { name: 'filled' }));
    expect(input.getAttribute('data-variant')).toBe('filled');
  },
};

export const CheckboxGroupAndAutoComplete = {
  render: () => ({ Component: Wave2324ControlsStory, props: { kind: 'checkbox-autocomplete' } }),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const canvas = within(canvasElement);
    const selectAll = canvas.getByRole('checkbox', { name: 'Select all' });
    await userEvent.click(selectAll);
    expect(selectAll.getAttribute('aria-checked')).toBe('true');
    const combo = canvas.getByRole('combobox', { name: 'Service lookup' });
    await userEvent.click(combo);
    const auditOption = await within(canvasElement.ownerDocument.body).findByRole('option', { name: /Audit Stream/i });
    await userEvent.click(auditOption);
    expect((combo as HTMLInputElement).value).toContain('Audit Stream');
  },
};

export const CheckedStrategies = {
  render: () => ({ Component: Wave2324ControlsStory, props: { kind: 'checked-strategy' } }),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const cascader = canvasElement.querySelector('[data-testid="cascader"]');
    expect(cascader).toBeTruthy();
  },
};

export const ProCardGridAndSteps = {
  render: () => ({ Component: Wave2324ControlsStory, props: { kind: 'procard-steps' } }),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    expect(canvasElement.querySelector('[data-step-percent="65"]')).toBeTruthy();
    expect(canvasElement.querySelector('[data-type="inline"]')).toBeTruthy();
    expect(canvasElement.querySelector('[data-svadmin-component="ProCardGroup"]')).toBeTruthy();
  },
};
