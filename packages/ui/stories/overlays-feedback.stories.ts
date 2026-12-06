import OverlaysFeedbackStory from './OverlaysFeedbackStory.svelte';

const meta = {
  title: 'Design System/Overlays & Feedback',
  component: OverlaysFeedbackStory,
  parameters: {
    docs: {
      description: {
        component:
          'Enterprise overlays & feedback controls: async Popconfirm, multi-side resizable/push Sheets, draggable & fullscreenable Dialogs, and ImagePreviewGroup lightbox.',
      },
    },
  },
};

export default meta;

export const PopconfirmAsync = {
  render: () => ({ Component: OverlaysFeedbackStory, props: { kind: 'popconfirm-async' } }),
};

export const ResizablePushSheet = {
  render: () => ({ Component: OverlaysFeedbackStory, props: { kind: 'sheet-sides' } }),
};

export const DraggableFullscreenDialog = {
  render: () => ({ Component: OverlaysFeedbackStory, props: { kind: 'dialog-draggable' } }),
};

export const ImageGroupLightbox = {
  render: () => ({ Component: OverlaysFeedbackStory, props: { kind: 'image-group' } }),
};
