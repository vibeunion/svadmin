<script lang="ts">
  import type { Snippet } from 'svelte';

  interface Props {
    title?: string;
    children?: Snippet;
    class?: string;
  }

  let { title = '', children, class: className = '' }: Props = $props();
</script>

<header class="lite-header {className}" style="padding: 16px 24px; background: white; border-bottom: 1px solid #E5E6EB; display: flex; justify-content: space-between; align-items: center;">
  <h2 style="margin: 0; font-size: 20px; font-weight: 500; color: #1D2129;">{title}</h2>
  <div class="lite-inline-lg" style="align-items: center;">
    {#if children}
      {@render children()}
    {/if}
  </div>
</header>
