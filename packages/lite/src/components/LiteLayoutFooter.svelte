<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    children?: Snippet;
    class?: string;
  }

  let { children, class: className = '' }: Props = $props();
</script>

<footer class={className} data-kind="layout-footer">
  {#if children}{@render children()}{/if}
</footer>