<script lang="ts">
  import type { Snippet } from 'svelte';

  export interface AccessProps {
    /** Whether the protected content is accessible to the current user */
    accessible: boolean;
    /** Optional fallback rendered when accessible is false */
    fallback?: Snippet;
    /** Protected content rendered when accessible is true */
    children?: Snippet;
  }

  let { accessible, fallback, children }: AccessProps = $props();
</script>

{#if accessible}
  {@render children?.()}
{:else if fallback}
  {@render fallback()}
{/if}
