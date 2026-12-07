<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    label?: string;
    orientation?: 'horizontal' | 'vertical';
    children?: Snippet;
    class?: string;
  }

  let { label = 'Button group', orientation = 'horizontal', children, class: className = '' }: Props = $props();
</script>

<div
  class={className}
  role="group"
  aria-label={label}
  data-kind="button-group"
  data-orientation={orientation}
  style:display="inline-flex"
  style:flex-direction={orientation === 'vertical' ? 'column' : 'row'}
>
  {#if children}{@render children()}{/if}
</div>