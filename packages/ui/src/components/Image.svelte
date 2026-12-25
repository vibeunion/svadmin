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
      class={cn("svadmin-image__img block h-full w-full max-w-full", slotMap.classes.img)}
      {src}
      {alt}
      loading="lazy"
      decoding="async"
      style={[`object-fit:${fit}`, slotMap.styles.img].filter(Boolean).join(";")}
      onload={() => { loaded = true; }}
      onerror={() => { failed = true; }}
    />
    {#if previewEnabled}
      <span
        class={cn(
          "svadmin-image__overlay pointer-events-none absolute inset-0 flex items-center justify-center bg-[var(--svadmin-mask,color-mix(in_oklab,CanvasText_45%,transparent))] text-[var(--svadmin-text-white,Canvas)] opacity-0 transition-opacity duration-100 ease-linear group-hover/img-btn:opacity-100 group-focus-visible/img-btn:opacity-100",
          slotMap.classes.overlay,
        )}
        style={slotMap.styles.overlay}
        aria-hidden="true"
        data-slot="image-overlay"
      >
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
      <span
        class="svadmin-image__fallback inline-flex flex-col items-center gap-[var(--svadmin-space-1)] px-4 py-2 text-center text-[length:var(--svadmin-text-caption)] leading-[1.6667] text-[var(--svadmin-text-4,var(--muted-foreground))]"
        role="img"
        aria-label={resolvedFallback || alt || previewButtonLabel}
      >
        <ImageOff size={20} aria-hidden="true" />
        {#if resolvedFallback}<span>{resolvedFallback}</span>{/if}
      </span>
    {/if}
  {/if}
{/snippet}

{#snippet content()}
  <span
    class={cn(
      "svadmin-image__frame relative grid min-w-0 place-items-center overflow-hidden bg-[var(--svadmin-fill-1,var(--muted))] text-[var(--svadmin-text-4,var(--muted-foreground))]",
      rounded && "rounded-[var(--radius)]",
    )}
  >
    {#if previewEnabled || onclick}
      <button
        type="button"
        class="svadmin-image__button group/img-btn relative m-0 block w-full cursor-pointer border-0 bg-transparent p-0 text-inherit focus-visible:outline-[length:var(--svadmin-focus-width)] focus-visible:outline-offset-[var(--svadmin-focus-offset)] focus-visible:outline-ring"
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
      <div class="svadmin-image__caption svadmin-image__caption--inner absolute inset-x-0 bottom-0 mt-[4px] w-full bg-background/80 px-2.5 py-1.5 backdrop-blur-xs">
        {#if title}<strong class="svadmin-image__title block text-[length:var(--svadmin-text-section)] leading-[1.5715] font-medium text-foreground">{title}</strong>{/if}
        {#if description}<p class="svadmin-image__description m-0 text-[length:var(--svadmin-text-body)] leading-[1.5715] text-[var(--svadmin-text-3,var(--muted-foreground))]">{description}</p>{/if}
        {#if children}{@render children()}{/if}
      </div>
    {/if}
  </span>
  {#if footerPosition !== 'inner' && (title || description || children)}
    <div class="svadmin-image__caption mt-[4px] w-full">
      {#if title}<strong class="svadmin-image__title block text-[length:var(--svadmin-text-section)] leading-[1.5715] font-medium text-foreground">{title}</strong>{/if}
      {#if description}<p class="svadmin-image__description m-0 text-[length:var(--svadmin-text-body)] leading-[1.5715] text-[var(--svadmin-text-3,var(--muted-foreground))]">{description}</p>{/if}
      {#if children}{@render children()}{/if}
    </div>
  {/if}
{/snippet}

<figure
  class={cn('svadmin-image m-0 grid min-w-0 max-w-full text-foreground', previewEnabled && 'cursor-zoom-in', slotMap.classes.root, className)}
  class:is-rounded={rounded}
  class:is-preview={previewEnabled}
  style={slotMap.styles.root}
>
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
