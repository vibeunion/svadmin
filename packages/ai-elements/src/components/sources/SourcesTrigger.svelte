<script module lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLButtonAttributes } from 'svelte/elements';

  export type SourcesTriggerProps = Omit<HTMLButtonAttributes, 'children' | 'class' | 'onclick'> & {
    count?: number;
    class?: string;
    children?: Snippet;
    onclick?: (event: MouseEvent) => void;
  };
</script>

<script lang="ts">
  import { ChevronDown } from '@lucide/svelte';
  import { cn } from '../../utils.js';
  import { useSourcesContext } from './context.svelte.js';

  let { count, class: className = '', children, onclick, type = 'button', ...rest }: SourcesTriggerProps = $props();
  const sources = useSourcesContext('SourcesTrigger');
  const resolvedCount = $derived(count ?? sources.sources.length);

  function toggle(event: MouseEvent): void {
    onclick?.(event);
    if (!event.defaultPrevented) sources.setOpen(!sources.open);
  }
</script>

<button {...rest} {type} class={cn('svadmin-ai-sources-trigger flex cursor-pointer items-center gap-2 border-0 bg-transparent px-3 py-2 text-left text-xs text-primary [font:inherit] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&_svg]:transition-transform [&_svg]:duration-150 motion-reduce:[&_svg]:transition-none', className)} data-slot="sources-trigger" aria-expanded={sources.open} onclick={toggle}>
  {#if children}{@render children()}{:else}<span>Used {resolvedCount} sources</span><ChevronDown class={cn(sources.open && 'svadmin-ai-sources-trigger__icon--open rotate-180')} size={16} aria-hidden="true" />{/if}
</button>
