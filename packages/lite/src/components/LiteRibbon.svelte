<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    text?: string;
    color?: string;
    children?: Snippet;
    class?: string;
  }

  let { text = '', color = '#165DFF', children, class: className = '' }: Props = $props();
</script>

<div class={className} data-kind="ribbon" style:position="relative" style:padding-right="56px">
  {#if text}
    <span class="lite-badge" style:background={color} style:color="#FFFFFF">{text}</span>
  {/if}
  {#if children}{@render children()}{/if}
</div>