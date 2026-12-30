<script lang="ts">
  import { cn } from '../../../utils.js';
  import type { Snippet } from 'svelte';
  import type { HTMLAnchorAttributes } from 'svelte/elements';

  let { class: className, children, ...restProps }: HTMLAnchorAttributes & { children?: Snippet } = $props();
</script>

<a
  data-slot="breadcrumb-link"
  class={cn("hover:bg-[var(--svadmin-breadcrumb-link-hover-bg,var(--svadmin-fill-2,var(--muted)))] hover:text-[var(--svadmin-breadcrumb-link-hover-color,var(--link-6,var(--primary)))] svadmin-breadcrumb-link rounded-[2px] transition-colors hover:bg-[var(--svadmin-fill-2,var(--muted))] hover:text-[var(--link-6,var(--primary))]", className)}
  {...restProps}
>
  {@render children?.()}
</a>
