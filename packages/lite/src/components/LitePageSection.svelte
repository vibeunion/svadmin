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

<section class="lite-card {className}" aria-label={title || 'Page section'} data-kind="page-section">
  {#if title || description}
    <header class="lite-card-header">
      <div class="lite-card-header-start">
        {#if title}<h2 class="lite-card-title">{title}</h2>{/if}
        {#if description}<p class="lite-card-subtitle">{description}</p>{/if}
      </div>
    </header>
  {/if}
  <div class="lite-card-body">
    {#if children}{@render children()}{/if}
  </div>
</section>