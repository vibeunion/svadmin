import { expect, userEvent, within } from 'storybook/test';
import ModalDrawerStory from './ModalDrawerStory.svelte';

const meta = {
  title: 'Design System/Modal & Drawer APIs',
  component: ModalDrawerStory,
  parameters: {
    docs: {
      description: {
        component:
          'Covers declarative, compound, static (Modal.confirm/info), and scoped hook (useApp().modal / DrawerForm + feedback) workflows.',
      },
    },
  },
};

export default meta;

export const ModalCompoundAndStaticAPIs = {
  render: () => ({ Component: ModalDrawerStory, props: { kind: 'modal-compound-static' } }),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('button', { name: 'Declarative Modal' })).toBeTruthy();
    await userEvent.click(canvas.getByRole('button', { name: 'Static Modal.info()' }));
  },
};

export const DrawerDeclarativeAndHookAPIs = {
  render: () => ({ Component: ModalDrawerStory, props: { kind: 'drawer-declarative-hooks' } }),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByRole('button', { name: 'Open right Drawer' })).toBeTruthy();
    expect(canvas.getByRole('button', { name: 'Open DrawerForm' })).toBeTruthy();
  },
};
