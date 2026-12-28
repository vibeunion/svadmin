<script lang="ts">
  import type { Snippet } from 'svelte';
  import { ArrowLeft } from '@lucide/svelte';
  import Breadcrumbs from './Breadcrumbs.svelte';
  import { Button } from './ui/button/index.js';
  import {
    resolveSemanticAnatomy,
    type SemanticSlotResolver,
    type SemanticSlotsFor,
  } from '../semantic-anatomy.js';
  import { cn } from '../utils.js';
  import { useTranslation } from '@svadmin/core/i18n';
  import { hasComponentConfig, resolveSizeToken, useComponentConfig } from './component-config.js';
  import { componentText, resolveComponentLocale } from './component-messages.js';

  interface Props {
    title: string | Snippet;
    description?: string | Snippet;
    subTitle?: string | Snippet;
    actions?: Snippet;
    extra?: Snippet;
    tags?: Snippet;
    back?: Snippet;
    backIcon?: Snippet | boolean;
    breadcrumb?: Snippet;
    footer?: Snippet;
    onBack?: () => void;
    backLabel?: string;
    showBreadcrumbs?: boolean;
    headerStyle?: string;
    classNames?: SemanticSlotResolver<SemanticSlotsFor<'PageHeader'>> | undefined;
    styles?: SemanticSlotResolver<SemanticSlotsFor<'PageHeader'>> | undefined;
    style?: string;
    class?: string;
  }

  let {
    title,
    description,
    subTitle,
    actions,
    extra,
    tags,
    back,
    backIcon,
    breadcrumb,
    footer,
    onBack,
    backLabel,
    showBreadcrumbs = true,
    headerStyle,
    classNames,
    styles,
    style,
    class: className = '',
  }: Props = $props();

  const i18n = useTranslation();
  const config = useComponentConfig();
  const hasConfig = hasComponentConfig();
  const activeLocale = $derived(resolveComponentLocale({
    configLocale: hasConfig ? config.locale : undefined,
    i18nLocale: i18n.locale,
  }));
  const resolvedSize = $derived(resolveSizeToken(undefined, config));
  const effectiveDescription = $derived(subTitle ?? description);
  const resolvedBackLabel = $derived(backLabel ?? componentText(i18n, activeLocale, 'common.back', config.localeMessages));
  const slotMap = $derived(
    resolveSemanticAnatomy({
      component: 'PageHeader',
      props: { size: resolvedSize, showBreadcrumbs },
      baseStyles: { root: [headerStyle, style].filter(Boolean).join('; ') || undefined },
      configClassNames: config.semanticClassNames,
      configStyles: config.semanticStyles,
      classNames,
      styles,
    }),
  );
</script>

<div class={cn('svadmin-page-header min-w-0 [--svadmin-page-header-gap:var(--svadmin-space-2)]', slotMap.classes.root, className)} data-size={resolvedSize} style={slotMap.styles.root}>
  {#if breadcrumb}
    <div class="mb-4 leading-normal">
      {@render breadcrumb()}
    </div>
  {:else if showBreadcrumbs}
    <Breadcrumbs class="mb-4 leading-normal" />
  {/if}
  <div class="flex min-w-0 flex-col gap-[var(--svadmin-page-header-gap,var(--svadmin-space-2))] sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
    <div class={cn('flex min-w-0 items-center gap-sv-3 sm:flex-[1_1_var(--svadmin-chrome-basis)]', slotMap.classes.heading)} style={slotMap.styles.heading}>
      {#if back}
        {@render back()}
      {:else if typeof backIcon === 'function'}
        <Button
          variant="ghost"
          size="icon-xs"
          class="shrink-0 text-muted-foreground hover:text-foreground"
          onclick={onBack}
          aria-label={resolvedBackLabel}
          title={resolvedBackLabel}
        >
          {@render backIcon()}
        </Button>
      {:else if onBack || backIcon === true}
        <Button
          variant="ghost"
          size="icon-xs"
          class="shrink-0 text-muted-foreground hover:text-foreground"
          onclick={onBack}
          aria-label={resolvedBackLabel}
          title={resolvedBackLabel}
        >
          <ArrowLeft class="size-[var(--svadmin-space-4)] rtl:rotate-180" />
        </Button>
      {/if}
      <div class="min-w-0">
        <div class="flex min-w-0 flex-wrap items-center gap-sv-2">
          <h1 class={cn('svadmin-page-header__title min-w-0 text-[length:var(--svadmin-text-title)] leading-[1.4] font-semibold text-foreground [overflow-wrap:anywhere]', slotMap.classes.title)} style={slotMap.styles.title}>
            {#if typeof title === 'function'}
              {@render title()}
            {:else}
              {title}
            {/if}
          </h1>
          {#if tags}
            <div class="flex max-w-full min-w-0 flex-wrap items-center gap-[var(--svadmin-page-header-gap,var(--svadmin-space-2))]">
              {@render tags()}
            </div>
          {/if}
        </div>
        {#if typeof effectiveDescription === 'function'}
          <div class={cn('svadmin-page-header__description text-[length:var(--svadmin-text-body)] leading-[var(--svadmin-leading-body)] text-muted-foreground [overflow-wrap:anywhere]', slotMap.classes.subtitle)} style={slotMap.styles.subtitle}>
            {@render effectiveDescription()}
          </div>
        {:else if effectiveDescription}
          <p class={cn('svadmin-page-header__description text-[length:var(--svadmin-text-body)] leading-[var(--svadmin-leading-body)] text-muted-foreground [overflow-wrap:anywhere]', slotMap.classes.subtitle)} style={slotMap.styles.subtitle}>{effectiveDescription}</p>
        {/if}
      </div>
    </div>
    {#if actions || extra}
      <div class={cn('svadmin-page-header__actions flex min-w-0 max-w-full flex-wrap items-center gap-[var(--svadmin-page-header-gap,0.5rem)]', slotMap.classes.extra)} style={slotMap.styles.extra}>
        {#if extra}
          {@render extra()}
        {/if}
        {#if actions}
          {@render actions()}
        {/if}
      </div>
    {/if}
  </div>
  {#if footer}
    <div class={cn('mt-sv-3 border-t border-border pt-sv-2', slotMap.classes.footer)} style={slotMap.styles.footer}>
      {@render footer()}
    </div>
  {/if}
</div>
