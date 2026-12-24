<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import { Paperclip } from '@lucide/svelte';
  import { cn } from '../../utils.js';
  interface Props extends Omit<HTMLAttributes<HTMLSpanElement>, 'children' | 'class'> { class?: string; children?: Snippet; }
  let { class: className = '', children, ...rest }: Props = $props();
</script>
<span {...rest} class={cn('svadmin-ai-queue-part__file inline-flex max-w-[12rem] items-center gap-[.3rem] border border-border rounded-[min(var(--radius,_.5rem),_.4rem)] py-[.3rem] px-[.45rem] bg-muted text-[length:.72rem] [&>span]:overflow-hidden [&>span]:text-ellipsis [&>span]:whitespace-nowrap', className)} data-slot="queue-item-file"><Paperclip size={12} aria-hidden="true" /><span>{@render children?.()}</span></span>
