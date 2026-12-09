<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import ImagePreview, { type PreviewImage } from './ImagePreview.svelte';
  import { provideImagePreviewGroup, type PreviewGroupItem } from './image-preview-context.js';
  import { cn } from '../utils.js';

  interface Props {
    images?: PreviewImage[];
    open?: boolean;
    scales?: number[] | undefined;
    maskClosable?: boolean | undefined;
    closable?: boolean | undefined;
    actions?: Snippet | undefined;
    actionsLayout?: string[] | undefined;
    children?: Snippet;
    class?: string;
  }

  let {
    images: explicitImages = [],
    open = $bindable(false),
    scales,
    maskClosable,
    closable,
    actions,
    actionsLayout,
    children,
    class: className = '',
  }: Props = $props();

  let registered = $state<PreviewGroupItem[]>([]);
  let activeIndex = $state(0);

  provideImagePreviewGroup({
    register(item) {
      untrack(() => {
        const idx = registered.findIndex((entry) => entry.id === item.id);
        if (idx >= 0) {
          const prev = registered[idx];
          if (prev && prev.src === item.src && prev.alt === item.alt) return;
          registered = registered.map((entry) => (entry.id === item.id ? item : entry));
        } else {
          registered = [...registered, item];
        }
      });
    },
    unregister(id) {
      untrack(() => {
        if (!registered.some((entry) => entry.id === id)) return;
        registered = registered.filter((entry) => entry.id !== id);
      });
    },
    openById(id) {
      const idx = registered.findIndex((entry) => entry.id === id);
      activeIndex = idx >= 0 ? idx : 0;
      open = true;
    },
  });

  const resolvedImages = $derived<PreviewImage[]>(
    explicitImages.length > 0
      ? explicitImages
      : registered.map((item) => ({ src: item.src, alt: item.alt })),
  );
  const firstSrc = $derived(resolvedImages[0]?.src ?? '');
</script>

<div class={cn('svadmin-image-preview-group', className)} data-svadmin-component="ImagePreviewGroup">
  {#if children}
    {@render children()}
  {/if}
</div>

{#if open && firstSrc}
  <ImagePreview
    hideTrigger
    bind:open
    src={firstSrc}
    images={resolvedImages}
    initialIndex={activeIndex}
    {scales}
    {maskClosable}
    {closable}
    {actions}
    {actionsLayout}
  />
{/if}
