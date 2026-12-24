<script module lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  export type AttachmentHoverCardContentProps = Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'class'> & { align?: 'start' | 'center' | 'end'; class?: string; children?: Snippet };
</script>

<script lang="ts">
  import { cn } from '../../utils.js';
  import { useAttachmentHoverCardContext } from './context.svelte.js';
  let { align = 'start', class: className = '', children, ...rest }: AttachmentHoverCardContentProps = $props();
  const context = useAttachmentHoverCardContext();
</script>

{#if context.open}
  <div
    {...rest}
    id={context.contentId}
    class={cn(
      'svadmin-ai-attachment-hover-card-content absolute top-[calc(100%+0.375rem)] z-50 min-w-48 max-w-[min(24rem,90vw)] rounded-lg border border-border bg-popover p-2 text-popover-foreground shadow-lg',
      `svadmin-ai-attachment-hover-card-content--${align}`,
      align === 'start' && 'start-0',
      align === 'center' && 'start-1/2 -translate-x-1/2',
      align === 'end' && 'end-0',
      className,
    )}
    data-slot="attachment-hover-card-content"
    role="dialog"
    tabindex="-1"
    onmouseenter={context.cancelClose}
    onmouseleave={context.scheduleClose}
    onkeydown={(event) => { if (event.key === 'Escape') { event.preventDefault(); context.setOpen(false); } }}
  >
    {@render children?.()}
  </div>
{/if}
