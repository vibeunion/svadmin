<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLAttributes } from 'svelte/elements';
  import { ChevronDown } from '@lucide/svelte';
  import { cn } from '../../utils.js';
  import { useQueueSectionContext } from './context.svelte.js';
  interface Props extends Omit<HTMLAttributes<HTMLSpanElement>, 'children' | 'class'> { count?: number; label: string; class?: string; children?: Snippet; }
  let { count, label, class: className = '', children, ...rest }: Props = $props();
  const section = useQueueSectionContext('QueueSectionLabel');
</script>

<span {...rest} class={cn('svadmin-ai-queue-part__section-label inline-flex items-center gap-1.5', className)} data-slot="queue-section-label"><ChevronDown class={cn('transition-transform duration-150 motion-reduce:transition-none', !section.open && 'svadmin-ai-queue-part__section-chevron--closed -rotate-90')} size={15} aria-hidden="true" />{@render children?.()}<span>{count ?? 0} {label}</span></span>
