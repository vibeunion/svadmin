import EnterpriseModulesStory from './EnterpriseModulesStory.svelte';

const meta = {
  title: 'Enterprise/Schema Form, Tabs & Theme Studio',
  component: EnterpriseModulesStory,
  parameters: {
    docs: {
      description: {
        component:
          'Schema-driven dynamic conditions/computed fields (disabledWhen, requiredWhen, multiply), draggable EditableTable, MultiTabKeepAlive workspace tabs, and ThemeSettingsDrawer with density & JSON/DTCG import.',
      },
    },
  },
};

export default meta;

export const SchemaFormReactions = {
  render: () => ({ Component: EnterpriseModulesStory, props: { kind: 'schema-form' } }),
};

export const EditableDataGrid = {
  render: () => ({ Component: EnterpriseModulesStory, props: { kind: 'editable-table' } }),
};

export const WorkspaceTabs = {
  render: () => ({ Component: EnterpriseModulesStory, props: { kind: 'multi-tab' } }),
};

export const ThemePreferencesDrawer = {
  render: () => ({ Component: EnterpriseModulesStory, props: { kind: 'theme-drawer' } }),
};
