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
  const activeLocale = $derived(
    resolveComponentLocale({
      configLocale: configProvided ? config.locale : undefined,
      i18nLocale: i18n.locale,
    }),
  );
  const defaultActionLabel = $derived(
    componentText(i18n, activeLocale, 'floatButton.action', config.localeMessages),
  );
  const isRtl = $derived(config.direction === 'rtl');
  const tooltipSide = $derived<'left' | 'right'>(
    position.endsWith('left') ? (isRtl ? 'left' : 'right') : isRtl ? 'right' : 'left',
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

  const cornerPosClass = $derived(
    inGroup
      ? 'relative z-auto'
      : cn(
          'fixed z-60',
          position === 'bottom-left'
            ? 'bottom-6 start-6'
            : position === 'top-right'
              ? 'top-6 end-6'
              : position === 'top-left'
                ? 'top-6 start-6'
                : 'bottom-6 end-6',
        ),
  );

  const classes = $derived(
    cn(
      'svadmin-float-button relative inline-flex min-h-10 items-center gap-2 border text-[13px] shadow-md transition-[background-color,box-shadow] duration-150 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none motion-reduce:transition-none',
      shape === 'square' ? 'svadmin-float-button--square rounded-md' : 'rounded-full',
      !label && !description ? 'svadmin-float-button--icon-only w-11 justify-center px-0' : 'px-4',
      type === 'primary'
        ? 'border-primary bg-primary text-primary-foreground hover:bg-primary/90'
        : 'border-border bg-card text-foreground hover:bg-[var(--svadmin-fill-2)]',
      disabled ? 'cursor-not-allowed opacity-50' : 'cursor-pointer',
      slotMap.classes.root,
      className,
    ),
  );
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
    onclick={(event: MouseEvent) => {
      if (disabled) {
        event.preventDefault();
        return;
      }
      onclick?.(event);
    }}
  >
    <span
      class={cn('svadmin-float-button__icon inline-flex items-center justify-center', slotMap.classes.icon)}
      style={slotMap.styles.icon}
      data-slot="float-button-icon"
    >
      {#if icon}{@render icon()}{/if}
    </span>
    {#if label || description}
      <span
        class={cn('svadmin-float-button__text grid text-start', slotMap.classes.text)}
        style={slotMap.styles.text}
        data-slot="float-button-text"
      >
        {#if label}<span class="svadmin-float-button__label font-semibold">{label}</span>{/if}
        {#if description}<span class="svadmin-float-button__description text-xs text-muted-foreground">{description}</span>{/if}
      </span>
    {/if}
    {#if badge !== undefined}
      <span
        class={cn(
          'svadmin-float-button__badge absolute -top-1.5 -end-1 min-w-[18px] rounded-full bg-destructive px-1 text-center text-[10px] leading-[18px] font-medium text-destructive-foreground',
          slotMap.classes.badge,
        )}
        style={slotMap.styles.badge}
        data-slot="float-button-badge"
        aria-hidden="true"
      >
        {badge}
      </span>
    {/if}
  </svelte:element>
{/snippet}

<div
  class={cn(
    'svadmin-float-button__anchor',
    inGroup && 'svadmin-float-button__anchor--grouped',
    cornerPosClass,
    slotMap.classes.anchor,
  )}
  style={slotMap.styles.anchor}
  data-slot="float-button-anchor"
  data-position={inGroup ? undefined : position}
>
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
