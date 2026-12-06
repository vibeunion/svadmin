<script lang="ts">
  import type { Snippet } from 'svelte';
  import { ArrowUp } from '@lucide/svelte';
  import { cn } from '../utils.js';

  let {
    visibilityHeight = 200,
    target,
    tooltip = 'Back to top',
    duration = 300,
    class: className = '',
    icon,
    onclick,
  }: {
    visibilityHeight?: number;
    target?: string | HTMLElement | Window | undefined;
    tooltip?: string;
    duration?: number;
    class?: string;
    icon?: Snippet;
    onclick?: () => void;
  } = $props();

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
    class={cn(
      'svadmin-float-button-back-top inline-flex h-10 w-10 items-center justify-center rounded-full border border-border bg-card text-foreground shadow-md transition-all hover:bg-accent hover:text-accent-foreground',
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
