<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import { FileText } from '@lucide/svelte';
  import { cn } from '../../utils.js';
  interface Props extends Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'class'> { class?: string; children?: Snippet; }
  let { class: className = '', children, ...rest }: Props = $props();
</script>
<div {...rest} class={cn('svadmin-ai-task-part__file inline-flex items-center gap-[.35rem] border border-border rounded-lg py-[.2rem] px-[.4rem] text-muted-foreground text-xs', className)} data-slot="task-item-file"><FileText size={13} aria-hidden="true" />{@render children?.()}</div>
