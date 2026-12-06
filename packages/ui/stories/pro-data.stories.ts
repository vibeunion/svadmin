import ProDataStory from './ProDataStory.svelte';

const meta = {
  title: 'Pro/Data Display & Inline Editing',
  component: ProDataStory,
  parameters: {
    docs: {
      description: {
        component:
          'Schema-aware Pro data surfaces including ProList (ItemList), ProDescriptions, EditableTable, and sticky FooterToolbar.',
      },
    },
  },
};

export default meta;

export const ProListGrid = {
  render: () => ({ Component: ProDataStory, props: { kind: 'pro-list' } }),
};

export const ProDescriptionsEditable = {
  render: () => ({ Component: ProDataStory, props: { kind: 'pro-descriptions' } }),
};

export const EditableGrid = {
  render: () => ({ Component: ProDataStory, props: { kind: 'editable-table' } }),
};

export const StickyFooterBar = {
  render: () => ({ Component: ProDataStory, props: { kind: 'footer-toolbar' } }),
};
