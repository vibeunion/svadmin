<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    title?: string;
    action?: string;
    method?: 'get' | 'post';
    children?: Snippet;
    class?: string;
  }

  let {
    title = 'Filters',
    action = '',
    method = 'get',
    children,
    class: className = '',
  }: Props = $props();
</script>

<form {action} {method} class={className} role="search" aria-label={title} data-kind="filter-toolbar">
  {#if children}{@render children()}{/if}
  <button type="submit" class="lite-btn">Apply</button>
</form>