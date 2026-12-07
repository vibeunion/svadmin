<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    title?: string;
    description?: string;
    children?: Snippet;
    class?: string;
  }

  let { title = '', description = '', children, class: className = '' }: Props = $props();
</script>

<div
  class={className}
  data-kind="page-toolbar"
  style:display="flex"
  style:justify-content="space-between"
  style:align-items="center"
  style:flex-wrap="wrap"
>
  <div>
    {#if title}<strong>{title}</strong>{/if}
    {#if description}<p class="lite-muted">{description}</p>{/if}
  </div>
  <div>{#if children}{@render children()}{/if}</div>
</div>