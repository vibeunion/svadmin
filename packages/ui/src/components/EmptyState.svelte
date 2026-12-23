<script lang="ts">
  import type { Snippet } from 'svelte';
  import { PackageOpen } from '@lucide/svelte';
  import { useTranslation } from '@svadmin/core';
  import {
    resolveSemanticAnatomy,
    type SemanticSlotResolver,
    type SemanticSlotsFor,
  } from '../semantic-anatomy.js';
  import { useComponentConfig, useRenderEmpty } from './component-config.js';
  import StatusIllustration from './illustrations/StatusIllustration.svelte';
  import { cn } from '../utils.js';

  const i18n = useTranslation();
  const config = useComponentConfig();
  const renderEmpty = useRenderEmpty();

  let {
    title,
    description,
    image,
    imgSrc,
    imageAlt,
    imgStyle,
    icon,
    extra,
    layout = 'vertical',
    variant = 'default',
    illustration = 'default',
    live = false,
    classNames,
    styles,
    style,
    class: className = '',
    children,
  }: {
    title?: string;
    description?: string | boolean | Snippet;
    image?: string;
    imgSrc?: string;
    imageAlt?: string;
    imgStyle?: string;
    icon?: Snippet;
    extra?: Snippet;
    layout?: 'vertical' | 'horizontal';
    variant?: 'default' | 'simple' | 'compact';
    illustration?: 'default' | 'search' | 'simple';
    live?: boolean;
    classNames?: SemanticSlotResolver<SemanticSlotsFor<'Empty'>> | undefined;
    styles?: SemanticSlotResolver<SemanticSlotsFor<'Empty'>> | undefined;
    style?: string;
    class?: string;
    children?: Snippet;
  } = $props();

  function textDefault(value: unknown): string | undefined {
    return typeof value === 'string' ? value : undefined;
  }

  const isSimpleVariant = $derived(variant === 'simple' || variant === 'compact');
  const effectiveIllustration = $derived(isSimpleVariant && illustration === 'default' ? 'simple' : illustration);

  const emptyDefaults = $derived(config.empty);
  const componentEmpty = $derived(config.componentDefaults['Empty'] ?? {});
  const resolvedTitle = $derived(
    title ?? emptyDefaults.title ?? textDefault(componentEmpty['title']) ?? i18n.t('empty.title'),
  );
  const resolvedDescription = $derived(
    description === false
      ? ''
      : (description === true ? undefined : description) ??
          emptyDefaults.description ??
          textDefault(componentEmpty['description']) ??
          i18n.t('empty.description'),
  );
  const resolvedImage = $derived(
    imgSrc ?? image ?? emptyDefaults.image ?? textDefault(componentEmpty['image']),
  );
  const resolvedImageAlt = $derived(
    imageAlt ?? emptyDefaults.imageAlt ?? textDefault(componentEmpty['imageAlt']) ?? '',
  );
  const slotMap = $derived(
    resolveSemanticAnatomy({
      component: 'Empty',
      props: { layout, illustration: effectiveIllustration, live, hasImage: Boolean(resolvedImage) },
      baseStyles: { root: style },
      configClassNames: config.semanticClassNames,
      configStyles: config.semanticStyles,
      classNames,
      styles,
    }),
  );
  const shouldUseRenderEmpty = $derived(
    Boolean(renderEmpty) &&
      title === undefined &&
      description === undefined &&
      image === undefined &&
      imgSrc === undefined &&
      icon === undefined &&
      extra === undefined &&
      children === undefined &&
      !emptyDefaults.title &&
      !emptyDefaults.description &&
      !textDefault(componentEmpty['title']) &&
      !textDefault(componentEmpty['description']),
  );
</script>

<div
  class={cn(
    'empty-state text-foreground',
    layout === 'vertical'
      ? cn(
          'empty-state--vertical flex flex-col items-center justify-center text-center',
          isSimpleVariant ? 'px-3 py-4' : 'px-4 py-8',
        )
      : cn(
          'empty-state--horizontal flex items-start gap-3 text-start',
          isSimpleVariant ? 'px-3 py-2.5' : 'p-4',
        ),
    slotMap.classes.root,
    className,
  )}
  style={slotMap.styles.root}
  data-layout={layout}
  data-variant={variant}
  role={live ? 'status' : undefined}
  aria-live={live ? 'polite' : undefined}
>
  {#if shouldUseRenderEmpty && renderEmpty}
    {@render renderEmpty()}
  {:else}
    <span
      class={cn(
        'empty-state__icon flex shrink-0 items-center justify-center overflow-hidden bg-[var(--svadmin-fill-2,var(--muted))] text-muted-foreground',
        layout === 'vertical'
          ? cn('rounded-full', isSimpleVariant ? 'mb-2 size-10' : 'mb-3 size-16')
          : 'size-8 rounded-[4px]',
        slotMap.classes.image,
      )}
      style={slotMap.styles.image}
      aria-hidden="true"
    >
      {#if resolvedImage}
        <img
          class="empty-state__image size-full object-contain"
          src={resolvedImage}
          alt={resolvedImageAlt}
          style={imgStyle}
          loading="lazy"
          decoding="async"
        />
      {:else if icon}
        {@render icon()}
      {:else if layout === 'vertical' && effectiveIllustration !== 'simple'}
        <StatusIllustration kind={effectiveIllustration === 'search' ? 'search' : 'empty'} size={88} />
      {:else}
        <PackageOpen size={layout === 'vertical' ? (isSimpleVariant ? 20 : 32) : 16} />
      {/if}
    </span>
    <div
      class={cn(
        'empty-state__body min-w-0',
        layout === 'vertical' ? 'flex max-w-sm flex-col items-center' : 'flex-1 wrap-anywhere',
      )}
    >
      <h3
        class={cn(
          'm-0 text-foreground',
          layout === 'vertical'
            ? isSimpleVariant
              ? 'text-sm font-medium'
              : 'text-base font-semibold'
            : 'text-sm leading-[1.5715] font-medium',
          slotMap.classes.title,
        )}
        style={slotMap.styles.title}
      >
        {resolvedTitle}
      </h3>
      {#if resolvedDescription}
        {#if typeof resolvedDescription === 'string'}
          <p
            class={cn(
              'mt-1 mb-0 leading-[1.5715] text-muted-foreground',
              isSimpleVariant ? 'text-xs' : 'text-sm',
              slotMap.classes.description,
            )}
            style={slotMap.styles.description}
          >
            {resolvedDescription}
          </p>
        {:else}
          <div
            class={cn(
              'empty-state__description mt-1 leading-[1.5715] text-muted-foreground',
              isSimpleVariant ? 'text-xs' : 'text-sm',
              slotMap.classes.description,
            )}
            style={slotMap.styles.description}
          >
            {@render resolvedDescription()}
          </div>
        {/if}
      {/if}
      {#if extra}
        <div
          class={cn(
            'empty-state__action',
            layout === 'vertical' ? (isSimpleVariant ? 'mt-2.5' : 'mt-4') : 'mt-3',
            slotMap.classes.footer,
          )}
          style={slotMap.styles.footer}
        >
          {@render extra()}
        </div>
      {:else if children}
        <div
          class={cn(
            'empty-state__action',
            layout === 'vertical' ? (isSimpleVariant ? 'mt-2.5' : 'mt-4') : 'mt-3',
            slotMap.classes.footer,
          )}
          style={slotMap.styles.footer}
        >
          {@render children()}
        </div>
      {/if}
    </div>
  {/if}
</div>
