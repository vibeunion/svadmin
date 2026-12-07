<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    children?: Snippet;
    class?: string;
  }

  let { children, class: className = '' }: Props = $props();
</script>

<main class={className} data-kind="layout-content">
  {#if children}{@render children()}{/if}
</main>