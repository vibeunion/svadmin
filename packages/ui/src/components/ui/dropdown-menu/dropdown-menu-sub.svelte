<script lang="ts">
  import type { Snippet } from 'svelte';
  import { setContext } from 'svelte';

  let {
    open = $bindable(false),
    children,
  }: {
    open?: boolean;
    children?: Snippet;
  } = $props();

  setContext('svadmin-dropdown-sub', {
    get open() { return open; },
    setOpen(next: boolean) { open = next; },
  });
</script>

<div
  role="none"
  class="relative"
  data-slot="dropdown-menu-sub"
  onmouseenter={() => { open = true; }}
  onmouseleave={() => { open = false; }}
>
  {@render children?.()}
</div>
