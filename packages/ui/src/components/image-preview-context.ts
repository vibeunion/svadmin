import { getContext, setContext } from 'svelte';

export interface PreviewGroupItem {
  id: string;
  src: string;
  alt: string;
}

export interface ImagePreviewGroupContext {
  register: (item: PreviewGroupItem) => void;
  unregister: (id: string) => void;
  openById: (id: string) => void;
}

const IMAGE_PREVIEW_GROUP_KEY = Symbol('svadmin-image-preview-group');

export function provideImagePreviewGroup(ctx: ImagePreviewGroupContext): void {
  setContext(IMAGE_PREVIEW_GROUP_KEY, ctx);
}

export function useImagePreviewGroup(): ImagePreviewGroupContext | undefined {
  return getContext<ImagePreviewGroupContext | undefined>(IMAGE_PREVIEW_GROUP_KEY);
}
