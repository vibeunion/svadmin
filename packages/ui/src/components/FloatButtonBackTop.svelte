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
    showProgress = false,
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
    showProgress?: boolean;
    class?: string;
    icon?: Snippet;
    onclick?: () => void;
  } = $props();

  const i18n = useTranslation();
  const config = useComponentConfig();
  const configProvided = hasComponentConfig();
  const activeLocale = $derived(
    resolveComponentLocale({
      configLocale: configProvided ? config.locale : undefined,
      i18nLocale: i18n.locale,
    }),
  );
  const tooltip = $derived(
    tooltipProp !== undefined
      ? tooltipProp
      : componentText(i18n, activeLocale, 'floatButton.backToTop', config.localeMessages),
  );
  const isRtl = $derived(config.direction === 'rtl');
  const tooltipSide = $derived<'left' | 'right'>(
    position.endsWith('left') ? (isRtl ? 'left' : 'right') : isRtl ? 'right' : 'left',
  );
  const groupCtx = getContext<FloatButtonGroupCtx | undefined>('svadmin-float-button-group');
  const inGroup = Boolean(groupCtx);
  const shape = $derived(shapeProp ?? groupCtx?.shape ?? 'circle');

  const cornerPosClass = $derived(
    position === 'bottom-left'
      ? 'bottom-6 start-6'
      : position === 'top-right'
        ? 'top-6 end-6'
        : position === 'top-left'
          ? 'top-6 start-6'
          : 'bottom-6 end-6',
  );

  let visible = $state(false);
  let scrollPercent = $state(0);

  const ringCirc = 2 * Math.PI * 18;
  const ringOffset = $derived(ringCirc * (1 - scrollPercent / 100));

  $effect(() => {
    if (typeof window === 'undefined') return;
    const el = !target
      ? window
      : typeof target === 'string'
        ? document.querySelector<HTMLElement>(target)
        : target;
    if (!el) return;
    const check = () => {
      const top = el === window ? window.scrollY : (el as HTMLElement).scrollTop;
      visible = top >= visibilityHeight;
      if (showProgress) {
        const maxScroll =
          el === window
            ? Math.max(1, document.documentElement.scrollHeight - window.innerHeight)
            : Math.max(1, (el as HTMLElement).scrollHeight - (el as HTMLElement).clientHeight);
        scrollPercent = Math.max(0, Math.min(100, Math.round((top / maxScroll) * 100)));
      }
    };
    check();
    el.addEventListener('scroll', check, { passive: true });
    return () => el.removeEventListener('scroll', check);
  });

  function scrollToTop() {
    if (typeof window !== 'undefined') {
      const el = !target
        ? window
        : typeof target === 'string'
          ? document.querySelector<HTMLElement>(target)
          : target;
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
    data-scroll-progress={showProgress ? scrollPercent : undefined}
    class={cn(
      'svadmin-float-button-back-top relative inline-flex h-10 w-10 items-center justify-center border border-border bg-card text-foreground shadow-md transition-all hover:bg-[var(--svadmin-fill-2,var(--accent))] hover:text-foreground motion-reduce:transition-none cursor-pointer',
      shape === 'square' ? 'rounded-md' : 'rounded-full',
      !inGroup && cn('fixed z-60', cornerPosClass),
      className,
    )}
    onclick={(event) => {
      (extraProps['onclick'] as ((e: MouseEvent) => void) | undefined)?.(event);
      scrollToTop();
    }}
  >
    {#if showProgress && shape === 'circle'}
      <svg
        class="pointer-events-none absolute inset-0 size-full -rotate-90 text-primary"
        viewBox="0 0 40 40"
        aria-hidden="true"
        data-testid="backtop-progress-ring"
      >
        <circle
          cx="20"
          cy="20"
          r="18"
          fill="none"
          stroke="currentColor"
          stroke-width="2"
          stroke-linecap="round"
          stroke-dasharray={`${ringCirc} ${ringCirc}`}
          stroke-dashoffset={ringOffset}
        />
      </svg>
    {/if}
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
