import ProFormsStory from './ProFormsStory.svelte';

const meta = {
  title: 'Pro/Form Workflows',
  component: ProFormsStory,
  parameters: {
    docs: {
      description: {
        component:
          'High-frequency enterprise form containers: ModalForm and DrawerForm (with save-and-continue, resetOnOpen, autoFocusFirst) and StepForm.',
      },
    },
  },
};

export default meta;

export const ModalQuickCreate = {
  render: () => ({ Component: ProFormsStory, props: { kind: 'modal-form' } }),
};

export const DrawerQuickCreate = {
  render: () => ({ Component: ProFormsStory, props: { kind: 'drawer-form' } }),
};

export const MultiStepForm = {
  render: () => ({ Component: ProFormsStory, props: { kind: 'step-form' } }),
};
