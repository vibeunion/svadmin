<script module lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLButtonAttributes } from 'svelte/elements';

  export type AttachmentRemoveProps = Omit<HTMLButtonAttributes, 'children' | 'class' | 'onclick'> & {
    label?: string;
    class?: string;
    children?: Snippet;
    onclick?: (event: MouseEvent) => void;
  };
</script>

<script lang="ts">
  import { X } from '@lucide/svelte';
  import { cn } from '../../utils.js';
  import { useAttachmentContext } from './context.svelte.js';

  let { label = 'Remove', class: className = '', children, onclick, type = 'button', ...rest }: AttachmentRemoveProps = $props();
  const context = useAttachmentContext();

  function handleClick(event: MouseEvent): void {
    event.stopPropagation();
    context.onRemove?.();
    onclick?.(event);
  }
</script>

{#if context.onRemove}
  <button
    {...rest}
    {type}
    class={cn(
      'svadmin-ai-attachment-remove inline-flex flex-none cursor-pointer items-center justify-center rounded-md border-0 bg-transparent text-muted-foreground hover:bg-muted hover:text-destructive focus-visible:opacity-100 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring data-[variant=grid]:absolute data-[variant=grid]:top-2 data-[variant=grid]:right-2 data-[variant=grid]:size-6 data-[variant=grid]:bg-background/85 data-[variant=grid]:opacity-0 data-[variant=inline]:size-5 data-[variant=inline]:opacity-0 data-[variant=list]:size-8 group-hover/ai-att:data-[variant=grid]:opacity-100 group-hover/ai-att:data-[variant=inline]:opacity-100 [&_svg]:size-3.5',
      className,
    )}
    data-slot="attachment-remove"
    data-variant={context.variant}
    aria-label={label}
    title={label}
    onclick={handleClick}
  >
    {#if children}{@render children()}{:else}<X aria-hidden="true" />{/if}
  </button>
{/if}
