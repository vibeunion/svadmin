<script lang="ts">
  import { getContext, type Snippet } from 'svelte';
  import { ArrowUp } from '@lucide/svelte';
  import { useTranslation } from '@svadmin/core/i18n';
  import { hasComponentConfig, useComponentConfig } from './component-config.js';
  import { componentText, resolveComponentLocale } from './component-messages.js';
  import { cn } from '../utils.js';
  import * as Tooltip from './ui/tooltip/index.js';

  interface FloatButtonGroupCtx {
    readonly shape?: 'circle' | 'square';
  }

  let {
    visibilityHeight = 200,
    target,
    tooltip: tooltipProp,
    duration = 300,
    position = 'bottom-right',
    shape: shapeProp,
    class: className = '',
    icon,
    onclick,
  }: {
    visibilityHeight?: number;
    target?: string | HTMLElement | Window | undefined;
    tooltip?: string;
    duration?: number;
    position?: 'bottom-right' | 'bottom-left' | 'top-right' | 'top-left';
    shape?: 'circle' | 'square';
    class?: string;
    icon?: Snippet;
    onclick?: () => void;
  } = $props();

  const i18n = useTranslation();
  const config = useComponentConfig();
  const configProvided = hasComponentConfig();
  const activeLocale = $derived(resolveComponentLocale({
    configLocale: configProvided ? config.locale : undefined,
    i18nLocale: i18n.locale,
  }));
  const tooltip = $derived(
    tooltipProp !== undefined
      ? tooltipProp
      : componentText(i18n, activeLocale, 'floatButton.backToTop', config.localeMessages),
  );
  const isRtl = $derived(config.direction === 'rtl');
  const tooltipSide = $derived<'left' | 'right'>(
    position.endsWith('left') ? (isRtl ? 'left' : 'right') : (isRtl ? 'right' : 'left'),
  );
  const groupCtx = getContext<FloatButtonGroupCtx | undefined>('svadmin-float-button-group');
  const inGroup = Boolean(groupCtx);
  const shape = $derived(shapeProp ?? groupCtx?.shape ?? 'circle');

  let visible = $state(false);

  $effect(() => {
    if (typeof window === 'undefined') return;
    const el = !target ? window : typeof target === 'string' ? document.querySelector<HTMLElement>(target) : target;
    if (!el) return;
    const check = () => {
      const top = el === window ? window.scrollY : (el as HTMLElement).scrollTop;
      visible = top >= visibilityHeight;
    };
    check();
    el.addEventListener('scroll', check, { passive: true });
    return () => el.removeEventListener('scroll', check);
  });

  function scrollToTop() {
    if (typeof window !== 'undefined') {
      const el = !target ? window : typeof target === 'string' ? document.querySelector<HTMLElement>(target) : target;
      el?.scrollTo?.({ top: 0, behavior: duration > 0 ? 'smooth' : 'auto' });
    }
    onclick?.();
  }
</script>

{#snippet backTopButton(extraProps: Record<string, unknown> = {})}
  <button
    type="button"
    {...extraProps}
    aria-label={tooltip}
    data-svadmin-component="FloatButtonBackTop"
    data-standalone={inGroup ? undefined : 'true'}
    data-position={inGroup ? undefined : position}
    class={cn(
      'svadmin-float-button-back-top inline-flex h-10 w-10 items-center justify-center border border-border bg-card text-foreground shadow-md transition-all hover:bg-accent hover:text-accent-foreground',
      shape === 'square' ? 'rounded' : 'rounded-full',
      !inGroup && 'fixed z-60',
      className,
    )}
    onclick={(event) => {
      (extraProps['onclick'] as ((e: MouseEvent) => void) | undefined)?.(event);
      scrollToTop();
    }}
  >
    {#if icon}
      {@render icon()}
    {:else}
      <ArrowUp class="h-4 w-4" aria-hidden="true" />
    {/if}
  </button>
{/snippet}

{#if visible}
  {#if tooltip}
    <Tooltip.Root>
      <Tooltip.Trigger>
        {#snippet child({ props })}
          {@render backTopButton(props as Record<string, unknown>)}
        {/snippet}
      </Tooltip.Trigger>
      <Tooltip.Content side={tooltipSide}>{tooltip}</Tooltip.Content>
    </Tooltip.Root>
  {:else}
    {@render backTopButton()}
  {/if}
{/if}

<style>
  .svadmin-float-button-back-top[data-position='bottom-right'] { inset-block-end: 1.5rem; inset-inline-end: 1.5rem; }
  .svadmin-float-button-back-top[data-position='bottom-left'] { inset-block-end: 1.5rem; inset-inline-start: 1.5rem; }
  .svadmin-float-button-back-top[data-position='top-right'] { inset-block-start: 1.5rem; inset-inline-end: 1.5rem; }
  .svadmin-float-button-back-top[data-position='top-left'] { inset-block-start: 1.5rem; inset-inline-start: 1.5rem; }
  @media (prefers-reduced-motion: reduce) {
    .svadmin-float-button-back-top { transition: none; }
  }
</style>
