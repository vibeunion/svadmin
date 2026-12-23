<script lang="ts">
  import { untrack, type Snippet } from 'svelte';
  import PopupPortal from './ui/popup-portal.svelte';
  import {
    resolveSemanticAnatomy,
    type SemanticSlotResolver,
    type SemanticSlotsFor,
  } from '../semantic-anatomy.js';
  import { resolveSizeToken, useComponentConfig } from './component-config.js';
  import { cn } from '../utils.js';

  type SpinSize = 'mini' | 'small' | 'default' | 'large' | number;

  interface Props {
    loading?: boolean;
    spinning?: boolean;
    fullscreen?: boolean;
    maskBlur?: boolean;
    percent?: number | 'auto';
    tip?: string | Snippet;
    size?: SpinSize;
    dot?: boolean;
    icon?: Snippet;
    element?: Snippet;
    delay?: number;
    classNames?: SemanticSlotResolver<SemanticSlotsFor<'Spin'>> | undefined;
    styles?: SemanticSlotResolver<SemanticSlotsFor<'Spin'>> | undefined;
    style?: string;
    class?: string;
    children?: Snippet;
  }

  let {
    loading = true,
    spinning,
    fullscreen = false,
    maskBlur = true,
    percent,
    tip = '',
    size: sizeProp,
    dot = false,
    icon,
    element,
    delay = 0,
    classNames,
    styles,
    style,
    class: className = '',
    children,
  }: Props = $props();

  const config = useComponentConfig();
  const size = $derived<SpinSize>(sizeProp ?? resolveSizeToken(undefined, config));
  const resolvedIcon = $derived(element ?? icon);

  const isSpinning = $derived(spinning !== undefined ? spinning : loading);
  const slotMap = $derived(
    resolveSemanticAnatomy({
      component: 'Spin',
      props: { loading: isSpinning, fullscreen, dot, size },
      baseStyles: { root: style },
      configClassNames: config.semanticClassNames,
      configStyles: config.semanticStyles,
      classNames,
      styles,
    }),
  );

  let visibleLoading = $state(
    untrack(() => (spinning !== undefined ? spinning : loading) && delay <= 0),
  );
  let autoPercent = $state(0);

  $effect(() => {
    if (!isSpinning) {
      visibleLoading = false;
      return;
    }
    if (delay <= 0) {
      visibleLoading = true;
      return;
    }
    const timer = setTimeout(() => {
      visibleLoading = true;
    }, delay);
    return () => clearTimeout(timer);
  });

  $effect(() => {
    if (!visibleLoading || percent !== 'auto') {
      autoPercent = 0;
      return;
    }
    autoPercent = 12;
    const timer = setInterval(() => {
      autoPercent =
        autoPercent >= 90
          ? 90
          : Math.min(90, autoPercent + Math.max(2, Math.round((90 - autoPercent) * 0.12)));
    }, 250);
    return () => clearInterval(timer);
  });

  const numericPercent = $derived.by(() => {
    if (percent === undefined) return null;
    if (percent === 'auto') return autoPercent;
    return Math.max(0, Math.min(100, Number.isFinite(percent) ? percent : 0));
  });

  const ringPx = $derived.by(() => {
    if (typeof size === 'number') return size;
    switch (size) {
      case 'mini':
        return 14;
      case 'small':
        return 16;
      case 'large':
        return 28;
      case 'default':
      default:
        return 20;
    }
  });
  const ringCircumference = $derived(2 * Math.PI * 8);
  const ringOffset = $derived(
    numericPercent === null
      ? ringCircumference * 0.75
      : ringCircumference * (1 - numericPercent / 100),
  );

  const isNumericSize = $derived(typeof size === 'number');
  const sizeStyle = $derived(isNumericSize ? `width: ${size}px; height: ${size}px;` : undefined);

  const iconSizeClass = $derived.by(() => {
    if (isNumericSize) return 'border-2';
    switch (size) {
      case 'mini':
        return 'size-3 border-[1.5px]';
      case 'small':
        return 'size-3.5 border-[1.5px]';
      case 'large':
        return 'size-6 border-2';
      case 'default':
      default:
        return 'size-5 border-2';
    }
  });

  const dotContainerSizeClass = $derived.by(() => {
    if (isNumericSize) return '';
    switch (size) {
      case 'mini':
        return 'size-3';
      case 'small':
        return 'size-3.5';
      case 'large':
        return 'size-6';
      case 'default':
      default:
        return 'size-5';
    }
  });
</script>

{#snippet spinIndicator()}
  {#if resolvedIcon}
    <span class="svadmin-spin__custom-icon inline-flex items-center justify-center text-primary" style={sizeStyle} aria-hidden="true">
      {@render resolvedIcon()}
    </span>
  {:else if numericPercent !== null}
    <svg
      class="svadmin-spin__progress-ring -rotate-90 text-primary"
      width={ringPx}
      height={ringPx}
      viewBox="0 0 20 20"
      aria-hidden="true"
      data-percent={Math.round(numericPercent)}
    >
      <circle
        class="svadmin-spin__ring-track stroke-[var(--svadmin-fill-3,var(--border))]"
        cx="10"
        cy="10"
        r="8"
        fill="none"
        stroke-width="2"
      />
      <circle
        class="svadmin-spin__ring-indicator stroke-current transition-[stroke-dashoffset] duration-250 ease-out motion-reduce:transition-none"
        cx="10"
        cy="10"
        r="8"
        fill="none"
        stroke-width="2"
        stroke-linecap="round"
        stroke-dasharray={`${ringCircumference} ${ringCircumference}`}
        stroke-dashoffset={ringOffset}
      />
    </svg>
  {:else if dot}
    <span
      class={cn(
        'svadmin-spin__dots inline-grid animate-spin grid-cols-2 gap-0.5 text-primary [animation-duration:1.2s] motion-reduce:animate-none',
        dotContainerSizeClass,
      )}
      style={sizeStyle}
      aria-hidden="true"
    >
      <i class="svadmin-spin__dot-item block size-full animate-pulse rounded-full bg-current [animation-delay:0ms] motion-reduce:animate-none"></i>
      <i class="svadmin-spin__dot-item block size-full animate-pulse rounded-full bg-current [animation-delay:300ms] motion-reduce:animate-none"></i>
      <i class="svadmin-spin__dot-item block size-full animate-pulse rounded-full bg-current [animation-delay:900ms] motion-reduce:animate-none"></i>
      <i class="svadmin-spin__dot-item block size-full animate-pulse rounded-full bg-current [animation-delay:600ms] motion-reduce:animate-none"></i>
    </span>
  {:else}
    <span
      class={cn(
        'svadmin-spin__icon inline-block animate-spin rounded-full border-solid border-primary border-t-transparent motion-reduce:animate-none',
        iconSizeClass,
      )}
      style={sizeStyle}
      aria-hidden="true"
    ></span>
  {/if}
{/snippet}

{#if fullscreen && visibleLoading}
  <PopupPortal>
    <div
      class={cn(
        'svadmin-spin svadmin-spin--fullscreen fixed inset-0 flex flex-col items-center justify-center gap-2',
        maskBlur && 'backdrop-blur-[1px]',
        slotMap.classes.root,
        className,
      )}
      style={[
        'background-color: var(--color-spin-layer-bg, color-mix(in oklch, var(--background) 78%, transparent)); z-index: calc(var(--svadmin-z-index-popup, 1050) + 50);',
        slotMap.styles.root,
      ]
        .filter(Boolean)
        .join('; ')}
      data-fullscreen="true"
      data-mask-blur={maskBlur ? 'true' : 'false'}
      data-percent={percent}
      role="status"
      aria-live="polite"
    >
      {@render spinIndicator()}
      {#if tip}
        <span class="svadmin-spin__tip text-sm font-medium text-foreground">
          {#if typeof tip === 'string'}
            {tip}
          {:else}
            {@render tip()}
          {/if}
        </span>
      {/if}
    </div>
  </PopupPortal>
{/if}
{#if children}
  <div
    class={cn('svadmin-spin-container relative', slotMap.classes.root, className)}
    style={slotMap.styles.root}
    data-percent={percent}
  >
    <div
      class={cn(
        'svadmin-spin-children transition-opacity duration-200 motion-reduce:transition-none',
        visibleLoading && 'pointer-events-none opacity-40 select-none',
        slotMap.classes.content,
      )}
      style={slotMap.styles.content}
      inert={visibleLoading || undefined}
    >
      {@render children()}
    </div>
    {#if visibleLoading && !fullscreen}
      <div
        class={cn(
          'absolute inset-0 z-10 flex flex-col items-center justify-center gap-2',
          maskBlur && 'backdrop-blur-[0.5px]',
        )}
        style="background-color: var(--color-spin-layer-bg, transparent);"
        role="status"
        aria-live="polite"
      >
        {@render spinIndicator()}
        {#if tip}
          <span class="svadmin-spin__tip text-sm font-medium text-foreground">
            {#if typeof tip === 'string'}
              {tip}
            {:else}
              {@render tip()}
            {/if}
          </span>
        {/if}
      </div>
    {/if}
  </div>
{:else if !fullscreen && visibleLoading}
  <div
    class={cn('svadmin-spin inline-flex items-center gap-2', slotMap.classes.root, className)}
    style={slotMap.styles.root}
    data-percent={percent}
    role="status"
    aria-live="polite"
  >
    <span class={slotMap.classes.indicator} style={slotMap.styles.indicator}>
      {@render spinIndicator()}
    </span>
    {#if tip}
      <span class={cn('svadmin-spin__tip text-sm text-muted-foreground', slotMap.classes.tip)} style={slotMap.styles.tip}>
        {#if typeof tip === 'string'}
          {tip}
        {:else}
          {@render tip()}
        {/if}
      </span>
    {/if}
  </div>
{/if}
