<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLButtonAttributes } from 'svelte/elements';
  import { cn } from '../../utils.js';
  import { useContextContext } from './context-state.svelte.js';
  interface Props extends Omit<HTMLButtonAttributes, 'children' | 'class'> { class?: string; children?: Snippet<[number]>; }
  let { class: className = '', children, type = 'button', onclick, ...rest }: Props = $props();
  const context = useContextContext('ContextTrigger');
  const percent = $derived(context.maxTokens > 0 ? Math.min(100, Math.max(0, context.usedTokens / context.maxTokens * 100)) : 0);
  function toggle(event: MouseEvent & { currentTarget: EventTarget & HTMLButtonElement }): void { onclick?.(event); if (!event.defaultPrevented) context.setOpen(!context.open); }
</script>

<button {...rest} {type} class={cn('svadmin-ai-context-part__trigger inline-flex min-h-8 cursor-pointer items-center gap-2 rounded-lg border-0 bg-transparent px-2 py-1 text-xs text-muted-foreground [font:inherit] hover:bg-muted hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring', className)} aria-expanded={context.open} data-slot="context-trigger" onclick={toggle}>
  {#if children}{@render children(percent)}{:else}<span>{percent.toFixed(1)}%</span><span class="svadmin-ai-context-part__ring size-[1.15rem] rounded-full bg-[conic-gradient(var(--primary,currentColor)_var(--context-percent),var(--muted,transparent)_0)] [mask:radial-gradient(circle,transparent_52%,currentColor_55%)]" style={`--context-percent: ${percent * 3.6}deg`} aria-hidden="true"></span>{/if}
</button>
