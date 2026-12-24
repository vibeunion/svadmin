<script lang="ts">
  import type { Snippet } from 'svelte'; import type { HTMLButtonAttributes } from 'svelte/elements';
  import { CornerDownLeft, LoaderCircle, Square, X } from '@lucide/svelte'; import { cn } from '../../utils.js';
  interface Props extends Omit<HTMLButtonAttributes, 'children' | 'class'> { class?: string; children?: Snippet; status?: 'submitted' | 'streaming' | 'error' | 'ready'; onstop?: () => void; onStop?: () => void; }
  let { class: className = '', children, status = 'ready', onstop, onStop, onclick, ...rest }: Props = $props();
  const generating = $derived(status === 'submitted' || status === 'streaming');
  function click(event: MouseEvent & { currentTarget: EventTarget & HTMLButtonElement }): void { if (generating && (onstop || onStop)) { event.preventDefault(); (onstop ?? onStop)?.(); return; } onclick?.(event); }
</script>
<button {...rest} type={generating && (onstop || onStop) ? 'button' : 'submit'} class={cn('inline-flex min-h-9 cursor-pointer items-center justify-center gap-2 rounded-md border px-3 py-2 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring disabled:cursor-not-allowed disabled:opacity-50 border-transparent bg-primary text-primary-foreground hover:opacity-90 size-8 min-h-8 p-0', className)} aria-label={generating ? 'Stop' : 'Submit'} data-slot="prompt-input-submit" onclick={click}>
  {#if children}{@render children()}{:else if status === 'submitted'}<LoaderCircle class="animate-spin" size={15} aria-hidden="true" />{:else if status === 'streaming'}<Square size={14} fill="currentColor" aria-hidden="true" />{:else if status === 'error'}<X size={15} aria-hidden="true" />{:else}<CornerDownLeft size={15} aria-hidden="true" />{/if}
</button>
