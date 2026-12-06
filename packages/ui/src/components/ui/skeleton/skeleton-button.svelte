<script lang="ts">
  import { cn, type WithElementRef } from "../../../utils.js";
  import type { HTMLAttributes } from "svelte/elements";

  export type SkeletonButtonProps = WithElementRef<HTMLAttributes<HTMLDivElement>> & {
    size?: 'xs' | 'sm' | 'default' | 'lg' | undefined;
    shape?: 'default' | 'round' | 'circle' | undefined;
    block?: boolean | undefined;
    active?: boolean | undefined;
    animation?: boolean | undefined;
    class?: string | undefined;
  };

  let {
    ref = $bindable(null),
    size = 'default',
    shape = 'default',
    block = false,
    active,
    animation = true,
    class: className,
    style,
    ...restProps
  }: SkeletonButtonProps = $props();

  const isAnimated = $derived(active !== undefined ? active : animation);
  const heightVar = $derived(
    size === 'xs'
      ? 'var(--svadmin-control-h-mini, 1.5rem)'
      : size === 'sm'
        ? 'var(--svadmin-control-h-sm, 1.75rem)'
        : size === 'lg'
          ? 'var(--svadmin-control-h-lg, 2.25rem)'
          : 'var(--svadmin-control-h, 2rem)',
  );
  const widthCss = $derived(
    block
      ? '100%'
      : shape === 'circle'
        ? heightVar
        : size === 'xs'
          ? '3.5rem'
          : size === 'sm'
            ? '4.5rem'
            : size === 'lg'
              ? '6rem'
              : '5rem',
  );
  const shapeClass = $derived(
    shape === 'circle' || shape === 'round' ? 'rounded-full' : 'rounded-md',
  );
</script>

<div
  bind:this={ref}
  data-slot="skeleton-button"
  data-size={size}
  data-shape={shape}
  data-animation={isAnimated}
  class={cn("svadmin-skeleton inline-block shrink-0", shapeClass, !isAnimated && 'animate-none', className)}
  style={[`height: ${heightVar};`, `width: ${widthCss};`, style].filter(Boolean).join(' ')}
  {...restProps}
></div>
