<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    selectedCount?: number;
    totalCount?: number;
    selectedLabel?: string;
    clearHref?: string;
    action?: string;
    method?: 'get' | 'post';
    children?: Snippet;
    class?: string;
  }

  let {
    selectedCount = 0,
    totalCount,
    selectedLabel = 'selected',
    clearHref = '',
    action = '',
    method = 'post',
    children,
    class: className = '',
  }: Props = $props();
</script>

<form {action} {method} class={className} aria-label="Batch actions" data-kind="batch-action-bar">
  <span>
    <strong>{selectedCount}</strong> {selectedLabel}{totalCount === undefined ? '' : ` / ${totalCount}`}
  </span>
  {#if children}{@render children()}{/if}
  {#if clearHref}<a class="lite-btn" href={clearHref}>Clear</a>{/if}
</form>