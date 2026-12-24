<script lang="ts">
  import type { Snippet } from 'svelte';
  import type { HTMLButtonAttributes } from 'svelte/elements';
  import { cn } from '../../utils.js';
  interface Props extends Omit<HTMLButtonAttributes, 'children' | 'class'> { label?: string; class?: string; children?: Snippet; }
  let { label, class: className = '', children, type = 'button', ...rest }: Props = $props();
</script>
<button {...rest} {type} class={cn('svadmin-ai-queue-part__action inline-flex w-[1.8rem] h-[1.8rem] items-center justify-center border border-transparent rounded-[min(var(--radius,_.5rem),_.4rem)] bg-transparent text-muted-foreground cursor-pointer enabled:hover:border-border enabled:hover:text-foreground focus-visible:outline focus-visible:outline-2 focus-visible:outline-ring focus-visible:outline-offset-2', className)} aria-label={label} title={label} data-slot="queue-item-action">{@render children?.()}{#if label}<span class="svadmin-ai__sr-only">{label}</span>{/if}</button>
