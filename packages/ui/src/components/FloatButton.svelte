<script lang="ts">
  import { getContext, type Snippet } from 'svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import {
    resolveSemanticAnatomy,
    type SemanticSlotResolver,
    type SemanticSlotsFor,
  } from '../semantic-anatomy.js';
  import { hasComponentConfig, useComponentConfig } from './component-config.js';
  import { componentText, resolveComponentLocale } from './component-messages.js';
  import { cn } from '../utils.js';
  import * as Tooltip from './ui/tooltip/index.js';

  interface FloatButtonGroupCtx {
    readonly shape?: 'circle' | 'square';
  }

  interface Props {
    icon?: Snippet;
    label?: string;
    description?: string;
    href?: string;
    target?: string;
    position?: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';
    shape?: 'circle' | 'square';
    type?: 'default' | 'primary';
    badge?: string | number;
    tooltip?: string;
    disabled?: boolean;
    ariaLabel?: string;
    classNames?: SemanticSlotResolver<SemanticSlotsFor<'FloatButton'>>;
    styles?: SemanticSlotResolver<SemanticSlotsFor<'FloatButton'>>;
    style?: string;
    class?: string;
    onclick?: (event: MouseEvent) => void;
  }

  let {
    icon,
    label,
    description,
    href,
    target,
    position = 'bottom-right',
    shape: shapeProp,
    type = 'default',
    badge,
    tooltip,
    disabled = false,
    ariaLabel,
    classNames,
    styles,
    style,
    class: className = '',
    onclick,
  }: Props = $props();

  const i18n = useTranslation();
  const config = useComponentConfig();
  const configProvided = hasComponentConfig();
  const activeLocale = $derived(resolveComponentLocale({
    configLocale: configProvided ? config.locale : undefined,
    i18nLocale: i18n.locale,
  }));
  const defaultActionLabel = $derived(componentText(i18n, activeLocale, 'floatButton.action', config.localeMessages));
  const isRtl = $derived(config.direction === 'rtl');
  const tooltipSide = $derived<'left' | 'right'>(
    position.endsWith('left') ? (isRtl ? 'left' : 'right') : (isRtl ? 'right' : 'left'),
  );
  const groupCtx = getContext<FloatButtonGroupCtx | undefined>('svadmin-float-button-group');
  const inGroup = Boolean(groupCtx);
  const shape = $derived(shapeProp ?? groupCtx?.shape ?? 'circle');

  const slotMap = $derived(
    resolveSemanticAnatomy({
      component: 'FloatButton',
      props: { position, shape, type, disabled, inGroup },
      baseStyles: { root: style },
      configClassNames: config.semanticClassNames,
      configStyles: config.semanticStyles,
      classNames,
      styles,
    }),
  );

  const classes = $derived(cn(
    'svadmin-float-button',
    shape === 'square' && 'svadmin-float-button--square',
    !label && !description && 'svadmin-float-button--icon-only',
    slotMap.classes.root,
    className,
  ));
</script>

{#snippet buttonEl(extraProps?: Record<string, unknown>)}
  <svelte:element
    this={href ? 'a' : 'button'}
    {...(href ? { href, target } : { type: 'button' })}
    {...(extraProps ?? {})}
    class={classes}
    style={slotMap.styles.root}
    data-slot="float-button-root"
    data-type={type}
    aria-label={ariaLabel ?? tooltip ?? label ?? description ?? defaultActionLabel}
    aria-disabled={disabled || undefined}
    disabled={!href && disabled ? true : undefined}
    onclick={(event: MouseEvent) => { if (disabled) { event.preventDefault(); return; } onclick?.(event); }}
  >
    <span class={cn('svadmin-float-button__icon', slotMap.classes.icon)} style={slotMap.styles.icon} data-slot="float-button-icon">{#if icon}{@render icon()}{/if}</span>
    {#if label || description}
      <span class={cn('svadmin-float-button__text', slotMap.classes.text)} style={slotMap.styles.text} data-slot="float-button-text">
        {#if label}<span class="svadmin-float-button__label">{label}</span>{/if}
        {#if description}<span class="svadmin-float-button__description">{description}</span>{/if}
      </span>
    {/if}
    {#if badge !== undefined}
      <span class={cn('svadmin-float-button__badge', slotMap.classes.badge)} style={slotMap.styles.badge} data-slot="float-button-badge" aria-hidden="true">{badge}</span>
    {/if}
  </svelte:element>
{/snippet}

<div class={cn('svadmin-float-button__anchor', slotMap.classes.anchor)} style={slotMap.styles.anchor} data-slot="float-button-anchor" class:svadmin-float-button__anchor--grouped={inGroup} data-position={inGroup ? undefined : position}>
  {#if tooltip}
    <Tooltip.Root>
      <Tooltip.Trigger>
        {#snippet child({ props })}
          {@render buttonEl(props as Record<string, unknown>)}
        {/snippet}
      </Tooltip.Trigger>
      <Tooltip.Content side={tooltipSide}>{tooltip}</Tooltip.Content>
    </Tooltip.Root>
  {:else}
    {@render buttonEl()}
  {/if}
</div>

<style>
  .svadmin-float-button__anchor { position: fixed; z-index: 60; }
  .svadmin-float-button__anchor--grouped { position: relative; z-index: auto; }
  .svadmin-float-button__anchor[data-position='bottom-right'] { inset-block-end: 1.5rem; inset-inline-end: 1.5rem; }
  .svadmin-float-button__anchor[data-position='bottom-left'] { inset-block-end: 1.5rem; inset-inline-start: 1.5rem; }
  .svadmin-float-button__anchor[data-position='top-right'] { inset-block-start: 1.5rem; inset-inline-end: 1.5rem; }
  .svadmin-float-button__anchor[data-position='top-left'] { inset-block-start: 1.5rem; inset-inline-start: 1.5rem; }
  .svadmin-float-button {
    position: relative;
    display: inline-flex;
    align-items: center;
    gap: var(--svadmin-space-2);
    min-height: 2.5rem;
    padding: 0 var(--svadmin-space-4);
    border: 1px solid var(--border);
    border-radius: 999px;
    background: var(--card);
    color: var(--foreground);
    box-shadow: var(--svadmin-shadow-surface);
    font: inherit;
    font-size: var(--svadmin-text-label);
    cursor: pointer;
    transition: background var(--svadmin-motion-fast) var(--svadmin-motion-easing), box-shadow var(--svadmin-motion-fast) var(--svadmin-motion-easing);
  }
  .svadmin-float-button--icon-only { width: 2.75rem; padding: 0; justify-content: center; }
  .svadmin-float-button--square { border-radius: var(--radius-md); }
  .svadmin-float-button[data-type='primary'] { border-color: var(--primary); background: var(--primary); color: var(--primary-foreground); }
  .svadmin-float-button:hover { background: var(--accent); box-shadow: var(--svadmin-shadow-surface-hover); }
  .svadmin-float-button[data-type='primary']:hover { background: color-mix(in srgb, var(--primary) 88%, black); }
  .svadmin-float-button:focus-visible { outline: var(--svadmin-focus-width) solid var(--ring); outline-offset: var(--svadmin-focus-offset); }
  .svadmin-float-button[disabled], .svadmin-float-button[aria-disabled='true'] { opacity: 0.5; cursor: not-allowed; }
  .svadmin-float-button__icon { display: inline-flex; align-items: center; justify-content: center; }
  .svadmin-float-button__text { display: grid; text-align: start; }
  .svadmin-float-button__label { font-weight: 600; }
  .svadmin-float-button__description { color: var(--muted-foreground); font-size: var(--svadmin-text-caption); }
  .svadmin-float-button__badge {
    position: absolute;
    inset-block-start: -0.35rem;
    inset-inline-end: -0.25rem;
    min-width: 1.1rem;
    padding: 0 0.25rem;
    border-radius: 999px;
    background: var(--destructive);
    color: var(--destructive-foreground);
    font-size: 0.625rem;
    line-height: 1.1rem;
    text-align: center;
  }
  @media (prefers-reduced-motion: reduce) { .svadmin-float-button { transition: none; } }
</style>
