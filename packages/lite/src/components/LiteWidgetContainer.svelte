<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    title?: string;
    description?: string;
    lastUpdated?: string | number;
    loading?: boolean;
    error?: string | null;
    children?: Snippet;
    class?: string;
  }

  let {
    title = 'Widget',
    description = '',
    lastUpdated = '',
    loading = false,
    error = null,
    children,
    class: className = '',
  }: Props = $props();

  const updatedText = $derived(
    lastUpdated === '' ? '' : typeof lastUpdated === 'number' ? new Date(lastUpdated).toISOString() : lastUpdated,
  );
</script>

<section class="lite-card {className}" aria-label={title} data-kind="widget-container" aria-busy={loading ? 'true' : 'false'}>
  <header class="lite-card-header">
    <div class="lite-card-header-start">
      <h2 class="lite-card-title">{title}</h2>
      {#if description}<p class="lite-card-subtitle">{description}</p>{/if}
    </div>
    {#if updatedText}<span class="lite-muted">Updated {updatedText}</span>{/if}
  </header>
  <div class="lite-card-body">
    {#if error}
      <p class="lite-badge lite-badge-danger">{error}</p>
    {:else if loading}
      <p class="lite-muted" role="status">Loading…</p>
    {:else if children}
      {@render children()}
    {/if}
  </div>
</section>