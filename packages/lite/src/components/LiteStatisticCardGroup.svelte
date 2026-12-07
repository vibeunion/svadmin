<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    title?: string;
    columns?: number;
    children?: Snippet;
    class?: string;
  }

  let { title = '', columns = 3, children, class: className = '' }: Props = $props();
</script>

<section class={className} aria-label={title || 'Statistic cards'} data-kind="statistic-card-group" data-columns={columns}>
  {#if title}<h2>{title}</h2>{/if}
  <div data-columns={columns}>
    {#if children}{@render children()}{/if}
  </div>
</section>