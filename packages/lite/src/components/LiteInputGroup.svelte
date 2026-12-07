<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    label?: string;
    children?: Snippet;
    class?: string;
  }

  let { label = 'Input group', children, class: className = '' }: Props = $props();
</script>

<div class={className} role="group" aria-label={label} data-kind="input-group" style:display="inline-flex" style:align-items="center">
  {#if children}{@render children()}{/if}
</div>