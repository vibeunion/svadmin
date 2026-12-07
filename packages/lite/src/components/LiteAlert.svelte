<script lang="ts">
  /**
   * LiteAlert — Success/error feedback banner for form actions.
   * Renders from SvelteKit form action results.
   */
  interface Props {
    type: 'success' | 'error' | 'info';
    message: string;
    class?: string;
  }

  let { type, message, class: className = '' }: Props = $props();
</script>

{#if message}
  <div class="lite-alert {className} {type === 'success' ? 'lite-alert-success' : type === 'error' ? 'lite-alert-error' : ''}">
    {#if type === 'success'}✓{:else if type === 'error'}✗{:else}ℹ{/if}
    {message}
  </div>
{/if}
