<script lang="ts">
  import type { Snippet } from 'svelte';

  let { children }: {
    children: Snippet;
  } = $props();
</script>

<div
  class="svadmin-toolbar-group flex items-center gap-px [&+.svadmin-toolbar-group]:before:mx-1 [&+.svadmin-toolbar-group]:before:block [&+.svadmin-toolbar-group]:before:h-5 [&+.svadmin-toolbar-group]:before:w-px [&+.svadmin-toolbar-group]:before:bg-[var(--editor-border,var(--border))] [&+.svadmin-toolbar-group]:before:opacity-60 [&+.svadmin-toolbar-group]:before:content-['']"
>
  {@render children()}
</div>
