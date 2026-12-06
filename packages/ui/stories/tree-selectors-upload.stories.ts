import TreeSelectorsUploadStory from './TreeSelectorsUploadStory.svelte';

const meta = {
  title: 'Primitives/Trees, Selectors & Media Controls',
  component: TreeSelectorsUploadStory,
  parameters: {
    docs: {
      description: {
        component:
          'Interactive showcases for Tree, TreeSelect, Cascader, Transfer, FileUpload media wall, NumberInput stepper/stringMode, and gradient ColorPicker.',
      },
    },
  },
};

export default meta;

export const TreeAndTreeSelect = {
  render: () => ({ Component: TreeSelectorsUploadStory, props: { kind: 'tree' } }),
};

export const CascaderAndTransfer = {
  render: () => ({ Component: TreeSelectorsUploadStory, props: { kind: 'cascader-transfer' } }),
};

export const FileUploadMedia = {
  render: () => ({ Component: TreeSelectorsUploadStory, props: { kind: 'upload' } }),
};

export const NumberAndGradientColor = {
  render: () => ({ Component: TreeSelectorsUploadStory, props: { kind: 'numeric-gradient' } }),
};
