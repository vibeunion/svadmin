<script lang="ts">
  import { cn, type WithElementRef } from "../../../utils.js";
  import type { HTMLAttributes } from "svelte/elements";

  export type SkeletonTableProps = WithElementRef<HTMLAttributes<HTMLDivElement>> & {
    rows?: number | undefined;
    columns?: number | undefined;
    showHeader?: boolean | undefined;
    active?: boolean | undefined;
    animation?: boolean | undefined;
    class?: string | undefined;
  };

  let {
    ref = $bindable(null),
    rows = 5,
    columns = 4,
    showHeader = true,
    active,
    animation = true,
    class: className,
    ...restProps
  }: SkeletonTableProps = $props();

  const isAnimated = $derived(active !== undefined ? active : animation);
  const rowCount = $derived(Math.max(1, rows));
  const colCount = $derived(Math.max(1, columns));
</script>

<div
  bind:this={ref}
  data-slot="skeleton-table"
  data-animation={isAnimated}
  class={cn("w-full rounded-md border border-border bg-card overflow-hidden", className)}
  {...restProps}
>
  {#if showHeader}
    <div
      data-slot="skeleton-table-header"
      class="grid gap-3 border-b border-border bg-muted/40 px-4 py-2.5"
      style={`grid-template-columns: repeat(${colCount}, minmax(0, 1fr));`}
    >
      {#each Array.from({ length: colCount }, (_, c) => c) as colIdx (colIdx)}
        <div
          class={cn("svadmin-skeleton h-4 rounded-sm", !isAnimated && 'animate-none')}
          style:width={colIdx === 0 ? '70%' : '55%'}
        ></div>
      {/each}
    </div>
  {/if}
  <div class="divide-y divide-border">
    {#each Array.from({ length: rowCount }, (_, r) => r) as rowIdx (rowIdx)}
      <div
        data-slot="skeleton-table-row"
        class="grid items-center gap-3 px-4"
        style={`min-height: var(--svadmin-row-h, 2.5rem); grid-template-columns: repeat(${colCount}, minmax(0, 1fr));`}
      >
        {#each Array.from({ length: colCount }, (_, c) => c) as colIdx (colIdx)}
          <div
            class={cn("svadmin-skeleton h-3.5 rounded-sm", !isAnimated && 'animate-none')}
            style:width={`${60 + ((rowIdx + colIdx) % 3) * 15}%`}
          ></div>
        {/each}
      </div>
    {/each}
  </div>
</div>
