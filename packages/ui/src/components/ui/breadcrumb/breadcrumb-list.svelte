<script lang="ts">
  import { cn } from '../../../utils.js';
  import type { Snippet } from 'svelte';
  import type { HTMLOlAttributes } from 'svelte/elements';

  let { class: className, children, ...restProps }: HTMLOlAttributes & { children?: Snippet } = $props();
</script>

<ol
  data-slot="breadcrumb-list"
  class={cn("text-[var(--svadmin-breadcrumb-item-color,var(--muted-foreground))] text-[length:var(--svadmin-breadcrumb-font-size,var(--svadmin-text-body))] svadmin-breadcrumb-list flex flex-wrap items-center gap-0 text-[length:var(--svadmin-text-body)] leading-6 break-words text-muted-foreground", className)}
  {...restProps}
>
  {@render children?.()}
</ol>
