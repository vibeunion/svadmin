<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    label?: string;
    children?: Snippet;
    class?: string;
  }

  let { label = 'Float buttons', children, class: className = '' }: Props = $props();
</script>

<div class={className} data-kind="float-button-group" role="group" aria-label={label}>
  {#if children}{@render children()}{/if}
</div>