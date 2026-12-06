<script lang="ts">
  import { cn, type WithElementRef } from "../../../utils.js";
  import type { HTMLAttributes } from "svelte/elements";

  export type SkeletonAvatarProps = WithElementRef<HTMLAttributes<HTMLDivElement>> & {
    size?: 'sm' | 'default' | 'lg' | number | undefined;
    shape?: 'circle' | 'square' | undefined;
    active?: boolean | undefined;
    animation?: boolean | undefined;
    class?: string | undefined;
  };

  let {
    ref = $bindable(null),
    size = 'default',
    shape = 'circle',
    active,
    animation = true,
    class: className,
    style,
    ...restProps
  }: SkeletonAvatarProps = $props();

  const isAnimated = $derived(active !== undefined ? active : animation);
  const sizeClass = $derived(
    typeof size === 'number'
      ? ''
      : size === 'sm'
        ? 'h-8 w-8'
        : size === 'lg'
          ? 'h-12 w-12'
          : 'h-10 w-10',
  );
  const customSizeStyle = $derived(
    typeof size === 'number' ? `width: ${size}px; height: ${size}px;` : '',
  );
</script>

<div
  bind:this={ref}
  data-slot="skeleton-avatar"
  data-shape={shape}
  data-animation={isAnimated}
  class={cn(
    "svadmin-skeleton shrink-0",
    sizeClass,
    shape === 'circle' ? 'rounded-full' : 'rounded-md',
    !isAnimated && 'animate-none',
    className,
  )}
  style={[customSizeStyle, style].filter(Boolean).join(' ') || undefined}
  {...restProps}
></div>
