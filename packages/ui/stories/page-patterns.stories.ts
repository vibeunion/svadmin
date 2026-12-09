import PagePatternExample from './PagePatternExample.svelte';
import TemplatePatternsStory from './TemplatePatternsStory.svelte';

export default {
  title: 'Page Patterns / Business Pages',
  component: PagePatternExample,
  tags: ['autodocs'],
  argTypes: {
    kind: {
      control: 'select',
      options: ['list', 'form', 'detail', 'workspace', 'dashboard'],
      description: 'Standard PagePattern family.',
    },
    viewState: {
      control: 'select',
      options: ['ready', 'empty', 'loading', 'error', 'forbidden'],
      description: 'Page state matrix.',
    },
  },
  args: {
    kind: 'list',
    viewState: 'ready',
  },
  parameters: {
    layout: 'fullscreen',
    docs: {
      description: {
        component:
          'Standard PagePattern states (list/form/detail/workspace/dashboard) and upgraded enterprise templates (WorkplaceTemplate, SearchTableTemplate, AccountCenterTemplate).',
      },
    },
  },
};

export const List = { args: { kind: 'list', viewState: 'ready' } };
export const Form = { args: { kind: 'form', viewState: 'ready' } };
export const Detail = { args: { kind: 'detail', viewState: 'ready' } };
export const Workspace = { args: { kind: 'workspace', viewState: 'ready' } };
export const Dashboard = { args: { kind: 'dashboard', viewState: 'ready' } };
export const Empty = { args: { kind: 'list', viewState: 'empty' } };
export const Loading = { args: { kind: 'list', viewState: 'loading' } };
export const Error = { args: { kind: 'list', viewState: 'error' } };
export const Forbidden = { args: { kind: 'list', viewState: 'forbidden' } };

const templateArgTypes = {
  templateKind: {
    control: 'select',
    options: ['workplace', 'search-table', 'account-center'],
  },
  width: {
    control: 'inline-radio',
    options: ['narrow', 'default', 'wide'],
  },
  title: { control: 'text' },
  description: { control: 'text' },
  activeTab: {
    control: 'inline-radio',
    options: ['articles', 'applications', 'projects'],
  },
  theme: {
    control: 'inline-radio',
    options: ['light', 'dark'],
  },
};

export const WorkplaceTemplateStory = {
  name: 'Template / Workplace',
  argTypes: templateArgTypes,
  args: {
    templateKind: 'workplace',
    width: 'default',
    title: 'Engineering Workplace',
    description: 'Live overview of active projects, KPIs, and operational activity.',
    theme: 'light',
  },
  render: (args: Record<string, unknown>) => ({
    Component: TemplatePatternsStory,
    props: args,
  }),
};

export const SearchTableTemplateStory = {
  name: 'Template / SearchTable',
  argTypes: templateArgTypes,
  args: {
    templateKind: 'search-table',
    width: 'wide',
    title: 'Service Inventory',
    description: 'Searchable, filterable inventory template powered by LightFilter.',
    theme: 'light',
  },
  render: (args: Record<string, unknown>) => ({
    Component: TemplatePatternsStory,
    props: args,
  }),
};

export const AccountCenterTemplateStory = {
  name: 'Template / AccountCenter',
  argTypes: templateArgTypes,
  args: {
    templateKind: 'account-center',
    width: 'wide',
    title: 'Account Center',
    description: 'Profile overview, team memberships, and activity tabs.',
    activeTab: 'articles',
    theme: 'light',
  },
  render: (args: Record<string, unknown>) => ({
    Component: TemplatePatternsStory,
    props: args,
  }),
};
