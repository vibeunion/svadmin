<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    name?: string;
    label?: string;
    size?: number;
    children?: Snippet;
    class?: string;
  }

  let { name = '', label = '', size = 16, children, class: className = '' }: Props = $props();
</script>

<span
  class={className}
  data-kind="icon"
  data-icon={name}
  role="img"
  aria-label={label || name || 'icon'}
  style:display="inline-block"
  style:width={`${size}px`}
  style:height={`${size}px`}
  style:vertical-align="middle"
>
  {#if children}{@render children()}{/if}
</span>