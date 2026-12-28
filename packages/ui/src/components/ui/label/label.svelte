<script lang="ts">
  import { cn, type WithElementRef } from '../../../utils.js';
  import type { HTMLLabelAttributes } from 'svelte/elements';

  let { ref = $bindable(null), class: className, children, ...restProps }: WithElementRef<HTMLLabelAttributes, HTMLLabelElement> = $props();
</script>

<label
  bind:this={ref}
  data-slot="label"
  class={cn(
    "svadmin-label flex items-center gap-2 text-sm leading-none font-medium text-foreground select-none data-[disabled=true]:cursor-not-allowed data-[disabled=true]:text-[var(--svadmin-text-4)] has-[+:disabled]:cursor-not-allowed has-[+:disabled]:text-[var(--svadmin-text-4)] has-[+:disabled]:opacity-100",
    className,
  )}
  {...restProps}
>
  {@render children?.()}
</label>
