<script lang="ts">
  import { getContext, type Snippet } from 'svelte';
  import { ArrowUp } from '@lucide/svelte';
  import { cn } from '../utils.js';

  interface FloatButtonGroupCtx {
    readonly shape?: 'circle' | 'square';
  }

  let {
    visibilityHeight = 200,
    target,
    tooltip = 'Back to top',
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

  const groupCtx = getContext<FloatButtonGroupCtx | undefined>('svadmin-float-button-group');
  const inGroup = Boolean(groupCtx);
  const shape = $derived(shapeProp ?? groupCtx?.shape ?? 'circle');

  const positionClasses: Record<'bottom-right' | 'bottom-left' | 'top-right' | 'top-left', string> = {
    'bottom-right': 'bottom-6 right-6',
    'bottom-left': 'bottom-6 left-6',
    'top-right': 'top-6 right-6',
    'top-left': 'top-6 left-6',
  };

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

{#if visible}
  <button
    type="button"
    title={tooltip}
    aria-label={tooltip}
    data-svadmin-component="FloatButtonBackTop"
    data-standalone={inGroup ? undefined : 'true'}
    data-position={inGroup ? undefined : position}
    class={cn(
      'svadmin-float-button-back-top inline-flex h-10 w-10 items-center justify-center border border-border bg-card text-foreground shadow-md transition-all hover:bg-accent hover:text-accent-foreground',
      shape === 'square' ? 'rounded' : 'rounded-full',
      !inGroup && 'fixed z-60',
      !inGroup && positionClasses[position],
      className,
    )}
    onclick={scrollToTop}
  >
    {#if icon}
      {@render icon()}
    {:else}
      <ArrowUp class="h-4 w-4" aria-hidden="true" />
    {/if}
  </button>
{/if}
