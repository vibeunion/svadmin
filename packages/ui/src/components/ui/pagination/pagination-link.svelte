<script lang="ts">
  import { svadminComponentTokenClasses } from '../../../recipes.js';
  import { cn } from '../../../utils.js';
  import type { Snippet } from 'svelte';
  import type { HTMLButtonAttributes } from 'svelte/elements';

  let {
    class: className,
    isActive = false,
    children,
    ...restProps
  }: HTMLButtonAttributes & { isActive?: boolean; children?: Snippet } = $props();
</script>

<button
  type="button"
  aria-current={isActive ? 'page' : undefined}
  data-slot="pagination-link"
  data-active={isActive}
  class={cn(svadminComponentTokenClasses.paginationLink, 'svadmin-pagination-item box-border inline-flex size-8 min-w-8 cursor-pointer items-center justify-center rounded-[2px] border-0 bg-transparent p-0 text-[length:var(--svadmin-text-body)] leading-8 font-normal text-muted-foreground shadow-none touch-manipulation [-webkit-tap-highlight-color:transparent] data-[active=true]:bg-[var(--primary-light-1)] data-[active=true]:text-primary hover:enabled:border-transparent hover:enabled:bg-[var(--svadmin-fill-1,var(--muted))] hover:enabled:text-muted-foreground disabled:cursor-not-allowed disabled:bg-transparent disabled:text-[var(--svadmin-text-4)] focus-visible:outline-[length:var(--svadmin-focus-width)] focus-visible:outline-[color-mix(in_oklch,var(--ring)_48%,transparent)] focus-visible:outline-offset-[var(--svadmin-focus-offset)]', className)}
  {...restProps}
>
  {@render children?.()}
</button>
