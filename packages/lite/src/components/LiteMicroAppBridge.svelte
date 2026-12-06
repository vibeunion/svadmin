<script lang="ts">
  import type { Snippet } from 'svelte';

  let {
    appId = 'sub-app',
    url = '',
    title = 'MicroApp Container (SSR)',
    children,
    class: className = '',
  }: {
    appId?: string;
    url?: string;
    title?: string;
    children?: Snippet;
    class?: string;
  } = $props();
</script>

<section class="lite-card lite-micro-app-bridge {className}" data-svadmin-component="LiteMicroAppBridge" data-app-id={appId} style="padding: 16px;">
  <header style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
    <strong>{title}</strong>
    <code class="lite-muted">{appId}</code>
  </header>
  {#if url}
    <p class="lite-muted" style="margin:0 0 8px;font-size:12px;">Endpoint: <a href={url}>{url}</a></p>
  {/if}
  {@render children?.()}
</section>
