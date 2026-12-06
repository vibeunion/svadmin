<script lang="ts">
  import {
    ChevronLeft,
    ChevronRight,
    Download,
    FlipHorizontal,
    FlipVertical,
    RefreshCw,
    RotateCcw,
    RotateCw,
    X,
    ZoomIn,
    ZoomOut,
  } from '@lucide/svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import { Button } from './ui/button/index.js';
  import * as Dialog from './ui/dialog/index.js';
  import { componentText } from './component-messages.js';
  import { cn } from '../utils.js';

  export interface PreviewImage {
    src: string;
    alt: string;
  }

  interface Props {
    src: string;
    alt?: string;
    images?: PreviewImage[];
    initialIndex?: number;
    hideTrigger?: boolean;
    open?: boolean;
    class?: string;
  }

  let {
    src,
    alt = '',
    images = [],
    initialIndex = 0,
    hideTrigger = false,
    open = $bindable(false),
    class: className = '',
  }: Props = $props();
  const i18n = useTranslation();

  const gallery = $derived(images.length > 0 ? images : [{ src, alt }]);
  let index = $state(0);
  let scale = $state(1);
  let rotation = $state(0);
  let flipX = $state(false);
  let flipY = $state(false);
  let panX = $state(0);
  let panY = $state(0);
  let dragging = $state(false);
  let dragStart = { x: 0, y: 0, panX: 0, panY: 0 };
  const current = $derived(gallery[Math.max(0, Math.min(index, gallery.length - 1))] ?? { src, alt });

  $effect(() => {
    if (open) {
      index = Math.max(0, Math.min(initialIndex, Math.max(0, gallery.length - 1)));
    }
  });

  function resetView(): void {
    scale = 1;
    rotation = 0;
    flipX = false;
    flipY = false;
    panX = 0;
    panY = 0;
    dragging = false;
  }
  function zoom(delta: number): void {
    const next = Math.min(3, Math.max(0.5, Number((scale + delta).toFixed(2))));
    scale = next;
    if (next <= 1) {
      panX = 0;
      panY = 0;
      dragging = false;
    }
  }
  function setOriginalScale(): void {
    scale = 1;
    panX = 0;
    panY = 0;
    dragging = false;
  }
  function rotate(delta: number): void { rotation = (rotation + delta + 360) % 360; }

  function show(target = 0): void {
    index = target;
    resetView();
    open = true;
  }

  function move(delta: number): void {
    index = (index + delta + gallery.length) % gallery.length;
    panX = 0;
    panY = 0;
    dragging = false;
  }

  function handlePointerDown(event: PointerEvent): void {
    if (scale <= 1) return;
    dragging = true;
    dragStart = { x: event.clientX, y: event.clientY, panX, panY };
    (event.currentTarget as HTMLElement | null)?.setPointerCapture?.(event.pointerId);
  }

  function handlePointerMove(event: PointerEvent): void {
    if (!dragging) return;
    panX = Math.round(dragStart.panX + (event.clientX - dragStart.x));
    panY = Math.round(dragStart.panY + (event.clientY - dragStart.y));
  }

  function handlePointerUp(event: PointerEvent): void {
    if (!dragging) return;
    dragging = false;
    (event.currentTarget as HTMLElement | null)?.releasePointerCapture?.(event.pointerId);
  }

  const imageTransform = $derived.by(() => {
    const base = `scale(${flipX ? -scale : scale}, ${flipY ? -scale : scale}) rotate(${rotation}deg)`;
    return panX !== 0 || panY !== 0 ? `translate(${panX}px, ${panY}px) ${base}` : base;
  });

  function handleWheel(event: WheelEvent): void {
    event.preventDefault();
    zoom(event.deltaY < 0 ? 0.25 : -0.25);
  }

  function handleKeydown(event: KeyboardEvent): void {
    if (!open) return;
    if (event.key === 'ArrowLeft' && gallery.length > 1) move(-1);
    else if (event.key === 'ArrowRight' && gallery.length > 1) move(1);
    else if (event.key === '+' || event.key === '=') zoom(0.25);
    else if (event.key === '-') zoom(-0.25);
    else if (event.key === '0') resetView();
  }
</script>

<svelte:window onkeydown={handleKeydown} />

{#if !hideTrigger}
  <button type="button" class={cn('svadmin-image-preview__trigger', className)} aria-label={`Open ${alt || 'image'} preview`} onclick={() => show()}>
    <img {src} {alt} loading="lazy" />
    <span class="svadmin-image-preview__overlay" aria-hidden="true"><ZoomIn size={18} /></span>
  </button>
{/if}

<Dialog.Root bind:open>
  <Dialog.Content class="svadmin-image-preview">
    <Dialog.Title class="svadmin-image-preview__title">{current.alt || alt || 'Image preview'}</Dialog.Title>
    <div class="svadmin-image-preview__stage" onwheel={handleWheel}>
      <img
        src={current.src}
        alt={current.alt || alt}
        draggable="false"
        data-dragging={dragging ? 'true' : undefined}
        style:transform={imageTransform}
        style:cursor={scale > 1 ? (dragging ? 'grabbing' : 'grab') : undefined}
        onpointerdown={handlePointerDown}
        onpointermove={handlePointerMove}
        onpointerup={handlePointerUp}
        onpointercancel={handlePointerUp}
      />
      <div class="svadmin-image-preview__toolbar" role="toolbar" aria-label="Image controls">
        <Button variant="secondary" size="icon-sm" aria-label="Zoom out" disabled={scale <= 0.5} onclick={() => zoom(-0.25)}><ZoomOut size={16} /></Button>
        <span class="svadmin-image-preview__zoom" aria-live="polite">{Math.round(scale * 100)}%</span>
        <Button variant="secondary" size="icon-sm" aria-label="Zoom in" disabled={scale >= 3} onclick={() => zoom(0.25)}><ZoomIn size={16} /></Button>
        <Button variant="secondary" size="sm" class="h-7 px-2 text-xs font-mono" aria-label="Actual size" onclick={setOriginalScale}>1:1</Button>
        <Button variant="secondary" size="icon-sm" aria-label={componentText(i18n, i18n.locale, 'imagePreview.rotateLeft')} onclick={() => rotate(-90)}><RotateCcw size={16} /></Button>
        <Button variant="secondary" size="icon-sm" aria-label="Rotate" onclick={() => rotate(90)}><RotateCw size={16} /></Button>
        <Button variant="secondary" size="icon-sm" aria-label={componentText(i18n, i18n.locale, 'imagePreview.flipX')} aria-pressed={flipX} onclick={() => (flipX = !flipX)}><FlipHorizontal size={16} /></Button>
        <Button variant="secondary" size="icon-sm" aria-label={componentText(i18n, i18n.locale, 'imagePreview.flipY')} aria-pressed={flipY} onclick={() => (flipY = !flipY)}><FlipVertical size={16} /></Button>
        <Button variant="secondary" size="icon-sm" aria-label={componentText(i18n, i18n.locale, 'imagePreview.reset')} onclick={resetView}><RefreshCw size={16} /></Button>
        <a class="svadmin-image-preview__download" href={current.src} download={current.alt || alt || 'image'} aria-label="Download image"><Download size={16} /></a>
      </div>
      {#if gallery.length > 1}
        <Button variant="secondary" size="icon-sm" class="svadmin-image-preview__prev" aria-label="Previous image" onclick={() => move(-1)}><ChevronLeft size={18} /></Button>
        <Button variant="secondary" size="icon-sm" class="svadmin-image-preview__next" aria-label="Next image" onclick={() => move(1)}><ChevronRight size={18} /></Button>
      {/if}
    </div>
    {#if gallery.length > 1}
      <div class="svadmin-image-preview__thumbs">
        {#each gallery as image, item (image.src)}
          <button type="button" aria-label={image.alt} aria-pressed={item === index} onclick={() => (index = item)}>
            <img src={image.src} alt="" />
          </button>
        {/each}
      </div>
    {/if}
    <Dialog.Close>
      {#snippet child({ props })}
        <Button {...props} variant="ghost" size="icon-sm" class="svadmin-image-preview__close" aria-label="Close preview"><X size={18} /></Button>
      {/snippet}
    </Dialog.Close>
  </Dialog.Content>
</Dialog.Root>

<style>
  .svadmin-image-preview__trigger { position: relative; display: block; overflow: hidden; width: 100%; max-width: 100%; padding: 0; border: 0; border-radius: var(--radius-md); background: var(--muted); cursor: zoom-in; }
  .svadmin-image-preview__trigger img { display: block; width: 100%; height: auto; }
  .svadmin-image-preview__overlay { position: absolute; inset: 0; display: grid; place-items: center; background: rgb(0 0 0 / 0.25); color: var(--primary-foreground); opacity: 0; transition: opacity var(--svadmin-motion-duration-fast) var(--svadmin-motion-easing); }
  .svadmin-image-preview__trigger:hover .svadmin-image-preview__overlay, .svadmin-image-preview__trigger:focus-visible .svadmin-image-preview__overlay { opacity: 1; }
  .svadmin-image-preview { width: min(64rem, calc(100vw - 2rem)); max-height: calc(100vh - 2rem); overflow: auto; }
  .svadmin-image-preview__title { padding-inline-end: var(--svadmin-space-6); font-size: var(--svadmin-text-body); }
  .svadmin-image-preview__stage { position: relative; display: grid; place-items: center; aspect-ratio: 16 / 9; max-height: 70vh; background: var(--muted); border-radius: var(--radius-md); }
  .svadmin-image-preview__stage img { max-width: 100%; max-height: 70vh; object-fit: contain; transition: transform var(--svadmin-motion-standard) var(--svadmin-motion-easing); }
  .svadmin-image-preview__toolbar { position: absolute; inset-block-end: var(--svadmin-space-2); display: flex; flex-wrap: wrap; align-items: center; gap: var(--svadmin-space-1); padding: var(--svadmin-space-1); border: 1px solid var(--border); border-radius: var(--radius-md); background: var(--card); box-shadow: var(--svadmin-shadow-surface); }
  .svadmin-image-preview__zoom { min-width: 3rem; color: var(--muted-foreground); font-size: var(--svadmin-text-caption); text-align: center; }
  .svadmin-image-preview__download { display: inline-flex; align-items: center; justify-content: center; width: 2rem; height: 2rem; border-radius: var(--radius-sm); color: var(--foreground); }
  .svadmin-image-preview__download:hover { background: var(--accent); }
  .svadmin-image-preview__prev { position: absolute; inset-inline-start: var(--svadmin-space-2); }
  .svadmin-image-preview__next { position: absolute; inset-inline-end: var(--svadmin-space-2); }
  .svadmin-image-preview__thumbs { display: flex; gap: var(--svadmin-space-2); padding-block-start: var(--svadmin-space-2); overflow-x: auto; }
  .svadmin-image-preview__thumbs button { flex: 0 0 auto; width: 3.5rem; height: 3.5rem; padding: 0; border: 2px solid transparent; border-radius: var(--radius-sm); background: var(--muted); overflow: hidden; }
  .svadmin-image-preview__thumbs button[aria-pressed='true'] { border-color: var(--primary); }
  .svadmin-image-preview__thumbs img { width: 100%; height: 100%; object-fit: cover; }
  .svadmin-image-preview__close { position: absolute; inset-block-start: var(--svadmin-space-2); inset-inline-end: var(--svadmin-space-2); }
</style>
