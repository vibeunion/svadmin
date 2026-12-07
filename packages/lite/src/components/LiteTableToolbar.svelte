<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    title?: string;
    selectedCount?: number;
    children?: Snippet;
    class?: string;
  }

  let { title = '', selectedCount = 0, children, class: className = '' }: Props = $props();
</script>

<div
  class={className}
  data-kind="table-toolbar"
  style:display="flex"
  style:justify-content="space-between"
  style:align-items="center"
  style:flex-wrap="wrap"
>
  <div>
    {#if title}<strong>{title}</strong>{/if}
    {#if selectedCount > 0}<span class="lite-muted"> · {selectedCount} selected</span>{/if}
  </div>
  <div>{#if children}{@render children()}{/if}</div>
</div>