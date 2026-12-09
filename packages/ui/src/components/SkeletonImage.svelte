<script module lang="ts">
  import type { HTMLAttributes } from 'svelte/elements';
  import type { WithElementRef } from '../utils.js';

  export type SkeletonImageProps = WithElementRef<HTMLAttributes<HTMLDivElement>> & {
    size?: 'small' | 'default' | 'large' | number | undefined;
    shape?: 'square' | 'circle' | undefined;
    active?: boolean | undefined;
    animation?: boolean | undefined;
    class?: string | undefined;
  };
</script>

<script lang="ts">
  import { Image as ImageIcon } from '@lucide/svelte';
  import { cn } from '../utils.js';

  let {
    ref = $bindable(null),
    size = 'default',
    shape = 'square',
    active,
    animation = true,
    class: className = '',
    style,
    ...restProps
  }: SkeletonImageProps = $props();

  const isAnimated = $derived(active !== undefined ? active : animation);
  const sizeClass = $derived.by(() => {
    if (typeof size === 'number') return '';
    switch (size) {
      case 'small':
        return 'h-12 w-12';
      case 'large':
        return 'h-24 w-24';
      case 'default':
      default:
        return 'h-16 w-16';
    }
  });
  const customSizeStyle = $derived(
    typeof size === 'number' ? `width: ${size}px; height: ${size}px;` : '',
  );
</script>

<div
  bind:this={ref}
  data-slot="skeleton-image"
  data-svadmin-component="SkeletonImage"
  data-shape={shape}
  data-size={typeof size === 'string' ? size : undefined}
  data-animation={isAnimated}
  class={cn(
    'svadmin-skeleton inline-flex items-center justify-center shrink-0 text-muted-foreground/40',
    sizeClass,
    shape === 'circle' ? 'rounded-full' : 'rounded-md',
    !isAnimated && 'animate-none',
    className,
  )}
  style={[customSizeStyle, style].filter(Boolean).join(' ') || undefined}
  {...restProps}
>
  <ImageIcon class="size-1/2" aria-hidden="true" />
</div>
