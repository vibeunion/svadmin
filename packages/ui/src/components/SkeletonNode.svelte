<script module lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import type { WithElementRef } from '../utils.js';

  export type SkeletonNodeProps = WithElementRef<HTMLAttributes<HTMLDivElement>> & {
    size?: 'small' | 'default' | 'large' | number | undefined;
    shape?: 'square' | 'round' | 'circle' | undefined;
    active?: boolean | undefined;
    animation?: boolean | undefined;
    class?: string | undefined;
    children?: Snippet | undefined;
  };
</script>

<script lang="ts">
  import { cn } from '../utils.js';

  let {
    ref = $bindable(null),
    size = 'default',
    shape = 'square',
    active,
    animation = true,
    class: className = '',
    style,
    children,
    ...restProps
  }: SkeletonNodeProps = $props();

  const isAnimated = $derived(active !== undefined ? active : animation);
  const sizeClass = $derived.by(() => {
    if (typeof size === 'number') return '';
    switch (size) {
      case 'small':
        return 'h-8 w-8';
      case 'large':
        return 'h-16 w-16';
      case 'default':
      default:
        return 'h-12 w-12';
    }
  });
  const customSizeStyle = $derived(
    typeof size === 'number' ? `width: ${size}px; height: ${size}px;` : '',
  );
  const shapeClass = $derived(
    shape === 'circle' || shape === 'round' ? 'rounded-full' : 'rounded-md',
  );
</script>

<div
  bind:this={ref}
  data-slot="skeleton-node"
  data-svadmin-component="SkeletonNode"
  data-shape={shape}
  data-size={typeof size === 'string' ? size : undefined}
  data-animation={isAnimated}
  class={cn(
    'svadmin-skeleton inline-flex items-center justify-center shrink-0 text-muted-foreground/50',
    sizeClass,
    shapeClass,
    !isAnimated && 'animate-none',
    className,
  )}
  style={[customSizeStyle, style].filter(Boolean).join(' ') || undefined}
  {...restProps}
>
  {#if children}
    {@render children()}
  {/if}
</div>
