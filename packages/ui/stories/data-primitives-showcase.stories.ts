import { expect, within } from 'storybook/test';
import DataPrimitivesShowcaseStory from './DataPrimitivesShowcaseStory.svelte';

const meta = {
  title: 'Primitives & Auth/Data & Form Building Blocks',
  component: DataPrimitivesShowcaseStory,
  parameters: {
    docs: {
      description: {
        component:
          'Coverage for InputPair, DataTable, Cascader, TreeTransfer, and LoginPage.',
      },
    },
  },
};

export default meta;

export const InputPairWindow = {
  render: () => ({ Component: DataPrimitivesShowcaseStory, props: { kind: 'input-pair' } }),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByLabelText('Start window')).toBeTruthy();
    expect(canvas.getByLabelText('End window')).toBeTruthy();
    expect(canvas.getByTestId('input-pair-readout').textContent).toContain('09:00 to 18:00');
  },
};

export const DataTableSelectable = {
  render: () => ({ Component: DataPrimitivesShowcaseStory, props: { kind: 'data-table' } }),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('Identity Gateway')).toBeTruthy();
    expect(canvas.getByText('Billing Worker')).toBeTruthy();
    expect(canvas.getByText(/Selected rows: svc-1/)).toBeTruthy();
  },
};

export const CascaderAndTreeTransfer = {
  render: () => ({ Component: DataPrimitivesShowcaseStory, props: { kind: 'cascader-tree-transfer' } }),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('Available Scopes')).toBeTruthy();
    expect(canvas.getByText('Assigned Scopes')).toBeTruthy();
  },
};

export const LoginFormModes = {
  render: () => ({ Component: DataPrimitivesShowcaseStory, props: { kind: 'login-form' } }),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByText('SVAdmin Workspace')).toBeTruthy();
    expect(canvas.getByText('Demo credentials prefilled')).toBeTruthy();
  },
};
