<script lang="ts">
  import type { Snippet } from 'svelte';
  import { useAccess } from '@svadmin/core';
  import { evaluateSyncAccess } from './custom-route-access.js';

  export interface AccessProps {
    /** Whether the protected content is accessible to the current user */
    accessible?: boolean;
    /** Optional useAccess() key or array of keys shorthand */
    access?: string | readonly string[];
    accessAll?: readonly string[];
    accessAny?: readonly string[];
    /** Optional fallback rendered when accessible is false */
    fallback?: Snippet;
    /** Protected content rendered when accessible is true */
    children?: Snippet;
  }

  let { accessible, access, accessAll, accessAny, fallback, children }: AccessProps = $props();
  const accessMap = useAccess();
  const allowed = $derived.by(() => {
    if (accessible !== undefined) return accessible;
    if (access !== undefined || accessAll !== undefined || accessAny !== undefined) {
      return evaluateSyncAccess(accessMap, {
        ...(access !== undefined ? { access } : {}),
        ...(accessAll !== undefined ? { accessAll } : {}),
        ...(accessAny !== undefined ? { accessAny } : {}),
      });
    }
    return false;
  });
</script>

{#if allowed}
  {@render children?.()}
{:else if fallback}
  {@render fallback()}
{/if}
