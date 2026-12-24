<script module lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  export type AttachmentEmptyProps = Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'class'> & { class?: string; children?: Snippet };
</script>

<script lang="ts">
  import { cn } from '../../utils.js';
  let { class: className = '', children, ...rest }: AttachmentEmptyProps = $props();
</script>

<div {...rest} class={cn('svadmin-ai-attachment-empty flex w-full items-center justify-center p-4 text-muted-foreground text-sm', className)} data-slot="attachment-empty">
  {#if children}{@render children()}{:else}No attachments{/if}
</div>
