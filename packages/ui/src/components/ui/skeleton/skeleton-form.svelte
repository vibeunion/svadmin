<script lang="ts">
  import { cn, type WithElementRef } from "../../../utils.js";
  import type { HTMLAttributes } from "svelte/elements";
  import SkeletonButton from "./skeleton-button.svelte";
  import SkeletonInput from "./skeleton-input.svelte";

  export type SkeletonFormProps = WithElementRef<HTMLAttributes<HTMLDivElement>> & {
    fields?: number | undefined;
    columns?: 1 | 2 | undefined;
    showActions?: boolean | undefined;
    active?: boolean | undefined;
    animation?: boolean | undefined;
    class?: string | undefined;
  };

  let {
    ref = $bindable(null),
    fields = 4,
    columns = 1,
    showActions = true,
    active,
    animation = true,
    class: className,
    ...restProps
  }: SkeletonFormProps = $props();

  const isAnimated = $derived(active !== undefined ? active : animation);
  const fieldCount = $derived(Math.max(1, fields));
</script>

<div
  bind:this={ref}
  data-slot="skeleton-form"
  data-animation={isAnimated}
  class={cn("w-full space-y-4", className)}
  {...restProps}
>
  <div class={cn("grid gap-4", columns === 2 ? 'grid-cols-1 md:grid-cols-2' : 'grid-cols-1')}>
    {#each Array.from({ length: fieldCount }, (_, f) => f) as fieldIdx (fieldIdx)}
      <div data-slot="skeleton-form-field" class="space-y-2">
        <div class={cn("svadmin-skeleton h-3.5 w-24 rounded-sm", !isAnimated && 'animate-none')}></div>
        <SkeletonInput animation={isAnimated} block />
      </div>
    {/each}
  </div>
  {#if showActions}
    <div data-slot="skeleton-form-actions" class="flex items-center justify-end gap-2 pt-2">
      <SkeletonButton animation={isAnimated} />
      <SkeletonButton animation={isAnimated} />
    </div>
  {/if}
</div>
