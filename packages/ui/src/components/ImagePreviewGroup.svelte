<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import ImagePreview, { type PreviewImage } from './ImagePreview.svelte';
  import { provideImagePreviewGroup, type PreviewGroupItem } from './image-preview-context.js';
  import { cn } from '../utils.js';

  interface Props {
    images?: PreviewImage[];
    open?: boolean;
    current?: number | undefined;
    onChange?: ((current: number, prevCurrent: number) => void) | undefined;
    scales?: number[] | undefined;
    maskClosable?: boolean | undefined;
    closable?: boolean | undefined;
    actions?: Snippet<[{ index: number; total: number }]> | undefined;
    actionsLayout?: string[] | undefined;
    children?: Snippet;
    class?: string;
  }

  let {
    images: explicitImages = [],
    open = $bindable(false),
    current,
    onChange,
    scales,
    maskClosable,
    closable,
    actions: customActions,
    actionsLayout,
    children,
    class: className = '',
  }: Props = $props();

  let registered = $state<PreviewGroupItem[]>([]);
  let activeIndex = $state(0);
  const effectiveIndex = $derived(current !== undefined ? current : activeIndex);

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
      const nextIdx = idx >= 0 ? idx : 0;
      const prevIdx = effectiveIndex;
      activeIndex = nextIdx;
      onChange?.(nextIdx, prevIdx);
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
  {#snippet forwardedActions()}
    {@render customActions?.({ index: effectiveIndex, total: resolvedImages.length })}
  {/snippet}
  <ImagePreview
    hideTrigger
    bind:open
    src={firstSrc}
    images={resolvedImages}
    initialIndex={effectiveIndex}
    onIndexChange={(next, prev) => {
      activeIndex = next;
      onChange?.(next, prev);
    }}
    {scales}
    {maskClosable}
    {closable}
    {actionsLayout}
    actions={customActions ? forwardedActions : undefined}
  />
{/if}
