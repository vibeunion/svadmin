import { expect, userEvent, within } from 'storybook/test';
import OverlaysFeedbackStory from './OverlaysFeedbackStory.svelte';

const meta = {
  title: 'Design System/Overlays & Feedback',
  component: OverlaysFeedbackStory,
  tags: ['autodocs'],
  argTypes: {
    kind: {
      control: 'select',
      options: ['popconfirm-async', 'sheet-sides', 'dialog-draggable', 'image-group'],
      description: 'Overlay & feedback scenario.',
    },
    theme: {
      control: 'inline-radio',
      options: ['light', 'dark'],
      description: 'Preview surface theme mode.',
    },
  },
  args: {
    kind: 'popconfirm-async',
    theme: 'light',
  },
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
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const canvas = within(canvasElement);
    const trigger = canvas.getByRole('button', { name: 'Open Resizable Sheet' });
    await userEvent.click(trigger);
    expect(document.body.textContent).toContain('Primary Drawer');
  },
};

export const DraggableFullscreenDialog = {
  render: () => ({ Component: OverlaysFeedbackStory, props: { kind: 'dialog-draggable' } }),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const canvas = within(canvasElement);
    const trigger = canvas.getByRole('button', { name: 'Open Draggable Dialog' });
    await userEvent.click(trigger);
    expect(document.body.textContent).toContain('Draggable & Fullscreenable Modal');
  },
};

export const ImageGroupLightbox = {
  render: () => ({ Component: OverlaysFeedbackStory, props: { kind: 'image-group' } }),
  play: async ({ canvasElement }: { canvasElement: HTMLElement }) => {
    const canvas = within(canvasElement);
    expect(canvas.getByAltText('Gallery Item 1')).toBeTruthy();
    expect(canvas.getByAltText('Gallery Item 2')).toBeTruthy();
  },
};
