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
  <button
    bind:this={triggerEl}
    type="button"
    class={cn('svadmin-image-preview__trigger group/preview-btn relative block w-full max-w-full cursor-zoom-in overflow-hidden rounded-md border-0 bg-muted p-0', slotMap.classes.trigger, className)}
    style={slotMap.styles.trigger}
    aria-label={previewText('imagePreview.open', `Open ${alt || 'image'} preview`, `预览${alt || '图片'}`)}
    onclick={() => show()}
  >
    <img {src} {alt} loading="lazy" class="block h-auto w-full" />
    <span class="svadmin-image-preview__overlay absolute inset-0 grid place-items-center bg-[var(--svadmin-mask)] text-primary-foreground opacity-0 transition-opacity duration-150 group-hover/preview-btn:opacity-100 group-focus-visible/preview-btn:opacity-100" aria-hidden="true"><ZoomIn size={18} /></span>
  </button>
{/if}

<Dialog.Root bind:open>
  <Dialog.Content
    class="svadmin-image-preview !fixed !inset-0 !top-0 !left-0 !h-dvh !max-h-dvh !w-screen !max-w-[100vw] !translate-x-0 !translate-y-0 overflow-hidden !rounded-none !border-0 !bg-[var(--svadmin-mask)] !shadow-none"
    showCloseButton={false}
    mask={false}
    closeOnOverlayClick={maskClosable}
  >
    <Dialog.Title class="svadmin-image-preview__title pointer-events-none absolute start-[var(--svadmin-space-5)] end-[var(--svadmin-space-12,3rem)] top-[var(--svadmin-space-4)] z-[2] m-0 truncate p-0 text-[length:var(--svadmin-text-body)] font-medium text-[var(--svadmin-text-white,Canvas)]">{current.alt || alt || previewText('imagePreview.title', 'Image preview', '图片预览')}</Dialog.Title>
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
      class={cn("svadmin-image-preview__stage relative grid h-full w-full flex-1 place-items-center overflow-hidden bg-transparent p-[var(--svadmin-space-6)]", slotMap.classes.stage)}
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
        class="max-h-[calc(100dvh-10rem)] max-w-[calc(100vw-6rem)] object-contain transition-transform duration-200 select-none data-[dragging=true]:transition-none"
        data-dragging={dragging ? 'true' : undefined}
        style:transform={imageTransform}
        style:cursor={scale > 1 ? (dragging ? 'grabbing' : 'grab') : undefined}
        onpointerdown={handlePointerDown}
        onpointermove={handlePointerMove}
        onpointerup={handlePointerUp}
        onpointercancel={handlePointerUp}
      />
      <div
        class={cn(
          "svadmin-image-preview__toolbar fixed bottom-[var(--svadmin-space-5)] left-1/2 z-[3] flex -translate-x-1/2 flex-wrap items-center gap-[var(--svadmin-space-1)] rounded-md border border-border bg-[color-mix(in_srgb,var(--card)_92%,transparent)] p-[var(--svadmin-space-1)] shadow-[var(--svadmin-shadow-overlay)] backdrop-blur-[8px]",
          slotMap.classes.toolbar,
        )}
        style={slotMap.styles.toolbar}
        role="toolbar"
        aria-label={previewText('imagePreview.toolbar', 'Image controls', '图片控制')}
      >
        {#if hasAction('zoomOut')}
          <Button variant="secondary" size="icon-sm" aria-label={previewText('imagePreview.zoomOut', 'Zoom out', '缩小')} disabled={scale <= effectiveMinScale} onclick={() => zoom(-scaleStep)}><ZoomOut size={16} /></Button>
        {/if}
        <span class="svadmin-image-preview__zoom min-w-12 text-center text-[length:var(--svadmin-text-caption)] text-muted-foreground tabular-nums" aria-live="polite">{Math.round(scale * 100)}%</span>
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
          <a class="svadmin-image-preview__download inline-flex size-8 items-center justify-center rounded-sm text-foreground hover:bg-accent" href={current.src} download={current.alt || alt || 'image'} aria-label={componentText(i18n, activeLocale, 'common.download', config.localeMessages)}><Download size={16} /></a>
        {/if}
        {#if actions}
          {@render actions()}
        {/if}
      </div>
      {#if gallery.length > 1}
        <Button variant="secondary" size="icon-sm" class="svadmin-image-preview__prev !fixed start-[var(--svadmin-space-4)] top-1/2 z-[3] -translate-y-1/2" aria-label={previewText('imagePreview.previous', 'Previous image', '上一张')} onclick={() => move(-1)}><ChevronLeft size={18} class="rtl:rotate-180" /></Button>
        <Button variant="secondary" size="icon-sm" class="svadmin-image-preview__next !fixed end-[var(--svadmin-space-4)] top-1/2 z-[3] -translate-y-1/2" aria-label={previewText('imagePreview.next', 'Next image', '下一张')} onclick={() => move(1)}><ChevronRight size={18} class="rtl:rotate-180" /></Button>
      {/if}
    </div>
    {#if gallery.length > 1}
      <div
        class={cn(
          "svadmin-image-preview__thumbs fixed bottom-[calc(var(--svadmin-space-5)+3.25rem)] left-1/2 z-[3] flex max-w-[calc(100vw-4rem)] shrink-0 -translate-x-1/2 gap-[var(--svadmin-space-2)] overflow-x-auto rounded-md bg-[color-mix(in_srgb,var(--card)_85%,transparent)] px-[var(--svadmin-space-2)] py-[var(--svadmin-space-1)]",
          slotMap.classes.thumbs,
        )}
        style={slotMap.styles.thumbs}
      >
        {#each gallery as image, item (`${item}-${image.src}`)}
          <button
            type="button"
            class="size-14 shrink-0 cursor-pointer overflow-hidden rounded-sm border-2 border-transparent bg-muted p-0 aria-pressed:border-primary"
            aria-label={image.alt}
            aria-pressed={item === index}
            onclick={() => { index = item; resetView(); }}
          >
            <img src={image.src} alt="" class="h-full w-full object-cover" />
          </button>
        {/each}
      </div>
    {/if}
    {#if closable}
      <Dialog.Close>
        {#snippet child({ props })}
          <Button {...props} variant="ghost" size="icon-sm" class={cn("svadmin-image-preview__close !fixed end-[var(--svadmin-space-4)] top-[var(--svadmin-space-4)] z-[3] text-[var(--svadmin-text-white,Canvas)]", slotMap.classes.close)} style={slotMap.styles.close} aria-label={previewText('imagePreview.close', 'Close preview', '关闭预览')}><X size={18} /></Button>
        {/snippet}
      </Dialog.Close>
    {/if}
  </Dialog.Content>
</Dialog.Root>
