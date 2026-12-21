<script lang="ts">
  import { onDestroy, untrack, type Snippet } from 'svelte';
  import { ImageOff, ZoomIn } from '@lucide/svelte';
  import { translateForLocale, useTranslation } from '@svadmin/core/i18n';
  import ImagePreview from './ImagePreview.svelte';
  import { resolveSemanticAnatomy, type SemanticSlotResolver, type SemanticSlotsFor } from '../semantic-anatomy.js';
  import { useImagePreviewGroup } from './image-preview-context.js';
  import { hasComponentConfig, useComponentConfig } from './component-config.js';
  import { resolveComponentLocale } from './component-messages.js';
  import { cn } from '../utils.js';

  export interface ImagePreviewConfig {
    src?: string | undefined;
    visible?: boolean | undefined;
    onVisibleChange?: ((visible: boolean) => void) | undefined;
    mask?: string | Snippet | undefined;
    scaleStep?: number | undefined;
  }

  interface Props {
    src?: string | undefined;
    alt?: string;
    title?: string;
    description?: string;
    width?: string | number;
    height?: string | number;
    fit?: 'cover' | 'contain' | 'fill' | 'none';
    rounded?: boolean;
    preview?: boolean | ImagePreviewConfig;
    loader?: boolean | Snippet;
    previewSrc?: string;
    footerPosition?: 'inner' | 'outer';
    actions?: Snippet;
    fallback?: string;
    placeholder?: string | Snippet;
    error?: Snippet | undefined;
    classNames?: SemanticSlotResolver<SemanticSlotsFor<'Image'>> | undefined;
    styles?: SemanticSlotResolver<SemanticSlotsFor<'Image'>> | undefined;
    style?: string;
    class?: string;
    children?: Snippet;
    onclick?: (event: MouseEvent) => void;
  }

  let {
    src,
    alt = '',
    title,
    description,
    width,
    height,
    fit = 'cover',
    rounded = false,
    preview = false,
    loader = false,
    previewSrc,
    footerPosition = 'outer',
    actions,
    fallback,
    placeholder,
    error,
    classNames,
    styles,
    style,
    class: className = '',
    children,
    onclick,
  }: Props = $props();

  const i18n = useTranslation();
  const config = useComponentConfig();
  const provided = hasComponentConfig();
  const activeLocale = $derived(resolveComponentLocale({
    configLocale: provided ? config.locale : undefined,
    i18nLocale: i18n.locale,
  }));
  function imageText(key: string, en: string, zh: string, params?: Record<string, string | number>): string {
    const overridden = config.localeMessages?.[key];
    let text = overridden;
    if (text === undefined) {
      const target = activeLocale.trim().toLowerCase();
      const current = i18n.locale?.trim().toLowerCase();
      const direct = !target || !current || target === current;
      const translated = direct ? i18n.t(key, params) : translateForLocale(activeLocale, key, params);
      if (translated && translated !== key) {
        text = translated;
      } else {
        text = target.startsWith('zh') ? zh : en;
      }
    }
    if (params) {
      for (const [k, v] of Object.entries(params)) {
        text = text.replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
      }
    }
    return text;
  }
  const resolvedFallback = $derived(
    fallback ?? imageText('image.unavailable', 'Image unavailable', '图片不可用'),
  );
  const loadingText = $derived(imageText('image.loading', 'Loading...', '加载中…'));
  const previewButtonLabel = $derived(
    alt
      ? imageText('image.previewWithAlt', 'Preview {alt}', '预览 {alt}', { alt })
      : imageText('image.preview', 'Preview image', '预览图片'),
  );

  let failed = $state(false);
  let loaded = $state(false);
  let internalPreviewOpen = $state(false);
  const previewConfig = $derived(typeof preview === 'object' && preview !== null ? preview : undefined);
  const previewEnabled = $derived(Boolean(preview));
  const resolvedPreviewSrc = $derived(previewConfig?.src ?? src);
  const previewOpen = $derived(previewConfig?.visible !== undefined ? previewConfig.visible : internalPreviewOpen);
  const setPreviewOpen = (next: boolean) => {
    if (previewConfig?.visible === undefined) internalPreviewOpen = next;
    previewConfig?.onVisibleChange?.(next);
  };
  const previewId = $props.id();
  const groupCtx = useImagePreviewGroup();

  let prevSrc = untrack(() => src);
  $effect(() => {
    if (src !== prevSrc) {
      prevSrc = src;
      failed = false;
      loaded = false;
    }
  });

  $effect(() => {
    if (!previewEnabled || !resolvedPreviewSrc || failed || !groupCtx) {
      groupCtx?.unregister(previewId);
      return;
    }
    groupCtx.register({ id: previewId, src: resolvedPreviewSrc, alt });
  });

  onDestroy(() => {
    groupCtx?.unregister(previewId);
  });

  function handleTriggerClick(event: MouseEvent): void {
    onclick?.(event);
    if (event.defaultPrevented || !previewEnabled || failed || !resolvedPreviewSrc) return;
    if (groupCtx) {
      groupCtx.openById(previewId);
    } else {
      setPreviewOpen(true);
    }
  }

  const sizeStyle = $derived([
    width === undefined ? undefined : `width:${typeof width === 'number' ? `${width}px` : width}`,
    height === undefined ? undefined : `height:${typeof height === 'number' ? `${height}px` : height}`,
  ].filter(Boolean).join(';'));
  const slotMap = $derived(resolveSemanticAnatomy({ component: 'Image', props: { fit, rounded, preview: previewEnabled, loaded, failed }, baseStyles: { root: [sizeStyle, style].filter(Boolean).join(';') || undefined }, configClassNames: config.semanticClassNames, configStyles: config.semanticStyles, classNames, styles }));
</script>

{#snippet mediaFrame()}
  {#if src && !failed}
    {#if !loaded && previewSrc}
      <img
        class="svadmin-image__img svadmin-image__preview-placeholder absolute inset-0 blur-xs opacity-80"
        src={previewSrc}
        {alt}
        style={`object-fit:${fit}`}
        aria-hidden="true"
      />
    {/if}
    {#if !loaded && (placeholder || loader)}
      <span class={cn("svadmin-image__placeholder absolute inset-0 grid place-items-center bg-muted/60 text-xs text-muted-foreground", slotMap.classes.placeholder)} style={slotMap.styles.placeholder} data-svadmin-image-placeholder>
        {#if typeof loader === 'function'}
          {@render loader()}
        {:else if typeof placeholder === 'string'}
          {placeholder}
        {:else if placeholder}
          {@render placeholder()}
        {:else}
          {loadingText}
        {/if}
      </span>
    {/if}
    <img
      class={cn("svadmin-image__img", slotMap.classes.img)}
      {src}
      {alt}
      loading="lazy"
      decoding="async"
      style={[`object-fit:${fit}`, slotMap.styles.img].filter(Boolean).join(";")}
      onload={() => { loaded = true; }}
      onerror={() => { failed = true; }}
    />
    {#if previewEnabled}
      <span class={cn("svadmin-image__overlay", slotMap.classes.overlay)} style={slotMap.styles.overlay} aria-hidden="true" data-slot="image-overlay">
        {#if typeof previewConfig?.mask === 'string'}
          <span class="text-xs font-medium">{previewConfig.mask}</span>
        {:else if previewConfig?.mask}
          {@render previewConfig.mask()}
        {:else}
          <ZoomIn size={16} />
        {/if}
      </span>
    {/if}
  {:else}
    {#if error}
      {@render error()}
    {:else}
      <span class="svadmin-image__fallback" role="img" aria-label={resolvedFallback || alt || previewButtonLabel}>
        <ImageOff size={20} aria-hidden="true" />
        {#if resolvedFallback}<span>{resolvedFallback}</span>{/if}
      </span>
    {/if}
  {/if}
{/snippet}

{#snippet content()}
  <span class="svadmin-image__frame">
    {#if previewEnabled || onclick}
      <button
        type="button"
        class="svadmin-image__button"
        aria-label={previewButtonLabel}
        onclick={handleTriggerClick}
      >
        {@render mediaFrame()}
      </button>
    {:else}
      {@render mediaFrame()}
    {/if}
    {#if src && !failed && actions}
      <div class="svadmin-image__actions absolute end-2 top-2 z-10 flex items-center gap-1 rounded bg-background/85 px-1.5 py-1 text-xs shadow-xs" data-slot="image-actions">
        {@render actions()}
      </div>
    {/if}
    {#if src && !failed && footerPosition === 'inner' && (title || description || children)}
      <div class="svadmin-image__caption svadmin-image__caption--inner absolute inset-x-0 bottom-0 bg-background/80 px-2.5 py-1.5 backdrop-blur-xs">
        {#if title}<strong class="svadmin-image__title">{title}</strong>{/if}
        {#if description}<p class="svadmin-image__description">{description}</p>{/if}
        {#if children}{@render children()}{/if}
      </div>
    {/if}
  </span>
  {#if footerPosition !== 'inner' && (title || description || children)}
    <div class="svadmin-image__caption">
      {#if title}<strong class="svadmin-image__title">{title}</strong>{/if}
      {#if description}<p class="svadmin-image__description">{description}</p>{/if}
      {#if children}{@render children()}{/if}
    </div>
  {/if}
{/snippet}

<figure class={cn('svadmin-image', slotMap.classes.root, className)} class:is-rounded={rounded} class:is-preview={previewEnabled} style={slotMap.styles.root}>
  {@render content()}
</figure>
{#if (previewEnabled || onclick) && previewEnabled && previewOpen && !groupCtx && resolvedPreviewSrc && !failed}
  <ImagePreview
    hideTrigger
    bind:open={() => previewOpen, setPreviewOpen}
    src={resolvedPreviewSrc}
    {alt}
    scales={previewConfig?.scaleStep ? [0.5, 1, 1 + previewConfig.scaleStep, 2, 3] : undefined}
  />
{/if}

<style>
  .svadmin-image {
    display: grid;
    min-width: 0;
    max-width: 100%;
    margin: 0;
    color: var(--foreground);
  }
  .svadmin-image__button { position: relative; display: block; width: 100%; margin: 0; padding: 0; border: 0; background: transparent; color: inherit; cursor: pointer; text-align: inherit; }
  .svadmin-image__button:focus-visible {
    outline: var(--svadmin-focus-width) solid var(--ring);
    outline-offset: var(--svadmin-focus-offset);
  }
  .svadmin-image.is-rounded .svadmin-image__frame { border-radius: var(--radius); }
  .svadmin-image.is-preview { cursor: zoom-in; }
  .svadmin-image__frame {
    position: relative;
    display: grid;
    place-items: center;
    min-width: 0;
    overflow: hidden;
    background: var(--svadmin-fill-1, var(--muted));
    color: var(--svadmin-text-4, var(--muted-foreground));
  }
  .svadmin-image__img { display: block; width: 100%; height: 100%; max-width: 100%; }
  .svadmin-image__overlay {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
    background: var(--svadmin-mask, var(--color-mask-bg));
    color: var(--color-white);
    opacity: 0;
    transition: opacity var(--svadmin-duration-1, 0.1s) var(--svadmin-easing-linear, linear);
    pointer-events: none;
  }
  .svadmin-image__button:hover .svadmin-image__overlay,
  .svadmin-image__button:focus-visible .svadmin-image__overlay {
    opacity: 1;
  }
  .svadmin-image__fallback {
    display: inline-flex;
    flex-direction: column;
    align-items: center;
    gap: var(--svadmin-space-1);
    padding: 8px 16px;
    color: var(--svadmin-text-4, var(--muted-foreground));
    font-size: var(--svadmin-text-caption);
    line-height: 1.6667;
    text-align: center;
  }
  .svadmin-image__caption { width: 100%; margin-top: 4px; }
  .svadmin-image__title {
    display: block;
    color: var(--foreground);
    font-size: var(--svadmin-text-section);
    font-weight: 500;
    line-height: 1.5715;
  }
  .svadmin-image__description {
    margin: 0;
    color: var(--svadmin-text-3, var(--muted-foreground));
    font-size: var(--svadmin-text-body);
    line-height: 1.5715;
  }
</style>
