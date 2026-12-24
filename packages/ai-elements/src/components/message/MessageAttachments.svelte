<script module lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';

  export interface MessageAttachmentsProps extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'class'> {
    class?: string;
    children?: Snippet;
  }
</script>

<script lang="ts">
  import { cn } from '../../utils.js';

  let { class: className = '', children, ...rest }: MessageAttachmentsProps = $props();
</script>

{#if children}
  <div {...rest} class={cn('svadmin-ai-message-attachments flex w-fit max-w-full flex-wrap items-start justify-end gap-2 ms-auto', className)} data-slot="message-attachments">
    {@render children()}
  </div>
{/if}
