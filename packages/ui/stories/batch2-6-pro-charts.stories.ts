import { expect, within } from 'storybook/test';
import BatchProShowcaseStory from './BatchProShowcaseStory.svelte';

const meta = {
  title: 'Pro/Modular Forms, Access & Extended Charts',
  component: BatchProShowcaseStory,
  parameters: {
    docs: {
      description: {
        component:
          'Modular ProForm* fields (ProForm, ProFormText, ProFormSelect, ProFormDigit, ProFormSwitch, ProFormCheckbox, ProFormSlider), Access guard, PageContainer, ProCard, ProDescriptions, and extended @svadmin/charts (ComboChart, VennChart, TinyProgress, ParallelChart, OrganizationGraph).',
      },
    },
  },
};

export default meta;

export const ModularProFormFields = {
  render: () => ({ Component: BatchProShowcaseStory, props: { kind: 'pro-forms' } }),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('Modular ProForm Suite')).toBeTruthy();
    expect(canvas.getByText('Service Name')).toBeTruthy();
    expect(canvas.getByText('Autoscaling')).toBeTruthy();
    expect(canvas.getByText('CPU Target (%)')).toBeTruthy();
  },
};

export const AccessAndPageContainer = {
  render: () => ({ Component: BatchProShowcaseStory, props: { kind: 'pro-access' } }),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('Access & Summary')).toBeTruthy();
    expect(canvas.getByText('Service Metadata')).toBeTruthy();
  },
};

export const ExtendedChartsGallery = {
  render: () => ({ Component: BatchProShowcaseStory, props: { kind: 'pro-charts' } }),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('ComboChart & TinyProgress')).toBeTruthy();
    expect(canvas.getByText('VennChart & ParallelChart')).toBeTruthy();
    expect(canvas.getByText('OrganizationGraph')).toBeTruthy();
    expect(canvas.getAllByText('Avery Chen').length).toBeGreaterThan(0);
  },
};
