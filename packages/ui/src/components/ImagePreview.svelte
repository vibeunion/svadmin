<script lang="ts">
  import type { Snippet } from 'svelte';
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
  import { translateForLocale, useTranslation } from '@svadmin/core/i18n';
  import { Button } from './ui/button/index.js';
  import * as Dialog from './ui/dialog/index.js';
  import { resolveSemanticAnatomy, type SemanticSlotResolver, type SemanticSlotsFor } from '../semantic-anatomy.js';
  import { hasComponentConfig, isRtlDirection, useComponentConfig } from './component-config.js';
  import { componentText, resolveComponentLocale } from './component-messages.js';
  import { cn } from '../utils.js';
  import { buildWatermarkOverlayStyle, getWatermarkContext } from './watermark-context.js';

  export interface PreviewImage {
    src: string;
    alt: string;
  }

  interface Props {
    src: string;
    alt?: string;
    images?: PreviewImage[];
    initialIndex?: number;
    onIndexChange?: ((current: number, prev: number) => void) | undefined;
    hideTrigger?: boolean;
    open?: boolean;
    actions?: Snippet | undefined;
    actionsLayout?: string[] | undefined;
    scales?: number[] | undefined;
    scaleStep?: number;
    minScale?: number;
    maxScale?: number;
    maskClosable?: boolean | undefined;
    closable?: boolean | undefined;
    classNames?: SemanticSlotResolver<SemanticSlotsFor<'ImagePreview'>> | undefined;
    styles?: SemanticSlotResolver<SemanticSlotsFor<'ImagePreview'>> | undefined;
    style?: string;
    class?: string;
  }

  let {
    src,
    alt = '',
    images = [],
    initialIndex = 0,
    onIndexChange,
    hideTrigger = false,
    open = $bindable(false),
    actions,
    actionsLayout,
    scales,
    scaleStep = 0.25,
    minScale = 0.5,
    maxScale = 3,
    maskClosable = true,
    closable = true,
    classNames,
    styles,
    style,
    class: className = '',
  }: Props = $props();
  const i18n = useTranslation();
  const config = useComponentConfig();
  const slotMap = $derived(resolveSemanticAnatomy({ component: 'ImagePreview', props: { open, hideTrigger, closable, maskClosable }, baseStyles: { trigger: style }, configClassNames: config.semanticClassNames, configStyles: config.semanticStyles, classNames, styles }));
  const provided = hasComponentConfig();
  const activeLocale = $derived(resolveComponentLocale({
    configLocale: provided ? config.locale : undefined,
    i18nLocale: i18n.locale,
  }));
  function previewText(key: string, en: string, zh: string): string {
    const override = config.localeMessages?.[key];
    if (override !== undefined) return override;
    const normalizedTarget = activeLocale.trim().toLowerCase();
    const normalizedCurrent = i18n.locale?.trim().toLowerCase();
    const useDirect = !normalizedTarget || !normalizedCurrent || normalizedTarget === normalizedCurrent;
    const translated = useDirect ? i18n.t(key) : translateForLocale(activeLocale, key);
    if (translated && translated !== key) {
      return normalizedTarget.startsWith('zh') && translated === en ? zh : translated;
    }
    return normalizedTarget.startsWith('zh') ? zh : en;
  }
  let triggerEl = $state<HTMLButtonElement | null>(null);
  let stageEl = $state<HTMLElement | null>(null);
  const watermarkGetter = getWatermarkContext();
  const watermarkOverlayStyle = $derived(buildWatermarkOverlayStyle(watermarkGetter?.()));

  function hasAction(key: string): boolean {
    if (!actionsLayout || actionsLayout.length === 0) return true;
    return actionsLayout.includes(key);
  }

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

  const sortedScales = $derived(
    scales && scales.length > 0 ? [...scales].filter((n) => Number.isFinite(n) && n > 0).sort((a, b) => a - b) : null,
  );
  const effectiveMinScale = $derived(sortedScales ? (sortedScales[0] ?? minScale) : minScale);
  const effectiveMaxScale = $derived(sortedScales ? (sortedScales.at(-1) ?? maxScale) : maxScale);

  $effect(() => {
    if (open) {
      index = Math.max(0, Math.min(initialIndex, Math.max(0, gallery.length - 1)));
      resetView();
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
    let next: number;
    if (sortedScales && sortedScales.length > 0) {
      if (delta > 0) {
        next = sortedScales.find((s) => s > scale + 1e-6) ?? effectiveMaxScale;
      } else {
        next = [...sortedScales].reverse().find((s) => s < scale - 1e-6) ?? effectiveMinScale;
      }
    } else {
      next = Math.min(effectiveMaxScale, Math.max(effectiveMinScale, Number((scale + delta).toFixed(2))));
    }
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
    const prev = index;
    const next = (index + delta + gallery.length) % gallery.length;
    index = next;
    resetView();
    if (next !== prev) onIndexChange?.(next, prev);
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
    zoom(event.deltaY < 0 ? scaleStep : -scaleStep);
  }

  function handleKeydown(event: KeyboardEvent): void {
    if (!open) return;
    const rtl = isRtlDirection(stageEl ?? triggerEl, config.direction);
    if (event.key === 'ArrowLeft' && gallery.length > 1) move(rtl ? 1 : -1);
    else if (event.key === 'ArrowRight' && gallery.length > 1) move(rtl ? -1 : 1);
    else if (event.key === '+' || event.key === '=') zoom(scaleStep);
    else if (event.key === '-') zoom(-scaleStep);
    else if (event.key === '0') resetView();
  }
</script>

<svelte:window onkeydown={handleKeydown} />

{#if !hideTrigger}
  <button bind:this={triggerEl} type="button" class={cn('svadmin-image-preview__trigger', slotMap.classes.trigger, className)} style={slotMap.styles.trigger} aria-label={previewText('imagePreview.open', `Open ${alt || 'image'} preview`, `预览${alt || '图片'}`)} onclick={() => show()}>
    <img {src} {alt} loading="lazy" />
    <span class="svadmin-image-preview__overlay" aria-hidden="true"><ZoomIn size={18} /></span>
  </button>
{/if}

<Dialog.Root bind:open>
  <Dialog.Content class="svadmin-image-preview" showCloseButton={false} mask={false} closeOnOverlayClick={maskClosable}>
    <Dialog.Title class="svadmin-image-preview__title">{current.alt || alt || previewText('imagePreview.title', 'Image preview', '图片预览')}</Dialog.Title>
    {#if watermarkOverlayStyle}
      <div
        data-slot="image-preview-watermark"
        data-svadmin-watermark
        data-svadmin-watermark-overlay="true"
        aria-hidden="true"
        class="pointer-events-none absolute inset-0 select-none"
        style={watermarkOverlayStyle}
      ></div>
    {/if}
    <!-- svelte-ignore a11y_click_events_have_key_events, a11y_no_static_element_interactions -->
    <div
      bind:this={stageEl}
      class={cn("svadmin-image-preview__stage", slotMap.classes.stage)}
      style={slotMap.styles.stage}
      onwheel={handleWheel}
      onclick={(event) => {
        if (maskClosable && event.target === event.currentTarget) {
          open = false;
        }
      }}
    >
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
      <div class={cn("svadmin-image-preview__toolbar", slotMap.classes.toolbar)} style={slotMap.styles.toolbar} role="toolbar" aria-label={previewText('imagePreview.toolbar', 'Image controls', '图片控制')}>
        {#if hasAction('zoomOut')}
          <Button variant="secondary" size="icon-sm" aria-label={previewText('imagePreview.zoomOut', 'Zoom out', '缩小')} disabled={scale <= effectiveMinScale} onclick={() => zoom(-scaleStep)}><ZoomOut size={16} /></Button>
        {/if}
        <span class="svadmin-image-preview__zoom" aria-live="polite">{Math.round(scale * 100)}%</span>
        {#if hasAction('zoomIn')}
          <Button variant="secondary" size="icon-sm" aria-label={previewText('imagePreview.zoomIn', 'Zoom in', '放大')} disabled={scale >= effectiveMaxScale} onclick={() => zoom(scaleStep)}><ZoomIn size={16} /></Button>
        {/if}
        {#if hasAction('originalSize')}
          <Button variant="secondary" size="sm" class="h-7 px-2 text-xs font-mono" aria-label={previewText('imagePreview.actualSize', 'Actual size', '原始尺寸')} onclick={setOriginalScale}>1:1</Button>
        {/if}
        {#if hasAction('rotateLeft')}
          <Button variant="secondary" size="icon-sm" aria-label={componentText(i18n, activeLocale, 'imagePreview.rotateLeft', config.localeMessages)} onclick={() => rotate(-90)}><RotateCcw size={16} /></Button>
        {/if}
        {#if hasAction('rotateRight')}
          <Button variant="secondary" size="icon-sm" aria-label={componentText(i18n, activeLocale, 'imagePreview.rotateRight', config.localeMessages)} onclick={() => rotate(90)}><RotateCw size={16} /></Button>
        {/if}
        {#if hasAction('flipX')}
          <Button variant="secondary" size="icon-sm" aria-label={componentText(i18n, activeLocale, 'imagePreview.flipX', config.localeMessages)} aria-pressed={flipX} onclick={() => (flipX = !flipX)}><FlipHorizontal size={16} /></Button>
        {/if}
        {#if hasAction('flipY')}
          <Button variant="secondary" size="icon-sm" aria-label={componentText(i18n, activeLocale, 'imagePreview.flipY', config.localeMessages)} aria-pressed={flipY} onclick={() => (flipY = !flipY)}><FlipVertical size={16} /></Button>
        {/if}
        {#if hasAction('reset')}
          <Button variant="secondary" size="icon-sm" aria-label={componentText(i18n, activeLocale, 'imagePreview.reset', config.localeMessages)} onclick={resetView}><RefreshCw size={16} /></Button>
        {/if}
        {#if hasAction('download')}
          <a class="svadmin-image-preview__download" href={current.src} download={current.alt || alt || 'image'} aria-label={componentText(i18n, activeLocale, 'common.download', config.localeMessages)}><Download size={16} /></a>
        {/if}
        {#if actions}
          {@render actions()}
        {/if}
      </div>
      {#if gallery.length > 1}
        <Button variant="secondary" size="icon-sm" class="svadmin-image-preview__prev" aria-label={previewText('imagePreview.previous', 'Previous image', '上一张')} onclick={() => move(-1)}><ChevronLeft size={18} class="rtl:rotate-180" /></Button>
        <Button variant="secondary" size="icon-sm" class="svadmin-image-preview__next" aria-label={previewText('imagePreview.next', 'Next image', '下一张')} onclick={() => move(1)}><ChevronRight size={18} class="rtl:rotate-180" /></Button>
      {/if}
    </div>
    {#if gallery.length > 1}
      <div class={cn("svadmin-image-preview__thumbs", slotMap.classes.thumbs)} style={slotMap.styles.thumbs}>
        {#each gallery as image, item (`${item}-${image.src}`)}
          <button type="button" aria-label={image.alt} aria-pressed={item === index} onclick={() => { index = item; resetView(); }}>
            <img src={image.src} alt="" />
          </button>
        {/each}
      </div>
    {/if}
    {#if closable}
      <Dialog.Close>
        {#snippet child({ props })}
          <Button {...props} variant="ghost" size="icon-sm" class={cn("svadmin-image-preview__close", slotMap.classes.close)} style={slotMap.styles.close} aria-label={previewText('imagePreview.close', 'Close preview', '关闭预览')}><X size={18} /></Button>
        {/snippet}
      </Dialog.Close>
    {/if}
  </Dialog.Content>
</Dialog.Root>

<style>
  .svadmin-image-preview__trigger { position: relative; display: block; overflow: hidden; width: 100%; max-width: 100%; padding: 0; border: 0; border-radius: var(--radius-md); background: var(--muted); cursor: zoom-in; }
  .svadmin-image-preview__trigger img { display: block; width: 100%; height: auto; }
  .svadmin-image-preview__overlay { position: absolute; inset: 0; display: grid; place-items: center; background: rgb(0 0 0 / 0.25); color: var(--primary-foreground); opacity: 0; transition: opacity var(--svadmin-motion-fast) var(--svadmin-motion-easing); }
  .svadmin-image-preview__trigger:hover .svadmin-image-preview__overlay, .svadmin-image-preview__trigger:focus-visible .svadmin-image-preview__overlay { opacity: 1; }
  :global(.svadmin-dialog-content.svadmin-image-preview) {
    position: fixed;
    inset: 0;
    top: 0;
    left: 0;
    width: 100vw;
    max-width: 100vw;
    height: 100vh;
    height: 100dvh;
    max-height: 100dvh;
    transform: none;
    border: 0;
    border-radius: 0;
    background: var(--svadmin-mask);
    box-shadow: none;
    overflow: hidden;
  }
  :global(.svadmin-dialog-content.svadmin-image-preview > .svadmin-image-preview__title) {
    position: absolute;
    inset-block-start: var(--svadmin-space-4);
    inset-inline-start: var(--svadmin-space-5);
    inset-inline-end: var(--svadmin-space-12, 3rem);
    z-index: 2;
    padding: 0;
    margin: 0;
    color: var(--color-white);
    font-size: var(--svadmin-text-body);
    font-weight: 500;
    pointer-events: none;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  :global(.svadmin-dialog-content.svadmin-image-preview > .svadmin-image-preview__stage) {
    position: relative;
    flex: 1 1 auto;
    display: grid;
    place-items: center;
    width: 100%;
    height: 100%;
    padding: var(--svadmin-space-6);
    background: transparent;
    overflow: hidden;
  }
  .svadmin-image-preview__stage img {
    max-width: calc(100vw - 6rem);
    max-height: calc(100dvh - 10rem);
    object-fit: contain;
    user-select: none;
    transition: transform var(--svadmin-motion-standard) var(--svadmin-motion-easing);
  }
  .svadmin-image-preview__stage img[data-dragging='true'] { transition: none; }
  .svadmin-image-preview__toolbar {
    position: fixed;
    inset-block-end: var(--svadmin-space-5);
    left: 50%;
    transform: translateX(-50%);
    z-index: 3;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: var(--svadmin-space-1);
    padding: var(--svadmin-space-1);
    border: 1px solid var(--border);
    border-radius: var(--radius-md);
    background: color-mix(in srgb, var(--card) 92%, transparent);
    box-shadow: var(--svadmin-shadow-overlay);
    backdrop-filter: blur(8px);
  }
  .svadmin-image-preview__zoom { min-width: 3rem; color: var(--muted-foreground); font-size: var(--svadmin-text-caption); text-align: center; font-variant-numeric: tabular-nums; }
  .svadmin-image-preview__download { display: inline-flex; align-items: center; justify-content: center; width: 2rem; height: 2rem; border-radius: var(--radius-sm); color: var(--foreground); }
  .svadmin-image-preview__download:hover { background: var(--accent); }
  :global(.svadmin-image-preview__prev) { position: fixed; inset-inline-start: var(--svadmin-space-4); inset-block-start: 50%; transform: translateY(-50%); z-index: 3; }
  :global(.svadmin-image-preview__next) { position: fixed; inset-inline-end: var(--svadmin-space-4); inset-block-start: 50%; transform: translateY(-50%); z-index: 3; }
  :global(.svadmin-dialog-content.svadmin-image-preview > .svadmin-image-preview__thumbs) {
    position: fixed;
    inset-block-end: calc(var(--svadmin-space-5) + 3.25rem);
    left: 50%;
    transform: translateX(-50%);
    z-index: 3;
    display: flex;
    gap: var(--svadmin-space-2);
    max-width: calc(100vw - 4rem);
    padding: var(--svadmin-space-1) var(--svadmin-space-2);
    border-radius: var(--radius-md);
    background: color-mix(in srgb, var(--card) 85%, transparent);
    overflow-x: auto;
    flex: 0 0 auto;
  }
  .svadmin-image-preview__thumbs button { flex: 0 0 auto; width: 3.5rem; height: 3.5rem; padding: 0; border: 2px solid transparent; border-radius: var(--radius-sm); background: var(--muted); overflow: hidden; cursor: pointer; }
  .svadmin-image-preview__thumbs button[aria-pressed='true'] { border-color: var(--primary); }
  .svadmin-image-preview__thumbs img { width: 100%; height: 100%; object-fit: cover; }
  :global(.svadmin-image-preview__close) {
    position: fixed;
    inset-block-start: var(--svadmin-space-4);
    inset-inline-end: var(--svadmin-space-4);
    z-index: 3;
    color: var(--color-white);
  }
</style>
