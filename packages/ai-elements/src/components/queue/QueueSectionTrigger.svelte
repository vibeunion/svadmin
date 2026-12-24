<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLButtonAttributes } from 'svelte/elements';
  import { cn } from '../../utils.js';
  import { useQueueSectionContext } from './context.svelte.js';
  interface Props extends Omit<HTMLButtonAttributes, 'children' | 'class' | 'onclick'> { class?: string; children?: Snippet; onclick?: (event: MouseEvent) => void; }
  let { class: className = '', children, type = 'button', onclick, ...rest }: Props = $props();
  const section = useQueueSectionContext('QueueSectionTrigger');
  function toggle(event: MouseEvent): void { onclick?.(event); if (!event.defaultPrevented) section.setOpen(!section.open); }
</script>
<button {...rest} {type} class={cn('svadmin-ai-queue-part__section-trigger flex w-full items-center justify-between gap-2 border-0 rounded-lg py-2 px-[.65rem] bg-muted text-muted-foreground text-left [font:inherit] text-[length:.8rem] cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2', className)} aria-expanded={section.open} data-slot="queue-section-trigger" onclick={toggle}>{@render children?.()}</button>
