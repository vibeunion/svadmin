<script lang="ts">
  import { cn, type WithElementRef } from "../../../utils.js";
  import type { HTMLAttributes } from "svelte/elements";

  export type SkeletonInputProps = WithElementRef<HTMLAttributes<HTMLDivElement>> & {
    size?: 'sm' | 'default' | 'lg' | undefined;
    block?: boolean | undefined;
    active?: boolean | undefined;
    animation?: boolean | undefined;
    class?: string | undefined;
  };

  let {
    ref = $bindable(null),
    size = 'default',
    block = true,
    active,
    animation = true,
    class: className,
    style,
    ...restProps
  }: SkeletonInputProps = $props();

  const isAnimated = $derived(active !== undefined ? active : animation);
  const heightVar = $derived(
    size === 'sm'
      ? 'var(--svadmin-control-h-sm, 1.75rem)'
      : size === 'lg'
        ? 'var(--svadmin-control-h-lg, 2.25rem)'
        : 'var(--svadmin-control-h, 2rem)',
  );
</script>

<div
  bind:this={ref}
  data-slot="skeleton-input"
  data-size={size}
  data-animation={isAnimated}
  class={cn(
    "svadmin-skeleton rounded-md",
    block ? 'w-full' : 'w-48',
    !isAnimated && 'animate-none',
    className,
  )}
  style={[`height: ${heightVar};`, style].filter(Boolean).join(' ')}
  {...restProps}
></div>
