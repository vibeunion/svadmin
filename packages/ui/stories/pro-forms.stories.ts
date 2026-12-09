import ProFormsStory from './ProFormsStory.svelte';

const meta = {
  title: 'Pro/Form Workflows',
  component: ProFormsStory,
  tags: ['autodocs'],
  argTypes: {
    kind: {
      control: 'select',
      options: ['modal-form', 'drawer-form', 'step-form', 'beta-schema-form', 'login-form-page'],
      description: 'Active form workflow pattern.',
    },
    theme: {
      control: 'inline-radio',
      options: ['light', 'dark'],
      description: 'Surface theme mode.',
    },
    layoutType: {
      control: 'select',
      options: ['Form', 'QueryFilter', 'LightFilter', 'StepsForm', 'ModalForm', 'DrawerForm', 'Embed'],
      description: 'BetaSchemaForm layout mode.',
    },
    layout: {
      control: 'inline-radio',
      options: ['vertical', 'horizontal', 'inline'],
      description: 'Form label and field layout.',
    },
    cols: {
      control: 'select',
      options: [1, 2, 3, 4],
      description: 'Grid column count for BetaSchemaForm.',
    },
    grid: {
      control: 'boolean',
      description: 'Enable responsive grid layout.',
    },
    disabled: {
      control: 'boolean',
      description: 'Disable form inputs.',
    },
    readonly: {
      control: 'boolean',
      description: 'Render schema form in read-only mode.',
    },
    loginTitle: {
      control: 'text',
      description: 'LoginFormPage heading title.',
    },
    loginSubTitle: {
      control: 'text',
      description: 'LoginFormPage subtitle.',
    },
    activityTitle: {
      control: 'text',
      description: 'LoginFormPage side activity card title.',
    },
  },
  args: {
    kind: 'beta-schema-form',
    theme: 'light',
    layoutType: 'Form',
    layout: 'vertical',
    cols: 2,
    grid: true,
    disabled: false,
    readonly: false,
    loginTitle: 'SVAdmin Cloud Console',
    loginSubTitle: 'Enterprise unified operations workspace',
    activityTitle: 'Release R4-5 Highlights',
  },
  parameters: {
    docs: {
      description: {
        component:
          'Enterprise form workflows: ModalForm, DrawerForm, StepForm, schema-driven BetaSchemaForm (Form/QueryFilter/LightFilter/StepsForm), and LoginFormPage.',
      },
    },
  },
};

export default meta;

export const BetaSchemaFormPlayground = {
  args: {
    kind: 'beta-schema-form',
    layoutType: 'Form',
    cols: 2,
    grid: true,
  },
};

export const BetaSchemaQueryFilter = {
  args: {
    kind: 'beta-schema-form',
    layoutType: 'QueryFilter',
    cols: 3,
  },
};

export const LoginFormPageShowcase = {
  args: {
    kind: 'login-form-page',
    loginTitle: 'SVAdmin Cloud Console',
    loginSubTitle: 'Enterprise unified operations workspace',
    activityTitle: 'Release R4-5 Highlights',
  },
  parameters: {
    layout: 'fullscreen',
  },
};

export const ModalQuickCreate = {
  args: {
    kind: 'modal-form',
  },
};

export const DrawerQuickCreate = {
  args: {
    kind: 'drawer-form',
  },
};

export const MultiStepForm = {
  args: {
    kind: 'step-form',
  },
};
