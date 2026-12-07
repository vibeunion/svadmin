<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    title?: string;
    orientation?: 'horizontal' | 'vertical';
    children?: Snippet;
    class?: string;
  }

  let { title = '', orientation = 'horizontal', children, class: className = '' }: Props = $props();
</script>

<div class={className} data-kind="divider" data-orientation={orientation} role="separator" aria-label={title || undefined}>
  {#if title}<span class="lite-muted">{title}</span>{/if}
  {#if children}{@render children()}{/if}
</div>