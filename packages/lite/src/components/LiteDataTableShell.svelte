<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    title?: string;
    count?: number;
    caption?: string;
    children?: Snippet;
    footer?: Snippet;
    class?: string;
  }

  let {
    title = '',
    count,
    caption = '',
    children,
    footer,
    class: className = '',
  }: Props = $props();
</script>

<section class="lite-card {className}" aria-label={caption || title || 'Data table'} data-kind="data-table-shell">
  <header class="lite-card-header">
    <div class="lite-card-header-start">
      <h2 class="lite-card-title">{title || caption || 'Data table'}</h2>
      {#if count !== undefined}<p class="lite-card-subtitle">{count} records</p>{/if}
    </div>
  </header>
  <div class="lite-card-body">
    {#if children}{@render children()}{/if}
  </div>
  {#if footer}<footer class="lite-card-footer">{@render footer()}</footer>{/if}
</section>