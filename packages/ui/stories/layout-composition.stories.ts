import LayoutCompositionStory from './LayoutCompositionStory.svelte';

const meta = {
  title: 'Primitives & Pro/Layout Composition',
  component: LayoutCompositionStory,
  parameters: {
    docs: {
      description: {
        component:
          'Responsive OverflowList, collapsible Splitter, Masonry waterfall, CheckCardGroup & StatisticCardGroup, async MentionsInput, and draggable DynamicFormList.',
      },
    },
  },
};

export default meta;

export const OverflowNavList = {
  render: () => ({ Component: LayoutCompositionStory, props: { kind: 'overflow-list' } }),
};

export const CollapsibleSplitter = {
  render: () => ({ Component: LayoutCompositionStory, props: { kind: 'splitter' } }),
};

export const ResponsiveMasonry = {
  render: () => ({ Component: LayoutCompositionStory, props: { kind: 'masonry' } }),
};

export const CheckAndStatisticCardGroups = {
  render: () => ({ Component: LayoutCompositionStory, props: { kind: 'pro-card-groups' } }),
};

export const AsyncMentions = {
  render: () => ({ Component: LayoutCompositionStory, props: { kind: 'mentions-async' } }),
};

export const DraggableInlineFormList = {
  render: () => ({ Component: LayoutCompositionStory, props: { kind: 'dynamic-list-inline' } }),
};
