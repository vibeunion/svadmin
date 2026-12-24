<script lang="ts">
  import type { Snippet } from 'svelte';
  import { cn } from '../../utils.js';
  import { useMicSelectorContext } from './context.svelte.js';
  type Props = { class?: string; children?: Snippet };
  let { class: className = '', children }: Props = $props();
  const selector = useMicSelectorContext();
</script>

{#if selector.open}
  <div class={cn('svadmin-ai-mic-selector__content absolute z-20 top-[calc(100%_+_.35rem)] left-0 grid w-[min(22rem,_calc(100vw_-_2rem))] gap-2 p-[.6rem] border border-border rounded-lg bg-popover text-popover-foreground shadow-[0_.5rem_1.5rem_color-mix(in_oklch,_var(--foreground,_currentColor)_15%,_transparent)]', className)} role="dialog" aria-label="Microphone selector">
    {@render children?.()}
  </div>
{/if}
