import { expect, userEvent, within } from 'storybook/test';
import ProWorkflowShowcaseStory from './ProWorkflowShowcaseStory.svelte';

const meta = {
  title: 'Pro/Workflow Showcase',
  component: ProWorkflowShowcaseStory,
  parameters: {
    docs: {
      description: {
        component:
          'Comprehensive @svadmin/ui/pro showcase covering ProTable, EditableTable, DraggableRowTable, ProForm, StepsForm, ModalForm, DrawerForm, BetaSchemaForm, QueryFilter, LightFilter, ProDescriptions, ProCard, CheckCard, and ItemList.',
      },
    },
  },
};

export default meta;

export const ProTablesSuite = {
  render: () => ({ Component: ProWorkflowShowcaseStory, props: { kind: 'pro-tables' } }),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const canvas = within(canvasElement);
    expect(canvasElement.querySelector('[data-story="pro-tables-showcase"]')).toBeTruthy();
    expect(canvas.getByText('max_rps')).toBeTruthy();
    expect(canvas.getByText('Schema Lint')).toBeTruthy();
  },
};

export const ProFormsAndSteps = {
  render: () => ({ Component: ProWorkflowShowcaseStory, props: { kind: 'pro-forms' } }),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const canvas = within(canvasElement);
    expect(canvasElement.querySelector('[data-story="pro-forms-showcase"]')).toBeTruthy();
    expect(canvas.getAllByText('Identity').length).toBeGreaterThan(0);
    expect(canvas.getAllByText('Capacity').length).toBeGreaterThan(0);
  },
};

export const ProFiltersAndOverlays = {
  render: () => ({ Component: ProWorkflowShowcaseStory, props: { kind: 'pro-filters-overlays' } }),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const canvas = within(canvasElement);
    expect(canvasElement.querySelector('[data-story="pro-filters-overlays-showcase"]')).toBeTruthy();
    const searchBtn = canvas.getByRole('button', { name: 'Run Query' });
    await userEvent.click(searchBtn);
    expect(canvas.getByTestId('pro-query-count').textContent).toContain('Queries run: 1');
  },
};

export const ProCardsAndDisplay = {
  render: () => ({ Component: ProWorkflowShowcaseStory, props: { kind: 'pro-cards-display' } }),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const canvas = within(canvasElement);
    expect(canvasElement.querySelector('[data-story="pro-cards-display-showcase"]')).toBeTruthy();
    expect(canvas.getByText('Enabled')).toBeTruthy();
    await userEvent.click(canvas.getByRole('button', { name: 'Toggle Governance' }));
    expect(canvas.getByText('Disabled')).toBeTruthy();
  },
};
