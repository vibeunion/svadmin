<script module lang="ts">
  import type { Snippet } from 'svelte';
  import type { SvelteHTMLElements } from 'svelte/elements';

  export interface TextShimmerProps {
    text?: string | undefined;
    as?: (keyof SvelteHTMLElements & string) | undefined;
    class?: string | undefined;
    duration?: number | undefined;
    spread?: number | undefined;
    children?: Snippet | undefined;
    [key: string]: unknown;
  }
</script>

<script lang="ts">
  import { cn } from '../../utils.js';

  let {
    text,
    as = 'p',
    class: className = '',
    duration = 2,
    spread = 2,
    children,
    style,
    ...rest
  }: TextShimmerProps = $props();

  const dynamicSpread = $derived(Math.max((text?.length ?? 12) * spread, 12));
  const computedStyle = $derived(
    `--svadmin-ai-shimmer-duration: ${duration}s; --svadmin-ai-shimmer-spread: ${dynamicSpread}px; ${typeof style === 'string' ? style : ''}`,
  );
</script>

<svelte:element
  this={as}
  class={cn(
    'svadmin-ai svadmin-ai-shimmer inline-block bg-clip-text bg-no-repeat text-transparent [animation:svadmin-ai-shimmer_var(--svadmin-ai-shimmer-duration)_linear_infinite] [background-image:linear-gradient(90deg,transparent_calc(50%-var(--svadmin-ai-shimmer-spread)),var(--foreground,currentColor)_50%,transparent_calc(50%+var(--svadmin-ai-shimmer-spread))),linear-gradient(var(--muted-foreground,currentColor),var(--muted-foreground,currentColor))] [background-position:100%_center,center] [background-size:250%_100%,auto] motion-reduce:animate-none motion-reduce:bg-none motion-reduce:text-muted-foreground',
    className,
  )}
  style={computedStyle}
  data-slot="shimmer"
  {...rest}
>
  {#if text !== undefined}{text}{:else}{@render children?.()}{/if}
</svelte:element>
