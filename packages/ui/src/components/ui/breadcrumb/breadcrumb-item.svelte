<script lang="ts">
  import { cn } from '../../../utils.js';
  import type { Snippet } from 'svelte';
  import type { HTMLLiAttributes } from 'svelte/elements';

  let { class: className, children, ...restProps }: HTMLLiAttributes & { children?: Snippet } = $props();
</script>

<li
  data-slot="breadcrumb-item"
  class={cn('svadmin-breadcrumb-item inline-flex items-center gap-0 px-1 leading-[24px]', className)}
  {...restProps}
>
  {@render children?.()}
</li>
